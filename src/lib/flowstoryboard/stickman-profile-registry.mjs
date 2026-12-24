/**
 * Fixprom — Single Source of Truth for Animasi Stickman (6 Distinct Subcategory Profiles)
 * Shared across Web Content Idea Studio, /api/generate, /api/mcp, and Validators.
 *
 * Preserves existing subcategory IDs so saved projects never break.
 * Never forces comedy, karma, or moral lessons onto subcategories that do not own them.
 */

export const STICKMAN_CATEGORY_ID = 'stickman';

export const STICKMAN_CORE_LOCK_RULES = [
  'STICKMAN 2D CORE IDENTITY & CONTINUITY LOCK (NON-OVERRIDABLE):',
  '- Minimalist 2D stick figure anatomy: round head, clean consistent stroke weight, solid flat fills, high-contrast canvas (white/cream or clean dark studio). NO photorealistic faces, NO skin texture, NO realistic 3D anatomy.',
  '- Assign a unique persistent visual ID to every character (e.g., CHAR_A: round head + round glasses/blue tie; CHAR_B: round head + cap/red scarf) and keep proportions, stroke thickness, colors, and signature accessory identical across every panel.',
  '- If IMAGE_A / IMAGE_B / co-star photos are attached, extract ONLY 1-2 recognizable silhouette/accessory/color traits onto the 2D stickman design (hair/hijab silhouette, glasses, hat, tie/hoodie accent color) — never photorealistic skin or human faces.',
  '- Track screen direction, character positions, props, environment state, and object transformations causally: every scene starts from the state left by the previous scene unless a clear visual transition is shown.',
  '- Keep single-frame video outputs clean: NO speech bubbles, NO panel numbers, NO watermarks, NO garbled text, and NO multi-panel grid visible inside video frames.',
  '- Use the actual requested panel count and relative timeline pacing (never hardcode "all 8 panels" or fixed seconds 8-12).',
].join('\n');

