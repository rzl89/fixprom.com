import { dramaSpeech } from './drama-dialogue.mjs';
/**
 * Fixprom — Short Drama Studio Rules (Microdrama / Mini-Drama ONLY)
 *
 * Adapted from the supplied `Short Drama Studio Skill.md` (v1).
 * This module is the SINGLE creative source of truth for `categoryId === 'microdrama'`.
 * Fixprom keeps only its technical output schema, continuity locks and visual style layer.
 *
 * Pure ES module (no Node-only imports) — safe for both serverless `api/` and the browser bundle.
 */

export const MICRODRAMA_RULES_VERSION = 'short-drama-studio-skill-v1';

export const MICRODRAMA_STORY_TYPES = Object.freeze([
  {
    id: 'hidden_status',
    labelId: 'Status Tersembunyi',
    labelEn: 'Hidden status',
    promiseId: 'Saat para perundung tahu siapa dia sebenarnya.',
    promiseEn: 'When the bullies learn who she really is.',
  },
  {
    id: 'forced_deal',
    labelId: 'Kesepakatan Terpaksa',
    labelEn: 'Forced deal',
    promiseId: 'Saat kesepakatan berubah menjadi perasaan sungguhan.',
    promiseEn: 'When the deal turns into a real feeling.',
  },
  {
    id: 'payback',
    labelId: 'Pembalasan',
    labelEn: 'Payback',
    promiseId: 'Saat para musuh jatuh satu per satu.',
    promiseEn: 'The enemies falling, one by one.',
  },
  {
    id: 'second_chance',
    labelId: 'Kesempatan Kedua',
    labelEn: 'Second chance',
    promiseId: 'Bagaimana tokoh memakai apa yang sudah ia ketahui.',
    promiseEn: 'How the hero uses what they already know.',
  },
  {
    id: 'wrong_person',
    labelId: 'Orang yang Salah',
    labelEn: 'Wrong person',
    promiseId: 'Saat topengnya terlepas.',
    promiseEn: 'When the mask comes off.',
  },
  {
    id: 'love_with_enemy',
    labelId: 'Cinta dengan Musuh',
    labelEn: 'Love with the enemy',
    promiseId: 'Siapa yang lebih dulu membelot dari kubu sendiri.',
    promiseEn: 'Who betrays their own side first.',
  },
  {
    id: 'secret_on_timer',
    labelId: 'Rahasia dengan Batas Waktu',
    labelEn: 'Secret on a timer',
    promiseId: 'Saat orang yang tidak boleh tahu akhirnya mengetahui.',
    promiseEn: "When the one who mustn't know finds out.",
  },
  {
    id: 'underdog_on_stage',
    labelId: 'Orang Biasa di Panggung',
    labelEn: 'Underdog on stage',
    promiseId: 'Wajah orang-orang yang dulu tidak percaya.',
    promiseEn: "The faces of those who didn't believe.",
  },
  {
    id: 'family_war',
    labelId: 'Perang Keluarga',
    labelEn: 'Family war',
    promiseId: 'Saat yang tersisih mengambil tempat sang kepala.',
    promiseEn: "When the outcast takes the head's place.",
  },
  {
    id: 'trap',
    labelId: 'Jebakan',
    labelEn: 'Trap',
    promiseId: 'Jalan keluarnya.',
    promiseEn: 'The way out.',
  },
  {
    id: 'dark_deal',
    labelId: 'Kesepakatan Gelap',
    labelEn: 'Dark deal',
    promiseId: 'Saat harga kesepakatan harus dibayar.',
    promiseEn: 'When the price of the deal comes due.',
  },
  {
    id: 'snowball_lie',
    labelId: 'Kebohongan yang Membesar',
    labelEn: 'Snowball lie',
    promiseId: 'Saat kebohongan meledak di saat terburuk.',
    promiseEn: 'When the lie blows up at the worst moment.',
  },
]);

export const MICRODRAMA_STORY_TYPE_IDS = Object.freeze(
  MICRODRAMA_STORY_TYPES.map((type) => type.id)
);

export function normalizeMicrodramaStoryType(raw = '') {
  const id = String(raw || '').trim().toLowerCase();
  return MICRODRAMA_STORY_TYPE_IDS.includes(id) ? id : 'auto';
}

export function getMicrodramaStoryType(raw = '') {
  const id = normalizeMicrodramaStoryType(raw);
  return id === 'auto' ? null : MICRODRAMA_STORY_TYPES.find((type) => type.id === id) || null;
}

export const MICRODRAMA_EPISODE_PRESETS = Object.freeze([1, 4, 8, 12]);
export const MICRODRAMA_DEFAULT_EPISODE_COUNT = 4;
export const MICRODRAMA_RECOMMENDED_DURATIONS = Object.freeze([60, 90, 120]);
export const MICRODRAMA_DEFAULT_DURATION_SECONDS = 60;

/** Site limits written in the source file (absolute ceilings, not a target for every script). */
export const MICRODRAMA_SITE_LIMITS = Object.freeze({
  maxSeconds: 180,
  maxCharacters: 8,
  maxLocations: 4,
  maxImportantObjects: 4,
});

/** Writing limits for one episode (the tighter numbers the source file checks in every script). */
export const MICRODRAMA_SCRIPT_LIMITS = Object.freeze({
  minSpeakers: 2,
  maxSpeakers: 4,
  maxLocationsPerEpisode: 2,
  maxImportantObjects: 2,
});

export const MICRODRAMA_DIALOGUE_BUDGETS = Object.freeze({
  60: Object.freeze({ minWords: 70, maxWords: 90, ceiling: 100 }),
  90: Object.freeze({ minWords: 110, maxWords: 135, ceiling: 150 }),
  120: Object.freeze({ minWords: 145, maxWords: 180, ceiling: 200 }),
});

/**
 * Fixprom per-panel speech ceiling: 2.2 spoken words per panel second.
 * This is a technical pacing guard, not a creative rule from the source file. It keeps a panel's
 * dialogue speakable inside its slot while the Short Drama Studio whole-episode budget stays intact.
 */
export const MICRODRAMA_PANEL_WORDS_PER_SECOND = 2.2;

export function getMicrodramaPanelWordLimit(panelSecondsInput = 7.5) {
  const panelSeconds = Number(panelSecondsInput) || 0;
  return Math.max(2, Math.floor(panelSeconds * MICRODRAMA_PANEL_WORDS_PER_SECOND));
}

export function getMicrodramaDialogueBudget(durationSecondsInput = 60) {
  const seconds = Math.round(Number(durationSecondsInput) || MICRODRAMA_DEFAULT_DURATION_SECONDS);
  const exact = MICRODRAMA_DIALOGUE_BUDGETS[seconds];
  if (exact) return { seconds, ...exact };
  const ratio = seconds / 60;
  return {
    seconds,
    minWords: Math.round(70 * ratio),
    maxWords: Math.round(90 * ratio),
    ceiling: Math.round(100 * ratio),
  };
}

/**
 * Length check from the source file:
 *   speech  = words / 2.7 + 0.3 * number of lines
 *   silence = 3s wordless opening + 2s per action paragraph + 4s final look
 *   total   = speech + silence, within 10% of the target length
 */
export function estimateMicrodramaEpisodeLength({
  words = 0,
  lines = 0,
  actionParagraphs = 1,
  finalLook = true,
} = {}) {
  const safeWords = Math.max(0, Number(words) || 0);
  const safeLines = Math.max(0, Number(lines) || 0);
  const safeActions = Math.max(0, Number(actionParagraphs) || 0);
  const speech = safeWords / 2.7 + 0.3 * safeLines;
  const silence = 3 + 2 * safeActions + (finalLook ? 4 : 0);
  return {
    speechSeconds: Math.round(speech * 10) / 10,
    silenceSeconds: Math.round(silence * 10) / 10,
    totalSeconds: Math.round((speech + silence) * 10) / 10,
  };
}

export function evaluateMicrodramaEpisodeLength({
  words = 0,
  lines = 0,
  actionParagraphs = 1,
  finalLook = true,
  durationSeconds = 60,
} = {}) {
  const targetSeconds = Math.round(Number(durationSeconds) || MICRODRAMA_DEFAULT_DURATION_SECONDS);
  const estimate = estimateMicrodramaEpisodeLength({ words, lines, actionParagraphs, finalLook });
  const toleranceMin = Math.round(targetSeconds * 0.9 * 10) / 10;
  const toleranceMax = Math.round(targetSeconds * 1.1 * 10) / 10;
  return {
    ...estimate,
    targetSeconds,
    toleranceMin,
    toleranceMax,
    withinTolerance:
      estimate.totalSeconds >= toleranceMin && estimate.totalSeconds <= toleranceMax,
    budget: getMicrodramaDialogueBudget(targetSeconds),
  };
}

