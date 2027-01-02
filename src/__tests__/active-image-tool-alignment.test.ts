import { describe, expect, it } from 'vitest';
import { NANO_BANANA_TOOLS } from '@/data/nano-banana-tools.mjs';
import { buildNanoBananaPrompt, buildNanoBananaExternalPrompt } from '@/lib/nano-banana/prompt-compiler.mjs';
import { getAiImageToolDisplay, getAiImageToolPreview } from '@/data/ai-image-tools-meta';

const find = (id: string) => {
  const tool = NANO_BANANA_TOOLS.find((item) => item.id === id);
  if (!tool) throw new Error('Tool not found: ' + id);
  return tool;
};

describe('active image tool alignment', () => {
  it('defaults to a nine-panel product storyboard and uses the same illustrated preview', () => {
    const tool = find('product-9-panel-campaign-storyboard');
    const prompt = buildNanoBananaPrompt({ tool, userBrief: 'Black watch' });
    const external = buildNanoBananaExternalPrompt({ tool, userBrief: 'Black watch' });
    expect(prompt).toContain('EXACTLY 9 distinct panels');
    expect(prompt).toContain('Dry products stay dry');
    expect(external).toContain('EXACTLY 9 distinct panels');
    expect(getAiImageToolPreview(tool.id, tool.category).url).toBe('/previews/ai-image-tools/product-storyboard-layout.svg');
    expect(getAiImageToolDisplay(tool, 'id').description).not.toContain('8K');
  });

  it('shows the multi-view layout rather than a single product photo', () => {
    const tool = find('multi-view-product-reference-sheet');
    expect(getAiImageToolPreview(tool.id, tool.category).url).toBe('/previews/ai-image-tools/multi-view-reference-layout.svg');
    expect(getAiImageToolDisplay(tool, 'id').description).toContain('detail teknis ilustratif');
  });

  it('keeps selectable hero modes and does not force liquid effects', () => {
    const tool = find('product-9-panel-campaign-storyboard');
    expect(buildNanoBananaPrompt({ tool, variantId: 'dynamic_splash' })).toContain('Dry products stay dry');
    expect(buildNanoBananaPrompt({ tool, variantId: 'hero_moody_splash' })).toContain('No liquid, steam, foliage');
  });

  it.each([
    ['food-identity-preservation-ad', 'do not replace it with seblak'],
    ['food-photo-to-poster-generator', 'rather than forcing tacos'],
    ['vehicle-reference-social-poster', 'Do not replace it with a BMW'],
    ['9-panel-consistent-photoshoot', 'Do not replace the person with an idol'],
    ['step-by-step-recipe-visual', 'omit unverified numbers'],
  ])('keeps the reference authoritative for %s', (id, rule) => {
    const tool = find(id);
    expect(buildNanoBananaPrompt({ tool }).toLowerCase()).toContain(rule.toLowerCase());
  });
});
