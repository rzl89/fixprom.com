/**
 * Unified Serverless Anti-Abuse & Auth Shield — Fixprom
 * Consolidates 3 signup/login security checks into 1 Vercel Serverless Function (saving 2 function slots)
 * while preserving 100% backward compatibility with legacy URLs via vercel.json rewrites:
 *   - GET/POST /api/check-email      -> /api/auth-shield?scope=email
 *   - GET/POST /api/check-device     -> /api/auth-shield?scope=device
 *   - POST     /api/verify-turnstile -> /api/auth-shield?scope=turnstile
 */

import fs from 'fs';
import path from 'path';
import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { createClient } from '@supabase/supabase-js';
import { applyRestrictedCors, getSigningSecret } from '../src/lib/flowstoryboard/security.mjs';
import { signJwt, verifyJwt } from '../src/lib/flowstoryboard/crypto.mjs';
import {
  isValidEmailSyntax,
  normalizeCanonicalEmail,
} from '../src/lib/flowstoryboard/email-normalization.mjs';

const AUTH_SHIELD_RATE_BUCKETS = new Map();
const AUTH_SHIELD_WINDOW_MS = 60 * 1000;
const AUTH_SHIELD_LIMITS = {
  email: 30,
  device: 20,
  turnstile: 20,
};

export function checkAuthShieldRateLimit(scope, ip) {
  if (!ip) return { allowed: true };
  const limit = AUTH_SHIELD_LIMITS[scope] || 20;
  const now = Date.now();
  const key = `${scope}:${ip}`;
  const prev = AUTH_SHIELD_RATE_BUCKETS.get(key);

  if (!prev || now >= prev.resetAt) {
    if (AUTH_SHIELD_RATE_BUCKETS.size > 1000) {
      for (const [k, v] of AUTH_SHIELD_RATE_BUCKETS.entries()) {
        if (now >= v.resetAt) AUTH_SHIELD_RATE_BUCKETS.delete(k);
      }
    }
    AUTH_SHIELD_RATE_BUCKETS.set(key, { count: 1, resetAt: now + AUTH_SHIELD_WINDOW_MS });
    return { allowed: true };
  }

  if (prev.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((prev.resetAt - now) / 1000)),
    };
  }

  prev.count += 1;
  return { allowed: true };
}

function getBlockedTrialMessages(reason) {
  if (reason === 'IP_NETWORK_ALREADY_USED_TRIAL') {
    return {
      messageId:
        'Batas klaim Free Trial pada jaringan internet (IP) Anda saat ini telah tercapai. Silakan upgrade ke Creator Pro atau coba lagi nanti.',
      messageEn:
        'The Free Trial claim limit for your current network (IP) has been reached. Please upgrade to Creator Pro or try again later.',
    };
  }
  return {
    messageId:
      'Perangkat atau jaringan internet Anda telah menggunakan kuota Free Trial. Silakan upgrade ke Creator Pro untuk melanjutkan.',
    messageEn:
      'Your device or internet network has already claimed a Free Trial. Please upgrade to Creator Pro to continue.',
  };
}

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const ALLOWED_TURNSTILE_HOST_PATTERNS = [
  /^fixprom\.com$/i,
  /^www\.fixprom\.com$/i,
  /^localhost$/i,
  /^127\.0\.0\.1$/i,
  /^[a-z0-9-]+-fixprom[a-z0-9-]*\.vercel\.app$/i,
  /^contentfinder[a-z0-9-]*\.vercel\.app$/i,
];

export function isAllowedTurnstileHostname(hostname) {
  if (!hostname || typeof hostname !== 'string') return false;
  const clean = hostname.trim().toLowerCase();
  return ALLOWED_TURNSTILE_HOST_PATTERNS.some((re) => re.test(clean));
}

