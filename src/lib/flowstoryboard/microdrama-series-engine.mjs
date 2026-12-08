/**
 * Fixprom — Viral Microdrama & Multi-Episode Mini-Series Narrative Engine
 *
 * Implements the two-tier episodic production architecture researched from viral
 * vertical microdramas & mini-series (TikTok Series, YouTube Shorts, Facebook Reels,
 * ReelShort / DramaBox retention playbooks):
 *  - Tier 1 (`SeriesBible`): Overarching series logline, locked 2–3 character registry,
 *    1–2 contiguous locations, signature visual prop, and backward hook-chained
 *    per-episode outline (1, 3, 5, or 8 episodes).
 *  - Tier 2 (`EpisodicStoryboardDirective` & `PreviousEpisodeBridge`): Step-by-step
 *    8-panel episode generation with Zero-Recap 1-Second Match-Cut Cold Open from
 *    Episode N-1's Panel 8 cliffhanger, verbatim Character Bible anchor locking across
 *    episodes, dual-actor face reference support (`REF_CHARACTER_01` + `REF_CHARACTER_02`),
 *    and strict Hard Cliffhanger (Ep < N) vs Cathartic Payoff (Ep = N) enforcement.
 *
 * Pure ES module (zero Node-only imports) — safe for both Vercel serverless `api/` and Vite browser bundle.
 */

export const EPISODIC_CAPABLE_CATEGORY_IDS = new Set([
  // Primary episodic category (expanded by default in Studio)
  'microdrama',
  // All 13 remaining Storytelling categories + Mystery/Horror (optional episodic toggle)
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
]);

export const VALID_EPISODE_COUNTS = Object.freeze([1, 3, 5, 8]);

export const EPISODE_COUNT_PRESETS = Object.freeze([
  {
    count: 1,
    id: 'standalone_1',
    shortId: '1 Ep',
    labelId: '1 Ep (Standalone Twist)',
    labelEn: '1 Ep (Standalone Twist)',
    badgeId: '1 Video Tuntas',
    descriptionId:
      'Satu video 8 panel utuh: Hook 0–3d → Eskalasi → Twist Tengah → Payoff / Dilema Komentar.',
  },
  {
    count: 3,
    id: 'trilogy_3',
    shortId: '3 Ep',
    labelId: '3 Ep (Trilogi Cepat)',
    labelEn: '3 Ep (Fast Trilogy)',
    badgeId: 'Trilogi Shorts / TikTok',
    descriptionId:
      'Ep 1 Hook & Konfrontasi → Ep 2 Bukti Berbalik & Krisis → Ep 3 Klimaks & Karma Tuntas.',
  },
  {
    count: 5,
    id: 'miniseries_5',
    shortId: '5 Ep',
    labelId: '5 Ep (Mini-Seri Viral)',
    labelEn: '5 Ep (Viral Mini-Series)',
    badgeId: 'Standar Viral TikTok / FB Reels',
    descriptionId:
      'Ep 1 Insiden → Ep 2 Tekanan → Ep 3 Mid-Series Twist → Ep 4 Kedok Terbuka → Ep 5 Payoff.',
  },
  {
    count: 8,
    id: 'fullseries_8',
    shortId: '8 Ep',
    labelId: '8 Ep (Serial Penuh)',
    labelEn: '8 Ep (Full Microdrama Arc)',
    badgeId: 'Format DramaBox / ReelShort',
    descriptionId:
      'Busur serial penuh 8 episode dengan eskalasi bertingkat, false victory Ep 5, krisis Ep 7, & finale Ep 8.',
  },
]);

export const MICRODRAMA_TROPE_ARCHETYPES = Object.freeze([
  {
    id: 'auto',
    labelId: 'Otomatis Sesuai Kategori & Subkategori',
    labelEn: 'Auto by Category & Subcategory',
    promptRuleEn:
      'Select the highest-retention conflict engine matching the category and user premise with clear emotional stakes and visual proof.',
  },
  {
    id: 'hidden_identity_karma',
    labelId: 'Identitas Tersembunyi & Karma Elegan (Diremehkan → Bukti Status Asli)',
    labelEn: 'Hidden Identity & Instant Karma',
    promptRuleEn:
      'HIDDEN IDENTITY & POETIC KARMA ARC: Protagonist appears ordinary/underestimated and endures unfair arrogance until an undeniable physical signifier (VIP seal, ownership deed, master credential, or authority recognition) exposes their true status and flips power dynamics.',
  },
  {
    id: 'betrayal_comeback',
    labelId: 'Pengkhianatan & Kebangkitan Bermartabat (Dikhianati → Balikkan Keadaan)',
    labelEn: 'Betrayal & Dignified Comeback',
    promptRuleEn:
      'BETRAYAL & CALCULATED COMEBACK ARC: Protagonist discovers betrayal by a trusted partner/friend/colleague, stays composed instead of screaming melodramatically, gathers decisive proof, and executes an airtight dignified reversal.',
  },
  {
    id: 'family_inheritance_sandwich',
    labelId: 'Rahasia Keluarga, Warisan & Beban Sandwich Generation',
    labelEn: 'Family Secret, Inheritance & Sandwich Generation',
    promptRuleEn:
      'FAMILY SACRIFICE & HIDDEN TRUTH ARC: Grounded domestic tension around unspoken family sacrifice, unfair blame on the quiet provider (sandwich generation), inheritance/house-key conflict, and an emotional receipt/letter reveal that shatters assumptions.',
  },
  {
    id: 'secret_past_romance',
    labelId: 'Pertemuan Tak Terduga, Kontrak & Rahasia Masa Lalu',
    labelEn: 'Unexpected Reunion & Secret Past Romance',
    promptRuleEn:
      'UNEXPECTED REUNION & SECRET PAST ARC: High-chemistry interpersonal tension between two leads bound by an unresolved past promise, misunderstanding, or sudden collaboration where hidden devotion surfaces through subtle gestures and a shared keepsake.',
  },
  {
    id: 'psychological_evidence_mystery',
    labelId: 'Misteri Bukti Tersembunyi, Chat/CCTV Bocor & Plot-Twist Psikologis',
    labelEn: 'Hidden Evidence & Psychological Twist Mystery',
    promptRuleEn:
      'PSYCHOLOGICAL EVIDENCE & ANOMALY TWIST ARC: Every beat plants a concrete visual clue (timestamped chat, background reflection, missing key, altered document) leading to a sharp perspective-flipping revelation.',
  },
]);

