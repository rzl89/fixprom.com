// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  MICRODRAMA_CORE_PROMPT_FIELDS,
  MICRODRAMA_DIALOGUE_BUDGETS,
  MICRODRAMA_EPISODE_PRESETS,
  MICRODRAMA_STORY_TYPES,
  MICRODRAMA_STORY_TYPE_IDS,
  buildMicrodramaDialogueRules,
  buildMicrodramaIdeasRules,
  buildMicrodramaSettingGuidance,
  buildMicrodramaShootingScript,
  buildMicrodramaStoryboardRules,
  evaluateMicrodramaEpisodeLength,
  getMicrodramaDialogueBudget,
  getMicrodramaEpisodePlan,
  getMicrodramaStoryType,
  normalizeMicrodramaStoryType,
  resolveMicrodramaLocale,
} from '../lib/flowstoryboard/microdrama-studio-rules.mjs';
import {
  DEFAULT_CATEGORY_PROMPTS,
  getCategoryDialogueGuidance,
} from '../lib/flowstoryboard/category-defaults.mjs';
import {
  buildCategorySystemPrompt,
  resolveCategoryPrompt,
} from '../lib/flowstoryboard/category-prompt-registry.mjs';
import {
  normalizeEpisodicConfig,
  normalizeSeriesBible,
} from '../lib/flowstoryboard/microdrama-series-engine.mjs';
import { buildStaticFirstIdeasSystemPrompt } from '../../api/generate.js';
import {
  allocateVoiceoverAcrossPanels,
  buildPanelTimelineSpec,
} from '../lib/flowstoryboard/video-duration.mjs';

