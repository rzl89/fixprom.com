import { dramaTextNegative, DRAMA_TEXT_RULE } from './flowstoryboard/drama-text.mjs';
import { dramaImage, dramaLock, dramaVideo, scriptText, validateDrama } from './flowstoryboard/drama-output.mjs';
import { applyAffiliateFormat } from './flowstoryboard/affiliate-video.mjs';
import { visualExclusions, mergeVisualExclusions, motionCue } from './flowstoryboard/visual-continuity.mjs';
import { commercialImage, commercialVideo, isCommercialCategory, PRODUCT_CONTINUITY } from './flowstoryboard/commercial-continuity.mjs';
import type {
  Scene,
  Project,
  CharacterBible,
  WorldBible,
  VisualStyle,
  DurationRange,
  ReferenceLockMode,
  StoryboardImagePromptJSON,
  StoryboardVideoPromptJSON,
  StoryboardValidationReport,
  StoryboardIngredientRef,
  StoryboardPanelItem,
  StoryboardTimelineEntry,
} from '@/types';
import { getModelCapability } from './model-catalog';
import { getVisualStyleById, getStyleNegativePrompt } from './visual-styles-catalog';
import {
  classifyPanelVoiceoverDelivery,
  extractLeadingVoiceTag,
  getCategoryNegativePrompt,
  isStageDirectionNotDialogue,
  normalizeSceneVoiceTag,
  SILENT_BY_DEFAULT_CATEGORIES,
  sanitizeVoiceoverLine,
  stripSpeakerPrefix,
  voiceTagToVideoDeliveryPhrase,
} from '@/lib/flowstoryboard/category-defaults.mjs';
import { formatVendorTimelineShot } from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import {
  allocateVoiceoverAcrossPanels,
  parseDurationSeconds,
  buildPanelTimelineSpec,
  synchronizeVideoJsonDuration,
  synchronizePlanSummaryDuration,
} from '@/lib/flowstoryboard/video-duration.mjs';
import {
  getCategoryMediaRule,
  normalizeReferenceLockMode,
} from '@/lib/flowstoryboard/category-media-rules.mjs';
import {
  buildContinuousShotSpec,
  buildKeyframeInterpolationSpec,
  normalizeSupportedPanelCount,
  resolveEffectivePanelSpec,
} from '@/lib/flowstoryboard/adaptive-panel-engine.mjs';

export {
  SILENT_BY_DEFAULT_CATEGORIES,
  sanitizeVoiceoverLine,
  isStageDirectionNotDialogue,
  classifyPanelVoiceoverDelivery,
};

const VOICEOVER_VIDEO_NEGATIVE_CLAUSES = [
  'rushed fast-talking voiceover',
  'cut-off speech at end of video',
  'slurred mumbled words',
  'camera or stage directions spoken aloud',
  'lip-sync on back-turned character',
  'loud 0dBFS clipping vocals drowning environmental SFX',
  'mispronounced words syllables or phonemes',
  'mispronounced brand product character place or technical names',
  'omitted substituted reordered or paraphrased words from the supplied script',
  'added filler words ad-libs or unrequested voiceover lines',
  'mixed-language speech or an accent not requested by the project',
  'unclear consonants incorrect vowel sounds or unnatural syllable stress',
  'swallowed clipped or incomplete syllables',
  'voiceover that contradicts or changes the supplied script',
] as const;