export const STICKMAN_SUBCATEGORY_PROFILES = Object.freeze({
  'stickman-comedy': Object.freeze({
    id: 'stickman-comedy',
    nameId: 'Stickman Komedi',
    nameEn: 'Stickman Comedy',
    family: 'comedy',
    creativeFramework:
      'Alur Komedi Situasi: setup singkat -> masalah absurd -> usaha konyol yang tampak masuk akal bagi tokoh -> eskalasi -> punchline visual tegas.',
    hookStyle:
      'Buka langsung di tengah situasi absurd atau ekspresi percaya diri yang sudah tampak janggal dalam 0-2 detik pertama.',
    worldRules:
      'Dunia kartun 2D datar dengan fisika slapstick ringan (tanpa darah/cedera nyata). Masalah sepele diperlakukan dengan keseriusan berlebih demi efek komedi.',
    beats: Object.freeze([
      'Setup singkat & niat percaya diri',
      'Masalah absurd muncul',
      'Usaha konyol pertama',
      'Eskalasi yang makin kacau',
      'Jeda antisipasi singkat',
      'Punchline visual',
    ]),
    visualAction:
      'Ekspresi mata/alis kontras, keringat panik, jeda deadpan sebelum snap komedi, dan reaksi fisik bersih yang langsung terbaca tanpa suara.',
    endingRule:
      'Tutup dengan punchline visual singkat dan tahan pose akhir sejenak agar lelucon terbaca jelas. Tidak perlu ceramah moral.',
    defaultAudioNote: 'Pantomim visual dengan Foley kartun presisi (pop, squeak, boing, jeda hening sebelum punchline).',
    hashtagsId: Object.freeze(['#AnimasiStickman', '#StickmanKomedi', '#Stickman', '#Shorts', '#KomediVisual']),
    hashtagsEn: Object.freeze(['#StickmanAnimation', '#StickmanComedy', '#Stickman', '#Shorts', '#VisualComedy']),
    titleTagId: 'Komedi Stickman',
    titleTagEn: 'Stickman Comedy',
  }),

  'stickman-life-lesson': Object.freeze({
    id: 'stickman-life-lesson',
    nameId: 'Stickman Pelajaran Hidup & Filosofis',
    nameEn: 'Stickman Life Lessons & Philosophy',
    family: 'life_lesson',
    creativeFramework:
      'Alur Reflektif Bermakna: dilema manusiawi -> keputusan tokoh -> konsekuensi nyata -> perubahan perilaku -> pesan tersirat lewat tindakan visual.',
    hookStyle:
      'Buka dengan momen dilema hening atau kontras sikap tokoh yang langsung menyentuh empati penonton tanpa menggurui.',
    worldRules:
      'Dunia 2D minimalis hangat/monokrom dengan simbol visual sederhana (cahaya, jarak, beban, waktu). Hindari slapstick konyol yang merusak bobot emosi.',
    beats: Object.freeze([
      'Situasi & dilema tokoh',
      'Pilihan atau keputusan awal',
      'Konsekuensi emosional/visual',
      'Momen sadar / titik balik',
      'Perubahan perilaku nyata',
      'Pesan tersirat lewat gestur akhir',
    ]),
    visualAction:
      'Bahasa tubuh pelan dan jujur: bahu turun, tatapan ragu, langkah berhenti, memberi/membantu, kontras ruang kosong dan cahaya hangat.',
    endingRule:
      'Tutup dengan tindakan simbolis yang menyiratkan makna hidup secara hangat. DILARANG memaksakan punchline komedi atau khotbah panjang.',
    defaultAudioNote: 'Pantomim tenang dengan suasana ambient halus dan jeda emosional yang terasa.',
    hashtagsId: Object.freeze(['#AnimasiStickman', '#PelajaranHidup', '#StickmanStory', '#Refleksi', '#Shorts']),
    hashtagsEn: Object.freeze(['#StickmanAnimation', '#LifeLesson', '#StickmanStory', '#VisualStory', '#Shorts']),
    titleTagId: 'Cerita Bermakna',
    titleTagEn: 'Meaningful Story',
  }),

  'stickman-action': Object.freeze({
    id: 'stickman-action',
    nameId: 'Stickman Aksi & Pertarungan Epik',
    nameEn: 'Stickman Epic Action & Combat',
    family: 'action',
    creativeFramework:
      'Alur Aksi Koreografi: tujuan jelas -> rintangan/lawan -> aksi pembuka -> adaptasi strategi baru -> klimaks benturan -> penyelesaian tegas.',
    hookStyle:
      'Buka di tengah momentum gerak (melompat, menangkis, mengejar, atau posisi siaga menghadap rintangan) dalam 0-2 detik pertama.',
    worldRules:
      'Koreografi aksi 2D kartun NON-GRAFIS (tanpa darah, luka terbuka, atau mutilasi). Gaya tetap figur stik 2D garis tegas dengan garis kecepatan (speedlines) dan efek benturan geometris bersih — bukan render 2.5D/3D realistis.',
    beats: Object.freeze([
      'Tujuan & posisi siaga',
      'Rintangan/lawan menghadang',
      'Benturan/aksi pertama gagal',
      'Adaptasi strategi baru',
      'Klimaks koreografi puncak',
      'Penyelesaian tegas & pemulihan pose',
    ]),
    visualAction:
      'Siluet pose ekstrem mudah dibaca, lintasan gerak melengkung (arcs), antisipasi-impak-follow-through, dan konsistensi posisi kiri-kanan (180-degree rule).',
    endingRule:
      'Tutup dengan penyelesaian tujuan yang jelas dan pose kemenangan/tuntas yang tenang. DILARANG mengubahnya menjadi lelucon slapstick murahan.',
    defaultAudioNote: 'Foley aksi kartun tajam (whoosh, impact thud, charge hum, jeda sebelum pukulan klimaks).',
    hashtagsId: Object.freeze(['#AnimasiStickman', '#StickmanAction', '#Aksi2D', '#StickmanFight', '#Shorts']),
    hashtagsEn: Object.freeze(['#StickmanAnimation', '#StickmanAction', '#2DAnimation', '#StickFight', '#Shorts']),
    titleTagId: 'Aksi Stickman',
    titleTagEn: 'Stickman Action',
  }),

  'stickman-daily-relatable': Object.freeze({
    id: 'stickman-daily-relatable',
    nameId: 'Stickman Keseharian & Masalah Kerja/Sekolah',
    nameEn: 'Stickman Relatable Daily Grind',
    family: 'daily_relatable',
    creativeFramework:
      'Alur Keseharian Relatable: situasi rutin -> masalah kecil yang langsung dikenali penonton -> reaksi jujur -> eskalasi wajar -> penyelesaian realistis.',
    hookStyle:
      'Buka langsung di momen harian paling akrab (alarm bunyi, tugas menumpuk, antrean lambat, saldo menipis) dengan gestur lesu atau kaget wajar.',
    worldRules:
      'Setting rumah, kelas, kantor, atau jalanan sehari-hari yang digambarkan secara garis 2D bersih. Konflik dan solusi harus terasa wajar dan dekat dengan hidup nyata.',
    beats: Object.freeze([
      'Situasi rutin dikenal penonton',
      'Masalah kecil muncul',
      'Reaksi spontan jujur',
      'Eskalasi yang makin bikin pusing',
      'Penyelesaian wajar & membumi',
    ]),
    visualAction:
      'Gestur sehari-hari yang sangat dikenal: melirik jam, menatap layar kosong, menghela napas, bahu merosot, merapikan barang dengan pasrah.',
    endingRule:
      'Tutup dengan penyelesaian yang wajar, hangat, atau lega — bukan karma/kejutan fantasi yang keluar dari realitas harian.',
    defaultAudioNote: 'Pantomim natural dengan SFX ruang harian ringan (detik jam, ketik keyboard, bunyi notifikasi, helaan napas).',
    hashtagsId: Object.freeze(['#AnimasiStickman', '#StickmanRelatable', '#Keseharian', '#Kerja', '#Shorts']),
    hashtagsEn: Object.freeze(['#StickmanAnimation', '#Relatable', '#DailyLife', '#WorkLife', '#Shorts']),
    titleTagId: 'Relatable Harian',
    titleTagEn: 'Relatable Daily',
  }),

  'stickman-vs-creator': Object.freeze({
    id: 'stickman-vs-creator',
    nameId: 'Stickman Melawan Kursor & Gambar Kreator',
    nameEn: 'Stickman vs Creator Cursor',
    family: 'vs_creator',
    creativeFramework:
      'Alur Meta Kanvas: kursor/stylus memengaruhi dunia gambar -> tokoh menyadari aturan kanvas -> perlawanan aktif -> perubahan/modifikasi objek -> payoff sesuai aturan dunia.',
    hookStyle:
      'Buka dengan aksi kursor, pensil, atau penghapus kreator langsung mengubah lantai, properti, atau garis tubuh stickman di frame pertama.',
    worldRules:
      'Aturan meta-animasi 2D wajib konsisten: setiap perubahan fisik disebabkan alat kreator (kursor, stylus, kuas, penghapus, undo, seleksi) atau akal stickman memanfaatkan alat itu sendiri. Jangan campur dunia luar photorealistic.',
    beats: Object.freeze([
      'Kursor/stylus mengubah dunia kanvas',
      'Stickman menyadari aturan alat kreator',
      'Perlawanan atau penghindaran pertama',
      'Rebutan/perubahan objek gambar',
      'Payoff cerdas sesuai aturan kanvas',
    ]),
    visualAction:
      'Interaksi taktil jelas antara tangan/tubuh stickman dengan ikon kursor/ujung stylus/goresan tinta; efek garis terhapus, digambar ulang, atau ditarik.',
    endingRule:
      'Tutup dengan payoff yang mematuhi hukum dunia kanvas (misal stickman membalik alat kursor atau mengunci kanvas), bukan ending acak.',
    defaultAudioNote: 'Foley digital kanvas (klik mouse, gesekan stylus, bunyi hapus, pop undo).',
    hashtagsId: Object.freeze(['#AnimasiStickman', '#AnimatorVsAnimation', '#StickmanVsCursor', '#MetaAnimation', '#Shorts']),
    hashtagsEn: Object.freeze(['#StickmanAnimation', '#StickmanVsCreator', '#MetaAnimation', '#2DAnimation', '#Shorts']),
    titleTagId: 'Stickman vs Kreator',
    titleTagEn: 'Stickman vs Creator',
  }),

  'stickman-gaming': Object.freeze({
    id: 'stickman-gaming',
    nameId: 'Stickman Petualangan Game & Level Up',
    nameEn: 'Stickman Gaming & Level Up',
    family: 'gaming',
    creativeFramework:
      'Alur Progresi Game: misi/stage jelas -> tantangan/jebakan -> percobaan awal -> peningkatan kemampuan/power-up -> penyelesaian misi atau level.',
    hookStyle:
      'Buka langsung di awal rintangan game (jurang, jebakan berpindah, pintu terkunci, atau arena tantangan) dengan tujuan visual yang jelas dalam 0-2 detik.',
    worldRules:
      'Logika platformer/arcade 2D yang terbaca visual tanpa teks rumit: bar sederhana/ikon hati/kunci/item, rintangan berpola, dan progresi kemampuan yang konsisten.',
    beats: Object.freeze([
      'Misi & target level jelas',
      'Tantangan/jebakan menghadang',
      'Percobaan awal gagal/hampir gagal',
      'Peningkatan kemampuan / power-up',
      'Strategi puncak menembus rintangan',
      'Penyelesaian misi / level clear',
    ]),
    visualAction:
      'Gerakan platformer tegas (lari, lompat, dash, tangkap item), kilau upgrade geometris bersih, dan reaksi visual jelas saat berhasil menaklukkan rintangan.',
    endingRule:
      'Tutup dengan penyelesaian misi atau kenaikan level yang memuaskan secara mekanik game (bukan twist moral atau komedi acak).',
    defaultAudioNote: 'Foley game retro/modern bersih (blip lompat, koin/power-up chime, impact, level-clear fanfare singkat).',
    hashtagsId: Object.freeze(['#AnimasiStickman', '#StickmanGaming', '#LevelUp', '#GameAnimation', '#Shorts']),
    hashtagsEn: Object.freeze(['#StickmanAnimation', '#StickmanGaming', '#LevelUp', '#GameAnimation', '#Shorts']),
    titleTagId: 'Petualangan Game',
    titleTagEn: 'Gaming Quest',
  }),
});