describe('Short Drama Studio rules — exclusive microdrama source of truth', () => {
  it('defines 12 unique canonical story types and normalizes unknown ids to auto', () => {
    expect(MICRODRAMA_STORY_TYPES).toHaveLength(12);
    expect(new Set(MICRODRAMA_STORY_TYPE_IDS).size).toBe(12);
    for (const type of MICRODRAMA_STORY_TYPES) {
      expect(type.labelEn.length).toBeGreaterThan(3);
      expect(type.promiseEn.length).toBeGreaterThan(10);
      expect(type.labelId.length).toBeGreaterThan(3);
      expect(type.promiseId.length).toBeGreaterThan(10);
    }
    expect(MICRODRAMA_STORY_TYPES.map((t) => t.labelEn)).toEqual([
      'Hidden status',
      'Forced deal',
      'Payback',
      'Second chance',
      'Wrong person',
      'Love with the enemy',
      'Secret on a timer',
      'Underdog on stage',
      'Family war',
      'Trap',
      'Dark deal',
      'Snowball lie',
    ]);
    expect(normalizeMicrodramaStoryType('payback')).toBe('payback');
    expect(normalizeMicrodramaStoryType('not-a-type')).toBe('auto');
    expect(getMicrodramaStoryType('forced_deal')?.promiseEn).toBe('When the deal turns into a real feeling.');
  });

  it('replaces the microdrama category prompt with the file rules and drops the generic category dialogue register', () => {
    const micro = resolveCategoryPrompt('microdrama');
    expect(micro.creativeFramework).toBe(MICRODRAMA_CORE_PROMPT_FIELDS.creativeFramework);
    expect(micro.hookStyle).toBe(MICRODRAMA_CORE_PROMPT_FIELDS.hookStyle);
    expect(micro.visualGuidance).toBe(MICRODRAMA_CORE_PROMPT_FIELDS.visualGuidance);
    expect(micro.globalGuidance).toBe(MICRODRAMA_CORE_PROMPT_FIELDS.globalGuidance);
    expect(micro.customDirective).toBe(MICRODRAMA_CORE_PROMPT_FIELDS.customDirective);
    expect(micro.negativePrompt).toBe(MICRODRAMA_CORE_PROMPT_FIELDS.negativePrompt);
    expect(DEFAULT_CATEGORY_PROMPTS.microdrama).toEqual(MICRODRAMA_CORE_PROMPT_FIELDS);

    expect(micro.creativeFramework).toContain('SHORT DRAMA STUDIO — ABSOLUTE CREATIVE SOURCE OF TRUTH FOR MICRODRAMA');
    expect(micro.creativeFramework).toContain('EVERYTHING ON THE SURFACE');
    expect(micro.creativeFramework).toContain('THE OPENING IS AN EVENT');
    expect(micro.creativeFramework).toContain('NO CONFLICT, NO DRAMA');
    expect(micro.creativeFramework).toContain('HONEST TWIST');
    expect(micro.creativeFramework).toContain('NOBODY CRIES');
    expect(micro.creativeFramework).toContain('Hidden status');
    expect(micro.creativeFramework).toContain('Snowball lie');
    expect(micro.hookStyle).toContain('By the third second');
    expect(micro.globalGuidance).toContain('Presets: 4, 8 or 12 episodes; 4 is the default');
    expect(micro.globalGuidance).toContain('70–90 words');
    expect(micro.globalGuidance).toContain('NO VOICE-OVER');
    expect(micro.globalGuidance).toContain('up to 8 characters, up to 4 locations, up to 4 important objects');
    expect(micro.globalGuidance).toContain('Indonesian by default');
    expect(micro.customDirective).toContain('narration` and `voiceoverLine` to exactly ""');
    expect(micro.customDirective).toContain('No `hookText`');

    // Old conflicting Fixprom microdrama rules must be gone from the assembled prompt.
    const built = buildCategorySystemPrompt(micro);
    expect(built).toContain('SHORT DRAMA STUDIO — ABSOLUTE CREATIVE SOURCE OF TRUTH FOR MICRODRAMA');
    expect(built).not.toContain('DIALOGUE NATURALNESS (BAHASA INDONESIA)');
    expect(built).not.toContain('4-10 kata per baris');
    expect(built).not.toContain('Hook-Chain Mini-Series');
    expect(built).not.toContain('Karma Tuntas & Resolusi Memuaskan');
    expect(built).not.toContain('Karma/Payoff Tuntas');
    expect(built).not.toContain('MUTE-PROOF');
    expect(built).not.toContain('moral-debate payoff');

    // Every other category keeps its own register; nothing was leaked into them.
    expect(getCategoryDialogueGuidance('microdrama')).toBeTruthy(); // helper untouched for fallback callers
    const whatIf = resolveCategoryPrompt('what-if');
    expect(whatIf.creativeFramework).not.toBe(micro.creativeFramework);
    expect(buildCategorySystemPrompt(whatIf)).toContain('DIALOGUE NATURALNESS (BAHASA INDONESIA)');
  });

  it('maps the season frame exactly for 4, 8 and 12 episodes (plus standalone)', () => {
    expect(MICRODRAMA_EPISODE_PRESETS).toEqual([1, 4, 8, 12]);
    const roles = (total) => getMicrodramaEpisodePlan(total).map((ep) => ep.role);
    expect(roles(1)).toEqual(['Standalone']);
    expect(roles(4)).toEqual(['Opening', 'Rise', 'Three quarters', 'Finale']);
    expect(roles(8)).toEqual([
      'Opening',
      'Rise',
      'Rise',
      'Midpoint',
      'Three quarters',
      'Three quarters',
      'Rise',
      'Finale',
    ]);
    const plan12 = getMicrodramaEpisodePlan(12);
    expect(plan12).toHaveLength(12);
    expect(plan12[5].role).toBe('Midpoint');
    expect(plan12[8].role).toBe('Three quarters');
    expect(plan12[11].role).toBe('Finale');
    expect(plan12[0].duty).toContain('injustice, a goal and a deadline');
    expect(getMicrodramaEpisodePlan(8)[3].duty).toContain('false victory');
    expect(getMicrodramaEpisodePlan(8)[3].duty).toContain('someone stronger walks in');
    expect(getMicrodramaEpisodePlan(4)[3].duty).toContain('last shot mirrors the first');
    expect(getMicrodramaEpisodePlan(4)[3].duty).toContain('one twist toward the future');
  });

  it('builds the ideas directive with story type, story variety, season plan schema and locale', () => {
    const auto = buildMicrodramaIdeasRules({ totalEpisodes: 8, visualStyleId: 'microdrama_vertical' });
    expect(auto).toContain('SHORT DRAMA STUDIO — IDEA & SEASON PLANNING DIRECTIVE');
    expect(auto).toContain('STORY TYPE: AUTO');
    expect(auto).toContain('different story type, a different location and a different stake');
    expect(auto).toContain('SEASON LENGTH: exactly 8 episodes');
    expect(auto).toContain('Episode 4: Midpoint');
    expect(auto).toContain('Episode 5: Three quarters');
    expect(auto).toContain('"storyType": "<id salah satu dari 12 story type>"');
    expect(auto).toContain('"totalEpisodes": 8');
    expect(auto).toContain('3–5 kalimat mini-cerita');
    expect(auto).toContain('"tropeArchetype": "auto"');
    expect(auto).toContain('contemporary Indonesia');
    expect(auto).toContain('must read as a story, not a list of facts');
    // Old Fixprom microdrama engine formulations must not be injected.
    expect(auto).not.toContain('IN MEDIAS RES COLD OPEN');
    expect(auto).not.toContain('HIDDEN IDENTITY & POETIC KARMA ARC');
    expect(auto).not.toContain('BACKWARD HOOK-CHAINED');
    expect(auto).not.toContain('VIRAL MICRODRAMA');

    const chosen = buildMicrodramaIdeasRules({ totalEpisodes: 4, storyType: 'payback' });
    expect(chosen).toContain('CHOSEN STORY TYPE: Payback');
    expect(chosen).toContain('The enemies falling, one by one');
    expect(chosen).toContain('SEASON LENGTH: exactly 4 episodes');

    const standalone = buildMicrodramaIdeasRules({ totalEpisodes: 1 });
    expect(standalone).toContain('SEASON LENGTH: 1 standalone episode');
    expect(standalone).toContain('Do not promise a continuation');
    expect(standalone).not.toContain('Episode 2 onward starts');
  });

  it('builds episode storyboard directives with the active season duty, continuity bridge, dialogue budget and no voice-over', () => {
    const mid = buildMicrodramaStoryboardRules({
      episodeNumber: 4,
      totalEpisodes: 8,
      storyType: 'payback',
      durationSeconds: 60,
      panelCount: 8,
      seriesBible: {
        seriesTitle: 'Kunci Besi',
        locationLock: 'Kantor hotel tua',
        signatureProp: 'Kunci besi',
        episodesOutline: Array.from({ length: 8 }, (_, i) => ({
          episodeNumber: i + 1,
          title: `Episode ${i + 1}`,
          hook0to3s: `Hook ${i + 1}`,
          coreConflict: `Konflik ${i + 1}`,
          keyVisualProp: 'Kunci besi',
          midTwist: `Twist ${i + 1}`,
          endingCliffhanger: `Cliffhanger ${i + 1}`,
        })),
      },
      previousEpisodeContext: { endingCliffhanger: 'Victor membuka surat wasiat.', panel8EnglishAction: 'Victor tears open the envelope.' },
      visualStyleId: 'microdrama_vertical',
    });
    expect(mid).toContain('ACTIVE EPISODE: Episode 4 of 8');
    expect(mid).toContain('Midpoint — a false victory');
    expect(mid).toContain('[THIS EPISODE]: Midpoint');
    expect(mid).toContain('STORY TYPE: Payback');
    expect(mid).toContain('LOCKED SEASON PLAN FOR EPISODE 4/8');
    expect(mid).toContain('Hook 4');
    expect(mid).toContain('CONTINUITY FROM EPISODE 3');
    expect(mid).toContain('Victor membuka surat wasiat.');
    expect(mid).toContain('Victor tears open the envelope.');
    expect(mid).toContain('starts literally at the second that moment ended');
    expect(mid).toContain('within the first 10 seconds');
    expect(mid).toContain('NO VOICE-OVER');
    expect(mid).toContain('narration` and `voiceoverLine` are exactly ""');
    expect(mid).toContain('Whole-episode dialogue budget: 70–90 spoken words; hard ceiling 100');
    expect(mid).toContain('A spoken sentence is 3–8 words');
    expect(mid).toContain('FIXPROM PANEL ADAPTATION');
    expect(mid).toContain('one to four short sentences by that same speaker');
    expect(mid).toContain('about 9–11 spoken words per speaking panel at 60 seconds');
    expect(mid).toContain('Two to four people speak');
    expect(mid).toContain('One location per episode; two is the limit');
    expect(mid).toContain('No establishing shot. The episode opens on:');
    expect(mid).toContain('THIS EPISODE IS NOT THE END');
    expect(mid).not.toContain('CATHARTIC');
    expect(mid).not.toContain('POLARIZING MORAL DILEMMA');
    expect(mid).not.toContain('HIDDEN IDENTITY & POETIC KARMA');
    expect(mid).not.toContain('1-SECOND MATCH-CUT BRIDGE');

    const finale = buildMicrodramaStoryboardRules({ episodeNumber: 8, totalEpisodes: 8, durationSeconds: 120 });
    expect(finale).toContain('FINALE EPISODE');
    expect(finale).toContain('smallest to biggest');
    expect(finale).toContain('last shot mirrors the first');
    expect(finale).toContain('twist toward the future');
    expect(finale).toContain('145–180 spoken words; hard ceiling 200');

    const ninety = buildMicrodramaStoryboardRules({ episodeNumber: 1, totalEpisodes: 4, durationSeconds: 90 });
    expect(ninety).toContain('110–135 spoken words; hard ceiling 150');

    const standalone = buildMicrodramaStoryboardRules({ episodeNumber: 1, totalEpisodes: 1 });
    expect(standalone).toContain('STANDALONE EPISODE');
    expect(standalone).toContain('clear ending with one honest twist');
    expect(standalone).not.toContain('CONTINUITY FROM EPISODE');
  });

  it('speaks Indonesian by default, allows English, bans narration and keeps the 3–8 word line rule', () => {
    const id = buildMicrodramaDialogueRules({ dialogLanguage: 'indonesian' });
    expect(id).toContain('Bahasa Indonesia — everyday natural spoken Indonesian');
    expect(id).toContain('NO narrator, NO voice-over, NO captions, NO titles and NO on-screen text');
    expect(id).toContain('narration` and `voiceoverLine` to exactly ""');
    expect(id).toContain('Character Name: "complete spoken sentence"');
    expect(id).toContain('a spoken sentence is 3–8 words');
    expect(id).toContain('one longer sentence, up to 15 words');
    expect(id).toContain('FIXPROM PANEL ADAPTATION');
    expect(id).toContain('NEVER put two speakers in one panel');
    expect(id).toContain('two to four people speak in the episode');

    expect(buildMicrodramaDialogueRules({ dialogLanguage: 'english' })).toContain('English — natural spoken English.');
    expect(buildMicrodramaDialogueRules({ dialogLanguage: 'none' })).toContain('Bahasa Indonesia');
  });

  it('uses the source word budgets and the exact length formula', () => {
    expect(MICRODRAMA_DIALOGUE_BUDGETS[60]).toEqual({ minWords: 70, maxWords: 90, ceiling: 100 });
    expect(MICRODRAMA_DIALOGUE_BUDGETS[90]).toEqual({ minWords: 110, maxWords: 135, ceiling: 150 });
    expect(MICRODRAMA_DIALOGUE_BUDGETS[120]).toEqual({ minWords: 145, maxWords: 180, ceiling: 200 });
    expect(getMicrodramaDialogueBudget(60)).toMatchObject({ minWords: 70, maxWords: 90, ceiling: 100 });
    expect(getMicrodramaDialogueBudget(90)).toMatchObject({ minWords: 110, maxWords: 135, ceiling: 150 });
    expect(getMicrodramaDialogueBudget(120)).toMatchObject({ minWords: 145, maxWords: 180, ceiling: 200 });

    // speech = 80/2.7 + 0.3*10 = 32.63; silence = 3 + 2*8 + 4 = 23; total ≈ 55.6s
    const check = evaluateMicrodramaEpisodeLength({
      words: 80,
      lines: 10,
      actionParagraphs: 8,
      durationSeconds: 60,
    });
    expect(check.speechSeconds).toBe(32.6);
    expect(check.silenceSeconds).toBe(23);
    expect(check.totalSeconds).toBe(55.6);
    expect(check.withinTolerance).toBe(true);
    expect(check.toleranceMin).toBe(54);
    expect(check.toleranceMax).toBe(66);

    const tooLong = evaluateMicrodramaEpisodeLength({ words: 260, lines: 30, actionParagraphs: 8, durationSeconds: 60 });
    expect(tooLong.withinTolerance).toBe(false);
    expect(tooLong.totalSeconds).toBeGreaterThan(66);
  });

  it('defaults the locale to Indonesia and maps only when the creator explicitly picks a country-specific style', () => {
    expect(resolveMicrodramaLocale({ visualStyleId: 'microdrama_vertical' }).id).toBe('indonesia');
    expect(resolveMicrodramaLocale({ visualStyleId: 'cinematic_realistic' }).id).toBe('indonesia');
    expect(resolveMicrodramaLocale({ visualStyleId: 'korean_webtoon' }).id).toBe('south_korea');
    expect(resolveMicrodramaLocale({ culturalStylePreset: 'korean_drama_realistic' }).id).toBe('south_korea');
    expect(resolveMicrodramaLocale({ visualStyleId: 'anime_ghibli' }).id).toBe('japan');
    expect(resolveMicrodramaLocale({ visualStyleId: 'anime' }).id).toBe('japan');
    const defaultGuidance = buildMicrodramaSettingGuidance({ visualStyleId: 'microdrama_vertical' });
    expect(defaultGuidance).toContain('contemporary Indonesia');
    expect(defaultGuidance).toContain('natural Indonesian names');
    expect(defaultGuidance).toContain('K-Drama / Korean Webtoon -> South Korea');
    expect(defaultGuidance).toContain('do not force the United States');
    expect(buildMicrodramaSettingGuidance({ visualStyleId: 'korean_webtoon' })).toContain('South Korea');
    expect(buildMicrodramaSettingGuidance({ visualStyleId: 'anime' })).toContain('Japan');
  });

  it('derives a plain-text shooting script from the same storyboard with an honest word/second check', () => {
    const script = buildMicrodramaShootingScript({
      seriesTitle: 'Kunci Besi',
      episodeTitle: 'Kunci di Bawah Potret',
      episodeNumber: 1,
      totalEpisodes: 4,
      durationSeconds: 60,
      styleLabel: '27 — Vertical Microdrama Realism',
      visualStyleId: 'microdrama_vertical',
      characters: [
        { name: 'Nora', age: 27, appearance: 'Wanita muda berambut hitam', clothing: 'Gaun hitam' },
        { name: 'Victor', age: 34, appearance: 'Pria tegas', clothing: 'Jas gelap' },
      ],
      scenes: [
        {
          action: 'Victor melempar kopor ke lantai kantor. Kopor terbuka di kaki Nora.',
          englishAction: 'Victor hurls a suitcase across the office.',
          dialogue: '',
          location: { specificPlace: 'Kantor pemilik hotel tua', timeOfDay: 'Siang' },
        },
        {
          action: 'Victor menunjuk pintu. Nora berdiri tegak.',
          dialogue: 'Victor: "Keluar dari rumah ini sebelum jam enam."',
          location: { specificPlace: 'Kantor pemilik hotel tua', timeOfDay: 'Siang' },
        },
        {
          action: 'Nora mengangkat kunci besi dari meja.',
          dialogue: 'Nora: "Kunci ini milik ayah."',
          location: { specificPlace: 'Kantor pemilik hotel tua', timeOfDay: 'Siang' },
        },
      ],
    });

    expect(script.text.startsWith('KUNCI BESI\nEPISODE 1: Kunci di Bawah Potret')).toBe(true);
    expect(script.text).toContain('Vertical 9:16. About 60 seconds. One place.');
    expect(script.text).toContain('27 — Vertical Microdrama Realism. Indonesia.');
    expect(script.text).toContain('No establishing shot. The episode opens on: Victor melempar kopor');
    expect(script.text).toContain('CHARACTERS\nNORA, 27.');
    expect(script.text).toContain('VICTOR, 34.');
    expect(script.text).toContain('SCENE 1. KANTOR PEMILIK HOTEL TUA. SIANG.');
    expect(script.text).toContain('VICTOR: Keluar dari rumah ini sebelum jam enam.');
    expect(script.text).toContain('NORA: Kunci ini milik ayah.');
    // Speaker labels are metadata and must not be counted as spoken words: 7 + 4 words.
    expect(script.wordCount).toBe(11);
    expect(script.lineCount).toBe(2);
    expect(script.actionParagraphCount).toBe(3);
    expect(script.targetSeconds).toBe(60);
    expect(script.checkLine).toContain('kata dialog');
    expect(script.checkLine).toContain('perkiraan');
    expect(script.checkLine).toContain('target 60 detik');
    expect(script.text.trim().endsWith(script.checkLine)).toBe(true);
    // One scene heading only: the location never changed.
    expect(script.text.match(/^SCENE \d+\./gm)).toHaveLength(1);
    expect(script.text).not.toMatch(/\*\*|<[^>]+>/); // plain text, no markdown/HTML
    expect(script.text).not.toContain('Narator:');
  });

  it('keeps the story type through episodic config and series bible normalization', () => {
    const config = normalizeEpisodicConfig({ totalEpisodes: 12, storyType: 'payback' }, 'microdrama');
    expect(config.totalEpisodes).toBe(12);
    expect(config.storyType).toBe('payback');
    expect(config.enabled).toBe(true);

    const bible = normalizeSeriesBible(null, {
      categoryId: 'microdrama',
      title: 'Kunci Besi',
      hook: 'Kopor dilempar ke lantai.',
      totalEpisodes: 12,
      storyType: 'payback',
    });
    expect(bible.totalEpisodes).toBe(12);
    expect(bible.storyType).toBe('payback');
    expect(bible.episodesOutline).toHaveLength(12);
    expect(bible.episodesOutline[5].roleLabel).toContain('Midpoint');
    expect(bible.episodesOutline[11].roleLabel).toContain('Finale');
  });

  it('adapts the technical timeline word budget for microdrama without touching other categories', () => {
    // Other categories keep the legacy budget, so nothing regresses outside microdrama.
    expect(buildPanelTimelineSpec(60, 8).maxTotalVoWords).toBe(80);
    expect(buildPanelTimelineSpec(90, 8).maxTotalVoWords).toBe(105);
    expect(buildPanelTimelineSpec(120, 8).maxTotalVoWords).toBe(120);

    // Microdrama uses the Short Drama Studio numbers:
    // 60s 70–90 (ceiling 100), 90s 110–135 (ceiling 150), 120s 145–180 (ceiling 200).
    const m60 = buildPanelTimelineSpec(60, 8, 'microdrama');
    expect(m60.maxTotalVoWords).toBe(100);
    expect(m60.perPanelWordLimit).toBe(15);
    expect(m60.finalPanelWordLimit).toBe(15);
    expect(m60.maxSpokenPanels).toBe(8);
    expect(m60.microdramaDialogueBudget).toEqual({ seconds: 60, minWords: 70, maxWords: 90, ceiling: 100 });
    expect(m60.playbookWordBudgetLabel).toContain('70–90 spoken words');
    expect(buildPanelTimelineSpec(90, 8, 'microdrama').maxTotalVoWords).toBe(150);
    expect(buildPanelTimelineSpec(120, 8, 'microdrama').maxTotalVoWords).toBe(200);
    expect(buildPanelTimelineSpec('1-3min', 8, 'microdrama').totalSeconds).toBe(120);

    // A file-compliant 60s episode above the old 80-word Fixprom cap must keep every line.
    const words = (n, prefix) => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`).join(' ');
    const candidates = [
      `Raka: ${words(14, 'a')}`,
      `Sari: ${words(11, 'b')}`,
      `Raka: ${words(11, 'c')}`,
      `Sari: ${words(11, 'd')}`,
      `Raka: ${words(11, 'e')}`,
      `Sari: ${words(11, 'f')}`,
      `Raka: ${words(11, 'g')}`,
      `Sari: ${words(11, 'h')}`,
    ];
    const allocated = allocateVoiceoverAcrossPanels(candidates, m60, {
      preserveSpeakerPrefix: true,
      preserveFullLine: true,
    });
    expect(allocated.totalWords).toBe(91);
    expect(allocated.panelLines.filter(Boolean)).toHaveLength(8);
    expect(allocated.panelLines[7]).toContain('h11');
    expect(allocated.voTimelineLines).toHaveLength(8);
  });

  it('injects the new rules into the static-first ideas prompt with no legacy microdrama engine block', () => {
    const { staticPrefix, systemPrompt } = buildStaticFirstIdeasSystemPrompt({ categoryId: 'microdrama' });
    expect(staticPrefix).toContain('SHORT DRAMA STUDIO — ABSOLUTE CREATIVE SOURCE OF TRUTH FOR MICRODRAMA');
    expect(staticPrefix).toContain('Hidden status');
    expect(staticPrefix).not.toContain('Hook-Chain Mini-Series');
    expect(staticPrefix).not.toContain('DIALOGUE NATURALNESS (BAHASA INDONESIA)');
    expect(systemPrompt).toContain('=== OUTPUT FORMAT CONTRACT ===');
  });
});
