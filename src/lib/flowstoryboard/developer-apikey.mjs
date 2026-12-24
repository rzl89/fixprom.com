/**
 * FlowStoryboard authorization through the existing Fixprom Developer Tools API key.
 * Verifies directly against Supabase (api_keys + profiles) when SUPABASE_SERVICE_ROLE_KEY
 * is available in the server runtime, avoiding self-HTTP calls to VERCEL_URL that can hit
 * Vercel Deployment Protection. Falls back to the public production endpoint
 * (FIXPROM_BASE_URL || https://www.fixprom.com) when delegating verification.
 */

import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { readMcpEntitlement } from './mcp-entitlement.mjs';

const API_KEY_RE = /^fxp_[0-9a-f]{64}$/;
const KEY_ID_RE = /^[0-9a-zA-Z-]{8,64}$/;
const DEFAULT_SUPABASE_URL = 'https://uoxoljiucezwdpqfnuga.supabase.co';

const SERVER_TEMP_ERROR_MSG =
  'Verifikasi ke server Fixprom gagal sementara, silakan coba lagi atau cek konfigurasi server.';
const INVALID_KEY_MSG =
  'API Key Fixprom salah atau sudah dicabut — buat key baru di Developer Tools → API Key.';
const VERIFY_QUERY_TIMEOUT_MS = 8_000;

function createVerificationSignal(parentSignal, timeoutMs = VERIFY_QUERY_TIMEOUT_MS) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return parentSignal ? AbortSignal.any([parentSignal, timeoutSignal]) : timeoutSignal;
}

function getVerifierUrl() {
  const baseUrl = String(process.env.FIXPROM_BASE_URL || 'https://www.fixprom.com').replace(/\/+$/, '');
  return baseUrl + '/api/manage-apikey?action=verify_server';
}

function hashKey(rawKey) {
  return createHash('sha256').update(rawKey).digest('hex');
}

async function verifyDirectViaSupabase({ key, keyId, serviceRoleKey, signal }) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

  let query = adminSupabase
    .from('api_keys')
    .select('id, user_id, key_prefix, is_active')
    .eq('is_active', true);

  if (typeof key === 'string') {
    query = query.eq('key_hash', hashKey(key));
  } else {
    query = query.eq('id', keyId);
  }

  const keyLookupStartedAt = Date.now();
  const { data: row, error } = await query
    .abortSignal(createVerificationSignal(signal))
    .maybeSingle();
  console.info('[Fixprom] API key database lookup finished', {
    durationMs: Date.now() - keyLookupStartedAt,
    found: Boolean(row),
  });
  if (error) {
    console.warn('[Fixprom] Direct Supabase api_keys lookup error:', error.message);
    return { ok: false, status: 503, reason: SERVER_TEMP_ERROR_MSG };
  }
  if (!row) {
    return { ok: false, status: 401, reason: INVALID_KEY_MSG };
  }

  const profileLookupStartedAt = Date.now();
  const { data: profile, error: profErr } = await adminSupabase
    .from('profiles')
    .select('plan_tier, subscription_expires_at, credits_balance')
    .eq('id', row.user_id)
    .abortSignal(createVerificationSignal(signal))
    .maybeSingle();
  console.info('[Fixprom] Subscription database lookup finished', {
    durationMs: Date.now() - profileLookupStartedAt,
    found: Boolean(profile),
  });

  if (profErr) {
    console.warn('[Fixprom] Direct Supabase profiles lookup error:', profErr.message);
    return { ok: false, status: 503, reason: SERVER_TEMP_ERROR_MSG };
  }

  const planActive =
    (profile?.plan_tier === 'pro' || profile?.plan_tier === 'studio') &&
    (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
  const hasCredits = (profile?.credits_balance || 0) > 0;
  const mcpEligible = Boolean(profile) && await readMcpEntitlement(adminSupabase, row.user_id, createVerificationSignal(signal));

  if (typeof key === 'string') {
    // Await with a short timeout so the serverless runtime does not freeze before recording
    // last use. A failed usage update must never block verification.
    try {
      await adminSupabase
        .from('api_keys')
        .update({ last_used_at: new Date().toISOString() })
        .eq('id', row.id)
        .abortSignal(AbortSignal.timeout(3_000));
    } catch (err) {
      console.warn('[Fixprom] last_used_at update skipped:', err?.name || 'unknown_error');
    }
  }

  return {
    ok: true,
    status: 200,
    userId: String(row.user_id),
    keyId: String(row.id),
    keyPrefix: row.key_prefix || null,
    planTier: profile?.plan_tier || 'free',
    planActive,
    mcpEligible,
    hasCredits,
  };
}

