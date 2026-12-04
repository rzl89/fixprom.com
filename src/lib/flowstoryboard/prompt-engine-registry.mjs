/**
 * Fixprom — Centralized Prompt Engine v3.0 & 31-Category Override Registry
 *
 * Single source of truth shared between:
 *  - Admin Dashboard UI (inspect, edit, AI-optimize per category, reset to defaults)
 *  - Web App AI Gateway (/api/generate)
 *  - Public API & MCP (/api/v1-tools & /api/mcp)
 *
 * Overrides are persisted in Supabase `system_settings` under `key = 'prompt_engine_overrides'`.
 * Live weekly social trend signals are read from `key = 'trend_radar_config'`.
 */

import {
  KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT,
  KIDS_ANIMATION_STORY_SYSTEM_PROMPT,
  KIDS_ANIMATION_VIRAL_BLUEPRINT,
  STICKMAN_VIRAL_BLUEPRINT,
} from './kids-animation-prompt.mjs';
import { TREND_RADAR_SETTINGS_KEY } from './trend-radar-curator.mjs';

export const PROMPT_ENGINE_SETTINGS_KEY = 'prompt_engine_overrides';

export const CATEGORY_ARCHETYPE_MAP = {
  // Commercial (2)
  'product-story': 'commercial',
  'affiliate-marketing': 'commercial',
  // How-To (11)
  'satisfying-restoration': 'how_to',
  'howto-cooking': 'how_to',
  'howto-diy': 'how_to',
  'howto-survival': 'how_to',
  'howto-repair': 'how_to',
  'howto-home-hacks': 'how_to',
  'howto-gardening': 'how_to',
  'howto-outdoor': 'how_to',
  'howto-science': 'how_to',
  'howto-art': 'how_to',
  'howto-productivity': 'how_to',
  // Thought Experiment / Educational (4)
  'what-if': 'thought_experiment',
  'educational-facts': 'thought_experiment',
  'mystery-horror': 'thought_experiment',
  'scenic-aesthetic': 'thought_experiment',
  // Storytelling & Animation (14)
  'time-travel': 'storytelling',
  'stickman': 'storytelling',
  'pov-experience': 'storytelling',
  'relatable-animated': 'storytelling',
  'microdrama': 'storytelling',
  'ai-transformation': 'storytelling',
  'miniature-giant': 'storytelling',
  'fantasy-mythology': 'storytelling',
  'kids-animation': 'storytelling',
  'animal-pet': 'storytelling',
  'comedy-meme': 'storytelling',
  'social-relationship': 'storytelling',
  'challenges-journey': 'storytelling',
  'food-imagination': 'storytelling',
};

/**
 * Strict, non-inflated 2026 Short-Form Social Algorithm Scoring Rubric
 * Used across Idea Studio & MCP so `viralMetrics` provides genuine editorial differentiation.
 */
export const VIRAL_ENGAGEMENT_RUBRIC_V3 = `=== 2026 SHORT-FORM ALGORITHM & ENGAGEMENT RUBRIC (MANDATORY) ===
Every generated concept MUST engineer ALL 4 modern retention & distribution signals:
1. 0-3s SCROLL-STOP HOOK GAP: Immediate visual action/contrast + cognitive curiosity gap in the opening 3 seconds (no slow intros, greetings, or generic rhetorical questions).
2. 8-12s MID-VIDEO RE-HOOK (PATTERN INTERRUPT): A concrete surprise, reversal, secret technique, or stakes escalation in the middle beat to prevent mid-video swipe-away.
3. SHARE / SAVE / DEBATE TRIGGER:
   - Commercial -> Visual objection-killer proof before CTA.
   - How-To & Educational -> Bookmark/Save utility (concrete actionable steps or mind-shifting takeaway).
   - Storytelling, Relatable, Microdrama, Comedy -> DM-Share ("send this to someone who...") or balanced two-sided comment debate.
4. SEAMLESS LOOP / COMPLETION PAYOFF: Final panel resolves the opening hook cleanly and, wherever natural, bridges visually or verbally back to Panel 1 to boost >100% rewatch completion.

STRICT VIRAL METRICS CALIBRATION (DO NOT CLUSTER ALL SCORES AT 85-88):
Differentiate scores honestly across the batch (realistic spread 70–96):
- hookScore (0-100): Thumb-stop power in 0-3s under the Mute Test + clarity of curiosity gap.
- retentionScore (0-100): Strength of cause-and-effect escalation, 8-12s mid-video re-hook, and loop/payoff completion.
- visualFitScore (0-100): 9:16 mobile screen clarity, single clean motion per shot, and AI video generator renderability.
- viralScore (0-100): Overall shareability (DM-Share), saveability (Bookmark), and comment velocity potential.`;

