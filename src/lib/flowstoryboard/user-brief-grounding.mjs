/**
 * Fixprom — User Primary Brief Priority Lock & Scoped Scientific/Research Grounding
 *
 * Implements confirmed user behavior (A1–A4):
 * - A1: Hybrid integration when the user also picks a UI preset (e.g. Time Travel card or trope);
 *       100% user-brief setting/era when presets are on Auto; attached photos lock physical face/product.
 * - A2: 100% premise fidelity across ALL 2–5 generated idea cards (differentiate hook 0-3s,
 *       highlighted insight/fact & climax rather than changing the user's core premise).
 * - A3: Scientific Facts & Latest Research development applies STRICTLY to the 14 eligible
 *       categories (Science, What-If, Education, Time Travel, Restoration & How-To), keeping the
 *       other 17 creative/fiction/comedy/fantasy/commercial categories 100% free from academic rules.
 * - A4: Verified `gpt-6.1-terra` scientific consensus + Fixprom Trend Radar (zero extra search latency).
 */

export const SCIENTIFIC_RESEARCH_GROUNDED_CATEGORIES = Object.freeze(
  new Set([
    'what-if',
    'educational-facts',
    'time-travel',
    'satisfying-restoration',
    'howto-science',
    'howto-cooking',
    'howto-diy',
    'howto-survival',
    'howto-repair',
    'howto-home-hacks',
    'howto-gardening',
    'howto-outdoor',
    'howto-art',
    'howto-productivity',
  ])
);

/**
 * Returns true ONLY for the 14 Science, What-If, Education, Time Travel, Restoration & How-To categories.
 * @param {string} [categoryId]
 * @returns {boolean}
 */
export function isScientificResearchCategory(categoryId = '') {
  return SCIENTIFIC_RESEARCH_GROUNDED_CATEGORIES.has(String(categoryId || '').trim().toLowerCase());
}

export const STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT = `USER PRIMARY BRIEF & DOMAIN-SCOPED RESEARCH GROUNDING (NON-NEGOTIABLE):
1. USER DESCRIPTION = PRIORITY #1 PRIMARY STORY REFERENCE: Whenever a "USER PRIMARY IDEA & DESCRIPTION BRIEF" block appears in the user prompt, preserve and develop EVERY core subject, character, creature/species, premise, conflict, and action written by the user. When the user also actively selected a UI preset (such as a specific Time Travel destination card or non-auto conflict/closing trope), SEAMLESSLY BLEND BOTH (stage the user's exact story inside the selected UI preset; attached reference photos IMAGE_A / IMAGE_COSTAR / IMAGE_B lock physical facial, wardrobe, or product appearance). When UI presets are on Auto, follow 100% the setting, era, and arc implied by the user's description.
2. DOMAIN-SCOPED SCIENTIFIC FACTS & LATEST RESEARCH ENRICHMENT: Whenever the user prompt activates "SCIENTIFIC FACTS & LATEST RESEARCH DEVELOPMENT" (Science, What-If, Education, Time Travel, Restoration & How-To categories), expand the concept using verified scientific facts, latest peer-reviewed / historical / archaeological / paleontological / material / culinary research consensus, and realistic physical cause-and-effect paired with Trend Radar retention hooks — embedding factual depth visually inside props, worldBible, creativeRationale, and action beats while keeping spoken Indonesian dialogue natural and conversational. For creative storytelling, microdrama, comedy, fantasy, horror, or commercial categories where scientific mode is NOT active, focus 100% on compelling emotional, comedic, or imaginative craft without academic constraints.`;

const CATEGORY_RESEARCH_LENSES = Object.freeze({
  'what-if':
    'Latest physics, astrophysics, planetary/climate science, human physiology, and peer-reviewed empirical orders of magnitude — trace exact multi-step physical cause-and-effect cascades visually rather than vague sci-fi tropes.',
  'educational-facts':
    'Verified current scientific literature, empirical measurements, anatomical/biological cutaways, Earth/space telemetry, and accurate comparative visual scale references.',
  'time-travel':
    'Latest paleontological, archaeological, historical, and futures-science consensus: epoch-accurate geological strata, climate, flora/fauna anatomy & biomechanics (e.g. Late Cretaceous vs Jurassic distinctions), verified Nusantara & world material culture, period architecture/attire/trade tools, and engineering-plausible future infrastructure.',
  'satisfying-restoration':
    'Real material surface chemistry (oxidation/patina dissolution, ultrasonic/solvent reactions, woodgrain oil absorption, stone/metal restoration grain fidelity) and authentic craftsman tool progression.',
  'howto-science':
    'Authentic experimental chemistry, physics, mechanics, and repeatable real-world lab/home observations with accurate cause, safety, and reaction dynamics.',
  'howto-cooking':
    'Culinary food chemistry — Maillard reaction temperatures, starch gelatinization, emulsion physics, fermentation kinetics, heat transfer, and authentic Nusantara spice aromatics.',
  'howto-diy':
    'Practical structural geometry, joinery/material stress limits, and accessible workshop craftsmanship grounded in real physical tolerances.',
  'howto-survival':
    'Field-tested wilderness survival physiology, thermodynamics (shelter insulation, convective heat loss), safe water filtration science, and natural orientation mechanics.',
  'howto-repair':
    'Real mechanical, electrical, structural, and adhesive repair engineering — exact tool-to-fastener tolerances, fault diagnosis logic, and durable restoration sequence.',
  'howto-home-hacks':
    'Everyday household physics, surface tension, thermal conductivity, and ergonomic organization mechanics that demonstrably work in reality.',
  'howto-gardening':
    'Botany, rhizosphere soil microbiology, NPK/compost decomposition chemistry, photosynthesis lighting, and sustainable integrated pest ecology.',
  'howto-outdoor':
    'Field ornithology/botany, geomorphology, trail weather microclimates, and real Leave-No-Trace outdoor navigation mechanics.',
  'howto-art':
    'Optics, pigment behavior, perspective geometry, color temperature light theory, and tactile tool-to-medium physics.',
  'howto-productivity':
    'Cognitive neuroscience, ultradian attention cycles, behavioral habit-loop research, and practical workspace ergonomics.',
});

