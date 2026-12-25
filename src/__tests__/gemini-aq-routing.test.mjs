import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/generate.js';
import { authenticateUser } from '../../api/v1-tools.js';
import {
  clearLlmConfigCache, isGeminiApiKey, isValidGeminiApiKeyFormat,
  resolveLlmModelForKey, resolveLlmProviderForKey,
} from '../lib/flowstoryboard/llm-config.mjs';
import {
  clearPlatformLlmKeyCache, validatePlatformApiKeyFormat, encryptPlatformApiKey,
  decryptPlatformApiKey, resolvePlatformGeminiKey,
} from '../lib/flowstoryboard/platform-llm-vault.mjs';
import { callOpenAIResponsesImageTool, callOpenAIResponsesJson } from '../lib/flowstoryboard/responses-image-client.mjs';
import { formatGeminiApiError } from '../lib/flowstoryboard/gemini-api-client.mjs';
import { checkProvider } from '../lib/flowstoryboard/platform-key-sync.mjs';
import { identifier } from '../lib/flowstoryboard/openai-meter.mjs';
import { beats, panels } from './fixtures/drama-conversation.mjs';

const { settings, charge, usage } = vi.hoisted(() => ({ settings: { model: 'gpt-6.1-terra' }, charge: vi.fn(), usage:{rows:new Map(),fail:false} }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: { id: 'test-user' } } }) },
    rpc: async (name, params) => {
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
      select() { return this; }, eq() { return this; },
      in: async () => ({ data: [] }),
      maybeSingle: async () => ({
        data: table === 'profiles'
          ? { plan_tier: 'pro', credits_balance: 272 }
          : table === 'system_settings'
            ? { value: { defaultModel: settings.model, geminiImageModel: 'gemini-2.5-flash-image' } }
            : null,
      }),
    }),
  }),
}));

// Synthetic values only. No real provider keys or paid requests in these tests.
const aq = 'AQ.' + 'test-only_fixture-not-a-real-key_1234567890';
const legacy = 'AIza' + 'test-only_fixture-not-a-real-key_1234567890';
const openai = 'sk-proj-' + 'test-only_fixture-not-a-real-key_1234567890';
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

beforeEach(() => {
  settings.model = 'gpt-6.1-terra';
  clearLlmConfigCache();
  clearPlatformLlmKeyCache();
  vi.stubEnv('OPENAI_API_KEY', openai);
  vi.stubEnv('GEMINI_API_KEY', aq);
});
afterEach(() => {
  usage.rows.clear();
  usage.fail=false;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  charge.mockClear();
  clearLlmConfigCache();
  clearPlatformLlmKeyCache();
});

function geminiText(data, modelVersion = 'gemini-helium') {
  return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }], modelVersion });
}
function geminiImage() {
  return Response.json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: png.split(',')[1] } }] } }], modelVersion: 'gemini-3.1-flash-lite-image' });
}
function assertGemini(url, init, key = aq) {
  expect(new URL(url).origin).toBe('https://generativelanguage.googleapis.com');
  expect(new Headers(init.headers).get('x-goog-api-key')).toBe(key);
  expect(new Headers(init.headers).has('authorization')).toBe(false);
  expect(String(url)).not.toContain(key);
}
async function invoke(action, payload, customApiKey) {
  const res = {
    setHeader() {},
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; },
  };
  await handler({ method: 'POST', headers: { authorization: 'Bearer test' }, body: {
    action, payload, ...(customApiKey !== undefined ? { customApiKey } : {}),
  } }, res);
  return res;
}

