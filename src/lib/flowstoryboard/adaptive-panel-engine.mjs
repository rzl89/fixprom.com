import { dramaGrid } from './drama-grid.mjs';
import { isCommercialCategory } from './commercial-continuity.mjs';
import { resolveStickmanRecommendedPanels } from './stickman-profile-registry.mjs';
import { witnessShot } from './time-travel-witness.mjs';
/**
 * Fixprom — Adaptive Storyboard Format & Panel Engine
 *
 * Solves the creative & technical mismatch of forcing all 24 categories into 8/9 panels by
 * supporting 5 adaptive visual formats tailored to short-form platforms & modern AI video generators:
 *   - 1 Panel (1x1 Full Canvas)     : 1-Shot Continuous Take / Seamless Ambient Loop
 *   - 2 Panels (1x2 / 2x1 Keyframes): Start-Frame -> End-Frame Keyframe Morphing / Split Contrast
 *   - 4 Panels (2x2 Quad Grid)      : Quick Beats / Punchline Comic Strip / Fast 15s UGC
 *   - 6 Panels (2x3 Compact Grid)   : Compact Step-by-Step Tutorial / Mid-Length Review
 *   - 8 / 9 Panels (2x4 / 3x3 Grid) : Full Cinematic Narrative Playbook (8) & Commercial Master (9)
 */

import { parseDurationSeconds } from './video-duration.mjs';
import { normalizeCategoryId } from './category-aliases.mjs';

export const SUPPORTED_PANEL_COUNTS = Object.freeze([1, 2, 4, 6, 8, 9]);

/**
 * First & Last Frame interpolation engines (Kling / Runway / Luma / Veo / Wan) generate a single
 * keyframe-to-keyframe clip of roughly 5–10 seconds per run, so 2-Keyframe mode is capped at 10s.
 */
export const KEYFRAME_MORPH_MAX_SECONDS = 10;

export const ADAPTIVE_PANEL_MODE_OPTIONS = Object.freeze([
  {
    id: 'auto',
    shortLabelId: 'Otomatis AI',
    shortLabelEn: 'Smart Auto',
    descriptionId: 'Otomatis memilih jumlah panel terbaik sesuai kategori & durasi video',
    descriptionEn: 'Automatically picks the optimal panel format for the active category & duration',
  },
  {
    id: '1',
    panelCount: 1,
    shortLabelId: '1 Shot / Loop',
    shortLabelEn: '1-Shot / Loop',
    descriptionId: '1 Gambar Master Utuh (1×1) + Gerak Kontinu / Seamless Loop',
    descriptionEn: '1 Full-Canvas Master Frame (1×1) + Continuous Take / Seamless Loop',
  },
  {
    id: '2',
    panelCount: 2,
    shortLabelId: '2 Keyframe',
    shortLabelEn: '2 Keyframes',
    descriptionId: 'Start-Frame → End-Frame (Before/After Morphing — maksimal 10 detik)',
    descriptionEn: 'Start-Frame → End-Frame Keyframe Pair (Morphing — max 10 seconds)',
  },
  {
    id: '4',
    panelCount: 4,
    shortLabelId: '4 Panel (2×2)',
    shortLabelEn: '4 Panels (2×2)',
    descriptionId: '4 Beat Cepat & Tajam (Meme, Quick Hack, Montage, Fast UGC <=15d)',
    descriptionEn: '4 Crisp High-Impact Beats (Meme, Quick Hack, Montage, Fast UGC <=15s)',
  },
  {
    id: '6',
    panelCount: 6,
    shortLabelId: '6 Panel (2×3)',
    shortLabelEn: '6 Panels (2×3)',
    descriptionId: '6 Langkah Proporsional (Tutorial Ringkas & Review Menengah)',
    descriptionEn: '6 Balanced Steps (Compact Tutorial & Mid-Length Review)',
  },
  {
    id: 'full',
    shortLabelId: '8/9 Panel Penuh',
    shortLabelEn: 'Full 8/9 Panels',
    descriptionId: 'Storyboard Sinematik Lengkap (8 Panel 2×4 / 9 Panel Iklan 3×3)',
    descriptionEn: 'Complete Cinematic Storyboard (8-Panel 2×4 / 9-Panel Commercial 3×3)',
  },
]);

const COMPACT_4_STEP_HOWTO_IDS = new Set([
  'howto-science',
]);

const COMPACT_6_STEP_HOWTO_IDS = new Set([
  'howto-cooking',
  'howto-diy',
  'howto-survival',
  'howto-gardening',
  'satisfying-restoration',
]);

/**
 * Normalizes any numeric panel count input into a supported Fixprom panel count (`1 | 2 | 4 | 6 | 8 | 9`).
 */
export function normalizeSupportedPanelCount(rawCount, isAdOrAffiliate = false) {
  const num = Number(rawCount);
  if (Number.isFinite(num) && SUPPORTED_PANEL_COUNTS.includes(Math.round(num))) {
    return Math.round(num);
  }
  return isAdOrAffiliate ? 9 : 8;
}

/**
 * Normalizes a UI panel mode selector value (`'auto' | '1' | '2' | '4' | '6' | 'full'`).
 */
export function normalizeAdaptivePanelMode(rawMode) {
  const str = String(rawMode || 'auto').trim().toLowerCase();
  if (str === '1' || str === '2' || str === '4' || str === '6' || str === 'full') {
    return str;
  }
  if (str === '8' || str === '9') {
    return 'full';
  }
  return 'auto';
}

/**
 * Computes the Smart Auto-Default recommended panel count & explanation for any of the 24 categories
 * combined with active subcategory, video duration, commercial mode, and episodic series settings.
 */