export function extractTrustedClientIp(req) {
  const host = String(req.headers?.host || '').split(':')[0].trim().toLowerCase();
  const isFixpromProductionHost = host === 'fixprom.com' || host === 'www.fixprom.com';

  // Vercel Verified Proxy Lite trusts the provider's built-in CF-Connecting-IP
  // header when Cloudflare is the configured proxy. Use it only on Fixprom's
  // custom production hosts; never accept this header from arbitrary preview hosts.
  const cloudflareIp = isFixpromProductionHost
    ? String(req.headers?.['cf-connecting-ip'] || '').trim()
    : '';
  if (cloudflareIp && isIP(cloudflareIp)) {
    return cloudflareIp.toLowerCase().replace(/^::ffff:/, '');
  }

  // For direct Vercel traffic (including *.vercel.app previews), Vercel supplies
  // the client IP in these platform-managed headers. Never fall back to
  // client-controlled x-real-ip or socket headers for an anti-abuse decision.
  const raw = String(
    req.headers?.['x-vercel-forwarded-for'] ||
    req.headers?.['x-forwarded-for'] ||
    ''
  ).split(',')[0].trim();

  if (!raw || !isIP(raw)) return null;
  return raw.toLowerCase().replace(/^::ffff:/, '');
}

export function normalizeClientIpForAbuse(ip) {
  let address = String(ip || '').trim().toLowerCase();
  if (!address) return null;

  // Collapse IPv4-mapped IPv6 to the same IPv4 identity.
  if (address.startsWith('::ffff:')) {
    const mappedV4 = address.slice('::ffff:'.length);
    if (isIP(mappedV4) === 4) return mappedV4;
  }

  const version = isIP(address);
  if (version === 4) return address;
  if (version !== 6) return null;

  // IPv6 privacy addresses can rotate within one LAN. Group by the /64
  // network prefix so devices in the same subnet share the same network key.
  if (address.includes('.')) {
    const lastColon = address.lastIndexOf(':');
    const ipv4Tail = address.slice(lastColon + 1);
    const octets = ipv4Tail.split('.').map(Number);
    if (
      octets.length !== 4 ||
      octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)
    ) return null;

    const high = ((octets[0] << 8) | octets[1]).toString(16);
    const low = ((octets[2] << 8) | octets[3]).toString(16);
    address = `${address.slice(0, lastColon + 1)}${high}:${low}`;
  }

  const halves = address.split('::');
  if (halves.length > 2) return null;
  const parseHalf = (value) =>
    value
      ? value.split(':').map((part) => Number.parseInt(part || '0', 16))
      : [];
  const left = parseHalf(halves[0] || '');
  const right = parseHalf(halves[1] || '');
  const missing = 8 - left.length - right.length;
  if (missing < 0 || (halves.length === 1 && missing !== 0)) return null;

  const groups = [...left, ...Array(missing).fill(0), ...right];
  if (
    groups.length !== 8 ||
    groups.some((group) => !Number.isInteger(group) || group < 0 || group > 0xffff)
  ) return null;

  return `${groups.slice(0, 4).map((group) => group.toString(16)).join(':')}::/64`;
}

export function hashClientIp(ip, secret = SUPABASE_SERVICE_ROLE_KEY) {
  if (!secret || String(secret).length < 32) return null;
  const normalizedNetwork = normalizeClientIpForAbuse(ip);
  if (!normalizedNetwork) return null;
  return createHmac('sha256', String(secret))
    .update(normalizedNetwork)
    .digest('hex');
}

export function mintTurnstileProofToken({ action = 'submit', hostname = '', ip = '' } = {}) {
  const secret = getSigningSecret();
  if (!secret) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  return signJwt(
    {
      sub: 'turnstile_verified',
      act: String(action || 'submit'),
      host: String(hostname || ''),
      ip: String(ip || ''),
      iat: nowSec,
      exp: nowSec + 300,
    },
    secret,
    'turnstile'
  );
}