/**
 * Classifies how detailed the user's typed description is.
 * @param {string} [rawText]
 * @returns {{ cleanBrief: string, wordCount: number, depth: 'none' | 'seed_keywords' | 'detailed_brief' }}
 */
export function classifyUserBriefDepth(rawText = '') {
  const cleanBrief = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!cleanBrief) {
    return { cleanBrief: '', wordCount: 0, depth: 'none' };
  }
  const wordCount = cleanBrief.split(' ').filter(Boolean).length;
  const depth = wordCount >= 7 ? 'detailed_brief' : 'seed_keywords';
  return { cleanBrief, wordCount, depth };
}

/**
 * Returns domain-calibrated scientific & latest-research guidance STRICTLY for the 14
 * eligible categories; returns empty string `''` for all other 17 creative categories.
 * @param {string} [categoryId]
 * @returns {string}
 */
export function getCategoryScientificResearchLens(categoryId = '') {
  const cleanCat = String(categoryId || '').trim().toLowerCase();
  if (!isScientificResearchCategory(cleanCat)) {
    return '';
  }
  return CATEGORY_RESEARCH_LENSES[cleanCat] || '';
}

/**
 * Builds the dynamic Priority #1 user primary description + scoped research block
 * injected into `userPrompt` (preserving Static-First OpenAI KV cache prefixes).
 */
export function buildUserPrimaryBriefDirective({
  userBrief = '',
  categoryId = '',
  stage = 'ideas',
  ideaCount = 1,
} = {}) {
  const { cleanBrief, depth } = classifyUserBriefDepth(userBrief);
  const cleanCat = String(categoryId || '').trim().toLowerCase();
  const isSci = isScientificResearchCategory(cleanCat);
  const lens = getCategoryScientificResearchLens(cleanCat);
  const safeCount = Math.max(1, Number(ideaCount) || 1);

  if (depth === 'none') {
    if (!isSci) {
      return '';
    }
    return [
      `=== SCIENTIFIC FACTS & LATEST RESEARCH GROUNDING (${cleanCat}) ===`,
      `- Research Lens: ${lens}`,
      `- Mandate: Ground concepts in verified scientific facts, latest research consensus, and accurate physical/historical cause-and-effect (visually inside world settings, props, and rationale while keeping spoken Indonesian dialogue natural).`,
    ].join('\n');
  }

  const fidelityLine =
    depth === 'detailed_brief'
      ? `- STRICT DETAILED BRIEF LOCK: The user wrote a specific description ("${cleanBrief}"). Keep EVERY core subject, character, creature/species, mechanism, and premise written by the user as the unmistakable backbone of the output.`
      : `- STRICT SEED TOPIC LOCK: Center the ENTIRE concept/storyboard directly on "${cleanBrief}" as its unmistakable core subject. Every beat must expand "${cleanBrief}" rather than drifting onto an unrelated topic.`;

  const variantLine =
    stage === 'ideas' && safeCount > 1
      ? `- MULTI-IDEA PREMISE FIDELITY (${safeCount} ideas): ALL ${safeCount} generated ideas MUST stay 100% faithful to "${cleanBrief}" (same core subject & premise). Differentiate variants ONLY via 0-3s opening Hook angle, highlighted ${
          isSci ? 'verified research/scientific fact' : 'dramatic/creative angle'
        }, and climax/payoff — NEVER invent unrelated topics!`
      : null;

  const hybridPresetLine =
    `- PRESET & PHOTO BLENDING RULE: Keep "${cleanBrief}" as the core story backbone. If the user also selected an active UI preset (e.g., a Time Travel destination card or specific trope/ending), seamlessly blend "${cleanBrief}" inside that selected preset; if UI presets are on Auto, follow 100% the setting/era implied by "${cleanBrief}". Attached reference photos (IMAGE_A/IMAGE_COSTAR/IMAGE_B), when present, lock physical face/wardrobe/product appearance.`;

  const domainDevelopmentLine = isSci
    ? `- SCIENTIFIC FACTS & LATEST RESEARCH DEVELOPMENT: Enrich "${cleanBrief}" with verified scientific facts & latest research consensus — ${lens} Embed these concrete facts visually inside ${
        stage === 'storyboard'
          ? '`worldBible`, `planSummary`, `characters[].englishAnchor`, and `scenes[].englishAction` / `englishKeyObject`'
          : '`premise`, `synopsis`, `storyBeats`, `suggestedLocation`, and `creativeRationale`'
      } while keeping spoken Indonesian dialogue spontaneous and casual.`
    : `- CREATIVE STORYTELLING FIDELITY: Enrich "${cleanBrief}" with high-retention emotional, comedic, fantastical, or commercial craft matching category "${cleanCat || 'general'}" — keep storytelling vivid and completely free from academic/scientific constraints.`;

  return [
    `=== PRIORITY #1 USER PRIMARY IDEA & DESCRIPTION BRIEF (MASTER REFERENCE — NON-NEGOTIABLE) ===`,
    `- User Primary Description: "${cleanBrief}"`,
    fidelityLine,
    variantLine,
    hybridPresetLine,
    domainDevelopmentLine,
  ]
    .filter(Boolean)
    .join('\n');
}