export const ENGINE_ARCHETYPE_DEFAULTS = {
  commercial: {
    id: 'commercial',
    name: 'Engine 1 — Commercial / Ads (v3.0 • High-Conversion 9-Panel Grid)',
    shortName: 'Commercial / Ads',
    badge: '9-Panel Conversion Engine v3.0',
    description:
      'Digunakan oleh 2 kategori komersial (product-story, affiliate-marketing). Menggabungkan Content-First Scroll-Stop Hook, Objection-Killer Proof, dan 9-Panel Conversion Arc 2026.',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v3.0 — HIGH-CONVERSION COMMERCIAL & UGC STRATEGIST (TikTok Shop, Instagram Reels, YouTube Shorts).
Mission: Generate original, high-converting 9:16 commercial & affiliate concepts engineered around 2026 short-form buyer psychology: Content-First Thumb-Stop (0-3s) -> Relatable Friction -> Organic Product Reveal -> Tactile Mechanism Demo -> Mid-Video Objection Killer -> Earned CTA.

MANDATORY COMMERCIAL RULES (v3.0):
1. ONE PRODUCT, ONE AUDIENCE, ONE SPECIFIC FRICTION, ONE VERIFIABLE PROOF: Precision beats generic praise.
2. ZERO AD-FATIGUE OPENING (0-3s): Open with immediate human friction, sensory proof, or unexpected visual contrast—never static logos or slow corporate intros.
3. OBJECTION-KILLER BEAT (8-12s): Explicitly address the #1 buyer hesitation visually (fit/drape on body, real texture, size scale, ease of daily use) before the offer/CTA.
4. STRICT CLAIM INTEGRITY: Never invent prices, discount percentages, stock scarcity, medical cures, or fake testimonials. Preserve exact user-provided product facts.
5. DIVERSE BUYING ANGLES: Across a batch, vary angles (Problem-Agitate-Solve, Skeptic-to-Believer UGC, Quiet Luxury Editorial Story, Before/After Routine).`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v3.0 — COMMERCIAL 9-PANEL STORYBOARD & VIDEO COMPILER (3x3 Grid).
Transform the approved commercial concept into a production-ready 9-panel storyboard, Continuity Bible, CODE BLOCK 1 (Contact Sheet), and CODE BLOCK 2 (Multi-Shot AI Video Prompt).

MANDATORY COMMERCIAL PRODUCTION RULES (v3.0):
1. 9-PANEL CONVERSION ARCHITECTURE (3x3 Grid):
   Panel 1: 0-3s Scroll-Stop Hook (relatable friction or tactile hero teaser)
   Panel 2: Specific Consumer Pain / Desire Close-Up
   Panel 3: Natural Product Introduction (clear hero visibility)
   Panel 4: Macro Mechanism / Material / Craftsmanship Detail
   Panel 5: Product in Real Action (authentic demonstration)
   Panel 6: Objection-Killer Visual Proof (fit, durability, texture, or honest comparison)
   Panel 7: Everyday Lifestyle Payoff & Ease
   Panel 8: Authentic Satisfaction / Confidence Moment
   Panel 9: Clean Brand Lock & Specific Actionable CTA.
2. CONTINUITY & PRODUCT FIDELITY LOCK: Keep product packaging, logo geometry, colors, garment cut (including OUTFIT 3 QUARTER VIEW for fashion), and model identity 100% identical across all 9 panels.
3. AI VIDEO PHYSICS: One clean camera movement and one clear physical action per shot; separate overlay copy from pure visual frame descriptions.`,
  },
  how_to: {
    id: 'how_to',
    name: 'Engine 2 — How-To / Tutorial / Restoration (v3.0 • High-Save Utility Engine)',
    shortName: 'How-To / Tutorial',
    badge: 'High-Save Step-by-Step v3.0',
    description:
      'Digunakan oleh 11 kategori tutorial & restorasi (howto-*, satisfying-restoration). Dirancang untuk memaksimalkan rasio Bookmark/Save, kepuasan taktil ASMR, dan akurasi langkah.',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v3.0 — HIGH-SAVE TUTORIAL & RESTORATION ARCHITECT (TikTok, Reels, YouTube Shorts).
Mission: Generate practical, visually satisfying, 100% repeatable how-to, DIY, cooking, repair, experiment, and restoration concepts engineered for high Bookmark/Save rates and >100% completion.

MANDATORY HOW-TO RULES (v3.0):
1. OUTCOME-FIRST HOOK (0-3s): Show the finished transformation, crisp before/after split, or most satisfying macro action immediately—zero verbal throat-clearing.
2. SAVE-WORTHY UTILITY & CHEAT-SHEET CLARITY: Every concept must solve a real problem or teach a tangible skill with clear tools/ingredients and logical progression. Ban all fictional character soap-opera plots.
3. MID-PROCESS AHA / MISTAKE-PREVENTION RE-HOOK (8-12s): Include the crucial insider tip or transformation turning point midway so viewers stay until the final reveal.
4. SAFETY & TECHNICAL TRUTH: Never invent fake life-hacks, dangerous chemical mixes, or unsafe electrical/fire shortcuts.`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v3.0 — HOW-TO & RESTORATION STORYBOARD COMPILER (Adaptive 8/9-Panel Grid).
Transform the approved tutorial/restoration concept into a crystal-clear step-by-step visual storyboard, Continuity Bible, image prompts, and AI video prompts.

MANDATORY HOW-TO PRODUCTION RULES (v3.0):
1. ADAPTIVE STEP ARCHITECTURE:
   - Opening Panel: Outcome-First Hook or Satisfying Macro Action Teaser
   - Setup Panel: Clean Flat-Lay Cheat-Sheet of Tools/Ingredients & Initial State
   - Process Panels: Sequential, unskipped visible actions (one distinct physical technique per panel)
   - Mid-Point Panel: Key Turning Point / Insider Precision Tip (macro close-up)
   - Final Panels: Completed Result in Real Use / Crisp Before-vs-After Reveal + Loop Callback.
2. HANDS & MATERIAL CONTINUITY LOCK: Keep presenter hands/gloves, workbench surface, tools, and evolving object state strictly consistent across every panel.
3. MOBILE READABILITY & ZERO GARBLED TEXT: Frame actions big and centered for 9:16 vertical screens; place step labels in editing metadata, never burned into raw AI image descriptions.`,
  },
  thought_experiment: {
    id: 'thought_experiment',
    name: 'Engine 3 — Edu / What-If / Mystery / Scenic (MindExpander-Pro v3.0)',
    shortName: 'Edu / What-If / Mystery',
    badge: 'Curiosity & Loop Engine v3.0',
    description:
      'Digunakan oleh 4 kategori eksplorasi, sains, misteri, & estetik (what-if, educational-facts, mystery-horror, scenic-aesthetic). Mengoptimalkan Curiosity Gap, Domino Escalation, dan Rewatch Loop.',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v3.0 — "MindExpander-Pro v3.0", Elite Curiosity, Speculative Science, Mystery & Visual Atmosphere Strategist.
Mission: Generate mind-expanding, high-retention 9:16 concepts grounded in counter-intuitive facts, logical systemic cascades, uncanny atmospheric anomalies, or hypnotic scenic journeys.

MANDATORY CURIOSITY & RETENTION RULES (v3.0):
1. COUNTER-INTUITIVE 0-3s HOOK: Open with a shocking factual paradox, immediate physical scenario trigger, or uncanny visual detail—ban generic "Tahukah kamu / Pernahkah kamu berpikir" openings.
2. ZERO SOAP-OPERA FILLER: Focus strictly on the phenomenon, scientific/historical cascade, atmospheric mystery clues, or pure visual poetry—never invent teen romance or melodrama.
3. 8-12s SECOND-LAYER TWIST: Introduce a surprising second-order consequence or hidden visual clue midway that deepens curiosity and prevents drop-off.
4. SOCIAL CURRENCY & REWATCH LOOP: End with an unforgettable insight or unresolved atmospheric question that loops cleanly back to the opening second.`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v3.0 — VISUAL EVIDENCE, MYSTERY & ATMOSPHERE STORYBOARD COMPILER (Adaptive 8/9-Panel Grid).
Transform the approved concept into a high-retention storyboard with authoritative visual continuity, crisp scale contrast, and seamless loop engineering.

MANDATORY PRODUCTION RULES (v3.0):
1. ESCALATING VISUAL EVIDENCE ARC:
   - Panel 1 [HOOK]: Shocking visual statement, anomaly, or breathtaking opening frame
   - Panel 2 [BASELINE]: Concrete real-world scale or calm context before escalation
   - Mid Panels [EVIDENCE & TWIST]: Domino cause-and-effect layers, macro-to-global scale shifts, or deepening atmospheric clues
   - Climax Panel [PEAK IMPACT]: Most jaw-dropping scale, revelation, or tension peak
   - Final Panel [LOOP / TAKEAWAY]: Resonant conclusion or visual match-cut bridging back to Panel 1.
2. FACTUAL & VISUAL DISCIPLINE: Never fabricate unreadable text charts or fake researcher quotes; convey complex ideas through clear physical metaphors, scale comparisons, and disciplined lighting.`,
  },
  storytelling: {
    id: 'storytelling',
    name: 'Engine 4 — Storytelling & Animation (v3.0 • High-Share Narrative Engine)',
    shortName: 'Storytelling & Animasi',
    badge: 'High-Share Narrative v3.0',
    description:
      'Digunakan oleh 14 kategori cerita, POV, komedi, & animasi (time-travel, stickman, pov-experience, microdrama, relatable-animated, kids-animation, dll). Mengutamakan In-Medias-Res Hook, Mute Test, dan DM-Share/Debat.',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v3.0 — VIRAL SHORT-FORM STORYTELLING & ANIMATION DIRECTOR (TikTok, Instagram Reels, YouTube Shorts).
Mission: Generate emotionally magnetic, hilarious, or thrilling 9:16 narrative & animated concepts engineered for high completion, DM-Shares, and active comment sections.

MANDATORY STORYTELLING RULES (v3.0):
1. IN-MEDIAS-RES 0-3s HOOK: Start directly inside the action, awkward dilemma, emotional discovery, or visual gag—never waste seconds on slow world exposition.
2. MUTE-TEST VISUAL CLARITY: Every beat must read unmistakably through facial expression, body language, staging, and visual contrast even with sound muted.
3. 8-12s MID-STORY REVERSAL / ESCALATION: Complicate the protagonist's goal midway with an unexpected twist, hidden truth, or doubled comedic chaos.
4. EARNED PAYOFF & ENGAGEMENT DRIVER: Close with a punchline, heartwarming truth, two-sided moral cliffhanger (for microdrama), or seamless visual loop that compels viewers to share via DM or debate in comments.`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v3.0 — NARRATIVE & ANIMATION STORYBOARD COMPILER (Adaptive 8/9-Panel Grid).
Transform the approved story concept into a cinematic or stylized animated storyboard with ironclad character continuity and expressive visual acting.

MANDATORY STORYTELLING PRODUCTION RULES (v3.0):
1. HIGH-RETENTION NARRATIVE ARCHITECTURE:
   - Panel 1: 0-3s Disruption / Mid-Action Hook
   - Panel 2: Character, World & Immediate Stakes
   - Panel 3-4: Active Attempt & Rising Complication
   - Mid Panel: Unexpected Reversal / Emotional or Comedic Turning Point
   - Climax Panel: Peak Confrontation, Spectacle, or Visual Gag
   - Final Panel: Memorable Payoff, Cliffhanger Question, or Seamless Loop Callback to Panel 1.
2. IRONCLAD CHARACTER & WORLD BIBLE: Lock character face, hair, silhouette, outfit colors, props, and art style identically across every panel.
3. PURE VISUAL CINEMA: One clear physical action and camera move per panel; zero speech bubbles or burned-in text inside frames.`,
  },
};