export const MICRODRAMA_CLIFFHANGER_STYLES = Object.freeze([
  {
    id: 'auto',
    labelId: 'Otomatis Sesuai Peran Episode',
    labelEn: 'Auto by Episode Role',
    promptRuleEn:
      'Match the ending cut to the episode role: hard unresolved interruption for non-finale episodes, cathartic payoff or comment-debate dilemma for finale/standalone.',
  },
  {
    id: 'identity_reveal_cut',
    labelId: 'Cut Tepat Saat Identitas / Rahasia Terbuka',
    labelEn: 'Hard Cut on Identity / Secret Reveal',
    promptRuleEn:
      'IDENTITY REVEAL HARD CUT: In Panel 8, reveal the game-changing identity/truth and cut immediately on the opponent’s frozen shock reaction before they can finish responding.',
  },
  {
    id: 'shock_arrival',
    labelId: 'Kedatangan Tokoh / Saksi Kunci di Detik Terakhir',
    labelEn: 'Last-Second Witness / Key Character Arrival',
    promptRuleEn:
      'SHOCK ARRIVAL CLIFFHANGER: In Panel 8, a door opens / voice interrupts / unexpected witness steps into frame holding the missing piece of the puzzle right at the peak confrontation.',
  },
  {
    id: 'evidence_exposed',
    labelId: 'Bukti Fisik (Amplop / Layar HP / Cincin / Dokumen) Diletakkan di Meja',
    labelEn: 'Undeniable Physical Prop / Evidence Exposed',
    promptRuleEn:
      'PHYSICAL EVIDENCE SLAM CLIFFHANGER: Panel 8 focuses on a macro/tight reaction as the undeniable physical prop (document, phone chat, ring, recording, key) is placed in plain sight.',
  },
  {
    id: 'moral_dilemma_debate',
    labelId: 'Dilema Moral Dua Sisi (Pancing Debat Komentar)',
    labelEn: 'Two-Sided Moral Dilemma (Comment Debate Trigger)',
    promptRuleEn:
      'POLARIZING MORAL DILEMMA ENDING: Both characters hold understandable human motives; Panel 8 lands on an agonizing choice that splits viewers 50/50 in the comments.',
  },
  {
    id: 'cathartic_finale_payoff',
    labelId: 'Karma Tuntas & Resolusi Memuaskan (Finale / Standalone)',
    labelEn: 'Cathartic Karma & Complete Payoff',
    promptRuleEn:
      'CATHARTIC FINALE PAYOFF: Deliver complete emotional justice, vindication, or heartfelt reconciliation in Panel 8 with a resonant visual callback to Episode 1.',
  },
]);

export function isEpisodicCategorySupported(categoryId = '') {
  return EPISODIC_CAPABLE_CATEGORY_IDS.has(String(categoryId || '').trim());
}

export function isPrimaryMicrodramaCategory(categoryId = '') {
  return String(categoryId || '').trim() === 'microdrama';
}

export function normalizeEpisodeCountPreset(rawCount, categoryId = '') {
  if (!isEpisodicCategorySupported(categoryId)) return 1;
  const num = Number(rawCount);
  if (VALID_EPISODE_COUNTS.includes(num)) return num;
  if (num >= 7) return 8;
  if (num >= 4) return 5;
  if (num >= 2) return 3;
  return 1;
}

export function normalizeTropeArchetype(rawTrope = '') {
  const clean = String(rawTrope || '').trim();
  return MICRODRAMA_TROPE_ARCHETYPES.some((t) => t.id === clean) ? clean : 'auto';
}

export function normalizeCliffhangerStyle(rawStyle = '') {
  const clean = String(rawStyle || '').trim();
  return MICRODRAMA_CLIFFHANGER_STYLES.some((c) => c.id === clean) ? clean : 'auto';
}

export function normalizeEpisodicConfig(raw = {}, categoryId = '') {
  const supported = isEpisodicCategorySupported(categoryId);
  if (!supported) {
    return {
      enabled: false,
      totalEpisodes: 1,
      episodeNumber: 1,
      tropeArchetype: 'auto',
      cliffhangerStyle: 'auto',
    };
  }
  const totalEpisodes = normalizeEpisodeCountPreset(raw?.totalEpisodes ?? 1, categoryId);
  const rawEp = Number(raw?.episodeNumber);
  const episodeNumber =
    Number.isFinite(rawEp) && rawEp >= 1
      ? Math.min(Math.round(rawEp), totalEpisodes)
      : 1;
  const tropeArchetype = normalizeTropeArchetype(raw?.tropeArchetype);
  const cliffhangerStyle = normalizeCliffhangerStyle(raw?.cliffhangerStyle);

  return {
    enabled: totalEpisodes > 1 || isPrimaryMicrodramaCategory(categoryId),
    totalEpisodes,
    episodeNumber,
    tropeArchetype,
    cliffhangerStyle,
  };
}

