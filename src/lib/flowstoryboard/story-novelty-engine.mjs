/**
 * Fixprom Story Intelligence — creativity, story DNA and novelty scoring.
 * Pure module shared by the browser generator and the Vercel API.
 */

export const STORY_GENRE_OPTIONS = Object.freeze([
  'drama keluarga', 'romansa', 'perselingkuhan', 'thriller', 'misteri', 'detektif',
  'horor supernatural', 'komedi', 'satire sosial', 'drama kantor', 'bisnis',
  'persahabatan', 'pengkhianatan', 'sekolah', 'kampus', 'kriminal', 'investigasi',
  'action', 'survival', 'fantasi', 'science fiction', 'inspiratif', 'slice of life',
]);

export const INDONESIAN_STORY_WORLDS = Object.freeze([
  'keluarga lintas generasi, rumah kontrakan, kos, apartemen sederhana, atau rumah dinas',
  'kampung kota, lingkungan RT/RW, ronda, pos satpam, dan dinamika tetangga',
  'warung, pasar tradisional, kios, bengkel, laundry, salon, dan usaha keluarga',
  'sekolah, SMK, kampus, organisasi siswa, komunitas, dan tempat les',
  'kantor, pabrik, gudang, proyek, layanan publik, dan ruang kerja informal',
  'terminal, stasiun, angkot, bus antarkota, pelabuhan, dan perjalanan mudik',
  'rumah sakit, klinik, apotek, ruang tunggu, dan layanan administrasi',
  'hajatan, arisan, pengajian sebagai konteks sosial, reuni, pernikahan, dan acara keluarga',
  'kawasan urban, perumahan pinggiran, desa, pesisir, dan kota kecil',
]);

const STOP_WORDS = new Set([
  'yang','dan','atau','dengan','untuk','dari','pada','dalam','karena','ketika','saat',
  'hingga','agar','oleh','sebagai','tetapi','namun','ternyata','mereka','adalah','itu',
  'ini','sang','seorang','sebuah','lalu','kemudian','setelah','sebelum','hingga','di',
  'ke','dari','nya','the','and','for','with','that','this','from','into','when','while',
]);

