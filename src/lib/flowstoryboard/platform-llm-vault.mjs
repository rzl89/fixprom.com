/**
 * Fixprom — Server-only Platform OpenAI Credential Vault (AES-256-GCM Envelope Encryption)
 *
 * Security design (OWASP ASVS / NIST SP 800-38D):
 * - Separate dedicated KEK derived via HKDF-SHA256 from `PLATFORM_LLM_MASTER_KEY` (>= 32 chars).
 * - Per-record random 256-bit DEK + 96-bit IV + GCM AAD binding (`fixprom-platform-llm|<slot>|openai|v1`).
 * - Write-only storage: plaintext API keys never leave the server and are never returned to the browser.
 * - Managed slots never retry an older environment key after rotation.
 */

import crypto from 'node:crypto';
import { isGeminiApiKey, isValidGeminiApiKeyFormat } from './llm-config.mjs';
import { readUsageStatus } from './openai-diagnostics.mjs';
export { openAiQuotaError } from './openai-diagnostics.mjs';

export const PLATFORM_LLM_SLOTS = Object.freeze(['primary', 'image', 'gemini', 'resend']);
export const PLATFORM_LLM_TABLE = 'platform_llm_credentials';
export const PLATFORM_LLM_AUDIT_TABLE = 'platform_llm_credential_audit';

export function resolveSlotProvider(slot = 'primary') {
  if (slot === 'gemini') return 'gemini';
  if (slot === 'resend') return 'resend';
  return 'openai';
}

const KEY_CACHE_TTL_MS = 60_000;
const USAGE_MARK_THROTTLE_MS = 5 * 60 * 1000;

let cachedCredentialRows = null;
let cachedAtMs = 0;
const lastUsageMarkedAtMs = new Map();

export function clearPlatformLlmKeyCache() {
  cachedCredentialRows = null;
  cachedAtMs = 0;
}

/**
 * Derives a 256-bit Key Encryption Key (KEK) from `PLATFORM_LLM_MASTER_KEY` using HKDF-SHA256.
 */
export function resolvePlatformMasterKey(env = process.env) {
  const raw = String(env?.PLATFORM_LLM_MASTER_KEY || '').trim();
  if (raw.length < 32) {
    return { configured: false, keyBuffer: null, kekId: '' };
  }
  const derived = crypto.hkdfSync(
    'sha256',
    Buffer.from(raw, 'utf8'),
    Buffer.from('fixprom_platform_llm_salt_v1', 'utf8'),
    Buffer.from('platform-llm-kek-v1', 'utf8'),
    32
  );
  const keyBuffer = Buffer.from(derived);
  const kekId = crypto.createHash('sha256').update(keyBuffer).digest('hex').slice(0, 12);
  return { configured: true, keyBuffer, kekId };
}

/**
 * Validates that a supplied OpenAI API key conforms to `sk-...` format with no whitespace.
 */
/**
 * Validates that a supplied API key conforms to the expected provider format (`openai`, `gemini`, `resend`).
 */
