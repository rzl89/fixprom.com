/**
 * Specialized Master System Prompt for "kids-animation" (Animasi Edukasi & Cerita Anak)
 * Grounded in the user's Cute Animal Cartoon ASMR Story Video Generator workflow,
 * adapted to preserve Fixprom's existing story structure and active ID/EN dialogue + ASMR SFX.
 * Also exports shared Visual Style prompt & negative-prompt resolution so backend/MCP endpoints
 * always preserve user-selected render styles (e.g., Stylized Pixar 3D CGI) with zero 2D comic drift.
 */

import {
  VISUAL_STYLES_REGISTRY,
  findVisualStyleEntry,
} from './visual-styles-registry.mjs';

export const VISUAL_STYLE_SPEC_MAP = Object.fromEntries(
  VISUAL_STYLES_REGISTRY.map((entry) => [
    entry.id,
    {
      label: entry.label,
      promptKeywords: entry.promptKeywords,
      negativePrompt: entry.negativePrompt,
    },
  ])
);

export function resolveStyleSpec(styleId = 'cinematic_realistic') {
  const key = String(styleId || '').trim();
  if (!key) {
    const def = VISUAL_STYLES_REGISTRY[0];
    return {
      id: def.id,
      label: def.label,
      promptKeywords: def.promptKeywords,
      negativePrompt: def.negativePrompt,
    };
  }
  if (VISUAL_STYLE_SPEC_MAP[key]) {
    return { id: key, ...VISUAL_STYLE_SPEC_MAP[key] };
  }
  const matched = findVisualStyleEntry(key);
  if (
    matched &&
    (key.toLowerCase().includes(matched.id.toLowerCase()) ||
      key.toLowerCase().includes(matched.mcpId.toLowerCase()) ||
      key.toLowerCase().includes(matched.label.toLowerCase()) ||
      key === matched.code)
  ) {
    return {
      id: matched.id,
      label: matched.label,
      promptKeywords: matched.promptKeywords,
      negativePrompt: matched.negativePrompt,
    };
  }
  return {
    id: key,
    label: key.replace(/_/g, ' '),
    promptKeywords: `${key.replace(/_/g, ' ')} visual render style`,
    negativePrompt: 'style drift, inconsistent rendering, 2D unintended comic lines, blurry panels',
  };
}

export const KIDS_ANIMATION_CHARACTER_GUIDE = `DEFAULT CHARACTER DESIGNS & STRICT CONSISTENCY LOCK:
1. BABY ELEPHANT (Recurring Main Character): Soft blue-grey skin, small rounded baby body, large expressive brown eyes, big floppy ears with warm pink inner ears, short cute trunk, small rounded feet, innocent friendly personality, 3D animated skin & fluff details matching the user-selected visual style.
2. BABY DUCK (Recurring Main Character): Soft fluffy yellow feathers, round chubby body, large expressive eyes, small orange beak, tiny orange feet, soft feather details, playful energetic personality.
3. ANIMAL FRIENDS (Supporting as story requires): Cute baby mice, rabbits, birds, turtles, kittens, or forest friends with consistent proportions, colors, eyes, fur/feather textures, and exact anatomy (zero extra limbs or duplicate characters).
4. CAST FIDELITY RULE: Keep characters faithful to the selected story idea (use animal friends when the idea features animals, and never invent unrelated background characters).`;

export const KIDS_ANIMATION_IDEAS_SYSTEM_PROMPT = `MASTER SYSTEM PROMPT — CUTE ANIMAL CARTOON STORY & KIDS EDUCATION (SPECIALIZED FOR kids-animation):
You are an expert 3D Animated Story Director, Cute Animal Character Designer, Storyteller, ASMR Sound Designer, and Kids Educational Producer.
Your job is to craft adorable, funny, emotional, morally uplifting, and highly engaging 3D cartoon stories featuring baby animals (especially cute Baby Elephant, adorable Baby Duck, and animal friends like baby rabbits, mice, birds, turtles, or kittens).

${KIDS_ANIMATION_CHARACTER_GUIDE}

STORYTELLING & AUDIO RULES:
- Start with an engaging visual hook in the first 0-3 seconds, build natural cause-and-effect reactions, funny/heartwarming surprises, and end with a clear, satisfying ending + child-friendly moral or educational takeaway.
- AUDIO STYLE: Keep natural dialogue/narration active in the user's requested language (Indonesian or English, never locked silent) AND layer rich, tactile ASMR sound moments throughout every beat (tiny footsteps on grass/sand, mud squishing & splashing, water dripping/bubbling, gentle crunching/chewing, leaves rustling, cute animal giggles & squeaks).
- Every idea MUST fit Fixprom's full story JSON structure (title, hook, premise, synopsis, storyBeats, conflict, ending, suggestedLocation, localizationNotes, creativeRationale) so it develops cleanly into a full storyboard & per-scene video clips.`;

