// @ts-nocheck
import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES, getArchetypeLabels } from '@/context-engine';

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

describe('Category Prompt Integration and Production Rules', () => {
  it('carries the new Time Travel dialogue rules into both Studio generation stages only', () => {
    const ideas = buildStaticFirstIdeasSystemPrompt({ categoryId: 'time-travel' });
    const storyboard = buildStaticFirstStorySystemPrompt({ categoryId: 'time-travel' });
    const silentStoryboard = buildStaticFirstStorySystemPrompt({ categoryId: 'time-travel', includeVoiceover: false });
    const other = buildStaticFirstIdeasSystemPrompt({ categoryId: 'what-if' });

    expect(ideas.systemPrompt).toContain('TIME TRAVEL DIALOGUE CONTINUITY');
    expect(ideas.systemPrompt).toContain('timeTravelDialogueLinks');
    expect(ideas.systemPrompt).toContain('immediately preceding spoken line');
    expect(ideas.systemPrompt).toContain('no empty speaker label');
    expect(storyboard.systemPrompt).toContain('Preserve who said what');
    expect(storyboard.systemPrompt).toContain('A silent scene never resets the chain');
    expect(storyboard.systemPrompt).not.toContain('timeTravelDialogueLinks');
    expect(silentStoryboard.systemPrompt).toContain('Voiceover is disabled');
    expect(other.systemPrompt).not.toContain('TIME TRAVEL DIALOGUE CONTINUITY');
  });

  it('uses the Time Travel vlog reference from concept to storyboard without forcing it onto cinematic or other categories', () => {
    const categoryId = 'time-travel';
    const ideas = buildStaticFirstIdeasSystemPrompt({ categoryId, cameraMode: 'vlog_host' }).systemPrompt;
    const story = buildStaticFirstStorySystemPrompt({
      categoryId, cameraMode: 'first_person_pov', languageInstruction: 'English dialogue', targetAspectRatio: '16:9',
    }).systemPrompt;
    const refine = buildEnhanceIdeaPrompts({ categoryId, cameraMode: 'vlog_host', dialogLanguage: 'english' });
    const silent = buildStaticFirstStorySystemPrompt({ categoryId, cameraMode: 'vlog_host', includeVoiceover: false }).systemPrompt;

    expect(ideas).toContain('TIME TRAVEL VLOG WORKFLOW');
    expect(ideas).toContain('one causal encounter');
    expect(ideas).toContain('TIME TRAVEL SPEECH LANGUAGE');
    expect(story).toContain('FIRST-FRAME HANDOFF');
    expect(story).toContain('all audible dialogue, narration and voiceover must be natural Bahasa Indonesia');
    expect(story).not.toContain('Spoken lines must be natural English dialogue');
    expect(story).toContain('Aspect Ratio: 16:9');
    expect(silent).toContain('When speech is disabled, do not add any');
    expect(refine.systemPrompt).toContain('TIME TRAVEL VLOG WORKFLOW');
    expect(refine.userMsg).toContain('Bahasa Dialog: indonesian');
    expect(buildStaticFirstStorySystemPrompt({ categoryId, cameraMode: 'cinematic_third_person' }).systemPrompt)
      .not.toContain('TIME TRAVEL VLOG WORKFLOW');
    const other = buildStaticFirstStorySystemPrompt({ categoryId: 'what-if', cameraMode: 'vlog_host', languageInstruction: 'English dialogue' }).systemPrompt;
    expect(other).toContain('Spoken lines must be natural English dialogue');
    expect(other).not.toContain('TIME TRAVEL VLOG WORKFLOW');
  });

  it('exports the Sunda Kelapa vlog with a first-frame handoff and the same Indonesian dialogue as the storyboard', () => {
    const blueprint = {
      characters: [{ name: 'Vlogger', englishAnchor: 'Modern visitor in a navy shirt' }, { name: 'Jaka' }],
      scenes: [
        { englishAction: 'Jaka grips a rope by the pier', dialogue: 'Jaka: "Pegang talinya dulu!"' },
        { englishAction: 'The vlogger grabs the rope and looks at the snag' },
        { englishAction: 'The vlogger holds the rope taut', dialogue: 'Vlogger: "Udah, kenapa talinya macet?"' },
        { englishAction: 'Jaka points at the wooden post' },
      ],
    };
    const config = {
      categoryId: 'time-travel', cameraMode: 'first_person_pov', dialogueMode: 'character_dialogue',
      dialogLanguage: 'english', includeVoiceover: true, totalSec: 24, panelMode: 'manual', targetPanelCount: 4,
    };
    const compiled = compileCanonicalStoryboardBlueprint(blueprint, config);
    const [first, silent, third] = compiled.scenes;
    expect(first.imagePrompt).toContain('Jaka grips a rope by the pier');
    expect(first.videoPrompt).toContain('exact opening pose, gaze, camera framing and prop placement');
    expect(first.videoPrompt).toContain('Diegetic dialogue from Jaka: "Pegang talinya dulu!"');
    expect(first.videoPrompt).toContain('only if Jaka is visible');
    expect(third.videoPrompt).toContain('"Udah, kenapa talinya macet?"');
    expect(compiled.videoPromptJson.timeline[2].audio).toContain('"Udah, kenapa talinya macet?"');
    expect(silent.voiceoverLine).toBe('');
    expect(silent.videoPrompt).not.toContain('Diegetic dialogue');
    const muted = compileCanonicalStoryboardBlueprint(blueprint, { ...config, dialogLanguage: 'none', includeVoiceover: false });
    expect(muted.scenes.every((scene) => !scene.voiceoverLine)).toBe(true);
    expect(muted.scenes[0].videoPrompt).not.toContain('Pegang talinya dulu');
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

  it('offers event-led Time Travel presets and distinguishes legends from documented context', () => {
    const entries = [
      ['tumapel_ken_arok_ken_dedes', 'Tumapel'],
      ['majapahit_sumpah_palapa', 'Sumpah Palapa'],
      ['pakuan_pajajaran_siliwangi', 'Pakuan Pajajaran'],
      ['demak_wali_songo', 'Wali Songo'],
      ['world_hell_creek_dinosaurs', 'Triceratops'],
      ['world_titanic_1912', 'Atlantik Utara'],
    ];
    expect(new Set(TIME_TRAVEL_LOCATIONS.map((location) => location.id)).size).toBe(TIME_TRAVEL_LOCATIONS.length);
    for (const [locationId, anchor] of entries) {
      const args = { categoryId: 'time-travel', locationId };
      expect(buildTimeTravelLocationDirective(args)).toContain(anchor);
      expect(buildTimeTravelLocationDirective({ ...args, stage: 'storyboard' })).toContain('REKONSTRUKSI:');
      expect(buildTimeTravelLocationDirective({ ...args, categoryId: 'what-if' })).toBe('');
    }
    for (const fragment of ['sangkuriang', 'malin_kundang']) {
      expect(TIME_TRAVEL_LOCATIONS.some((location) => location.id.includes(fragment))).toBe(false);
    }
    const automatic = buildTimeTravelLocationDirective({ categoryId: 'time-travel' });
    expect(automatic).toContain('Ken Arok dan Ken Dedes');
    expect(automatic).toContain('Titanic');
  });

  it('uses the selected category prompt as the creative source for ideas and storyboards', () => {
    const sciIdeasA = buildStaticFirstIdeasSystemPrompt({ categoryId: 'howto-science' });
    const sciIdeasB = buildStaticFirstIdeasSystemPrompt({
      categoryId: 'howto-science',
      timeTravelIdeasLocationDirective: 'Dynamic tail change A',
    });
    expect(sciIdeasA.staticPrefix).toContain('SYSTEM PROMPT KHUSUS KATEGORI: howto-science');
    expect(sciIdeasA.staticPrefix).toContain(DEFAULT_CATEGORY_PROMPTS['howto-science'].creativeFramework);
    expect(sciIdeasA.staticPrefix).toBe(sciIdeasB.staticPrefix);

    const storyIdeasA = buildStaticFirstIdeasSystemPrompt({ categoryId: 'microdrama' });
    const storyIdeasB = buildStaticFirstIdeasSystemPrompt({
      categoryId: 'microdrama',
      cameraModeIdeasDirective: 'Dynamic camera tail B',
    });
    expect(storyIdeasA.staticPrefix).toContain('SYSTEM PROMPT KHUSUS KATEGORI: microdrama');
    expect(storyIdeasA.staticPrefix).not.toContain('SCIENTIFIC FACTS & LATEST RESEARCH');
    expect(storyIdeasA.staticPrefix).toBe(storyIdeasB.staticPrefix);

    const storyBoardA = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      categoryId: 'microdrama',
      totalSec: 15,
      timelineSpec: buildPanelTimelineSpec(15, 8),
    });
    const storyBoardB = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      categoryId: 'microdrama',
      totalSec: 30,
      timelineSpec: buildPanelTimelineSpec(30, 8),
    });
    expect(storyBoardA.staticPrefix).toContain('SYSTEM PROMPT KHUSUS KATEGORI: microdrama');
    expect(storyBoardA.staticPrefix).toContain(DEFAULT_CATEGORY_PROMPTS.microdrama.creativeFramework);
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
    // Helper prose was removed for a cleaner result page; only the copy action stays.
    expect(uiSource).not.toContain('Tempel langsung ke Gemini, ChatGPT, atau Google Flow.');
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

  it('buildEnhanceIdeaPrompts uses the selected category System Prompt as its only creative source', () => {
    const storyEnhance = buildEnhanceIdeaPrompts({
      rawIdea: 'Kameramen masuk ke ruang mesin Titanic tepat 10 menit sebelum tabrakan gunung es',
      categoryId: 'time-travel',
      cameraMode: 'cinematic_third_person',
      dialogueMode: 'character_dialogue',
      tropeArchetype: 'secret_identity',
      cliffhangerStyle: 'shock_reveal',
      timeTravelLocationId: 'world_titanic_1912',
      creativeDirection: {
        categoryId: 'time-travel',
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
    expect(storyEnhance.systemPrompt).toContain('SYSTEM PROMPT KHUSUS KATEGORI: time-travel');
    expect(storyEnhance.systemPrompt).toContain(DEFAULT_CATEGORY_PROMPTS['time-travel'].creativeFramework);
    expect(storyEnhance.systemPrompt).toContain('OUTPUT FORMAT CONTRACT (TECHNICAL ONLY)');
    expect(storyEnhance.systemPrompt).not.toContain('Creative Development Director');
    expect(storyEnhance.systemPrompt).not.toContain('Do not force one universal formula');
    expect(storyEnhance.systemPrompt).not.toContain('CINEMATIC REFERENCE VISUAL TRANSLATOR');
    expect(storyEnhance.userMsg).toContain('Ide mentah pengguna (REFERENSI UTAMA)');
    expect(storyEnhance.userMsg).toContain('Kembangkan menjadi konsep yang secara kreatif berbeda');
    expect(storyEnhance.userMsg).toContain('Direction ID: unexpected-witness');
    expect(storyEnhance.userMsg).toContain('SAME-ACCOUNT PREVIOUS IDEAS');
    expect(storyEnhance.userMsg).toContain('Konsep sebelumnya tentang ruang mesin kapal');
    expect(storyEnhance.userMsg).toContain('CHARACTER-TO-CHARACTER DIALOGUE ONLY');
    expect(storyEnhance.userMsg).toContain('cinematic_third_person');
    expect(storyEnhance.userMsg).toContain('Titanic');

    const quantumEnhance = buildEnhanceIdeaPrompts({
      rawIdea: 'bagaimana jika manusia hidup dalam dunia kuantum seperti pada film antman',
      categoryId: 'what-if',
      previousEnhancements: [{
        categoryId: 'what-if',
        directionId: 'assumption-break-countdown',
        hookLine: 'Kamu pikir mengecil seukuran atom itu keren? Detik ke-3 kamu kehilangan napas!',
        text: 'Variasi sebelumnya tentang hitung mundur oksigen.',
      }],
      variationIndex: 1,
    });
    expect(quantumEnhance.systemPrompt).toContain('SYSTEM PROMPT KHUSUS KATEGORI: what-if');
    expect(quantumEnhance.systemPrompt).toContain(DEFAULT_CATEGORY_PROMPTS['what-if'].creativeFramework);
    expect(quantumEnhance.systemPrompt).not.toContain('Viral Short-Form Time-Travel Director');
    expect(quantumEnhance.userMsg).toContain('Ide mentah pengguna (REFERENSI UTAMA)');
    expect(quantumEnhance.userMsg).not.toContain('WHAT-IF VIRAL CREATORS GUARDRAILS');
    expect(quantumEnhance.userMsg).toContain('PREVIOUS VARIATIONS SHOWN TO USER IN THIS SESSION');
    expect(quantumEnhance.userMsg).toContain('MANDATORY DIVERGENCE RULES');
  });

  it('honors selected camera-mode preferences across What-If ideas, enhancement, and storyboards', () => {
    const whatIfEnhance = buildEnhanceIdeaPrompts({
      rawIdea: 'Bagaimana jika gravitasi Bumi hilang selama 10 detik?',
      categoryId: 'what-if',
      cameraMode: 'vlog_host',
    });
    expect(whatIfEnhance.systemPrompt).toContain('SYSTEM PROMPT KHUSUS KATEGORI: what-if');
    expect(whatIfEnhance.userMsg).toContain("MANDATORY USER CAMERA LOCK: strictly honor 'vlog_host'");
    expect(whatIfEnhance.userMsg).toContain('Mode Kamera: vlog_host');
  });

  it('routes What-If ideation and storyboard to user-chosen camera perspective cleanly', () => {
    const whatIfIdeaCamera = buildCameraModeDirective({
      cameraMode: 'vlog_host',
      categoryId: 'what-if',
      stage: 'ideas',
    });
    expect(whatIfIdeaCamera).toContain('MODE KAMERA & INTERAKSI WAJIB: VLOG HOST');

    const whatIfStoryCamera = buildCameraModeDirective({
      cameraMode: 'first_person_pov',
      categoryId: 'what-if',
      stage: 'storyboard',
    });
    expect(whatIfStoryCamera).toContain('INTERACTIVE FIRST-PERSON POV VLOGGER');

    const timeTravelCamera = buildCameraModeDirective({
      cameraMode: 'vlog_host',
      categoryId: 'time-travel',
      stage: 'ideas',
    });
    expect(timeTravelCamera).toContain('MODE KAMERA & INTERAKSI WAJIB: VLOG HOST');
  });

  it('uses the What-If category System Prompt when no additional topic is supplied', () => {
    const whatIfIdeas = buildStaticFirstIdeasSystemPrompt({
      categoryId: 'what-if',
      userBrief: '',
    });
    expect(whatIfIdeas.staticPrefix).toContain('SYSTEM PROMPT KHUSUS KATEGORI: what-if');
    expect(whatIfIdeas.staticPrefix).toContain(DEFAULT_CATEGORY_PROMPTS['what-if'].creativeFramework);
    expect(whatIfIdeas.staticPrefix).toContain('0-3 detik Assumption-Break Hook');
    expect(whatIfIdeas.staticPrefix).not.toContain('WHAT-IF VIRAL CREATORS & SCIENCE-ANCHORED ESCALATION ENGINE');
    expect(whatIfIdeas.staticPrefix).not.toContain('STATIC_WHAT_IF_INFINITE_PROBABILITY_CONTRACT');
  });

  it('unlocks Camera Mode across API, Idea Studio, and MCP widget for What-If', () => {
    const apiSource = fs.readFileSync(path.resolve(process.cwd(), 'api/generate.js'), 'utf-8');
    expect(apiSource).not.toContain("const resolvedCameraMode = categoryId === 'what-if' ? 'auto'");
    expect(apiSource).not.toContain("const resolvedStoryCameraMode = ideaCatId === 'what-if'");
    expect(apiSource).toContain('const midVideoBeatDirective = `Mid-Video Re-Hook / Twist Window: ${midTwistWindowLabel}`;');

    const ideaStudioSource = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/idea-studio-page.tsx'), 'utf-8');
    expect(ideaStudioSource).not.toContain("{activeCategory.id !== 'what-if' && (");

    const quickStudioSource = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/flowstoryboard/mcp-quick-studio-widget.mjs'), 'utf-8');
    expect(quickStudioSource).not.toContain("if (state.categoryId !== 'what-if')");
  });
  it('selects and rotates creative directions across categories without repeating used directions', () => {
    const storyDirection = getIdeaEnhancementDirection('microdrama', () => 0);
    const factualDirection = getIdeaEnhancementDirection('educational-facts', () => 0);
    const howtoDirection = getIdeaEnhancementDirection('howto-diy', () => 0);
    const commercialDirection = getIdeaEnhancementDirection('product-story', () => 0);
    expect(storyDirection.id).toBe('same-type-new-surface');
    expect(factualDirection.id).toBe('misconception-check');
    expect(howtoDirection.id).toBe('diagnosis-first');
    expect(commercialDirection.id).toBe('product-story-angle-0');
    expect(new Set([
      storyDirection.id,
      factualDirection.id,
      howtoDirection.id,
      commercialDirection.id,
    ]).size).toBe(4);

    // Rotation guarantees fresh What-If angles across repeated "Kembangkan Ide Ini" clicks
    const seenWhatIfIds: string[] = [];
    for (let i = 0; i < 8; i++) {
      const next = getIdeaEnhancementDirection('what-if', () => 0, seenWhatIfIds);
      expect(seenWhatIfIds).not.toContain(next.id);
      seenWhatIfIds.push(next.id);
    }
    expect(seenWhatIfIds.length).toBe(8);
  });

  it('uses the What-If category System Prompt for its ideation and storyboard requirements', () => {
    const whatIfIdeasA = buildStaticFirstIdeasSystemPrompt({ categoryId: 'what-if' });
    const whatIfIdeasB = buildStaticFirstIdeasSystemPrompt({
      categoryId: 'what-if',
      cameraModeIdeasDirective: 'Dynamic camera tail C',
    });
    expect(whatIfIdeasA.staticPrefix).toContain('SYSTEM PROMPT KHUSUS KATEGORI: what-if');
    expect(whatIfIdeasA.staticPrefix).toContain('Kerangka What If Viral Creators');
    expect(whatIfIdeasA.staticPrefix).toContain('Assumption-Break Hook');
    expect(whatIfIdeasA.staticPrefix).toBe(whatIfIdeasB.staticPrefix);

    const whatIfStoryA = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      categoryId: 'what-if',
      totalSec: 15,
      timelineSpec: buildPanelTimelineSpec(15, 8),
    });
    const whatIfStoryB = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: false,
      categoryId: 'what-if',
      totalSec: 30,
      timelineSpec: buildPanelTimelineSpec(30, 8),
    });
    expect(whatIfStoryA.staticPrefix).toContain('SYSTEM PROMPT KHUSUS KATEGORI: what-if');
    expect(whatIfStoryA.staticPrefix).toContain(DEFAULT_CATEGORY_PROMPTS['what-if'].creativeFramework);
    expect(whatIfStoryA.staticPrefix).toBe(whatIfStoryB.staticPrefix);
    expect(DEFAULT_CATEGORY_PROMPTS['what-if'].creativeFramework).toContain('Viral Creators 1M+');
    expect(DEFAULT_CATEGORY_PROMPTS['what-if'].customDirective).toContain('DILARANG keras frasa akademis kaku');
    expect(DEFAULT_CATEGORY_PROMPTS['what-if'].negativePrompt).toContain('textbook diagram');
  });

  it('builds Time Travel location research from the Time Travel category System Prompt only', () => {
    const ttPrompt = buildTimeTravelLocationsPrompt({
      requestedGroup: 'world_history_future',
      targetLocCount: 6,
      existingTitles: ['Pasar Ramai Pompeii'],
      userBrief: 'momen tepat sebelum bencana besar',
      cameraMode: 'first_person_pov',
    });
    expect(ttPrompt.systemPrompt).toContain('SYSTEM PROMPT KHUSUS KATEGORI: time-travel');
    expect(ttPrompt.systemPrompt).toContain('OUTPUT FORMAT CONTRACT (TECHNICAL ONLY)');
    expect(ttPrompt.systemPrompt).not.toContain('Viral Short-Form Time-Travel Director');
    expect(ttPrompt.systemPrompt).not.toContain('Ziggurat of Ur');
    expect(ttPrompt.userMsg).toContain('Titanic');
    expect(ttPrompt.userMsg).toContain('Apollo 11');
    expect(ttPrompt.userMsg).toContain('Pompeii');
    expect(ttPrompt.userMsg).toContain('Colosseum');
    expect(ttPrompt.userMsg).toContain('Ziggurat of Ur');
    expect(ttPrompt.userMsg).toContain('LARANGAN KERAS');
    expect(ttPrompt.userMsg).toContain('first_person_pov');
    expect(ttPrompt.userMsg).toContain('momen tepat sebelum bencana besar');

    const indoLocations = TIME_TRAVEL_LOCATIONS.filter((l) => l.region === 'Indonesia');
    expect(indoLocations.length / TIME_TRAVEL_LOCATIONS.length).toBeGreaterThanOrEqual(0.5);
    expect(TIME_TRAVEL_LOCATIONS.some((l) => l.id === 'folklore_roro_jonggrang_prambanan')).toBe(false);
    expect(TIME_TRAVEL_LOCATIONS.some((l) => l.id === 'majapahit_trowulan_1350')).toBe(true);
    expect(TIME_TRAVEL_LOCATIONS.some((l) => l.id === 'world_titanic_1912')).toBe(true);
    expect(TIME_TRAVEL_LOCATIONS.some((l) => l.id === 'world_apollo11_1969')).toBe(true);
  });

  it('keeps What-If language and presentation rules scoped to its own category prompt', () => {
    const { systemPrompt } = buildStaticFirstIdeasSystemPrompt({ categoryId: 'what-if' });
    expect(systemPrompt).toContain('SYSTEM PROMPT KHUSUS KATEGORI: what-if');
    expect(systemPrompt).toContain(DEFAULT_CATEGORY_PROMPTS['what-if'].hookStyle);
    expect(systemPrompt).toContain(DEFAULT_CATEGORY_PROMPTS['what-if'].globalGuidance);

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
    expect(stickmanEnhance.systemPrompt).toMatch(/tanpa dialog/i);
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

  it('uses the affiliate-marketing category prompt for direct product showcases without a global commercial engine', () => {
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

    const affIdeasA = buildStaticFirstIdeasSystemPrompt({ categoryId: 'affiliate-marketing' });
    const affIdeasB = buildStaticFirstIdeasSystemPrompt({
      categoryId: 'affiliate-marketing',
      visionIdeasBlock: 'IMAGE_B attached gamis lace dress',
    });
    expect(affIdeasA.staticPrefix).toContain('SYSTEM PROMPT KHUSUS KATEGORI: affiliate-marketing');
    expect(affIdeasA.staticPrefix).toContain(DEFAULT_CATEGORY_PROMPTS['affiliate-marketing'].creativeFramework);
    expect(affIdeasA.staticPrefix).toBe(affIdeasB.staticPrefix);

    const affStoryA = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: true,
      categoryId: 'affiliate-marketing',
      totalSec: 15,
      timelineSpec: buildPanelTimelineSpec(15, 9),
    });
    const affStoryB = buildStaticFirstStorySystemPrompt({
      isAdOrAffiliate: true,
      categoryId: 'affiliate-marketing',
      totalSec: 30,
      timelineSpec: buildPanelTimelineSpec(30, 9),
    });
    expect(affStoryA.staticPrefix).toContain('SYSTEM PROMPT KHUSUS KATEGORI: affiliate-marketing');
    expect(affStoryA.staticPrefix).toContain(DEFAULT_CATEGORY_PROMPTS['affiliate-marketing'].creativeFramework);
    expect(affStoryA.staticPrefix).toBe(affStoryB.staticPrefix);

    const prodStory = buildStaticFirstIdeasSystemPrompt({ categoryId: 'product-story' });
    expect(prodStory.staticPrefix).toContain(DEFAULT_CATEGORY_PROMPTS['product-story'].creativeFramework);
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
    expect(resultPanelSource).not.toContain('panels_id');
    expect(resultPanelSource).not.toContain('char_sheets_clips');
    expect(resultPanelSource).not.toContain('museTab');
    expect(resultPanelSource).not.toContain('MusePrompts');
    expect(resultPanelSource).not.toContain("effectiveResultTab === 'script'");
    expect(resultPanelSource).toContain('hasActiveMicrodramaScenes && (');
    expect(resultPanelSource).toContain('!hasActiveMicrodramaScenes && continuousClipsPack.shouldSegment');
    expect(resultPanelSource).toContain('Prompt Image-to-Video &amp; Voiceover');
    expect(resultPanelSource).toContain('Salin Prompt Image-to-Video');
  });
});
