import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BYOK_DYNAMIC_CAPABILITIES, getByokCompatibilityModels, getByokProviderSpec, isUrlAllowlistedForProvider } from '../lib/byok-providers.mjs';
import { dispatchByokVideoJob } from '../lib/byok-server-engine.mjs';
import {
  verifyRenderfulKey,
  listRenderfulModels,
  createRenderfulGeneration,
  getRenderfulGeneration,
} from '../lib/renderful-client.mjs';

const jsonResponse = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('Renderful BYOK provider contract', () => {
  it('registers Renderful as a bearer-key BYOK provider on the official API allowlist', () => {
    const spec = getByokProviderSpec('renderful');
    expect(spec).toMatchObject({ id: 'renderful', authType: 'single_key', docsUrl: 'https://renderful.ai/docs', defaultRemoteModel: 'flux-schnell' });
    expect(isUrlAllowlistedForProvider('renderful', 'https://api.renderful.ai/api/v1/generations')).toBe(true);
    expect(isUrlAllowlistedForProvider('renderful', 'https://evil.example/generations')).toBe(false);
  });

  it('uses account balance for developer keys and agents balance for rf keys', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse(200, { balance: 12.5 })).mockResolvedValueOnce(jsonResponse(200, { credits: 3 }));
    const dev = await verifyRenderfulKey('sk_developer_example', fetchMock);
    const agent = await verifyRenderfulKey('rf_agent_example', fetchMock);
    expect(dev.ok).toBe(true);
    expect(agent.ok).toBe(true);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.renderful.ai/api/v1/account/balance');
    expect(fetchMock.mock.calls[1][0]).toBe('https://api.renderful.ai/api/v1/agents/balance');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer sk_developer_example');
  });

  it('normalizes model catalogs and submits async image generation with the user key', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse(200, { data: [{ id: 'flux-schnell', name: 'Flux Schnell', provider: 'BFL' }, { id: 'flux-dev' }, { id: 'flux-schnell' }] }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 'gen_abc123', status: 'queued' }));
    const models = await listRenderfulModels('sk_user', 'text-to-image', fetchMock);
    expect(models.map((model) => model.id)).toEqual(['flux-schnell', 'flux-dev']);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.renderful.ai/api/v1/models?type=text-to-image');
    const created = await createRenderfulGeneration('sk_user', { type: 'text-to-image', model: 'flux-schnell', prompt: 'A warm studio product photo' }, fetchMock);
    expect(created.id).toBe('gen_abc123');
    expect(fetchMock.mock.calls[1][0]).toBe('https://api.renderful.ai/api/v1/generations');
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer sk_user');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ type: 'text-to-image', model: 'flux-schnell', prompt: 'A warm studio product photo' });
  });

  it('polls task status and returns only HTTPS outputs', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse(200, { id: 'gen_abc123', status: 'processing', outputs: [] }))
      .mockResolvedValueOnce(jsonResponse(200, { id: 'gen_abc123', status: 'completed', outputs: ['https://cdn.renderful.ai/result.png', 'javascript:alert(1)'] }));
    expect((await getRenderfulGeneration('sk_user', 'gen_abc123', fetchMock)).status).toBe('processing');
    const done = await getRenderfulGeneration('sk_user', 'gen_abc123', fetchMock);
    expect(done.status).toBe('completed');
    expect(done.outputs).toEqual(['https://cdn.renderful.ai/result.png']);
  });

  it('maps upstream rejection to RenderfulApiError without exposing platform keys', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(401, { error: { message: 'Invalid API key' } }));
    await expect(createRenderfulGeneration('sk_bad', { type: 'text-to-image', model: 'flux-schnell', prompt: 'x' }, fetchMock)).rejects.toMatchObject({ status: 401, code: 'RENDERFUL_KEY_REJECTED' });
    await expect(verifyRenderfulKey('sk_bad', vi.fn().mockResolvedValue(jsonResponse(401, { error: { message: 'Invalid API key' } })))).resolves.toMatchObject({ ok: false, status: 401 });
  });

  it('wires Renderful image, image-edit, image-to-video, and no platform fallback into the BYOK engine', () => {
    const engine = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/byok-server-engine.mjs'), 'utf8');
    expect(engine).toContain("if (spec.id === 'renderful')");
    expect(engine).toContain("'renderful_generate_image'");
    expect(engine).toContain("'renderful_upload_input'");
    expect(engine).toContain("type: cleanImageUrl ? 'image-to-video' : 'text-to-video'");
    expect(engine).toContain("byokAction === 'submit_job'");
    const studio = fs.readFileSync(path.resolve(process.cwd(), 'src/components/byok/RenderfulStudio.tsx'), 'utf8');
    expect(studio).toContain('BYOK Studio Dinamis');
    expect(studio).toContain('dynamic_submit');
    expect(studio).toContain('BYOK_DYNAMIC_CAPABILITIES');
    expect(studio).toContain('Tidak ada model default otomatis maupun fallback ke API key platform.');
    expect(studio).not.toContain('flux-schnell');
    expect(studio).not.toContain('flux-dev');
    expect(studio).not.toContain('kling-v2-6-i2v');
    expect(engine).toContain("'upscale'");
    expect(engine).toContain("renderfulAction === 'renderful_submit'");
    expect(engine).toContain("if (!requestedModel) return res.status(400)");
  });
});


