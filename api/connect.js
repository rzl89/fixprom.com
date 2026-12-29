import { createHmac, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const origin = 'https://www.fixprom.com';
const extension = 'chrome-extension://gbemmbcgokclkkhookacboepdopbhkkf';
const url = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';

function signature(payload, secret) {
  return createHmac('sha256', secret)
    .update('fixprom-connect-v1:' + payload)
    .digest('hex');
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const source = req.headers.origin;
  if (source !== origin && source !== extension) return res.status(403).end();
  res.setHeader('Access-Control-Allow-Origin', source);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).end();
  const secret = process.env.FIXPROM_CONNECT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publicKey =
    process.env.VITE_SUPABASE_ANON_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
  if (!secret || !publicKey) return res.status(503).end();
  const { nonce, grant } = req.body || {};
  if (source === extension) {
    if (typeof grant !== 'string' || !/^[a-f0-9-]{36}:[a-f0-9]{64}:[0-9]{13}:[a-f0-9]{64}$/.test(grant))
      return res.status(403).end();
    const [uid, challenge, deadline, mac] = grant.split(':');
    const payload = [uid, challenge, deadline].join(':');
    if (
      !timingSafeEqual(Buffer.from(signature(payload, secret)), Buffer.from(mac)) ||
      challenge !== nonce ||
      Number(deadline) <= Date.now()
    )
      return res.status(403).end();
    return res.json({ uid, expires: Date.now() + 8 * 3600000 });
  }
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).end();
  try {
    const client = createClient(url, publicKey, {
      global: { headers: { Authorization: auth } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const {
      data: { user },
      error,
    } = await client.auth.getUser(auth.slice(7));
    if (error || !user) return res.status(401).end();
    const testers = (process.env.FIXPROM_CONNECT_TESTERS || '').split(',').map((s) => s.trim());
    if (!testers.includes(user.id)) {
      const admin = await client.rpc('is_admin');
      if (admin.error) return res.status(503).end();
      if (admin.data !== true) return res.status(403).end();
    }
    if (!nonce) return res.json({ allowed: true });
    if (typeof nonce !== 'string' || !/^[a-f0-9]{64}$/.test(nonce)) return res.status(400).end();
    const payload = [user.id, nonce, Date.now() + 60000].join(':');
    return res.json({ grant: payload + ':' + signature(payload, secret) });
  } catch {
    return res.status(503).end();
  }
}
