import { dramaGrid } from './drama-grid.mjs';
import { dramaTextNegative, DRAMA_TEXT_RULE } from './drama-text.mjs';
import { affiliateDirection, affiliateExclusions } from './affiliate-video.mjs';
import { isAnimalHumanlike, animalHumanlikeLock } from './animal-humanlike.mjs';
import { webDirection } from './web-category-direction.mjs';
import { getCategoryNegativePrompt } from './category-defaults.mjs';
import { dramaReferences } from './drama-production.mjs';
import {
  momentDetails,
  postEventRule,
  isDrasticTimeTravelEvent,
  getPostEventDetail,
  spectacleRule,
  getSpectacleDetail,
  spectaclePanelDetail,
} from './time-travel-events.mjs';
import { isCommercialCategory, PRODUCT_CONTINUITY } from './commercial-continuity.mjs';
import { witnessDirection, eventDirection, witnessShot, witnessContinuityAt, contextualizeWitnessStyle, isLunarWitness, lunarWitnessEnvironment } from './time-travel-witness.mjs';
/**
 * Fixprom — Direct Storyboard Contact Sheet Image Renderer (`gpt-6.1-terra`)
 *
 * Integrates Fixprom's AI Image Tools acting & multi-expression principles
 * (`multi-expression-portrait-grid`, `9-panel-consistent-photoshoot`, `vintage-character-fashion-editorial`,
 * `photo-to-3d-character-transfer`) directly into `gpt-6.1-terra` storyboard rendering:
 *  - Locks ONLY anatomical facial bone-structure & identity from `IMAGE_A`
 *  - Strictly discards & overrides any static studio smile, closed lips, or camera stare from `IMAGE_A`
 *  - Enforces per-panel spoken dialogue mouth articulation, authentic eye-line gaze toward scene partners,
 *    category-isolated wardrobe/era immersion, and physical wind/lighting interaction.
 */

import { NANO_BANANA_TOOLS } from '../../data/nano-banana-tools.mjs';
import { getTimeTravelLocationById } from '../../data/time-travel-locations.mjs';
import {
  DEFAULT_LLM_CONFIG,
  buildLlmSamplingParams,
  normalizeLlmConfig,
  resolveGeminiImageModel,
} from './llm-config.mjs';
import {
  callOpenAIResponsesImageTool,
  extractSafeImageDataUrl,
} from './responses-image-client.mjs';
import { isSafeVisionImageSource } from './ai-vision.mjs';
import {
  getCategoryMediaRule,
  getCategoryModelActingSpec,
  normalizeReferenceLockMode,
  TIME_TRAVEL_HOST_FACE_LOCK,
} from './category-media-rules.mjs';
import {
  buildAdaptiveImageRenderGridInstruction,
  normalizeSupportedPanelCount,
} from './adaptive-panel-engine.mjs';

export const STORYBOARD_RENDER_CREDIT_COSTS = Object.freeze({
  medium: 15,
});

const DRASTIC_HOST_ACTING_DIRECTIVE = 'DRASTIC EVENT EMOTIONAL ACTING: Every visible host face and body must read as a person still inside the danger: wide eyes, pinched brows, tense jaw, quick shallow breathing, flinching, covering ears or mouth, raised shoulders, tight grip, trembling hands, urgent glance toward escape or shelter. Match spoken panels with visible mouth movement. If the event is awe rather than immediate threat, show stunned, breathless, overwhelmed tension. Never a calm presenter smile or relaxed posture.';
const TRAVEL_WARDROBE_AND_EXPOSURE = 'ERA & EVENT-ADAPTIVE WARDROBE: Do not copy the outfit from the uploaded photo. Dress the host in clothing authentic to this era and setting, then show what the current event is doing to it: soot, ash, dust, smoke, embers, rain, sea spray, mud, windblown hair, soaked or torn fabric where plausible. Keep garment design continuous while exposure accumulates naturally.';

export const STORYBOARD_BUNDLE_CREDIT_COST = 15;

export const STORYBOARD_MAX_REF_DATAURL_LEN = 2_500_000;

