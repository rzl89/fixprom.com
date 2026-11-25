import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine/categories';
import { VISUAL_STYLES } from '@/lib/visual-styles-catalog';
import { recommendVisualStyle } from '@/lib/visual-style-recommender';

describe('Visual Style Recommender (Nov 2026)', () => {
  const validStyleIds = new Set(VISUAL_STYLES.map((s) => s.id));

  it('maps every official category to a valid style in VISUAL_STYLES', () => {
    expect(CONTENT_CATEGORIES.length).toBeGreaterThanOrEqual(31);
    for (const cat of CONTENT_CATEGORIES) {
      const rec = recommendVisualStyle({ categoryId: cat.id });
      expect(validStyleIds.has(rec.styleId)).toBe(true);
      expect(rec.reasonId.length).toBeGreaterThan(10);
    }
  });

  it('prioritizes subcategory overrides when relevant', () => {
    const rec = recommendVisualStyle({
      categoryId: 'time-travel',
      subcategoryId: 'time-travel-nostalgia',
    });
    expect(rec.styleId).toBe('y2k_minidv');
    expect(rec.source).toBe('subcategory');
  });

  it('detects free-text topics and recommends matching 2026 styles', () => {
    expect(
      recommendVisualStyle({ categoryId: 'product-story', topic: 'review skincare serum ugc tiktok shop' }).styleId
    ).toBe('ugc_handheld');

    expect(
      recommendVisualStyle({ categoryId: 'microdrama', topic: 'kasus misteri detektif malam hari' }).styleId
    ).toBe('dark_noir_mystery');

    expect(
      recommendVisualStyle({ categoryId: 'educational-facts', topic: 'infografis data keuangan dan saham' }).styleId
    ).toBe('motion_explainer');
  });
});
