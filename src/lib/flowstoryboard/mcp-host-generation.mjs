import { randomUUID } from 'node:crypto';
import { sha256hex, signJwt, verifyJwt } from './crypto.mjs';

export const MCP_FALLBACK_MODEL = 'gpt-6.1-terra';
export const MCP_FALLBACK_CREDITS = 15;
export const MCP_FALLBACK_REASONS = Object.freeze(['quota_exhausted', 'image_generation_unavailable', 'host_technical_error']);
const quoteLabel = 'paid-storyboard-render-quote-v2';

function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  return '{' + Object.keys(value).sort().map((key) =>
    JSON.stringify(key) + ':' + canonicalJson(value[key])).join(',') + '}';
}

export function mcpRenderInput(args = {}) {
  const fields = ['imageJson', 'categoryId', 'aspectRatio', 'modelImage', 'productImage',
    'referenceLockMode', 'productBrandName', 'timeTravelLocationId', 'cameraMode'];
  return Object.fromEntries(fields.filter((key) => args[key] !== undefined).map((key) => [key, args[key]]));
}

export function validMcpRenderInput(payload) {
  return payload?.imageJson && typeof payload.imageJson === 'object' &&
    Array.isArray(payload.imageJson.panels) && [8, 9].includes(payload.imageJson.panels.length) &&
    (payload.aspectRatio === undefined || ['9:16', '16:9', '1:1', '4:5'].includes(payload.aspectRatio));
}

export function makeMcpRenderQuote({ userId, payload, reason, secret, now = Date.now() }) {
  if (!secret || !userId || !validMcpRenderInput(payload) || !MCP_FALLBACK_REASONS.includes(reason)) return '';
  return signJwt({
    sub: userId,
    jti: randomUUID(),
    hash: sha256hex(canonicalJson(payload)),
    reason,
    cost: MCP_FALLBACK_CREDITS,
    exp: Math.floor(now / 1000) + 300,
  }, secret, quoteLabel);
}

export function readMcpRenderQuote({ userId, payload, token, secret, now = Date.now() }) {
  if (!secret || !userId || !validMcpRenderInput(payload) || typeof token !== 'string' || token.length > 2048) return null;
  try {
    const quote = verifyJwt(token, secret, quoteLabel, { now });
    if (quote.sub !== userId || quote.hash !== sha256hex(canonicalJson(payload)) ||
        typeof quote.jti !== 'string' || quote.cost !== MCP_FALLBACK_CREDITS ||
        !MCP_FALLBACK_REASONS.includes(quote.reason)) return null;
    return quote;
  } catch {
    return null;
  }
}

export function mcpHostInputs(args = {}) {
  // Keep reference media in the chat host on the normal path.
  const omitted = ['modelImage', 'productImage', 'imageADataUrl', 'imageBDataUrl', 'imageAUrl', 'imageBUrl', 'customApiKey'];
  return Object.fromEntries(Object.entries(args || {}).filter(([key]) => !omitted.includes(key)));
}
