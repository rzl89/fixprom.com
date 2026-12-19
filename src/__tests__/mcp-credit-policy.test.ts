// @ts-nocheck
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authenticateUser, gatewayCreditCost, handlePaidMcpRender } from '../../api/v1-tools.js';
import { executeTool } from '../../api/mcp.js';
import { sha256hex, signJwt } from '../lib/flowstoryboard/crypto.mjs';
import { createInternalMcpHeaders } from '../lib/flowstoryboard/security.mjs';
import { buildMcpQuickStudioHtml } from '../lib/flowstoryboard/mcp-quick-studio-widget.mjs';

const userId = 'test-user';
const input = { imageJson: { panels: Array.from({ length: 9 }, (_, i) => ({ panel: i + 1 })) }, aspectRatio: '9:16' };
const auth = { userId };
const signedAuth = { authSource: 'internal_mcp', user: { id: userId }, credits: 15 };
async function offer() {
  const result = await executeTool('render_storyboard_image', { ...input, stage: 'offer', hostStatus: 'image_generation_unavailable' }, auth);
  expect(result.structuredContent).toMatchObject({ view: 'paid_render_offer', credits: 15 });
  return result.structuredContent.quoteToken;
}

const key = 'fxp_' + 'a'.repeat(64);

function profileDb(plan, balance, status = 'active') {
  const profile = { id: userId, plan_tier: plan, credits_balance: balance, subscription_status: status };
  return {
    from(table) {
      const query = {
        select: () => query,
        eq: () => query,
        insert: async () => ({}),
        update: () => query,
        then: (resolve) => Promise.resolve({}).then(resolve),
        maybeSingle: async () => ({
          data: table === 'profiles' ? profile : { id: 'test-key', user_id: userId, is_active: true },
        }),
      };
      return query;
    },
  };
}