export function verifyTurnstileProofToken(proofToken, expectedAction = '') {
  if (!proofToken || typeof proofToken !== 'string') return { ok: false, error: 'missing_proof' };
  const secret = getSigningSecret();
  if (!secret) return { ok: false, error: 'missing_signing_secret' };
  try {
    const decoded = verifyJwt(proofToken, secret, 'turnstile');
    if (expectedAction && decoded.act !== expectedAction) {
      return { ok: false, error: 'action_mismatch' };
    }
    if (decoded.host && !isAllowedTurnstileHostname(decoded.host)) {
      return { ok: false, error: 'hostname_mismatch' };
    }
    return { ok: true, payload: decoded };
  } catch (err) {
    return { ok: false, error: err?.message || 'invalid_proof' };
  }
}

let cachedDomainsSet = null;
function getDomainsSet() {
  if (cachedDomainsSet) return cachedDomainsSet;
  try {
    const jsonPath = path.join(process.cwd(), 'api', 'disposable-domains.json');
    if (fs.existsSync(jsonPath)) {
      const raw = fs.readFileSync(jsonPath, 'utf8');
      const list = JSON.parse(raw);
      cachedDomainsSet = new Set(list);
      return cachedDomainsSet;
    }
  } catch (e) {
    console.warn('Failed to load full disposable-domains.json', e);
  }
  return new Set();
}

export function isDisposableEmailServer(email) {
  const clean = String(email || '').trim().toLowerCase();
  const parts = clean.split('@');
  if (parts.length !== 2 || !parts[1]) return false;
  const domain = parts[1];
  const domainsSet = getDomainsSet();
  if (domainsSet.has(domain)) return true;
  return /temp-?mail|disposable|throwaway|trash-?mail|10minute|burner|guerrilla|mailinator|yopmail|sharklaser|chuwel/i.test(
    domain
  );
}

function parseBodySafe(rawBody) {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody);
    } catch {
      return Object.fromEntries(new URLSearchParams(rawBody).entries());
    }
  }
  return rawBody;
}

/**
 * 1) Disposable Email Check (/api/check-email)
 */
