/**
 * OAuth 2.0 Authorization Endpoint
 * GET  /api/oauth/authorize  → tampilkan form masukkan API key Fixprom Pro
 * POST /api/oauth/authorize  → validasi key → redirect ke ChatGPT callback dengan code
 *
 * ChatGPT akan redirect user ke sini dengan:
 *   ?client_id=...&redirect_uri=...&state=...&code_challenge=...&response_type=code
 */
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

const adminSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);

/** Validasi fxp_ key → kembalikan user info atau null */
async function validateFxpKey(key) {
  if (!key || !key.startsWith('fxp_')) return null;
  const hashed = createHash('sha256').update(key).digest('hex');
  const { data } = await adminSupabase
    .from('api_keys')
    .select('id, user_id, is_active')
    .eq('key_hash', hashed)
    .eq('is_active', true)
    .maybeSingle();
  return data || null;
}

/** Encode key sebagai code aman untuk URL (base64url) */
function encodeCode(fxpKey) {
  return Buffer.from(fxpKey).toString('base64url');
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

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const { redirect_uri, state, client_id, scope } = req.query;

  // ── POST: User submit form dengan API key ─────────────────────────────────
  if (req.method === 'POST') {
    const body = getParsedBody(req);
    const apiKey = (body.api_key || req.query.api_key || '').trim();
    const redirectUri = body.redirect_uri || redirect_uri || '';
    const stateParam = body.state || state || '';

    if (!apiKey) {
      res.statusCode = 200;
      return res.end(renderForm(redirectUri, stateParam, 'API key tidak boleh kosong.'));
    }

    const keyRow = await validateFxpKey(apiKey);
    if (!keyRow) {
      res.statusCode = 200;
      return res.end(renderForm(redirectUri, stateParam, 'API key tidak valid atau telah dicabut. Buat atau periksa key Anda di tab Developer Tools di fixprom.com.'));
    }

    // Key valid → encode sebagai authorization code dan redirect ke ChatGPT
    const code = encodeCode(apiKey);
    if (!redirectUri) {
      res.statusCode = 400;
      return res.end('redirect_uri tidak ditemukan. Pastikan ChatGPT menyertakan redirect_uri.');
    }

    const callbackUrl = new URL(redirectUri);
    callbackUrl.searchParams.set('code', code);
    if (stateParam) callbackUrl.searchParams.set('state', stateParam);

    return res.redirect(302, callbackUrl.toString());
  }

  // ── GET: Tampilkan form masukkan API key ──────────────────────────────────
  res.statusCode = 200;
  return res.end(renderForm(redirect_uri || '', state || ''));
}

function renderForm(redirectUri, state, error = '') {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Fixprom — Otorisasi ChatGPT Plugin</title>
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

    <h2>Sambungkan ke ChatGPT</h2>
    <p class="desc">
      Masukkan API Key Fixprom Pro Anda untuk mengizinkan ChatGPT memanggil tools Fixprom secara otomatis.
    </p>

    ${error ? `<div class="error">⚠ ${error}</div>` : ''}

    <form method="POST" action="/api/oauth/authorize">
      <input type="hidden" name="redirect_uri" value="${escapeHtml(redirectUri)}">
      <input type="hidden" name="state" value="${escapeHtml(state)}">

      <label for="api_key">API Key Fixprom Pro</label>
      <input
        type="text"
        id="api_key"
        name="api_key"
        placeholder="fxp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
        autocomplete="off"
        spellcheck="false"
        required
        autofocus
      >
      <p class="help">
        Belum punya API key? <a href="https://fixprom.com/#/developer-tools" target="_blank">Generate di Developer Tools Fixprom →</a>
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

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
