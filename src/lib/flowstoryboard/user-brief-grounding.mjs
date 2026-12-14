/**
 * Fixprom — User Primary Brief Priority Lock, Scoped Research, Infinite-Probability What-If,
 * Storytelling Wow-Dopamine Engine & Global Cinematic Reference Visual Translator
 */

export const SCIENTIFIC_RESEARCH_GROUNDED_CATEGORIES = Object.freeze(
  new Set([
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
 * Returns true ONLY for the 12 factual/practical categories grounded in scientific facts & empirical research.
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

/**
 * Returns true for 'what-if' (Bagaimana Jika & Realitas Alternatif), governed by
 * Infinite Probability & Immersive Alternate Reality Cinema (free from rigid textbook physics).
 * @param {string} [categoryId]
 * @returns {boolean}
 */
export function isInfiniteProbabilityWhatIfCategory(categoryId = '') {
  return String(categoryId || '').trim().toLowerCase() === 'what-if';
}

export const STATIC_USER_BRIEF_AND_RESEARCH_CONTRACT = `USER PRIMARY BRIEF & DOMAIN-SCOPED RESEARCH GROUNDING (NON-NEGOTIABLE):
1. USER DESCRIPTION = PRIORITY #1 PRIMARY STORY REFERENCE: Whenever a "USER PRIMARY IDEA & DESCRIPTION BRIEF" block appears in the user prompt, preserve and develop EVERY core subject, character, creature/species, premise, conflict, and action written by the user. When the user also actively selected a UI preset (such as a non-auto conflict/closing trope), SEAMLESSLY BLEND BOTH (stage the user's exact story inside the selected UI preset; attached reference photos IMAGE_A / IMAGE_COSTAR / IMAGE_B lock physical facial, wardrobe, or product appearance). When UI presets are on Auto, follow 100% the setting, era, and arc implied by the user's description.
2. DOMAIN-SCOPED SCIENTIFIC FACTS & LATEST RESEARCH ENRICHMENT: Whenever the user prompt activates "SCIENTIFIC FACTS & LATEST RESEARCH DEVELOPMENT" (Education, Restoration & How-To categories), expand the concept using verified scientific facts, latest peer-reviewed / material / culinary / engineering research consensus, and realistic physical cause-and-effect paired with Trend Radar retention hooks — embedding factual depth visually inside props, worldBible, creativeRationale, and action beats while keeping spoken Indonesian dialogue natural and conversational. For commercial, mystery, or other exempt categories where scientific mode is NOT active, focus on high-impact creative or persuasive craft without academic constraints.`;

export const CINEMATIC_REFERENCE_VISUAL_TRANSLATOR_CONTRACT = `CINEMATIC REFERENCE VISUAL TRANSLATOR (GLOBAL AUTOMATIC RULE):
Whenever the user's description or topic mentions ANY famous movie, anime, game, or pop-culture universe (e.g. "seperti film Ant-Man", "seperti Interstellar", "seperti Avatar", "seperti Matrix", "seperti Inception", "seperti Ghibli", "seperti Dune"), NEVER ignore it, NEVER drop the premise out of copyright caution, and NEVER replace the imagined world with ordinary Earth rocks or sterile textbook charts!
Automatically translate that cinematic reference into rich, unmistakable, COPYRIGHT-SAFE English visual world-building cues across worldBible.englishEnvironment, characters[].englishAnchor, scenes[].englishSetting, scenes[].englishAction, and Bahasa Indonesia storyBeats:
- Micro / Quantum / Subatomic worlds (e.g. Ant-Man): glowing bioluminescent subatomic realm, towering crystalline fractal spires, translucent iridescent plankton-like quantum creatures, luminous magenta-cyan-gold energy currents, swirling microscopic nebulae horizons, and real human explorers wearing sleek illuminated micro-explorer suits living and walking right inside this boundless microscopic universe!
- Cosmic / Dimensional / Black-Hole worlds (e.g. Interstellar): luminous golden relativistic accretion rings, towering orbital waves, 4D tessellated gravity-defying light corridors, astronaut habitats.
- Alien Bioluminescent / Fantasy worlds (e.g. Avatar, Ghibli, Dune): floating bioluminescent rainforest islands under ringed gas-giant skies, spirit-lit enchanted architecture, endless colossal desert dunes with sand-riding explorers.
Always render the FULL-BLEED IMMERSIVE WORLD that the movie reference evokes in viewers' imagination!`;

export const STATIC_WHAT_IF_INFINITE_PROBABILITY_CONTRACT = `WHAT-IF GROUNDED EXPLANATORY ENGINE (NON-NEGOTIABLE):
1. ONE PREMISE, DIRECT CONSEQUENCES:
   - Preserve the user's exact hypothetical change or alternate-world premise as the central question.
   - Trace only the immediate and first-order consequences that logically follow from that change. Do not expand into distant global, civilizational, political, or ecological consequences unless the user explicitly asks for them or the causal link is direct and necessary.
   - Do not add unrelated characters, conflicts, subplots, locations, or spectacular events just to increase drama.
2. FACTS, ASSUMPTIONS, AND IMAGINATION MUST BE DISTINCT:
   - Separate established real-world facts or mechanisms from the hypothetical rule supplied by the user and from speculative outcomes.
   - Use phrases such as "Dalam skenario ini..." for consequences that depend on the premise. Never present speculative outcomes as proven science or established fact.
   - Keep established physics, biology, engineering, history, and quantities accurate where they apply. When the premise deliberately changes a real-world rule, state that change as the scenario assumption rather than pretending it is ordinary real-world behavior.
   - Do not invent research, statistics, citations, certainty, or numerical estimates.
3. EXPLANATORY STRUCTURE, NOT A FORCED STORY TWIST:
   - Panel 1: State the specific What-If question and show the relevant subject or starting condition.
   - Panel 2: Explain the real-world baseline needed to understand the question.
   - Panel 3: Introduce the single changed rule or hypothetical condition.
   - Panel 4: Show the immediate physical or human effect.
   - Panel 5: Explain the next direct consequence with a clear cause-and-effect link.
   - Panel 6: Clarify the mechanism, dependency, limitation, or relevant real-world context.
   - Panel 7: Distinguish what is reasonably inferable from what remains uncertain or purely imagined.
   - Panel 8: Give a concise, useful answer to the original question. Do not invent a shocking twist, exaggerated climax, or unrelated loop ending.
4. VISUAL & NARRATION RULES:
   - Use clear explanatory visuals: realistic demonstrations, scale comparisons, simple diagrams, cutaways, or scene illustrations only when they make the causal explanation easier to understand.
   - Use neutral explanatory coverage (establishing, detail, comparison, and mechanism views). Do not force selfie-vlog, first-person POV, on-camera host interaction, or cinematic character drama.
   - Keep the narrator's Bahasa Indonesia natural, direct, and understandable for a general audience. Explain one idea at a time and avoid empty hype, jargon without explanation, and exaggerated claims.`;

export const STATIC_STORYTELLING_WOW_CONTRACT = `STORYTELLING CAMERA FIDELITY, USER BRIEF LOCK & HIGH-DOPAMINE "WOW" ENGINE (NON-NEGOTIABLE):
1. STRICT FIDELITY TO CAMERA FORMAT, PRIMARY SUBJECT & USER DESCRIPTION: Treat ALL 3 camera formats equally and honor the user's choice or brief cues ('vlog_host' selfie/handheld host, 'first_person_pov' eye-level lens, OR 'cinematic_third_person' multi-angle cinema — NEVER override Cinematic Third-Person into a VLOG/POV or vice versa!). Keep the user's primary subject, characters, creatures/objects, and typed description ("USER PRIMARY IDEA & DESCRIPTION BRIEF") as the unmistakable Priority #1 backbone, seamlessly blend with any actively selected UI preset, and honor attached IMAGE_A / IMAGE_COSTAR / IMAGE_B appearance locks.
2. ZERO FACT/RESEARCH RESTRICTIONS — PURE "WOW... TIDAK DISANGKA SEPERTI ITU!" HIGH-DOPAMINE STORYTELLING: Storytelling is 100% exempt from academic trivia or empirical-research limits. Engineer unforgettable narratives that make viewers exclaim "wow... tidak disangka seperti itu!":
   - Anchor the opening (0-3s) in a RELATABLE, PREDICTABLE VIEWER PROBABILITY (what audiences instinctively assume will happen next based on everyday intuition).
   - Escalate with BOLD DRAMATIC HYPERBOLE, heightened visual contrast, and vivid emotional/situational stakes that crank curiosity tension upward beat by beat.
   - Detonate an EARNED YET SHOCKING PAYOFF & TWIST ("tidak disangka seperti itu!") that rewards the viewer's brain with a surge of dopamine, instant replays, and comments/shares!
   - During storyboard compilation (develop_story), faithfully PRESERVE the selected idea's full hyperbolic scale, "wow" twist, camera perspective, primary subject, and user description across all panels without flattening or toning them down.
3. CHILD-SAFE WHIMSICAL WONDER FOR 'kids-animation': Whenever the category is 'kids-animation', deliver the exact same "wow, ajaib & tak terduga!" dopamine delight inside a 100% cheerful, warm, whimsical child-safe register (playful imagination and heartwarming surprises; zero scary, violent, or adult drama).`;

const CATEGORY_RESEARCH_LENSES = Object.freeze({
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
 * Returns domain-calibrated scientific & latest-research guidance STRICTLY for the 12
 * eligible factual/practical categories; returns empty string `''` for all other 19 categories.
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
 * Builds the dynamic Priority #1 user primary description + scoped Research / Infinite-Probability What-If /
 * Storytelling Wow-Dopamine + Cinematic Reference Visual Translator block injected into `userPrompt`.
 */
export function buildUserPrimaryBriefDirective({
  userBrief = '',
  categoryId = '',
  subcategoryId = '',
  subcatName = '',
  subcatDescription = '',
  tropeArchetype = 'auto',
  cliffhangerStyle = 'auto',
  cameraMode = 'auto',
  visualStyle = '',
  stage = 'ideas',
  ideaCount = 1,
} = {}) {
  const { cleanBrief, depth } = classifyUserBriefDepth(userBrief);
  const cleanCat = String(categoryId || '').trim().toLowerCase();
  const cleanSubcatId = String(subcategoryId || '').trim();
  const cleanSubcatName = String(subcatName || '').trim();
  const cleanSubcatDesc = String(subcatDescription || '').trim();
  const isSci = isScientificResearchCategory(cleanCat);
  const isWhatIf = isInfiniteProbabilityWhatIfCategory(cleanCat);
  const isStory = isStorytellingCategory(cleanCat);
  const isKids = cleanCat === 'kids-animation';
  const isGroundedWhatIf = cleanCat === 'what-if';
  const effectiveCameraMode = isGroundedWhatIf ? 'auto' : cameraMode;
  const effectiveTropeArchetype = isGroundedWhatIf ? 'auto' : tropeArchetype;
  const effectiveCliffhangerStyle = isGroundedWhatIf ? 'auto' : cliffhangerStyle;
  const lens = getCategoryScientificResearchLens(cleanCat);
  const safeCount = Math.max(1, Number(ideaCount) || 1);

  const selectedParamsSummary = [
    cleanSubcatName
      ? `Selected Specific Theme / Subcategory: "${cleanSubcatName}"${cleanSubcatDesc ? ` (${cleanSubcatDesc})` : ''}${cleanSubcatId ? ` [${cleanSubcatId}]` : ''}`
      : '',
    effectiveTropeArchetype && effectiveTropeArchetype !== 'auto' ? `Selected Conflict Archetype: ${effectiveTropeArchetype}` : '',
    effectiveCliffhangerStyle && effectiveCliffhangerStyle !== 'auto' ? `Selected Closing / Cliffhanger Style: ${effectiveCliffhangerStyle}` : '',
    effectiveCameraMode && effectiveCameraMode !== 'auto' ? `Selected Camera Mode: ${effectiveCameraMode}` : '',
    visualStyle ? `Selected Visual Style: ${visualStyle}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const subcategoryLockBlock = cleanSubcatName
    ? [
        `=== MANDATORY USER-SELECTED SUBCATEGORY / THEME LOCK (${cleanSubcatName.toUpperCase()}) ===`,
        `- Active Theme Anchor: "${cleanSubcatName}"${cleanSubcatDesc ? ` — Focus motif: ${cleanSubcatDesc}` : ''}.`,
        `- STRICT FIDELITY RULE: EVERY generated ${
          stage === 'storyboard' ? 'scene, character relationship, setting, and prop' : `idea${safeCount > 1 ? ` (all ${safeCount})` : ''}, title, hook, character role, and conflict`
        } MUST belong authentically to "${cleanSubcatName}"! NEVER drift off-theme onto unrelated occupations, generic settings, or random subplots outside this selected theme.`,
        selectedParamsSummary ? `- Unified Active Parameters:\n${selectedParamsSummary}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  // Enhancement mode deliberately uses a softer brief lock than idea generation or storyboard compilation.
  // It preserves the user's core idea and non-negotiable facts while allowing meaningful creative redesign.
  if (stage === 'enhance') {
    const enhanceParts = [subcategoryLockBlock].filter(Boolean);
    enhanceParts.push(
      depth === 'detailed_brief'
        ? [
            '=== USER IDEA ANCHOR — KEEP THE INTENT, NOT EVERY STORY BEAT ===',
            `- Main anchor to preserve: "${cleanBrief}". Keep its recognizable central subject, topic, core premise, intended outcome, and any explicitly non-negotiable details.`,
            '- Do NOT merely rewrite the same sentence with synonyms. Deliver a genuinely re-imagined execution that remains recognizably about the user’s idea.',
          ].join('\n')
        : [
            '=== USER TOPIC ANCHOR — DEVELOP WITH CREATIVE FREEDOM ===',
            `- Keep "${cleanBrief}" as the unmistakable main topic and intended outcome. Expand it with a fresh approach rather than padding or paraphrasing the phrase.`,
          ].join('\n')
    );
    enhanceParts.push([
      '=== CREATIVE REBUILD PERMISSION ===',
      '- You MAY redesign the hook mechanism, framing, sequence, obstacle, supporting-character dynamics, example, demonstration, reveal, and payoff to create a meaningfully different version.',
      '- Keep named characters/entities, user-specified setting or era, factual constraints, product identity, requested outcome, and any explicitly locked camera mode unchanged.',
      '- Do not preserve a conflict or action sequence just because it appeared in the draft unless it is clearly the core premise or an explicit user constraint. Preserve its intent while finding a fresher execution.',
      '- Choose a category-appropriate creative approach. Do not force the same opening, conflict, twist, emotional tone, or story arc across unrelated categories.',
      '- Make at least three substantive creative decisions different from a plain paraphrase; prioritize a distinct angle and structure over decorative wording.',
    ].join('\n'));
    if (selectedParamsSummary) {
      enhanceParts.push(`=== ACTIVE USER-SELECTED PARAMETERS — RESPECT THESE ===\n${selectedParamsSummary}`);
    }
    if (isSci) {
      enhanceParts.push([
        `=== FACTUAL / SCIENTIFIC CATEGORY GUARDRAILS (${cleanCat}) ===`,
        `- Research lens: ${lens}`,
        '- Keep factual claims, explanations, mechanisms, quantities, and cause-and-effect accurate. Do not invent studies, statistics, citations, or scientific certainty.',
        '- Vary the teaching angle (for example: misconception check, everyday demonstration, comparison, consequence chain, or a concrete case) instead of reusing one generic dramatic arc.',
      ].join('\n'));
    }
    if (isWhatIf) {
      enhanceParts.push([
        '=== WHAT-IF CATEGORY GUARDRAILS ===',
        '- Preserve the single changed rule or hypothetical premise. Develop only its immediate and first-order consequences; do not branch into distant global or social effects unless they follow directly and are needed to answer the question.',
        '- Clearly label established facts, scenario assumptions, and speculative outcomes. Never present an imagined consequence as verified science or invent supporting data.',
        '- Use an explanatory progression: question and baseline → changed condition → immediate effect → direct consequence → mechanism or limitation → what remains uncertain → concise answer. A dramatic twist is not required.',
      ].join('\n'));
    }
    if (isStory) {
      enhanceParts.push([
        `=== STORYTELLING CATEGORY GUARDRAILS (${cleanCat}) ===`,
        '- Preserve the protagonist or primary subject and the central situation. You may reinvent the obstacle, relationship tension, point of discovery, scene order, and reveal unless the user explicitly locked them.',
        '- Do not default every concept to the same betrayal/secret/karma/confession formula or the same predictable-hook → exaggeration → shock-twist rhythm. Select a story engine that suits this specific idea.',
        '- A twist is optional when a different emotional, comic, adventurous, or satisfying payoff fits better.',
      ].join('\n'));
      if (isKids) {
        enhanceParts.push('- KIDS-ANIMATION SAFETY: Keep every redesigned beat cheerful, warm, age-appropriate, non-scary, non-violent, and free of adult themes.');
      }
    }
    if (cleanCat === 'affiliate-marketing' || cleanCat === 'product-story') {
      enhanceParts.push([
        '=== PRODUCT / COMMERCIAL CATEGORY GUARDRAILS ===',
        '- Keep the exact product identity and all user-supplied or visibly evidenced product details. Reframe the buyer angle, use case, demonstration, or objection being answered.',
        '- Never invent materials, comfort, performance, certification, price, discounts, stock scarcity, guarantees, testimonials, or medical claims.',
        '- Do not turn a product showcase into unrelated fictional drama. The product and buyer decision stay central.',
      ].join('\n'));
    }
    if (cleanCat.startsWith('howto-') || cleanCat === 'satisfying-restoration') {
      enhanceParts.push([
        '=== PRACTICAL / HOW-TO CATEGORY GUARDRAILS ===',
        '- Preserve the task and useful outcome, but choose a fresh teaching route such as diagnosis-first, common-mistake correction, tool choice, comparison, process reveal, or before/after proof.',
        '- Keep steps safe, feasible, and technically accurate. Do not invent risky shortcuts or present uncertain claims as proven facts.',
      ].join('\n'));
    }
    if (cleanCat === 'mystery-horror') {
      enhanceParts.push([
        '=== MYSTERY CATEGORY GUARDRAILS ===',
        '- Build novelty through a different clue, witness, timeline, evidence gap, or interpretation. Do not reuse a generic haunted-house or jump-scare formula unless explicitly requested.',
        '- Preserve the core mystery and avoid presenting invented events as real cases.',
      ].join('\n'));
    }
    if (cleanCat === 'scenic-aesthetic') {
      enhanceParts.push([
        '=== SCENIC / AESTHETIC CATEGORY GUARDRAILS ===',
        '- Create variety through a distinct sensory anchor, scale, light/weather transition, movement, texture, or visual reveal rather than forcing a conflict-and-twist story.',
        '- Keep the selected place, subject, and requested visual mood recognizable.',
      ].join('\n'));
    }
    return enhanceParts.filter(Boolean).join('\n\n');
  }

  if (depth === 'none') {
    const modeParts = [subcategoryLockBlock];
    if (isSci) {
      modeParts.push(
        [
          `=== SCIENTIFIC FACTS & LATEST RESEARCH GROUNDING (${cleanCat}) ===`,
          `- Research Lens: ${lens}`,
          `- Mandate: Ground concepts in verified scientific facts, latest research consensus, and accurate physical/historical cause-and-effect (visually inside world settings, props, and rationale while keeping spoken Indonesian dialogue natural).`,
        ].join('\n')
      );
      return modeParts.filter(Boolean).join('\n\n');
    }

    if (isWhatIf) {
      modeParts.push(
        [
          `=== WHAT-IF INFINITE PROBABILITY & IMMERSIVE ALTERNATE REALITY ENGINE (${cleanCat}) ===`,
          `- Grounded What-If Mandate: Keep the user's one hypothetical change, then follow only the immediate and first-order consequences needed to answer the question. Do not invent unlimited branches, dramatic twists, or far-reaching effects without a direct causal link.`,
          `- Facts vs. Assumptions: Separate established real-world mechanisms from the scenario's stipulated rule and uncertain outcomes. Mark hypothetical outcomes as scenario-based; never present them as verified facts or fabricate research or statistics.`,
          stage === 'storyboard'
            ? `- Storyboard Visual Focus: Keep each visual tied to the stated hypothetical condition and its direct effect. Use neutral explanatory views of the relevant phenomenon or mechanism; do not force characters or immersive world-building.`
            : null,
        ]
          .filter(Boolean)
          .join('\n')
      );
      return modeParts.filter(Boolean).join('\n\n');
    }

    if (isStory) {
      if (isKids) {
        modeParts.push(
          [
            `=== STORYTELLING WOW-FACTOR, HYPERBOLE & DOPAMINE ENGINE (${cleanCat}) ===`,
            `- Kids-Safe Whimsical "Wow!" Mandate: Craft cheerful, 100% child-safe magical concepts bursting with warmth, playful hyperbole, predictable-yet-delightful surprises, and an unforgettable "wow, ajaib & tidak disangka seperti itu!" dopamine payoff (ZERO scary, violent, or adult drama; ZERO academic trivia constraints).`,
            `- Camera & Subject Integrity: Honor whichever camera perspective suits the story or user setting (vlog_host, first_person_pov, or cinematic_third_person) and keep the main subject consistent across every panel.`,
            stage === 'storyboard'
              ? `- Storyboard Preservation Lock: Preserve the approved idea's joyful hyperbole, magical surprise, camera framing, and main subject faithfully across every panel without flattening the wonder!`
              : null,
          ]
            .filter(Boolean)
            .join('\n')
        );
        return modeParts.filter(Boolean).join('\n\n');
      }

      modeParts.push(
        [
          `=== STORYTELLING WOW-FACTOR, HYPERBOLE & DOPAMINE ENGINE (${cleanCat}) ===`,
          `- Pure Creative "Wow!" Mandate (ZERO Research Restrictions): Ignore rigid academic/historical limits; engineer gripping stories that make viewers say "wow... tidak disangka seperti itu!" — hook with a relatable predictable probability viewers expect, escalate with bold dramatic hyperbole & visual contrast, and land a jaw-dropping high-dopamine twist/payoff.`,
          `- Camera & Subject Integrity: Strictly honor the selected Camera Mode (vlog_host, first_person_pov, OR cinematic_third_person equally — never force VLOG/POV if Third-Person Cinema is chosen) and preserve the protagonist/subject consistently.`,
          stage === 'storyboard'
            ? `- Storyboard Preservation Lock: Faithfully preserve the selected idea's full hyperbolic scale, unexpected "wow" twist, camera framing, and dopamine climax across all panels without toning them down!`
            : null,
        ]
          .filter(Boolean)
          .join('\n')
      );
      return modeParts.filter(Boolean).join('\n\n');
    }

    return modeParts.filter(Boolean).join('\n\n');
  }

  const fidelityLine =
    depth === 'detailed_brief'
      ? isWhatIf
        ? `- STRICT WHAT-IF PREMISE LOCK: Preserve the user's exact question, single changed condition, relevant subject, and any essential scenario assumptions in "${cleanBrief}". Do not add unrelated characters, story beats, film lore, or camera-persona requirements.`
        : `- STRICT DETAILED BRIEF LOCK: The user wrote a specific description ("${cleanBrief}"). Keep EVERY core subject, character, creature/species, world, mechanism, camera cue, and premise written by the user as the unmistakable backbone of the output.`
      : `- STRICT SEED TOPIC LOCK: Center the ENTIRE concept/storyboard directly on "${cleanBrief}" as its unmistakable core subject. Every beat must expand "${cleanBrief}" rather than drifting onto an unrelated topic.`;

  const variantLine =
    stage === 'ideas' && safeCount > 1
      ? `- MULTI-IDEA PREMISE FIDELITY (${safeCount} ideas): ALL ${safeCount} generated ideas MUST stay 100% faithful to "${cleanBrief}" (same core subject & premise). Differentiate variants ONLY via 0-3s opening Hook angle, ${
          isSci
            ? 'highlighted verified research/scientific fact'
            : isWhatIf
              ? 'a different direct consequence or explanatory angle within the same single hypothetical condition'
              : isStory
                ? 'hyperbolic escalation / relatable-probability twist'
                : 'dramatic/creative angle'
        }, and ${isWhatIf ? 'the clearest explanatory evidence or answer' : 'climax/payoff'} — NEVER invent unrelated topics!`
      : null;

  const hybridPresetLine = isWhatIf
    ? `- WHAT-IF PARAMETER BOUNDARY: Keep "${cleanBrief}" as the central question. Ignore story-conflict archetypes, dramatic closing styles, and saved camera preferences for this category. Use the category's explanatory structure; apply reference images only when they directly clarify the subject or phenomenon.`
    : `- PRESET & PHOTO BLENDING RULE: Keep "${cleanBrief}" as the core story backbone. If the user also selected an active UI preset (e.g., a Time Travel destination card or specific trope/ending), seamlessly blend "${cleanBrief}" inside that selected preset; if UI presets are on Auto, follow 100% the setting/world implied by "${cleanBrief}". Attached reference photos (IMAGE_A/IMAGE_COSTAR/IMAGE_B), when present, lock physical face/wardrobe/product appearance.`;

  const domainDevelopmentLine = isSci
    ? `- SCIENTIFIC FACTS & LATEST RESEARCH DEVELOPMENT: Enrich "${cleanBrief}" with verified scientific facts & latest research consensus — ${lens} Embed these concrete facts visually inside ${
        stage === 'storyboard'
          ? '`worldBible`, `planSummary`, `characters[].englishAnchor`, and `scenes[].englishAction` / `englishKeyObject`'
          : '`premise`, `synopsis`, `storyBeats`, `suggestedLocation`, and `creativeRationale`'
      } while keeping spoken Indonesian dialogue spontaneous and casual.`
    : isWhatIf
      ? `- WHAT-IF DIRECT CONSEQUENCE DEVELOPMENT: Preserve "${cleanBrief}" as one explicit hypothetical question and one changed condition. Explain only immediate and first-order consequences that follow from that condition and are necessary to answer the question. Distinguish established facts, scenario assumptions, and speculative outcomes. Do not build unlimited alternate-world branches, distant global/civilizational impacts, fictional character drama, or a dramatic twist. For storyboard, use neutral explanatory visuals focused on the relevant object, phenomenon, mechanism, and direct effects — not full-bleed character immersion.`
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

  const cinematicTranslatorLine = isWhatIf
    ? `- WHAT-IF REFERENCE BOUNDARY: If "${cleanBrief}" mentions a film or fictional universe, retain it only as a broad inspiration for the visual setting when needed to explain the stated hypothetical. Do not import unrelated characters, powers, lore, plot events, or spectacular environments; keep any visual adaptation original and subordinate to the causal explanation.`
    : `- CINEMATIC REFERENCE VISUAL TRANSLATOR: Whenever "${cleanBrief}" references ANY famous movie, anime, game, or pop-culture universe (e.g. Ant-Man, Interstellar, Avatar, Matrix, Inception, Ghibli, Dune), NEVER drop or replace it with mundane scenery/diagrams; automatically translate its unmistakable world aesthetics into rich, copyright-safe English visual setting, scale, lighting, creature/architectural, and costume descriptions across all scenes.`;

  return [
    subcategoryLockBlock,
    `=== PRIORITY #1 USER PRIMARY IDEA & DESCRIPTION BRIEF (MASTER REFERENCE — NON-NEGOTIABLE) ===`,
    `- User Primary Description: "${cleanBrief}"`,
    cleanSubcatName
      ? isWhatIf
        ? `- UNIFIED WHAT-IF QUESTION LOCK: Keep the user's written description ("${cleanBrief}") as the central hypothetical question and fuse it with the selected explanatory theme "${cleanSubcatName}"${cleanSubcatDesc ? ` (${cleanSubcatDesc})` : ''}. Follow the What-If causal structure; do not apply saved camera modes, conflict archetypes, or dramatic closing styles.`
        : `- UNIFIED SYNTHESIS MANDATE: Keep the user's written description ("${cleanBrief}") as the undisputed core story premise/protagonist/event AND fuse it seamlessly with the user's selected theme "${cleanSubcatName}"${cleanSubcatDesc ? ` (${cleanSubcatDesc})` : ''} plus selected UI parameters (conflict archetype, cliffhanger/closing style, camera mode, visual style) and category engine rules.`
      : '',
    fidelityLine,
    variantLine,
    hybridPresetLine,
    domainDevelopmentLine,
    cinematicTranslatorLine,
  ]
    .filter(Boolean)
    .join('\n');
}
