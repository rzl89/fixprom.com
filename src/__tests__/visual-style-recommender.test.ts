import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine/categories';
import { VISUAL_STYLES, getStyleNegativePrompt } from '@/lib/visual-styles-catalog';
import { recommendVisualStyle } from '@/lib/visual-style-recommender';

describe('Visual Style Recommender & 26-Style Registry (December 2026)', () => {
  const validStyleIds = new Set(VISUAL_STYLES.map((s) => s.id));

  it('provides 26 visual styles with verified preview files on disk and non-empty negative prompts', () => {
    expect(VISUAL_STYLES.length).toBe(26);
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
    ).toBe('ugc_handheld');

    expect(
      recommendVisualStyle({ categoryId: 'microdrama', topic: 'kasus misteri detektif malam hari' }).styleId
    ).toBe('dark_noir_mystery');

    expect(
      recommendVisualStyle({ categoryId: 'microdrama', topic: 'romansa kantor bergaya webtoon drakor' }).styleId
    ).toBe('korean_webtoon');

    expect(
      recommendVisualStyle({ categoryId: 'educational-facts', topic: 'infografis data keuangan dan saham' }).styleId
    ).toBe('motion_explainer');
  });
});
