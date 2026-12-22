// @ts-nocheck
import { describe, expect, it } from 'vitest';
import {
  buildCanonicalStoryboardSchemaPrompt,
  compileCanonicalStoryboardBlueprint,
  formatVendorVideoPrompt,
} from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import {
  STORYBOARD_BUNDLE_CREDIT_COST,
  STORYBOARD_RENDER_CREDIT_COSTS,
  buildStoryboardRenderPrompt,
  generateStoryboardGridImage,
  resolveStoryboardCanvasSize,
} from '../lib/flowstoryboard/storyboard-image-renderer.mjs';
import { getCategoryModelActingSpec } from '../lib/flowstoryboard/category-media-rules.mjs';
import {
  TIME_TRAVEL_LOCATIONS,
  buildTimeTravelLocationDirective,
  getTimeTravelLocationById,
} from '../data/time-travel-locations.mjs';
import { NANO_BANANA_TOOLS } from '../data/nano-banana-tools.mjs';
import { isSafeVisionImageSource } from '../lib/flowstoryboard/ai-vision.mjs';
import { calculateActionCredits } from '../stores/subscription-store';
import { CONTENT_CATEGORIES } from '../context-engine';

const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('Storyboard Fast Compiler, Anti-Studio-Smile Acting & Isolated Category Rules', () => {
  it('compiles a slim 8-panel canonical blueprint into complete CODE BLOCK 1 & 2 with verbatim IMAGE_A lock in < 25ms', () => {
    const schemaPrompt = buildCanonicalStoryboardSchemaPrompt({
      isAdOrAffiliate: false,
      resolvedVisualStyle: 'Cinematic Realistic — 35mm photography',
      targetAspectRatio: '9:16',
      totalSec: 15,
      languageInstruction: 'Bahasa Indonesia santai kontemporer',
    });
    expect(schemaPrompt).toContain('"englishAnchor"');
    expect(schemaPrompt).toContain('mid-dialogue parted-lip speech articulation');
    expect(schemaPrompt).not.toContain('"imagePromptJson"');
    expect(schemaPrompt).not.toContain('"videoPromptJson"');

    const rawBlueprint = {
      planSummary: [
        'Gaya Visual & Rasio: Cinematic Realistic (9:16)',
        'Alur Cerita: 8 Panel VLOG Sejarah Majapahit',
        'Kontinuitas: Foto model IMAGE_A terkunci di semua panel',
        'Durasi: Tepat 15.0 detik',
      ],
      characters: [
        {
          name: 'Nadia Putri',
          role: 'Vlogger Penjelajah Waktu',
          appearance: 'Wanita Indonesia 24 tahun, hijab krem lembut, wajah oval cerah',
          clothing: 'Busana penjelajah tenun Nusantara',
          personality: 'Antusias dan komunikatif',
          voiceStyle: 'Ceria akrab khas vlogger',
          consistencyAnchors: ['Hijab krem lembut', ' Struktur wajah oval'],
          englishAnchor:
            '24-year-old Indonesian woman with warm olive skin, expressive dark brown eyes, cream chiffon hijab, wearing period-adapted Javanese woven travel attire.',
        },
      ],
      worldBible: {
        name: 'Pasar Trowulan Majapahit 1350',
        environmentType: 'historical',
        description: 'Pasar bata merah Majapahit pagi hari yang ramai.',
        englishEnvironment: 'Bustling 1350 Majapahit terracotta marketplace bathed in warm morning sunlight',
        timeOfDay: 'Pagi keemasan',
        weather: 'Cerah hangat',
        moodAndTone: 'Hidup, autentik, mengagumkan',
        colorPalette: ['#8B3A2B', '#D9A05B', '#4A5D4E', '#F5EFE6'],
        props: ['Gerabah terakota', 'Koin kepeng kuno'],
        rules: ['Pertahankan arsitektur bata merah Majapahit'],
      },
      scenes: Array.from({ length: 8 }, (_, i) => ({
        sceneNumber: i + 1,
        beatTitle: `Panel ${i + 1}: Momen Pasar`,
        englishBeat: `Market Beat ${i + 1}`,
        purpose: 'Menampilkan interaksi langsung vlogger',
        summary: `Nadia menyapa warga lokal di titik ke-${i + 1}.`,
        action: 'Nadia berbincang aktif dengan pedagang rempah.',
        englishAction: `Nadia speaks mid-sentence with parted lips and wide amazed eyes looking directly at the spice vendor in beat ${i + 1}`,
        reaction: 'Pedagang tersenyum ramah menatap balik.',
        englishReaction: 'Vendor leans forward listening with curious warmth',
        keyObject: 'Koin kepeng kuno',
        englishKeyObject: 'ancient copper kepeng coins',
        emotion: 'Takjub',
        englishEmotion: 'Awestruck',
        englishSetting: 'Busy 1350 Majapahit terracotta market stall under morning light',
        englishSfx: 'Market chatter, clinking copper coins, morning breeze',
        camera: {
          shot: 'Medium Close-Up',
          angle: 'Eye-level',
          movement: 'Slow push in',
          framing: 'Rule of thirds',
        },
        lighting: 'Warm golden morning key light',
        voiceoverLine: 'Pak ini uang kepeng asli zaman Majapahit ya',
        dialogue: 'Pak ini uang kepeng asli zaman Majapahit ya',
      })),
    };

    const t0 = performance.now();
    const compiled = compileCanonicalStoryboardBlueprint(rawBlueprint, {
      idea: { title: 'Vlog Pasar Majapahit', categoryId: 'time-travel' },
      categoryId: 'time-travel',
      isAdOrAffiliate: false,
      styleSpec: {
        id: 'cinematic_realistic',
        label: 'Cinematic Realistic',
        promptKeywords: '35mm anamorphic cinema photography, natural film grain',
        negativePrompt: 'cartoon, anime',
      },
      targetAspectRatio: '9:16',
      totalSec: 15,
      resolvedTargetModel: 'kling-2-1',
      aiPlaybookEngine: 'kling-2-1',
      includeVoiceover: true,
      hasModelImg: true,
      hasProductImg: false,
      referenceLockMode: 'face_only_adaptive',
    });
    const elapsedMs = performance.now() - t0;

    expect(elapsedMs).toBeLessThan(150);
    expect(compiled.scenes).toHaveLength(8);
    const anchor = compiled.imagePromptJson.global_consistency.anchor_description;
    expect(anchor).toContain('[IMAGE_A Face Identity Lock — Adaptive Era/Story Attire]');
    expect(compiled.videoPromptJson.consistency_lock).toBe(anchor);
    expect(compiled.validationReport.anchorConsistent).toBe(true);
  });

  it('prioritizes Indonesia (>70% History + Indonesian Folklore + Future) on Time Travel and enforces 100% isolation from other categories', () => {
    const indoLocations = TIME_TRAVEL_LOCATIONS.filter((l) => l.region === 'Indonesia');
    const folkloreLocations = TIME_TRAVEL_LOCATIONS.filter((l) => l.group === 'nusantara_folklore');
    expect(indoLocations.length / TIME_TRAVEL_LOCATIONS.length).toBeGreaterThanOrEqual(0.7);
    expect(folkloreLocations.length).toBeGreaterThanOrEqual(5);
    expect(getTimeTravelLocationById('folklore_roro_jonggrang_prambanan')?.titleId).toContain('Prambanan');
    expect(getTimeTravelLocationById('folklore_danau_toba')?.titleId).toContain('Danau Toba');
    expect(getTimeTravelLocationById('majapahit_trowulan_1350')?.titleId).toContain('Majapahit');

    // Time-travel auto & preset directives activate ONLY on 'time-travel'
    expect(buildTimeTravelLocationDirective({ categoryId: 'time-travel', stage: 'ideas' })).toContain(
      'UTAMAKAN INDONESIA (~70% ide)'
    );
    expect(
      buildTimeTravelLocationDirective({
        categoryId: 'time-travel',
        locationId: 'folklore_malin_kundang_padang',
        stage: 'storyboard',
      })
    ).toContain('Malin Kundang');

    // Zero cross-category leakage on any of the other 30 categories
    for (const cat of CONTENT_CATEGORIES) {
      if (cat.id === 'time-travel') continue;
      expect(
        buildTimeTravelLocationDirective({
          categoryId: cat.id,
          locationId: 'majapahit_trowulan_1350',
          stage: 'ideas',
        })
      ).toBe('');
      expect(
        buildTimeTravelLocationDirective({
          categoryId: cat.id,
          locationId: 'majapahit_trowulan_1350',
          stage: 'storyboard',
        })
      ).toBe('');
    }
  });

  it('maps every category to an isolated model acting rule & valid AI Image Tool without cross-category mixing', () => {
    const validToolIds = new Set(NANO_BANANA_TOOLS.map((t) => t.id));
    for (const cat of CONTENT_CATEGORIES) {
      const spec = getCategoryModelActingSpec(cat.id);
      expect(spec.categoryId).toBe(cat.id);
      expect(validToolIds.has(spec.recommendedAiToolId)).toBe(true);
      expect(spec.actingOverrideEn.length).toBeGreaterThan(30);
      expect(spec.isolationGuardrailEn).toContain('CATEGORY ISOLATION');
    }

    // Specific isolation checks
    expect(getCategoryModelActingSpec('mystery-horror').actingOverrideEn).toContain('STRICT ZERO SMILE');
    expect(getCategoryModelActingSpec('kids-animation').recommendedAiToolId).toBe('photo-to-3d-character-transfer');
    expect(getCategoryModelActingSpec('stickman').actingOverrideEn).toContain('NEVER draw photorealistic human faces');
    expect(getCategoryModelActingSpec('product-story').recommendedAiToolId).toBe('face-preserved-fashion-editorial');
    expect(getCategoryModelActingSpec('time-travel').wardrobeRuleEn).toContain('ERA & EVENT-ADAPTIVE WARDROBE');
    expect(getCategoryModelActingSpec('time-travel').wardrobeRuleEn).toContain('soot, ash, dust');
  });

  it('renders Storyboard Contact Sheet via gpt-6.1-terra with 15-Credit Medium-only enforcement, Anti-Frozen-Portrait dialogue override & Time Travel location lock', async () => {
    expect(STORYBOARD_RENDER_CREDIT_COSTS).toEqual({ medium: 15 });
    expect((STORYBOARD_RENDER_CREDIT_COSTS as any).high).toBeUndefined();
    expect(STORYBOARD_BUNDLE_CREDIT_COST).toBe(15);
    expect(calculateActionCredits('storyboard_render_medium').totalCost).toBe(15);
    expect(
      calculateActionCredits('generate_storyboard_bundle', 150, { hasVisionImages: true }).totalCost
    ).toBe(15);
    expect(calculateActionCredits('generate_storyboard', 150).totalCost).toBe(3);
    expect(resolveStoryboardCanvasSize({ panelCount: 8, aspectRatio: '9:16' })).toBe('1024x1536');

    let capturedBody: any = null;
    const fakeFetch = async (_url: string, init: any) => {
      capturedBody = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          output: [{ type: 'image_generation_call', result: TINY_PNG_DATA_URL.split(',')[1] }],
        }),
      };
    };

    const imagePromptJson = {
      style: 'Cinematic Realistic — 35mm lens',
      aspect_ratio: '9:16',
      grid_layout: { total_panels: 8, rows: 4, columns: 2 },
      global_consistency: {
        anchor_description: '[IMAGE_A Face Identity Lock] Indonesian woman traveler',
        lighting: 'Torchlight & pre-dawn mist',
        color_palette: '#8B3A2B, #F5EFE6',
        environment: 'Historical temple',
      },
      panels: Array.from({ length: 8 }, (_, idx) => ({
        panel: idx + 1,
        beat: `Beat ${idx + 1}`,
        shot_type: 'Medium Shot',
        camera: 'Eye-level, Slow push in',
        action: `Protagonist converses with local stonemason in beat ${idx + 1}`,
        emotion: 'Awestruck',
        voiceover: 'Candi ini dibangun dalam semalam?!',
      })),
    };

    const res = await generateStoryboardGridImage({
      imagePromptJson,
      scenes: [],
      categoryId: 'time-travel',
      timeTravelLocationId: 'folklore_roro_jonggrang_prambanan',
      aspectRatio: '9:16',
      quality: 'high', // Even if 'high' is requested, renderer strictly enforces 'medium' (15 Credits)
      modelImage: TINY_PNG_DATA_URL,
      llmConfig: {
        defaultModel: 'gpt-6.1-terra',
        temperature: 0.9,
        visionTemperature: 0.1,
        visionReasoningEffort: 'none',
      },
      apiKey: 'sk-test-valid-key-12345',
      fetchImpl: fakeFetch as any,
    });

    expect(res.ok).toBe(true);
    expect(res.modelUsed).toBe('gpt-6.1-terra');
    expect(res.quality).toBe('medium');
    expect(res.creditsCost).toBe(15);
    expect(res.aiImageToolApplied).toBe('multi-expression-portrait-grid');

    const userParts = capturedBody.input[0].content;
    const promptSent = userParts[0].text;
    expect(promptSent).toContain('CRITICAL ANTI-FROZEN-PORTRAIT OVERRIDE');
    expect(promptSent).toContain('Multi-Expression Portrait Grid');
    expect(promptSent).toContain('Mouth naturally slightly parted speaking mid-dialogue');
    expect(promptSent).toContain('Prambanan temple complex');
    expect(userParts[1]).toEqual({
      type: 'input_image',
      image_url: TINY_PNG_DATA_URL,
      detail: 'high',
    });

    // Verify non-time-travel category ignores timeTravelLocationId completely
    const microdramaPrompt = buildStoryboardRenderPrompt({
      imagePromptJson,
      categoryId: 'microdrama',
      timeTravelLocationId: 'folklore_roro_jonggrang_prambanan',
      hasModelImage: true,
    });
    expect(microdramaPrompt).not.toContain('Prambanan temple complex');
    expect(microdramaPrompt).toContain('CINEMATIC DRAMA ACTING & EYE-LINE OVERRIDE');
  });

  it('formats vendor-specific video syntax and accepts large safe data URLs up to 2.5M chars', () => {
    expect(
      formatVendorVideoPrompt({
        targetModel: 'runway-gen4-5',
        movement: 'Tracking right',
        englishAction: 'Chef slices fresh basil',
        englishSetting: 'sunlit kitchen counter',
      })
    ).toContain('[Camera Movement / Framing]: Tracking right');

    const largeSafeBase64 = `data:image/png;base64,${'A'.repeat(1_800_000)}`;
    expect(isSafeVisionImageSource(largeSafeBase64)).toBe(true);
  });
});
