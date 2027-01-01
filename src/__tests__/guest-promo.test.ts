import { afterEach, describe, expect, it, vi } from 'vitest';
import { promoPath, showGuestPromo } from '../lib/guest-promo';
import { publicSubscriptionOffers } from '../lib/voucher-popup.mjs';

afterEach(() => { vi.unstubAllGlobals(); });

describe('landing page guest offers', () => {
  const now = Date.parse('2027-01-01T05:00:00Z');
  const row = { id: 'database-id', code: 'TEST30', is_active: true, show_banner: true,
    discount_type: 'percent', discount_value: 30, max_discount_amount: 20000,
    applicable_products: ['studio_yearly'], quota_total: 2, quota_used: 1 };
  it('publishes only eligible subscription offer fields, ordered by priority', () => {
    const result = publicSubscriptionOffers([row, { ...row, popup_priority: 7, code: 'FIRST' },
      ...[{ show_banner: false }, { reserved_count: 1 }, { quota_used: 2 }, { is_active: false },
        { min_order_amount: 2000000 }, { applicable_products: ['topup_100'] },
        { starts_at: new Date(now + 1).toISOString() }, { expires_at: new Date(now).toISOString() }]
        .map(fields => ({ ...row, ...fields, code: 'HIDDEN' }))], {}, now);
    expect(result.map(o => o.voucherCode)).toEqual(['FIRST', 'TEST30']);
    expect(result[0].products).toEqual(['studio_yearly']);
    expect(JSON.stringify(result)).not.toMatch(/database-id|quota_used|reserved_count/);
  });

  it('counts successful opens only, per voucher and rolling 24 hours', () => {
    const open = vi.fn();
    expect(() => showGuestPromo('SHOW', () => { throw Error(); }, now)).toThrow();
    expect(showGuestPromo('SHOW', open, now)).toBe(true);
    expect(showGuestPromo('OTHER', open, now)).toBe(true);
    expect(showGuestPromo('SHOW', open, now + 86399999)).toBe(false);
    expect(showGuestPromo('SHOW', open, now + 86400000)).toBe(true);
    expect(open).toHaveBeenCalledTimes(3);
  });

  it('respects a recent view in another tab', () => {
    const open = vi.fn();
    vi.stubGlobal('window', { localStorage: { getItem: () => String(now) } });
    expect(showGuestPromo('TABS', open, now + 4000)).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });

  it('carries the chosen plan through login or signup without redirect targets or tokens', () => {
    const search = '?promo=1&voucher=TEST30&billing=yearly';
    const next = promoPath('/login', search + '&redirect=https://evil.test&access_token=a', 'studio');
    expect(next).toBe('/login' + search + '&plan=studio');
    expect(promoPath('/signup', next!.slice(6))).toBe('/signup' + search + '&plan=studio');
    expect(promoPath('/pricing', search + '&plan=studio', '')).toBe('/pricing' + search);
    expect(promoPath('/pricing', search.replace('TEST30', '%2F%2Fbad'))).toBeNull();
    expect(promoPath('/pricing', search.replace('promo=1', 'promo=0'))).toBeNull();
    expect(promoPath('/pricing', search.replace('yearly', 'bad'))).toBeNull();
  });
});
