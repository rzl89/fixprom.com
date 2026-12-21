import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine/categories';
import { VISUAL_STYLES, getStyleNegativePrompt } from '@/lib/visual-styles-catalog';
import { recommendVisualStyle } from '@/lib/visual-style-recommender';

describe('Visual Style Recommender & 27-Style Registry (Short Drama Studio edition)', () => {
  const validStyleIds = new Set(VISUAL_STYLES.map((s) => s.id));

  it('provides 27 visual styles with verified preview files on disk and non-empty negative prompts', () => {
    expect(VISUAL_STYLES.length).toBe(27);
    expect(VISUAL_STYLES.some((s) => s.id === 'microdrama_vertical')).toBe(true);
    for (const style of VISUAL_STYLES) {
      const diskPath = path.resolve(process.cwd(), 'public', style.sampleImageUrl.replace(/^\//, ''));
      expect(fs.existsSync(diskPath), `Missing preview file for ${style.id}: ${diskPath}`).toBe(true);
      const neg = getStyleNegativePrompt(style.id);
      expect(neg.length).toBeGreaterThan(15);
      expect(neg).not.toBe('style drift, inconsistent rendering, low quality, blurry panels, deformed anatomy');
    }
  });

  it('maps every official category to a valid primary style and 2 distinct curated alternatives', () => {
    expect(CONTENT_CATEGORIES.length).toBe(24);
    for (const cat of CONTENT_CATEGORIES) {
      const rec = recommendVisualStyle({ categoryId: cat.id });
      expect(validStyleIds.has(rec.styleId)).toBe(true);
      expect(rec.alternatives.length).toBe(2);
      expect(rec.alternatives).not.toContain(rec.styleId);
      for (const alt of rec.alternatives) {
        expect(validStyleIds.has(alt)).toBe(true);
      }
      expect(rec.reasonId.length).toBeGreaterThan(10);
    }

    // Verify all legacy mismatches are eliminated
    expect(recommendVisualStyle({ categoryId: 'howto-gardening' }).styleId).toBe('documentary_realism');
    expect(recommendVisualStyle({ categoryId: 'howto-diy' }).styleId).toBe('documentary_realism');
    expect(recommendVisualStyle({ categoryId: 'howto-diy' }).styleId).toBe('documentary_realism');
    expect(recommendVisualStyle({ categoryId: 'howto-science' }).styleId).toBe('macro_asmr_culinary');
    expect(recommendVisualStyle({ categoryId: 'food-imagination' }).styleId).toBe('macro_asmr_culinary');
    expect(recommendVisualStyle({ categoryId: 'howto-productivity' }).styleId).toBe('quiet_luxury_editorial');
    expect(recommendVisualStyle({ categoryId: 'time-travel' }).styleId).toBe('imax_epic_historical');
  });

  it('prioritizes subcategory overrides when relevant', () => {
    const rec = recommendVisualStyle({
      categoryId: 'time-travel',
      subcategoryId: 'time-travel-nostalgia',
    });
    expect(rec.styleId).toBe('y2k_minidv');
    expect(rec.source).toBe('subcategory');
    expect(rec.alternatives.length).toBe(2);
  });

  it('detects free-text topics and recommends matching December 2026 styles', () => {
    expect(
      recommendVisualStyle({ categoryId: 'product-story', topic: 'review skincare serum ugc tiktok shop' }).styleId
    ).toBe('quiet_luxury_editorial');

    // Microdrama always recommends its dedicated Short Drama Studio style; older styles stay selectable.
    const microNoir = recommendVisualStyle({ categoryId: 'microdrama', topic: 'kasus misteri detektif malam hari' });
    expect(microNoir.styleId).toBe('microdrama_vertical');
    expect(microNoir.alternatives).toContain('cinematic_realistic');
    expect(microNoir.alternatives).toContain('korean_webtoon');

    const microRomance = recommendVisualStyle({ categoryId: 'microdrama', topic: 'romansa kantor bergaya webtoon drakor' });
    expect(microRomance.styleId).toBe('microdrama_vertical');
    // The previous styles are still present in the registry and remain manually selectable.
    expect(validStyleIds.has('dark_noir_mystery')).toBe(true);
    expect(validStyleIds.has('korean_webtoon')).toBe(true);

    expect(
      recommendVisualStyle({ categoryId: 'educational-facts', topic: 'infografis data keuangan dan saham' }).styleId
    ).toBe('motion_explainer');
  });
});