function normalizeSafeReferenceImage(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith('data:image/')) {
    const parsed = extractSafeImageDataUrl(trimmed, STORYBOARD_MAX_REF_DATAURL_LEN);
    return parsed ? parsed.dataUrl : null;
  }
  if (isSafeVisionImageSource(trimmed)) {
    return trimmed;
  }
  return null;
}

/**
 * Resolves the optimal OpenAI native image canvas dimensions for a Storyboard Contact Sheet.
 * Supports 9:16 vertical (1024x1536), 16:9 widescreen (1536x1024), and 1:1 square (1024x1024)
 * across both 8-panel and 9-panel storyboard grids.
 */
export function resolveStoryboardCanvasSize({ panelCount = 8, aspectRatio = '9:16', categoryId = '' } = {}) {
  if (categoryId === 'microdrama') return dramaGrid(panelCount, aspectRatio).size;
  const ratio = String(aspectRatio || '9:16').trim();
  // For 2-Keyframe diptychs: 1x2 side-by-side on 1536x1024 produces two vertical portrait (768x1024) keyframes for 9:16,
  // while 2x1 top-bottom on 1024x1536 produces two horizontal widescreen (1024x768) keyframes for 16:9!
  if (Number(panelCount) === 2) {
    if (ratio === '16:9') return '1024x1536';
    return '1536x1024';
  }
  if (ratio === '16:9') return '1536x1024';
  if (ratio === '1:1') return '1024x1024';
  return '1024x1536';
}

function isStylizedArtStyle(styleText = '', categoryId = '') {
  const cat = String(categoryId || '').trim();
  if (cat === 'stickman' || cat === 'kids-animation' || cat === 'relatable-animated') {
    return true;
  }
  return /\b(?:stickman|graphic novel|mixed media|hybrid 2d|ink illustration|2d[\s_-]?cartoon|2d[\s_-]?animation|flat\s+2d|anime|ghibli|webtoon|manhwa|3d[\s_-]?animation|pixar|stylized\s+3d|claymation|stop-?motion|paper[\s_-]?felt|isometric\s+diorama|motion[\s_-]?explainer|kurzgesagt|spider-?verse|halftone)\b/i.test(
    String(styleText || '')
  );
}

function compactText(text = '', maxLen = 220) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

/**
 * Resolves Fixprom's installed AI Image Tools acting & expression principles for the active category
 * without mixing rules from unrelated categories.
 */
export function resolveAiImageToolActingBlock(
  categoryId = '',
  referenceLockMode,
  cameraMode = 'auto'
) {
  const spec = getCategoryModelActingSpec(categoryId, { referenceLockMode, cameraMode });
  const matchedTool =
    NANO_BANANA_TOOLS.find((t) => t.id === spec.recommendedAiToolId) ||
    NANO_BANANA_TOOLS.find((t) => t.id === 'multi-expression-portrait-grid');
  const toolTitle = matchedTool?.title || 'Multi-Expression Portrait Grid';

  return [
    `AI IMAGE TOOL ACTING ENGINE (${toolTitle} + Candid Mid-Motion Integration):`,
    `- ${spec.actingOverrideEn}`,
    `- ${spec.wardrobeRuleEn}`,
    '- MULTI-EXPRESSION & DIALOGUE ARTICULATION ACROSS PANELS: Across Panels 1..8/9, NEVER repeat the same frozen expression twice! Vary facial muscle dynamics naturally per panel—parted lips actively speaking mid-word during dialogue, genuine surprise/awe/curiosity/focus, candid head tilt, natural body weight shift, and true eye-line gaze directed AT the person or object being interacted with (NEVER smiling blankly at the camera while handing/receiving an item or talking to someone!).',
    `- ${spec.isolationGuardrailEn}`,
  ].join('\n');
}

/**
 * Compiles `imagePromptJson` (CODE BLOCK 1) + category-isolated acting & reference locks into
 * a high-precision English visual prompt for `gpt-6.1-terra` `image_generation`.
 */
