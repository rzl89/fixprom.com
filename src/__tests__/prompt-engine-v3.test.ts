import { describe, it, expect } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { DEFAULT_CATEGORY_PROMPTS } from '@/lib/flowstoryboard/category-defaults.mjs';
import {
  ENGINE_ARCHETYPE_DEFAULTS,
  VIRAL_ENGAGEMENT_RUBRIC_V3,
  resolveEffectiveEnginePrompts,
  buildLiveTrendDirectiveForCategory,
  getArchetypeForCategory,
} from '@/lib/flowstoryboard/prompt-engine-registry.mjs';
import { VERIFIED_TREND_OBSERVATIONS } from '@/stores/trend-store';

describe('Prompt Engine v3.0 — 31-Category Viral Matrix, 4 Engines & Live Trend Injection', () => {
  it('syncs all 31 CONTENT_CATEGORIES with DEFAULT_CATEGORY_PROMPTS v3.0 without drift', () => {
    const keys = Object.keys(DEFAULT_CATEGORY_PROMPTS);
    expect(keys.length).toBe(31);
    expect(CONTENT_CATEGORIES.length).toBe(31);

    for (const cat of CONTENT_CATEGORIES) {
      const def = DEFAULT_CATEGORY_PROMPTS[cat.id];
      expect(def, `Missing DEFAULT_CATEGORY_PROMPTS entry for ${cat.id}`).toBeDefined();
      expect(cat.creativeFramework).toBe(def.creativeFramework);
      expect(cat.hookStyle).toBe(def.hookStyle);
      expect(cat.visualGuidance).toBe(def.visualGuidance);
      expect(cat.globalGuidance).toBe(def.globalGuidance);
      expect(cat.customDirective).toBe(def.customDirective);
      expect((def.negativePrompt || '').length).toBeGreaterThan(20);

      // Every category hookStyle explicitly defines 0-3s / 0-2s scroll-stop rules
      expect(def.hookStyle).toMatch(/0-[23] detik/i);

      // Non-commercial categories use adaptive 8/9-panel framing without hardcoded '(9) end frame'
      const arch = getArchetypeForCategory(cat.id);
      if (arch !== 'commercial') {
        expect(def.creativeFramework).toContain('adaptif 8/9 panel');
      } else {
        expect(def.creativeFramework).toContain('9-Panel Grid');
      }
    }
  });

  it('resolves v3.0 defaults and Admin overrides for all 4 Core Engines', () => {
    const archetypes = ['commercial', 'how_to', 'thought_experiment', 'storytelling'] as const;
    for (const arch of archetypes) {
      expect(ENGINE_ARCHETYPE_DEFAULTS[arch].name).toContain('v3.0');
      const resolved = resolveEffectiveEnginePrompts(arch, { engines: {}, categories: {} });
      expect(resolved.ideasPrompt).toContain('v3.0');
      expect(resolved.storyboardPrompt).toContain('v3.0');
      expect(resolved.isIdeasOverridden).toBe(false);
    }

    const custom = resolveEffectiveEnginePrompts('commercial', {
      engines: {
        commercial: {
          ideasPrompt: 'Custom high-ticket luxury commercial ideas prompt override for testing.',
        },
      },
      categories: {},
    });
    expect(custom.isIdeasOverridden).toBe(true);
    expect(custom.ideasPrompt).toContain('Custom high-ticket luxury');
    expect(VIRAL_ENGAGEMENT_RUBRIC_V3).toContain('8-12s MID-VIDEO RE-HOOK');
  });

  it('injects matching Live Trend Radar signals per category with Trend-First and Balanced modes', () => {
    const mockTrendConfig = {
      weekLabelId: 'Minggu ke-1 Desember 2026',
      items: VERIFIED_TREND_OBSERVATIONS,
    };

    const microdramaRes = buildLiveTrendDirectiveForCategory(
      mockTrendConfig,
      'microdrama',
      'trend_first'
    );
    expect(microdramaRes.matchedTrends.length).toBeGreaterThan(0);
    expect(microdramaRes.directiveBlock).toContain('LIVE SOCIAL TREND RADAR SIGNALS');
    expect(microdramaRes.directiveBlock).toContain('MODE TREND-FIRST AKTIF');

    const balancedRes = buildLiveTrendDirectiveForCategory(
      mockTrendConfig,
      'howto-cooking',
      'balanced'
    );
    expect(balancedRes.directiveBlock).toContain('KONTEKS ALGORITMA MINGGU INI');
  });
});
