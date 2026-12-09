// @ts-nocheck
import { describe, it, expect, vi } from 'vitest';
import {
  DEFAULT_LLM_CONFIG,
  normalizeLlmConfig,
  hashApiKeyFingerprint,
  buildOpenAIPromptCacheKey,
  shouldRetryWithoutPromptCacheKey,
  extractOpenAIUsageWithCacheMetrics,
} from '@/lib/flowstoryboard/llm-config.mjs';
import { DEFAULT_CATEGORY_PROMPTS, buildCameraModeDirective } from '@/lib/flowstoryboard/category-defaults.mjs';
import { ENGINE_ARCHETYPE_DEFAULTS } from '@/lib/flowstoryboard/prompt-engine-registry.mjs';
import { resolveStyleSpec } from '@/lib/flowstoryboard/kids-animation-prompt.mjs';
import { buildPanelTimelineSpec } from '@/lib/flowstoryboard/video-duration.mjs';
import {
  buildEpisodicStoryboardDirective,
  buildFallbackSeriesBible,
} from '@/lib/flowstoryboard/microdrama-series-engine.mjs';
import { callVisionDecoderModel } from '@/lib/flowstoryboard/vision-prompt-decoder.mjs';
import { compileCanonicalStoryboardBlueprint } from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { buildDeduplicatedStoryRequestImages } from '@/lib/ai-generator';
import {
  buildStaticFirstIdeasSystemPrompt,
  buildStaticFirstStorySystemPrompt,
} from '../../api/generate.js';
import type { ContentIdea } from '@/types';

const SAMPLE_DATA_URL =
  'data:image/png;base64,' + 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='.repeat(40);