export function buildStoryboardRenderPrompt({
  imagePromptJson = {},
  scenes = [],
  categoryId = '',
  referenceLockMode,
  cameraMode = 'auto',
  castLock = '',
  hasModelImage = false,
  hasCoStarImage = false,
  hasProductImage = false,
  productBrandName = '',
  timeTravelLocationId = '',
  customTimeTravelLocation = null,
  timeTravelUserBrief = '',
} = {}) {
  const rawPanels = Array.isArray(imagePromptJson?.panels) ? imagePromptJson.panels : [];
  const rawTotalPanels =
    Number(imagePromptJson?.grid_layout?.total_panels) || rawPanels.length || 8;
  const totalPanels = normalizeSupportedPanelCount(rawTotalPanels, rawTotalPanels === 9);
  const isPlaybook8 = totalPanels !== 9;
  const animalTheme = isAnimalHumanlike(categoryId, imagePromptJson?.subcategory_id);
  const direction = webDirection(categoryId, imagePromptJson?.subcategory_id);
  const travel = categoryId === 'time-travel';

  const style = compactText(
    travel ? contextualizeWitnessStyle(imagePromptJson?.style || 'Cinematic Realistic — high-craft 35mm film still photography, crisp detail') : imagePromptJson?.style || 'Cinematic Realistic — high-craft 35mm film still photography, crisp detail',
    240
  );
  const aspectRatio = String(imagePromptJson?.aspect_ratio || (isPlaybook8 ? '9:16' : '16:9')).trim();
  const anchor = compactText(
    imagePromptJson?.global_consistency?.anchor_description ||
      direction?.subject || 'Maintain consistent subject features',
    categoryId === 'microdrama' ? Infinity : 340
  );
  const lighting = compactText(
    imagePromptJson?.global_consistency?.lighting || 'Natural cinematic directional lighting with soft depth',
    160
  );
  const palette = compactText(
    imagePromptJson?.global_consistency?.color_palette || 'Harmonious cinema color grade',
    120
  );

  // Strictly apply curated or AI-generated Time Travel location anchor ONLY when categoryId === 'time-travel'
  const ttLocation =
    String(categoryId || '').trim() === 'time-travel'
      ? (customTimeTravelLocation &&
        typeof customTimeTravelLocation === 'object' &&
        customTimeTravelLocation.englishSettingAnchor
          ? customTimeTravelLocation
          : getTimeTravelLocationById(timeTravelLocationId))
      : null;
  const travelContextText = String(timeTravelUserBrief || '');
  const lunarWitness = travel && isLunarWitness({
    locationId: ttLocation?.id || timeTravelLocationId,
    brief: travelContextText,
    environment: imagePromptJson?.global_consistency?.environment,
  });
  const legacyAftermath = travel && (imagePromptJson?.event_state_plan === 'aftermath' || rawPanels.some(p => p?.event_state?.phase === 'ongoing aftermath'));
  const travelDrastic = travel && (legacyAftermath || imagePromptJson?.event_state_plan === 'spectacle' || isDrasticTimeTravelEvent({
    locationId: ttLocation?.id || timeTravelLocationId,
    customLocation: ttLocation,
    userBrief: travelContextText,
  }));
  const travelPostEventDetail = travelDrastic
    ? (legacyAftermath ? getPostEventDetail : getSpectacleDetail)({
        locationId: ttLocation?.id || timeTravelLocationId,
        customLocation: ttLocation,
        userBrief: travelContextText,
      })
    : '';

  const environment = compactText(
    ttLocation?.englishSettingAnchor ||
      imagePromptJson?.global_consistency?.environment ||
      'Grounded, cohesive story environment',
    280
  );

  const mediaRule = getCategoryMediaRule(categoryId, travel || isPlaybook8 ? 'clip' : 'ad');
  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);
  const normCamMode = String(cameraMode || 'auto').trim().toLowerCase();
  const isStylized = isStylizedArtStyle(style, categoryId);
  // Keep category exclusions even on older projects. Never truncate them behind grid rules.
  const format = imagePromptJson.affiliate_format;
  const formatDirection = affiliateDirection(categoryId, format);
  const exclusions = affiliateExclusions(categoryId, format, getCategoryNegativePrompt(categoryId));
  const negativeGuardrail = dramaTextNegative(categoryId, [exclusions, String(imagePromptJson?.negative_prompt || '').replace(exclusions, '')]
    .filter(Boolean).join(', ').replace(/,\s*$/, ''));

  const cameraPerspectiveLock = travel
    ? travelDrastic
      ? [witnessDirection(normCamMode, totalPanels, { drastic: true, legacyAftermath }), legacyAftermath ? postEventRule : spectacleRule, travelPostEventDetail].filter(Boolean).join('\n')
      : [witnessDirection(normCamMode,totalPanels,{ lunar: lunarWitness }), momentDetails[ttLocation?.id], eventDirection(ttLocation?.id, travelContextText)].filter(Boolean).join('\n')
    : animalTheme && normCamMode === 'auto' ? direction.camera
    : direction && normCamMode === 'cinematic_third_person' ? direction.camera
    : normCamMode === 'first_person_pov'
      ? 'CAMERA PERSPECTIVE LOCK (FIRST-PERSON EYE-LEVEL POV): Render EVERY panel strictly from first-person eye-level POV looking out through the protagonist’s own eyes (natural hands/forearms may enter the lower edge when interacting; NEVER show the POV owner from an external third-person angle!). Characters in the scene make direct eye contact with the camera lens.'
      : normCamMode === 'vlog_host'
      ? 'CAMERA PERSPECTIVE LOCK (ON-CAMERA SELFIE / HANDHELD VLOG HOST): Render authentic wide handheld selfie/vlog framing (20-24mm) where the main host is visible on-camera walking through the setting and actively conversing face-to-face with characters/subjects in the scene.'
      : normCamMode === 'cinematic_third_person'
      ? 'CAMERA PERSPECTIVE LOCK (THIRD-PERSON MULTI-ANGLE CINEMA): Use classic multi-angle cinema framing (wide establishing, medium two-shot, expressive close-ups, over-the-shoulder) without selfie-stick vlog framing.'
      : null;

  const refDirectives = castLock ? [castLock] : [];
  if (hasModelImage) {
    if (animalTheme) {
      refDirectives.push('UPLOADED ANIMAL IDENTITY LOCK (INPUT IMAGE 1): Preserve the exact species, breed, coat markings, eye color, muzzle, ears, paws, tail and accessory. ' + animalHumanlikeLock);
    } else if (mediaRule.mediaMode === 'location_scene') {
      refDirectives.push(
        'UPLOADED LOCATION LOCK (INPUT IMAGE 1): Replicate the exact architecture, terrain, lighting mood, and color palette from Input Image 1 consistently across all panels.'
      );
    } else if (travel) {
      refDirectives.push(
        [
          TIME_TRAVEL_HOST_FACE_LOCK,
          '- CRITICAL ANTI-FROZEN-PORTRAIT OVERRIDE: Discard the posed expression. Preserve identity when visible. Never insert a portrait into an outward-looking shot. Use the eyeline and posture to show an immediate response to the ongoing event.',
          TRAVEL_WARDROBE_AND_EXPOSURE,
          ttLocation && lockMode === 'face_only_adaptive' ? `- ERA WARDROBE INTEGRATION: ${ttLocation.eraWardrobeHint}.` : null,
          travelDrastic ? DRASTIC_HOST_ACTING_DIRECTIVE : 'Show the physical response through posture, grip, gaze and clothing; facial expression matches the scene emotion.',
          resolveAiImageToolActingBlock(categoryId, lockMode, normCamMode),
        ].filter(Boolean).join('\n')
      );
    } else {
      refDirectives.push(
        [
          'UPLOADED MODEL ANATOMICAL IDENTITY LOCK (INPUT IMAGE 1 = PRIMARY PROTAGONIST):',
          isStylized
            ? `- Translate recognizable facial traits, hairstyle/hijab, glasses, and color cues from Input Image 1 faithfully into the selected stylized art style (${style}) — NEVER paste raw photorealistic human skin onto a 2D/stickman/animated frame!`
            : '- Lock 100% recognizable facial bone structure, eye shape, nose bridge, jawline, skin tone, and hair/hijab identity from Input Image 1.',
          travel ? '- CRITICAL ANTI-FROZEN-PORTRAIT OVERRIDE: Discard the posed expression. Preserve identity when visible. Never insert a portrait into an outward-looking shot. Use the eyeline and posture to show a response to danger.' : `- CRITICAL ANTI-FROZEN-PORTRAIT OVERRIDE: DO NOT copy Input Image 1’s posed studio smile, closed mouth, upright catalog posture, or direct-to-camera stare! Render authentic ${isStylized ? 'expressive animated/illustrated' : 'cinematic'} expressions, mid-dialogue open-mouth speech articulation, and real eye contact with scene characters!`,
          ttLocation && lockMode === 'face_only_adaptive'
            ? `- ERA WARDROBE INTEGRATION: ${ttLocation.eraWardrobeHint}.`
            : null,
          formatDirection ? 'Maintain identity whenever visible. Show a natural reaction to the product in use.'
            : resolveAiImageToolActingBlock(categoryId, lockMode, normCamMode),
        ]
          .filter(Boolean)
          .join('\n')
      );
    }
  } else {
    const specNoImg = getCategoryModelActingSpec(categoryId, {
      referenceLockMode: lockMode,
      cameraMode: normCamMode,
    });
    refDirectives.push(
      animalTheme ? animalHumanlikeLock : formatDirection ? 'Maintain the same creator and wardrobe whenever visible.' :
      travel ? 'Keep the host recognizable when visible. Show the physical response through posture, grip, gaze and clothing.' : `ACTING & CATEGORY CONTINUITY: Render expressive, candid mid-dialogue facial expressions and accurate eye-lines in every panel without stiff posed smiles in full fidelity to "${style}". ${specNoImg.isolationGuardrailEn}`
    );
  }

  if (travel && !hasModelImage) {
    refDirectives.push(
      [
        TRAVEL_WARDROBE_AND_EXPOSURE,
        travelDrastic ? DRASTIC_HOST_ACTING_DIRECTIVE : '',
      ].filter(Boolean).join('\n')
    );
  }

  if (hasCoStarImage && mediaRule.mediaMode !== 'commercial_ad') {
    const coStarImgIdx = hasModelImage ? 2 : 1;
    refDirectives.push(
      [
        `UPLOADED CO-STAR / 2ND CHARACTER ANATOMICAL IDENTITY LOCK (INPUT IMAGE ${coStarImgIdx} = SECONDARY LEAD / ANTAGONIST / SCENE PARTNER — REF_CHARACTER_02):`,
        animalTheme ? 'Preserve the actual identity and anatomy of the secondary reference, including species and markings if it is an animal; never merge it with the protagonist.' : isStylized
          ? `- Translate recognizable facial traits, hairstyle/hijab, glasses, and color cues from Input Image ${coStarImgIdx} faithfully into the selected stylized art style (${style}) for Character 2.`
          : `- Lock 100% recognizable facial bone structure, eye shape, nose bridge, jawline, skin tone, and hair/hijab identity from Input Image ${coStarImgIdx} for Character 2.`,
        `- STRICT ANTI-FACE-MERGE & ANTI-SWAP GUARDRAIL: Whenever Character 1 (Protagonist) and Character 2 (Input Image ${coStarImgIdx}) appear in the same two-shot or across shot-reverse-shot panels, keep BOTH facial identities 100% anatomically distinct—NEVER blend, average, or swap faces between Character 1 and Character 2!`,
      ].join('\n')
    );
  }

  if (hasProductImage) {
    const prodImgIdx =
      (hasModelImage ? 1 : 0) +
      (hasCoStarImage && mediaRule.mediaMode !== 'commercial_ad' ? 1 : 0) +
      1;
    refDirectives.push(
      animalTheme ? `Use Input Image ${prodImgIdx} as the supplied safe prop or scene reference; retain its shape and position consistently.` : travel ? `Use Input Image ${prodImgIdx} for period location, artifact or background continuity only.` : `UPLOADED PRODUCT/OBJECT LOCK (INPUT IMAGE ${prodImgIdx}): Render the exact product packaging, shape, material, colors, and brand silhouette from Input Image ${prodImgIdx}${productBrandName ? ` (${productBrandName})` : ''} consistently without distorting proportions.`
    );
  }

  const panelLines = [];
  for (let i = 0; i < totalPanels; i++) {
    const pNum = i + 1;
    const p = rawPanels[i] || {};
    const sc = Array.isArray(scenes) ? scenes[i] : null;
    const dramaBeats = categoryId === 'microdrama' && sc?.beats?.length ? sc.beats : null;
    const shot = dramaBeats?.[0]?.camera || compactText(p.shot_type || sc?.camera?.shot || 'Medium Shot', 48);
    const view = travel && totalPanels===9 ? witnessShot(pNum, normCamMode, { drastic: travelDrastic, lunar: lunarWitness, legacyAftermath }) : null;
    const cam = dramaBeats?.[0]?.camera ? 'match this framing' : view?.angle || compactText(p.camera || (sc?.camera ? `${sc.camera.angle}, ${sc.camera.movement}` : 'Eye-level'), 60);
    const beat = compactText(p.beat || sc?.beatTitle || `Beat ${pNum}`, 48);
    const emotionCue = compactText(p.emotion || sc?.emotion || '', 32);
    const reactCue = compactText(p.reaction || sc?.reaction || '', 75);
    // Legacy grids have no scene dialogue field. Require visible speech in the action itself.
    const hasSpokenLine = Boolean(String(sc?.dialogue || '').trim() ||
      (!sc && p.voiceover && /\b(speaks|converses|says|talks)\b/i.test(p.action || '')));
    const act = compactText(
      p.action ||
        sc?.englishAction ||
        (travel && String(p.description || '').replace(String(imagePromptJson.global_consistency?.anchor_description || ''),'').trim()) ||
        String(p.description || '').replace(/^\[Panel[^\]]*\]\s*/i, '') ||
        `Sequential story beat ${pNum}`,
      categoryId === 'microdrama' ? 1800 : travel || isCommercialCategory(categoryId) ? 500 : 180
    );
    const actingTag = dramaBeats
      ? [dramaBeats[0].turns?.[0]?.speaker && 'Active speaker if visible — ' + dramaBeats[0].turns[0].speaker,
        dramaBeats[0].reaction, 'Respect the reference anatomy and keep listeners silent.'].filter(Boolean).join(' ')
      : animalTheme ? 'Expressive species anatomy and continuous paw/body pose; no human teeth or speech-mouth shapes.'
      : !travel && direction && (categoryId!=='microdrama' && !sc?.dialogue)
      ? '' : view?.pov ? 'Host behind lens. Show the event unobstructed, no host portrait.' : [
      emotionCue ? `Emotion: ${emotionCue}` : null,
      totalPanels === 2
        ? 'Keyframe still state: mouth naturally relaxed (no mid-speech mouth shape) with authentic eye-line — matched camera angle & subject placement across both frames'
        : hasSpokenLine
        ? 'Mouth naturally slightly parted speaking mid-dialogue with expressive brows & authentic eye-line on partner/scene (NO static camera smile)'
        : 'Candid unposed reaction & natural eye-line',
      reactCue ? `Reaction: ${reactCue}` : null,
    ]
      .filter(Boolean)
      .join('; ');

    const actualState = p.event_state || sc?.fightState || sc?.eventState;
    const physicalDetails = [
      dramaBeats?.[0]?.visibleCharacters?.length && 'In frame — ' + dramaBeats[0].visibleCharacters.join(', '),
      !travel && actualState?.start && 'Opening pose: ' + compactText(actualState.start, 220),
      sc?.englishEquipment && 'Equipment: ' + compactText(sc.englishEquipment, 210),
      !travel && sc?.englishSetting && 'Location: ' + compactText(sc.englishSetting, 155),
      !travel && sc?.lighting && 'Light: ' + compactText(sc.lighting, 100),
    ].filter(Boolean).join('. ');
    const panelSpectacle = travelDrastic && !legacyAftermath ? spectaclePanelDetail({locationId: ttLocation?.id || timeTravelLocationId, customLocation: ttLocation, userBrief: travelContextText}, pNum, totalPanels) : '';
    const temporalStill = travel ? ' EVENT STATE: ' + witnessContinuityAt(pNum, totalPanels, { drastic: travelDrastic, lunar: lunarWitness, legacyAftermath }).still +
      (panelSpectacle ? ' EVENT VISUAL: ' + panelSpectacle : '') + (typeof actualState?.start === 'string' && actualState.start.trim() ? ' Exact opening physical state: ' + actualState.start : '') : '';
    // The global location anchor alone cannot describe the changing local environment.
    const sceneDetail = travel ? [
      sc?.englishSetting && 'Specific panel setting: ' + compactText(sc.englishSetting, 280),
      (p.key_object || sc?.englishKeyObject) && 'Key visible object: ' + compactText(p.key_object || sc.englishKeyObject, 140),
      sc?.lighting && 'Panel lighting: ' + compactText(sc.lighting, 140),
      !sc?.englishSetting && p.description && 'Panel context: ' + compactText(p.description, 850),
    ].filter(Boolean).join('. ') : '';
    const lettering = categoryId === 'microdrama' && Array.isArray(imagePromptJson.in_world_text)
      ? imagePromptJson.in_world_text.filter(v=>v?.panel===pNum && typeof v.text==='string').map(v=>JSON.stringify(v.text)).join(', ') : '';
    panelLines.push(`Panel ${pNum} (${view ? view.shot : shot}, ${cam} — ${view?.beat || beat}): ${act}. ${lettering ? 'Exact prop lettering: '+lettering+'. ' : ''}${view ? view.action + " " + view.movement + ". " : ""}[${actingTag}]${temporalStill} ${physicalDetails}${sceneDetail ? ' ' + sceneDetail : ''}`);
  }

  const gridInstruction = buildAdaptiveImageRenderGridInstruction({
    mirrorView: format === 'mirror',
    panelCount: totalPanels,
    aspectRatio,
    categoryId,
  });

  const qualityGuardrails = travel
    ? 'Physically coherent lighting, consistent geography, believable motion and precise anatomy. Every frame advances the event or reveals a distinctly new era-specific visual focus. Keep the actual scene setting and key objects; never turn the sheet into repeated crops of one minor object.'
    : [direction?.subject,direction?.camera,
       totalPanels===2 ? 'Same camera, lens and scale in both keyframes.' : '',
       categoryId==='microdrama' ? 'Keep the actors identifiable. Only the current speaker articulates a line.' : '',
       totalPanels===1 ? 'One full frame, zero grid borders.' : '',
       categoryId === 'microdrama' ? DRAMA_TEXT_RULE : 'No extra subjects, invented text, logos or panel overlays.'].filter(Boolean).join(' ');

  return [
    gridInstruction,
    isCommercialCategory(categoryId) ? PRODUCT_CONTINUITY : null,
    formatDirection || cameraPerspectiveLock,
    refDirectives.length > 0 ? refDirectives.join('\n\n') : null,
    `VISUAL STYLE (${aspectRatio} framing feel — strictly obey art medium): ${style}`,
    `GLOBAL SUBJECT CONTINUITY: ${anchor}`,
    `ENVIRONMENT & LIGHTING: ${environment} | Lighting: ${lunarWitness ? 'Hard direct lunar sunlight and crisp contact shadows; no atmospheric diffusion' : lighting} | Palette: ${palette}`,
    lunarWitness ? lunarWitnessEnvironment : null,
    totalPanels === 1
      ? `SINGLE MASTER FRAME SPECIFICATION:\n${panelLines.join('\n')}`
      : `SEQUENTIAL ${totalPanels}-PANEL BREAKDOWN:\n${panelLines.join('\n')}`,
    negativeGuardrail ? `STYLE & ARTIFACT NEGATIVE GUARDRAILS: Strictly avoid ${negativeGuardrail}` : null,
    qualityGuardrails,
  ]
    .filter(Boolean)
    .join('\n\n');
}

