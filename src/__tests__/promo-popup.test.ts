import { describe, expect, it } from 'vitest';
import {
  EMPTY_PROMO_POPUP, normalizePromoPopup, validatePromoPopup, isPromoPopupActive,
  publicPromoPopup, safePromoImageUrl, isPromoUuid,
} from '@/lib/promo-popup.mjs';

const campaign = {
  ...EMPTY_PROMO_POPUP, campaignId: 'd4166c49-061a-4e76-9d8c-29fa53a31cd7',
  enabled: true, title: 'Promo Januari', description: 'Diskon paket pilihan.',
  startsAt: '2027-01-01T00:00:00Z', expiresAt: '2027-01-03T00:00:00Z',
};
const start = Date.parse(campaign.startsAt);
const end = Date.parse(campaign.expiresAt);

describe('promo popup', () => {
  it('is disabled by default and respects the inclusive start and exclusive end', () => {
    expect(isPromoPopupActive(EMPTY_PROMO_POPUP, start)).toBe(false);
    expect(isPromoPopupActive(campaign, start - 1)).toBe(false);
    expect(isPromoPopupActive(campaign, start)).toBe(true);
    expect(isPromoPopupActive(campaign, end - 1)).toBe(true);
    expect(isPromoPopupActive(campaign, end)).toBe(false);
    expect(isPromoPopupActive({ ...campaign, enabled: false }, start)).toBe(false);
    expect(isPromoPopupActive({ ...campaign, campaignId: '' }, start)).toBe(false);
  });
  it('requires valid content and a valid schedule before activation', () => {
    expect(validatePromoPopup({ ...campaign, title: '' }).error).toBeTruthy();
    expect(validatePromoPopup({ ...campaign, expiresAt: campaign.startsAt }).error).toBeTruthy();
    expect(validatePromoPopup({ ...campaign, startsAt: 'invalid' }).error).toBeTruthy();
    expect(validatePromoPopup({ ...campaign, imageUrl: 'javascript:alert(1)' }).error).toBeTruthy();
    expect(validatePromoPopup({ ...campaign, voucherId: 'bad' }).error).toBeTruthy();
    expect(validatePromoPopup(campaign).error).toBeUndefined();
  });
  it('only accepts HTTPS images without embedded credentials', () => {
    expect(safePromoImageUrl('https://example.com/banner.png')).toBe('https://example.com/banner.png');
    for (const url of ['http://example.com/a', 'data:image/png,abc', 'javascript:alert(1)', 'https://user:pass@example.com/a']) {
      expect(safePromoImageUrl(url)).toBe('');
    }
  });
  it('limits public fields and never exposes private voucher identifiers or unvalidated codes', () => {
    const config = normalizePromoPopup({ ...campaign, voucherId: campaign.campaignId, internal: 'secret' });
    const pub = publicPromoPopup(config, 'HEMAT20');
    expect(pub.voucherCode).toBe('HEMAT20');
    expect(pub).not.toHaveProperty('voucherId');
    expect(pub).not.toHaveProperty('internal');
    expect(publicPromoPopup(config, 'https://evil.example').voucherCode).toBe('');
    expect(isPromoUuid('not-a-uuid')).toBe(false);
  });
});