export const STICKMAN_SUBCATEGORY_IDS = Object.freeze(Object.keys(STICKMAN_SUBCATEGORY_PROFILES));

export function getStickmanSubcategoryProfile(subcategoryId = '') {
  const key = String(subcategoryId || '').trim().toLowerCase();
  if (Object.hasOwn(STICKMAN_SUBCATEGORY_PROFILES, key)) {
    return STICKMAN_SUBCATEGORY_PROFILES[key];
  }
  return null;
}

/**
 * Adaptive panel recommendation for Stickman stories (never overrides explicit user selection).
 */
export function resolveStickmanRecommendedPanels(subcategoryId = '', durationSeconds = 15) {
  const sec = Number(durationSeconds) || 15;
  const sub = String(subcategoryId || '').trim().toLowerCase();
  if (sec <= 10) {
    return {
      panelCount: 4,
      reasonId: 'Durasi sangat pendek <=10 detik fokus 1 aksi/punchline dalam 4 panel tajam tanpa filler.',
      reasonEn: 'Short <=10s Stickman clips focus on one clear action/payoff across 4 crisp panels.',
    };
  }
  if (sec <= 16) {
    if (sub === 'stickman-comedy' || sub === 'stickman-daily-relatable') {
      return {
        panelCount: 4,
        reasonId: 'Cerita Stickman sederhana 10–15 detik paling tajam dalam 4 panel (Setup → Masalah → Aksi → Payoff).',
        reasonEn: 'Simple 10–15s Stickman stories land strongest in 4 tight panels without filler.',
      };
    }
    return {
      panelCount: 6,
      reasonId: 'Cerita Stickman 10–15 detik dengan progresi aksi/level/kanvas seimbang dalam 6 panel.',
      reasonEn: 'Action, life-lesson, vs-creator, and gaming 10–15s stories flow cleanly in 6 balanced panels.',
    };
  }
  if (sec <= 35) {
    if (sub === 'stickman-comedy' || sub === 'stickman-daily-relatable') {
      return {
        panelCount: 6,
        reasonId: 'Durasi 30 detik memberi ruang antisipasi, aksi, reaksi, dan hold akhir dalam 6 panel proporsional.',
        reasonEn: '30s gives room for anticipation, action, reaction, and final hold across 6 balanced panels.',
      };
    }
    return {
      panelCount: 8,
      reasonId: 'Alur aksi/refleksi/gaming/vs-kreator 30 detik memanfaatkan 8 panel penuh untuk sebab-akibat yang jelas.',
      reasonEn: '30s action, life-lesson, gaming, and vs-creator arcs use 8 full panels for clear causality.',
    };
  }
  return {
    panelCount: 8,
    reasonId: 'Durasi panjang >=45 detik memakai 8 panel berurutan dengan tempo antisipasi dan payoff yang lega.',
    reasonEn: 'Longer >=45s Stickman stories use 8 ordered panels with generous anticipation and payoff holds.',
  };
}

