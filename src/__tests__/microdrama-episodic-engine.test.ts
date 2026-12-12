// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  EPISODIC_CAPABLE_CATEGORY_IDS,
  EPISODE_COUNT_PRESETS,
  MICRODRAMA_TROPE_ARCHETYPES,
  MICRODRAMA_CLIFFHANGER_STYLES,
  MICRODRAMA_CULTURAL_STYLE_PRESETS,
  isEpisodicCategorySupported,
  isPrimaryMicrodramaCategory,
  normalizeEpisodeCountPreset,
  normalizeMicrodramaCulturalStylePreset,
  buildMicrodramaCulturalStyleDirective,
  normalizeEpisodicConfig,
  resolveEpisodeNarrativeRole,
  normalizeSeriesBible,
  buildEpisodicIdeasDirective,
  buildEpisodicStoryboardDirective,
  buildEpisodeStoryboardSnapshot,
  buildPreviousEpisodeBridgeContext,
  buildCharacterTurnaroundSheetPrompts,
  buildIndividualSceneVideoPromptsBatch,
} from '../lib/flowstoryboard/microdrama-series-engine.mjs';
import {
  getCategoryMediaRule,
  buildVisionIdeasDirective,
  buildVisionStoryDirective,
  synchronizeReferenceLocksOnPackage,
} from '../lib/flowstoryboard/category-media-rules.mjs';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { buildStoryboardRenderPrompt } from '../lib/flowstoryboard/storyboard-image-renderer.mjs';
import { stripProjectImagesForHistory } from '../stores/project-store';
import { CONTENT_CATEGORIES, CONTEXT_PRESETS } from '../context-engine';

