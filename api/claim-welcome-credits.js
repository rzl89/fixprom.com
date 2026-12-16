import { createClient } from '@supabase/supabase-js';
import { applyRestrictedCors } from '../src/lib/flowstoryboard/security.mjs';
import {
  extractTrustedClientIp,
  hashClientIp,
  isDisposableEmailServer,
  checkAuthShieldRateLimit,
} from './auth-shield.js';

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
});
const adminClient = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY,
  { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } }
);

function parseBodySafe(rawBody) {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody);
    } catch {
      return {};
    }
  }
  return rawBody && typeof rawBody === 'object' ? rawBody : {};
}

function sendJson(res, statusCode, payload) {
  return res.status(statusCode).json(payload);
}

export async function handleClaimWelcomeCredits(req, res, options = {}) {
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED' });
  }

  const body = parseBodySafe(req.body);
  const authHeader = String(req.headers?.authorization || req.headers?.Authorization || '').trim();
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!bearerMatch) {
    return sendJson(res, 401, { success: false, error: 'AUTHENTICATION_REQUIRED' });
  }

  const verifyClient = options.authClient || authClient;
  const { data: authData, error: authError } = await verifyClient.auth.getUser(bearerMatch[1]);
  const user = authData?.user;
  if (authError || !user?.id || !user.email) {
    return sendJson(res, 401, { success: false, error: 'INVALID_SESSION' });
  }

  const disposableCheck = (options.isDisposableEmailServer || isDisposableEmailServer)(user.email);
  if (disposableCheck) {
    return sendJson(res, 403, {
      success: false,
      error: 'DISPOSABLE_EMAIL_BLOCKED',
      message: 'Penyedia email sementara tidak diizinkan menerima kredit sambutan.',
    });
  }

  const deviceHash = String(body.deviceHash || '').trim();
  const hardwareHash = String(body.hardwareHash || '').trim();
  if (
    deviceHash.length < 16 ||
    deviceHash.length > 128 ||
    (hardwareHash && (hardwareHash.length < 16 || hardwareHash.length > 128))
  ) {
    return sendJson(res, 400, { success: false, error: 'INVALID_DEVICE_FINGERPRINT' });
  }

  const clientIp = (options.getClientIp || extractTrustedClientIp)(req);
  const rateLimit = (options.rateLimit || checkAuthShieldRateLimit)('device', clientIp || '');
  if (!rateLimit.allowed) {
    return sendJson(res, 429, {
      success: false,
      error: 'RATE_LIMITED',
      retryAfterSeconds: rateLimit.retryAfterSeconds,
      message: `Terlalu banyak percobaan klaim. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
    });
  }

  const ipHashSecret = options.ipHashSecret || SUPABASE_SERVICE_ROLE_KEY;
  const ipHash = (options.hashClientIp || hashClientIp)(clientIp, ipHashSecret);
  if (!ipHash) {
    return sendJson(res, 503, {
      success: false,
      error: 'IP_VERIFICATION_UNAVAILABLE',
      message: 'Verifikasi jaringan tidak tersedia. Silakan coba kembali.',
    });
  }

  const dbClient = options.supabaseClient || adminClient;
  if (!SUPABASE_SERVICE_ROLE_KEY && !options.supabaseClient) {
    return sendJson(res, 503, { success: false, error: 'CREDIT_CLAIM_SERVICE_UNAVAILABLE' });
  }

  try {
    const { data, error } = await dbClient.rpc('claim_welcome_credits', {
      p_user_id: user.id,
      p_device_hash: deviceHash,
      p_hardware_hash: hardwareHash || null,
      p_ip_hash: ipHash,
    });

    if (error || !data) {
      console.error('claim_welcome_credits RPC failed:', error);
      return sendJson(res, 503, {
        success: false,
        error: 'CREDIT_CLAIM_VERIFICATION_FAILED',
        message: 'Verifikasi klaim kredit sedang tidak tersedia. Silakan masuk kembali beberapa saat lagi.',
      });
    }

    return sendJson(res, 200, {
      success: true,
      ...data,
    });
  } catch (error) {
    console.error('Welcome credit claim failed:', error);
    return sendJson(res, 503, {
      success: false,
      error: 'CREDIT_CLAIM_VERIFICATION_FAILED',
    });
  }
}

export default async function handler(req, res) {
  return handleClaimWelcomeCredits(req, res);
}