export function validatePlatformApiKeyFormat(slot = 'primary', apiKey = '') {
  const clean = String(apiKey || '').trim();
  const provider = resolveSlotProvider(slot);

  if (slot === 'image') {
    if (!clean) {
      return { ok: false, value: '', message: 'API key Generate Gambar wajib diisi.' };
    }
    if (isGeminiApiKey(clean)) {
      if (!isValidGeminiApiKeyFormat(clean)) {
        return {
          ok: false,
          value: '',
          message: 'Format API key Gemini tidak valid. Gunakan key Google AI Studio berawalan "AQ." atau "AIza", tanpa spasi.',
        };
      }
      return { ok: true, value: clean, provider: 'gemini' };
    }
    const openaiCheck = validateOpenAiKeyFormat(clean);
    if (!openaiCheck.ok) {
      return {
        ok: false,
        value: '',
        message: 'Format API key Generate Gambar tidak dikenali. Gunakan kunci OpenAI ("sk-...") atau Google Gemini ("AQ." / "AIza...").',
      };
    }
    return { ...openaiCheck, provider: 'openai' };
  }

  if (provider === 'gemini') {
    if (!clean) {
      return { ok: false, value: '', message: 'API key Google Gemini wajib diisi.' };
    }
    if (!isValidGeminiApiKeyFormat(clean)) {
      return {
        ok: false,
        value: '',
        message: 'Format API key Gemini tidak valid. Gunakan key Google AI Studio berawalan "AQ." atau "AIza", tanpa spasi.',
      };
    }
    return { ok: true, value: clean, provider };
  }

  if (provider === 'resend') {
    if (!clean) {
      return { ok: false, value: '', message: 'API key Resend Email wajib diisi.' };
    }
    if (!/^re_[A-Za-z0-9_-]{16,250}$/.test(clean)) {
      return {
        ok: false,
        value: '',
        message: 'Format API key Resend tidak valid. Harus diawali "re_", tanpa spasi.',
      };
    }
    return { ok: true, value: clean, provider };
  }

  const openaiCheck = validateOpenAiKeyFormat(clean);
  return { ...openaiCheck, provider: 'openai' };
}

export function validateOpenAiKeyFormat(apiKey = '') {
  const clean = String(apiKey || '').trim();
  if (!clean) {
    return { ok: false, value: '', message: 'API key OpenAI wajib diisi.' };
  }
  if (!/^sk-[A-Za-z0-9_-]{20,300}$/.test(clean)) {
    return {
      ok: false,
      value: '',
      message: 'Format API key OpenAI tidak valid. Harus diawali "sk-", tanpa spasi, dan minimal 23 karakter.',
    };
  }
  return { ok: true, value: clean };
}

export function maskOpenAiKey(key = '', slot = 'primary') {
  const clean = String(key || '').trim();
  if (!clean) return '';
  if (clean.length <= 8) return `${clean.slice(0, 3)}…`;
  const prefix =
    clean.startsWith('sk-proj-')
      ? 'sk-proj-'
      : clean.startsWith('AQ.')
      ? 'AQ.'
      : clean.startsWith('AIza') || slot === 'gemini'
      ? 'AIza'
      : clean.startsWith('re_') || slot === 'resend'
      ? 're_'
      : clean.slice(0, 3);
  return `${prefix}…${clean.slice(-4)}`;
}

export function fingerprintApiKey(key = '') {
  const clean = String(key || '').trim();
  if (!clean) return '';
  return crypto.createHash('sha256').update(clean, 'utf8').digest('hex').slice(0, 12);
}

function buildEnvelopeAad(slot, providerOverride) {
  const provider = providerOverride || resolveSlotProvider(slot);
  return Buffer.from(`fixprom-platform-llm|${slot}|${provider}|v1`, 'utf8');
}

/**
 * Encrypts a platform OpenAI API key using AES-256-GCM Envelope Encryption with AAD bound to `slot`.
 */