/**
 * Deterministically assigns the exact narrative duty, cold-open rule, pacing curve,
 * and ending rule for Episode `episodeNumber` out of `totalEpisodes`.
 */
export function resolveEpisodeNarrativeRole(episodeNumberInput = 1, totalEpisodesInput = 1) {
  const totalEpisodes = VALID_EPISODE_COUNTS.includes(Number(totalEpisodesInput))
    ? Number(totalEpisodesInput)
    : 1;
  const episodeNumber = Math.min(Math.max(1, Math.round(Number(episodeNumberInput) || 1)), totalEpisodes);

  if (totalEpisodes === 1) {
    return {
      episodeNumber: 1,
      totalEpisodes: 1,
      roleCode: 'STANDALONE_TWIST',
      roleLabelId: 'Episode Tunggal — Hook Tajam, Reversal Tengah & Twist Penutup',
      roleLabelEn: 'Standalone Complete Micro-Arc (Hook → Mid-Reversal → Twist/Payoff)',
      allowsFullResolution: true,
      coldOpenRuleEn:
        'Panel 1 (0-3s): Open IN MEDIAS RES at peak tension—an accusing line, sudden anomaly, or key visual prop placed on the table. Zero slow morning routine or generic greeting.',
      pacingCurveEn:
        'Panels 2-4 escalate personal stakes; Panel 5 (45-60% mark) reveals a perspective-flipping hidden fact; Panels 6-7 hit emotional/dramatic climax.',
      endingRuleEn:
        'Panel 8: Deliver a memorable twist payoff OR a polarizing moral dilemma that drives massive viewer debate in comments.',
    };
  }

  if (episodeNumber === 1) {
    return {
      episodeNumber,
      totalEpisodes,
      roleCode: 'PILOT_HARD_HOOK',
      roleLabelId: `Episode 1/${totalEpisodes} — Pilot Cold Open, Insiden Pemicu & Cliffhanger Pembuka`,
      roleLabelEn: `Episode 1 of ${totalEpisodes} — Pilot Hard Hook & Inciting Confrontation`,
      allowsFullResolution: false,
      coldOpenRuleEn:
        'Panel 1 (0-3s): Immediate IN MEDIAS RES confrontation or shocking visual discovery that establishes protagonist vs opponent/obstacle within 3 seconds.',
      pacingCurveEn:
        'Panels 2-4 establish the unfair pressure, secret stake, and signature physical prop; Panel 5 plants the first hidden clue/twist; Panels 6-7 push the protagonist into an impossible corner.',
      endingRuleEn:
        `Panel 8 (STRICT NON-RESOLUTION CLIFFHANGER): DO NOT resolve the conflict! Cut right at an unexpected counter-move, shocking accusation, or sudden arrival so viewers MUST click Episode 2 of ${totalEpisodes}.`,
    };
  }

  if (episodeNumber === totalEpisodes) {
    return {
      episodeNumber,
      totalEpisodes,
      roleCode: 'FINALE_CATHARTIC_PAYOFF',
      roleLabelId: `Episode ${episodeNumber}/${totalEpisodes} (FINALE) — Klimaks Puncak, Bukti Terbuka & Resolusi Tuntas`,
      roleLabelEn: `Episode ${episodeNumber} of ${totalEpisodes} (SERIES FINALE) — Ultimate Unmasking & Cathartic Payoff`,
      allowsFullResolution: true,
      coldOpenRuleEn:
        `Panel 1 (0-3s ZERO-RECAP MATCH-CUT): Resume literally 1 second after Episode ${episodeNumber - 1} Panel 8’s cliffhanger with ZERO recap narration—jump straight into the decisive confrontation.`,
      pacingCurveEn:
        'Panels 2-4 expose the final undeniable proof using the series signature prop; Panel 5 flips all remaining leverage in favor of truth/protagonist; Panels 6-7 deliver the emotional peak.',
      endingRuleEn:
        'Panel 8 (FINALE RESOLUTION): Deliver full cathartic payoff, poetic justice, or earned emotional resolution that closes the entire multi-episode arc satisfyingly.',
    };
  }

  const progressRatio = episodeNumber / totalEpisodes;

  if (episodeNumber === totalEpisodes - 1) {
    return {
      episodeNumber,
      totalEpisodes,
      roleCode: 'PRE_FINALE_CRISIS',
      roleLabelId: `Episode ${episodeNumber}/${totalEpisodes} — Titik Kritis Pra-Finale & Pembukaan Kedok`,
      roleLabelEn: `Episode ${episodeNumber} of ${totalEpisodes} — Pre-Finale Point of No Return`,
      allowsFullResolution: false,
      coldOpenRuleEn:
        `Panel 1 (0-3s ZERO-RECAP MATCH-CUT): Continue 1 second after Episode ${episodeNumber - 1}’s cliffhanger reaction in the exact crisis setting.`,
      pacingCurveEn:
        'Panels 2-5 raise stakes to maximum public/emotional jeopardy where everything seems about to collapse; Panels 6-7 trigger the decisive counter-evidence.',
      endingRuleEn:
        `Panel 8 (PRE-FINALEMEGA CLIFFHANGER): Cut at the exact instant the final truth/witness/evidence drops into view—withholding the opponent’s downfall reaction for Finale Episode ${totalEpisodes}!`,
    };
  }

  if (progressRatio >= 0.45 && progressRatio <= 0.68) {
    return {
      episodeNumber,
      totalEpisodes,
      roleCode: 'MID_SERIES_REVERSAL',
      roleLabelId: `Episode ${episodeNumber}/${totalEpisodes} — Pembalikan Arah Tengah Seri (Mid-Series Twist)`,
      roleLabelEn: `Episode ${episodeNumber} of ${totalEpisodes} — Mid-Series Game-Changing Reversal`,
      allowsFullResolution: false,
      coldOpenRuleEn:
        `Panel 1 (0-3s ZERO-RECAP MATCH-CUT): Pick up 1 second after Episode ${episodeNumber - 1} Panel 8’s cliffhanger without repeating old exposition.`,
      pacingCurveEn:
        'Panels 2-4 show the protagonist adapting under pressure; Panel 5 reveals a game-changing secret alliance, true identity layer, or hidden motive that recontextualizes Episode 1; Panels 6-7 shift momentum.',
      endingRuleEn:
        `Panel 8 (HARD CLIFFHANGER): End on a dangerous new complication or counter-threat that propels viewers directly into Episode ${episodeNumber + 1}.`,
    };
  }

  return {
    episodeNumber,
    totalEpisodes,
    roleCode: 'ESCALATION_PRESSURE',
    roleLabelId: `Episode ${episodeNumber}/${totalEpisodes} — Eskalasi Konflik & Tekanan Bertingkat`,
    roleLabelEn: `Episode ${episodeNumber} of ${totalEpisodes} — Rising Stakes & Complication`,
    allowsFullResolution: false,
    coldOpenRuleEn:
      `Panel 1 (0-3s ZERO-RECAP MATCH-CUT): Resume 1 second after Episode ${episodeNumber - 1} Panel 8’s cliffhanger with immediate physical/emotional consequence.`,
    pacingCurveEn:
      'Panels 2-4 deepen the trap or misunderstanding; Panel 5 uncovers a crucial clue/prop; Panels 6-7 escalate interpersonal confrontation.',
    endingRuleEn:
      `Panel 8 (HARD CLIFFHANGER): DO NOT resolve the story—cut on a sharp shock twist or trapped dilemma leading directly into Episode ${episodeNumber + 1}.`,
  };
}

