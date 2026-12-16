import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { MODEL_CAPABILITIES } from '@/lib/model-catalog';
import { resolveEffectivePanelSpec } from '@/lib/flowstoryboard/adaptive-panel-engine.mjs';
import {
  CATEGORY_VIRAL_PRESETS,
  buildCategoryViralArcDirective,
  getCategoryNarrativeTaxonomy,
  getCategoryViralPreset,
  normalizeCategoryClosingId,
  normalizeCategoryTropeId,
} from '@/lib/flowstoryboard/category-viral-presets.mjs';
import {
  buildEpisodicIdeasDirective,
  buildEpisodicStoryboardDirective,
  normalizeEpisodicConfig,
  normalizeSeriesBible,
} from '@/lib/flowstoryboard/microdrama-series-engine.mjs';

describe('24-Category Viral Social Media Presets & Isolated Narrative/Hook Taxonomies', () => {
  const validModelIds = new Set(MODEL_CAPABILITIES.map((m) => m.modelId));

  it('defines a complete, calibrated viral parameter preset for every single one of the 24 categories', () => {
    expect(CONTENT_CATEGORIES.length).toBe(24);

    for (const cat of CONTENT_CATEGORIES) {
      expect(CATEGORY_VIRAL_PRESETS[cat.id]).toBeDefined();
      const preset = getCategoryViralPreset(cat.id);

      expect(preset.defaultIdeaCount).toBe(2);
      expect(preset.defaultTargetModel).toBe('universal-neutral');
      expect(validModelIds.has(preset.recommendedVideoModelId)).toBe(true);
      expect(preset.recommendedVideoModelId).not.toBe('universal-neutral');
      expect(preset.recommendedVideoModelLabel.length).toBeGreaterThan(3);
      expect(preset.recommendedVideoModelReasonId.length).toBeGreaterThan(15);
      expect(preset.viralPresetBadgeId).toContain('Preset Viral:');
      expect(['5s', '10s', '15s', '30s', '60s', '90s', '1-3min']).toContain(preset.duration);
      expect(['auto', 'vlog_host', 'first_person_pov', 'cinematic_third_person']).toContain(
        preset.cameraMode
      );
      expect(['indonesian', 'none', 'english', 'mixed', 'javanese', 'sundanese']).toContain(
        preset.dialogLanguage
      );
      expect(['auto', 'narration', 'character_dialogue', 'none']).toContain(preset.dialogueMode);
    }
  });

  it('calibrates key category presets to cross-platform viral retention standards (Microdrama, Time Travel, Stickman, Scenic, Affiliate, Step-by-Step How-To)', () => {
    // Microdrama: Short Drama Studio default 4 Ep, 60s, character_dialogue, cinematic_third_person, Kling 3.0 Omni
    const micro = getCategoryViralPreset('microdrama');
    expect(micro.defaultEpisodes).toBe(4);
    expect(micro.duration).toBe('60s');
    expect(micro.dialogueMode).toBe('character_dialogue');
    expect(micro.cameraMode).toBe('cinematic_third_person');
    expect(micro.recommendedVideoModelId).toBe('kling-3-0');

    // Time Travel: 30s, vlog_host, interactive character_dialogue, Veo 3.1
    const tt = getCategoryViralPreset('time-travel');
    expect(tt.duration).toBe('30s');
    expect(tt.cameraMode).toBe('vlog_host');
    expect(tt.dialogueMode).toBe('character_dialogue');
    expect(tt.recommendedVideoModelId).toBe('google-veo-3-1');

    // Scenic & Ambient: 15s, silent ASMR, 1-Shot Loop, Luma Ray 3.2
    const scenic = getCategoryViralPreset('scenic-aesthetic');
    expect(scenic.duration).toBe('15s');
    expect(scenic.dialogLanguage).toBe('none');
    expect(scenic.recommendedVideoModelId).toBe('luma-ray3-2');
    const scenicPanels = resolveEffectivePanelSpec({
      mode: 'auto',
      categoryId: 'scenic-aesthetic',
      duration: scenic.duration,
    });
    expect(scenicPanels.panelCount).toBe(1);

    // AI Transformation: 15s, silent SFX, 4-Panel Evolution Grid (2-Keyframe restricted strictly to Restoration)
    const morph = getCategoryViralPreset('ai-transformation');
    expect(morph.duration).toBe('15s');
    expect(morph.dialogLanguage).toBe('none');
    const morphPanels = resolveEffectivePanelSpec({
      mode: 'auto',
      categoryId: 'ai-transformation',
      duration: morph.duration,
    });
    expect(morphPanels.panelCount).toBe(4);

    // Satisfying Restoration: 30s default -> 8-Panel; supports 2-Keyframe ONLY at <=10s
    const rest = getCategoryViralPreset('satisfying-restoration');
    expect(rest.duration).toBe('30s');
    expect(
      resolveEffectivePanelSpec({
        mode: 'auto',
        categoryId: 'satisfying-restoration',
        duration: '10s',
      }).panelCount
    ).toBe(2);

    // Affiliate Marketing: 15s, ad, vlog_host UGC, 4-Panel Fast Conversion
    const aff = getCategoryViralPreset('affiliate-marketing');
    expect(aff.duration).toBe('15s');
    expect(aff.storyboardType).toBe('ad');
    expect(aff.cameraMode).toBe('vlog_host');
    const affPanels = resolveEffectivePanelSpec({
      mode: 'auto',
      categoryId: 'affiliate-marketing',
      duration: aff.duration,
      isAdOrAffiliate: true,
    });
    expect(affPanels.panelCount).toBe(4);

    // 4 Practical Step-by-Step How-To categories: 15s -> 6-Panel Compact Tutorial (2x3)
    for (const howToId of [
      'howto-cooking',
      'howto-diy',
      'howto-survival',
      'howto-gardening',
    ]) {
      const preset = getCategoryViralPreset(howToId);
      expect(preset.duration).toBe('15s');
      expect(preset.dialogueMode).toBe('narration');
      const panelSpec = resolveEffectivePanelSpec({
        mode: 'auto',
        categoryId: howToId,
        duration: preset.duration,
      });
      expect(panelSpec.panelCount).toBe(6);
      expect(panelSpec.gridLayout.columns).toBe(2);
      expect(panelSpec.gridLayout.rows).toBe(3);
    }
  });

  it('strictly isolates narrative conflict/hook archetypes & closing styles per category with ZERO domestic/inheritance microdrama leakage', () => {
    const microTax = getCategoryNarrativeTaxonomy('microdrama');
    expect(microTax.tropes.map((t) => t.id)).toContain('family_inheritance_sandwich');
    expect(microTax.closings.map((c) => c.id)).toContain('evidence_exposed');

    const nonMicrodramaCategories = [
      'kids-animation',
      'time-travel',
      'mystery-horror',
      'fantasy-mythology',
      'miniature-giant',
      'animal-pet',
      'stickman',
      'comedy-meme',
      'what-if',
      'educational-facts',
      'affiliate-marketing',
      'product-story',
      'howto-cooking',
      'satisfying-restoration',
      'scenic-aesthetic',
    ];

    const leakedDomesticRegex =
      /\b(?:family_inheritance_sandwich|Sandwich Generation|Warisan|transfer receipt|heirloom ring|medical\/last letter|Amplop)\b/i;

    for (const catId of nonMicrodramaCategories) {
      const tax = getCategoryNarrativeTaxonomy(catId);
      expect(tax.tropes.length).toBeGreaterThanOrEqual(4);
      expect(tax.closings.length).toBeGreaterThanOrEqual(2);
      expect(tax.tropes[0].id).toBe('auto');
      expect(tax.closings[0].id).toBe('auto');

      const serializedOptions = JSON.stringify(tax);
      expect(serializedOptions).not.toMatch(leakedDomesticRegex);

      // Cross-category ID sanitization: stale microdrama trope/closing IDs reset safely to 'auto'
      expect(normalizeCategoryTropeId('family_inheritance_sandwich', catId)).toBe('auto');
      expect(normalizeCategoryClosingId('evidence_exposed', catId)).toBe('auto');

      // Valid category-specific option ID is preserved
      const validCustomTrope = tax.tropes[1].id;
      const validCustomClosing = tax.closings[1].id;
      expect(normalizeCategoryTropeId(validCustomTrope, catId)).toBe(validCustomTrope);
      expect(normalizeCategoryClosingId(validCustomClosing, catId)).toBe(validCustomClosing);

      const arcDirective = buildCategoryViralArcDirective({
        categoryId: catId,
        tropeArchetype: validCustomTrope,
        cliffhangerStyle: validCustomClosing,
        stage: 'storyboard',
      });
      expect(arcDirective).toContain(catId.toUpperCase());
      expect(arcDirective).not.toMatch(leakedDomesticRegex);
    }
  });

  it('eliminates domestic envelope/receipt prop leakage when non-microdrama storytelling categories run in 3-Episode Mini-Series mode', () => {
    const kidsCfg = normalizeEpisodicConfig(
      {
        totalEpisodes: 3,
        episodeNumber: 1,
        tropeArchetype: 'teamwork_helping_friends',
        cliffhangerStyle: 'warm_lesson_group_cheer',
      },
      'kids-animation'
    );
    expect(kidsCfg.tropeArchetype).toBe('teamwork_helping_friends');
    expect(kidsCfg.cliffhangerStyle).toBe('warm_lesson_group_cheer');

    const kidsIdeasDirective = buildEpisodicIdeasDirective({
      categoryId: 'kids-animation',
      totalEpisodes: 3,
      tropeArchetype: kidsCfg.tropeArchetype,
    });
    expect(kidsIdeasDirective).toContain('CHEERFUL TEAMWORK FABLE ARC');
    expect(kidsIdeasDirective).toContain('child-safe playful story props');
    expect(kidsIdeasDirective).not.toMatch(/transfer receipt|heirloom ring|medical\/last letter/i);

    const kidsBible = normalizeSeriesBible(null, {
      categoryId: 'kids-animation',
      title: 'Petualangan Kancil & Kelinci',
      totalEpisodes: 3,
      tropeArchetype: 'teamwork_helping_friends',
    });
    expect(kidsBible.tropeArchetype).toBe('teamwork_helping_friends');
    expect(kidsBible.signatureProp).toContain('ramah anak');
    expect(kidsBible.signatureProp).not.toMatch(/amplop dokumen|layar pesan HP/i);

    const kidsStoryDirective = buildEpisodicStoryboardDirective({
      categoryId: 'kids-animation',
      episodeNumber: 2,
      totalEpisodes: 3,
      tropeArchetype: 'teamwork_helping_friends',
      cliffhangerStyle: 'next_sunny_adventure_hint',
      seriesBible: kidsBible,
    });
    expect(kidsStoryDirective).toContain('CHEERFUL TEAMWORK FABLE ARC');
    expect(kidsStoryDirective).toContain('GENTLE ADVENTURE TEASER');
    expect(kidsStoryDirective).not.toMatch(/transfer receipt|heirloom ring/i);
  });

  it('respects mixed Auto-Trope + Manual-Closing combinations and forwards cliffhangerStyle cleanly across episodic & 1-episode flows', () => {
    const ttDirective = buildCategoryViralArcDirective({
      categoryId: 'time-travel',
      tropeArchetype: 'auto',
      cliffhangerStyle: 'historic_spectacle_erupts',
      stage: 'storyboard',
    });
    expect(ttDirective).toContain('VIRAL ARC GUIDANCE (Auto):');
    expect(ttDirective).toContain(
      'MANDATORY USER-SELECTED FINAL PANEL EXECUTION (Iconic Historical Spectacle Unfolds Behind Camera)'
    );

    const ttEpisodicIdeas = buildEpisodicIdeasDirective({
      categoryId: 'time-travel',
      totalEpisodes: 3,
      tropeArchetype: 'auto',
      cliffhangerStyle: 'historic_spectacle_erupts',
    });
    expect(ttEpisodicIdeas).toContain(
      'MANDATORY USER-SELECTED ENDING / CLIFFHANGER STYLE (Iconic Historical Spectacle Unfolds Behind Camera)'
    );
    expect(ttEpisodicIdeas).toContain('executed in the user-selected style');
  });
});