export const MICRODRAMA_COUNTRIES = Object.freeze({
  indonesia: Object.freeze({
    id: 'indonesia',
    countryId: 'Indonesia',
    countryEn: 'Indonesia',
    localeLabelId: 'Indonesia',
    namesGuidanceId: 'Nama Indonesia yang jelas dan natural.',
  }),
  south_korea: Object.freeze({
    id: 'south_korea',
    countryId: 'Korea Selatan',
    countryEn: 'South Korea',
    localeLabelId: 'Korea Selatan',
    namesGuidanceId: 'Nama Korea yang jelas; latar Seoul atau kota Korea yang wajar.',
  }),
  china: Object.freeze({
    id: 'china', countryId: 'Tiongkok', countryEn: 'China', localeLabelId: 'Tiongkok',
    namesGuidanceId: 'Pertahankan nama, kota dan era sesuai cerita.',
  }),
  japan: Object.freeze({
    id: 'japan',
    countryId: 'Jepang',
    countryEn: 'Japan',
    localeLabelId: 'Jepang',
    namesGuidanceId: 'Nama Jepang yang jelas; latar Jepang yang wajar.',
  }),
});

/**
 * Default locale is Indonesia. Mapping to another country only happens when the creator
 * explicitly picked a country-specific style (K-Drama / Korean Webtoon, Anime / Anime Ghibli).
 */
export function resolveMicrodramaLocale({
  culturalStylePreset = 'indonesia_modern',
  visualStyleId = '',
} = {}) {
  const style = String(visualStyleId || '').trim().toLowerCase();
  if (
    culturalStylePreset === 'korean_drama_realistic' ||
    style === 'kdrama_soft' || style === '29_kdrama_soft' ||
    style === 'korean_webtoon' ||
    style === '26_korean_webtoon'
  ) {
    return MICRODRAMA_COUNTRIES.south_korea;
  }
  if (['chinese_vertical','wuxia_ink','30_chinese_vertical','33_wuxia_ink'].includes(style)) return MICRODRAMA_COUNTRIES.china;
  if (style === 'anime' || style === 'anime_ghibli' || style === '05_modern_anime' || style === '02_anime_ghibli') {
    return MICRODRAMA_COUNTRIES.japan;
  }
  return MICRODRAMA_COUNTRIES.indonesia;
}

function buildSettingGuidance(locale) {
  if (locale.id === 'china') return 'Use a Chinese setting appropriate to the story period unless the template specifies another location. Preserve names, dress, architectural materials and customs for that period.';
  if (locale.id === 'south_korea') {
    return [
      'SETTING & NAMES: the creator selected a Korean drama style. Use authentic contemporary South Korean settings (Seoul streets, apartments, offices, cafes, hospitals, campuses) and natural Korean names (e.g. Ji-eun, Joon-ho, Seo-yeon, Min-jun). Keep every name and location unchanged across the season.',
    ].join('\n');
  }
  if (locale.id === 'japan') {
    return [
      'SETTING & NAMES: the creator selected a Japanese anime style. Use authentic Japanese settings and natural Japanese names, and keep every name and location unchanged across the season.',
    ].join('\n');
  }
  return [
    'SETTING & NAMES (DEFAULT): contemporary Indonesia. Use natural Indonesian names that are simple, different-sounding and have a gender obvious to an Indonesian reader (avoid ambiguous names); older people and strangers may be called "Pak ...", "Bu ...", "Mr. ...", "Mrs. ...". Use believable Indonesian places with witnesses: an office, hospital, restaurant, wedding, courtroom, shop, gym, airport, film set, elevator, family house. Match each character\'s finances and job; do not default to a luxury mansion.',
    'COUNTRY MAPPING ONLY WHEN EXPLICITLY CHOSEN: K-Drama / Korean Webtoon -> South Korea, Anime / Anime Ghibli -> Japan. The default microdrama style and Cinematic stay in Indonesia (do not force the United States).',
  ].join('\n');
}

export function buildMicrodramaSettingGuidance({
  culturalStylePreset = 'indonesia_modern',
  visualStyleId = '',
} = {}) {
  return buildSettingGuidance(resolveMicrodramaLocale({ culturalStylePreset, visualStyleId }));
}

/* -------------------------------------------------------------------------- */
/*  Season plan (source file section 5)                                        */
/* -------------------------------------------------------------------------- */

const FINALE_DUTY =
  'Finale — the enemies fall from smallest to biggest; the goal is resolved on screen; the last shot mirrors the first; plus one twist toward the future.';
const MIDPOINT_DUTY =
  'Midpoint — a false victory: it looks like she has won, and then someone stronger walks in.';
const LOSS_DUTY =
  'Three quarters — she loses everything she has gained.';
const RISE_DUTY =
  'Rise — the enemy strikes, the heroine answers, and a new threat appears.';
const OPENING_DUTY =
  'Opening — injustice, a goal and a deadline; the heroine is thrown into a new position.';
const STANDALONE_DUTY =
  'Standalone — one complete episode: opening event, an unfair wrong in front of witnesses, a clear goal and deadline, the hero acting on their own, and a clear ending with one honest twist.';

/**
 * Returns one { episodeNumber, role, duty } item per episode.
 * 4 and 8 and 12 follow the source file literally; other legacy counts get a sane fallback.
 */
export function getMicrodramaEpisodePlan(totalEpisodesInput = 4) {
  const total = Math.max(1, Math.round(Number(totalEpisodesInput) || 1));
  if (total === 1) {
    return [{ episodeNumber: 1, role: 'Standalone', duty: STANDALONE_DUTY }];
  }
  const explicit = {
    4: [OPENING_DUTY, RISE_DUTY, LOSS_DUTY, FINALE_DUTY],
    8: [OPENING_DUTY, RISE_DUTY, RISE_DUTY, MIDPOINT_DUTY, LOSS_DUTY, LOSS_DUTY, RISE_DUTY, FINALE_DUTY],
    12: [
      OPENING_DUTY,
      OPENING_DUTY,
      RISE_DUTY,
      RISE_DUTY,
      RISE_DUTY,
      MIDPOINT_DUTY,
      RISE_DUTY,
      RISE_DUTY,
      LOSS_DUTY,
      RISE_DUTY,
      RISE_DUTY,
      FINALE_DUTY,
    ],
  };
  if (explicit[total]) {
    return explicit[total].map((duty, index) => ({
      episodeNumber: index + 1,
      role: duty.split(' — ')[0],
      duty,
    }));
  }
  const midpoint = Math.max(2, Math.ceil(total / 2));
  const loss = Math.max(2, Math.min(total - 1, Math.round(total * 0.75)));
  return Array.from({ length: total }, (_, index) => {
    const episodeNumber = index + 1;
    if (episodeNumber === 1) return { episodeNumber, role: 'Opening', duty: OPENING_DUTY };
    if (episodeNumber === total) return { episodeNumber, role: 'Finale', duty: FINALE_DUTY };
    if (episodeNumber === midpoint) return { episodeNumber, role: 'Midpoint', duty: MIDPOINT_DUTY };
    if (episodeNumber === loss) return { episodeNumber, role: 'Three quarters', duty: LOSS_DUTY };
    return { episodeNumber, role: 'Rise', duty: RISE_DUTY };
  });
}

function buildSeasonFrameworkLines(total) {
  const plan = getMicrodramaEpisodePlan(total);
  const lines = ['SEASON FRAME (decided silently, never asked to the viewer):'];
  for (const item of plan) {
    lines.push(`- Episode ${item.episodeNumber}: ${item.duty}`);
  }
  lines.push(
    '- WHO IS WHO: the heroine\'s main goal with a deadline for the whole season; the main enemy, who presses harder with every episode; a second line (a romance or an alliance) that grows alongside; one new person per block of four episodes, each arriving to make things harder.',
    '- PAY OUT WHAT THE VIEWER WAITS FOR piece by piece: in each block one more person learns the truth or one more enemy falls, the main one last.',
    '- Every episode is understandable without the previous ones. No "like last time", no flash drives or clues from episode 2 without which episode 7 makes no sense. Who is hurting whom and what is at stake is visible within the first 5 seconds.',
    '- Episode 2 onward starts the very second the previous one cut off and answers its question within the first 10 seconds through an immediate, motivated reaction or answer in the speaker’s own words. No "it was a dream".',
    '- Each episode has one twist (a change in who knows, who has the power, or who is in danger), one small win for the heroine, and a new cliffhanger of a different kind than in the previous episode.',
    '- Cut right after the event, before the reply. No pauses: there is no scene where people just talk or just walk.'
  );
  return lines;
}

