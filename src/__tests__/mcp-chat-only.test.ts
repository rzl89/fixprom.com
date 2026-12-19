// @ts-nocheck
import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { executeTool } from '../../api/mcp.js';

vi.mock('../lib/flowstoryboard/developer-apikey.mjs', () => ({
  verifyDeveloperApiKey: async () => ({ ok: true, planActive: true, userId: 'paid-fixture' }),
}));

async function rpc(method, params = {}) {
  const result = {};
  const res = {
    setHeader() {},
    status(status) { result.status = status; return this; },
    json(body) { result.body = body; return this; },
  };
  await handler({
    method: 'POST', query: {},
    headers: { authorization: 'Bearer fxp_' + 'a'.repeat(64) },
    body: { jsonrpc: '2.0', id: 1, method, params },
  }, res);
  return result;
}

const catalog = [
  { id: 'time-travel', name: 'Perjalanan Waktu', creativeFields: ['Lokasi'] },
  { id: 'microdrama', name: 'Drama Pendek' },
  { id: 'product-story', name: 'Iklan Produk' },
];

describe('Fixprom remote MCP chat flow', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('does not advertise UI metadata or serve old widget HTML', async () => {
    const hello = await rpc('initialize');
    expect(hello.status).toBe(200);
    expect(hello.body.result.capabilities).toEqual({ tools: {} });
    expect(hello.body.result.instructions).toContain('daftar teks bernomor');
    const list = (await rpc('tools/list')).body.result.tools;
    expect(list).toHaveLength(18);
    expect(list.every((tool) => !tool._meta?.ui && !tool._meta?.['openai/outputTemplate'])).toBe(true);
    expect((await rpc('resources/list')).body.result.resources).toEqual([]);
    const old = await rpc('resources/read', { uri: 'ui://widget/flowstoryboard-quick-studio.html' });
    expect(old.status).toBe(404);
    expect(old.body.result).toBeUndefined();
  });

  it('waits for an actual category after a group choice, then presents actions and defaults in chat', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ data: catalog })));
    const menu = await rpc('tools/call', { name: 'start_flowstoryboard', arguments: { groupId: 'storytelling' } });
    const group = menu.body.result;
    expect(group.structuredContent).toMatchObject({ view: 'chat_category_picker', awaitingCategorySelection: true, smartDefaults: null });
    expect(group.content[0].text).toContain('DILARANG KERAS AUTO-SKIP KATEGORI');
    expect(group.content[0].text).toContain('Perjalanan Waktu');

    const chosen = await rpc('tools/call', { name: 'start_flowstoryboard', arguments: { categoryId: 'time-travel' } });
    const step = chosen.body.result;
    expect(step.structuredContent.smartDefaults).toMatchObject({ categoryId: 'time-travel', duration: '15s' });
    expect(step.content[0].text).toContain('Balas nomor atau sebutkan pilihan di chat');
    expect(step.content[0].text).toContain('0 kredit Fixprom');
    expect(step.content[0].text).toContain('Bahasa Indonesia atau tanpa dialog');
  });

  it('does not pick a product type or model without user input', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ data: catalog })));
    const menu = await executeTool('start_product_ad', { productName: 'Sabun' }, { userId: 'paid-fixture' });
    expect(menu.structuredContent).toMatchObject({
      view: 'chat_product_ad', awaitingProductCategory: true, defaultProductName: 'Sabun',
      defaultProductCategory: '', defaultModelMode: '',
    });
    expect(menu.content[0].text).toContain('Balas nomor atau namanya di chat');
  });

  it('still routes the explicit idea and storyboard choices through the existing tools', async () => {
    vi.stubEnv('OAUTH_SIGNING_SECRET', 'mcp-chat-test-secret-long-for-local-fixtures');
    const call = vi.fn(async (url) => {
      if (String(url).endsWith('generate_viral_ideas')) return Response.json({ success: true, ideas: [{ title: 'Ide chat' }], creditsCharged: 0 });
      return Response.json({
        success: true, storyboard: { projectTitle: 'Storyboard chat', panels: [] },
        flowstoryboard: { imageJson: {}, videoJson: {} }, meta: { creditsCharged: 0 },
      });
    });
    vi.stubGlobal('fetch', call);
    const idea = await executeTool('generate_viral_ideas', { category: 'time-travel', timeTravelLocationId: 'world_hell_creek_dinosaurs' }, { userId: 'paid-fixture' });
    expect(idea.structuredContent.ideas[0].title).toBe('Ide chat');
    expect(JSON.parse(call.mock.calls[0][1].body).timeTravelLocationId).toBe('world_hell_creek_dinosaurs');
    const story = await executeTool('flowstoryboard_pro', { categoryId: 'product-story', renderImage: true }, { userId: 'paid-fixture' });
    expect(story.structuredContent.creditsCharged).toBe(0);
    expect(JSON.parse(call.mock.calls[1][1].body).renderImage).toBe(true);
  });
});