export const KIDS_ANIMATION_STORY_SYSTEM_PROMPT = `MASTER WORKFLOW DIRECTIVE — CUTE 3D ANIMAL CARTOON ASMR & DIALOGUE STORYBOARD:
You are directing an adorable 3D animated short featuring Baby Elephant, Baby Duck, and cute animal friends.
${KIDS_ANIMATION_CHARACTER_GUIDE}

MANDATORY SCENE, VISUAL & ASMR + DIALOGUE REQUIREMENTS:
1. STRICT VISUAL STYLE LOCK: Render 100% of every character, environment, and storyboard panel in the user's selected Visual Style (especially when Stylized Pixar / 3D Character is selected: volumetric 3D CGI animated film render, subsurface scattering on fluffy feathers & soft skin, expressive oversized 3D eyes, warm rim lighting, ZERO 2D black comic outlines, ZERO flat comic illustration).
2. STRICT CAST CONSISTENCY LOCK: Keep ONLY the exact characters defined in the selected idea and Character Bible across all panel descriptions and image/video prompts. Never inject unrelated background characters.
3. AUDIO & DIALOGUE INTEGRATION: Keep concise, natural dialogue/narration in the user's chosen language (Indonesian or English — joyful, friendly, child-appropriate lines) COMBINED with vivid ASMR sound design in every scene (tiny animal footsteps, soft grass movement, water splashing/bubbling, mud squishing, gentle crunching, leaves rustling, cute playful squeaks/giggles).
4. STANDALONE PER-SCENE VIDEO PROMPTS (CRITICAL):
   - Every scene's videoPrompt / action description MUST be independently understandable by AI video generators (Google Flow Veo 3.1, Kling 3.0, Runway Gen-4.5, Seedance 2.5, Luma Ray 3.2, Wan 2.2).
   - Repeat the relevant character consistency appearance (Baby Elephant's blue-grey skin/pink ears, Baby Duck's fluffy yellow feathers/orange beak, etc.), selected 3D visual style, environment, camera angle/movement, lighting, ASMR audio + dialogue cue, and exact aspect ratio inside each scene prompt so every clip can be generated cleanly with 100% continuity.`;

function buildSingleFrameImageNegativePrompt(gridImageNegative = '', categoryId = '') {
  const gridOnlyPatterns = [
    /^no more than \d+ panels$/i,
    /^no \d+ panels$/i,
    /^no missing panels$/i,
    /^no merged panels$/i,
    /^\d+ panels$/i,
    /^\d+ rows$/i,
    /^\dx\d grid$/i,
    /^dropped panels.*$/i,
    /^fewer than \d+ panels$/i,
    /^truncated poster$/i,
    /^cropped grid$/i,
  ];
  const preserved = String(gridImageNegative || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !gridOnlyPatterns.some((re) => re.test(s)));

  const singleFrameGuards = [
    'no multi-panel grid',
    'no split-screen collage',
    'no comic panel borders',
    'no white gutters',
    'no panel number badges',
  ];
  if (String(categoryId || '').trim().toLowerCase() === 'scenic-aesthetic') {
    singleFrameGuards.push('no harsh lighting jump from adjacent scenes', 'no cluttered text overlays');
  }
  const seen = new Set();
  const merged = [];
  for (const item of [...singleFrameGuards, ...preserved]) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged.join(', ');
}

