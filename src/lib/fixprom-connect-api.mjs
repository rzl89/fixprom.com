import { FIXPROM_CONNECT_RELEASED } from './connect-release.mjs';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const origin = 'https://www.fixprom.com';
const extension = 'chrome-extension://gbemmbcgokclkkhookacboepdopbhkkf';
const url = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';

const SESSION_MS = 8 * 60 * 60 * 1000;
const GRANT_MS = 60 * 1000;

function signature(payload, secret) {
  return createHmac('sha256', secret)
    .update('fixprom-connect-v2:' + payload)
    .digest('hex');
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  const source = req.headers.origin;
  // Public, non-sensitive release availability only; never grants an entitlement.
  if (req.method === 'GET') {
    if (source && source !== origin && source !== 'https://fixprom.com') return res.status(403).end();
    return res.json({ paidEnabled: FIXPROM_CONNECT_RELEASED && process.env.FIXPROM_CONNECT_PAID_ENABLED === 'true' });
  }
  if (source !== origin && source !== extension) return res.status(403).end();
  res.setHeader('Access-Control-Allow-Origin', source);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).end();
  if (!FIXPROM_CONNECT_RELEASED) return res.status(404).end();
  const secret = process.env.FIXPROM_CONNECT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publicKey =
    process.env.VITE_SUPABASE_ANON_KEY ||
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
  if (!secret || !publicKey) return res.status(503).end();
  const { nonce, grant } = req.body || {};
  if (source === extension) {
    if (typeof grant !== 'string' || !/^[a-f0-9-]{36}:[a-f0-9]{64}:[0-9]{13}:[0-9]{13}:[a-f0-9]{64}$/.test(grant))
      return res.status(403).end();
    const [uid, challenge, deadline, expires, mac] = grant.split(':');
    const payload = [uid, challenge, deadline, expires].join(':');
    const now = Date.now();
    if (
      !timingSafeEqual(Buffer.from(signature(payload, secret)), Buffer.from(mac)) ||
      challenge !== nonce ||
      Number(deadline) <= now ||
      Number(expires) <= now ||
      Number(expires) > now + SESSION_MS
    )
      return res.status(403).end();
    return res.json({ uid, expires: Number(expires) });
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
    const paidEnabled = process.env.FIXPROM_CONNECT_PAID_ENABLED === 'true';
    // Test accounts are only an exception during the internal pilot.
    let expires = Date.now() + SESSION_MS;
    if (paidEnabled || !testers.includes(user.id)) {
      const admin = await client.rpc('is_admin');
      if (admin.error) return res.status(503).end();
      if (admin.data !== true) {
        if (!paidEnabled) return res.status(403).json({ error: 'CONNECT_INTERNAL_ONLY' });
        const { data: profile, error: profileError } = await client
          .from('profiles')
          .select('plan_tier, subscription_status, subscription_expires_at')
          .eq('id', user.id)
          .maybeSingle();
        if (profileError) return res.status(503).end();
        const paidUntil = Date.parse(profile?.subscription_expires_at || '');
        const now = Date.now();
        if (
          !['pro', 'studio'].includes(profile?.plan_tier) ||
          profile.subscription_status !== 'active' ||
          !Number.isFinite(paidUntil) ||
          paidUntil <= now
        ) return res.status(403).json({ error: 'CONNECT_PAID_REQUIRED' });
        // No credit checks: Connect uses the user's own proxy, not Fixprom AI.
        expires = Math.min(now + SESSION_MS, paidUntil);
      }
    }
    if (expires <= Date.now()) return res.status(403).json({ error: 'CONNECT_PAID_REQUIRED' });
    if (nonce === undefined) return res.json({ allowed: true });
    if (typeof nonce !== 'string' || !/^[a-f0-9]{64}$/.test(nonce)) return res.status(400).end();
    const payload = [user.id, nonce, Math.min(Date.now() + GRANT_MS, expires), expires].join(':');
    return res.json({ grant: payload + ':' + signature(payload, secret) });
  } catch {
    return res.status(503).end();
  }
}