export function encryptPlatformApiKey(apiKey, slot = 'primary', env = process.env) {
  if (!PLATFORM_LLM_SLOTS.includes(slot)) {
    throw new Error('INVALID_PLATFORM_LLM_SLOT');
  }
  const kms = resolvePlatformMasterKey(env);
  if (!kms.configured || !kms.keyBuffer) {
    throw new Error('PLATFORM_LLM_MASTER_KEY_MISSING');
  }

  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) {
    kms.keyBuffer.fill(0);
    throw new Error('EMPTY_PLATFORM_API_KEY');
  }

  const provider = slot === 'image' && isGeminiApiKey(cleanKey) ? 'gemini' : resolveSlotProvider(slot);
  const aad = buildEnvelopeAad(slot, provider);
  const dataKey = crypto.randomBytes(32);
  const dataIv = crypto.randomBytes(12);
  const plaintextBuf = Buffer.from(cleanKey, 'utf8');

  try {
    const dataCipher = crypto.createCipheriv('aes-256-gcm', dataKey, dataIv);
    dataCipher.setAAD(aad);
    const encryptedData = Buffer.concat([dataCipher.update(plaintextBuf), dataCipher.final()]);
    const authTag = dataCipher.getAuthTag();

    const kekIv = crypto.randomBytes(12);
    const kekCipher = crypto.createCipheriv('aes-256-gcm', kms.keyBuffer, kekIv);
    kekCipher.setAAD(aad);
    const wrappedKey = Buffer.concat([kekCipher.update(dataKey), kekCipher.final()]);
    const kekTag = kekCipher.getAuthTag();
    const encryptedDataKey = Buffer.concat([kekIv, kekTag, wrappedKey]);

    return {
      slot,
      provider,
      key_version: 'v1',
      kek_id: kms.kekId,
      iv: dataIv.toString('hex'),
      auth_tag: authTag.toString('hex'),
      encrypted_data: encryptedData.toString('hex'),
      encrypted_data_key: encryptedDataKey.toString('hex'),
      masked_suffix: maskOpenAiKey(cleanKey, slot),
      key_fingerprint: fingerprintApiKey(cleanKey),
    };
  } finally {
    dataKey.fill(0);
    plaintextBuf.fill(0);
    kms.keyBuffer.fill(0);
  }
}

/**
 * Decrypts a stored `platform_llm_credentials` row. Fails closed on key mismatch or tampered AAD/ciphertext.
 */
export function decryptPlatformApiKey(row, env = process.env) {
  if (!row || typeof row !== 'object') {
    throw new Error('INVALID_CREDENTIAL_ROW');
  }
  const slot = String(row.slot || '').trim();
  if (!PLATFORM_LLM_SLOTS.includes(slot)) {
    throw new Error('INVALID_PLATFORM_LLM_SLOT');
  }
  const kms = resolvePlatformMasterKey(env);
  if (!kms.configured || !kms.keyBuffer) {
    throw new Error('PLATFORM_LLM_MASTER_KEY_MISSING');
  }
  if (String(row.kek_id || '') !== kms.kekId) {
    kms.keyBuffer.fill(0);
    throw new Error('PLATFORM_LLM_MASTER_KEY_MISMATCH');
  }

  const aad = buildEnvelopeAad(slot, row.provider || resolveSlotProvider(slot));
  let dataKey = null;
  let plainBuf = null;
  try {
    const wrappedBuf = Buffer.from(String(row.encrypted_data_key || ''), 'hex');
    if (wrappedBuf.length <= 28) {
      throw new Error('MALFORMED_WRAPPED_KEY');
    }
    const kekIv = wrappedBuf.subarray(0, 12);
    const kekTag = wrappedBuf.subarray(12, 28);
    const wrappedKey = wrappedBuf.subarray(28);

    const kekDecipher = crypto.createDecipheriv('aes-256-gcm', kms.keyBuffer, kekIv);
    kekDecipher.setAAD(aad);
    kekDecipher.setAuthTag(kekTag);
    dataKey = Buffer.concat([kekDecipher.update(wrappedKey), kekDecipher.final()]);

    const dataDecipher = crypto.createDecipheriv(
      'aes-256-gcm',
      dataKey,
      Buffer.from(String(row.iv || ''), 'hex')
    );
    dataDecipher.setAAD(aad);
    dataDecipher.setAuthTag(Buffer.from(String(row.auth_tag || ''), 'hex'));
    plainBuf = Buffer.concat([
      dataDecipher.update(Buffer.from(String(row.encrypted_data || ''), 'hex')),
      dataDecipher.final(),
    ]);

    return plainBuf.toString('utf8');
  } finally {
    if (dataKey) dataKey.fill(0);
    if (plainBuf) plainBuf.fill(0);
    kms.keyBuffer.fill(0);
  }
}