function splitSpeakerAttributedDialogue(rawLine = '', fallbackSpeaker = ''): { speaker: string; spokenText: string } {
  const line = String(rawLine || '').trim();
  const cleanSpeech = (value: string) => String(value || '').replace(/^[\s"'“”‘’]+|[\s"'“”‘’]+$/g, '').trim();
  const directed = /^([^:]{1,64})\s*(?:→|->)\s*([^:]{1,64}):\s*(.+)$/i.exec(line);
  if (directed) return { speaker: directed[1].trim(), spokenText: cleanSpeech(directed[3]) };
  if (/^[^:]{1,64}\s*(?:→|->)\s*[^:]{1,64}$/i.test(line)) {
    return { speaker: '', spokenText: '' };
  }
  const match = /^([^:]{1,64}):\s*(.+)$/.exec(line);
  if (match) return { speaker: match[1].trim(), spokenText: cleanSpeech(match[2]) };
  if (/^[^:]{1,64}:\s*["'“”‘’]?$/i.test(line)) return { speaker: '', spokenText: '' };
  return { speaker: String(fallbackSpeaker || '').trim(), spokenText: cleanSpeech(line) };
}

function mergeVoiceoverNegativeClauses(basePrompt: string): string {
  const clauses = String(basePrompt || '')
    .split(',')
    .map((clause) => clause.trim())
    .filter(Boolean);
  const seen = new Set(clauses.map((clause) => clause.toLowerCase()));
  for (const clause of VOICEOVER_VIDEO_NEGATIVE_CLAUSES) {
    if (!seen.has(clause.toLowerCase())) {
      clauses.push(clause);
      seen.add(clause.toLowerCase());
    }
  }
  return clauses.join(', ');
}

function preserveCategoryNegativePrompt(basePrompt: string, categoryPrompt: string): string {
  if (!categoryPrompt) return basePrompt;

  const categoryClauses = new Set(
    categoryPrompt.split(',').map((clause) => clause.trim().toLowerCase()).filter(Boolean)
  );
  return basePrompt
    .split(',')
    .map((clause) => clause.trim())
    .filter((clause) => clause && !categoryClauses.has(clause.toLowerCase()))
    .join(', ');
}

/**
 * Determines whether voiceover should be injected into Image-to-Video prompts.
 */
export function shouldIncludeVoiceoverInVideo(
  project: Pick<Project, 'categoryId' | 'contextProfile' | 'includeVoiceoverInVideo' | 'dialogueMode'>
): boolean {
  if (project.categoryId === 'microdrama') return true;
  if (typeof project.includeVoiceoverInVideo === 'boolean') {
    return project.includeVoiceoverInVideo;
  }
  if (project.dialogueMode === 'none') {
    return false;
  }
  if (project.contextProfile?.dialogLanguage === 'none') {
    return false;
  }
  if (SILENT_BY_DEFAULT_CATEGORIES.has(project.categoryId || '')) {
    return false;
  }
  return true;
}

/**
 * ============================================================================
 * PROMPT COMPILER & EXPORT ENGINE
 * ============================================================================
 *
 * Compiles rich scene data into model-specific prompts adhering strictly to
 * vendor capability parameters without injecting hallucinated flags.
 */

export interface CompiledScenePrompts {
  sceneNumber: number;
  beatTitle: string;
  imagePrompt: string;
  videoPrompt: string;
  negativePrompt: string;
  dialogueQuote?: string;
  dialogueSpeaker?: string;
  audioInstruction?: string;
  technicalMetadata: {
    targetModel: string;
    aspectRatio?: string;
    cameraMovement?: string;
  };
}

/**
 * Compiles a single scene for a specified target model.
 */
export function compileScenePrompt(
  scene: Scene,
  targetModelId: string = 'universal-neutral',
  characters: CharacterBible[] = [],
  _worldBible?: WorldBible,
  productReferenceImages?: string[],
  visualStyleId: string = 'cinematic_realistic',
  categoryId?: string,
  referenceOptions?: {
    modelReferenceImage?: string;
    productReferenceImage?: string;
    referenceLockMode?: ReferenceLockMode;
  }
): CompiledScenePrompts {
  const model = getModelCapability(targetModelId);

  const charDetails = characters
    .map((c) => c.englishAnchor || `${c.name}: ${c.appearance}, wearing ${c.clothing}`)
    .join('; ');

  // Pull voiceStyle from the first character (primary speaker)
  const primaryVoiceStyle = characters[0]?.voiceStyle;

  const effectiveEnglishAction = scene.englishAction || scene.characterActions;

  // Base English Visual description
  const visualContext = [
    `Setting: ${scene.location.description}, ${scene.location.timeOfDay}, ${scene.location.weather}.`,
    effectiveEnglishAction ? `Subject action: ${effectiveEnglishAction}.` : '',
    charDetails ? `Characters involved (${charDetails}).` : '',
    scene.props.length > 0 ? `Key props: ${scene.props.join(', ')}.` : '',
    `Camera framing: ${scene.camera.shot}, ${scene.camera.angle} angle, ${scene.camera.framing}.`,
    `Lighting: ${scene.lighting}.`,
    scene.continuityAnchors.length > 0
      ? `Visual continuity: ${scene.continuityAnchors.join(', ')}.`
      : '',
  ]
    .filter(Boolean)
    .join(' ');

  const styleSpec = getVisualStyleById(visualStyleId);
  const styleNegative = getStyleNegativePrompt(styleSpec.id);
  const categoryNegative = getCategoryNegativePrompt(categoryId);

  // 1. Image Prompt (One still frame locked strictly to selected visualStyle)
  let compiledImagePrompt = `Cinematic still shot. ${styleSpec.promptKeywords}. ${visualContext} High-craft composition, crisp detail, style fidelity lock.`;

  // 2. Video Prompt (Action sequence, camera movement, timing)
  let compiledVideoPrompt = `Cinematic sequence. Camera movement: ${scene.camera.movement}. ${effectiveEnglishAction}. Smooth motion cadence, natural physical momentum in ${scene.location.description}.`;

  // 3. Audio & Dialogue instructions tailored to model capability
  let audioInstruction: string | undefined = undefined;
  if (scene.dialogue?.trim()) {
    const voiceNote = primaryVoiceStyle ? ` [Voice style: ${primaryVoiceStyle}]` : '';
    const speakerNote = scene.dialogueSpeaker ? ` by ${scene.dialogueSpeaker}` : '';
    if (model.dialogueLipSync === true) {
      audioInstruction = `Spoken dialogue (exact)${speakerNote}: "${scene.dialogue}"${voiceNote}`;
      compiledVideoPrompt += ` Character${scene.dialogueSpeaker ? ` ${scene.dialogueSpeaker}` : ''} speaks line: "${scene.dialogue}".`;
    } else {
      audioInstruction = `Dialogue to be dubbed in post-production${speakerNote}: "${scene.dialogue}"${voiceNote}`;
    }
  }

  // Model-specific syntax formatting (Strict vendor syntax adherence)
  if (targetModelId === 'kling-1-5' || targetModelId === 'kling-2-1' || targetModelId === 'kling-3-0') {
    // Kling format: prefers explicit camera direction prefix
    compiledVideoPrompt = `[Camera: ${scene.camera.movement}] ${compiledVideoPrompt}`;
  } else if (
    targetModelId === 'luma-dream-machine' ||
    targetModelId === 'luma-ray2-flash' ||
    targetModelId === 'luma-ray3-2'
  ) {
    // Luma format: movement speed & cinematic clarity
    compiledVideoPrompt = `${compiledVideoPrompt} Smooth tracking shot, photorealistic rendering, accurate momentum.`;
  } else if (
    targetModelId === 'google-veo-2' ||
    targetModelId === 'google-veo-3' ||
    targetModelId === 'google-veo-3-1'
  ) {
    // Veo format: high-fidelity prompt
    compiledVideoPrompt = `High-definition cinematic capture: ${compiledVideoPrompt}`;
  } else if (
    targetModelId === 'runway-gen3' ||
    targetModelId === 'runway-gen3-alpha' ||
    targetModelId === 'runway-gen4-turbo' ||
    targetModelId === 'runway-gen4-5'
  ) {
    // Runway format: continuous motion vectors and cinematic physical momentum
    compiledVideoPrompt = `${compiledVideoPrompt} Photorealistic motion, continuous dynamic vector, 4k master.`;
  } else if (targetModelId === 'seedance-2-5') {
    // ByteDance Seedance 2.5 format: multi-scene character & reference continuity
    compiledVideoPrompt = `[Subject Continuity] ${compiledVideoPrompt} Consistent character identity across cuts, smooth temporal motion, 2K master.`;
  } else if (
    targetModelId === 'minimax-hailuo' ||
    targetModelId === 'minimax-video-01-live' ||
    targetModelId === 'minimax-hailuo-2-3'
  ) {
    // MiniMax format: focus on physics realism and camera dynamics
    compiledVideoPrompt = `${compiledVideoPrompt} Photorealistic motion, natural physics momentum, cinema textures.`;
  } else if (
    targetModelId === 'openai-sora' ||
    targetModelId === 'openai-sora-turbo' ||
    targetModelId === 'openai-sora-2'
  ) {
    // Sora 2 format: detailed 3D world simulation & cinematography
    compiledVideoPrompt = `Cinematic 3D-consistent shot. ${compiledVideoPrompt} Volumetric depth interaction, accurate physical momentum, 8k render.`;
  } else if (targetModelId === 'pika-2-0' || targetModelId === 'pika-2-2') {
    // Pika format: camera motion parameter emphasis & focal lock
    compiledVideoPrompt = `${compiledVideoPrompt} -camera ${scene.camera.movement.toLowerCase()} -motion 2 -fps 24`;
  } else if (targetModelId === 'pixverse-v3' || targetModelId === 'pixverse-v4') {
    // PixVerse format: character consistency engine & 4K cinematic clarity
    compiledVideoPrompt = `${compiledVideoPrompt} High character consistency, 4K UHD, smooth cinematic frame transition.`;
  } else if (targetModelId === 'tencent-hunyuan' || targetModelId === 'hunyuan-turbo') {
    // Hunyuan format: rich descriptive text-to-video details
    compiledVideoPrompt = `Cinematic video: ${compiledVideoPrompt}. Realistic rendering, accurate temporal motion, rich texture details.`;
  } else if (targetModelId === 'wan-2-1' || targetModelId === 'wan-2-2') {
    // Wan format: Alibaba Wan 2.2 cinematic prompt structure
    compiledVideoPrompt = `Cinematic motion shot: ${compiledVideoPrompt}. High visual consistency, master cinematography, realistic physics.`;
  }

  let finalImagePrompt = scene.imagePrompt || compiledImagePrompt;
  let finalVideoPrompt = scene.videoPrompt || compiledVideoPrompt;

  // Append visual subject/product reference continuity tags for ALL 24 categories (HTTP URLs & local data URLs)
  const effectiveModelImg =
    referenceOptions?.modelReferenceImage || characters[0]?.photoReference || '';
  const effectiveProdImg = referenceOptions?.productReferenceImage || '';
  const allRefs = [
    effectiveProdImg,
    effectiveModelImg,
    ...(productReferenceImages || []),
  ].filter(Boolean);

  if (allRefs.length > 0) {
    const httpUrl = allRefs.find((u) => typeof u === 'string' && u.startsWith('http'));
    const lockMode = normalizeReferenceLockMode(referenceOptions?.referenceLockMode, categoryId);
    const lockTag =
      effectiveModelImg && lockMode === 'face_only_adaptive'
        ? '[Subject Reference: IMAGE_A / REF_CHARACTER_01 — Face Identity Locked, Era/Story Adaptive Attire]'
        : effectiveModelImg
        ? '[Subject Reference: IMAGE_A / REF_CHARACTER_01 — Full Face & Outfit Locked]'
        : '[Product/Object Reference: IMAGE_B]';

    if (httpUrl && !finalImagePrompt.includes('--cref')) {
      finalImagePrompt = `${finalImagePrompt} --cref ${httpUrl} --cw ${effectiveModelImg && lockMode === 'face_only_adaptive' ? 0 : 100}`;
    } else if (!finalImagePrompt.includes('IMAGE_A') && !finalImagePrompt.includes('IMAGE_B')) {
      finalImagePrompt = `${lockTag} ${finalImagePrompt}`;
    }
    if (!finalVideoPrompt.includes('[I2V Mode') && !finalVideoPrompt.includes('REF_CHARACTER_01')) {
      finalVideoPrompt = effectiveModelImg
        ? `[I2V Mode: First frame / Ingredient = IMAGE_A (REF_CHARACTER_01)] ${finalVideoPrompt}`
        : `[I2V Mode: First frame = product reference] ${finalVideoPrompt}`;
    }
  }

  return {
    sceneNumber: scene.sceneNumber,
    beatTitle: scene.beatTitle,
    imagePrompt: finalImagePrompt,
    videoPrompt: [finalVideoPrompt, scene.englishEquipment, motionCue(scene)].filter(Boolean).join(' '),
    negativePrompt: (() => {
      const baseNegative =
        scene.negativePrompt ||
        `blurry, oversaturated, deformed hands, extra fingers, mutated limbs, text artifacts, watermark, low quality, glitch, ${styleNegative}${categoryNegative ? `, ${categoryNegative}` : ''}`;
      const hasSpeech = Boolean(
        scene.dialogue?.trim() || scene.voiceoverLine?.trim() || scene.narration?.trim()
      );
      return mergeVisualExclusions(hasSpeech ? mergeVoiceoverNegativeClauses(baseNegative) : baseNegative,
        styleNegative, categoryNegative, visualExclusions(categoryId || "",styleSpec.id,[scene],true));
    })(),
    dialogueQuote: scene.dialogue,
    dialogueSpeaker: scene.dialogueSpeaker,
    audioInstruction,
    technicalMetadata: {
      targetModel: model.displayName,
      cameraMovement: scene.camera.movement,
    },
  };
}

/**
 * Compiles all scenes in a project.
 */
export function compileProjectPrompts(
  project: Project,
  targetModelId?: string
): CompiledScenePrompts[] {
  const modelId = targetModelId || project.targetModel || 'universal-neutral';
  const projectStyleId = project.selectedIdea?.visualStyle || project.contextProfile?.visualStyle || 'cinematic_realistic';
  return project.scenes.map((scene) =>
    compileScenePrompt(
      scene,
      modelId,
      project.characters,
      project.worldBible,
      project.productReferenceImages,
      projectStyleId,
      project.categoryId,
      {
        modelReferenceImage:
          project.modelReferenceImage ||
          project.selectedIdea?.modelReferenceImage ||
          project.characters?.[0]?.photoReference,
        productReferenceImage:
          project.productReferenceImage || project.selectedIdea?.productReferenceImage,
        referenceLockMode:
          project.referenceLockMode || project.selectedIdea?.referenceLockMode,
      }
    )
  );
}

/**
 * Generates Markdown / Plaintext Production Sheet for export.
 */
export function exportProductionSheetMarkdown(project: Project): string {
  if(project.categoryId==='microdrama') return '# Naskah Cerita\n\n'+scriptText(project)+'\n\n---\n\n# Naskah Produksi\n\n'+scriptText(project,true);
  const model = getModelCapability(project.targetModel || 'universal-neutral');
  const compiledScenes = compileProjectPrompts(project);

  const lines: string[] = [];

  lines.push(`# FIXPROM — PRODUCTION SHEET`);
  lines.push(`**Project Name:** ${project.name}`);
  lines.push(`**Created:** ${new Date(project.createdAt).toLocaleDateString('id-ID')}`);
  lines.push(`**Target Model:** ${model.displayName} (${model.provider})`);
  lines.push(`**Category:** ${project.categoryId}`);
  lines.push(`**Context Preset:** ${project.contextProfile.name} (${project.contextProfile.preset})`);
  lines.push(`**Target Market:** ${project.contextProfile.targetMarket}`);
  lines.push('');

  if (project.selectedIdea) {
    lines.push(`## 💡 SELECTED CONCEPT`);
    lines.push(`**Title:** ${project.selectedIdea.title}`);
    lines.push(`**Hook (1-3s):** ${project.selectedIdea.hook}`);
    lines.push(`**Premise:** ${project.selectedIdea.premise}`);
    lines.push(`**Synopsis:** ${project.selectedIdea.synopsis}`);
    lines.push(`**Ending / Payoff:** ${project.selectedIdea.ending}`);
    lines.push('');
  }

  if (project.characters.length > 0) {
    lines.push(`## 👤 CHARACTER BIBLE`);
    project.characters.forEach((char) => {
      lines.push(`### ${char.name} (${char.role})`);
      lines.push(`- **Penampilan:** ${char.appearance}`);
      lines.push(`- **Pakaian:** ${char.clothing}`);
      lines.push(`- **Kepribadian:** ${char.personality}`);
      if (char.voiceStyle) {
        lines.push(`- **🎙️ Karakter Suara:** ${char.voiceStyle}`);
      }
      if (char.consistencyAnchors?.length > 0) {
        lines.push(`- **Jangkar Konsistensi:** ${char.consistencyAnchors.join('; ')}`);
      }
      lines.push('');
    });
  }

  if (project.worldBible) {
    lines.push(`## 🌍 WORLD / ENVIRONMENT BIBLE`);
    lines.push(`- **Nama Setting:** ${project.worldBible.name}`);
    lines.push(`- **Tipe Lingkungan:** ${project.worldBible.environmentType}`);
    lines.push(`- **Deskripsi:** ${project.worldBible.description}`);
    lines.push(`- **Mood & Tone:** ${project.worldBible.moodAndTone}`);
    lines.push(`- **Pencahayaan & Waktu:** ${project.worldBible.timeOfDay}, ${project.worldBible.weather}`);
    lines.push('');
  }

  const hasAttachedRefs = Boolean(
    project.modelReferenceImage ||
      project.productReferenceImage ||
      project.characters?.[0]?.photoReference ||
      (project.productReferenceImages && project.productReferenceImages.length > 0)
  );
  if (hasAttachedRefs) {
    const lockMode = normalizeReferenceLockMode(project.referenceLockMode, project.categoryId);
    lines.push(`## 📸 VISUAL & PRODUCT REFERENCE (IMAGE-TO-VIDEO & MIDJOURNEY CREF)`);
    if (project.modelReferenceImage || project.characters?.[0]?.photoReference) {
      const mImg = project.modelReferenceImage || project.characters?.[0]?.photoReference || '';
      lines.push(
        `- **IMAGE_A (Model / Subjek Utama):** ${mImg.startsWith('data:') ? `[Foto Referensi Terlampir: ${project.modelReferenceName || 'model.jpg'}]` : mImg}`
      );
      lines.push(
        `- **Mode Kunci Subjek:** ${lockMode === 'face_only_adaptive' ? 'Kunci Wajah & Identitas Saja (Kostum Adaptif Era/Cerita)' : 'Kunci Wajah + Pakaian Utuh 100%'}`
      );
    }
    if (project.productReferenceImage) {
      lines.push(
        `- **IMAGE_B (Produk / Objek Referensi):** ${project.productReferenceImage.startsWith('data:') ? `[Foto Objek Terlampir: ${project.productReferenceName || 'object.jpg'}]` : project.productReferenceImage}`
      );
    }
    if (project.productReferenceImages && project.productReferenceImages.length > 0) {
      project.productReferenceImages.forEach((imgUrl, i) => {
        lines.push(`- **Referensi #${i + 1}:** ${imgUrl.startsWith('data:') ? '[Base64 Local Image Attached]' : imgUrl}`);
      });
    }
    const httpRef = (project.productReferenceImages || []).find((u) => !u.startsWith('data:'));
    lines.push(
      `- **Midjourney Parameter:** \`--cref ${httpRef || '[URL_GAMBAR_REFERENSI]'} --cw ${lockMode === 'face_only_adaptive' ? 0 : 100}\``
    );
    lines.push(`- **Google Flow / Kling / Veo Guidance:** Masukkan foto IMAGE_A sebagai Ingredient \`REF_CHARACTER_01\` / Subject Reference saat merender storyboard & video.`);
    lines.push('');
  }

  lines.push(`## 🎬 SCENE-BY-SCENE STORYBOARD & PROMPTS`);
  lines.push(`Total Scenes: ${compiledScenes.length}`);
  lines.push('');

  compiledScenes.forEach((s) => {
    lines.push(`---`);
    lines.push(`### Scene ${s.sceneNumber}: ${s.beatTitle}`);
    lines.push('');
    lines.push(`**📸 Image Prompt (Midjourney / Flux / Ideogram):**`);
    lines.push(`\`\`\``);
    lines.push(s.imagePrompt);
    lines.push(`\`\`\``);
    lines.push('');
    lines.push(`**🎥 Video Prompt — Format: ${model.displayName} (${model.provider}):**`);
    if (model.modelId !== 'universal-neutral') {
      const formatHint: Record<string, string> = {
        'kling-1-5': '→ Paste langsung ke Kling AI · Prefix [Camera: ...] sudah diformat',
        'kling-2-1': '→ Paste langsung ke Kling 2.1 Pro · Prefix [Camera: ...] & face-ref ready',
        'kling-3-0': '→ Paste langsung ke Kling 3.0 Omni · Prefix [Camera: ...] & multi-speaker lip-sync ready',
        'google-veo-2': '→ Paste ke Google Flow / Veo 2 · Optimized untuk 4K optical realism',
        'google-veo-3': '→ Paste ke Google Flow / Veo 3 · Native dialogue, sfx & 4K cinematic capture',
        'google-veo-3-1': '→ Paste ke Google Flow / Veo 3.1 · Native dialogue, sfx & 4K optical realism',
        'runway-gen3-alpha': '→ Paste ke Runway Gen-3 Alpha · Format [Camera Movement / Framing]: sudah disiapkan',
        'runway-gen4-turbo': '→ Paste ke Runway Gen-4 Turbo · Format continuous motion vectors aktif',
        'runway-gen4-5': '→ Paste ke Runway Gen-4.5 (Aleph) · Precision motion vectors & Act-One audio ready',
        'seedance-2-5': '→ Paste ke ByteDance Seedance 2.5 · Multi-scene continuity & reference stack ready',
        'luma-dream-machine': '→ Paste ke Luma Ray 2 · Camera motion paths sudah diformat',
        'luma-ray2-flash': '→ Paste ke Luma Ray 2 Flash · Fast camera tracking paths aktif',
        'luma-ray3-2': '→ Paste ke Luma Ray 3.2 · Smooth camera orbits & 4K B-roll tracking aktif',
        'minimax-hailuo': '→ Paste ke MiniMax Hailuo Video-01 · Micro-expression focus aktif',
        'minimax-video-01-live': '→ Paste ke MiniMax Video-01-Live · Subject & live expression focus aktif',
        'minimax-hailuo-2-3': '→ Paste ke MiniMax Hailuo 2.3 · Physics realism & live expression focus aktif',
        'openai-sora': '→ Format Legacy OpenAI Sora (Diarsipkan)',
        'openai-sora-turbo': '→ Format Legacy OpenAI Sora Turbo (Diarsipkan)',
        'pika-2-0': '→ Paste ke Pika 2.0 · Parameter -camera -motion -fps sudah diformat',
        'pika-2-2': '→ Paste ke Pika 2.2 · Parameter -camera -motion -fps & Pikaffects aktif',
        'pixverse-v3': '→ Paste ke PixVerse V3 Pro · Character consistency lock aktif',
        'pixverse-v4': '→ Paste ke PixVerse V4.5 Pro · 4K UHD & style-ref character lock aktif',
        'tencent-hunyuan': '→ Paste ke Tencent Hunyuan Video · Rich descriptive format aktif',
        'hunyuan-turbo': '→ Paste ke Hunyuan Video Turbo · High temporal motion consistency aktif',
        'wan-2-1': '→ Paste ke Alibaba Wan 2.1 · Master visual consistency & text-to-audio format aktif',
        'wan-2-2': '→ Paste ke Alibaba Wan 2.2 · Master visual consistency & native dialogue sync aktif',
      };
      const hint = formatHint[model.modelId];
      if (hint) lines.push(`> ℹ️ ${hint}`);
    }
    lines.push(`\`\`\``);
    lines.push(s.videoPrompt);
    lines.push(`\`\`\``);
    lines.push('');
    if (s.dialogueQuote) {
      lines.push(
        `**💬 Dialog Kanonis (Bahasa Indonesia)${s.dialogueSpeaker ? ` — ${s.dialogueSpeaker}` : ''}:** "${s.dialogueQuote}"`
      );
    }
    if (s.audioInstruction) {
      lines.push(`**🔊 Audio Direction:** ${s.audioInstruction}`);
    }
    lines.push(`**🚫 Negative Prompt:** \`${s.negativePrompt}\``);
    lines.push('');
  });

  lines.push(`---`);
  lines.push(`*Generated by Fixprom — AI Content Idea & Prompt Studio*`);

  return lines.join('\n');
}

/**
 * Exports clean structured JSON without credentials or secret keys.
 */
export function exportProjectJSON(project: Project): string {
  // Deep clone and clean
  const cleanProject = JSON.parse(JSON.stringify(project));

  // Double check that no token or secret accidentally sits on the object
  delete cleanProject.credentials;
  delete cleanProject.apiKey;

  return JSON.stringify(cleanProject, null, 2);
}

/**
 * ============================================================================
 * FLOWSTORYBOARD-PRO UNIVERSAL MASTER PROMPT GENERATOR & VALIDATOR
 * ============================================================================
 * Converts any project/story into standard 9-Panel Image Grid JSON (Code Block 1)
 * and 10-Second Image-to-Video JSON (Code Block 2).
 */

const DEFAULT_9_BEATS = [
  { beat: 'Opening Hook (0-2s)', shot_type: 'Close-Up / Wide Dynamic Hook', camera: 'Eye-level, 35mm lens' },
  { beat: 'Problem & Context', shot_type: 'Medium Shot', camera: 'Slow push in, 50mm lens' },
  { beat: 'Subject / Concept Reveal', shot_type: 'Wide Establishing Shot', camera: 'Crane down, 24mm anamorphic' },
  { beat: 'Core Feature & Interaction', shot_type: 'Macro / Detail Close-Up', camera: 'Tracking right, 85mm macro' },
  { beat: 'Escalation & Tension', shot_type: 'Medium Close-Up', camera: 'Dutch angle, 35mm lens' },
  { beat: 'Key Action & Discovery', shot_type: 'Dynamic Action Shot', camera: 'Handheld subtle tracking, 50mm' },
  { beat: 'Emotional Climax Moment', shot_type: 'Hero Close-Up', camera: 'Slow orbit around subject, 85mm f/1.4' },
  { beat: 'Payoff & Resolution', shot_type: 'Medium Wide Shot', camera: 'Smooth pull out, 35mm lens' },
  { beat: 'End Card & Call-To-Action', shot_type: 'Clean Hero Still / End-Card', camera: 'Static tripod, 50mm studio lighting' },
];

const DEFAULT_8_PLAYBOOK_BEATS = [
  { beat: 'Opener (Wide Establishing Shot)', shot_type: 'Wide Establishing Shot', camera: 'Eye-level 35mm, wide perspective', action: 'Introduce character, environment, goal, and key object', emotion: 'Excited' },
  { beat: 'Preparation (Medium Shot)', shot_type: 'Medium Shot', camera: 'Slow push in, 50mm lens', action: 'Character prepares, reveal necessary tools and setup', emotion: 'Focused' },
  { beat: 'First Action (Close-up)', shot_type: 'Close-Up', camera: 'Tactile close-up, 50mm lens', action: 'Process begins, visible progress achieved', emotion: 'Concentrated' },
  { beat: 'Transformation (Extreme Close-up)', shot_type: 'Extreme Close-Up', camera: 'Macro 85mm lens', action: 'Most visually satisfying moment, highlight transformation', emotion: 'Satisfied' },
  { beat: 'Progress (Medium Close-up)', shot_type: 'Medium Close-Up', camera: 'Over-the-shoulder, 50mm lens', action: 'Continue process, show clear improvement', emotion: 'Happy' },
  { beat: 'Creative Camera Angle (POV / Low Angle)', shot_type: 'Low Angle / Cinematic Perspective', camera: 'Engaging dynamic perspective', action: 'Unique technique reveal or dynamic angle', emotion: 'Amazed' },
  { beat: 'Final Step (Dramatic Close Shot)', shot_type: 'Close Dramatic Shot', camera: 'Dramatic shallow depth of field, 85mm f/1.4', action: 'Almost finished, build anticipation', emotion: 'Impressed' },
  { beat: 'Final Reveal (Wide Cinematic Shot)', shot_type: 'Wide Cinematic Shot', camera: 'Smooth pull-out tracking shot, 35mm lens', action: 'Show finished result, natural character reaction, strong satisfying ending', emotion: 'Accomplished' },
];

/** Narrative-first beats for storytelling, animation, and character-driven categories.
 *  Distinct from How-To playbook beats — no "tools/setup" or "tutorial" language. */
const DEFAULT_8_STORY_BEATS = [
  { beat: 'Hook & World Establishing', shot_type: 'Wide Establishing Shot', camera: 'Eye-level 35mm, wide perspective', action: 'Open with the hook moment and establish the story world', emotion: 'Curious' },
  { beat: 'Character & Situation', shot_type: 'Medium Shot', camera: 'Slow push in, 50mm lens', action: 'Introduce protagonist(s) and their starting situation', emotion: 'Anticipating' },
  { beat: 'Inciting Incident', shot_type: 'Medium Close-Up', camera: 'Reactive tracking, 50mm lens', action: 'The triggering event or small challenge begins', emotion: 'Surprised' },
  { beat: 'Rising Action', shot_type: 'Dynamic Action Shot', camera: 'Handheld tracking, 35mm lens', action: 'Escalation — character tries to solve or overcome the challenge', emotion: 'Determined' },
  { beat: 'Complication', shot_type: 'Close-Up', camera: 'Over-the-shoulder, 50mm lens', action: 'Key obstacle, funny mistake, or emotional friction arises', emotion: 'Worried' },
  { beat: 'Turning Point', shot_type: 'Low Angle / Cinematic Perspective', camera: 'Dramatic Dutch angle or POV, 35mm', action: 'Clever idea, turning point, or help arrives', emotion: 'Hopeful' },
  { beat: 'Climax', shot_type: 'Hero Close-Up', camera: 'Slow orbit, 85mm f/1.4', action: 'The decisive peak moment — emotional or action climax', emotion: 'Excited' },
  { beat: 'Resolution & Payoff', shot_type: 'Wide Cinematic Shot', camera: 'Smooth pull-out tracking shot, 35mm lens', action: 'Satisfying ending, punchline, or lesson — faithful to the idea', emotion: 'Fulfilled' },
];

export function getProjectAnchorDescription(project: Project): string {
  const hasModelPhoto = Boolean(
    project.modelReferenceImage ||
      project.selectedIdea?.modelReferenceImage ||
      project.characters?.[0]?.photoReference
  );
  const lockMode = normalizeReferenceLockMode(
    project.referenceLockMode || project.selectedIdea?.referenceLockMode,
    project.categoryId
  );
  const mediaRule = getCategoryMediaRule(project.categoryId);
  const lockPrefix = hasModelPhoto
    ? mediaRule.mediaMode === 'location_scene'
      ? '[IMAGE_A Location Lock] '
      : lockMode === 'face_only_adaptive'
      ? '[IMAGE_A Face Identity Lock — Adaptive Era/Story Attire] '
      : '[IMAGE_A Full Subject & Outfit Lock] '
    : '';

  if (project.categoryId === 'microdrama') return dramaLock(project.characters, lockPrefix);
  if (project.characters && project.characters.length > 0) {
    const primary = project.characters[0];
    if (primary.englishAnchor && primary.englishAnchor.trim()) {
      const eng = primary.englishAnchor.trim();
      return lockPrefix && !eng.includes('IMAGE_A') ? `${lockPrefix}${eng}` : eng;
    }
    const anchors = primary.consistencyAnchors?.length ? primary.consistencyAnchors.join(', ') : 'consistent canonical attire';
    const attireClause = primary.clothing
      ? lockMode === 'face_only_adaptive' && hasModelPhoto
        ? `(Era/Story Adaptive Attire: ${primary.clothing}). `
        : `Attire/coat: ${primary.clothing}. `
      : '';
    const primaryDesc = `${primary.name}: ${primary.appearance}. ${attireClause}Key features: ${anchors}.`;
    const combined =
      project.characters.length >= 2
        ? (() => {
            const secondary = project.characters[1];
            const anchors2 = secondary.consistencyAnchors?.length ? secondary.consistencyAnchors.join(', ') : 'consistent canonical look';
            return `${primaryDesc} AND ${secondary.name}: ${secondary.appearance}. ${secondary.clothing ? `Attire: ${secondary.clothing}. ` : ''}Key features: ${anchors2}.`;
          })()
        : primaryDesc;
    return lockPrefix && !combined.includes('IMAGE_A') ? `${lockPrefix}${combined}` : combined;
  }
  if (project.categoryId === 'kids-animation' && !hasModelPhoto) {
    return 'Cute Baby Elephant (soft blue-grey skin, rounded baby body, big expressive brown eyes, floppy ears with warm pink inner ears, short cute trunk) and adorable Baby Duck (soft fluffy yellow feathers, round chubby body, large expressive eyes, small orange beak and tiny orange feet). No adult human characters.';
  }
  return `${lockPrefix}Consistent protagonist matching the story premise and selected category aesthetic.`;
}

function buildProjectIngredientsReferences(
  project: Project,
  charAnchor: string,
  panelCount: number
): StoryboardIngredientRef[] {
  const panelNums = Array.from({ length: panelCount }, (_, i) => i + 1);
  const hasModelPhoto = Boolean(
    project.modelReferenceImage ||
      project.selectedIdea?.modelReferenceImage ||
      project.characters?.[0]?.photoReference
  );
  const hasCoStarPhoto = Boolean(
    project.coStarReferenceImage ||
      project.selectedIdea?.coStarReferenceImage ||
      project.characters?.[1]?.photoReference
  );
  const hasProductPhoto = Boolean(
    project.productReferenceImage || project.selectedIdea?.productReferenceImage
  );
  const mediaRule = getCategoryMediaRule(project.categoryId);

  const refs: StoryboardIngredientRef[] = [
    {
      id: 'REF_CHARACTER_01',
      ...(hasModelPhoto ? { source_image: 'IMAGE_A (Uploaded Visual Reference)' } : {}),
      description: charAnchor,
      used_in_panels: panelNums,
    },
  ];

  if (hasCoStarPhoto && mediaRule.mediaMode !== 'commercial_ad') {
    const secondary = project.characters?.[1];
    refs.push({
      id: 'REF_CHARACTER_02',
      source_image: 'IMAGE_COSTAR (Uploaded 2nd Character / Co-Star Reference)',
      description:
        secondary?.englishAnchor ||
        (secondary
          ? `[IMAGE_COSTAR Co-Star Lock] ${secondary.name}: ${secondary.appearance}. Wearing: ${secondary.clothing}.`
          : `Uploaded secondary character / co-star facial identity lock (${project.coStarReferenceName || 'IMAGE_COSTAR'})`),
      used_in_panels: panelNums,
    });
  }

  if (hasProductPhoto) {
    refs.push({
      id: mediaRule.mediaMode === 'commercial_ad' ? 'REF_PRODUCT_02' : 'REF_OBJECT_02',
      source_image: 'IMAGE_B (Uploaded Product/Object Reference)',
      description:
        mediaRule.mediaMode === 'commercial_ad'
          ? `Uploaded product packaging & brand visual lock (${project.productReferenceName || 'IMAGE_B'})`
          : `Uploaded tutorial/story object & material lock (${project.productReferenceName || 'IMAGE_B'})`,
      used_in_panels: panelNums,
    });
  }

  return refs;
}

export function generateStoryboardImageJson(project: Project): StoryboardImagePromptJSON {
  const image = compileImage(project);
  const style = project.selectedIdea?.visualStyle || project.contextProfile?.visualStyle;
  image.negative_prompt = dramaTextNegative(project.categoryId, mergeVisualExclusions(image.negative_prompt, visualExclusions(project.categoryId,style,project.scenes)));
  if (project.categoryId === 'microdrama' && project.scenes.some(s => s.beats?.length)) return dramaImage(image, project.scenes, project.characters);
  if (project.categoryId === 'microdrama') image.panels.forEach(panel => { panel.description += ' ' + DRAMA_TEXT_RULE; });
  applyAffiliateFormat(image, project.categoryId, project.selectedIdea?.affiliateFormat);
  return isCommercialCategory(project.categoryId) ? commercialImage(image) : image;
}

function compileImage(project: Project): StoryboardImagePromptJSON {
  const charAnchor = getProjectAnchorDescription(project);
  const rawStyle = project.selectedIdea?.visualStyle || project.contextProfile?.visualStyle || 'cinematic_realistic';
  const styleSpec = getVisualStyleById(rawStyle);
  const styleNegative = getStyleNegativePrompt(styleSpec.id);
  const cleanStyle = `${styleSpec.name} — ${styleSpec.promptKeywords}`;
  const isKidsAnimation = project.categoryId === 'kids-animation';
  const categoryNegative = getCategoryNegativePrompt(project.categoryId);
  const extraCategoryNegative = categoryNegative ? `, ${categoryNegative}` : '';
  const platformVal = (project as any).platform || project.selectedIdea?.platform;
  let aspectRatio = '16:9';
  if (platformVal && ['tiktok', 'instagram_reels', 'youtube_shorts'].includes(platformVal)) {
    aspectRatio = '9:16';
  } else if (platformVal && ['facebook_reels'].includes(platformVal)) {
    aspectRatio = '1:1';
  }

  const isAdOrAffiliate =
    project.categoryId === 'affiliate-marketing' ||
    project.categoryId === 'product-story';

  const isPlaybook =
    !isAdOrAffiliate &&
    (project.scenes?.length === 8 ||
      isKidsAnimation ||
      project.categoryId?.startsWith('howto-') ||
      Boolean(project.selectedIdea?.creativeFramework?.includes('AI PLAYBOOK')));

  const palette = project.worldBible?.colorPalette?.length
    ? project.worldBible.colorPalette.join(', ')
    : '#0A0A0E, #F59E0B, #27272A, #E4E4E7';

  const existingImgJson =
    typeof project.masterStoryboardImagePrompt === 'object' && project.masterStoryboardImagePrompt
      ? project.masterStoryboardImagePrompt
      : undefined;
  const lighting =
    project.scenes?.[0]?.lighting ||
    existingImgJson?.global_consistency?.lighting ||
    'Warm key light at 45 degrees, soft volumetric rim light, balanced shadows';
  const envDesc =
    project.worldBible?.englishEnvironment ||
    existingImgJson?.global_consistency?.environment ||
    project.worldBible?.description ||
    project.scenes?.[0]?.location?.description ||
    'Contemporary architectural setting with ambient atmosphere';

  const explicitGridTotal = existingImgJson?.grid_layout?.total_panels;
  const explicitRecTotal = project.selectedIdea?.recommendedPanelCount;
  const adaptiveCountCandidate =
    explicitGridTotal && [1, 2, 4, 6].includes(explicitGridTotal)
      ? explicitGridTotal
      : explicitRecTotal && [1, 2, 4, 6].includes(explicitRecTotal)
      ? explicitRecTotal
      : project.scenes && [2, 4, 6].includes(project.scenes.length)
      ? project.scenes.length
      : null;

  if (adaptiveCountCandidate) {
    const adaptiveSpec = resolveEffectivePanelSpec({
      explicitPanelCount: adaptiveCountCandidate,
      categoryId: project.categoryId,
      subcategoryId: project.selectedIdea?.subcategoryId || '',
      duration: project.selectedIdea?.estimatedDuration || '15s',
      isAdOrAffiliate,
      aspectRatio,
    });
    const includeVo = shouldIncludeVoiceoverInVideo(project);
    const adaptiveDurationSec = parseDurationSeconds(project.selectedIdea?.estimatedDuration, 15);
    const adaptiveTimelineSpec = buildPanelTimelineSpec(adaptiveDurationSec, adaptiveCountCandidate, project.categoryId);
    const projectCameraMode = project.cameraMode || project.selectedIdea?.cameraMode || 'auto';
    const defBeats = adaptiveSpec.defaultBeats || DEFAULT_8_STORY_BEATS;

    const preparedAdaptive = Array.from({ length: adaptiveCountCandidate }, (_, idx) => {
      const dBeat = defBeats[idx] || defBeats[defBeats.length - 1];
      const sceneSource = project.scenes?.[idx] || project.scenes?.[idx % (project.scenes.length || 1)];
      const existingPanel = existingImgJson?.panels?.[idx];
      const beatName = existingPanel?.beat || sceneSource?.beatTitle || dBeat.beat;
      const shotType = sceneSource?.camera?.shot || existingPanel?.shot_type || (dBeat as any).shot || (dBeat as any).shot_type || 'Medium Shot';
      const cameraInfo = sceneSource?.camera
        ? `${sceneSource.camera.angle}, ${sceneSource.camera.movement}`
        : existingPanel?.camera || `${(dBeat as any).angle || 'Eye-level'}, ${(dBeat as any).movement || 'Smooth push in'}`;
      const actionDesc =
        sceneSource?.englishAction ||
        existingPanel?.action ||
        sceneSource?.action ||
        sceneSource?.characterActions ||
        `Scene action for panel ${idx + 1}`;
      const emotion = existingPanel?.emotion || sceneSource?.emotion || (dBeat as any).emotion || 'Focused';
      const keyObj = existingPanel?.key_object || sceneSource?.keyObject || sceneSource?.props?.[0] || 'Focal Element';
      const rawVo =
        sceneSource?.voiceoverLine ||
        sceneSource?.dialogue ||
        sceneSource?.narration ||
        existingPanel?.voiceover ||
        '';
      const delivery = classifyPanelVoiceoverDelivery({
        shot: shotType,
        angle: cameraInfo,
        actionText: `${actionDesc} ${sceneSource?.action || ''} ${sceneSource?.characterActions || ''}`,
        cameraMode: projectCameraMode,
      });
      return {
        panelNum: idx + 1,
        sceneSource,
        beatName,
        shotType,
        cameraInfo,
        actionDesc,
        emotion,
        keyObj,
        rawVo,
        delivery,
      };
    });

    const allocatedAdaptiveVo = includeVo
      ? allocateVoiceoverAcrossPanels(
          preparedAdaptive.map((p) => ({ rawVo: p.rawVo, faceVisible: p.delivery.faceVisible })),
          adaptiveTimelineSpec
        )
      : { panelLines: Array(adaptiveCountCandidate).fill('') };

    const adaptivePanels: StoryboardPanelItem[] = preparedAdaptive.map((item, idx) => ({
      panel: item.panelNum,
      beat: item.beatName,
      shot_type: item.shotType,
      camera: item.cameraInfo,
      description: `[Panel ${item.panelNum}: ${item.beatName}] Render Style: ${styleSpec.promptKeywords}. ${item.shotType} (${item.cameraInfo}). Subject: ${charAnchor}. Action: ${item.actionDesc}. Key prop: ${item.keyObj}. Setting: ${envDesc}. Lighting: ${lighting}. Pure visual frame without text labels or speech bubbles.`,
      action: item.actionDesc,
      reaction: item.sceneSource?.reaction || 'Natural expressive focus',
      time_hint: `${(adaptiveTimelineSpec.panelSeconds[idx] ?? adaptiveDurationSec / adaptiveCountCandidate).toFixed(1)}s`,
      key_object: item.keyObj,
      emotion: item.emotion,
      voiceover: includeVo ? allocatedAdaptiveVo.panelLines[idx] || '' : '',
    }));

    return {
      task: adaptiveSpec.taskDescription,
      style: cleanStyle,
      aspect_ratio: aspectRatio,
      grid_layout: adaptiveSpec.gridLayout,
      global_consistency: {
        anchor_description: charAnchor,
        color_palette: palette,
        lighting,
        environment: envDesc,
      },
      on_screen_text: {
        rule: 'STRICT ZERO TEXT OUTSIDE PANELS: Pure visual frames only. Zero top header banner, zero subtitles, zero watermarks.',
        placements: [],
      },
      ingredients_references: buildProjectIngredientsReferences(project, charAnchor, adaptiveCountCandidate),
      panels: adaptivePanels,
      negative_prompt: `${adaptiveSpec.negativeGridGuardrails}, top header banner, poster title bar, text banners, camera instructions printed as text, speech bubbles, watermark, blurry, deformed fingers, extra limbs, inconsistent character, ${styleNegative}${extraCategoryNegative}`,
    };
  }

  if (!isPlaybook) {
    // 9-Panel Commercial / FlowStoryboard layout
    const hookWords = (project.selectedIdea?.hook || project.scenes?.[0]?.beatTitle || 'Discover the secret').split(/\s+/).slice(0, 5).join(' ');
    const featureWords = (project.scenes?.[4]?.beatTitle || 'Core Focus • High Retention').split(/\s+/).slice(0, 5).join(' ');
    const titleWords = (project.name || 'Fixprom Studio').split(/\s+/).slice(0, 4).join(' ');

    const panels: StoryboardPanelItem[] = [];

    for (let i = 1; i <= 9; i++) {
      const defaultBeat = DEFAULT_9_BEATS[i - 1];
      const sceneSource = project.scenes?.[i - 1] || project.scenes?.[(i - 1) % (project.scenes.length || 1)];

      const existingPanel = existingImgJson?.panels?.[i - 1];
      const beatName = existingPanel?.beat || sceneSource?.beatTitle || defaultBeat.beat;
      const shotType = sceneSource?.camera?.shot || existingPanel?.shot_type || defaultBeat.shot_type;
      const cameraInfo = sceneSource?.camera ? `${sceneSource.camera.angle}, ${sceneSource.camera.movement}` : (existingPanel?.camera || defaultBeat.camera);
      const actionDesc = sceneSource?.englishAction || existingPanel?.action || sceneSource?.characterActions || sceneSource?.summary || `Scene action for beat ${i}`;

      panels.push({
        panel: i,
        beat: beatName,
        shot_type: shotType,
        camera: cameraInfo,
        description: `[Panel ${i}: ${beatName}] Render Style: ${styleSpec.promptKeywords}. ${shotType}. ${cameraInfo}. Subject: ${charAnchor} Action: ${actionDesc}. Setting: ${envDesc}. Lighting: ${lighting}.`,
      });
    }

    return {
      task: '9-panel storyboard grid, single image',
      style: cleanStyle,
      aspect_ratio: aspectRatio,
      grid_layout: {
        total_panels: 9,
        rows: 3,
        columns: 3,
        reading_order: 'left to right, top to bottom, panels numbered 1-9',
        panel_borders: 'thin clean white gutters separating every panel',
        panel_numbers: 'small clear number badge in top-left corner of each panel',
      },
      global_consistency: {
        anchor_description: charAnchor,
        color_palette: palette,
        lighting: lighting,
        environment: envDesc,
      },
      on_screen_text: {
        rule: 'MINIMAL premium typography — maximum 3 text placements across all 9 panels.',
        placements: [
          { panel: 1, text: hookWords, style: 'tiny clean sans-serif, bottom corner' },
          { panel: 5, text: featureWords, style: 'tiny elegant label chips beside the product' },
          { panel: 9, text: `${titleWords} — Official Clip`, style: 'clean end-card typography with logo' },
        ],
      },
      ingredients_references: buildProjectIngredientsReferences(project, charAnchor, 9),
      panels,
      negative_prompt:
        `no more than 9 panels, no 12 panels, no 2x6 grid, no missing panels, no merged panels, no watermark, no text other than the specified on_screen_text placements, no blurry panels, no distorted characters, ${styleNegative}${extraCategoryNegative}`,
    };
  }

  // AI Playbook 8-Panel Infographic Storyboard layout
  const isHowToCategory =
    Boolean(project.categoryId?.startsWith('howto-')) ||
    project.categoryId === 'satisfying-restoration';
  const active8Beats = isHowToCategory ? DEFAULT_8_PLAYBOOK_BEATS : DEFAULT_8_STORY_BEATS;
  const includeVo = shouldIncludeVoiceoverInVideo(project);
  const playbookDurationSec = parseDurationSeconds(project.selectedIdea?.estimatedDuration, 15);
  const playbookTimelineSpec = buildPanelTimelineSpec(playbookDurationSec, 8, project.categoryId);
  const projectCameraMode = project.selectedIdea?.cameraMode || 'auto';
  const panels: StoryboardPanelItem[] = [];

  const prepared8 = Array.from({ length: 8 }, (_, idx) => {
    const defaultBeat = active8Beats[idx];
    const sceneSource = project.scenes?.[idx] || project.scenes?.[idx % (project.scenes.length || 1)];
    const existingPanel = existingImgJson?.panels?.[idx];
    const beatName = existingPanel?.beat || sceneSource?.beatTitle || defaultBeat.beat;
    const shotType = sceneSource?.camera?.shot || existingPanel?.shot_type || defaultBeat.shot_type;
    const cameraInfo = sceneSource?.camera ? `${sceneSource.camera.angle}, ${sceneSource.camera.movement}` : (existingPanel?.camera || defaultBeat.camera);
    const actionDesc = sceneSource?.englishAction || existingPanel?.action || sceneSource?.action || sceneSource?.characterActions || defaultBeat.action;
    const emotion = existingPanel?.emotion || sceneSource?.emotion || defaultBeat.emotion;
    const keyObj = existingPanel?.key_object || sceneSource?.keyObject || (sceneSource?.props?.[0] || 'Story Object');
    // NEVER fall back to sceneSource.summary (stage/creator notes must never enter spoken VO!)
    const rawVo =
      sceneSource?.voiceoverLine ||
      sceneSource?.dialogue ||
      sceneSource?.narration ||
      existingPanel?.voiceover ||
      '';
    const delivery = classifyPanelVoiceoverDelivery({
      shot: shotType,
      angle: cameraInfo,
      actionText: `${actionDesc} ${sceneSource?.action || ''} ${sceneSource?.characterActions || ''}`,
      cameraMode: projectCameraMode,
    });
    return {
      panelNum: idx + 1,
      sceneSource,
      beatName,
      shotType,
      cameraInfo,
      actionDesc,
      emotion,
      keyObj,
      rawVo,
      delivery,
    };
  });

  const allocatedImgVo = includeVo
    ? allocateVoiceoverAcrossPanels(
        prepared8.map((p) => ({ rawVo: p.rawVo, faceVisible: p.delivery.faceVisible })),
        playbookTimelineSpec
      )
    : { panelLines: Array(8).fill('') };

  for (let i = 1; i <= 8; i++) {
    const item = prepared8[i - 1];
    const vo = includeVo ? allocatedImgVo.panelLines[i - 1] || '' : '';

    panels.push({
      panel: i,
      beat: item.beatName,
      shot_type: item.shotType,
      camera: item.cameraInfo,
      description: `[Panel ${i}: ${item.beatName}] Render Style: ${styleSpec.promptKeywords}. ${item.shotType}. ${item.actionDesc}. Subject: ${charAnchor}. Key prop: ${item.keyObj}. Setting: ${envDesc}. Note: pure visual frame without text labels or comic outlines.`,
      action: item.actionDesc,
      reaction: item.sceneSource?.reaction || 'Natural expressive focus',
      time_hint: `${(playbookTimelineSpec.panelSeconds[i - 1] ?? 1.9).toFixed(1)}s`,
      key_object: item.keyObj,
      emotion: item.emotion,
      voiceover: vo,
    });
  }

  return {
    task: '8-panel storyboard contact sheet grid (strictly 2 columns by 4 rows), single image',
    style: cleanStyle,
    aspect_ratio: aspectRatio,
    grid_layout: {
      total_panels: 8,
      rows: 4,
      columns: 2,
      reading_order: 'left to right, top to bottom 2x4 grid ONLY: Row 1 (Panels 1 & 2), Row 2 (Panels 3 & 4), Row 3 (Panels 5 & 6), Row 4 (Panels 7 & 8). STRICTLY 8 PANELS TOTAL — NEVER 12 PANELS.',
      panel_borders: 'clean thin borders with white spacing',
      panel_numbers: 'subtle panel numbers in corner of each panel',
    },
    global_consistency: {
      anchor_description: charAnchor,
      color_palette: palette,
      lighting: lighting,
      environment: envDesc,
    },
    on_screen_text: {
      rule: 'STRICT ZERO TEXT OUTSIDE PANELS: Pure visual cinematic frames only. Absolute zero text above or around panels. Absolutely NO top header banner, NO poster title bar, NO duration badges, NO action/reaction legend icons, NO keywords bar. Top edge starts directly with Panel 1 and Panel 2.',
      placements: [],
    },
    ingredients_references: buildProjectIngredientsReferences(project, charAnchor, 8),
    panels,
    negative_prompt:
      `12 panels, 10 panels, 6 rows, 2x6 grid, 3x4 grid, top header banner, poster title bar, legend icons bar, action reaction legend, duration badge, keywords bar, text at top of image, text banners, headers, missing panels, fewer than 8 panels, dropped panels 5 6 7 8, truncated poster, cropped grid, camera instructions printed as text, technical labels on image, subtitle banners on panels, speech bubbles, gibberish labels, blurry panels, deformed fingers, extra limbs, inconsistent character, watermark, font, letters, typography, ${styleNegative}${extraCategoryNegative}`,
  };
}

/**
 * Generates a clean, compact natural text prompt optimized for AI image tools like
 * Midjourney (--ar 9:16), Flux.1, Ideogram, and DALL-E 3.
 * Fits within token limits and guarantees that all panels (2x4 grid or 3x3 grid)
 * are cleanly described without missing panels or technical text leakage.
 */
export function generateStoryboardNaturalPrompt(project: Project): string {
  const isAdOrAffiliate =
    project.categoryId === 'affiliate-marketing' || project.categoryId === 'product-story';
  const isKidsAnimation = project.categoryId === 'kids-animation';
  const isPlaybook =
    !isAdOrAffiliate &&
    (project.scenes?.length === 8 ||
      isKidsAnimation ||
      project.categoryId?.startsWith('howto-') ||
      Boolean(project.selectedIdea?.creativeFramework?.includes('AI PLAYBOOK')));

  const charAnchor = getProjectAnchorDescription(project);
  const rawStyle = project.selectedIdea?.visualStyle || project.contextProfile?.visualStyle || 'cinematic_realistic';
  const styleSpec = getVisualStyleById(rawStyle);
  const styleNegative = getStyleNegativePrompt(styleSpec.id);
  const categoryNegative = getCategoryNegativePrompt(project.categoryId);
  const cleanStyle = `${styleSpec.name} — ${styleSpec.promptKeywords}`;
  const noSuffix = [styleNegative, categoryNegative].filter(Boolean).join(', ');
  const existingImgJson =
    typeof project.masterStoryboardImagePrompt === 'object' && project.masterStoryboardImagePrompt
      ? project.masterStoryboardImagePrompt
      : undefined;
  const platformVal = project.platform || project.selectedIdea?.platform;
  const resolvedAspectRatio =
    platformVal && ['tiktok', 'instagram_reels', 'youtube_shorts'].includes(platformVal)
      ? '9:16'
      : platformVal === 'facebook_reels'
      ? '1:1'
      : platformVal === 'multi_platform'
      ? '16:9'
      : existingImgJson?.aspect_ratio || (isPlaybook ? '9:16' : '16:9');
  if (project.categoryId === 'microdrama') {
    const image = existingImgJson ? dramaImage(existingImgJson, project.scenes, project.characters) : generateStoryboardImageJson(project);
    const { columns, rows } = image.grid_layout;
    const [w,h] = image.aspect_ratio.split(':').map(Number);
    return [image.task, cleanStyle, charAnchor, DRAMA_TEXT_RULE,
      ...image.panels.map((p,i) => 'Panel ' + (i+1) + ' — ' + [p.camera,p.action].filter(Boolean).join(' ')),
      '--ar ' + (w*columns) + ':' + (h*rows)].join('\n');
  }
  const ratioOrientationLabel =
    resolvedAspectRatio === '9:16'
      ? '9:16 vertical'
      : resolvedAspectRatio === '1:1'
      ? '1:1 square'
      : '16:9 widescreen';

  if (isPlaybook) {
    const s = project.scenes || [];
    const pickPanelText = (idx: number, fallback: string) =>
      s[idx]?.englishAction ||
      existingImgJson?.panels?.[idx]?.action ||
      s[idx]?.summary ||
      s[idx]?.characterActions ||
      fallback;
    const p1 = pickPanelText(0, 'Opener introducing the situation and main prop');
    const p2 = pickPanelText(1, 'Preparation with necessary materials and tools revealed');
    const p3 = pickPanelText(2, 'First action step begins, tactile physical interaction');
    const p4 = pickPanelText(3, 'Core transformation, satisfying visual metamorphosis');
    const p5 = pickPanelText(4, 'Progress continues, step-by-step improvement');
    const p6 = pickPanelText(5, 'Creative dynamic angle or POV showing key detail');
    const p7 = pickPanelText(6, 'Final step nearing completion, anticipation builds');
    const p8 = pickPanelText(7, 'Final reveal showing finished result, satisfying payoff');

    return [
      `8-panel cinematic storyboard contact sheet, single high-resolution image, balanced 2x4 grid layout (exactly 2 columns across by 4 rows down = 8 rectangular panels).`,
      `Style: ${cleanStyle}, commercial storyboard quality, clean neutral background, thin clean borders separating panels. Aspect ratio ${ratioOrientationLabel}.`,
      `STRICT ZERO HEADER BANNER: 100% pure visual contact sheet without any top header bar, poster title banner, keywords bar, or legend icons. The top edge of the image must begin directly with Panel 1 and Panel 2. Optimized for Image-to-Video generation.`,
      `Consistent Subject: ${charAnchor} across all scenes with identical face and appearance.`,
      `Row 1: [Panel 1] ${p1} | [Panel 2] ${p2}`,
      `Row 2: [Panel 3] ${p3} | [Panel 4] ${p4}`,
      `Row 3: [Panel 5] ${p5} | [Panel 6] ${p6}`,
      `Row 4: [Panel 7] ${p7} | [Panel 8] ${p8}`,
      `STRICT COMPLETENESS: All 8 panels must be fully rendered in the 2x4 grid from top to bottom. No panels may be omitted, cropped, or cut off. Do NOT print top header banners, title bars, camera technical metadata, or speech bubbles as text banners on the image. --ar ${resolvedAspectRatio} --v 6.1 --no unrequested overlay text, top header banner, poster title, legend, watermark, panel labels${noSuffix ? `, ${noSuffix}` : ''}`
    ].join('\n\n');
  }

  // 9-panel commercial grid
  return [
    `9-panel sequential storyboard contact sheet, single image, 3x3 grid layout (3 columns across by 3 rows down, no visible numbers).`,
    `Style: ${cleanStyle}, 35mm cinematic lens, high production commercial still frame, thin white gutters separating panels. Aspect ratio ${ratioOrientationLabel}.`,
    `Consistent Protagonist/Product: ${charAnchor} consistent across all 9 panels.`,
    PRODUCT_CONTINUITY,
    project.scenes.map((scene) => scene.englishAction || scene.action || scene.beatTitle).filter(Boolean).join(' → '),
    `STRICT: exactly 9 panels visible, no missing panels, no overlay text or corner badges. --ar ${resolvedAspectRatio} --v 6.1 --no missing panels, watermark${noSuffix ? `, ${noSuffix}` : ''}`
  ].join('\n\n');
}

export function generateStoryboardVideoJson(
  project: Project,
  imageJson?: StoryboardImagePromptJSON,
  options?: { includeVoiceover?: boolean; durationOverride?: DurationRange | number }
): StoryboardVideoPromptJSON {
  const video = compileVideo(project, imageJson, options);
  const style = project.selectedIdea?.visualStyle || project.contextProfile?.visualStyle || 'cinematic_realistic';
  video.negative_prompt = dramaTextNegative(project.categoryId, mergeVisualExclusions(video.negative_prompt, getStyleNegativePrompt(style),
    visualExclusions(project.categoryId,style,project.scenes,true)));
  video.timeline = video.timeline.map((entry,i) => {
    const sc = project.scenes[i];
    const state = sc?.fightState;
    return { ...entry, action: [entry.action, sc?.englishEquipment, motionCue(sc), sc?.script?.directionEn,
      state && ('Start with ' + state.start + '. End with ' + state.end + '.')].filter(Boolean).join(' ') };
  });
  if (project.categoryId==='microdrama' && project.scenes.some(s => s.beats?.length)) {
    const saved = project.masterStoryboardVideoPrompt;
    if (saved && typeof saved === 'object' && saved.category_id === 'microdrama') {
      const { music_mood, sfx_layers } = saved.audio_design || {};
      video.audio_design.music_mood = music_mood ?? video.audio_design.music_mood;
      video.audio_design.sfx_layers = sfx_layers ?? video.audio_design.sfx_layers;
    }
    return dramaVideo(video, project.scenes, project.characters);
  }
  applyAffiliateFormat(video, project.categoryId, project.selectedIdea?.affiliateFormat);
  return isCommercialCategory(project.categoryId) ? commercialVideo(video) : video;
}

function compileVideo(
  project: Project,
  imageJson?: StoryboardImagePromptJSON,
  options?: { includeVoiceover?: boolean; durationOverride?: DurationRange | number }
): StoryboardVideoPromptJSON {
  const imgData = imageJson || generateStoryboardImageJson(project);
  const charAnchor = imgData.global_consistency.anchor_description;
  const style = imgData.style;
  const aspectRatio = imgData.aspect_ratio;
  const isAdOrAffiliate =
    project.categoryId === 'affiliate-marketing' || project.categoryId === 'product-story';
  const rawTotalPanels = Number(imgData.grid_layout?.total_panels) || (isAdOrAffiliate ? 9 : 8);
  const panelCount = normalizeSupportedPanelCount(rawTotalPanels, rawTotalPanels === 9);
  const isPlaybook = panelCount !== 9;
  const categoryNegative = getCategoryNegativePrompt(project.categoryId);
  const includeVo =
    project.categoryId === 'microdrama'
      ? true
      : typeof options?.includeVoiceover === 'boolean'
        ? options.includeVoiceover
        : shouldIncludeVoiceoverInVideo(project);
  const silentNegClause = includeVo
    ? `, ${VOICEOVER_VIDEO_NEGATIVE_CLAUSES.join(', ')}`
    : ', no voiceover, no spoken narration, no talking, no speech';

  const durationSec = parseDurationSeconds(
    options?.durationOverride ?? project.selectedIdea?.estimatedDuration,
    isPlaybook ? 15 : 10
  );
  const timelineSpec = buildPanelTimelineSpec(durationSec, panelCount, project.categoryId);
  const speechProfile = timelineSpec.commercialCopyProfile || timelineSpec.travelSpeechProfile;
  const targetEngine = project.targetModel || project.selectedIdea?.targetModel || 'universal-neutral';
  const projectDialogueMode =
    project.categoryId === 'microdrama'
      ? 'character_dialogue'
      : project.dialogueMode || project.selectedIdea?.dialogueMode || 'auto';
  const isCharacterDialogue = Boolean(includeVo && projectDialogueMode === 'character_dialogue');

  const hookWords = imgData.on_screen_text.placements[0]?.text || '';
  const endcardWords = imgData.on_screen_text.placements[2]?.text || `${project.name} — Official Clip`;

  if (isPlaybook || timelineSpec.commercialCopyProfile || timelineSpec.travelSpeechProfile) {
    const timeSlotsN = timelineSpec.slots;
    const timeline: StoryboardTimelineEntry[] = [];
    const projectCameraMode = project.cameraMode || project.selectedIdea?.cameraMode || 'auto';

    const panelInputsN = Array.from({ length: panelCount }, (_, i) => {
      const panel = imgData.panels[i] || imgData.panels[0];
      const sceneSource = project.scenes?.[i];
      // NEVER fall back to sceneSource?.summary!
      const rawVoCandidate =
        project.categoryId === 'microdrama'
          ? sceneSource?.dialogue || sceneSource?.voiceoverLine || panel?.voiceover || ''
          : panel?.voiceover ||
            sceneSource?.voiceoverLine ||
            sceneSource?.dialogue ||
            sceneSource?.narration ||
            '';
      const rawVo =
        project.categoryId === 'microdrama' &&
        rawVoCandidate &&
        !/^([^:]{1,64}):\s+/.test(rawVoCandidate) &&
        project.characters?.[0]?.name
          ? `${project.characters[0].name}: ${rawVoCandidate}`
          : rawVoCandidate;
      const delivery = classifyPanelVoiceoverDelivery({
        shot: panel?.shot_type || '',
        angle: panel?.camera || '',
        actionText: `${panel?.action || ''} ${sceneSource?.action || ''} ${sceneSource?.characterActions || ''}`,
        cameraMode: projectCameraMode,
      });
      const rawVoiceTag = sceneSource?.voiceTag || extractLeadingVoiceTag(rawVo).voiceTag || '';
      return { panel, isLast: i === panelCount - 1, rawVo, rawVoiceTag, delivery };
    });

    const allocated = includeVo
      ? allocateVoiceoverAcrossPanels(
          panelInputsN.map((p) => ({
            rawVo: p.rawVo,
            faceVisible: p.delivery.faceVisible,
            voiceTag: p.rawVoiceTag,
          })),
          timelineSpec,
          { preserveSpeakerPrefix: isCharacterDialogue, preserveFullLine: project.categoryId === 'microdrama', commercial: isCommercialCategory(project.categoryId) } as any
        )
      : { panelLines: Array(panelCount).fill(''), panelVoiceTags: Array(panelCount).fill(''), voTimelineLines: [] };

    const isScenicLoopSingle = panelCount === 1 && project.categoryId === 'scenic-aesthetic';

    for (let i = 0; i < panelCount; i++) {
      const { panel, isLast, delivery } = panelInputsN[i];
      const voSentence = includeVo ? allocated.panelLines[i] || '' : '';
      const voiceTag = includeVo ? allocated.panelVoiceTags?.[i] || '' : '';
      const deliveryPhrase = voiceTag ? voiceTagToVideoDeliveryPhrase(voiceTag) : '';
      const syncNote = voSentence && delivery.actionSyncNote ? ` ${delivery.actionSyncNote}` : '';
      const landingNote =
        isLast && includeVo
          ? ` Hold final reaction cleanly for >= ${timelineSpec.endBufferSeconds.toFixed(1)}s landing buffer so audio never cuts abruptly.`
          : '';
      const vendorShot = formatVendorTimelineShot({
        targetModel: targetEngine,
        shot: panel?.shot_type || 'Medium Shot',
        movement: panel?.camera || 'Steady cinematic track',
        baseAction: `${panel?.action || 'Key process action'}. Accurate physics and realistic tool interaction.${syncNote}${landingNote}`,
        lighting: imgData.global_consistency?.lighting || 'Natural cinematic lighting',
      });
      const dialogueParts = isCharacterDialogue
        ? splitSpeakerAttributedDialogue(voSentence)
        : null;
      const baseSpeechLabel = isCharacterDialogue
        ? dialogueParts?.speaker
          ? (delivery.faceVisible
              ? 'Dialogue [Character Lip-Sync, speaker: ' + dialogueParts.speaker + ', natural ~130 WPM]'
              : 'Dialogue [Off-screen character dialogue, speaker: ' + dialogueParts.speaker + ']')
          : 'Dialogue [unresolved speaker — do not synthesize speech]'
        : delivery.audioVoLabel;
      const speechLabel = !isCharacterDialogue && deliveryPhrase
        ? `${baseSpeechLabel} (${deliveryPhrase})`
        : baseSpeechLabel;
      const spokenLine = isCharacterDialogue
        ? (dialogueParts?.speaker && dialogueParts?.spokenText ? dialogueParts.spokenText : '')
        : voSentence;

      timeline.push({
        frame_ref: `panel ${i + 1}`,
        time: timeSlotsN[i],
        action: vendorShot.action,
        camera_move: vendorShot.cameraMove,
        motion_intensity: isScenicLoopSingle
          ? 'low'
          : i === Math.floor(panelCount / 2) || i === panelCount - 1
          ? 'high'
          : 'medium',
        transition_to_next: isScenicLoopSingle
          ? 'seamless loop bridge back to 0.0s opening frame'
          : isLast
          ? 'smooth final hold'
          : panelCount === 2
          ? 'continuous keyframe morph transition'
          : 'natural motion cut',
        audio:
          includeVo && voSentence && (!isCharacterDialogue || Boolean(spokenLine))
            ? `SFX: Tactile Foley & ambient room sound (-8 dB ducked under speech) | ${speechLabel}: "${spokenLine}"`
            : includeVo
            ? `SFX: Tactile Foley, kinetic impact & ambient environment sound — breathing pause, no spoken ${isCharacterDialogue ? 'dialogue' : 'VO'}`
            : 'SFX: Tactile Foley, kinetic impact & ambient environment sound (no spoken voiceover)',
      });
    }

    const panelSpecForVid = resolveEffectivePanelSpec({
      explicitPanelCount: panelCount,
      categoryId: project.categoryId,
      subcategoryId: project.selectedIdea?.subcategoryId || '',
      duration: durationSec,
      aspectRatio,
    });

    const continuousShotSpec =
      panelCount === 1
        ? buildContinuousShotSpec({
            categoryId: project.categoryId,
            totalSec: durationSec,
            aspectRatio,
            targetModel: targetEngine,
            scene: project.scenes?.[0] || {},
            anchor: charAnchor,
            styleLabel: style,
            includeVoiceover: includeVo,
            voLine: allocated.voTimelineLines[0]?.line || '',
          })
        : undefined;

    const keyframeInterpolationSpec =
      panelCount === 2
        ? buildKeyframeInterpolationSpec({
            categoryId: project.categoryId,
            subcategoryId: project.selectedIdea?.subcategoryId || '',
            totalSec: durationSec,
            aspectRatio,
            targetModel: targetEngine,
            scenes: project.scenes || [],
            anchor: charAnchor,
            styleLabel: style,
            voLines: includeVo ? allocated.voTimelineLines : [],
          })
        : undefined;

    const genericNegative = preserveCategoryNegativePrompt(
      `subtitles, captions, logos, watermarks, glitches, unplanned character changes, ${project.categoryId === 'ai-transformation' ? 'unmotivated resets' : 'sudden morphing'}, extra limbs, discontinuous objects${project.categoryId === 'microdrama' ? ', visible storyboard grid, visible contact sheet, multi-panel collage, simultaneous panels, split-screen, picture-in-picture, white panel gutters, grid borders, corner panel numbers, panel labels, first-frame storyboard flash' : ''}`,
      categoryNegative
    );

    return {
      category_id: project.categoryId,
      ...(project.categoryId === 'microdrama' && panelCount > 1
        ? {
            storyboard_reference_rule: 'The complete storyboard grid is a non-rendered shot-list reference only. Reconstruct one panel at a time in row-major order as consecutive edge-to-edge full-screen scenes. Never display the contact sheet, grid, multiple panels, white gutters, borders, corner numbers, labels, split-screen, picture-in-picture, or a first-frame flash of the storyboard.',
            single_frame_i2v_rule: 'Use the storyboard grid only to understand the sequential scene references. Render exactly one corresponding scene full-screen at a time; the grid itself is never visible footage.',
          }
        : {}),
      task:
        panelCount === 1
          ? `image-to-video, single continuous ${durationSec}-second ${isScenicLoopSingle ? 'seamless ambient loop' : 'single-take shot'} animated from the 1x1 master frame, optimized for ${targetEngine}`
          : panelCount === 2
          ? `image-to-video, ${durationSec}-second Start-Frame to End-Frame keyframe transition built from the 2-panel keyframe pair, optimized for ${targetEngine}`
          : `image-to-video, single continuous ${durationSec}-second video built from the ${panelCount}-panel storyboard grid, optimized for ${targetEngine}`,
      source_image: panelSpecForVid.sourceImageLabel,
      style,
      aspect_ratio: aspectRatio,
      duration_seconds: durationSec,
      model_target: targetEngine,
      dialogue_language: includeVo
        ? project.categoryId === 'microdrama'
          ? project.contextProfile?.dialogLanguage && project.contextProfile.dialogLanguage !== 'none'
            ? project.contextProfile.dialogLanguage
            : 'indonesian'
          : project.contextProfile?.dialogLanguage || 'indonesian'
        : 'none',
      dialogue_mode: includeVo ? projectDialogueMode : 'none',
      ingredients_references: (imgData.ingredients_references || []).map((r) => r.id),
      on_screen_text: {
        rule: 'STRICT ZERO TEXT OVERLAY: pure visual motion only, no on-screen text placements',
        placements: [],
      },
      timeline,
      ...(continuousShotSpec ? { continuous_shot_spec: continuousShotSpec } : {}),
      ...(keyframeInterpolationSpec ? { keyframe_interpolation_spec: keyframeInterpolationSpec } : {}),
      audio_design: {
        music_mood: 'Upbeat, expressive background score matching story pacing',
        sfx_layers:
          'Crisp Foley: footsteps, kinetic impacts, environment ambience — Dynamic mix: foreground Foley during speech pauses; duck background bed -8 dB beneath spoken VO.',
        voiceover: includeVo
          ? {
              coverage_rule: speechProfile ? speechProfile.coverage + ' ' + speechProfile.label : `Natural conversational pacing (~2.0 words/sec, max ${timelineSpec.maxSpokenPanels} spoken beats across ${durationSec}s; balanced -14 LUFS vocal loudness with -3 dBTP headroom — never 0 dBFS clipping; ambient SFX foregrounded in pauses & ducked -8 dB under speech; all VO finishes >= ${timelineSpec.endBufferSeconds.toFixed(1)}s before ${durationSec}.0s so final word never cuts off).`,
              voice_match_rule:
                project.categoryId === 'time-travel' && !isCharacterDialogue ? 'Natural Indonesian travel-vlogger voice; off-camera in POV, matched visible host only.' : isCharacterDialogue
                  ? 'Each dialogue line has separate speaker metadata. lines[].speaker identifies the character voice; lines[].line contains ONLY the spoken sentence. Never pronounce speaker names, arrows, colons, or labels. Match each character to a distinct stable voiceStyle from the Character Bible. Only the named speaker lip-syncs; visible listeners keep lips closed.'
                  : panelCount === 2
                    ? 'Off-camera voiceover added in post-editing — NO lip-sync mouth movement on the 2-Keyframe morph clip (mouths stay naturally relaxed)'
                    : 'voice matches canonical character identity with crisp, unhurried articulation (~125-135 WPM); strictly obey [On-Camera Lip-Sync] vs [Off-Camera Voiceover — NO lip-sync] per timeline slot',
              lines: isCharacterDialogue
                ? allocated.voTimelineLines.map((entry) => {
                    const parsed = splitSpeakerAttributedDialogue(entry?.line || '');
                    return parsed.speaker && parsed.spokenText
                      ? { ...entry, speaker: parsed.speaker, line: parsed.spokenText }
                      : entry;
                  })
                : allocated.voTimelineLines,
              total_word_limit: timelineSpec.playbookWordBudgetLabel,
            }
          : {
              coverage_rule: 'No voiceover — pure visual motion, music, and SFX only',
              voice_match_rule: 'none',
              lines: [],
              total_word_limit: '0 words',
            },
      },
      consistency_lock: charAnchor,
      negative_prompt: mergeVisualExclusions(genericNegative, categoryNegative, silentNegClause),
    };
  }

  // Standard 9-panel commercial / ad timeline (supports 5s, 10s, 15s, 30s, 60s, 90s, 120s dynamically)
  const timeSlots = timelineSpec.slots;

  const cameraMoves = [
    'slow push-in',
    'subtle pan left',
    'crane shot down',
    'tracking right',
    'slow push-in',
    'orbit around subject',
    'smooth push-in',
    'pull out',
    'static tripod hold',
  ];

  const isIndonesianDialog = project.contextProfile?.dialogLanguage !== 'english';
  const defaultCommercialLine1 = isIndonesianDialog
    ? 'Solusi praktis yang langsung terasa bedanya.'
    : 'Smart everyday comfort that feels effortless.';
  const defaultCommercialLine2 = isIndonesianDialog
    ? 'Cek sekarang sebelum kehabisan.'
    : 'Experience the difference today.';

  const adWordCap = Math.max(4, Math.floor(timelineSpec.commercialMaxWords / 2));
  const rawCommercialLine1 =
    project.scenes?.[1]?.voiceoverLine || project.scenes?.[1]?.dialogue || defaultCommercialLine1;
  const rawCommercialLine2 =
    project.scenes?.[6]?.voiceoverLine || project.scenes?.[6]?.dialogue || defaultCommercialLine2;
  const voLine1 = includeVo ? sanitizeVoiceoverLine(rawCommercialLine1, adWordCap, { commercial: isAdOrAffiliate }) : '';
  const voLine2 = includeVo ? sanitizeVoiceoverLine(rawCommercialLine2, adWordCap, { commercial: isAdOrAffiliate }) : '';
  const voTag1 = includeVo
    ? normalizeSceneVoiceTag(project.scenes?.[1]?.voiceTag || extractLeadingVoiceTag(rawCommercialLine1).voiceTag, {
        hasSpeech: Boolean(voLine1),
      })
    : '';
  const voTag2 = includeVo
    ? normalizeSceneVoiceTag(project.scenes?.[6]?.voiceTag || extractLeadingVoiceTag(rawCommercialLine2).voiceTag, {
        hasSpeech: Boolean(voLine2),
      })
    : '';

  const timeline: StoryboardTimelineEntry[] = [];
  const projectCameraMode = project.cameraMode || project.selectedIdea?.cameraMode || 'auto';

  for (let i = 0; i < 9; i++) {
    const sceneSource = project.scenes?.[i] || project.scenes?.[i % (project.scenes.length || 1)];
    const act = sceneSource?.characterActions || `Subject initiates beat ${i + 1} narrative motion`;
    const move = sceneSource?.camera?.movement || cameraMoves[i];
    const shot = sceneSource?.camera?.shot || imgData.panels?.[i]?.shot_type || 'Medium Shot';
    const isLast = i === 8;
    const baseSfx =
      i === 0 ? 'Ambient cinematic riser' : isLast ? 'Warm sub-bass outro' : 'Crisp environmental Foley';
    const slotVo = i === 1 ? voLine1 : i === 6 ? voLine2 : '';
    const slotVoiceTag = i === 1 ? voTag1 : i === 6 ? voTag2 : '';
    const delivery = classifyPanelVoiceoverDelivery({
      shot,
      angle: sceneSource?.camera?.angle || '',
      actionText: act,
      cameraMode: projectCameraMode,
    });
    const slotDeliveryPhrase = slotVoiceTag ? voiceTagToVideoDeliveryPhrase(slotVoiceTag) : '';
    const slotSpeechLabel = slotDeliveryPhrase
      ? `${delivery.audioVoLabel} (${slotDeliveryPhrase})`
      : delivery.audioVoLabel;

    const vendorShot9 = formatVendorTimelineShot({
      targetModel: targetEngine,
      shot,
      movement: move,
      baseAction: `${act}. Consistent appearance maintained throughout motion vector.${isLast && includeVo ? ` Hold clean CTA end-card for >= ${timelineSpec.endBufferSeconds.toFixed(1)}s landing buffer.` : ''}`,
      lighting: imgData.global_consistency?.lighting || 'Commercial studio lighting',
    });

    timeline.push({
      frame_ref: `panel ${i + 1}`,
      time: timeSlots[i],
      action: vendorShot9.action,
      camera_move: vendorShot9.cameraMove,
      motion_intensity: i === 6 ? 'high' : i === 0 || i === 8 ? 'low' : 'medium',
      transition_to_next: isLast ? 'smooth fade-out' : 'hard cut',
      audio:
        includeVo && slotVo
          ? `SFX: ${baseSfx} (-8 dB ducked under speech) | ${slotSpeechLabel}: "${slotVo}"`
          : includeVo
          ? `SFX: ${baseSfx} — breathing pause, no spoken VO`
          : `SFX: ${baseSfx} (no spoken voiceover)`,
    });
  }

  return {
    category_id: project.categoryId,
    task: `image-to-video, single continuous ${durationSec}-second video built from the 9-panel storyboard grid, panels become sequential scenes`,
    source_image: 'the generated 9-panel storyboard grid',
    style,
    aspect_ratio: aspectRatio,
    duration_seconds: durationSec,
    model_target: targetEngine,
    dialogue_language: includeVo ? (project.contextProfile?.dialogLanguage || 'indonesian') : 'none',
    dialogue_mode: includeVo ? projectDialogueMode : 'none',
    ingredients_references: (imgData.ingredients_references || []).map((r) => r.id),
    on_screen_text: {
      rule: "same minimal placements as the image JSON; each text animates in only during its panel's time slot with a soft fade/slide, then disappears",
      placements: [
        ...(hookWords ? [{ appears_at: timelineSpec.hookWindow, text: hookWords, animation: 'soft fade-in, hold, fade-out' }] : []),
        { appears_at: timelineSpec.endWindow, text: endcardWords, animation: 'clean end-card reveal' },
      ],
    },
    timeline,
    audio_design: {
      music_mood: 'Cinematic tension building to an impactful, memorable climax',
      sfx_layers:
        'Subtle atmospheric ambience, footsteps on concrete, gentle wind and riser swells — Dynamic mix: foreground Foley during speech pauses; duck background bed -8 dB beneath spoken VO.',
      voiceover: includeVo
        ? {
            coverage_rule: `LIGHT background narration (~50% runtime coverage, about ${Math.round(durationSec * 0.5)} seconds of speech out of ${durationSec}s; balanced -14 LUFS vocal loudness with -3 dBTP headroom — never 0 dBFS clipping; -8 dB SFX ducking; >= ${timelineSpec.endBufferSeconds.toFixed(1)}s landing buffer before end).`,
            voice_match_rule:
              'voice MUST match the on-screen character from ingredients with crisp ~130 WPM articulation; strictly obey [On-Camera Lip-Sync] vs [Off-Camera Voiceover — NO lip-sync] on macro product shots',
            lines: [
              ...(voLine1
                ? [
                    {
                      time: timelineSpec.commercialVoWindows[0],
                      line: voLine1,
                      ...(voTag1 ? { voice_tag: voTag1 } : {}),
                    },
                  ]
                : []),
              ...(voLine2
                ? [
                    {
                      time: timelineSpec.commercialVoWindows[1],
                      line: voLine2,
                      ...(voTag2 ? { voice_tag: voTag2 } : {}),
                    },
                  ]
                : []),
            ],
            total_word_limit: `maximum ${timelineSpec.commercialMaxWords} spoken words across the whole video`,
          }
        : {
            coverage_rule: 'No voiceover — pure visual motion, music, and SFX only',
            voice_match_rule: 'none',
            lines: [],
            total_word_limit: '0 words',
          },
      dialogue_for_cinematic: includeVo && project.scenes?.[0]?.dialogue ? `Dialogue excerpts in ${sanitizeVoiceoverLine(project.scenes[0].dialogue, 10)}` : undefined,
    },
    consistency_lock: charAnchor,
    negative_prompt:
      `no morphing product shape, no style drift, no new panels appearing, no extra limbs, no watermark, no text artifacts beyond specified on_screen_text, no camera shake unless requested, no voiceover covering the full duration${categoryNegative ? `, ${categoryNegative}` : ''}${silentNegClause}`,
  };
}

/**
 * Applies an explicit "include vs empty voiceover" toggle to an existing StoryboardVideoPromptJSON
 * without discarding AI-generated camera moves, visual actions, or SFX descriptions.
 */
export function applyVoiceoverModeToVideoJson(
  videoJson: StoryboardVideoPromptJSON,
  project: Project,
  includeVoiceover: boolean
): StoryboardVideoPromptJSON {
  const activePanelTotal = normalizeSupportedPanelCount(
    videoJson.timeline?.length || project.scenes?.length || 8,
    (videoJson.timeline?.length || 0) === 9
  );
  const isPlaybook = activePanelTotal !== 9;
  const silentTokens = ['no voiceover', 'no spoken narration', 'no talking', 'no speech'];
  const voQualityNegTokens = VOICEOVER_VIDEO_NEGATIVE_CLAUSES.map((clause) =>
    clause.toLowerCase()
  );

  const baseNegative = String(videoJson.negative_prompt || '')
    .split(',')
    .map((s) => s.trim())
    .filter(
      (s) =>
        s &&
        !silentTokens.includes(s.toLowerCase()) &&
        !voQualityNegTokens.includes(s.toLowerCase())
    );

  if (project.categoryId === 'microdrama' && project.scenes.some(s => s.beats?.length)) return dramaVideo(videoJson, project.scenes, project.characters);
  if (project.categoryId === 'microdrama') includeVoiceover = true;

  if (!includeVoiceover) {
    const cleanedTimeline = (videoJson.timeline || []).map((t) => ({
      ...t,
      audio:
        String(t.audio || '')
          .replace(/\s*\(-8 dB ducked under speech\)/gi, '')
          .replace(/\s*—\s*breathing pause, no spoken VO/gi, '')
          .replace(/\|\s*(?:VO|Dialogue)(?:\s*\[[^\]]*\])?(?:\s*\([^)]*\))?\s*:.*$/i, '')
          .replace(/VO(?:\s*\[[^\]]*\])?\s*:\s*["']?[^|]*["']?/i, '')
          .trim() || 'SFX: Tactile Foley & ambient environment sound (no spoken voiceover)',
    }));
    return {
      ...videoJson,
      category_id: project.categoryId,
      on_screen_text: isPlaybook
        ? {
            rule: 'STRICT ZERO TEXT OVERLAY: pure visual motion only, no on-screen text placements',
            placements: [],
          }
        : videoJson.on_screen_text,
      timeline: cleanedTimeline,
      audio_design: {
        ...videoJson.audio_design,
        voiceover: {
          coverage_rule: 'No voiceover — pure visual motion, music, and SFX only',
          voice_match_rule: 'none',
          lines: [],
          total_word_limit: '0 words',
        },
        dialogue_for_cinematic: undefined,
      },
      negative_prompt: [...baseNegative, ...silentTokens].join(', '),
    };
  }

  // Re-enable VO using sanitized scene dialogue/voiceoverLine/narration (NEVER scene.summary!) scaled to active duration
  const durationSec = parseDurationSeconds(
    videoJson.duration_seconds ?? project.selectedIdea?.estimatedDuration,
    isPlaybook ? 15 : 10
  );
  const spec = buildPanelTimelineSpec(durationSec, activePanelTotal, project.categoryId);
  const speechProfile = spec.commercialCopyProfile || spec.travelSpeechProfile;
  const projectCameraMode = project.cameraMode || project.selectedIdea?.cameraMode || 'auto';

  if (isPlaybook || spec.commercialCopyProfile || spec.travelSpeechProfile) {
    const isCharacterDialogueMode =
      project.categoryId === 'microdrama' || videoJson.dialogue_mode === 'character_dialogue';
    const existingSlotMap = new Map<string, string>();
    const existingTagMap = new Map<string, string>();
    (videoJson.audio_design?.voiceover?.lines || []).forEach((ln) => {
      if (ln?.time && ln?.line) {
        existingSlotMap.set(
          ln.time,
          isCharacterDialogueMode && ln.speaker ? String(ln.speaker) + ': ' + ln.line : ln.line
        );
      }
      if (ln?.time && ln?.voice_tag) existingTagMap.set(ln.time, ln.voice_tag);
    });

    const timelineItems = videoJson.timeline || [];
    const candidates = timelineItems.map((t, idx) => {
      const scene = project.scenes?.[idx];
      const currentSceneLine =
        isCharacterDialogueMode
          ? scene?.dialogue || scene?.voiceoverLine || ''
          : scene?.voiceoverLine || scene?.dialogue || scene?.narration || '';
      const rawLineCandidate =
        project.categoryId === 'microdrama' || ((spec.commercialCopyProfile || spec.travelSpeechProfile) && existingSlotMap.size <= 2)
          ? currentSceneLine || existingSlotMap.get(t.time) || ''
          : existingSlotMap.get(t.time) || currentSceneLine;
      const rawLine =
        project.categoryId === 'microdrama' &&
        rawLineCandidate &&
        !/^([^:]{1,64}):\s+/.test(rawLineCandidate) &&
        (scene?.dialogueSpeaker || project.characters?.[0]?.name)
          ? `${scene?.dialogueSpeaker || project.characters[0].name}: ${rawLineCandidate}`
          : rawLineCandidate;
      const rawVoiceTag =
        existingTagMap.get(t.time) ||
        scene?.voiceTag ||
        extractLeadingVoiceTag(rawLine).voiceTag ||
        '';
      const delivery = classifyPanelVoiceoverDelivery({
        shot: t.camera_move || scene?.camera?.shot || '',
        angle: scene?.camera?.angle || '',
        actionText: `${t.action || ''} ${scene?.action || ''} ${scene?.characterActions || ''}`,
        cameraMode: projectCameraMode,
      });
      return { rawVo: rawLine, rawVoiceTag, delivery };
    });

    const allocated = allocateVoiceoverAcrossPanels(
      candidates.map((c) => ({
        rawVo: c.rawVo,
        faceVisible: c.delivery.faceVisible,
        voiceTag: c.rawVoiceTag,
      })),
      spec,
      { preserveSpeakerPrefix: isCharacterDialogueMode, preserveFullLine: project.categoryId === 'microdrama', commercial: isCommercialCategory(project.categoryId) } as any
    );

    const updatedPlaybookTimeline = timelineItems.map((t, idx) => {
      const cleanSfx = String(t.audio || 'SFX: Tactile Foley & ambient sound')
        .replace(/\s*\(-8 dB ducked under speech\)/gi, '')
        .replace(/\s*—\s*breathing pause, no spoken (?:VO|dialogue)/gi, '')
        .replace(/\|\s*(?:VO|Dialogue)(?:\s*\[[^\]]*\])?(?:\s*\([^)]*\))?\s*:.*$/i, '')
        .replace(/\(no spoken voiceover\)/gi, '')
        .trim();
      const voLine = allocated.panelLines[idx];
      const voiceTag = allocated.panelVoiceTags?.[idx] || '';
      const deliveryPhrase = voiceTag ? voiceTagToVideoDeliveryPhrase(voiceTag) : '';
      const delivery = candidates[idx].delivery;
      const dialogueParts = isCharacterDialogueMode
        ? splitSpeakerAttributedDialogue(voLine || '')
        : null;
      const speechLabel = isCharacterDialogueMode
        ? dialogueParts?.speaker
          ? (delivery.faceVisible
              ? 'Dialogue [Character Lip-Sync, speaker: ' + dialogueParts.speaker + ']'
              : 'Dialogue [Off-screen character dialogue, speaker: ' + dialogueParts.speaker + ']')
          : 'Dialogue [unresolved speaker — do not synthesize speech]'
        : deliveryPhrase
          ? `${delivery.audioVoLabel} (${deliveryPhrase})`
          : delivery.audioVoLabel;
      const spokenLine = isCharacterDialogueMode
        ? (dialogueParts?.speaker && dialogueParts?.spokenText ? dialogueParts.spokenText : '')
        : voLine;
      return {
        ...t,
        audio: voLine && (!isCharacterDialogueMode || Boolean(spokenLine))
          ? `${cleanSfx} (-8 dB ducked under speech) | ${speechLabel}: "${spokenLine}"`
          : `${cleanSfx} — breathing pause, no spoken ${isCharacterDialogueMode ? 'dialogue' : 'VO'}`,
      };
    });

    return {
      ...videoJson,
      category_id: project.categoryId,
      ...(isCharacterDialogueMode
        ? {
            dialogue_mode: 'character_dialogue' as const,
            dialogue_language:
              project.contextProfile?.dialogLanguage && project.contextProfile.dialogLanguage !== 'none'
                ? project.contextProfile.dialogLanguage
                : 'indonesian',
          }
        : {}),
      on_screen_text: {
        rule: 'STRICT ZERO TEXT OVERLAY: pure visual motion only, no on-screen text placements',
        placements: [],
      },
      timeline: updatedPlaybookTimeline,
      audio_design: {
        ...videoJson.audio_design,
        voiceover: {
          coverage_rule: speechProfile ? speechProfile.coverage + ' ' + speechProfile.label : `Natural conversational pacing (~2.0 words/sec, max ${spec.maxSpokenPanels} spoken beats across ${durationSec}s; balanced -14 LUFS vocal loudness with -3 dBTP headroom — never 0 dBFS clipping; ambient SFX foregrounded in pauses & ducked -8 dB under speech; all VO finishes >= ${spec.endBufferSeconds.toFixed(1)}s before ${durationSec}.0s so final word never cuts off).`,
          voice_match_rule:
            (project.categoryId === 'time-travel' && !isCharacterDialogueMode ? 'Natural Indonesian travel-vlogger voice; off-camera in POV, matched visible host only.' : 'voice matches canonical character identity with crisp, unhurried articulation (~125-135 WPM); strictly obey the active speaker and silent listener on each panel.') +
            (isCharacterDialogueMode
              ? ' Speaker metadata rule: lines[].speaker identifies the character voice; lines[].line contains ONLY spoken words. Never read names, colons, arrows, or labels aloud. Each character has a distinct stable voiceStyle.'
              : ''),
          lines: isCharacterDialogueMode
            ? allocated.voTimelineLines.map((entry) => {
                const parsed = splitSpeakerAttributedDialogue(entry?.line || '');
                return parsed.speaker && parsed.spokenText
                  ? { ...entry, speaker: parsed.speaker, line: parsed.spokenText }
                  : entry;
              })
            : allocated.voTimelineLines,
          total_word_limit: spec.playbookWordBudgetLabel,
        },
      },
      negative_prompt: mergeVoiceoverNegativeClauses(baseNegative.join(', ')),
    };
  }

  const rebuiltLines: Array<{ time: string; line: string; voice_tag?: string }> = [];
  const adWordCap = Math.max(4, Math.floor(spec.commercialMaxWords / 2));
  const updatedTimeline = (videoJson.timeline || []).map((t, idx) => {
    const scene = project.scenes?.[idx];
    const existingLineObj = videoJson.audio_design?.voiceover?.lines?.[idx];
    const existingLine = existingLineObj?.line;
    const rawLine =
      existingLine ||
      scene?.voiceoverLine ||
      scene?.dialogue ||
      scene?.narration ||
      '';
    const cleanLine = sanitizeVoiceoverLine(rawLine, adWordCap);
    const voiceTag = normalizeSceneVoiceTag(
      existingLineObj?.voice_tag || scene?.voiceTag || extractLeadingVoiceTag(rawLine).voiceTag,
      { hasSpeech: Boolean(cleanLine) }
    );
    if (cleanLine) {
      rebuiltLines.push({
        time: t.time,
        line: cleanLine,
        ...(voiceTag ? { voice_tag: voiceTag } : {}),
      });
    }
    const cleanSfx = String(t.audio || 'SFX: Tactile Foley & ambient sound')
      .replace(/\s*\(-8 dB ducked under speech\)/gi, '')
      .replace(/\|\s*(?:VO|Dialogue)(?:\s*\[[^\]]*\])?(?:\s*\([^)]*\))?\s*:.*$/i, '')
      .replace(/\(no spoken voiceover\)/gi, '')
      .trim();
    const shouldAttachVoOnPanel = idx === 1 || idx === 6;
    const commDeliveryPhrase = voiceTag ? voiceTagToVideoDeliveryPhrase(voiceTag) : '';
    return {
      ...t,
      audio:
        shouldAttachVoOnPanel && cleanLine
          ? `${cleanSfx} (-8 dB ducked under speech) | VO [On-Camera Lip-Sync, natural ~130 WPM${commDeliveryPhrase ? `, ${commDeliveryPhrase}` : ''}]: "${cleanLine}"`
          : cleanSfx,
    };
  });

  const commercialLines =
    rebuiltLines.length >= 2
      ? [
          {
            time: spec.commercialVoWindows[0],
            line: rebuiltLines[1]?.line || rebuiltLines[0].line,
            ...((rebuiltLines[1]?.voice_tag || rebuiltLines[0]?.voice_tag)
              ? { voice_tag: rebuiltLines[1]?.voice_tag || rebuiltLines[0]?.voice_tag }
              : {}),
          },
          (() => {
            const secondItem =
              rebuiltLines[Math.min(6, rebuiltLines.length - 1)] ||
              rebuiltLines[rebuiltLines.length - 1];
            return {
              time: spec.commercialVoWindows[1],
              line: secondItem.line,
              ...(secondItem.voice_tag ? { voice_tag: secondItem.voice_tag } : {}),
            };
          })(),
        ]
      : rebuiltLines.slice(0, 2);

  return {
    ...videoJson,
    timeline: updatedTimeline,
    audio_design: {
      ...videoJson.audio_design,
      voiceover: {
        coverage_rule: `LIGHT background narration (~50% runtime coverage across ${durationSec}s; -14 LUFS vocal mix, -8 dB SFX ducking, >= ${spec.endBufferSeconds.toFixed(1)}s landing buffer before end).`,
        voice_match_rule: 'voice matches the canonical character identity throughout',
        lines: commercialLines,
        total_word_limit: `maximum ${spec.commercialMaxWords} spoken words across the ${durationSec}s video`,
      },
    },
    negative_prompt: mergeVoiceoverNegativeClauses(baseNegative.join(', ')),
  };
}

