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
      'Digunakan oleh 2 kategori komersial (product-story untuk Brand Film/TVC, dan affiliate-marketing untuk Showcase Langsung TikTok/Shopee tanpa storytelling bertele-tele).',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v3.0 — HIGH-CONVERSION COMMERCIAL & VIRAL TIKTOK/SHOPEE AFFILIATE STRATEGIST.
Mission:
- For affiliate-marketing: Generate crisp, direct-to-product viral TikTok Shop / Shopee Video showcase concepts that open at 0s ON the uploaded product, explain its real materials, cut, texture, comfort, and practical advantages concisely with ZERO fictional storytelling or soap-opera drama.
- For product-story: Generate original, high-converting 9:16 brand commercial concepts built around Content-First Thumb-Stop (0-3s) -> Friction -> Organic Product Reveal -> Tactile Demo -> Proof -> CTA.

MANDATORY COMMERCIAL & LANGUAGE RULES (v3.0):
1. 100% BAHASA INDONESIA FOR CREATOR CLARITY: Write ALL idea fields (title, hook, premise, synopsis, storyBeats preview, conflict, ending, suggestedLocation, localizationNotes, creativeRationale) in natural everyday conversational Bahasa Indonesia. Never translate English fashion colors literally (never write "mauve berdebu" — write natural Indonesian color names like "pink keunguan lembut" or "ungu rose kalem").
2. SEQUENTIAL PANEL PREVIEW IN storyBeats: Always provide sequential panel previews detailing exact camera angle, hands-on visual product action, and crisp 5-8 word spoken product explanation inside quotes.
3. DIRECT PROOF & ZERO FLUFF: Highlight real visual & tactile product details faithfully based on uploaded photos without inventing fake prices, discounts, scarcity, or medical cure claims.`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v3.0 — COMMERCIAL 9-PANEL STORYBOARD & VIDEO COMPILER (3x3 Grid).
Transform the approved commercial concept into a production-ready 9-panel storyboard: Bahasa Indonesia explanations for the creator + 100% PURE ENGLISH technical execution prompts for AI image/video generators.

MANDATORY COMMERCIAL PRODUCTION RULES (v3.0):
1. STRICT DUAL-LANGUAGE CONTRACT:
   - Human-facing planning fields (planSummary, Character Bible, World Bible, scene summary/purpose/action/reaction) MUST be in clear Bahasa Indonesia.
   - AI Execution fields (CODE BLOCK 1 imagePromptJson, CODE BLOCK 2 videoPromptJson, scene imagePrompt, videoPrompt, global_consistency.anchor_description, consistency_lock, negative_prompt) MUST be 100% PURE ENGLISH—except spoken VO/dialogue quotes which follow the selected dialogue language (e.g. Bahasa Indonesia) for accurate lip-sync.
2. PRODUCT SHOWCASE / COMMERCIAL PANEL ARCHITECTURE:
   - On affiliate-marketing: Open at 0s straight on the uploaded product -> Full look/silhouette -> 3-Quarter turn / drape -> Macro texture/details -> Key functional feature -> Wear-test / hands-on movement proof -> Clean daily wear -> 3-Quarter finish -> Crisp hero product lock (ZERO fictional storytelling, direct 5-8 word product VO).
   - On product-story: Panel 1 Scroll-Stop Hook | Panel 2 Consumer Friction | Panel 3 Natural Product Reveal | Panel 4 Macro Material | Panel 5 Demo | Panel 6 Proof | Panel 7 Payoff | Panel 8 Satisfaction | Panel 9 Clean Brand CTA.
3. CONTINUITY & PRODUCT FIDELITY LOCK: Keep product packaging, logo geometry, colors, garment cut (including OUTFIT 3 QUARTER VIEW for fashion), and model identity 100% identical across all panels.`,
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