/**
 * Builds the isolated prompt block for Stickman, scoped to the selected subcategory
 * (never forcing comedy/karma onto non-comedy subcategories).
 */
export function buildStickmanSubcategoryDirective({
  subcategoryId = '',
  panelCount,
  durationSeconds,
  speechMode = 'none',
  dialogLanguage = 'none',
} = {}) {
  const profile = getStickmanSubcategoryProfile(subcategoryId);
  const silent =
    speechMode === 'none' ||
    dialogLanguage === 'none' ||
    String(dialogLanguage || '').trim().toLowerCase() === 'none';

  const pacingLine = Number(panelCount)
    ? `PACING & PANEL COUNT: Exactly ${panelCount} ordered panels${durationSeconds ? ` across ${durationSeconds}s` : ''}. Place any re-hook/turning point proportionally around 40-60% of the timeline (never hardcode seconds 8-12). Give the final beat enough hold time so the ending reads clearly.`
    : 'PACING: Use adaptive panel counts matching story complexity (4-6 for simple 10-15s, 8-9 only when needed). Place turning points proportionally around 40-60% of the timeline.';

  const audioLine = silent
    ? 'AUDIO MODE (SILENT PANTOMIME DEFAULT): ZERO spoken dialogue, ZERO narrator voiceover, ZERO lip-sync, and ZERO speech bubbles. Set voiceoverLine/dialogue/narration/voiceTag to empty strings on all scenes. (Non-verbal Foley/SFX allowed unless user requested total silence.)'
    : `AUDIO MODE (SPOKEN ENABLED — ${dialogLanguage || 'indonesian'}): Keep lines concise, natural, and responsive to the previous turn when conversing. Never merely describe what the picture already shows.`;

  if (!profile) {
    return [
      STICKMAN_CORE_LOCK_RULES,
      'SUBCATEGORY SELECTION: Respect the chosen Stickman subcategory strictly. Do NOT force comedy, karma, or moral lessons onto non-comedy subcategories.',
      pacingLine,
      audioLine,
    ].join('\n\n');
  }

  return [
    STICKMAN_CORE_LOCK_RULES,
    `=== STICKMAN SUBCATEGORY PROFILE: ${profile.id} (${profile.nameId}) ===`,
    `- Creative Framework: ${profile.creativeFramework}`,
    `- Hook Style: ${profile.hookStyle}`,
    `- World Rules: ${profile.worldRules}`,
    `- Ordered Beat Progression: ${profile.beats.join(' -> ')}`,
    `- Visual Action: ${profile.visualAction}`,
    `- Ending Rule: ${profile.endingRule}`,
    `- Audio Note: ${profile.defaultAudioNote}`,
    pacingLine,
    audioLine,
    '=== END STICKMAN SUBCATEGORY PROFILE ===',
  ].join('\n');
}