describe('Unified dynamic BYOK catalogs', () => {
  it('exposes each registered native video provider only for its implemented text-to-video flow', () => {
    for (const providerId of ['google_veo', 'kling', 'runway', 'seedance', 'luma', 'wan', 'minimax', 'openai', 'pika', 'tencent_hunyuan']) {
      expect(BYOK_DYNAMIC_CAPABILITIES[providerId]).toEqual(['text-to-video']);
      expect(getByokCompatibilityModels(providerId, 'text-to-video').length).toBeGreaterThan(0);
      expect(getByokCompatibilityModels(providerId, 'image-to-video')).toEqual([]);
    }
    expect(BYOK_DYNAMIC_CAPABILITIES.pixverse).toEqual(['text-to-video', 'image-to-video']);
    expect(getByokCompatibilityModels('pixverse', 'image-to-video').length).toBeGreaterThan(0);
  });

  it('uses the PixVerse compatibility catalog for its documented text-to-video model ids', () => {
    const models = getByokCompatibilityModels('pixverse', 'text-to-video');
    expect(models.map((model) => model.id)).toEqual([
      'v7', 'v6-max', 'c1', 'v6', 'v5.6', 'v5.5', 'v5-fast', 'v5', 'v4.5', 'v4', 'v3.5',
    ]);
  });

  it('keeps Renderful model discovery live and never fabricates a compatibility fallback', () => {
    expect(getByokCompatibilityModels('renderful', 'text-to-video')).toEqual([]);
    expect(BYOK_DYNAMIC_CAPABILITIES.renderful).toContain('text-to-video');
  });
});


describe('PixVerse image-to-video adapter', () => {
  it('uploads an image ID into the PixVerse video request with the user-selected model', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(jsonResponse(200, { ErrCode: 0, Resp: { video_id: 'video_pixverse_123' } }));
    const result = await dispatchByokVideoJob({
      providerId: 'pixverse',
      creds: { apiKey: 'pixverse_user_key' },
      prompt: 'A slow camera push toward the product.',
      imageId: '123456789',
      modelId: 'v4.5',
      fetchImpl: fetchMock,
    });

    expect(result).toMatchObject({ providerJobId: 'video_pixverse_123', status: 'submitted' });
    expect(fetchMock.mock.calls[0][0]).toBe('https://app-api.pixverse.ai/openapi/v2/video/img/generate');
    expect(fetchMock.mock.calls[0][1].headers['API-KEY']).toBe('pixverse_user_key');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      model: 'v4.5',
      prompt: 'A slow camera push toward the product.',
      img_id: 123456789,
      duration: 5,
      quality: '1080p',
    });
  });
});