export function resolveRecommendedPanelCount({
  categoryId = '',
  subcategoryId = '',
  duration = '15s',
  isAdOrAffiliate = false,
  totalEpisodes = 1,
} = {}) {
  const cat = normalizeCategoryId(String(categoryId || '').trim().toLowerCase());
  const sub = String(subcategoryId || '').trim().toLowerCase();
  const sec = parseDurationSeconds(duration, isAdOrAffiliate ? 10 : 15);
  const epCount = Math.max(1, Number(totalEpisodes) || 1);

  if (cat === 'time-travel') return {
    panelCount: 9,
    reasonId: 'Sembilan panel memperlihatkan tanda awal, reaksi host, puncak peristiwa dan akibatnya.',
    reasonEn: 'Nine panels follow a witness from first warning through the event and its aftermath.',
  };

  // Multi-episode series (Microdrama / Mini-Seri 3, 5, 8 Ep) rely on the 8-beat dramatic cliffhanger arc
  if (epCount > 1 && !isAdOrAffiliate) {
    return {
      panelCount: 8,
      reasonId: `Mini-Seri ${epCount} Episode membutuhkan 8 beat dramatik utuh dari Cold Open hingga Cliffhanger.`,
      reasonEn: `${epCount}-Episode Mini-Series uses the full 8-beat dramatic cliffhanger arc.`,
    };
  }

  // 1. Scenic Visuals & Aesthetic Mood (Lofi, Rainy Window, Nature Ambient)
  if (cat === 'scenic-aesthetic') {
    if (sec <= 16) {
      return {
        panelCount: 1,
        reasonId: 'Visual Scenic <=15 detik paling imersif sebagai 1 Master Shot Seamless Loop tanpa potongan cepat.',
        reasonEn: 'Scenic visuals <=15s work best as 1 Seamless Ambient Loop Master Shot without jarring cuts.',
      };
    }
    return {
      panelCount: 4,
      reasonId: 'Visual Scenic durasi menengah/panjang tampil tenang & sinematik dalam 4-Panel Slow Montage (2×2) bebas pengulangan.',
      reasonEn: 'Scenic journeys >15s flow naturally as a 4-Panel Slow Cinematic Montage (2×2) without repetitive frames.',
    };
  }

  // 2. AI Transformation & Before-After (strictly 4/6-panel evolution — no 2-Keyframe)
  if (cat === 'ai-transformation') {
    if (sec <= 35) {
      return {
        panelCount: 4,
        reasonId: 'Transformasi & Before-After tampil tajam dalam 4-Panel Evolution Grid (2×2) dengan sudut kamera terkunci.',
        reasonEn: 'AI transformations stay crisp across 4 distinct evolution stages (2×2) with locked camera framing.',
      };
    }
    return {
      panelCount: 6,
      reasonId: 'Evolusi bertahap >35 detik jauh lebih bersih dalam 6 tahap terukur (2×3) dengan sudut kamera terkunci.',
      reasonEn: 'Extended AI transformations >35s stay crisp across 6 distinct stages (2×3) with locked framing.',
    };
  }

  // 3. Comedy, Memes & Reactions (strictly 4/6-panel — no 2-Keyframe)
  if (cat === 'comedy-meme') {
    if (sec <= 35) {
      return {
        panelCount: 4,
        reasonId: 'Timing komedi & meme jauh lebih tajam dalam 4-Panel Comic Strip (Setup → Eskalasi → Twist → Punchline) tanpa filler.',
        reasonEn: 'Comedic timing hits harder in a 4-Panel Punchline Strip without filler beats.',
      };
    }
    return {
      panelCount: 6,
      reasonId: 'Sketsa komedi berdurasi panjang ideal menggunakan 6-Panel Sitcom Beats (2×3).',
      reasonEn: 'Longer comedy sketches flow cleanly in 6 Sitcom Beats (2×3).',
    };
  }

  // 3B. Stickman Animation (4-6 panels for simple 10-15s stories, 6-8 for richer/longer arcs)
  if (cat === 'stickman') {
    return resolveStickmanRecommendedPanels(sub, sec);
  }

  // 4. Productivity Workflows
  if (cat === 'howto-productivity') {
    if (sec <= 35) {
      return {
        panelCount: 4,
        reasonId: 'Trik praktis 1 solusi tampil jauh lebih jelas dalam 4 langkah padat (Masalah → Trik → Eksekusi → Hasil Rapi).',
        reasonEn: 'Single-trick hacks & workflows are clearest in 4 crisp steps without redundant padding.',
      };
    }
    return {
      panelCount: 6,
      reasonId: 'Alur kerja produktivitas berdurasi panjang proporsional dalam 6 langkah terstruktur (2×3).',
      reasonEn: 'Extended workflows fit cleanly into 6 structured steps (2×3).',
    };
  }

  // 5. Affiliate & TikTok/Shopee Reviews (Short-Form Fast UGC vs Full Commercial — no 2-Keyframe)
  if (cat === 'affiliate-marketing') {
    if (sec <= 16) {
      return {
        panelCount: 4,
        reasonId: 'Video Affiliate <=15 detik jauh lebih tajam dalam 4-Panel Fast UGC (Masalah → Produk → Demo Bukti → CTA) dibanding 9 panel.',
        reasonEn: 'Affiliate reviews <=15s convert better in 4 Fast UGC beats (~3.7s/beat) rather than cramming 9 panels.',
      };
    }
    if (sec <= 25) {
      return {
        panelCount: 6,
        reasonId: 'Review Affiliate durasi menengah seimbang dalam 6-Panel Compact Review (2×3).',
        reasonEn: 'Mid-length affiliate reviews balance pacing in a 6-Panel Compact Review (2×3).',
      };
    }
    return {
      panelCount: 9,
      reasonId: 'Review komersial >=30 detik menggunakan 9-Panel Commercial Grid penuh dari Hook hingga CTA.',
      reasonEn: 'Full >=30s commercial reviews use the complete 9-Panel Commercial Grid (3×3).',
    };
  }

  // 5B. Satisfying & Restoration (ONLY category allowed to auto-select 2-Keyframe when <=10s)
  if (cat === 'satisfying-restoration') {
    if (sec <= KEYFRAME_MORPH_MAX_SECONDS) {
      return {
        panelCount: 2,
        reasonId: 'Restorasi <=10 detik optimal menggunakan 2-Keyframe (Start Kotor/Berkarat → End Mengilap Baru) siap morphing AI Video dalam 1 klip.',
        reasonEn: 'Restorations <=10s work best as a 2-Keyframe Start (Damaged/Dirty) → End (Gleaming Restored) morphing pair in one clip.',
      };
    }
    if (sec <= 16) {
      return {
        panelCount: 6,
        reasonId: 'Restorasi <=15 detik lebih proporsional dalam 6 tahap inti (2×3 · ~2.5d/panel) dari kondisi awal hingga hasil mengilap.',
        reasonEn: 'Restorations <=15s breathe better in 6 core stages (2×3 · ~2.5s/panel) from initial state to gleaming reveal.',
      };
    }
    return {
      panelCount: 8,
      reasonId: 'Deep Restoration >=30 detik ideal menggunakan 8-Panel Cinematic Storyboard (2×4) untuk proses ASMR menyeluruh.',
      reasonEn: 'Deep restorations >=30s shine in the full 8-Panel Cinematic Storyboard (2×4) for complete ASMR progression.',
    };
  }

  // 6. Other How-To & Restoration Categories on Short Durations (<=15s)
  if (COMPACT_4_STEP_HOWTO_IDS.has(cat) && sec <= 16) {
    return {
      panelCount: 4,
      reasonId: 'Eksperimen/teknik <=15 detik tampil fokus dalam 4-Panel Visual Demo (2×2) tanpa langkah berulang.',
      reasonEn: 'Short <=15s visual experiments/skills stay focused in 4 crisp demo panels (2×2).',
    };
  }

  if (COMPACT_6_STEP_HOWTO_IDS.has(cat) && sec <= 16) {
    return {
      panelCount: 6,
      reasonId: 'Tutorial <=15 detik lebih proporsional dalam 6 langkah inti (2×3 · ~2.5d/panel) agar gerakan tidak terburu-buru.',
      reasonEn: 'Tutorials <=15s breathe better in 6 core steps (2×3 · ~2.5s/panel) without rushed transitions.',
    };
  }

  // 7. Standard Full Storyboard Categories (Storytelling, Microdrama, Time Travel, What-If, Facts, Mystery, Product TVC)
  if (isAdOrAffiliate || cat === 'product-story') {
    return {
      panelCount: 9,
      reasonId: 'Cerita Produk & TVC Komersial ideal menggunakan 9-Panel Commercial Master Grid (3×3).',
      reasonEn: 'Brand commercials & product storytelling shine in the 9-Panel Commercial Master Grid (3×3).',
    };
  }

  return {
    panelCount: 8,
    reasonId: 'Alur naratif & eksplanatori lengkap ideal menggunakan 8-Panel Cinematic Storyboard (2×4).',
    reasonEn: 'Full narrative & explanatory arcs work best in the 8-Panel Cinematic Storyboard (2×4).',
  };
}

