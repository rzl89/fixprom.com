/**
 * OAuth 2.0 Token Endpoint
 * POST /api/oauth/token
 *
 * ChatGPT memanggil ini setelah mendapat authorization code dari authorize endpoint.
 * Kita decode code → fxp_ key dan kembalikan sebagai access_token.
 *
 * Request body (application/x-www-form-urlencoded atau JSON):
 *   grant_type=authorization_code
 *   code=<base64url-encoded-fxp-key>
 *   redirect_uri=...
 *   code_verifier=... (PKCE — kita abaikan karena kita pakai key langsung)
 *
 * Response:
 *   { access_token, token_type, scope }
 */
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

const adminSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);

function oauthError(res, error, description) {
  return res.status(400).json({ error, error_description: description });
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
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method_not_allowed' });

  // Parse body — support application/x-www-form-urlencoded & application/json
  const body = getParsedBody(req);
  const grantType = body.grant_type || req.query.grant_type;
  const code = body.code || req.query.code;

  if (grantType !== 'authorization_code') {
    return oauthError(res, 'unsupported_grant_type', 'Only authorization_code grant is supported.');
  }

  if (!code) {
    return oauthError(res, 'invalid_request', 'Missing code parameter.');
  }

  // Decode base64url → fxp_ key
  let fxpKey;
  try {
    fxpKey = Buffer.from(code, 'base64url').toString('utf-8');
  } catch {
    return oauthError(res, 'invalid_grant', 'Invalid authorization code format.');
  }

  if (!fxpKey.startsWith('fxp_')) {
    return oauthError(res, 'invalid_grant', 'Invalid authorization code.');
  }

  // Double-check: pastikan key masih aktif di DB
  const hashed = createHash('sha256').update(fxpKey).digest('hex');
  const { data: keyRow } = await adminSupabase
    .from('api_keys')
    .select('id, user_id, is_active')
    .eq('key_hash', hashed)
    .eq('is_active', true)
    .maybeSingle();

  if (!keyRow) {
    return oauthError(res, 'invalid_grant', 'API key tidak valid atau telah dicabut.');
  }

  // Update last_used_at
  adminSupabase.from('api_keys').update({ last_used_at: new Date().toISOString() }).eq('id', keyRow.id).then(() => {});

  // Return fxp_ key sebagai access_token — ChatGPT akan pakai ini sebagai Bearer token
  return res.status(200).json({
    access_token: fxpKey,
    token_type: 'Bearer',
    scope: 'mcp',
    expires_in: 31536000, // 1 tahun (token tidak expire, revoke manual via Developer Tools)
  });
}
