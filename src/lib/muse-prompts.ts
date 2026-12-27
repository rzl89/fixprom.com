import { affiliateDirection } from './flowstoryboard/affiliate-video.mjs';
import { motionCue } from './flowstoryboard/visual-continuity.mjs';
import type { Project, StoryboardImagePromptJSON, StoryboardVideoPromptJSON } from '@/types';
import { buildPanelTimelineSpec } from './flowstoryboard/video-duration.mjs';

export type MuseMode = 'text' | 'image';

export const museDirections: Record<string, string> = {
  'time-travel': 'Keep clothing, tools and architecture faithful to the period around the visitor.',
  stickman: 'Keep line thickness and proportions steady. Show emotion through clear poses.',
  'relatable-animated': 'Let small shifts in posture and expression carry the everyday emotion.',
  microdrama: 'Follow the speakers’ eye lines and give silent reactions room to register.',
  'what-if': 'Show each consequence growing directly out of its cause.',
  'ai-transformation': 'Keep the subject aligned as its surface and silhouette change.',
  'miniature-giant': 'Use familiar objects and contact shadows to make the difference in scale clear.',
  'fantasy-mythology': 'Let any supernatural light fall naturally across nearby faces and objects.',
  'satisfying-restoration': 'Keep the point of contact visible as the surface changes under the tool.',
  'scenic-aesthetic': 'Let subtle movement in the landscape set the pace.',
  'kids-animation': 'Use gentle motion and clear expressions that children can follow.',
  'educational-facts': 'Keep the explanation grounded in observable details and accurate proportions.',
  'mystery-horror': 'Build tension through pauses and what remains just out of view.',
  'animal-pet': 'Keep the animal’s anatomy, markings and movement true to its species.',
  'comedy-meme': 'Time the reaction so the visual joke lands clearly.',
  'food-imagination': 'Show the texture of the food and how it responds to movement.',
  'product-story': 'Keep the product’s shape, finish and original packaging consistent throughout.',
  'affiliate-marketing': 'Show the actual product in use with its original branding. Avoid unsupported claims.',
  'howto-cooking': 'Keep the ingredients and utensils in view as the food changes texture.',
  'howto-diy': 'Show where the tool meets the material and how the workpiece changes.',
  'howto-survival': 'Keep hand placement, equipment and terrain visible during each step.',
  'howto-gardening': 'Show the plant, soil and root structure at a consistent scale.',
  'howto-science': 'Keep the apparatus in view so the physical change is easy to observe.',
  'howto-productivity': 'Make the order of actions and the resulting change in the workspace clear.',
};