const PHOTOREAL_DRIFT_RX =
  /\b(?:photorealistic\s+(?:human\s+)?(?:face|skin|pores|anatomy)|realistic\s+human\s+skin|hyper-?realistic\s+face|3d\s+realistic\s+human)\b/i;

function normalizeText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function parseSlotRange(slotStr = '') {
  const m = /^(\d+(?:\.\d+)?)\s*s?\s*[-–]\s*(\d+(?:\.\d+)?)\s*s?$/i.exec(String(slotStr || '').trim());
  if (!m) return null;
  const start = Number(m[1]);
  const end = Number(m[2]);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return { start, end };
}

/**
 * Deterministic Continuity Gate for Stickman ideas, storyboards, and Video JSON.
 * Checks structure, subcategory isolation, causal state links, repetition, 2D lock,
 * silent mode purity, and timeline integrity without any paid LLM call.
 */
export function validateStickmanContinuity({
  idea = null,
  scenes = [],
  subcategoryId = '',
  speechMode = 'none',
  dialogLanguage = 'none',
  panelCount,
  durationSeconds,
  imageJson = null,
  videoJson = null,
} = {}) {
  const issues = [];
  const subKey = String(subcategoryId || idea?.subcategoryId || '').trim().toLowerCase();

  // 1. Subcategory validity & mismatch guard
  if (subKey && !getStickmanSubcategoryProfile(subKey)) {
    issues.push({
      code: 'INVALID_STICKMAN_SUBCATEGORY',
      message: `Subkategori "${subKey}" bukan bagian dari 6 subkategori resmi Animasi Stickman.`,
    });
  }
  if (
    subKey &&
    idea?.subcategoryId &&
    String(idea.subcategoryId).trim().toLowerCase() !== subKey
  ) {
    issues.push({
      code: 'SUBCATEGORY_MISMATCH',
      message: `Subkategori ide (${idea.subcategoryId}) tidak cocok dengan subkategori terpilih (${subKey}).`,
    });
  }

  // 2. Scene array & panel count check
  if (!Array.isArray(scenes) || scenes.length === 0) {
    issues.push({
      code: 'EMPTY_SCENES',
      message: 'Storyboard Stickman harus memiliki minimal 1 adegan.',
    });
    return { ok: false, issues };
  }

  if (panelCount && scenes.length !== Number(panelCount)) {
    issues.push({
      code: 'PANEL_COUNT_MISMATCH',
      message: `Jumlah adegan (${scenes.length}) tidak sesuai jumlah panel yang diminta (${panelCount}).`,
    });
  }

  // 3. Silent mode enforcement (zero spoken lines / narration / lip-sync)
  const isSilent =
    speechMode === 'none' ||
    dialogLanguage === 'none' ||
    String(dialogLanguage || '').trim().toLowerCase() === 'none';

  if (isSilent) {
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i] || {};
      const spokenFields = [s.voiceoverLine, s.dialogue, s.narration, s.voiceTag];
      if (spokenFields.some((val) => typeof val === 'string' && val.trim().length > 0)) {
        issues.push({
          code: 'SPEECH_IN_SILENT_MODE',
          scene: i + 1,
          message: `Adegan ${i + 1} memuat dialog/narasi saat mode tanpa dialog/silent aktif.`,
        });
      }
    }
    const voLines = videoJson?.audio_design?.voiceover?.lines;
    if (Array.isArray(voLines) && voLines.some((l) => normalizeText(l?.line || l?.text || l))) {
      issues.push({
        code: 'VIDEO_JSON_SPEECH_IN_SILENT_MODE',
        message: 'Video JSON memuat baris voiceover saat mode silent aktif.',
      });
    }
  }

  // 4. Visual 2D minimalist lock check
  const allVisualText = [
    imageJson?.global_consistency?.anchor_description,
    videoJson?.consistency_lock,
    ...scenes.map((s) => `${s?.action || ''} ${s?.englishAction || ''} ${s?.visualDescription || ''} ${s?.imagePrompt || ''}`),
  ]
    .filter(Boolean)
    .join('\n');

  if (PHOTOREAL_DRIFT_RX.test(allVisualText)) {
    issues.push({
      code: 'PHOTOREALISTIC_STYLE_DRIFT',
      message: 'Deskripsi visual Stickman memuat wajah/kulit photorealistic yang melanggar identitas 2D minimalis.',
    });
  }

  // 5. Repetition & disconnected/random scenes check
  const seenActions = new Set();
  for (let i = 0; i < scenes.length; i++) {
    const s = scenes[i] || {};
    const actionText = normalizeText(s.action || s.englishAction || s.visualDescription || s.prompt).toLowerCase();
    if (!actionText) {
      issues.push({
        code: 'MISSING_SCENE_ACTION',
        scene: i + 1,
        message: `Adegan ${i + 1} tidak memiliki aksi visual.`,
      });
      continue;
    }
    if (seenActions.has(actionText)) {
      issues.push({
        code: 'REPEATED_SCENE_ACTION',
        scene: i + 1,
        message: `Adegan ${i + 1} mengulang aksi yang identik tanpa perkembangan cerita.`,
      });
    }
    seenActions.add(actionText);

    // Explicit causal state-chain check when structured fields are present
    if (i > 0) {
      const prev = scenes[i - 1] || {};
      const prevEnd = normalizeText(prev.end_state || prev.endState).toLowerCase();
      const currStart = normalizeText(s.start_state || s.startState).toLowerCase();
      const transition = normalizeText(s.transitionReason || s.relationToPrev || s.prevRelation);
      if (prevEnd && currStart && !transition) {
        const prevTokens = new Set(prevEnd.split(/\W+/).filter((t) => t.length >= 4));
        const currTokens = currStart.split(/\W+/).filter((t) => t.length >= 4);
        const sharesState = currTokens.some((t) => prevTokens.has(t));
        if (!sharesState && !prevEnd.includes(currStart) && !currStart.includes(prevEnd)) {
          issues.push({
            code: 'DISCONNECTED_STATE_CHAIN',
            scene: i + 1,
            message: `Kondisi awal adegan ${i + 1} tidak terhubung dengan kondisi akhir adegan ${i} tanpa alasan transisi.`,
          });
        }
      }
      // Flag explicit disconnected marker or unmotivated location/character reset
      const prevChars = Array.isArray(prev.characterIds) ? prev.characterIds : null;
      const currChars = Array.isArray(s.characterIds) ? s.characterIds : null;
      if (prevChars && currChars && prevChars.length > 0 && currChars.length > 0 && !transition) {
        const overlap = currChars.some((id) => prevChars.includes(id));
        if (!overlap) {
          issues.push({
            code: 'DISCONNECTED_CHARACTERS',
            scene: i + 1,
            message: `Karakter pada adegan ${i + 1} berubah total dari adegan ${i} tanpa transisi yang dijelaskan.`,
          });
        }
      }
    }
  }

  // 6. Goal / conflict / payoff presence for multi-scene stories
  if (scenes.length >= 4 && idea) {
    const hasGoalOrHook = Boolean(normalizeText(idea.hook || idea.premise || idea.title));
    const hasEnding = Boolean(normalizeText(idea.ending || scenes[scenes.length - 1]?.consequence || scenes[scenes.length - 1]?.end_state || scenes[scenes.length - 1]?.endState));
    if (!hasGoalOrHook) {
      issues.push({
        code: 'MISSING_PREMISE_OR_GOAL',
        message: 'Cerita Stickman tidak memiliki tujuan/premisa pembuka yang jelas.',
      });
    }
    if (!hasEnding) {
      issues.push({
        code: 'MISSING_PAYOFF',
        message: 'Cerita Stickman belum memiliki payoff atau penyelesaian akhir.',
      });
    }
  }

  // 7. Timeline continuity check (no gaps/overlaps, matches target duration)
  const timeline = videoJson?.timeline;
  if (Array.isArray(timeline) && timeline.length > 0) {
    let prevEnd = 0;
    for (let i = 0; i < timeline.length; i++) {
      const range = parseSlotRange(timeline[i]?.time || timeline[i]?.timeSlot);
      if (!range) {
        issues.push({
          code: 'INVALID_TIMESTAMP',
          scene: i + 1,
          message: `Timestamp adegan ${i + 1} tidak valid: "${timeline[i]?.time || ''}".`,
        });
        continue;
      }
      if (i === 0 && Math.abs(range.start) > 0.15) {
        issues.push({
          code: 'TIMELINE_START_GAP',
          message: `Timeline tidak dimulai dari 0.0s (mulai di ${range.start}s).`,
        });
      }
      if (i > 0 && Math.abs(range.start - prevEnd) > 0.15) {
        issues.push({
          code: 'TIMELINE_GAP_OR_OVERLAP',
          scene: i + 1,
          message: `Celah atau tumpang tindih waktu antara adegan ${i} (${prevEnd}s) dan adegan ${i + 1} (${range.start}s).`,
        });
      }
      prevEnd = range.end;
    }
    if (durationSeconds && Math.abs(prevEnd - Number(durationSeconds)) > 0.25) {
      issues.push({
        code: 'TIMELINE_DURATION_MISMATCH',
        message: `Total durasi timeline (${prevEnd.toFixed(1)}s) tidak sesuai durasi pilihan (${durationSeconds}s).`,
      });
    }
  }

  return { ok: issues.length === 0, issues };
}