function getDefaultBeatsForPanelCount(panelCount, isAdOrAffiliate = false, categoryId = '') {
  const cat = String(categoryId || '').trim().toLowerCase();

  if (cat === 'time-travel' && panelCount === 9) {
    return Array.from({length:9}, (_,i) => {
      const {beat,angle,pov} = witnessShot(i+1);
      return {beat,angle,shot:pov?'Wide':'Medium close-up',movement:'Motivated handheld',framing:'Deep staging',emotion:'Alert'};
    });
  }
  if (panelCount === 1) {
    return [
      {
        beat:
          cat === 'scenic-aesthetic'
            ? 'Seamless Ambient Master Loop'
            : 'Continuous Single-Take Master Shot',
        shot: 'Wide Cinematic Master Shot',
        angle: 'Eye-level',
        movement:
          cat === 'scenic-aesthetic'
            ? 'Ultra-slow atmospheric drift looping seamlessly back to opening frame'
            : 'Continuous smooth handheld/gimbal single-take choreography',
        framing: 'Balanced deep-focus composition',
        emotion: cat === 'scenic-aesthetic' ? 'Serene' : 'Engaged',
      },
    ];
  }

  if (panelCount === 2) {
    return [
      {
        beat:
          cat === 'comedy-meme'
            ? 'Setup / High Expectation Frame'
            : 'Start Keyframe — Initial / Before State',
        shot: 'Medium Shot',
        angle: 'Eye-level',
        movement: 'Locked tripod / subtle push in',
        framing: 'Center framed reference lock',
        emotion: cat === 'comedy-meme' ? 'Confident' : 'Anticipating',
      },
      {
        beat:
          cat === 'comedy-meme'
            ? 'Punchline / Reality Reveal Frame'
            : 'End Keyframe — Transformed / After State',
        shot: 'Medium Shot (Matched Framing)',
        angle: 'Eye-level',
        movement: 'Smooth arrival & confident hold',
        framing: 'Identical composition lock to Panel 1',
        emotion: cat === 'comedy-meme' ? 'Hilarious Shock' : 'Transformed',
      },
    ];
  }

  if (panelCount === 4) {
    if (isAdOrAffiliate) {
      return [
        { beat: cat === 'affiliate-marketing' ? 'Immediate Product Action' : 'Scroll-Stop Friction Hook (0-3s)', shot: 'Close-Up / Dynamic Hook', angle: 'Eye-level', movement: 'Quick push in', framing: 'Center framed', emotion: 'Frustrated' },
        { beat: 'Hero Product Reveal & Key Mechanism', shot: 'Medium Close-Up', angle: 'Eye-level', movement: 'Smooth reveal', framing: 'Clean hero framing', emotion: 'Intrigued' },
        { beat: 'Hands-On Action & Visual Proof', shot: 'Close-Up Demo Shot', angle: 'High angle', movement: 'Tracking action', framing: 'Crisp detail lock', emotion: 'Impressed' },
        { beat: 'Transformed Result & Clear CTA', shot: 'Medium Hero End-Card', angle: 'Eye-level', movement: 'Clean settle hold', framing: 'Balanced CTA frame', emotion: 'Satisfied' },
      ];
    }
    if (cat === 'scenic-aesthetic') {
      return [
        { beat: 'Breathtaking Establishing Panorama', shot: 'Extreme Wide Shot', angle: 'High angle', movement: 'Ultra-slow forward drift', framing: 'Deep layered landscape', emotion: 'Tranquil' },
        { beat: 'Intimate Sensory Texture & Light', shot: 'Macro / Close-Up', angle: 'Eye-level', movement: 'Gentle lateral glide', framing: 'Shallow depth of field', emotion: 'Peaceful' },
        { beat: 'Atmospheric Shift of Light & Mist', shot: 'Medium Wide Shot', angle: 'Low angle', movement: 'Slow gimbal rise', framing: 'Rule of thirds', emotion: 'Contemplative' },
        { beat: 'Echoing Comfort Finale Frame', shot: 'Wide Cinematic Shot', angle: 'Eye-level', movement: 'Velvet settle & loop hold', framing: 'Harmonious symmetry', emotion: 'Serene' },
      ];
    }
    return [
      { beat: 'Immediate Visual Hook / Problem Setup', shot: 'Medium Close-Up', angle: 'Eye-level', movement: 'Dynamic push in', framing: 'Center subject focus', emotion: 'Curious' },
      { beat: 'Core Technique / Escalating Action', shot: 'Close-Up Action Shot', angle: 'High angle', movement: 'Smooth tracking', framing: 'Rule of thirds', emotion: 'Focused' },
      { beat: 'Decisive Twist / Transformation Moment', shot: 'Extreme Close-Up / Reaction', angle: 'Eye-level', movement: 'Reactive push in', framing: 'Tight focal frame', emotion: 'Surprised' },
      { beat: 'Crisp Final Payoff / Punchline Reveal', shot: 'Medium Wide Payoff Shot', angle: 'Eye-level', movement: 'Smooth pull out & hold', framing: 'Balanced closing frame', emotion: 'Fulfilled' },
    ];
  }

  if (panelCount === 6) {
    if (isAdOrAffiliate) {
      return [
        { beat: cat === 'affiliate-marketing' ? 'Immediate Product Action' : 'Opening Problem Hook (0-3s)', shot: 'Close-Up', angle: 'Eye-level', movement: 'Slow push in', framing: 'Center framed', emotion: 'Frustrated' },
        { beat: 'Natural Hero Product Reveal', shot: 'Medium Close-Up', angle: 'Eye-level', movement: 'Crane down reveal', framing: 'Hero product focus', emotion: 'Curious' },
        { beat: 'Macro Material & Core Feature', shot: 'Macro Close-Up', angle: 'High angle', movement: 'Smooth lateral pan', framing: 'Crisp texture lock', emotion: 'Focused' },
        { beat: 'Real-World Hands-On Demo', shot: 'Medium Action Shot', angle: 'Eye-level', movement: 'Tracking movement', framing: 'Natural lifestyle frame', emotion: 'Confident' },
        { beat: 'Undeniable Before-After Proof', shot: 'Close-Up Result', angle: 'Eye-level', movement: 'Orbit highlight', framing: 'Sharp result focus', emotion: 'Delighted' },
        { beat: 'Satisfaction Payoff & Brand CTA', shot: 'Clean Hero End-Card', angle: 'Eye-level', movement: 'Static tripod hold', framing: 'Balanced CTA composition', emotion: 'Satisfied' },
      ];
    }
    return [
      { beat: 'Hook & End-Goal / Situation Preview', shot: 'Wide / Hero Shot', angle: 'Eye-level', movement: 'Slow push in', framing: 'Balanced opening frame', emotion: 'Curious' },
      { beat: 'Initial State & Key Setup', shot: 'Medium Shot', angle: 'Eye-level', movement: 'Subtle pan', framing: 'Rule of thirds', emotion: 'Prepared' },
      { beat: 'First Action / Rising Escalation', shot: 'Close-Up', angle: 'High angle', movement: 'Smooth tracking', framing: 'Hands/subject focus', emotion: 'Focused' },
      { beat: 'Core Technique / Mid-Point Twist', shot: 'Extreme Close-Up', angle: 'Eye-level', movement: 'Reactive push in', framing: 'Tight detail frame', emotion: 'Astonished' },
      { beat: 'Climax / Finishing Transformation', shot: 'Dynamic Medium Close-Up', angle: 'Low angle', movement: 'Slow orbit', framing: 'Shallow depth of field', emotion: 'Excited' },
      { beat: 'Final Reveal & Satisfying Payoff', shot: 'Wide Cinematic Shot', angle: 'Eye-level', movement: 'Smooth pull out & hold', framing: 'Clean closing composition', emotion: 'Fulfilled' },
    ];
  }

  return null;
}

/**
 * Resolves full layout metadata, grid dimensions, canvas orientation, and labels for the active panel format.
 */
