import { createHmac } from 'node:crypto';
import { safeEqual } from './crypto.mjs';

/**
 * Retrieve cryptographic signing secret strictly from server environment variables.
 * Fails closed (returns null) if not configured — never falls back to a hardcoded string.
 */
export function getSigningSecret() {
  const secret =
    process.env.OAUTH_SIGNING_SECRET ||
    process.env.MCP_VERIFY_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    '';
  return secret && secret.length >= 16 ? secret : null;
}

/**
 * Record API key usage without collecting or binding the caller's IP address.
 * The existing key hash, active status, subscription checks, and revocation
 * remain the authentication controls.
 */
export function recordApiKeyUse(adminSupabase, keyRow) {
  if (!keyRow?.id) return;

  try {
    adminSupabase
      .from('api_keys')
      .update({ last_used_at: new Date().toISOString() })
      .eq('id', keyRow.id)
      .then(() => {}, () => {});
  } catch {
    // Non-blocking usage telemetry.
  }
}

/**
 * Sign internal MCP -> v1-tools calls with HMAC-SHA256 so /api/mcp never needs hardcoded 'admin' tokens.
 */
export function createInternalMcpHeaders(userId) {
  const secret = getSigningSecret();
  if (!secret || !userId) return null;
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = createHmac('sha256', secret)
    .update(`mcp-internal:${userId}:${ts}`)
    .digest('hex');
  return {
    'x-mcp-user-id': String(userId),
    'x-mcp-ts': ts,
    'x-mcp-internal-sig': sig,
  };
}

/**
 * Verify internal HMAC-signed MCP -> v1-tools request headers.
 */
export function verifyInternalMcpHeaders(req) {
  const secret = getSigningSecret();
  if (!secret) return null;
  const userId = String(req?.headers?.['x-mcp-user-id'] || '').trim();
  const ts = String(req?.headers?.['x-mcp-ts'] || '').trim();
  const sig = String(req?.headers?.['x-mcp-internal-sig'] || '').trim();
  if (!userId || !ts || !sig) return null;

  const tsNum = Number(ts);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > 120) return null;

  const expected = createHmac('sha256', secret)
    .update(`mcp-internal:${userId}:${ts}`)
    .digest('hex');
  return safeEqual(sig, expected) ? userId : null;
}

/**
 * Apply restricted CORS headers for first-party web app & allowed AI connector origins.
 */
export function applyRestrictedCors(req, res, { allowAiPlatforms = false } = {}) {
  const origin = String(req?.headers?.origin || '');
  const isFirstParty =
    /^https:\/\/(www\.)?fixprom\.com$/i.test(origin) ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin) ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
  const isAiPlatform =
    allowAiPlatforms &&
    /^https:\/\/(chatgpt\.com|claude\.ai|claude\.com|gemini\.google\.com|aistudio\.google\.com)$/i.test(origin);

  if (isFirstParty || isAiPlatform) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
}
