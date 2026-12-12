// @ts-nocheck
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  LLM_PROVIDER_CATALOG,
  GEMINI_IMAGE_MODELS,
  LOCKED_IMAGE_GENERATION_MODEL,
  resolveLlmProviderFromModel,
  resolveGeminiImageModel,
  normalizeLlmConfig,
} from '../lib/flowstoryboard/llm-config.mjs';
import { callOpenAIResponsesImageTool } from '../lib/flowstoryboard/responses-image-client.mjs';
import {
  resolveGeminiAspectRatio,
  formatGeminiApiError,
  convertMessagesToGeminiPayload,
} from '../lib/flowstoryboard/gemini-api-client.mjs';

describe('Gemini Full Mode Adapter & LLM Provider Catalog', () => {
  it('exposes Google Gemini Free and OpenAI models in dropdown catalog and routes provider by model id', () => {
    const geminiModels = LLM_PROVIDER_CATALOG.filter((m) => m.provider === 'gemini').map((m) => m.id);
    const openAiModels = LLM_PROVIDER_CATALOG.filter((m) => m.provider === 'openai').map((m) => m.id);

    expect(geminiModels).toContain('gemini-2.5-flash');
    expect(geminiModels).toContain('gemini-2.5-flash-lite');
    expect(geminiModels).toContain('gemini-2.5-pro');
    expect(openAiModels).toContain('gpt-6.1-terra');

    expect(resolveLlmProviderFromModel('gemini-2.5-flash')).toBe('gemini');
    expect(resolveLlmProviderFromModel('models/gemini-2.5-pro')).toBe('gemini');
    expect(resolveLlmProviderFromModel('gpt-6.1-terra')).toBe('openai');
    expect(resolveLlmProviderFromModel('o3-mini')).toBe('openai');

    const normalized = normalizeLlmConfig({
      defaultModel: 'gemini-2.5-flash',
      geminiImageModel: 'gemini-2.5-flash-image',
    });
    expect(normalized.defaultModel).toBe('gemini-2.5-flash');
    expect(resolveGeminiImageModel(normalized)).toBe('gemini-2.5-flash-image');
    expect(GEMINI_IMAGE_MODELS.map((m) => m.id)).toContain('gemini-2.5-flash-image');
  });

  it('converts OpenAI chat messages (including base64 & URL vision inputs) into Gemini generateContent payloads', () => {
    const payload = convertMessagesToGeminiPayload({
      messages: [
        { role: 'system', content: 'You are a storyboard director.' },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Create 8 panels' },
            { type: 'image_url', image_url: { url: 'data:image/png;base64,iVBORw0KGgo=' } },
          ],
        },
        { role: 'assistant', content: 'Sure, framing panel 1...' },
      ],
      temperature: 0.7,
      jsonMode: true,
      maxOutputTokens: 2048,
    });

    expect(payload.systemInstruction.parts[0].text).toContain('storyboard director');
    expect(payload.contents).toHaveLength(2);
    expect(payload.contents[0].role).toBe('user');
    expect(payload.contents[0].parts[0].text).toBe('Create 8 panels');
    expect(payload.contents[0].parts[1].inlineData.mimeType).toBe('image/png');
    expect(payload.contents[0].parts[1].inlineData.data).toBe('iVBORw0KGgo=');
    expect(payload.contents[1].role).toBe('model');
    expect(payload.generationConfig.responseMimeType).toBe('application/json');
    expect(payload.generationConfig.maxOutputTokens).toBe(2048);
  });

  it('maps image aspect ratios and formats Gemini Free image quota errors clearly in Indonesian', () => {
    expect(resolveGeminiAspectRatio('1024x1536')).toBe('9:16');
    expect(resolveGeminiAspectRatio('1536x1024')).toBe('16:9');
    expect(resolveGeminiAspectRatio('1024x1024')).toBe('1:1');

    const imgQuotaMsg = formatGeminiApiError(
      429,
      'Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0',
      true
    );
    expect(imgQuotaMsg).toContain('limit: 0');
    expect(imgQuotaMsg).toContain('billing');

    const invalidKeyMsg = formatGeminiApiError(400, 'API_KEY_INVALID: API key not valid');
    expect(invalidKeyMsg).toContain('AIza');
  });
});

