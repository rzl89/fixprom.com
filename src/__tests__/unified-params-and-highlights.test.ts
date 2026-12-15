import { describe, expect, it } from 'vitest';
import {
  parseCategoryHighlightsValue,
  sortCategoriesWithHighlights,
  type CategoryHighlightItem,
} from '@/stores/admin-store';

describe('Admin Category Highlight Helpers', () => {
  it('sanitizes highlights map, drops disabled entries, and truncates long badge labels to 28 chars', () => {
    expect(parseCategoryHighlightsValue(null)).toEqual({});
    expect(parseCategoryHighlightsValue(['invalid'])).toEqual({});

    const parsed = parseCategoryHighlightsValue({
      microdrama: {
        enabled: true,
        badgeText: 'Lagi Viral Banget Minggu Ini Di TikTok FYP',
        pinToTop: true,
      },
      stickman: {
        enabled: true,
        badgeText: '   ',
        pinToTop: false,
      },
      horror: {
        enabled: false,
        badgeText: 'Hot',
        pinToTop: true,
      },
    });

    expect(Object.keys(parsed)).toEqual(['microdrama', 'stickman']);
    expect(parsed.microdrama.enabled).toBe(true);
    expect(parsed.microdrama.pinToTop).toBe(true);
    expect(parsed.microdrama.badgeText.length).toBeLessThanOrEqual(28);
    expect(parsed.stickman.badgeText).toBe('Lagi Viral');
    expect(parsed.stickman.pinToTop).toBe(false);
  });

  it('pins highlighted categories with pinToTop=true to the front while preserving order of others', () => {
    const sample = [
      { id: 'time-travel', name: 'Time Travel' },
      { id: 'stickman', name: 'Stickman' },
      { id: 'microdrama', name: 'Microdrama' },
      { id: 'affiliate-marketing', name: 'Affiliate' },
    ];

    const highlights: Record<string, CategoryHighlightItem> = {
      stickman: { enabled: true, badgeText: 'Trending', pinToTop: false },
      'affiliate-marketing': { enabled: true, badgeText: 'Booming', pinToTop: true },
      microdrama: { enabled: true, badgeText: 'Lagi Viral', pinToTop: true },
      'time-travel': { enabled: false, badgeText: 'Hot', pinToTop: true },
    };

    const sorted = sortCategoriesWithHighlights(sample, highlights);
    expect(sorted.map((c) => c.id)).toEqual([
      'microdrama',
      'affiliate-marketing',
      'time-travel',
      'stickman',
    ]);
  });
});
