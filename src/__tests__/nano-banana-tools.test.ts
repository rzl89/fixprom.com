// @ts-nocheck
import { describe, expect, it } from 'vitest';
import {
  NANO_BANANA_CATEGORIES,
  NANO_BANANA_CATALOG_STATS,
  NANO_BANANA_LICENSE,
  NANO_BANANA_TOOLS,
} from '../data/nano-banana-tools.mjs';
import { getAiImageToolDisplay } from '../data/ai-image-tools-meta';
import { AI_IMAGE_TOOL_INPUT_ASSIST } from '../data/ai-image-tools-placeholders';
import {
  generateNanoBananaImage,
  getNanoBananaTool,
  NANO_BANANA_CREDIT_COSTS,
  validateNanoBananaInput,
} from '../lib/flowstoryboard/nano-banana-engine.mjs';
import { buildNanoBananaPrompt } from '../lib/nano-banana/prompt-compiler.mjs';
import { calculateActionCredits } from '../stores/subscription-store';

const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';

describe('Nano Banana Prompt Studio — Image-to-Image catalog contracts', () => {
  it('contains 80 unique Image-to-Image templates (75 required photo + 5 optional photo for map/world/UI)', () => {
    expect(NANO_BANANA_TOOLS).toHaveLength(80);
    expect(new Set(NANO_BANANA_TOOLS.map((tool) => tool.id)).size).toBe(80);
    expect(NANO_BANANA_CATALOG_STATS).toMatchObject({
      total: 80,
      imageRequired: 75,
      imageOptional: 5,
      textOnly: 0,
    });
    expect(NANO_BANANA_CATEGORIES).toHaveLength(6);
    expect(NANO_BANANA_TOOLS.every((tool) => tool.inputSlots.length > 0)).toBe(true);
    expect(
      NANO_BANANA_TOOLS.filter((tool) => tool.inputMode === 'image_required').every((tool) =>
        tool.inputSlots.some((slot) => slot.required === true)
      )
    ).toBe(true);
    expect(
      NANO_BANANA_TOOLS.filter((tool) => tool.inputMode === 'image_optional').every((tool) =>
        tool.inputSlots.every((slot) => slot.required === false)
      )
    ).toBe(true);
  });

  it('provides unique tool-specific shadow placeholders and input guides across all 80 tools', () => {
    const placeholdersId = new Set();
    const placeholdersEn = new Set();
    for (const tool of NANO_BANANA_TOOLS) {
      expect(AI_IMAGE_TOOL_INPUT_ASSIST[tool.id]).toBeDefined();
      const displayId = getAiImageToolDisplay(tool, 'id');
      const displayEn = getAiImageToolDisplay(tool, 'en');
      expect(displayId.placeholder.startsWith('Contoh: ')).toBe(true);
      expect(displayEn.placeholder.startsWith('Example: ')).toBe(true);
      expect(displayId.inputGuide.length).toBeGreaterThan(15);
      expect(displayEn.inputGuide.length).toBeGreaterThan(15);
      placeholdersId.add(displayId.placeholder);
      placeholdersEn.add(displayEn.placeholder);
    }
    expect(placeholdersId.size).toBe(80);
    expect(placeholdersEn.size).toBe(80);
  });

  it('retains per-template source attribution and CC BY 4.0 notice', () => {
    expect(NANO_BANANA_LICENSE.url).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(NANO_BANANA_TOOLS.every((tool) => tool.source.url.startsWith('https://'))).toBe(true);
    expect(NANO_BANANA_TOOLS.every((tool) => tool.source.license === 'CC BY 4.0')).toBe(true);
  });

  it('keeps the agreed image-generation credit costs in sync with the shared calculator', () => {
    expect(NANO_BANANA_CREDIT_COSTS).toEqual({ medium: 15, high: 40 });
    expect(calculateActionCredits('nano_banana_medium').totalCost).toBe(15);
    expect(calculateActionCredits('nano_banana_high').totalCost).toBe(40);
  });
});