/**
 * Generates a deterministic, complete SeriesBible fallback whenever offline mode is used
 * or an LLM response omits/truncates `seriesBible`.
 */
export function buildFallbackSeriesBible({
  title = 'Mini-Seri Drama Vertikal',
  hook = '',
  premise = '',
  conflict = '',
  ending = '',
  suggestedLocation = 'Ruang utama & koridor lokasi cerita yang terkunci konsisten',
  totalEpisodes = 1,
  tropeArchetype = 'auto',
} = {}) {
  const normTotal = VALID_EPISODE_COUNTS.includes(Number(totalEpisodes)) ? Number(totalEpisodes) : 1;
  const normTrope = normalizeTropeArchetype(tropeArchetype);
  const cleanTitle = String(title || 'Mini-Seri Drama Vertikal').trim();

  const episodesOutline = Array.from({ length: normTotal }, (_, idx) => {
    const epNum = idx + 1;
    const role = resolveEpisodeNarrativeRole(epNum, normTotal);
    const isFirst = epNum === 1;
    const isLast = epNum === normTotal;

    return {
      episodeNumber: epNum,
      title:
        normTotal === 1
          ? cleanTitle
          : `Ep ${epNum}: ${
              isFirst
                ? 'Konfrontasi Pembuka & Bukti Awal'
                : isLast
                ? ' Fakta Terungkap & Keputusan Akhir'
                : epNum === normTotal - 1
                ? 'Titik Kritis Pra-Finale'
                : `Eskalasi & Balikan Fakta Bagian ${epNum}`
            }`.trim(),
      roleLabel: role.roleLabelId,
      hook0to3s: isFirst
        ? String(hook || premise || `Detik 0-3 dibuka langsung di tengah ketegangan utama "${cleanTitle}".`).trim()
        : `Lanjut 1 detik tepat setelah cliffhanger Episode ${epNum - 1} tanpa rekap—reaksi langsung memuncak.`,
      coreConflict: String(
        conflict ||
          premise ||
          `Benturan kepentingan dan rahasia tersembunyi antara Pemeran Utama dan Lawan Main di Episode ${epNum}.`
      ).trim(),
      keyVisualProp: 'Bukti fisik kunci (amplop dokumen / layar pesan HP / tanda identitas) yang terlihat jelas tanpa suara',
      midTwist: isLast
        ? 'Bukti penentu terakhir membalikkan seluruh tuduhan sejak Episode 1'
        : `Fakta tersembunyi lapis ke-${epNum} terungkap di Panel 5 dan mengubah posisi tawar tokoh`,
      endingCliffhanger: isLast
        ? String(ending || 'Resolusi tuntas yang memuaskan sekaligus memancing diskusi penonton di komentar.').trim()
        : `Tepat saat kebenaran hampir terucap di Panel 8, bukti/saksi mengejutkan muncul—bersambung ke Episode ${epNum + 1}!`,
    };
  });

  return {
    seriesTitle: cleanTitle,
    logline: String(premise || hook || cleanTitle).trim(),
    totalEpisodes: normTotal,
    tropeArchetype: normTrope,
    locationLock: String(suggestedLocation || '1-2 lokasi utama yang konsisten di seluruh episode').trim(),
    signatureProp: episodesOutline[0]?.keyVisualProp || 'Objek bukti fisik utama cerita',
    castSummary: [
      {
        slot: 'REF_CHARACTER_01',
        name: 'Pemeran Utama',
        role: 'Protagonis (Identitas Wajah & Pakaian Terkunci)',
        visualAnchor: 'Wajah, gaya rambut/hijab, dan busana kanonis terkunci konsisten dari Episode 1 hingga tamat',
        hiddenSecretOrGoal: 'Menjaga martabat dan membuktikan kebenaran lewat bukti nyata',
      },
      {
        slot: 'REF_CHARACTER_02',
        name: 'Lawan Main',
        role: 'Antagonis / Lawan Konfrontasi (Identitas Wajah Terkunci)',
        visualAnchor: 'Kontras visual tegas dengan protagonis, wajah & siluet konsisten di setiap shot-reverse-shot',
        hiddenSecretOrGoal: 'Menyembunyikan motif asli sampai titik balik terungkap',
      },
    ],
    episodesOutline,
  };
}