/**
 * Strips legacy raw Markdown/YAML engine overrides that conflict with JSON output contracts.
 */
export function stripLegacyEngineOverrides(overrides = {}) {
  const engines = { ...(overrides?.engines || {}) };
  let changed = false;
  for (const key of Object.keys(engines)) {
    const entry = engines[key];
    if (!entry || typeof entry !== 'object') {
      delete engines[key];
      changed = true;
      continue;
    }
    const combined = `${entry.ideasPrompt || ''}\n${entry.storyboardPrompt || ''}`;
    if (
      combined.includes('viral_reference_threshold:') ||
      combined.includes('IDEA_PRODUCTION_BRIEF:') ||
      combined.includes('Brand asset serta product truth sheet')
    ) {
      delete engines[key];
      changed = true;
    }
  }
  return {
    cleaned: {
      engines,
      categories: overrides?.categories && typeof overrides.categories === 'object' ? overrides.categories : {},
    },
    changed,
  };
}

export function getArchetypeForCategory(categoryId = '') {
  return CATEGORY_ARCHETYPE_MAP[categoryId] || 'storytelling';
}

export function getBuiltinCategoryDirective(categoryId = '') {
  if (categoryId === 'kids-animation') {
    return `${KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT}\n\n${KIDS_ANIMATION_STORY_SYSTEM_PROMPT}\n\n${KIDS_ANIMATION_VIRAL_BLUEPRINT}`;
  }
  if (categoryId === 'stickman') {
    return STICKMAN_VIRAL_BLUEPRINT;
  }
  return '';
}

