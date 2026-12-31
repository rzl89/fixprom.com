/**
 * Fixprom API Key Manager — Vercel Serverless Function
 * POST /api/manage-apikey?action=generate  → buat API key baru (revoke yang lama)
 * POST /api/manage-apikey?action=revoke    → hapus API key aktif
 * GET  /api/manage-apikey?action=get       → ambil API key aktif user
 *
 * Auth: Supabase JWT Bearer token (dari sesi login user)
 * Table: api_keys (id, user_id, key_hash, key_prefix, created_at, last_used_at, is_active)
 */

import { readFile } from 'node:fs/promises';
import { getPromptAssistantAccess } from '../assistant/access.mjs';
import { BYOK_VIDEO_CONNECT_RELEASED } from '../src/lib/connect-release.mjs';
import { createClient } from '@supabase/supabase-js';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { applyRestrictedCors } from '../src/lib/flowstoryboard/security.mjs';
import { handleByokRequest } from '../src/lib/byok-server-engine.mjs';
import { readMcpEntitlement } from '../src/lib/flowstoryboard/mcp-entitlement.mjs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

// Admin client untuk operasi api_keys (melewati RLS)
const adminSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);

/** Verifikasi JWT dari header Authorization → kembalikan user_id atau null */
async function verifySession(authHeader) {
  const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;

  // Gunakan auth client untuk verifikasi JWT session user biasa
  const userSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await userSupabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

/** Hash API key — hanya hash yang disimpan di DB, bukan raw key */
function hashKey(rawKey) {
  return createHash('sha256').update(rawKey).digest('hex');
}

/** Generate raw API key: fxp_<32 hex bytes> */
function generateRawKey() {
  const rand = randomBytes(32).toString('hex');
  return `fxp_${rand}`;
}

export default async function handler(req, res) {
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const action = req.query.action || req.body?.action;

  // ── SERVER-TO-SERVER VERIFICATION: action=verify_server / verify ─────────
  if (action === 'verify_server' || action === 'verify') {
    const serverSecret = process.env.MCP_VERIFY_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
    const givenSecret = String(req.headers['x-server-secret'] || '');
    if (!serverSecret || serverSecret.length < 16) {
      return res.status(503).json({ error: 'not_configured', message: 'Secret verifikasi server belum dikonfigurasi.' });
    }
    const a = Buffer.from(givenSecret);
    const b = Buffer.from(serverSecret);
    const isSecretOk = a.length === b.length && timingSafeEqual(a, b);
    if (!isSecretOk) {
      return res.status(401).json({ error: 'unauthorized', message: 'Invalid server secret.' });
    }
    if (!String(SUPABASE_SERVICE_ROLE_KEY || '').trim()) {
      return res.status(503).json({
        error: 'admin_database_not_configured',
        message: 'Verifikasi API Key belum dapat dijalankan karena akses database khusus server belum dikonfigurasi.',
      });
    }
    res.setHeader('Cache-Control', 'no-store, max-age=0');

    const { key, key_id: keyId } = req.body || req.query || {};
    const KEY_RE = /^fxp_[0-9a-f]{64}$/;
    const KEY_ID_RE = /^[0-9a-zA-Z-]{8,64}$/;

    let query = adminSupabase.from('api_keys').select('id, user_id, key_prefix, is_active').eq('is_active', true);

    if (typeof key === 'string') {
      if (!KEY_RE.test(key)) return res.status(200).json({ valid: false });
      query = query.eq('key_hash', hashKey(key));
    } else if (typeof keyId === 'string') {
      if (!KEY_ID_RE.test(keyId)) return res.status(200).json({ valid: false });
      query = query.eq('id', keyId);
    } else {
      return res.status(400).json({ error: 'bad_request', message: 'Missing key or key_id.' });
    }

    let keyLookup;
    try {
      keyLookup = await query
        .abortSignal(AbortSignal.timeout(8_000))
        .maybeSingle();
    } catch (error) {
      console.error('[manage-apikey] Internal key lookup failed:', error?.name || 'unknown_error');
      return res.status(503).json({
        error: 'verification_unavailable',
        message: 'Database verifikasi belum merespons. Silakan coba lagi.',
      });
    }
    const { data: row, error } = keyLookup;
    if (error) {
      console.error('[manage-apikey] Internal key lookup returned an error:', error.code || 'database_error');
      return res.status(503).json({
        error: 'verification_unavailable',
        message: 'Database verifikasi belum dapat memeriksa API Key. Silakan coba lagi.',
      });
    }
    if (!row) return res.status(200).json({ valid: false });

    let profileLookup;
    try {
      profileLookup = await adminSupabase
        .from('profiles')
        .select('plan_tier, subscription_expires_at, credits_balance')
        .eq('id', row.user_id)
        .abortSignal(AbortSignal.timeout(8_000))
        .maybeSingle();
    } catch (error) {
      console.error('[manage-apikey] Internal profile lookup failed:', error?.name || 'unknown_error');
      return res.status(503).json({
        error: 'verification_unavailable',
        message: 'Status langganan belum dapat diperiksa. Silakan coba lagi.',
      });
    }
    if (profileLookup.error) {
      console.error('[manage-apikey] Internal profile lookup returned an error:', profileLookup.error.code || 'database_error');
      return res.status(503).json({
        error: 'verification_unavailable',
        message: 'Status langganan belum dapat diperiksa. Silakan coba lagi.',
      });
    }
    const { data: profile } = profileLookup;

    const planActive = (profile?.plan_tier === 'pro' || profile?.plan_tier === 'studio') &&
      (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());

    let mcpEligible;
    try {
      mcpEligible = Boolean(profile) && await readMcpEntitlement(adminSupabase, row.user_id, AbortSignal.timeout(8_000));
    } catch {
      return res.status(503).json({ error: 'verification_unavailable', message: 'Hak akses MCP belum dapat diperiksa.' });
    }

    if (typeof key === 'string') {
      adminSupabase.from('api_keys').update({ last_used_at: new Date().toISOString() }).eq('id', row.id).then(() => {}, () => {});
    }

    return res.status(200).json({
      valid: true,
      user_id: row.user_id,
      key_id: String(row.id),
      key_prefix: row.key_prefix || null,
      plan_tier: profile?.plan_tier || 'free',
      plan_active: planActive,
      mcp_eligible: mcpEligible,
      has_credits: (profile?.credits_balance || 0) > 0,
    });
  }

  // Verifikasi session JWT
  const authHeader = req.headers.authorization;
  const sessionUser = await verifySession(authHeader);
  if (!sessionUser) {
    return res.status(401).json({ success: false, error: 'UNAUTHORIZED', message: 'Login required.' });
  }

  if (action === 'prompt_assistant') {
    res.setHeader('Cache-Control', 'private, no-store');
    if (req.method !== 'POST') return res.status(405).end();
    try {
      const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: profile, error } = await client.from('profiles')
        .select('plan_tier, subscription_status, subscription_expires_at, trial_started_at')
        .eq('id', sessionUser.id).maybeSingle();
      if (error) return res.status(503).end();
      const access = getPromptAssistantAccess(profile);
      if (!access) {
        const admin = await client.rpc('is_admin');
        if (admin.error) return res.status(503).end();
        if (admin.data !== true) return res.status(403).end();
      }
      const variant = access?.kind === 'free' ? 'free' : 'index';
      const html = await readFile(process.cwd() + '/assistant/generated/' + variant + '.html', 'utf8');
      const remainingMs = access ? access.expiresAt - Date.now() : null;
      if (remainingMs !== null && remainingMs <= 0) return res.status(403).end();
      return res.status(200).json({ html, remainingMs });
    } catch {
      return res.status(503).end();
    }
  }

  const scope = req.query?.scope || req.body?.scope || '';
  const isByokRequest = scope === 'byok' || String(req.url || '').startsWith('/api/byok');
  if (isByokRequest && !BYOK_VIDEO_CONNECT_RELEASED) {
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(404).end();
  }

  // Pastikan user adalah Pro (atau admin) sebelum generate API key
  const { data: profile } = await adminSupabase
    .from('profiles')
    .select('plan_tier, subscription_expires_at')
    .eq('id', sessionUser.id)
    .maybeSingle();

  const isPro =
    (profile?.plan_tier === 'pro' || profile?.plan_tier === 'studio') &&
    (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());

  // ── BYOK ENVELOPE VAULT & VIDEO DISPATCH SUB-ROUTER ───────────────────────
  if (isByokRequest) {
    return handleByokRequest(req, res, { adminSupabase, sessionUser, isPro });
  }

  let mcpEligible = false;
  if (req.method === 'GET' || action === 'get' || action === 'generate') {
    try {
      mcpEligible = Boolean(profile) && await readMcpEntitlement(adminSupabase, sessionUser.id, AbortSignal.timeout(8_000));
    } catch {
      return res.status(503).json({ success: false, error: 'MCP_ENTITLEMENT_LOOKUP_FAILED', message: 'Hak akses MCP belum dapat diperiksa.' });
    }
  }

  // ── GET: Ambil key aktif ──────────────────────────────────────────────────
  if (req.method === 'GET' || action === 'get') {
    const { data: keyRow } = await adminSupabase
      .from('api_keys')
      .select('id, key_prefix, created_at, last_used_at, is_active')
      .eq('user_id', sessionUser.id)
      .eq('is_active', true)
      .maybeSingle();

    return res.status(200).json({
      success: true,
      hasKey: !!keyRow,
      keyPrefix: keyRow?.key_prefix || null,
      createdAt: keyRow?.created_at || null,
      lastUsedAt: keyRow?.last_used_at || null,
      isPro,
      mcpEligible,
    });
  }

  // ── POST: Generate key baru ───────────────────────────────────────────────
  if (action === 'generate') {
    if (!isPro && !mcpEligible) {
      return res.status(403).json({
        success: false,
        error: 'PRO_REQUIRED',
        message: 'API Key MCP khusus akun yang pernah memiliki paket Creator Pro atau Studio Business.',
      });
    }

    // Revoke semua key lama user ini
    await adminSupabase
      .from('api_keys')
      .update({ is_active: false })
      .eq('user_id', sessionUser.id);

    const rawKey = generateRawKey();
    const prefix = rawKey.substring(0, 12); // "fxp_" + 8 char untuk tampilan
    const hashed = hashKey(rawKey);

    const { error: insertErr } = await adminSupabase
      .from('api_keys')
      .insert({
        user_id: sessionUser.id,
        key_hash: hashed,
        key_prefix: prefix,
        is_active: true,
      });

    if (insertErr) {
      console.error('[manage-apikey] insert error:', insertErr.message);
      return res.status(500).json({ success: false, error: 'DB_ERROR', message: 'Gagal menyimpan key.' });
    }

    // Hanya sekali ditampilkan — setelah ini tidak bisa dilihat lagi
    return res.status(200).json({
      success: true,
      rawKey,         // ⚠️ Tampilkan SEKALI ke user, lalu buang
      keyPrefix: prefix,
      message: 'Simpan key ini sekarang. API key hanya ditampilkan sekali dan tidak dapat dilihat kembali setelah ditutup.',
    });
  }

  // ── POST: Revoke key ──────────────────────────────────────────────────────
  if (action === 'revoke') {
    await adminSupabase
      .from('api_keys')
      .update({ is_active: false })
      .eq('user_id', sessionUser.id);

    return res.status(200).json({ success: true, message: 'API key berhasil dicabut.' });
  }

  return res.status(400).json({ success: false, error: 'UNKNOWN_ACTION' });
}