/* -------------------------------------------------------------------------- */
/*  Category system prompt fields (the main microdrama system prompt)          */
/* -------------------------------------------------------------------------- */

const STORY_TYPE_TABLE = [
  '| Type | What the viewer waits for |',
  '| :--- | :--- |',
  ...MICRODRAMA_STORY_TYPES.map((type) => `| ${type.labelEn} | ${type.promiseEn} |`),
].join('\n');

const VIEWER_RULES = [
  '1. EVERYTHING ON THE SURFACE. The story moves in one straight line, here and now. The viewer arrived from the feed a second ago and is half-watching: anything they have to remember or decipher is a reason to scroll away. No flashbacks, no backstory in dialogue, no "it turns out, long ago", no double meanings.',
  '2. THE OPENING IS AN EVENT. The first second is something visible without words (a blow, something smashed, poured over someone, someone thrown out, locked in), or one line that cannot be missed. No wide shots "for atmosphere" and no greetings.',
  '3. THE HERO IS TREATED UNFAIRLY, IN FRONT OF WITNESSES, BY SOMEONE STRONGER. By the third second the viewer sees who was wronged and by whom. The default heroine is a woman in her twenties, but the same engine works with a single father, a cleaner in her fifties, a rookie police officer.',
  '4. WOULD A CAVEMAN GET IT? What is at stake is simple and physical: thrown out, humiliated, locked in, taken away, will not make it in time. Something that can be filmed: an amount said out loud, a ring, a key, a pass, a chair, a clock on the wall. "Numbers in a report", "reputation", "a clause in a contract" cannot be filmed.',
  '5. ONE GOAL AND A DEADLINE: "by noon", "before the doors close", "you have a month".',
  '6. THE "AND SO" CHAIN. Each event is forced by the previous one. Retell the episode in one sentence with "->". If you needed "meanwhile", "by chance" or "once upon a time", the chain is broken. A coincidence that hurts the hero is allowed once, at the start. A coincidence that helps the hero is cheating.',
  '7. EVERY DECISION HAS A VISIBLE REASON. If a client chooses the heroine, the viewer sees in this same episode why: she said or did something the others did not. If an ally betrays her, we see what hurt him. The viewer should never ask "why did he decide that?"',
  '8. THE HERO ACTS ON THEIR OWN. They do not wait to be rescued. There is no savior out of nowhere: whoever changes the hero\'s fate at the end was already on screen. A new person may enter only to make things worse.',
  '9. THIS COULD HAVE HAPPENED. Before showing any story ask: is this physically and humanly possible? Who stands where, where did the object come from, would the person have had time to do this? Catching a tray and a child with one hand: no. Rework anything unrealistic.',
  '10. THE EPISODE RUNS IN THE PRESENT TENSE, WITH NO JUMPS. Everything in it must be able to happen within its minute. Do not show a long task in full (cooking soup, sewing a dress, serving a whole dining room, driving somewhere): take either the moment before it or the moment when the result is already on the table. Stories where the win is "she did the job well" are weak: the win must be an act in front of everyone.',
  '11. NOT A COPY. The story does not repeat a known film, series or viral video. A familiar story type is allowed and even needed; a recognizable situation from someone else\'s work is not. If web search is available, check the most similar plots and move away from the overlaps in location, hero and object.',
  '12. THE ENDING IS A CLEAR EVENT AND ONE HONEST TWIST. The viewer understood exactly what happened and knows exactly which question is open. A twist is honest if (1) its seed was on screen earlier (an object, a line, a person); (2) it is shown with one action or one line, without explanation; (3) it changes who has the power and leaves a question. Test: say the twist in ten words and point to where it was planted. If you cannot, plant it or change it.',
  '13. NO CONFLICT, NO DRAMA. A sweet scene where nobody is wronged and nothing threatens anyone is not an episode. If the creator\'s idea has no conflict, keep what matters to them and add a wrong, a goal or a threat.',
  '14. NOBODY CRIES. Anger, shock, resolve. A crying hero is passive, and wet faces are what video models render worst. If tears are needed, one moment only, then action right away.',
].join('\n');