/**
 * Normalizes any raw `seriesBible` object returned by LLM or client into a guaranteed valid structure
 * whose `episodesOutline` length strictly equals `totalEpisodes`.
 */
export function normalizeSeriesBible(rawBible, fallbackOpts = {}) {
  const normTotal = VALID_EPISODE_COUNTS.includes(Number(fallbackOpts.totalEpisodes || rawBible?.totalEpisodes))
    ? Number(fallbackOpts.totalEpisodes || rawBible?.totalEpisodes)
    : 1;
  const fallback = buildFallbackSeriesBible({
    ...fallbackOpts,
    totalEpisodes: normTotal,
    tropeArchetype: rawBible?.tropeArchetype || fallbackOpts.tropeArchetype || 'auto',
  });

  if (!rawBible || typeof rawBible !== 'object') {
    return fallback;
  }

  const rawOutline = Array.isArray(rawBible.episodesOutline) ? rawBible.episodesOutline : [];
  const normalizedOutline = Array.from({ length: normTotal }, (_, idx) => {
    const epNum = idx + 1;
    const matched =
      rawOutline.find((item) => Number(item?.episodeNumber) === epNum) ||
      rawOutline[idx] ||
      {};
    const fbEp = fallback.episodesOutline[idx];
    const role = resolveEpisodeNarrativeRole(epNum, normTotal);

    return {
      episodeNumber: epNum,
      title: String(matched.title || fbEp.title).trim(),
      roleLabel: String(matched.roleLabel || role.roleLabelId).trim(),
      hook0to3s: String(matched.hook0to3s || fbEp.hook0to3s).trim(),
      coreConflict: String(matched.coreConflict || fbEp.coreConflict).trim(),
      keyVisualProp: String(matched.keyVisualProp || rawBible.signatureProp || fbEp.keyVisualProp).trim(),
      midTwist: String(matched.midTwist || fbEp.midTwist).trim(),
      endingCliffhanger: String(matched.endingCliffhanger || fbEp.endingCliffhanger).trim(),
    };
  });

  const rawCast = Array.isArray(rawBible.castSummary) ? rawBible.castSummary : [];
  const normalizedCast =
    rawCast.length > 0
      ? rawCast.slice(0, 3).map((c, idx) => ({
          slot:
            idx === 0
              ? 'REF_CHARACTER_01'
              : idx === 1
              ? 'REF_CHARACTER_02'
              : 'SUPPORTING_03',
          name: String(c?.name || (idx === 0 ? 'Pemeran Utama' : idx === 1 ? 'Lawan Main' : 'Saksi Kunci')).trim(),
          role: String(c?.role || (idx === 0 ? 'Protagonis' : idx === 1 ? 'Lawan Bicara / Antagonis' : 'Pendukung')).trim(),
          visualAnchor: String(c?.visualAnchor || 'Identitas wajah & pakaian konsisten lintas episode').trim(),
          hiddenSecretOrGoal: String(c?.hiddenSecretOrGoal || 'Motif emosional spesifik dalam cerita').trim(),
        }))
      : fallback.castSummary;

  return {
    seriesTitle: String(rawBible.seriesTitle || fallback.seriesTitle).trim(),
    logline: String(rawBible.logline || fallback.logline).trim(),
    totalEpisodes: normTotal,
    tropeArchetype: normalizeTropeArchetype(rawBible.tropeArchetype || fallback.tropeArchetype),
    locationLock: String(rawBible.locationLock || fallback.locationLock).trim(),
    signatureProp: String(rawBible.signatureProp || normalizedOutline[0]?.keyVisualProp || fallback.signatureProp).trim(),
    castSummary: normalizedCast,
    episodesOutline: normalizedOutline,
  };
}

/**
 * Builds the System Prompt directive injected into `generate_ideas` whenever `microdrama`
 * OR multi-episode mode (`totalEpisodes > 1` on any of the 15 storytelling/mystery categories) is active.
 */