export function resolveEffectivePanelSpec({
  mode = 'auto',
  explicitPanelCount,
  categoryId = '',
  subcategoryId = '',
  duration = '15s',
  isAdOrAffiliate = false,
  totalEpisodes = 1,
  aspectRatio = '9:16',
} = {}) {
  const recommendation = resolveRecommendedPanelCount({
    categoryId,
    subcategoryId,
    duration,
    isAdOrAffiliate,
    totalEpisodes,
  });

  const cleanMode = normalizeAdaptivePanelMode(mode);
  let panelCount;
  let isAutoRecommended = false;

  if (typeof explicitPanelCount === 'number' && SUPPORTED_PANEL_COUNTS.includes(Math.round(explicitPanelCount))) {
    panelCount = Math.round(explicitPanelCount);
    isAutoRecommended = panelCount === recommendation.panelCount && cleanMode === 'auto';
  } else if (cleanMode === 'auto') {
    panelCount = recommendation.panelCount;
    isAutoRecommended = true;
  } else if (cleanMode === 'full') {
    panelCount = categoryId === 'time-travel' && String(mode)==='8' ? 8 : isAdOrAffiliate || categoryId === 'time-travel' ? 9 : 8;
  } else {
    panelCount = normalizeSupportedPanelCount(Number(cleanMode), isAdOrAffiliate);
  }

  // Hard category guard: 2-Keyframe morphing is strictly limited to `satisfying-restoration`!
  // Any stale manual/idea hint of 2 panels on any other category is normalized to 4 panels.
  const normalizedCategory = String(categoryId || '').trim().toLowerCase();
  const isCommercialCleanPanels = isCommercialCategory(normalizedCategory);
  let keyframeDurationLimited = false;
  let keyframeLimitNoticeId = '';
  let keyframeLimitNoticeEn = '';
  if (panelCount === 2 && normalizedCategory !== 'satisfying-restoration') {
    panelCount = recommendation.panelCount === 2 ? 4 : recommendation.panelCount || 4;
    if (panelCount === 2) panelCount = 4;
    isAutoRecommended = false;
  }

  // 2-Keyframe morphing on `satisfying-restoration` is capped at KEYFRAME_MORPH_MAX_SECONDS (one First & Last Frame clip).
  // Longer durations are automatically downgraded to a 6/8-panel format with a visible notice.
  const durationSec = parseDurationSeconds(duration, isAdOrAffiliate ? 10 : 15);
  if (panelCount === 2 && durationSec > KEYFRAME_MORPH_MAX_SECONDS) {
    const fallbackCount = durationSec <= 16 ? 6 : 8;
    keyframeDurationLimited = true;
    keyframeLimitNoticeId = `Mode 2-Keyframe khusus Restorasi hanya mendukung video maksimal ${KEYFRAME_MORPH_MAX_SECONDS} detik (batas 1 klip Start → End Frame di Kling / Runway / Luma / Veo). Durasi ${durationSec} detik otomatis memakai ${fallbackCount}-Panel. Ubah durasi ke ${KEYFRAME_MORPH_MAX_SECONDS} detik jika tetap ingin morphing.`;
    keyframeLimitNoticeEn = `2-Keyframe restoration mode supports videos up to ${KEYFRAME_MORPH_MAX_SECONDS}s (one Start → End Frame clip in Kling / Runway / Luma / Veo). ${durationSec}s automatically uses ${fallbackCount} panels. Set duration to ${KEYFRAME_MORPH_MAX_SECONDS}s to keep morphing.`;
    panelCount = fallbackCount;
    isAutoRecommended = false;
  }

  const ratio = String(aspectRatio || '9:16').trim();
  const isWidescreen = ratio === '16:9';

  let rows = 4;
  let columns = 2;
  let formatMode = 'playbook_eight_grid';
  let readingOrder =
    'left to right, top to bottom: Row 1 (Panels 1 & 2), Row 2 (Panels 3 & 4), Row 3 (Panels 5 & 6), Row 4 (Panels 7 & 8)';
  let panelBorders = 'clean thin borders with crisp white spacing';
  let panelNumbers = 'small clear number badges in top-left corner of each panel frame';
  let taskDescription =
    '8-panel storyboard contact sheet grid (strictly 2 columns by 4 rows), single image, clean visual panels only';
  let sourceImageLabel = 'the generated 8-panel storyboard grid';
  let badgeId = '8-Panel Storyboard (2×4)';
  let badgeEn = '8-Panel Storyboard (2×4)';
  let negativeGridGuardrails =
    '12 panels, 10 panels, 6 rows, 2x6 grid, 3x4 grid, missing panels, fewer than 8 panels, dropped panels 5 6 7 8';

  if (panelCount === 1) {
    rows = 1;
    columns = 1;
    formatMode = 'single_continuous_master';
    readingOrder = 'single full-bleed master frame (Panel 1 occupies 100% of the canvas with zero grid splits)';
    panelBorders = 'strictly NONE — full-bleed edge-to-edge single master photograph/illustration without grid gutters';
    panelNumbers = 'strictly NONE — zero numbers or badges anywhere on the frame';
    taskDescription =
      'Single full-resolution master keyframe image (1x1 full-bleed canvas, zero grid dividers, optimized for continuous single-take / seamless loop Image-to-Video)';
    sourceImageLabel = 'the generated single full-canvas master keyframe image';
    badgeId =
      String(categoryId || '').toLowerCase() === 'scenic-aesthetic'
        ? '1-Shot Seamless Loop (1×1)'
        : '1-Shot Continuous Master (1×1)';
    badgeEn =
      String(categoryId || '').toLowerCase() === 'scenic-aesthetic'
        ? '1-Shot Seamless Loop (1×1)'
        : '1-Shot Continuous Master (1×1)';
    negativeGridGuardrails =
      'split screen, multi-panel grid, collage, 2 panels, 4 panels, 8 panels, 9 panels, white grid dividers, panel borders, panel numbers, frame gutters';
  } else if (panelCount === 2) {
    // For 9:16 & 1:1 videos, place 2 panels side-by-side (1 row x 2 cols) so each half is vertical/portrait;
    // for 16:9 widescreen videos, stack 2 panels top-and-bottom (2 rows x 1 col) so each half is widescreen!
    rows = isWidescreen ? 2 : 1;
    columns = isWidescreen ? 1 : 2;
    formatMode = 'keyframe_pair_start_end';
    readingOrder = isWidescreen
      ? 'top to bottom: Top Frame = Panel 1 (Start / Before Keyframe), Bottom Frame = Panel 2 (End / After Keyframe)'
      : 'left to right: Left Frame = Panel 1 (Start / Before Keyframe), Right Frame = Panel 2 (End / After Keyframe)';
    panelBorders = 'one thin crisp white divider line cleanly separating Panel 1 and Panel 2';
    panelNumbers = 'strictly NONE — zero numbers, badges, or labels inside either keyframe (each half is cropped and used directly as a video Start/End Frame)';
    taskDescription = isWidescreen
      ? '2-panel keyframe diptych (strictly 1 column by 2 stacked widescreen rows: Top = Panel 1 Start/Before, Bottom = Panel 2 End/After), single image'
      : '2-panel keyframe diptych (strictly 2 side-by-side vertical columns in 1 row: Left = Panel 1 Start/Before, Right = Panel 2 End/After), single image';
    sourceImageLabel = 'the generated 2-panel Start/End keyframe pair';
    badgeId = '2-Keyframe Start → End (1×2)';
    badgeEn = '2-Keyframe Start → End (1×2)';
    negativeGridGuardrails =
      '3 panels, 4 panels, 6 panels, 8 panels, 9 panels, 2x2 grid, 3x3 grid, merged frames without divider, missing second frame, panel numbers, number badges, corner labels, text';
  } else if (panelCount === 4) {
    rows = 2;
    columns = 2;
    formatMode = 'quad_quick_beats_2x2';
    readingOrder =
      'left to right, top to bottom in a 2x2 grid: Row 1 (Panel 1 top-left, Panel 2 top-right), Row 2 (Panel 3 bottom-left, Panel 4 bottom-right)';
    panelBorders = 'clean thin white gutters separating the 2x2 quad grid';
    panelNumbers = isCommercialCleanPanels
      ? 'strictly NONE — zero panel numbers or corner badges (1..4) inside any cell so each cropped panel works directly as a spotless I2V frame'
      : 'small clear number badges (1..4) in top-left corner of each panel';
    taskDescription =
      '4-panel storyboard contact sheet grid (strictly 2 columns by 2 rows = 4 large high-detail panels), single image';
    sourceImageLabel =
      'individual cropped single-frame panels extracted from the generated 4-panel (2x2) storyboard grid (NEVER upload the raw 2x2 grid collage directly into Image-to-Video)';
    badgeId = isAdOrAffiliate ? '4-Panel Fast UGC (2×2)' : '4-Panel Quick Beats (2×2)';
    badgeEn = isAdOrAffiliate ? '4-Panel Fast UGC (2×2)' : '4-Panel Quick Beats (2×2)';
    negativeGridGuardrails =
      '6 panels, 8 panels, 9 panels, 12 panels, 2x4 grid, 3x3 grid, 3 rows, 4 rows, fewer than 4 panels, missing panels' +
      (isCommercialCleanPanels
        ? ', panel numbers, corner number badges 1 2 3 4, background floor mirror clone'
        : '');
  } else if (panelCount === 6) {
    rows = 3;
    columns = 2;
    formatMode = 'compact_six_grid_2x3';
    readingOrder =
      'left to right, top to bottom in a 2x3 grid: Row 1 (Panels 1 & 2), Row 2 (Panels 3 & 4), Row 3 (Panels 5 & 6)';
    panelBorders = 'clean thin white gutters separating the 2-column by 3-row grid';
    panelNumbers = isCommercialCleanPanels
      ? 'strictly NONE — zero panel numbers or corner badges (1..6) inside any cell so each cropped panel works directly as a spotless I2V frame'
      : 'small clear number badges (1..6) in top-left corner of each panel';
    taskDescription =
      '6-panel storyboard contact sheet grid (strictly 2 columns by 3 rows = 6 panels), single image';
    sourceImageLabel =
      'individual cropped single-frame panels extracted from the generated 6-panel (2x3) storyboard grid (NEVER upload the raw 2x3 grid collage directly into Image-to-Video)';
    badgeId = '6-Panel Compact Grid (2×3)';
    badgeEn = '6-Panel Compact Grid (2×3)';
    negativeGridGuardrails =
      '8 panels, 9 panels, 12 panels, 2x4 grid, 3x3 grid, 4 rows, fewer than 6 panels, missing panels 5 or 6' +
      (isCommercialCleanPanels
        ? ', panel numbers, corner number badges 1..6, background floor mirror clone'
        : '');
  } else if (panelCount === 9) {
    rows = 3;
    columns = 3;
    formatMode = normalizedCategory === 'time-travel' ? 'witness_nine_grid_3x3' : 'commercial_nine_grid_3x3';
    readingOrder = 'left to right, top to bottom';
    panelBorders = 'thin clean white gutters separating every panel';
    panelNumbers = isCommercialCleanPanels
      ? 'strictly NONE — zero panel numbers or corner badges (1..9) inside any cell so each cropped panel works directly as a spotless I2V frame'
      : 'small clear number badge in top-left corner of each panel';
    taskDescription = '9-panel storyboard grid, single image';
    sourceImageLabel =
      'individual cropped single-frame panels extracted from the generated 9-panel storyboard grid (NEVER upload the raw 3x3 grid collage directly into Image-to-Video)';
    badgeId = normalizedCategory === 'time-travel' ? '9 Panel Perjalanan Waktu (3×3)' : '9-Panel Commercial Grid (3×3)';
    badgeEn = normalizedCategory === 'time-travel' ? '9-Panel Time Travel Grid (3×3)' : '9-Panel Commercial Grid (3×3)';
    negativeGridGuardrails =
      'no more than 9 panels, no 12 panels, no missing panels, no merged panels' +
      (isCommercialCleanPanels
        ? ', panel numbers, corner number badges 1..9, background floor mirror clone'
        : '');
  }

  if (normalizedCategory === 'microdrama') {
    const grid = dramaGrid(panelCount, ratio);
    rows = grid.rows;
    columns = grid.columns;
    taskDescription = grid.task;
    readingOrder = 'left to right, top to bottom';
    panelNumbers = 'none';
    panelBorders = panelCount === 1 ? 'none' : 'thin white gutters';
    badgeId = badgeEn = panelCount + ' Panel (' + columns + '×' + rows + ')';
    negativeGridGuardrails = 'missing, merged or extra panels, visible panel numbers';
  }
  return {
    mode: cleanMode,
    panelCount,
    isAutoRecommended,
    recommendedPanelCount: recommendation.panelCount,
    recommendationReasonId: recommendation.reasonId,
    recommendationReasonEn: recommendation.reasonEn,
    keyframeDurationLimited,
    keyframeLimitNoticeId,
    keyframeLimitNoticeEn,
    formatMode,
    badgeId,
    badgeEn,
    taskDescription,
    sourceImageLabel,
    negativeGridGuardrails,
    gridLayout: {
      total_panels: panelCount,
      rows,
      columns,
      reading_order: readingOrder,
      panel_borders: panelBorders,
      panel_numbers: panelNumbers,
      format_mode: formatMode,
    },
    defaultBeats: getDefaultBeatsForPanelCount(panelCount, isAdOrAffiliate, categoryId),
  };
}

