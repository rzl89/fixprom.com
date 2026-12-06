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

/**
 * Builds standalone per-clip AI video prompts (SCENE 01..0N) and a consolidated
 * COPY ALL block from any generated FlowStoryboard package.
 */
export function buildPerClipVideoPrompts(flowstoryboard = {}, meta = {}) {
  const imageJson = flowstoryboard?.imageJson || {};
  const videoJson = flowstoryboard?.videoJson || {};
  const panels = Array.isArray(imageJson.panels) ? imageJson.panels : [];
  const timeline = Array.isArray(videoJson.timeline) ? videoJson.timeline : [];

  const anchor =
    imageJson.global_consistency?.anchor_description ||
    videoJson.consistency_lock ||
    meta.characterAnchor ||
    'Consistent hero character and environment aesthetic';
  const style = meta.visualStyle || videoJson.style || imageJson.style || 'Cinematic 3D';
  const aspectRatio = meta.aspectRatio || videoJson.aspect_ratio || imageJson.aspect_ratio || '9:16';
  const targetModel = meta.targetModel || videoJson.model_target || 'universal-neutral';
  const lighting = imageJson.global_consistency?.lighting || 'soft natural lighting';
  const environment = imageJson.global_consistency?.environment || 'cohesive atmospheric setting';

  const voLines = Array.isArray(videoJson.audio_design?.voiceover?.lines)
    ? videoJson.audio_design.voiceover.lines
    : [];
  const voLangLabel = videoJson.audio_design?.voiceover?.language || '';
  const voEnabled = voLines.length > 0 && !/none/i.test(voLangLabel);
  const isIndonesianVo = /indonesia/i.test(voLangLabel);
  const voLangDirective = voEnabled
    ? isIndonesianVo
      ? 'Bahasa Indonesia ONLY (native Indonesian narrator, do NOT speak English)'
      : `${voLangLabel} ONLY`
    : 'None (Visual & SFX only — no spoken voiceover)';

  const count = Math.max(panels.length, timeline.length);
  const clipPrompts = [];

  for (let i = 0; i < count; i++) {
    const p = panels[i] || {};
    const t = timeline[i] || {};
    const sceneCode = `SCENE ${String(i + 1).padStart(2, '0')}`;
    const beatTitle = p.beat || t.frame_ref || `Scene ${i + 1}`;
    const timeSlot = t.time || p.time_hint || `${i * 1.1}s`;
    const visualAction = [p.description, t.action].filter(Boolean).join(' — ');
    const camera = [p.shot_type, t.camera_move || p.camera].filter(Boolean).join(', ');
    let audioCue = t.audio || 'Natural synchronized ASMR SFX and dialogue/narration';
    if (voEnabled && !/\bVO\b/i.test(audioCue) && !/breathing pause, no spoken VO/i.test(audioCue)) {
      const slotMatchedVo = t.time ? voLines.find((ln) => ln?.time === t.time)?.line : '';
      const matchedVo =
        slotMatchedVo ||
        (voLines.length >= count
          ? voLines[i]?.line
          : voLines.length <= 2 && count === 9
          ? i === 1
            ? voLines[0]?.line
            : i === 6
            ? voLines[1]?.line
            : ''
          : '');
      if (matchedVo) {
        audioCue = `${audioCue} (-8 dB ducked under speech) | VO (${isIndonesianVo ? 'Bahasa Indonesia' : voLangLabel || 'Spoken'}): "${matchedVo}"`;
      }
    }
    const transition = t.transition_to_next || (i === count - 1 ? 'final settle / end' : 'smooth natural cut');

    const promptText = [
      `[${sceneCode} — ${beatTitle} | Aspect Ratio: ${aspectRatio} | Target Model: ${targetModel}]`,
      `Visual Style: ${style}. Lighting: ${lighting}. Environment: ${environment}.`,
      `Character Consistency Lock: ${anchor}.`,
      `Action & Composition: ${visualAction || 'Expressive scene action continuing the story naturally.'}`,
      camera ? `Camera Direction: ${camera}.` : '',
      `Audio & ASMR SFX: ${audioCue}.`,
      `Spoken Voiceover Language: ${voLangDirective}.`,
      `Motion Rules: Smooth natural motion, accurate physics, consistent anatomy, no morphing or duplicate characters.`,
    ]
      .filter(Boolean)
      .join(' ');

    clipPrompts.push({
      sceneNumber: i + 1,
      sceneCode,
      beatTitle,
      timeSlot,
      videoPrompt: promptText,
      audioDesign: audioCue,
      continuity: `Transition: ${transition}. Keep character proportions, colors, and props identical (${anchor}).`,
    });
  }

  const copyAllVideoPrompts = clipPrompts
    .map((c) => `${c.sceneCode} — ${c.beatTitle}\n${c.videoPrompt}`)
    .join('\n\n');

  return { clipPrompts, copyAllVideoPrompts };
}

export const PILOT_VIRAL_CATEGORY_IDS = new Set(['kids-animation', 'stickman']);

export const STICKMAN_VIRAL_BLUEPRINT = `VIRAL SHORT-FORM PILOT DIRECTIVE — ANIMASI STICKMAN (YOUTUBE SHORTS / TIKTOK):
1. 0-2s PATTERN-INTERRUPT HOOK (CRITICAL): Start Panel 1 / Scene 1 strictly MID-ACTION or MID-CHAOS (stickman mid-air falling, lunging for the last charger, dodging a giant red hazard, or arguing with the animator's mouse cursor). NEVER open with a slow static standing pose.
2. KINETIC TIMING & SLAPSTICK FOLEY: Exaggerated smear frames, squash-and-stretch impact, snappy 1.0-1.5s visual escalations, and punchy cartoon Foley SFX (whoosh, boing, elastic snap, chalk/pencil scratch, dramatic bass drop on twist).
3. GLOBAL VISUAL CLARITY: High-contrast crisp stickman silhouettes on clean white or dark studio canvas with bold accent colors (red = hazard/anger, amber = goal, blue = shock) so viewers understand every gag even muted on mobile.
4. SEAMLESS REWATCH LOOP: End the final beat with a punchline visual or recursive callback that loops cleanly back into Panel 1's opening motion to boost >100% completion rate.
5. PUBLISHING PACK REQUIRED: Output "publishingPack" JSON containing scroll-stopping viralTitle, 3-second mobile hookOverlay3s (separate from clean storyboard frames), SEO caption, hashtags, and loopCue.`;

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

  return {
    viralTitle: isEn
      ? `${titleBase} 💀⚡ (Wait for the Ending!)`
      : `${titleBase} 💀⚡ (Tonton Sampai Twist Akhir!)`,
    hookOverlay3s: hookShort || (isEn ? 'Nobody expected what happened next 👀' : 'Plot twist-nya bikin melongo 👀'),
    caption: isEn
      ? `${titleBase} — Fast-paced stickman comedy & kinetic action. Would you do the same? Drop your reaction below!`
      : `${titleBase} — Animasi stickman cepat penuh aksi & komedi relatable. Pernah ngalamin? Tulis di komentar!`,
    hashtags: [
      '#StickmanAnimation',
      '#AnimasiStickman',
      '#Stickman',
      '#PlotTwist',
      '#Shorts',
      '#FYP',
      '#AnimasiLucu',
    ],
    loopCue: isEn
      ? 'Cut directly on the final punchline freeze-frame or reset bounce back into Scene 1 opening motion.'
      : 'Potong tepat di ekspresi punchline terakhir atau pantulan balik agar langsung menyambung ke gerakan awal Scene 1.',
  };
}
