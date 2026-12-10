/**
 * Fixprom — User Primary Brief Priority Lock, Scoped Research & Storytelling Wow-Dopamine Engine
 *
 * Implements confirmed user behavior (A1–A4):
 * - A1: Hybrid integration when the user also picks a UI preset (e.g. Time Travel card or trope);
 *       100% user-brief setting/era when presets are on Auto; attached photos lock physical face/product.
 *       Applied across all 14 storytelling categories including `time-travel`.
 * - A2: 100% premise fidelity across ALL 2–5 generated idea cards (differentiate hook 0-3s,
 *       highlighted insight/escalation & climax rather than changing the user's core premise).
 *       For `kids-animation`, uses cheerful 100% child-safe whimsical wonder ("wow, seru & tak terduga").
 * - A3: Scientific & latest-research rules apply STRICTLY to the 13 eligible non-storytelling
 *       categories (Science, What-If, Education, Restoration & How-To), while ALL 14 storytelling
 *       categories (including `time-travel`) are 100% exempt from academic/research constraints and
 *       driven instead by relatable probability setup, bold hyperbole, and "wow... tidak disangka seperti itu!"
 *       dopamine payoffs — strictly preserving camera format, primary subject & user description across
 *       both Ideation and `develop_story` Storyboard compilation.
 * - A4: Clean copy UI without Midjourney/Flux clutter (`StoryboardResultPanel.tsx`).
 */

