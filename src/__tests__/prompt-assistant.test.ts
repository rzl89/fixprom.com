import { beforeEach, expect, test, vi } from 'vitest';
// @ts-expect-error Plain JavaScript module without a declaration file.
import { FREE_ASSISTANT_CATEGORY_IDS } from '../../assistant/access.mjs';
// @ts-expect-error The Vercel handler is a plain JavaScript entry point.
import handler from '../../api/manage-apikey.js';

const server = vi.hoisted(() => ({
  profile: vi.fn(), admin: vi.fn(), read: vi.fn(),
}));
vi.mock('node:fs/promises', async (original) => ({
  ...await original<typeof import('node:fs/promises')>(), readFile: server.read,
}));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'user' } } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: server.profile }) }) }),
    rpc: server.admin,
  }),
}));
async function request(token = 'Bearer test') {
  const headers = new Map();
  const res = {
    code: 0, headers, body: null,
    status(code:number) { this.code = code; return this; },
    setHeader(key:string,value:string) { headers.set(key,value); },
    json(body:unknown) { Object.assign(this, {body}); },
    end() {},
  };
  await handler({method:'POST', headers:{authorization:token}, query:{action:'prompt_assistant'}},res);
  return res;
}
beforeEach(() => {
  vi.clearAllMocks();
  server.read.mockResolvedValue('<html>assistant</html>');
  server.admin.mockResolvedValue({data:false});
});
const active={subscription_status:'active',subscription_expires_at:'2099-01-01',plan_tier:'pro'};
test('rejects anonymous and inactive accounts',async()=>{
  expect((await request('')).code).toBe(401);
  for(const patch of [{subscription_expires_at:'2020-01-01'},{subscription_expires_at:null},{plan_tier:'free'},{subscription_status:'expired'}]){
    server.profile.mockResolvedValue({data:{...active,...patch}});
    expect((await request()).code).toBe(403);
  }
  expect(server.read).not.toHaveBeenCalled();
});
test('allows active plans independently of credit balance and does not cache',async()=>{
  for(const plan_tier of ['studio','pro']){
    server.profile.mockResolvedValue({data:{...active,plan_tier,credits_balance:0}});
    const res=await request();
    expect(res.code).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    expect(res.body).toEqual({html:'<html>assistant</html>', remainingMs:expect.any(Number)});
  }
});
test('serves the Free variant with no credits and locks it exactly 24 hours after activation',async()=>{
  const now = Date.parse('2026-12-31T12:00:00Z');
  const startedAt = new Date(now - 23 * 3_600_000).toISOString();
  const clock = vi.spyOn(Date, 'now').mockReturnValue(now);
  try {
    server.profile.mockResolvedValue({data:{
      plan_tier:'free', subscription_status:'trial', trial_started_at:startedAt,
      subscription_expires_at:null, credits_balance:0,
    }});
    const res = await request();
    expect(res.code).toBe(200);
    expect(res.body).toMatchObject({remainingMs:3_600_000});
    expect(server.read).toHaveBeenCalledWith(expect.stringMatching(/free\.html$/), 'utf8');
    clock.mockReturnValue(now + 3_600_000);
    expect((await request()).code).toBe(403);
  } finally {
    clock.mockRestore();
  }
});
test('fails closed if profile lookup fails',async()=>{
  server.profile.mockResolvedValue({error:true});
  expect((await request()).code).toBe(503);
  expect(server.read).not.toHaveBeenCalled();
});

test('only a verified admin can bypass an expired Free entitlement', async () => {
  server.profile.mockResolvedValue({data:{
    plan_tier:'free', subscription_status:'expired',
    trial_started_at:'2020-01-01T00:00:00Z', subscription_expires_at:null,
  }});
  server.admin.mockResolvedValue({data:false});
  expect((await request()).code).toBe(403);
  expect(server.read).not.toHaveBeenCalled();
  server.admin.mockResolvedValue({error:true});
  expect((await request()).code).toBe(503);
  expect(server.read).not.toHaveBeenCalled();
  server.admin.mockResolvedValue({data:true});
  expect((await request()).code).toBe(200);
  expect(server.read).toHaveBeenCalledWith(expect.stringMatching(/index\.html$/), 'utf8');
});

test('limits Free Prompt Assistant to Microdrama, Affiliate Marketing, and Time Travel', () => {
  expect(FREE_ASSISTANT_CATEGORY_IDS).toEqual([
    'microdrama',
    'affiliate-marketing',
    'time-travel',
  ]);
});
