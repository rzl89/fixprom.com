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

/**
 * Origin of an already allowlisted redirect_uri, or '' when the URI is not allowlisted.
 * Extends the consent page CSP form-action so the browser may follow the
 * post-verification 302 to the connector callback.
 */
function getAllowedRedirectOrigin(uri) {
  if (!isAllowedRedirect(uri)) return '';
  try {
    return new URL(uri).origin;
  } catch {
    return '';
  }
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

function setConsentSecurityHeaders(res, nonce = '', formActionOrigin = '') {
  const scriptPolicy = nonce ? `'nonce-${nonce}'` : "'none'";
  // Chromium enforces form-action on the whole redirect chain of a form submission. The consent
  // form POSTs to /api/oauth/authorize and the server answers with a 302 to the connector callback
  // (ChatGPT / Claude), so that allowlisted origin must be present or the browser silently blocks
  // the redirect and the page stays on "Memverifikasi API Key...".
  const formAction = formActionOrigin ? `'self' ${formActionOrigin}` : "'self'";
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader(
    'Content-Security-Policy',
    `default-src 'self'; style-src 'unsafe-inline'; script-src ${scriptPolicy}; frame-ancestors 'none'; form-action ${formAction}; base-uri 'none'`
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

export function renderForm(params = {}, error = '', clientMeta = {}, nonce = '') {
  let redirectHost = '';
  try {
    if (params.redirect_uri) {
      redirectHost = new URL(params.redirect_uri).host;
    }
  } catch {
    redirectHost = '';
  }
  const clientName = String(clientMeta?.clientName || '').trim();

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Fixprom — Otorisasi MCP</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Inter', sans-serif;
      background: #09090c;
      color: #e4e4e7;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .card {
      background: #111115;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 20px;
      padding: 32px;
      max-width: 440px;
      width: 100%;
      box-shadow: 0 20px 40px -15px rgba(0,0,0,0.7);
    }
    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 24px;
    }
    .logo-icon {
      width: 42px; height: 42px;
      background: linear-gradient(135deg, #f59e0b, #d97706);
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      font-size: 22px;
      box-shadow: 0 4px 12px rgba(245,158,11,0.25);
    }
    .logo-text h1 { font-size: 18px; font-weight: 700; color: #fff; }
    .logo-text p { font-size: 12px; color: #71717a; margin-top: 1px; }
    h2 { font-size: 16px; font-weight: 600; margin-bottom: 8px; color: #f4f4f5; }
    .desc { font-size: 13px; color: #a1a1aa; margin-bottom: 18px; line-height: 1.6; }
    .client-badge {
      background: rgba(245,158,11,0.08);
      border: 1px solid rgba(245,158,11,0.24);
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 11.5px;
      color: #fde68a;
      margin-bottom: 18px;
      line-height: 1.5;
    }
    label { display: block; font-size: 12px; font-weight: 500; color: #a1a1aa; margin-bottom: 8px; }
    .error {
      background: rgba(239,68,68,0.12);
      border: 1px solid rgba(239,68,68,0.3);
      border-radius: 10px;
      padding: 12px 14px;
      font-size: 12px;
      color: #fca5a5;
      margin-bottom: 18px;
      line-height: 1.5;
    }
    .help { font-size: 11px; color: #71717a; margin-top: 8px; }
    .help a { color: #f59e0b; text-decoration: none; font-weight: 500; }
    .help a:hover { text-decoration: underline; }
    button {
      width: 100%;
      margin-top: 22px;
      padding: 13px;
      background: #f59e0b;
      border: none;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      color: #000;
      cursor: pointer;
      transition: background 0.15s;
    }
    button:hover { background: #fbbf24; }
    button:disabled { opacity: .78; cursor: wait; }
    .form-status { color: #fde68a; font-size: 12px; line-height: 1.5; margin-top: 12px; min-height: 18px; }
    .form-status:empty { display: none; }
    .divider { border-top: 1px solid rgba(255,255,255,0.06); margin: 24px 0; }
    .footnote { font-size: 11px; color: #52525b; text-align: center; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">
      <div class="logo-icon">⚡</div>
      <div class="logo-text">
        <h1>Fixprom</h1>
        <p>FlowStoryboard-Pro MCP Connector</p>
      </div>
    </div>

    <h2>Otorisasi FlowStoryboard Pro — Gemini, ChatGPT &amp; Claude</h2>
    <p class="desc">
      Masukkan API Key <strong>fxp_...</strong> yang sudah diterbitkan di <strong>Developer Tools → API Key</strong>. Server Fixprom akan memeriksa API Key dan status langganan Creator Pro sebelum mengizinkan koneksi.
    </p>

    ${
      redirectHost || clientName
        ? `<div class="client-badge">Aplikasi Peminta: <strong>${escapeHtml(clientName || redirectHost)}</strong>${
            redirectHost ? ` &middot; Tujuan Callback: <code>${escapeHtml(redirectHost)}</code>` : ''
          } &middot; Scope: <code>mcp</code></div>`
        : ''
    }

    ${error ? `<div class="error" role="alert" aria-live="assertive">⚠ ${escapeHtml(error)}</div>` : ''}

    <form method="POST" action="/api/oauth/authorize" id="oauth-form">
      <input type="hidden" name="client_id" value="${escapeHtml(params.client_id || '')}">
      <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirect_uri || '')}">
      <input type="hidden" name="state" value="${escapeHtml(params.state || '')}">
      <input type="hidden" name="code_challenge" value="${escapeHtml(params.code_challenge || '')}">
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(params.code_challenge_method || '')}">
      <input type="hidden" name="scope" value="${escapeHtml(params.scope || DEFAULT_OAUTH_SCOPE)}">
      <input type="hidden" name="resource" value="${escapeHtml(params.resource || RESOURCE)}">
      <input type="hidden" name="auth_mode" value="apikey">

      <label for="api_key">Fixprom Developer API Key (Format: fxp_...)</label>
      <input
        type="password"
        id="api_key"
        name="api_key"
        placeholder="fxp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
        autocomplete="off"
        spellcheck="false"
        required
        autofocus
        style="width:100%;background:#09090c;border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:12px 14px;font-size:13px;color:#f4f4f5;outline:none;margin-bottom:12px;"
      >
      <p class="help">
        Gunakan key aktif dari integrasi Developer Tools Anda. API Key hanya ditampilkan <strong>1× saat dibuat</strong> — jika lupa atau gagal verifikasi, buka <a href="https://www.fixprom.com/#/developer-tools" target="_blank" rel="noopener noreferrer">Developer Tools Fixprom → API Key</a> lalu klik <strong>Rotasi Key Baru</strong>.
      </p>

      <button id="oauth-submit" type="submit">Verifikasi &amp; Izinkan Akses</button>
      <p id="oauth-submit-status" class="form-status" role="status" aria-live="polite"></p>
    </form>
    <script nonce="${escapeHtml(nonce)}">
      (function () {
        const form = document.getElementById('oauth-form');
        const button = document.getElementById('oauth-submit');
        const status = document.getElementById('oauth-submit-status');
        if (!form || !button || !status) return;
        const IDLE_LABEL = 'Verifikasi & Izinkan Akses';
        const timers = [];
        function clearTimers() {
          while (timers.length) window.clearTimeout(timers.pop());
        }
        function resetForm(label, message) {
          clearTimers();
          form.dataset.submitting = 'false';
          button.disabled = false;
          button.removeAttribute('aria-busy');
          button.textContent = label || IDLE_LABEL;
          status.textContent = message || '';
        }
        // Returning via back/forward cache must not leave the button stuck in the loading state.
        window.addEventListener('pageshow', function (event) {
          if (event.persisted) resetForm();
        });
        form.addEventListener('submit', function (event) {
          if (!form.reportValidity()) {
            event.preventDefault();
            return;
          }
          if (form.dataset.submitting === 'true') {
            event.preventDefault();
            return;
          }
          form.dataset.submitting = 'true';
          button.disabled = true;
          button.setAttribute('aria-busy', 'true');
          button.textContent = 'Memverifikasi API Key...';
          status.textContent = 'Sedang memeriksa API Key dan status langganan. Jangan tutup halaman ini.';
          timers.push(window.setTimeout(function () {
            if (form.dataset.submitting !== 'true') return;
            status.textContent = 'Masih menunggu respons server atau pengalihan ke aplikasi. Jika halaman tidak berpindah, tunggu sebentar.';
          }, 12000));
          timers.push(window.setTimeout(function () {
            if (form.dataset.submitting !== 'true') return;
            resetForm('Coba Lagi', 'Halaman belum berpindah otomatis. Tekan Coba Lagi untuk mengirim ulang, atau mulai ulang koneksi dari aplikasi AI Anda.');
          }, 25000));
        });
      })();
    </script>

    <div class="divider"></div>
    <p class="footnote">
      Otentikasi aman berbasis OAuth 2.1 + PKCE S256.<br>
      Kunci Anda diverifikasi langsung via SHA-256 tanpa disimpan mentah.
    </p>
  </div>
</body>
</html>`;
}


function sendConsentForm(res, params = {}, error = '', clientMeta = {}, status = 200) {
  const nonce = randomId();
  setConsentSecurityHeaders(res, nonce, getAllowedRedirectOrigin(params.redirect_uri));
  return res.status(status).end(renderForm(params, error, clientMeta, nonce));
}

function renderOAuthErrorPage(title, message) {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Fixprom — Otorisasi MCP</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #09090c; color: #e4e4e7; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
    main { width: 100%; max-width: 440px; padding: 28px; border: 1px solid rgba(255,255,255,.1); border-radius: 18px; background: #111115; }
    h1 { font-size: 19px; margin: 0 0 12px; color: #fff; }
    p { font-size: 13px; line-height: 1.65; color: #a1a1aa; }
    a { color: #fbbf24; text-decoration: none; }
    .status { margin-top: 18px; padding: 12px; border-radius: 10px; background: rgba(239,68,68,.12); border: 1px solid rgba(239,68,68,.28); color: #fecaca; font-size: 12px; }
  </style>
</head>
<body><main>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(message)}</p>
  <div class="status">Kode respons: layanan otorisasi tidak dapat menyelesaikan permintaan.</div>
  <p>Anda dapat kembali ke <a href="https://www.fixprom.com/#/developer-tools">Developer Tools Fixprom</a> untuk memeriksa API Key dan status layanan.</p>
</main></body></html>`;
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
      const safeError = String(verified?.error || '');
      const cleanError = /vercel authentication/i.test(safeError)
        ? 'Verifikasi ke server Fixprom gagal sementara, silakan coba lagi atau cek konfigurasi server.'
        : safeError ||
          'API Key Fixprom salah atau sudah dicabut — buat key baru di Developer Tools → API Key.';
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
        cid: clientId || null,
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
