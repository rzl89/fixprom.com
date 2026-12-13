import { describe, expect, it } from 'vitest';
import {
  buildProductAdStoryboardPlanInstructions,
  buildProductAdStoryboardImagePrompt,
  createProductAdStoryboardPlan,
  PRODUCT_AD_STORYBOARD_CREDIT_COST,
  PRODUCT_AD_STORYBOARD_PANEL_COUNT,
  PRODUCT_AD_STORYBOARD_STYLE_PRESETS,
  resolveProductAdStoryboardStylePreset,
} from '../lib/flowstoryboard/product-ad-storyboard.mjs';

const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';

const samplePlan = {
  storyboard_title: 'Two Product Campaign',
  concept_summary: 'A paired beverage campaign.',
  panels: Array.from({ length: 6 }, (_, index) => ({
    panel_number: index + 1,
    title: 'Panel ' + (index + 1),
    visual_direction: 'A premium product photograph with accurate package details, shot ' + (index + 1),
    video_prompt: 'Animate only the cropped full-screen panel ' + (index + 1) + '; do not show the storyboard grid.',
    voiceover_line: 'Narasi panel ' + (index + 1),
    sound_design: 'Soft liquid and cinematic sound design',
  })),
};

describe('Product Advertising Storyboard engine', () => {
  it('uses the existing medium storyboard image cost and fixes the output at six panels', () => {
    expect(PRODUCT_AD_STORYBOARD_CREDIT_COST).toBe(15);
    expect(PRODUCT_AD_STORYBOARD_PANEL_COUNT).toBe(6);
  });

  it('builds one universal prompt preset for generic Product A and Product B references', () => {
    const prompt = buildProductAdStoryboardPlanInstructions('9:16', 'fresh-lifestyle');
    expect(prompt).toContain('ONE universal product-advertising prompt preset');
    expect(prompt).toContain('INPUT IMAGE 1 is PRODUCT A');
    expect(prompt).toContain('INPUT IMAGE 2 is PRODUCT B');
    expect(prompt).toContain('Fresh Lifestyle');
    expect(prompt).not.toContain('protein milk');
    expect(prompt).not.toContain('iced coffee');
    expect(prompt).toContain('Never merge the two products');
    expect(prompt).toContain('Do not invent product benefits');
    expect(prompt).toContain('Overall sheet aspect ratio: 9:16');
    expect(prompt.match(/"panel_number": [1-6]/g)).toHaveLength(6);
    expect(prompt).toContain('The script is text for external TTS');
  });

  it('builds one six-cell storyboard image prompt with a selected universal visual style', () => {
    const prompt = buildProductAdStoryboardImagePrompt(samplePlan, '16:9', 'minimalist-studio');
    expect(prompt).toContain('exact overall aspect ratio 16:9');
    expect(prompt).toContain('exactly 2 columns × 3 rows = 6');
    expect(prompt).toContain('REFERENCE IMAGE 1');
    expect(prompt).toContain('REFERENCE IMAGE 2');
    expect(prompt).toContain('PRODUCT A only');
    expect(prompt).toContain('PRODUCT B only');
    expect(prompt).toContain('Minimalist Studio');
    expect(prompt).toContain('any real product category');
    expect(prompt).not.toContain('blueberry');
    expect(prompt).not.toContain('iced coffee');
    expect(prompt).toContain('no product may cross a divider');
    expect(prompt).toContain('captions, badges, watermarks');
  });

  it('exposes one universal prompt preset with selectable visual styles and safe fallback', () => {
    expect(PRODUCT_AD_STORYBOARD_STYLE_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(PRODUCT_AD_STORYBOARD_STYLE_PRESETS.map((style) => style.id)).toContain('premium-commercial');
    expect(PRODUCT_AD_STORYBOARD_STYLE_PRESETS.map((style) => style.id)).toContain('minimalist-studio');
    expect(resolveProductAdStoryboardStylePreset('luxury-dark').label).toBe('Luxury Dark');
    expect(resolveProductAdStoryboardStylePreset('unknown-style').id).toBe('premium-commercial');
  });

  it('rejects missing or invalid product photos before calling any AI provider', async () => {
    const missing = await createProductAdStoryboardPlan({
      productAImage: SAMPLE_PNG,
      productBImage: '',
      apiKey: 'sk-test-key',
      fetchImpl: async () => {
        throw new Error('Provider must not be called for an invalid reference.');
      },
    });
    expect(missing).toMatchObject({
      ok: false,
      status: 400,
      reason: 'INVALID_PRODUCT_REFERENCE',
    });

    const invalid = await createProductAdStoryboardPlan({
      productAImage: 'not-an-image',
      productBImage: SAMPLE_PNG,
      apiKey: 'sk-test-key',
      fetchImpl: async () => {
        throw new Error('Provider must not be called for an invalid reference.');
      },
    });
    expect(invalid).toMatchObject({
      ok: false,
      status: 400,
      reason: 'INVALID_PRODUCT_REFERENCE',
    });
  });
});
