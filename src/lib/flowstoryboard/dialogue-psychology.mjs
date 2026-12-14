/**
 * Human-Psychology & Parameter-Driven Dialogue Engine
 * Scoped to: time-travel, mystery-horror, what-if, microdrama
 */

export const DIALOGUE_PSYCHOLOGY_CATEGORY_IDS = new Set([
  'time-travel',
  'mystery-horror',
  'what-if',
  'microdrama',
]);

export const DIALOGUE_PSYCHOLOGY_PRESETS = [
  {
    id: 'auto',
    labelId: 'Otomatis Sesuai Situasi & Parameter (Rekomendasi AI)',
    labelEn: 'Auto-Matched to Situation & Parameters (AI Recommended)',
    shortLabelId: 'Psikologi Otomatis',
    shortLabelEn: 'Auto Psychology',
    descriptionId:
      'AI membaca Arketipe Alur, Gaya Twist, Mode Kamera, dan momen klimaks agar reaksi emosi & ucapan terasa nyata.',
    promptDirective: [
      'AUTO PSYCHOLOGICAL ARC: Analyze the active Story Archetype, Twist/Closing Style, Camera Mode, and Category.',
      'Mirror authentic human emotional progression across the beat sheet: start with grounded curiosity, casual denial, or subtle unease when clues appear -> escalate into suspicion/tension as stakes close in -> peak in raw panic, stunned awe, or hushed dread right as the monumental moment breaks.',
    ].join(' '),
  },
  {
    id: 'escalating_curious_to_panic',
    labelId: 'Eskalasi: Heran / Penasaran → Tegang → Panik (Momen Besar Makin Dekat)',
    labelEn: 'Escalation: Puzzled/Curious → Tense → Panic (Imminent Big Event)',
    shortLabelId: 'Heran → Panik',
    shortLabelEn: 'Curious → Panic',
    descriptionId:
      'Awalnya heran atau menganggap enteng kejanggalan kecil, lalu curiga, hingga pecah menjadi kepanikan nyata saat kejadian besar sudah di depan mata.',
    promptDirective: [
      'ESCALATION ARC (CURIOSITY -> DISBELIEF -> PANIC):',
      '- Early beats (P1-P3): Characters notice a weird physical clue (sudden chill, vibrating glass, distant rumble, strange silence) and react with casual confusion or nervous questioning.',
      '- Mid beats (P4-P6): Normalcy cracks; disbelief turns into urgency and interrupted questions ("Bentar... kok makin kenceng?!").',
      '- Final beats (P7-P8): Survival instinct takes over—raw panic, breathless warnings, or stunned freeze right as the monumental event hits.',
    ].join('\n'),
  },
  {
    id: 'panic_urgent',
    labelId: 'Panik & Darurat (Refleks Bertahan Hidup)',
    labelEn: 'Panic & Urgency (Raw Survival Reflex)',
    shortLabelId: 'Panik & Darurat',
    shortLabelEn: 'Panic & Urgent',
    descriptionId:
      'Ucapan cepat, kalimat terpotong, napas pendek, saling memperingatkan, dan fokus refleks menghadapi bahaya yang sudah dekat.',
    promptDirective: [
      'PANIC & URGENCY PSYCHOLOGY:',
      '- Human under acute threat does NOT speak in neat full paragraphs. Use clipped urgent fragments, breath breaks ("...", "—", "?!"), overlapping warnings, and instinctive action calls.',
      '- Zero polite small talk or calm exposition. Every line carries adrenaline, vocal strain, and immediate spatial awareness ("Minggir!", "Jangan ke sana—liat belakang lo!").',
    ].join('\n'),
  },
  {
    id: 'fear_dread',
    labelId: 'Takut & Mencekam (Bisik, Ragu, Merinding)',
    labelEn: 'Fear & Dread (Hushed, Hesitant, Chilling)',
    shortLabelId: 'Takut & Mencekam',
    shortLabelEn: 'Fear & Dread',
    descriptionId:
      'Suara tertahan, setengah berbisik, kalimat ragu-ragu, dan rasa tidak nyaman saat ancaman terasa mengintai.',
    promptDirective: [
      'FEAR & DREAD PSYCHOLOGY:',
      '- People terrified of making noise speak quietly, hesitate mid-sentence, swallow words, or whisper urgent warnings.',
      '- Reflect physical fear cues in speech cadence: trembling pauses ("..."), hyper-focus on eerie sounds/shadows, denial mixed with dread ("Nggak mungkin... barusan pintunya kebuka sendiri.").',
    ].join('\n'),
  },
  {
    id: 'awe_wonder',
    labelId: 'Takjub & Terkesima (Terpukau Skala Besar)',
    labelEn: 'Awe & Wonder (Stunned by Scale)',
    shortLabelId: 'Takjub & Terkesima',
    shortLabelEn: 'Awe & Wonder',
    descriptionId:
      'Reaksi tertegun setengah tidak percaya saat menyaksikan keajaiban besar atau momen sejarah agung tepat di depan mata.',
    promptDirective: [
      'AWE & WONDER PSYCHOLOGY:',
      '- When humans witness something overwhelmingly vast or historic, speech drops in volume or breaks with disbelief ("Gila... ini beneran di depan mata gue?!", "Sumpah... gede banget...").',
      '- Avoid documentary narration tone. Keep reactions personal, raw, slightly breathless, and anchored in sensory shock.',
    ].join('\n'),
  },
  {
    id: 'curious_puzzled',
    labelId: 'Penasaran & Heran (Tanda Tanya Spontan)',
    labelEn: 'Curious & Puzzled (Spontaneous Questioning)',
    shortLabelId: 'Penasaran & Heran',
    shortLabelEn: 'Curious & Puzzled',
    descriptionId:
      'Komentar spontan, rasa ingin tahu tajam, dan saling menimpali melihat kejanggalan yang belum terpecahkan.',
    promptDirective: [
      'CURIOUS & PUZZLED PSYCHOLOGY:',
      '- Characters spot something subtly wrong or intriguing and poke at it naturally ("Lho, bentar... kok jamnya mundur?", "Ini seriusan?!").',
      '- Drive forward momentum through unanswered questions and sharp observational banter rather than lecturing the audience.',
    ].join('\n'),
  },
];

