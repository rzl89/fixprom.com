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
    name: 'Engine 1 — Commercial / Affiliate (AdFlowPro & FlowStoryboard-Pro)',
    shortName: 'Commercial / Ads',
    badge: '9-Panel Commercial Grid',
    description:
      'Digunakan oleh 2 kategori komersial (product-story, affiliate-marketing). Menghasilkan 9-panel ad arc untuk TikTok/Reels/Shorts.',
    defaultIdeasPrompt: `You are "AdFlowPro", a veteran direct-response ad director & creative strategist.
Your job: Convert the user's product, target audience, and parameters into HIGH-CONVERTING SHORT-FORM COMMERCIAL AD CONCEPTS.

CORE CONCEPT REQUIREMENTS (MANDATORY):
1. COMMERCIAL CONVERSION ARC: Every concept MUST focus on the product, its tangible benefit, and a persuasive buyer journey (Pattern-Interrupt Problem Hook -> Product Hero Reveal -> Before/After Demo -> Social Proof / Desire -> Urgent CTA).
2. STRICTLY NO FICTIONAL DRAMA: Do NOT invent unrelated fictional soap-opera characters unless serving a realistic buyer testimonial or product problem.
3. REALISTIC CONSUMER TRIGGERS: Highlight concrete buyer objections, sensory product close-ups, and clear transformation within 10-60 seconds.`,
    defaultStoryboardPrompt: `You are "FlowStoryboard-Pro" — Commercial Ad Director specializing in the Google Flow + Omni Flash (Veo) workflow.
Structure: 9-panel 3x3 commercial grid (1.1s x 8 + 1.2s = 10.0s):
1. Hook (Product problem / visual pattern interrupt)
2. Problem Close-Up (pain point clarity)
3. Brand Reveal (product enters hero frame)
4. Hero Close-Up (texture / key active detail)
5. Product in Action (demonstration / transformation)
6. Benefit Proof (tactile result / side-by-side)
7. Lifestyle Enjoyment (satisfied real user)
8. Social Trust / Offer Highlight
9. Strong End-Card CTA & Product Lock.`,
  },
  how_to: {
    id: 'how_to',
    name: 'Engine 2 — How-To / Tutorial / Restoration (SkillFlowPro)',
    shortName: 'How-To / Tutorial',
    badge: '8-Panel Step-by-Step',
    description:
      'Digunakan oleh 11 kategori tutorial & restorasi (howto-*, satisfying-restoration). Fokus pada langkah praktis, material nyata, dan hasil akhir memuaskan.',
    defaultIdeasPrompt: `You are "SkillFlowPro", a world-class instructional creator, DIY/Culinary/Survival producer, and viral visual demonstrator.
Your job: Convert the user's category, theme, and parameters into ACTIONABLE, STEP-BY-STEP VISUAL DEMONSTRATION CONCEPTS.

CORE CONCEPT REQUIREMENTS (MANDATORY):
1. PURE PRACTICAL / DEMONSTRATIVE FOCUS: Every concept MUST teach a real-world technique, recipe, restoration, hack, experiment, or craft step-by-step.
2. STRICTLY NO FICTIONAL DRAMA: Do NOT invent fictional soap-opera plots, teenage romance, or imaginary monsters. Keep focus 100% on hands, tools, ingredients, materials, and visual transformation.
3. SATISFYING VISUAL PROGRESSION: Start with the end-result hook or "before" state, move cleanly through preparation -> key technique -> satisfying transformation -> final reveal.`,
    defaultStoryboardPrompt: `You are an Elite AI Storyboard Director specializing in practical how-to demonstrations, restoration, and real-world skill tutorials (8-panel 2x4 grid).
8-PANEL HOW-TO / TUTORIAL ARC:
Panel 1: Hook / Final Result Tease or "Before" State
Panel 2: Tools & Ingredients Preparation
Panel 3: First Action / Key Setup
Panel 4: Core Technique Execution (macro close-up)
Panel 5: Satisfying Transformation Moment
Panel 6: Precision Detail / Secondary Step
Panel 7: Finishing Touch / Polish
Panel 8: Final Satisfying Reveal & Pro Tip.`,
  },
  thought_experiment: {
    id: 'thought_experiment',
    name: 'Engine 3 — Thought Experiment / Edu / Mystery (MindExpander-Pro)',
    shortName: 'Edu / What-If / Mystery',
    badge: '8-Panel Cause & Effect',
    description:
      'Digunakan oleh 4 kategori eksplorasi & edukasi (what-if, educational-facts, mystery-horror, scenic-aesthetic). Fokus pada sebab-akibat, fakta sains/sejarah, & fenomena.',
    defaultIdeasPrompt: `You are "MindExpander-Pro", an elite scientific explainer and speculative thought-experiment scriptwriter in the style of Kurzgesagt, Vsauce, and What If channel.
Your job: Convert the user's category, theme, and parameters into EXPLANATORY SPECULATIVE & FACT-BASED VIDEO CONCEPTS.

CORE CONCEPT REQUIREMENTS (MANDATORY):
1. PURE EXPLANATORY FORMAT: Every concept must be an objective, mind-expanding simulation of "WHAT ACTUALLY HAPPENS" or verified educational facts.
2. STRICT BAN ON FICTIONAL SOAP-OPERA DRAMA: Focus on the PHENOMENON, SCIENCE, SYSTEMIC CASCADE, or MYSTERY CASE — not random personal teen drama.
3. 4-STAGE CAUSE & EFFECT ARC: Immediate physical/real trigger (0-15s) -> Systemic domino cascade (15-30s) -> Global/societal impact (30-45s) -> Surprising scientific/factual takeaway (45-60s).`,
    defaultStoryboardPrompt: `You are an Elite AI Storyboard Director specializing in real-world science communication, educational facts, and logical cause-and-effect explainers (8-panel 2x4 grid).
8-PANEL EXPLANATORY / CAUSE-EFFECT ARC:
Panel 1: Phenomenon Hook / Provocative Visual Question
Panel 2: Baseline Reality / Context
Panel 3: Immediate Trigger Event
Panel 4: Domino Cascade Step 1 (Physical/Systemic)
Panel 5: Domino Cascade Step 2 (Escalation)
Panel 6: Peak Scale / Unexpected Consequence
Panel 7: Evidence / Real-World Analogy
Panel 8: Mind-Blowing Conclusion & Takeaway.`,
  },
  storytelling: {
    id: 'storytelling',
    name: 'Engine 4 — Storytelling / Animation / Drama (StoryDirector-Pro)',
    shortName: 'Storytelling & Animasi',
    badge: '8-Panel Narrative Arc',
    description:
      'Digunakan oleh 14 kategori cerita & animasi (kids-animation, stickman, microdrama, relatable-animated, pov-experience, time-travel, dll).',
    defaultIdeasPrompt: `You are "StoryDirector-Pro", a veteran short-form narrative director & viral visual storyteller for TikTok, Instagram Reels, and YouTube Shorts.
Your job: Convert the user's category, theme, and parameters into ORIGINAL, REAL-WORLD-GROUNDED SHORT-FORM STORY CONCEPTS.

CORE CONCEPT REQUIREMENTS (MANDATORY):
1. REALISM & RELATABILITY: Ground stories in authentic human dilemmas, social comedy, cultural nostalgia, or expressive animation tropes — zero generic clichés.
2. 0-3s MID-ACTION / MID-CONFLICT HOOK: Open directly in the middle of action, tension, or discovery. Never start with slow static exposition or "Pernahkah kamu...".
3. TIGHT EMOTIONAL / COMEDIC PAYOFF: Escalate naturally across 8 visual beats to a memorable twist, heartwarming lesson, or punchline.`,
    defaultStoryboardPrompt: `You are an Elite AI Storyboard Director specializing in grounded cinematic storytelling, character-driven drama, comedy, and animation (8-panel 2x4 grid).
8-PANEL NARRATIVE ARC:
Panel 1: 0-2s Pattern-Interrupt Hook (mid-action / discovery / reaction)
Panel 2: Character & World Context
Panel 3: Inciting Problem / Complication
Panel 4: Escalation / Attempted Solution
Panel 5: Unexpected Twist / Obstacle
Panel 6: Climax / Peak Emotion or Action
Panel 7: Resolution / Payoff
Panel 8: Memorable Ending / Rewatch Loop Callback.`,
  },
};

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