export async function handleCheckEmail(req, res) {
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const clientIp = extractTrustedClientIp(req);
  const rl = checkAuthShieldRateLimit('email', clientIp);
  if (!rl.allowed) {
    return res.status(429).json({
      valid: false,
      disposable: false,
      error: 'RATE_LIMITED',
      message: `Terlalu banyak permintaan pengecekan email. Coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    });
  }

  const body = parseBodySafe(req.body);
  const email = String(req.query?.email || body?.email || '').trim().toLowerCase();

  if (!isValidEmailSyntax(email)) {
    return res.status(400).json({
      valid: false,
      disposable: false,
      message: 'Format email tidak valid.',
    });
  }

  const parts = email.split('@');
  if (parts.length !== 2 || !parts[1]) {
    return res.status(400).json({
      valid: false,
      disposable: false,
      message: 'Format email tidak valid.',
    });
  }

  const domain = parts[1];
  const canonicalEmail = normalizeCanonicalEmail(email);
  if (isDisposableEmailServer(email)) {
    return res.status(200).json({
      valid: true,
      disposable: true,
      domain,
      canonicalEmail,
      message:
        'Penyedia email sementara (disposable/temp email) tidak diizinkan. Silakan gunakan penyedia email resmi (Gmail, Yahoo, Outlook, iCloud, atau email kantor) untuk mengklaim Free Trial.',
      messageEn:
        'Disposable or temporary email services are not permitted. Please use a verified standard email provider (Gmail, Yahoo, Outlook, iCloud, or company email) to claim your Free Trial.',
    });
  }

  return res.status(200).json({
    valid: true,
    disposable: false,
    domain,
    canonicalEmail,
  });
}

/**
 * 2) Device & IP Trial Eligibility Check (/api/check-device)
 */
export async function handleCheckDevice(req, res, options = {}) {
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }


  const body = parseBodySafe(req.body);
  const deviceHash = String(req.query?.deviceHash || body?.deviceHash || '').trim();
  const hardwareHash = String(req.query?.hardwareHash || body?.hardwareHash || '').trim();
  const email = String(req.query?.email || body?.email || '').trim().toLowerCase();
  const turnstileProof = String(body?.turnstileProof || req.headers?.['x-turnstile-proof'] || '').trim();

  if (!deviceHash || deviceHash.length < 16 || deviceHash.length > 128) {
    return res.status(400).json({
      eligible: false,
      reason: 'INVALID_DEVICE_FINGERPRINT',
      message: 'Sidik jari perangkat tidak valid.',
    });
  }

  if (hardwareHash && (hardwareHash.length < 16 || hardwareHash.length > 128)) {
    return res.status(400).json({
      eligible: false,
      reason: 'INVALID_DEVICE_FINGERPRINT',
      message: 'Identitas perangkat tidak valid.',
    });
  }

  if (email && !isValidEmailSyntax(email)) {
    return res.status(400).json({
      eligible: false,
      reason: 'INVALID_EMAIL_FORMAT',
      messageId: 'Format email tidak valid.',
      messageEn: 'Invalid email address format.',
    });
  }

  if (email && isDisposableEmailServer(email)) {
    return res.status(200).json({
      eligible: false,
      reason: 'DISPOSABLE_EMAIL_BLOCKED',
      messageId: 'Penyedia email sementara tidak diizinkan mengklaim kredit sambutan.',
      messageEn: 'Disposable email providers are not eligible for welcome credits.',
    });
  }

  const clientIp = (options.extractClientIp || extractTrustedClientIp)(req);
  const ipHash = (options.hashClientIp || hashClientIp)(
    clientIp,
    options.ipHashSecret || SUPABASE_SERVICE_ROLE_KEY
  );
  const rl = checkAuthShieldRateLimit('device', clientIp || '');
  if (!rl.allowed) {
    return res.status(429).json({
      eligible: false,
      reason: 'RATE_LIMITED',
      messageId: `Terlalu banyak percobaan pendaftaran. Silakan tunggu ${rl.retryAfterSeconds} detik.`,
      messageEn: `Too many signup attempts. Please retry in ${rl.retryAfterSeconds} seconds.`,
    });
  }

  if (!clientIp || !ipHash) {
    return res.status(503).json({
      eligible: false,
      reason: 'VERIFICATION_UNAVAILABLE',
      messageId: 'Alamat IP jaringan tidak dapat diverifikasi. Silakan coba kembali.',
      messageEn: 'The network IP could not be verified. Please retry.',
    });
  }

  if (turnstileProof) {
    const proofCheck = verifyTurnstileProofToken(turnstileProof, 'signup');
    if (!proofCheck.ok) {
      return res.status(403).json({
        eligible: false,
        reason: 'INVALID_TURNSTILE_PROOF',
        messageId: 'Verifikasi keamanan anti-bot tidak valid atau kedaluwarsa. Muat ulang halaman.',
        messageEn: 'Anti-bot security proof invalid or expired. Please reload and retry.',
      });
    }
  }

  const dbClient = options.supabaseClient || supabase;
  try {
    const { data, error } = await dbClient.rpc('check_trial_device_eligibility', {
      p_device_hash: deviceHash,
      p_hardware_hash: hardwareHash || null,
      p_ip_hash: ipHash,
    });

    if (error) {
      console.warn('RPC check_trial_device_eligibility error', error);
      return res.status(503).json({
        eligible: false,
        reason: 'VERIFICATION_UNAVAILABLE',
        messageId: 'Layanan verifikasi klaim sedang tidak tersedia. Silakan coba sesaat lagi.',
        messageEn: 'Signup claim verification is temporarily unavailable. Please retry shortly.',
      });
    }

    if (data && data.allowed === false) {
      const blockedReason = data.reason || 'DEVICE_ALREADY_USED_TRIAL';
      const msgs = getBlockedTrialMessages(blockedReason);
      return res.status(200).json({
        eligible: false,
        reason: blockedReason,
        ...msgs,
      });
    }

    return res.status(200).json({
      eligible: true,
      reason: data?.reason || 'ELIGIBLE_CHECK_ONLY',
    });
  } catch (err) {
    console.error('Error verifying device eligibility', err);
    return res.status(503).json({
      eligible: false,
      reason: 'VERIFICATION_UNAVAILABLE',
      messageId: 'Layanan verifikasi pendaftaran sedang tidak tersedia. Silakan coba kembali.',
      messageEn: 'Signup verification service is temporarily unavailable. Please retry.',
    });
  }
}

/**
 * 3) Cloudflare Turnstile Bot Verification (/api/verify-turnstile)
 */
export async function handleVerifyTurnstile(req, res, options = {}) {
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  try {
    const body = parseBodySafe(req.body);
    const token = body?.token || body?.['cf-turnstile-response'];
    const action = String(body?.action || 'submit').trim();

    if (!token || typeof token !== 'string') {
      return res.status(400).json({
        success: false,
        message:
          'Token verifikasi Turnstile tidak ditemukan. Silakan selesaikan tantangan verifikasi.',
      });
    }

    const secretKey = String(process.env.TURNSTILE_SECRET_KEY || '').trim();
    if (!secretKey) {
      return res.status(503).json({
        success: false,
        error: 'TURNSTILE_NOT_CONFIGURED',
        message: 'TURNSTILE_SECRET_KEY belum dikonfigurasi pada environment server.',
      });
    }

    const clientIp = extractTrustedClientIp(req);
    const rl = checkAuthShieldRateLimit('turnstile', clientIp);
    if (!rl.allowed) {
      return res.status(429).json({
        success: false,
        error: 'RATE_LIMITED',
        message: `Terlalu banyak percobaan verifikasi keamanan. Tunggu ${rl.retryAfterSeconds} detik.`,
      });
    }

    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);
    if (clientIp) {
      formData.append('remoteip', clientIp);
    }

    const fetchFn = options.fetchImpl || globalThis.fetch;
    const cfRes = await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });

    const cfData = await cfRes.json();

    if (!cfData.success) {
      console.warn('Cloudflare Turnstile verification failed:', cfData['error-codes']);
      return res.status(403).json({
        success: false,
        message:
          'Verifikasi keamanan bot gagal atau token kedaluwarsa. Silakan ulangi centang verifikasi.',
        errorCodes: cfData['error-codes'],
      });
    }

    if (cfData.hostname && !isAllowedTurnstileHostname(cfData.hostname)) {
      return res.status(403).json({
        success: false,
        error: 'TURNSTILE_HOSTNAME_MISMATCH',
        message: 'Hostname verifikasi Turnstile tidak sesuai dengan domain Fixprom.',
      });
    }

    if (cfData.action && action && cfData.action !== action) {
      return res.status(403).json({
        success: false,
        error: 'TURNSTILE_ACTION_MISMATCH',
        message: 'Konteks aksi Turnstile tidak sesuai.',
      });
    }

    const turnstileProof = mintTurnstileProofToken({
      action: cfData.action || action,
      hostname: cfData.hostname || '',
      ip: clientIp,
    });

    return res.status(200).json({
      success: true,
      message: 'Verifikasi bot berhasil.',
      hostname: cfData.hostname,
      action: cfData.action || action,
      ...(turnstileProof ? { turnstileProof } : {}),
    });
  } catch (err) {
    console.error('Turnstile verification server error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi gangguan koneksi saat memverifikasi keamanan.',
    });
  }
}


/**
 * Authenticated, server-side welcome credit claim. Routed through the existing
 * auth-shield serverless function to preserve Fixprom's Vercel function budget.
 */
export async function handleClaimWelcomeCredits(req, res, options = {}) {
  applyRestrictedCors(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'METHOD_NOT_ALLOWED' });
  }

  const body = parseBodySafe(req.body);
  const authHeader = String(req.headers?.authorization || req.headers?.Authorization || '').trim();
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!bearerMatch) {
    return res.status(401).json({ success: false, error: 'AUTHENTICATION_REQUIRED' });
  }

  try {
    const verifyClient = options.authClient || supabase;
    const { data: authData, error: authError } = await verifyClient.auth.getUser(bearerMatch[1]);
    const user = authData?.user;
    if (authError || !user?.id || !user.email) {
      return res.status(401).json({ success: false, error: 'INVALID_SESSION' });
    }

    const disposableCheck = (options.isDisposableEmailServer || isDisposableEmailServer)(user.email);
    if (disposableCheck) {
      return res.status(403).json({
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
      return res.status(400).json({ success: false, error: 'INVALID_DEVICE_FINGERPRINT' });
    }

    const clientIp = (options.getClientIp || extractTrustedClientIp)(req);
    const rateLimit = (options.rateLimit || checkAuthShieldRateLimit)('device', clientIp || '');
    if (!rateLimit.allowed) {
      return res.status(429).json({
        success: false,
        error: 'RATE_LIMITED',
        retryAfterSeconds: rateLimit.retryAfterSeconds,
        message: `Terlalu banyak percobaan klaim. Coba lagi dalam ${rateLimit.retryAfterSeconds} detik.`,
      });
    }

    const ipHashSecret = options.ipHashSecret || SUPABASE_SERVICE_ROLE_KEY;
    const ipHash = (options.hashClientIp || hashClientIp)(clientIp, ipHashSecret);
    if (!ipHash) {
      return res.status(503).json({
        success: false,
        error: 'IP_VERIFICATION_UNAVAILABLE',
        message: 'Verifikasi jaringan tidak tersedia. Silakan coba kembali.',
      });
    }

    if (!SUPABASE_SERVICE_ROLE_KEY && !options.supabaseClient) {
      return res.status(503).json({ success: false, error: 'CREDIT_CLAIM_SERVICE_UNAVAILABLE' });
    }

    const dbClient = options.supabaseClient || supabase;
    const { data, error } = await dbClient.rpc('claim_welcome_credits', {
      p_user_id: user.id,
      p_device_hash: deviceHash,
      p_hardware_hash: hardwareHash || null,
      p_ip_hash: ipHash,
    });

    if (error || !data) {
      console.error('claim_welcome_credits RPC failed:', error);
      return res.status(503).json({
        success: false,
        error: 'CREDIT_CLAIM_VERIFICATION_FAILED',
        message: 'Verifikasi klaim kredit sedang tidak tersedia. Silakan masuk kembali beberapa saat lagi.',
      });
    }

    return res.status(200).json({ success: true, ...data });
  } catch (error) {
    console.error('Welcome credit claim failed:', error);
    return res.status(503).json({
      success: false,
      error: 'CREDIT_CLAIM_VERIFICATION_FAILED',
    });
  }
}

export function resolveAuthShieldScope(req) {
  const explicitScope = String(req.query?.scope || '').trim().toLowerCase();
  if (
    explicitScope === 'email' ||
    explicitScope === 'device' ||
    explicitScope === 'turnstile' ||
    explicitScope === 'welcome-credits' ||
    explicitScope === 'connect'
  ) {
    return explicitScope;
  }

  const urlStr = String(req.url || '');
  if (urlStr.split('?')[0] === '/api/connect') return 'connect';
  if (urlStr.includes('claim-welcome-credits')) return 'welcome-credits';
  if (urlStr.includes('check-email')) return 'email';
  if (urlStr.includes('check-device')) return 'device';
  if (urlStr.includes('verify-turnstile')) return 'turnstile';

  const body = parseBodySafe(req.body);
  if (body?.token || body?.['cf-turnstile-response']) return 'turnstile';
  if (req.query?.deviceHash || body?.deviceHash) return 'device';
  return 'email';
}

export default async function handler(req, res) {
  const scope = resolveAuthShieldScope(req);
  if (scope === 'connect') {
    const { default: connectHandler } = await import('../src/lib/fixprom-connect-api.mjs');
    return connectHandler(req, res);
  }
  if (scope === 'welcome-credits') {
    return handleClaimWelcomeCredits(req, res);
  }
  if (scope === 'device') {
    return handleCheckDevice(req, res);
  }
  if (scope === 'turnstile') {
    return handleVerifyTurnstile(req, res);
  }
  return handleCheckEmail(req, res);
}
