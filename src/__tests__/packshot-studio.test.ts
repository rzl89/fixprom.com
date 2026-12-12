// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  PACKSHOT_CREDIT_COSTS,
  PACKSHOT_PRESETS,
  PACKSHOT_MATERIALS,
  resolvePackshotOutputSize,
  buildPackshotPrompt,
  buildPackshotTwoStagePrompts,
  buildPackshotQaPrompt,
  evaluatePackshotQaResult,
  generatePackshotImage,
  inspectPackshotWithVisionQa,
} from '../lib/flowstoryboard/packshot-studio.mjs';
import { calculateActionCredits } from '../stores/subscription-store';

const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';

describe('Product Packshot Studio v3 (packshot-studio.mjs)', () => {
  it('defines exact credit costs matching calculateActionCredits and exposes 6 presets & 10 materials', () => {
    expect(PACKSHOT_CREDIT_COSTS).toEqual({ medium: 15, high: 40, qa: 4 });
    expect(calculateActionCredits('packshot_medium').totalCost).toBe(15);
    expect(calculateActionCredits('packshot_high').totalCost).toBe(40);
    expect(calculateActionCredits('packshot_qa').totalCost).toBe(4);

    expect(Object.keys(PACKSHOT_PRESETS)).toEqual([
      'marketplace_white',
      'hero_banner',
      'lifestyle',
      'luxury_dark',
      'flatlay',
      'detail_macro',
    ]);
    for (const [id, preset] of Object.entries(PACKSHOT_PRESETS)) {
      expect(preset.previewImage).toContain(`/previews/packshot/${id}.jpg`);
    }
    expect(Object.keys(PACKSHOT_MATERIALS)).toHaveLength(10);
  });

  it('maps aspect ratios to valid OpenAI image_generation sizes', () => {
    expect(resolvePackshotOutputSize('1:1')).toBe('1024x1024');
    expect(resolvePackshotOutputSize('16:9')).toBe('1536x1024');
    expect(resolvePackshotOutputSize('4:5')).toBe('1024x1536');
  });

  it('switches single vs multi-view reference policies and applies style profile & fix_hint', () => {
    const singlePrompt = buildPackshotPrompt({
      productName: 'Botol Serum Vitamin C',
      productCategory: 'Skincare',
      materialId: 'glass',
      presetId: 'marketplace_white',
      referenceViews: ['front'],
      brandColorsHex: '#F59E0B, #FFFFFF',
      regulatoryMarks: 'BPOM, Halal',
    });

    expect(singlePrompt).toContain('PRODUCT PACKSHOT STUDIO — v3');
    expect(singlePrompt).toContain('single authoritative source');
    expect(singlePrompt).toContain('Keep the viewing angle within 15°');
    expect(singlePrompt).toContain('BPOM, Halal');
    expect(singlePrompt).toContain('Diffused backlight with dark edge definition');

    const multiPrompt = buildPackshotPrompt({
      productName: 'Botol Serum Vitamin C',
      productCategory: 'Skincare',
      materialId: 'transparent_liquid',
      presetId: 'luxury_dark',
      referenceViews: ['front', 'left', 'back'],
      styleProfile: {
        id: 'brand-a',
        name: 'Brand Katalog A',
        camera_angle: 'eye-level 0°',
        key_direction: 'front-left 45°',
        fill_ratio: '2:1',
        color_temperature: '5600K',
        background: 'deep charcoal gradient',
        shadow: 'subtle reflection',
        lens: '90mm',
      },
      fixHint: 'logo shifted 10% right, restore centered logo position',
    });

    expect(multiPrompt).toContain('different views of the same product (front, left, back)');
    expect(multiPrompt).toContain('Reconstruct each visible side strictly from the matching reference view');
    expect(multiPrompt).toContain('SERIES CONSISTENCY: follow this style profile (Brand Katalog A)');
    expect(multiPrompt).toContain('CORRECTION FROM PREVIOUS ATTEMPT: logo shifted 10% right, restore centered logo position');
    expect(multiPrompt).toContain('NEGATIVE PROMPT: altered logo');

    const twoStage = buildPackshotTwoStagePrompts({
      presetId: 'hero_banner',
      materialId: 'brushed_metal',
    });
    expect(twoStage.stage1Cutout).toContain('transparent PNG');
    expect(twoStage.stage2ScenePlate).toContain('Empty studio scene');
    expect(twoStage.stage4Harmonize).toContain('contact shadow');
  });

  it('evaluates Vision QA pass/fail strictly against minimums & boolean constraints', () => {
    const passing = evaluatePackshotQaResult({
      scores: {
        shape_silhouette: 9,
        proportions: 9,
        color_accuracy: 8,
        logo_integrity: 9,
        text_fidelity: 9,
        regulatory_marks: 10,
        spec_compliance: 8,
      },
      single_product_only: true,
      no_extra_text_or_watermark: true,
      detected_hex: ['#F59E0B'],
      issues: [],
      fix_hint: '',
    });
    expect(passing.passed).toBe(true);
    expect(passing.failedCriteria).toHaveLength(0);

    const failing = evaluatePackshotQaResult({
      scores: {
        shape_silhouette: 9,
        proportions: 9,
        color_accuracy: 8,
        logo_integrity: 7,
        text_fidelity: 8,
        regulatory_marks: 9,
        spec_compliance: 8,
      },
      single_product_only: true,
      no_extra_text_or_watermark: false,
      issues: ['Watermark artifact in corner', 'Logo slightly warped'],
      fix_hint: 'Remove bottom-right mark and lock centered logo geometry.',
    });
    expect(failing.passed).toBe(false);
    expect(failing.failedCriteria.map((c) => c.key)).toEqual([
      'logo_integrity',
      'text_fidelity',
      'no_extra_text_or_watermark',
    ]);
  });

  it('calls OpenAI /v1/responses with gpt-6.1-terra for Single-Pass packshot generation without fallback', async () => {
    const seen = [];
    const mockFetch = async (url, init) => {
      const body = JSON.parse(init.body);
      seen.push({ url, body });
      return new Response(
        JSON.stringify({
          output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const res = await generatePackshotImage({
      referenceImages: [
        { dataUrl: SAMPLE_PNG, view: 'front' },
        { dataUrl: SAMPLE_PNG, view: 'back' },
      ],
      productName: 'Aura Serum 30ml',
      productCategory: 'Skincare',
      materialId: 'glass',
      presetId: 'hero_banner',
      quality: 'high',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(seen).toHaveLength(1);
    expect(seen[0].url).toBe('https://api.openai.com/v1/responses');
    expect(seen[0].body.model).toBe('gpt-6.1-terra');
    expect(seen[0].body.reasoning).toEqual({ effort: 'none' });
    expect(seen[0].body.temperature).toBe(0.15);
    expect(seen[0].body.tool_choice).toEqual({ type: 'image_generation' });
    expect(seen[0].body.tools[0]).toEqual({
      type: 'image_generation',
      model: 'gpt-6.1-terra',
      action: 'edit',
      size: '1536x1024',
      quality: 'high',
      output_format: 'png',
    });
    expect(seen[0].body.input[0].content.filter((c) => c.type === 'input_image')).toHaveLength(2);
    expect(res.ok).toBe(true);
    expect(res.size).toBe('1536x1024');
    expect(res.creditsCost).toBe(40);
    expect(res.imageDataUrl).toBe('data:image/png;base64,cGFja3Nob3RfcG5n');
  });

  it('runs Vision QA Inspector via gpt-6.1-terra /v1/responses with json_object output', async () => {
    const calls = [];
    const mockFetch = async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return new Response(
        JSON.stringify({
          output_text: JSON.stringify({
            scores: {
              shape_silhouette: 9,
              proportions: 9,
              color_accuracy: 9,
              logo_integrity: 10,
              text_fidelity: 9,
              regulatory_marks: 10,
              spec_compliance: 9,
            },
            single_product_only: true,
            no_extra_text_or_watermark: true,
            detected_hex: ['#1E3A8A'],
            issues: [],
            fix_hint: '',
          }),
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const qaPrompt = buildPackshotQaPrompt({
      presetId: 'marketplace_white',
      referenceViews: ['front'],
      brandColorsHex: '#1E3A8A',
    });
    expect(qaPrompt).toContain('strict product-photo QA inspector');

    const res = await inspectPackshotWithVisionQa({
      referenceImages: [{ dataUrl: SAMPLE_PNG, view: 'front' }],
      packshotImage: SAMPLE_PNG,
      presetId: 'marketplace_white',
      brandColorsHex: '#1E3A8A',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://api.openai.com/v1/responses');
    expect(calls[0].body.model).toBe('gpt-6.1-terra');
    expect(calls[0].body.reasoning).toEqual({ effort: 'none' });
    expect(calls[0].body.text).toEqual({ format: { type: 'json_object' } });
    // 1 reference + 1 generated packshot = 2 input_images
    expect(calls[0].body.input[0].content.filter((c) => c.type === 'input_image')).toHaveLength(2);
    expect(res.ok).toBe(true);
    expect(res.creditsCost).toBe(4);
    expect(res.evaluation.passed).toBe(true);
    expect(res.evaluation.overallScore).toBeGreaterThanOrEqual(9);
  });
});