/**
 * Builds the authoritative dynamic override directive injected AFTER `staticPrefix`
 * whenever `panelCount` differs from the static 8/9 template (`1`, `2`, `4`, or `6`),
 * preserving 100% of OpenAI Static-First Prompt Cache hits!
 */
export function buildAdaptivePanelPromptDirective({
  panelSpec,
  totalSec = 15,
  categoryId = '',
  isAdOrAffiliate = false,
} = {}) {
  if (!panelSpec || (panelSpec.panelCount === 8 && !isAdOrAffiliate) || (panelSpec.panelCount === 9 && isAdOrAffiliate)) {
    return '';
  }

  const count = panelSpec.panelCount;
  if (categoryId === 'time-travel' && count===9) return 'Output exactly 9 sequential witness scenes, 3x3, with the iconic moment in panel 7. No commercial CTA.';
  const cat = String(categoryId || '').trim().toLowerCase();

  if (count === 1) {
    const loopFocus =
      cat === 'scenic-aesthetic'
        ? 'Design Scene 1 as a breathtaking SEAMLESS AMBIENT LOOP master composition where lighting, drifting mist/rain/foliage, and subtle camera motion flow continuously across the full duration and can loop seamlessly back to 0.0s without a jarring jump cut.'
        : `Design Scene 1 as ONE unbroken ${totalSec}-second SINGLE-TAKE CONTINUOUS CHOREOGRAPHY (no scene cuts!) where camera movement, subject action, and environmental dynamics unfold smoothly within a single cohesive frame.`;
    return `=== ADAPTIVE FORMAT OVERRIDE (PRIORITY #1 — EXACTLY 1 MASTER SCENE / 1x1 FULL CANVAS) ===
- OVERRIDE SCENE COUNT: Output EXACTLY 1 item in the JSON "scenes" array (sceneNumber: 1 ONLY — DO NOT output 8 or 9 scenes!).
- ${loopFocus}
- Make Scene 1's "englishAction" richly choreographed (22-36 words) describing both the striking visual composition and the continuous motion across all ${totalSec}.0 seconds.`;
  }

  if (count === 2) {
    const pairFocus =
      cat === 'comedy-meme'
        ? 'Scene 1 = SETUP / HIGH EXPECTATION (0s initial state); Scene 2 = PUNCHLINE / REALITY REVEAL (contrasting final state with comedic payoff).'
        : 'Scene 1 = START KEYFRAME (BEFORE / INITIAL STATE); Scene 2 = END KEYFRAME (AFTER / TRANSFORMED FINAL REVEAL) with matched camera angle, subject placement, and spatial geometry optimized for AI Video First-to-Last Frame Morphing (Kling / Runway / Luma / Veo).';
    return `=== ADAPTIVE FORMAT OVERRIDE (PRIORITY #1 — EXACTLY 2 KEYFRAME SCENES / START -> END PAIR) ===
- OVERRIDE SCENE COUNT: Output EXACTLY 2 items in the JSON "scenes" array (sceneNumber: 1 and 2 ONLY — DO NOT output 8 or 9 scenes!).
- ${pairFocus}
- KEYFRAMES ARE STILL VISUAL STATES (MANDATORY): Each scene's "englishAction" MUST describe one frozen visual state (pose, facial expression, wardrobe, materials, environment, lighting) — NEVER describe speaking, lip-sync, alternating dialogue turns, or multi-step action sequences, because AI video engines interpolate smoothly between exactly these two still frames in ONE clip of at most ${KEYFRAME_MORPH_MAX_SECONDS} seconds.
- AUDIO SEPARATION: If dialogue or narration is enabled, put the spoken words ONLY in "voiceoverLine" / "dialogue" (delivered later as off-camera voiceover in editing) and keep every character's mouth naturally relaxed in both keyframes.`;
  }

  if (count === 4) {
    const quadArc = cat === 'affiliate-marketing'
      ? 'Scene 1 = Show product in action → Scene 2 = Detail and physical setup → Scene 3 = Demonstrate one verified benefit → Scene 4 = Hold the result and invite checkout.'
      : isAdOrAffiliate
      ? 'Scene 1 = Scroll-Stop Consumer Problem Hook (0-3s) → Scene 2 = Hero Product Reveal & Key Feature → Scene 3 = Hands-On Demo & Visual Proof → Scene 4 = Transformed Result & Actionable CTA.'
      : cat === 'scenic-aesthetic'
      ? 'Scene 1 = Breathtaking Wide Establishing View → Scene 2 = Intimate Macro Sensory Texture → Scene 3 = Atmospheric Light/Time Shift → Scene 4 = Tranquil Closing Frame Echoing Scene 1.'
      : cat.startsWith('howto-')
      ? 'Scene 1 = Annoying Problem or Finished Goal Hook → Scene 2 = Core Trick / Key Setup → Scene 3 = Crisp Execution in Action → Scene 4 = Flawless Final Result.'
      : 'Scene 1 = Immediate 0-3s Hook & Setup → Scene 2 = Rising Escalation → Scene 3 = Unexpected Twist / Turning Point → Scene 4 = Sharp Payoff / Punchline.';
    return `=== ADAPTIVE FORMAT OVERRIDE (PRIORITY #1 — EXACTLY 4 SCENES / 2x2 QUAD GRID) ===
- OVERRIDE SCENE COUNT: Output EXACTLY 4 sequential items in the JSON "scenes" array (sceneNumber: 1..4 ONLY — DO NOT output 8 or 9 scenes! Zero filler or duplicate steps!).
- 4-BEAT STRUCTURE: ${quadArc}`;
  }

  if (count === 6) {
    const sixArc = cat === 'affiliate-marketing'
      ? 'Scene 1 = Product in context → Scene 2 = Pick up or activate → Scene 3 = Show contact → Scene 4 = Use → Scene 5 = Observable proof → Scene 6 = Same product and checkout.'
      : isAdOrAffiliate
      ? 'Scene 1 = Problem Hook → Scene 2 = Product Reveal → Scene 3 = Macro Feature Detail → Scene 4 = Real Action Demo → Scene 5 = Visual Proof Result → Scene 6 = Satisfaction & Brand CTA.'
      : 'Scene 1 = Visual Hook / Goal Preview → Scene 2 = Initial State & Materials/Setup → Scene 3 = Step 1 / First Escalation → Scene 4 = Core Technique / Mid-Twist → Scene 5 = Climax / Finishing Touch → Scene 6 = Final Reveal & Payoff.';
    return `=== ADAPTIVE FORMAT OVERRIDE (PRIORITY #1 — EXACTLY 6 SCENES / 2x3 COMPACT GRID) ===
- OVERRIDE SCENE COUNT: Output EXACTLY 6 sequential items in the JSON "scenes" array (sceneNumber: 1..6 ONLY — DO NOT output 8 or 9 scenes!).
- 6-BEAT STRUCTURE: ${sixArc}`;
  }

  return '';
}

