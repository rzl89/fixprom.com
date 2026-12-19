/**
 * Fixprom OAuth 2.1, RFC 8414, RFC 7591 & RFC 7636 Gateway
 * Production-hardened Authorization Server for ChatGPT, Gemini & Claude MCP Connectors
 *
 * Implements:
 * 1. GET  /.well-known/oauth-protected-resource
 * 2. GET  /.well-known/oauth-authorization-server & openid-configuration
 * 3. POST /api/oauth/register   → RFC 7591 Dynamic Client Registration with strict callback allowlist
 * 4. GET  /api/oauth/authorize  → Secure Authorize form (Requires Fixprom Pro API Key fxp_... + PKCE S256)
 * 5. POST /api/oauth/authorize  → Verifies API key, binds client_id + redirect_uri + PKCE S256 code_challenge, issues single-use 120s code
 * 6. POST /api/oauth/token      → Enforces single-use jti, redirect_uri, client_id & PKCE S256 code_verifier, issues signed HS256 access & refresh tokens
 */

import { createClient } from '@supabase/supabase-js';
import {
  signJwt,
  verifyJwt,
  pkceS256,
  safeEqual,
  sha256hex,
  randomId,
  PKCE_VERIFIER_RE,
} from '../src/lib/flowstoryboard/crypto.mjs';
import { getSigningSecret } from '../src/lib/flowstoryboard/security.mjs';
import { verifyDeveloperApiKey } from '../src/lib/flowstoryboard/developer-apikey.mjs';

const ISSUER = 'https://www.fixprom.com';
const RESOURCE = 'https://www.fixprom.com/api/mcp';
const DEFAULT_SUPABASE_URL = 'https://uoxoljiucezwdpqfnuga.supabase.co';

const KEY_RE = /^fxp_[0-9a-f]{64}$/;
const DEFAULT_OAUTH_SCOPE = 'mcp offline_access';
const SUPPORTED_OAUTH_SCOPES = new Set(['mcp', 'offline_access']);
export const PKCE_CHALLENGE_RE = /^[A-Za-z0-9_-]{43,128}$/;

function normalizeOAuthScope(value) {
  const raw = String(value || DEFAULT_OAUTH_SCOPE).trim();
  const scopes = [...new Set(raw.split(/\s+/).filter(Boolean))];
  if (!scopes.includes('mcp') || scopes.some((scope) => !SUPPORTED_OAUTH_SCOPES.has(scope))) {
    return null;
  }
  return ['mcp', ...(scopes.includes('offline_access') ? ['offline_access'] : [])].join(' ');
}
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

// Strict callback path allowlist (no broad root wildcards like https://chatgpt.com/* or https://claude.ai/*)
// Gemini Custom Apps registers both paths on all three Google hosts in one request.
const GEMINI_CALLBACK = /^https:\/\/oauth-redirect(?:-sandbox|-test)?\.googleusercontent\.com\/[ra]\/user_bound_custom-mcp-[a-zA-Z0-9_-]{1,256}$/;
const DEFAULT_ALLOWED_REDIRECTS = [
  'https://chatgpt.com/connector_platform_oauth_redirect',
  'https://chatgpt.com/aip/plugin-*/oauth/callback',
  'https://chatgpt.com/api/v1/plugins/*/oauth/callback',
  'https://chatgpt.com/aip/*/oauth/callback',
  'https://chatgpt.com/backend-api/aip/*/oauth/callback',
  'https://claude.ai/api/mcp/auth_callback',
  'https://claude.ai/api/mcp/oauth/callback',
  'https://claude.com/api/mcp/auth_callback',
  'https://claude.com/api/mcp/oauth/callback',
];

// Single-use authorization code replay tracker (jti -> expiryMs).
// Per-instance fast path only: serverless instances do not share memory, so the
// authoritative atomic claim lives in public.oauth_consumed_codes (see claimAuthCodeJti).
const consumedAuthCodes = new Map();

export function resetConsumedOAuthCodesForTests() {
  consumedAuthCodes.clear();
}

function pruneConsumedAuthCodes(nowMs = Date.now()) {
  for (const [jti, expMs] of consumedAuthCodes.entries()) {
    if (expMs <= nowMs) consumedAuthCodes.delete(jti);
  }
}

// Postgres / PostgREST error codes meaning the table does not exist yet (migration not applied).
const MISSING_TABLE_CODES = new Set(['42P01', 'PGRST205', 'PGRST204']);

/**
 * Atomically claims an authorization-code jti so it can be exchanged exactly once,
 * even across serverless instances and cold starts.
 *
 * Returns:
 *  - 'ok'          first use, proceed
 *  - 'replay'      already used, reject
 *  - 'unavailable' backing store failed transiently, ask client to retry
 *
 * Falls back to the per-instance memory map when no service-role key is configured or the
 * oauth_consumed_codes table has not been migrated yet (logged as a warning).
 */
