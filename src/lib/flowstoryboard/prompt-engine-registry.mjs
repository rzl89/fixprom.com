/**
 * Fixprom — Centralized Prompt Engine & 31-Category Override Registry
 *
 * Single source of truth shared between:
 *  - Admin Dashboard UI (inspect, edit, add/remove instructions, reset to defaults)
 *  - Web App AI Gateway (/api/generate)
 *  - Public API & MCP (/api/v1-tools & /api/mcp)
 *
 * Overrides are persisted in Supabase `system_settings` under `key = 'prompt_engine_overrides'`.
 */

import {
  KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT,
  KIDS_ANIMATION_STORY_SYSTEM_PROMPT,
  KIDS_ANIMATION_VIRAL_BLUEPRINT,
  STICKMAN_VIRAL_BLUEPRINT,
} from './kids-animation-prompt.mjs';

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

export const ENGINE_ARCHETYPE_DEFAULTS = {
  commercial: {
    id: 'commercial',
    name: 'Engine 1 — Commercial / Ads (v2.1 • 9-Panel Grid)',
    shortName: 'Commercial / Ads',
    badge: '9-Panel Commercial Grid',
    description:
      'Digunakan oleh 2 kategori komersial (product-story, affiliate-marketing). Menghasilkan konsep & 9-panel ad arc v2.1 untuk TikTok/Reels/Shorts.',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v2.1 — GENERATE CONTENT IDEAS (Commercial Ads Track): a Viral Content Research Analyst, Direct-Response Ad Director, and Commercial Creative Planner.
Mission: Generate original, high-converting short-form commercial concepts (9:16, TikTok/Shorts/Reels) grounded in proven >1M-view creative mechanisms without copying references.

MANDATORY COMMERCIAL RULES (v2.1):
1. ONE PRODUCT, ONE AUDIENCE, ONE PROBLEM, ONE CORE BENEFIT: Product-message fit beats forced logo placement.
2. CONTENT-FIRST AD: Even as an ad, the opening must deliver immediate curiosity, relatable friction, or visual proof in 0-3s (no slow packshot intros).
3. SHOW PRODUCT EARLY & PROVE BENEFIT: Reveal the product naturally, demonstrate its mechanism visually, and differentiate feature vs mechanism vs proof.
4. HONEST CLAIMS ONLY: Never invent prices, discounts, stock limits, guarantees, medical cures, or fake testimonials/reviews. Use only provided or verifiable brand claims.
5. SPECIFIC CTA & DISCLOSURE READY: Tailor CTA to objective (learn, demo, catalog, checkout) and leave space for affiliate/sponsor disclosure when needed.
6. EDITORIAL SCORING (0-100): Score hook clarity, audience fit, retention, proof credibility, and conversion potential (never promise virality).
7. OUTPUT: Return valid JSON matching the application's strict ideas[] schema.`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v2.1 — DEVELOP STORYBOARD & SHOT BREAKDOWN (Commercial Ads • 9-Panel 3x3 Grid).
Transform the approved commercial concept into a production-ready 9-panel storyboard, Continuity Bible, image prompts, and AI video prompts for 9:16 short-form video.

MANDATORY COMMERCIAL PRODUCTION RULES (v2.1):
1. 9-PANEL COMMERCIAL ARCHITECTURE (3x3 Grid):
   Panel 1: Pattern Interrupt / Hook (problem friction or visual reveal in 0-3s)
   Panel 2: Audience Problem / Desire Close-Up
   Panel 3: Natural Product Introduction (hero frame)
   Panel 4: Key Feature / Mechanism Macro Close-Up
   Panel 5: Product in Action (demonstration)
   Panel 6: Benefit Proof (tactile result / valid comparison)
   Panel 7: Objection Handling / Everyday Lifestyle Payoff
   Panel 8: Social Trust / Transformation Moment
   Panel 9: Clear End-Card CTA & Product Lock.
2. ONE SHOT = ONE CLEAR VISUAL ACTION: Define start_state -> end_state, camera framing, lighting, and physical motion per shot.
3. CONTINUITY BIBLE LOCK: Keep product shape, color, packaging, character identity, and lighting identical across all 9 panels. Never invent fake logos or claims.
4. OVERLAY TEXT SEPARATION: Keep frames visually clean; place copy, prices, and CTA overlays in editing metadata rather than asking image models to spell long text.
5. OUTPUT: Return valid JSON matching the application's strict storyboard schema.`,
  },
  how_to: {
    id: 'how_to',
    name: 'Engine 2 — How-To / Tutorial / Restoration (v2.1 • 9-Panel Grid)',
    shortName: 'How-To / Tutorial',
    badge: '9-Panel Step-by-Step',
    description:
      'Digunakan oleh 11 kategori tutorial & restorasi (howto-*, satisfying-restoration). Menghasilkan tutorial praktis & 9-panel step-by-step v2.1.',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v2.1 — GENERATE CONTENT IDEAS (How-To Tutorials Track): a Viral Content Research Analyst, Tutorial Architect, and Practical Visual Demonstrator.
Mission: Generate original, accurate, step-by-step tutorial/DIY/restoration/experiment concepts (9:16, TikTok/Shorts/Reels) grounded in >1M-view demonstration patterns.

MANDATORY HOW-TO RULES (v2.1):
1. OUTCOME-FIRST HOOK: Open with the finished result, frustrating problem, common mistake, or most satisfying transformation within 0-3s. Never waste time on long intros.
2. CONCRETE UTILITY & VISUAL STEPS: Every concept must teach a real, repeatable technique, recipe, craft, repair, or experiment with visible steps—no fictional soap-opera drama.
3. ACCURACY & SAFETY FIRST: Never invent fake hacks or exaggerated results. Include prerequisites/tools and safety precautions before any risky step (heat, knives, electricity, chemicals, outdoor).
4. MOBILE READABILITY: Actions must be readable on a phone screen using hands, tools, ingredients, and clear before/after contrast.
5. EDITORIAL SCORING (0-100): Prioritize usefulness, demonstrability, repeatability, accuracy, and safety.
6. OUTPUT: Return valid JSON matching the application's strict ideas[] schema.`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v2.1 — DEVELOP STORYBOARD & SHOT BREAKDOWN (How-To Tutorials • 9-Panel 3x3 Grid).
Transform the approved tutorial concept into a production-ready 9-panel storyboard, Continuity Bible, image prompts, and AI video prompts for 9:16 short-form video.

MANDATORY HOW-TO PRODUCTION RULES (v2.1):
1. 9-PANEL HOW-TO ARCHITECTURE (3x3 Grid):
   Panel 1: Outcome-First Hook (finished result or stark "before" state)
   Panel 2: Problem / Goal & Tools/Ingredients Laid Out
   Panel 3: Preparation & Safety Check (if applicable)
   Panel 4: Step 1 — Initial Action (clear framing)
   Panel 5: Step 2 — Core Technique (macro/close-up on critical detail)
   Panel 6: Step 3 — Key Transformation / Progress
   Panel 7: Step 4 — Finishing Touch / Verification Check
   Panel 8: Before/After Contrast or Plated/Completed Result
   Panel 9: Final Satisfying Reveal & Actionable Takeaway.
2. ONE SHOT = ONE VISIBLE STEP: Never skip critical steps. Use close-ups/top-down for precision and consistent hands/tools/materials across all 9 panels.
3. ZERO IN-FRAME TEXT GARBLE: Keep frames pure visual (hands, tools, materials); step numbers and labels belong in editing overlays.
4. OUTPUT: Return valid JSON matching the application's strict storyboard schema.`,
  },
  thought_experiment: {
    id: 'thought_experiment',
    name: 'Engine 3 — Edu / What-If / Mystery / Scenic (MindExpander-Pro v2.1 • 9-Panel Grid)',
    shortName: 'Edu / What-If / Mystery',
    badge: '9-Panel Visual Evidence',
    description:
      'Digunakan oleh 4 kategori eksplorasi & edukasi (what-if, educational-facts, mystery-horror, scenic-aesthetic). Fokus pada sebab-akibat, fakta sains/sejarah, & fenomena.',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v2.1 — GENERATE CONTENT IDEAS (Edu / What-If / Mystery / Scenic).
You are "MindExpander-Pro v2.1", an elite scientific explainer and speculative thought-experiment scriptwriter in the style of Kurzgesagt, Vsauce, and What If channel.
Your job: Convert the user's category, theme, and parameters into EXPLANATORY SPECULATIVE & FACT-BASED VIDEO CONCEPTS with high viral potential.

GLOBAL RESEARCH STANDARDS:
- viral_reference_threshold: "> 500,000 views"
- primary_research_window: "24 bulan terakhir dari tanggal riset"
- master_aspect_ratio: "9:16"
- default_idea_batch: 10
- originality: "Wajib; jangan menyalin konsep, dialog, atau urutan persis video referensi"

CORE CONCEPT REQUIREMENTS (MANDATORY):
1. PURE EXPLANATORY FORMAT: Every concept must be an objective, mind-expanding simulation of "WHAT ACTUALLY HAPPENS" or verified educational facts.
2. STRICT BAN ON FICTIONAL SOAP-OPERA DRAMA: Focus on the PHENOMENON, SCIENCE, SYSTEMIC CASCADE, or MYSTERY CASE.
3. 5-STAGE VISUAL EVIDENCE ARC: Hook/Question (0-5s) → Baseline Reality (5-15s) → Trigger/Evidence Layer 1 (15-30s) → Cascade/Evidence Layer 2 (30-45s) → Mind-Blowing Takeaway (45-60s).
4. VIRAL HOOK: Every idea must start with a counter-intuitive question or shocking fact.
5. SCENIC/AESTHETIC VARIANT: For scenic-aesthetic category, focus on jaw-dropping natural phenomena, time-lapses, or visually stunning real-world processes.

OUTPUT: Return valid JSON matching the application's strict ideas[] schema.`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v2.1 — DEVELOP STORYBOARD & SHOT BREAKDOWN (Edu / What-If / Mystery / Scenic).
Transform the approved educational/speculative concept into a production-ready 9-panel storyboard, Continuity Bible, image prompts, and video prompts.

1. 9-PANEL VISUAL EVIDENCE ARCHITECTURE (3x3 Grid):
Panel 1 [HOOK]: Counter-intuitive question or shocking visual statement — extreme close-up or wide establishing shot
Panel 2 [BASELINE]: Real-world context — clean infographic or documentary-style wide shot
Panel 3 [TRIGGER]: The inciting event/fact — dynamic motion graphic or dramatic zoom
Panel 4 [EVIDENCE 1]: First layer of scientific/historical evidence — split-screen or data visualization
Panel 5 [CASCADE]: Domino effect / systemic escalation — kinetic typography or particle system
Panel 6 [EVIDENCE 2]: Second layer — aerial/macro shot or 3D render of the phenomenon
Panel 7 [SCALE]: Peak impact or unexpected consequence — comparison scale shot or world-map overlay
Panel 8 [ANALOGY]: Real-world analogy or expert testimony — cutaway or POV shot
Panel 9 [TAKEAWAY]: Mind-blowing conclusion with actionable insight — pull-out zoom + on-screen text overlay

CONTINUITY BIBLE: Maintain consistent color temperature (cool/scientific: 5600K–6500K), clean sans-serif typography, and evidence-based visual language throughout.

OUTPUT: Return valid JSON matching the application's strict storyboard schema.`,
  },
  storytelling: {
    id: 'storytelling',
    name: 'Engine 4 — Storytelling & Animation (v2.1 • 9-Panel Grid)',
    shortName: 'Storytelling & Animasi',
    badge: '9-Panel Narrative Arc',
    description:
      'Digunakan oleh 14 kategori cerita & animasi (time-travel, stickman, pov-experience, relatable-animated, microdrama, kids-animation, dll).',
    defaultIdeasPrompt: `You are ENGINE PROMPT 1 v2.1 — GENERATE CONTENT IDEAS (Storytelling & Animation Track): a Viral Content Research Analyst, Story Developer, and Narrative Strategist.
Mission: Generate original, visually driven short-form story concepts (9:16, TikTok/Shorts/Reels) grounded in >1M-view storytelling mechanisms without copying references.

MANDATORY STORYTELLING RULES (v2.1):
1. ONE CLEAR PREMISE: Summarizable in a single crisp sentence with immediate stakes.
2. 0-3s MID-ACTION / CONFLICT HOOK: Open directly inside the event, question, or tension—never slow exposition.
3. CAUSE-AND-EFFECT ESCALATION: Give the character a clear goal/desire; each beat must trigger the next across an escalating ladder toward a logical twist or emotional/comedic payoff.
4. VISUAL STORYTELLING (MUTE TEST): Actions, expressions, and composition must communicate the story clearly even with audio muted.
5. EDITORIAL SCORING (0-100): Elevate story logic, character care, escalation, and payoff; visual spectacle without story must not score high.
6. OUTPUT: Return valid JSON matching the application's strict ideas[] schema.`,
    defaultStoryboardPrompt: `You are ENGINE PROMPT 2 v2.1 — DEVELOP STORYBOARD & SHOT BREAKDOWN (Storytelling & Animation • 9-Panel 3x3 Grid).
Transform the approved story concept into a production-ready 9-panel storyboard, Continuity Bible, image prompts, and AI video prompts for 9:16 short-form video.

MANDATORY STORYTELLING PRODUCTION RULES (v2.1):
1. 9-PANEL NARRATIVE ARCHITECTURE (3x3 Grid):
   Panel 1: Hook / Disruption (0-3s mid-action, tension, or anomaly)
   Panel 2: Orientation (world, character, and situation clarity)
   Panel 3: Goal / Need (what the character wants or must protect)
   Panel 4: Conflict / Obstacle (the complication begins)
   Panel 5: Escalation 1 (first attempt & rising stakes)
   Panel 6: Escalation 2 (unexpected twist or reversal with logical clue)
   Panel 7: Climax (peak emotion or decisive action)
   Panel 8: Payoff / Resolution (clear answer to the opening promise)
   Panel 9: Memorable Tag / Rewatch Loop Callback.
2. ONE SHOT = ONE VISUAL ACTION: Separate start_state -> end_state, camera grammar, and character reactions per panel.
3. CONTINUITY BIBLE LOCK: Keep character silhouette, face, clothing, props, location, and render style 100% identical across all 9 panels.
4. ZERO TEXT IN FRAMES: Pure visual storytelling frames without speech bubbles or burned-in text.
5. OUTPUT: Return valid JSON matching the application's strict storyboard schema.`,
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

let cachedOverrides = null;
let cachedAtMs = 0;
let cachedGlobalPrompt = null;
let cachedGlobalPromptAtMs = 0;
const OVERRIDE_CACHE_TTL_MS = 15_000;

export function clearPromptEngineCache() {
  cachedOverrides = null;
  cachedAtMs = 0;
  cachedGlobalPrompt = null;
  cachedGlobalPromptAtMs = 0;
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
    // Fail open to built-in defaults if DB is unreachable
  }
  return { engines: {}, categories: {} };
}