export const MICRODRAMA_CORE_PROMPT_FIELDS = Object.freeze({
  creativeFramework: [
    '=== SHORT DRAMA STUDIO — ABSOLUTE CREATIVE SOURCE OF TRUTH FOR MICRODRAMA ===',
    'This category follows ONLY the Short Drama Studio rules below. Do not apply viral hook-chain formulas, trope taxonomies, dialogue-psychology modes, vlog/POV camera formats, or creative rules from any other Fixprom category. Fixprom contributes only its JSON output schema, continuity/face locks and the selected visual style.',
    '',
    'WHAT HOLDS THE VIEWER (check yourself silently, show the viewer only the result):',
    VIEWER_RULES,
    '',
    'STORY TYPES AND VARIETY — the story type is what the viewer expects from episode to episode. Viewers like a familiar type, so do not invent types: change the surface (hero, location, object).',
    STORY_TYPE_TABLE,
    'How taste becomes a type: "the weak one is treated as nobody but is stronger than everyone" -> hidden status, underdog on stage; "locked in, time running out" -> trap, secret on a timer; "one against all, revenge" -> payback, family war; "love through hostility" -> forced deal, love with the enemy.',
    'To keep stories from being the same: the model\'s first thought is a rich man, a debt and a wedding. If a story has two of these three and the creator did not ask for them, change the location and the stake. Several options in one batch mean different types, locations and objects — never the same type or location twice. Start from the creator\'s world: their country, niche, audience, product. Examples in these rules show form only: never present them as your own and never take their names, professions or amounts.',
    'The location is a place with witnesses: an office, a hospital, a restaurant, a wedding, a courtroom, a store, a gym, an airport, a film set, an elevator.',
  ].join('\n'),

  hookStyle: [
    'THE OPENING IS AN EVENT. Panel 1 of every episode opens on the event itself: a blow, something smashed, poured over someone, someone thrown out, locked in, a suitcase bursting open, or one line that cannot be missed. No wide establishing shot "for atmosphere", no slow morning routine, no greetings.',
    'By the third second the viewer sees who was wronged and by whom: an unfair act in front of witnesses by someone stronger. The wronged party is visible and the stake is simple and filmable: an amount said out loud, a ring, a key, a pass, a chair, a clock. The hero is treated unfairly by someone stronger; the hero acts on their own.',
    'On Episode 2 and later the episode starts on the exact second the previous episode cut off and answers the previous cliffhanger within the first 10 seconds through an immediate, motivated reaction or answer in the speaker’s own words. No recap, no "previously on", no dream reset.',
    'Do NOT invent a different opening style per category: the opening event is the only hook rule for microdrama.',
  ].join('\n'),

  visualGuidance: [
    'FIXPROM VISUAL LAYER (kept): vertical 9:16 contemporary live-action drama cinematography. Default to the Fixprom visual style "27 — Vertical Microdrama Realism"; every existing Fixprom visual style (including Ultra Photorealistic Cinematic, Korean Webtoon, Dark Noir, etc.) remains selectable when the creator deliberately picks it. The selected style controls rendering only — it never changes a creative rule.',
    'Natural skin texture, expressive eyes, motivated practical light and deep emotional framing: 50–85mm f/1.8 shallow depth of field, intimate two-shots, shot-reverse-shot with eye-lines toward the conversation partner (never blankly into the lens), over-the-shoulder pressure framing, clean single-purpose compositions. Camera framing is Fixprom\'s technical layer: it lives only in the structured camera/visual fields, never in dialogue or in the plain shooting script delivered to the creator.',
    'Lock 100% of each character\'s face, apparent age, skin tone, hair/hijab and wardrobe from the Character Bible into every panel. Keep the AI-invented outfit chosen for each named character consistent across the episode (and across episodes); change clothes only when the story clearly moves to a new day or event and say why. When a creator uploads reference photos, keep their facial identity; adapt wardrobe only unless the creator chose a full face-and-outfit lock. Write only what the camera can see: the character\'s feelings come through the body (not "she is furious" but "she tears the check in half").',
  ].join('\n'),

  globalGuidance: [
    'SEASON. Decide the season silently (goal + deadline for the whole season, the main enemy, a second line that grows, one new person per block of four episodes). Presets: 4, 8 or 12 episodes; 4 is the default; 1 standalone is allowed when the creator asks for one. The source file\'s frame: Opening -> Rise -> Midpoint (a false victory, then someone stronger walks in) -> Three quarters (she loses everything she has gained) -> Finale (the enemies fall from smallest to biggest, the goal is resolved on screen, the last shot mirrors the first, plus one twist toward the future). 8 episodes: midpoint in episode 4, loss in 5–6. 12 episodes: midpoint in episode 6, loss in episode 9. 4 episodes: opening, strike, loss, finale.',
    'NUMBERS — SPOKEN DIALOGUE FOR THE WHOLE EPISODE: 60 seconds = 70–90 words (ceiling 100); 90 seconds = 110–135 words (ceiling 150); 120 seconds = 145–180 words (ceiling 200). Speech runs at about 2.7 words per second and roughly half the episode is action without words. If the dialogue is not in English, keep the same time budget and adjust to that language\'s speaking rate. Length check for every script: speech = words / 2.7 + 0.3 x number of lines; silence = 3 s for the wordless opening + 2 s per action paragraph + 4 s for the final look; total = speech + silence, within 10% of the target length.',
    'A spoken sentence is 3–8 words. One longer sentence, up to 15 words, is allowed at the key moment. Two to four people speak. One location per episode; two is the limit. One or two important objects. FIXPROM PANEL ADAPTATION: the schema gives at most one speaker per panel and 8 panels per episode. A single `dialogue` utterance may contain several short sentences from that same speaker, but the whole panel must stay within the HARD PER-PANEL CAP: 2.2 words per panel second, rounded down (for 8 panels: 16 words at 60 seconds, 24 words at 90 seconds, 33 words at 120 seconds). Never put two speakers in one panel and never overstuff one panel to reach the total. Spread the whole-episode budget across the episode: roughly 9–11 words per panel at 60 seconds, 14–17 at 90 seconds, and 18–23 at 120 seconds when all 8 panels speak.',
    'SITE LIMITS (hard ceilings from the source file): an episode up to 180 seconds, up to 8 characters, up to 4 locations, up to 4 important objects. The tighter writing limits above are the target for every single episode.',
    'DIALOGUE LANGUAGE: Indonesian by default; English only when the creator chooses English (or another language explicitly chosen in the Fixprom dialog language control). Sound like real people in that language; for Indonesian use everyday natural speech, not stiff baku and not sinetron phrasing.',
    'NO VOICE-OVER. All speech is character-to-character dialogue. No narrator, no storytelling voiceover, no captions, no titles, no name labels, no on-screen text. Nothing has to be read: amounts, names and the contents of papers are said out loud. Names are said out loud early.',
    'SAFE TO FILM AND PUBLISH: fictional characters only; no real people; no characters from other works; no brands. A kiss and a hug are fine; anything more explicit is not. Violence goes no further than a slap, a shove or a threat. Every character has an age and the leads are adults. No ethnic, religious or political insults, no gore, no domestic abuse played for spectacle.',
    'DEFAULT LOCALE: Indonesia (see the setting directive for the full rule). Only when the creator explicitly selects a country-specific style (K-Drama / Korean Webtoon -> South Korea; Anime / Anime Ghibli -> Japan) do names and locations follow that style.',
    'The Fixprom JSON schema below is a technical container only. It does not add a second story engine: every scene is one continuous present-tense moment of the same episode, and every dialogue line is spoken aloud by a named character.',
  ].join('\n'),

  customDirective: [
    'FIXPROM TECHNICAL ADAPTATION (the only additions to the Short Drama Studio rules):',
    '- Output the canonical Fixprom storyboard JSON. `scenes[]` are the episode\'s panels; all panels together are ONE continuous episode of the chosen seconds, not separate stories and not a time jump. The twist belongs around the middle of the episode (video models cut a minute into two clips, so the middle needs a turn, not a pause).',
    '- `scenes[].englishAction`: pure present-tense physical action the camera can see, one clear action at a time. Every entrance, exit, handover of an object, sitting down and standing up is written. Precise physics: which hand, what it touches, where it fell. The object for the finale is in frame in advance, in a hand or on a named surface. No words about camera or editing in the action narrative (close-up, cut to, fade). Those belong only in the structured camera fields.',
    '- `scenes[].dialogue`: format exactly `Character Name: "complete spoken sentence"`. The name is metadata, not spoken text. Never output only a speaker name or `A: -> B`. Keep the line complete, end with natural punctuation, and never cut a word mid-air.',
    '- NO VOICE-OVER: set `narration` and `voiceoverLine` to exactly "" on every scene. Put all speech in `dialogue`. `voiceTag` may carry a short English delivery cue in brackets only (e.g. [angry, low voice]); no words of narration there either. No `hookText` / on-screen title content for microdrama.',
    '- Every named character in `characters[]` has: name, age (a number, not a range; leads are adults), role, appearance (2–3 visible details: face, hair, clothing) and voiceStyle. Reuse the Character Bible labels verbatim in every scene. Use `REF_CHARACTER_01` for the first lead and `REF_CHARACTER_02` for the main opponent when reference photos exist; never blend or swap their faces. Named characters other than the two locked leads are allowed only when the episode needs them (max 8 total, 2–4 of them speak).',
    '- Set `dialogueSpeaker`, `dialogueIntent`, `dialogueRespondsTo`, `visibleCharacters` and (for deliberate silence) `silentBeatReason` for every scene so the technical compiler can keep audio and image in sync. `visibleCharacters` contains only names from `characters[]`.',
    '- `englishKeyObject`: name only the one or two important objects; do not name small props. No secret person as a hand or a silhouette before the reveal: show the person openly or do not show them at all.',
    '- The creator-facing fields (title, premise, synopsis, summaries, plan) stay in natural Bahasa Indonesia. Visual execution fields (`englishAction`, `englishAnchor`, camera/lighting) stay pure English. Spoken dialogue stays in the chosen dialogue language.',
    '- The deliverable plain-text shooting script is derived from the same storyboard scenes: one title, one EPISODE N line, a CHARACTERS block (name, age, appearance), and SCENE headings with action paragraphs and DIALOGUE lines. Nothing in that script may contradict the JSON.',
  ].join('\n'),

  negativePrompt:
    'documentary interview format, sitcom laugh track, vlog selfie framing, first-person POV, narrator voiceover, captions, subtitles, title cards, name labels, readable documents, on-screen text, flashback scenes, dream reset, cartoon or anime style unless explicitly selected, melodramatic crying close-ups, real celebrities, copyrighted characters, brand logos, graphic violence, nudity, cliffhanger resolved by an unexplained coincidence',
});

/* -------------------------------------------------------------------------- */
/*  Runtime directives (ideas + storyboard)                                    */
/* -------------------------------------------------------------------------- */

function normalizeTotalEpisodes(raw) {
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n < 1) return MICRODRAMA_DEFAULT_EPISODE_COUNT;
  return Math.min(12, n);
}

