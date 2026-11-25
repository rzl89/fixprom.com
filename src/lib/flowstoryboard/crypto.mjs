import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const b64u = {
  enc: (buf) => Buffer.from(buf).toString('base64url'),
  dec: (str) => Buffer.from(str, 'base64url'),
};

export function sha256hex(s) { return createHash('sha256').update(s).digest('hex'); }
export function randomId(bytes = 16) { return randomBytes(bytes).toString('base64url'); }

export function safeEqual(a, b) {
  const x = Buffer.from(String(a)); const y = Buffer.from(String(b));
  if (x.length !== y.length) return false;
  return timingSafeEqual(x, y);
}

// Subkunci per tujuan agar token satu jenis tidak bisa dipakai sebagai jenis lain.
function subkey(secret, label) { return createHmac('sha256', secret).update('fsp-mcp:' + label).digest(); }

export function signJwt(payload, secret, label) {
  const header = b64u.enc(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64u.enc(JSON.stringify(payload));
  const sig = createHmac('sha256', subkey(secret, label)).update(`${header}.${body}`).digest();
  return `${header}.${body}.${b64u.enc(sig)}`;
}

export function verifyJwt(token, secret, label, { now = Date.now() } = {}) {
  if (typeof token !== 'string') throw new Error('token_malformed');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('token_malformed');
  const [h, p, s] = parts;
  let header;
  try { header = JSON.parse(b64u.dec(h).toString('utf8')); } catch { throw new Error('token_malformed'); }
  if (header.alg !== 'HS256') throw new Error('token_alg');
  const expected = createHmac('sha256', subkey(secret, label)).update(`${h}.${p}`).digest();
  const given = b64u.dec(s);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw new Error('token_signature');
  let payload;
  try { payload = JSON.parse(b64u.dec(p).toString('utf8')); } catch { throw new Error('token_malformed'); }
  if (typeof payload.exp !== 'number' || payload.exp * 1000 <= now) throw new Error('token_expired');
  return payload;
}

export function looksLikeJwt(t) { return /^[\w-]+\.[\w-]+\.[\w-]+$/.test(t); }

// PKCE S256: BASE64URL(SHA256(code_verifier))
export function pkceS256(verifier) { return createHash('sha256').update(verifier).digest('base64url'); }
export const PKCE_VERIFIER_RE = /^[A-Za-z0-9\-._~]{43,128}$/;
export const PKCE_CHALLENGE_RE = /^[A-Za-z0-9\-_]{43}$/;