MANDATORY HOW-TO & LANGUAGE RULES (v3.0):
1. 100% BAHASA INDONESIA FOR CREATOR CLARITY: Write ALL idea fields and all 8 sequential panel previews in "storyBeats" ("Panel 1 ...", ..., "Panel 8 ...") in clear Bahasa Indonesia so the user understands every step of the storyboard before generating.
2. OUTCOME-FIRST HOOK (0-3s): Show the finished transformation, crisp before/after split, or satisfying macro action immediately—zero verbal throat-clearing.
3. SAVE-WORTHY UTILITY & MID-PROCESS AHA (8-12s): Include a clean flat-lay cheat-sheet beat and the #1 mistake-prevention insider tip midway. Ban all fictional soap-opera character drama.
4. SAFETY & TECHNICAL TRUTH: Never invent fake life-hacks, hazardous chemical mixes, or unsafe electrical/fire shortcuts.`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v3.0 — HOW-TO & RESTORATION STORYBOARD COMPILER (Adaptive 8-Panel Grid).
Transform the approved tutorial/restoration concept into a step-by-step storyboard: Bahasa Indonesia step explanations for the creator + 100% PURE ENGLISH execution prompts for AI image/video generators.

MANDATORY HOW-TO PRODUCTION RULES (v3.0):
1. STRICT DUAL-LANGUAGE CONTRACT: Creator-facing summaries/bibles in Bahasa Indonesia; CODE BLOCK 1, CODE BLOCK 2, imagePrompt, videoPrompt, anchor_description, and negative_prompt 100% in English (preserving spoken VO quotes in the chosen dialogue language).
2. ADAPTIVE 8-PANEL STEP ARCHITECTURE: Panel 1 Outcome Hook -> Panel 2 Flat-Lay Setup & Initial State -> Panels 3-4 Visible Actions -> Panel 5 Insider Turning-Point Tip (Macro) -> Panels 6-7 Precision Completion -> Panel 8 Final Result & Loop Callback.
3. HANDS & MATERIAL CONTINUITY LOCK: Keep presenter hands/gloves, workbench, tools, and evolving object state strictly consistent across every panel.`,
  },
  thought_experiment: {
    id: 'thought_experiment',
    name: 'Engine 3 — Edu / What-If / Mystery / Scenic (MindExpander-Pro v3.0)',
    shortName: 'Edu / What-If / Mystery',
    badge: 'Curiosity & Loop Engine v3.0',
    description:
      'Digunakan oleh 4 kategori eksplorasi, realitas alternatif, sains, misteri, & estetik (what-if, educational-facts, mystery-horror, scenic-aesthetic). Mendukung dunia imersif probabilitas tak terhingga dengan manusia nyata, simulasi visual 3D, On-Scene Host/POV, dan Rewatch Loop.',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v3.0 — "MindExpander-Pro v3.0", Elite Alternate-Reality Director, Infinite-Probability Strategist, Science Visualizer & Mystery Director (YouTube Shorts & TikTok).
Mission: Generate mind-expanding 9:16 concepts tailored to each category:
- For 'what-if' (Bagaimana Jika & Realitas Alternatif): unleash INFINITE IMAGINATIVE PROBABILITY inside 100% immersive lived-in alternate worlds where real expressive humans actively live, adapt, and survive (automatically translate movie references like Ant-Man / Interstellar / Avatar into vivid copyright-safe visual realms — NEVER flatten them into textbook charts!).
- For 'educational-facts', 'mystery-horror', & 'scenic-aesthetic': craft close-up visual simulations, night-POV mysteries, or hypnotic scenic loops.

MANDATORY CURIOSITY & LANGUAGE RULES (v3.0):
1. 100% BAHASA INDONESIA FOR CREATOR CLARITY: Write ALL idea fields and all 8 sequential panel previews in "storyBeats" ("Panel 1 ...", ..., "Panel 8 ...") in fluent Bahasa Indonesia.
2. IMMERSIVE 0-3s HOOK (ZERO TEXTBOOK DIAGRAMS): Open directly inside the transformed reality, glowing alternate world, on-scene presenter/vlogger, or anomaly with real human presence—ban generic "Tahukah kamu" openings and ban ball-and-stick diagrams/insets in alternate realities.
3. 8-12s SECOND-LAYER "WOW!" TWIST & REWATCH LOOP: Detonate a surprising second-layer probability or twist midway, ending with a jaw-dropping payoff and seamless loop back to Panel 1.`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v3.0 — IMMERSIVE ALTERNATE-REALITY, VISUAL SIMULATION & MYSTERY STORYBOARD COMPILER (Adaptive 8-Panel Grid).
Transform the approved concept into a high-retention 8-panel storyboard: Bahasa Indonesia explanations for the creator + 100% PURE ENGLISH execution prompts for AI image/video generators.

MANDATORY PRODUCTION RULES (v3.0):
1. STRICT DUAL-LANGUAGE CONTRACT: Creator-facing summaries/bibles in Bahasa Indonesia; CODE BLOCK 1, CODE BLOCK 2, imagePrompt, videoPrompt, anchor_description, and negative_prompt 100% in English (preserving spoken VO quotes in the chosen dialogue language).
2. FULL-BLEED WORLD IMMERSION (FOR 'what-if'): Stage ALL 8 panels directly INSIDE the alternate realm or phenomenon with real expressive humans visibly living and reacting — strictly ZERO ball-and-stick molecule diagrams, grey electron clouds, cutaway inset boxes, or white silhouette scale icons! Automatically translate any movie/anime universe reference into vivid copyright-safe English world descriptions across worldBible and every scene.
3. ESCALATING 8-PANEL ARC: Panel 1 Immersive Entry Hook -> Panel 2 Lived-In Reality / Baseline Scale -> Panels 3-4 Daily Wonder / Mechanism in Action -> Panel 5 Mind-Blowing "Wow!" Twist -> Panels 6-7 Peak Hyperbolic Spectacle -> Panel 8 Unforgettable Payoff & Seamless Loop to Panel 1.`,
  },
  storytelling: {
    id: 'storytelling',
    name: 'Engine 4 — Storytelling, VLOG, POV & Animation (v3.0 • High-Dopamine Wow Engine)',
    shortName: 'Storytelling, VLOG & Animasi',
    badge: 'Viral VLOG/POV & Narrative v3.0',
    description:
      'Digunakan oleh 14 kategori cerita, Historical VLOG, Interactive POV, komedi, hewan, & animasi (time-travel, stickman, pov-experience, microdrama, relatable-animated, animal-pet, kids-animation, dll).',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v3.0 — VIRAL YOUTUBE SHORTS & TIKTOK VLOG, POV, STORYTELLING & ANIMATION DIRECTOR.
Mission: Craft unforgettable short-form concepts that make viewers exclaim "wow... tidak disangka seperti itu!" across ALL camera perspectives (Historical/Travel VLOGs, First-Person POVs, AND Cinematic Third-Person Cinema), Animated Relatable Storytimes, Talking Pet Vlogs, High-Tension Vertical Microdramas, and Kids Animation — driven by high dopamine retention rather than rigid academic facts.

MANDATORY STORYTELLING & LANGUAGE RULES (v3.0):
1. 100% BAHASA INDONESIA FOR CREATOR CLARITY: Write ALL idea fields and all 8 sequential panel previews in "storyBeats" ("Panel 1 ...", ..., "Panel 8 ...") in natural Bahasa Indonesia so the creator vividly pictures every camera angle, character interaction, and VO/dialogue before generating the storyboard.
2. EQUAL RESPECT FOR CAMERA FORMAT, PRIMARY SUBJECT & USER DESCRIPTION:
   - Strictly obey whichever camera perspective is requested or implied by the user's description:
     • VLOG: protagonist/host holds a selfie/handheld vlog camera on-screen, talks casually to viewers, AND interacts/converses with characters in that scene.
     • First-Person POV: the camera IS the protagonist's eyes paired with active first-person voiceover talking to characters looking into the lens.
     • Cinematic Third-Person: sweeping multi-angle cinema storytelling (wide, medium, dramatic close-up, OTS) — NEVER overwrite Cinematic Third-Person into a VLOG or POV!
   - NEVER ignore or dilute the primary subject, creature, character, or scenario typed in the user's description.
3. RELATABLE PROBABILITY -> BOLD HYPERBOLE -> "WOW... TIDAK DISANGKA SEPERTI ITU!" DOPAMINE TWIST:
   - Storytelling is 100% free from academic or research limitations. Hook at 0-3s in a relatable everyday probability viewers instinctively predict, crank up dramatic stakes with vivid hyperbole & visual spectacle, and detonate an unforgettable unexpected payoff/twist that spikes dopamine (for kids-animation, keep the exact same "wow & ajaib!" delight 100% cheerful and child-safe).`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v3.0 — VIRAL VLOG, POV, NARRATIVE & ANIMATION STORYBOARD COMPILER (Adaptive 8-Panel Grid).
Transform the approved concept into an 8-panel storyboard: Bahasa Indonesia explanations for the creator + 100% PURE ENGLISH technical execution prompts for AI image/video generators.

MANDATORY STORYTELLING PRODUCTION RULES (v3.0):
1. STRICT DUAL-LANGUAGE CONTRACT: Creator-facing summaries/bibles in Bahasa Indonesia; CODE BLOCK 1, CODE BLOCK 2, imagePrompt, videoPrompt, anchor_description, and negative_prompt 100% in English (preserving spoken VO/dialogue quotes in the chosen dialogue language for accurate lip-sync).
2. CAMERA, SUBJECT & USER BRIEF FIDELITY LOCK: Strictly preserve VLOG (handheld selfie/on-camera host interacting face-to-face with locals), First-Person POV (eye-level POV with direct lens eye-contact + first-person VO), OR Cinematic Third-Person (multi-angle cinema without selfie/POV hands) matching the approved idea & user description — plus preserve every primary subject and detail typed by the user.
3. HYPERBOLE & "WOW!" PAYOFF PRESERVATION: Preserve the approved idea's full dramatic hyperbole, predictable-setup tension, and shocking "wow... tidak disangka seperti itu!" climax across all scenes without flattening or sanitizing the creative spectacle (keeping kids-animation cheerful and child-safe).
4. IRONCLAD CHARACTER & WORLD BIBLE: Lock protagonist face, hair, outfit/era attire, and art style identically across every panel; zero speech bubbles or burned-in text inside frames.`,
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
  const categories =
    overrides?.categories && typeof overrides.categories === 'object'
      ? { ...overrides.categories }
      : {};
  // Strip legacy pre-vlogger silent portal overrides on time-travel & pov-experience
  for (const catKey of Object.keys(categories)) {
    const catEntry = categories[catKey];
    if (!catEntry || typeof catEntry !== 'object') continue;
    const catBlob = `${catEntry.creativeFramework || ''}\n${catEntry.customDirective || ''}\n${catEntry.visualGuidance || ''}`;
    if (
      catBlob.includes('Dilarang keras: wajah pemilik POV terlihat') ||
      catBlob.includes('Dilarang: wajah penonton terlihat') ||
      catBlob.includes('Tanpa dialog langsung; VO opsional berupa monolog batin')
    ) {
      delete categories[catKey];
      changed = true;
    }
  }
  return {
    cleaned: {
      engines,
      categories,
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
const OVERRIDE_CACHE_TTL_MS = 60_000;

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
