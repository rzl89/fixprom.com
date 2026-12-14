// @ts-nocheck
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES, getArchetypeLabels } from '@/context-engine';
import {
  SCIENTIFIC_RESEARCH_GROUNDED_CATEGORIES,
  STORYTELLING_DOPAMINE_CATEGORIES,
  CINEMATIC_REFERENCE_VISUAL_TRANSLATOR_CONTRACT,
  STATIC_STORYTELLING_WOW_CONTRACT,
  STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT,
  STATIC_WHAT_IF_INFINITE_PROBABILITY_CONTRACT,
  buildUserPrimaryBriefDirective,
  classifyUserBriefDepth,
  getCategoryScientificResearchLens,
  isInfiniteProbabilityWhatIfCategory,
  isScientificResearchCategory,
  isStorytellingCategory,
} from '@/lib/flowstoryboard/user-brief-grounding.mjs';
import { DEFAULT_CATEGORY_PROMPTS, buildCameraModeDirective } from '@/lib/flowstoryboard/category-defaults.mjs';
import {
  TIME_TRAVEL_LOCATIONS,
  buildTimeTravelLocationDirective,
} from '@/data/time-travel-locations.mjs';
import {
  buildEnhanceIdeaPrompts,
  buildStaticFirstIdeasSystemPrompt,
  buildStaticFirstStorySystemPrompt,
  buildTimeTravelLocationsPrompt,
} from '../../api/generate.js';
import { buildPanelTimelineSpec } from '@/lib/flowstoryboard/video-duration.mjs';
import { compileCanonicalStoryboardBlueprint } from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import {
  buildCategoryViralArcDirective,
  getCategoryNarrativeTaxonomy,
} from '@/lib/flowstoryboard/category-viral-presets.mjs';
import {
  buildVisionIdeasDirective,
  buildVisionStoryDirective,
} from '@/lib/flowstoryboard/category-media-rules.mjs';
import { getIdeaEnhancementDirection } from '@/lib/diversity-engine';
import { VIRAL_ENGAGEMENT_RUBRIC_V3 } from '@/lib/flowstoryboard/prompt-engine-registry.mjs';

const EXPECTED_12_SCIENTIFIC_CATEGORIES = [
  'educational-facts',
  'satisfying-restoration',
  'howto-science',
  'howto-cooking',
  'howto-diy',
  'howto-survival',
  'howto-repair',
  'howto-home-hacks',
  'howto-gardening',
  'howto-outdoor',
  'howto-art',
  'howto-productivity',
];