/**
 * Builds specialized `continuous_shot_spec` for CODE BLOCK 2 (`videoPromptJson`) when `panelCount === 1`.
 */
export function buildContinuousShotSpec({
  categoryId = '',
  totalSec = 15,
  aspectRatio = '9:16',
  targetModel = 'universal-neutral',
  scene = {},
  anchor = '',
  styleLabel = '',
  includeVoiceover = false,
  voLine = '',
} = {}) {
  const isScenicLoop = String(categoryId || '').trim().toLowerCase() === 'scenic-aesthetic';
  const camMove = String(
    scene?.camera?.movement ||
      (isScenicLoop
        ? 'Ultra-slow floating gimbal drift with cyclic atmospheric motion'
        : 'Continuous unbroken single-take camera movement')
  ).trim();
  const actionEn = String(
    scene?.englishAction || scene?.action || 'Continuous natural motion across the entire duration'
  )
    .trim()
    .replace(/\.$/, '');
  const settingEn = String(scene?.englishSetting || 'cohesive cinematic environment').trim();
  const lightingEn = String(scene?.lighting || 'consistent natural lighting').trim();

  const loopBridge = isScenicLoop
    ? `Cyclic seamless loop bridge: ease camera drift and cyclic elements (rain, mist, water ripples, light shimmer, foliage sway) back into exact alignment with the 0.0s opening frame during ${(totalSec - 1.2).toFixed(1)}s-${totalSec.toFixed(1)}s so short-form playback loops infinitely with zero visible seam.`
    : `Single continuous ${totalSec}.0s take: maintain unbroken spatial continuity, zero hard cuts, and smooth final ${Math.min(1.2, totalSec * 0.15).toFixed(1)}s settle hold.`;

  const voSuffix =
    includeVoiceover && voLine
      ? ` Spoken audio (~130 WPM, -14 LUFS): "${voLine}".`
      : ' Pure environmental Foley & atmospheric audio (zero spoken voiceover).';

  return {
    shot_mode: isScenicLoop ? 'seamless_ambient_loop' : 'single_take_continuous_choreography',
    is_seamless_loop: isScenicLoop,
    recommended_engines: ['google-veo-3-1', 'openai-sora-2', 'kling-3-0', 'runway-gen-4', 'luma-ray-2'],
    camera_arc: `0.0s-${totalSec.toFixed(1)}s (${aspectRatio}, target: ${targetModel}): ${camMove}`,
    loop_bridge_instruction: loopBridge,
    ready_to_paste_i2v_prompt: `[Single-Frame I2V Master • ${totalSec}s • ${aspectRatio}] Style: ${styleLabel}. Subject/Scene Lock: ${anchor}. Environment: ${settingEn}. Continuous Motion: ${actionEn}. Camera: ${camMove}. Lighting: ${lightingEn}. ${loopBridge}${voSuffix}`,
  };
}