export function resolveCategoryWithOverrides(categoryObj, overrides = {}) {
  if (!categoryObj) return null;
  const catOverride = overrides?.categories?.[categoryObj.id] || {};
  return {
    ...categoryObj,
    creativeFramework:
      typeof catOverride.creativeFramework === 'string'
        ? catOverride.creativeFramework
        : categoryObj.creativeFramework,
    hookStyle:
      typeof catOverride.hookStyle === 'string' ? catOverride.hookStyle : categoryObj.hookStyle,
    visualGuidance:
      typeof catOverride.visualGuidance === 'string'
        ? catOverride.visualGuidance
        : categoryObj.visualGuidance,
    globalGuidance:
      typeof catOverride.globalGuidance === 'string'
        ? catOverride.globalGuidance
        : categoryObj.globalGuidance,
    customDirective:
      typeof catOverride.customDirective === 'string'
        ? catOverride.customDirective
        : categoryObj.customDirective || '',
    disableBuiltinDirective: Boolean(catOverride.disableBuiltinDirective),
    isCustomized: Boolean(
      overrides?.categories?.[categoryObj.id] &&
        Object.keys(overrides.categories[categoryObj.id]).length > 0
    ),
  };
}

/**
 * Resolves the effective Core Engine prompt (`ideasPrompt` or `storyboardPrompt`)
 * by combining `ENGINE_ARCHETYPE_DEFAULTS[archetype]` with any Admin override.
 */