function clean(value: unknown) {
  if (typeof value !== 'string' || /^\s*(?:\{|\[\s*[{"])/.test(value)) return '';
  return value.replace(/\[[^\]]*\]|[{}`]/g, '').replace(/\bIMAGE_[A-Z_]+\b/g, 'the reference')
    .replace(/\s+/g, ' ').trim().replace(/[.;]+$/, '');
}

function prose(...parts: (string | undefined | false)[]) {
  return [...new Set(parts.filter(Boolean))].map(s => /[.!?”]$/.test(String(s)) ? s : s + '.').join(' ');
}

function transitionCue(value: string) {
  if (/match on action|natural motion cut/i.test(value)) return 'Cut on movement so the action carries into the next shot';
  if (/seamless loop/i.test(value)) return 'Return smoothly to the opening frame for a continuous loop';
  if (/smooth final hold/i.test(value)) return 'Hold the final pose briefly';
  if (/hard cut/i.test(value)) return 'Cut directly to the next shot';
  if (/fade-out/i.test(value)) return 'Fade out gently';
  if (/keyframe morph/i.test(value)) return 'Move smoothly into the next reference pose';
  return value;
}

function castFor(project: Project, index: number) {
  const scene = project.scenes[index];
  const visible = scene.visibleCharacters;
  const characters = project.characters || [];
  const named = characters.filter(c => c.name && clean(scene.englishAction).toLowerCase().includes(c.name.toLowerCase()));
  return characters.flatMap(c => {
    if (visible?.length && !visible.includes(c.name)) return [];
    const anchor = clean(c.englishAnchor).split(' AND ')[0]
      .replace(/Canonical wardrobe locked across all .*?shots:.*/i, '').trim();
    const detail = clean(anchor) || [clean(c.appearance), clean(c.clothing)].filter(Boolean).join(', ');
    if (!detail || (!visible?.length && named.length && !named.includes(c))) return [];
    if (detail.includes(c.name) || !c.name) return [detail];
    return ['Show ' + c.name + ' as ' + detail.replace(/^(A|An|The) /, word => word.toLowerCase())];
  }).join('. ');
}

function spokenText(video: StoryboardVideoPromptJSON, project: Project, index: number, enabled: boolean) {
  if (!enabled || video.dialogue_mode === 'none' || project.dialogueMode === 'none') return '';
  const scene = project.scenes[index];
  const shot = video.timeline?.[index];
  const lines = video.audio_design?.voiceover?.lines;
  const dialogue = project.categoryId === 'microdrama' ||
    (video.dialogue_mode || project.dialogueMode) === 'character_dialogue';
  const entry = (Array.isArray(lines) ? lines : []).find(item => typeof item.time === 'string' && (item.time === shot?.time ||
    item.time.split(/\s*[-–]/)[0] === shot?.time?.split(/\s*[-–]/)[0]));
  const fallback = dialogue ? scene.dialogue : scene.voiceoverLine || scene.narration || scene.dialogue;
  const raw = (entry?.line ?? (lines ? '' : fallback))?.trim();
  if (!raw) return '';
  const match = (dialogue || entry?.speaker) && raw.match(/^([^:]{1,60}):\s+(.+)$/);
  const speaker = (entry?.speaker || scene.dialogueSpeaker || (match ? match[1] : '')).split(/→|->/)[0].trim();
  const line = (match ? match[2] : raw).replace(/^["“]|["”]$/g, '');
  return (dialogue || speaker ? (speaker || 'The speaker') + ' says' : 'The narrator says') + ' “' + line + '”';
}

export function buildMusePrompts(project: Project, image: StoryboardImagePromptJSON,
  video: StoryboardVideoPromptJSON, enabled: boolean, mode: MuseMode) {
  const { scenes, categoryId } = project;
  const timing = buildPanelTimelineSpec(video.duration_seconds, scenes.length, categoryId);
  const style = clean(video.style || image.style).replace(/^\d+ — /, '').split(' — ')[0].replaceAll('_', ' ');
  const ratio = video.aspect_ratio || image.aspect_ratio;
  const look = prose(style && 'Use ' + (/^[aeiou]/i.test(style) ? 'an ' : 'a ') + style.toLowerCase() + ' style', ratio && 'Frame the video in ' + ratio);
  const direction = affiliateDirection(categoryId, project.selectedIdea?.affiliateFormat || video.affiliate_format) || museDirections[categoryId] || 'Keep the action and its consequences easy to follow.';
  const continuity = 'Keep faces, clothing and objects consistent as the action unfolds.';
  const intro = mode === 'image'
    ? 'Animate each matching reference in order, one full screen image at a time. Preserve the opening pose and framing. Never show the storyboard grid'
    : 'Create a video from the following scenes';
  const header = prose(intro, look, 'The video lasts ' + video.duration_seconds + ' seconds', direction, continuity);
  const clips = scenes.map((scene, i) => {
    const panel = image.panels?.[i];
    const shot = video.timeline?.[i];
    const duration = timing.panelSeconds[i] || video.duration_seconds / scenes.length;
    const action = clean(scene.englishAction || panel?.action || scene.action || scene.characterActions || scene.summary);
    const setting = clean(scene.englishSetting || project.worldBible?.englishEnvironment ||
      image.global_consistency?.environment || scene.location?.description);
    const camera = scene.camera;
    const movement = clean(camera?.movement || shot?.camera_move);
    const size = clean(camera?.shot || panel?.shot_type).toLowerCase();
    const angle = clean(camera?.angle).toLowerCase();
    const framing = [size, angle && !size.includes(angle) && angle, duration >= 3 && camera?.framing]
      .map(clean).filter(Boolean).join(', ');
    const light = clean(scene.lighting || image.global_consistency?.lighting);
    const reaction = clean(scene.englishReaction || panel?.reaction || scene.reaction);
    const emotion = clean(scene.englishEmotion || panel?.emotion || scene.emotion);
    const key = clean(scene.englishKeyObject || panel?.key_object).replace(/^Primary focal story element$/i, '');
    const equipment = clean(scene.englishEquipment);
    const props = [key || (!equipment && scene.keyObject), ...(Array.isArray(scene.props) ? scene.props : [])
      .filter(p => !(key || equipment) || p !== scene.keyObject)]
      .map(clean).filter(p => p && !/^(Primary focal story element|Properti (utama )?(cerita|adegan).*|Perangkat digital|Objek utama adegan)$/i.test(p))
      .filter(p => !(action + ' ' + equipment).toLowerCase().includes(p.toLowerCase()));
    const sound = clean(scene.englishSfx || shot?.audio?.match(/^SFX:\s*([^|]+)/i)?.[1]
      ?.split(/\s*(?:\(|— breathing pause)/)[0]);
    const speech = spokenText(video, project, i, enabled);
    const state = scene.fightState || (panel as {event_state?: {start?: string; end?: string}})?.event_state;
    const cast = /host behind lens/i.test(panel?.description || '') ? 'Keep the host behind the camera' : castFor(project, i);
    const transition = clean(shot?.transition_to_next).replaceAll(';', ',');
    const before = prose(setting, cast, clean(state?.start), light && 'Use ' + light.toLowerCase());
    const after = prose(equipment, motionCue(scene), props.length > 0 && 'Draw attention to the following details — ' + [...new Set(props)].join(', '),
      reaction !== 'Authentic expressive gaze and natural body language' && reaction,
      duration >= 2 && emotion && 'Convey a sense of ' + emotion.toLowerCase(),
      framing && 'Frame the action in ' + (/^[aeiou]/i.test(framing) ? 'an ' : 'a ') + framing,
      movement, sound && (/^silence|^silent/i.test(sound) ? 'Keep the scene silent' : 'Let us hear ' + sound.toLowerCase()),
      speech || (enabled ? 'No new spoken line' : 'No speech'), clean(state?.end), scene.script?.directionEn || transitionCue(transition));
    const opening = mode === 'image'
      ? 'Animate the supplied scene image from its exact starting pose and framing. Keep it full screen'
      : 'Create one continuous shot';
    return {
      time: shot?.time || timing.slots[i], action,
      body: (edit?: string) => prose(before, edit || action, after),
      prompt: (edit?: string) => prose(opening, look, 'Let the action unfold over ' + duration + (duration === 1 ? ' second' : ' seconds'),
        before, edit || action, after, direction, continuity),
    };
  });
  return { clips, full: (edits: Record<number, string> = {}) => [header, ...clips.map((clip, i) =>
    'Scene ' + (i + 1) + ' (' + clip.time + ')\n' + clip.body(edits[i]))].join('\n\n') };
}

export interface LocalModel {
  availability(): Promise<string>;
  create(): Promise<{ prompt(input: string): Promise<string>; destroy(): void }>;
}

export async function refineAction(action: string, model?: LocalModel) {
  if (!model || await model.availability() !== 'available') return null;
  const session = await model.create();
  try {
    const result = (await session.prompt(
      'Rewrite only the following visible action as one or two natural, vivid English sentences. ' +
      'Preserve every name, object, tool, weapon, hand, position and change of state exactly. ' +
      'Do not add details, speech, headings, markup or instructions. Return only the revised action.\n' + action
    )).trim();
    if (!result || /[{}[\]`#\n]/.test(result) || result.length > Math.max(500, action.length * 2)) {
      throw new Error('Invalid prose');
    }
    return result;
  } finally {
    session.destroy();
  }
}