describe('Nano Banana Prompt Studio — validation and generation', () => {
  it('rejects an image-required tool when the reference image is missing, including converted tools', () => {
    const selfieTool = getNanoBananaTool('cinematic-selfie-identity-lock');
    expect(validateNanoBananaInput({ tool: selfieTool, referenceImages: [] })).toMatchObject({
      ok: false,
      reason: 'MISSING_REFERENCE_IMAGE',
    });

    const convertedTool = getNanoBananaTool('motion-blur-silhouette-photography');
    expect(validateNanoBananaInput({ tool: convertedTool, referenceImages: [] })).toMatchObject({
      ok: false,
      reason: 'MISSING_REFERENCE_IMAGE',
    });
    // Optional description is valid when required image is uploaded
    expect(
      validateNanoBananaInput({
        tool: convertedTool,
        userBrief: '',
        referenceImages: [{ slotId: 'person', dataUrl: SAMPLE_PNG }],
      }).ok
    ).toBe(true);
  });

  it('supports optional-reference tools (map/world/UI) both with and without an uploaded image', async () => {
    const mapTool = getNanoBananaTool('3d-country-travel-guide');
    expect(mapTool.inputMode).toBe('image_optional');

    // Neither photo nor brief -> rejected
    expect(validateNanoBananaInput({ tool: mapTool, userBrief: '', referenceImages: [] })).toMatchObject({
      ok: false,
      reason: 'MISSING_USER_BRIEF',
    });

    // Brief only (no photo) -> action=generate
    const generateCalls = [];
    const mockFetchGenerate = async (url, init) => {
      generateCalls.push({ url, body: JSON.parse(init.body) });
      return new Response(
        JSON.stringify({
          output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const resWithoutPhoto = await generateNanoBananaImage({
      toolId: '3d-country-travel-guide',
      userBrief: 'Negara: INDONESIA (Pulau Bali) dengan Pura Ulun Danu & sawah Ubud.',
      referenceImages: [],
      aspectRatio: '9:16',
      quality: 'medium',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetchGenerate,
    });
    expect(resWithoutPhoto.ok).toBe(true);
    expect(generateCalls[0].body.tools[0].action).toBe('generate');

    // Photo uploaded (even with empty brief) -> action=edit
    const editCalls = [];
    const mockFetchEdit = async (url, init) => {
      editCalls.push({ url, body: JSON.parse(init.body) });
      return new Response(
        JSON.stringify({
          output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const resWithPhoto = await generateNanoBananaImage({
      toolId: '3d-country-travel-guide',
      userBrief: '',
      referenceImages: [{ slotId: 'scene', dataUrl: SAMPLE_PNG }],
      aspectRatio: '4:5',
      quality: 'medium',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetchEdit,
    });
    expect(resWithPhoto.ok).toBe(true);
    expect(editCalls[0].body.tools[0].action).toBe('edit');
  });

  it('builds a combined English prompt with Image-to-Image override, customization, ratio and reference slot map', () => {
    const tool = getNanoBananaTool('pizza-cheese-pull-macro');
    const prompt = buildNanoBananaPrompt({
      tool,
      userBrief: 'Martabak mozzarella lumer di piring kayu hangat.',
      aspectRatio: '4:5',
      referenceImages: [{ slotId: 'food', dataUrl: SAMPLE_PNG }],
    });
    expect(prompt).toContain('Fixprom Universal Image Generation Engine');
    expect(prompt).toContain('CRITICAL IMAGE-TO-IMAGE OVERRIDE');
    expect(prompt).toContain('Food / Dish Reference: an image is attached for this slot');
    expect(prompt).toContain('Martabak mozzarella lumer');
    expect(prompt).toContain('REQUESTED ASPECT RATIO: 4:5');
  });

  it('calls image_generation with action=edit and the required reference for image-to-image templates', async () => {
    const calls = [];
    const mockFetch = async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return new Response(
        JSON.stringify({
          output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const result = await generateNanoBananaImage({
      toolId: 'cinematic-selfie-identity-lock',
      userBrief: 'Preserve the face and use a warm editorial mood.',
      referenceImages: [{ slotId: 'person', dataUrl: SAMPLE_PNG }],
      aspectRatio: '4:5',
      quality: 'high',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].body.tools[0].action).toBe('edit');
    expect(calls[0].body.input[0].content.filter((part) => part.type === 'input_image')).toHaveLength(1);
    expect(result.ok).toBe(true);
    expect(result.creditsCost).toBe(40);
  });
});