function words(value) {
  return String(value || '').toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function uniqueText(values) {
  return [...new Set(values.flatMap((value) => Array.isArray(value) ? value : [value])
    .map((value) => String(value || '').trim()).filter(Boolean))].slice(0, 8);
}

function inferGenre(idea) {
  const text = [idea?.title, idea?.premise, idea?.synopsis, idea?.conflict].join(' ').toLowerCase();
  const rules = [
    ['romansa', /cinta|asmara|pacar|kekasih|pernikahan|mantan|romantis/],
    ['drama keluarga', /ibu|ayah|anak|mertua|keluarga|warisan|saudara|rumah tangga/],
    ['thriller', /ancaman|diburu|teror|bahaya|pembunuh|hilang|kejar/],
    ['misteri', /misteri|rahasia|petunjuk|teka.?teki|siapa sebenarnya|janggal/],
    ['horor supernatural', /hantu|arwah|gaib|angker|kesurupan|makhluk/],
    ['komedi', /lucu|kocak|malu|salah paham|absurd|komedi|lelucon/],
    ['kriminal', /mencuri|pencurian|penipuan|korupsi|kriminal|polisi|uang hilang/],
    ['drama kantor', /kantor|atasan|bawahan|pegawai|karyawan|bos|perusahaan/],
    ['slice of life', /tetangga|warung|sehari.?hari|kampung|kos|kontrakan/],
    ['pengkhianatan', /khianat|selingkuh|dikhianati|berbohong|menjebak/],
    ['inspiratif', /berjuang|pengorbanan|bangkit|mimpi|harapan|inspirasi/],
    ['action', /aksi|bertarung|melarikan diri|kejar.?kejaran|penyelamatan/],
  ];
  return rules.filter(([, regex]) => regex.test(text)).map(([genre]) => genre).slice(0, 3);
}

export function normalizeStoryFormat(value, categoryId = 'microdrama') {
  const candidate = String(value || '').trim().toLowerCase();
  if (['mini_series', 'mini-series', 'series', 'serial'].includes(candidate)) return 'mini_series';
  return categoryId === 'microdrama' ? 'microdrama' : 'mini_series';
}

/**
 * Auto episode planning uses a transparent complexity heuristic; manual selections are
 * honored exactly. The LLM still receives the resulting target and format-specific rules.
 */
export function resolveStoryEpisodeCount({
  storyFormat = 'microdrama',
  episodeCountMode = 'auto',
  totalEpisodes = 1,
  premise = '',
  synopsis = '',
  conflict = '',
  categoryId = 'microdrama',
} = {}) {
  const briefText = [premise, synopsis, conflict].filter(Boolean).join(' ').toLowerCase();
  const briefWords = words(briefText).length;
  const signals = [
    /dua|tiga|beberapa|berlapis|rahasia|masa lalu|investigasi|misteri|pengkhianatan|konspirasi|keluarga besar|dua keluarga|generasi/,
    /bersamaan|sementara|di sisi lain|subplot|saksi|jejak|petunjuk|konsekuensi|dilema|pilihan sulit/,
    /perjalanan|berubah|berkembang|perjuangan|penyelidikan|hubungan|konflik baru|konflik lain/,
  ].reduce((score, pattern) => score + (pattern.test(briefText) ? 1 : 0), 0);

  // Microdrama follows the Short Drama Studio season presets: 4 (default), 8 or 12 episodes.
  // 1 standalone and the legacy counts stay accepted when chosen manually.
  if (String(categoryId || '').trim() === 'microdrama') {
    if (episodeCountMode !== 'auto') {
      const manual = Math.round(Number(totalEpisodes) || 4);
      return Math.min(12, Math.max(1, manual));
    }
    if (briefWords < 50 && signals <= 1) return 4;
    if (briefWords < 120 && signals <= 2) return 8;
    return 12;
  }

  const format = normalizeStoryFormat(storyFormat, categoryId);
  const min = format === 'mini_series' ? 3 : 1;
  const max = format === 'mini_series' ? 10 : 6;
  if (episodeCountMode !== 'auto') {
    const n = Math.round(Number(totalEpisodes) || min);
    return Math.min(max, Math.max(min, n));
  }

  const brief = [premise, synopsis, conflict].filter(Boolean).join(' ').toLowerCase();
  const wordCount = words(brief).length;
  const complexitySignals = [
    /dua|tiga|beberapa|berlapis|rahasia|masa lalu|investigasi|misteri|pengkhianatan|konspirasi|keluarga besar|dua keluarga|generasi/,
    /bersamaan|sementara|di sisi lain|subplot|saksi|jejak|petunjuk|konsekuensi|dilema|pilihan sulit/,
    /perjalanan|berubah|berkembang|perjuangan|penyelidikan|hubungan|konflik baru|konflik lain/,
  ].reduce((score, pattern) => score + (pattern.test(brief) ? 1 : 0), 0);

  if (format === 'microdrama') {
    if (wordCount < 24 && complexitySignals === 0) return 1;
    if (wordCount < 48 && complexitySignals <= 1) return 2;
    if (wordCount < 85 && complexitySignals <= 2) return 3;
    if (wordCount < 125) return 4;
    if (wordCount < 180) return 5;
    return 6;
  }

  const score = Math.max(0, Math.ceil(wordCount / 45) + complexitySignals - 1);
  if (score <= 2) return 3;
  if (score <= 4) return 4 + (score - 2);
  if (score <= 6) return 6 + (score - 4);
  if (score <= 8) return 8 + (score - 6);
  return 10;
}

export function buildStoryDNA(idea = {}, options = {}) {
  const explicit = idea?.storyDNA && typeof idea.storyDNA === 'object' ? idea.storyDNA : {};
  const genreMix = uniqueText([
    ...(Array.isArray(explicit.genreMix) ? explicit.genreMix : []),
    ...(Array.isArray(idea.genreMix) ? idea.genreMix : []),
    idea.genre, idea.subgenre,
    ...inferGenre(idea),
  ]);
  const premise = String(idea.premise || idea.synopsis || idea.hook || '').trim();
  const conflictEngine = String(explicit.conflictEngine || idea.conflictEngine || idea.conflict || '').trim();
  const protagonistDrive = String(explicit.protagonistDrive || idea.protagonistDrive || idea.characterMotivation || '').trim();
  const characterDynamics = uniqueText([
    ...(Array.isArray(explicit.characterDynamics) ? explicit.characterDynamics : []),
    ...(Array.isArray(idea.characterDynamics) ? idea.characterDynamics : []),
    idea.characterRelationship,
  ]);
  const twistMechanism = String(explicit.twistMechanism || idea.twistMechanism || idea.plotTwist || '').trim();
  const setting = String(explicit.setting || idea.setting || idea.suggestedLocation || '').trim();
  const endingType = String(explicit.endingType || idea.endingType || idea.ending || '').trim();
  const theme = uniqueText([
    ...(Array.isArray(explicit.themes) ? explicit.themes : []),
    ...(Array.isArray(idea.themes) ? idea.themes : []),
    idea.theme,
  ]);
  const storyFormat = normalizeStoryFormat(options.storyFormat || idea.episodicConfig?.storyFormat, idea.categoryId);
  const totalEpisodes = Number(options.totalEpisodes || idea.seriesBible?.totalEpisodes || idea.episodicConfig?.totalEpisodes || 1);
  const fingerprint = words([
    idea.title, idea.hook, premise, conflictEngine, protagonistDrive,
    characterDynamics.join(' '), twistMechanism, setting, endingType,
  ].join(' ')).join(' ');

  return {
    version: 1,
    storyFormat,
    totalEpisodes: Number.isFinite(totalEpisodes) ? totalEpisodes : 1,
    genreMix,
    premise: premise.slice(0, 700),
    conflictEngine: conflictEngine.slice(0, 420),
    protagonistDrive: protagonistDrive.slice(0, 300),
    characterDynamics,
    twistMechanism: twistMechanism.slice(0, 420),
    setting: setting.slice(0, 300),
    endingType: endingType.slice(0, 300),
    themes: theme,
    fingerprint: fingerprint.slice(0, 1800),
  };
}

export function storyDnaToText(dna) {
  if (!dna || typeof dna !== 'object') return '';
  return [
    ...(dna.genreMix || []),
    dna.premise, dna.conflictEngine, dna.protagonistDrive,
    ...(dna.characterDynamics || []), dna.twistMechanism, dna.setting,
    dna.endingType, ...(dna.themes || []),
  ].filter(Boolean).join(' | ');
}

export function scoreStorySimilarity(left, right) {
  const a = buildStoryDNA(left);
  const b = buildStoryDNA(right);
  const similarity = (x, y) => {
    const A = new Set(words(x));
    const B = new Set(words(y));
    if (!A.size || !B.size) return 0;
    let overlap = 0;
    for (const token of A) if (B.has(token)) overlap += 1;
    return overlap / (A.size + B.size - overlap);
  };
  const axisMatch = (x, y) => {
    const A = new Set((Array.isArray(x) ? x : [x]).map(v => String(v || '').toLowerCase()).filter(Boolean));
    const B = new Set((Array.isArray(y) ? y : [y]).map(v => String(v || '').toLowerCase()).filter(Boolean));
    if (!A.size || !B.size) return 0;
    let n = 0; for (const value of A) if (B.has(value)) n += 1;
    return n / Math.max(1, new Set([...A, ...B]).size);
  };

  const semantic = similarity(
    [left?.title, left?.hook, a.premise, a.conflictEngine, a.protagonistDrive, a.twistMechanism].join(' '),
    [right?.title, right?.hook, b.premise, b.conflictEngine, b.protagonistDrive, b.twistMechanism].join(' ')
  );
  const genre = axisMatch(a.genreMix, b.genreMix);
  const dynamics = axisMatch(a.characterDynamics, b.characterDynamics);
  const setting = similarity(a.setting, b.setting);
  const twist = similarity(a.twistMechanism, b.twistMechanism);
  const ending = similarity(a.endingType, b.endingType);
  return Number((semantic * 0.48 + genre * 0.10 + dynamics * 0.10 + setting * 0.08 + twist * 0.16 + ending * 0.08).toFixed(4));
}

export function buildStoryCreativityDirective({
  categoryId = 'microdrama',
  storyFormat = 'microdrama',
  totalEpisodes = 1,
  episodeCountMode = 'auto',
  culture = 'indonesia_hybrid',
  creativeEntropy = '',
  history = [],
} = {}) {
  const format = normalizeStoryFormat(storyFormat, categoryId);
  const formatRule = format === 'microdrama'
    ? 'MICRODRAMA: one tight emotional engine, a sharply defined protagonist choice, immediate stakes and a complete emotional payoff when standalone. For multipart microdrama, each part must materially change the situation; do not stretch one confrontation into filler.'
    : 'MINI SERIES: build an ensemble or layered relationship web where justified, A/B storylines with causal connections, evolving motives, reversals that change future choices, and a finale that resolves the central dramatic question. Each episode must have its own mini-arc as well as a forward-driving ending.';
  const countRule = episodeCountMode === 'auto'
    ? (format === 'microdrama'
      ? 'Episode count was set to AUTO: choose/obey the complexity-based target in the request; keep microdrama within 1–6 episodes.'
      : 'Episode count was set to AUTO: choose/obey the complexity-based target in the request; mini-series must contain 3–10 episodes.')
    : `Episode count is MANUAL and must be exactly ${totalEpisodes} episodes.`;
  const memory = Array.isArray(history) && history.length
    ? history.slice(0, 20).map((item, i) => {
        const dna = item.storyDNA || item.story_dna || {};
        return `- #${i + 1}: ${item.title || ''} | premise: ${item.premise || dna.premise || ''} | conflict: ${item.conflict || dna.conflictEngine || ''} | twist: ${dna.twistMechanism || item.twistMechanism || ''} | setting: ${dna.setting || item.suggestedLocation || ''} | genre: ${(dna.genreMix || []).join(', ')}`;
      }).join('\n')
    : '- Belum ada riwayat yang tersedia.';
  return [
    '=== DYNAMIC STORY ENGINE — HIGH ORIGINALITY MODE (MANDATORY) ===',
    'Create fresh story concepts, not cosmetic rewrites. Every generated idea must vary across premise, genre/subgenre, conflict source, protagonist motivation, character relationships, setting, twist mechanism, emotional promise, and ending.',
    `FORMAT: ${format.toUpperCase()}. ${formatRule}`,
    countRule,
    'GENRE RANGE: drama keluarga, romance, affair, thriller, mystery/detective, supernatural horror, comedy/satire, workplace/business, friendship/betrayal, school/campus, crime/investigation, action/survival, fantasy, science fiction, inspiration and slice-of-life. Use one genre or a purposeful hybrid; do not default to workplace drama or hidden-identity karma.',
    'CREATIVE RANGE: vary the conflict engine (scarcity, mistaken responsibility, competing loyalties, social pressure, institutional failure, moral dilemma, time pressure, unreliable evidence, intergenerational friction, absurd coincidence, survival, conflicting goals, or self-sabotage). Do not repeat the same conflict mechanism within one batch.',
    'TWIST RANGE: rotate causal reversals, false assumptions, unreliable witnesses, quiet sacrifices, perspective changes, ironic consequences, unexpected alliances, missing context, planted-object payoffs, and earned revelations. A twist must be foreshadowed and logically explainable; avoid random secret-billionaire or secret-boss reveals as default.',
    'CHARACTER RANGE: give every lead a specific want, fear, contradiction, blind spot, and agency. Antagonists must have understandable motives; avoid one-dimensional villains and instant karma as the automatic ending.',
    'ENDING RANGE: use earned happy, tragic, bittersweet, ironic, unresolved/open, reconciliatory, or morally ambiguous endings appropriate to the theme.',
    culture === 'indonesia_hybrid'
      ? `INDONESIAN CULTURAL DNA: make social behavior, details and dialogue feel observed rather than pasted in. Select only contextually relevant worlds such as: ${INDONESIAN_STORY_WORLDS.join('; ')}. Reflect believable economic constraints, family roles, neighborhood dynamics, workplace etiquette, regional speech when appropriate, public transport, school/work routines, and contemporary technology. Use an Indonesian or universal premise grounded in recognizable Indonesian social texture; never reduce Indonesia to stereotypes, forced slang, ceremonial props, or a single Jakarta-only environment.`
      : 'CULTURAL CONTEXT: use believable social behavior and location details appropriate to the selected target market; avoid stereotypes.',
    'ANTI-TEMPLATE RULE: familiar tropes remain allowed only when the causal setup, character motivation, power relationship, point of view, evidence, twist mechanism and payoff are materially different. Never just change names, occupations or locations.',
    'OUTPUT CONTRACT: include storyDNA with genreMix[], premise, conflictEngine, protagonistDrive, characterDynamics[], twistMechanism, setting, endingType and themes[]. These fields must describe the actual story, not generic labels.',
    `CREATIVE SEED: ${String(creativeEntropy || 'fresh').slice(0, 80)}. Use as a variation cue, not literal story content.`,
    '=== PERSISTENT STORY MEMORY — AVOID SEMANTIC DUPLICATES ===',
    memory,
    'Do not reproduce any prior story fingerprint. A familiar genre or trope may recur only if several DNA axes change: at minimum the conflict engine, protagonist motivation, twist mechanism and ending must differ. If a concept resembles history, discard it and create a different causal premise.',
  ].join('\n');
}