export const SCIENTIFIC_RESEARCH_GROUNDED_CATEGORIES = Object.freeze(
  new Set([
    'what-if',
    'educational-facts',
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

export const STORYTELLING_DOPAMINE_CATEGORIES = Object.freeze(
  new Set([
    'time-travel',
    'stickman',
    'pov-experience',
    'relatable-animated',
    'microdrama',
    'ai-transformation',
    'miniature-giant',
    'fantasy-mythology',
    'kids-animation',
    'animal-pet',
    'comedy-meme',
    'social-relationship',
    'challenges-journey',
    'food-imagination',
  ])
);

/**
 * Returns true ONLY for the 13 eligible Science, What-If, Education, Restoration & How-To categories.
 * @param {string} [categoryId]
 * @returns {boolean}
 */
export function isScientificResearchCategory(categoryId = '') {
  return SCIENTIFIC_RESEARCH_GROUNDED_CATEGORIES.has(String(categoryId || '').trim().toLowerCase());
}

/**
 * Returns true for all 14 creative Storytelling, VLOG, POV, Microdrama & Animation categories.
 * @param {string} [categoryId]
 * @returns {boolean}
 */
export function isStorytellingCategory(categoryId = '') {
  return STORYTELLING_DOPAMINE_CATEGORIES.has(String(categoryId || '').trim().toLowerCase());
}

export const STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT = `USER PRIMARY BRIEF & DOMAIN-SCOPED RESEARCH GROUNDING (NON-NEGOTIABLE):
1. USER DESCRIPTION = PRIORITY #1 PRIMARY STORY REFERENCE: Whenever a "USER PRIMARY IDEA & DESCRIPTION BRIEF" block appears in the user prompt, preserve and develop EVERY core subject, character, creature/species, premise, conflict, and action written by the user. When the user also actively selected a UI preset (such as a non-auto conflict/closing trope), SEAMLESSLY BLEND BOTH (stage the user's exact story inside the selected UI preset; attached reference photos IMAGE_A / IMAGE_COSTAR / IMAGE_B lock physical facial, wardrobe, or product appearance). When UI presets are on Auto, follow 100% the setting, era, and arc implied by the user's description.
2. DOMAIN-SCOPED SCIENTIFIC FACTS & LATEST RESEARCH ENRICHMENT: Whenever the user prompt activates "SCIENTIFIC FACTS & LATEST RESEARCH DEVELOPMENT" (Science, What-If, Education, Restoration & How-To categories), expand the concept using verified scientific facts, latest peer-reviewed / material / culinary / engineering research consensus, and realistic physical cause-and-effect paired with Trend Radar retention hooks — embedding factual depth visually inside props, worldBible, creativeRationale, and action beats while keeping spoken Indonesian dialogue natural and conversational. For commercial, mystery, or other exempt categories where scientific mode is NOT active, focus on high-impact creative or persuasive craft without academic constraints.`;

export const STATIC_STORYTELLING_WOW_CONTRACT = `STORYTELLING CAMERA FIDELITY, USER BRIEF LOCK & HIGH-DOPAMINE "WOW" ENGINE (NON-NEGOTIABLE):
1. STRICT FIDELITY TO CAMERA FORMAT, PRIMARY SUBJECT & USER DESCRIPTION: Treat ALL 3 camera formats equally and honor the user's choice or brief cues ('vlog_host' selfie/handheld host, 'first_person_pov' eye-level lens, OR 'cinematic_third_person' multi-angle cinema — NEVER override Cinematic Third-Person into a VLOG/POV or vice versa!). Keep the user's primary subject, characters, creatures/objects, and typed description ("USER PRIMARY IDEA & DESCRIPTION BRIEF") as the unmistakable Priority #1 backbone, seamlessly blend with any actively selected UI preset, and honor attached IMAGE_A / IMAGE_COSTAR / IMAGE_B appearance locks.
2. ZERO FACT/RESEARCH RESTRICTIONS — PURE "WOW... TIDAK DISANGKA SEPERTI ITU!" HIGH-DOPAMINE STORYTELLING: Storytelling is 100% exempt from academic trivia or empirical-research limits. Engineer unforgettable narratives that make viewers exclaim "wow... tidak disangka seperti itu!":
   - Anchor the opening (0-3s) in a RELATABLE, PREDICTABLE VIEWER PROBABILITY (what audiences instinctively assume will happen next based on everyday intuition).
   - Escalate with BOLD DRAMATIC HYPERBOLE, heightened visual contrast, and vivid emotional/situational stakes that crank curiosity tension upward beat by beat.
   - Detonate an EARNED YET SHOCKING PAYOFF & TWIST ("tidak disangka seperti itu!") that rewards the viewer's brain with a surge of dopamine, instant replays, and comments/shares!
   - During storyboard compilation (develop_story), faithfully PRESERVE the selected idea's full hyperbolic scale, "wow" twist, camera perspective, primary subject, and user description across all panels without flattening or toning them down.
3. CHILD-SAFE WHIMSICAL WONDER FOR 'kids-animation': Whenever the category is 'kids-animation', deliver the exact same "wow, ajaib & tak terduga!" dopamine delight inside a 100% cheerful, warm, whimsical child-safe register (playful imagination and heartwarming surprises; zero scary, violent, or adult drama).`;

const CATEGORY_RESEARCH_LENSES = Object.freeze({
  'what-if':
    'Latest physics, astrophysics, planetary/climate science, human physiology, and peer-reviewed empirical orders of magnitude — trace exact multi-step physical cause-and-effect cascades visually rather than vague sci-fi tropes.',
  'educational-facts':
    'Verified current scientific literature, empirical measurements, anatomical/biological cutaways, Earth/space telemetry, and accurate comparative visual scale references.',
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
 * Returns domain-calibrated scientific & latest-research guidance STRICTLY for the 13
 * eligible non-storytelling categories; returns empty string `''` for all other 18 categories.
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
 * Builds the dynamic Priority #1 user primary description + scoped research or
 * Storytelling Wow/Hyperbole/Dopamine block injected into `userPrompt`
 * (preserving Static-First OpenAI KV cache prefixes).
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
  const isStory = isStorytellingCategory(cleanCat);
  const isKids = cleanCat === 'kids-animation';
  const lens = getCategoryScientificResearchLens(cleanCat);
  const safeCount = Math.max(1, Number(ideaCount) || 1);

  if (depth === 'none') {
    if (isSci) {
      return [
        `=== SCIENTIFIC FACTS & LATEST RESEARCH GROUNDING (${cleanCat}) ===`,
        `- Research Lens: ${lens}`,
        `- Mandate: Ground concepts in verified scientific facts, latest research consensus, and accurate physical/historical cause-and-effect (visually inside world settings, props, and rationale while keeping spoken Indonesian dialogue natural).`,
      ].join('\n');
    }

    if (isStory) {
      if (isKids) {
        return [
          `=== STORYTELLING WOW-FACTOR, HYPERBOLE & DOPAMINE ENGINE (${cleanCat}) ===`,
          `- Kids-Safe Whimsical "Wow!" Mandate: Craft cheerful, 100% child-safe magical concepts bursting with warmth, playful hyperbole, predictable-yet-delightful surprises, and an unforgettable "wow, ajaib & tidak disangka seperti itu!" dopamine payoff (ZERO scary, violent, or adult drama; ZERO academic trivia constraints).`,
          `- Camera & Subject Integrity: Honor whichever camera perspective suits the story or user setting (vlog_host, first_person_pov, or cinematic_third_person) and keep the main subject consistent across every panel.`,
          stage === 'storyboard'
            ? `- Storyboard Preservation Lock: Preserve the approved idea's joyful hyperbole, magical surprise, camera framing, and main subject faithfully across every panel without flattening the wonder!`
            : null,
        ]
          .filter(Boolean)
          .join('\n');
      }

      return [
        `=== STORYTELLING WOW-FACTOR, HYPERBOLE & DOPAMINE ENGINE (${cleanCat}) ===`,
        `- Pure Creative "Wow!" Mandate (ZERO Research Restrictions): Ignore rigid academic/historical limits; engineer gripping stories that make viewers say "wow... tidak disangka seperti itu!" — hook with a relatable predictable probability viewers expect, escalate with bold dramatic hyperbole & visual contrast, and land a jaw-dropping high-dopamine twist/payoff.`,
        `- Camera & Subject Integrity: Strictly honor the selected Camera Mode (vlog_host, first_person_pov, OR cinematic_third_person equally — never force VLOG/POV if Third-Person Cinema is chosen) and preserve the protagonist/subject consistently.`,
        stage === 'storyboard'
          ? `- Storyboard Preservation Lock: Faithfully preserve the selected idea's full hyperbolic scale, unexpected "wow" twist, camera framing, and dopamine climax across all panels without toning them down!`
          : null,
      ]
        .filter(Boolean)
        .join('\n');
    }

    return '';
  }

  const fidelityLine =
    depth === 'detailed_brief'
      ? `- STRICT DETAILED BRIEF LOCK: The user wrote a specific description ("${cleanBrief}"). Keep EVERY core subject, character, creature/species, mechanism, camera cue, and premise written by the user as the unmistakable backbone of the output.`
      : `- STRICT SEED TOPIC LOCK: Center the ENTIRE concept/storyboard directly on "${cleanBrief}" as its unmistakable core subject. Every beat must expand "${cleanBrief}" rather than drifting onto an unrelated topic.`;

  const variantLine =
    stage === 'ideas' && safeCount > 1
      ? `- MULTI-IDEA PREMISE FIDELITY (${safeCount} ideas): ALL ${safeCount} generated ideas MUST stay 100% faithful to "${cleanBrief}" (same core subject & premise). Differentiate variants ONLY via 0-3s opening Hook angle, ${
          isSci
            ? 'highlighted verified research/scientific fact'
            : isStory
              ? 'hyperbolic escalation / relatable-probability twist'
              : 'dramatic/creative angle'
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
    : isStory
      ? isKids
        ? `- STORYTELLING WOW-FACTOR, CAMERA/SUBJECT LOCK & DOPAMINE AMPLIFICATION (KIDS-SAFE WHIMSICAL): Lock onto the user's chosen camera format, primary subject, and "${cleanBrief}" without imposing academic limits. Build relatable kid-friendly expectations -> playful whimsical hyperbole -> a cheerful, heartwarming "wow... tidak disangka seperti itu!" dopamine twist inside a 100% child-safe register.${
            stage === 'storyboard'
              ? ' Preserve EVERY ounce of the approved idea’s playful hyperbole, camera perspective, primary subject, and whimsical twist across `worldBible`, `planSummary`, `scenes`, and spoken Indonesian lines without flattening it!'
              : ''
          }`
        : `- STORYTELLING WOW-FACTOR, CAMERA/SUBJECT LOCK & DOPAMINE AMPLIFICATION: Strictly honor the user's chosen camera perspective (vlog_host, first_person_pov, OR cinematic_third_person), primary subject, and "${cleanBrief}" — completely free from academic/factual restrictions. Set up a relatable viewer probability (what audiences think will happen), blow up the stakes with bold dramatic hyperbole, and unleash a jaw-dropping "wow... tidak disangka seperti itu!" high-dopamine twist & payoff.${
            stage === 'storyboard'
              ? ' Faithfully preserve the selected idea’s full hyperbolic scale, "wow" twist, camera framing, primary subject, and user brief across `worldBible`, `planSummary`, `characters[].englishAnchor`, and all `scenes` without toning it down!'
              : ''
          }`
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
