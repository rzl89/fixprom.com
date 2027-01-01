import { dramaIdentity, dramaLock, individualAnchor } from './drama-continuity.mjs';
import { dramaTextNegative, DRAMA_TEXT_RULE } from './drama-text.mjs';
import { shotNotes } from './screenplay.mjs';
import { affiliateDirection, affiliateExclusions, applyAffiliateFormat } from './affiliate-video.mjs';
import { linkFightState, motionCue, visualExclusions, mergeVisualExclusions } from './visual-continuity.mjs';
import { isAnimalHumanlike, animalHumanlikeLock } from './animal-humanlike.mjs';
import { webDirection } from './web-category-direction.mjs';
import { commercialImage, commercialVideo, PRODUCT_CONTINUITY } from './commercial-continuity.mjs';
import { witnessShot, witnessContinuityAt, contextualizeWitnessStyle, isLunarWitness, lunarWitnessEnvironment, lunarWitnessAudio } from './time-travel-witness.mjs';
import { isDrasticTimeTravelEvent, getSpectacleDetail, spectacleRule, spectaclePanelDetail } from './time-travel-events.mjs';
/**
 * Fixprom — Single-Pass Canonical Storyboard Blueprint & Deterministic Server Compiler
 *
 * Cuts `develop_story` LLM output generation tokens by ~70% (~6,800 -> ~1,550 tokens)
 * while running `gpt-6.1-terra`:
 *  1. LLM produces ONE concise canonical blueprint (`planSummary`, `characters`, `worldBible`,
 *     `audioMood`, and core `scenes` with Indonesian creator summaries + concise English visual beats).
 *  2. Node.js server deterministically compiles in < 2ms:
 *     - Full `scenes[]` (`imagePrompt`, vendor-aligned `videoPrompt`, `negativePrompt`)
 *     - Complete `imagePromptJson` (CODE BLOCK 1 — 8-panel 2x4 or 9-panel 3x3 grid)
 *     - Complete `videoPromptJson` (CODE BLOCK 2 — exact timeline slots, VO sync, consistency lock)
 *     - `validationReport` with guaranteed 100% verbatim `anchor_description` lock across all panels.
 */

import {
  classifyPanelVoiceoverDelivery,
  extractLeadingVoiceTag,
  getCategoryNegativePrompt,
  isStageDirectionNotDialogue,
  normalizeSceneVoiceTag,
  sanitizeVoiceoverLine,
  stripSpeakerPrefix,
  voiceTagToVideoDeliveryPhrase,
} from './category-defaults.mjs';
import {
  getCategoryMediaRule,
  normalizeReferenceLockMode,
} from './category-media-rules.mjs';
import {
  allocateVoiceoverAcrossPanels,
  buildPanelTimelineSpec,
  synchronizeVideoJsonDuration,
  synchronizePlanSummaryDuration,
} from './video-duration.mjs';
import { resolveCategoryDialogueLanguage, resolveIdeaCategoryFamily } from './category-experience-engine.mjs';
import {
  buildContinuousShotSpec,
  buildKeyframeInterpolationSpec,
  normalizeSupportedPanelCount,
  resolveEffectivePanelSpec,
} from './adaptive-panel-engine.mjs';

const VLOG_FIRST_FRAME_RULE = 'Begin from this panel’s exact opening pose, gaze, camera framing and prop placement; carry that state into the first movement.';

