import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler, { mintStoryboardBundleToken } from '../../api/generate.js';
import { callOpenAIResponsesImageTool } from '../lib/flowstoryboard/responses-image-client.mjs';

const { charge, steps, usage } = vi.hoisted(() => ({ charge: vi.fn(), steps: vi.fn(), usage:{rows:new Map(),fail:false} }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'test-user' } } }) },
    rpc: async (name, params) => {
      if (name === 'storyboard_reservation') {
        steps(params.p_step,params.p_action,params.p_user);
        return {data: {ok:true,balance:params.p_step==='finish'?257:272}};
      }
      if (name !== 'deduct_user_credits') return { data: false };
      charge(params.deduct_amount);
      return { data: { success: true, balance: 257 } };
    },
    from: (table) => ({
      async insert(row) {
        if (table !== 'openai_usage_calls' || usage.fail) return { error:{ code:'DB_UNAVAILABLE' } };
        if (usage.rows.has(row.id)) return { error:{ code:'23505' } };
        usage.rows.set(row.id,{...row});
        return {error:null};
      },
      update(result) {
        return {eq:async (column,id)=>{
          const existing=usage.rows.get(id);
          if (table!=='openai_usage_calls' || column!=='id' || !existing) return {error:{code:'MISSING_ATTEMPT'}};
          usage.rows.set(id,{...existing,...result}); return {error:null};
        }};
      },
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
const webp = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvA8AAAAfQs653pP+BiOh/AAA=';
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
const success = (image = png) =>
  Response.json({ output: [{ type: 'image_generation_call', result: image.split(',')[1] }] });
const send = vi.fn();

async function render(bundleRenderToken, withPhotos = true, category_id = undefined) {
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
          imagePromptJson: { category_id, grid_layout: { total_panels: 4 }, aspect_ratio: '9:16', panels: Array.from({length:4},(_,i)=>({panel:i+1,action:'Demonstrate product'})) },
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
    usage.rows.clear();
  usage.fail=false;
  vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    send.mockReset();
    charge.mockClear();
    steps.mockClear();
  });
  it('rejects foreign category panels before rendering or spending credits', async () => {
    const result = await render('', true, 'time-travel');
    expect(result.statusCode).toBe(422);
    expect(result.body).toMatchObject({ error: 'STUDIO_CATEGORY_MISMATCH', creditsCost: 0 });
    expect(send).not.toHaveBeenCalled();
    expect(steps).not.toHaveBeenCalled();
    expect(charge).not.toHaveBeenCalled();
  });

  it('blocks before provider dispatch and releases the bundle if the usage database is unavailable',async()=>{
    usage.fail=true;
    const action='8'.repeat(24);
    const token=mintStoryboardBundleToken('test-user','r2-'+action);
    const result=await render(token);
    expect(result.statusCode).toBe(503);
    expect(result.body).toMatchObject({success:false,error:'USAGE_METER_UNAVAILABLE',creditsCost:0});
    expect(send).not.toHaveBeenCalled();
    expect(charge).not.toHaveBeenCalled();
    expect(steps.mock.calls).toEqual([['start',action,'test-user'],['release',action,'test-user']]);
  });

  it('settles a reserved ticket once after a transient rejection and refuses replay', async () => {
    const action = '1'.repeat(24);
    const token = mintStoryboardBundleToken('test-user', 'r2-' + action);
    send.mockResolvedValueOnce(Response.json({error:{message:'temporary'}},{status:503}))
      .mockResolvedValueOnce(success());
    const result = await render(token);
    expect(result.body).toMatchObject({ success:true, creditsCost:15, newBalance:257, imageDataUrl:png });
    expect((await render(token)).statusCode).toBe(409);
    expect(steps.mock.calls).toEqual([['start',action,'test-user'],['finish',action,'test-user']]);
    expect(send).toHaveBeenCalledTimes(2);
    expect([...usage.rows.values()].map(r=>r.status)).toEqual(['failed','success']);
    expect(charge).not.toHaveBeenCalled();
  });

  it.each([[503,2],[429,1],[401,1],[403,1]])('releases a failed bundle on HTTP %i', async (status,attempts) => {
    const action=status.toString().padStart(24,'0');
    const token=mintStoryboardBundleToken('test-user','r2-'+action);
    send.mockImplementation(async()=>Response.json({error:{message:'unavailable'}},{status}));
    const result=await render(token);
    expect(result.body.success).toBe(false);
    expect(result.body.message).toContain('Tidak ada kredit');
    expect(steps.mock.calls).toEqual([['start',action,'test-user'],['release',action,'test-user']]);
    expect(send).toHaveBeenCalledTimes(attempts);
    expect(charge).not.toHaveBeenCalled();
  });

  it('requests WebP and preserves a genuinely WebP response, even if its data URL is mislabeled', async () => {
    const options = { apiKey: 'test', outputFormat: 'webp', recoverStoryboardModel: true };
    send.mockResolvedValueOnce(success(webp))
      .mockResolvedValueOnce(Response.json({ output: [{ type: 'image_generation_call', result: webp.replace('image/webp', 'image/png') }] }));
    expect(await callOpenAIResponsesImageTool(options)).toMatchObject({ ok: true, imageDataUrl: webp });
    expect(await callOpenAIResponsesImageTool(options)).toMatchObject({ ok: true, imageDataUrl: webp });
    expect(JSON.parse(send.mock.calls[0][1].body).tools[0].output_format).toBe('webp');
  });

  it('does not settle credits for an unrecognized encoded storyboard image', async () => {
    const action = '2'.repeat(24);
    const token = mintStoryboardBundleToken('test-user', 'r2-' + action);
    send.mockImplementation(async () => Response.json({ output: [{ type: 'image_generation_call', result: 'bm90LWFuLWltYWdl' }] }));
    const result = await render(token);
    expect(result.body.success).toBe(false);
    expect(steps.mock.calls).toEqual([['start',action,'test-user'],['release',action,'test-user']]);
    expect(charge).not.toHaveBeenCalled();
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
    const firstHeaders=new Headers(send.mock.calls[0][1].headers);
    const secondHeaders=new Headers(send.mock.calls[1][1].headers);
    expect(firstHeaders.get('x-client-request-id')).toBeTruthy();
    expect(secondHeaders.get('x-client-request-id')).not.toBe(firstHeaders.get('x-client-request-id'));
    firstHeaders.delete('x-client-request-id'); secondHeaders.delete('x-client-request-id');
    expect(firstHeaders).toEqual(secondHeaders);
  });
  it('preserves a legacy prepaid token when the meter blocks before dispatch',async()=>{
    usage.fail=true;
    const token=mintStoryboardBundleToken('test-user');
    expect((await render(token)).body).toMatchObject({error:'USAGE_METER_UNAVAILABLE',creditsCost:0});
    expect(send).not.toHaveBeenCalled();
    usage.fail=false;
    send.mockResolvedValueOnce(success());
    expect((await render(token)).body).toMatchObject({success:true,creditsCost:0});
    expect(send).toHaveBeenCalledTimes(1);
    expect((await render(token)).statusCode).toBe(409);
    expect(charge).not.toHaveBeenCalled();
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
