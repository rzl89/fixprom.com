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
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const SUPABASE_KEY = SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const TURNSTILE_SECRET_KEY =
  process.env.TURNSTILE_SECRET_KEY || '0x4AAAAAAGNQoouFeoqYe6eigCl37Mt1Kdk';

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
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const body = parseBodySafe(req.body);
  const email = String(req.query?.email || body?.email || '').trim().toLowerCase();

  if (!email || !email.includes('@')) {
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
  const domainsSet = getDomainsSet();
  const isMatch = domainsSet.has(domain);
  const isPatternMatch =
    /temp-?mail|disposable|throwaway|trash-?mail|10minute|burner|guerrilla|mailinator|yopmail|sharklaser|chuwel/i.test(
      domain
    );

  if (isMatch || isPatternMatch) {
    return res.status(200).json({
      valid: true,
      disposable: true,
      domain,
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
  });
}

/**
 * 2) Device & IP Trial Eligibility Check (/api/check-device)
 */
export async function handleCheckDevice(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const forwarded = req.headers?.['x-forwarded-for'];
  const clientIp = forwarded
    ? forwarded.split(',')[0].trim()
    : (req.socket?.remoteAddress || '').trim();

  const body = parseBodySafe(req.body);
  const deviceHash = String(req.query?.deviceHash || body?.deviceHash || '').trim();
  const hardwareHash = String(req.query?.hardwareHash || body?.hardwareHash || '').trim();
  const email = String(req.query?.email || body?.email || '').trim().toLowerCase();

  if (!deviceHash || deviceHash.length < 16) {
    return res.status(400).json({
      eligible: false,
      reason: 'INVALID_DEVICE_FINGERPRINT',
      message: 'Sidik jari perangkat tidak valid.',
    });
  }

  try {
    const { data, error } = await supabase.rpc('check_or_register_trial_device', {
      p_device_hash: deviceHash,
      p_email: email || null,
      p_ip: clientIp || null,
      p_hardware_hash: hardwareHash || null,
    });

    if (error) {
      console.warn('RPC check_or_register_trial_device error', error);
      return res.status(200).json({
        eligible: true,
        reason: 'FALLBACK_ALLOWED',
        clientIp,
      });
    }

    if (data && data.allowed === false) {
      return res.status(200).json({
        eligible: false,
        reason: data.reason || 'DEVICE_ALREADY_USED_TRIAL',
        clientIp,
        messageId:
          'Perangkat atau jaringan internet Anda telah menggunakan kuota Free Trial. Silakan upgrade ke Creator Pro untuk melanjutkan.',
        messageEn:
          'Your device or internet network has already claimed a Free Trial. Please upgrade to Creator Pro to continue.',
      });
    }

    return res.status(200).json({
      eligible: true,
      reason: data?.reason || 'NEW_DEVICE_REGISTERED',
      clientIp,
    });
  } catch (err) {
    console.error('Error verifying device eligibility', err);
    return res.status(200).json({
      eligible: true,
      reason: 'RPC_ERROR_FALLBACK',
      clientIp,
    });
  }
}

/**
 * 3) Cloudflare Turnstile Bot Verification (/api/verify-turnstile)
 */
export async function handleVerifyTurnstile(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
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
    const action = body?.action || 'submit';

    if (!token) {
      return res.status(400).json({
        success: false,
        message:
          'Token verifikasi Turnstile tidak ditemukan. Silakan selesaikan tantangan verifikasi.',
      });
    }

    const clientIp =
      req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      '';

    const formData = new URLSearchParams();
    formData.append('secret', TURNSTILE_SECRET_KEY);
    formData.append('response', token);
    if (clientIp) {
      formData.append('remoteip', clientIp);
    }

    const cfRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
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

    return res.status(200).json({
      success: true,
      message: 'Verifikasi bot berhasil.',
      hostname: cfData.hostname,
      action: cfData.action || action,
    });
  } catch (err) {
    console.error('Turnstile verification server error:', err);
    return res.status(500).json({
      success: false,
      message: 'Terjadi gangguan koneksi saat memverifikasi keamanan.',
    });
  }
}

export function resolveAuthShieldScope(req) {
  const explicitScope = String(req.query?.scope || '').trim().toLowerCase();
  if (
    explicitScope === 'email' ||
    explicitScope === 'device' ||
    explicitScope === 'turnstile'
  ) {
    return explicitScope;
  }

  const urlStr = String(req.url || '');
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
  if (scope === 'device') {
    return handleCheckDevice(req, res);
  }
  if (scope === 'turnstile') {
    return handleVerifyTurnstile(req, res);
  }
  return handleCheckEmail(req, res);
}