/**
 * Returns true if an OpenAI HTTP failure indicates credential rejection / exhausted quota
 * so callers can fail over from Admin vault key to server env fallback safely.
 */
export function isPlatformKeyAuthFailure(status, message = '') {
  const code = Number(status);
  if (code === 401 || code === 403) return true;
  if (code === 429 && /insufficient_quota|exceeded your current quota|billing/i.test(String(message || ''))) {
    return true;
  }
  return false;
}

async function fetchStoredCredentialRows(supabaseClient, bypassCache = false) {
  const now = Date.now();
  if (process.env.VERCEL_ENV !== 'production' && !bypassCache && Array.isArray(cachedCredentialRows) && now - cachedAtMs < KEY_CACHE_TTL_MS) {
    return cachedCredentialRows;
  }
  if (!supabaseClient) return [];
  try {
    const { data, error } = await supabaseClient
      .from(PLATFORM_LLM_TABLE)
      .select(
        'slot, provider, key_version, kek_id, iv, auth_tag, encrypted_data, encrypted_data_key, masked_suffix, key_fingerprint, last_used_at, last_status, updated_at, updated_by, sync_status, retired'
      )
      .in('slot', PLATFORM_LLM_SLOTS);
    if (error || !Array.isArray(data)) {
      return [];
    }
    cachedCredentialRows = data;
    cachedAtMs = now;
    return data;
  } catch {
    return [];
  }
}

/**
 * Resolves the active OpenAI API key for a given purpose (`'text'` | `'image'`).
 * Priority: Admin vault slot -> Admin primary (for `'image'`) -> Vercel `OPENAI_API_KEY` env fallback.
 */
export async function resolvePlatformOpenAIKey({
  supabaseClient,
  purpose = 'text',
  env = process.env,
  bypassCache = false,
  snapshot,
} = {}) {
  let envKey = String((purpose === 'image' && env?.OPENAI_IMAGE_API_KEY) || env?.OPENAI_API_KEY || '').trim();
  const rows = snapshot ?? await fetchStoredCredentialRows(supabaseClient, bypassCache);
  const bySlot = new Map(rows.map((r) => [r?.slot, r]));
  const candidateSlots = purpose === 'image' ? ['image', 'primary'] : ['primary'];

  for (const slot of candidateSlots) {
    const row = bySlot.get(slot);
    if (!row) continue;
    if (row.retired) {
      envKey = slot === 'image' ? String(env?.OPENAI_API_KEY || '').trim() : '';
      continue;
    }
    if (row.sync_status && row.key_fingerprint !== fingerprintApiKey(envKey)) envKey = '';
    try {
      const apiKey = decryptPlatformApiKey(row, env).trim();
      if (!apiKey) continue;
      return {
        apiKey,
        source: slot === 'image' ? 'admin_image' : 'admin_primary',
        fingerprint: row.key_fingerprint || fingerprintApiKey(apiKey),
        maskedSuffix: row.masked_suffix || maskOpenAiKey(apiKey),
        fallbackApiKey: !row.sync_status && envKey && envKey !== apiKey ? envKey : '',
      };
    } catch (err) {
      console.error(`[platform-llm-vault] decrypt failed slot=${slot} reason=${err?.message || 'unknown'}`);
    }
  }

  return {
    apiKey: envKey,
    source: envKey ? 'server_env' : 'none',
    fingerprint: envKey ? fingerprintApiKey(envKey) : '',
    maskedSuffix: envKey ? maskOpenAiKey(envKey) : '',
    fallbackApiKey: '',
  };
}

/**
 * Resolves the active Google Gemini API key (`admin_gemini` vault slot -> `GEMINI_API_KEY`/`GOOGLE_API_KEY` env).
 */