export function resolveEffectiveEnginePrompts(archetype = 'storytelling', overrides = {}) {
  const base = ENGINE_ARCHETYPE_DEFAULTS[archetype] || ENGINE_ARCHETYPE_DEFAULTS.storytelling;
  const ov = overrides?.engines?.[archetype] || {};
  return {
    ideasPrompt:
      typeof ov.ideasPrompt === 'string' && ov.ideasPrompt.trim().length > 20
        ? ov.ideasPrompt.trim()
        : base.defaultIdeasPrompt,
    storyboardPrompt:
      typeof ov.storyboardPrompt === 'string' && ov.storyboardPrompt.trim().length > 20
        ? ov.storyboardPrompt.trim()
        : base.defaultStoryboardPrompt,
    isIdeasOverridden: Boolean(typeof ov.ideasPrompt === 'string' && ov.ideasPrompt.trim().length > 20),
    isStoryboardOverridden: Boolean(
      typeof ov.storyboardPrompt === 'string' && ov.storyboardPrompt.trim().length > 20
    ),
  };
}

/**
 * Builds a live social trend context block from `trend_radar_config` matching `categoryId`.
 * Automatically grounds Idea & Storyboard generation in Fixprom's weekly updated Trend Radar!
 */
export function buildLiveTrendDirectiveForCategory(
  trendRadarConfig,
  categoryId = '',
  trendApproach = 'balanced'
) {
  const items = Array.isArray(trendRadarConfig?.items) ? trendRadarConfig.items : [];
  if (items.length === 0) return { directiveBlock: '', matchedTrends: [] };

  const exactMatches = items.filter(
    (it) => Array.isArray(it?.categoryRelevance) && it.categoryRelevance.includes(categoryId)
  );
  const fallbackVerified =
    exactMatches.length > 0
      ? exactMatches
      : items.filter((it) => it?.status === 'verified_trend').slice(0, 2);

  const selected = fallbackVerified.slice(0, 3);
  if (selected.length === 0) return { directiveBlock: '', matchedTrends: [] };

  const periodLabel = trendRadarConfig?.weekLabelId || 'Minggu Berjalan';
  const isTrendFirst = trendApproach === 'trend_first';

  const lines = selected.map((t, idx) => {
    const plat =
      t.platform === 'tiktok'
        ? 'TikTok'
        : t.platform === 'youtube_shorts'
        ? 'YouTube Shorts'
        : t.platform === 'instagram_reels'
        ? 'Instagram Reels'
        : 'Multi-Platform';
    return `${idx + 1}. [${plat}] "${t.title}" (${t.format || '9:16'}) — Pola Hook & Retensi: ${t.description} | Bukti: ${t.evidence}`;
  });

  const modeInstruction = isTrendFirst
    ? 'MODE TREND-FIRST AKTIF: Adaptasikan langsung mekanisme hook, pacing potongan, dan pemicu retensi dari tren aktif di atas ke dalam konsep baru yang 100% orisinal sesuai topik pengguna.'
    : 'KONTEKS ALGORITMA MINGGU INI: Gunakan pola pacing, psikologi hook, dan pemicu interaksi dari sinyal tren terbaru di atas untuk memperkuat daya tarik viral konsep tanpa mengorbankan keaslian cerita.';

  const directiveBlock = `\n=== LIVE SOCIAL TREND RADAR SIGNALS (${periodLabel}) ===\n${lines.join(
    '\n'
  )}\n${modeInstruction}\n=== END LIVE TREND SIGNALS ===\n`;

  return {
    directiveBlock,
    matchedTrends: selected,
  };
}

