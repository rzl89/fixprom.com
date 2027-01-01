import { describe, expect, it } from 'vitest';
import { selectPopup } from '../lib/voucher-popup.mjs';

const nowMs = Date.parse('2027-01-01T12:00:00Z');
const base = { id: 'ffb2a7be-5720-444f-b0d1-06176d3f07ef', code: 'PROMO', name: 'Spesial',
  discount_type: 'percent', discount_value: 30, max_discount_amount: 20000, show_banner: true,
  is_active: true, applicable_products: ['all'], once_per_user: true, allow_stacking_with_promo: false };
const manual = { enabled: true, campaignId: '9c169a87-fa46-46fb-95ef-2a74661b19e7', title: 'Manual',
  description: 'Kampanye admin', startsAt: '2027-01-01T00:00:00Z', expiresAt: '2027-01-03T00:00:00Z' };
const pick = (rows: unknown[], settings = {}, manualSeen = false) => selectPopup({ rows, nowMs, settings, manualSeen });

describe('automatic subscription offer', () => {
  it.each([{ show_banner:false }, { is_active:false }, { quota_total:1, quota_used:1 },
    { applicable_products:['topup_100','topup_300'] }, { min_order_amount:2000000 },
    { expires_at:new Date(nowMs).toISOString() }, { starts_at:new Date(nowMs+1).toISOString() }])
  ('hides unavailable voucher %j', override => {
    expect(pick([{ ...base, ...override }])).toBeNull();
  });
  it('filters plans by scope, current promo prices and minimum spend', () => {
    const row = { ...base, applicable_products:['studio_yearly','studio_monthly','pro_yearly','topup_300'], min_order_amount:200000 };
    const selected = pick([row], { promo_pricing: { pro_yearly:{ enabled:true, salePrice:350000, originalPrice:599000 } } });
    expect(selected!.popup.products).toEqual(['studio_yearly']);
    expect(selected!.popup.title).toBe('Diskon 30%');
    expect(selected!.popup.description).toContain('20.000');
    expect(selected!.popup.terms).toContain('Minimal transaksi Rp200.000');
  });
  it('honors the payment floor for fixed discounts and supports open-ended vouchers', () => {
    const offer = pick([{ ...base, discount_type:'fixed', discount_value:90000, applicable_products:['pro_monthly'] }]);
    expect(offer!.popup).toMatchObject({ variant:'fixed', title:'Hemat hingga Rp59.000', expiresAt:'' });
  });
  it('prioritizes one eligible campaign and falls back when manual is already seen', () => {
    const rows = [base, { ...base, id:'other', code:'OTHER', popup_priority:99 }];
    expect(pick(rows, { promo_popup:manual })!.popup.title).toBe('Manual');
    expect(pick(rows, { promo_popup:manual }, true)!.popup.voucherCode).toBe('OTHER');
    expect(pick(rows, { promo_popup:{ ...manual, priority:25 } })!.popup.voucherCode).toBe('OTHER');
  });
  it('linked manual campaigns inherit eligibility, product scope and earlier deadline', () => {
    const settings = { promo_popup: { ...manual, voucherId:base.id } };
    expect(pick([], settings)).toBeNull();
    const expires_at = '2027-01-02T00:00:00Z';
    const result = pick([{ ...base, expires_at }], settings);
    expect(result!.popup).toMatchObject({ title:'Manual', expiresAt:expires_at, voucherCode:'PROMO' });
    expect(result!.popup.products).toHaveLength(4);
    expect(result!.voucherId).toBe(base.id);
  });
});
