/**
 * FlowStoryboard Pro API key lifecycle.
 * Access is granted to active Creator Pro subscribers only; credits are not required.
 */
import { createClient } from '@supabase/supabase-js';
import { createHash, randomBytes } from 'node:crypto';
import { applyRestrictedCors } from '../src/lib/flowstoryboard/security.mjs';

const URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const ANON = process.env.VITE_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const admin = SERVICE ? createClient(URL, SERVICE) : null;

const hash = (value) => createHash('sha256').update(value).digest('hex');
const makeKey = () => `fsb_${randomBytes(32).toString('hex')}`;
const activePro = (profile) => profile?.plan_tier === 'pro' &&
  (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());

async function authenticate(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\\s+/i, '').trim();
  if (!token || !ANON) return null;
  const auth = createClient(URL, ANON);
  const { data, error } = await auth.auth.getUser(token);
  return error ? null : data?.user || null;
}

export default async function handler(req, res) {
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ success: false, message: 'Method not allowed.' });
  if (!admin || !ANON) return res.status(503).json({ success: false, message: 'Konfigurasi database server belum lengkap.' });

  const user = await authenticate(req);
  if (!user) return res.status(401).json({ success: false, message: 'Silakan login kembali.' });

  const { data: profile, error: profileError } = await admin.from('profiles')
    .select('plan_tier, subscription_expires_at')
    .eq('id', user.id).maybeSingle();
  if (profileError) return res.status(502).json({ success: false, message: 'Gagal memeriksa status langganan.' });

  const entitled = activePro(profile);
  const action = String(req.query.action || req.body?.action || (req.method === 'GET' ? 'get' : ''));

  if (action === 'get') {
    const { data: row, error } = await admin.from('flowstoryboard_api_keys')
      .select('key_prefix, created_at, last_used_at, is_active')
      .eq('user_id', user.id).maybeSingle();
    if (error) return res.status(502).json({ success: false, message: 'Gagal membaca status API Key.' });
    return res.status(200).json({
      success: true, entitled, hasKey: Boolean(row?.is_active),
      keyPrefix: row?.is_active ? row.key_prefix : null,
      createdAt: row?.created_at || null, lastUsedAt: row?.last_used_at || null,
    });
  }

  if (!entitled) return res.status(403).json({
    success: false, error: 'CREATOR_PRO_REQUIRED',
    message: 'fsb_ API Key hanya tersedia selama langganan Creator Pro Anda aktif. Perpanjang di halaman Pricing Fixprom.',
  });

  if (action === 'generate') {
    const rawKey = makeKey();
    const prefix = rawKey.slice(0, 12);
    const { error } = await admin.from('flowstoryboard_api_keys').upsert({
      user_id: user.id, key_hash: hash(rawKey), key_prefix: prefix,
      is_active: true, created_at: new Date().toISOString(), last_used_at: null,
    }, { onConflict: 'user_id' });
    if (error) return res.status(500).json({ success: false, message: 'Gagal menerbitkan fsb_ API Key.' });
    return res.status(200).json({ success: true, rawKey, keyPrefix: prefix });
  }

  if (action === 'revoke') {
    const { error } = await admin.from('flowstoryboard_api_keys')
      .update({ is_active: false }).eq('user_id', user.id);
    if (error) return res.status(500).json({ success: false, message: 'Gagal mencabut API Key.' });
    return res.status(200).json({ success: true });
  }

  return res.status(400).json({ success: false, message: 'Aksi tidak dikenal.' });
}