const EXPECTED_14_STORYTELLING_CATEGORIES = [
  'time-travel',
  'stickman',
  'pov-experience',
  'relatable-animated',
  'microdrama',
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

describe('Priority #1 User Primary Brief, Scoped Research & Storytelling Wow-Dopamine Engine (A1–A4)', () => {
  it('classifies empty, short seed keywords, and detailed user descriptions accurately', () => {
    expect(classifyUserBriefDepth('   ').depth).toBe('none');
    expect(classifyUserBriefDepth('Restorasi jam tangan').depth).toBe('seed_keywords');
    expect(
      classifyUserBriefDepth(
        'Vlogger bertemu petani garam Majapahit sedang menguapkan air laut di pesisir Gresik abad ke-14'
      ).depth
    ).toBe('detailed_brief');
  });

  it('scopes scientific & latest research strictly to 12 factual categories and exempts all 19 creative/what-if categories (A1/A3)', () => {
    expect(CONTENT_CATEGORIES.length).toBe(31);
    expect(SCIENTIFIC_RESEARCH_GROUNDED_CATEGORIES.size).toBe(12);
    expect(STORYTELLING_DOPAMINE_CATEGORIES.size).toBe(14);
    expect(isScientificResearchCategory('time-travel')).toBe(false);
    expect(isScientificResearchCategory('what-if')).toBe(false);
    expect(isInfiniteProbabilityWhatIfCategory('what-if')).toBe(true);
    expect(isStorytellingCategory('time-travel')).toBe(true);

    for (const id of EXPECTED_12_SCIENTIFIC_CATEGORIES) {
      expect(isScientificResearchCategory(id)).toBe(true);
      expect(isStorytellingCategory(id)).toBe(false);
      expect(getCategoryScientificResearchLens(id).length).toBeGreaterThan(35);

      const emptyDirective = buildUserPrimaryBriefDirective({
        userBrief: '',
        categoryId: id,
        stage: 'ideas',
      });
      expect(emptyDirective).toContain('SCIENTIFIC FACTS & LATEST RESEARCH GROUNDING');

      const withBrief = buildUserPrimaryBriefDirective({
        userBrief: 'Mengapa langit berwarna biru dan kemerahan saat senja',
        categoryId: id,
        stage: 'storyboard',
      });
      expect(withBrief).toContain('PRIORITY #1 USER PRIMARY IDEA & DESCRIPTION BRIEF');
      expect(withBrief).toContain('SCIENTIFIC FACTS & LATEST RESEARCH DEVELOPMENT');
    }

    const exemptCategories = CONTENT_CATEGORIES.map((c) => c.id).filter(
      (id) => !EXPECTED_12_SCIENTIFIC_CATEGORIES.includes(id)
    );
    expect(exemptCategories.length).toBe(19);

    for (const exemptId of exemptCategories) {
      expect(isScientificResearchCategory(exemptId)).toBe(false);
      expect(getCategoryScientificResearchLens(exemptId)).toBe('');

      const emptyDirective = buildUserPrimaryBriefDirective({
        userBrief: '',
        categoryId: exemptId,
        stage: 'ideas',
      });
      expect(emptyDirective).not.toContain('SCIENTIFIC FACTS & LATEST RESEARCH');

      const exemptWithBrief = buildUserPrimaryBriefDirective({
        userBrief: 'Bos kantor tiba-tiba menyamar menjadi kurir paket demi menguji kejujuran karyawan baru',
        categoryId: exemptId,
        stage: 'storyboard',
      });
      expect(exemptWithBrief).toContain('PRIORITY #1 USER PRIMARY IDEA & DESCRIPTION BRIEF');
      expect(exemptWithBrief).not.toContain('SCIENTIFIC FACTS & LATEST RESEARCH DEVELOPMENT');
    }
  });

  it('activates Storytelling Wow/Hyperbole/Dopamine & Camera/Subject lock across all 14 storytelling categories with child-safe whimsical register on kids-animation (A1–A3)', () => {
    for (const storyId of EXPECTED_14_STORYTELLING_CATEGORIES) {
      expect(isStorytellingCategory(storyId)).toBe(true);

      const emptyIdeas = buildUserPrimaryBriefDirective({
        userBrief: '',
        categoryId: storyId,
        stage: 'ideas',
      });
      expect(emptyIdeas).toContain('STORYTELLING WOW-FACTOR, HYPERBOLE & DOPAMINE ENGINE');
      expect(emptyIdeas).toContain('tidak disangka seperti itu');
      expect(emptyIdeas).not.toContain('SCIENTIFIC FACTS & LATEST RESEARCH');

      const withBriefStory = buildUserPrimaryBriefDirective({
        userBrief: 'Kucing kampung memakai kacamata hitam menjadi manajer kafe rahasia tengah malam',
        categoryId: storyId,
        stage: 'storyboard',
      });
      expect(withBriefStory).toContain('STORYTELLING WOW-FACTOR, CAMERA/SUBJECT LOCK & DOPAMINE AMPLIFICATION');
      expect(withBriefStory).toContain('wow... tidak disangka seperti itu!');
      expect(withBriefStory).not.toContain('SCIENTIFIC FACTS & LATEST RESEARCH');

      if (storyId === 'kids-animation') {
        expect(emptyIdeas).toContain('child-safe');
        expect(withBriefStory).toContain('child-safe');
      }
    }

    // Commercial & non-storytelling exempt categories keep empty directive on blank brief
    expect(
      buildUserPrimaryBriefDirective({ userBrief: '', categoryId: 'product-story', stage: 'ideas' })
    ).toBe('');
  });

  it('enforces A2 100% multi-card premise fidelity on both scientific and what-if categories', () => {
    const sciDirective = buildUserPrimaryBriefDirective({
      userBrief: 'Ekspedisi lubang biru terdalam di laut dan tekanan hidrostatik ekstrem pada penyelam',
      categoryId: 'educational-facts',
      stage: 'ideas',
      ideaCount: 3,
    });
    expect(sciDirective).toContain('MULTI-IDEA PREMISE FIDELITY (3 ideas)');
    expect(sciDirective).toContain('ALL 3 generated ideas MUST stay 100% faithful');
    expect(sciDirective).toContain('0-3s opening Hook angle');

    const whatIfDirective = buildUserPrimaryBriefDirective({
      userBrief: 'Manusia membangun peradaban di dalam dimensi kuantum ala Ant-Man',
      categoryId: 'what-if',
      stage: 'ideas',
      ideaCount: 3,
    });
    expect(whatIfDirective).toContain('MULTI-IDEA PREMISE FIDELITY (3 ideas)');
    expect(whatIfDirective).toContain('a different direct consequence or explanatory angle within the same single hypothetical condition');
    expect(whatIfDirective).toContain('the clearest explanatory evidence or answer');
    expect(whatIfDirective).toContain('WHAT-IF DIRECT CONSEQUENCE DEVELOPMENT');
    expect(whatIfDirective).toContain('WHAT-IF REFERENCE BOUNDARY');
    expect(whatIfDirective).not.toContain('INFINITE PROBABILITY');
    expect(whatIfDirective).not.toContain('CINEMATIC REFERENCE VISUAL TRANSLATOR');
    expect(whatIfDirective).not.toContain('SCIENTIFIC FACTS & LATEST RESEARCH');
  });

  it('supports A1 hybrid preset blending when Time Travel locationId is selected, and 100% creative user epoch lock without rigid research constraints when locationId is empty', () => {
    const blended = buildTimeTravelLocationDirective({
      categoryId: 'time-travel',
      locationId: 'majapahit_trowulan_1350',
      userBrief: 'Vlogger mencicipi olahan rempah dan menukar uang kepeng di pasar keramik kuno',
      stage: 'ideas',
    });
    expect(blended).toContain('Trowulan');
    expect(blended).toContain('PADUKAN DENGAN DESKRIPSI USER');
    expect(blended).toContain('uang kepeng');

    const customEpoch = buildTimeTravelLocationDirective({
      categoryId: 'time-travel',
      locationId: '',
      userBrief: 'Vlogger bertemu kelompok pemburu zaman es Plesistosen dekat mammuth berbulu',
      stage: 'storyboard',
    });
    expect(customEpoch).toContain('USER-BRIEF TIME-TRAVEL ERA, SUBJECT & WOW-IMAGINATION LOCK');
    expect(customEpoch).toContain('mammuth berbulu');
    expect(customEpoch).not.toContain('paleontological');
  });

  it('embeds STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT for science/thought_experiment and STATIC_STORYTELLING_WOW_CONTRACT for storytelling with byte-identical KV prefixes', () => {
    const sciIdeasA = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'thought_experiment',
      effectiveIdeasPrompt: 'Explore realistic physics and Earth systems.',
    });
    const sciIdeasB = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'thought_experiment',
      effectiveIdeasPrompt: 'Explore realistic physics and Earth systems.',
      timeTravelIdeasLocationDirective: 'Dynamic tail change A',
    });
    expect(sciIdeasA.staticPrefix).toContain(STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT);
    expect(sciIdeasA.staticPrefix).toBe(sciIdeasB.staticPrefix);

    const storyIdeasA = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'storytelling',
      effectiveIdeasPrompt: 'Craft high-dopamine storytelling.',
    });
    const storyIdeasB = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'storytelling',
      effectiveIdeasPrompt: 'Craft high-dopamine storytelling.',
      cameraModeIdeasDirective: 'Dynamic camera tail B',
    });
    expect(storyIdeasA.staticPrefix).toContain(STATIC_STORYTELLING_WOW_CONTRACT);
    expect(storyIdeasA.staticPrefix).not.toContain('SCIENTIFIC FACTS & LATEST RESEARCH');
    expect(storyIdeasA.staticPrefix).toBe(storyIdeasB.staticPrefix);

    const storyBoardA = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      storyArchetype: 'storytelling',
      categoryId: 'microdrama',
      effectiveStoryboardPrompt: 'High-dopamine storytelling storyboard.',
      totalSec: 15,
      timelineSpec: buildPanelTimelineSpec(15, 8),
    });
    const storyBoardB = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      storyArchetype: 'storytelling',
      categoryId: 'microdrama',
      effectiveStoryboardPrompt: 'High-dopamine storytelling storyboard.',
      totalSec: 30,
      timelineSpec: buildPanelTimelineSpec(30, 8),
    });
    expect(storyBoardA.staticPrefix).toContain(STATIC_STORYTELLING_WOW_CONTRACT);
    expect(storyBoardA.staticPrefix).not.toContain('SCIENTIFIC FACTS & LATEST RESEARCH');
    expect(storyBoardA.staticPrefix).toBe(storyBoardB.staticPrefix);
  });

  it('removes the Salin Teks (Midjourney/Flux) button and subtitle reference while preserving Salin JSON Gambar (A4)', () => {
    const uiSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/studio/StoryboardResultPanel.tsx'),
      'utf-8'
    );
    expect(uiSource).not.toContain('Salin Teks (Midjourney/Flux)');
    expect(uiSource).not.toContain('Flux, atau Midjourney');
    expect(uiSource).not.toContain('generateStoryboardNaturalPrompt');
    expect(uiSource).toContain('Salin JSON Gambar');
    expect(uiSource).toContain('Tempel langsung ke Gemini, ChatGPT, atau Google Flow.');
  });

  it('removes Ide dioptimalkan badge and aligns Idea Studio enhance_idea & Time Travel regenerator payloads with Generate Ide AI', () => {
    const studioSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/idea-studio-page.tsx'),
      'utf-8'
    );
    expect(studioSource).not.toContain('Ide dioptimalkan');
    expect(studioSource).not.toContain('ideaEnhancedBadge');
    expect(studioSource).toContain('dialogueMode,');
    expect(studioSource).toContain('tropeArchetype: effectiveTropeArchetype');
    expect(studioSource).toContain('cliffhangerStyle: effectiveCliffhangerStyle');
    expect(studioSource).toContain('timeTravelLocationId:');
    expect(studioSource).toContain('userBrief: additionalTheme.trim() || undefined');
  });

  it('buildEnhanceIdeaPrompts preserves the idea anchor while enabling category-aware creative variation and same-account anti-repetition', () => {
    const storyEnhance = buildEnhanceIdeaPrompts({
      rawIdea: 'Kameramen masuk ke ruang mesin Titanic tepat 10 menit sebelum tabrakan gunung es',
      categoryId: 'time-travel',
      cameraMode: 'cinematic_third_person',
      dialogueMode: 'character_dialogue',
      tropeArchetype: 'secret_identity',
      cliffhangerStyle: 'shock_reveal',
      timeTravelLocationId: 'world_titanic_1912',
      creativeDirection: {
        id: 'unexpected-witness',
        label: 'Sudut Saksi Tak Terduga',
        instruction: 'Gunakan sudut saksi yang mengubah pemahaman penonton.',
      },
      ideaMemory: {
        recentIdeas: [{
          categoryId: 'time-travel',
          title: 'Konsep sebelumnya tentang ruang mesin kapal',
          hook: 'Satu petunjuk mengubah semuanya',
          premise: 'Seorang kru menemukan catatan tersembunyi di ruang mesin.',
          conflict: 'Kru berbeda pendapat soal arti catatan itu.',
        }],
      },
    });
    expect(storyEnhance.systemPrompt).not.toContain(STATIC_STORYTELLING_WOW_CONTRACT);
    expect(storyEnhance.systemPrompt).toContain('Do not force one universal formula');
    expect(storyEnhance.systemPrompt).toContain('Category framework:');
    expect(storyEnhance.systemPrompt).toContain('MODE KAMERA WAJIB: SINEMATIK ORANG KETIGA');
    expect(storyEnhance.systemPrompt).toContain('Titanic');
    expect(storyEnhance.userMsg).toContain('USER IDEA ANCHOR');
    expect(storyEnhance.userMsg).toContain('CREATIVE REBUILD PERMISSION');
    expect(storyEnhance.userMsg).toContain('Direction ID: unexpected-witness');
    expect(storyEnhance.userMsg).toContain('SAME-ACCOUNT PREVIOUS IDEAS');
    expect(storyEnhance.userMsg).toContain('Konsep sebelumnya tentang ruang mesin kapal');
    expect(storyEnhance.userMsg).toContain('CHARACTER-TO-CHARACTER DIALOGUE ONLY');
    expect(storyEnhance.userMsg).toContain('cinematic_third_person');
    expect(storyEnhance.systemPrompt).toContain('Do NOT force a fixed 3–5 sentence template');

    const sciEnhance = buildEnhanceIdeaPrompts({
      rawIdea: 'Apa jadinya kalau gravitasi Bumi melemah setengahnya selama 10 detik dan penjelasannya secara sains',
      categoryId: 'educational-facts',
    });
    expect(sciEnhance.systemPrompt).not.toContain(STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT);
    expect(sciEnhance.systemPrompt).toContain(CINEMATIC_REFERENCE_VISUAL_TRANSLATOR_CONTRACT);
    expect(sciEnhance.userMsg).toContain('FACTUAL / SCIENTIFIC CATEGORY GUARDRAILS');
    expect(sciEnhance.userMsg).toContain('FACTUAL / SCIENTIFIC CATEGORY GUARDRAILS');
    expect(sciEnhance.userMsg).toContain('Research lens:');

    const quantumEnhance = buildEnhanceIdeaPrompts({
      rawIdea: 'bagaimana jika manusia hidup dalam dunia kuantum seperti pada film antman',
      categoryId: 'what-if',
    });
    expect(quantumEnhance.systemPrompt).toContain(STATIC_WHAT_IF_INFINITE_PROBABILITY_CONTRACT);
    expect(quantumEnhance.systemPrompt).not.toContain(CINEMATIC_REFERENCE_VISUAL_TRANSLATOR_CONTRACT);
    expect(quantumEnhance.systemPrompt).toContain('immediate and first-order consequences');
    expect(quantumEnhance.systemPrompt).toContain('FACTS, ASSUMPTIONS, AND IMAGINATION MUST BE DISTINCT');
    expect(quantumEnhance.userMsg).toContain('WHAT-IF CATEGORY GUARDRAILS');
    expect(quantumEnhance.userMsg).not.toContain('Selected Camera Mode');
  });

  it('keeps What-If enhancement independent from saved camera-mode preferences', () => {
    const whatIfEnhance = buildEnhanceIdeaPrompts({
      rawIdea: 'Bagaimana jika gravitasi Bumi hilang selama 10 detik?',
      categoryId: 'what-if',
      cameraMode: 'vlog_host',
    });
    expect(whatIfEnhance.systemPrompt).toContain('WHAT-IF EXPLANATORY CAMERA');
    expect(whatIfEnhance.systemPrompt).not.toContain('MODE KAMERA & INTERAKSI WAJIB: VLOG HOST');
    expect(whatIfEnhance.userMsg).not.toContain('Selected Camera Mode');
  });

  it('keeps What-If ideation and storyboard neutral even when a saved camera mode is present', () => {
    const whatIfIdeaCamera = buildCameraModeDirective({
      cameraMode: 'vlog_host',
      categoryId: 'what-if',
      stage: 'ideas',
    });
    expect(whatIfIdeaCamera).toContain('WHAT-IF EXPLANATORY CAMERA');
    expect(whatIfIdeaCamera).not.toContain('VLOG HOST ON-CAMERA');

    const whatIfStoryCamera = buildCameraModeDirective({
      cameraMode: 'first_person_pov',
      categoryId: 'what-if',
      stage: 'storyboard',
    });
    expect(whatIfStoryCamera).toContain('WHAT-IF EXPLANATORY VISUAL COVERAGE');
    expect(whatIfStoryCamera).not.toContain('FIRST-PERSON POV VLOGGER');

    const timeTravelCamera = buildCameraModeDirective({
      cameraMode: 'vlog_host',
      categoryId: 'time-travel',
      stage: 'ideas',
    });
    expect(timeTravelCamera).toContain('MODE KAMERA & INTERAKSI WAJIB: VLOG HOST');
  });

  it('keeps the empty-topic What-If path grounded and removes universal re-hook requirements', () => {
    const emptyWhatIf = buildUserPrimaryBriefDirective({
      userBrief: '',
      categoryId: 'what-if',
      stage: 'storyboard',
    });
    expect(emptyWhatIf).toContain('WHAT-IF GROUNDED EXPLANATORY ENGINE');
    expect(emptyWhatIf).toContain('immediate and first-order consequences');
    expect(emptyWhatIf).not.toContain('INFINITE PROBABILITY');
    expect(emptyWhatIf).not.toContain('immersive alternate reality engine');

    const whatIfIdeas = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'thought_experiment',
      categoryId: 'what-if',
      effectiveIdeasPrompt: 'One hypothetical change, one direct consequence.',
    });
    expect(whatIfIdeas.staticPrefix).not.toContain(VIRAL_ENGAGEMENT_RUBRIC_V3);
  });

  it('forces the What-If camera to automatic in the main API and hides the camera UI only for that category', () => {
    const apiSource = fs.readFileSync(path.resolve(process.cwd(), 'api/generate.js'), 'utf-8');
    expect(apiSource).toContain("const resolvedCameraMode = categoryId === 'what-if' ? 'auto' : normalizeCameraMode(rawCameraMode);");
    expect(apiSource).toContain("const resolvedStoryCameraMode = ideaCatId === 'what-if'");
    expect(apiSource).toContain("const midVideoBeatDirective = categoryId === 'what-if'");
    expect(apiSource).toContain('Tidak ada re-hook atau twist wajib; gunakan tahap penjelasan sebab-akibat dan jawaban langsung terhadap pertanyaan.');
    expect(apiSource).toContain('Mid-Video Re-Hook / Twist Window: ${midTwistWindowLabel}');

    const ideaStudioSource = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/idea-studio-page.tsx'), 'utf-8');
    expect(ideaStudioSource).toContain("{activeCategory.id !== 'what-if' && (");

    const quickStudioSource = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/flowstoryboard/mcp-quick-studio-widget.mjs'), 'utf-8');
    expect(quickStudioSource).toContain("if (state.categoryId !== 'what-if')");
  });
  it('selects creative directions that fit storytelling, factual, tutorial, and commercial categories', () => {
    const storyDirection = getIdeaEnhancementDirection('microdrama', () => 0);
    const factualDirection = getIdeaEnhancementDirection('educational-facts', () => 0);
    const howtoDirection = getIdeaEnhancementDirection('howto-diy', () => 0);
    const commercialDirection = getIdeaEnhancementDirection('product-story', () => 0);
    expect(storyDirection.id).toBe('consequence-chain');
    expect(factualDirection.id).toBe('misconception-check');
    expect(howtoDirection.id).toBe('diagnosis-first');
    expect(commercialDirection.id).toBe('buyer-objection');
    expect(new Set([
      storyDirection.id,
      factualDirection.id,
      howtoDirection.id,
      commercialDirection.id,
    ]).size).toBe(4);
  });

  it('uses grounded cause-and-effect rules for What-If Static-First prefixes and storyboards', () => {
    const whatIfIdeasA = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'thought_experiment',
      categoryId: 'what-if',
      effectiveIdeasPrompt: 'Explain a single hypothetical change.',
    });
    const whatIfIdeasB = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'thought_experiment',
      categoryId: 'what-if',
      effectiveIdeasPrompt: 'Explain a single hypothetical change.',
      cameraModeIdeasDirective: 'Dynamic camera tail C',
    });
    expect(whatIfIdeasA.staticPrefix).toContain(STATIC_WHAT_IF_INFINITE_PROBABILITY_CONTRACT);
    expect(whatIfIdeasA.staticPrefix).not.toContain(CINEMATIC_REFERENCE_VISUAL_TRANSLATOR_CONTRACT);
    expect(whatIfIdeasA.staticPrefix).toContain('immediate and first-order consequences');
    expect(whatIfIdeasA.staticPrefix).toContain('FACTS, ASSUMPTIONS, AND IMAGINATION MUST BE DISTINCT');
    expect(whatIfIdeasA.staticPrefix).not.toContain('INFINITE IMAGINATIVE PROBABILITY');
    expect(whatIfIdeasA.staticPrefix).not.toContain('detonate a surprising second-layer probability or twist');
    expect(whatIfIdeasA.staticPrefix).toBe(whatIfIdeasB.staticPrefix);

    const whatIfStoryA = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      storyArchetype: 'thought_experiment',
      categoryId: 'what-if',
      effectiveStoryboardPrompt: 'Grounded What-If storyboard.',
      totalSec: 15,
      timelineSpec: buildPanelTimelineSpec(15, 8),
    });
    const whatIfStoryB = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      storyArchetype: 'thought_experiment',
      categoryId: 'what-if',
      effectiveStoryboardPrompt: 'Grounded What-If storyboard.',
      totalSec: 30,
      timelineSpec: buildPanelTimelineSpec(30, 8),
    });
    expect(whatIfStoryA.staticPrefix).toContain(STATIC_WHAT_IF_INFINITE_PROBABILITY_CONTRACT);
    expect(whatIfStoryA.staticPrefix).not.toContain(CINEMATIC_REFERENCE_VISUAL_TRANSLATOR_CONTRACT);
    expect(whatIfStoryA.staticPrefix).toContain('8-PANEL GROUNDED WHAT-IF EXPLANATORY ARC');
    expect(whatIfStoryA.staticPrefix).toContain('DIRECT ANSWER');
    expect(whatIfStoryA.staticPrefix).toContain('FACT / ASSUMPTION / UNCERTAINTY');
    expect(whatIfStoryA.staticPrefix).not.toContain('INFINITE-PROBABILITY ARC');
    expect(whatIfStoryA.staticPrefix).not.toContain('Peak Hyperbolic Spectacle');
    expect(whatIfStoryA.staticPrefix).toBe(whatIfStoryB.staticPrefix);

    expect(DEFAULT_CATEGORY_PROMPTS['what-if'].creativeFramework).toContain('dampak langsung');
    expect(DEFAULT_CATEGORY_PROMPTS['what-if'].customDirective).toContain('jawaban ringkas');
    expect(DEFAULT_CATEGORY_PROMPTS['what-if'].negativePrompt).toContain('unrelated subplot');
  });

  it('aligns buildTimeTravelLocationsPrompt & TIME_TRAVEL_LOCATIONS with mega-iconic, unexpected curiosity events and >= 70% Indonesia ratio', () => {
    const ttPrompt = buildTimeTravelLocationsPrompt({
      requestedGroup: 'world_history_future',
      targetLocCount: 6,
      existingTitles: ['Pasar Ramai Pompeii'],
      userBrief: 'momen tepat sebelum bencana besar',
      cameraMode: 'first_person_pov',
    });
    expect(ttPrompt.systemPrompt).toContain('Titanic');
    expect(ttPrompt.systemPrompt).toContain('Apollo 11');
    expect(ttPrompt.systemPrompt).toContain('Pompeii');
    expect(ttPrompt.systemPrompt).toContain('Colosseum');
    expect(ttPrompt.systemPrompt).toContain('Ziggurat of Ur');
    expect(ttPrompt.systemPrompt).toContain('LARANGAN KERAS');
    expect(ttPrompt.systemPrompt).toContain('wow... tidak disangka seperti itu!');
    expect(ttPrompt.systemPrompt).not.toContain('historical archaeologist');
    expect(ttPrompt.userMsg).toContain('first_person_pov');
    expect(ttPrompt.userMsg).toContain('momen tepat sebelum bencana besar');

    const indoLocations = TIME_TRAVEL_LOCATIONS.filter((l) => l.region === 'Indonesia');
    expect(indoLocations.length / TIME_TRAVEL_LOCATIONS.length).toBeGreaterThanOrEqual(0.7);
    expect(TIME_TRAVEL_LOCATIONS.some((l) => l.id === 'folklore_roro_jonggrang_prambanan')).toBe(true);
    expect(TIME_TRAVEL_LOCATIONS.some((l) => l.id === 'majapahit_trowulan_1350')).toBe(true);
    expect(TIME_TRAVEL_LOCATIONS.some((l) => l.id === 'world_titanic_1912')).toBe(true);
    expect(TIME_TRAVEL_LOCATIONS.some((l) => l.id === 'world_apollo11_1969')).toBe(true);
  });

  it('enforces natural Indonesian anti-translationese in IDEAS_OUTPUT_LANGUAGE_CONTRACT and plain readable UI labels/cards', () => {
    const { systemPrompt } = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'thought_experiment',
      categoryId: 'what-if',
      effectiveIdeasPrompt: 'Explore alternate worlds.',
    });
    expect(systemPrompt).toContain('kamera lebar');
    expect(systemPrompt).toContain('selang waktu');
    expect(systemPrompt).toContain('manusia mungil');
    expect(systemPrompt).toContain('tamu kecil');
    expect(systemPrompt).toContain('butiran kehilangan sentuhan');
    expect(systemPrompt).toContain('ATURAN ALUR BICARA NARATOR MENGALIR');
    expect(systemPrompt).toContain('Cahayanya membangunkan hutan.');
    expect(systemPrompt).toContain('Itu makhluk hidup.');
    expect(systemPrompt).toContain('Bayangin kalau...');

    const labels = getArchetypeLabels('thought_experiment', 'id');
    expect(labels.primaryLabel).toBe('Premis Utama');
    expect(labels.secondaryLabel).toBe('Alur Singkat');
    expect(labels.endingLabel).toBe('Penutup & Kesimpulan');
    expect(labels.endingLabel).not.toContain('Konklusi & Kesimpulan Ilmiah');

    const studioSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/idea-studio-page.tsx'),
      'utf-8'
    );
    expect(studioSource).toContain('parseStoryBeatForDisplay');
    expect(studioSource).toContain("Tanpa Dialog & Tanpa Suara (Visual & Ekspresi Saja)");
    expect(studioSource).toContain('resultPresentation.summaryLabel');
    expect(studioSource).toContain('resultPresentation.hookLabel');
    expect(studioSource).not.toContain('Salin Hook');
    expect(studioSource).not.toContain('Salin Ide');
    expect(studioSource).not.toContain('Eksekusi AI otomatis English saat klik Kembangkan');
    expect(studioSource).not.toContain('Saran Lokasi &amp; Latar');
    expect(studioSource).not.toContain('Gaya &amp; Audiens Indonesia');
  });

  it('defaults stickman to zero-dialogue expressive visual pantomime and activates silent pantomime rules in enhance_idea', () => {
    const stickmanEnhance = buildEnhanceIdeaPrompts({
      rawIdea: 'Stickman pamer dompet tebal yang ternyata diisi tisu saat mau bayar makan',
      categoryId: 'stickman',
      dialogueMode: 'none',
      dialogLanguage: 'none',
    });
    expect(stickmanEnhance.userMsg).toContain('ZERO DIALOGUE / EXPRESSIVE VISUAL PANTOMIME');
    expect(stickmanEnhance.userMsg).toContain('facial expressions');
    expect(stickmanEnhance.systemPrompt).toContain('Tanpa Dialog');
  });

  it('removes footer Engine/Credit info across all categories, hides CTA dropdown on affiliate-marketing & strips trailing Narasi labels', () => {
    const studioSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/idea-studio-page.tsx'),
      'utf-8'
    );
    expect(studioSource).not.toContain('Prompt teknis visual otomatis siap pakai.');
    expect(studioSource).toContain("activeCategory.id !== 'affiliate-marketing' && (");
    expect(studioSource).toContain("activeCategory.id !== 'affiliate-marketing' ? 'sm:grid-cols-2' : ''");
    expect(studioSource).toContain("rawSpeaker === 'vo' || rawSpeaker === 'narasi'");
    expect(studioSource).toContain('danglingSpeaker');
  });

  it('overhauls affiliate-marketing into pure zero-storytelling TikTok/Shopee direct product showcase across ideation, vision, CODE BLOCK 1 & CODE BLOCK 2', () => {
    const affTax = getCategoryNarrativeTaxonomy('affiliate-marketing');
    expect(affTax.tropes.some((t) => t.id === 'direct_detail_and_material_spill')).toBe(true);
    expect(affTax.tropes[0].promptRuleEn).toContain('ZERO fictional storytelling');

    const affArc = buildCategoryViralArcDirective({
      categoryId: 'affiliate-marketing',
      tropeArchetype: 'direct_detail_and_material_spill',
      cliffhangerStyle: 'clean_full_product_lock',
      stage: 'ideas',
    });
    expect(affArc).not.toContain('ENDING / PAYOFF / CLIFFHANGER');

    const affIdeasA = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'commercial',
      categoryId: 'affiliate-marketing',
      effectiveIdeasPrompt: 'Direct viral affiliate showcase.',
    });
    const affIdeasB = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'commercial',
      categoryId: 'affiliate-marketing',
      effectiveIdeasPrompt: 'Direct viral affiliate showcase.',
      visionIdeasBlock: 'IMAGE_B attached gamis lace dress',
    });
    expect(affIdeasA.staticPrefix).toContain('VOICEOVER PROMOSI SAJA — ZERO STORYTELLING & ZERO SCENE/CAMERA DESCRIPTIONS');
    expect(affIdeasA.staticPrefix).toContain('FULL CONTINUOUS AFFILIATE VOICEOVER SCRIPT');
    expect(affIdeasA.staticPrefix).toContain('mauve berdebu');
    expect(affIdeasA.staticPrefix).toBe(affIdeasB.staticPrefix);

    const affStoryA = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: true,
      storyArchetype: 'commercial',
      categoryId: 'affiliate-marketing',
      effectiveStoryboardPrompt: 'Viral affiliate 9-panel showcase.',
      totalSec: 15,
      timelineSpec: buildPanelTimelineSpec(15, 9),
    });
    const affStoryB = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: true,
      storyArchetype: 'commercial',
      categoryId: 'affiliate-marketing',
      effectiveStoryboardPrompt: 'Viral affiliate 9-panel showcase.',
      totalSec: 30,
      timelineSpec: buildPanelTimelineSpec(30, 9),
    });
    expect(affStoryA.staticPrefix).toContain('FlowStoryboard-AffiliatePro');
    expect(affStoryA.staticPrefix).toContain('VIRAL 9-PANEL PRODUCT SHOWCASE');
    expect(affStoryA.staticPrefix).toBe(affStoryB.staticPrefix);

    const prodStory = buildStaticFirstIdeasSystemPrompt({
      contentArchetype: 'commercial',
      categoryId: 'product-story',
      effectiveIdeasPrompt: 'Commercial brand story.',
    });
    expect(prodStory.staticPrefix).toContain('Consumer Friction');

    const visionIdeasAff = buildVisionIdeasDirective({
      categoryId: 'affiliate-marketing',
      hasProductImg: true,
      hasModelImg: true,
    });
    const visionStoryAff = buildVisionStoryDirective({
      categoryId: 'affiliate-marketing',
      isAdOrAffiliate: true,
      hasProductImg: true,
      hasModelImg: true,
    });
    expect(visionIdeasAff).toContain('pink keunguan lembut');
    expect(visionStoryAff).toContain('VIRAL AFFILIATE SHOWCASE ACTING OVERRIDE');

    const compiledAff = compileCanonicalStoryboardBlueprint(
      {
        scenes: Array.from({ length: 9 }, (_, idx) => ({
          sceneNumber: idx + 1,
          voiceoverLine: `Detail bahan gamis lembut ke ${idx + 1}`,
        })),
      },
      {
        categoryId: 'affiliate-marketing',
        isAdOrAffiliate: true,
        totalSec: 15,
        productBrandName: 'Yumna Fashion',
        includeVoiceover: true,
      }
    ) as {
      imagePromptJson: { on_screen_text: { placements: Array<{ style: string; text: string }> } };
      videoPromptJson: { task: string; on_screen_text: { placements: Array<{ text: string }> } };
    };
    expect(compiledAff.videoPromptJson.task).toContain('viral affiliate product-showcase video');
    expect(compiledAff.imagePromptJson.on_screen_text.placements.every((p) => !p.style.includes('clean end-card typography'))).toBe(true);
    expect(compiledAff.videoPromptJson.on_screen_text.placements.every((p) => !p.text.includes('— Official'))).toBe(true);
  });

  it('displays VO-only Affiliate idea cards, removes CODE BLOCK 1 & Ringkasan Panel on Affiliate results, and renames output tab to Prompt Image-to-Video & Voiceover', () => {
    const studioSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/pages/idea-studio-page.tsx'),
      'utf-8'
    );
    const resultPanelSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/studio/StoryboardResultPanel.tsx'),
      'utf-8'
    );
    expect(studioSource).toContain('Naskah Voiceover Utuh (Siap Baca):');
    expect(studioSource).toContain('resultPresentation.sequenceLabel');
    expect(studioSource).toContain('Wajah dikunci 100%, tampilan & busana mengikuti produk unggahan (IMAGE_B) untuk showcase.');
    expect(studioSource).toContain('const directQuoteMatch = text.match(/^["“]([^"”]+)["”]\\s*$/);');

    expect(resultPanelSource).toContain("const isAffiliateCategory = currentProject.categoryId === 'affiliate-marketing';");
    expect(resultPanelSource).toContain("const effectiveResultTab = isAffiliateCategory ? 'video_json' : activeTab;");
    expect(resultPanelSource).toContain('{!isAffiliateCategory && effectiveResultTab === \'image_json\' && (');
    expect(resultPanelSource).toContain('{!isAffiliateCategory && effectiveResultTab === \'panels_id\' && (');
    expect(resultPanelSource).toContain('Prompt Image-to-Video &amp; Voiceover');
    expect(resultPanelSource).toContain('Salin Prompt Image-to-Video');
  });
});
