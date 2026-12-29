import { dramaIdentity, individualAnchor, shotCost, shotDirection, visualAction } from './drama-continuity.mjs';
import { DRAMA_TEXT_RULE } from './drama-text.mjs';
import { moments } from './drama-output.mjs';
import { affiliateDirection } from './affiliate-video.mjs';
import { motionCue } from './visual-continuity.mjs';
import { PRODUCT_CONTINUITY, isCommercialCategory, groupShots, speechCost } from './commercial-continuity.mjs';
/**
 * Fixprom — Viral Microdrama & Multi-Episode Mini-Series Narrative Engine
 *
 * Implements the two-tier episodic production architecture researched from viral
 * vertical microdramas & mini-series (TikTok Series, YouTube Shorts, Facebook Reels,
 * ReelShort / DramaBox retention playbooks):
 *  - Tier 1 (`SeriesBible`): Overarching series logline, locked 2–4 character registry,
 *    1–2 contiguous locations, signature visual prop, and backward hook-chained
 *    per-episode outline (microdrama: 1, 4, 8, or 12 episodes; legacy counts remain accepted).
 *  - Tier 2 (`EpisodicStoryboardDirective` & `PreviousEpisodeBridge`): Step-by-step
 *    8-panel episode generation with Zero-Recap 1-Second Match-Cut Cold Open from
 *    Episode N-1's Panel 8 cliffhanger, verbatim Character Bible anchor locking across
 *    episodes, dual-actor face reference support (`REF_CHARACTER_01` + `REF_CHARACTER_02`),
 *    and strict Hard Cliffhanger (Ep < N) vs Cathartic Payoff (Ep = N) enforcement.
 *
 * Pure ES module (zero Node-only imports) — safe for both Vercel serverless `api/` and Vite browser bundle.
 */

import {
  getCategoryNarrativeTaxonomy,
  normalizeCategoryTropeId,
  normalizeCategoryClosingId,
} from './category-viral-presets.mjs';
import { computeAutoClipSegmentationSpec } from './video-duration.mjs';
import {
  getMicrodramaEpisodePlan,
  normalizeMicrodramaStoryType,
} from './microdrama-studio-rules.mjs';
import { buildStoryCreativityDirective, normalizeStoryFormat, resolveStoryEpisodeCount } from './story-novelty-engine.mjs';
import {
  classifyPanelVoiceoverDelivery,
  extractLeadingVoiceTag,
  polishNaturalIndonesianVo,
  sanitizeVoiceoverLine,
  stripSpeakerPrefix,
  voiceTagToVideoDeliveryPhrase,
} from './category-defaults.mjs';

export const EPISODIC_CAPABLE_CATEGORY_IDS = new Set([
  // Primary episodic category (expanded by default in Studio)
  'microdrama',
  // Remaining Storytelling/visual categories (optional episodic toggle)
  'stickman',
  'relatable-animated',
  'mystery-horror',
  'time-travel',
  'ai-transformation',
  'miniature-giant',
  'fantasy-mythology',
  'kids-animation',
  'animal-pet',
  'comedy-meme',
  'food-imagination',
]);

export const VALID_EPISODE_COUNTS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12]);

export const EPISODE_COUNT_PRESETS = Object.freeze(
  VALID_EPISODE_COUNTS.map((count) => ({
    count,
    id: 'episodes_' + count,
    shortId: count + ' Ep',
    labelId: count === 1 ? '1 Episode (Selesai)' : count + ' Episode',
    labelEn: count === 1 ? '1 Episode (Standalone)' : count + ' Episodes',
    badgeId: count === 1 ? 'Satu Video Tuntas' : count <= 3 ? 'Arc Ringkas' : count <= 6 ? 'Arc Menengah' : 'Serial Panjang',
    descriptionId: count === 1 ? 'Satu konflik utama dengan payoff tuntas dalam satu video.' : 'Alur ' + count + ' episode dengan perkembangan konflik dan payoff bertahap.',
  }))
);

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

/**
 * Strictly scoped to `categoryId === 'microdrama'`.
 * Gives creators a 1-click toggle between Contemporary Indonesian Realistic Drama (Default)
 * and Authentic Live-Action Korean Drama (K-Drama Seoul / Netflix Production Standard).
 */
export const MICRODRAMA_CULTURAL_STYLE_PRESETS = Object.freeze([
  {
    id: 'indonesia_modern',
    labelId: 'Indonesia Modern (Realita Lokal & Drama Kontemporer)',
    labelEn: 'Modern Indonesia (Authentic Contemporary Local Drama)',
    shortLabelId: 'Indonesia Modern',
    badgeId: 'Default Lokal',
    descriptionId:
      'Aktor, nama tokoh, busana, dan interior lokasi modern Indonesia yang realistis sesuai profesi & ekonomi karakter.',
  },
  {
    id: 'korean_drama_realistic',
    labelId: 'Korean Drama Realistic (K-Drama Seoul / Netflix Live-Action)',
    labelEn: 'Korean Drama Realistic (Seoul / Netflix Live-Action K-Drama)',
    shortLabelId: 'K-Drama Realistic',
    badgeId: 'Gaya K-Drama Seoul',
    descriptionId:
      'Estetika K-Drama live-action profesional ala Netflix: aktor/nama Korea realistis, fashion & latar Seoul autentik, lensa 35/50mm lembut.',
  },
]);

export function normalizeMicrodramaCulturalStylePreset(rawPreset = '', categoryId = '') {
  if (!isPrimaryMicrodramaCategory(categoryId)) return 'indonesia_modern';
  const clean = String(rawPreset || '').trim();
  return MICRODRAMA_CULTURAL_STYLE_PRESETS.some((p) => p.id === clean)
    ? clean
    : 'indonesia_modern';
}

/**
 * Builds the Cultural & Visual Production Identity directive strictly for `microdrama`
 * (integrating the 30-page Korean-Style Realistic Micro Drama production rules when
 * `korean_drama_realistic` is chosen, or grounded Indonesian live-action realism when
 * `indonesia_modern` is chosen — while honoring uploaded face photos as Priority #1).
 */