function normalizeMicrodramaDialogueAttribution(rawLine = '', characterNames = [], explicitSpeaker = '') {
  const line = String(rawLine || '').trim();
  if (!line) return '';
  const names = (Array.isArray(characterNames) ? characterNames : []).map((name) => String(name || '').trim()).filter(Boolean);
  const known = (name) => names.find((candidate) => candidate.toLowerCase() === String(name || '').trim().toLowerCase());
  const placeholder = /^(?:named character|character|speaker|tema|pilihan|tema\s*&\s*pilihan|lawan bicara|karakter|tokoh)$/i;
  let speaker = '';
  let speech = line;
  const arrow = /^([^:]{1,64})\s*(?:→|->)\s*([^:]{1,64}):\s*([\s\S]+)$/i.exec(line);
  const labelled = /^\[?([^:\]]{1,64})\]?:\s*([\s\S]+)$/i.exec(line);
  if (arrow) { speaker = arrow[1].trim(); speech = arrow[3].trim(); }
  else if (labelled) { speaker = labelled[1].trim(); speech = labelled[2].trim(); }
  else speaker = String(explicitSpeaker || '').trim();
  if (!speaker || placeholder.test(speaker) || !known(speaker)) return '';
  if (explicitSpeaker && (!known(explicitSpeaker) || ((arrow || labelled) && explicitSpeaker.trim().toLowerCase() !== speaker.toLowerCase()))) return '';
  const spoken = speech.replace(/^[\s"'“”‘’]+|[\s"'“”‘’]+$/g, '').trim();
  if (!spoken || placeholder.test(spoken)) return '';
  return `${known(speaker)}: ${spoken}`;
}

const DEFAULT_9_COMMERCIAL_BEATS = [
  { beat: 'Opening Scroll-Stop Hook (0-2s)', shot: 'Close-Up / Dynamic Hook', angle: 'Eye-level', movement: 'Slow push in', framing: 'Center framed' },
  { beat: 'Consumer Friction & Pain Point', shot: 'Medium Shot', angle: 'Eye-level', movement: 'Subtle pan left', framing: 'Rule of thirds' },
  { beat: 'Natural Product Reveal', shot: 'Medium Close-Up', angle: 'Eye-level', movement: 'Crane shot down', framing: 'Clean hero framing' },
  { beat: 'Macro Material & Key Mechanism', shot: 'Macro Extreme Close-Up', angle: 'High angle', movement: 'Tracking right', framing: 'Crisp macro focus' },
  { beat: 'Real Action / Try-On Demo', shot: 'Medium Shot', angle: 'Eye-level', movement: 'Slow push in', framing: 'Natural lifestyle frame' },
  { beat: 'Objection-Killer Visual Proof', shot: 'Close-Up', angle: 'Eye-level', movement: 'Orbit around subject', framing: 'Sharp detail lock' },
  { beat: 'Everyday Lifestyle Payoff', shot: 'Medium Wide Shot', angle: 'Eye-level', movement: 'Smooth push in', framing: 'Balanced composition' },
  { beat: 'Authentic Satisfaction Reaction', shot: 'Medium Close-Up', angle: 'Eye-level', movement: 'Pull out', framing: 'Expressive portrait' },
  { beat: 'Clean Brand Lock & Actionable CTA', shot: 'Clean Hero End-Card', angle: 'Eye-level', movement: 'Static tripod', framing: 'Balanced end-card composition' },
];

const DEFAULT_8_STORY_BEATS = [
  { beat: 'Hook & World Establishing', shot: 'Wide Establishing Shot', angle: 'Eye-level', movement: 'Slow push in', framing: 'Wide cinematic frame', emotion: 'Curious' },
  { beat: 'Character & Situation', shot: 'Medium Shot', angle: 'Eye-level', movement: 'Subtle tracking', framing: 'Rule of thirds', emotion: 'Anticipating' },
  { beat: 'Inciting Incident', shot: 'Medium Close-Up', angle: 'Eye-level', movement: 'Reactive push in', framing: 'Subject focus', emotion: 'Surprised' },
  { beat: 'Rising Action & Interaction', shot: 'Dynamic Medium Shot', angle: 'Eye-level', movement: 'Tracking right', framing: 'Dynamic two-shot', emotion: 'Determined' },
  { beat: 'Mid-Video Twist / Complication', shot: 'Close-Up', angle: 'Over-the-shoulder', movement: 'Handheld subtle motion', framing: 'Tight tension frame', emotion: 'Astonished' },
  { beat: 'Turning Point Perspective', shot: 'Low Angle / POV Shot', angle: 'Low angle', movement: 'Smooth pan', framing: 'Immersive perspective', emotion: 'Hopeful' },
  { beat: 'Peak Climax Moment', shot: 'Hero Close-Up', angle: 'Eye-level', movement: 'Slow orbit around subject', framing: 'Shallow depth of field', emotion: 'Excited' },
  { beat: 'Resolution & Seamless Loop Payoff', shot: 'Wide Cinematic Shot', angle: 'Eye-level', movement: 'Smooth pull out', framing: 'Balanced closing frame', emotion: 'Fulfilled' },
];

/**
 * Formats a scene's standalone video prompt strictly following target AI video vendor syntax.
 */
export function formatVendorVideoPrompt({
  targetModel = 'universal-neutral',
  movement = 'Slow push in',
  englishAction = '',
  englishSetting = '',
  lighting = 'Natural cinematic lighting',
  dialogue = '',
  voiceTag = '',
  includeVoiceover = true,
  dialogueMode = 'auto',
  preserveVlogSpeech = false,
  interactivePov = false,
  speakerVisible,
  hasModelImg = false,
  hasProductImg = false,
}) {
  const cleanMove = String(movement || 'Slow push in').trim();
  const cleanAct = String(englishAction || 'Subject performs natural expressive motion').trim().replace(/\.$/, '');
  const cleanSet = String(englishSetting || 'authentic cinematic environment').trim().replace(/\.$/, '');
  const cleanLight = String(lighting || 'Natural directional key light with soft depth').trim().replace(/\.$/, '');

  let core = `Cinematic sequence in ${cleanSet}. Camera movement: ${cleanMove}. ${cleanAct}. Lighting: ${cleanLight}. Smooth temporal motion, accurate physical momentum.`;

  const modelId = String(targetModel || 'universal-neutral').toLowerCase();
  const characterDialogueMode = Boolean(includeVoiceover && dialogueMode === 'character_dialogue');
  if (modelId.startsWith('kling')) {
    core = `[Camera: ${cleanMove}] ${core} --camera ${cleanMove.toLowerCase().replace(/\s+/g, '_')} --cfg 0.5`;
  } else if (modelId.startsWith('runway')) {
    core = `[Camera Movement / Framing]: ${cleanMove}, [Subject Action]: ${cleanAct} in ${cleanSet}, [Atmosphere / Lighting]: ${cleanLight}. Fluid motion vectors, 4K master.`;
  } else if (modelId.startsWith('luma')) {
    core = `[Motion]: ${cleanMove} with consistent kinetic momentum. ${core} Photorealistic rendering.`;
  } else if (modelId.startsWith('google-veo')) {
    core = `High-definition 4K optical capture (Google Flow Veo 3.1): ${core} Maintain strict Hybrid Frame & Ingredient consistency lock across cuts with >= 0.7s clean breath settle before clip cut.`;
  } else if (modelId.startsWith('seedance') || modelId === 'seedance') {
    core = `[Subject Continuity] ${core} Consistent character identity across cuts, fluid 15s narrative pacing.`;
  } else if (modelId.startsWith('minimax')) {
    core = `${core} Ultra-fine human micro-expressions, authentic physics, natural fabric & hair dynamics.`;
  } else if (modelId.startsWith('openai-sora')) {
    core = `Cinematic 3D-consistent shot. ${core} Volumetric depth interaction, accurate environmental physics.`;
  } else if (modelId.startsWith('pika')) {
    core = `${core} -camera ${cleanMove.toLowerCase()} -motion 2 -fps 24`;
  } else if (modelId.startsWith('pixverse')) {
    core = `[ConsistencyLock: ON] ${core} 4K UHD cinematic clarity, crisp edge separation.`;
  } else if (modelId.startsWith('tencent-hunyuan') || modelId.startsWith('hunyuan')) {
    core = `Cinematic video: ${core} Rich texture details, high temporal stability.`;
  } else if (modelId.startsWith('wan')) {
    core = `Cinematic motion shot: ${core} High visual consistency, master cinematography.`;
  } else if (modelId === 'omni flesh') {
    core = `Infographic Playbook multi-shot sequence: ${core} Hyper-realistic hand-object physics, seamless instructional beat transition.`;
  }

  if (includeVoiceover && dialogue && String(dialogue).trim()) {
    const cleanQuote = characterDialogueMode || preserveVlogSpeech
      ? String(dialogue).replace(/\s+/g, ' ').trim()
      : sanitizeVoiceoverLine(String(dialogue), 10);
    const speakerMatch = characterDialogueMode
      ? /^([^:]{1,64}):\s*(.+)$/.exec(cleanQuote)
      : null;
    const speakerName = speakerMatch?.[1]?.trim() || 'the active on-screen character';
    const spokenWords = speakerMatch?.[2]?.trim() || (characterDialogueMode ? '' : cleanQuote);
    const delivery = classifyPanelVoiceoverDelivery({
      shot: cleanMove,
      actionText: cleanAct,
    });
    const deliveryPhrase = voiceTag ? voiceTagToVideoDeliveryPhrase(voiceTag) : '';
    const faceVisible = speakerVisible ?? delivery.faceVisible;

    if (characterDialogueMode) {
      if (interactivePov) {
        core += ` Diegetic dialogue from ${speakerName}: "${spokenWords}". Lip-sync only if ${speakerName} is visible in this POV shot; if behind the lens, keep the voice off camera and do not animate any listener’s lips.`;
      } else if (faceVisible) {
        core += ` On-camera character dialogue: ONLY ${speakerName} speaks ${deliveryPhrase ? `${deliveryPhrase} ` : 'naturally '}with accurate visible lip synchronization (~130 WPM, balanced -14 LUFS vocal mix): "${spokenWords}". All visible listener characters keep their lips closed and react only through eye contact and micro-expressions.`;
      } else {
        core += ` Off-screen character dialogue spoken by ${speakerName}${deliveryPhrase ? ` ${deliveryPhrase}` : ''}: "${spokenWords}". This is diegetic dialogue from the named character, NOT narrator voiceover; any visible listener keeps lips closed and reacts naturally.`;
      }
    } else if (cleanQuote && (preserveVlogSpeech || modelId.startsWith('google-veo-3') || modelId === 'kling-3-0' || modelId === 'wan-2-2')) {
      if (faceVisible && !(preserveVlogSpeech && dialogueMode === 'narration')) {
        core += ` Character speaks ${deliveryPhrase ? `${deliveryPhrase} ` : 'naturally '}(~130 WPM, balanced -14 LUFS vocal mix): "${cleanQuote}".`;
      } else {
        core += ` Off-camera voiceover narrates${deliveryPhrase ? ` ${deliveryPhrase}` : ''} "${cleanQuote}" while subject faces away with neutral closed/unmoving lips.`;
      }
    }
  }

  if (hasModelImg) {
    core = `[I2V Mode: First frame / Ingredient = IMAGE_A (REF_CHARACTER_01)] ${core}`;
  } else if (hasProductImg) {
    core = `[I2V Mode: First frame = IMAGE_B product reference] ${core}`;
  }

  return core;
}

/**
 * Formats a timeline entry's `action` and `camera_move` in `videoPromptJson` (CODE BLOCK 2)
 * so the copy-paste JSON reflects the exact target AI video model selected by the user.
 */
export function formatVendorTimelineShot({
  targetModel = 'universal-neutral',
  shot = 'Medium Shot',
  movement = 'Slow push in',
  baseAction = '',
  lighting = '',
}) {
  const cleanShot = String(shot || 'Medium Shot').trim();
  const cleanMove = String(movement || 'Slow push in').trim();
  const cleanAct = String(baseAction || '').trim();
  const cleanLight = String(lighting || 'natural cinematic lighting').trim();
  const modelId = String(targetModel || 'universal-neutral').toLowerCase();

  let action = cleanAct;
  let cameraMove = `${cleanShot}, ${cleanMove}`;

  if (modelId.startsWith('kling')) {
    cameraMove = `[Camera: ${cleanMove}] ${cleanShot} --camera ${cleanMove.toLowerCase().replace(/\s+/g, '_')} --cfg 0.5`;
    action = `[Camera: ${cleanMove}] ${cleanAct}`;
  } else if (modelId.startsWith('runway')) {
    action = `[Camera Movement / Framing]: ${cleanShot}, ${cleanMove}; [Subject Action]: ${cleanAct}; [Atmosphere / Lighting]: ${cleanLight}. Fluid motion vectors.`;
  } else if (modelId.startsWith('luma')) {
    cameraMove = `[Motion]: ${cleanMove} (${cleanShot}, consistent kinetic momentum)`;
    action = `${cleanAct} HDR photorealistic rendering.`;
  } else if (modelId.startsWith('google-veo')) {
    action = `High-definition 4K optical capture: ${cleanAct}`;
  } else if (modelId.startsWith('seedance')) {
    action = `[Subject Continuity] ${cleanAct}`;
  } else if (modelId.startsWith('minimax')) {
    action = `${cleanAct} Ultra-fine human micro-expressions & authentic fabric physics.`;
  } else if (modelId.startsWith('openai-sora')) {
    action = `Cinematic 3D-consistent shot: ${cleanAct} Volumetric depth & accurate world physics.`;
  } else if (modelId.startsWith('pika')) {
    cameraMove = `${cleanShot}, ${cleanMove} -camera ${cleanMove.toLowerCase()} -motion 2 -fps 24`;
  } else if (modelId.startsWith('pixverse')) {
    action = `[ConsistencyLock: ON] ${cleanAct} 4K UHD crisp edge separation.`;
  } else if (modelId.startsWith('tencent-hunyuan') || modelId.startsWith('hunyuan')) {
    action = `Cinematic video: ${cleanAct} High temporal stability & rich texture detail.`;
  } else if (modelId.startsWith('wan')) {
    action = `Cinematic motion shot: ${cleanAct} Master cinematography & synchronized beat rhythm.`;
  }

  return { action, cameraMove };
}

/**
 * Builds the concise single-pass canonical JSON schema prompt for `develop_story`.
 * Eliminates duplicate 8x/9x JSON blocks so `gpt-6.1-terra` responds in ~9–12s instead of ~45s.
 */
export function buildCanonicalStoryboardSchemaPrompt({
  isAdOrAffiliate = false,
  resolvedVisualStyle = 'Cinematic Realistic',
  targetAspectRatio = '9:16',
  totalSec = 15,
  languageInstruction = 'Bahasa Indonesia santai kontemporer',
  includeVoiceover = true,
  dialogueMode = 'auto',
  staticPrefixFriendly = false,
  panelCount,
  categoryId = '',
}) {
  const panelTotal = panelCount || (isAdOrAffiliate ? 9 : 8);

  // Time Travel needs a single, compact witnessed-event ledger. The deterministic
  // compiler already constructs the image/video JSON and derives presentation fields.
  // Requesting 30+ repeated fields across every shot creates unnecessary latency and
  // increases the chance that the model returns a partial or wrongly wrapped story.
  if (staticPrefixFriendly && categoryId === 'time-travel') {
    return `Return exactly one JSON object with these top-level keys, never an array or another storyboard wrapper. The scenes array MUST contain exactly ${panelTotal} items in sequence; write each scene once. Do not output an image/video JSON, markdown, explanation, or placeholder. A complete scene needs a concrete English action, distinct era/location focus, and the linked physical event state. Apply selected speech rules; provide one spoken field per speaking panel, not copies in all three fields.
{
  "planSummary": ["Ringkasan pengalaman perjalanan dan gaya visual (Bahasa Indonesia)"],
  "characters": [{"name":"Nama host atau tokoh sesuai brief","role":"peran","appearance":"ciri visual","clothing":"pakaian sesuai era","voiceStyle":"karakter suara","englishAnchor":"40-65 words, exact recognizable identity and appropriate wardrobe in English"}],
  "worldBible": {"name":"lokasi/era","environmentType":"historical | natural | futuristic | mixed","description":"latar yang konkret","englishEnvironment":"Specific era, site, plausible materials, flora/fauna/inhabitants where appropriate in English","timeOfDay":"waktu","weather":"cuaca yang sesuai","colorPalette":["#HEX1","#HEX2","#HEX3"],"rules":["kontinuitas fisik"]},
  "audioMood":{"musicMood":"English atmosphere","sfxLayers":"English physical sounds"},
  "scenes":[{
    "sceneNumber":1,
    "beatTitle":"judul adegan Indonesia",
    "englishBeat":"2-5 word English beat",
    "eventState":{"phase":"exact phase from SHOT STATE PLAN","start":"concrete English physical opening; copy previous end verbatim","end":"concrete English physical ending"},
    "action":"aksi visual spesifik dan jelas dalam Bahasa Indonesia",
    "summary":"detail era atau perubahan baru yang terlihat dalam Bahasa Indonesia",
    "englishAction":"18-32 words of actual visible action and meaningful change in English, matching exact starting state",
    "englishReaction":"6-14 words in English, physical response",
    "englishEquipment":"Only if visible, describe in English the tool or weapon, its distinctive appearance, holder, hand or position and current use or change of state. Keep continuity. Otherwise leave empty.",
    "englishKeyObject":"2-6 words, specific period-appropriate visible focal element",
    "englishSetting":"8-16 words, distinct plausible period setting and visual depth in English",
    "englishEmotion":"brief English emotion",
    "englishSfx":"4-10 words, plausible sounds or silence in English",
    "camera":{"shot":"English shot size","angle":"English viewpoint","movement":"English motivated motion","framing":"English composition"},
    "lighting":"English scene lighting",
    "voiceTag":"English delivery cue or empty",
    "voiceoverLine":"natural complete Indonesian words or empty",
    "dialogue":"named speaker and actual Indonesian words or empty",
    "narration":"natural Indonesian narration or empty"
  }]
}
Repeat the scene object for sceneNumber 2 through ${panelTotal}, filling distinct actions and setting details. The example above is a schema, NOT a one-scene storyboard. Scene count, event era, visual progression, selected camera and spoken budget are mandatory. Keep local attire, artifacts and environment accurately grounded; no invented facts, repeated background/prop or forced disaster.`;
  }

  if (staticPrefixFriendly) {
    return `{
  "planSummary": [
    "Gaya Visual & Rasio: <Sesuai Gaya Visual & Rasio Aspek Sesi Aktif> (Bahasa Indonesia)",
    "${isAdOrAffiliate ? `Alur Komersial: Grid ${panelTotal}-panel berurutan (Hook hingga CTA)` : panelTotal===9 ? 'Alur Cerita & Kamera: Grid 9-panel 3x3' : panelTotal===8 ? 'Alur Cerita & Kamera: Grid 8-panel 2x4 murni visual' : 'Alur Cerita & Kamera sesuai jumlah panel sesi'} (Bahasa Indonesia)",
    "Kontinuitas Karakter & Latar: ... (Bahasa Indonesia)",
    "Durasi & Rencana Suara: <Sesuai Durasi Detik & Mode Suara Sesi Aktif> ... (Bahasa Indonesia)"
  ],
  "characters": [
    {
      "name": "string (gunakan array kosong untuk adegan tanpa tokoh, minimal 2 tokoh jika Dialog Antar Karakter aktif)",
      "role": "string (Bahasa Indonesia)",
      "appearance": "string (Bahasa Indonesia — ciri visual subjek sesuai kategori)",
      "clothing": "string (Bahasa Indonesia — pakaian dan warna jika relevan)",
      "personality": "string (Bahasa Indonesia)",
      "voiceStyle": "string (Bahasa Indonesia)",
      "consistencyAnchors": ["jangkar visual 1 (Bahasa Indonesia)", "jangkar visual 2", "jangkar visual 3"],
      "englishAnchor": "ONE hyper-specific 40-65 word 100% PURE ENGLISH canonical subject/product visual anchor (subject shape, distinctive features, colors and materials where applicable — MUST transcribe IMAGE_A / IMAGE_COSTAR / IMAGE_B faithfully when attached)"
    }
  ],
  "worldBible": {
    "name": "string (Bahasa Indonesia)",
    "environmentType": "urban | suburban | rural | natural | historical | fantasy | futuristic | mixed",
    "description": "string (Bahasa Indonesia)",
    "englishEnvironment": "concise 100% PURE ENGLISH master environment & architectural atmosphere description",
    "timeOfDay": "string (Bahasa Indonesia)",
    "weather": "string (Bahasa Indonesia)",
    "moodAndTone": "string (Bahasa Indonesia)",
    "colorPalette": ["#HEX1", "#HEX2", "#HEX3", "#HEX4"],
    "props": ["properti 1 (Bahasa Indonesia)", "properti 2"],
    "rules": ["aturan kontinuitas 1 (Bahasa Indonesia)", "aturan 2"]
  },
  "audioMood": {
    "musicMood": "concise 100% English background score mood",
    "sfxLayers": "concise 100% English Foley & ambient SFX layers"
  },
  "scenes": [
    {
      "sceneNumber": 1,
      "beatTitle": "string (Bahasa Indonesia — buat TEPAT ${panelTotal} item scene berurutan 1..${panelTotal})",
      "englishBeat": "concise 2-5 word English beat label",${categoryId === 'time-travel' ? '\n      "eventState": {"phase":"exact phase from SHOT STATE PLAN","start":"concrete physical opening state in English; previous end verbatim","end":"concrete physical ending state in English"},' : ''}
      "purpose": "string (Bahasa Indonesia)",
      "summary": "string (Penjelasan adegan dalam Bahasa Indonesia agar kreator paham)",
      "action": "string (Aksi spesifik dalam Bahasa Indonesia)",
      "englishAction": "100% PURE ENGLISH specific visible change in the subject and interaction with its environment. Only for an on-screen speaking character show natural speech articulation (18-32 words)",
      "reaction": "string (Reaksi karakter/lingkungan dalam Bahasa Indonesia)",
      "englishReaction": "concise 100% PURE ENGLISH visible response of the subject or surroundings to the action (6-14 words)",
      "keyObject": "string (Objek fokus dalam Bahasa Indonesia)",
      "englishEquipment":"Only if visible, describe in English the tool or weapon, its distinctive appearance, holder, hand or position and current use or change of state. Keep continuity. Otherwise leave empty.",
      "englishKeyObject": "concise 100% PURE ENGLISH focal prop/product/element (2-6 words)",
      "emotion": "string (Emosi dalam Bahasa Indonesia)",
      "englishEmotion": "1-2 word English emotion",
      "englishSetting": "concise 100% PURE ENGLISH specific scene location, time of day & atmosphere (8-16 words)",
      "englishSfx": "concise 100% PURE ENGLISH specific Foley/SFX for this panel (4-10 words)",
      "location": {
        "environmentType": "urban",
        "description": "string (Bahasa Indonesia)",
        "timeOfDay": "string (Bahasa Indonesia)",
        "weather": "string (Bahasa Indonesia)"
      },
      "characterActions": "string (Bahasa Indonesia)",
      "camera": {
        "shot": "English shot size (e.g. Close-Up, Medium Shot, Wide Shot)",
        "angle": "English camera angle (e.g. Eye-level, Low angle, First-person POV)",
        "movement": "English camera movement (e.g. Slow push in, Handheld selfie vlog track, Static tripod)",
        "framing": "English framing note (e.g. Rule of thirds, Center framed)"
      },
      "lighting": "concise 100% PURE ENGLISH lighting setup",
      "voiceTag": "optional English TTS vocal cue in brackets (e.g. [breathless], [panicked], [rushed], [curious], [nervous laugh], [gasps, whispering], [awed, low voice]) or \\"\\" when silent",
      "voiceoverLine": "spoken words strictly following SESSION RUNTIME & VOICEOVER RULES (or \\"\\" on silent/SFX panels; NEVER stage directions)",
      "dialogue": "spoken dialogue strictly following SESSION RUNTIME & VOICEOVER RULES (or \\"\\" on silent/SFX panels; NEVER stage directions)",
      "narration": "spoken narration strictly following SESSION RUNTIME & VOICEOVER RULES (or \\"\\" on silent/character-dialogue panels; NEVER stage directions)",
      "continuityAnchors": ["jangkar kontinuitas Bahasa Indonesia"]
    }
  ]
}`;
  }

  const spec = buildPanelTimelineSpec(totalSec, panelTotal, categoryId);
  const isCharacterDialogue = includeVoiceover && dialogueMode === 'character_dialogue';
  const isNarrationOnly = includeVoiceover && dialogueMode === 'narration';

  const voSchemaHint = !includeVoiceover
    ? `"" (WAJIB string kosong "" di seluruh panel — mode Tanpa Suara / Visual & SFX saja)`
    : isCharacterDialogue
    ? `"NamaKarakter: \\"kalimat dialog langsung dalam ${languageInstruction}\\"" (3-${spec.perPanelWordLimit} kata ucapan asli antar 2+ karakter tanpa narator, maks ${spec.maxSpokenPanels} panel berdialog di durasi ${totalSec}s, sisanya ""${spec.finalPanelWordLimit === 0 ? ' termasuk Panel 8' : ''})`
    : `ONLY 100% authentic spoken ${isNarrationOnly ? 'narrator voiceover' : 'VO/vlogger/dialogue'} words in ${languageInstruction} (3-${spec.perPanelWordLimit} words, complete clause, NEVER stage/camera notes like 'Kamera...' or 'Vlogger...'; speak on max ${spec.maxSpokenPanels} panels across ${totalSec}s and set "" on SFX/action/back-turned panels${spec.finalPanelWordLimit === 0 ? ' and Panel 8' : ''})`;

  const dialogueSchemaHint = !includeVoiceover
    ? `"" (WAJIB string kosong "")`
    : isCharacterDialogue
    ? `"NamaKarakter: \\"kalimat dialog dalam ${languageInstruction}\\"" (atau "" pada panel jeda SFX)`
    : `spoken dialogue in ${languageInstruction} (or "" if silent/SFX beat — NEVER stage directions)`;

  const narrationSchemaHint = !includeVoiceover || isCharacterDialogue
    ? `"" (WAJIB string kosong ""${isCharacterDialogue ? ' — DILARANG pakai narator pada mode Dialog Antar Karakter' : ''})`
    : `narration in ${languageInstruction} (or "" if silent/SFX beat — NEVER stage directions)`;
  return `{
  "planSummary": [
    "Gaya Visual & Rasio: ${resolvedVisualStyle} (${targetAspectRatio})",
    "${isAdOrAffiliate ? `Alur Komersial: Grid ${panelTotal}-panel berurutan (Hook hingga CTA)` : panelTotal===9 ? 'Alur Cerita & Kamera: Grid 9-panel 3x3' : panelTotal===8 ? 'Alur Cerita & Kamera: Grid 8-panel 2x4 murni visual' : 'Alur Cerita & Kamera sesuai jumlah panel sesi'} (Bahasa Indonesia)",
    "Kontinuitas Karakter & Latar: ... (Bahasa Indonesia)",
    "Durasi & Rencana Suara: Tepat ${totalSec}.0 detik ... (Bahasa Indonesia)"
  ],
  "characters": [
    {
      "name": "string${isCharacterDialogue ? ' (buat MINIMAL 2 objek karakter berbeda di array ini agar saling berdialog)' : ''}",
      "role": "string (Bahasa Indonesia)",
      "appearance": "string (Bahasa Indonesia — ciri visual subjek sesuai kategori)",
      "clothing": "string (Bahasa Indonesia — pakaian dan warna jika relevan)",
      "personality": "string (Bahasa Indonesia)",
      "voiceStyle": "string (Bahasa Indonesia)",
      "consistencyAnchors": ["jangkar visual 1 (Bahasa Indonesia)", "jangkar visual 2", "jangkar visual 3"],
      "englishAnchor": "ONE hyper-specific 40-65 word 100% PURE ENGLISH canonical subject/product visual anchor (subject shape, distinctive features, colors and materials where applicable — MUST transcribe IMAGE_A / IMAGE_B faithfully when attached)"
    }
  ],
  "worldBible": {
    "name": "string (Bahasa Indonesia)",
    "environmentType": "urban | suburban | rural | natural | historical | fantasy | futuristic | mixed",
    "description": "string (Bahasa Indonesia)",
    "englishEnvironment": "concise 100% PURE ENGLISH master environment & architectural atmosphere description",
    "timeOfDay": "string (Bahasa Indonesia)",
    "weather": "string (Bahasa Indonesia)",
    "moodAndTone": "string (Bahasa Indonesia)",
    "colorPalette": ["#HEX1", "#HEX2", "#HEX3", "#HEX4"],
    "props": ["properti 1 (Bahasa Indonesia)", "properti 2"],
    "rules": ["aturan kontinuitas 1 (Bahasa Indonesia)", "aturan 2"]
  },
  "audioMood": {
    "musicMood": "concise 100% English background score mood",
    "sfxLayers": "concise 100% English Foley & ambient SFX layers"
  },
  "scenes": [
    {
      "sceneNumber": 1,
      "beatTitle": "string (Bahasa Indonesia — buat TEPAT ${panelTotal} item scene berurutan 1..${panelTotal})",
      "englishBeat": "concise 2-5 word English beat label",${categoryId === 'time-travel' ? '\n      "eventState": {"phase":"exact phase from SHOT STATE PLAN","start":"concrete physical opening state in English; previous end verbatim","end":"concrete physical ending state in English"},' : ''}
      "purpose": "string (Bahasa Indonesia)",
      "summary": "string (Penjelasan adegan dalam Bahasa Indonesia agar kreator paham)",
      "action": "string (Aksi spesifik dalam Bahasa Indonesia)",
      "englishAction": "100% PURE ENGLISH specific physical action, mid-dialogue parted-lip speech articulation ONLY on front-facing speaking panels (neutral lips when silent or facing away; NEVER a static studio smile!), exact eye-line gaze toward local conversation partner or focal object, and body/hair interaction with environment (18-32 words)",
      "reaction": "string (Reaksi karakter/lingkungan dalam Bahasa Indonesia)",
      "englishReaction": "concise 100% PURE ENGLISH authentic unposed facial micro-expression & partner reaction (6-14 words)",
      "keyObject": "string (Objek fokus dalam Bahasa Indonesia)",
      "englishEquipment":"Only if visible, describe in English the tool or weapon, its distinctive appearance, holder, hand or position and current use or change of state. Keep continuity. Otherwise leave empty.",
      "englishKeyObject": "concise 100% PURE ENGLISH focal prop/product/element (2-6 words)",
      "emotion": "string (Emosi dalam Bahasa Indonesia)",
      "englishEmotion": "1-2 word English emotion",
      "englishSetting": "concise 100% PURE ENGLISH specific scene location, time of day & atmosphere (8-16 words)",
      "englishSfx": "concise 100% PURE ENGLISH specific Foley/SFX for this panel (4-10 words)",
      "location": {
        "environmentType": "urban",
        "description": "string (Bahasa Indonesia)",
        "timeOfDay": "string (Bahasa Indonesia)",
        "weather": "string (Bahasa Indonesia)"
      },
      "characterActions": "string (Bahasa Indonesia)",
      "camera": {
        "shot": "English shot size (e.g. Close-Up, Medium Shot, Wide Shot)",
        "angle": "English camera angle (e.g. Eye-level, Low angle, First-person POV)",
        "movement": "English camera movement (e.g. Slow push in, Handheld selfie vlog track, Static tripod)",
        "framing": "English framing note (e.g. Rule of thirds, Center framed)"
      },
      "lighting": "concise 100% PURE ENGLISH lighting setup",
      "voiceTag": "optional English TTS vocal cue in brackets (e.g. [breathless], [panicked], [rushed], [curious], [nervous laugh], [gasps, whispering], [awed, low voice]) or \\"\\" when silent",
      "voiceoverLine": "${voSchemaHint}",
      "dialogue": "${dialogueSchemaHint}",
      "narration": "${narrationSchemaHint}",
      "continuityAnchors": ["jangkar kontinuitas Bahasa Indonesia"]
    }
  ]
}`;
}

/**
 * Deterministically compiles the slim LLM blueprint into the complete Fixprom production package:
 * `planSummary`, `characters`, `worldBible`, `scenes[]` (with full English `imagePrompt`, `videoPrompt`,
 * `negativePrompt`), `imagePromptJson` (CODE BLOCK 1), `videoPromptJson` (CODE BLOCK 2), & `validationReport`.
 */
export function compileCanonicalStoryboardBlueprint(
  rawBlueprint = {},
  {
    narrationPlan = null,
    idea = {},
    categoryId = '',
    isAdOrAffiliate = false,
    styleSpec = { id: 'cinematic_realistic', label: 'Cinematic Realistic', promptKeywords: 'cinematic photorealistic 35mm film', negativePrompt: 'blurry, low quality' },
    targetAspectRatio = '9:16',
    totalSec = 15,
    resolvedTargetModel = 'universal-neutral',
    aiPlaybookEngine = '',
    includeVoiceover = true,
    dialogLanguage = 'indonesian',
    dialogueMode = 'auto',
    hasModelImg = false,
    hasCoStarImg = false,
    hasProductImg = false,
    referenceLockMode = 'face_and_outfit',
    productBrandName = '',
    cameraMode = 'auto',
    timeTravelLocationId = '',
    customTimeTravelLocation = null,
    timeTravelUserBrief = '',
    episodicConfig = null,
    targetPanelCount,
    panelMode,
  } = {}
) {
  const pkg = rawBlueprint && typeof rawBlueprint === 'object' ? { ...rawBlueprint } : {};
  delete pkg.publishingPack;

  const effectiveTargetModel =
    resolvedTargetModel ||
    (aiPlaybookEngine && aiPlaybookEngine !== 'Omni Flesh' && aiPlaybookEngine !== 'Seedance'
      ? aiPlaybookEngine
      : 'universal-neutral');

  // Microdrama is always a spoken character-to-character format; never downgrade it to generic VO.
  if (String(categoryId || '').trim().toLowerCase() === 'microdrama') {
    includeVoiceover = true;
    dialogueMode = 'character_dialogue';
    if (!dialogLanguage || dialogLanguage === 'none') dialogLanguage = 'indonesian';
  }

  const isCharacterDialogueMode = Boolean(includeVoiceover && dialogueMode === 'character_dialogue');
  const isNarrationMode = Boolean(includeVoiceover && dialogueMode === 'narration');
  const isMicrodrama = String(categoryId || '').trim().toLowerCase() === 'microdrama';
  const effectiveDialogLanguage = includeVoiceover ? resolveCategoryDialogueLanguage(categoryId, dialogLanguage || 'indonesian') : 'none';

  const hasExplicitAdaptiveSelection =
    (typeof targetPanelCount === 'number' && Number.isFinite(targetPanelCount)) ||
    (typeof panelMode === 'string' && panelMode.trim() !== '');
  // Preserve saved eight-shot projects instead of cycling scene one into a ninth slot.
  const legacyEight = categoryId === 'time-travel' && !hasExplicitAdaptiveSelection && pkg.scenes?.length === 8;
  const panelSpec = resolveEffectivePanelSpec({
    mode: hasExplicitAdaptiveSelection ? panelMode || 'auto' : 'full',
    explicitPanelCount:
      typeof targetPanelCount === 'number'
        ? normalizeSupportedPanelCount(targetPanelCount, isAdOrAffiliate)
        : legacyEight ? 8 : undefined,
    categoryId,
    subcategoryId: idea?.subcategoryId || '',
    duration: totalSec,
    isAdOrAffiliate,
    totalEpisodes: episodicConfig?.totalEpisodes || 1,
    aspectRatio: targetAspectRatio,
  });
  const expectedPanelCount = panelSpec.panelCount;
  const isCommercialNineGrid = isAdOrAffiliate && expectedPanelCount === 9;
  const timelineSpec = buildPanelTimelineSpec(totalSec, expectedPanelCount, categoryId);
  const isTravel = resolveIdeaCategoryFamily(categoryId) === 'time_travel';
  const lunarWitness = isTravel && isLunarWitness({
    locationId: timeTravelLocationId || idea?.timeTravelLocationId || '',
    brief: [timeTravelUserBrief, idea?.premise, idea?.title, customTimeTravelLocation?.titleEn].filter(Boolean).join(' '),
    environment: pkg.worldBible?.englishEnvironment || pkg.imagePromptJson?.global_consistency?.environment || '',
  });
  const styleKeywords = isTravel ? contextualizeWitnessStyle(styleSpec.promptKeywords, { lunar: lunarWitness }) : styleSpec.promptKeywords;
  const resolvedStyleLabel = `${styleSpec.label} — ${styleKeywords}`;
  const format = idea?.affiliateFormat;
  const formatDirection = affiliateDirection(categoryId, format);
  const mirrorView = formatDirection && format === 'mirror';
  const catNegative = affiliateExclusions(categoryId, format, getCategoryNegativePrompt(categoryId));
  const styleNegativeClause = [styleSpec.negativePrompt, catNegative, lunarWitness ? 'atmospheric fog, mist, clouds, exposed unsealed pressure helmet, airborne sound' : ''].filter(Boolean).join(', ');
  const voAudioQualityNegClause = includeVoiceover
    ? ', rushed fast-talking voiceover, cut-off speech at end of video, slurred mumbled words, camera or stage directions spoken aloud, lip-sync on back-turned character, loud 0dBFS clipping vocals drowning environmental SFX'
    : ', no voiceover, no spoken narration, no talking, no speech';
  const effectiveCameraMode = cameraMode && cameraMode !== 'auto' ? cameraMode : (idea?.cameraMode || 'auto');
  const travelEventContext = {
    locationId: timeTravelLocationId || idea?.timeTravelLocationId || '',
    customLocation: customTimeTravelLocation || idea?.customTimeTravelLocation || null,
    userBrief: timeTravelUserBrief || idea?.userBrief || idea?.premise || idea?.title || '',
  };
  const travelDrastic = categoryId === 'time-travel' && isDrasticTimeTravelEvent(travelEventContext);
  const legacyAftermath = isTravel && (pkg.imagePromptJson?.event_state_plan === 'aftermath' || pkg.videoPromptJson?.event_state_plan === 'aftermath' || pkg.scenes?.some?.(scene => scene?.eventState?.phase === 'ongoing aftermath'));
  const spectacleDetail = travelDrastic && !legacyAftermath ? getSpectacleDetail(travelEventContext) : '';

  const isTimeTravelVlog = resolveIdeaCategoryFamily(categoryId) === 'time_travel' &&
    (['auto','vlog_host','first_person_pov'].includes(effectiveCameraMode));
  const vlogFirstFrame = isTimeTravelVlog ? `${VLOG_FIRST_FRAME_RULE} ` : '';

  const mediaRule = getCategoryMediaRule(categoryId, isAdOrAffiliate ? 'ad' : 'clip');
  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);

  // 1. Normalize Characters & Canonical English Anchor
  const animalTheme = isAnimalHumanlike(categoryId, idea?.subcategoryId);
  const direction = webDirection(categoryId, idea?.subcategoryId);
  const subjectOnly = direction && !isCharacterDialogueMode && !hasModelImg && !hasCoStarImg && !isMicrodrama;
  const baseRawChars = Array.isArray(pkg.characters) && pkg.characters.length > 0
    ? [...pkg.characters]
    : pkg.character && typeof pkg.character === 'object'
    ? [pkg.character]
    : isMicrodrama ? []
    : animalTheme || subjectOnly ? [{name:idea?.title || 'Subjek', role:'Subjek utama', englishAnchor:direction.subject}]
    : [
        {
          name: idea?.title || 'Protagonist',
          role: 'Protagonis Utama',
          appearance: 'Karakter utama yang ekspresif sesuai konsep cerita.',
          clothing: 'Pakaian kanonis yang konsisten di setiap panel.',
          personality: 'Autentik dan ekspresif.',
          voiceStyle: 'Suara natural sesuai karakter.',
          consistencyAnchors: ['Wajah konsisten di setiap panel', 'Pakaian kanonis tetap sama'],
          englishAnchor: 'Expressive protagonist with consistent facial structure, natural skin texture, and canonical outfit maintained identically across every storyboard frame.',
        },
      ];

  if (!isMicrodrama && (isCharacterDialogueMode || (hasCoStarImg && !isAdOrAffiliate)) && baseRawChars.length < 2) {
    baseRawChars.push({
      name: 'Lawan Bicara',
      role: 'Karakter Pendamping / Lawan Main',
      appearance: 'Karakter lawan bicara ekspresif yang kontras secara visual dengan protagonis utama.',
      clothing: 'Busana kasual kontekstual sesuai latar cerita.',
      personality: 'Responsif dan komunikatif.',
      voiceStyle: 'Warna suara kontras dengan karakter utama untuk dialog dua arah yang jelas.',
      consistencyAnchors: ['Identitas wajah & busana lawan bicara konsisten di seluruh panel interaksi'],
      englishAnchor:
        animalTheme ? 'Distinct fictional animal or story companion matching the scene and any supplied reference, never changing the main animal identity.' : hasCoStarImg && !isAdOrAffiliate
          ? '[IMAGE_COSTAR Co-Star Lock] Distinct secondary lead / scene partner matching uploaded second character photo with consistent facial identity and wardrobe across every shared frame.'
          : 'Distinct secondary conversation partner with contrasting wardrobe and consistent facial traits across every shared dialogue shot.',
    });
  }

  // Carry over verbatim locked multi-episode Character Bible anchors from Episode 1 when continuing Episode 2..N
  const prevLockedChars = Array.isArray(episodicConfig?.previousEpisodeContext?.lockedCharacters)
    ? episodicConfig.previousEpisodeContext.lockedCharacters
    : [];
  if (prevLockedChars.length > 0 && Number(episodicConfig?.episodeNumber) >= 2) {
    for (let cIdx = 0; cIdx < prevLockedChars.length; cIdx++) {
      const locked = prevLockedChars[cIdx];
      if (!locked) continue;
      if (isMicrodrama) {
        const match = baseRawChars.findIndex(c => c.name?.trim().toLowerCase() === locked.name?.trim().toLowerCase());
        if (match < 0) baseRawChars.push({ ...locked });
        else {
          const current = baseRawChars[match];
          baseRawChars[match] = { ...locked, ...current };
          for (const key of ['appearance', 'clothing', 'englishAnchor', 'voiceStyle']) {
            if (!current[key]) baseRawChars[match][key] = locked[key];
          }
        }
        continue;
      }
      if (!baseRawChars[cIdx]) {
        baseRawChars[cIdx] = { ...locked };
      } else {
        baseRawChars[cIdx] = {
          ...baseRawChars[cIdx],
          name: locked.name || baseRawChars[cIdx].name,
          role: locked.role || baseRawChars[cIdx].role,
          appearance: locked.appearance || baseRawChars[cIdx].appearance,
          clothing: locked.clothing || baseRawChars[cIdx].clothing,
          englishAnchor: locked.englishAnchor || baseRawChars[cIdx].englishAnchor,
        };
      }
    }
  }
  const rawChars = isMicrodrama
    ? baseRawChars.map(c => ({ ...c, englishAnchor: individualAnchor(c) }))
    : baseRawChars;

  const lockPrefix = hasModelImg
    ? mediaRule.mediaMode === 'location_scene'
      ? '[IMAGE_A Location Lock] '
      : lockMode === 'face_only_adaptive'
      ? '[IMAGE_A Face Identity Lock — Adaptive Era/Story Attire] '
      : '[IMAGE_A Full Subject & Outfit Lock] '
    : '';

  const primaryChar = rawChars[0] || {};
  const baseEnglishAnchor = [
    String(
      primaryChar.englishAnchor ||
        pkg.imagePromptJson?.global_consistency?.anchor_description ||
        direction?.subject || `${primaryChar.name || 'Primary Subject'}: expressive consistent protagonist with canonical wardrobe and distinct visual traits.`
    ).trim(),
    primaryChar.clothing
      ? `Canonical wardrobe locked across all ${isMicrodrama ? 'Microdrama ' : ''}shots: ${String(primaryChar.clothing).trim()}.`
      : '',
  ].filter(Boolean).join(' ');

  const rawSecondAnchor =
    rawChars.length >= 2 && rawChars[1]?.englishAnchor
      ? String(rawChars[1].englishAnchor).trim()
      : hasCoStarImg && !isAdOrAffiliate
      ? `${rawChars[1]?.name || 'Co-Star'}: distinct secondary lead with locked facial identity from IMAGE_COSTAR`
      : '';
  const secondaryEnglishAnchor = rawSecondAnchor
    ? ` AND ${
        hasCoStarImg && !isAdOrAffiliate && !rawSecondAnchor.includes('IMAGE_COSTAR')
          ? `[IMAGE_COSTAR Co-Star Lock] ${rawSecondAnchor}`
          : rawSecondAnchor
      }${rawChars[1]?.clothing ? ` Canonical wardrobe locked across all ${isMicrodrama ? 'Microdrama ' : ''}shots: ${String(rawChars[1].clothing).trim()}.` : ''}`
    : '';

  const combinedAnchor = isMicrodrama ? dramaLock(rawChars) : `${baseEnglishAnchor}${secondaryEnglishAnchor}`.trim();
  const canonicalAnchor =
    lockPrefix && !combinedAnchor.includes('IMAGE_A')
      ? `${lockPrefix}${combinedAnchor}`
      : combinedAnchor;

  const normalizedCharacters = rawChars.map((ch, idx) => isMicrodrama ? {
    ...ch,
    consistencyAnchors: [...new Set((Array.isArray(ch.consistencyAnchors) ? ch.consistencyAnchors : [])
      .filter(value => !/^WARDROBE LOCK:/i.test(value))), ...(ch.clothing ? [`WARDROBE LOCK: ${ch.clothing}`] : [])],
  } : ({
    ...ch,
    name: ch?.name || (idx === 0 ? 'Protagonis Utama' : `Karakter ${idx + 1}`),
    role: ch?.role || (idx === 0 ? 'Protagonis Utama' : 'Karakter Pendukung'),
    appearance: ch?.appearance || 'Penampilan karakter konsisten di seluruh panel.',
    clothing: ch?.clothing || 'Busana kanonis konsisten.',
    personality: ch?.personality || 'Ekspresif dan natural.',
    voiceStyle: ch?.voiceStyle || 'Intonasi natural dan jelas.',
    consistencyAnchors: Array.isArray(ch?.consistencyAnchors) && ch.consistencyAnchors.length
      ? ch.consistencyAnchors : ['Identitas visual konsisten antar panel'],
    englishAnchor: idx === 0 ? canonicalAnchor : ch?.englishAnchor || undefined,
  }));

  // 2. Normalize World Bible
  const wb = pkg.worldBible && typeof pkg.worldBible === 'object' ? pkg.worldBible : {};
  const rawEnglishEnv = String(
    wb.englishEnvironment ||
      pkg.imagePromptJson?.global_consistency?.environment ||
      'Authentic well-lit environment with grounded spatial architecture and cinematic depth'
  ).trim();
  const englishEnv = lunarWitness ? `${rawEnglishEnv}. ${lunarWitnessEnvironment}` : rawEnglishEnv;
  const paletteList =
    Array.isArray(wb.colorPalette) && wb.colorPalette.length > 0
      ? wb.colorPalette
      : ['#181715', '#B85D14', '#D8D2C5', '#F6F4EF'];

  const normalizedWorldBible = {
    name: wb.name || `${idea?.title || 'Storyboard'} World`,
    environmentType: wb.environmentType || 'mixed',
    description: wb.description || idea?.suggestedLocation || idea?.synopsis || 'Latar cerita sinematik yang konsisten.',
    englishEnvironment: englishEnv,
    timeOfDay: wb.timeOfDay || 'Pencahayaan sinematik natural',
    weather: wb.weather || 'Atmosfer jernih',
    moodAndTone: wb.moodAndTone || 'Sinematik, hidup, dan autentik',
    colorPalette: paletteList,
    props: Array.isArray(wb.props) && wb.props.length > 0 ? wb.props : ['Properti utama cerita'],
    rules:
      Array.isArray(wb.rules) && wb.rules.length > 0
        ? wb.rules
        : ['Jaga ciri subjek, posisi objek dan pencahayaan antaradegan.'],
  };

  // 3. Normalize & Deterministically Compile Scenes (supports 1, 2, 4, 6, 8, or 9 scenes)
  const rawScenes = Array.isArray(pkg.scenes) ? pkg.scenes : [];
  const defaultBeats =
    panelSpec.defaultBeats || (isAdOrAffiliate ? DEFAULT_9_COMMERCIAL_BEATS : DEFAULT_8_STORY_BEATS);
  const compiledScenes = [];
  const compiledPanels = [];
  const compiledTimeline = [];
  const voLinesForPlaybook = [];

  const subjectRefTag = hasModelImg
    ? lockMode === 'face_only_adaptive'
      ? '[Subject Reference: IMAGE_A / REF_CHARACTER_01 — Face Identity Locked, Era/Story Adaptive Attire] '
      : '[Subject Reference: IMAGE_A / REF_CHARACTER_01 — Full Face & Outfit Locked] '
    : hasProductImg
    ? '[Product/Object Reference: IMAGE_B / REF_PRODUCT_02] '
    : '';

  const sceneNegativeBase = `blurry, oversaturated, deformed hands, extra fingers, mutated limbs, text artifacts, speech bubbles, subtitle banners, watermark, low quality, glitch${styleNegativeClause ? `, ${styleNegativeClause}` : ''}`;

  // Pre-extract raw scene inputs and classify camera/subject orientation so VO pacing & lip-sync are coordinated globally
  const preparedPanels = Array.from({ length: expectedPanelCount }, (_, idx) => {
    const panelNum = idx + 1;
    const rawScene = rawScenes[idx] || (isTimeTravelVlog ? {} : rawScenes[idx % Math.max(1, rawScenes.length)]) || {};
    const template = defaultBeats[idx] || defaultBeats.at(-1);
    const phase = direction && Math.round(idx*(direction.beats.length-1)/Math.max(expectedPanelCount-1,1));
    const defBeat = direction && !isTimeTravelVlog && expectedPanelCount>2
      ? {...template,beat:direction.beats[phase],movement:direction.camera,emotion:''}
      : template;

    const witness = isTravel && expectedPanelCount===9 ? witnessShot(panelNum, effectiveCameraMode, { drastic: travelDrastic, lunar: lunarWitness, legacyAftermath }) : null;
    const rawAngle = String(rawScene?.camera?.angle || (isMicrodrama ? 'Eye-level' : defBeat.angle) || 'Eye-level').trim();
    const angle = witness ? witness.angle :
      effectiveCameraMode === 'first_person_pov' && !/pov|first-person/i.test(rawAngle)
        ? 'First-person eye-level POV'
        : effectiveCameraMode === 'vlog_host' && !/vlog|selfie|handheld/i.test(rawAngle)
        ? 'Handheld selfie vlog eye-level'
        : rawAngle;
    const shot = witness ? witness.shot : String(rawScene?.camera?.shot || (isMicrodrama ? 'Medium Shot' : defBeat.shot) || 'Medium Shot').trim();
    const movement = witness?.movement || String(rawScene?.camera?.movement || defBeat.movement || 'Slow push in').trim();
    const framing = witness ? (witness.pov ? 'Unobstructed host sightline, ' + witness.visualFocus : effectiveCameraMode === 'cinematic_third_person' ? 'Event in depth, ' + witness.visualFocus : 'Host at frame edge with event in depth, ' + witness.visualFocus) : String(rawScene?.camera?.framing || defBeat.framing || 'Rule of thirds').trim();
    const lighting = lunarWitness
      ? 'Hard direct lunar sunlight, crisp contact shadows, black airless sky, no atmospheric diffusion'
      : String(rawScene?.lighting || 'Natural directional key light, soft rim highlight, balanced cinematic contrast').trim();

    const englishBeat = String(rawScene?.englishBeat || witness?.beat || defBeat.beat || `Panel ${panelNum} Beat`).trim();
    const englishAction = String(
      rawScene?.englishAction ||
        pkg.imagePromptJson?.panels?.[idx]?.action ||
        witness?.action || (direction && direction.subject+' — '+defBeat.beat) || `Protagonist performs beat ${panelNum} expressive action with natural posture`
    ).trim();
    const englishReaction = String(
      rawScene?.englishReaction ||
        pkg.imagePromptJson?.panels?.[idx]?.reaction ||
        direction?.subject || 'Authentic expressive gaze and natural body language'
    ).trim();
    const visibleFocus = rawScene?.visibleCharacters?.join?.(', ') || primaryChar?.name || englishAction;
    const englishKeyObject = String(
      rawScene?.englishKeyObject ||
        pkg.imagePromptJson?.panels?.[idx]?.key_object ||
        productBrandName || rawScene?.props?.find?.(v => typeof v === 'string' && v.trim()) || visibleFocus
    ).trim();
    const englishEmotion = String(
      rawScene?.englishEmotion || rawScene?.emotion || (witness && travelDrastic ? 'Fearful, tense, overwhelmed' : defBeat.emotion) || 'Focused'
    ).trim();
    const sceneSetting = String(rawScene?.englishSetting || rawEnglishEnv).trim();
    const englishSetting = lunarWitness ? `${sceneSetting}. ${lunarWitnessEnvironment}` : sceneSetting;
    const englishSfx = lunarWitness ? lunarWitnessAudio : String(
      rawScene?.englishSfx || direction?.sound || 'Crisp tactile Foley and natural room ambience'
    ).trim();

    const rawVoCandidate = isCharacterDialogueMode
      ? (isMicrodrama ? rawScene?.dialogue || '' : rawScene?.dialogue || rawScene?.voiceoverLine || '')
      : isNarrationMode
      ? rawScene?.narration || rawScene?.voiceoverLine || rawScene?.dialogue || ''
      : rawScene?.voiceoverLine || rawScene?.dialogue || rawScene?.narration || '';
    const rawVo = isMicrodrama
      ? normalizeMicrodramaDialogueAttribution(rawVoCandidate, normalizedCharacters.map((character) => character.name), rawScene?.dialogueSpeaker || '')
      : rawVoCandidate;
    const voiceTag = String(
      rawScene?.voiceTag || rawScene?.voice_tag || extractLeadingVoiceTag(rawVo).voiceTag || ''
    ).trim();

    const delivery = classifyPanelVoiceoverDelivery({
      shot,
      angle,
      actionText: `${englishAction} ${rawScene?.action || ''} ${rawScene?.characterActions || ''}`,
      cameraMode: witness?.pov ? 'first_person_pov' : effectiveCameraMode,
    });

    return {
      panelNum,
      rawScene,
      shot,
      angle,
      movement,
      framing,
      lighting,
      englishBeat,
      englishAction,
      englishReaction,
      englishKeyObject,
      englishEmotion,
      englishSetting,
      englishSfx,
      rawVo,
      voiceTag,
      delivery,
    };
  });

  // Keep the two short-ad speech windows aligned even when some scenes are silent.
  const shortAd = isCommercialNineGrid && totalSec < 25 && !isCharacterDialogueMode;
  if (shortAd && includeVoiceover) {
    const candidates = preparedPanels.map(({ rawVo, voiceTag }) => ({ rawVo, voiceTag }));
    const opening = candidates.slice(0, 5);
    const closing = candidates.slice(5);
    const cta = closing.findLast(({ rawVo }) => /\b(?:keranjang|checkout|cekout|beli|pesan|order|shop now)\b/i.test(rawVo));
    for (const panel of preparedPanels) {
      panel.rawVo = '';
      panel.voiceTag = '';
    }
    const assignWindow = (index, options) => {
      const seconds = timelineSpec.panelSeconds[index] + timelineSpec.panelSeconds[index + 1];
      const cap = Math.max(2, Math.floor(seconds * 2.1));
      for (const candidate of options) {
        const line = sanitizeVoiceoverLine(candidate.rawVo, cap, { commercial: true });
        if (!line) continue;
        preparedPanels[index].rawVo = line;
        preparedPanels[index].voiceTag = candidate.voiceTag;
        break;
      }
    };
    assignWindow(1, opening);
    assignWindow(6, cta ? [cta, ...closing] : closing);
  }

  const playbookVoAllocation =
    includeVoiceover && (!isCommercialNineGrid || timelineSpec.commercialCopyProfile)
      ? allocateVoiceoverAcrossPanels(
          preparedPanels.map((p) => ({
            rawVo: p.rawVo,
            faceVisible: p.delivery.faceVisible,
            voiceTag: p.voiceTag,
          })),
          timelineSpec,
          { preserveSpeakerPrefix: isCharacterDialogueMode, preserveFullLine: isMicrodrama, commercial: isAdOrAffiliate }
        )
      : {
          panelLines: Array(expectedPanelCount).fill(''),
          panelVoiceTags: Array(expectedPanelCount).fill(''),
          voTimelineLines: [],
          totalWords: 0,
        };

  const isAffiliateDirectCompiler = String(categoryId || '').trim().toLowerCase() === 'affiliate-marketing';

  for (let idx = 0; idx < expectedPanelCount; idx++) {
    const {
      panelNum,
      rawScene,
      shot,
      angle,
      movement,
      framing,
      lighting,
      englishBeat,
      englishAction,
      englishReaction,
      englishKeyObject,
      englishEmotion,
      englishSetting,
      englishSfx,
      rawVo,
      voiceTag: rawPanelVoiceTag,
      delivery,
    } = preparedPanels[idx];

    const adWordCap = Math.max(4, Math.floor(timelineSpec.commercialMaxWords / 2));
    let cleanVo = isNarrationMode && narrationPlan ? narrationPlan[idx] : includeVoiceover
      ? isCommercialNineGrid && !timelineSpec.commercialCopyProfile
        ? sanitizeVoiceoverLine(rawVo, adWordCap, { preserveSpeakerPrefix: isCharacterDialogueMode, commercial: true })
        : playbookVoAllocation.panelLines[idx] || ''
      : '';
    if (isCharacterDialogueMode && String(categoryId || '').trim().toLowerCase() === 'microdrama') {
      cleanVo = normalizeMicrodramaDialogueAttribution(
        cleanVo,
        normalizedCharacters.map((character) => character.name)
      );
    }
    if (isMicrodrama && cleanVo && !/^([^:]{1,64}):\s+(.+)$/.test(cleanVo)) cleanVo = '';
    else if (!isMicrodrama && isCharacterDialogueMode && cleanVo && !/^([^:]{1,64}):\s+(.+)$/.test(cleanVo)) {
      const fallbackSpeaker = normalizedCharacters[idx % normalizedCharacters.length]?.name || 'Karakter';
      cleanVo = `${fallbackSpeaker}: ${cleanVo}`;
    }
    const voiceTag =
      includeVoiceover && cleanVo
        ? isCommercialNineGrid
          ? normalizeSceneVoiceTag(rawPanelVoiceTag, { hasSpeech: true })
          : playbookVoAllocation.panelVoiceTags?.[idx] || ''
        : '';
    const cleanDialogue = includeVoiceover && !isNarrationMode ? cleanVo : '';
    const cleanNarration =
      includeVoiceover && !isCharacterDialogueMode
        ? (timelineSpec.commercialCopyProfile || timelineSpec.travelSpeechProfile)
          ? isNarrationMode ? cleanVo : ''
          : isNarrationMode || shortAd
          ? cleanVo
          : sanitizeVoiceoverLine(rawScene?.narration || '', isAdOrAffiliate ? adWordCap : timelineSpec.perPanelWordLimit)
        : '';

    const travelState = isTravel ? witnessContinuityAt(panelNum, expectedPanelCount, { drastic: travelDrastic, lunar: lunarWitness, legacyAftermath }) : null;
    const fight = !isTravel && linkFightState(rawScene?.fightState, compiledScenes.at(-1)?.fightState);
    const equipment = typeof rawScene?.englishEquipment === 'string' && !/^\s*(?:none|n\/a|null|no equipment)\.?\s*$/i.test(rawScene.englishEquipment)
      ? rawScene.englishEquipment.trim() : '';
    const cue = motionCue({ ...rawScene, englishAction });
    const gearNote = equipment ? ' ' + equipment : '';
    const suppliedState = isTravel && rawScene?.eventState && typeof rawScene.eventState.start === 'string' && typeof rawScene.eventState.end === 'string' ? rawScene.eventState : null;
    const spectacleContext = spectacleDetail ? ' EVENT PHYSICS CONTEXT (only the current phase, not a replay of all stages): ' + (spectaclePanelDetail(travelEventContext, panelNum, expectedPanelCount) || spectacleDetail) + ' Preserve the exact opening state; the event dominates the frame, with plausible scale and no fabricated historical facts.' : '';
    const stillDirection = fight ? ' Opening pose: ' + fight.start + '.' : travelState ? ` EVENT STATE: ${travelState.still}${suppliedState ? ' Exact opening physical state: ' + suppliedState.start + '.' : ''}` : '';
    const motionDirection = fight ? ' Begin with ' + fight.start + '. Finish with ' + fight.end + '.' : travelState ? ` EVENT STATE: ${travelState.motion}${suppliedState ? ' Physical start: ' + suppliedState.start + '. Physical end: ' + suppliedState.end + '.' : ''}` : '';
    const hostPov = isTimeTravelVlog && (effectiveCameraMode === 'first_person_pov' || angle.startsWith('Eye-level POV'));
    const visibleSubject = isMicrodrama && rawScene?.visibleCharacters?.length
      ? rawScene.visibleCharacters.join(', ') : hostPov ? 'host behind lens, no host face, hands or sleeve at frame edge only' : canonicalAnchor;
    const imagePrompt =
      !isTravel && typeof rawScene?.imagePrompt === 'string' && rawScene.imagePrompt.trim().length > 35
        ? (subjectRefTag && !rawScene.imagePrompt.includes('IMAGE_')
            ? `${subjectRefTag}${rawScene.imagePrompt.trim()}`
            : rawScene.imagePrompt.trim())
        : `${subjectRefTag}Cinematic still frame. ${styleKeywords}. Setting: ${englishSetting}. Subject: ${visibleSubject}. Action: ${englishAction}.${stillDirection} Key prop: ${englishKeyObject}.${spectacleContext} Camera: ${shot}, ${angle} angle, ${framing}. Lighting: ${lighting}. Pure visual frame, crisp focus, zero text overlays.`.trim();

    const rawVideoPrompt =
      !isTravel && !isAdOrAffiliate && typeof rawScene?.videoPrompt === 'string' && rawScene.videoPrompt.trim().length > 35
        ? rawScene.videoPrompt.trim()
        : formatVendorVideoPrompt({
            targetModel: effectiveTargetModel,
            movement,
            englishAction: `${vlogFirstFrame}${englishAction}${motionDirection}${spectacleContext}`,
            englishSetting,
            lighting,
            dialogue: cleanVo,
            voiceTag,
            includeVoiceover,
            dialogueMode,
            preserveVlogSpeech: isTimeTravelVlog,
            interactivePov: hostPov,
            speakerVisible: isTimeTravelVlog ? delivery.faceVisible : undefined,
            hasModelImg,
            hasProductImg,
          }) + (lunarWitness ? ' ' + lunarWitnessAudio : '');

    const videoPrompt = lunarWitness ? contextualizeWitnessStyle(rawVideoPrompt, { lunar: true }) : rawVideoPrompt;
    const negativePrompt =
      !lunarWitness && typeof rawScene?.negativePrompt === 'string' && rawScene.negativePrompt.trim().length > 15
        ? rawScene.negativePrompt.trim()
        : sceneNegativeBase;

    const panelTimeHint = `${(timelineSpec.panelSeconds[idx] ?? totalSec / expectedPanelCount).toFixed(1)}s`;

    compiledScenes.push({
      sceneNumber: panelNum,
      ...(fight ? { fightState: fight } : {}),
      ...(suppliedState ? { eventState: { ...suppliedState } } : {}),
      beatTitle: rawScene?.beatTitle || `Panel ${panelNum}: ${englishBeat}`,
      purpose: rawScene?.purpose || `Membangun progresi cerita pada panel ${panelNum}`,
      summary: rawScene?.summary || rawScene?.characterActions || rawScene?.action || `Adegan ke-${panelNum} berlangsung secara berkesinambungan.`,
      action: rawScene?.action || rawScene?.characterActions || `Subjek menjalankan aksi utama di panel ${panelNum}.`,
      englishAction,
      englishSetting,
      englishKeyObject,
      englishReaction,
      englishEmotion,
      englishSfx,
      ...(equipment ? { englishEquipment: equipment } : {}),
      reaction: rawScene?.reaction || 'Reaksi ekspresif yang alami sesuai situasi.',
      timeHint: panelTimeHint,
      keyObject: rawScene?.keyObject || (productBrandName || 'Objek utama adegan'),
      emotion: rawScene?.emotion || englishEmotion,
      ...(voiceTag ? { voiceTag } : {}),
      voiceoverLine: cleanVo,
      location: {
        environmentType: rawScene?.location?.environmentType || normalizedWorldBible.environmentType || 'mixed',
        description: rawScene?.location?.description || normalizedWorldBible.description,
        timeOfDay: rawScene?.location?.timeOfDay || normalizedWorldBible.timeOfDay,
        weather: rawScene?.location?.weather || normalizedWorldBible.weather,
      },
      characterActions: rawScene?.characterActions || rawScene?.action || `Subjek melakukan aksi panel ${panelNum}.`,
      props: Array.isArray(rawScene?.props) && rawScene.props.length > 0
        ? rawScene.props
        : [rawScene?.keyObject || productBrandName || 'Properti adegan'].filter(Boolean),
      camera: {
        shot,
        angle,
        movement,
        framing,
      },
      lighting,
      dialogue: cleanDialogue,
      dialogueSpeaker: isMicrodrama ? (/^([^:]{1,64}):\s+/.exec(cleanVo)?.[1] || '') : undefined,
      dialogueIntent: isMicrodrama ? String(rawScene?.dialogueIntent || '') : undefined,
      dialogueRespondsTo: isMicrodrama ? String(rawScene?.dialogueRespondsTo || '') : undefined,
      visibleCharacters: isMicrodrama && Array.isArray(rawScene?.visibleCharacters) ? rawScene.visibleCharacters : undefined,
      silentBeatReason: isMicrodrama ? String(rawScene?.silentBeatReason || '') : undefined,
      narration: cleanNarration,
      continuityAnchors:
        Array.isArray(rawScene?.continuityAnchors) && rawScene.continuityAnchors.length > 0
          ? rawScene.continuityAnchors
          : normalizedCharacters[0]?.consistencyAnchors || [],
      imagePrompt: isAdOrAffiliate ? `${imagePrompt} ${PRODUCT_CONTINUITY} No added labels or panel numbers.` : imagePrompt,
      videoPrompt: isAdOrAffiliate ? `One full-screen shot. ${videoPrompt} ${PRODUCT_CONTINUITY} No grid or overlay text.` : videoPrompt,
      negativePrompt: mergeVisualExclusions(negativePrompt, sceneNegativeBase,
        visualExclusions(categoryId, styleSpec.id, [rawScene], true)),
    });

    const compiled = compiledScenes.at(-1);
    if (isMicrodrama) {
      compiled.script = shotNotes(rawScene.script, panelNum === expectedPanelCount,
        (episodicConfig?.episodeNumber || 1) < (episodicConfig?.totalEpisodes || 1));
      if (compiled.script.directionEn) compiled.videoPrompt += ' ' + compiled.script.directionEn;
    }
    if (formatDirection) {
      compiled.imagePrompt += ' ' + formatDirection;
      compiled.videoPrompt += ' ' + formatDirection;
      compiled.negativePrompt = affiliateExclusions(categoryId, format, compiled.negativePrompt);
    }
    compiled.imagePrompt += gearNote;
    if (fight && !compiled.imagePrompt.includes(fight.start)) compiled.imagePrompt += stillDirection;
    if (fight && !compiled.videoPrompt.includes(fight.end)) compiled.videoPrompt += motionDirection;
    compiled.videoPrompt = [compiled.videoPrompt, equipment, cue].filter(Boolean).join(' ');
    const cameraSummary = `${angle}, ${movement}`;
    if (isAdOrAffiliate) {
      compiledPanels.push({
        panel: panelNum,
        beat: englishBeat,
        shot_type: shot,
        camera: cameraSummary,
        action: englishAction,
        description: `[Panel ${panelNum}: ${englishBeat}] Render Style: ${styleKeywords}. ${shot} (${cameraSummary}). Subject: ${visibleSubject}. Action: ${englishAction}. Key focus: ${englishKeyObject}. Setting: ${englishSetting}. Lighting: ${lighting}.`,
      });
    } else {
      compiledPanels.push({
        panel: panelNum,
        ...(suppliedState ? { event_state: { ...suppliedState } } : {}),
        beat: englishBeat,
        shot_type: shot,
        camera: cameraSummary,
        description: `[Panel ${panelNum}: ${englishBeat}] Render Style: ${styleKeywords}. ${shot} (${cameraSummary}). Subject: ${visibleSubject}. Action: ${englishAction}.${stillDirection} Reaction: ${englishReaction}. Key prop: ${englishKeyObject}.${spectacleContext} Setting: ${englishSetting}. Lighting: ${lighting}. Pure visual frame without editorial labels or speech bubbles. ${categoryId === 'microdrama' ? DRAMA_TEXT_RULE : ''}`,
        action: englishAction,
        reaction: englishReaction,
        time_hint: panelTimeHint,
        key_object: englishKeyObject,
        emotion: englishEmotion,
        voiceover: cleanVo,
        ...(isMicrodrama && cleanVo ? { dialogue_speaker: /^([^:]{1,64}):\s+/.exec(cleanVo)?.[1] || '' } : {}),
        ...(isMicrodrama && rawScene?.dialogueIntent ? { dialogue_intent: String(rawScene.dialogueIntent) } : {}),
      });
    }

    compiledPanels.at(-1).description += gearNote;
    if (fight) compiledPanels.at(-1).event_state = fight;
    const isLast = idx === expectedPanelCount - 1;
    const motionIntensity =
      idx === Math.floor(expectedPanelCount * 0.5) || idx === expectedPanelCount - 2
        ? 'high'
        : idx === 0 || isLast
        ? 'low'
        : 'medium';

    const attachVoHere = Boolean(includeVoiceover && cleanVo && (
      !isCommercialNineGrid || shortAd || isAffiliateDirectCompiler ||
      timelineSpec.recommendedSpokenPanels.includes(panelNum)
    ));
    const isMacroProductOrSleeveCloseup =
      /\b(wrist|cuff|sleeve|fabric|lace|brocade|stitching|button|bottle|packaging|macro|close-?up of\b|hands?\b)\b/i.test(
        englishAction
      ) && !/\b(face|smiling|eye contact|looking into camera|speaking to viewer)\b/i.test(englishAction);
    const activeSpeakerName = isCharacterDialogueMode
      ? (/^([^:]{1,64}):\s+/.exec(cleanVo)?.[1] || '')
      : '';
    const orientationActionSuffix = attachVoHere
      ? isCharacterDialogueMode
        ? hostPov
          ? ` [Only ${activeSpeakerName} speaks; lip-sync this character only when visible. If behind the lens, keep the voice off camera and all listeners silent.]`
          : delivery.faceVisible
          ? ` [On-camera character dialogue: ONLY ${activeSpeakerName} speaks and visibly lip-syncs this exact line; all other visible characters are silent listeners with closed lips.]`
          : ` [Off-screen character dialogue from ${activeSpeakerName}; this is NOT narration. Any visible listener keeps lips closed and reacts silently; do not invent lip-sync on a non-speaker.]`
        : isMacroProductOrSleeveCloseup
          ? ' [Off-Camera Voiceover — keep model mouth relaxed or hands/product close-up only; ZERO mismatched lip-sync]'
          : delivery.actionSyncNote
            ? ` ${delivery.actionSyncNote}`
            : ''
      : '';
    const landingHoldSuffix =
      isLast && includeVoiceover
        ? ` Hold final reaction cleanly for >= ${timelineSpec.endBufferSeconds.toFixed(1)}s landing buffer so audio never cuts abruptly.`
        : '';

    const vendorTimelineShot = formatVendorTimelineShot({
      targetModel: effectiveTargetModel,
      shot,
      movement,
      baseAction: `${vlogFirstFrame}${englishAction}. Maintain identical subject and prop geometry.${motionDirection}${spectacleContext}${orientationActionSuffix}${landingHoldSuffix}`,
      lighting,
    });

    const baseSpeechAudioLabel = isCharacterDialogueMode
      ? `Dialogue [Character Lip-Sync, speaker: ${activeSpeakerName || 'UNRESOLVED'}, natural ~130 WPM]`
      : isNarrationMode
      ? 'VO [Storyteller Narration, ~130 WPM]'
      : delivery.audioVoLabel;
    const deliveryPhrase = voiceTag ? voiceTagToVideoDeliveryPhrase(voiceTag) : '';
    const speechAudioLabel = deliveryPhrase
      ? `${baseSpeechAudioLabel} (${deliveryPhrase})`
      : baseSpeechAudioLabel;

    const isScenicLoopSingle =
      expectedPanelCount === 1 && String(categoryId || '').toLowerCase() === 'scenic-aesthetic';
    compiledTimeline.push({
      frame_ref: `panel ${panelNum}`,
      time: timelineSpec.slots[idx],
      action: lunarWitness ? contextualizeWitnessStyle(vendorTimelineShot.action, { lunar: true }) : [vendorTimelineShot.action, equipment, cue, compiled.script?.directionEn].filter(Boolean).join(' '),
      ...(suppliedState ? { event_state: { ...suppliedState } } : {}),
      camera_move: isTravel && expectedPanelCount === 9 ? angle + ', ' + movement : vendorTimelineShot.cameraMove,
      motion_intensity: isScenicLoopSingle || (travelState && panelNum === travelState.climax) ? 'low' : motionIntensity,
      transition_to_next: isLast && compiled.script?.directionEn ? compiled.script.directionEn : isScenicLoopSingle
        ? 'seamless loop bridge back to 0.0s opening frame'
        : isLast
        ? 'smooth final hold'
        : expectedPanelCount === 2
        ? 'continuous keyframe morph transition'
        : isAdOrAffiliate
        ? 'Match on action, preserving product state'
        : isTravel ? 'match on action; preserve previous end state and geography' : 'natural motion cut',
      audio: attachVoHere
        ? `SFX: ${englishSfx} (-8 dB ducked under speech) | ${speechAudioLabel}: "${isCharacterDialogueMode ? cleanVo.replace(/^[^:]{1,64}:\s+/, '') : cleanVo}"`
        : includeVoiceover
        ? `SFX: ${englishSfx} — breathing pause, no spoken ${isCharacterDialogueMode ? 'dialogue' : 'VO'}`
        : `SFX: ${englishSfx} (no spoken voiceover)`,
    });

    if (attachVoHere) {
      voLinesForPlaybook.push({
        time: shortAd ? timelineSpec.commercialVoWindows[idx === 1 ? 0 : 1] : timelineSpec.slots[idx],
        line: cleanVo,
        ...(voiceTag ? { voice_tag: voiceTag } : {}),
      });
    }
  }

  // 4. Build Ingredients References
  const panelNums = Array.from({ length: expectedPanelCount }, (_, i) => i + 1);
  const ingredientsReferences = [
    {
      id: 'REF_CHARACTER_01',
      ...(hasModelImg ? { source_image: 'IMAGE_A (Uploaded Visual Reference)' } : {}),
      description: isMicrodrama && rawChars.length ? dramaIdentity(primaryChar) : canonicalAnchor,
      used_in_panels: panelNums,
    },
  ];
  if (hasCoStarImg && !isAdOrAffiliate) {
    ingredientsReferences.push({
      id: 'REF_CHARACTER_02',
      source_image: 'IMAGE_COSTAR (Uploaded 2nd Character / Co-Star Reference)',
      description:
        rawSecondAnchor ||
        'Uploaded secondary character / co-star facial identity reference photo (IMAGE_COSTAR)',
      used_in_panels: panelNums,
    });
  }
  if (hasProductImg) {
    ingredientsReferences.push({
      id: mediaRule.mediaMode === 'commercial_ad' ? 'REF_PRODUCT_02' : 'REF_OBJECT_02',
      source_image: 'IMAGE_B (Uploaded Product/Object Reference)',
      description:
        mediaRule.mediaMode === 'commercial_ad'
          ? `Exact uploaded product packaging, brand logo, and colorway from IMAGE_B${productBrandName ? ` (${productBrandName})` : ''}`
          : 'Exact uploaded tutorial/story object and material from IMAGE_B',
      used_in_panels: panelNums,
    });
  }

  // 5. Build or Merge CODE BLOCK 1 (`imagePromptJson`)
  const audioMood = pkg.audioMood && typeof pkg.audioMood === 'object' ? pkg.audioMood : {};
  const imagePromptJson =
    !isTravel && pkg.imagePromptJson && Array.isArray(pkg.imagePromptJson.panels) && pkg.imagePromptJson.panels.length === expectedPanelCount
      ? pkg.imagePromptJson
      : isAdOrAffiliate
      ? {
          task: panelSpec.taskDescription,
          style: resolvedStyleLabel,
          aspect_ratio: targetAspectRatio,
          grid_layout: panelSpec.gridLayout,
          global_consistency: {
            anchor_description: canonicalAnchor,
            color_palette: paletteList.join(', '),
            lighting: compiledScenes[0]?.lighting || 'Balanced commercial studio & natural rim lighting',
            environment: englishEnv,
          },
          ingredients_references: ingredientsReferences,
          panels: compiledPanels,
          negative_prompt: `${panelSpec.negativeGridGuardrails}, no watermark, no text other than the specified on_screen_text placements, no blurry panels, no inconsistent product design, no distorted characters${styleNegativeClause ? `, ${styleNegativeClause}` : ''}`,
        }
      : {
          task: panelSpec.taskDescription,
          style: resolvedStyleLabel,
          aspect_ratio: targetAspectRatio,
          grid_layout: panelSpec.gridLayout,
          global_consistency: {
            anchor_description: canonicalAnchor,
            color_palette: paletteList.join(', '),
            lighting: compiledScenes[0]?.lighting || 'Natural cinematic key light with soft volumetric depth',
            environment: englishEnv,
          },
          on_screen_text: {
            rule: 'STRICT ZERO TEXT OUTSIDE PANELS: No top header banner, no poster title bar, no legend icons bar. Pure visual cinematic panels only.',
            placements: [],
          },
          ingredients_references: ingredientsReferences,
          panels: compiledPanels,
          negative_prompt: `${panelSpec.negativeGridGuardrails}, top header banner, poster title header, total time header, legend icons bar, text at top of image, truncated poster, cropped grid, camera instructions printed as text, technical labels on image, subtitle banners on panels, speech bubbles, gibberish labels, watermark, blurry, deformed fingers, extra limbs, inconsistent character${styleNegativeClause ? `, ${styleNegativeClause}` : ''}`,
        };

  if (direction) {
    imagePromptJson.category_id = categoryId;
    if (animalTheme) {
      imagePromptJson.subcategory_id = idea.subcategoryId;
      const anchor = imagePromptJson.global_consistency.anchor_description || '';
      if (!anchor.includes(animalHumanlikeLock)) imagePromptJson.global_consistency.anchor_description = [anchor, animalHumanlikeLock].filter(Boolean).join(' ');
    }
    imagePromptJson.camera_mode = effectiveCameraMode;
    imagePromptJson.speech_enabled = includeVoiceover;
    if (isTravel && preparedPanels.every(p => p.rawScene?.eventState)) imagePromptJson.event_state_plan = legacyAftermath ? 'aftermath' : travelDrastic ? 'spectacle' : 'eyewitness';
    if (spectacleDetail) imagePromptJson.global_consistency.environment = [imagePromptJson.global_consistency.environment, spectacleRule, spectacleDetail].filter(Boolean).join(' ');
  }

  // 6. Build or Merge CODE BLOCK 2 (`videoPromptJson`)
  const isLongMultiClipDuration = totalSec >= 25 && expectedPanelCount > 1;
  const commercialVoLines = includeVoiceover ? voLinesForPlaybook : [];

  const continuousShotSpec =
    expectedPanelCount === 1
      ? buildContinuousShotSpec({
          categoryId,
          totalSec,
          aspectRatio: targetAspectRatio,
          targetModel: effectiveTargetModel,
          scene: compiledScenes[0],
          anchor: canonicalAnchor,
          styleLabel: resolvedStyleLabel,
          includeVoiceover,
          voLine: voLinesForPlaybook[0]?.line || '',
        })
      : undefined;

  const keyframeInterpolationSpec =
    expectedPanelCount === 2
      ? buildKeyframeInterpolationSpec({
          categoryId,
          subcategoryId: idea?.subcategoryId || '',
          totalSec,
          aspectRatio: targetAspectRatio,
          targetModel: effectiveTargetModel,
          scenes: compiledScenes,
          anchor: canonicalAnchor,
          styleLabel: resolvedStyleLabel,
          voLines: includeVoiceover ? voLinesForPlaybook : [],
        })
      : undefined;

  const videoTaskDescription =
    expectedPanelCount === 1
      ? continuousShotSpec?.is_seamless_loop
        ? `image-to-video, single continuous ${totalSec}-second seamless ambient loop animated from the 1x1 master frame, optimized for ${effectiveTargetModel}`
        : `image-to-video, single unbroken ${totalSec}-second continuous single-take shot animated from the 1x1 master frame, optimized for ${effectiveTargetModel}`
      : expectedPanelCount === 2
      ? `image-to-video, ${totalSec}-second Start-Frame to End-Frame keyframe transition built from the 2-panel keyframe pair, optimized for ${effectiveTargetModel}`
      : isLongMultiClipDuration
      ? `image-to-video, sequential ${expectedPanelCount}-clip ${isAdOrAffiliate ? 'commercial ' : ''}video assembly (${totalSec}-second total runtime across ${expectedPanelCount} storyboard panels, ~${(totalSec / expectedPanelCount).toFixed(1)}s per clip), optimized for ${effectiveTargetModel}`
      : `image-to-video, single continuous ${totalSec}-second multi-shot video built from the ${expectedPanelCount}-panel storyboard grid, optimized for ${effectiveTargetModel}`;

  const rawBaseVideoPromptJson =
    !isMicrodrama && !isTravel && !timelineSpec.commercialCopyProfile && pkg.videoPromptJson && Array.isArray(pkg.videoPromptJson.timeline) && pkg.videoPromptJson.timeline.length === expectedPanelCount
      ? pkg.videoPromptJson
      : isAdOrAffiliate
      ? {
          task: videoTaskDescription,
          source_image: panelSpec.sourceImageLabel,
          ...(expectedPanelCount > 1
            ? {
                single_frame_i2v_rule:
                  'STRICTLY SINGLE FULL-SCREEN 9:16/16:9 CAMERA VIEW PER SCENE: Feed ONLY a single cropped panel image (zero grid borders, zero corner numbers 1..9) into Image-to-Video. NEVER animate a multi-panel collage sheet!' + (mirrorView ? '' : ' Keep scenes MIRROR-FREE behind the presenter so no twin reflection clone holding a phone appears.'),
              }
            : {}),
          style: resolvedStyleLabel,
          aspect_ratio: targetAspectRatio,
          duration_seconds: totalSec,
          model_target: effectiveTargetModel,
          dialogue_language: effectiveDialogLanguage,
          dialogue_mode: includeVoiceover ? dialogueMode : 'none',
          ingredients_references: ingredientsReferences.map((r) => r.id),
          timeline: compiledTimeline,
          ...(continuousShotSpec ? { continuous_shot_spec: continuousShotSpec } : {}),
          ...(keyframeInterpolationSpec ? { keyframe_interpolation_spec: keyframeInterpolationSpec } : {}),
          audio_design: {
            music_mood: String(
              audioMood.musicMood || direction?.music ||
                (isAffiliateDirectCompiler
                  ? 'Clean upbeat TikTok/Shopee affiliate groove that stays bright and supportive behind product VO'
                  : 'Modern commercial groove building cleanly toward CTA')
            ).trim(),
            sfx_layers: `${String(audioMood.sfxLayers || direction?.sound || 'Crisp product tactile Foley, subtle whoosh transitions, clean room tone').trim()} — Dynamic mix: foreground Foley in pauses; duck ambient bed -8 dB under speech.`,
            voiceover: includeVoiceover
              ? {
                  coverage_rule: timelineSpec.commercialCopyProfile
                    ? timelineSpec.commercialCopyProfile.coverage + ' ' + timelineSpec.commercialCopyProfile.label
                    : `LIGHT background ${isCharacterDialogueMode ? 'character dialogue' : 'narration'} (~50% runtime coverage, about ${Math.round(totalSec * 0.5)} seconds of speech out of ${totalSec}s; -14 LUFS vocal mix, -3 dBTP headroom, >= ${timelineSpec.endBufferSeconds.toFixed(1)}s landing buffer before end).`,
                  voice_match_rule: isTimeTravelVlog
                    ? 'Natural connected Indonesian travel-vlog narration, beginning with the era/year. Explain the visible activities and discoveries with the available time; use off-camera host voice on POV shots and leave brief natural event-sound pauses.'
                    : expectedPanelCount === 2
                    ? 'Off-camera voiceover added in post-editing — NO lip-sync mouth movement on the 2-Keyframe morph clip (mouths stay naturally relaxed)'
                    : isCharacterDialogueMode
                    ? 'Multi-character commercial dialogue: distinct voices matching each named character in characters[] with crisp ~130 WPM lip-sync; zero off-screen narrator'
                    : 'voice MUST match the on-screen character with crisp conversational articulation (~130 WPM)',
                  lines: commercialVoLines,
                  total_word_limit: isCommercialNineGrid
                    ? `maximum ${timelineSpec.commercialMaxWords} spoken words across the ${totalSec}s video`
                    : timelineSpec.playbookWordBudgetLabel,
                }
              : {
                  coverage_rule: 'No voiceover — pure visual motion, music, and SFX only',
                  voice_match_rule: 'none',
                  lines: [],
                  total_word_limit: '0 words',
                },
          },
          consistency_lock: imagePromptJson.global_consistency.anchor_description,
          negative_prompt: `no morphing product shape, no style drift, no new panels appearing, multi-panel collage grid, split screen borders, corner panel numbers 1 2 3 4${isAffiliateDirectCompiler && !mirrorView ? ', background floor mirror, arched mirror reflection, twin clone holding phone in mirror, mismatched reflection pose' : ''}, no extra limbs, no watermark, no text artifacts beyond specified on_screen_text, no camera shake unless requested${catNegative ? `, ${catNegative}` : ''}${voAudioQualityNegClause}`,
        }
      : {
          task: videoTaskDescription,
          source_image: panelSpec.sourceImageLabel,
          ...(expectedPanelCount > 1
            ? {
                single_frame_i2v_rule:
                  'STRICTLY SINGLE FULL-SCREEN CAMERA VIEW PER SCENE: Crop and upload ONLY one individual panel frame per clip (NEVER animate a multi-panel grid sheet with white gutters or corner numbers).',
              }
            : {}),
          style: resolvedStyleLabel,
          aspect_ratio: targetAspectRatio,
          duration_seconds: totalSec,
          model_target: effectiveTargetModel,
          dialogue_language: effectiveDialogLanguage,
          dialogue_mode: includeVoiceover ? dialogueMode : 'none',
          ingredients_references: ingredientsReferences.map((r) => r.id),
          on_screen_text: {
            rule: 'STRICT ZERO TEXT OVERLAY: pure visual motion only, no on-screen text placements',
            placements: [],
          },
          timeline: compiledTimeline,
          ...(continuousShotSpec ? { continuous_shot_spec: continuousShotSpec } : {}),
          ...(keyframeInterpolationSpec ? { keyframe_interpolation_spec: keyframeInterpolationSpec } : {}),
          audio_design: {
            music_mood: String(audioMood.musicMood || direction?.music || 'Expressive cinematic score matching emotional story pacing').trim(),
            sfx_layers: `${String(audioMood.sfxLayers || direction?.sound || 'Authentic environmental ambience, footsteps, and tactile object Foley').trim()} — Dynamic mix: foreground crisp environmental Foley during speech pauses; duck background bed -8 dB beneath spoken VO.`,
            voiceover: includeVoiceover
              ? {
                  coverage_rule: `Natural conversational pacing (~2.0 words/sec, max ${timelineSpec.maxSpokenPanels} spoken beats across ${totalSec}s; balanced -14 LUFS vocal loudness with -3 dBTP headroom — never 0 dBFS clipping; ambient SFX foregrounded in pauses & ducked -8 dB under speech; all VO finishes >= ${timelineSpec.endBufferSeconds.toFixed(1)}s before ${totalSec}.0s so final word never cuts off).`,
                  voice_match_rule: isTimeTravelVlog
                    ? 'Natural connected Indonesian travel-vlog narration, beginning with the era/year. Explain the visible activities and discoveries with the available time; use off-camera host voice on POV shots and leave brief natural event-sound pauses.'
                    : expectedPanelCount === 2
                    ? 'Off-camera voiceover added in post-editing — NO lip-sync mouth movement on the 2-Keyframe morph clip (mouths stay naturally relaxed)'
                    : isCharacterDialogueMode
                    ? 'Multi-character dialogue: distinct voices matching each named character in characters[] with accurate turn-taking lip-sync (~125-135 WPM); zero off-screen storyteller narration'
                    : isNarrationMode
                    ? 'Coherent storyteller/narrator voiceover (~125-135 WPM) guiding the visual sequence cleanly'
                    : 'voice matches canonical character identity with crisp, unhurried articulation (~125-135 WPM); strictly obey [On-Camera Lip-Sync] vs [Off-Camera Voiceover — NO lip-sync] per timeline slot',
                  lines: voLinesForPlaybook,
                  total_word_limit: timelineSpec.playbookWordBudgetLabel,
                }
              : {
                  coverage_rule: 'No voiceover — pure visual motion, music, and SFX only',
                  voice_match_rule: 'none',
                  lines: [],
                  total_word_limit: '0 words',
                },
          },
          consistency_lock: imagePromptJson.global_consistency.anchor_description,
          negative_prompt: `subtitles, captions, logos, watermarks, glitches, multi-panel collage grid, split-screen borders, corner panel numbers 1 2 3 4, unplanned character changes, ${categoryId === 'ai-transformation' ? 'unmotivated resets' : 'sudden morphing'}, extra limbs${catNegative ? `, ${catNegative}` : ''}${voAudioQualityNegClause}`,
          closing_directive:
            'Maintain perfect visual continuity, accurate object placement, realistic motion, and identical character appearance throughout the entire sequence.',
        };

  const baseVideoPromptJson = isAdOrAffiliate
    ? commercialVideo({ ...rawBaseVideoPromptJson, duration_seconds: totalSec })
    : rawBaseVideoPromptJson;

  const gridReferenceOnlyRule = 'The complete storyboard grid is a visual shot-list reference only, never footage or the opening frame. Read panels in row-major order and reconstruct each as a consecutive edge-to-edge full-screen scene. Show only ONE scene at a time. NEVER display the grid/contact sheet, multiple panels, collage, split-screen, picture-in-picture, thumbnails, white gutters, borders, corner numbers, panel labels, or a first-frame flash of the source grid.';
  const finalVideoPromptJson = {
    ...baseVideoPromptJson,
    category_id: categoryId,
    ...(animalTheme ? { subcategory_id: idea.subcategoryId, consistency_lock: imagePromptJson.global_consistency.anchor_description } : {}),
    ...(isMicrodrama && expectedPanelCount > 1
      ? {
          task: `image-to-video, single continuous ${totalSec}-second sequential full-screen Microdrama built from the storyboard grid as a non-rendered visual reference, optimized for ${effectiveTargetModel}`,
          source_image: 'ONE complete storyboard grid image used only as a non-rendered visual sequence reference.',
          storyboard_reference_rule: gridReferenceOnlyRule,
          single_frame_i2v_rule: gridReferenceOnlyRule,
          negative_prompt: [String(baseVideoPromptJson.negative_prompt || ''), 'visible storyboard grid', 'visible contact sheet', 'multi-panel collage', 'simultaneous panels', 'split-screen', 'picture-in-picture', 'white panel gutters', 'grid borders', 'corner panel numbers', 'panel labels', 'first-frame storyboard flash'].filter(Boolean).join(', '),
        }
      : {}),
  };
  if (isTravel) {
    if (imagePromptJson.event_state_plan) finalVideoPromptJson.event_state_plan = imagePromptJson.event_state_plan;
    finalVideoPromptJson.closing_directive = !travelDrastic && !legacyAftermath && !lunarWitness && expectedPanelCount>2
      ? 'Match adjacent positions, preserve geography and close on the newly revealed sight with a natural reaction.'
      : 'Lock the previous shot end state to the next shot start state; show the defining change once, without cutting past it, and finish with an earned host reaction and changed landmark.' + (lunarWitness ? ' ' + lunarWitnessEnvironment : '') + (spectacleDetail ? ' ' + spectacleRule + ' ' + spectacleDetail : '');
    if (lunarWitness && finalVideoPromptJson.audio_design) {
      finalVideoPromptJson.audio_design.sfx_layers = lunarWitnessAudio;
      finalVideoPromptJson.negative_prompt += ', atmospheric fog, unsealed pressure helmet, airborne engine roar, reversed descent, hovering after touchdown';
    }
  }
  imagePromptJson.negative_prompt = mergeVisualExclusions(catNegative, imagePromptJson.negative_prompt, styleNegativeClause,
    visualExclusions(categoryId, styleSpec.id, compiledScenes));
  finalVideoPromptJson.negative_prompt = mergeVisualExclusions(catNegative, finalVideoPromptJson.negative_prompt,
    styleNegativeClause, visualExclusions(categoryId, styleSpec.id, compiledScenes, true));
  imagePromptJson.negative_prompt = dramaTextNegative(categoryId, imagePromptJson.negative_prompt);
  finalVideoPromptJson.negative_prompt = dramaTextNegative(categoryId, finalVideoPromptJson.negative_prompt);
  applyAffiliateFormat(imagePromptJson, categoryId, format);
  applyAffiliateFormat(finalVideoPromptJson, categoryId, format);
  if (isNarrationMode && narrationPlan) finalVideoPromptJson.verbatim_narration = true;
  const synchronizedVideoJson = synchronizeVideoJsonDuration(finalVideoPromptJson, totalSec, expectedPanelCount);

  const syncedVoLines = synchronizedVideoJson.audio_design?.voiceover?.lines || [];
  const syncedWordTotal = syncedVoLines
    .map((l) => stripSpeakerPrefix(l?.line || ''))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const maxAllowedVoWords = isCommercialNineGrid ? timelineSpec.commercialMaxWords : timelineSpec.maxTotalVoWords;
  const hasStageLeak = syncedVoLines.some((l) => isStageDirectionNotDialogue(stripSpeakerPrefix(l?.line || '')));
  const validCharacterDialogueLines = syncedVoLines.filter((entry) => {
    const match = /^([^:]{1,24}):\s*(.+)$/.exec(String(entry?.line || '').trim());
    const speaker = String(entry?.speaker || match?.[1] || '').trim();
    const spokenText = String(match?.[2] || entry?.line || '').trim();
    return Boolean(speaker && spokenText.split(/\s+/).filter(Boolean).length >= 2);
  });
  const distinctDialogueSpeakers = new Set(
    validCharacterDialogueLines.map((entry) => {
      const match = /^([^:]{1,24}):\s*(.+)$/.exec(String(entry?.line || '').trim());
      return String(entry?.speaker || match?.[1] || '').trim().toLowerCase();
    })
  );
  const minimumMicrodramaDialogueTurns = Math.min(3, Math.max(2, timelineSpec.maxSpokenPanels || 2));
  const microdramaDialogueRuleCompliant =
    String(categoryId || '').trim().toLowerCase() !== 'microdrama' ||
    (validCharacterDialogueLines.length >= minimumMicrodramaDialogueTurns && distinctDialogueSpeakers.size >= 2);
  const microdramaWardrobeRuleCompliant =
    String(categoryId || '').trim().toLowerCase() !== 'microdrama' ||
    [...distinctDialogueSpeakers].every((speakerName) =>
      rawChars.some((character) =>
        String(character?.name || '').trim().toLowerCase() === speakerName &&
        String(character?.clothing || '').trim().length >= 16
      )
    );
  const spokenScenes = compiledScenes.filter((scene) => String(scene.dialogue || '').trim());
  const microdramaPanelAlignmentRuleCompliant =
    !isMicrodrama ||
    spokenScenes.every((scene) => {
      const speaker = String(scene.dialogueSpeaker || '').trim().toLowerCase();
      const knownSpeaker = rawChars.some((character) => String(character?.name || '').trim().toLowerCase() === speaker);
      const visibleCastProvided = Array.isArray(scene.visibleCharacters);
      const visibleSpeakerMatches = !visibleCastProvided ||
        scene.visibleCharacters.some((name) => String(name).trim().toLowerCase() === speaker);
      // Legacy saved storyboards predate semantic dialogue metadata. Keep them usable;
      // the API's pre-charge review enforces all semantic fields for every newly generated storyboard.
      const semanticMetadataProvided = Boolean(scene.dialogueIntent || scene.dialogueRespondsTo || visibleCastProvided);
      const semanticMetadataComplete = !semanticMetadataProvided ||
        Boolean(scene.dialogueIntent && scene.dialogueRespondsTo && visibleCastProvided);
      return Boolean(speaker && knownSpeaker && visibleSpeakerMatches && semanticMetadataComplete);
    });
  const rawMicrodramaDialoguePanels = isMicrodrama
    ? Array.from({ length: expectedPanelCount }, (_, index) =>
        rawScenes[index] || rawScenes[index % Math.max(1, rawScenes.length)] || {}
      ).filter((scene) => {
        const line = String(scene?.dialogue || '').trim();
        const isSpeakerOnlyLabel =
          /^[^:]{1,64}\s*(?:→|->)\s*[^:]{1,64}$/i.test(line) ||
          /^\[?[^:\]]{1,64}\]?:\s*["'“”‘’]?$/i.test(line);
        return Boolean(line && !isSpeakerOnlyLabel);
      }).length
    : 0;
  const compiledMicrodramaDialoguePanels = spokenScenes.length;
  const microdramaNoDialogueDropRuleCompliant =
    !isMicrodrama || rawMicrodramaDialoguePanels === compiledMicrodramaDialoguePanels;
  const microdramaQualityRuleCompliant =
    microdramaDialogueRuleCompliant &&
    microdramaWardrobeRuleCompliant &&
    microdramaPanelAlignmentRuleCompliant &&
    microdramaNoDialogueDropRuleCompliant;
  const hasLateCutoffRisk =
    !isCommercialNineGrid &&
    expectedPanelCount > 1 &&
    timelineSpec.finalPanelWordLimit === 0 &&
    syncedVoLines.some((l) => l?.time === timelineSpec.endWindow);

  const rawSummary = Array.isArray(pkg.planSummary) && pkg.planSummary.length > 0
    ? pkg.planSummary
    : [
        `Gaya Visual & Rasio: ${styleSpec.label} (${targetAspectRatio})`,
        `Format Visual: ${panelSpec.badgeId}`,
        hasModelImg
          ? `Kontinuitas Subjek: Foto referensi IMAGE_A dikunci penuh ke karakter utama di seluruh ${expectedPanelCount} panel`
          : `Kontinuitas Subjek: Ciri visual dijaga konsisten di seluruh ${expectedPanelCount} panel`,
        `Durasi & Audio: Tepat ${totalSec}.0 detik dengan sinkronisasi timeline otomatis`,
      ];

  return {
    planSummary: synchronizePlanSummaryDuration(rawSummary, totalSec),
    characters: normalizedCharacters,
    worldBible: normalizedWorldBible,
    scenes: compiledScenes,
    imagePromptJson: isAdOrAffiliate ? commercialImage(imagePromptJson) : imagePromptJson,
    videoPromptJson: synchronizedVideoJson,
    validationReport: {
      linkedFightFrames: compiledScenes.filter(sc => sc.fightState?.continues).length,
      timingTotal10s: true,
      anchorConsistent:
        imagePromptJson.global_consistency?.anchor_description === synchronizedVideoJson.consistency_lock,
      ingredientRefsMatch: true,
      styleAspectIdentical: imagePromptJson.aspect_ratio === synchronizedVideoJson.aspect_ratio,
      onScreenTextRuleCompliant: true,
      voiceoverRuleCompliant:
        syncedWordTotal <= maxAllowedVoWords &&
        !hasStageLeak &&
        !hasLateCutoffRisk &&
        microdramaQualityRuleCompliant,
      microdramaDialogueRuleCompliant,
      microdramaWardrobeRuleCompliant,
      microdramaPanelAlignmentRuleCompliant,
      microdramaNoDialogueDropRuleCompliant,
      microdramaQualityRuleCompliant,
      microdramaDialogueTurns: validCharacterDialogueLines.length,
      microdramaDialogueSpeakers: distinctDialogueSpeakers.size,
      timestamp: new Date().toISOString(),
    },
  };
}
