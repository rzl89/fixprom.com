// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  CONTENT_CATEGORIES,
  getCategoryById,
  searchCategories,
} from '@/context-engine';
import { DEFAULT_CATEGORY_PROMPTS, sanitizeVoiceoverLine } from '@/lib/flowstoryboard/category-defaults.mjs';
import { buildPanelTimelineSpec } from '@/lib/flowstoryboard/video-duration.mjs';
import {
  buildCategorySystemPrompt,
  containsForeignCategoryDirective,
  getCategoryClaimPolicy,
  resolveCategoryPrompt,
} from '@/lib/flowstoryboard/category-prompt-registry.mjs';
import { webBrief } from '@/lib/flowstoryboard/web-category-policy.mjs';
import { intake } from '@/lib/flowstoryboard/mcp-intake.mjs';

describe('Studio & MCP Consistency Audit Regressions', () => {
  it('webBrief() preserves creative, safety, and consistency rules across adaptive panel counts', () => {
    const cases: Array<{ id: string; count: number; mustContain: string[] }> = [
      {
        id: 'animal-pet',
        count: 4,
        mustContain: ['ADAPTIVE PANEL MAPPING (4 panels/scenes active)', 'Anchor mutlak', 'bulu'],
      },
      {
        id: 'animal-pet',
        count: 6,
        mustContain: ['ADAPTIVE PANEL MAPPING (6 panels/scenes active)', 'Anchor mutlak', 'kesejahteraan'],
      },
      {
        id: 'scenic-aesthetic',
        count: 1,
        mustContain: ['ADAPTIVE PANEL MAPPING (1 panels/scenes active)', 'kesatuan lokasi', 'ambient soundscape'],
      },
      {
        id: 'howto-science',
        count: 4,
        mustContain: ['ADAPTIVE PANEL MAPPING (4 panels/scenes active)', '100% aman dipraktikkan'],
      },
      {
        id: 'satisfying-restoration',
        count: 2,
        mustContain: ['ADAPTIVE PANEL MAPPING (2 panels/scenes active)', 'sarung tangan kerja'],
      },
    ];

    for (const c of cases) {
      const base = buildCategorySystemPrompt(resolveCategoryPrompt(c.id));
      const brief = webBrief(c.id, base, c.count, true);
      for (const token of c.mustContain) {
        expect(brief, `${c.id} (${c.count} panels) missing "${token}"`).toContain(token);
      }
    }
  });

  it('rejects foreign-category directives in overrides and falls back to same-category default', () => {
    expect(containsForeignCategoryDirective('stickman', 'WEB CATEGORY [time-travel]')).toBe(true);
    expect(containsForeignCategoryDirective('stickman', 'SHORT DRAMA STUDIO — ABSOLUTE CREATIVE')).toBe(true);
    expect(containsForeignCategoryDirective('time-travel', 'WEB CATEGORY [time-travel]')).toBe(false);
    expect(containsForeignCategoryDirective('microdrama', 'Pertengkaran di atas kapal Titanic')).toBe(false);

    const resolved = resolveCategoryPrompt('stickman', {
      categories: {
        stickman: {
          creativeFramework: 'WEB CATEGORY [microdrama] — override lintas kategori yang wajib ditolak',
          hookStyle: 'Hook valid khusus stickman yang cukup panjang untuk lulus validasi.',
        },
      },
    });
    expect(resolved?.creativeFramework).toBe(DEFAULT_CATEGORY_PROMPTS.stickman.creativeFramework);
    expect(resolved?.hookStyle).toBe('Hook valid khusus stickman yang cukup panjang untuk lulus validasi.');
  });

  it('wires structured claimPolicy and aiDisclosure into system prompts', () => {
    const policyCategories = [
      'affiliate-marketing',
      'product-story',
      'howto-survival',
      'educational-facts',
      'satisfying-restoration',
      'mystery-horror',
      'ai-transformation',
      'fantasy-mythology',
    ];

    for (const id of policyCategories) {
      const policy = getCategoryClaimPolicy(id);
      expect(policy, `Missing claim policy for ${id}`).not.toBeNull();
      const built = buildCategorySystemPrompt(resolveCategoryPrompt(id));
      expect(built).toContain('### CLAIM POLICY & AI DISCLOSURE');
      expect(built).toContain(policy!.claimPolicy);
      expect(built).toContain(policy!.aiDisclosure);
    }

    const survivalPrompt = buildCategorySystemPrompt(resolveCategoryPrompt('howto-survival'));
    expect(survivalPrompt).toContain('TIDAK otomatis layak minum');
    expect(survivalPrompt).toContain('kontaminan kimia tidak hilang hanya dengan merebus');
  });

  it('secures metadata examples and fixes searchCategories trimming + subcategory matching', () => {
    const survival = getCategoryById('howto-survival');
    const waterSub = survival?.subcategories.find((s) => s.id === 'survival-water-shelter');
    expect(waterSub?.description).toContain('tidak otomatis layak minum');
    expect(waterSub?.descriptionEn).toContain('not automatically potable');

    const edu = getCategoryById('educational-facts');
    expect(edu?.exampleIdeas.join(' ')).not.toMatch(/hanya makan Indomie/i);
    expect(edu?.exampleIdeasEn?.join(' ')).not.toMatch(/drink only pure water for 7 straight days/i);

    const cooking = getCategoryById('howto-cooking');
    expect(cooking?.exampleIdeas[0]).toContain('Cara Membuat');

    const trimmed = searchCategories('  stickman  ');
    expect(trimmed.map((c) => c.id)).toContain('stickman');

    const subMatch = searchCategories('kompor kaleng');
    expect(subMatch.map((c) => c.id)).toContain('howto-survival');

    expect(searchCategories('   ').length).toBe(CONTENT_CATEGORIES.length);
  });

  it('mcp-intake offers shared template ideas including Fantasy & Mythology', () => {
    const fantasy = getCategoryById('fantasy-mythology')!;
    const step = intake(fantasy, { answers: {} }, [], ['15s', '30s']);
    const topicQ = step.structuredContent?.questions?.find((q: any) => q.id === 'topic');
    expect(topicQ).toBeDefined();
    expect(topicQ.options.length).toBeGreaterThan(2);
    expect(topicQ.options[0].id).toBe('skip');
  });

  it('requires closing VO engagement question only for educational-facts, what-if, and mystery-horror', () => {
    for (const id of ['educational-facts', 'what-if', 'mystery-horror']) {
      const built = buildCategorySystemPrompt(resolveCategoryPrompt(id));
      expect(built, `${id} missing closing VO rule`).toContain('### CLOSING VOICEOVER ENGAGEMENT RULE');
      expect(built).toContain('SATU kalimat pertanyaan terbuka lengkap');
    }
    const affiliate = buildCategorySystemPrompt(resolveCategoryPrompt('affiliate-marketing'));
    expect(affiliate).not.toContain('### CLOSING VOICEOVER ENGAGEMENT RULE');
  });

  it('prevents closing question truncation on 30s edu/what-if/mystery and strips Bandingkan label', () => {
    for (const id of ['educational-facts', 'what-if', 'mystery-horror']) {
      const spec = buildPanelTimelineSpec(30, 8, id);
      expect(spec.finalPanelWordLimit, `${id} finalPanelWordLimit too small`).toBeGreaterThanOrEqual(10);
      expect(spec.perPanelWordLimit, `${id} perPanelWordLimit too small`).toBeGreaterThanOrEqual(10);
    }
    const eduPrompt = buildCategorySystemPrompt(resolveCategoryPrompt('educational-facts'));
    expect(eduPrompt).toContain('konsensus ilmiah terbaru');
    const whatIfPrompt = buildCategorySystemPrompt(resolveCategoryPrompt('what-if'));
    expect(whatIfPrompt).toContain('fakta ilmiah terbaru');

    const cleaned = sanitizeVoiceoverLine('Bandingkan: "yang diiris punya permukaan terbuka"', 10);
    expect(cleaned).not.toMatch(/^Bandingkan/i);
    expect(cleaned.toLowerCase()).toContain('yang diiris punya permukaan terbuka');
  });
});