/**
 * Removes speech / lip-sync / turn-taking clauses from a keyframe action so the morph prompt stays
 * a pure visual & SFX transition (dialogue is delivered separately as off-camera voiceover in editing).
 */
export function stripDialogueFromKeyframeAction(rawText = '', fallback = 'Natural expressive still pose with relaxed mouth') {
  const SPEECH_RE =
    /\b(?:speak|speaks|speaking|spoke|say|says|said|saying|talk|talks|talking|lip|lips|lip-?sync(?:ed|hronized)?|listen|listens|listening|repl(?:y|ies|ied)|ask|asks|asked|whisper(?:s|ed)?|shout(?:s|ed)?|yell(?:s|ed)?|alternate|alternating|dialogue|conversation|voice|voiceover|mouths?|closed-lipped|narrat(?:es|ing|ion))\b/i;
  const clauses = String(rawText || '')
    .replace(/["“”][^"“”]*["“”]/g, ' ')
    .split(/[;.]|,\s*(?:then|while|as)\s+/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 2 && !SPEECH_RE.test(c));
  const cleaned = clauses.join('; ').replace(/\s{2,}/g, ' ').trim();
  return cleaned || fallback;
}

/**
 * Builds specialized `keyframe_interpolation_spec` for CODE BLOCK 2 (`videoPromptJson`) when `panelCount === 2`.
 * The morph prompt is strictly visual & SFX (zero lip-sync), capped at KEYFRAME_MORPH_MAX_SECONDS, and any
 * spoken lines are returned separately in `voiceover_for_editing` for post-production.
 */
export function buildKeyframeInterpolationSpec({
  categoryId = '',
  subcategoryId = '',
  totalSec = 15,
  aspectRatio = '9:16',
  targetModel = 'universal-neutral',
  scenes = [],
  anchor = '',
  styleLabel = '',
  voLines = [],
} = {}) {
  const cat = String(categoryId || '').trim().toLowerCase();
  const sub = String(subcategoryId || '').trim().toLowerCase();
  const isContrastCut = cat === 'comedy-meme' || sub === 'comedy-reaction';
  const isWidescreen = String(aspectRatio || '9:16').trim() === '16:9';
  const requestedSec = Math.max(1, Number(totalSec) || 10);
  const clipSec = Math.min(requestedSec, KEYFRAME_MORPH_MAX_SECONDS);
  const holdSec = Math.min(1.2, clipSec * 0.15).toFixed(1);

  const s1 = scenes[0] || {};
  const s2 = scenes[1] || scenes[0] || {};
  const act1 = stripDialogueFromKeyframeAction(
    String(s1.englishAction || s1.summary || 'Initial starting state established clearly').trim().replace(/\.$/, ''),
    'Initial starting state established clearly'
  );
  const act2 = stripDialogueFromKeyframeAction(
    String(s2.englishAction || s2.summary || 'Final transformed reveal state achieved').trim().replace(/\.$/, ''),
    'Final transformed reveal state achieved'
  );

  const fromVoLines = Array.isArray(voLines)
    ? voLines.map((l) => String(l?.line || '').trim()).filter(Boolean)
    : [];
  const fromScenes = [s1, scenes[1]]
    .filter(Boolean)
    .map((sc) => String(sc?.voiceoverLine || sc?.dialogue || '').trim())
    .filter(Boolean);
  const voiceoverForEditing = Array.from(new Set(fromVoLines.length > 0 ? fromVoLines : fromScenes));

  const audioRule =
    'Pure visual & SFX transition: zero spoken dialogue, zero lip-sync mouth movement (keep every mouth naturally relaxed), ambient Foley & music bed only — any voiceover is added separately during editing.';

  const morphPrompt = isContrastCut
    ? `[2-Beat Split/Contrast Video • ${clipSec}s • ${aspectRatio}] Beat 1 (0.0s-${(clipSec / 2).toFixed(1)}s, Start Frame = Panel 1): ${act1}. Crisp comedic timing transition at ${(clipSec / 2).toFixed(1)}s into Beat 2 (${(clipSec / 2).toFixed(1)}s-${clipSec.toFixed(1)}s, End Frame = Panel 2): ${act2}. Style: ${styleLabel}. Subject Lock: ${anchor}. ${audioRule}`
    : `[First-to-Last Frame Keyframe Morph • ${clipSec}s • ${aspectRatio} • Target: ${targetModel}] Anchor Lock: ${anchor}. Style: ${styleLabel}. Begin seamlessly from START_FRAME (Panel 1: ${act1}), maintain locked camera perspective and subject alignment while smoothly transforming/evolving materials, lighting, and details across ${clipSec}.0 seconds to arrive cleanly at END_FRAME (Panel 2: ${act2}) with a ${holdSec}s final reveal hold. ${audioRule}`;

  return {
    interpolation_mode: isContrastCut ? 'two_beat_contrast_cut' : 'first_to_last_frame_morph',
    clip_duration_seconds: clipSec,
    max_supported_seconds: KEYFRAME_MORPH_MAX_SECONDS,
    exceeds_clip_limit: requestedSec > KEYFRAME_MORPH_MAX_SECONDS,
    audio_rule: audioRule,
    supported_workflows: [
      'Kling 3.0 (Start Frame + End Frame Keyframes)',
      'Runway Gen-4 (First & Last Keyframe Interpolation)',
      'Luma Ray 2 (Start & End Keyframe)',
      'Wan 2.2 / Google Veo 3 (First-to-Last Frame)',
    ],
    first_frame_keyframe: {
      panel_ref: 'panel 1',
      crop_region: isWidescreen
        ? 'Top half of 2-panel sheet (16:9 widescreen frame)'
        : 'Left half of 2-panel sheet (vertical portrait frame)',
      state_summary: act1,
    },
    last_frame_keyframe: {
      panel_ref: 'panel 2',
      crop_region: isWidescreen
        ? 'Bottom half of 2-panel sheet (16:9 widescreen frame)'
        : 'Right half of 2-panel sheet (vertical portrait frame)',
      state_summary: act2,
    },
    morph_transition_prompt: morphPrompt,
    voiceover_for_editing: voiceoverForEditing,
  };
}

/**
 * Builds exact layout instructions for `gpt-6.1-terra` `/v1/responses` image rendering across 1, 2, 4, 6, 8, and 9 panels.
 */
export function buildAdaptiveImageRenderGridInstruction({
  mirrorView = false,
  panelCount = 8,
  aspectRatio = '9:16',
  categoryId = '',
} = {}) {
  const count = normalizeSupportedPanelCount(panelCount, panelCount === 9);
  const isWidescreen = String(aspectRatio || '9:16').trim() === '16:9';
  if (categoryId === 'microdrama') return dramaGrid(count, aspectRatio).task;

  if (count === 1) {
    return [
      `TASK: Render ONE full-resolution single-frame master visual (${aspectRatio} full-bleed 1x1 canvas — NOT a multi-panel grid!):`,
      '- Fill 100% of the canvas edge-to-edge with Scene 1 as a cohesive master frame ready for direct Image-to-Video animation.',
      String(categoryId || '').toLowerCase() === 'scenic-aesthetic'
        ? '- SEAMLESS LOOP COMPOSITION: Compose balanced atmospheric layers (mist, light rays, reflections, foliage, or rain) suitable for a tranquil continuous ambient loop.'
        : '- SINGLE-TAKE COMPOSITION: Compose clear spatial depth and dynamic subject staging suitable for an unbroken continuous camera movement.',
      'CRITICAL ZERO-GRID & ZERO-TEXT RULES: DO NOT split the image into panels, DO NOT draw any white grid lines, borders, panel numbers, titles, subtitles, watermarks, or text overlays anywhere on the image!',
    ].join('\n');
  }

  if (count === 2) {
    return isWidescreen
      ? [
          'TASK: Render ONE high-resolution 2-panel widescreen keyframe diptych arranged in a strict 1-column by 2-row stacked layout (EXACTLY 2 frames separated by one thin crisp white horizontal divider exactly at the vertical center):',
          '- Top Frame: Panel 1 (START / BEFORE Keyframe)',
          '- Bottom Frame: Panel 2 (END / AFTER Keyframe — maintain matched camera perspective and subject alignment with Panel 1)',
          'CRITICAL CROP-READY & ZERO-TEXT RULES: Each half is cropped and uploaded directly as a video Start/End Frame, so fill each frame edge-to-edge and DO NOT draw any panel numbers, number badges, corner labels, words like "BEFORE"/"AFTER", headers, subtitles, or watermarks anywhere!',
          'KEYFRAME STILL STATE: Characters keep mouths naturally relaxed (no mid-speech mouth shapes) so the AI video morph stays clean.',
        ].join('\n')
      : [
          'TASK: Render ONE high-resolution 2-panel vertical keyframe diptych arranged in a strict 2-column by 1-row side-by-side layout (EXACTLY 2 vertical portrait frames separated by one thin crisp white vertical divider exactly at the horizontal center):',
          '- Left Frame: Panel 1 (START / BEFORE Keyframe)',
          '- Right Frame: Panel 2 (END / AFTER Keyframe — maintain matched camera perspective and subject alignment with Panel 1)',
          'CRITICAL CROP-READY & ZERO-TEXT RULES: Each half is cropped and uploaded directly as a video Start/End Frame, so fill each frame edge-to-edge and DO NOT draw any panel numbers, number badges, corner labels, words like "BEFORE"/"AFTER", headers, subtitles, or watermarks anywhere!',
          'KEYFRAME STILL STATE: Characters keep mouths naturally relaxed (no mid-speech mouth shapes) so the AI video morph stays clean.',
        ].join('\n');
  }

  const isCommercialClean = isCommercialCategory(String(categoryId || '').trim().toLowerCase());
  const affiliateAntiMirrorClause = mirrorView && categoryId === 'affiliate-marketing'
    ? 'Show a single coherent reflection with no duplicate creator, panel numbers, badges, labels or headers.'
    : isCommercialClean
    ? 'STRICT ZERO-BADGE & ANTI-MIRROR-CLONE RULES: DO NOT draw any panel number badges (1..9), corner digits, headers, or text labels inside the panels! Keep backgrounds bright sunlit studio / cream linen curtains / clean interior walls WITHOUT any background floor mirror or arched mirror that creates mismatched twin mirror-selfie reflections.'
    : '';

  if (count === 4) {
    return [
      'TASK: Render ONE high-resolution 4-panel storyboard contact sheet arranged in a strict 2-column by 2-row quad grid (2x2 = EXACTLY 4 large high-detail rectangular frames separated by thin crisp white gutters):',
      '- Row 1 (top): Panel 1 (top-left) | Panel 2 (top-right)',
      '- Row 2 (bottom): Panel 3 (bottom-left) | Panel 4 (bottom-right)',
      isCommercialClean
        ? `CRITICAL LAYOUT & ZERO-TEXT RULES: Start the top edge directly with Panel 1 & Panel 2. DO NOT draw any top header banner, poster title, speech bubbles, text labels, or panel numbers (1..4). ${affiliateAntiMirrorClause} ALL 4 panels must be 100% visible and ultra-sharp.`
        : 'CRITICAL LAYOUT & ZERO-TEXT RULES: Start the top edge directly with Panel 1 & Panel 2. DO NOT draw any top header banner, poster title, speech bubbles, or text labels. Place only a tiny discreet number (1..4) in each panel’s top-left corner. ALL 4 panels must be 100% visible and ultra-sharp.',
    ].join('\n');
  }

  if (count === 6) {
    return [
      'TASK: Render ONE high-resolution 6-panel storyboard contact sheet arranged in a strict 2-column by 3-row grid (2x3 = EXACTLY 6 rectangular frames separated by thin crisp white gutters):',
      '- Row 1 (top): Panel 1 (left) | Panel 2 (right)',
      '- Row 2 (middle): Panel 3 (left) | Panel 4 (right)',
      '- Row 3 (bottom): Panel 5 (left) | Panel 6 (right)',
      isCommercialClean
        ? `CRITICAL LAYOUT & ZERO-TEXT RULES: Start the top edge directly with Panel 1 & Panel 2. DO NOT draw any top header banner, poster title, speech bubbles, text labels, or panel numbers (1..6). ${affiliateAntiMirrorClause} ALL 6 panels must be 100% visible without cropping Row 3.`
        : 'CRITICAL LAYOUT & ZERO-TEXT RULES: Start the top edge directly with Panel 1 & Panel 2. DO NOT draw any top header banner, poster title, speech bubbles, or text labels. Place only a tiny discreet number (1..6) in each panel’s top-left corner. ALL 6 panels must be 100% visible without cropping Row 3.',
    ].join('\n');
  }

  if (count === 9) {
    return [
      ('TASK: Render ONE high-resolution 9-panel ' + (categoryId==='time-travel'?'cinematic witness':'commercial') + ' storyboard contact sheet arranged in a strict 3-column by 3-row grid (3x3 = EXACTLY 9 rectangular frames separated by thin crisp white gutters, reading left-to-right, top-to-bottom from Panel 1 to Panel 9):'),
      '- Row 1: Panel 1 | Panel 2 | Panel 3',
      '- Row 2: Panel 4 | Panel 5 | Panel 6',
      '- Row 3: Panel 7 | Panel 8 | Panel 9',
      isCommercialClean
        ? `CRITICAL LAYOUT RULES: Keep every frame 100% clean and style-accurate with ZERO corner numbers (1..9), zero speech bubbles, zero watermarks, and all 9 panels completely visible. ${affiliateAntiMirrorClause}`
        : 'CRITICAL LAYOUT RULES: Place a tiny clean number badge (1..9) in the top-left corner of each panel. Keep frames clean and style-accurate with zero speech bubbles, zero watermarks, and all 9 panels completely visible.',
    ].join('\n');
  }

  return [
    'TASK: Render ONE high-resolution 8-panel cinematic storyboard contact sheet arranged in a strict 2-column by 4-row grid (2x4 = EXACTLY 8 rectangular frames separated by thin crisp white gutters):',
    '- Row 1 (top): Panel 1 (left) | Panel 2 (right)',
    '- Row 2 (upper-mid): Panel 3 (left) | Panel 4 (right)',
    '- Row 3 (lower-mid): Panel 5 (left) | Panel 6 (right)',
    '- Row 4 (bottom): Panel 7 (left) | Panel 8 (right)',
    'CRITICAL LAYOUT & ZERO-TEXT RULES: Start the top edge directly with Panel 1 & Panel 2. DO NOT draw any top title header banner, poster title bar, legend icons bar, subtitle captions, speech bubbles, or camera labels. Place only a tiny discreet number (1..8) in each panel’s top-left corner. ALL 8 panels must be 100% visible without cropping Row 4.',
  ].join('\n');
}