export function validateStoryboardPackage(
  imageJson: StoryboardImagePromptJSON,
  videoJson: StoryboardVideoPromptJSON,
  scenes?: Scene[],
  characters?: CharacterBible[]
): StoryboardValidationReport {
  const totalPanels = normalizeSupportedPanelCount(
    imageJson.grid_layout?.total_panels || videoJson.timeline?.length || 8,
    imageJson.grid_layout?.total_panels === 9
  );
  const isPlaybook = totalPanels !== 9;

  // 1. Timing: check if duration_seconds (5..180s) matches the closing timestamp of the last timeline slot
  const durSec = Number(videoJson.duration_seconds) || 0;
  const lastSlot = videoJson.timeline?.[videoJson.timeline.length - 1]?.time || '';
  const timingTotal10s =
    durSec >= 5 &&
    durSec <= 180 &&
    lastSlot.endsWith(`-${durSec.toFixed(1)}s`);

  // 2. Anchor consistency: exact match between imageJson.global_consistency and videoJson.consistency_lock
  const anchorConsistent =
    Boolean(imageJson.global_consistency?.anchor_description) &&
    imageJson.global_consistency.anchor_description === videoJson.consistency_lock;

  // 3. Ingredient refs match
  const imgRef = imageJson.ingredients_references?.[0]?.id || '';
  const vidRef = videoJson.ingredients_references?.[0] || '';
  const ingredientRefsMatch = Boolean(imgRef) && imgRef === vidRef;

  // 4. Style & aspect ratio identical
  const styleAspectIdentical =
    imageJson.style === videoJson.style && imageJson.aspect_ratio === videoJson.aspect_ratio;

  // 5. On-screen text <= 3 placements
  const onScreenTextRuleCompliant =
    (imageJson.on_screen_text?.placements?.length || 0) <= 3;

  // 6. Voiceover rule compliance: realistic human speech word budget, zero stage-direction leak, and anti-cutoff tail buffer
  const spec = buildPanelTimelineSpec(durSec || 15, totalPanels, String(videoJson.category_id || ''));
  const voLines = videoJson.audio_design?.voiceover?.lines || [];
  const voWords = voLines
    .map((l) => stripSpeakerPrefix(l.line))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  const maxAllowedWords = isPlaybook || spec.travelSpeechProfile || spec.commercialCopyProfile ? spec.maxTotalVoWords : spec.commercialMaxWords;
  const hasStageDirectionLeak = voLines.some((l) => isStageDirectionNotDialogue(stripSpeakerPrefix(l.line)));
  const hasLateCutoffRisk =
    isPlaybook && totalPanels > 1 && spec.finalPanelWordLimit === 0 && voLines.some((l) => l.time === spec.endWindow);
  const voiceoverRuleCompliant =
    voWords <= maxAllowedWords && !hasStageDirectionLeak && !hasLateCutoffRisk;

  const report = videoJson.category_id === 'microdrama' && videoJson.timeline?.[0]?.shots
    ? validateDrama(videoJson, scenes, characters) : null;
  return {
    timingTotal10s: report?.timelineValid ?? timingTotal10s,
    ...(report && {
      microdramaValidation: report,
      microdramaDialogueRuleCompliant: report.dialogueValid,
      microdramaDialogueSpeakers: report.speakers,
      microdramaDialogueTurns: report.turns,
      microdramaQualityRuleCompliant: !report.issues.length,
    }),
    anchorConsistent,
    ingredientRefsMatch,
    styleAspectIdentical,
    onScreenTextRuleCompliant,
    voiceoverRuleCompliant: report ? !report.issues.length : voiceoverRuleCompliant,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Pure helper to immediately apply a new VisualStyle across a project's scenes,
 * master image grid JSON, master video JSON, and validation report (0-credit instant update).
 */
export function applyVisualStyleToProject(
  project: Project,
  newVisualStyle: VisualStyle,
  targetModelId?: string
): Partial<Project> {
  const modelId = targetModelId || project.targetModel || 'universal-neutral';
  const updatedContextProfile = project.contextProfile
    ? { ...project.contextProfile, visualStyle: newVisualStyle }
    : undefined;
  const updatedSelectedIdea = project.selectedIdea
    ? { ...project.selectedIdea, visualStyle: newVisualStyle }
    : undefined;

  const tempProject: Project = {
    ...project,
    ...(updatedContextProfile ? { contextProfile: updatedContextProfile } : {}),
    ...(updatedSelectedIdea ? { selectedIdea: updatedSelectedIdea } : {}),
  };

  const compiledScenes = compileProjectPrompts(tempProject, modelId);
  const updatedScenes: Scene[] = project.scenes.map((scene, idx) => {
    const compiled = compiledScenes[idx];
    if (!compiled) return scene;
    return {
      ...scene,
      imagePrompt: compiled.imagePrompt,
      videoPrompt: compiled.videoPrompt,
      negativePrompt: compiled.negativePrompt,
    };
  });

  const projectWithUpdatedScenes: Project = {
    ...tempProject,
    scenes: updatedScenes,
  };

  const includeVo = shouldIncludeVoiceoverInVideo(projectWithUpdatedScenes);
  const nextImageJson = generateStoryboardImageJson(projectWithUpdatedScenes);
  const nextVideoJson = generateStoryboardVideoJson(projectWithUpdatedScenes, nextImageJson, {
    includeVoiceover: includeVo,
  });
  const nextValidationReport = validateStoryboardPackage(nextImageJson, nextVideoJson, updatedScenes, project.characters);

  return {
    ...(updatedContextProfile ? { contextProfile: updatedContextProfile } : {}),
    ...(updatedSelectedIdea ? { selectedIdea: updatedSelectedIdea } : {}),
    scenes: updatedScenes,
    masterStoryboardImagePrompt: nextImageJson,
    masterStoryboardVideoPrompt: nextVideoJson,
    storyboardValidationReport: nextValidationReport,
  };
}

/**
 * Pure helper to immediately apply a new video DurationRange across a project's
 * selectedIdea, CODE BLOCK 2 (masterStoryboardVideoPrompt), planSummary, and validationReport (0-credit instant update).
 */
export function applyDurationToProject(
  project: Project,
  newDuration: DurationRange
): Partial<Project> {
  const totalSec = parseDurationSeconds(newDuration, 15);
  const updatedSelectedIdea = project.selectedIdea
    ? { ...project.selectedIdea, estimatedDuration: newDuration }
    : undefined;

  const rawImageJson: StoryboardImagePromptJSON =
    typeof project.masterStoryboardImagePrompt === 'object' &&
    project.masterStoryboardImagePrompt &&
    Array.isArray(project.masterStoryboardImagePrompt.panels)
      ? project.masterStoryboardImagePrompt
      : generateStoryboardImageJson({
          ...project,
          ...(updatedSelectedIdea ? { selectedIdea: updatedSelectedIdea } : {}),
        });

  const panelCount = normalizeSupportedPanelCount(
    rawImageJson.grid_layout?.total_panels || project.scenes?.length || 8,
    rawImageJson.grid_layout?.total_panels === 9
  );
  if (project.categoryId === 'microdrama' && project.scenes.some(scene => scene.beats?.length)) {
    const image = dramaImage(rawImageJson, project.scenes, project.characters);
    const video = generateStoryboardVideoJson(project, image, { durationOverride:totalSec });
    return {
      ...(updatedSelectedIdea ? { selectedIdea:updatedSelectedIdea } : {}),
      masterStoryboardImagePrompt:image, masterStoryboardVideoPrompt:video,
      storyboardValidationReport:validateStoryboardPackage(image, video, project.scenes, project.characters),
      storyboardPlanSummary:synchronizePlanSummaryDuration(project.storyboardPlanSummary, totalSec),
    };
  }
  const spec = buildPanelTimelineSpec(totalSec, panelCount, project.categoryId);
  const nextImageJson: StoryboardImagePromptJSON =
    panelCount !== 9
      ? {
          ...rawImageJson,
          panels: rawImageJson.panels.map((p: StoryboardPanelItem, idx: number) => ({
            ...p,
            time_hint: `${(spec.panelSeconds[idx] ?? totalSec / panelCount).toFixed(1)}s`,
          })),
        }
      : rawImageJson;
  const baseVideoJson: StoryboardVideoPromptJSON =
    typeof project.masterStoryboardVideoPrompt === 'object' &&
    project.masterStoryboardVideoPrompt &&
    Array.isArray(project.masterStoryboardVideoPrompt.timeline)
      ? project.masterStoryboardVideoPrompt
      : generateStoryboardVideoJson(
          {
            ...project,
            ...(updatedSelectedIdea ? { selectedIdea: updatedSelectedIdea } : {}),
          },
          nextImageJson
        );

  const syncedVideoJson = synchronizeVideoJsonDuration(baseVideoJson, totalSec, panelCount);
  const syncedSummary = synchronizePlanSummaryDuration(project.storyboardPlanSummary, totalSec);
  const nextValidationReport = validateStoryboardPackage(nextImageJson, syncedVideoJson);

  return {
    ...(updatedSelectedIdea ? { selectedIdea: updatedSelectedIdea } : {}),
    masterStoryboardImagePrompt: nextImageJson,
    masterStoryboardVideoPrompt: syncedVideoJson,
    ...(syncedSummary ? { storyboardPlanSummary: syncedSummary } : {}),
    storyboardValidationReport: nextValidationReport,
  };
}

/**
 * Pure helper to immediately update attached visual references (IMAGE_A / IMAGE_B) or ReferenceLockMode
 * across a project's CharacterBible, scenes, CODE BLOCK 1, CODE BLOCK 2, and validationReport (0-credit local sync).
 */
export function applyReferenceSettingsToProject(
  project: Project,
  updates: {
    modelReferenceImage?: string | null;
    modelReferenceName?: string | null;
    productReferenceImage?: string | null;
    productReferenceName?: string | null;
    referenceLockMode?: ReferenceLockMode;
  },
  targetModelId?: string
): Partial<Project> {
  const nextModelImg =
    updates.modelReferenceImage === null
      ? undefined
      : updates.modelReferenceImage !== undefined
      ? updates.modelReferenceImage
      : project.modelReferenceImage;
  const nextModelName =
    updates.modelReferenceName === null
      ? undefined
      : updates.modelReferenceName !== undefined
      ? updates.modelReferenceName
      : project.modelReferenceName;
  const nextProdImg =
    updates.productReferenceImage === null
      ? undefined
      : updates.productReferenceImage !== undefined
      ? updates.productReferenceImage
      : project.productReferenceImage;
  const nextProdName =
    updates.productReferenceName === null
      ? undefined
      : updates.productReferenceName !== undefined
      ? updates.productReferenceName
      : project.productReferenceName;
  const nextLockMode = normalizeReferenceLockMode(
    updates.referenceLockMode ?? project.referenceLockMode,
    project.categoryId
  );

  const nextRefImages = [nextProdImg, nextModelImg].filter(Boolean) as string[];

  const nextCharacters: CharacterBible[] = (project.characters || []).map((c, idx) =>
    idx === 0 ? { ...c, photoReference: nextModelImg } : c
  );

  const nextSelectedIdea = project.selectedIdea
    ? {
        ...project.selectedIdea,
        modelReferenceImage: nextModelImg,
        productReferenceImage: nextProdImg,
        referenceLockMode: nextLockMode,
        productReferenceImages: nextRefImages.length > 0 ? nextRefImages : undefined,
      }
    : undefined;

  const tempProject: Project = {
    ...project,
    characters: nextCharacters,
    ...(nextSelectedIdea ? { selectedIdea: nextSelectedIdea } : {}),
    modelReferenceImage: nextModelImg,
    modelReferenceName: nextModelName,
    productReferenceImage: nextProdImg,
    productReferenceName: nextProdName,
    referenceLockMode: nextLockMode,
    productReferenceImages: nextRefImages.length > 0 ? nextRefImages : undefined,
  };

  // Strip old lock prefixes before recompiling scene prompts
  const cleanedScenes = (project.scenes || []).map((s) => ({
    ...s,
    imagePrompt: String(s.imagePrompt || '')
      .replace(/^\[(?:Subject|Product\/Object) Reference:[^\]]+\]\s*/i, '')
      .trim(),
  }));

  const compiledScenes = compileProjectPrompts(
    { ...tempProject, scenes: cleanedScenes },
    targetModelId || project.targetModel || 'universal-neutral'
  );

  const updatedScenes: Scene[] = cleanedScenes.map((scene, idx) => {
    const compiled = compiledScenes[idx];
    if (!compiled) return scene;
    return {
      ...scene,
      imagePrompt: compiled.imagePrompt,
      videoPrompt: compiled.videoPrompt,
      negativePrompt: compiled.negativePrompt,
    };
  });

  const projectWithScenes: Project = {
    ...tempProject,
    scenes: updatedScenes,
  };

  const includeVo = shouldIncludeVoiceoverInVideo(projectWithScenes);
  const nextImageJson = generateStoryboardImageJson(projectWithScenes);
  const nextVideoJson = generateStoryboardVideoJson(projectWithScenes, nextImageJson, {
    includeVoiceover: includeVo,
  });
  const nextValidationReport = validateStoryboardPackage(nextImageJson, nextVideoJson, updatedScenes, nextCharacters);

  return {
    characters: nextCharacters,
    ...(nextSelectedIdea ? { selectedIdea: nextSelectedIdea } : {}),
    modelReferenceImage: nextModelImg,
    modelReferenceName: nextModelName,
    productReferenceImage: nextProdImg,
    productReferenceName: nextProdName,
    referenceLockMode: nextLockMode,
    productReferenceImages: nextRefImages.length > 0 ? nextRefImages : undefined,
    scenes: updatedScenes,
    masterStoryboardImagePrompt: nextImageJson,
    masterStoryboardVideoPrompt: nextVideoJson,
    storyboardValidationReport: nextValidationReport,
  };
}
