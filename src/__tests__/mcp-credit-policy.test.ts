// @ts-nocheck
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authenticateUser, gatewayCreditCost } from '../../api/v1-tools.js';
import { executeTool } from '../../api/mcp.js';
import { createInternalMcpHeaders } from '../lib/flowstoryboard/security.mjs';
import { buildMcpQuickStudioHtml } from '../lib/flowstoryboard/mcp-quick-studio-widget.mjs';

const userId = 'test-user';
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

  it.each(['pro', 'studio'])('allows active %s MCP calls with zero balance and meters none of the tool costs', async (plan) => {
    const headers = createInternalMcpHeaders(userId);
    const auth = await authenticateUser('', { headers, body: {} }, { supabaseClient: profileDb(plan, 0) });
    expect(auth).toMatchObject({ ok: true, authSource: 'internal_mcp', credits: 0, isPro: true });
    for (const standardCost of [1, 3, 5, 15]) expect(gatewayCreditCost(auth, standardCost)).toBe(0);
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

  it('shows 0 rather than the old render-credit fallback in a remote tool result', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      success: true, creditsCharged: 0, panelCount: 9, size: '1024x1024', aiImageToolApplied: 'fixture',
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const out = await executeTool('render_storyboard_image', {}, { userId });
    expect(fetch).toHaveBeenCalledOnce();
    expect(out.content[0].text).toContain('0 Kredit');
    expect(out.content[0].text).not.toContain('15 Kredit');
    expect(out.structuredContent.creditsCharged).toBe(0);
  });

  it('removes old costs from the rendered Quick Studio widget', () => {
    const html = buildMcpQuickStudioHtml({});
    expect(html).toContain('Susun Storyboard Sekarang (0 kredit)');
    expect(html).toContain('Susun Storyboard + Render Visual (0 kredit)');
    expect(html).toContain('Ide Konten Dulu (0 kredit)');
    expect(html).not.toMatch(/(?:1|3|15) Kredit/);
  });
});