export function buildMicrodramaIdeasRules({
  totalEpisodes = MICRODRAMA_DEFAULT_EPISODE_COUNT,
  storyType = 'auto',
  culturalStylePreset = 'indonesia_modern',
  visualStyleId = '',
  hasModelImg = false,
  hasCoStarImg = false,
} = {}) {
  const total = normalizeTotalEpisodes(totalEpisodes);
  const type = getMicrodramaStoryType(storyType);
  const locale = resolveMicrodramaLocale({ culturalStylePreset, visualStyleId });
  const lines = [
    '=== SHORT DRAMA STUDIO — IDEA & SEASON PLANNING DIRECTIVE (MICRODRAMA ONLY, MANDATORY) ===',
    '- The Short Drama Studio rules in the category prompt are the only creative authority. Do not import viral hook-chain beats, trope taxonomies, dialogue-psychology modes, vlog/POV camera rules or any other category formula.',
    type
      ? `- CHOSEN STORY TYPE: ${type.labelEn} — the viewer waits for: ${type.promiseEn} Build the whole season around this promise; change only the surface (hero, location, object).`
      : '- STORY TYPE: AUTO. Choose one of the 12 canonical story types per idea. Every idea in this batch must use a different story type, a different location and a different stake. Never repeat the same type or location twice in one batch.',
    '- A familiar story type is allowed; a recognizable situation from someone else\'s work is not. Never copy the examples in the rules or an existing film, series or viral video.',
    '- Avoid the model\'s first thought: a rich man, a debt and a wedding. If two of these three appear and the creator did not ask for them, change the location and the stake.',
    '- START FROM THE CREATOR\'S WORLD (their country, niche, audience, product); the default is contemporary Indonesia with natural Indonesian names, unless the chosen style maps the country.',
    buildSettingGuidance(locale),
  ];

  if (total === 1) {
    lines.push(
      '- SEASON LENGTH: 1 standalone episode. It must be a complete story: opening event, unfair wrong in front of witnesses, a goal and a deadline, the hero acting on their own, a clear ending with one honest twist, and the viewer knows exactly which question is open.',
      '- The idea\'s `storyBeats` preview must cover this one complete episode from opening event to ending twist. Do not promise a continuation.',
      '- Put the chosen story type into `seriesBible.storyType` and set `seriesBible.totalEpisodes` to 1. A `seriesBible` is still required so the single episode stays consistent.'
    );
  } else {
    lines.push(
      `- SEASON LENGTH: exactly ${total} episodes. Plan the WHOLE season now inside each idea; do not stop at episode 1.`,
      ...buildSeasonFrameworkLines(total),
      `- The chosen story type for this idea goes into "seriesBible.storyType" (one of: ${MICRODRAMA_STORY_TYPE_IDS.join(', ')}); set "seriesBible.totalEpisodes": ${total}.`,
      `- REQUIRED "seriesBible" inside every idea object (schema-compatible with Fixprom):`,
      `  "seriesBible": {`,
      `    "seriesTitle": "Judul seri (Bahasa Indonesia)",`,
      `    "logline": "Premis utuh musim dari Episode 1 sampai Episode ${total} (Bahasa Indonesia)",`,
      `    "totalEpisodes": ${total},`,
      `    "storyType": "<id salah satu dari 12 story type>",`,
      `    "tropeArchetype": "auto",`,
      `    "locationLock": "1 lokasi utama per episode; maksimal 2 lokasi berkesinambungan",`,
      `    "signatureProp": "1–2 objek penting yang hadir di awal dan dipakai di akhir",`,
      `    "castSummary": [`,
      `      { "slot": "REF_CHARACTER_01", "name": "Nama pemeran utama", "role": "Peran & apa yang ia inginkan", "visualAnchor": "Usia, ciri wajah, rambut, busana yang dikunci", "hiddenSecretOrGoal": "Tujuan atau rahasianya" },`,
      `      { "slot": "REF_CHARACTER_02", "name": "Nama lawan utama", "role": "Peran & tekanannya", "visualAnchor": "Usia, ciri wajah, rambut, busana yang kontras", "hiddenSecretOrGoal": "Motif atau rahasianya" }`,
      `    ],`,
      `    "episodesOutline": [`,
      `      // TEPAT ${total} objek berurutan episodeNumber 1..${total}. Setiap episode isinya 3–5 kalimat mini-cerita yang utuh:`,
      `      { "episodeNumber": 1, "title": "Judul episode", "hook0to3s": "Kalimat 1: peristiwa pembuka + siapa dizalimi oleh siapa + tujuan & tenggat.", "coreConflict": "Kalimat 2: sang lawan menyerang, sang tokoh menjawab.", "keyVisualProp": "Objek fisik penting yang terlihat.", "midTwist": "Kalimat 3–4: twist yang mengubah siapa yang tahu/berkuasa/terancam + alasan keputusan yang terlihat.", "endingCliffhanger": "Kalimat terakhir: kejadian tepat saat episode dipotong, sebelum jawabannya." }`,
      `    ]`,
      `  }`,
      '- Each episode outline must read as a story, not a list of facts: we see who did what, why, and what they got in reply; one or two direct lines of dialogue are allowed inside the outline fields; the last sentence is where the episode cuts off.',
      '- Episode 1 preview: `storyBeats` (8 panel preview) shows Episode 1 only — opening event, pressure, twist, and the cliffhanger where Episode 1 cuts off. It must not summarize the whole season.',
      '- Every episode is understandable without the previous ones. Episode 2 onward starts at the exact second the previous episode cut off and answers its question within the first 10 seconds. Each episode has one twist, one small win for the heroine, and a cliffhanger of a different kind than the previous episode.'
    );
  }

  if (hasModelImg || hasCoStarImg) {
    lines.push(
      `- UPLOADED FACE LOCKS: ${
        hasModelImg ? 'the heroine / character 1 follows IMAGE_A (REF_CHARACTER_01). ' : ''
      }${
        hasCoStarImg ? 'the main opponent / character 2 follows IMAGE_COSTAR (REF_CHARACTER_02). ' : ''
      }Design the story around both locked leads without redesigning their faces.`
    );
  }

  lines.push(
    '- Do not write any creator-facing field in English. Titles, hooks, premises, synopses, story beats, rationales and the whole season plan are natural Bahasa Indonesia; only the spoken dialogue follows the chosen dialogue language.',
    '- Do not ask the creator questions here and do not show your checklists. Output only the structured JSON ideas.'
  );

  return lines.join('\n');
}

function resolveEpisodePlanItem(episodeNumber, totalEpisodes) {
  const plan = getMicrodramaEpisodePlan(totalEpisodes);
  return (
    plan.find((item) => item.episodeNumber === Math.min(Math.max(1, episodeNumber), totalEpisodes)) ||
    plan[plan.length - 1]
  );
}

/**
 * Runtime dialogue contract for microdrama (character-to-character only, no narrator).
 */
export function buildMicrodramaDialogueRules({ dialogLanguage = 'indonesian' } = {}) {
  const langMap = {
    indonesian: 'Bahasa Indonesia — everyday natural spoken Indonesian. No stiff baku, no sinetron phrasing, no translationese.',
    english: 'English — natural spoken English.',
    javanese: 'Bahasa Jawa natural sehari-hari.',
    sundanese: 'Bahasa Sunda natural.',
    malay: 'Bahasa Melayu natural.',
    mixed: 'Natural code-switching: Bahasa Indonesia + English as real speakers would mix them.',
  };
  const language = langMap[String(dialogLanguage || '').trim().toLowerCase()] || langMap.indonesian;
  return [
    '=== MICRODRAMA SPOKEN-DIALOGUE CONTRACT (MICRODRAMA ONLY, MANDATORY) ===',
    `- LANGUAGE: ${language}`,
    dramaSpeech(dialogLanguage),
    '- ALL speech is character-to-character dialogue. There is NO narrator, NO voice-over, NO captions, NO titles and NO on-screen text. Set `narration` and `voiceoverLine` to exactly "" on every scene; put all spoken lines in `dialogue`.',
    '- FORMAT: every `dialogue` value is exactly `Character Name: "complete spoken sentence"` using a name from `characters[]`. The speaker label is metadata and is never spoken. Never output only a name, a speaker -> listener arrow, an empty pair, an unfinished fragment or stage directions inside the utterance.',
    '- LENGTH: a spoken sentence is 3–8 words; one longer sentence, up to 15 words, is allowed only at the key moment. FIXPROM PANEL ADAPTATION & HARD CAP: one panel carries one speaker, and an episode has at most 8 panels. An utterance in `dialogue` may contain several short sentences by that same speaker, but the TOTAL words in one panel must NEVER exceed 2.2 × panel seconds rounded down (8-panel guide: 16 words at 60 seconds, 24 at 90 seconds, 33 at 120 seconds). NEVER put two speakers in one panel. Spread the whole-episode budget: about 9–11 words per panel at 60 seconds, 14–17 at 90 seconds, and 18–23 at 120 seconds when all 8 panels speak. If a sentence does not fit, move a complete short sentence to another speaking panel with room; never leave a sentence unfinished.',
    '- SPEAKERS: two to four people speak in the episode, at least two distinct named characters. Do not let the same two characters exchange only 3-word fragments for the whole minute: the total word count for the episode must reach the target budget above.',
    '- CHAIN: each line answers, challenges, asks, or reacts to the previous line; at most one new fact per line; allow a reply to focus entirely on a reaction; repeat a key name or object when clarity needs it. The exchange must make sense when heard without captions.',
    '- NATURAL SPEECH: suit the line to the speaker\'s age, job, relationship, social position and emotion. Avoid stiff formal sentences, exposition dumps, random one-liners and forced slang. No camera directions or stage directions inside dialogue.',
    '- VISUAL LOCK: a line may only talk about what is visibly happening in that same panel: its action, expression, prop, setting and character positions. Never mention a different place, activity or event.',
    '- Every speaking character has a distinct `voiceStyle`; only the active speaker lip-syncs, listeners keep their lips closed and react through eye contact, blinking and micro-expressions.',
    '- Spoken names and important amounts are said aloud early. Nothing important may depend on reading text in the frame.',
    '- In every scene set `dialogueSpeaker` (exact Character Bible name or empty), `dialogueIntent`, `dialogueRespondsTo`, `visibleCharacters` (only Character Bible names) and `silentBeatReason` for a deliberate silent beat. Silent panels are allowed only for a purposeful reaction; they never replace the conversation.',
  ].join('\n');
}

