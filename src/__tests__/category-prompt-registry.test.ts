import { describe, it, expect } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine';
import {
  DEFAULT_CATEGORY_PROMPTS,
  SILENT_BY_DEFAULT_CATEGORIES,
  buildCameraModeDirective,
  normalizeCameraMode,
} from '@/lib/flowstoryboard/category-defaults.mjs';
import {
  CATEGORY_PROMPT_SETTINGS_KEY,
  resolveCategoryPrompt,
  buildCategorySystemPrompt,
  buildLiveTrendDirectiveForCategory,
  getBuiltinCategoryDirective,
} from '@/lib/flowstoryboard/category-prompt-registry.mjs';
import { VERIFIED_TREND_OBSERVATIONS } from '@/stores/trend-store';

describe('Category System Prompt Registry — 24 isolated category instructions', () => {
  it('contains exactly one complete default System Prompt for every content category', () => {
    const keys = Object.keys(DEFAULT_CATEGORY_PROMPTS).sort();
    const ids = CONTENT_CATEGORIES.map((category) => category.id).sort();
    expect(CATEGORY_PROMPT_SETTINGS_KEY).toBe('category_prompt_overrides');
    expect(keys).toHaveLength(24);
    expect(keys).toEqual(ids);

    for (const category of CONTENT_CATEGORIES) {
      const prompt = DEFAULT_CATEGORY_PROMPTS[category.id];
      expect(prompt, `Missing category System Prompt for ${category.id}`).toBeDefined();
      expect(prompt.creativeFramework.trim().length).toBeGreaterThan(20);
      expect(prompt.hookStyle.trim().length).toBeGreaterThan(20);
      expect(prompt.visualGuidance.trim().length).toBeGreaterThan(20);
      expect((prompt.negativePrompt || '').length).toBeGreaterThan(20);
      expect(category.creativeFramework).toBe(prompt.creativeFramework);
      expect(category.hookStyle).toBe(prompt.hookStyle);
      expect(category.visualGuidance).toBe(prompt.visualGuidance);

      const built = buildCategorySystemPrompt(category);
      if (category.id === 'microdrama') {
        // Microdrama uses ONLY the Short Drama Studio rules: the generic 4-10 word
        // category dialogue register is intentionally not mixed into its System Prompt.
        expect(built).toContain('SHORT DRAMA STUDIO — ABSOLUTE CREATIVE SOURCE OF TRUTH FOR MICRODRAMA');
        expect(built).not.toContain('DIALOGUE NATURALNESS (BAHASA INDONESIA)');
        expect(built).toContain('3–8 words');
      } else {
        expect(built).toContain('DIALOGUE NATURALNESS (BAHASA INDONESIA)');
        expect(built).toContain('4-10 kata per baris');
      }
    }
  });

  it('applies overrides only to the selected category and never borrows another category prompt', () => {
    const customFramework = 'A unique custom framework for this exact category only; never copy it into another category.';
    const customHook = 'A unique category-specific hook that is deliberately long enough for validation.';
    const overrides = {
      categories: {
        microdrama: {
          creativeFramework: customFramework,
          hookStyle: customHook,
        },
        'what-if': {
          creativeFramework: 'This belongs to What-If only and must not be inherited by Microdrama.',
        },
      },
    };

    const microdrama = resolveCategoryPrompt('microdrama', overrides);
    const whatIf = resolveCategoryPrompt('what-if', overrides);
    expect(microdrama?.creativeFramework).toBe(customFramework);
    expect(microdrama?.hookStyle).toBe(customHook);
    expect(whatIf?.creativeFramework).toBe('This belongs to What-If only and must not be inherited by Microdrama.');
    expect(whatIf?.creativeFramework).not.toBe(customFramework);
    expect(microdrama?.creativeFramework).not.toBe(whatIf?.creativeFramework);
    expect(resolveCategoryPrompt('not-a-category', overrides)).toBeNull();
  });

  it('resolves retired category ids through the legacy alias map', () => {
    expect(resolveCategoryPrompt('social-relationship')?.id).toBe('relatable-animated');
    expect(resolveCategoryPrompt('howto-home-hacks')?.id).toBe('howto-diy');
    expect(resolveCategoryPrompt('pov-experience')?.id).toBe('time-travel');
  });

  it('recovers invalid overrides with the same category default and never falls back globally', () => {
    const base = DEFAULT_CATEGORY_PROMPTS.microdrama;
    const resolved = resolveCategoryPrompt('microdrama', {
      categories: {
        microdrama: { creativeFramework: 'short', hookStyle: '' },
        storytelling: {
          creativeFramework: 'Never use this unrelated category prompt as a fallback.',
        },
      },
    });
    expect(resolved?.creativeFramework).toBe(base.creativeFramework);
    expect(resolved?.hookStyle).toBe(base.hookStyle);
    expect(resolveCategoryPrompt('', { categories: {} })).toBeNull();
  });

  it('compiles one category System Prompt with its own builtin rules and no global engine template', () => {
    const categoryPrompt = resolveCategoryPrompt('stickman');
    const systemPrompt = buildCategorySystemPrompt(categoryPrompt);
    expect(systemPrompt).toContain('SYSTEM PROMPT KHUSUS KATEGORI: stickman');
    expect(systemPrompt).toContain(DEFAULT_CATEGORY_PROMPTS.stickman.creativeFramework);
    expect(systemPrompt).toContain('ANIMASI STICKMAN');
    expect(systemPrompt).not.toContain('CORE STORYBOARD ENGINE v3.0');
    expect(systemPrompt).not.toContain('commercial engine');
  });

  it('uses trend observations only as supplemental context while keeping the category prompt intact', () => {
    const mockTrendConfig = {
      weekLabelId: 'Minggu ke-1 Desember 2026',
      items: VERIFIED_TREND_OBSERVATIONS,
    };
    const trend = buildLiveTrendDirectiveForCategory(mockTrendConfig, 'microdrama', 'trend_first');
    if (trend.directiveBlock) expect(trend.directiveBlock).toContain('KONTEKS TREN TERKINI');
    expect(buildCategorySystemPrompt(resolveCategoryPrompt('microdrama'))).toContain('microdrama');
  });

  it('preserves VLOG/POV support and category-specific silent defaults', () => {
    expect(SILENT_BY_DEFAULT_CATEGORIES.has('time-travel')).toBe(false);
    expect(SILENT_BY_DEFAULT_CATEGORIES.has('microdrama')).toBe(false);
    expect(SILENT_BY_DEFAULT_CATEGORIES.has('stickman')).toBe(true);
    expect(SILENT_BY_DEFAULT_CATEGORIES.has('satisfying-restoration')).toBe(true);
    expect(normalizeCameraMode('vlog')).toBe('vlog_host');
    expect(normalizeCameraMode('pov')).toBe('first_person_pov');

    const vlogIdeaDir = buildCameraModeDirective({
      cameraMode: 'vlog_host',
      categoryId: 'time-travel',
      dialogLanguage: 'indonesian',
      stage: 'ideas',
    });
    expect(vlogIdeaDir).toContain('VLOG HOST ON-CAMERA');
    const povStoryDir = buildCameraModeDirective({
      cameraMode: 'first_person_pov',
      categoryId: 'time-travel',
      dialogLanguage: 'indonesian',
      stage: 'storyboard',
    });
    expect(povStoryDir).toContain('INTERACTIVE FIRST-PERSON POV VLOGGER');
  });

  it('keeps builtin instructions scoped to the category that owns them', () => {
    const category = resolveCategoryPrompt('kids-animation', {
      categories: { 'kids-animation': { disableBuiltinDirective: true } },
    });
    expect(category?.disableBuiltinDirective).toBe(true);
    expect(buildCategorySystemPrompt(category)).not.toContain('BABY ELEPHANT');
    expect(getBuiltinCategoryDirective('kids-animation')).toContain('BABY ELEPHANT');
  });
});
