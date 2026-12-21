// @ts-nocheck
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import gateway, { authenticateUser, gatewayCreditCost } from '../../api/v1-tools.js';
import { executeTool } from '../../api/mcp.js';
import { createInternalMcpHeaders } from '../lib/flowstoryboard/security.mjs';
import { buildMcpQuickStudioHtml } from '../lib/flowstoryboard/mcp-quick-studio-widget.mjs';

const userId = 'test-user';
const input = { imageJson: { panels: Array.from({ length: 9 }, (_, i) => ({ panel: i + 1 })) }, aspectRatio: '9:16' };
const auth = { userId };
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

  it('leaves direct Developer API metered and its zero-balance gate unchanged', async () => {
    const req = { headers: {}, body: { authSource: 'internal_mcp', creditsCharged: 0 } };
    const auth = await authenticateUser(`Bearer ${key}`, req, { supabaseClient: profileDb('studio', 30) });
    expect(auth).toMatchObject({ ok: true, authSource: 'api_key' });
    expect([1, 3, 5, 15].map((cost) => gatewayCreditCost(auth, cost))).toEqual([1, 3, 5, 15]);
    const empty = await authenticateUser(`Bearer ${key}`, req, { supabaseClient: profileDb('studio', 0) });
    expect(empty).toMatchObject({ ok: false, status: 402 });
  });

  it.each(['offer', 'confirm'])('rejects retired MCP render stage %s without a network call', async (stage) => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const result = await executeTool('render_storyboard_image', {
      ...input, stage, hostStatus: 'quota_exhausted', acceptedCredits: 15, quoteToken: 'legacy',
    }, auth);
    expect(result.isError).toBe(true);
    expect(result.structuredContent).toBeUndefined();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(['analyze_vision_assets', 'generate_ideas', 'generate_storyboard', 'render_storyboard_image'])(
    'blocks signed MCP calls to %s before using a provider or database', async (action) => {
      const fetch = vi.fn();
      vi.stubGlobal('fetch', fetch);
      const res = { setHeader() {}, status: vi.fn().mockReturnThis(), json: vi.fn() };
      await gateway({
        method: 'POST', query: { action }, headers: createInternalMcpHeaders(userId),
        body: { ...input, acceptedCredits: 15, quoteToken: 'legacy' },
      }, res);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'USE_CHAT_HOST_AI' }));
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it('removes old costs from the rendered Quick Studio widget', () => {
    const html = buildMcpQuickStudioHtml({});
    expect(html).toContain('Susun Storyboard Sekarang');
    expect(html).toContain('Susun Storyboard + Render Visual');
    expect(html).not.toMatch(/Ide Konten Dulu|Jumlah Ide AI/);
    expect(html).not.toMatch(/kredit/i);
  });
});