export function buildMicrodramaCulturalStyleDirective({
  categoryId = '',
  culturalStylePreset = 'indonesia_modern',
  hasModelImg = false,
  hasCoStarImg = false,
  stage = 'storyboard',
} = {}) {
  if (!isPrimaryMicrodramaCategory(categoryId)) return '';
  const preset = normalizeMicrodramaCulturalStylePreset(culturalStylePreset, categoryId);

  if (preset === 'korean_drama_realistic') {
    return [
      '=== KOREAN-STYLE REALISTIC LIVE-ACTION MICRODRAMA PRODUCTION STANDARD (MANDATORY) ===',
      '- VISUAL & ACTOR IDENTITY: Achieve the exact visual standard of a professionally filmed contemporary South Korean television / Netflix live-action K-drama (35mm & 50mm cinema lenses, soft HDR color grading, shallow depth of field, natural skin texture, detailed expressive eyes, convincing hair strands). Strictly EXCLUDE anime, cartoon, 2D illustration, doll-like plastic CGI, or exaggerated fantasy faces.',
      hasModelImg || hasCoStarImg
        ? `- UPLOADED ACTOR FACE PRIORITY + K-DRAMA STYLING: Preserve 100% of the uploaded reference photo facial identity (${[hasModelImg ? 'IMAGE_A for Lead 1' : null, hasCoStarImg ? 'IMAGE_COSTAR for Lead 2' : null].filter(Boolean).join(' & ')}) while styling hair, contemporary South Korean fashion/tailoring, acting micro-expressions, and surrounding cast/environment in authentic live-action K-drama aesthetics.`
        : '- KOREAN CAST & NAMING CONSISTENCY: Present every character as a credible real Korean drama actor with natural Korean facial proportions, natural Korean skin tone, well-groomed contemporary Korean drama hairstyles, and natural Korean names (e.g., Ji-eun, Joon-ho, Seo-yeon, Min-jun, Ha-neul) kept 100% unchanged from Scene 1 to final scene.',
      '- AUTHENTIC KOREAN ENVIRONMENTAL CONSISTENCY & SOCIOECONOMIC REALISM: Set scenes in realistic South Korean locations (modern Seoul streets, Korean apartments/family homes, Seoul cafes, corporate offices, hospitals, university campuses, subway stations, wedding venues). Match locations honestly to each character’s actual finances, occupation, and story needs—DO NOT default every story to a billionaire luxury penthouse, and DO NOT blend unrelated foreign cultural aesthetics!',
      stage === 'ideas'
        ? '- K-DRAMA EMOTIONAL ENGINE: Prioritize high-chemistry K-drama tension—office/CEO romance, contract/arranged marriage twists, wedding-day revelations, misunderstood sacrifice, hidden heir/owner karma, in-law/family truth, or emotional 5-year reunions (keeping creator-facing idea explanations in Bahasa Indonesia so the creator reads the plan effortlessly).'
        : '- SUBTLE K-DRAMA PERFORMANCE: Convey emotion through believable micro-expressions, natural blinking, eye contact, restrained pauses, and authentic body language rather than exaggerated theatrical gestures.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    '=== INDONESIAN CONTEMPORARY REALISTIC MICRODRAMA STANDARD (MANDATORY) ===',
    '- LIVE-ACTION REALISM & SOCIOECONOMIC LOCATION INTEGRITY: Present characters with authentic contemporary Indonesian appearance, natural Indonesian names, realistic skin texture, and natural expressive acting (unless stylized art style was explicitly chosen by user). Select locations strictly matching each character’s real finances, occupation, and story stakes (modest family dining room, rumah kontrakan/kos, modern corporate office, hospital corridor, cafe, wedding hall)—DO NOT default every story to an unrealistic luxury mansion, and DO NOT blend unrelated cultural aesthetics!',
  ].join('\n');
}

export function isEpisodicCategorySupported(categoryId = '') {
  return EPISODIC_CAPABLE_CATEGORY_IDS.has(String(categoryId || '').trim());
}

export function isPrimaryMicrodramaCategory(categoryId = '') {
  return String(categoryId || '').trim() === 'microdrama';
}

export function normalizeEpisodeCountPreset(rawCount, categoryId = '') {
  if (!isEpisodicCategorySupported(categoryId)) return 1;
  const num = Number(rawCount);
  if (isPrimaryMicrodramaCategory(categoryId)) {
    if (VALID_EPISODE_COUNTS.includes(num)) return num;
    if (num >= 7) return 8;
    if (num >= 4) return 5;
    if (num >= 2) return 3;
    return 1;
  }

  // All other episodic storytelling categories use standalone (1) or Mini Series (3–10).
  if (!Number.isFinite(num) || num <= 1) return 1;
  const normalized = Math.round(num);
  return Math.min(10, Math.max(3, normalized));
}

export function normalizeTropeArchetype(rawTrope = '', categoryId = '') {
  return normalizeCategoryTropeId(rawTrope, categoryId);
}

export function normalizeCliffhangerStyle(rawStyle = '', categoryId = '') {
  return normalizeCategoryClosingId(rawStyle, categoryId);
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
      culturalStylePreset: 'indonesia_modern',
      storyFormat: normalizeStoryFormat(raw?.storyFormat, categoryId),
      episodeCountMode: 'manual',
      storyType: 'auto',
    };
  }
  const storyFormat = normalizeStoryFormat(raw?.storyFormat, categoryId);
  const episodeCountMode = raw?.episodeCountMode === 'auto' ? 'auto' : 'manual';
  const requestedTotal = isPrimaryMicrodramaCategory(categoryId)
    ? resolveStoryEpisodeCount({
        storyFormat, episodeCountMode, totalEpisodes: raw?.totalEpisodes ?? 1,
        premise: raw?.premise || raw?.userBrief || '', synopsis: raw?.synopsis || '',
        conflict: raw?.conflict || '', categoryId,
      })
    : normalizeEpisodeCountPreset(raw?.totalEpisodes ?? 1, categoryId);
  const totalEpisodes = normalizeEpisodeCountPreset(requestedTotal, categoryId);
  const rawEp = Number(raw?.episodeNumber);
  const episodeNumber =
    Number.isFinite(rawEp) && rawEp >= 1
      ? Math.min(Math.round(rawEp), totalEpisodes)
      : 1;
  const tropeArchetype = normalizeTropeArchetype(raw?.tropeArchetype, categoryId);
  const cliffhangerStyle = normalizeCliffhangerStyle(raw?.cliffhangerStyle, categoryId);
  const culturalStylePreset = normalizeMicrodramaCulturalStylePreset(
    raw?.culturalStylePreset,
    categoryId
  );

  return {
    enabled: totalEpisodes > 1 || isPrimaryMicrodramaCategory(categoryId),
    totalEpisodes,
    episodeNumber,
    tropeArchetype,
    cliffhangerStyle,
    culturalStylePreset,
    storyFormat,
    episodeCountMode,
    storyType: isPrimaryMicrodramaCategory(categoryId)
      ? normalizeMicrodramaStoryType(raw?.storyType)
      : 'auto',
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
  categoryId = '',
  title = 'Mini-Seri Drama Vertikal',
  hook = '',
  premise = '',
  conflict = '',
  ending = '',
  suggestedLocation = 'Ruang utama & koridor lokasi cerita yang terkunci konsisten',
  totalEpisodes = 1,
  tropeArchetype = 'auto',
  storyType = 'auto',
} = {}) {
  const normTotal = categoryId
    ? normalizeEpisodeCountPreset(totalEpisodes, categoryId)
    : (VALID_EPISODE_COUNTS.includes(Number(totalEpisodes)) ? Number(totalEpisodes) : 1);
  const normTrope = normalizeTropeArchetype(tropeArchetype, categoryId);
  const normStoryType = normalizeMicrodramaStoryType(storyType);
  const taxonomy = getCategoryNarrativeTaxonomy(categoryId || 'microdrama');
  const cleanTitle = String(title || 'Mini-Seri Drama Vertikal').trim();
  // Microdrama fallback uses the Short Drama Studio season roles, never the legacy hook-chain copy.
  const microPlan = isPrimaryMicrodramaCategory(categoryId)
    ? getMicrodramaEpisodePlan(normTotal)
    : null;

  const episodesOutline = Array.from({ length: normTotal }, (_, idx) => {
    const epNum = idx + 1;
    const role = resolveEpisodeNarrativeRole(epNum, normTotal);
    const isFirst = epNum === 1;
    const isLast = epNum === normTotal;
    const planItem = microPlan?.[idx];

    return {
      episodeNumber: epNum,
      title:
        normTotal === 1
          ? cleanTitle
          : planItem
          ? `Ep ${epNum}: ${planItem.role}`
          : `Ep ${epNum}: ${
              isFirst
                ? 'Konfrontasi Pembuka & Bukti Awal'
                : isLast
                ? ' Fakta Terungkap & Keputusan Akhir'
                : epNum === normTotal - 1
                ? 'Titik Kritis Pra-Finale'
                : `Eskalasi & Balikan Fakta Bagian ${epNum}`
            }`.trim(),
      roleLabel: planItem ? planItem.duty : role.roleLabelId,
      hook0to3s: isFirst
        ? String(hook || premise || `Detik 0-3 dibuka langsung di tengah ketegangan utama "${cleanTitle}".`).trim()
        : planItem
        ? `Episode ${epNum} dimulai tepat saat Episode ${epNum - 1} terpotong; pertanyaan cliffhanger dijawab dalam 10 detik pertama.`
        : `Lanjut 1 detik tepat setelah cliffhanger Episode ${epNum - 1} tanpa rekap—reaksi langsung memuncak.`,
      coreConflict: String(
        conflict ||
          premise ||
          `Benturan kepentingan dan tantangan utama antara Tokoh Utama dan Lawan Interaksi di Episode ${epNum}.`
      ).trim(),
      keyVisualProp: taxonomy.signaturePropDefaultId,
      midTwist: isLast
        ? planItem
          ? 'Twist jujur yang benihnya sudah tampak mengubah siapa yang berkuasa dan meninggalkan pertanyaan.'
          : 'Titik balik penentu terakhir menjawab inti ketegangan sejak Episode 1'
        : planItem
        ? `Satu twist mengubah siapa yang tahu, siapa yang berkuasa, atau siapa yang terancam.`
        : `Kejutan tersembunyi lapis ke-${epNum} terungkap di Panel 5 dan mengubah arah cerita`,
      endingCliffhanger: isLast
        ? String(
            ending ||
              (planItem
                ? 'Tujuan selesai di layar; tembakan terakhir mencerminkan tembakan pertama; twist menuju masa depan.'
                : 'Resolusi tuntas yang memuaskan sekaligus memancing diskusi penonton di komentar.')
          ).trim()
        : planItem
        ? `Potong tepat setelah kejadian, sebelum jawaban—cliffhanger Episode ${epNum} berbeda jenis dari sebelumnya.`
        : `Tepat di puncak ketegangan Panel 8, kejutan baru muncul—bersambung ke Episode ${epNum + 1}!`,
    };
  });

  return {
    seriesTitle: cleanTitle,
    logline: String(premise || hook || cleanTitle).trim(),
    totalEpisodes: normTotal,
    storyType: normStoryType,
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
  const catId = String(fallbackOpts.categoryId || '').trim();
  const rawTotal = fallbackOpts.totalEpisodes || rawBible?.totalEpisodes || 1;
  const normTotal = catId
    ? normalizeEpisodeCountPreset(rawTotal, catId)
    : (VALID_EPISODE_COUNTS.includes(Number(rawTotal)) ? Number(rawTotal) : 1);
  const fallback = buildFallbackSeriesBible({
    ...fallbackOpts,
    categoryId: catId,
    totalEpisodes: normTotal,
    tropeArchetype: rawBible?.tropeArchetype || fallbackOpts.tropeArchetype || 'auto',
    storyType: rawBible?.storyType || fallbackOpts.storyType || 'auto',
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
      ? rawCast.slice(0, 4).map((c, idx) => ({
          slot:
            idx === 0
              ? 'REF_CHARACTER_01'
              : idx === 1
              ? 'REF_CHARACTER_02'
              : idx === 2 ? 'SUPPORTING_03' : 'SUPPORTING_04',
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
    storyType: normalizeMicrodramaStoryType(
      rawBible.storyType || fallbackOpts.storyType || fallback.storyType
    ),
    tropeArchetype: normalizeTropeArchetype(rawBible.tropeArchetype || fallback.tropeArchetype, catId),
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
  cliffhangerStyle = 'auto',
  culturalStylePreset = 'indonesia_modern',
  hasModelImg = false,
  hasCoStarImg = false,
  storyFormat = 'microdrama',
  episodeCountMode = 'manual',
  userBrief = '',
  creativeEntropy = '',
  history = [],
} = {}) {
  if (!isEpisodicCategorySupported(categoryId)) return '';
  const normalizedFormat = normalizeStoryFormat(storyFormat, categoryId);
  const resolvedCount = isPrimaryMicrodramaCategory(categoryId)
    ? resolveStoryEpisodeCount({ storyFormat: normalizedFormat, episodeCountMode, totalEpisodes, premise: userBrief, categoryId })
    : normalizeEpisodeCountPreset(totalEpisodes, categoryId);
  const normTotal = normalizeEpisodeCountPreset(resolvedCount, categoryId);
  const isMicrodrama = isPrimaryMicrodramaCategory(categoryId);
  if (normTotal <= 1 && !isMicrodrama) return '';

  const taxonomy = getCategoryNarrativeTaxonomy(categoryId);
  const normTrope = normalizeTropeArchetype(tropeArchetype, categoryId);
  const tropeEntry =
    taxonomy.tropes.find((t) => t.id === normTrope) ||
    taxonomy.tropes[0];
  const normClosing = normalizeCliffhangerStyle(cliffhangerStyle, categoryId);
  const cliffEntry =
    taxonomy.closings.find((c) => c.id === normClosing) ||
    taxonomy.closings[0];
  const culturalBlock = isMicrodrama
    ? buildMicrodramaCulturalStyleDirective({
        categoryId,
        culturalStylePreset,
        hasModelImg,
        hasCoStarImg,
        stage: 'ideas',
      })
    : '';

  const storyCreativityDirective = buildStoryCreativityDirective({ categoryId, storyFormat: normalizedFormat, totalEpisodes: normTotal, episodeCountMode, creativeEntropy, history, culture: culturalStylePreset === 'korean_drama_realistic' ? 'market_adaptive' : 'indonesia_hybrid' });
  const lines = [
    `=== ${isMicrodrama ? 'VIRAL MICRODRAMA' : `VIRAL EPISODIC STORYTELLING (${String(categoryId).toUpperCase()})`} & ${normTotal > 1 ? `${normTotal}-EPISODE MINI-SERIES` : 'HIGH-RETENTION VERTICAL DRAMA'} ARCHITECTURE (MANDATORY) ===`,
    storyCreativityDirective,
    `- CONFLICT ENGINE: ${tropeEntry.promptRuleEn}`,
    normClosing !== 'auto'
      ? `- MANDATORY USER-SELECTED ENDING / CLIFFHANGER STYLE (${cliffEntry.labelEn}): ${cliffEntry.promptRuleEn}`
      : null,
    '- RULE 1 (0-3s IN MEDIAS RES COLD OPEN): Every idea MUST open at peak tension or an immediate visual anomaly/confrontation within the first 3 seconds. NEVER start with waking up, slow walking entrances, weather intros, or polite "Halo semuanya" greetings!',
    isMicrodrama
      ? '- RULE 2 (GENRE-APPROPRIATE VISUAL ANCHOR): Give the story a memorable visual, sound, place, digital trace, recurring gesture, object or environmental clue only when it naturally serves the genre. Vary the anchor across ideas; NEVER force every story to use an envelope, document, phone or proof reveal.'
      : `- RULE 2 (CATEGORY-APPROPRIATE VISUAL ANCHOR): ${taxonomy.signaturePropRuleEn} Select a visual anchor that genuinely belongs to this concept; do not force a repeated prop formula.`,
    isMicrodrama
      ? '- RULE 3 (MICRODRAMA CAST & WORLD): Use 2–4 meaningful characters for a compact arc; choose only the locations needed by this premise. Keep faces, motives, socioeconomic details and continuity consistent without forcing every idea into a two-person confrontation.'
      : '- RULE 3 (MINI-SERIES CAST & WORLD): Use a stable core of up to 4 named recurring characters, expanding only through brief or non-recurring roles when needed. Add locations only when they change the stakes or reveal character. Lock continuity carefully; never inflate cast or locations without a story reason.',
    isMicrodrama
      ? '- RULE 3B (TITLE VARIATION): Write a clickable, emotionally specific Bahasa Indonesia title, but rotate title architecture: overheard dialogue, confession, dilemma, contradiction, countdown, unanswered question, vivid incident, irony, or curiosity gap. The "... tapi ternyata ..." construction is OPTIONAL and must not dominate the batch.'
      : null,
    isMicrodrama
      ? '- RULE 3C (FLEXIBLE STORYTELLING VOICE): Choose direct dialogue, voiceover, first-person confession, silent visual storytelling or a deliberate mix according to genre and emotional effect. Do not force every story into a two-person dialogue scene or ban a narrator when narration improves clarity.'
      : null,
    culturalBlock || null,
  ].filter(Boolean);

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
      `  • Plot backward from Episode ${normTotal}’s ultimate payoff so every earlier episode (Ep 1 .. Ep ${normTotal - 1}) ends on a sharp, unresolved cliffhanger${
        normClosing !== 'auto' ? ` executed in the user-selected style (${cliffEntry.labelEn})` : ''
      } where Episode K+1’s "hook0to3s" resumes literally 1 second after Episode K’s "endingCliffhanger" (ZERO recap!).`,
      `  • Include all supplied cast members, in order, up to four. For additional cast use SUPPORTING_03 and SUPPORTING_04.`,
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
  culturalStylePreset = 'indonesia_modern',
  storyFormat = 'microdrama',
  episodeCountMode = 'manual',
  seriesBible = null,
  previousEpisodeContext = null,
  hasModelImg = false,
  hasCoStarImg = false,
} = {}) {
  if (!isEpisodicCategorySupported(categoryId)) return '';
  const normConfig = normalizeEpisodicConfig(
    { episodeNumber, totalEpisodes, tropeArchetype, cliffhangerStyle, culturalStylePreset, storyFormat, episodeCountMode },
    categoryId
  );
  if (!normConfig.enabled) return '';
  const isMicrodrama = isPrimaryMicrodramaCategory(categoryId);
  const culturalBlock = isMicrodrama
    ? buildMicrodramaCulturalStyleDirective({
        categoryId,
        culturalStylePreset: normConfig.culturalStylePreset,
        hasModelImg,
        hasCoStarImg,
        stage: 'storyboard',
      })
    : '';

  const role = resolveEpisodeNarrativeRole(normConfig.episodeNumber, normConfig.totalEpisodes);
  const taxonomy = getCategoryNarrativeTaxonomy(categoryId);
  const tropeEntry =
    taxonomy.tropes.find((t) => t.id === normConfig.tropeArchetype) ||
    taxonomy.tropes[0];
  const cliffEntry =
    taxonomy.closings.find((c) => c.id === normConfig.cliffhangerStyle) ||
    taxonomy.closings[0];

  const normalizedBible =
    seriesBible && typeof seriesBible === 'object'
      ? normalizeSeriesBible(seriesBible, {
          categoryId,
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
    normConfig.storyFormat === 'mini_series'
      ? '- MINI-SERIES STORY GRAMMAR: give this episode a local objective and consequence, advance at least one character relationship or subplot, and reveal information that changes later choices. Avoid making every episode a simple accusation-proof-reveal loop.'
      : '- MICRODRAMA STORY GRAMMAR: prioritize one emotionally legible dramatic engine, character agency, clean escalation and a payoff proportional to the episode format; do not inflate a simple incident into filler.',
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
      ...lockedChars.slice(0, 4).map(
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
    culturalBlock || null,
    '--- VERTICAL MICRODRAMA CINEMATOGRAPHY, SPEAKER→LISTENER DIALOGUE & ANTI-WRONG-LIPSYNC RULES ---',
    '• SHOT-REVERSE-SHOT & PURPOSE-DRIVEN CAMERA: Let each scene’s emotional purpose determine its framing (slow cinematic push-in on realization, over-the-shoulder confrontation framing, tight emotional close-up on micro-expressions, medium two-shot showing body language, or rack focus to key prop—do NOT apply every camera move to every scene!). Unless First-Person POV or Vlog mode was explicitly requested, characters MUST look at their conversation partner or focal prop—NEVER stare blankly into the camera lens!',
    '• DIALOGUE ATTRIBUTION & 6–8s SCENE PACING: Every spoken dialogue field must use the parser-safe format `Character Name: "complete spoken sentence"` (e.g. `Alya: "Kamu bilang cincin ini hilang."`). The name is metadata, not spoken text. NEVER output only `Alya → Raka`, a speaker/listener label, or a bare name without an actual utterance. Keep each line concise (4–10 words when natural, but always complete and clear). CHAINED DIALOGUE: each line directly answers, challenges, questions, or reacts to the previous line (accusation → denial → evidence → confession/twist), carries one new fact, and repeats a key name/object when clarity needs it. No topic jumps or repeated information. Identify the listener in the scene action/reaction fields; do not encode the listener arrow inside the spoken line. Exclude third-person storyteller narration in character-dialogue mode.',
    '• ACTIVE SPEAKER LIP-SYNC vs SILENT LISTENER MICRO-REACTION (CRITICAL AI VIDEO GUARDRAIL): In every two-character scene (`englishAction` & `englishReaction`), state explicitly WHICH single character is actively speaking with realistic lip synchronization, and mandate that all other visible listener character(s) keep their lips closed/unmoving while responding through natural eye contact, blinking, pauses, and subtle facial/body reactions—NEVER let a listener mistakenly mouth the speaker’s line!',
    '• CHARACTER IDENTITY & STORY-ADAPTIVE WARDROBE BIBLE: Keep every character’s face, apparent age, hairstyle/hijab, skin tone, and proportions 100% unchanged. AI must design a specific outfit for EACH character that fits their role, job, personality, age, socioeconomic context, location, weather, and story time; use visibly distinct outfits for different characters. Lock the chosen garments, cut, colors, fabrics, shoes, and accessories across all scenes in the same continuous day/event. Change clothing only when the story clearly moves to a new day/event or requires a motivated costume change, then lock the new outfit consistently. If the user explicitly chose full face-and-outfit lock for an uploaded reference, preserve that outfit instead. In each scene, include ONLY characters who are actually visible in that frame.'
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
    lastScene.beats?.at(-1)?.state || outlineItem?.endingCliffhanger ||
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
    panel8EnglishAction: String(lastScene.beats?.at(-1)?.englishAction || lastScene?.englishAction || '').trim(),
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
    ? snapshot.characters.map((c) => ({
        name: c?.name || '',
        role: c?.role || '',
        appearance: c?.appearance || '',
        clothing: c?.clothing || '',
        voiceStyle: c?.voiceStyle || '',
        consistencyAnchors: Array.isArray(c?.consistencyAnchors) ? c.consistencyAnchors : [],
        englishAnchor: individualAnchor(c),
        ...(c?.age != null ? { age: c.age } : {}),
      }))
    : [];

  return {
    continuity: (snapshot.scenes||[]).flatMap(s=>s.beats?.length?s.beats:[s]).map(b=>({
      place:b.place||b.location?.description, time:b.time||b.location?.timeOfDay,
      action:b.action||b.summary, props:b.props, state:b.state||b.script?.state, reaction:b.reaction,
      visibleCharacters:b.visibleCharacters, turns:b.turns||b.dialogue
    })),
    lastState: String(snapshot.scenes?.at(-1)?.beats?.at(-1)?.state || snapshot.scenes?.at(-1)?.script?.state || '').slice(0,500),
    fromEpisodeNumber: Number(snapshot.episodeNumber) || 1,
    spokenTurns: (Array.isArray(snapshot.scenes) ? snapshot.scenes : [])
      .flatMap(s => s.beats?.length ? s.beats.flatMap(b=>b.turns.map(t=>({dialogueSpeaker:t.speaker,dialogue:t.line}))) : [s])
      .filter(scene => typeof scene?.dialogue === 'string' && scene.dialogue.trim())
      .slice(-8)
      .map(scene => ({
        speaker: String(scene.dialogueSpeaker || '').slice(0, 64),
        line: scene.dialogue.trim().slice(0, 360),
      })),
    episodeTitle: snapshot.episodeTitle || '',
    endingCliffhanger: snapshot.endingCliffhanger || snapshot.panel8Summary || '',
    panel8Summary: snapshot.panel8Summary || '',
    panel8EnglishAction: snapshot.panel8EnglishAction || '',
    lockedLocationName: snapshot.worldBible?.name || '',
    lockedEnglishEnvironment: snapshot.worldBible?.englishEnvironment || '',
    lockedCharacters,
  };
}

/**
 * Deterministically compiles Phase 3 Production-Ready Character Turnaround & Multi-Expression
 * Design Sheet Prompts (100% Pure English, 1 copyable prompt per important character — 0 Credits).
 * Ready for Midjourney, Flux, Gemini, ChatGPT Image, Kling Elements, or Veo 3.1 Ingredients.
 */
export function buildCharacterTurnaroundSheetPrompts({
  characters = [],
  categoryId = '',
  culturalStylePreset = 'indonesia_modern',
  visualStyleLabel = '',
  hasModelImg = false,
  hasCoStarImg = false,
  referenceLockMode = '',
  allCharacters = false,
  series = false,
} = {}) {
  const isMicrodrama = isPrimaryMicrodramaCategory(categoryId);
  const safeChars = Array.isArray(characters) ? (isMicrodrama || allCharacters ? characters : characters.slice(0, 4)) : [];
  const normCultural = normalizeMicrodramaCulturalStylePreset(culturalStylePreset, categoryId);
  const isKDrama = isMicrodrama && normCultural === 'korean_drama_realistic';
  const isStylizedMedium = /\b(?:stickman|2d|anime|cartoon|ink|graphic novel|halftone|paper cutout|felt|diorama|faceless|illustration|3d[\s_-]?animation|pixar|claymation|webtoon|manhwa|ghibli|watercolor|gouache|oil painting|charcoal|sketch|manga|pixel art|rotoscope|low.poly|vector|cel animation|stop.motion|collage|motion graphic|stylized|artistic|animation)\b/i.test(
    `${categoryId} ${visualStyleLabel}`
  );

  const items = safeChars.map((ch, idx) => {
    const name = String(ch?.name || `Character ${idx + 1}`).trim();
    const role = String(ch?.role || (idx === 0 ? 'Lead Protagonist' : 'Co-Star / Supporting')).trim();
    const referenceSlot = /^(?:IMAGE_A|IMAGE_COSTAR|REF_CHARACTER_0[1-4])$/.test(String(ch?.referenceSlot || '')) ? ch.referenceSlot : idx===0 && hasModelImg ? 'IMAGE_A' : idx===1 && hasCoStarImg ? 'IMAGE_COSTAR' : '';
    const hasPhotoLock = Boolean(referenceSlot);
    const mappedSlot = referenceSlot === 'IMAGE_A' ? 'REF_CHARACTER_01' : referenceSlot === 'IMAGE_COSTAR' ? 'REF_CHARACTER_02' : referenceSlot;
    const slotLabel = mappedSlot || (
      idx === 0
        ? 'REF_CHARACTER_01 (Pemeran Utama)'
        : idx === 1
        ? 'REF_CHARACTER_02 (Lawan Main / Antagonis)'
        : `REF_CHARACTER_${String(idx + 1).padStart(2,'0')} (Pendukung)`);

    const rawAnchor = String(ch?.englishAnchor || '')
      .replace(/^\[IMAGE_[^\]]+\]\s*/i, '')
      .split(/\s+AND\s+\[?IMAGE_COSTAR/i)[0]
      .trim();

    const identitySpec = isMicrodrama ? dramaIdentity(ch, idx) :
      [
        rawAnchor,
        name,
        ch?.age ? `approximate age ${ch.age}` : '',
        ch?.gender ? String(ch.gender) : '',
        ch?.appearance ? `Visual traits: ${ch.appearance}` : '',
        ch?.clothing ? `Canonical costume: ${ch.clothing}` : '',
        Array.isArray(ch?.consistencyAnchors) && ch.consistencyAnchors.length > 0
          ? `Signature accessories & anchors: ${ch.consistencyAnchors.join(', ')}`
          : '',
      ]
        .filter(Boolean)
        .join(', ');

    const nonHuman = ['animal','stickman','object','subject'].includes(ch?.subjectKind) || (!ch?.subjectKind && (categoryId === 'animal-pet' || categoryId === 'stickman')) || (!ch?.subjectKind && isMicrodrama) && /\b(robot|android|machine|animal|creature|hewan|makhluk|satwa|benda|automaton)\b/i.test([ch.role, ch.appearance, individualAnchor(ch)].join(' '));
    const mediumPrefix = isStylizedMedium
      ? `Consistent stylized character turnaround reference sheet (${visualStyleLabel || 'expressive animation style'})`
      : isKDrama
      ? 'Ultra-realistic human, photorealistic contemporary South Korean live-action drama actor, authentic Korean facial proportions and natural Korean skin texture (strictly no anime, no cartoon, no plastic CGI)'
      : 'Ultra-realistic human, photorealistic live-action cinema actor, natural human facial proportions and realistic skin texture (strictly no anime, no cartoon, no plastic CGI)';

    const adaptive = categoryId === 'time-travel' || referenceLockMode === 'face_only_adaptive' || (isMicrodrama && referenceLockMode !== 'face_and_outfit');
    const photoNote = hasPhotoLock
      ? nonHuman
        ? ` Attach ONLY the matching reference (${referenceSlot}); preserve visible species, silhouette, geometry, markings and colors, not human traits.`
        : ` [Attached Reference Photo Identity Lock: preserve 100% exact facial bone structure, eye shape, skin tone, and hair/hijab identity from ${referenceSlot} across every turnaround view and facial expression. ${adaptive ? 'Reference face only; use the canonical storyboard wardrobe, appropriate to its era and setting, not the photo outfit.' : 'Keep the canonical matching wardrobe.'}]`
      : '';
    const nonHumanRule = ch?.subjectKind === 'animal' || !ch?.subjectKind && categoryId === 'animal-pet'
      ? 'Preserve species, breed, coat pattern, muzzle, eyes, ears, tail, natural paws and limb count; show front, three-quarter, profile and rear views plus species-appropriate expressions and poses. Never convert to a human face, hands or anatomy; disregard generic human placeholders; no invented accessories.'
      : ch?.subjectKind === 'stickman' || !ch?.subjectKind && categoryId === 'stickman'
      ? 'Preserve simple stick-figure proportions, head shape, line weight, marks, palette and silhouette; front, three-quarter, side and back with consistent drawn expressions. No realistic human skin, anatomy, hair or fingers unless established canon.'
      : 'Show front, profile, three-quarter and rear views of ONLY the established subject. Preserve its exact silhouette, geometry, materials, palette, articulation and identifiers. If an object, show detail callouts, never facial expressions or human limbs; if a creature, retain its own anatomy. Do not invent missing features or extra actors.';

    const promptText = nonHuman
      ? ['Create ONE standalone subject/character reference sheet on a plain neutral background, no text labels or storyboard panels.', visualStyleLabel && 'Preserve selected medium: ' + visualStyleLabel, identitySpec, photoNote, nonHumanRule, series && 'Reuse this approved canon throughout all episodes; do not redesign returning subjects.'].filter(Boolean).join(' ')
      : [
      `${mediumPrefix}, full-body character turnaround sheet, front view, back view, left side view, right side view, walking pose, professional portrait, and 4 distinct facial expression callouts (happy facial expression, sad facial expression, angry facial expression, surprised facial expression).`,
      `Character Identity (${name}): ${identitySpec}.${photoNote}`,
      visualStyleLabel && 'Preserve the selected medium: ' + visualStyleLabel + '. Keep accessory placement, handedness, finger count and garment seams stable across views.',
      isStylizedMedium
        ? 'Retain the exact drawn anatomy, line weight, palette, silhouette and material in every pose. Use the selected medium on a plain background with no labels.'
        : 'Mandatory Turnaround Continuity: natural human anatomy, 100% consistent facial identity across all angles and expressions, consistent hairstyle and hair color, consistent skin tone, consistent height and body proportions, consistent canonical costume and accessories, personality expressed naturally through posture.',
      isStylizedMedium ? '' : 'Studio Presentation: clean solid white studio background, even professional studio key and rim lighting, neutral standing turnaround poses alongside expression portraits, highly detailed natural texture, realistic expressive eyes, 8K production-ready character design reference sheet, zero text watermarks.',
      series && 'Reuse this approved character canon throughout all episodes; do not redesign returning characters.',
      'Create ONE standalone reference sheet for this character only; no other actors, no storyboard panels, no floating text or watermarks.',
    ].filter(Boolean).join(' ');

    return {
      index: idx + 1,
      characterName: name,
      role,
      slotLabel,
      hasPhotoLock,
      promptText,
    };
  });

  const copyAllText = items
    .map(
      (it) =>
        `=== CHARACTER ${it.index} DESIGN SHEET — ${it.characterName.toUpperCase()} (${it.slotLabel}) ===\n${it.promptText}`
    )
    .join('\n\n');

  return { items, copyAllText };
}

/**
 * Deterministically compiles Phase 5 Individual Scene AI Video Prompts (~6–8s per clip, 0 Credits).
 * Repeats ONLY visible characters' full visual identities per scene, formats directed dialogue
 * attribution (`Speaker: "complete spoken sentence"`), and enforces Active Speaker Lip-Sync vs Silent Listener Reaction.
 */
export function buildIndividualSceneVideoPromptsBatch({
  scenes = [],
  characters = [],
  worldBible = null,
  aspectRatio = '9:16',
  totalSeconds = 60,
  categoryId = '',
  culturalStylePreset = 'indonesia_modern',
  visualStyleKeywords = 'cinematic photorealistic 35mm live-action drama',
  targetModel = 'universal-neutral',
  includeVoiceover = true,
} = {}) {
  const safeScenes = Array.isArray(scenes) ? scenes : [];
  const safeChars = Array.isArray(characters) ? characters : [];
  const sceneCount = Math.max(1, safeScenes.length || 8);
  const rawPerScene = Number(totalSeconds) > 0 ? Number(totalSeconds) / sceneCount : 7;
  // Clamp standalone multi-clip pacing hint into natural AI video generator clip range (6–8s when >=40s, or proportional)
  const clipDurationSeconds =
    Number(totalSeconds) >= 40
      ? Math.min(8, Math.max(6, Math.round(rawPerScene)))
      : Math.max(2, Number(rawPerScene.toFixed(1)));

  const isMicrodrama = isPrimaryMicrodramaCategory(categoryId);
  const normCultural = normalizeMicrodramaCulturalStylePreset(culturalStylePreset, categoryId);
  const isKDrama = isMicrodrama && normCultural === 'korean_drama_realistic';
  const isStylizedMedium = /\b(?:stickman|2d|anime|cartoon|ink|graphic novel|halftone|paper cutout|felt|diorama|faceless|illustration|3d[\s_-]?animation|pixar|claymation|webtoon|manhwa|ghibli)\b/i.test(
    `${categoryId} ${visualStyleKeywords}`
  );

  const envAnchor = String(
    worldBible?.englishEnvironment ||
      worldBible?.description ||
      (isKDrama
        ? 'Authentic contemporary South Korean interior/exterior location with cohesive architectural detail'
        : 'Grounded, realistic contemporary environment with consistent spatial continuity')
  ).trim();

  const charProfiles = safeChars.map((c, idx) => {
    const cleanName = String(c?.name || `Character ${idx + 1}`).trim();
    const singleAnchor = String(c?.englishAnchor || '')
      .split(/\s+AND\s+\[?IMAGE_COSTAR/i)[0]
      .replace(/^\[IMAGE_[^\]]+\]\s*/i, '')
      .trim();
    return {
      name: cleanName,
      anchor: isMicrodrama ? dramaIdentity(c, idx) :
        singleAnchor ||
        `${cleanName} (consistent facial structure, apparent age, hairstyle, skin tone, proportions, and canonical outfit matching approved Character Sheet)`,
    };
  });

  const items = safeScenes.map((sc, idx) => {
    const sceneNum = Number(sc?.sceneNumber) || idx + 1;
    const beatTitle = String(sc?.beatTitle || `Scene ${sceneNum}`).trim();
    const combinedSceneText = `${sc?.englishAction || ''} ${sc?.action || ''} ${sc?.summary || ''} ${sc?.characterActions || ''} ${sc?.dialogue || ''} ${sc?.voiceoverLine || ''}`;

    // Scene-Visible Character Filtering: include ONLY characters mentioned in this scene (fallback to primary lead, or both leads on two-shot)
    let matchedChars = charProfiles.filter((cp) => {
      if (!cp.name) return false;
      const escaped = cp.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(combinedSceneText);
    });
    if (matchedChars.length === 0) {
      const isTwoShot = /\b(?:two-?shot|over-the-shoulder|both|confront|facing each other|across)\b/i.test(
        `${sc?.camera?.shot || ''} ${sc?.camera?.angle || ''} ${sc?.camera?.framing || ''} ${sc?.englishAction || ''}`
      );
      matchedChars =
        isTwoShot && charProfiles.length >= 2
          ? charProfiles.slice(0, 2)
          : charProfiles.slice(0, 1);
    }

    const rawSpoken = includeVoiceover
      ? String(sc?.dialogue || sc?.voiceoverLine || '').trim()
      : '';

    // Parse Speaker → Listener attribution cleanly
    let speakerName = '';
    let listenerName = '';
    let cleanSpokenQuote = '';
    if (rawSpoken) {
      const arrowMatch = rawSpoken.match(/^([^:→]{1,32})\s*(?:→|->)\s*([^:]{1,32}):\s*(.+)$/);
      const colonMatch = rawSpoken.match(/^([^:]{1,32}):\s*(.+)$/);
      if (arrowMatch) {
        speakerName = arrowMatch[1].trim();
        listenerName = arrowMatch[2].trim();
        cleanSpokenQuote = arrowMatch[3].trim().replace(/^["“”']+|["“”']+$/g, '');
      } else if (colonMatch) {
        speakerName = colonMatch[1].trim();
        cleanSpokenQuote = colonMatch[2].trim().replace(/^["“”']+|["“”']+$/g, '');
      } else {
        speakerName = matchedChars[0]?.name || charProfiles[0]?.name || 'Lead Character';
        cleanSpokenQuote = rawSpoken.replace(/^["“”']+|["“”']+$/g, '');
      }

      if (!listenerName && matchedChars.length >= 2) {
        const other = matchedChars.find(
          (c) => c.name.toLowerCase() !== speakerName.toLowerCase()
        );
        if (other) listenerName = other.name;
      } else if (!listenerName && charProfiles.length >= 2) {
        const other = charProfiles.find(
          (c) => c.name.toLowerCase() !== speakerName.toLowerCase()
        );
        if (other) listenerName = other.name;
      }
    }

    // Ensure active speaker is always listed among visible characters unless explicitly off-screen phone call
    if (
      speakerName &&
      !matchedChars.some((c) => c.name.toLowerCase() === speakerName.toLowerCase())
    ) {
      const foundSpeaker = charProfiles.find(
        (c) => c.name.toLowerCase() === speakerName.toLowerCase()
      );
      if (foundSpeaker) matchedChars = [foundSpeaker, ...matchedChars];
    }

    const speakerAttribution = cleanSpokenQuote
      ? `${speakerName}${listenerName ? ` → ${listenerName}` : ''}: "${cleanSpokenQuote}"`
      : '';

    const shot = String(sc?.camera?.shot || 'Medium Close-Up').trim();
    const angle = String(sc?.camera?.angle || 'Eye-level').trim();
    const movement = String(sc?.camera?.movement || 'Slow cinematic push-in').trim();
    const framing = String(sc?.camera?.framing || 'Vertical 9:16 composition keeping key faces centered').trim();
    const lighting = String(
      sc?.lighting || 'Professional dramatic film lighting, soft HDR color grading, shallow depth of field'
    ).trim();
    const actionEn = String(
      sc?.englishAction || sc?.videoPrompt || 'Expressive dramatic character performance with subtle realistic micro-expressions'
    )
      .trim()
      .replace(/\.$/, '');
    const keyPropEn = sc?.keyObject ? ` Focal visual prop: ${String(sc.keyObject).trim()}.` : '';

    const realismHeader = isStylizedMedium
      ? `Stylized animated sequence (${visualStyleKeywords}), ${aspectRatio} aspect ratio, ~${clipDurationSeconds}s single-scene clip.`
      : isKDrama
      ? `Ultra-realistic live-action Korean drama footage shot on professional cinema cameras (35mm/50mm prime lens, shallow depth of field, Netflix-style K-drama color grading, 8K photorealistic detail, strictly no anime or CGI doll look), vertical ${aspectRatio} framing, ~${clipDurationSeconds} seconds screen time.`
      : `Ultra-realistic live-action cinema drama footage shot on professional 35mm/50mm prime lens (shallow depth of field, natural skin texture, detailed expressive eyes, 8K photorealistic film quality), ${aspectRatio} framing, ~${clipDurationSeconds} seconds screen time.`;

    const visibleCastBlock =
      matchedChars.length > 0
        ? `Visible Character Identity Lock (matches approved Character Design Sheets): ${matchedChars
            .map((c) => c.anchor)
            .join(' | ')}.`
        : '';

    const dialogueAndLipSyncBlock = cleanSpokenQuote
      ? [
          `Dialogue Delivery (${speakerName}${listenerName ? ` → ${listenerName}` : ''}): ${speakerName} speaks with realistic natural lip synchronization (~${clipDurationSeconds}s pacing): "${cleanSpokenQuote}".`,
          matchedChars.length >= 2 || listenerName
            ? `Active-Speaker Lip-Sync Guardrail: ONLY ${speakerName} moves their lips to deliver this line; ${listenerName || 'the listening character'} responds naturally through eye contact, blinking, subtle facial micro-expressions, and body language with closed/unmoving lips (never mistakenly mouthing ${speakerName}’s dialogue).`
            : 'Believable facial micro-expressions, natural blinking, and authentic eye-line.',
        ].join(' ')
      : 'Silent dramatic beat: zero spoken narration—convey tension purely through natural pauses, eye contact, subtle facial micro-expressions, breathing, and body language.';

    const restrictionsFooter = `Target Engine: ${targetModel}. Generate strictly ONE continuous scene (~${clipDurationSeconds}s) keeping costumes, apparent age, facial bone structure, and time-of-day 100% unchanged. Strictly NO voice-over narrator, NO subtitles, NO captions, and NO on-screen dialogue text overlays.`;

    const promptText = [
      realismHeader,
      isStylizedMedium ? '' : visualStyleKeywords,
      sc?.englishEquipment || '',
      sc?.script?.directionEn || '',
      motionCue(sc),
      sc?.fightState ? 'Start with ' + sc.fightState.start + '. End with ' + sc.fightState.end + '.' : '',
      'Keep silhouettes distinct, steps grounded and textures stable across frames. Follow visible handoffs and gaze shifts.',
      `Environment: ${envAnchor}.`,
      visibleCastBlock,
      `Camera & Optics: ${shot}, ${angle}, ${movement} (${framing}). Lighting: ${lighting}.`,
      `Action & Performance: ${actionEn}.${keyPropEn}`,
      dialogueAndLipSyncBlock,
      restrictionsFooter,
    ]
      .filter(Boolean)
      .join(' ');

    return {
      sceneNumber: sceneNum,
      headerLabel: `SCENE ${sceneNum} VIDEO PROMPT`,
      beatTitle,
      durationHintSeconds: clipDurationSeconds,
      visibleCharacters: matchedChars.map((c) => c.name),
      ...(speakerAttribution ? { speakerAttribution } : {}),
      promptText,
    };
  });

  const copyAllBatchText = items
    .map(
      (it) =>
        `${it.headerLabel}${it.speakerAttribution ? `\n[Dialogue: ${it.speakerAttribution}]` : ''}\n${it.promptText}`
    )
    .join('\n\n');

  return {
    clipDurationSeconds,
    items,
    copyAllBatchText,
  };
}

function ensureTerminalPunctuation(text = '') {
  const clean = String(text || '').trim().replace(/[,;:\-–—]+$/g, '').trim();
  if (!clean) return '';
  if (/[.!?]["'”’]?$/.test(clean)) return clean;
  return `${clean}.`;
}

/**
 * Deterministically builds automatic <= 8s continuous multi-clip segments (Hybrid Google Flow
 * Frames-to-Video + Ingredients consistency lock + non-slop sentence-boundary voiceover splitting)
 * for ANY category (including Affiliate & Storyboard Playbooks) whenever duration >= 25s
 * or Google Flow targets > 8s. Zero extra manual user parameters required.
 */
export function buildContinuousClipSegmentsPack({
  affiliateFormat,
  scenes = [],
  characters = [],
  worldBible = null,
  aspectRatio = '9:16',
  totalSeconds = 30,
  categoryId = '',
  culturalStylePreset = 'indonesia_modern',
  visualStyleKeywords = 'cinematic photorealistic 35mm live-action',
  targetModel = 'universal-neutral',
  includeVoiceover = true,
  dialogueMode = 'auto',
  hasModelImg = false,
  hasCoStarImg = false,
  hasProductImg = false,
  productBrandName = '',
  panelCount = 0,
} = {}) {
  const formatDirection = affiliateDirection(categoryId, affiliateFormat);
  const mirrorView = formatDirection && affiliateFormat === 'mirror';
  const segSpec = computeAutoClipSegmentationSpec(totalSeconds, targetModel);
  const safeScenes = Array.isArray(scenes) && scenes.length > 0 ? scenes : [];
  const totalPanels = Math.max(1, panelCount || safeScenes.length || 8);
  const segCount = segSpec.segmentCount;
  const isAffiliateOrCommercial = isCommercialCategory(categoryId);
  const isMicrodrama = isPrimaryMicrodramaCategory(categoryId);
  // Microdrama is ALWAYS character-to-character dialogue (no narrator), even if an older
  // saved project still carries dialogueMode 'auto' or 'none'.
  const effectiveDialogueMode = isMicrodrama ? 'character_dialogue' : dialogueMode;
  const isCharDialogue = Boolean(includeVoiceover && effectiveDialogueMode === 'character_dialogue');
  const normCultural = normalizeMicrodramaCulturalStylePreset(culturalStylePreset, categoryId);
  const isKDrama = isPrimaryMicrodramaCategory(categoryId) && normCultural === 'korean_drama_realistic';

  const safeChars = Array.isArray(characters) ? characters : [];
  const charProfiles = safeChars.map((c, idx) => {
    const cleanName = String(c?.name || `Subject ${idx + 1}`).trim();
    const singleAnchor = String(c?.englishAnchor || '')
      .replace(/^\[IMAGE_[^\]]+\]\s*/i, '')
      .trim();
    return {
      name: cleanName,
      anchor: isMicrodrama ? dramaIdentity(c, idx) :
        singleAnchor ||
        `${cleanName} (100% locked facial bone structure, hair, skin tone, and exact wardrobe continuity across all cuts)`,
    };
  });

  const envAnchor = String(
    worldBible?.englishEnvironment ||
      worldBible?.description ||
      (mirrorView ? 'Sunlit room with one wall mirror'
        : isAffiliateOrCommercial
        ? 'Clean bright interior studio / warm sunlit backdrop with zero background mirrors or visual clutter'
        : isKDrama
        ? 'Cohesive contemporary cinematic interior/exterior environment with consistent lighting temperature'
        : 'Cohesive realistic environment with identical time-of-day, lighting direction, and spatial continuity')
  )
    .trim()
    .replace(/\.$/, '');

  const scriptedDrama = isMicrodrama && safeScenes.some(scene => scene?.beats?.length);
  const spokenLines = [];
  // Partition panels uniquely across segments for VO (zero duplicate spoken lines across cuts!)
  const bucketedPanelIndices = groupShots(totalPanels, segCount);

  const segmentItems = Array.from({ length: segCount }, (_, segIdx) => {
    const segNum = segIdx + 1;
    const segSec = segSpec.segmentSeconds[segIdx] || 7.5;
    const timeSlot = segSpec.slots[segIdx] || '0.0s-7.5s';

    const ownedPanels = bucketedPanelIndices[segIdx];
    const startIdx =
      ownedPanels.length > 0
        ? ownedPanels[0]
        : Math.min(totalPanels - 1, Math.floor((segIdx * totalPanels) / segCount));
    const endIdx =
      ownedPanels.length > 0
        ? ownedPanels[ownedPanels.length - 1]
        : startIdx;

    const startPanelNumber = startIdx + 1;
    const endPanelNumber =
      isAffiliateOrCommercial || endIdx > startIdx
        ? endIdx + 1
        : segIdx < segCount - 1
        ? Math.min(totalPanels, startPanelNumber + 1)
        : startPanelNumber;

    const bridgeFromPrevLastFrame = segIdx > 0 && (isAffiliateOrCommercial || ownedPanels.length === 0);
    const coveredPanels = Array.from(
      { length: Math.max(1, endPanelNumber - startPanelNumber + 1) },
      (__, offset) => startPanelNumber + offset
    );

    const startScene = safeScenes[startIdx] || safeScenes[0] || {};
    const endScene = safeScenes[Math.min(safeScenes.length - 1, endPanelNumber - 1)] || startScene;
    const panelScenesForSeg =
      ownedPanels.length > 0
        ? ownedPanels.map((idx) => safeScenes[idx]).filter(Boolean)
        : [];

    // Extract & combine complete natural Indonesian VO lines without AI slop or mid-sentence rupture
    let voiceoverText = '';
    let voiceTag = '';
    let speakerAttribution = '';
    const beats = scriptedDrama ? panelScenesForSeg.flatMap(moments) : [];
    if (scriptedDrama && includeVoiceover) {
      const turns = beats.flatMap(beat => beat.turns || []).filter(turn => turn?.line?.trim());
      spokenLines.push(...turns.map(turn => turn.line));
      voiceoverText = turns.map(turn => [turn.speaker, turn.line].filter(Boolean).join(': ')).join('\n');
      speakerAttribution = voiceoverText;
    } else if (includeVoiceover && panelScenesForSeg.length > 0) {
      // Microdrama dialogue is already budgeted by the Short Drama Studio rules (whole episode)
      // and compiled line-for-line in the storyboard. NEVER trim a character utterance to the
      // generic ~13-word clip ceiling here: that made the 1-file TTS script shorter than the
      // dialogue in the final storyboard panels.
      const segMaxWords = isMicrodrama
        ? Number.MAX_SAFE_INTEGER
        : isAffiliateOrCommercial
        ? Math.max(1, Math.floor((segSec - 0.75) * 1.85))
        : Math.max(5, Math.min(18, Math.round((segSec - 0.75) * 1.9)));
      const collectedParts = [];
      let firstTag = '';
      for (const sc of panelScenesForSeg) {
        const rawLine = String(
          isMicrodrama
            ? sc?.dialogue || ''
            : sc?.dialogue || sc?.voiceoverLine || sc?.narration || ''
        ).trim();
        if (!rawLine) continue;
        const { voiceTag: extractedTag } = extractLeadingVoiceTag(rawLine);
        if (!firstTag && (sc?.voiceTag || extractedTag)) {
          firstTag = sc?.voiceTag || extractedTag;
        }
        const cleanedLine = sanitizeVoiceoverLine(rawLine, segMaxWords, {
          commercial: isAffiliateOrCommercial,
          preserveSpeakerPrefix: isCharDialogue,
        });
        if (!cleanedLine) continue;
        const spokenBody = isCharDialogue ? cleanedLine : stripSpeakerPrefix(cleanedLine);
        const polished = isMicrodrama ? spokenBody : polishNaturalIndonesianVo(spokenBody);
        if (polished) collectedParts.push(ensureTerminalPunctuation(polished));
      }

      if (collectedParts.length > 0) {
        // Fit complete sentences inside segment's natural speech ceiling without cutting mid-thought.
        // On the final segment, preserve the closing CTA / cliffhanger sentence if all beats together exceed budget.
        let chosen =
          segNum === segCount && collectedParts.length >= 2
            ? collectedParts[collectedParts.length - 1]
            : collectedParts[0];
        if (segNum === segCount && collectedParts.length >= 2) {
          for (let k = collectedParts.length - 2; k >= 0; k--) {
            const candidate = `${collectedParts[k]} ${chosen}`.trim();
            if ((isAffiliateOrCommercial ? speechCost(candidate) : candidate.split(/\s+/).filter(Boolean).length) <= segMaxWords) {
              chosen = candidate;
            } else {
              break;
            }
          }
        } else {
          for (let k = 1; k < collectedParts.length; k++) {
            const candidate = `${chosen} ${collectedParts[k]}`.trim();
            if ((isAffiliateOrCommercial ? speechCost(candidate) : candidate.split(/\s+/).filter(Boolean).length) <= segMaxWords) {
              chosen = candidate;
            } else {
              break;
            }
          }
        }
        voiceoverText = ensureTerminalPunctuation(
          sanitizeVoiceoverLine(chosen, segMaxWords, { preserveSpeakerPrefix: isCharDialogue, commercial: isAffiliateOrCommercial })
        );
        voiceTag = firstTag;
        if (isCharDialogue && voiceoverText.includes(':')) {
          speakerAttribution = voiceoverText;
        }
      }
    }

    const spokenOnlyWords = isAffiliateOrCommercial
      ? speechCost(stripSpeakerPrefix(voiceoverText))
      : stripSpeakerPrefix(voiceoverText).split(/\s+/).filter(Boolean).length;
    const estimatedSpeechSeconds = scriptedDrama && includeVoiceover
      ? Number(beats.flatMap(b => b.turns).reduce((n, t) => n + shotCost(t), 0).toFixed(2))
      : spokenOnlyWords > 0
        ? Number(Math.min(segSec - 0.5, Math.max(1.2, spokenOnlyWords / 1.85)).toFixed(1))
        : 0;
    const breathingBufferSeconds = Number(
      Math.max(scriptedDrama ? 0 : 0.6, segSec - estimatedSpeechSeconds).toFixed(1)
    );

    const startAction = String(
      startScene?.englishAction || startScene?.videoPrompt || 'Natural opening action matching frame composition'
    )
      .trim()
      .replace(/\.$/, '');
    const endAction = String(
      scriptedDrama
        ? beats.at(-1)?.englishAction || beats.at(-1)?.action || 'Maintain the current pose'
        : endScene?.englishAction || endScene?.videoPrompt || startAction
    )
      .trim()
      .replace(/\.$/, '');
    const shot = String(startScene?.camera?.shot || 'Medium Shot').trim();
    const angle = String(startScene?.camera?.angle || 'Eye-level').trim();
    const movement = String(startScene?.camera?.movement || 'Smooth controlled camera motion').trim();
    const lighting = String(
      startScene?.lighting || 'Soft balanced directional lighting matching global key color temperature'
    ).trim();

    const refIngredients = [
      hasModelImg ? 'IMAGE_A (Primary Model Face & Identity)' : '',
      hasCoStarImg ? 'CHARACTER_2 (Co-Star Identity)' : '',
      hasProductImg ? `IMAGE_B (${productBrandName || 'Hero Product'} Packaging/Garment)` : '',
    ].filter(Boolean);

    const delivery = classifyPanelVoiceoverDelivery({
      shot,
      angle,
      actionText: `${startAction} ${endAction}`,
    });
    const deliveryPhrase = voiceTag ? voiceTagToVideoDeliveryPhrase(voiceTag) : '';

    const actionFor = (index) => {
      const scene = safeScenes[index];
      return String(scene?.englishAction || scene?.action || scene?.characterActions || scene?.videoPrompt || scene?.beatTitle || 'Continue the current movement').trim();
    };
    const sequence = ownedPanels.map((idx) => `Shot ${idx + 1}: ${actionFor(idx)}`).join(' → ');
    const previousIndex = ownedPanels.length ? startIdx - 1 : startIdx;
    const continuityIn =
      segNum === 1
        ? `Opening Beat: Anchor cleanly from Panel ${startPanelNumber} still frame framing, posture, lighting, and palette.`
        : isAffiliateOrCommercial
        ? `Continue from the exact last clean frame of clip ${segIdx}. Prior action already completed: ${actionFor(previousIndex)}. Preserve the resulting grip, orientation and component locations. Do not repeat that action.`
        : bridgeFromPrevLastFrame
        ? `Seamless Clip Bridge In: Continue directly from the exact final frame of Segmen ${segNum - 1} (or Extend Scene in Google Flow), preserving 100% identical posture velocity, wardrobe folds, light direction, and background props.`
        : `Seamless Cut Bridge In: Match exact lighting temperature, wardrobe/product colors, and eye-line from Segmen ${segNum - 1}, starting smoothly on Panel ${startPanelNumber} composition.`;

    const hold = isAffiliateOrCommercial ? Math.min(0.8, breathingBufferSeconds) : breathingBufferSeconds;
    const continuityOut =
      isAffiliateOrCommercial
        ? `Hold the resulting state for ${hold.toFixed(1)}s with natural motion. ${segNum < segCount ? 'Leave a clean frame for the next clip.' : 'Keep the final product clearly visible.'}`
      : segNum < segCount
        ? `Bridge Out Hold: Progress naturally toward Panel ${endPanelNumber} target pose (${endAction}) and settle smoothly for ${breathingBufferSeconds.toFixed(1)}s before the cut so Segmen ${segNum + 1} connects with zero jump glitch.`
        : `Final Closing Hold: Settle smoothly onto Panel ${endPanelNumber} hero composition (${endAction}) with a clean >= ${breathingBufferSeconds.toFixed(1)}s visual hold.`;

    const audioPromptBlock = scriptedDrama && voiceoverText
      ? `Only the visible named speaker articulates. Speak each line once in order. Keep speaker labels, delivery and gestures silent. No narration. Duck music by 8 dB during dialogue.\n${voiceoverText}\n`
      : voiceoverText
      ? `${
          delivery.faceVisible
            ? `Synchronized Spoken ${isCharDialogue ? 'Dialogue' : 'Voiceover'}${deliveryPhrase ? ` (${deliveryPhrase})` : ''}`
            : `Off-Camera Voiceover${deliveryPhrase ? ` (${deliveryPhrase})` : ''} (mouth natural/unmoving)`
        } in ${isCharDialogue ? "the character's spoken dialogue language" : 'natural Indonesian'} (~130 WPM, -14 LUFS vocal clarity, SFX ducked -8 dB): "${voiceoverText}". Finish every syllable cleanly with >= ${breathingBufferSeconds.toFixed(1)}s breathing settle before ${segSec}s end so speech NEVER cuts off.`
      : `Pure Visual & Tactile Foley Audio (~${segSec}s): crisp ambient room/environment SFX and kinetic motion foley only (zero spoken voiceover or narrator).`;

    const modelHeader = isAffiliateOrCommercial
      ? `${segSpec.isGoogleFlow ? 'Google Flow (Veo 3.1)' : targetModel} clip ${segNum}/${segCount}, ${segSec}s, ${aspectRatio}. Start with ${bridgeFromPrevLastFrame ? 'the previous final frame or Extend' : 'one clean full-screen still of shot 1'}. Never feed or animate the storyboard sheet. ${refIngredients.join(', ')}`
      : segSpec.isGoogleFlow
      ? `Google Flow (Veo 3.1) Continuous Segment ${segNum}/${segCount} (${timeSlot} · ~${segSec}s clip, 4K optical capture, ${aspectRatio}). Hybrid Workflow: Frames-to-Video (${
          startPanelNumber !== endPanelNumber
            ? `Start Frame = Panel ${startPanelNumber}, End Frame = Panel ${endPanelNumber}`
            : `Start Frame = Panel ${startPanelNumber}`
        })${refIngredients.length > 0 ? ` + Ingredients Lock (${refIngredients.join(', ')})` : ''}.`
      : `Continuous Multi-Clip Segment ${segNum}/${segCount} (${timeSlot} · ~${segSec}s clip, Target: ${targetModel}, ${aspectRatio}). Visual Frame Reference: ${
          startPanelNumber !== endPanelNumber
            ? `Panel ${startPanelNumber} → Panel ${endPanelNumber}`
            : `Panel ${startPanelNumber}`
        }${refIngredients.length > 0 ? ` + Reference Lock (${refIngredients.join(', ')})` : ''}.`;

    const consistencyBlock =
      charProfiles.length > 0
        ? `Strict Identity & Style Lock (${visualStyleKeywords}): ${charProfiles
            .map((c) => c.anchor)
            .join(' | ')}. Environment: ${envAnchor}.`
        : `Strict Visual & Style Lock (${visualStyleKeywords}): ${envAnchor}.`;

    const dramaAction = beats.map(beat => [
      visualAction(beat), shotDirection(beat, true), beat.englishSfx || beat.sfx,
      ...beat.turns.map(turn => [turn.speaker, turn.delivery, turn.gesture].filter(Boolean).join(' — ')),
    ].filter(Boolean).join(' ')).join(' ');
    const promptText = [
      modelHeader,
      consistencyBlock,
      continuityIn,
      isAffiliateOrCommercial ? PRODUCT_CONTINUITY : '',
      scriptedDrama
        ? dramaAction || 'Continue the previous movement without repeating the dialogue.'
        : isAffiliateOrCommercial
        ? `Camera: ${shot}, ${angle}, ${movement}. Lighting: ${lighting}. Perform in order, showing every physical handoff: ${sequence || 'Continue natural motion in the same state without restarting the action.'}`
        : `Camera & Action: ${shot}, ${angle}, ${movement}. Lighting: ${lighting}. Action sequence: ${startAction}${
        endPanelNumber !== startPanelNumber ? `, progressing cleanly into ${endAction}` : ''
      }.`,
      scriptedDrama ? DRAMA_TEXT_RULE : continuityOut,
      audioPromptBlock,
      !scriptedDrama && isMicrodrama && safeScenes.slice(startPanelNumber-1,endPanelNumber).map(s => s.script?.directionEn).filter(Boolean).join(' '),
      formatDirection,
      isAffiliateOrCommercial && !mirrorView
        ? 'STRICT GUARDRAILS: Zero background mirrors (no mirror-selfie clones), zero collage grid borders, zero corner numbers, zero on-screen text overlays or captions.'
        : 'STRICT GUARDRAILS: Zero morphing drift, zero collage grid borders, zero corner numbers, zero baked subtitles or watermark.',
    ]
      .filter(Boolean)
      .join(' ');

    const flowUploadGuideId = isAffiliateOrCommercial
      ? bridgeFromPrevLastFrame
        ? `Lanjutkan klip ${segIdx} dengan Extend atau gunakan frame terakhir yang bersih sebagai Start Frame. Jangan unggah grid atau ulangi aksi sebelumnya.`
        : 'Gunakan potongan Panel 1 yang bersih sebagai Start Frame. Jangan unggah grid storyboard.'
      : bridgeFromPrevLastFrame
      ? `Di Google Flow: pilih Extend dari Klip ${segNum - 1} atau unggah Frame Panel ${startPanelNumber}${
          refIngredients.length > 0 ? ' + Foto Referensi' : ''
        } (~${segSec} detik).`
      : startPanelNumber !== endPanelNumber
      ? `Di Google Flow: unggah Panel ${startPanelNumber} (Start Frame) → Panel ${endPanelNumber} (End Frame)${
          refIngredients.length > 0 ? ' · atau tambah Foto Referensi di Ingredients' : ''
        } (set 8d).`
      : `Di Google Flow: unggah Panel ${startPanelNumber} sebagai Start Frame${
          refIngredients.length > 0 ? ' + Foto Referensi Utama' : ''
        } (set 8d).`;

    const beatTitle = String(startScene?.beatTitle || `Segmen ${segNum}`).trim();

    return {
      segmentNumber: segNum,
      headerLabel: `SEGMEN ${segNum} · ${timeSlot}`,
      beatTitle,
      timeSlot,
      durationSeconds: segSec,
      startPanelNumber,
      endPanelNumber,
      coveredPanels,
      bridgeFromPrevLastFrame,
      flowUploadGuideId,
      voiceoverText,
      voiceTag,
      ...(speakerAttribution ? { speakerAttribution } : {}),
      estimatedSpeechSeconds,
      breathingBufferSeconds,
      promptText,
    };
  });

  const spokenSegments = segmentItems.filter((it) => Boolean(it.voiceoverText));
  const fullContinuousVoiceoverScript = scriptedDrama ? spokenLines.join(' ') :
    spokenSegments.length > 0
      ? spokenSegments
          .map((it) => {
            const withPunctuation = ensureTerminalPunctuation(it.voiceoverText);
            // Single-file TTS must read ONLY the spoken words — never the speaker label.
            return isCharDialogue ? stripSpeakerPrefix(withPunctuation) : withPunctuation;
          })
          .join(' ')
      : '';
  const fullTimedVoiceoverScript =
    spokenSegments.length > 0
      ? spokenSegments
          .map((it) => `[Segmen ${it.segmentNumber} · ${it.timeSlot}] ${it.voiceoverText}`)
          .join('\n')
      : '';

  const copyAllSegmentsPromptText = segmentItems
    .map(
      (it) =>
        `=== ${it.headerLabel} (${it.flowUploadGuideId}) ===${
          !scriptedDrama && it.voiceoverText ? `\n[Voiceover: "${it.voiceoverText}"]` : ''
        }\n${it.promptText}`
    )
    .join('\n\n');

  return {
    totalSeconds: segSpec.totalSeconds,
    segmentCount: segSpec.segmentCount,
    avgClipSeconds: segSpec.avgClipSeconds,
    shouldSegment: segSpec.shouldSegment,
    isGoogleFlow: segSpec.isGoogleFlow,
    items: segmentItems,
    fullContinuousVoiceoverScript,
    fullTimedVoiceoverScript,
    copyAllSegmentsPromptText,
  };
}