export function buildEpisodicIdeasDirective({
  categoryId = '',
  totalEpisodes = 1,
  tropeArchetype = 'auto',
  hasModelImg = false,
  hasCoStarImg = false,
} = {}) {
  if (!isEpisodicCategorySupported(categoryId)) return '';
  const normTotal = normalizeEpisodeCountPreset(totalEpisodes, categoryId);
  const isMicrodrama = isPrimaryMicrodramaCategory(categoryId);
  if (normTotal <= 1 && !isMicrodrama) return '';

  const tropeEntry =
    MICRODRAMA_TROPE_ARCHETYPES.find((t) => t.id === normalizeTropeArchetype(tropeArchetype)) ||
    MICRODRAMA_TROPE_ARCHETYPES[0];

  const lines = [
    `=== VIRAL MICRODRAMA & ${normTotal > 1 ? `${normTotal}-EPISODE MINI-SERIES` : 'HIGH-RETENTION VERTICAL DRAMA'} ARCHITECTURE (MANDATORY) ===`,
    `- CONFLICT ENGINE: ${tropeEntry.promptRuleEn}`,
    '- RULE 1 (0-3s IN MEDIAS RES COLD OPEN): Every idea MUST open at peak tension or an immediate visual anomaly/confrontation within the first 3 seconds. NEVER start with waking up, slow walking entrances, weather intros, or polite "Halo semuanya" greetings!',
    '- RULE 2 (MUTE-PROOF VISUAL PROP SIGNIFIER): Anchor the conflict around a clear physical visual prop (envelope, transfer receipt, heirloom ring, phone screen message, key, contract, mysterious note) that communicates stakes instantly even when watched muted on mobile feeds.',
    '- RULE 3 (STRICT CAST & LOCATION DISCIPLINE FOR AI CONSISTENCY): Limit each concept to MAXIMUM 2–3 named recurring characters and 1–2 contiguous locations so AI image/video character identity remains 100% locked.',
  ];

  if (hasModelImg || hasCoStarImg) {
    lines.push(
      `- DUAL-ACTOR PHOTO LOCK ALIGNMENT: ${
        hasModelImg ? 'Protagonist (Character 1) MUST match attached IMAGE_A (`REF_CHARACTER_01`). ' : ''
      }${
        hasCoStarImg
          ? 'Co-Star / Antagonist / Scene Partner (Character 2) MUST match attached IMAGE_COSTAR (`REF_CHARACTER_02`) — design direct two-character confrontation/interaction scenes that showcase both locked leads!'
          : ''
      }`.trim()
    );
  }

  if (normTotal > 1) {
    lines.push(
      `- RULE 4 (BACKWARD HOOK-CHAINED ${normTotal}-EPISODE SERIES BIBLE — REQUIRED IN JSON):`,
      `  • Because the creator selected a **${normTotal}-Episode Mini-Series**, EVERY idea object in "ideas[]" MUST include a complete "seriesBible" object in Bahasa Indonesia AND align "storyBeats" (8 panels) as the detailed preview of **Episode 1 (Pilot)**!`,
      `  • Plot backward from Episode ${normTotal}’s ultimate payoff so every earlier episode (Ep 1 .. Ep ${normTotal - 1}) ends on a sharp, unresolved cliffhanger where Episode K+1’s "hook0to3s" resumes literally 1 second after Episode K’s "endingCliffhanger" (ZERO recap!).`,
      `  • Required "seriesBible" JSON shape inside each idea:`,
      `    "seriesBible": {`,
      `      "seriesTitle": "Judul Utama Mini-Seri (${normTotal} Episode — Bahasa Indonesia)",`,
      `      "logline": "Premis utuh seri dari Episode 1 hingga Finale Episode ${normTotal} (Bahasa Indonesia)",`,
      `      "totalEpisodes": ${normTotal},`,
      `      "tropeArchetype": "${tropeEntry.id}",`,
      `      "locationLock": "1-2 lokasi utama yang konsisten di seluruh episode (Bahasa Indonesia)",`,
      `      "signatureProp": "Objek visual kunci pembawa konflik/bukti lintas episode (Bahasa Indonesia)",`,
      `      "castSummary": [`,
      `        { "slot": "REF_CHARACTER_01", "name": "Nama Tokoh 1", "role": "Protagonis", "visualAnchor": "Ciri wajah & pakaian konsisten", "hiddenSecretOrGoal": "Tujuan/rahasia tokoh 1" },`,
      `        { "slot": "REF_CHARACTER_02", "name": "Nama Tokoh 2", "role": "Lawan Main / Antagonis", "visualAnchor": "Ciri wajah & pakaian kontras konsisten", "hiddenSecretOrGoal": "Tujuan/rahasia tokoh 2" }`,
      `      ],`,
      `      "episodesOutline": [`,
      `        // WAJIB TEPAT ${normTotal} OBJEK berurutan dari episodeNumber 1 sampai ${normTotal}:`,
      `        { "episodeNumber": 1, "title": "Ep 1: ...", "hook0to3s": "...", "coreConflict": "...", "keyVisualProp": "...", "midTwist": "...", "endingCliffhanger": "..." }`,
      `      ]`,
      `    }`
    );
  } else {
    lines.push(
      '- RULE 4 (STANDALONE 8-PANEL MICRODRAMA PACING): Panel 1 (0-3s Cold Open Confrontation/Prop) → Panels 2-4 (Escalating Pressure & Stakes) → Panel 5 (45-60% Mid-Video Perspective-Flipping Reveal) → Panels 6-7 (Emotional Climax) → Panel 8 (Sharp Payoff Twist or Polarizing Moral Dilemma that sparks comment debate).'
    );
  }

  return lines.join('\n');
}

/**
 * Builds the System Prompt directive injected into `develop_story` for Episode `episodeNumber` of `totalEpisodes`.
 * Enforces cross-episode Character Bible locking, Zero-Recap 1-Second Match-Cut bridging from Episode N-1,
 * lip-sync dialogue discipline, and non-finale Cliffhanger vs Finale Payoff rules.
 */
