// @ts-nocheck
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/mcp.js';
import { readMcpEntitlement } from '../lib/flowstoryboard/mcp-entitlement.mjs';
import { signJwt } from '../lib/flowstoryboard/crypto.mjs';
const fixture = vi.hoisted(() => {
  process.env.OAUTH_SIGNING_SECRET = 'mcp-lifetime-test-secret-32-characters';
  return { ok: true, planActive: false, mcpEligible: true, userId: 'paid-user', hasCredits: false };
});
vi.mock('../lib/flowstoryboard/developer-apikey.mjs', () => ({ verifyDeveloperApiKey: async () => ({ ...fixture }) }));
const key = 'fxp_' + 'a'.repeat(64);
const secret = 'mcp-lifetime-test-secret-32-characters';
const userId = 'paid-user';
function db(data, error = null) {
  const query = { select: () => query, eq: () => query, abortSignal: () => query, maybeSingle: async () => ({ data, error }) };
  return { from: (table) => { expect(table).toBe('mcp_lifetime_entitlements'); return query; } };
}
async function rpc(token, method = 'tools/list') {
  const res = { setHeader() {}, status: vi.fn().mockReturnThis(), json: vi.fn() };
  await handler({method:'POST',headers:{authorization:'Bearer '+token},body:{jsonrpc:'2.0',id:1,method}},res);
  return { status: res.status.mock.calls[0][0], body: res.json.mock.calls[0][0] };
}
describe('lifetime MCP access, separate from paid API', () => {
  beforeEach(() => {
    vi.stubEnv('OAUTH_SIGNING_SECRET', secret);
    Object.assign(fixture, {ok:true,planActive:false,mcpEligible:true,userId,hasCredits:false});
    vi.stubGlobal('fetch', vi.fn(() => { throw new Error('unexpected network request'); }));
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it('checks durable entitlement and rejects revoked/missing records and lookup errors', async () => {
    expect(await readMcpEntitlement(db({user_id:userId, revoked_at:null}), userId)).toBe(true);
    expect(await readMcpEntitlement(db({user_id:userId, revoked_at:'2026-12-01'}), userId)).toBe(false);
    expect(await readMcpEntitlement(db(null), userId)).toBe(false);
    await expect(readMcpEntitlement(db(null, {message:'unavailable'}),userId)).rejects.toThrow('MCP_ENTITLEMENT_LOOKUP_FAILED');
  });
  it('allows a zero-credit former paid user via API key and OAuth; rejects never-paid users', async () => {
    const oauth = signJwt({sub:userId,kid:'key-12345',exp:Math.floor(Date.now()/1000)+3600}, secret, 'access');
    for (const token of [key, oauth]) {
      const r = await rpc(token);
      expect(r.status).toBe(200);
      expect(r.body.result.tools).toHaveLength(17);
    }
    fixture.mcpEligible = false;
    for (const token of [key, oauth]) expect((await rpc(token)).status).toBe(402);
    fixture.ok = false;
    fixture.status = 401;
    expect((await rpc(key)).status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
});
