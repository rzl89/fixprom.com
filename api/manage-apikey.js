/**
 * Fixprom API Key Manager — Vercel Serverless Function
 * POST /api/manage-apikey?action=generate  → buat API key baru (revoke yang lama)
 * POST /api/manage-apikey?action=revoke    → hapus API key aktif
 * GET  /api/manage-apikey?action=get       → ambil API key aktif user
 *
 * Auth: Supabase JWT Bearer token (dari sesi login user)
 * Table: api_keys (id, user_id, key_hash, key_prefix, created_at, last_used_at, is_active)
 */

import { createClient } from '@supabase/supabase-js';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { applyRestrictedCors } from '../src/lib/flowstoryboard/security.mjs';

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
      return res.status(503).json({ error: 'not_configured', message: 'MCP_VERIFY_SECRET is not configured.' });
    }
    const a = Buffer.from(givenSecret);
    const b = Buffer.from(serverSecret);
    const isSecretOk = a.length === b.length && timingSafeEqual(a, b);
    if (!isSecretOk) {
      return res.status(401).json({ error: 'unauthorized', message: 'Invalid server secret.' });
    }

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

    const { data: row, error } = await query.maybeSingle();
    if (error) return res.status(502).json({ error: 'db_error', message: error.message });
    if (!row) return res.status(200).json({ valid: false });

    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('plan_tier, subscription_expires_at, credits_balance')
      .eq('id', row.user_id)
      .maybeSingle();

    const planActive = profile?.plan_tier === 'pro' &&
      (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());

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
      has_credits: (profile?.credits_balance || 0) > 0,
    });
  }

  // Verifikasi session JWT
  const authHeader = req.headers.authorization;
  const sessionUser = await verifySession(authHeader);
  if (!sessionUser) {
    return res.status(401).json({ success: false, error: 'UNAUTHORIZED', message: 'Login required.' });
  }

  // Pastikan user adalah Pro (atau admin) sebelum generate API key
  const { data: profile } = await adminSupabase
    .from('profiles')
    .select('plan_tier, subscription_expires_at')
    .eq('id', sessionUser.id)
    .maybeSingle();

  const isPro = profile?.plan_tier === 'pro' &&
    (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());

  // ── FlowStoryboard Pro key lifecycle (separate from fxp_) ─────────────────
  if (['fsb_get', 'fsb_generate', 'fsb_revoke'].includes(action)) {
    if (action === 'fsb_get') {
      const { data: row, error } = await adminSupabase.from('flowstoryboard_api_keys')
        .select('key_prefix, created_at, last_used_at, is_active').eq('user_id', sessionUser.id).maybeSingle();
      if (error) return res.status(502).json({ success: false, message: 'Gagal membaca status fsb_ API Key.' });
      return res.status(200).json({
        success: true, entitled: isPro, hasKey: Boolean(row?.is_active),
        keyPrefix: row?.is_active ? row.key_prefix : null,
        createdAt: row?.created_at || null, lastUsedAt: row?.last_used_at || null,
      });
    }

    if (!isPro) return res.status(403).json({
      success: false, error: 'CREATOR_PRO_REQUIRED',
      message: 'fsb_ API Key hanya tersedia selama langganan Creator Pro aktif.',
    });

    if (action === 'fsb_generate') {
      const rawKey = `fsb_${randomBytes(32).toString('hex')}`;
      const prefix = rawKey.substring(0, 12);
      const { error } = await adminSupabase.from('flowstoryboard_api_keys').upsert({
        user_id: sessionUser.id, key_hash: hashKey(rawKey), key_prefix: prefix,
        is_active: true, created_at: new Date().toISOString(), last_used_at: null,
      }, { onConflict: 'user_id' });
      if (error) return res.status(500).json({ success: false, message: 'Gagal menerbitkan fsb_ API Key.' });
      return res.status(200).json({ success: true, rawKey, keyPrefix: prefix });
    }

    const { error } = await adminSupabase.from('flowstoryboard_api_keys')
      .update({ is_active: false }).eq('user_id', sessionUser.id);
    if (error) return res.status(500).json({ success: false, message: 'Gagal mencabut fsb_ API Key.' });
    return res.status(200).json({ success: true });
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
    });
  }

  // ── POST: Generate key baru ───────────────────────────────────────────────
  if (action === 'generate') {
    if (!isPro) {
      return res.status(403).json({
        success: false,
        error: 'PRO_REQUIRED',
        message: 'Developer Tools API Key hanya tersedia untuk user Pro. Upgrade di fixprom.com/#/pricing.',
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