export function buildEpisodicStoryboardDirective({
  categoryId = '',
  episodeNumber = 1,
  totalEpisodes = 1,
  tropeArchetype = 'auto',
  cliffhangerStyle = 'auto',
  seriesBible = null,
  previousEpisodeContext = null,
  hasModelImg = false,
  hasCoStarImg = false,
} = {}) {
  if (!isEpisodicCategorySupported(categoryId)) return '';
  const normConfig = normalizeEpisodicConfig(
    { episodeNumber, totalEpisodes, tropeArchetype, cliffhangerStyle },
    categoryId
  );
  if (!normConfig.enabled) return '';

  const role = resolveEpisodeNarrativeRole(normConfig.episodeNumber, normConfig.totalEpisodes);
  const tropeEntry =
    MICRODRAMA_TROPE_ARCHETYPES.find((t) => t.id === normConfig.tropeArchetype) ||
    MICRODRAMA_TROPE_ARCHETYPES[0];
  const cliffEntry =
    MICRODRAMA_CLIFFHANGER_STYLES.find((c) => c.id === normConfig.cliffhangerStyle) ||
    MICRODRAMA_CLIFFHANGER_STYLES[0];

  const normalizedBible =
    seriesBible && typeof seriesBible === 'object'
      ? normalizeSeriesBible(seriesBible, {
          totalEpisodes: normConfig.totalEpisodes,
          tropeArchetype: normConfig.tropeArchetype,
        })
      : null;

  const currentEpOutline =
    normalizedBible?.episodesOutline?.[normConfig.episodeNumber - 1] || null;
  const prevEpOutline =
    normConfig.episodeNumber >= 2
      ? normalizedBible?.episodesOutline?.[normConfig.episodeNumber - 2] || null
      : null;

  const prevCliffhangerText = String(
    previousEpisodeContext?.endingCliffhanger ||
      previousEpisodeContext?.panel8Summary ||
      prevEpOutline?.endingCliffhanger ||
      ''
  ).trim();

  const lockedChars = Array.isArray(previousEpisodeContext?.lockedCharacters)
    ? previousEpisodeContext.lockedCharacters.filter((c) => c && (c.name || c.englishAnchor))
    : [];

  const lines = [
    `=== EPISODIC MICRODRAMA DIRECTOR ENGINE — ${role.roleLabelEn.toUpperCase()} ===`,
    `- ACTIVE EPISODE TARGET: Episode ${normConfig.episodeNumber} of ${normConfig.totalEpisodes} (${role.roleCode})`,
    `- NARRATIVE CONFLICT ENGINE: ${tropeEntry.promptRuleEn}`,
    `- COLD OPEN RULE (PANEL 1): ${role.coldOpenRuleEn}`,
    `- PACING & MID-REVERSAL RULE (PANELS 2-7): ${role.pacingCurveEn}`,
    `- EPISODE ENDING MANDATE (PANEL 8): ${role.endingRuleEn}`,
  ];

  if (cliffEntry.id !== 'auto') {
    lines.push(`- USER-SELECTED CLIFFHANGER / ENDING EXECUTION: ${cliffEntry.promptRuleEn}`);
  }

  if (currentEpOutline) {
    lines.push(
      `--- LOCKED SERIES BIBLE BEAT SHEET FOR EPISODE ${normConfig.episodeNumber}/${normConfig.totalEpisodes} (EXECUTE THIS EXACT EPISODE!) ---`,
      `• Series Title: ${normalizedBible.seriesTitle}`,
      `• Episode ${normConfig.episodeNumber} Title: ${currentEpOutline.title}`,
      `• Episode ${normConfig.episodeNumber} 0-3s Opening Hook (Panel 1): ${currentEpOutline.hook0to3s}`,
      `• Episode ${normConfig.episodeNumber} Core Conflict (Panels 2-4): ${currentEpOutline.coreConflict}`,
      `• Signature Visual Prop (Mute-Proof Focal Object): ${currentEpOutline.keyVisualProp}`,
      `• Episode ${normConfig.episodeNumber} Mid-Episode Twist (Panel 5): ${currentEpOutline.midTwist}`,
      `• Episode ${normConfig.episodeNumber} Required Panel 8 Ending: ${currentEpOutline.endingCliffhanger}`,
      `• Locked Contiguous Location: ${normalizedBible.locationLock}`
    );
  }

  if (normConfig.episodeNumber >= 2 && prevCliffhangerText) {
    lines.push(
      `--- ZERO-RECAP 1-SECOND MATCH-CUT BRIDGE FROM EPISODE ${normConfig.episodeNumber - 1} (NON-NEGOTIABLE) ---`,
      `• Episode ${normConfig.episodeNumber - 1} ended at Panel 8 on this exact cliffhanger: "${prevCliffhangerText}"`,
      previousEpisodeContext?.panel8EnglishAction
        ? `• Episode ${normConfig.episodeNumber - 1} Panel 8 Final Visual Frame: "${previousEpisodeContext.panel8EnglishAction}"`
        : null,
      `• STRICT RULE: DO NOT write a "Previously on..." recap or restart in an unrelated scene! Panel 1 of Episode ${normConfig.episodeNumber} MUST begin literally 1 SECOND AFTER that exact moment, carrying forward the immediate facial reaction, physical prop position, and room lighting!`
    );
  }

  if (lockedChars.length > 0) {
    lines.push(
      `--- VERBATIM MULTI-EPISODE CHARACTER BIBLE LOCK (CARRIED OVER FROM EPISODE 1) ---`,
      '• You MUST reuse the EXACT SAME character names, ages, facial structure, and canonical `englishAnchor` strings below in `characters[]` so every episode of this series depicts the exact same actors:',
      ...lockedChars.slice(0, 3).map(
        (ch, idx) =>
          `  [Character ${idx + 1} — ${ch.name || `Lead ${idx + 1}`} (${ch.role || 'Lead'})]: Appearance="${ch.appearance || ''}" | Clothing="${ch.clothing || ''}" | VERBATIM englishAnchor="${ch.englishAnchor || ''}"`
      )
    );
  } else if (normalizedBible?.castSummary?.length) {
    lines.push(
      `--- SERIES CAST REGISTRY (MAX 3 NAMED CHARACTERS — KEEP 100% CONSISTENT) ---`,
      ...normalizedBible.castSummary.map(
        (c, idx) =>
          `  [${c.slot || `CHAR_0${idx + 1}`} — ${c.name} (${c.role})]: ${c.visualAnchor} | Motive/Secret: ${c.hiddenSecretOrGoal}`
      )
    );
  }

  if (hasModelImg || hasCoStarImg) {
    lines.push(
      `--- DUAL-CHARACTER FACE REFERENCE LOCK IN TWO-SHOTS & SHOT-REVERSE-SHOT ---`,
      hasModelImg
        ? '• Character 1 (`characters[0]`, Protagonist) MUST strictly lock facial identity to `IMAGE_A` (`REF_CHARACTER_01`).'
        : null,
      hasCoStarImg
        ? '• Character 2 (`characters[1]`, Co-Star / Antagonist / Scene Partner) MUST strictly lock facial identity to `IMAGE_COSTAR` (`REF_CHARACTER_02`). Keep Character 1 and Character 2 100% anatomically distinct in every shared frame—NEVER blend or swap their faces!'
        : null
    );
  }

  lines.push(
    '--- VERTICAL MICRODRAMA CINEMATOGRAPHY & DIALOGUE RULES ---',
    '• SHOT-REVERSE-SHOT & OFF-AXIS EYE-LINE: Use intimate 50-85mm f/1.8 vertical framing (tight reaction close-ups, over-the-shoulder pressure shots, macro prop inserts). Unless First-Person POV or Vlog mode was explicitly requested, characters in third-person drama MUST look at their conversation partner or focal prop—NEVER stare or smile into the camera lens!',
    '• LIP-SYNC DIALOGUE CLARITY: Keep spoken lines punchy (4–10 words per speaking beat), emotionally charged, subtext-rich, and 100% free of stage directions.'
  );

  return lines.filter(Boolean).join('\n');
}