describe('Fixprom remote MCP credit policy', () => {
  beforeEach(() => vi.stubEnv('OAUTH_SIGNING_SECRET', 'mcp-credit-policy-test-secret-32-characters'));
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it.each(['pro', 'studio'])('allows active %s MCP calls with zero balance without waiving the separate paid fallback', async (plan) => {
    const headers = createInternalMcpHeaders(userId);
    const auth = await authenticateUser('', { headers, body: {} }, { supabaseClient: profileDb(plan, 0) });
    expect(auth).toMatchObject({ ok: true, authSource: 'internal_mcp', credits: 0, isPro: true });
    expect(gatewayCreditCost(auth, 15)).toBe(15);
  });

  it.each([['free', 'active'], ['pro', 'expired'], ['studio', 'expired']])('does not make %s / %s accounts eligible', async (plan, status) => {
    const headers = createInternalMcpHeaders(userId);
    const auth = await authenticateUser('', { headers, body: {} }, { supabaseClient: profileDb(plan, 50, status) });
    expect(auth).toMatchObject({ ok: false, status: 403, error: 'CREATOR_PRO_REQUIRED' });
  });

  it('leaves direct Developer API metered and its zero-balance gate unchanged', async () => {
    const req = { headers: {}, body: { authSource: 'internal_mcp', creditsCharged: 0 } };
    const auth = await authenticateUser(`Bearer ${key}`, req, { supabaseClient: profileDb('studio', 30) });
    expect(auth).toMatchObject({ ok: true, authSource: 'api_key' });
    expect([1, 3, 5, 15].map((cost) => gatewayCreditCost(auth, cost))).toEqual([1, 3, 5, 15]);
    const empty = await authenticateUser(`Bearer ${key}`, req, { supabaseClient: profileDb('studio', 0) });
    expect(empty).toMatchObject({ ok: false, status: 402 });
  });

  it('requires a real host condition, then a separate confirmed quote, before calling the gateway', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({
      success: true, creditsCharged: 15, imageDataUrl: 'data:image/png;base64,AAAA', panelCount: 9,
    }));
    vi.stubGlobal('fetch', fetch);
    expect((await executeTool('render_storyboard_image', input, auth)).isError).toBe(true);
    const quoteToken = await offer();
    const pending = { ...input, stage: 'confirm', quoteToken };
    expect((await executeTool('render_storyboard_image', pending, auth)).isError).toBe(true);
    expect((await executeTool('render_storyboard_image', { ...pending, acceptedCredits: 15 }, { userId: 'other-user' })).isError).toBe(true);
    expect((await executeTool('render_storyboard_image', { ...pending, acceptedCredits: 15, aspectRatio: '1:1' }, auth)).isError).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
    const output = await executeTool('render_storyboard_image', { ...pending, acceptedCredits: 15 }, auth);
    expect(fetch).toHaveBeenCalledOnce();
    expect(output.structuredContent.creditsCharged).toBe(15);
    expect(output.content[1]).toMatchObject({ type: 'image', mimeType: 'image/png' });
  });

  it('offers both options on confirmed quota exhaustion without charging', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch',fetch);
    const result = await executeTool('render_storyboard_image',{...input,stage:'offer',hostStatus:'quota_exhausted'},auth);
    expect(result.structuredContent.choices.map(x=>x.id)).toEqual(['approve','decline']);
    expect(result.structuredContent.credits).toBe(15);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(['rate_limited', 'safety_refused', 'host_render_failed', 'unknown'])(
    'does not offer paid render or contact Fixprom when the host reports %s', async (hostStatus) => {
      const fetch = vi.fn();
      vi.stubGlobal('fetch', fetch);
      const result = await executeTool('render_storyboard_image', { ...input, stage: 'offer', hostStatus }, auth);
      expect(result.isError).toBe(true);
      expect(result.structuredContent).toBeUndefined();
      expect(result.content[0].text).toContain('tanpa potong kredit');
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it('rejects an unexpired quote from the previous quota policy before reserving credits', async () => {
    const { aspectRatio, imageJson } = input;
    const canonicalInput = JSON.stringify({ aspectRatio, imageJson });
    const quoteToken = signJwt({
      sub: userId, jti: 'previous-quote', hash: sha256hex(canonicalInput),
      reason: 'quota_exhausted', cost: 15, exp: Math.floor(Date.now() / 1000) + 300,
    }, process.env.OAUTH_SIGNING_SECRET, 'paid-storyboard-render-quote-v1');
    const db = { rpc: vi.fn() };
    const render = vi.fn();
    expect(await handlePaidMcpRender({
      body: { ...input, acceptedCredits: 15, quoteToken }, auth: signedAuth, db, render,
    })).toMatchObject({ status: 403 });
    expect(db.rpc).not.toHaveBeenCalled();
    expect(render).not.toHaveBeenCalled();
  });

  it('uses Fixprom Terra only after a valid reservation, and stops replays before rendering', async () => {
    const body = { ...input, acceptedCredits: 15, quoteToken: await offer(), customApiKey: 'ignored' };
    const db = { rpc: vi.fn()
      .mockResolvedValueOnce({ data: { success: true } })
      .mockResolvedValueOnce({ data: { success: false, error: 'QUOTE_ALREADY_USED' } }) };
    const render = vi.fn().mockResolvedValue({ ok: true, imageDataUrl: 'data:image/png;base64,AAAA', panelCount: 9 });
    const dependencies = {
      auth: signedAuth, db, render, resolveKey: vi.fn().mockResolvedValue({ apiKey: 'fixprom-image-key' }),
      loadConfig: vi.fn().mockResolvedValue({ defaultModel: 'gemini-2.5-flash' }),
    };
    expect(await handlePaidMcpRender({ ...dependencies, body: { ...body, acceptedCredits: 0 } })).toMatchObject({ status: 403 });
    expect(await handlePaidMcpRender({ ...dependencies, body, auth: { ...signedAuth, credits: 0 } })).toMatchObject({ status: 402 });
    expect(db.rpc).not.toHaveBeenCalled();
    expect(render).not.toHaveBeenCalled();
    const ok = await handlePaidMcpRender({ ...dependencies, body });
    expect(ok).toMatchObject({ status: 200, payload: { creditsCharged: 15 } });
    expect(render).toHaveBeenCalledWith(expect.objectContaining({ apiKey: 'fixprom-image-key', llmConfig: { defaultModel: 'gpt-6.1-terra' } }));
    expect(await handlePaidMcpRender({ ...dependencies, body })).toMatchObject({ status: 409 });
    expect(render).toHaveBeenCalledOnce();
  });

  it('refunds a failed render using the same reservation', async () => {
    const db = { rpc: vi.fn().mockResolvedValue({ data: { success: true } }) };
    const result = await handlePaidMcpRender({
      body: { ...input, acceptedCredits: 15, quoteToken: await offer() }, auth: signedAuth, db,
      resolveKey: async () => ({ apiKey: 'fixprom-key' }), loadConfig: async () => ({}),
      render: async () => { throw new Error('provider unavailable'); },
    });
    expect(result).toMatchObject({ status: 502, payload: { error: 'RENDER_FAILED' } });
    const [reservation, refund] = db.rpc.mock.calls.map(([, args]) => args);
    expect({ ...reservation, p_operation: 'refund' }).toEqual(refund);
  });

  it('removes old costs from the rendered Quick Studio widget', () => {
    const html = buildMcpQuickStudioHtml({});
    expect(html).toContain('Susun Storyboard Sekarang (0 kredit)');
    expect(html).toContain('Susun Storyboard + Render Visual (0 kredit)');
    expect(html).toContain('Ide Konten Dulu (0 kredit)');
    expect(html).not.toMatch(/(?:1|3|15) Kredit/);
  });
});