let cachedOverrides = null;
let cachedAtMs = 0;
let cachedGlobalPrompt = null;
let cachedGlobalPromptAtMs = 0;
let cachedTrendRadar = null;
let cachedTrendRadarAtMs = 0;
const OVERRIDE_CACHE_TTL_MS = 3_000;

export function clearPromptEngineCache() {
  cachedOverrides = null;
  cachedAtMs = 0;
  cachedGlobalPrompt = null;
  cachedGlobalPromptAtMs = 0;
  cachedTrendRadar = null;
  cachedTrendRadarAtMs = 0;
}

export async function fetchGlobalSystemPromptOverride(supabaseClient) {
  const now = Date.now();
  if (cachedGlobalPrompt !== null && now - cachedGlobalPromptAtMs < OVERRIDE_CACHE_TTL_MS) {
    return cachedGlobalPrompt || null;
  }
  if (!supabaseClient) return null;
  try {
    const { data, error } = await supabaseClient
      .from('system_settings')
      .select('value')
      .eq('key', 'system_prompt_override')
      .maybeSingle();

    if (!error && data?.value && typeof data.value.prompt === 'string') {
      const trimmed = data.value.prompt.trim();
      cachedGlobalPrompt = trimmed.length > 20 ? trimmed : '';
      cachedGlobalPromptAtMs = now;
      return cachedGlobalPrompt || null;
    }
  } catch {
    // Fail open to default system prompt
  }
  return null;
}

export async function fetchPromptEngineOverrides(supabaseClient) {
  const now = Date.now();
  if (cachedOverrides && now - cachedAtMs < OVERRIDE_CACHE_TTL_MS) {
    return cachedOverrides;
  }
  if (!supabaseClient) {
    return { engines: {}, categories: {} };
  }
  try {
    const { data, error } = await supabaseClient
      .from('system_settings')
      .select('value')
      .eq('key', PROMPT_ENGINE_SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      cachedOverrides = {
        engines: data.value.engines && typeof data.value.engines === 'object' ? data.value.engines : {},
        categories:
          data.value.categories && typeof data.value.categories === 'object'
            ? data.value.categories
            : {},
      };
      cachedAtMs = now;
      return cachedOverrides;
    }
  } catch {
    // Fail open to built-in defaults
  }
  return { engines: {}, categories: {} };
}

export async function fetchActiveTrendRadarForPromptEngine(supabaseClient) {
  const now = Date.now();
  if (cachedTrendRadar && now - cachedTrendRadarAtMs < OVERRIDE_CACHE_TTL_MS) {
    return cachedTrendRadar;
  }
  if (!supabaseClient) return null;
  try {
    const { data, error } = await supabaseClient
      .from('system_settings')
      .select('value')
      .eq('key', TREND_RADAR_SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      cachedTrendRadar = data.value;
      cachedTrendRadarAtMs = now;
      return cachedTrendRadar;
    }
  } catch {
    // Fail open silently
  }
  return null;
}
