/**
 * Fixprom OAuth 2.0, RFC 9728 & RFC 7591 Gateway
 * Single serverless function handling:
 * 1. GET  /.well-known/oauth-protected-resource
 * 2. GET  /.well-known/oauth-authorization-server & openid-configuration
 * 3. POST /api/oauth/register   → RFC 7591 Dynamic Client Registration (ChatGPT MCP)
 * 4. GET  /api/oauth/authorize  → tampilkan form otorisasi Fixprom (API Key atau Email)
 * 5. POST /api/oauth/authorize  → validasi kredensial Fixprom → redirect ke ChatGPT dengan code
 * 6. POST /api/oauth/token      → exchange code → access_token untuk ChatGPT
 */
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

const adminSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);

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

async function validateUserCredential(credential) {
  if (!credential) return null;
  const cred = credential.trim();

  // 1. Cek API key fxp_
  if (cred.startsWith('fxp_')) {
    const hashed = createHash('sha256').update(cred).digest('hex');
    const { data: keyRow } = await adminSupabase
      .from('api_keys')
      .select('id, user_id, is_active')
      .eq('key_hash', hashed)
      .eq('is_active', true)
      .maybeSingle();

    if (!keyRow) return null;

    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('id, email, plan_tier, subscription_expires_at, credits_balance')
      .eq('id', keyRow.user_id)
      .maybeSingle();

    return { userId: keyRow.user_id, profile, keyId: keyRow.id, token: cred };
  }

  // 2. Cek via Email akun Fixprom
  if (cred.includes('@')) {
    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('id, email, plan_tier, subscription_expires_at, credits_balance')
      .eq('email', cred.toLowerCase())
      .maybeSingle();

    if (!profile) return null;
    return { userId: profile.id, profile, token: cred };
  }

  // 3. Cek via UUID akun
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cred)) {
    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('id, email, plan_tier, subscription_expires_at, credits_balance')
      .eq('id', cred)
      .maybeSingle();

    if (!profile) return null;
    return { userId: profile.id, profile, token: cred };
  }

  return null;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderForm(redirectUri, state, error = '') {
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
        <p>Viral Video Idea & Storyboard Engine</p>
      </div>
    </div>

    <h2>Sambungkan ke ChatGPT / AI Host</h2>
    <p class="desc">
      Masukkan API Key Fixprom Pro atau Email akun Fixprom Anda untuk mengizinkan AI memanggil tools Fixprom secara otomatis.
    </p>

    ${error ? `<div class="error">⚠ ${error}</div>` : ''}

    <form method="POST" action="/api/oauth/authorize">
      <input type="hidden" name="redirect_uri" value="${escapeHtml(redirectUri)}">
      <input type="hidden" name="state" value="${escapeHtml(state)}">

      <label for="api_key">API Key Fixprom (fxp_...) atau Email Akun</label>
      <input
        type="text"
        id="api_key"
        name="api_key"
        placeholder="fxp_xxxxxxxx atau nama@email.com"
        autocomplete="off"
        spellcheck="false"
        required
        autofocus
      >
      <p class="help">
        API key bisa dibuat di <a href="https://www.fixprom.com/#/developer-tools" target="_blank">Developer Tools Fixprom →</a>
      </p>

      <button type="submit">Izinkan Akses ChatGPT</button>
    </form>

    <div class="divider"></div>
    <p class="footnote">
      Fixprom hanya menyimpan hash kriptografis SHA-256.<br>
      Anda dapat mencabut akses kapan saja melalui dashboard Fixprom.
    </p>
  </div>
</body>
</html>`;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const url = req.url || '';
  const action = req.query.action || '';

  // ── 0. Discovery: ChatGPT Plugin Manifest /.well-known/ai-plugin.json ───────
  if (url.includes('ai-plugin.json') || action === 'ai-plugin') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json({
      schema_version: 'v1',
      name_for_human: 'Fixprom Creative Engine',
      name_for_model: 'fixprom_creative_engine',
      description_for_human: 'Generate ide konten viral & storyboard video AI',
      description_for_model: 'Generate viral short video concepts across 31 categories and 9-panel storyboard prompts for Google Flow & Veo 2.',
      auth: {
        type: 'none'
      },
      api: {
        type: 'openapi',
        url: 'https://www.fixprom.com/fixprom-openapi.json'
      },
      logo_url: 'https://www.fixprom.com/fixprom-icon.png',
      contact_email: 'afrizalfirdaus277@gmail.com',
      legal_info_url: 'https://www.fixprom.com'
    });
  }

  // ── 1. Discovery: RFC 9728 Protected Resource ─────────────────────────────
  if (url.includes('protected-resource') || action === 'protected-resource') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json({
      resource: 'https://www.fixprom.com/api/mcp',
      authorization_servers: ['https://www.fixprom.com', 'https://fixprom.com'],
      scopes_supported: ['mcp'],
      bearer_methods_supported: ['header'],
    });
  }

  // ── 2. Discovery: RFC 8414 Authorization Server ───────────────────────────
  if (url.includes('authorization-server') || url.includes('openid-configuration') || action === 'discovery') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json({
      issuer: 'https://www.fixprom.com',
      authorization_endpoint: 'https://www.fixprom.com/api/oauth/authorize',
      token_endpoint: 'https://www.fixprom.com/api/oauth/token',
      registration_endpoint: 'https://www.fixprom.com/api/oauth/register',
      jwks_uri: 'https://www.fixprom.com/api/oauth?action=jwks',
      scopes_supported: ['mcp', 'openid'],
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
      service_documentation: 'https://www.fixprom.com/#/developer-tools',
    });
  }

  // ── 3. RFC 7591 Dynamic Client Registration: POST /api/oauth/register ────
  if (url.includes('/register') || action === 'register') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const body = getParsedBody(req);
    const redirectUris = body.redirect_uris || ['https://chatgpt.com'];
    const clientId = 'fixprom-' + createHash('sha256').update(JSON.stringify(redirectUris)).digest('hex').slice(0, 16);

    return res.status(201).json({
      client_id: clientId,
      client_name: body.client_name || 'ChatGPT Custom MCP',
      redirect_uris: redirectUris,
      grant_types: ['authorization_code'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: 'mcp',
    });
  }

  // ── 4. Token Exchange: POST /api/oauth/token ──────────────────────────────
  if (url.includes('/token') || action === 'token') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

    const body = getParsedBody(req);
    const grantType = body.grant_type || req.query.grant_type;
    const code = body.code || req.query.code;

    if (grantType !== 'authorization_code') {
      return res.status(400).json({ error: 'unsupported_grant_type', error_description: 'Only authorization_code is supported.' });
    }

    if (!code) {
      return res.status(400).json({ error: 'invalid_request', error_description: 'Missing code parameter.' });
    }

    let rawCredential;
    try {
      rawCredential = Buffer.from(code, 'base64url').toString('utf-8');
    } catch {
      return res.status(400).json({ error: 'invalid_grant', error_description: 'Invalid code format.' });
    }

    const authResult = await validateUserCredential(rawCredential);
    if (!authResult) {
      return res.status(400).json({ error: 'invalid_grant', error_description: 'Kredensial tidak valid atau akun tidak ditemukan.' });
    }

    if (authResult.keyId) {
      adminSupabase.from('api_keys').update({ last_used_at: new Date().toISOString() }).eq('id', authResult.keyId).then(() => {});
    }

    return res.status(200).json({
      access_token: authResult.token,
      token_type: 'Bearer',
      scope: 'mcp',
      expires_in: 31536000,
    });
  }

  // ── 5. JWKS placeholder ───────────────────────────────────────────────────
  if (action === 'jwks') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json({ keys: [] });
  }

  // ── 6. Authorize: GET or POST /api/oauth/authorize ─────────────────────────
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const { redirect_uri, state } = req.query;

  if (req.method === 'POST') {
    const body = getParsedBody(req);
    const credential = (body.api_key || req.query.api_key || '').trim();
    const redirectUri = body.redirect_uri || redirect_uri || '';
    const stateParam = body.state || state || '';

    if (!credential) {
      res.statusCode = 200;
      return res.end(renderForm(redirectUri, stateParam, 'API Key atau Email tidak boleh kosong.'));
    }

    const authResult = await validateUserCredential(credential);
    if (!authResult) {
      res.statusCode = 200;
      return res.end(renderForm(redirectUri, stateParam, 'Kredensial tidak valid. Pastikan akun Fixprom aktif atau cek API key di Developer Tools.'));
    }

    const code = Buffer.from(credential).toString('base64url');
    if (!redirectUri) {
      res.statusCode = 400;
      return res.end('redirect_uri tidak ditemukan.');
    }

    const callbackUrl = new URL(redirectUri);
    callbackUrl.searchParams.set('code', code);
    if (stateParam) callbackUrl.searchParams.set('state', stateParam);

    return res.redirect(302, callbackUrl.toString());
  }

  // Default: Render Authorize Form
  res.statusCode = 200;
  return res.end(renderForm(redirect_uri || '', state || ''));
}