describe('Microdrama & Multi-Episode Mini-Series Engine (TikTok / Shorts / FB Reels)', () => {
  it('enables episodic & dual-character face lock strictly on the 15 Storytelling + Mystery categories and isolates the other 16 categories', () => {
    expect(EPISODIC_CAPABLE_CATEGORY_IDS.size).toBe(15);
    expect(isPrimaryMicrodramaCategory('microdrama')).toBe(true);
    expect(isPrimaryMicrodramaCategory('stickman')).toBe(false);

    const expectedSupported = [
      'microdrama',
      'stickman',
      'relatable-animated',
      'mystery-horror',
      'time-travel',
      'pov-experience',
      'ai-transformation',
      'miniature-giant',
      'fantasy-mythology',
      'kids-animation',
      'animal-pet',
      'comedy-meme',
      'social-relationship',
      'challenges-journey',
      'food-imagination',
    ];
    for (const id of expectedSupported) {
      expect(isEpisodicCategorySupported(id)).toBe(true);
      const mediaRule = getCategoryMediaRule(id);
      expect(mediaRule.supportsCoStarUpload).toBe(true);
      expect(mediaRule.coStarSlotLabel.length).toBeGreaterThan(10);
      expect(mediaRule.usesOutfit3QuarterView).toBe(false);
    }

    const excludedIds = CONTENT_CATEGORIES.map((c) => c.id).filter(
      (id) => !expectedSupported.includes(id)
    );
    expect(excludedIds.length).toBe(16);
    for (const id of excludedIds) {
      expect(isEpisodicCategorySupported(id)).toBe(false);
      expect(normalizeEpisodeCountPreset(5, id)).toBe(1);
      expect(buildEpisodicIdeasDirective({ categoryId: id, totalEpisodes: 5 })).toBe('');
      expect(buildEpisodicStoryboardDirective({ categoryId: id, episodeNumber: 2, totalEpisodes: 5 })).toBe('');
      const mediaRule = getCategoryMediaRule(id);
      expect(mediaRule.supportsCoStarUpload).toBe(false);
    }
  });

  it('preserves standalone mode and enforces the 3–10 episode Mini Series range outside Microdrama', () => {
    expect(normalizeEpisodicConfig({ totalEpisodes: 1 }, 'stickman').totalEpisodes).toBe(1);
    expect(normalizeEpisodicConfig({ totalEpisodes: 5 }, 'stickman').totalEpisodes).toBe(5);
    expect(normalizeEpisodeCountPreset(2, 'stickman')).toBe(3);
    expect(normalizeEpisodicConfig({ totalEpisodes: 2 }, 'time-travel').totalEpisodes).toBe(3);
    expect(normalizeSeriesBible(null, { categoryId: 'stickman', totalEpisodes: 2 }).totalEpisodes).toBe(3);
    expect(normalizeEpisodicConfig({ totalEpisodes: 2 }, 'microdrama').totalEpisodes).toBe(2);
  });

  it('exposes the 4 curated Episode Count Presets (1, 3, 5, 8) and assigns deterministic narrative roles per episode', () => {
    expect(EPISODE_COUNT_PRESETS.map((p) => p.count)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(MICRODRAMA_TROPE_ARCHETYPES.length).toBeGreaterThanOrEqual(6);
    expect(MICRODRAMA_CLIFFHANGER_STYLES.length).toBeGreaterThanOrEqual(6);

    const standalone = resolveEpisodeNarrativeRole(1, 1);
    expect(standalone.roleCode).toBe('STANDALONE_TWIST');
    expect(standalone.allowsFullResolution).toBe(true);

    // 5-episode viral mini-series arc
    const ep1 = resolveEpisodeNarrativeRole(1, 5);
    const ep2 = resolveEpisodeNarrativeRole(2, 5);
    const ep3 = resolveEpisodeNarrativeRole(3, 5);
    const ep4 = resolveEpisodeNarrativeRole(4, 5);
    const ep5 = resolveEpisodeNarrativeRole(5, 5);

    expect(ep1.roleCode).toBe('PILOT_HARD_HOOK');
    expect(ep1.allowsFullResolution).toBe(false);
    expect(ep2.roleCode).toBe('ESCALATION_PRESSURE');
    expect(ep2.allowsFullResolution).toBe(false);
    expect(ep3.roleCode).toBe('MID_SERIES_REVERSAL');
    expect(ep3.allowsFullResolution).toBe(false);
    expect(ep4.roleCode).toBe('PRE_FINALE_CRISIS');
    expect(ep4.allowsFullResolution).toBe(false);
    expect(ep5.roleCode).toBe('FINALE_CATHARTIC_PAYOFF');
    expect(ep5.allowsFullResolution).toBe(true);
  });

  it('normalizes SeriesBible with exact episodesOutline count and injects backward hook-chain rules into generate_ideas', () => {
    const bible5 = normalizeSeriesBible(
      {
        seriesTitle: 'Rahasia Sertifikat Rumah Ibu',
        episodesOutline: [
          { episodeNumber: 1, title: 'Ep 1: Diusir di Meja Makan' },
        ],
      },
      {
        title: 'Rahasia Sertifikat Rumah Ibu',
        totalEpisodes: 5,
        tropeArchetype: 'family_inheritance_sandwich',
      }
    );

    expect(bible5.totalEpisodes).toBe(5);
    expect(bible5.tropeArchetype).toBe('family_inheritance_sandwich');
    expect(bible5.episodesOutline).toHaveLength(5);
    expect(bible5.episodesOutline[0].title).toBe('Ep 1: Diusir di Meja Makan');
    expect(bible5.episodesOutline[4].episodeNumber).toBe(5);
    expect(bible5.castSummary.length).toBeGreaterThanOrEqual(2);

    const ideasDirective = buildEpisodicIdeasDirective({
      categoryId: 'microdrama',
      totalEpisodes: 5,
      tropeArchetype: 'hidden_identity_karma',
      hasModelImg: true,
      hasCoStarImg: true,
    });
    expect(ideasDirective).toContain('5-EPISODE MINI-SERIES');
    expect(ideasDirective).toContain('HIDDEN IDENTITY & POETIC KARMA ARC');
    expect(ideasDirective).toContain('IN MEDIAS RES COLD OPEN');
    expect(ideasDirective).toContain('REF_CHARACTER_01');
    expect(ideasDirective).toContain('REF_CHARACTER_02');
    expect(ideasDirective).toContain('"seriesBible"');
  });

  it('bridges Episode N Panel 8 cliffhanger 1-second into Episode N+1 Panel 1 Cold Open and locks Character Bible anchors verbatim', () => {
    const seriesBible = normalizeSeriesBible(null, {
      title: 'Kontrak Rahasia Sang Investor',
      hook: 'Amplop merah diletakkan di meja rapat saat semua menertawakannya.',
      conflict: 'Diremehkan mantan rekan bisnis yang mencuri proposalnya.',
      totalEpisodes: 3,
      tropeArchetype: 'betrayal_comeback',
    });

    const ep1Pkg = compileCanonicalStoryboardBlueprint(
      {
        characters: [
          {
            name: 'Alya',
            role: 'Protagonis Utama',
            appearance: 'Wanita Indonesia 26 tahun, rambut sebahu hitam rapi',
            clothing: 'Blazer navy minimalis dan kemeja putih gading',
            englishAnchor:
              'Alya, 26-year-old Indonesian woman, sleek shoulder-length black hair, wearing minimalist tailored navy blazer over ivory silk shirt',
          },
          {
            name: 'Raka',
            role: 'Antagonis / Lawan Konfrontasi',
            appearance: 'Pria 29 tahun, rahang tegas, jam tangan perak',
            clothing: 'Jas abu arang tanpa dasi',
            englishAnchor:
              'Raka, 29-year-old Indonesian man, sharp jawline, silver wristwatch, wearing charcoal grey open-collar suit',
          },
        ],
        scenes: Array.from({ length: 8 }, (_, idx) => ({
          sceneNumber: idx + 1,
          beatTitle: `Beat ${idx + 1}`,
          summary:
            idx === 7
              ? 'Pintu ruang rapat mendadak terbuka dan komisaris utama masuk membawa map asli!'
              : `Adegan ${idx + 1}`,
          englishAction:
            idx === 7
              ? 'Boardroom oak door swings open abruptly as senior chairman steps in holding stamped red dossier while Raka freezes mid-smirk'
              : `Alya and Raka confront across boardroom table in beat ${idx + 1}`,
        })),
      },
      {
        categoryId: 'microdrama',
        hasModelImg: true,
        hasCoStarImg: true,
        dialogueMode: 'character_dialogue',
      }
    );

    const ep1Snap = buildEpisodeStoryboardSnapshot({
      episodeNumber: 1,
      totalEpisodes: 3,
      episodeTitle: seriesBible.episodesOutline[0].title,
      scenes: ep1Pkg.scenes,
      characters: ep1Pkg.characters,
      worldBible: ep1Pkg.worldBible,
      imagePromptJson: ep1Pkg.imagePromptJson,
      videoPromptJson: ep1Pkg.videoPromptJson,
      seriesBible,
    });
    const bridgeToEp2 = buildPreviousEpisodeBridgeContext(ep1Snap);

    expect(bridgeToEp2).not.toBeNull();
    expect(bridgeToEp2.fromEpisodeNumber).toBe(1);
    expect(bridgeToEp2.lockedCharacters).toHaveLength(2);
    expect(bridgeToEp2.lockedCharacters[0].name).toBe('Alya');
    expect(bridgeToEp2.lockedCharacters[1].name).toBe('Raka');
    expect(bridgeToEp2.panel8EnglishAction).toContain('senior chairman steps in');

    const ep2Directive = buildEpisodicStoryboardDirective({
      categoryId: 'microdrama',
      episodeNumber: 2,
      totalEpisodes: 3,
      tropeArchetype: 'betrayal_comeback',
      cliffhangerStyle: 'evidence_exposed',
      seriesBible,
      previousEpisodeContext: bridgeToEp2,
      hasModelImg: true,
      hasCoStarImg: true,
    });

    expect(ep2Directive).toContain('Episode 2 of 3');
    expect(ep2Directive).toContain('ZERO-RECAP 1-SECOND MATCH-CUT BRIDGE FROM EPISODE 1');
    expect(ep2Directive).toContain('VERBATIM MULTI-EPISODE CHARACTER BIBLE LOCK');
    expect(ep2Directive).toContain('Alya');
    expect(ep2Directive).toContain('Raka');
    expect(ep2Directive).toContain('PHYSICAL EVIDENCE SLAM CLIFFHANGER');

    // Compiler also enforces locked Episode 1 character anchors onto Episode 2 even if LLM abbreviated characters[]
    const ep2Compiled = compileCanonicalStoryboardBlueprint(
      {
        characters: [{ name: 'Alya' }],
        scenes: Array.from({ length: 8 }, (_, i) => ({
          sceneNumber: i + 1,
          englishAction: `Episode 2 beat ${i + 1}`,
        })),
      },
      {
        categoryId: 'microdrama',
        hasModelImg: true,
        hasCoStarImg: true,
        episodicConfig: {
          ...normalizeEpisodicConfig({ episodeNumber: 2, totalEpisodes: 3 }, 'microdrama'),
          previousEpisodeContext: bridgeToEp2,
        },
      }
    );

    expect(ep2Compiled.characters.length).toBeGreaterThanOrEqual(2);
    expect(ep2Compiled.characters[0].name).toBe('Alya');
    expect(ep2Compiled.characters[1].name).toBe('Raka');
    expect(
      ep2Compiled.imagePromptJson.ingredients_references.map((r) => r.id)
    ).toContain('REF_CHARACTER_01');
    expect(
      ep2Compiled.imagePromptJson.ingredients_references.map((r) => r.id)
    ).toContain('REF_CHARACTER_02');
  });

  it('locks both REF_CHARACTER_01 and REF_CHARACTER_02 in AI Vision, package sync, and 8-panel image renderer without commercial ad leakage', () => {
    const visionIdeas = buildVisionIdeasDirective({
      categoryId: 'microdrama',
      hasModelImg: true,
      hasCoStarImg: true,
    });
    expect(visionIdeas).toContain('IMAGE_A');
    expect(visionIdeas).toContain('IMAGE_COSTAR');
    expect(visionIdeas).toContain('REF_CHARACTER_02');

    const visionStory = buildVisionStoryDirective({
      categoryId: 'microdrama',
      isAdOrAffiliate: false,
      hasModelImg: true,
      hasCoStarImg: true,
    });
    expect(visionStory).toContain('ANTI-FACE-MERGE GUARDRAIL');
    expect(visionStory).toContain('Do NOT generate OUTFIT 3 QUARTER VIEW');

    const syncedPkg = synchronizeReferenceLocksOnPackage(
      {
        characters: [
          { name: 'Damar', appearance: 'Pria 27 tahun', clothing: 'Kemeja hitam' },
          { name: 'Sinta', appearance: 'Wanita 25 tahun', clothing: 'Blus krem' },
        ],
        imagePromptJson: {
          global_consistency: { anchor_description: 'Damar, 27yo Indonesian man in black shirt' },
          ingredients_references: [],
          panels: Array.from({ length: 8 }, (_, idx) => ({
            panel: idx + 1,
            description: `Shot ${idx + 1} confrontation`,
          })),
        },
        videoPromptJson: {},
      },
      {
        categoryId: 'microdrama',
        hasModelImg: true,
        hasCoStarImg: true,
      }
    );

    expect(syncedPkg.imagePromptJson.global_consistency.anchor_description).toContain('IMAGE_A');
    expect(syncedPkg.imagePromptJson.global_consistency.anchor_description).toContain('IMAGE_COSTAR');
    expect(syncedPkg.imagePromptJson.ingredients_references.map((r) => r.id)).toEqual([
      'REF_CHARACTER_01',
      'REF_CHARACTER_02',
    ]);

    const renderPrompt = buildStoryboardRenderPrompt({
      imagePromptJson: syncedPkg.imagePromptJson,
      categoryId: 'microdrama',
      hasModelImage: true,
      hasCoStarImage: true,
    });
    expect(renderPrompt).toContain('INPUT IMAGE 1 = PRIMARY PROTAGONIST');
    expect(renderPrompt).toContain('INPUT IMAGE 2 = SECONDARY LEAD / ANTAGONIST / SCENE PARTNER — REF_CHARACTER_02');
    expect(renderPrompt).toContain('STRICT ANTI-FACE-MERGE & ANTI-SWAP GUARDRAIL');
  });

  it('strips heavy base64 images from coStarReferenceImage and completedEpisodes when archiving to project history while preserving all multi-episode JSONs', () => {
    const fakeDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
    const proj = {
      id: 'proj_series_1',
      userId: 'u1',
      name: 'Mini-Seri 3 Episode',
      categoryId: 'microdrama',
      contextProfile: CONTEXT_PRESETS.indonesia_natural,
      modelReferenceImage: fakeDataUrl,
      coStarReferenceImage: fakeDataUrl,
      storyboardRenderedImage: fakeDataUrl,
      activeEpisodeNumber: 2,
      characters: [
        {
          id: 'c1',
          projectId: 'proj_series_1',
          name: 'Alya',
          appearance: 'Wanita 26 tahun',
          clothing: 'Blazer navy',
          personality: 'Tegas',
          role: 'Protagonis',
          photoReference: fakeDataUrl,
          consistencyAnchors: ['Blazer navy'],
        },
        {
          id: 'c2',
          projectId: 'proj_series_1',
          name: 'Raka',
          appearance: 'Pria 29 tahun',
          clothing: 'Jas abu',
          personality: 'Ambisius',
          role: 'Antagonis',
          photoReference: fakeDataUrl,
          consistencyAnchors: ['Jas abu'],
        },
      ],
      scenes: [],
      completedEpisodes: {
        1: {
          episodeNumber: 1,
          totalEpisodes: 3,
          episodeTitle: 'Ep 1',
          endingCliffhanger: 'Amplop terbuka',
          characters: [
            {
              id: 'c1',
              projectId: 'proj_series_1',
              name: 'Alya',
              appearance: 'Wanita 26 tahun',
              clothing: 'Blazer navy',
              personality: 'Tegas',
              role: 'Protagonis',
              photoReference: fakeDataUrl,
              consistencyAnchors: ['Blazer navy'],
            },
          ],
          scenes: [],
          masterStoryboardImagePrompt: { task: 'ep1_img_json' },
          masterStoryboardVideoPrompt: { task: 'ep1_vid_json' },
          storyboardRenderedImage: fakeDataUrl,
          generatedAt: new Date().toISOString(),
        },
      },
      selectedIdea: {
        id: 'idea_1',
        title: 'Mini-Seri 3 Episode',
        hook: 'Hook',
        premise: 'Premise',
        synopsis: 'Synopsis',
        storyBeats: [],
        conflict: 'Conflict',
        ending: 'Ending',
        estimatedDuration: '15s',
        visualStyle: 'cinematic_realistic',
        suggestedLocation: 'Kantor',
        localizationNotes: 'ID',
        creativeRationale: 'Viral',
        categoryId: 'microdrama',
        saved: true,
        modelReferenceImage: fakeDataUrl,
        coStarReferenceImage: fakeDataUrl,
        createdAt: new Date().toISOString(),
      },
      status: 'completed',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const stripped = stripProjectImagesForHistory(proj as any);
    expect(stripped.modelReferenceImage).toBeUndefined();
    expect(stripped.coStarReferenceImage).toBeUndefined();
    expect(stripped.storyboardRenderedImage).toBeUndefined();
    expect(stripped.selectedIdea?.coStarReferenceImage).toBeUndefined();
    expect(stripped.characters[0].photoReference).toBeUndefined();
    expect(stripped.characters[1].photoReference).toBeUndefined();
    expect(stripped.completedEpisodes?.[1]?.storyboardRenderedImage).toBeUndefined();
    expect(stripped.completedEpisodes?.[1]?.characters?.[0]?.photoReference).toBeUndefined();
    // Preserves multi-episode prompt JSONs 100%!
    expect(stripped.completedEpisodes?.[1]?.masterStoryboardImagePrompt).toEqual({
      task: 'ep1_img_json',
    });
    expect(stripped.completedEpisodes?.[1]?.masterStoryboardVideoPrompt).toEqual({
      task: 'ep1_vid_json',
    });
  });

  it('provides curated Microdrama subcategories, cultural presets, and varied title/dialogue directives strictly isolated to microdrama', () => {
    const microdramaCat = CONTENT_CATEGORIES.find((c) => c.id === 'microdrama');
    expect(microdramaCat).toBeDefined();
    expect(microdramaCat.subcategories).toHaveLength(10);
    const subIds = microdramaCat.subcategories.map((s) => s.id);
    expect(subIds).toEqual([
      'microdrama-romance',
      'microdrama-thriller',
      'microdrama-family',
      'microdrama-social',
      'microdrama-betrayal',
      'microdrama-ceo-office',
      'microdrama-contract-wedding',
      'microdrama-inlaws-household',
      'microdrama-sacrifice-letter',
      'microdrama-reunion-secondchance',
    ]);

    expect(MICRODRAMA_CULTURAL_STYLE_PRESETS.map((p) => p.id)).toEqual([
      'indonesia_modern',
      'korean_drama_realistic',
    ]);
    expect(normalizeMicrodramaCulturalStylePreset('korean_drama_realistic', 'microdrama')).toBe(
      'korean_drama_realistic'
    );
    // Strict category isolation: non-microdrama categories never activate K-drama preset
    expect(normalizeMicrodramaCulturalStylePreset('korean_drama_realistic', 'time-travel')).toBe(
      'indonesia_modern'
    );
    expect(
      buildMicrodramaCulturalStyleDirective({
        categoryId: 'time-travel',
        culturalStylePreset: 'korean_drama_realistic',
      })
    ).toBe('');

    const kdramaIdeasDir = buildEpisodicIdeasDirective({
      categoryId: 'microdrama',
      totalEpisodes: 3,
      culturalStylePreset: 'korean_drama_realistic',
    });
    expect(kdramaIdeasDir).toContain('KOREAN-STYLE REALISTIC LIVE-ACTION MICRODRAMA PRODUCTION STANDARD');
    expect(kdramaIdeasDir).toContain('RULE 3B (TITLE VARIATION)');
    expect(kdramaIdeasDir).toContain('RULE 3C (FLEXIBLE STORYTELLING VOICE)');
    expect(kdramaIdeasDir).toContain('DO NOT default every story to a billionaire luxury penthouse');
  });

  it('compiles Phase 3 Character Turnaround Sheet Prompts and Phase 5 Per-Scene 6-8s Video Prompts with Speaker→Listener attribution, visible-only character filtering, and anti-wrong-lipsync', () => {
    const characters = [
      {
        id: 'ch_1',
        projectId: 'p1',
        name: 'Ji-eun',
        role: 'Protagonis',
        appearance: '26-year-old Korean woman, oval face, shoulder-length dark brown hair',
        clothing: 'Tailored cream trench coat and black blouse',
        personality: 'Tenang namun tegas',
        consistencyAnchors: ['Silver wristwatch'],
        englishAnchor:
          'Ji-eun, a 26-year-old Korean woman with a soft oval face, natural fair Korean skin tone, neat shoulder-length dark brown hair, wearing a tailored cream trench coat over a black silk blouse',
      },
      {
        id: 'ch_2',
        projectId: 'p1',
        name: 'Joon-ho',
        role: 'Lawan Main / CEO',
        appearance: '29-year-old Korean man, sharp jawline, side-parted black hair',
        clothing: 'Charcoal business suit',
        personality: 'Dingin dan penuh rahasia',
        consistencyAnchors: ['Platinum cufflinks'],
        englishAnchor:
          'Joon-ho, a 29-year-old Korean man with a defined oval face, natural fair-to-medium Korean skin tone, neat black side-parted hair, wearing a charcoal tailored business suit',
      },
    ];

    const sheets = buildCharacterTurnaroundSheetPrompts({
      characters,
      categoryId: 'microdrama',
      culturalStylePreset: 'korean_drama_realistic',
      hasModelImg: true,
      hasCoStarImg: true,
    });

    expect(sheets.items).toHaveLength(2);
    expect(sheets.items[0].promptText).toContain('full-body character turnaround sheet');
    expect(sheets.items[0].promptText).toContain('front view, back view, left side view, right side view');
    expect(sheets.items[0].promptText).toContain('happy facial expression, sad facial expression, angry facial expression, surprised facial expression');
    expect(sheets.items[0].promptText).toContain('South Korean live-action drama actor');
    expect(sheets.items[0].promptText).toContain('IMAGE_A');
    expect(sheets.items[1].promptText).toContain('IMAGE_COSTAR');
    expect(sheets.copyAllText).toContain('CHARACTER 1 DESIGN SHEET');
    expect(sheets.copyAllText).toContain('CHARACTER 2 DESIGN SHEET');

    const scenes = [
      {
        id: 's1',
        projectId: 'p1',
        sceneNumber: 1,
        beatTitle: 'Konfrontasi di Koridor Kantor',
        purpose: 'Hook pembuka',
        summary: 'Joon-ho menghadang Ji-eun di koridor kantor Seoul.',
        englishAction:
          'Medium two-shot in modern Seoul glass office corridor as Joon-ho steps in front of Ji-eun holding a sealed resignation envelope',
        dialogue: 'Joon-ho → Ji-eun: "Mengapa kau menyembunyikan identitas aslimu dariku?"',
        camera: {
          shot: 'Medium Two-Shot',
          angle: 'Over-the-shoulder',
          movement: 'Slow cinematic push-in',
          framing: 'Vertical 9:16 composition',
        },
        lighting: 'Soft evening office corridor key light',
        location: { environmentType: 'urban', description: 'Seoul office', timeOfDay: 'Evening', weather: 'Clear' },
        characterActions: 'Joon-ho berbicara pada Ji-eun',
        props: ['Sealed envelope'],
        continuityAnchors: [],
        imagePrompt: '',
        videoPrompt: '',
        negativePrompt: '',
        locked: false,
      },
      {
        id: 's2',
        projectId: 'p1',
        sceneNumber: 2,
        beatTitle: 'Reaksi Diam Ji-eun Sendirian',
        purpose: 'Solo close-up tanpa Joon-ho',
        summary: 'Close-up wajah Ji-eun menatap surat itu sendirian di dalam lift.',
        englishAction:
          'Tight emotional close-up on Ji-eun alone inside elevator looking down at the stamped seal with restrained tears',
        dialogue: '',
        camera: {
          shot: 'Tight Close-Up',
          angle: 'Eye-level',
          movement: 'Controlled static hold',
          framing: 'Vertical 9:16 center portrait',
        },
        lighting: 'Warm overhead elevator light',
        location: { environmentType: 'urban', description: 'Elevator', timeOfDay: 'Evening', weather: 'Clear' },
        characterActions: 'Ji-eun menatap amplop sendirian',
        props: ['Sealed envelope'],
        continuityAnchors: [],
        imagePrompt: '',
        videoPrompt: '',
        negativePrompt: '',
        locked: false,
      },
    ];

    const clipsBatch = buildIndividualSceneVideoPromptsBatch({
      scenes,
      characters,
      worldBible: {
        id: 'wb1',
        projectId: 'p1',
        name: 'Seoul Corporate Tower',
        environmentType: 'urban',
        description: 'Kantor modern Seoul',
        englishEnvironment: 'Modern Seoul corporate headquarters with glass corridors and warm architectural lighting',
        timeOfDay: 'Evening',
        weather: 'Clear',
        props: ['Envelope'],
        rules: [],
        moodAndTone: 'Suspenseful romantic drama',
        colorPalette: ['#111827', '#F59E0B'],
      },
      aspectRatio: '9:16',
      totalSeconds: 60,
      categoryId: 'microdrama',
      culturalStylePreset: 'korean_drama_realistic',
      targetModel: 'kling-3-0',
      includeVoiceover: true,
    });

    expect(clipsBatch.clipDurationSeconds).toBe(8);
    expect(clipsBatch.items).toHaveLength(2);
    // Scene 1: both Joon-ho & Ji-eun visible, Joon-ho → Ji-eun active speaker lip-sync + silent listener guardrail!
    expect(clipsBatch.items[0].visibleCharacters).toEqual(['Ji-eun', 'Joon-ho']);
    expect(clipsBatch.items[0].speakerAttribution).toContain('Joon-ho → Ji-eun');
    expect(clipsBatch.items[0].promptText).toContain('Active-Speaker Lip-Sync Guardrail: ONLY Joon-ho moves their lips');
    expect(clipsBatch.items[0].promptText).toContain('Ji-eun responds naturally through eye contact');
    expect(clipsBatch.items[0].promptText).toContain('NO voice-over narrator, NO subtitles');

    // Scene 2: ONLY Ji-eun is visible (Joon-ho is NOT injected into solo elevator shot!)
    expect(clipsBatch.items[1].visibleCharacters).toEqual(['Ji-eun']);
    expect(clipsBatch.items[1].promptText).toContain('Ji-eun, a 26-year-old Korean woman');
    expect(clipsBatch.items[1].promptText).not.toContain('Joon-ho, a 29-year-old Korean man');
  });
});