async function claimAuthCodeJti(jti, expMs) {
  pruneConsumedAuthCodes();
  if (consumedAuthCodes.has(jti)) return 'replay';

  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (serviceRoleKey.length >= 16) {
    try {
      const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error } = await admin
        .from('oauth_consumed_codes')
        .insert({ jti, expires_at: new Date(expMs).toISOString() })
        .abortSignal(AbortSignal.timeout(5_000));

      if (error) {
        if (error.code === '23505') {
          consumedAuthCodes.set(jti, expMs);
          return 'replay';
        }
        if (MISSING_TABLE_CODES.has(error.code)) {
          console.warn('[oauth] oauth_consumed_codes table missing; apply the migration. Using in-memory replay guard.');
        } else {
          console.warn('[oauth] jti claim failed:', error.code || 'unknown_error');
          return 'unavailable';
        }
      }
    } catch (err) {
      console.warn('[oauth] jti claim exception:', err?.name || 'unknown_error');
      return 'unavailable';
    }
  }

  consumedAuthCodes.set(jti, expMs);
  return 'ok';
}

function patternToStrictRegex(pattern) {
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '[^/?#]+');
  return new RegExp(`^${escaped}$`);
}

const COMPILED_ALLOWED_REDIRECTS = DEFAULT_ALLOWED_REDIRECTS.map(patternToStrictRegex);

export function isAllowedRedirect(uri) {
  if (typeof uri !== 'string' || !uri.trim()) return false;
  if (GEMINI_CALLBACK.test(uri)) return true;
  let u;
  try {
    u = new URL(uri);
  } catch {
    return false;
  }
  if (u.username || u.password || u.hash) return false;
  if (u.pathname.includes('..') || /%2e%2e/i.test(u.pathname)) return false;

  if (u.protocol === 'http:' && LOOPBACK.has(u.hostname)) {
    return true; // Local MCP inspector / loopback CLI dev
  }
  if (u.protocol !== 'https:') return false;

  const candidateWithoutQuery = `${u.origin}${u.pathname}`;
  return COMPILED_ALLOWED_REDIRECTS.some((re) => re.test(candidateWithoutQuery));
}

function looksLikeRegisteredClientJwt(clientId) {
  return typeof clientId === 'string' && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(clientId.trim());
}

export function resolveRegisteredClient(clientId, signingSecret) {
  const cleanId = String(clientId || '').trim();
  if (!cleanId) return { ok: true, isRegisteredJwt: false, clientName: '', redirectUris: null };
  if (!looksLikeRegisteredClientJwt(cleanId)) {
    // Non-DCR static client identifier (e.g. manual OAuth config in ChatGPT / Claude)
    return {
      ok: cleanId.length <= 160,
      isRegisteredJwt: false,
      clientName: cleanId.slice(0, 64),
      redirectUris: null,
    };
  }
  try {
    const payload = verifyJwt(cleanId, signingSecret, 'client');
    return {
      ok: true,
      isRegisteredJwt: true,
      secretHash: payload.secretHash,
      clientName: String(payload.name || 'MCP Connector').slice(0, 80),
      redirectUris: Array.isArray(payload.ru) ? payload.ru : [],
    };
  } catch (err) {
    return {
      ok: false,
      isRegisteredJwt: true,
      error: `client_id tidak valid atau kedaluwarsa (${err.message}).`,
    };
  }
}

function validTokenClient(boundId, body, signingSecret) {
  if (!looksLikeRegisteredClientJwt(boundId)) return true;
  const client = resolveRegisteredClient(boundId, signingSecret);
  if (!client.ok) return false;
  if (!client.secretHash) return true;
  return body.client_id === boundId && typeof body.client_secret === 'string' &&
    safeEqual(sha256hex(body.client_secret), client.secretHash);
}

function cors(req, res) {
  const origin = String(req.headers?.origin || '');
  if (
    /^https:\/\/(chatgpt\.com|claude\.ai|claude\.com)$/.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Authorization, Content-Type, MCP-Protocol-Version, MCP-Session-ID'
    );
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate');
  }
}

function setConsentSecurityHeaders(res, nonce = '') {
  const scriptPolicy = nonce ? `'nonce-${nonce}'` : "'none'";
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader(
    'Content-Security-Policy',
    `default-src 'self'; style-src 'unsafe-inline'; script-src ${scriptPolicy}; frame-ancestors 'none'; form-action 'self'; base-uri 'none'`
  );
  res.setHeader('Cache-Control', 'no-store, max-age=0');
}

function getParsedBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf-8') : String(req.body);
  try {
    return JSON.parse(raw);
  } catch {
    return Object.fromEntries(new URLSearchParams(raw));
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const API_KEY_VERIFY_DEADLINE_MS = 18_000;

async function verifyApiKey(rawKey) {
  if (!KEY_RE.test(rawKey)) {
    return { error: 'Format API Key Fixprom tidak valid.', status: 400 };
  }

  const startedAt = Date.now();
  const controller = new AbortController();
  let deadlineTimer;
  console.info('[oauth] Developer API Key verification started');

  try {
    const deadline = new Promise((resolve) => {
      deadlineTimer = setTimeout(() => {
        controller.abort();
        resolve({
          ok: false,
          status: 503,
          reason: 'Server verifikasi Fixprom tidak menyelesaikan pemeriksaan dalam 18 detik. API Key belum dinyatakan salah atau dicabut. Silakan mulai ulang koneksi setelah layanan stabil.',
        });
      }, API_KEY_VERIFY_DEADLINE_MS);
    });

    const verification = verifyDeveloperApiKey({
      key: rawKey,
      signal: controller.signal,
    });
    const verified = await Promise.race([verification, deadline]);

    console.info('[oauth] Developer API Key verification finished', {
      durationMs: Date.now() - startedAt,
      ok: Boolean(verified?.ok),
      status: Number(verified?.status || 200),
    });

    if (!verified?.ok) {
      return {
        error: verified?.reason || 'API Key Fixprom tidak dapat diverifikasi.',
        status: Number(verified?.status) || 401,
      };
    }
    if (!verified.planActive) {
      return {
        error: 'Akses FlowStoryboard Pro hanya tersedia selama langganan Creator Pro atau Studio Business aktif.',
        status: 403,
      };
    }
    if (!verified.userId || !verified.keyId) {
      return {
        error: 'Data akun atau API Key tidak lengkap. Periksa kembali API Key di Developer Tools.',
        status: 503,
      };
    }
    return {
      userId: verified.userId,
      keyId: verified.keyId,
      keyPrefix: verified.keyPrefix,
      planTier: verified.planTier,
      isPro: true,
      authMethod: 'apikey',
    };
  } catch (error) {
    const timedOut = controller.signal.aborted || error?.name === 'AbortError' || error?.name === 'TimeoutError';
    console.error('[oauth] Developer API Key verification failed', {
      durationMs: Date.now() - startedAt,
      errorName: error?.name || 'unknown_error',
      timedOut,
    });
    return {
      error: timedOut
        ? 'Server verifikasi Fixprom tidak merespons tepat waktu. API Key belum dinyatakan salah atau dicabut. Silakan coba lagi setelah layanan stabil.'
        : 'Verifikasi API Key gagal karena layanan server sementara tidak tersedia. Silakan coba lagi.',
      status: 503,
    };
  } finally {
    if (deadlineTimer) clearTimeout(deadlineTimer);
  }
}

async function verifyDeveloperApiKeyById(keyId) {
  try {
    return await verifyDeveloperApiKey({ keyId });
  } catch (error) {
    console.error('[oauth] Developer API Key status recheck failed:', error?.name || 'unknown_error');
    return {
      ok: false,
      status: 503,
      reason: 'Server Fixprom belum dapat memeriksa kembali status API Key. Silakan coba ulangi koneksi.',
    };
  }
}

function appLabel(uri) {
  if (!isAllowedRedirect(uri)) return 'aplikasi Anda';
  if (GEMINI_CALLBACK.test(uri)) return 'Gemini';
  const url = new URL(uri);
  if (url.hostname === 'chatgpt.com') return 'ChatGPT';
  if (url.hostname === 'claude.ai' || url.hostname === 'claude.com') return 'Claude';
  return url.host;
}

function consentPage(title, content) {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} · Fixprom</title>
  <style>
    * {box-sizing:border-box}
    body {margin:0; min-height:100vh; min-height:100svh; display:grid; place-items:center; padding:16px;
      background:#0b0b0e; color:#fafafa; font:15px/1.55 system-ui,sans-serif; color-scheme:dark}
    main {width:min(100%,420px); min-width:0; padding:clamp(22px,6vw,34px); background:#151518;
      border:1px solid #2b2b31; border-radius:20px; box-shadow:0 16px 48px #0003}
    header {display:flex; align-items:center; gap:9px; font-size:19px; font-weight:700; letter-spacing:-.5px}
    img {border-radius:8px}
    h1 {font-size:24px; line-height:1.25; letter-spacing:-.7px; margin:26px 0 10px; overflow-wrap:anywhere}
    p {margin:0; color:#bababf}
    .row {display:flex; justify-content:space-between; flex-wrap:wrap; align-items:baseline; gap:6px; margin:24px 0 8px}
    label {font-weight:600; font-size:14px}
    a {font-size:13px; color:#f7bc58; text-decoration:none}
    a:hover {text-decoration:underline}
    input {display:block; background:#0b0b0e; border:1px solid #48484f; color:inherit; font-size:16px; padding:13px}
    input,.primary {width:100%; border-radius:10px; min-height:48px}
    .primary {display:grid; place-items:center; margin-top:20px; padding:12px; background:#ffb338; color:#1b1101;
      font:inherit; font-weight:650; border:none; cursor:pointer}
    .primary:hover {background:#ffc35e; text-decoration:none}
    .primary:disabled {cursor:wait}
    :focus-visible {outline:2px solid #ffbc4c; outline-offset:3px}
    .cancel {display:block; width:fit-content; margin:16px auto 0; color:#c7c7cd; font-size:14px}
    .error,[role=status]:not(:empty) {color:#ffb0a8; margin-top:12px; font-size:14px}
  </style>
</head>
<body><main>
  <header><img src="/fixprom-icon-2026.png" alt="" width="32" height="32">Fixprom</header>
  <h1>${escapeHtml(title)}</h1>
  ${content}
</main></body></html>`;
}

export function renderForm(params = {}, error = '', _clientMeta = {}, nonce = '') {
  const app = appLabel(params.redirect_uri);
  const cancel = isAllowedRedirect(params.redirect_uri) ? new URL(params.redirect_uri) : null;
  if (cancel) {
    cancel.searchParams.set('error', 'access_denied');
    if (params.state) cancel.searchParams.set('state', params.state);
    cancel.searchParams.set('iss', ISSUER);
  }
  return consentPage('Hubungkan ke ' + app, `
    <p>Izinkan ${escapeHtml(app)} menggunakan FlowStoryboard Pro untuk membuat ide dan storyboard.</p>
    <form method="POST" action="/api/oauth/authorize" id="oauth-form">
      <input type="hidden" name="handoff" value="page">
      <input type="hidden" name="client_id" value="${escapeHtml(params.client_id || '')}">
      <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirect_uri || '')}">
      <input type="hidden" name="state" value="${escapeHtml(params.state || '')}">
      <input type="hidden" name="code_challenge" value="${escapeHtml(params.code_challenge || '')}">
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(params.code_challenge_method || '')}">
      <input type="hidden" name="scope" value="${escapeHtml(params.scope || DEFAULT_OAUTH_SCOPE)}">
      <input type="hidden" name="resource" value="${escapeHtml(params.resource || RESOURCE)}">
      <input type="hidden" name="auth_mode" value="apikey">
      <div class="row">
        <label for="api_key">API Key Fixprom</label>
        <a href="/#/developer-tools" target="_blank" rel="noopener noreferrer">Dapatkan API Key</a>
      </div>
      <input type="password" id="api_key" name="api_key" placeholder="fxp_…"
        autocomplete="off" spellcheck="false" required>
      ${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : ''}
      <p id="oauth-submit-status" role="status" aria-live="polite"></p>
      <button class="primary" id="oauth-submit" type="submit">Izinkan akses</button>
      ${cancel ? `<a class="cancel" href="${escapeHtml(cancel.href)}">Batal</a>` : ''}
    </form>
    <script nonce="${escapeHtml(nonce)}">
      const form = document.getElementById('oauth-form');
      const key = document.getElementById('api_key');
      const button = document.getElementById('oauth-submit');
      const status = document.getElementById('oauth-submit-status');
      let timer;
      function resetForm(message = '') {
        clearTimeout(timer);
        button.disabled = false;
        button.removeAttribute('aria-busy');
        button.textContent = message ? 'Coba lagi' : 'Izinkan akses';
        status.textContent = message;
      }
      window.addEventListener('pageshow', (event) => {
        if (event.persisted) {
          key.value = '';
          resetForm();
        }
      });
      form.addEventListener('submit', (event) => {
        if (button.disabled) return event.preventDefault();
        key.value = key.value.trim();
        if (!key.reportValidity()) return event.preventDefault();
        form.querySelector('[role=alert]')?.remove();
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        button.textContent = 'Menghubungkan…';
        status.textContent = '';
        timer = setTimeout(() => resetForm('Verifikasi belum selesai. Silakan coba lagi.'), 32000);
      });
    </script>`);
}

function sendHandoff(res, callback) {
  const nonce = randomId();
  setConsentSecurityHeaders(res, nonce);
  const app = appLabel(callback.origin + callback.pathname);
  return res.status(200).end(consentPage('API Key terverifikasi', `
    <p>Mengalihkan ke ${escapeHtml(app)}…</p>
    <a id="continue" class="primary" href="${escapeHtml(callback.href)}">Lanjut ke ${escapeHtml(app)}</a>
    <script nonce="${nonce}">window.location.replace(document.getElementById('continue').href)</script>`));
}

function sendConsentForm(res, params = {}, error = '', clientMeta = {}, status = 200) {
  const nonce = randomId();
  setConsentSecurityHeaders(res, nonce);
  return res.status(status).end(renderForm(params, error, clientMeta, nonce));
}

function renderOAuthErrorPage(title, message) {
  return consentPage(title, `<p role="alert">${escapeHtml(message)}</p>`);
}


function sendOAuthErrorPage(res, status, title, message) {
  setConsentSecurityHeaders(res);
  return res.status(status).end(renderOAuthErrorPage(title, message));
}

export default async function handler(req, res) {
  cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  const url = req.url || '';
  const action = req.query?.action || '';
  const signingSecret = getSigningSecret();
  if (!signingSecret) {
    if (url.includes('/authorize') || action === 'authorize') {
      return sendOAuthErrorPage(
        res,
        503,
        'Otorisasi Fixprom belum tersedia',
        'Layanan otorisasi sedang mengalami gangguan konfigurasi. API Key Anda belum diperiksa. Coba kembali beberapa saat lagi atau hubungi admin Fixprom.'
      );
    }
    return res.status(503).json({
      error: 'server_misconfigured',
      error_description: 'Layanan OAuth belum siap. Periksa konfigurasi signing secret server Fixprom.',
    });
  }
  const now = Math.floor(Date.now() / 1000);

  // ── 0. Discovery: ChatGPT Plugin Manifest /.well-known/ai-plugin.json ───────
  if (url.includes('ai-plugin.json') || action === 'ai-plugin') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json({
      schema_version: 'v1',
      name_for_human: 'Fixprom - FlowStoryboard Pro',
      name_for_model: 'flowstoryboard_pro',
      description_for_human:
        '9-panel storyboard image & dynamic video prompt generator for Google Flow, Veo 2 & Kling',
      description_for_model:
        'Generate professional 9-panel storyboard image prompts and dynamic continuous video sequences for Google Flow & Veo 2.',
      auth: { type: 'oauth' },
      api: { type: 'openapi', url: `${ISSUER}/fixprom-openapi.json` },
      logo_url: `${ISSUER}/fixprom-icon.png`,
      contact_email: 'afrizalfirdaus277@gmail.com',
      legal_info_url: ISSUER,
    });
  }

  // ── 1. Discovery: RFC 9728 Protected Resource ─────────────────────────────
  if (url.includes('protected-resource') || action === 'protected-resource') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).json({
      resource: RESOURCE,
      resource_name: 'Fixprom - FlowStoryboard-Pro MCP',
      authorization_servers: [ISSUER],
      scopes_supported: ['mcp'],
      bearer_methods_supported: ['header'],
    });
  }

  // ── 2. Discovery: RFC 8414 Authorization Server ───────────────────────────
  if (
    url.includes('authorization-server') ||
    url.includes('openid-configuration') ||
    action === 'discovery'
  ) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).json({
      issuer: ISSUER,
      authorization_endpoint: `${ISSUER}/api/oauth/authorize`,
      token_endpoint: `${ISSUER}/api/oauth/token`,
      registration_endpoint: `${ISSUER}/api/oauth/register`,
      scopes_supported: ['mcp', 'offline_access'],
      response_types_supported: ['code'],
      response_modes_supported: ['query'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_methods_supported: ['none', 'client_secret_post'],
      code_challenge_methods_supported: ['S256'],
      authorization_response_iss_parameter_supported: true,
      service_documentation: `${ISSUER}/#/developer-tools`,
    });
  }

  // ── 3. Dynamic Client Registration (RFC 7591): POST /api/oauth/register ────
  if (url.includes('/register') || action === 'register') {
    if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    const body = getParsedBody(req);
    const uris = Array.isArray(body.redirect_uris) ? body.redirect_uris : [];
    if (!uris.length || uris.length > 10 || !uris.every((u) => typeof u === 'string' && isAllowedRedirect(u))) {
      return res.status(400).json({
        error: 'invalid_redirect_uri',
        error_description:
          'redirect_uri tidak terdaftar pada allowlist callback resmi ChatGPT / Gemini / Claude / Loopback.',
      });
    }

    const gemini = uris.some(uri => GEMINI_CALLBACK.test(uri));
    if (gemini && !uris.every(uri => GEMINI_CALLBACK.test(uri))) {
      return res.status(400).json({ error: 'invalid_redirect_uri' });
    }
    const name = String(body.client_name || (gemini ? 'Gemini' : 'MCP Connector')).slice(0, 80);
    const secret = body.token_endpoint_auth_method === 'client_secret_post' ? randomId(32) : null;
    const exp = now + 365 * 86400;
    res.setHeader('Cache-Control', 'no-store');
    const clientId = signJwt(
      { typ: 'client', ru: uris, name, iat: now, exp, ...(secret && { secretHash: sha256hex(secret) }) },
      signingSecret,
      'client'
    );

    return res.status(201).json({
      client_id: clientId,
      client_id_issued_at: now,
      client_name: name,
      redirect_uris: uris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: secret ? 'client_secret_post' : 'none',
      ...(secret && { client_secret: secret, client_secret_expires_at: exp }),
      scope: DEFAULT_OAUTH_SCOPE,
    });
  }

  // ── 4. Token Exchange: POST /api/oauth/token ──────────────────────────────
  if (url.includes('/token') || action === 'token') {
    if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');

    const body = getParsedBody(req);
    const grantType = body.grant_type || req.query?.grant_type;

    // Grant 1: authorization_code (OAuth 2.1 mandatory PKCE S256 + single-use jti + redirect_uri & client_id binding)
    if (grantType === 'authorization_code') {
      const codeStr = body.code || req.query?.code;
      const verifier = body.code_verifier || req.query?.code_verifier;
      const redirectUri = body.redirect_uri || req.query?.redirect_uri;
      const tokenClientId = String(body.client_id || req.query?.client_id || '').trim();
      const tokenResource = String(body.resource || req.query?.resource || RESOURCE).trim();

      if (tokenResource !== RESOURCE) {
        return res.status(400).json({
          error: 'invalid_target',
          error_description: 'Resource token harus sama dengan resource MCP Fixprom.',
        });
      }

      if (!codeStr) {
        return res.status(400).json({ error: 'invalid_request', error_description: 'Missing code.' });
      }

      let codePayload;
      try {
        codePayload = verifyJwt(codeStr, signingSecret, 'code');
      } catch (err) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: `Kode otorisasi tidak valid atau telah kedaluwarsa (${err.message}).`,
        });
      }

      if (codePayload.cidHash) {
        if (!tokenClientId || !safeEqual(codePayload.cidHash, sha256hex(tokenClientId))) {
          return res.status(400).json({ error: 'invalid_client' });
        }
        codePayload.cid = tokenClientId;
      }
      if (!validTokenClient(codePayload.cid, body, signingSecret)) {
        return res.status(400).json({ error: 'invalid_client' });
      }
      const codeResource = String(codePayload.resource || RESOURCE);
      const grantedScope = normalizeOAuthScope(codePayload.scope || DEFAULT_OAUTH_SCOPE);
      if (codeResource !== tokenResource || !grantedScope) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'Resource atau scope pada kode otorisasi tidak cocok.',
        });
      }

      // Single-use authorization code enforcement (RFC 6749 §4.1.2 / OAuth 2.1)
      pruneConsumedAuthCodes();
      if (!codePayload.jti || consumedAuthCodes.has(codePayload.jti)) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'Kode otorisasi sudah pernah digunakan (replay ditolak).',
        });
      }

      // Mandatory redirect_uri match when bound in authorization code
      if (!redirectUri || !codePayload.ru || codePayload.ru !== redirectUri) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'redirect_uri wajib disertakan dan harus persis cocok dengan permintaan authorize.',
        });
      }

      // Enforce client_id binding when bound in authorization code
      if (codePayload.cid) {
        if (
          (looksLikeRegisteredClientJwt(codePayload.cid) && tokenClientId !== codePayload.cid) ||
          (tokenClientId && tokenClientId !== codePayload.cid)
        ) {
          return res.status(400).json({
            error: 'invalid_grant',
            error_description: 'client_id tidak cocok dengan pemilik kode otorisasi.',
          });
        }
      }

      // Mandatory OAuth 2.1 PKCE S256 verification (never optional)
      if (!codePayload.cc || !PKCE_CHALLENGE_RE.test(String(codePayload.cc))) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'Kode otorisasi tidak memiliki code_challenge PKCE S256 yang valid.',
        });
      }
      if (!verifier || !PKCE_VERIFIER_RE.test(String(verifier))) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'code_verifier wajib ada dan sesuai standar PKCE RFC 7636.',
        });
      }
      const computedChallenge = pkceS256(String(verifier));
      if (!safeEqual(computedChallenge, codePayload.cc)) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'PKCE verification failed: code_verifier tidak cocok dengan code_challenge.',
        });
      }

      if (!codePayload.kid) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'Token OAuth tidak terikat ke API Key Developer Tools.',
        });
      }

      // Atomically mark the code jti consumed BEFORE issuing tokens (shared across serverless instances)
      const claim = await claimAuthCodeJti(
        String(codePayload.jti),
        (Number(codePayload.exp) || now + 120) * 1000
      );
      if (claim === 'replay') {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'Kode otorisasi sudah pernah digunakan (replay ditolak).',
        });
      }
      if (claim === 'unavailable') {
        return res.status(503).json({
          error: 'temporarily_unavailable',
          error_description: 'Layanan verifikasi kode otorisasi sementara tidak tersedia. Silakan coba lagi.',
        });
      }

      const codeKey = await verifyDeveloperApiKeyById(String(codePayload.kid));
      if (!codeKey.ok && Number(codeKey.status) >= 500) {
        return res.status(503).json({
          error: 'temporarily_unavailable',
          error_description: codeKey.reason || 'Layanan verifikasi API Key sementara tidak tersedia.',
        });
      }
      if (!codeKey.ok || codeKey.userId !== String(codePayload.sub)) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: codeKey.reason || 'API Key asal kode otorisasi tidak aktif.',
        });
      }
      if (!codeKey.planActive) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'Langganan Creator Pro / Studio Business tidak aktif atau telah berakhir.',
        });
      }

      const access_token = signJwt(
        {
          typ: 'access',
          sub: codePayload.sub,
          kid: codePayload.kid,
          aud: tokenResource,
          key_type: codePayload.key_type || 'fixprom',
          scope: 'mcp',
          iat: now,
          exp: now + 3600,
        },
        signingSecret,
        'access'
      );

      const refresh_token = grantedScope.split(' ').includes('offline_access')
        ? signJwt(
            {
              typ: 'refresh',
              sub: codePayload.sub,
              kid: codePayload.kid,
              cid: codePayload.cid || null,
              resource: tokenResource,
              key_type: codePayload.key_type || 'fixprom',
              scope: grantedScope,
              iat: now,
              exp: now + 30 * 86400,
            },
            signingSecret,
            'refresh'
          )
        : null;

      return res.status(200).json({
        access_token,
        token_type: 'Bearer',
        expires_in: 3600,
        ...(refresh_token ? { refresh_token } : {}),
        scope: grantedScope,
      });
    }

    // Grant 2: refresh_token
    if (grantType === 'refresh_token') {
      const refreshStr = body.refresh_token || req.query?.refresh_token;
      const tokenClientId = String(body.client_id || req.query?.client_id || '').trim();
      const tokenResource = String(body.resource || req.query?.resource || RESOURCE).trim();
      if (tokenResource !== RESOURCE) {
        return res.status(400).json({
          error: 'invalid_target',
          error_description: 'Resource token harus sama dengan resource MCP Fixprom.',
        });
      }
      if (!refreshStr) {
        return res.status(400).json({ error: 'invalid_request', error_description: 'Missing refresh_token.' });
      }

      let refreshPayload;
      try {
        refreshPayload = verifyJwt(refreshStr, signingSecret, 'refresh');
      } catch {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'Refresh token tidak valid atau kedaluwarsa.',
        });
      }

      if (refreshPayload.cid && tokenClientId && tokenClientId !== refreshPayload.cid) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'client_id tidak cocok dengan refresh token.',
        });
      }
      if (!validTokenClient(refreshPayload.cid, body, signingSecret)) {
        return res.status(400).json({ error: 'invalid_client' });
      }
      const refreshResource = String(refreshPayload.resource || RESOURCE);
      const refreshScope = normalizeOAuthScope(refreshPayload.scope || DEFAULT_OAUTH_SCOPE);
      if (refreshResource !== tokenResource || !refreshScope) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'Resource atau scope refresh token tidak cocok.',
        });
      }

      if (!refreshPayload.kid) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'Refresh token tidak terikat ke API Key Developer Tools.',
        });
      }
      const refreshKey = await verifyDeveloperApiKeyById(String(refreshPayload.kid));
      if (!refreshKey.ok && Number(refreshKey.status) >= 500) {
        return res.status(503).json({
          error: 'temporarily_unavailable',
          error_description: refreshKey.reason || 'Layanan verifikasi API Key sementara tidak tersedia.',
        });
      }
      if (!refreshKey.ok || refreshKey.userId !== String(refreshPayload.sub)) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: refreshKey.reason || 'API Key asal refresh token tidak aktif.',
        });
      }
      if (!refreshKey.planActive) {
        return res.status(400).json({
          error: 'invalid_grant',
          error_description: 'Langganan Creator Pro / Studio Business tidak aktif atau telah berakhir.',
        });
      }

      const newAccessToken = signJwt(
        {
          typ: 'access',
          sub: refreshPayload.sub,
          kid: refreshPayload.kid,
          aud: tokenResource,
          key_type: refreshPayload.key_type || 'fixprom',
          scope: 'mcp',
          iat: now,
          exp: now + 3600,
        },
        signingSecret,
        'access'
      );

      const newRefreshToken = signJwt(
        {
          typ: 'refresh',
          sub: refreshPayload.sub,
          kid: refreshPayload.kid,
          cid: refreshPayload.cid || null,
          resource: tokenResource,
          key_type: refreshPayload.key_type || 'fixprom',
          scope: refreshScope,
          iat: now,
          exp: now + 30 * 86400,
        },
        signingSecret,
        'refresh'
      );

      return res.status(200).json({
        access_token: newAccessToken,
        token_type: 'Bearer',
        expires_in: 3600,
        refresh_token: newRefreshToken,
        scope: refreshScope,
      });
    }

    return res.status(400).json({
      error: 'unsupported_grant_type',
      error_description: 'Hanya authorization_code dan refresh_token yang didukung.',
    });
  }

  // ── 5. Authorize Endpoint: GET / POST /api/oauth/authorize ─────────────────
  const params = {
    client_id: req.query?.client_id || '',
    redirect_uri: req.query?.redirect_uri || '',
    state: req.query?.state || '',
    code_challenge: req.query?.code_challenge || '',
    code_challenge_method: req.query?.code_challenge_method || 'S256',
    scope: req.query?.scope || DEFAULT_OAUTH_SCOPE,
    resource: req.query?.resource || RESOURCE,
  };

  if (req.method === 'POST') {
    const body = getParsedBody(req);
    const rawKey = String(body.api_key || '').trim();
    const clientId = String(body.client_id || params.client_id || '').trim();
    const redirectUri = String(body.redirect_uri || params.redirect_uri || '').trim();
    const stateParam = String(body.state || params.state || '').trim();
    const codeChallenge = String(body.code_challenge || params.code_challenge || '').trim();
    const codeChallengeMethod = String(
      body.code_challenge_method || params.code_challenge_method || 'S256'
    ).trim();
    const requestedScope = normalizeOAuthScope(body.scope || params.scope || DEFAULT_OAUTH_SCOPE);
    const requestedResource = String(body.resource || params.resource || RESOURCE).trim();

    const formParams = {
      client_id: clientId,
      redirect_uri: redirectUri,
      state: stateParam,
      code_challenge: codeChallenge,
      code_challenge_method: codeChallengeMethod,
      scope: requestedScope || DEFAULT_OAUTH_SCOPE,
      resource: requestedResource,
    };

    if (!isAllowedRedirect(redirectUri)) {
      return sendOAuthErrorPage(
        res,
        400,
        'Alamat callback tidak diizinkan',
        'Aplikasi peminta mengirim alamat callback yang tidak terdaftar. Tutup halaman ini dan periksa kembali konfigurasi konektor MCP.'
      );
    }
    if (!requestedScope) {
      return sendOAuthErrorPage(res, 400, 'Scope OAuth tidak didukung', 'Fixprom hanya menerima scope mcp dan offline_access.');
    }
    if (requestedResource !== RESOURCE) {
      return sendOAuthErrorPage(res, 400, 'Resource OAuth tidak cocok', 'Koneksi ini harus menggunakan resource https://www.fixprom.com/api/mcp.');
    }

    const clientCheck = resolveRegisteredClient(clientId, signingSecret);
    if (!clientCheck.ok || (GEMINI_CALLBACK.test(redirectUri) && !clientCheck.isRegisteredJwt)) {
      return sendOAuthErrorPage(
        res,
        400,
        'Identitas aplikasi tidak valid',
        'Identitas aplikasi peminta tidak dapat diverifikasi. Hapus konektor yang gagal lalu tambahkan kembali dari aplikasi AI Anda.'
      );
    }
    if (
      clientCheck.isRegisteredJwt &&
      Array.isArray(clientCheck.redirectUris) &&
      !clientCheck.redirectUris.includes(redirectUri)
    ) {
      return sendOAuthErrorPage(
        res,
        400,
        'Alamat callback tidak cocok',
        'Alamat callback yang dikirim tidak sesuai dengan aplikasi yang terdaftar. Mulai ulang koneksi MCP dari aplikasi AI Anda.'
      );
    }

    // OAuth 2.1 requires PKCE S256 on all authorization code requests
    if (codeChallengeMethod !== 'S256' || !PKCE_CHALLENGE_RE.test(codeChallenge)) {
      return sendOAuthErrorPage(
        res,
        400,
        'Parameter keamanan tidak valid',
        'Permintaan koneksi tidak menyertakan pemeriksaan PKCE S256 yang valid. Tutup halaman ini dan mulai ulang koneksi MCP.'
      );
    }

    let verified;
    if (KEY_RE.test(rawKey)) {
      verified = await verifyApiKey(rawKey);
    } else {
      return sendConsentForm(
        res,
        formParams,
        'Format API Key salah. Salin API Key lengkap yang diawali fxp_ dari Developer Tools → API Key Fixprom.',
        clientCheck
      );
    }

    if (!verified || verified.error) {
      const cleanError = verified?.status === 403
        ? 'Koneksi memerlukan langganan Creator Pro atau Studio Business aktif.'
        : verified?.status === 401
          ? 'API Key tidak valid atau sudah dicabut. Periksa kembali kunci Anda.'
          : 'Verifikasi belum tersedia. Silakan coba lagi.';
      const responseStatus = Number(verified?.status) >= 500 ? 503 : 200;
      return sendConsentForm(res, formParams, cleanError, clientCheck, responseStatus);
    }

    // Generate signed single-use 120-second authorization code bound to client_id, redirect_uri & PKCE S256
    const code = signJwt(
      {
        typ: 'code',
        jti: randomId(),
        sub: verified.userId,
        kid: verified.keyId || null,
        // A Gemini registration includes six callbacks. Keep the signed code small.
        ...(GEMINI_CALLBACK.test(redirectUri) ? { cidHash: sha256hex(clientId) } : { cid: clientId || null }),
        auth_method: verified.authMethod || 'apikey',
        key_type: 'fixprom',
        ru: redirectUri,
        resource: requestedResource,
        scope: requestedScope,
        cc: codeChallenge,
        ccm: 'S256',
        iat: now,
        exp: now + 120,
      },
      signingSecret,
      'code'
    );

    const cb = new URL(redirectUri);
    cb.searchParams.set('code', code);
    if (stateParam) cb.searchParams.set('state', stateParam);
    cb.searchParams.set('iss', ISSUER);

    // Complete the form on Fixprom before starting the provider's redirect chain.
    if (body.handoff === 'page') return sendHandoff(res, cb);
    return res.redirect(302, cb.toString());
  }

  // GET: Validate redirect_uri, registered client_id & PKCE before rendering consent form
  if (!params.redirect_uri || !isAllowedRedirect(params.redirect_uri)) {
    return sendOAuthErrorPage(
      res,
      400,
      'Permintaan otorisasi tidak lengkap',
      'Alamat callback tidak ditemukan atau tidak diizinkan. Tutup halaman ini dan mulai ulang proses koneksi dari Gemini, Claude atau ChatGPT.'
    );
  }

  const getClientCheck = resolveRegisteredClient(params.client_id, signingSecret);
  if (!getClientCheck.ok || (GEMINI_CALLBACK.test(params.redirect_uri) && !getClientCheck.isRegisteredJwt)) {
    return sendOAuthErrorPage(
      res,
      400,
      'Identitas aplikasi tidak valid',
      'Identitas aplikasi peminta tidak dapat diverifikasi. Mulai ulang proses koneksi dari Gemini, Claude atau ChatGPT.'
    );
  }
  if (
    getClientCheck.isRegisteredJwt &&
    Array.isArray(getClientCheck.redirectUris) &&
    !getClientCheck.redirectUris.includes(params.redirect_uri)
  ) {
    return sendOAuthErrorPage(
      res,
      400,
      'Alamat callback tidak cocok',
      'Alamat callback tidak terdaftar untuk aplikasi peminta. Mulai ulang koneksi MCP dari Gemini, Claude atau ChatGPT.'
    );
  }

  if (
    params.code_challenge_method !== 'S256' ||
    !PKCE_CHALLENGE_RE.test(String(params.code_challenge || ''))
  ) {
    return sendOAuthErrorPage(
      res,
      400,
      'Parameter keamanan tidak valid',
      'Permintaan koneksi tidak menyertakan PKCE S256 yang valid. Hapus lalu tambahkan kembali konektor MCP di aplikasi AI Anda.'
    );
  }

  const requestedScope = normalizeOAuthScope(params.scope);
  if (!requestedScope) {
    return sendOAuthErrorPage(res, 400, 'Scope OAuth tidak didukung', 'Fixprom hanya menerima scope mcp dan offline_access.');
  }
  if (String(params.resource || '') !== RESOURCE) {
    return sendOAuthErrorPage(res, 400, 'Resource OAuth tidak cocok', 'Koneksi ini harus menggunakan resource https://www.fixprom.com/api/mcp.');
  }
  params.scope = requestedScope;

  return sendConsentForm(res, params, '', getClientCheck);
}
