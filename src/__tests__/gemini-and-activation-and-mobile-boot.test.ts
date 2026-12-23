// @ts-nocheck
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  LLM_PROVIDER_CATALOG,
  GEMINI_IMAGE_MODELS,
  resolveLlmProviderFromModel,
  resolveGeminiImageModel,
  normalizeLlmConfig,
} from '../lib/flowstoryboard/llm-config.mjs';
import {
  resolveGeminiAspectRatio,
  formatGeminiApiError,
  convertMessagesToGeminiPayload,
  parseSafeLlmJson,
} from '../lib/flowstoryboard/gemini-api-client.mjs';

describe('Gemini Full Mode Adapter & LLM Provider Catalog', () => {
  it('exposes Google Gemini Free and OpenAI models in dropdown catalog and routes provider by model id', () => {
    const geminiModels = LLM_PROVIDER_CATALOG.filter((m) => m.provider === 'gemini').map((m) => m.id);
    const openAiModels = LLM_PROVIDER_CATALOG.filter((m) => m.provider === 'openai').map((m) => m.id);

    expect(geminiModels).toContain('gemini-helium');
    expect(geminiModels).toContain('gemini-3.5-flash-lite');
    expect(geminiModels).toContain('gemini-4-neon');
    expect(geminiModels).toContain('gemini-4-carbon');
    expect(geminiModels).not.toContain('gemini-2.5-flash');
    expect(openAiModels).toContain('gpt-6.1-terra');

    expect(resolveLlmProviderFromModel('gemini-helium')).toBe('gemini');
    expect(resolveLlmProviderFromModel('models/gemini-4-carbon')).toBe('gemini');
    expect(resolveLlmProviderFromModel('gpt-6.1-terra')).toBe('openai');
    expect(resolveLlmProviderFromModel('o3-mini')).toBe('openai');

    const normalized = normalizeLlmConfig({
      defaultModel: 'gemini-helium',
      geminiImageModel: 'gemini-3.1-flash-lite-image',
    });
    expect(normalized.defaultModel).toBe('gemini-helium');
    expect(resolveGeminiImageModel(normalized)).toBe('gemini-3.1-flash-lite-image');
    expect(GEMINI_IMAGE_MODELS.map((m) => m.id)).toContain('gemini-3.1-flash-lite-image');
    expect(GEMINI_IMAGE_MODELS.map((m) => m.id)).toContain('gemini-nano-banana-3');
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

  it('repairs unescaped control characters inside JSON string literals returned by Gemini', () => {
    const broken = '```json\n{"title": "Judul",\n"dialogue": "Baris pertama\nBaris kedua\takhir\u0007!"}\n```';
    expect(() => JSON.parse(broken)).toThrow();
    const parsed = parseSafeLlmJson(broken);
    expect(parsed.title).toBe('Judul');
    expect(parsed.dialogue).toBe('Baris pertama\nBaris kedua\takhir\u0007!');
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
    expect(adminPanelTsx).toContain('GEMINI_IMAGE_MODELS');
    expect(adminPanelTsx).toContain('Kirim Email Persetujuan Aktivasi');
    expect(keyManagerTsx).toContain("'gemini'");
    expect(keyManagerTsx).toContain("'resend'");
  });
});