export async function resolvePlatformGeminiKey({
  supabaseClient,
  env = process.env,
  bypassCache = false,
  snapshot,
} = {}) {
  let envKey = String(env?.GEMINI_API_KEY || env?.GOOGLE_API_KEY || '').trim();
  const rows = snapshot ?? await fetchStoredCredentialRows(supabaseClient, bypassCache);
  const row = rows.find((r) => r?.slot === 'gemini');
  if (row?.retired || (row?.sync_status && row.key_fingerprint !== fingerprintApiKey(envKey))) envKey = '';
  if (row && !row.retired) {
    try {
      const apiKey = decryptPlatformApiKey(row, env).trim();
      if (apiKey) {
        return {
          apiKey,
          source: 'admin_gemini',
          fingerprint: row.key_fingerprint || fingerprintApiKey(apiKey),
          maskedSuffix: row.masked_suffix || maskOpenAiKey(apiKey, 'gemini'),
          fallbackApiKey: !row.sync_status && envKey && envKey !== apiKey ? envKey : '',
        };
      }
    } catch (err) {
      console.error(`[platform-llm-vault] decrypt failed slot=gemini reason=${err?.message || 'unknown'}`);
    }
  }
  return {
    apiKey: envKey,
    source: envKey ? 'server_env' : 'none',
    fingerprint: envKey ? fingerprintApiKey(envKey) : '',
    maskedSuffix: envKey ? maskOpenAiKey(envKey, 'gemini') : '',
    fallbackApiKey: '',
  };
}

/**
 * Resolves the active Resend Transactional Email API key (`admin_resend` vault slot -> `RESEND_API_KEY` env).
 */
export async function resolvePlatformResendKey({
  supabaseClient,
  env = process.env,
  bypassCache = false,
  snapshot,
} = {}) {
  let envKey = String(env?.RESEND_API_KEY || '').trim();
  const rows = snapshot ?? await fetchStoredCredentialRows(supabaseClient, bypassCache);
  const row = rows.find((r) => r?.slot === 'resend');
  if (row?.retired || (row?.sync_status && row.key_fingerprint !== fingerprintApiKey(envKey))) envKey = '';
  if (row && !row.retired) {
    try {
      const apiKey = decryptPlatformApiKey(row, env).trim();
      if (apiKey) {
        return {
          apiKey,
          source: 'admin_resend',
          fingerprint: row.key_fingerprint || fingerprintApiKey(apiKey),
          maskedSuffix: row.masked_suffix || maskOpenAiKey(apiKey, 'resend'),
          fallbackApiKey: !row.sync_status && envKey && envKey !== apiKey ? envKey : '',
        };
      }
    } catch (err) {
      console.error(`[platform-llm-vault] decrypt failed slot=resend reason=${err?.message || 'unknown'}`);
    }
  }
  return {
    apiKey: envKey,
    source: envKey ? 'server_env' : 'none',
    fingerprint: envKey ? fingerprintApiKey(envKey) : '',
    maskedSuffix: envKey ? maskOpenAiKey(envKey, 'resend') : '',
    fallbackApiKey: '',
  };
}

// Throttle repeated successes only. Record recovery immediately after a provider failure.
export async function markPlatformKeyUsage({ supabaseClient, slot = 'primary', status = '200', fingerprint, diagnostic } = {}) {
  if (!supabaseClient || !PLATFORM_LLM_SLOTS.includes(slot)) return;
  const now = Date.now();
  const previous = lastUsageMarkedAtMs.get(slot);
  if (String(status) === '200' && previous?.fingerprint === fingerprint &&
      previous && now - previous.at < USAGE_MARK_THROTTLE_MS) return;
  lastUsageMarkedAtMs.delete(slot);
  try {
    let query = supabaseClient.from(PLATFORM_LLM_TABLE)
      .update({ last_used_at: new Date(now).toISOString(), last_status: diagnostic ? JSON.stringify({status, details: diagnostic}) : String(status).slice(0, 64) })
      .eq('slot', slot);
    if (fingerprint) query = query.eq('key_fingerprint', fingerprint);
    if (query.abortSignal) query = query.abortSignal(AbortSignal.timeout(1500));
    const { error } = await query;
    if (!error && String(status) === '200') lastUsageMarkedAtMs.set(slot, { at: now, fingerprint });
  } catch {
    // Telemetry must never change generation or billing.
  }
}