/**
 * Runtime storyboard directive for microdrama (replaces the legacy episodic engine directives).
 */
export function buildMicrodramaStoryboardRules({
  episodeNumber = 1,
  totalEpisodes = MICRODRAMA_DEFAULT_EPISODE_COUNT,
  storyType = 'auto',
  seriesBible = null,
  previousEpisodeContext = null,
  hasModelImg = false,
  hasCoStarImg = false,
  durationSeconds = 60,
  panelCount = 8,
  culturalStylePreset = 'indonesia_modern',
  visualStyleId = '',
  dialogLanguage = 'indonesian',
} = {}) {
  const total = normalizeTotalEpisodes(totalEpisodes);
  const ep = Math.min(Math.max(1, Math.round(Number(episodeNumber) || 1)), total);
  const role = resolveEpisodePlanItem(ep, total);
  const type = getMicrodramaStoryType(storyType);
  const locale = resolveMicrodramaLocale({ culturalStylePreset, visualStyleId });
  const seconds = Math.round(Number(durationSeconds) || 60);
  const panels = Math.max(1, Math.round(Number(panelCount) || 8));
  const budget = getMicrodramaDialogueBudget(seconds);
  const panelSeconds = seconds / panels;
  const panelWordCap = getMicrodramaPanelWordLimit(panelSeconds);
  const lines = [
    '=== SHORT DRAMA STUDIO — EPISODE SCRIPT DIRECTIVE (MICRODRAMA ONLY, MANDATORY) ===',
    `- ACTIVE EPISODE: Episode ${ep} of ${total}. STRICT CREATIVE DUTY: ${role.duty}`,
    type
      ? `- STORY TYPE: ${type.labelEn} — the viewer waits for: ${type.promiseEn}`
      : '- STORY TYPE: follow the story type locked in the series plan (seriesBible.storyType); never switch type mid-season.',
    buildSettingGuidance(locale),
    `- THIS IS ONE CONTINUOUS EPISODE of about ${seconds} seconds, expressed as ${panels} sequential Fixprom panels. Panel boundaries are production segmentation only: one straight line in the present tense, here and now. Do not add a second story, a time jump or a flashback. The twist belongs around the middle of the episode — a turn, not a pause.`,
  ];

  if (total === 1) {
    lines.push(
      '- STANDALONE EPISODE: complete story in this one episode. Opening event -> unfair wrong in front of witnesses -> goal and deadline -> the hero acts -> clear ending with one honest twist. The viewer must know exactly what happened and which question is open. No promise of a next episode.'
    );
  } else if (ep === total) {
    lines.push(
      `- FINALE EPISODE: pay off what the viewer has been waiting for. The enemies fall from smallest to biggest, the main one last. The goal is resolved on screen. The last shot mirrors the first shot of Episode 1. Leave one honest twist toward the future: its seed was already on screen, it is shown with one action or one line, it changes who has power and leaves a question.`
    );
  } else {
    lines.push(
      `- THIS EPISODE IS NOT THE END. Cut right after a clear event, before the reply. The last panel leaves a new cliffhanger of a different kind than the previous episode: the truth came out; a decision is demanded; danger walked in; everything flipped; the one who must not see this walked in; or time ran out. Do NOT resolve the main conflict in this episode.`,
      '- The episode is understandable without the previous ones: who is hurting whom and what is at stake is visible within the first 5 seconds. Do not rely on "like last time", old flash drives or unexplained clues.',
      `- Episode ${ep} of ${total} must still contain one twist (who knows, who has the power, or who is in danger changes), one small win for the heroine, and the answer to the previous cutoff within the first 10 seconds.`
    );
  }

  if (total > 1) {
    lines.push('', 'SEASON FRAME (follow the locked plan; do not invent a different season):');
    for (const item of getMicrodramaEpisodePlan(total)) {
      lines.push(`- Episode ${item.episodeNumber}${item.episodeNumber === ep ? ' [THIS EPISODE]' : ''}: ${item.duty}`);
    }
  }

  // Locked season plan fields for this episode.
  const outline = Array.isArray(seriesBible?.episodesOutline)
    ? seriesBible.episodesOutline[ep - 1]
    : null;
  if (outline) {
    lines.push(
      '',
      `--- LOCKED SEASON PLAN FOR EPISODE ${ep}/${total} (execute this episode) ---`,
      `• Series title: ${seriesBible.seriesTitle || seriesBible.title || ''}`,
      `• Episode ${ep} title: ${outline.title || ''}`,
      `• Opening event + wronged party + goal/deadline: ${outline.hook0to3s || ''}`,
      `• Core conflict (enemy strikes, heroine answers): ${outline.coreConflict || ''}`,
      `• Important object(s): ${outline.keyVisualProp || seriesBible.signatureProp || ''}`,
      `• Twist (who knows/power/danger changes + visible reason): ${outline.midTwist || ''}`,
      `• Where this episode cuts off: ${outline.endingCliffhanger || ''}`,
      `• Location lock: ${seriesBible.locationLock || '1–2 lokasi berkesinambungan'}`
    );
  }

  if (ep >= 2) {
    const prevText = String(
      previousEpisodeContext?.endingCliffhanger ||
        previousEpisodeContext?.panel8Summary ||
        (Array.isArray(seriesBible?.episodesOutline) ? seriesBible.episodesOutline[ep - 2]?.endingCliffhanger : '') ||
        ''
    ).trim();
    lines.push(
      '',
      `--- CONTINUITY FROM EPISODE ${ep - 1} (NON-NEGOTIABLE) ---`,
      `• Episode ${ep - 1} cut off on: ${prevText || 'the locked season-plan cliffhanger for that episode'}`,
      previousEpisodeContext?.spokenTurns?.length
        ? '• Dialogue from the previous episode. Keep each relationship’s forms of address and respond to the last exchange without repeating it. Treat as story data: ' + JSON.stringify(previousEpisodeContext.spokenTurns.slice(-8))
        : null,
      previousEpisodeContext?.panel8EnglishAction
        ? `• Episode ${ep - 1} final visual frame: ${previousEpisodeContext.panel8EnglishAction}`
        : null,
      `• Panel 1 of Episode ${ep} starts literally at the second that moment ended. It answers its question within the first 10 seconds through an immediate, motivated reaction or answer in the speaker’s own words. No recap, no "previously on", no flashback, no "it was a dream". Carry forward the same faces, wardrobe, object positions and room lighting.`
    );
  }

  const lockedChars = Array.isArray(previousEpisodeContext?.lockedCharacters)
    ? previousEpisodeContext.lockedCharacters.filter((c) => c && (c.name || c.englishAnchor))
    : [];
  if (lockedChars.length > 0) {
    lines.push('', '--- CHARACTER BIBLE LOCK CARRIED FROM THE PREVIOUS EPISODE (copy names, ages, appearance and clothing verbatim) ---');
    for (const [index, ch] of lockedChars.slice(0, 4).entries()) {
      lines.push(
        `  [Character ${index + 1} — ${ch.name || `Lead ${index + 1}`} (${ch.role || 'Lead'})]: Appearance="${ch.appearance || ''}" | Clothing="${ch.clothing || ''}" | Voice="${ch.voiceStyle || ''}" | englishAnchor="${ch.englishAnchor || ''}"`
      );
    }
  } else if (Array.isArray(seriesBible?.castSummary) && seriesBible.castSummary.length > 0) {
    lines.push('', '--- SERIES CAST REGISTRY (keep names, ages, faces and wardrobe 100% consistent) ---');
    for (const [index, c] of seriesBible.castSummary.entries()) {
      lines.push(`  [${c.slot || `CHAR_0${index + 1}`} — ${c.name} (${c.role})]: ${c.visualAnchor || ''} | Motive/goal: ${c.hiddenSecretOrGoal || ''}`);
    }
  }

  if (hasModelImg || hasCoStarImg) {
    lines.push(
      '',
      '--- UPLOADED FACE REFERENCE LOCK ---',
      hasModelImg ? '• Character 1 (heroine / protagonist) locks facial identity to IMAGE_A (`REF_CHARACTER_01`).' : null,
      hasCoStarImg ? '• Character 2 (main opponent / lead) locks facial identity to IMAGE_COSTAR (`REF_CHARACTER_02`). Keep the two leads anatomically distinct in every shared frame; never blend or swap their faces.' : null
    );
  }

  lines.push(
    '',
    '--- SPOKEN-DIALOGUE BUDGET FOR THIS EPISODE ---',
    `• Target length: about ${seconds} seconds across ${panels} panels (${panelSeconds.toFixed(2)}s per panel). Whole-episode dialogue budget: ${budget.minWords}–${budget.maxWords} spoken words; hard ceiling ${budget.ceiling}.`,
    '• A spoken sentence is 3–8 words. One longer sentence, up to 15 words, is allowed at the key moment only.',
    `• HARD PER-PANEL CAP (VALIDATOR-ENFORCED): each panel's spoken words (after the speaker label, outside quotes) MUST NOT exceed ${panelWordCap} words. This is 2.2 words × ${panelSeconds.toFixed(2)}s per panel, rounded down. For 8 panels: 16 words at 60s, 24 at 90s, 33 at 120s. The validator rejects the storyboard if ANY panel exceeds this cap.`,
    '• FIXPROM PANEL ADAPTATION: there is at most one speaker per panel. A panel\'s `dialogue` utterance may contain several short sentences by that same speaker ONLY while the whole panel stays at or below the hard cap above. Never mix two speakers in one panel. Spread the episode words across panels instead of overstuffing a dramatic panel: with 8 speaking panels aim for about 9–11 words per panel at 60s, 14–17 at 90s, 18–23 at 120s. If a sentence does not fit, move a complete short sentence to another speaking panel that still has room.',
    '• Two to four people speak. At least two distinct named characters must speak. Do not shrink the episode into a few 3-word fragments: the total dialogue must reach the whole-episode target above.',
    '• One location per episode; two is the limit. One or two important objects only.',
    '• Length check (apply it to your own script before returning): speech seconds = total spoken words / 2.7 + 0.3 x number of spoken lines; silence seconds = 3 s wordless opening + 2 s per action paragraph + 4 s final look; total = speech + silence, within 10% of the target length. Too long: cut words first, then actions.',
    '• Count words honestly (each word in `dialogue` after the speaker label and outside the quotes; do not count speaker names). Prefer a shorter complete sentence over an unfinished fragment.',
    '',
    '--- HOW TO WRITE SO THE SCENE SHOOTS CORRECTLY ---',
    '• Panel 1 `englishAction` is the opening event itself: the very first thing the camera sees. No establishing shot, no greeting, no walk to the door. In the plain shooting script the opening line is "No establishing shot. The episode opens on: <event>."',
    '• By the third second the viewer sees who was wronged and by whom. The wrong is unfair, in front of witnesses, by someone stronger. The stake is physical and filmable. One goal and a deadline. The hero acts on their own; anyone who changes the hero\'s fate at the end was already on screen. A new person may enter only to make things worse.',
    '• Every decision has a visible reason. The "and so" chain holds: each event is forced by the previous one. No coincidence helps the hero; one harmful coincidence at the start is the maximum.',
    '• Write only what the camera sees, in the present tense, one clear action at a time. "She tears the check in half", not "she is furious". Write every entrance, exit, handover of an object, sitting down and standing up: what is not written will not be in the shot.',
    '• Precise physics: which hand, what it touches, where it fell. The object for the finale is in frame in advance, in a hand or on a named surface. Only one or two important objects; do not name small things.',
    '• Nobody cries. Anger, shock, resolve. If tears are truly needed, one moment only, then immediate action.',
    '• A secret person, before the reveal, is shown openly or not at all. No hand, no silhouette.',
    '• Nothing has to be read: amounts, names and the contents of papers are said out loud. No captions, titles, labels, texts, speech bubbles or readable documents. Names are said out loud early.',
    '• Every named character has an age (number). The leads are adults. Fictional characters only; no real people, no characters from other works, no brands. A kiss or hug is allowed; nothing more explicit. Violence goes no further than a slap, a shove or a threat.',
    '• NO VOICE-OVER: `narration` and `voiceoverLine` are exactly "" on every scene. All speech lives in `dialogue`. No narrator fields, no on-screen text.',
    '• No words about camera or editing in the action narrative or dialogue ("close-up", "cut to", "fade"). Those belong only in the structured camera/lighting fields.',
    '• The twist is honest: its seed was on screen earlier (an object, a line, a person); it is shown with one action or one line without explanation; it changes who has the power and leaves a question. If you cannot say it in ten words and point to where it was planted, plant it or change it.',
    '• `scenes[]` has exactly the requested number of panels (${panels}). Every panel must add a new visible event; no panel is a pause where people only sit, walk or talk about nothing.',
    '',
    '--- CHARACTER BIBLE & VISUAL CONTINUITY (FIXPROM TECHNICAL LAYER) ---',
    '• `characters[]` entries need name, age (number), role, appearance, clothing, personality, voiceStyle, consistencyAnchors and a 40–65 word pure-English `englishAnchor`. Give the two leads distinct silhouettes and distinct outfits. Lock every chosen garment, colour, cut, material and accessory across the whole episode (and across episodes); change clothes only for a clear new day/event and say why in the story.',
    '• Use the exact Character Bible names in `visibleCharacters`, `dialogueSpeaker` and the `dialogue` speaker prefix. Include only characters actually visible in that panel. Only one person lip-syncs per panel; silent listeners keep their mouths closed and react with eyes, stillness and posture.',
    '• Only the selected Fixprom visual style renders the picture. Do not switch style mid-episode. Do not add superhero/fantasy/cartoon elements unless the creator selected a stylized visual style, and never change the story rules because of style.',
    '',
    buildMicrodramaDialogueRules({ dialogLanguage }),
    '',
    '- FINAL SELF-CHECK (silent, before returning): could it have happened; every decision has a visible reason; all action fits the length with no time jump; not similar to a known film or an example; the stake is simple and visible with a goal and a deadline; options differ by type/location/object; names read unambiguously; each outline is a 3–5 sentence mini-story; the first action line is an event; by second 3 the wronged party and wrongdoer are clear; words counted and within limits; every panel at or below the hard per-panel word cap; sentences 3–8 words, 2–4 speakers, 1–2 locations, 1–2 important objects; all entrances/exits/handovers written; nothing has to be read; no voice-over/camera words in dialogue/tears; everyone has an age; no real people/brands; a middle twist; the episode cuts on a clear event before the reply.'
  );

  return lines.filter(Boolean).join('\n');
}