/**
 * Captures a self-contained snapshot of a generated episode so users can switch between
 * completed episodes (`Ep 1`, `Ep 2`, ..., `Ep N`) at 0 credits AND bridge Panel 8 into `Ep N+1`.
 */
export function buildEpisodeStoryboardSnapshot({
  episodeNumber = 1,
  totalEpisodes = 1,
  episodeTitle = '',
  scenes = [],
  characters = [],
  worldBible,
  imagePromptJson,
  videoPromptJson,
  planSummary = [],
  validationReport,
  publishingPack,
  storyboardRenderedImage,
  storyboardRenderedAt,
  storyboardRenderedModel,
  storyboardRenderedSize,
  seriesBible = null,
} = {}) {
  const safeScenes = Array.isArray(scenes) ? scenes : [];
  const lastScene = safeScenes[safeScenes.length - 1] || {};
  const outlineItem =
    seriesBible?.episodesOutline?.find((e) => Number(e?.episodeNumber) === Number(episodeNumber)) ||
    null;

  const resolvedTitle =
    String(episodeTitle || outlineItem?.title || `Episode ${episodeNumber}`).trim();
  const endingCliffhanger = String(
    outlineItem?.endingCliffhanger ||
      lastScene?.summary ||
      lastScene?.action ||
      `Akhir menggantung Episode ${episodeNumber}`
  ).trim();

  return {
    episodeNumber: Number(episodeNumber) || 1,
    totalEpisodes: Number(totalEpisodes) || 1,
    episodeTitle: resolvedTitle,
    endingCliffhanger,
    panel8Summary: String(lastScene?.summary || lastScene?.action || '').trim(),
    panel8EnglishAction: String(lastScene?.englishAction || '').trim(),
    characters: Array.isArray(characters) ? characters : [],
    worldBible: worldBible || undefined,
    scenes: safeScenes,
    masterStoryboardImagePrompt: imagePromptJson,
    masterStoryboardVideoPrompt: videoPromptJson,
    storyboardPlanSummary: Array.isArray(planSummary) ? planSummary : [],
    storyboardValidationReport: validationReport,
    publishingPack,
    storyboardRenderedImage,
    storyboardRenderedAt,
    storyboardRenderedModel,
    storyboardRenderedSize,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Extracts the compact cross-episode continuity bridge payload passed from Episode `K` into Episode `K+1`.
 */
export function buildPreviousEpisodeBridgeContext(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  const lockedCharacters = Array.isArray(snapshot.characters)
    ? snapshot.characters.slice(0, 3).map((c) => ({
        name: c?.name || '',
        role: c?.role || '',
        appearance: c?.appearance || '',
        clothing: c?.clothing || '',
        voiceStyle: c?.voiceStyle || '',
        consistencyAnchors: Array.isArray(c?.consistencyAnchors) ? c.consistencyAnchors : [],
        englishAnchor: c?.englishAnchor || '',
      }))
    : [];

  return {
    fromEpisodeNumber: Number(snapshot.episodeNumber) || 1,
    episodeTitle: snapshot.episodeTitle || '',
    endingCliffhanger: snapshot.endingCliffhanger || snapshot.panel8Summary || '',
    panel8Summary: snapshot.panel8Summary || '',
    panel8EnglishAction: snapshot.panel8EnglishAction || '',
    lockedLocationName: snapshot.worldBible?.name || '',
    lockedEnglishEnvironment: snapshot.worldBible?.englishEnvironment || '',
    lockedCharacters,
  };
}
