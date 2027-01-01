import { afterEach, describe, expect, it, vi } from 'vitest';
import { handlePromoQuote, handleDuitkuCreateInvoice } from '../../api/duitku.js';

const account = { id: 'account', email: 'buyer@example.test' };
const body = {
  popupVoucher: true, planTier: 'studio', billingCycle: 'yearly', voucherCode: 'TEST30',
  userEmail: account.email, userId: account.id,
};
const voucher = {
  id: 'test', code: 'TEST30', show_banner: true, is_active: true, once_per_user: true,
  discount_type: 'percent', discount_value: 30, max_discount_amount: 20000,
  applicable_products: ['studio_yearly'],
};
function run(handler, { user = account, row = voucher, history = [], headers = { authorization: 'Bearer local' } } = {}) {
  vi.stubGlobal('fetch', async input => {
    const { pathname } = new URL(input);
    if (pathname === '/auth/v1/user') return Response.json(user);
    if (pathname === '/rest/v1/system_settings') return Response.json([]);
    if (pathname === '/rest/v1/promo_vouchers') return Response.json([row]);
    if (pathname === '/rest/v1/promo_voucher_redemptions') return Response.json(history);
    throw new Error('Unexpected request');
  });
  const res = { setHeader() {}, status() { return this; }, json(value) { return value; } };
  return handler({ method:'POST', headers, body }, res);
}
afterEach(() => vi.unstubAllGlobals());

describe('voucher from a signed-in account', () => {
  it('calculates the capped discount using the official price', async () => {
    expect(await run(handlePromoQuote)).toMatchObject({ ok:true, finalAmount:1270000, voucherDiscountAmount:20000 });
  });
  for (const handler of [handlePromoQuote, handleDuitkuCreateInvoice]) {
    it(handler.name + ' rejects unavailable and unauthenticated offers', async () => {
      for (const options of [{ headers:{} }, { user:{ ...account, id:'different' } },
        { user:{ ...account, is_anonymous:true } }, { row:{ ...voucher, show_banner:false } }]) {
        expect(await run(handler, options)).toMatchObject({ success:false, message:expect.stringContaining('Promo tidak tersedia') });
      }
    });
    it(handler.name + ' rechecks quota and prior use', async () => {
      expect(await run(handler, { history:[{id:'prior'}] })).toMatchObject({ error:'VOUCHER_ALREADY_USED' });
      expect(await run(handler, { row:{ ...voucher, quota_total:1, quota_used:1 } })).toMatchObject({ error:'VOUCHER_QUOTA_EXHAUSTED' });
    });
  }
});
