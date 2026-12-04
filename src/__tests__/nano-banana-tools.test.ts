// @ts-nocheck
import { describe, expect, it } from 'vitest';
import {
  NANO_BANANA_CATEGORIES,
  NANO_BANANA_CATALOG_STATS,
  NANO_BANANA_LICENSE,
  NANO_BANANA_TOOLS,
} from '../data/nano-banana-tools.mjs';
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

describe('Nano Banana Prompt Studio — catalog contracts', () => {
  it('contains exactly 80 unique templates with 30 image-required and 50 text-only tools', () => {
    expect(NANO_BANANA_TOOLS).toHaveLength(80);
    expect(new Set(NANO_BANANA_TOOLS.map((tool) => tool.id)).size).toBe(80);
    expect(NANO_BANANA_CATALOG_STATS).toMatchObject({
      total: 80,
      imageRequired: 30,
      textOnly: 50,
    });
    expect(NANO_BANANA_CATEGORIES).toHaveLength(6);
    expect(NANO_BANANA_TOOLS.filter((tool) => tool.inputMode === 'image_required').every((tool) => tool.inputSlots.length > 0)).toBe(true);
    expect(NANO_BANANA_TOOLS.filter((tool) => tool.inputMode === 'text_only').every((tool) => tool.inputSlots.length === 0)).toBe(true);
  });

  it('retains per-template source attribution and CC BY 4.0 notice', () => {
    expect(NANO_BANANA_LICENSE.url).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(NANO_BANANA_TOOLS.every((tool) => tool.source.url.startsWith('https://'))).toBe(true);
    expect(NANO_BANANA_TOOLS.every((tool) => tool.source.license === 'CC BY 4.0')).toBe(true);
  });

  it('keeps the agreed image-generation credit costs in sync with the shared calculator', () => {
    expect(NANO_BANANA_CREDIT_COSTS).toEqual({ medium: 12, high: 32 });
    expect(calculateActionCredits('nano_banana_medium').totalCost).toBe(12);
    expect(calculateActionCredits('nano_banana_high').totalCost).toBe(32);
  });
});

describe('Nano Banana Prompt Studio — validation and generation', () => {
  it('rejects an image-required tool when the reference image is missing', () => {
    const tool = getNanoBananaTool('cinematic-selfie-identity-lock');
    const result = validateNanoBananaInput({ tool, referenceImages: [] });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('MISSING_REFERENCE_IMAGE');
  });

  it('rejects reference images for text-only tools', () => {
    const tool = getNanoBananaTool('motion-blur-silhouette-photography');
    const result = validateNanoBananaInput({
      tool,
      userBrief: 'A red silhouette in a cinematic night street.',
      referenceImages: [{ slotId: 'person', dataUrl: SAMPLE_PNG }],
    });
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('UNEXPECTED_REFERENCE_IMAGES');
  });

  it('builds a combined English prompt with source template, customization, ratio and reference slot map', () => {
    const tool = getNanoBananaTool('product-identity-protection-ad');
    const prompt = buildNanoBananaPrompt({
      tool,
      userBrief: 'A premium vitamin C serum campaign, warm amber palette.',
      aspectRatio: '4:5',
      referenceImages: [{ slotId: 'product', dataUrl: SAMPLE_PNG }],
    });
    expect(prompt).toContain('Fixprom Universal Image Generation Engine');
    expect(prompt).toContain(tool.promptTemplate.slice(0, 50));
    expect(prompt).toContain('premium vitamin C serum campaign');
    expect(prompt).toContain('REQUESTED ASPECT RATIO: 4:5');
    expect(prompt).toContain('Product Reference: an image is attached for this slot');
  });

  it('calls image_generation with action=generate for text-only templates', async () => {
    const calls = [];
    const mockFetch = async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({
        output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };

    const result = await generateNanoBananaImage({
      toolId: 'motion-blur-silhouette-photography',
      userBrief: 'A red silhouette, slow shutter, cinematic haze.',
      aspectRatio: '9:16',
      quality: 'medium',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].body.tools[0].action).toBe('generate');
    expect(calls[0].body.input[0].content.filter((part) => part.type === 'input_image')).toHaveLength(0);
    expect(result.ok).toBe(true);
    expect(result.creditsCost).toBe(12);
    expect(result.aspectRatio).toBe('9:16');
  });

  it('calls image_generation with action=edit and the required reference for image-to-image templates', async () => {
    const calls = [];
    const mockFetch = async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({
        output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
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
    expect(result.creditsCost).toBe(32);
  });
});