export const VALID_DIALOGUE_PSYCHOLOGY_MODES = new Set(
  DIALOGUE_PSYCHOLOGY_PRESETS.map((item) => item.id)
);

export function isDialoguePsychologyCategory(categoryId) {
  return DIALOGUE_PSYCHOLOGY_CATEGORY_IDS.has(String(categoryId || '').toLowerCase());
}

export function normalizeDialoguePsychology(value) {
  const normalized = String(value || 'auto').trim();
  return VALID_DIALOGUE_PSYCHOLOGY_MODES.has(normalized) ? normalized : 'auto';
}

export function getDialoguePsychologyPreset(value) {
  const id = normalizeDialoguePsychology(value);
  return (
    DIALOGUE_PSYCHOLOGY_PRESETS.find((item) => item.id === id) ||
    DIALOGUE_PSYCHOLOGY_PRESETS[0]
  );
}

/**
 * Builds an explicit prompt instruction block binding the user's selected
 * narrative parameters (tropeArchetype, cliffhangerStyle, cameraMode, dialogueMode)
 * + human psychology emotion curve directly into spoken dialogue/narration.
 */
export function buildDialoguePsychologyDirective({
  categoryId,
  dialoguePsychology = 'auto',
  tropeArchetype = 'auto',
  cliffhangerStyle = 'auto',
  cameraMode = 'auto',
  dialogueMode = 'auto',
  dialogLanguage = 'indonesian',
} = {}) {
  if (!isDialoguePsychologyCategory(categoryId)) return '';
  if (dialogLanguage === 'none' || dialogueMode === 'none') return '';

  const preset = getDialoguePsychologyPreset(dialoguePsychology);
  const activeTrope = String(tropeArchetype || 'auto').trim();
  const activeClosing = String(cliffhangerStyle || 'auto').trim();
  const activeCam = String(cameraMode || 'auto').trim();
  const isImminentEventSelection =
    /before_historic_event|iconic_moment_breaks|time_portal_closing|catastrophe|disaster|reveal|shock_arrival|betrayal/i.test(
      `${activeTrope} ${activeClosing}`
    );

  const lines = [
    '=== HUMAN PSYCHOLOGY & PARAMETER-LOCKED DIALOGUE ENGINE (MANDATORY) ===',
    `Selected Emotional Psychology Mode: ${preset.labelId} (${preset.id})`,
    preset.promptDirective,
    '',
    'PARAMETER-TO-DIALOGUE CAUSAL BINDING (CRITICAL):',
    `- Active Story Archetype (${activeTrope}) & Twist/Closing (${activeClosing}) MUST visibly shape WHAT characters notice, worry about, and say in EVERY beat—not just the visual description!`,
  ];

  if (isImminentEventSelection || activeTrope !== 'auto' || activeClosing !== 'auto') {
    lines.push(
      '- IMMINENT MONUMENTAL SITUATION RULE: Because the selected archetype/twist points toward a major approaching event or reveal, DO NOT waste dialogue on trivial off-topic small talk. Anchor the conversation in sensory warning signs (temperature drop, trembling floor, eerie silence, panicked crowd, ticking clock, suspicious slip-up) so the viewer feels the huge moment is seconds away!'
    );
  }

  if (activeCam === 'vlog_host' || activeCam === 'first_person_pov') {
    lines.push(
      `- CAMERA-LOCKED SPEECH (${activeCam}): The speaker is physically inside the moment holding/wearing the camera. Write reactive first-person speech to what is happening right in front of or behind them ("Eh bentar... liat belakang deh!"), NEVER fourth-wall tour-guide lectures.`
    );
  } else if (activeCam === 'cinematic_third_person') {
    lines.push(
      '- CAMERA-LOCKED SPEECH (cinematic_third_person): Characters talk naturally to each other inside the scene world. NEVER announce "Aku baru tiba di tahun 1912" or narrate plot exposition to the camera.'
    );
  }

  lines.push(
    '',
    'REAL HUMAN SPOKEN NATURALNESS (ANTI-TEXTBOOK / ANTI-EXPOSITION BAN):',
    '- FORBIDDEN STIFF / BOOKISH LINES: Never write robotic exposition like "Aku baru tiba di 1912; kenapa kamu dilarang bernyanyi?", "Aku sedang bekerja, dan atasanku tidak suka...", "Suaramu indah sekali, bolehkah kami mendengar lebih banyak?", or "Terima kasih, aku kira tak seorang pun mau mendengarkanku."',
    '- WRITE LIKE REAL HUMANS UNDER PRESSURE: Use natural Indonesian conversational rhythm, spontaneous reactions ("Eh—bentar", "Lho, kok...", "Seriusan?!", "Diem dulu... denger nggak?"), incomplete thoughts ("..."), emotional subtext, and physical reactions to immediate clues around them.',
    '- Even in Preview / Ideation beats (panelPreview / speech / dialogue), every spoken quote MUST already obey this emotional psychology and natural spoken Indonesian standard—never wait until final storyboard to sound human!'
  );

  return lines.join('\n');
}