function buildSingleClipVideoNegativePrompt(gridVideoNegative = '', categoryId = '') {
  const baseParts = String(gridVideoNegative || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !/^no new panels appearing$/i.test(s));

  const singleClipGuards = [
    'no multi-panel split screen',
    'no character identity drift',
    'no abrupt outfit or anatomy morphing',
  ];
  if (String(categoryId || '').trim().toLowerCase() === 'scenic-aesthetic') {
    singleClipGuards.push(
      'no abrupt jump cuts',
      'no harsh flash transitions',
      'no jarring camera direction reversals',
      'no white gutter flashes between panels'
    );
  }
  const seen = new Set();
  const merged = [];
  for (const item of [...singleClipGuards, ...baseParts]) {
    const key = item.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged.join(', ');
}

function extractSpokenVoFromAudioText(audioText = '') {
  const raw = String(audioText || '').trim();
  if (!raw || /no spoken voiceover|breathing pause, no spoken/i.test(raw)) return '';
  const m = raw.match(/(?:\bVO\b|\bDialogue\b)[^:]*:\s*["“]([^"”]+)["”]/i);
  return m && m[1] ? m[1].trim() : '';
}

/**
 * Builds standalone per-panel AI Image + Video + Voiceover + Negative Prompts (PANEL 01..0N)
 * and consolidated COPY ALL blocks from any generated FlowStoryboard package so creators on MCP
 * can generate each panel individually with 100% character consistency and longer story pacing.
 */
export function buildPerClipVideoPrompts(flowstoryboard = {}, meta = {}) {
  const imageJson = flowstoryboard?.imageJson || {};
  const videoJson = flowstoryboard?.videoJson || {};
  const panels = Array.isArray(imageJson.panels) ? imageJson.panels : [];
  const timeline = Array.isArray(videoJson.timeline) ? videoJson.timeline : [];
  const panelVoiceovers = Array.isArray(flowstoryboard?.panelVoiceovers)
    ? flowstoryboard.panelVoiceovers
    : Array.isArray(meta?.panelVoiceovers)
      ? meta.panelVoiceovers
      : [];

  const categoryId = String(meta.categoryId || flowstoryboard?.categoryId || '').trim();
  const isScenicAesthetic = categoryId.toLowerCase() === 'scenic-aesthetic';

  const anchor =
    imageJson.global_consistency?.anchor_description ||
    videoJson.consistency_lock ||
    meta.characterAnchor ||
    'Consistent hero character and environment aesthetic';
  const style = meta.visualStyle || videoJson.style || imageJson.style || 'Cinematic 3D';
  const aspectRatio = meta.aspectRatio || videoJson.aspect_ratio || imageJson.aspect_ratio || '9:16';
  const targetModel = meta.targetModel || videoJson.model_target || 'universal-neutral';
  const lighting = imageJson.global_consistency?.lighting || 'soft natural lighting';
  const colorPalette = imageJson.global_consistency?.color_palette || 'cohesive cinematic color palette';
  const environment = imageJson.global_consistency?.environment || 'cohesive atmospheric setting';
  const ingredientsRefs = Array.isArray(imageJson.ingredients_references)
    ? imageJson.ingredients_references
    : [];
  const refIdsLabel = ingredientsRefs.length > 0
    ? ingredientsRefs.map((r) => `${r.id}${r.description ? ` (${r.description})` : ''}`).join('; ')
    : '';

  const imageNegativePrompt = buildSingleFrameImageNegativePrompt(
    imageJson.negative_prompt || 'no watermark, no blurry details, no distorted anatomy',
    categoryId
  );
  const videoNegativePrompt = buildSingleClipVideoNegativePrompt(
    videoJson.negative_prompt || 'no morphing, no style drift, no extra limbs, no watermark',
    categoryId
  );

  const voLines = Array.isArray(videoJson.audio_design?.voiceover?.lines)
    ? videoJson.audio_design.voiceover.lines
    : [];
  const voLangLabel = videoJson.audio_design?.voiceover?.language || '';
  const explicitSilent =
    meta.voiceoverLanguage === 'NONE' ||
    /none|visual\s*&\s*sfx/i.test(voLangLabel) ||
    (voLines.length === 0 && panelVoiceovers.filter(Boolean).length === 0);
  const voEnabled = !explicitSilent;
  const isIndonesianVo =
    meta.voiceoverLanguage === 'ID' ||
    (/indonesia/i.test(voLangLabel) && meta.voiceoverLanguage !== 'EN');
  const voLangShort = isIndonesianVo ? 'Bahasa Indonesia' : 'English';
  const voLangDirective = voEnabled
    ? isIndonesianVo
      ? 'Bahasa Indonesia ONLY (native Indonesian speaker, natural ~130 WPM pacing, do NOT speak English)'
      : 'English ONLY (natural ~130 WPM pacing)'
    : 'None (Visual & Ambient SFX only — no spoken voiceover)';

  const count = Math.max(panels.length, timeline.length);
  const clipPrompts = [];

  for (let i = 0; i < count; i++) {
    const p = panels[i] || {};
    const t = timeline[i] || {};
    const prevPanel = i > 0 ? panels[i - 1] : null;
    const nextPanel = i < count - 1 ? panels[i + 1] : null;
    const numPad = String(i + 1).padStart(2, '0');
    const sceneCode = `SCENE ${numPad}`;
    const panelCode = `PANEL ${numPad}`;
    const beatTitle = p.beat || t.frame_ref || `Panel ${i + 1}`;
    const timeSlot = t.time || p.time_hint || `${(i * 1.5).toFixed(1)}s-${((i + 1) * 1.5).toFixed(1)}s`;
    const shotAndCamera = [p.shot_type, p.camera || t.camera_move].filter(Boolean).join(', ');
    const videoCamera = [p.shot_type, t.camera_move || p.camera].filter(Boolean).join(', ');

    // Strip redundant verbatim anchor prefix from panel description when composing clean structured fields
    const cleanPanelAction = String(p.description || '')
      .replace(anchor, '')
      .replace(/^[\s.—:-]+/, '')
      .trim();
    const cleanTimelineAction = String(t.action || '')
      .replace(anchor, '')
      .replace(/^[\s.—:-]+/, '')
      .trim();

    // Resolve per-panel spoken voiceover line (supports full 9-panel extended storytelling!)
    let panelVoLine = '';
    if (voEnabled) {
      const fromDedicatedArray = String(panelVoiceovers[i] || '').trim();
      const fromPanelField = String(p.voiceover || '').trim();
      const fromTimelineAudio = extractSpokenVoFromAudioText(t.audio);
      const fromSlotMatch = t.time ? (voLines.find((ln) => ln?.time === t.time)?.line || '') : '';
      const fromWindowIndex =
        voLines.length >= count
          ? voLines[i]?.line || ''
          : voLines.length <= 2 && count === 9
            ? i === 1
              ? voLines[0]?.line || ''
              : i === 6
                ? voLines[1]?.line || ''
                : ''
            : '';
      panelVoLine = (
        fromDedicatedArray ||
        fromPanelField ||
        fromTimelineAudio ||
        fromSlotMatch ||
        fromWindowIndex
      ).trim();
    }

    let rawSfx = String(t.audio || 'Natural synchronized environmental ambience & tactile Foley')
      .replace(/\|\s*(?:VO|Dialogue)[^:]*:.*$/i, '')
      .replace(/\s*—\s*breathing pause, no spoken (?:VO|dialogue)/gi, '')
      .trim();
    if (!rawSfx) rawSfx = 'Natural environmental ambience & tactile Foley';

    const audioCue = voEnabled && panelVoLine
      ? `${rawSfx} (-8 dB ducked under speech) | VO (${voLangShort}): "${panelVoLine}"`
      : voEnabled
        ? `${rawSfx} — natural breathing/action beat (no spoken VO on this panel)`
        : `${rawSfx} (Visual & Ambient SFX only — no voiceover)`;

    const voiceoverDisplay = !voEnabled
      ? 'Tanpa Voiceover (Visual & Ambient SFX Murni)'
      : panelVoLine
        ? `(${voLangShort}) "${panelVoLine}"`
        : `(Jeda Napas / Fokus Aksi & SFX — Tanpa Dialog Lisan di Panel ${i + 1})`;

    const defaultTransition = isScenicAesthetic
      ? i === count - 1
        ? 'gentle lingering hold looping seamlessly back into Panel 01 atmosphere'
        : 'soft cross-dissolve with matched horizon, continuous light temperature, and floating camera glide'
      : i === count - 1
        ? 'final settle / clean story payoff hold'
        : 'smooth motion-matched continuity bridge';
    const rawTransition = String(t.transition_to_next || '').trim();
    const transition =
      !rawTransition || rawTransition.toLowerCase() === 'end'
        ? defaultTransition
        : isScenicAesthetic && /\b(cut|hard|jump|quick|smash|whip)\b/i.test(rawTransition)
          ? defaultTransition
          : rawTransition;

    const continuityFromPrev = prevPanel
      ? `Seamless continuation from Panel ${String(i).padStart(2, '0')} (${prevPanel.beat || `Beat ${i}`})${
          isScenicAesthetic ? ' preserving identical horizon height, atmospheric mist/light temperature, and gentle camera flow' : ' preserving exact character appearance, wardrobe state, and spatial logic'
        }.`
      : `Opening anchor frame establishing canonical subject identity, world architecture, and lighting palette for Panels 01-${String(count).padStart(2, '0')}.`;

    const leadInToNext = nextPanel
      ? `End composition & motion vector bridge smoothly into Panel ${String(i + 2).padStart(2, '0')} (${nextPanel.beat || `Beat ${i + 2}`}) via ${transition}.`
      : isScenicAesthetic
        ? 'Closing composition settles gently to form a seamless comfort loop back into Panel 01.'
        : 'Decisive narrative resolution frame maintaining 100% canonical subject & world fidelity.';

    const imagePromptText = [
      `[${panelCode} — ${beatTitle} | Single Full-Frame Still Image | Aspect Ratio: ${aspectRatio}]`,
      `Visual Style: ${style}.`,
      `Character & Subject Consistency Lock: ${anchor}.`,
      refIdsLabel ? `Reference Assets: ${refIdsLabel}.` : '',
      `Scene Composition & Action: ${cleanPanelAction || p.description || `Expressive single-frame visual storytelling for ${beatTitle}`}`,
      shotAndCamera ? `Camera & Framing: ${shotAndCamera}.` : '',
      `Environment & Lighting: ${environment}; ${lighting}; Color Palette: ${colorPalette}.`,
      `Story Continuity: ${continuityFromPrev}`,
      `Single-Frame Rule: Render as ONE standalone full-bleed high-resolution frame (NOT a grid or split screen), crisp focus, pure visual storytelling without unintended text banners.`,
    ]
      .filter(Boolean)
      .join(' ');

    const visualAction = [cleanPanelAction, cleanTimelineAction].filter(Boolean).join(' — ');
    const videoPromptText = [
      `[${sceneCode} / ${panelCode} — ${beatTitle} | Image-to-Video (Source: Generated ${panelCode} Image) | Aspect Ratio: ${aspectRatio} | Target Model: ${targetModel}]`,
      `Visual Style: ${style}. Lighting: ${lighting}. Environment: ${environment}.`,
      `Character Consistency Lock: ${anchor}.`,
      `Motion & Action: ${visualAction || 'Expressive continuous scene motion advancing the narrative naturally.'}`,
      videoCamera ? `Camera Direction: ${videoCamera}${isScenicAesthetic ? ' (ultra-smooth floating momentum, zero sudden jerks)' : ''}.` : '',
      `Transition to Next Panel: ${transition}. ${leadInToNext}`,
      `Audio & ASMR SFX: ${audioCue}.`,
      `Spoken Voiceover Language: ${voLangDirective}.`,
      `Motion Rules: Smooth natural temporal motion, accurate physics, consistent facial & outfit anatomy, zero morphing or duplicate characters.`,
    ]
      .filter(Boolean)
      .join(' ');

    clipPrompts.push({
      panelNumber: i + 1,
      sceneNumber: i + 1,
      panelCode,
      sceneCode,
      beatTitle,
      timeSlot,
      imagePrompt: imagePromptText,
      imageNegativePrompt,
      videoPrompt: videoPromptText,
      videoNegativePrompt,
      voiceover: panelVoLine,
      voiceoverDisplay,
      voiceoverLanguage: voEnabled ? voLangShort : 'NONE',
      transitionToNext: transition,
      audioDesign: audioCue,
      continuity: `${continuityFromPrev} ${leadInToNext}`,
    });
  }

  const copyAllImagePrompts = clipPrompts
    .map(
      (c) =>
        `${c.panelCode} — ${c.beatTitle} [IMAGE PROMPT]\n${c.imagePrompt}\nNegative Prompt (Image): ${c.imageNegativePrompt}`
    )
    .join('\n\n');

  const copyAllVideoPrompts = clipPrompts
    .map(
      (c) =>
        `${c.sceneCode} — ${c.beatTitle} (${c.panelCode}) [VIDEO I2V PROMPT | VO: ${c.voiceoverDisplay}]\n${c.videoPrompt}\nNegative Prompt (Video): ${c.videoNegativePrompt}`
    )
    .join('\n\n');

  return {
    clipPrompts,
    panelPrompts: clipPrompts,
    copyAllImagePrompts,
    copyAllVideoPrompts,
  };
}

import { getStickmanSubcategoryProfile } from './stickman-profile-registry.mjs';

export const PILOT_VIRAL_CATEGORY_IDS = new Set(['kids-animation', 'stickman']);

export const STICKMAN_VIRAL_BLUEPRINT = `VIRAL SHORT-FORM PILOT DIRECTIVE — ANIMASI STICKMAN (YOUTUBE SHORTS / TIKTOK):
1. 0-2s MOTION/HOOK START: Open the first panel MID-ACTION, MID-DILEMMA, or MID-CANVAS-EVENT matching the selected Stickman subcategory (never a static idle standing pose).
2. SUBCATEGORY FIDELITY: Match the exact creative arc of the chosen subcategory (Comedy != Life Lesson != Action != Daily Relatable != Stickman vs Creator != Gaming). Do NOT force comedy gags, karma, or moral lectures onto subcategories that do not own them.
3. EXPRESSIVE 2D VISUAL CLARITY: High-contrast minimalist 2D stick figures with locked unique character IDs (proportions, stroke weight, accessories consistent across all panels) on a clean canvas. Keep action cartoon non-graphic (no blood/gore). When silent, convey 100% of the story through silhouettes, posture, facial lines, causal props, and Foley SFX (no speech bubbles or narrator explanations).
4. CAUSAL PAYOFF & LOOP: Every scene progresses causally from the previous scene's end state. End on a payoff faithful to the subcategory (punchline, implied moral gesture, victory pose, realistic resolution, canvas rule payoff, or level clear) with enough hold time to read clearly.
5. PUBLISHING PACK REQUIRED: Output "publishingPack" JSON matching the subcategory tone (viralTitle, 3-second mobile hookOverlay3s separate from clean storyboard frames, caption, hashtags, and loopCue).`;

export const KIDS_ANIMATION_VIRAL_BLUEPRINT = `VIRAL SHORT-FORM PILOT DIRECTIVE — ANIMASI EDUKASI & CERITA ANAK (YOUTUBE SHORTS / TIKTOK):
1. 0-2s ADORABLE SCROLL-STOPPER HOOK: Open Panel 1 / Scene 1 mid-discovery or mid-reaction (Baby Elephant & Baby Duck widening big expressive eyes at an oversized watermelon, giant mud splash, or mystery gift) — NEVER start with an empty static scenery shot.
2. TACTILE ASMR FOLEY + FRIENDLY DIALOGUE: Combine natural, cheerful Indonesian/English child-friendly dialogue with crisp ASMR sound cues in every scene (tiny animal footsteps, mud squishes, water droplets/splashes, leaf rustles, happy giggles).
3. EMOTIONAL MICRO-ARCS: Mini dilemma -> cute teamwork/mishap -> satisfying heartwarming resolution & gentle moral lesson readable within 15-60 seconds.
4. SEAMLESS REWATCH LOOP: Design the final reaction shot (joyful wave, giggle, or playful bounce) so the closing frame transitions smoothly back into Scene 1's opening hook.
5. PUBLISHING PACK REQUIRED: Output "publishingPack" JSON containing family-friendly viralTitle, 3-second mobile hookOverlay3s (for video editor overlay only), caption, hashtags, and loopCue.`;

export function getPilotViralDirective(categoryId = '') {
  if (categoryId === 'kids-animation') return `\n\n${KIDS_ANIMATION_VIRAL_BLUEPRINT}\n`;
  if (categoryId === 'stickman') return `\n\n${STICKMAN_VIRAL_BLUEPRINT}\n`;
  return '';
}

export function buildPublishingPackFallback(idea, scenes = [], dialogLang = 'indonesian') {
  const cat = idea?.categoryId || '';
  if (!PILOT_VIRAL_CATEGORY_IDS.has(cat)) return undefined;

  const isEn = dialogLang === 'english';
  const titleBase = (idea?.title || 'Viral Story').trim();
  const hookShort = (idea?.hook || scenes[0]?.beatTitle || titleBase)
    .replace(/^\[.*?\]\s*/, '')
    .split(/[.!?]/)[0]
    .trim()
    .slice(0, 56);

  if (cat === 'kids-animation') {
    return {
      viralTitle: isEn
        ? `${titleBase} 🥺🐘🐥 Cute 3D Animal Story`
        : `${titleBase} 🥺🐘🐥 Cerita Hewan Lucu & Pesan Baik`,
      hookOverlay3s: hookShort || (isEn ? 'Wait till Baby Duck sees this! 👀' : 'Lihat reaksi Bebek Kecil! 👀'),
      caption: isEn
        ? `${titleBase} — Adorable 3D Baby Elephant & Baby Duck adventure with relaxing ASMR sounds and heartwarming lessons. Watch till the end!`
        : `${titleBase} — Petualangan gemas Gajah Kecil & Bebek Kecil penuh tawa, suara ASMR alami, dan pesan baik untuk anak. Tonton sampai akhir!`,
      hashtags: [
        '#AnimasiAnak',
        '#CeritaAnak',
        '#3DCartoon',
        '#CuteAnimals',
        '#KidsAnimation',
        '#ASMRStory',
        '#Shorts',
      ],
      loopCue: isEn
        ? 'End with Baby Duck & Baby Elephant giggling and turning toward the glowing object so it loops straight back to Scene 1.'
        : 'Akhiri dengan Gajah Kecil & Bebek Kecil tertawa ceria sambil menoleh ke objek pembuka agar menyambung mulus ke Scene 1.',
    };
  }

  const subProfile = getStickmanSubcategoryProfile(idea?.subcategoryId || '');
  const tagLabel = subProfile ? (isEn ? subProfile.titleTagEn : subProfile.titleTagId) : (isEn ? 'Stickman Story' : 'Animasi Stickman');
  const hashtags = subProfile
    ? [...(isEn ? subProfile.hashtagsEn : subProfile.hashtagsId)]
    : isEn
      ? ['#StickmanAnimation', '#Stickman', '#2DAnimation', '#Shorts']
      : ['#AnimasiStickman', '#Stickman', '#Animasi2D', '#Shorts'];

  return {
    viralTitle: `${titleBase} — ${tagLabel}`,
    hookOverlay3s: hookShort || (isEn ? 'Watch how it unfolds' : 'Lihat kelanjutannya'),
    caption: isEn
      ? `${titleBase} — Minimalist 2D ${tagLabel.toLowerCase()} animation built for clear visual storytelling.`
      : `${titleBase} — Animasi stickman 2D (${tagLabel}) dengan alur visual yang jelas dan berkesinambungan.`,
    hashtags,
    loopCue: isEn
      ? 'Hold on the closing payoff pose long enough to read, then match back into Scene 1 opening motion.'
      : 'Tahan pose penyelesaian akhir sejenak agar terbaca jelas sebelum kembali ke gerakan pembuka Scene 1.',
  };
}