describe('Mobile Anti-FOUC Boot, Code Splitting & Email Approval Activation', () => {
  it('hides SEO prerender shell synchronously on JS-capable browsers and provides lazy/ErrorBoundary SPA shell', () => {
    const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    const prerenderScript = readFileSync(resolve(process.cwd(), 'scripts/prerender-seo-pages.mjs'), 'utf8');
    const appTsx = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');

    expect(indexHtml).toContain("document.documentElement.setAttribute('data-js-boot', '1')");
    expect(indexHtml).toContain('html[data-js-boot="1"] [data-seo-prerender-shell]');
    expect(indexHtml).toContain('html:not([data-js-boot="1"]) [data-app-boot-splash]');
    expect(prerenderScript).toContain('data-app-boot-splash="1"');
    expect(prerenderScript).toContain("'/aktivasi-langganan'");

    expect(appTsx).toContain('RouteErrorBoundary');
    expect(appTsx).toContain('Suspense');
    expect(appTsx).toContain('/aktivasi-langganan');
    expect(appTsx).toContain('ActivationConfirmPage');
  });

  it('implements manual subscription email approval flow & Gemini routing in admin-users API and UI', () => {
    const adminUsersJs = readFileSync(resolve(process.cwd(), 'api/admin-users.js'), 'utf8');
    const adminPanelTsx = readFileSync(resolve(process.cwd(), 'src/pages/admin-panel-page.tsx'), 'utf8');
    const keyManagerTsx = readFileSync(
      resolve(process.cwd(), 'src/components/admin/PlatformLlmKeyManager.tsx'),
      'utf8'
    );

    expect(adminUsersJs).toContain('get_manual_activation_status');
    expect(adminUsersJs).toContain('confirm_manual_activation');
    expect(adminUsersJs).toContain('request_manual_activation_email');
    expect(adminUsersJs).toContain('list_manual_activation_invites');
    expect(adminUsersJs).toContain('revoke_manual_activation_invite');
    expect(adminUsersJs).toContain('https://api.resend.com/emails');
    expect(adminUsersJs).toContain('supabase.auth.admin.createUser');
    expect(adminUsersJs).toContain('callGeminiGenerateContent');

    expect(adminPanelTsx).toContain('LLM_PROVIDER_CATALOG');
    expect(adminPanelTsx).toContain('LOCKED_IMAGE_GENERATION_MODEL');
    expect(adminPanelTsx).toContain('Engine Generate Gambar Terkunci');
    expect(adminPanelTsx).toContain('Kirim Email Persetujuan Aktivasi');
    expect(keyManagerTsx).toContain("'gemini'");
    expect(keyManagerTsx).toContain("'resend'");
  });

  it('hard-locks ALL image generation strictly to gpt-6.1-terra (both top-level model & tools[0].model) with zero silent fallback', async () => {
    expect(LOCKED_IMAGE_GENERATION_MODEL).toBe('gpt-6.1-terra');

    const capturedPayloads = [];
    const mockFetchOk = async (_url, init) => {
      capturedPayloads.push(JSON.parse(init.body));
      return {
        ok: true,
        status: 200,
        json: async () => ({
          output: [{ type: 'image_generation_call', result: 'iVBORw0KGgoAAAANSUhEUg==' }],
        }),
      };
    };

    const resOk = await callOpenAIResponsesImageTool({
      model: 'gpt-4o',
      geminiImageModel: 'gemini-2.5-flash-image',
      promptText: 'Studio product render',
      apiKey: 'sk-test-openai-key-1234567890abcdef',
      fetchImpl: mockFetchOk,
    });
    expect(resOk.ok).toBe(true);
    expect(capturedPayloads).toHaveLength(1);
    expect(capturedPayloads[0].model).toBe('gpt-6.1-terra');
    expect(capturedPayloads[0].tools[0].type).toBe('image_generation');
    expect(capturedPayloads[0].tools[0].model).toBe('gpt-6.1-terra');

    // Rejects Gemini key strictly instead of routing images to Gemini
    const resGemKey = await callOpenAIResponsesImageTool({
      model: 'gemini-2.5-flash',
      promptText: 'Studio product render',
      apiKey: 'AIzaSyTestGeminiKey1234567890abcdef',
      fetchImpl: mockFetchOk,
    });
    expect(resGemKey.ok).toBe(false);
    expect(resGemKey.reason).toBe('IMAGE_MODEL_LOCKED_OPENAI');

    // Never silently retries or strips tools[0].model when OpenAI rejects HTTP 400
    let callCount = 0;
    const res400 = await callOpenAIResponsesImageTool({
      model: 'gpt-6.1-terra',
      promptText: 'Studio product render',
      apiKey: 'sk-test-openai-key-1234567890abcdef',
      fetchImpl: async () => {
        callCount++;
        return {
          ok: false,
          status: 400,
          json: async () => ({ error: { message: 'Unsupported sub-model on image_generation tool' } }),
        };
      },
    });
    expect(callCount).toBe(1);
    expect(res400.ok).toBe(false);
    expect(res400.status).toBe(400);
    expect(res400.error).toContain('Unsupported sub-model');
  });
});
