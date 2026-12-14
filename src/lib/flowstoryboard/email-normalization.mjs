/**
 * Shared Email Syntax & Canonical Normalization — Fixprom Anti-Abuse Shield
 * Prevents Gmail dot-tricks (`b.u.d.i@gmail.com`) and `+alias` (`user+1@domain.com`)
 * from bypassing single-account Free Trial limits.
 */

const PLUS_TAG_PROVIDERS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'yahoo.com',
  'ymail.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'proton.me',
  'protonmail.com',
  'fastmail.com',
]);

export function isValidEmailSyntax(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean || clean.length > 254) return false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) return false;
  const parts = clean.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain || local.includes('..') || domain.includes('..')) return false;
  if (domain.startsWith('.') || domain.endsWith('.') || domain.startsWith('-') || domain.endsWith('-')) {
    return false;
  }
  return true;
}

export function normalizeCanonicalEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  const atIndex = clean.indexOf('@');
  if (atIndex <= 0 || atIndex === clean.length - 1) return '';

  let local = clean.slice(0, atIndex);
  let domain = clean.slice(atIndex + 1);

  if (domain === 'googlemail.com') {
    domain = 'gmail.com';
  }

  // Strip `+alias` sub-addressing on major providers (and safely across all providers for trial lock)
  const plusIdx = local.indexOf('+');
  if (plusIdx > 0 && (PLUS_TAG_PROVIDERS.has(domain) || domain.includes('.'))) {
    local = local.slice(0, plusIdx);
  }

  // Google ignores dots in the local part (`a.b.c@gmail.com` === `abc@gmail.com`)
  if (domain === 'gmail.com') {
    local = local.replace(/\./g, '');
  }

  return local && domain ? `${local}@${domain}` : '';
}
