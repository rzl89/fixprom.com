/**
 * Specialized Master System Prompt for "kids-animation" (Animasi Edukasi & Cerita Anak)
 * Grounded in the user's Cute Animal Cartoon ASMR Story Video Generator workflow,
 * adapted to preserve Fixprom's existing story structure and active ID/EN dialogue + ASMR SFX.
 */

export const KIDS_ANIMATION_CHARACTER_GUIDE = `DEFAULT CHARACTER DESIGNS & STRICT CONSISTENCY LOCK:
1. BABY ELEPHANT (Recurring Main Character): Soft blue-grey skin, small rounded baby body, large expressive brown eyes, big floppy ears with warm pink inner ears, short cute trunk, small rounded feet, innocent friendly personality, realistic 3D animated skin & fluff details.
2. BABY DUCK (Recurring Main Character): Soft fluffy yellow feathers, round chubby body, large expressive eyes, small orange beak, tiny orange feet, soft feather details, playful energetic personality.
3. ANIMAL FRIENDS (Supporting as story requires): Cute baby mice, rabbits, birds, turtles, kittens, or forest friends with consistent proportions, colors, eyes, fur/feather textures, and exact anatomy (zero extra limbs or duplicate characters).`;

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
1. VISUAL STYLE LOCK: Premium 3D animated cartoon look, cute fluffy characters, soft detailed fur and feathers, oversized expressive eyes, soft warm natural lighting, balanced vibrant colors, realistic shadows/water/mud reflections, smooth physically believable animation, accurate anatomy.
2. AUDIO & DIALOGUE INTEGRATION: Keep concise, natural dialogue/narration in the user's chosen language (Indonesian or English — joyful, friendly, child-appropriate lines) COMBINED with vivid ASMR sound design in every scene (tiny animal footsteps, soft grass movement, water splashing/bubbling, mud squishing, gentle crunching, leaves rustling, cute playful squeaks/giggles).
3. STANDALONE PER-SCENE VIDEO PROMPTS (CRITICAL):
   - Every scene's videoPrompt / action description MUST be independently understandable by AI video generators (Google Flow Veo 3.1, Kling 3.0, Runway Gen-4.5, Seedance 2.5, Luma Ray 3.2, Wan 2.2).
   - Repeat the relevant character consistency appearance (Baby Elephant's blue-grey skin/pink ears, Baby Duck's fluffy yellow feathers/orange beak, etc.), environment, camera angle/movement, lighting, ASMR audio + dialogue cue, and exact aspect ratio inside each scene prompt so every clip can be generated cleanly with 100% continuity.`;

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
    const audioCue = t.audio || 'Natural synchronized ASMR SFX and dialogue/narration';
    const transition = t.transition_to_next || (i === count - 1 ? 'final settle / end' : 'smooth natural cut');

    const promptText = [
      `[${sceneCode} — ${beatTitle} | Aspect Ratio: ${aspectRatio} | Target Model: ${targetModel}]`,
      `Visual Style: ${style}. Lighting: ${lighting}. Environment: ${environment}.`,
      `Character Consistency Lock: ${anchor}.`,
      `Action & Composition: ${visualAction || 'Expressive scene action continuing the story naturally.'}`,
      camera ? `Camera Direction: ${camera}.` : '',
      `Audio & ASMR SFX: ${audioCue}.`,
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
