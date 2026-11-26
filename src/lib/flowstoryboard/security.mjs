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
 * Extract normalized client IP address from Vercel / proxy request headers.
 */
export function extractClientIp(req) {
  const xff = req?.headers?.['x-forwarded-for'];
  let raw = '';
  if (typeof xff === 'string' && xff.trim()) {
    raw = xff.split(',')[0].trim();
  } else if (Array.isArray(xff) && xff.length > 0) {
    raw = String(xff[0]).split(',')[0].trim();
  } else if (req?.headers?.['cf-connecting-ip']) {
    raw = String(req.headers['cf-connecting-ip']).trim();
  } else if (req?.headers?.['x-real-ip']) {
    raw = String(req.headers['x-real-ip']).trim();
  } else if (req?.socket?.remoteAddress) {
    raw = String(req.socket.remoteAddress).trim();
  }

  if (!raw) return 'unknown';
  if (raw.startsWith('::ffff:')) raw = raw.slice(7);
  return raw.slice(0, 64);
}

/**
 * Detect official AI cloud connector runners (Claude Chat Web / ChatGPT Web)
 * whose HTTP egress originates from Anthropic / OpenAI cloud pools.
 */
export function isAiPlatformCloudAgent(req) {
  const ua = String(req?.headers?.['user-agent'] || '').toLowerCase();
  const origin = String(req?.headers?.origin || '').toLowerCase();
  return (
    ua.includes('claude-user') ||
    ua.includes('anthropic') ||
    ua.includes('openai') ||
    ua.includes('chatgpt') ||
    /^https:\/\/(chatgpt\.com|claude\.ai|claude\.com)$/.test(origin)
  );
}

/**
 * Mask an IPv4/IPv6 address for safe user-facing error messages.
 */
export function maskIp(ip) {
  if (!ip || ip === 'unknown') return 'unknown';
  if (ip.includes('.')) {
    const parts = ip.split('.');
    if (parts.length === 4) return `${parts[0]}.${parts[1]}.*.*`;
  }
  return `${ip.slice(0, 8)}***`;
}

/**
 * Enforce single-IP binding (when applicable) and record access audit telemetry.
 */
export async function verifyAndBindApiKeyIp(
  adminSupabase,
  { keyRow, req, clientType, endpoint, recordIfEmpty = true }
) {
  const clientIp = extractClientIp(req);
  const userAgent = String(req?.headers?.['user-agent'] || '').slice(0, 240);
  const cloudRunner = isAiPlatformCloudAgent(req);
  const lockEnabled = keyRow?.ip_lock_enabled !== false;

  const logEvent = (status, reason = null) => {
    try {
      adminSupabase
        .from('api_key_access_logs')
        .insert({
          api_key_id: keyRow.id,
          user_id: keyRow.user_id,
          client_ip: clientIp,
          user_agent: userAgent || null,
          client_type: clientType,
          endpoint,
          status,
          reason,
        })
        .then(() => {}, () => {});
    } catch {
      // non-blocking telemetry
    }
  };

  // Non-cloud callers (Direct API, CLI, Claude Desktop, OAuth browser form) are strictly locked to bound_ip
  if (!cloudRunner && lockEnabled && clientIp !== 'unknown') {
    if (keyRow.bound_ip && keyRow.bound_ip !== clientIp) {
      logEvent('blocked_ip_mismatch', `Expected ${keyRow.bound_ip}, got ${clientIp}`);
      return {
        ok: false,
        status: 403,
        error: 'IP_MISMATCH',
        message: `API Key Fixprom terkunci ke IP terdaftar (${maskIp(keyRow.bound_ip)}) dan tidak dapat dipakai di perangkat/jaringan lain. Reset Kunci IP di fixprom.com -> Developer Tools jika Anda berpindah jaringan.`,
      };
    }
  }

  const updates = {
    last_used_at: new Date().toISOString(),
    last_ip: clientIp !== 'unknown' ? clientIp : keyRow.last_ip || null,
    last_user_agent: userAgent || keyRow.last_user_agent || null,
  };

  // First direct/browser use binds the IP automatically if not set yet
  if (!cloudRunner && !keyRow.bound_ip && recordIfEmpty && clientIp !== 'unknown') {
    updates.bound_ip = clientIp;
  }

  try {
    adminSupabase.from('api_keys').update(updates).eq('id', keyRow.id).then(() => {}, () => {});
  } catch {
    // non-blocking
  }

  logEvent(cloudRunner ? 'allowed_cloud_mcp' : 'allowed');
  return { ok: true, clientIp, boundIp: updates.bound_ip || keyRow.bound_ip || null };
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
