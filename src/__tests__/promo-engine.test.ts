import { describe, it, expect } from 'vitest';
import {
  resolveProductKey,
  resolveProductPrice,
  normalizePromoPricingMap,
  normalizeVoucherRow,
  evaluateVoucher,
  MIN_PAYABLE_AMOUNT_IDR,
} from '@/lib/promo-engine.mjs';
import { parseCatalog } from '@/hooks/usePublicCatalog';

const pricingConfig = {
  proPriceMonthly: 69000,
  proPriceYearly: 599000,
  studioPriceMonthly: 149000,
  studioPriceYearly: 1290000,
};

describe('Promo Pricing (Harga Coret) & Voucher Engine', () => {
  it('resolves all 6 product keys correctly', () => {
    expect(resolveProductKey({ planTier: 'pro', billingCycle: 'monthly' })).toBe('pro_monthly');
    expect(resolveProductKey({ planTier: 'pro', billingCycle: 'yearly' })).toBe('pro_yearly');
    expect(resolveProductKey({ planTier: 'studio', billingCycle: 'monthly' })).toBe('studio_monthly');
    expect(resolveProductKey({ planTier: 'studio', billingCycle: 'yearly' })).toBe('studio_yearly');
    expect(resolveProductKey({ topUpPackageId: 'topup_100' })).toBe('topup_100');
    expect(resolveProductKey({ topUpPackageId: 'topup_300' })).toBe('topup_300');
  });

  it('computes harga coret (strikethrough) within schedule window and ignores expired promos', () => {
    const nowMs = Date.parse('2027-01-01T12:00:00Z');
    const promoPricing = normalizePromoPricingMap({
      pro_monthly: {
        enabled: true,
        originalPrice: 99000,
        salePrice: 59000,
        label: 'Promo Tahun Baru',
        startsAt: '2027-01-01T00:00:00Z',
        expiresAt: '2027-01-05T00:00:00Z',
      },
      topup_100: {
        enabled: true,
        originalPrice: 35000,
        salePrice: 20000,
        label: 'Expired Promo',
        expiresAt: '2026-12-31T23:59:59Z',
      },
    });

    const pro = resolveProductPrice({ productKey: 'pro_monthly', pricingConfig, promoPricing, nowMs });
    expect(pro.hasStrikethrough).toBe(true);
    expect(pro.originalPrice).toBe(99000);
    expect(pro.salePrice).toBe(59000);
    expect(pro.promoDiscountAmount).toBe(40000);
    expect(pro.promoDiscountPct).toBe(40);
    expect(pro.promoLabel).toBe('Promo Tahun Baru');

    const topup = resolveProductPrice({ productKey: 'topup_100', pricingConfig, promoPricing, nowMs });
    expect(topup.hasStrikethrough).toBe(false);
    expect(topup.salePrice).toBe(25000);
  });

  it('evaluates percent & fixed vouchers, caps, minimum spend, stacking, quota, and Duitku floor', () => {
    const nowMs = Date.parse('2027-01-01T12:00:00Z');
    const promoPricing = normalizePromoPricingMap({
      pro_monthly: { enabled: true, originalPrice: 99000, salePrice: 59000, label: 'Promo' },
    });
    const proPromo = resolveProductPrice({ productKey: 'pro_monthly', pricingConfig, promoPricing, nowMs });

    const percentVoucher = normalizeVoucherRow({
      code: 'HEMAT20',
      name: 'Diskon 20%',
      discount_type: 'percent',
      discount_value: 20,
      max_discount_amount: 10000,
      min_order_amount: 50000,
      applicable_products: ['all'],
      allow_stacking_with_promo: true,
      quota_total: 10,
      quota_used: 2,
      once_per_user: true,
      is_active: true,
    });
    const r1 = evaluateVoucher({ voucher: percentVoucher, productPrice: proPromo, nowMs });
    expect(r1.ok).toBe(true);
    expect(r1.voucherDiscountAmount).toBe(10000); // capped at 10000 (20% of 59000 = 11800)
    expect(r1.finalAmount).toBe(49000);

    // Non-stackable voucher rejected when harga coret is active
    const noStackVoucher = normalizeVoucherRow({ ...percentVoucher, allow_stacking_with_promo: false });
    const rNoStack = evaluateVoucher({ voucher: noStackVoucher, productPrice: proPromo, nowMs });
    expect(rNoStack.ok).toBe(false);
    expect(rNoStack.error).toBe('VOUCHER_NOT_STACKABLE');

    // Already used by user
    const rUsed = evaluateVoucher({ voucher: percentVoucher, productPrice: proPromo, alreadyUsedByUser: true, nowMs });
    expect(rUsed.ok).toBe(false);
    expect(rUsed.error).toBe('VOUCHER_ALREADY_USED');

    // Quota exhausted
    const fullVoucher = normalizeVoucherRow({ ...percentVoucher, quota_used: 10 });
    const rFull = evaluateVoucher({ voucher: fullVoucher, productPrice: proPromo, nowMs });
    expect(rFull.ok).toBe(false);
    expect(rFull.error).toBe('VOUCHER_QUOTA_EXHAUSTED');

    // Clamps fixed discount so final amount never drops below Duitku minimum
    const hugeFixed = normalizeVoucherRow({
      code: 'SUPER',
      discount_type: 'fixed',
      discount_value: 999999,
      applicable_products: ['topup_100'],
      is_active: true,
    });
    const topup100 = resolveProductPrice({ productKey: 'topup_100', pricingConfig, promoPricing: {}, nowMs });
    const rClamp = evaluateVoucher({ voucher: hugeFixed, productPrice: topup100, nowMs });
    expect(rClamp.ok).toBe(true);
    expect(rClamp.finalAmount).toBe(MIN_PAYABLE_AMOUNT_IDR);
  });

  it('parses promo_pricing and promo_banners cleanly in public catalog', () => {
    const parsed = parseCatalog({
      ok: true,
      settings: {
        hidden_categories: { rules: {} },
        deleted_categories: { rules: {} },
        pricing_config: { ...pricingConfig, trialDurationHours: 24 },
        promo_pricing: { pro_monthly: { enabled: true, originalPrice: 99000, salePrice: 59000, label: 'Sale' } },
        promo_banners: [{ code: 'HEMAT20', name: 'Diskon 20%', discountType: 'percent', discountValue: 20, maxDiscountAmount: 20000, bannerText: 'Pakai HEMAT20', applicableProducts: ['all'], expiresAt: null }],
      },
    });
    expect(parsed.promoPricing.pro_monthly?.originalPrice).toBe(99000);
    expect(parsed.promoBanners).toHaveLength(1);
    expect(parsed.promoBanners[0].code).toBe('HEMAT20');
  });
});
