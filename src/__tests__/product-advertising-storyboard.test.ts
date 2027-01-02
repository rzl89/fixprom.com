import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { NANO_BANANA_TOOLS } from '@/data/nano-banana-tools.mjs';
import { getAiImageToolDisplay } from '@/data/ai-image-tools-meta';
import { getCategoryToolRecommendations } from '@/lib/category-tool-recommendations';
import { buildNanoBananaPrompt } from '@/lib/nano-banana/prompt-compiler.mjs';
import { validateNanoBananaInput } from '@/lib/flowstoryboard/nano-banana-engine.mjs';

describe('Product Advertising Storyboard (8K Master Engine) & Tool-Category Sync', () => {
  it('configures Product Advertising Storyboard with strictly 1 required product upload slot and zero second slot', () => {
    const tool = (NANO_BANANA_TOOLS as Array<any>).find(
      (t) => t.id === 'product-9-panel-campaign-storyboard'
    );
    expect(tool).toBeDefined();
    expect(tool.title).toBe('Product Advertising Storyboard');
    expect(tool.inputMode).toBe('image_required');
    expect(tool.inputSlots).toHaveLength(1);
    expect(tool.inputSlots[0].id).toBe('product');
    expect(tool.inputSlots[0].required).toBe(true);
    expect(tool.inputSlots[0].maxFiles).toBe(1);
    expect(tool.output.aspectRatios).toContain('3:4');

    const displayId = getAiImageToolDisplay(tool, 'id');
    expect(displayId.title).toBe('Product Advertising Storyboard');

    expect(tool.defaultVariantId).toBe('storyboard_sequence');
    expect(tool.variants.map((v: any) => v.id)).toEqual([
      'dynamic_splash',
      'hero_moody_splash',
      'storyboard_sequence',
    ]);
  });

  it('rejects missing product or unexpected second image slot and injects single-product 8K master prompt rules', () => {
    const tool = (NANO_BANANA_TOOLS as Array<any>).find(
      (t) => t.id === 'product-9-panel-campaign-storyboard'
    );
    const missing = validateNanoBananaInput({ tool, referenceImages: [] });
    expect(missing.ok).toBe(false);

    const dummyPng = 'data:image/png;base64,' + 'A'.repeat(64);
    const duplicate = validateNanoBananaInput({
      tool,
      referenceImages: [
        { slotId: 'product', dataUrl: dummyPng },
        { slotId: 'product_2', dataUrl: dummyPng },
      ],
    });
    expect(duplicate.ok).toBe(false);

    const prompt = buildNanoBananaPrompt({
      tool,
      variantId: 'hero_moody_splash',
      aspectRatio: '3:4',
      userBrief: 'Botol serum vitamin C kaca oranye',
      referenceImages: [{ slotId: 'product', dataUrl: dummyPng }],
    });

    expect(prompt).toContain('No liquid, steam, foliage or extra props by default');
    expect(prompt).toContain('STRICT SINGLE-PRODUCT LOCK');
    expect(prompt).toContain('REQUESTED ASPECT RATIO: 3:4');
    expect(prompt).toContain('Preserve shape, materials, colors and original label');
  });

  it('maps ALL 73 AI Image Tools cleanly to valid primary & related content categories', () => {
    const validCatIds = new Set(CONTENT_CATEGORIES.map((c) => c.id));
    for (const tool of NANO_BANANA_TOOLS as Array<any>) {
      expect(validCatIds.has(tool.primaryContentCategory)).toBe(true);
      expect(Array.isArray(tool.relatedContentCategories)).toBe(true);
      expect(tool.relatedContentCategories.length).toBeGreaterThan(0);
      for (const rel of tool.relatedContentCategories) {
        expect(validCatIds.has(rel)).toBe(true);
      }
    }
  });

  it('recommends Product Advertising Storyboard as a reference-ready product tool in Cerita Produk & Iklan AI and Affiliate', () => {
    const productStoryBundle = getCategoryToolRecommendations('product-story', 'id');
    const affiliateBundle = getCategoryToolRecommendations('affiliate-marketing', 'id');

    const psTool = productStoryBundle.tools.find(
      (t) => t.toolId === 'product-9-panel-campaign-storyboard'
    );
    const affTool = affiliateBundle.tools.find(
      (t) => t.toolId === 'product-9-panel-campaign-storyboard'
    );

    expect(psTool).toBeDefined();
    expect(psTool?.targetSlot).toBe('product');
    expect(psTool?.title).toBe('Product Advertising Storyboard');
    expect(affTool).toBeDefined();
    expect(affTool?.targetSlot).toBe('product');
  });
});
