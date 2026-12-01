/**
 * Fixprom OAuth 2.1, RFC 8414, RFC 7591 & RFC 7636 Gateway
 * Production-hardened Authorization Server for ChatGPT & Claude MCP Connectors
 *
 * Implements:
 * 1. GET  /.well-known/oauth-protected-resource
 * 2. GET  /.well-known/oauth-authorization-server & openid-configuration
 * 3. POST /api/oauth/register   → RFC 7591 Dynamic Client Registration with strict redirect allowlist
 * 4. GET  /api/oauth/authorize  → Secure Authorize form (Requires Fixprom Pro API Key fxp_...)
 * 5. POST /api/oauth/authorize  → Verifies API key, binds PKCE S256 code_challenge, issues signed 120s code
 * 6. POST /api/oauth/token      → Verifies PKCE S256 code_verifier, issues signed HS256 access & refresh tokens
 */

import { createClient } from '@supabase/supabase-js';
import {
  signJwt,
  verifyJwt,
  pkceS256,
  safeEqual,
  randomId,
  sha256hex,
  PKCE_VERIFIER_RE,
} from '../src/lib/flowstoryboard/crypto.mjs';
import {
  getSigningSecret,
  recordApiKeyUse,
} from '../src/lib/flowstoryboard/security.mjs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

const adminSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);

const ISSUER = 'https://www.fixprom.com';
const RESOURCE = 'https://www.fixprom.com/api/mcp';
const SIGNING_SECRET = getSigningSecret();

const KEY_RE = /^fxp_[0-9a-f]{64}$/;
const FSB_KEY_RE = /^fsb_[0-9a-f]{64}$/;
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);
const DEFAULT_ALLOWED_REDIRECTS = [
  'https://chatgpt.com/aip/plugin-*/oauth/callback',
  'https://chatgpt.com/api/v1/plugins/*/oauth/callback',
  'https://chatgpt.com/aip/*/oauth/callback',
  'https://chatgpt.com/*',
  'https://claude.ai/api/mcp/oauth/callback',
  'https://claude.ai/*',
];

export function isAllowedRedirect(uri) {
  let u;
  try { u = new URL(uri); } catch { return false; }
  if (u.username || u.password || u.hash) return false;
  if (u.protocol === 'http:' && LOOPBACK.has(u.hostname)) return true; // dev/inspector
  if (u.protocol !== 'https:') return false;

  for (const p of DEFAULT_ALLOWED_REDIRECTS) {
    if (p.endsWith('*')) {
      const prefix = p.slice(0, -1);
      if (u.href.startsWith(prefix) && u.href.length >= prefix.length) return true;
    } else if (u.href === p) return true;
  }
  return false;
}

