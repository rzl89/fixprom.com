import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler, { mintStoryboardBundleToken } from '../../api/generate.js';
import { callOpenAIResponsesImageTool } from '../lib/flowstoryboard/responses-image-client.mjs';

const { charge } = vi.hoisted(() => ({ charge: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'test-user' } } }) },
    rpc: async (name, params) => {
      if (name !== 'deduct_user_credits') return { data: false };
      charge(params.deduct_amount);
      return { data: { success: true, balance: 257 } };
    },
    from: (table) => ({
      select() {
        return this;
      },
      eq() {
        return this;
      },
      in: async () => ({ data: [] }),
      maybeSingle: async () => ({
        data: table === 'profiles' ? { plan_tier: 'pro', credits_balance: 272 } : null,
      }),
    }),
  }),
}));

const png =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const unavailable = (model = 'gpt-image-2.6-sunburst') =>
  Response.json(
    {
      error: {
        message: 'Project `proj_example` does not have access to model `' + model + '`',
        code: 'model_not_found',
      },
    },
    { status: 403 },
  );
const success = () =>
  Response.json({ output: [{ type: 'image_generation_call', result: png.split(',')[1] }] });
const send = vi.fn();

async function render(bundleRenderToken, withPhotos = true) {
  const res = {
    setHeader() {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
  await handler(
    {
      method: 'POST',
      headers: { authorization: 'Bearer test' },
      body: {
        action: 'render_storyboard_image',
        payload: {
          categoryId: 'affiliate-marketing',
          bundleRenderToken,
          imagePromptJson: { grid_layout: { total_panels: 4 }, aspect_ratio: '9:16', panels: [] },
          ...(withPhotos && { productImage: png, modelImage: png }),
        },
      },
    },
    res,
  );
  return res;
}

describe('Storyboard render access and billing', () => {
  beforeEach(() => {
    vi.stubEnv('OPENAI_API_KEY', 'sk-test-only-storyboard-credential');
    vi.stubGlobal('fetch', send);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    send.mockReset();
    charge.mockClear();
  });
  it('recovers the four-panel edit without changing the prompt, references, account or price', async () => {
    send.mockResolvedValueOnce(unavailable()).mockResolvedValueOnce(success());
    const result = await render();
    expect(result.body).toMatchObject({
      success: true,
      creditsCost: 15,
      panelCount: 4,
      modelUsed: 'gpt-image-2.5-sunburst',
    });
    expect(charge.mock.calls).toEqual([[15]]);
    expect(send).toHaveBeenCalledTimes(2);
    const [a, b] = send.mock.calls.map(([, init]) => JSON.parse(init.body));
    expect(a.input[0].content).toHaveLength(3);
    expect(a.tools[0].action).toBe('edit');
    expect(b).toEqual({ ...a, tools: [{ ...a.tools[0], model: 'gpt-image-2.5-sunburst' }] });
    expect(send.mock.calls[0][1].headers).toEqual(send.mock.calls[1][1].headers);
  });
  it('preserves the prepaid retry after all image models reject, then rejects replay without charging', async () => {
    const token = mintStoryboardBundleToken('test-user');
    send
      .mockResolvedValueOnce(unavailable())
      .mockResolvedValueOnce(unavailable('gpt-image-2.5-sunburst'))
      .mockResolvedValueOnce(unavailable('gpt-image-2'))
      .mockResolvedValueOnce(success());
    const failed = await render(token);
    expect(failed.body.error).toBe('STORYBOARD_IMAGE_MODEL_UNAVAILABLE');
    expect(failed.body.message).not.toContain('proj_');
    expect((await render(token)).body).toMatchObject({
      success: true,
      creditsCost: 0,
      bundledFromStoryboard: true,
    });
    expect((await render(token)).statusCode).toBe(409);
    expect(send).toHaveBeenCalledTimes(4);
    expect(charge).not.toHaveBeenCalled();
  });
  it('recovers generation without photos and an additional charge', async () => {
    send
      .mockResolvedValueOnce(unavailable())
      .mockResolvedValueOnce(unavailable('gpt-image-2.5-sunburst'))
      .mockResolvedValueOnce(success());
    const res = await render(mintStoryboardBundleToken('test-user'), false);
    expect(res.body).toMatchObject({ modelUsed: 'gpt-image-2', creditsCost: 0 });
    expect(JSON.parse(send.mock.calls[2][1].body).tools[0].action).toBe('generate');
    expect(charge).not.toHaveBeenCalled();
  });
  it('rejects an expired bundle before generation or billing', async () => {
    vi.useFakeTimers();
    try {
      const token = mintStoryboardBundleToken('test-user');
      vi.advanceTimersByTime(5 * 60_000);
      expect((await render(token)).body.error).toBe('STORYBOARD_BUNDLE_UNAVAILABLE');
      expect(send).not.toHaveBeenCalled();
      expect(charge).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
  it.each([
    [429, 'quota'],
    [403, 'content_policy_violation'],
    [401, 'invalid_api_key'],
    [500, 'server_error'],
    [403, 'forbidden'],
  ])('does not change models on %i %s', async (status, code) => {
    send.mockResolvedValueOnce(Response.json({ error: { code, message: 'request denied' } }, { status }));
    expect((await render()).body.success).toBe(false);
    expect(send).toHaveBeenCalledTimes(1);
    expect(charge).not.toHaveBeenCalled();
  });
  it('does not change the normal image client or retry an inaccessible main model', async () => {
    send.mockResolvedValueOnce(unavailable());
    await callOpenAIResponsesImageTool({ apiKey: 'test' });
    send.mockResolvedValueOnce(unavailable('gpt-6.1-terra'));
    await render();
    expect(send).toHaveBeenCalledTimes(2);
    expect(charge).not.toHaveBeenCalled();
  });
});