/**
 * Verify an existing Developer Tools fxp_ key or its database key ID.
 * The internal server secret stays inside the server runtime.
 */
export async function verifyDeveloperApiKey({ key, keyId, signal } = {}) {
  let payload;
  if (typeof key === 'string') {
    if (!API_KEY_RE.test(key)) {
      return { ok: false, status: 401, reason: INVALID_KEY_MSG };
    }
    payload = { key };
  } else if (typeof keyId === 'string') {
    if (!KEY_ID_RE.test(keyId)) {
      return { ok: false, status: 401, reason: INVALID_KEY_MSG };
    }
    payload = { key_id: keyId };
  } else {
    return { ok: false, status: 400, reason: 'API Key Developer Tools wajib disertakan.' };
  }

  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (serviceRoleKey.length >= 16) {
    try {
      return await verifyDirectViaSupabase({ key, keyId, serviceRoleKey, signal });
    } catch (err) {
      console.warn('[Fixprom] Direct Supabase verification exception:', err?.message || err);
      return { ok: false, status: 503, reason: SERVER_TEMP_ERROR_MSG };
    }
  }

  const serverSecret = String(process.env.MCP_VERIFY_SECRET || '').trim();
  if (serverSecret.length < 16) {
    return { ok: false, status: 503, reason: SERVER_TEMP_ERROR_MSG };
  }

  let response;
  try {
    response = await fetch(getVerifierUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-server-secret': serverSecret,
      },
      body: JSON.stringify(payload),
      signal: createVerificationSignal(signal, 10_000),
      cache: 'no-store',
    });
  } catch (err) {
    const timedOut = err?.name === 'AbortError' || err?.name === 'TimeoutError';
    console.warn('[Fixprom] Verifier request failed:', timedOut ? 'timeout' : (err?.name || 'network_error'));
    return {
      ok: false,
      status: 503,
      reason: timedOut
        ? 'Server verifikasi Fixprom tidak merespons dalam 10 detik. Silakan coba lagi.'
        : SERVER_TEMP_ERROR_MSG,
    };
  }

  let rawText = '';
  let result = null;
  try {
    rawText = await response.text();
    result = JSON.parse(rawText);
  } catch {
    console.warn('[Fixprom] Non-JSON verifier response (HTTP ' + response.status + ')');
    return { ok: false, status: 503, reason: SERVER_TEMP_ERROR_MSG };
  }

  if (!response.ok) {
    const rawMsg = String(result?.message || result?.error || rawText || '');
    console.warn('[Fixprom] Verifier HTTP error:', response.status, rawMsg.slice(0, 200));
    if (response.status === 401 && result?.error === 'invalid_key') {
      return { ok: false, status: 401, reason: INVALID_KEY_MSG };
    }
    return { ok: false, status: 503, reason: SERVER_TEMP_ERROR_MSG };
  }

  if (result?.valid !== true || !result?.user_id || !result?.key_id) {
    return { ok: false, status: 401, reason: INVALID_KEY_MSG };
  }

  return {
    ok: true,
    status: 200,
    userId: String(result.user_id),
    keyId: String(result.key_id),
    keyPrefix: result.key_prefix || null,
    planTier: result.plan_tier || 'free',
    planActive: result.plan_active === true,
    mcpEligible: result.mcp_eligible === true,
    hasCredits: result.has_credits === true,
  };
}