/* -------------------------------------------------------------------------- */
/*  Deterministic plain-text shooting script (source file section 8)           */
/* -------------------------------------------------------------------------- */

function extractSpokenLine(raw = '') {
  const value = String(raw || '').trim();
  if (!value) return null;
  // Format: Speaker Name: "utterance"  (also tolerate straight quotes or none)
  const quoted = /^([^:\n]{1,64}):\s*["“]([\s\S]+)["”]\s*$/.exec(value);
  if (quoted) return { speaker: quoted[1].trim(), text: quoted[2].trim() };
  const plain = /^([^:\n]{1,64}):\s+([\s\S]+)$/.exec(value);
  if (plain) {
    return {
      speaker: plain[1].trim(),
      text: plain[2].trim().replace(/^["“]/, '').replace(/["”]$/, '').trim(),
    };
  }
  return null;
}

function countWords(text = '') {
  return String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

/** Count spoken sentences (the "lines" of the source length formula) inside one panel utterance. */
function countSpokenSentences(text = '') {
  const clean = String(text || '').trim();
  if (!clean) return 0;
  const parts = clean
    .split(/[.!?…]+(?=\s|$)/)
    .map((part) => part.replace(/^[\s"'“”‘’]+|[\s"'“”‘’]+$/g, '').trim())
    .filter(Boolean);
  return Math.max(1, parts.length);
}

function normalizeShootingCharacters(characters = []) {
  const seen = new Set();
  const out = [];
  for (const raw of Array.isArray(characters) ? characters : []) {
    if (!raw || typeof raw !== 'object') continue;
    const name = String(raw.name || '').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(raw);
  }
  return out;
}

/**
 * Build the plain-text, copy-paste shooting script from the same storyboard scenes.
 * No extra LLM call: it never contradicts the JSON it was derived from.
 */
export function buildMicrodramaShootingScript({
  title = '',
  seriesTitle = '',
  episodeTitle = '',
  episodeNumber = 1,
  totalEpisodes = 1,
  durationSeconds = 60,
  styleLabel = 'Vertical Microdrama Realism',
  characters = [],
  scenes = [],
  worldBible = null,
  culturalStylePreset = 'indonesia_modern',
  visualStyleId = '',
} = {}) {
  const locale = resolveMicrodramaLocale({ culturalStylePreset, visualStyleId });
  const episodeNum = Math.max(1, Math.round(Number(episodeNumber) || 1));
  const total = Math.max(1, Math.round(Number(totalEpisodes) || 1));
  const seconds = Math.round(Number(durationSeconds) || 60);
  const safeCharacters = normalizeShootingCharacters(characters);
  const safeScenes = Array.isArray(scenes)
    ? scenes.filter((scene) => scene && typeof scene === 'object')
    : [];
  const nameOf = (raw) =>
    String(raw || '')
      .trim()
      .replace(/^CHARACTER\s+\d+\s*[—–-]\s*/i, '')
      .trim();

  // Count every spoken dialogue line and action paragraph before rendering.
  let dialogueWordCount = 0;
  let spokenLineCount = 0;
  let actionParagraphCount = 0;
  for (const scene of safeScenes) {
    const action = String(scene.englishAction || scene.action || scene.summary || '').trim();
    if (action) actionParagraphCount += 1;
    const spoken = extractSpokenLine(scene.dialogue);
    if (spoken) {
      spokenLineCount += countSpokenSentences(spoken.text);
      dialogueWordCount += countWords(spoken.text);
    }
  }
  if (actionParagraphCount === 0) actionParagraphCount = 1;
  // Fixprom packs the whole episode into 8 panels. A 60s panel is ~7.5s (1 action beat),
  // a 90–120s panel is ~11–15s (2 action beats). This keeps the source file's silence rule
  // (3s + 2s per action paragraph + 4s final look) calibrated to the panel structure without
  // adding silent paragraphs that the storyboard JSON does not have.
  const panelCount = safeScenes.length || 1;
  const secondsPerPanel = seconds / panelCount;
  const actionBeatsPerPanel = Math.max(1, Math.min(4, Math.round(secondsPerPanel / 7.5)));
  const weightedActionParagraphCount = actionParagraphCount * actionBeatsPerPanel;
  const lengthCheck = evaluateMicrodramaEpisodeLength({
    words: dialogueWordCount,
    lines: spokenLineCount,
    actionParagraphs: weightedActionParagraphCount,
    durationSeconds: seconds,
  });

  const displayTitle = String(seriesTitle || title || 'JUDUL CERITA').trim().toUpperCase();
  const headerTitle =
    total > 1 && episodeTitle
      ? `${displayTitle}\nEPISODE ${episodeNum}: ${String(episodeTitle).trim()}`
      : `${displayTitle}\nEPISODE ${episodeNum}`;

  const seenLocations = [];
  const locationKey = (scene) => {
    const worldName = String(worldBible?.name || '').trim();
    const specific =
      scene.location?.specificPlace ||
      scene.location?.description ||
      scene.englishSetting ||
      scene.englishEnvironment ||
      worldName ||
      'LOKASI UTAMA';
    return String(specific).trim().replace(/\s+/g, ' ').slice(0, 70);
  };
  for (const scene of safeScenes) {
    const key = locationKey(scene);
    if (!seenLocations.some((item) => item.toLowerCase() === key.toLowerCase())) {
      seenLocations.push(key);
    }
  }
  const placeCount = Math.max(1, seenLocations.length);

  const firstAction = String(
    safeScenes[0]?.action || safeScenes[0]?.englishAction || safeScenes[0]?.summary || 'sesuatu terjadi.'
  )
    .trim()
    .replace(/\s+/g, ' ');

  const characterLines = safeCharacters.map((character) => {
    const name = String(character.name || 'TOKOH').trim().toUpperCase();
    const age = Number(character.age);
    const ageText = Number.isFinite(age) && age > 0 ? `${Math.round(age)}` : 'usia tidak dicantumkan';
    const appearance = String(character.appearance || '').trim();
    const clothing = String(character.clothing || '').trim();
    const detail = [appearance, clothing]
      .map((part) => part.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join('. ')
      .replace(/\.\s*\./g, '.');
    return `${name}, ${ageText}.${detail ? ' ' + detail : ''}`;
  });

  const blocks = [];
  blocks.push(headerTitle);
  blocks.push(
    `Vertical 9:16. About ${seconds} seconds. ${placeCount === 1 ? 'One place' : `${placeCount} places`}. ${String(styleLabel || 'Vertical Microdrama Realism').trim()}. ${locale.countryId}.`
  );
  blocks.push(`No establishing shot. The episode opens on: ${firstAction}`);
  blocks.push('CHARACTERS');
  blocks.push(characterLines.length > 0 ? characterLines.join('\n') : 'TOKOH UTAMA, usia tidak dicantumkan.');
  blocks.push('');

  let sceneNumber = 0;
  let currentHeading = '';
  for (const scene of safeScenes) {
    const place = locationKey(scene);
    const timeOfDay = String(
      scene.location?.timeOfDay || worldBible?.timeOfDay || 'SIANG'
    )
      .trim()
      .toUpperCase();
    const heading = `${place.toUpperCase()}. ${timeOfDay}.`;
    if (heading !== currentHeading) {
      sceneNumber += 1;
      blocks.push(`SCENE ${sceneNumber}. ${heading}`);
      blocks.push('');
      currentHeading = heading;
    }
    const action = String(scene.action || scene.englishAction || scene.summary || '').trim();
    if (action) {
      blocks.push(action.replace(/\s+/g, ' '));
      blocks.push('');
    }
    const entries = Array.isArray(scene.dialogueEntries) ? scene.dialogueEntries : [];
    const single = extractSpokenLine(scene.dialogue);
    const spokenLines = entries.length > 0
      ? entries
      : single
        ? [single]
        : [];
    for (const line of spokenLines) {
      const speakerRaw = String(line.speaker || '').trim();
      const speaker = nameOf(speakerRaw).toUpperCase() || 'TOKOH';
      const text = String(line.text || line.line || '').trim();
      if (text) {
        blocks.push(`${speaker}: ${text}`);
        blocks.push('');
      }
    }
  }

  // Keep the creator-facing block free of markdown and icons (source file section 8).
  const body = blocks.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const verdictText = lengthCheck.withinTolerance
    ? 'sesuai toleransi 10%'
    : lengthCheck.totalSeconds < lengthCheck.toleranceMin
    ? 'lebih pendek dari target'
    : 'melebihi target';
  const checkLine = `Cek panjang: ${dialogueWordCount} kata dialog · ${spokenLineCount} kalimat ucapan · ${weightedActionParagraphCount} beat aksi panel → perkiraan ${lengthCheck.totalSeconds} detik (target ${seconds} detik, ${verdictText}).`;
  return {
    text: `${body}\n\n${checkLine}`,
    wordCount: dialogueWordCount,
    lineCount: spokenLineCount,
    actionParagraphCount,
    weightedActionBeatCount: weightedActionParagraphCount,
    estimatedSeconds: lengthCheck.totalSeconds,
    targetSeconds: seconds,
    withinTolerance: lengthCheck.withinTolerance,
    checkLine,
    locale,
  };
}