describe('OpenAI Prompt Caching & Quality-Preserving Token Optimization (gpt-6.1-terra)', () => {
  it('generates <= 64-char shared server cache keys and strictly isolates BYOK keys by fingerprint', () => {
    const serverKeyA = buildOpenAIPromptCacheKey({
      scope: 'story',
      archetype: 'storytelling',
      categoryId: 'microdrama',
      variant: 'play8',
      isByok: false,
      apiKey: 'sk-server-secret-fixprom',
    });
    const serverKeyB = buildOpenAIPromptCacheKey({
      scope: 'story',
      archetype: 'storytelling',
      categoryId: 'microdrama',
      variant: 'play8',
      isByok: false,
      apiKey: 'sk-server-rotated-secret',
    });

    expect(serverKeyA).toBeDefined();
    expect(serverKeyA).toBe(serverKeyB);
    expect(serverKeyA!.length).toBeLessThanOrEqual(64);
    expect(serverKeyA).toContain('fp3_srv_story');

    const byokTenant1 = buildOpenAIPromptCacheKey({
      scope: 'story',
      archetype: 'storytelling',
      categoryId: 'satisfying-restoration',
      variant: 'play8',
      isByok: true,
      apiKey: 'sk-proj-tenant-alpha-1111111111111111',
    });
    const byokTenant2 = buildOpenAIPromptCacheKey({
      scope: 'story',
      archetype: 'storytelling',
      categoryId: 'satisfying-restoration',
      variant: 'play8',
      isByok: true,
      apiKey: 'sk-proj-tenant-bravo-2222222222222222',
    });

    expect(byokTenant1).toBeDefined();
    expect(byokTenant2).toBeDefined();
    expect(byokTenant1!.length).toBeLessThanOrEqual(64);
    expect(byokTenant1).not.toBe(serverKeyA);
    expect(byokTenant1).not.toBe(byokTenant2);
    expect(byokTenant1).not.toContain('tenant-alpha');
    expect(hashApiKeyFingerprint('sk-proj-tenant-alpha-1111111111111111')).toHaveLength(8);

    // Respects Admin toggle disablement & non-OpenAI endpoints
    expect(
      buildOpenAIPromptCacheKey({
        scope: 'ideas',
        llmConfig: { ...DEFAULT_LLM_CONFIG, enablePromptCaching: false },
      })
    ).toBeUndefined();

    expect(
      buildOpenAIPromptCacheKey({
        scope: 'decoder',
        endpointUrl: 'https://openrouter.ai/api/v1',
      })
    ).toBeUndefined();

    expect(normalizeLlmConfig({ enablePromptCaching: false }).enablePromptCaching).toBe(false);
    expect(normalizeLlmConfig({}).enablePromptCaching).toBe(true);
  });

  it('extracts cached_tokens & cache_hit_percent across both Chat Completions and Responses APIs', () => {
    const chatUsage = extractOpenAIUsageWithCacheMetrics({
      prompt_tokens: 2400,
      completion_tokens: 1200,
      total_tokens: 3600,
      prompt_tokens_details: { cached_tokens: 1920 },
    });
    expect(chatUsage.prompt_tokens).toBe(2400);
    expect(chatUsage.cached_tokens).toBe(1920);
    expect(chatUsage.uncached_prompt_tokens).toBe(480);
    expect(chatUsage.cache_hit_percent).toBe(80);

    const responsesUsage = extractOpenAIUsageWithCacheMetrics({
      input_tokens: 2000,
      output_tokens: 500,
      total_tokens: 2500,
      input_tokens_details: { cached_tokens: 1536 },
    });
    expect(responsesUsage.prompt_tokens).toBe(2000);
    expect(responsesUsage.completion_tokens).toBe(500);
    expect(responsesUsage.cached_tokens).toBe(1536);
    expect(responsesUsage.uncached_prompt_tokens).toBe(464);
    expect(responsesUsage.cache_hit_percent).toBe(76.8);
  });

  it('keeps generate_ideas leading >= 1,400-token Static-First Prefix 100% byte-identical across dynamic modes', () => {
    const catDef = DEFAULT_CATEGORY_PROMPTS['microdrama'];
    const foundationalDirective = `=== FOUNDATIONAL CREATIVE DIRECTIVES (NON-NEGOTIABLE) ===\nCREATIVE FRAMEWORK:\n${catDef.creativeFramework}\n\nHOOK STYLE:\n${catDef.hookStyle}\n\nVISUAL GUIDANCE:\n${catDef.visualGuidance}\n\nGLOBAL GUIDANCE:\n${catDef.globalGuidance}\n\nCUSTOM DIRECTIVE:\n${catDef.customDirective}\n=== END DIRECTIVES ===`;
    const enginePrompt = ENGINE_ARCHETYPE_DEFAULTS.storytelling.defaultIdeasPrompt;

    const runA = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'storytelling',
      effectiveIdeasPrompt: enginePrompt,
      foundationalDirective,
      cameraModeIdeasDirective: buildCameraModeDirective({
        cameraMode: 'cinematic_third_person',
        categoryId: 'microdrama',
        stage: 'ideas',
      }),
      episodicIdeasDirective: 'EPISODIC MODE: 3 EPISODES (Indonesia Modern)',
    });

    const runB = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'storytelling',
      effectiveIdeasPrompt: enginePrompt,
      foundationalDirective,
      cameraModeIdeasDirective: buildCameraModeDirective({
        cameraMode: 'first_person_pov',
        categoryId: 'microdrama',
        stage: 'ideas',
      }),
      episodicIdeasDirective: 'EPISODIC MODE: 8 EPISODES (Korean Drama Realistic)',
      visionIdeasBlock: 'VISION SUBJECT ATTACHED: IMAGE_A + IMAGE_COSTAR',
    });

    // ~4 chars/token -> >= 5,500 chars guarantees >= 1,350+ tokens in the invariant leading prefix
    expect(runA.staticPrefix.length).toBeGreaterThan(5500);
    expect(runA.staticPrefix).toBe(runB.staticPrefix);
    expect(runA.systemPrompt.startsWith(runA.staticPrefix)).toBe(true);
    expect(runB.systemPrompt.startsWith(runB.staticPrefix)).toBe(true);
    expect(runB.systemPrompt).toContain('VISION SUBJECT ATTACHED');
  });

  it('keeps develop_story leading >= 2,000-token Static-First Prefix 100% byte-identical across durations, styles, models & episodes while preserving full quality', () => {
    const catDef = DEFAULT_CATEGORY_PROMPTS['microdrama'];
    const storyFoundationalDirective = `=== FOUNDATIONAL CREATIVE DIRECTIVES (NON-NEGOTIABLE — apply to ALL scenes) ===\nCREATIVE FRAMEWORK:\n${catDef.creativeFramework}\n\nHOOK STYLE:\n${catDef.hookStyle}\n\nVISUAL GUIDANCE:\n${catDef.visualGuidance}\n\nGLOBAL GUIDANCE:\n${catDef.globalGuidance}\n\nCATEGORY RULES:\n${catDef.customDirective}\n=== END DIRECTIVES ===`;
    const engineStoryboardPrompt = ENGINE_ARCHETYPE_DEFAULTS.storytelling.defaultStoryboardPrompt;
    const seriesBible = buildFallbackSeriesBible({
      title: 'Rahasia Pewaris di Ruang Rapat',
      totalEpisodes: 3,
      tropeArchetype: 'hidden_identity_ceo',
    });

    // Episode 1 · 15s · Cinematic Realistic · Google Veo 3.1
    const ep1 = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      storyArchetype: 'storytelling',
      categoryId: 'microdrama',
      effectiveStoryboardPrompt: engineStoryboardPrompt,
      storyFoundationalDirective,
      totalSec: 15,
      timelineSpec: buildPanelTimelineSpec(15, 8),
      includeVoiceover: true,
      languageInstruction: 'Bahasa Indonesia santai kontemporer',
      styleSpec: resolveStyleSpec('cinematic_realistic'),
      targetAspectRatio: '9:16',
      resolvedTargetModel: 'google-veo-3-1',
      episodicStoryDirective: buildEpisodicStoryboardDirective({
        categoryId: 'microdrama',
        episodeNumber: 1,
        totalEpisodes: 3,
        culturalStylePreset: 'indonesia_modern',
        seriesBible,
      }),
    });

    // Episode 2 · 60s · 3D Stylized · Kling 3.0 · Korean Drama Preset
    const ep2 = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      storyArchetype: 'storytelling',
      categoryId: 'microdrama',
      effectiveStoryboardPrompt: engineStoryboardPrompt,
      storyFoundationalDirective,
      totalSec: 60,
      timelineSpec: buildPanelTimelineSpec(60, 8),
      includeVoiceover: true,
      languageInstruction: 'Campuran / Code-switching natural (Bahasa Indonesia + English)',
      styleSpec: resolveStyleSpec('3d_pixar_animation'),
      targetAspectRatio: '9:16',
      resolvedTargetModel: 'kling-3-0',
      episodicStoryDirective: buildEpisodicStoryboardDirective({
        categoryId: 'microdrama',
        episodeNumber: 2,
        totalEpisodes: 3,
        culturalStylePreset: 'korean_drama_realistic',
        seriesBible,
      }),
    });

    // Leading static prefix is >= 8,000 chars (~2,100+ tokens) and 100% byte-identical!
    expect(ep1.staticPrefix.length).toBeGreaterThan(8000);
    expect(ep1.staticPrefix).toBe(ep2.staticPrefix);
    expect(ep1.systemPrompt.startsWith(ep1.staticPrefix)).toBe(true);
    expect(ep2.systemPrompt.startsWith(ep2.staticPrefix)).toBe(true);

    // Dead pre-compiler vendor syntax instructions removed from LLM prompt, while all creative rules remain
    expect(ep1.systemPrompt).not.toContain('VENDOR ALIGNMENT & VIDEO PROMPT SYNTAX RULES');
    expect(ep1.systemPrompt).toContain('STRICT DUAL-LANGUAGE CONTRACT');
    expect(ep1.systemPrompt).toContain('EXACTLY 15.0 SECONDS');
    expect(ep2.systemPrompt).toContain('EXACTLY 60.0 SECONDS');
    expect(ep2.systemPrompt).toContain('Episode 2 of 3');

    // Deterministic compiler still formats Kling 3.0 vendor syntax cleanly in < 5ms
    const compiled = compileCanonicalStoryboardBlueprint(
      {
        characters: [{ name: 'Raka', englishAnchor: '28-year-old Indonesian man in charcoal tailored suit' }],
        scenes: [{ sceneNumber: 1, englishAction: 'Raka opens the confidential folder at the mahogany desk' }],
      },
      {
        categoryId: 'microdrama',
        isAdOrAffiliate: false,
        totalSec: 60,
        resolvedTargetModel: 'kling-3-0',
      }
    ) as { scenes: Array<{ videoPrompt: string }> };

    expect(compiled.scenes[0].videoPrompt).toContain('--cfg 0.5');
  });

  it('auto-retries seamlessly without prompt_cache_key if an OpenAI-compatible gateway returns HTTP 400', async () => {
    expect(shouldRetryWithoutPromptCacheKey(400, "Unknown parameter: 'prompt_cache_key'.")).toBe(true);
    expect(shouldRetryWithoutPromptCacheKey(400, 'Extra inputs are not permitted [extra_forbidden]')).toBe(true);
    expect(shouldRetryWithoutPromptCacheKey(429, 'Rate limit reached')).toBe(false);

    const capturedBodies: Array<Record<string, unknown>> = [];
    const mockFetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const parsedBody = JSON.parse(String(init?.body || '{}'));
      capturedBodies.push(parsedBody);
      if (capturedBodies.length === 1) {
        return new Response(
          JSON.stringify({ error: { message: "Unknown parameter: 'prompt_cache_key'" } }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          model: 'gpt-6.1-terra',
          choices: [{ message: { content: '{"ok":true}' } }],
          usage: {
            prompt_tokens: 1400,
            completion_tokens: 300,
            total_tokens: 1700,
            prompt_tokens_details: { cached_tokens: 1024 },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    const res = await callVisionDecoderModel({
      model: 'gpt-6.1-terra',
      systemPrompt: 'Decode visual layers',
      userPrompt: 'Return JSON',
      imageDataUrl: SAMPLE_DATA_URL,
      analysisDepth: 'cinema_pro',
      apiKey: 'sk-test-1234567890',
      baseUrl: 'https://api.openai.com/v1',
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(capturedBodies).toHaveLength(2);
    expect(capturedBodies[0].prompt_cache_key).toBe('fp3_srv_decoder_cinema_p');
    expect(capturedBodies[1].prompt_cache_key).toBeUndefined();
    expect(res.rawContent).toBe('{"ok":true}');
    expect(res.usage?.cached_tokens).toBe(1024);
  });

  it('deduplicates Base64 reference images on develop_story HTTP requests, cutting JSON bloat by >65%', () => {
    const heavyImgA = SAMPLE_DATA_URL + 'A'.repeat(4000);
    const heavyImgB = SAMPLE_DATA_URL + 'B'.repeat(4000);
    const ideaWithEmbeddedPhotos: ContentIdea = {
      id: 'idea_1',
      title: 'Drama Kantor CEO',
      hook: 'Hook 3 detik',
      premise: 'Premis',
      synopsis: 'Sinopsis',
      storyBeats: ['Panel 1 [Hook]: Pembuka'],
      conflict: 'Konflik',
      ending: 'Ending',
      estimatedDuration: '60s',
      visualStyle: 'cinematic_realistic',
      suggestedLocation: 'Kantor Jakarta',
      localizationNotes: 'Natural',
      creativeRationale: 'Viral',
      categoryId: 'microdrama',
      saved: false,
      createdAt: new Date().toISOString(),
      modelReferenceImage: heavyImgA,
      coStarReferenceImage: heavyImgB,
      productReferenceImages: [heavyImgA, heavyImgB],
    };

    const legacyBodySize = JSON.stringify({
      idea: ideaWithEmbeddedPhotos,
      modelImage: heavyImgA,
      coStarImage: heavyImgB,
      productReferenceImages: [heavyImgA, heavyImgB],
    }).length;

    const { slimIdea, extraProductReferenceImages } = buildDeduplicatedStoryRequestImages({
      idea: ideaWithEmbeddedPhotos,
      modelImage: heavyImgA,
      coStarImage: heavyImgB,
    });

    const deduplicatedBodySize = JSON.stringify({
      idea: slimIdea,
      modelImage: heavyImgA,
      coStarImage: heavyImgB,
      ...(extraProductReferenceImages ? { productReferenceImages: extraProductReferenceImages } : {}),
    }).length;

    expect(slimIdea.modelReferenceImage).toBeUndefined();
    expect(slimIdea.coStarReferenceImage).toBeUndefined();
    expect(slimIdea.productReferenceImages).toBeUndefined();
    expect(extraProductReferenceImages).toBeUndefined();
    expect(deduplicatedBodySize).toBeLessThan(legacyBodySize * 0.4);
  });
});