/**
 * Returns write-only metadata, decryptability health, active sources, and last 20 audit rows for Admin UI.
 * Never returns plaintext secrets.
 */
export async function getPlatformLlmKeyStatus({ supabaseClient, env = process.env } = {}) {
  const envKey = String(env?.OPENAI_API_KEY || '').trim();
  const master = resolvePlatformMasterKey(env);
  if (master.keyBuffer) master.keyBuffer.fill(0);

  const rows = await fetchStoredCredentialRows(supabaseClient, true);
  const bySlot = new Map(rows.map((r) => [r?.slot, r]));

  const slots = PLATFORM_LLM_SLOTS.map((slot) => {
    const row = bySlot.get(slot);
    if (!row || row.retired) {
      return {
        slot,
        sync: row?.sync_status || null,
        configured: false,
        maskedSuffix: '',
        fingerprint: '',
        updatedAt: null,
        lastUsedAt: null,
        lastStatus: null,
        decryptable: false,
      };
    }
    let decryptable = false;
    try {
      const decrypted = decryptPlatformApiKey(row, env);
      decryptable = Boolean(decrypted && decrypted.trim().length > 0);
    } catch {
      decryptable = false;
    }
    return {
      slot,
      configured: true,
      sync: row.sync_status || null,
      maskedSuffix: row.masked_suffix || '',
      fingerprint: row.key_fingerprint || '',
      updatedAt: row.updated_at || null,
      lastUsedAt: row.last_used_at || null,
      ...readUsageStatus(row.last_status),
      decryptable,
    };
  });

  // Use a single snapshot for all status fields, including concurrent rotations.
  const [textResolved, imageResolved, geminiResolved, resendResolved] = await Promise.all([
    resolvePlatformOpenAIKey({ supabaseClient, purpose: 'text', env, snapshot: rows }),
    resolvePlatformOpenAIKey({ supabaseClient, purpose: 'image', env, snapshot: rows }),
    resolvePlatformGeminiKey({ supabaseClient, env, snapshot: rows }),
    resolvePlatformResendKey({ supabaseClient, env, snapshot: rows }),
  ]);
  const geminiEnvKey = String(env?.GEMINI_API_KEY || env?.GOOGLE_API_KEY || '').trim();
  const resendEnvKey = String(env?.RESEND_API_KEY || '').trim();

  let audit = [];
  if (supabaseClient) {
    try {
      const { data: auditRows, error: auditErr } = await supabaseClient
        .from(PLATFORM_LLM_AUDIT_TABLE)
        .select('id, slot, action, actor_method, client_ip, user_agent, key_fingerprint, masked_suffix, created_at')
        .order('created_at', { ascending: false })
        .limit(20);
      if (!auditErr && Array.isArray(auditRows)) {
        audit = auditRows;
      }
    } catch {
      audit = [];
    }
  }

  return {
    masterKeyConfigured: master.configured,
    envFallbackConfigured: Boolean(envKey),
    envFallbackMasked: envKey ? maskOpenAiKey(envKey) : '',
    geminiEnvConfigured: Boolean(geminiEnvKey),
    geminiEnvMasked: geminiEnvKey ? maskOpenAiKey(geminiEnvKey, 'gemini') : '',
    resendEnvConfigured: Boolean(resendEnvKey),
    resendEnvMasked: resendEnvKey ? maskOpenAiKey(resendEnvKey, 'resend') : '',
    activeSource: {
      text: textResolved.source,
      image: imageResolved.source,
      gemini: geminiResolved.source,
      resend: resendResolved.source,
    },
    slots,
    audit,
  };
}
