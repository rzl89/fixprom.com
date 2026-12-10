// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  ADAPTIVE_PANEL_MODE_OPTIONS,
  buildAdaptivePanelPromptDirective,
  resolveEffectivePanelSpec,
  resolveRecommendedPanelCount,
} from '@/lib/flowstoryboard/adaptive-panel-engine.mjs';
import { compileCanonicalStoryboardBlueprint } from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import {
  buildStoryboardRenderPrompt,
  resolveStoryboardCanvasSize,
} from '@/lib/flowstoryboard/storyboard-image-renderer.mjs';
import { buildPanelTimelineSpec } from '@/lib/flowstoryboard/video-duration.mjs';
import {
  applyDurationToProject,
  applyVoiceoverModeToVideoJson,
  validateStoryboardPackage,
} from '@/lib/prompt-compiler';
import { buildStaticFirstStorySystemPrompt } from '../../api/generate.js';
import { ENGINE_ARCHETYPE_DEFAULTS } from '@/lib/flowstoryboard/prompt-engine-registry.mjs';
import { DEFAULT_CATEGORY_PROMPTS } from '@/lib/flowstoryboard/category-defaults.mjs';

describe('Adaptive Storyboard Format & Panel Engine (1, 2, 4, 6, 8, 9 Panels)', () => {
  it('exposes all 6 selector pills (Auto + 5 Adaptive Visual Modes)', () => {
    expect(ADAPTIVE_PANEL_MODE_OPTIONS.map((o) => o.id)).toEqual([
      'auto',
      '1',
      '2',
      '4',
      '6',
      'full',
    ]);
  });

  it('computes Smart Auto-Default panel counts accurately across category & duration mismatches', () => {
    // Scenic Aesthetic: <=15s -> 1-Shot Seamless Loop; >=30s -> 4-Panel Slow Montage
    expect(
      resolveRecommendedPanelCount({ categoryId: 'scenic-aesthetic', duration: '15s' }).panelCount
    ).toBe(1);
    expect(
      resolveRecommendedPanelCount({ categoryId: 'scenic-aesthetic', duration: '30s' }).panelCount
    ).toBe(4);

    // AI Transformation: 4-Panel Evolution Grid (2-Keyframe restricted strictly to Restoration/Renovation)
    expect(
      resolveRecommendedPanelCount({ categoryId: 'ai-transformation', duration: '10s' }).panelCount
    ).toBe(4);
    expect(
      resolveRecommendedPanelCount({ categoryId: 'ai-transformation', duration: '15s' }).panelCount
    ).toBe(4);
    expect(
      resolveRecommendedPanelCount({ categoryId: 'ai-transformation', duration: '30s' }).panelCount
    ).toBe(4);

    // Satisfying Restoration: <=10s -> 2-Keyframe Before/After; <=16s -> 6-Panel; >=30s -> 8-Panel
    expect(
      resolveRecommendedPanelCount({ categoryId: 'satisfying-restoration', duration: '10s' }).panelCount
    ).toBe(2);
    expect(
      resolveRecommendedPanelCount({ categoryId: 'satisfying-restoration', duration: '15s' }).panelCount
    ).toBe(6);
    expect(
      resolveRecommendedPanelCount({ categoryId: 'satisfying-restoration', duration: '30s' }).panelCount
    ).toBe(8);

    // Comedy & Meme: standard <=30s -> 4-Panel; 60s -> 6-Panel (no 2-Keyframe)
    expect(
      resolveRecommendedPanelCount({
        categoryId: 'comedy-meme',
        subcategoryId: 'comedy-reaction',
        duration: '10s',
      }).panelCount
    ).toBe(4);
    expect(
      resolveRecommendedPanelCount({
        categoryId: 'comedy-meme',
        subcategoryId: 'comedy-sketch',
        duration: '15s',
      }).panelCount
    ).toBe(4);
    expect(
      resolveRecommendedPanelCount({ categoryId: 'comedy-meme', duration: '60s' }).panelCount
    ).toBe(6);

    // Home Hacks & Productivity: 4-Panel Quick Hack
    expect(
      resolveRecommendedPanelCount({ categoryId: 'howto-home-hacks', duration: '15s' }).panelCount
    ).toBe(4);
    expect(
      resolveRecommendedPanelCount({ categoryId: 'howto-productivity', duration: '15s' }).panelCount
    ).toBe(4);

    // Affiliate Marketing: <=15s -> 4-Panel Fast UGC; >=30s -> 9-Panel Commercial
    expect(
      resolveRecommendedPanelCount({
        categoryId: 'affiliate-marketing',
        duration: '15s',
        isAdOrAffiliate: true,
      }).panelCount
    ).toBe(4);
    expect(
      resolveRecommendedPanelCount({
        categoryId: 'affiliate-marketing',
        duration: '30s',
        isAdOrAffiliate: true,
      }).panelCount
    ).toBe(9);

    // Short How-To (<=15s): Science/Outdoor/Art -> 4-Panel; Cooking/DIY/Repair/Restoration -> 6-Panel; >=30s -> 8-Panel
    expect(
      resolveRecommendedPanelCount({ categoryId: 'howto-science', duration: '15s' }).panelCount
    ).toBe(4);
    expect(
      resolveRecommendedPanelCount({ categoryId: 'howto-cooking', duration: '15s' }).panelCount
    ).toBe(6);
    expect(
      resolveRecommendedPanelCount({ categoryId: 'howto-cooking', duration: '30s' }).panelCount
    ).toBe(8);

    // Full Narrative & Brand TVC remain 8 / 9 panels
    expect(
      resolveRecommendedPanelCount({ categoryId: 'microdrama', duration: '60s', totalEpisodes: 3 })
        .panelCount
    ).toBe(8);
    expect(
      resolveRecommendedPanelCount({
        categoryId: 'product-story',
        duration: '15s',
        isAdOrAffiliate: true,
      }).panelCount
    ).toBe(9);
  });

  it('honors manual user overrides (1, 2, 4, 6, full) on any category', () => {
    const manual1OnTimeTravel = resolveEffectivePanelSpec({
      mode: '1',
      categoryId: 'time-travel',
      duration: '15s',
    });
    expect(manual1OnTimeTravel.panelCount).toBe(1);
    expect(manual1OnTimeTravel.isAutoRecommended).toBe(false);
    expect(manual1OnTimeTravel.recommendedPanelCount).toBe(8);

    const manualFullOnScenic = resolveEffectivePanelSpec({
      mode: 'full',
      categoryId: 'scenic-aesthetic',
      duration: '15s',
    });
    expect(manualFullOnScenic.panelCount).toBe(8);
  });

  it('compiles 1-Panel Seamless Loop & 2-Keyframe Start/End Morphing blueprints with specialized CODE BLOCK 2 specs', () => {
    // 1-Panel Scenic Seamless Loop
    const scenic1 = compileCanonicalStoryboardBlueprint(
      {
        characters: [{ name: 'Rainy Sanctuary', englishAnchor: 'Cozy wooden desk beside rain-streaked window at dusk with warm amber lamp' }],
        scenes: [
          {
            sceneNumber: 1,
            beatTitle: 'Hujan Senja Lofi',
            englishBeat: 'Rainy Window Loop',
            englishAction: 'Raindrops trickle down glass while warm desk lamp glows and steam rises gently from ceramic mug',
            lighting: 'Warm amber practical lamp against cool blue twilight rain',
          },
        ],
      },
      {
        categoryId: 'scenic-aesthetic',
        isAdOrAffiliate: false,
        totalSec: 15,
        targetAspectRatio: '9:16',
        resolvedTargetModel: 'google-veo-3-1',
        includeVoiceover: false,
        panelMode: 'auto',
      }
    );

    expect(scenic1.scenes).toHaveLength(1);
    expect(scenic1.imagePromptJson.grid_layout.total_panels).toBe(1);
    expect(scenic1.imagePromptJson.grid_layout.rows).toBe(1);
    expect(scenic1.imagePromptJson.grid_layout.columns).toBe(1);
    expect(scenic1.videoPromptJson.timeline).toHaveLength(1);
    expect(scenic1.videoPromptJson.timeline[0].time).toBe('0.0s-15.0s');
    expect(scenic1.videoPromptJson.continuous_shot_spec?.shot_mode).toBe('seamless_ambient_loop');
    expect(scenic1.videoPromptJson.continuous_shot_spec?.is_seamless_loop).toBe(true);
    expect(scenic1.videoPromptJson.continuous_shot_spec?.ready_to_paste_i2v_prompt).toContain(
      'Single-Frame I2V Master'
    );
    expect(
      validateStoryboardPackage(scenic1.imagePromptJson, scenic1.videoPromptJson).timingTotal10s
    ).toBe(true);

    // Render prompt for 1-Panel has strictly zero multi-panel grid dividers
    const renderPrompt1 = buildStoryboardRenderPrompt({
      imagePromptJson: scenic1.imagePromptJson,
      scenes: scenic1.scenes,
      categoryId: 'scenic-aesthetic',
    });
    expect(renderPrompt1).toContain('NOT a multi-panel grid');
    expect(renderPrompt1).toContain('zero grid borders');

    // 2-Panel Restoration Keyframe Morphing (strictly allowed on satisfying-restoration <=10s)
    const transform2 = compileCanonicalStoryboardBlueprint(
      {
        characters: [{ name: 'Teras Tua', englishAnchor: 'Mossy cracked stone courtyard fountain before cleaning' }],
        scenes: [
          {
            sceneNumber: 1,
            englishBeat: 'Before State',
            englishAction: 'Dusty moss-covered stone fountain covered in dry leaves before pressure wash',
          },
          {
            sceneNumber: 2,
            englishBeat: 'After Reveal',
            englishAction: 'Sparkling restored courtyard stone fountain flowing with clear water in identical framing',
          },
        ],
      },
      {
        categoryId: 'satisfying-restoration',
        isAdOrAffiliate: false,
        totalSec: 10,
        targetAspectRatio: '9:16',
        resolvedTargetModel: 'kling-3-0',
        includeVoiceover: false,
        panelMode: '2',
      }
    );

    expect(transform2.scenes).toHaveLength(2);
    expect(transform2.imagePromptJson.grid_layout.total_panels).toBe(2);
    expect(transform2.imagePromptJson.grid_layout.rows).toBe(1);
    expect(transform2.imagePromptJson.grid_layout.columns).toBe(2);
    expect(transform2.videoPromptJson.keyframe_interpolation_spec?.interpolation_mode).toBe(
      'first_to_last_frame_morph'
    );
    expect(
      transform2.videoPromptJson.keyframe_interpolation_spec?.morph_transition_prompt
    ).toContain('First-to-Last Frame Keyframe Morph');
    // 2-panel 9:16 uses 1536x1024 landscape sheet so Left & Right halves are vertical portraits!
    expect(resolveStoryboardCanvasSize({ panelCount: 2, aspectRatio: '9:16' })).toBe('1536x1024');
    expect(resolveStoryboardCanvasSize({ panelCount: 2, aspectRatio: '16:9' })).toBe('1024x1536');
  });

  it('supports 4-Panel (2x2) & 6-Panel (2x3) compilation, 0-credit duration resync, and preserves Static-First Prompt Cache prefix', () => {
    const quadPkg = compileCanonicalStoryboardBlueprint(
      {},
      {
        categoryId: 'howto-home-hacks',
        isAdOrAffiliate: false,
        totalSec: 15,
        targetAspectRatio: '9:16',
        includeVoiceover: true,
        panelMode: 'auto',
      }
    );
    expect(quadPkg.scenes).toHaveLength(4);
    expect(quadPkg.imagePromptJson.grid_layout.rows).toBe(2);
    expect(quadPkg.imagePromptJson.grid_layout.columns).toBe(2);
    expect(quadPkg.videoPromptJson.timeline).toHaveLength(4);

    // 0-credit duration update preserves 4 panels cleanly
    const mockProject: any = {
      id: 'p4',
      name: 'Lipat Baju 2 Detik',
      categoryId: 'howto-home-hacks',
      scenes: quadPkg.scenes,
      masterStoryboardImagePrompt: quadPkg.imagePromptJson,
      masterStoryboardVideoPrompt: quadPkg.videoPromptJson,
      storyboardPlanSummary: quadPkg.planSummary,
      selectedIdea: { estimatedDuration: '15s', recommendedPanelCount: 4 },
    };
    const updated30s = applyDurationToProject(mockProject, '30s');
    expect(updated30s.masterStoryboardVideoPrompt?.timeline).toHaveLength(4);
    expect(updated30s.masterStoryboardVideoPrompt?.timeline[3].time).toBe('22.5s-30.0s');
    const toggledSilent = applyVoiceoverModeToVideoJson(
      updated30s.masterStoryboardVideoPrompt!,
      mockProject,
      false
    );
    expect(toggledSilent.timeline).toHaveLength(4);
    expect(toggledSilent.audio_design.voiceover.lines).toHaveLength(0);

    // Verify Static-First Prompt Cache prefix invariance between 8-panel and 4-panel calls in the same category
    const catDef = DEFAULT_CATEGORY_PROMPTS['comedy-meme'];
    const foundational = `=== FOUNDATIONAL CREATIVE DIRECTIVES ===\n${catDef.creativeFramework}\n=== END ===`;
    const enginePrompt = ENGINE_ARCHETYPE_DEFAULTS.storytelling.defaultStoryboardPrompt;
    const spec4 = resolveEffectivePanelSpec({ mode: '4', categoryId: 'comedy-meme', duration: '15s' });

    const sys8 = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      storyArchetype: 'storytelling',
      categoryId: 'comedy-meme',
      effectiveStoryboardPrompt: enginePrompt,
      storyFoundationalDirective: foundational,
      totalSec: 15,
      timelineSpec: buildPanelTimelineSpec(15, 8),
    });
    const sys4 = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      storyArchetype: 'storytelling',
      categoryId: 'comedy-meme',
      effectiveStoryboardPrompt: enginePrompt,
      storyFoundationalDirective: foundational,
      totalSec: 15,
      timelineSpec: buildPanelTimelineSpec(15, 4),
      adaptivePanelDirective: buildAdaptivePanelPromptDirective({
        panelSpec: spec4,
        totalSec: 15,
        categoryId: 'comedy-meme',
      }),
    });

    expect(sys4.staticPrefix).toBe(sys8.staticPrefix);
    expect(sys4.systemPrompt).toContain('EXACTLY 4 SCENES / 2x2 QUAD GRID');
  });
});
