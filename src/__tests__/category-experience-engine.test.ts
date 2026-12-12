import { describe, expect, it } from 'vitest';
import {
  buildCategoryQualityDirective,
  getIdeaResultPresentation,
  resolveIdeaCategoryFamily,
  validateGeneratedIdeaStructure,
} from '../lib/flowstoryboard/category-experience-engine.mjs';

const MAIN_CATEGORIES = [
  'time-travel', 'stickman', 'pov-experience', 'relatable-animated', 'microdrama',
  'what-if', 'ai-transformation', 'miniature-giant', 'fantasy-mythology',
  'satisfying-restoration', 'scenic-aesthetic', 'kids-animation', 'educational-facts',
  'mystery-horror', 'animal-pet', 'comedy-meme', 'social-relationship',
  'challenges-journey', 'food-imagination', 'product-story', 'affiliate-marketing',
  'howto-cooking', 'howto-diy', 'howto-survival', 'howto-repair',
  'howto-home-hacks', 'howto-gardening', 'howto-outdoor', 'howto-science',
  'howto-art', 'howto-productivity',
];

describe('Category-adaptive idea result presentation', () => {
  it('provides Indonesian labels for all main Fixprom categories', () => {
    for (const categoryId of MAIN_CATEGORIES) {
      const view = getIdeaResultPresentation(categoryId, 'id');
      expect(view.noun.length).toBeGreaterThan(2);
      expect(view.hookLabel.length).toBeGreaterThan(2);
      expect(view.summaryLabel.length).toBeGreaterThan(2);
      expect(view.sequenceLabel.length).toBeGreaterThan(2);
      expect(view.detailsLabel.length).toBeGreaterThan(2);
      expect(view.actionLabel.length).toBeGreaterThan(2);
      expect(view.intro.length).toBeGreaterThan(8);
      expect(buildCategoryQualityDirective(categoryId)).toContain('CATEGORY-SPECIFIC QUALITY GATE');
      expect(resolveIdeaCategoryFamily(categoryId)).not.toBe('generic');
    }
  });

  it('adapts subcategories using their parent category family', () => {
    expect(resolveIdeaCategoryFamily('affiliate-before-after')).toBe('affiliate');
    expect(resolveIdeaCategoryFamily('edu-history')).toBe('education');
    expect(resolveIdeaCategoryFamily('repair-home-drywall')).toBe('howto');
    expect(resolveIdeaCategoryFamily('microdrama-thriller')).toBe('drama');
    expect(resolveIdeaCategoryFamily('stickman-comedy')).toBe('comedy');
  });

  it('provides English labels when the UI language is English', () => {
    expect(getIdeaResultPresentation('howto-cooking', 'en').noun).toBe('Tutorial & Practical Ideas');
  });
});

describe('Category-aware generated idea structure gate', () => {
  const goodIdea = {
    title: 'Cara Membersihkan Kerak pada Panci',
    hook: 'Lihat perubahan panci ini setelah dibersihkan dengan cara yang tepat.',
    premise: 'Membersihkan kerak membandel dengan langkah yang praktis.',
    synopsis: 'Mulai dari kondisi panci, alat yang diperlukan, langkah pembersihan, hingga hasil akhir yang dapat diperiksa.',
    storyBeats: Array.from({ length: 8 }, (_, i) => `Panel ${i + 1}: Langkah dan perubahan yang terlihat jelas pada proses.`),
  };

  it('accepts a complete idea with the requested beat count', () => {
    expect(validateGeneratedIdeaStructure(goodIdea, 'howto-cooking', 8).valid).toBe(true);
  });

  it('rejects an idea missing required structure instead of showing incomplete filler', () => {
    const report = validateGeneratedIdeaStructure({ title: 'x', hook: '', storyBeats: [] }, 'microdrama', 8);
    expect(report.valid).toBe(false);
    expect(report.issues).toContain('missing_opening_hook');
    expect(report.issues).toContain('wrong_beat_count');
  });

  it('requires a usable full script for affiliate promotion', () => {
    const report = validateGeneratedIdeaStructure({ ...goodIdea, synopsis: 'Singkat.' }, 'affiliate-marketing', 8);
    expect(report.issues).toContain('affiliate_script_too_short');
  });
});
