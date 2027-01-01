const seen = new Map<string, number>();
const day = 24 * 60 * 60 * 1000;

export function showGuestPromo(code: string, open: () => void, now = Date.now()) {
  const key = 'fixprom:guest-promo:' + code;
  let last = seen.get(key) || 0;
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try { last = Math.max(last, Number(window[name].getItem(key)) || 0); }
    catch { /* Storage may be disabled. */ }
  }
  if (last && now - last >= 0 && now - last < day) return false;
  open();
  seen.set(key, now);
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try { window[name].setItem(key, String(now)); break; }
    catch { /* Keep the in-memory limit if neither store is available. */ }
  }
  return true;
}

// Rebuild a local destination. Never forward auth tokens or arbitrary return URLs.
export function promoPath(path: '/pricing' | '/login' | '/signup', search: string, selectedPlan?: string) {
  const input = new URLSearchParams(search);
  const voucher = input.get('voucher') || '';
  const billing = input.get('billing');
  if (input.get('promo') !== '1' || !/^[A-Z0-9_-]{3,40}$/.test(voucher) ||
      (billing !== 'monthly' && billing !== 'yearly')) return null;
  const params = new URLSearchParams({ promo: '1', voucher, billing });
  const plan = selectedPlan ?? input.get('plan');
  if (plan === 'pro' || plan === 'studio') params.set('plan', plan);
  return path + '?' + params;
}
