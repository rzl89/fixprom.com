/**
 * FlowStoryboard authorization through the existing Fixprom Developer Tools API key.
 * Credential verification is delegated to /api/manage-apikey?action=verify_server.
 * This module does not create, rotate, or store API keys.
 */

const API_KEY_RE = /^fxp_[0-9a-f]{64}$/;
const KEY_ID_RE = /^[0-9a-zA-Z-]{8,64}$/;

function getVerifierUrl() {
  const deploymentHost = String(process.env.VERCEL_URL || '')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const baseUrl = String(
    process.env.FIXPROM_BASE_URL ||
    (deploymentHost ? 'https://' + deploymentHost : 'https://www.fixprom.com')
  ).replace(/\/+$/, '');
  return baseUrl + '/api/manage-apikey?action=verify_server';
}

/**
 * Verify an existing Developer Tools fxp_ key or its database key ID.
 * The internal server secret stays inside the server runtime.
 */
export async function verifyDeveloperApiKey({ key, keyId } = {}) {
  const serverSecret = String(process.env.MCP_VERIFY_SECRET || '');
  if (serverSecret.length < 16) {
    return { ok: false, status: 503, reason: 'Verifikasi API Key belum dikonfigurasi di server Fixprom.' };
  }

  let payload;
  if (typeof key === 'string') {
    if (!API_KEY_RE.test(key)) {
      return { ok: false, status: 401, reason: 'Format API Key Fixprom tidak valid.' };
    }
    payload = { key };
  } else if (typeof keyId === 'string') {
    if (!KEY_ID_RE.test(keyId)) {
      return { ok: false, status: 401, reason: 'Identitas API Key Fixprom tidak valid.' };
    }
    payload = { key_id: keyId };
  } else {
    return { ok: false, status: 400, reason: 'API Key Developer Tools wajib disertakan.' };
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
    });
  } catch {
    return { ok: false, status: 503, reason: 'Endpoint verifikasi API Key Fixprom tidak dapat dihubungi.' };
  }

  let result;
  try {
    result = await response.json();
  } catch {
    return { ok: false, status: 502, reason: 'Respons endpoint verifikasi API Key Fixprom tidak valid.' };
  }

  if (!response.ok) {
    return {
      ok: false,
      status: response.status >= 500 ? 503 : response.status,
      reason: result?.message || 'Verifikasi API Key Fixprom gagal.',
    };
  }

  if (result?.valid !== true || !result?.user_id || !result?.key_id) {
    return { ok: false, status: 401, reason: 'API Key Fixprom tidak valid, tidak aktif, atau telah dicabut.' };
  }

  return {
    ok: true,
    status: 200,
    userId: String(result.user_id),
    keyId: String(result.key_id),
    keyPrefix: result.key_prefix || null,
    planTier: result.plan_tier || 'free',
    planActive: result.plan_active === true,
    hasCredits: result.has_credits === true,
  };
}