/**
 * Generates the Final Storyboard Contact Sheet Image via OpenAI `/v1/responses` (`gpt-6.1-terra`).
 */
export async function generateStoryboardGridImage({
  imagePromptJson = {},
  scenes = [],
  categoryId = '',
  aspectRatio = '',
  quality = 'medium',
  dramaCast,
  modelImage = '',
  coStarImage = '',
  productImage = '',
  referenceLockMode,
  productBrandName = '',
  cameraMode = 'auto',
  timeTravelLocationId = '',
  customTimeTravelLocation = null,
  timeTravelUserBrief = '',
  llmConfig = DEFAULT_LLM_CONFIG,
  apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 150_000,
} = {}) {
  if (!imagePromptJson || typeof imagePromptJson !== 'object') {
    return {
      ok: false,
      status: 400,
      reason: 'INVALID_STORYBOARD_PAYLOAD',
      error: 'Data storyboard (CODE BLOCK 1) tidak valid atau kosong.',
    };
  }

  const safeModelImg = normalizeSafeReferenceImage(modelImage);
  const safeCoStarImg = normalizeSafeReferenceImage(coStarImage);
  const safeProductImg = normalizeSafeReferenceImage(productImage);
  const cast=dramaReferences(categoryId,dramaCast,safeModelImg,safeCoStarImg,normalizeSafeReferenceImage);
  const imageDataUrls = [safeModelImg, safeCoStarImg, ...cast.extras, safeProductImg].filter(Boolean);

  const rawPanelCount =
    Number(imagePromptJson?.grid_layout?.total_panels) ||
    (Array.isArray(imagePromptJson?.panels) ? imagePromptJson.panels.length : 0) ||
    8;
  const panelCount = normalizeSupportedPanelCount(rawPanelCount, rawPanelCount === 9);
  const resolvedAspectRatio = String(
    aspectRatio || imagePromptJson?.aspect_ratio || (panelCount === 9 ? '16:9' : '9:16')
  ).trim();
  // Storyboard contact sheet strictly uses Medium quality (15 Credits) to protect margins & speed (High HD removed)
  void quality;
  const resolvedQuality = 'medium';
  const resolvedLockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);
  const size = resolveStoryboardCanvasSize({
    panelCount, categoryId,
    aspectRatio: resolvedAspectRatio,
  });

  const promptUsed = buildStoryboardRenderPrompt({
    imagePromptJson: { ...imagePromptJson, aspect_ratio:resolvedAspectRatio },
    scenes,
    categoryId,
    referenceLockMode: resolvedLockMode,
    cameraMode,
    castLock:cast.direction,
    hasModelImage: Boolean(safeModelImg),
    hasCoStarImage: Boolean(safeCoStarImg),
    hasProductImage: Boolean(safeProductImg),
    productBrandName,
    timeTravelLocationId,
    customTimeTravelLocation,
    timeTravelUserBrief,
  });

  const effectiveConfig = normalizeLlmConfig(llmConfig || DEFAULT_LLM_CONFIG);
  const activeModel = effectiveConfig.defaultModel || DEFAULT_LLM_CONFIG.defaultModel;
  const samplingParams = buildLlmSamplingParams({
    model: activeModel,
    hasVisionImages: imageDataUrls.length > 0,
    llmConfig: effectiveConfig,
    apiSurface: 'responses',
  });

  const apiRes = await callOpenAIResponsesImageTool({
    model: activeModel,
    recoverStoryboardModel: true,
    geminiImageModel: resolveGeminiImageModel(effectiveConfig),
    samplingParams,
    promptText: promptUsed,
    imageDataUrls,
    size,
    quality: resolvedQuality,
    action: imageDataUrls.length > 0 ? 'edit' : 'generate',
    outputFormat: 'webp',
    apiKey,
    fetchImpl,
    timeoutMs,
  });

  if (!apiRes.ok) {
    return apiRes;
  }

  const actingSpec = getCategoryModelActingSpec(categoryId, {
    referenceLockMode: resolvedLockMode,
    cameraMode,
  });

  return {
    ok: true,
    imageDataUrl: apiRes.imageDataUrl,
    promptUsed,
    modelUsed: apiRes.imageModel || apiRes.modelUsed || activeModel,
    aiImageToolApplied: actingSpec.recommendedAiToolId,
    quality: resolvedQuality,
    panelCount,
    aspectRatio: resolvedAspectRatio,
    size,
    usedModelReference: Boolean(safeModelImg),
    usedCoStarReference: Boolean(safeCoStarImg),
    usedProductReference: Boolean(safeProductImg),
    creditsCost: STORYBOARD_RENDER_CREDIT_COSTS[resolvedQuality],
  };
}
