import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const user = { id: 'customer', email: 'customer@example.test' };
const payload = { voucherCode: 'TEST', amount: 49000, userId:user.id, userEmail:user.email };
const settings = { isEnabled:true, environment:'sandbox', sandboxMerchantCode:'test', sandboxApiKey:'test', expiryPeriod:1440 };
const voucher = { code:'TEST', id:'example', is_active:true, show_banner:true, discount_type:'fixed', discount_value:20000 };
const events = [];
const res = { setHeader() {}, status() { return this; }, json(value) { return value; } };
let create;
beforeEach(async () => {
  events.length = 0;
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','local-test');
  vi.resetModules();
  create = (await import('../../api/duitku.js')).handleDuitkuCreateInvoice;
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

async function run({ hold={ ok:true }, provider={ statusCode:'00', paymentUrl:'https://example.test/pay' }, config=settings, manualVoucher, headers={authorization:'Bearer test'} } = {}) {
  vi.stubGlobal('fetch', vi.fn(async (url, options) => {
    const {pathname, search} = new URL(url);
    const data = options.body && JSON.parse(options.body);
    if (pathname.endsWith('/user')) return Response.json(user);
    if (pathname.endsWith('/system_settings')) return Response.json(search.includes('duitku_config') ? [{ value:config }] : []);
    if (pathname.endsWith('/promo_vouchers')) return Response.json([voucher]);
    if (pathname.endsWith('/promo_voucher_redemptions')) return Response.json([]);
    events.push([pathname.split('/').pop(), data]);
    if (pathname.endsWith('/reserve_voucher_order')) return Response.json(hold);
    if (pathname.endsWith('/createInvoice')) return Response.json(provider);
    return Response.json({ success:true });
  }));
  return create({ method:'POST', body:{ ...payload, manualVoucher }, headers }, res);
}

describe('voucher reservation at invoice creation', () => {
  it('does not call Duitku if quota is held by another buyer', async () => {
    expect(await run({ hold:{error:'FULL'} })).toMatchObject({success:false,error:'FULL'});
    expect(events.map(e => e[0])).toEqual(['reserve_voucher_order']);
  });
  it('uses the official amount, duration and exact same invoice at both services', async () => {
    const result = await run();
    expect(result.success).toBe(true);
    expect(events[0][1]).toMatchObject({ p_final:49000, p_minutes:1440, p_account:user.id });
    expect(events[0][1]).not.toHaveProperty('p_manual');
    expect(events[1][1]).toMatchObject({ merchantOrderId:events[0][1].p_invoice, paymentAmount:49000, expiryPeriod:1440 });
    expect(events[0][1].p_invoice).toMatch(/^FIXPROM-V-/);
  });
  it('resumes a known invoice without creating another one', async () => {
    const result = await run({ hold:{ok:true,resume:true,invoice:'previous',url:'https://example.test/resume'} });
    expect(result.merchantOrderId).toBe('previous');
    expect(events).toHaveLength(1);
  });
  it('rejects retired checkout requests before creating a hold or invoice', async () => {
    expect(await run({manualVoucher:true})).toMatchObject({success:false,error:'PAYMENT_METHOD_RETIRED'});
    expect(events).toHaveLength(0);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('does not reserve quota or create invoices when Duitku is disabled', async () => {
    expect(await run({config:{ ...settings, isEnabled:false }})).toMatchObject({success:false});
    expect(events).toHaveLength(0);
  });
  it('stops checkout when gateway configuration is missing', async () => {
    expect(await run({config:null})).toMatchObject({success:false});
    expect(events).toHaveLength(0);
  });
  it('requires a session even with manually typed codes', async () => {
    expect((await run({ headers:{} })).success).toBe(false);
    expect(events).toHaveLength(0);
  });
  it('releases a definite refusal without consuming quota', async () => {
    vi.spyOn(console,'error').mockImplementation(()=>{});
    expect((await run({provider:{statusCode:'01'}})).success).toBe(false);
    expect(events[2][1]).toEqual({voucher_state:'released',status:'rejected'});
  });
});