function cors(req, res) {
  const origin = String(req.headers.origin || '');
  if (/^https:\/\/(chatgpt\.com|claude\.ai|claude\.com)$/.test(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, MCP-Protocol-Version, MCP-Session-ID');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate');
  }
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

async function verifyApiKey(rawKey, req) {
  if (!KEY_RE.test(rawKey)) return { error: 'Format API Key salah.' };
  const hash = sha256hex(rawKey);

  const { data: keyRow, error: keyErr } = await adminSupabase
    .from('api_keys')
    .select('id, user_id, key_prefix, is_active')
    .eq('key_hash', hash)
    .eq('is_active', true)
    .maybeSingle();

  if (keyErr || !keyRow) {
    return { error: 'API Key tidak valid atau telah dicabut di dashboard.' };
  }

  const { data: profile } = await adminSupabase
    .from('profiles')
    .select('id, plan_tier, subscription_expires_at, credits_balance')
    .eq('id', keyRow.user_id)
    .maybeSingle();

  const isPro = profile?.plan_tier === 'pro' &&
    (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
  const hasCredits = (profile?.credits_balance || 0) > 0;

  if (!isPro && !hasCredits) {
    return { error: 'Kuota kredit habis atau status Creator Pro tidak aktif di Fixprom.' };
  }

  recordApiKeyUse(adminSupabase, keyRow);

  return {
    userId: keyRow.user_id,
    keyId: String(keyRow.id),
    keyPrefix: keyRow.key_prefix || null,
    planTier: profile?.plan_tier || 'free',
    isPro,
    authMethod: 'apikey',
  };
}

async function verifyFlowStoryboardKey(rawKey) {
  if (!FSB_KEY_RE.test(rawKey)) return { error: 'Format fsb_ API Key tidak valid.' };
  const { data: keyRow, error } = await adminSupabase.from('flowstoryboard_api_keys').select('id, user_id, key_prefix, is_active').eq('key_hash', sha256hex(rawKey)).eq('is_active', true).maybeSingle();
  if (error || !keyRow) return { error: 'fsb_ API Key tidak valid atau telah dicabut.' };
  const { data: profile } = await adminSupabase.from('profiles').select('plan_tier, subscription_expires_at').eq('id', keyRow.user_id).maybeSingle();
  const isPro = profile?.plan_tier === 'pro' && (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
  if (!isPro) return { error: 'Langganan Creator Pro tidak aktif. Perpanjang langganan di Fixprom.' };
  adminSupabase.from('flowstoryboard_api_keys').update({ last_used_at: new Date().toISOString() }).eq('id', keyRow.id).then(() => {}, () => {});
  return { userId: keyRow.user_id, keyId: String(keyRow.id), keyType: 'flowstoryboard', planTier: 'pro', isPro: true, authMethod: 'fsb_apikey' };
}
async function verifyEmailPasswordPro(email, password) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');
  if (!cleanEmail || !cleanPassword) {
    return { error: 'Email dan kata sandi Fixprom wajib diisi.' };
  }

  const userSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: signInData, error: signInErr } = await userSupabase.auth.signInWithPassword({
    email: cleanEmail,
    password: cleanPassword,
  });

  if (signInErr || !signInData?.user) {
    return { error: 'Email atau kata sandi akun Fixprom salah.' };
  }

  const userId = signInData.user.id;
  const { data: profile } = await adminSupabase
    .from('profiles')
    .select('id, plan_tier, subscription_expires_at, credits_balance')
    .eq('id', userId)
    .maybeSingle();

  const isPro = profile?.plan_tier === 'pro' &&
    (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
  const hasCredits = (profile?.credits_balance || 0) > 0;

  if (!isPro) {
    return { error: 'Akses ditolak: Akun Anda bukan Creator Pro aktif. Upgrade ke Creator Pro di fixprom.com/#/pricing untuk menggunakan plugin.' };
  }
  if (!hasCredits) {
    return { error: 'Kredit AI akun Anda habis. Silakan top-up atau perpanjang Creator Pro di fixprom.com/#/pricing.' };
  }

  // Associate the active API key with OAuth tokens so revocation also invalidates the token.
  const { data: activeKey } = await adminSupabase
    .from('api_keys')
    .select('id, user_id, is_active')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle();


  return {
    userId,
    keyId: activeKey ? String(activeKey.id) : null,
    planTier: profile.plan_tier,
    isPro: true,
    authMethod: 'password',
  };
}

function renderForm(params, error = '') {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Fixprom — Otorisasi ChatGPT & MCP</title>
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
    .desc { font-size: 13px; color: #a1a1aa; margin-bottom: 24px; line-height: 1.6; }
    label { display: block; font-size: 12px; font-weight: 500; color: #a1a1aa; margin-bottom: 8px; }
    input[type="text"] {
      width: 100%;
      background: #09090c;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 10px;
      padding: 12px 14px;
      font-size: 13px;
      color: #f4f4f5;
      font-family: 'SF Mono', 'Fira Code', monospace;
      outline: none;
      transition: border-color 0.15s;
    }
    input[type="text"]:focus { border-color: rgba(245,158,11,0.6); }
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

    <h2>Login Creator Pro — ChatGPT &amp; Claude</h2>
    <p class="desc">
      Masuk dengan <strong>akun Fixprom Creator Pro</strong> (atau API Key <code style="color: #f59e0b;">fsb_...</code>). Pengguna bukan Pro tidak dapat menggunakan plugin ini. IP perangkat Anda dicatat untuk keamanan akun.
    </p>

    ${error ? `<div class="error">⚠ ${escapeHtml(error)}</div>` : ''}

    <form method="POST" action="/api/oauth/authorize" id="oauth-form">
      <input type="hidden" name="client_id" value="${escapeHtml(params.client_id || '')}">
      <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirect_uri || '')}">
      <input type="hidden" name="state" value="${escapeHtml(params.state || '')}">
      <input type="hidden" name="code_challenge" value="${escapeHtml(params.code_challenge || '')}">
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(params.code_challenge_method || '')}">
      <input type="hidden" name="auth_mode" id="auth_mode" value="password">

      <div style="display:flex;gap:8px;margin-bottom:16px;">
        <button type="button" id="tab-pass" onclick="switchMode('password')" style="margin-top:0;flex:1;padding:9px;font-size:12px;background:#f59e0b;color:#000;">Akun Fixprom Pro</button>
        <button type="button" id="tab-key" onclick="switchMode('apikey')" style="margin-top:0;flex:1;padding:9px;font-size:12px;background:#18181f;color:#a1a1aa;border:1px solid rgba(255,255,255,0.1);">API Key (fsb_...)</button>
      </div>

      <div id="panel-password">
        <label for="email">Email Akun Fixprom Pro</label>
        <input
          type="email"
          id="email"
          name="email"
          placeholder="nama@email.com"
          autocomplete="email"
          style="width:100%;background:#09090c;border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:12px 14px;font-size:13px;color:#f4f4f5;margin-bottom:14px;outline:none;"
          autofocus
        >
        <label for="password">Kata Sandi</label>
        <input
          type="password"
          id="password"
          name="password"
          placeholder="••••••••"
          autocomplete="current-password"
          style="width:100%;background:#09090c;border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:12px 14px;font-size:13px;color:#f4f4f5;outline:none;"
        >
      </div>

      <div id="panel-apikey" style="display:none;">
        <label for="api_key">FlowStoryboard Pro API Key (Format: fsb_...)</label>
        <input
          type="text"
          id="api_key"
          name="api_key"
          placeholder="fsb_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
          autocomplete="off"
          spellcheck="false"
        >
        <p class="help">
          Ambil API Key Pro Anda di <a href="https://www.fixprom.com/#/developer-tools" target="_blank">Developer Tools Fixprom →</a>
        </p>
      </div>

      <button type="submit">Verifikasi &amp; Izinkan Akses</button>
    </form>

    <script>
      function switchMode(mode) {
        document.getElementById('auth_mode').value = mode;
        var isPass = mode === 'password';
        document.getElementById('panel-password').style.display = isPass ? 'block' : 'none';
        document.getElementById('panel-apikey').style.display = isPass ? 'none' : 'block';
        document.getElementById('tab-pass').style.background = isPass ? '#f59e0b' : '#18181f';
        document.getElementById('tab-pass').style.color = isPass ? '#000' : '#a1a1aa';
        document.getElementById('tab-key').style.background = !isPass ? '#f59e0b' : '#18181f';
        document.getElementById('tab-key').style.color = !isPass ? '#000' : '#a1a1aa';
      }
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

export default async function handler(req, res) {
  cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!SIGNING_SECRET) {
    return res.status(503).json({
      error: 'server_misconfigured',
      error_description: 'OAUTH_SIGNING_SECRET / SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server.',
    });
  }

  const url = req.url || '';
  const action = req.query.action || '';
  const now = Math.floor(Date.now() / 1000);

  // ── 0. Discovery: ChatGPT Plugin Manifest /.well-known/ai-plugin.json ───────
  if (url.includes('ai-plugin.json') || action === 'ai-plugin') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json({
      schema_version: 'v1',
      name_for_human: 'Fixprom - FlowStoryboard Pro',
      name_for_model: 'flowstoryboard_pro',
      description_for_human: '9-panel storyboard image & dynamic video prompt generator for Google Flow, Veo 2 & Kling',
      description_for_model: 'Generate professional 9-panel storyboard image prompts and dynamic continuous video sequences for Google Flow & Veo 2.',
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
  if (url.includes('authorization-server') || url.includes('openid-configuration') || action === 'discovery') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.status(200).json({
      issuer: ISSUER,
      authorization_endpoint: `${ISSUER}/api/oauth/authorize`,
      token_endpoint: `${ISSUER}/api/oauth/token`,
      registration_endpoint: `${ISSUER}/api/oauth/register`,
      scopes_supported: ['mcp'],
      response_types_supported: ['code'],
      response_modes_supported: ['query'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      token_endpoint_auth_methods_supported: ['none'],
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
    if (!uris.length || !uris.every(u => typeof u === 'string' && isAllowedRedirect(u))) {
      return res.status(400).json({
        error: 'invalid_redirect_uri',
        error_description: 'redirect_uri tidak terdaftar pada allowlist resmi ChatGPT / Claude / Loopback.',
      });
    }

    const name = String(body.client_name || 'ChatGPT Custom MCP').slice(0, 80);
    const clientId = signJwt({ typ: 'client', ru: uris, name, iat: now, exp: now + 365 * 86400 }, SIGNING_SECRET, 'client');

    return res.status(201).json({
      client_id: clientId,
      client_id_issued_at: now,
      client_name: name,
      redirect_uris: uris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: 'mcp',
    });
  }

  // ── 4. Token Exchange: POST /api/oauth/token ──────────────────────────────
  if (url.includes('/token') || action === 'token') {
    if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    const body = getParsedBody(req);
    const grantType = body.grant_type || req.query.grant_type;

    // Grant 1: authorization_code
    if (grantType === 'authorization_code') {
      const codeStr = body.code || req.query.code;
      const verifier = body.code_verifier || req.query.code_verifier;
      const redirectUri = body.redirect_uri || req.query.redirect_uri;

      if (!codeStr) return res.status(400).json({ error: 'invalid_request', error_description: 'Missing code.' });

      let codePayload;
      try {
        codePayload = verifyJwt(codeStr, SIGNING_SECRET, 'code');
      } catch (err) {
        return res.status(400).json({ error: 'invalid_grant', error_description: `Kode otorisasi tidak valid atau telah kedaluwarsa (${err.message}).` });
      }

      // Strict redirect_uri check
      if (codePayload.ru && redirectUri && codePayload.ru !== redirectUri) {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'redirect_uri tidak cocok dengan pendaftaran.' });
      }

      // PKCE S256 Verification
      if (codePayload.cc) {
        if (!verifier || !PKCE_VERIFIER_RE.test(verifier)) {
          return res.status(400).json({ error: 'invalid_grant', error_description: 'code_verifier wajib ada dan sesuai standar PKCE RFC 7636.' });
        }
        const computedChallenge = pkceS256(verifier);
        if (!safeEqual(computedChallenge, codePayload.cc)) {
          return res.status(400).json({ error: 'invalid_grant', error_description: 'PKCE verification failed: code_verifier tidak cocok dengan code_challenge.' });
        }
      }

      if (codePayload.kid && codePayload.key_type === 'flowstoryboard') {
        const { data: keyRow } = await adminSupabase.from('flowstoryboard_api_keys')
          .select('id, user_id, is_active').eq('id', codePayload.kid).eq('is_active', true).maybeSingle();
        if (!keyRow || keyRow.user_id !== codePayload.sub) {
          return res.status(400).json({ error: 'invalid_grant', error_description: 'fsb_ API Key telah dicabut.' });
        }
        const { data: profile } = await adminSupabase.from('profiles')
          .select('plan_tier, subscription_expires_at').eq('id', codePayload.sub).maybeSingle();
        const isPro = profile?.plan_tier === 'pro' && (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
        if (!isPro) return res.status(400).json({ error: 'invalid_grant', error_description: 'Langganan Creator Pro tidak aktif.' });
      } else if (codePayload.kid) {
        const { data: keyRow } = await adminSupabase.from('api_keys').select('id, user_id, is_active')
          .eq('id', codePayload.kid).eq('is_active', true).maybeSingle();
        if (!keyRow) return res.status(400).json({ error: 'invalid_grant', error_description: 'API key telah dicabut di dashboard Fixprom.' });
      } else {
        const { data: profile } = await adminSupabase
          .from('profiles')
          .select('plan_tier, subscription_expires_at, credits_balance')
          .eq('id', codePayload.sub)
          .maybeSingle();
        const isPro = profile?.plan_tier === 'pro' &&
          (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
        if (!isPro || (profile?.credits_balance || 0) <= 0) {
          return res.status(400).json({ error: 'invalid_grant', error_description: 'Status Creator Pro tidak aktif atau kredit habis.' });
        }
      }

      const access_token = signJwt({
        typ: 'access',
        sub: codePayload.sub,
        kid: codePayload.kid,
        key_type: codePayload.key_type || 'fixprom',
        scope: 'mcp',
        iat: now,
        exp: now + 3600, // 1 jam
      }, SIGNING_SECRET, 'access');

      const refresh_token = signJwt({
        typ: 'refresh',
        sub: codePayload.sub,
        kid: codePayload.kid,
        key_type: codePayload.key_type || 'fixprom',
        scope: 'mcp',
        iat: now,
        exp: now + 30 * 86400, // 30 hari
      }, SIGNING_SECRET, 'refresh');

      return res.status(200).json({
        access_token,
        token_type: 'Bearer',
        expires_in: 3600,
        refresh_token,
        scope: 'mcp',
      });
    }

    // Grant 2: refresh_token
    if (grantType === 'refresh_token') {
      const refreshStr = body.refresh_token || req.query.refresh_token;
      if (!refreshStr) return res.status(400).json({ error: 'invalid_request', error_description: 'Missing refresh_token.' });

      let refreshPayload;
      try {
        refreshPayload = verifyJwt(refreshStr, SIGNING_SECRET, 'refresh');
      } catch {
        return res.status(400).json({ error: 'invalid_grant', error_description: 'Refresh token tidak valid atau kedaluwarsa.' });
      }

      if (refreshPayload.kid && refreshPayload.key_type === 'flowstoryboard') {
        const { data: keyRow } = await adminSupabase.from('flowstoryboard_api_keys')
          .select('id, user_id, is_active').eq('id', refreshPayload.kid).eq('is_active', true).maybeSingle();
        if (!keyRow || keyRow.user_id !== refreshPayload.sub) {
          return res.status(400).json({ error: 'invalid_grant', error_description: 'fsb_ API Key telah dicabut.' });
        }
        const { data: profile } = await adminSupabase.from('profiles')
          .select('plan_tier, subscription_expires_at').eq('id', refreshPayload.sub).maybeSingle();
        const isPro = profile?.plan_tier === 'pro' && (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
        if (!isPro) return res.status(400).json({ error: 'invalid_grant', error_description: 'Langganan Creator Pro tidak aktif.' });
      } else if (refreshPayload.kid) {
        const { data: keyRow } = await adminSupabase.from('api_keys').select('id, user_id, is_active')
          .eq('id', refreshPayload.kid).eq('is_active', true).maybeSingle();
        if (!keyRow) return res.status(400).json({ error: 'invalid_grant', error_description: 'API key telah dicabut di Fixprom.' });
      } else {
        const { data: profile } = await adminSupabase
          .from('profiles')
          .select('plan_tier, subscription_expires_at, credits_balance')
          .eq('id', refreshPayload.sub)
          .maybeSingle();
        const isPro = profile?.plan_tier === 'pro' &&
          (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
        if (!isPro || (profile?.credits_balance || 0) <= 0) {
          return res.status(400).json({ error: 'invalid_grant', error_description: 'Status Creator Pro berakhir.' });
        }
      }

      const newAccessToken = signJwt({
        typ: 'access',
        sub: refreshPayload.sub,
        kid: refreshPayload.kid,
        key_type: refreshPayload.key_type || 'fixprom',
        scope: 'mcp',
        iat: now,
        exp: now + 3600,
      }, SIGNING_SECRET, 'access');

      const newRefreshToken = signJwt({
        typ: 'refresh',
        sub: refreshPayload.sub,
        kid: refreshPayload.kid,
        key_type: refreshPayload.key_type || 'fixprom',
        scope: 'mcp',
        iat: now,
        exp: now + 30 * 86400,
      }, SIGNING_SECRET, 'refresh');

      return res.status(200).json({
        access_token: newAccessToken,
        token_type: 'Bearer',
        expires_in: 3600,
        refresh_token: newRefreshToken,
        scope: 'mcp',
      });
    }

    return res.status(400).json({ error: 'unsupported_grant_type', error_description: 'Hanya authorization_code dan refresh_token yang didukung.' });
  }

  // ── 5. Authorize Endpoint: GET / POST /api/oauth/authorize ─────────────────
  const params = {
    client_id: req.query.client_id || '',
    redirect_uri: req.query.redirect_uri || '',
    state: req.query.state || '',
    code_challenge: req.query.code_challenge || '',
    code_challenge_method: req.query.code_challenge_method || 'S256',
  };

  if (req.method === 'POST') {
    const body = getParsedBody(req);
    const authMode = String(body.auth_mode || (body.api_key ? 'apikey' : 'password')).trim();
    const rawKey = String(body.api_key || req.query.api_key || '').trim();
    const email = String(body.email || '').trim();
    const password = String(body.password || '');
    const redirectUri = String(body.redirect_uri || params.redirect_uri || '').trim();
    const stateParam = String(body.state || params.state || '').trim();
    const codeChallenge = String(body.code_challenge || params.code_challenge || '').trim();

    if (!isAllowedRedirect(redirectUri)) {
      res.statusCode = 400;
      return res.end('redirect_uri tidak terdaftar pada allowlist resmi ChatGPT / Claude.');
    }

    let verified;
    if (authMode === 'apikey' || rawKey) {
      if (FSB_KEY_RE.test(rawKey)) verified = await verifyFlowStoryboardKey(rawKey);
      else if (KEY_RE.test(rawKey)) verified = await verifyApiKey(rawKey, req);
      else {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.status(200).end(renderForm(params, 'Masukkan fsb_ API Key FlowStoryboard Pro yang valid dari Developer Tools Fixprom.'));
      }
    } else {
      verified = await verifyEmailPasswordPro(email, password);
    }

    if (!verified || verified.error) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(200).end(renderForm(params, verified?.error || 'Akun atau API Key tidak valid, kuota kredit habis, atau status Creator Pro tidak aktif.'));
    }

    // Generate signed 120-second authorization code
    const code = signJwt({
      typ: 'code',
      jti: randomId(),
      sub: verified.userId,
      kid: verified.keyId || null,
      auth_method: verified.authMethod || 'password',
      key_type: verified.keyType || 'fixprom',
      ru: redirectUri,
      cc: codeChallenge || null,
      iat: now,
      exp: now + 120, // 120 detik
    }, SIGNING_SECRET, 'code');

    const cb = new URL(redirectUri);
    cb.searchParams.set('code', code);
    if (stateParam) cb.searchParams.set('state', stateParam);
    cb.searchParams.set('iss', ISSUER);

    return res.redirect(302, cb.toString());
  }

  // GET: Tampilkan Form Otorisasi
  if (params.redirect_uri && !isAllowedRedirect(params.redirect_uri)) {
    res.statusCode = 400;
    return res.end('redirect_uri tidak diizinkan.');
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).end(renderForm(params));
}