describe('Gemini authorization key routing', () => {
  it('accepts AQ and legacy keys, rejects malformed/wrong-slot keys, and masks the stored credential', async () => {
    const env = { PLATFORM_LLM_MASTER_KEY: 'a'.repeat(48), GEMINI_API_KEY: aq };
    for (const key of [aq, legacy]) {
      expect(isGeminiApiKey(key)).toBe(true);
      expect(isValidGeminiApiKeyFormat(key)).toBe(true);
      expect(validatePlatformApiKeyFormat('gemini', key).ok).toBe(true);
      expect(validatePlatformApiKeyFormat('primary', key).ok).toBe(false);
      expect(validatePlatformApiKeyFormat('image', key).ok).toBe(true);
      expect(validatePlatformApiKeyFormat('image', key).provider).toBe('gemini');
      expect(resolveLlmProviderForKey('gpt-6.1-terra', key)).toBe('gemini');
      expect(resolveLlmModelForKey('gpt-6.1-terra', key)).toBe('gemini-helium');
    }
    for (const key of ['AQ.', 'AQ.short', 'AQ.' + 'x'.repeat(20) + ' y', 'AQx' + 'x'.repeat(40), openai]) {
      expect(validatePlatformApiKeyFormat('gemini', key).ok).toBe(false);
    }
    expect(resolveLlmProviderForKey('gemini-2.5-flash', openai)).toBe('openai');
    expect(resolveLlmModelForKey('gemini-2.5-flash', openai)).toBe('gpt-6.1-terra');
    expect(resolveLlmModelForKey('gemini-2.5-pro', aq)).toBe('gemini-2.5-pro');
    const row = encryptPlatformApiKey(aq, 'gemini', env);
    expect(row.masked_suffix).toBe('AQ.…7890');
    expect(JSON.stringify(row)).not.toContain(aq);
    expect(decryptPlatformApiKey(row, env)).toBe(aq);
    const fakeDb = (rows) => ({ from: () => ({ select: () => ({ in: async () => ({ data: rows, error: null }) }) }) });
    expect(await resolvePlatformGeminiKey({ supabaseClient: fakeDb([row]), env })).toMatchObject({ source: 'admin_gemini', apiKey: aq });
    clearPlatformLlmKeyCache();
    expect(await resolvePlatformGeminiKey({ supabaseClient: fakeDb([]), env })).toMatchObject({ source: 'server_env', apiKey: aq });
    expect(formatGeminiApiError(401, 'Invalid key ' + aq)).not.toContain(aq);
    expect(identifier(aq)).toBeNull();
  });

  it('verifies connectivity with model listing, no generation or credential in URL', async () => {
    const request = vi.fn(async (url, init) => {
      assertGemini(url, init);
      expect(new URL(url).pathname).toBe('/v1beta/models');
      return Response.json({ models: [{ name: 'models/gemini-2.5-flash' }, { name: 'models/gemini-2.5-flash-image' }] });
    });
    vi.stubGlobal('fetch', request);
    expect(await checkProvider('gemini', aq)).toMatchObject({ ok: true });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('routes text and image helpers by the credential even with a different configured provider', async () => {
    const request = vi.fn(async (url, init) => {
      assertGemini(url, init);
      if (String(url).includes('-image')) {
        expect(JSON.parse(init.body).generationConfig.responseModalities).toContain('IMAGE');
        return geminiImage();
      }
      expect(String(url)).toContain('/models/gemini-helium:generateContent');
      return geminiText({ result: 'ok' });
    });
    const json = await callOpenAIResponsesJson({ model: 'gpt-6.1-terra', apiKey: aq, fetchImpl: request, userContentParts: [{ type: 'input_text', text: 'Test' }] });
    expect(json).toMatchObject({ ok: true, data: { result: 'ok' }, modelUsed: 'gemini-helium' });
    const image = await callOpenAIResponsesImageTool({ model: 'gpt-6.1-terra', apiKey: aq, promptText: 'Test', imageDataUrls: [png], fetchImpl: request });
    expect(image).toMatchObject({ ok: true, imageDataUrl: png, modelUsed: 'gemini-3.1-flash-lite-image' });
    expect(request).toHaveBeenCalledTimes(2);
    const fail = vi.fn(async (url, init) => {
      assertGemini(url, init);
      return Response.json({ error: { message: 'API_KEY_INVALID ' + aq } }, { status: 401 });
    });
    const failed = await callOpenAIResponsesJson({ model: 'gpt-6.1-terra', apiKey: aq, fetchImpl: fail });
    expect(failed.ok).toBe(false);
    expect(JSON.stringify(failed)).not.toContain(aq);
    expect(fail).toHaveBeenCalledTimes(1);
  });

  it.each(['admin', 'byok'])('Web Studio uses AQ for real idea-generation and storyboard-render entry points (%s)', async mode => {
    if (mode === 'admin') settings.model = 'gemini-helium';
    const request = vi.fn(async (url, init) => {
      assertGemini(url, init);
      if (String(url).includes('-image')) return geminiImage();
      const body = JSON.parse(init.body);
      const edit = body.systemInstruction?.parts?.[0]?.text?.includes('Sunting setiap rangkaian');
      const idea = { title: 'Dua Tanda Tangan', hook: 'Darman merobek kartu akses Rani.', premise: 'Rani harus membuktikan siapa yang mencairkan dana.', synopsis: 'Rani menemukan tanda tangan temannya.', storyBeats: beats.map(beat => beat.replace('gak', 'tidak')), ending: 'Sinta menunduk dan terdiam.', conflict: 'Darman menghalangi Rani.' };
      return geminiText(edit ? { reviews: [{ index: 0, connected: true, panels }] } : { ideas: [idea] });
    });
    vi.stubGlobal('fetch', request);
    const custom = mode === 'byok' ? aq : undefined;
    const ideas = await invoke('generate_ideas', { categoryId: 'microdrama', categoryName: 'Microdrama', count: 1, duration: '60s', dialogLanguage: 'indonesian', episodicConfig: { totalEpisodes: 1, episodeNumber: 1, episodeCountMode: 'manual' } }, custom);
    expect(ideas.code, ideas.body?.message || ideas.body?.error).toBe(200);
    expect(ideas.body.ideas).toHaveLength(1);
    expect(ideas.body.modelUsed).toContain('gemini');
    const image = await invoke('render_storyboard_image', { categoryId: 'affiliate-marketing', imagePromptJson: { grid_layout: { total_panels: 4 }, aspect_ratio: '9:16', panels: Array.from({length:4}, (_,i) => ({panel:i+1,action:'Demonstrate product'})) }, productImage: png, modelImage: png }, custom);
    expect(image.code, image.body?.message || image.body?.error).toBe(200);
    expect(image.body).toMatchObject({ success:true, imageDataUrl:png, modelUsed:'gemini-3.1-flash-lite-image' });
    expect(charge.mock.calls).toEqual(mode === 'admin' ? [[1], [15]] : []);
    expect(request.mock.calls.some(([url]) => String(url).includes('-image'))).toBe(true);
  });

  it('rejects malformed AQ before reaching a model on either web or direct API', async () => {
    const request = vi.fn();
    vi.stubGlobal('fetch', request);
    const response = await invoke('test_connection', {}, 'AQ.short');
    expect(response.code).toBe(400);
    expect(response.body.error).toBe('INVALID_GEMINI_API_KEY_FORMAT');
    expect(await authenticateUser('Bearer test', { body: { customApiKey: 'AQ.short' }, headers: {} })).toMatchObject({ ok: false, status: 400, error:'INVALID_GEMINI_API_KEY_FORMAT' });
    expect(request).not.toHaveBeenCalled();
  });
});
