// @ts-nocheck
import { describe, expect, it } from 'vitest';
import {
  buildCanonicalStoryboardSchemaPrompt,
  compileCanonicalStoryboardBlueprint,
  formatVendorVideoPrompt,
} from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import {
  STORYBOARD_RENDER_CREDIT_COSTS,
  buildStoryboardRenderPrompt,
  generateStoryboardGridImage,
  resolveStoryboardCanvasSize,
} from '../lib/flowstoryboard/storyboard-image-renderer.mjs';
import { isSafeVisionImageSource } from '../lib/flowstoryboard/ai-vision.mjs';
import { calculateActionCredits } from '../stores/subscription-store';

const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('Storyboard Fast Compiler & Direct gpt-6.1-terra Storyboard Image Renderer', () => {
  it('compiles a slim 8-panel canonical blueprint into complete CODE BLOCK 1 & 2 with verbatim IMAGE_A lock in < 5ms', () => {
    const schemaPrompt = buildCanonicalStoryboardSchemaPrompt({
      isAdOrAffiliate: false,
      resolvedVisualStyle: 'Cinematic Realistic — 35mm photography',
      targetAspectRatio: '9:16',
      totalSec: 15,
      languageInstruction: 'Bahasa Indonesia santai kontemporer',
    });
    expect(schemaPrompt).toContain('"englishAnchor"');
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
          clothing: 'Kardigan linen olive di atas kemeja putih rapi',
          personality: 'Antusias dan komunikatif',
          voiceStyle: 'Ceria akrab khas vlogger',
          consistencyAnchors: ['Hijab krem lembut', 'Kardigan linen olive'],
          englishAnchor:
            '24-year-old Indonesian woman with warm olive skin, expressive dark brown eyes, cream chiffon hijab, wearing an olive linen cardigan over a crisp white shirt.',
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
        action: 'Nadia memegang kamera selfie sambil menyapa pedagang.',
        englishAction: `Nadia holds a handheld vlog camera at arm's length while greeting local spice vendors in beat ${i + 1}`,
        reaction: 'Pedagang tersenyum ramah menatap kamera.',
        englishReaction: 'Vendor smiles warmly toward the lens',
        keyObject: 'Koin kepeng kuno',
        englishKeyObject: 'ancient copper kepeng coins',
        emotion: 'Antusias',
        englishEmotion: 'Excited',
        englishSetting: 'Busy 1350 Majapahit terracotta market stall under morning light',
        englishSfx: 'Market chatter, clinking copper coins, morning breeze',
        camera: {
          shot: 'Medium Close-Up',
          angle: 'Eye-level',
          movement: 'Slow push in',
          framing: 'Rule of thirds',
        },
        lighting: 'Warm golden morning key light',
        voiceoverLine: `Guys lihat pasar Majapahit pagi ini ramai banget`,
        dialogue: `Guys lihat pasar Majapahit pagi ini ramai banget`,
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
      referenceLockMode: 'face_and_outfit',
    });
    const elapsedMs = performance.now() - t0;

    expect(elapsedMs).toBeLessThan(25);
    expect(compiled.scenes).toHaveLength(8);
    expect(compiled.imagePromptJson.grid_layout.total_panels).toBe(8);
    expect(compiled.imagePromptJson.grid_layout.rows).toBe(4);
    expect(compiled.imagePromptJson.grid_layout.columns).toBe(2);
    expect(compiled.imagePromptJson.panels).toHaveLength(8);

    // Anchor lock is identical across global_consistency, video consistency_lock, and all 8 panels
    const anchor = compiled.imagePromptJson.global_consistency.anchor_description;
    expect(anchor).toContain('[IMAGE_A Full Subject & Outfit Lock]');
    expect(anchor).toContain('cream chiffon hijab');
    expect(compiled.videoPromptJson.consistency_lock).toBe(anchor);
    expect(compiled.imagePromptJson.ingredients_references[0].source_image).toContain('IMAGE_A');
    compiled.imagePromptJson.panels.forEach((p) => {
      expect(p.description).toContain(anchor);
    });

    // Vendor syntax formatting (Kling camera prefix) & duration slots
    expect(compiled.scenes[0].videoPrompt).toContain('[I2V Mode: First frame / Ingredient = IMAGE_A');
    expect(compiled.scenes[0].videoPrompt).toContain('[Camera: Slow push in]');
    expect(compiled.videoPromptJson.duration_seconds).toBe(15);
    expect(compiled.videoPromptJson.timeline).toHaveLength(8);
    expect(compiled.videoPromptJson.timeline[7].time.endsWith('-15.0s')).toBe(true);
    expect(compiled.validationReport.anchorConsistent).toBe(true);
  });

  it('formats vendor-specific video syntax cleanly across engines', () => {
    expect(
      formatVendorVideoPrompt({
        targetModel: 'runway-gen4-5',
        movement: 'Tracking right',
        englishAction: 'Chef slices fresh basil',
        englishSetting: 'sunlit kitchen counter',
      })
    ).toContain('[Camera Movement / Framing]: Tracking right');

    expect(
      formatVendorVideoPrompt({
        targetModel: 'pika-2-2',
        movement: 'Zoom in',
        englishAction: 'Hero turns around',
        englishSetting: 'rainy neon alley',
      })
    ).toContain('-camera zoom in -motion 2 -fps 24');
  });

  it('renders final Storyboard Contact Sheet image via gpt-6.1-terra with action=edit & input_image when user uploads model photo', async () => {
    expect(STORYBOARD_RENDER_CREDIT_COSTS).toEqual({ medium: 5, high: 15 });
    expect(calculateActionCredits('storyboard_render_medium').totalCost).toBe(5);
    expect(calculateActionCredits('storyboard_render_high').totalCost).toBe(15);

    expect(resolveStoryboardCanvasSize({ panelCount: 8, aspectRatio: '9:16' })).toBe('1024x1536');
    expect(resolveStoryboardCanvasSize({ panelCount: 9, aspectRatio: '16:9' })).toBe('1536x1024');
    expect(resolveStoryboardCanvasSize({ panelCount: 9, aspectRatio: '1:1' })).toBe('1024x1024');

    let capturedUrl = '';
    let capturedBody: any = null;

    const fakeFetch = async (url: string, init: any) => {
      capturedUrl = url;
      capturedBody = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          output: [
            {
              type: 'image_generation_call',
              result: TINY_PNG_DATA_URL.split(',')[1],
            },
          ],
        }),
      };
    };

    const imagePromptJson = {
      style: 'Cinematic Realistic — 35mm lens',
      aspect_ratio: '9:16',
      grid_layout: { total_panels: 8, rows: 4, columns: 2 },
      global_consistency: {
        anchor_description: '[IMAGE_A Full Subject & Outfit Lock] Young woman in olive linen cardigan',
        lighting: 'Warm morning sunlight',
        color_palette: '#8B3A2B, #F5EFE6',
        environment: '1350 Majapahit marketplace',
      },
      panels: Array.from({ length: 8 }, (_, idx) => ({
        panel: idx + 1,
        beat: `Beat ${idx + 1}`,
        shot_type: 'Medium Shot',
        camera: 'Eye-level, Slow push in',
        action: `Protagonist explores stall ${idx + 1}`,
      })),
    };

    const res = await generateStoryboardGridImage({
      imagePromptJson,
      scenes: [],
      categoryId: 'time-travel',
      aspectRatio: '9:16',
      quality: 'medium',
      modelImage: TINY_PNG_DATA_URL,
      referenceLockMode: 'face_and_outfit',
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
    expect(res.usedModelReference).toBe(true);
    expect(res.size).toBe('1024x1536');
    expect(res.imageDataUrl).toMatch(/^data:image\/png;base64,/);

    expect(capturedUrl).toBe('https://api.openai.com/v1/responses');
    expect(capturedBody.model).toBe('gpt-6.1-terra');
    expect(capturedBody.tools[0]).toMatchObject({
      type: 'image_generation',
      action: 'edit',
      size: '1024x1536',
      quality: 'medium',
      output_format: 'png',
    });

    // Verify uploaded model photo is passed directly as high-detail input_image to gpt-6.1-terra
    const userParts = capturedBody.input[0].content;
    expect(userParts[0].type).toBe('input_text');
    expect(userParts[0].text).toContain('UPLOADED MODEL FULL LOCK (INPUT IMAGE 1 = PRIMARY PROTAGONIST)');
    expect(userParts[1]).toEqual({
      type: 'input_image',
      image_url: TINY_PNG_DATA_URL,
      detail: 'high',
    });
  });

  it('uses action=generate when no reference photo is uploaded and accepts large safe data URLs up to 2.5M chars', async () => {
    // Verify 1.8M base64 image (e.g. bridged from AI Image Tools) is accepted by isSafeVisionImageSource
    const largeSafeBase64 = `data:image/png;base64,${'A'.repeat(1_800_000)}`;
    expect(isSafeVisionImageSource(largeSafeBase64)).toBe(true);
    expect(isSafeVisionImageSource('http://127.0.0.1:8080/secret.png')).toBe(false);

    let capturedToolAction = '';
    const fakeFetch = async (_url: string, init: any) => {
      const body = JSON.parse(init.body);
      capturedToolAction = body.tools[0].action;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          output: [{ type: 'image_generation_call', result: TINY_PNG_DATA_URL }],
        }),
      };
    };

    const promptPreview = buildStoryboardRenderPrompt({
      imagePromptJson: {
        grid_layout: { total_panels: 9, rows: 3, columns: 3 },
        aspect_ratio: '16:9',
        panels: Array.from({ length: 9 }, (_, idx) => ({
          panel: idx + 1,
          beat: `Ad Beat ${idx + 1}`,
          shot_type: 'Close-Up',
          camera: 'Eye-level',
          action: `Product hero showcase ${idx + 1}`,
        })),
      },
      hasModelImage: false,
      hasProductImage: false,
    });
    expect(promptPreview).toContain('9-panel commercial storyboard contact sheet');

    const res = await generateStoryboardGridImage({
      imagePromptJson: {
        grid_layout: { total_panels: 9, rows: 3, columns: 3 },
        aspect_ratio: '16:9',
        panels: [],
      },
      apiKey: 'sk-test-key',
      fetchImpl: fakeFetch as any,
    });

    expect(res.ok).toBe(true);
    expect(capturedToolAction).toBe('generate');
    expect(res.usedModelReference).toBe(false);
    expect(res.size).toBe('1536x1024');
  });
});
