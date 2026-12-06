/**
 * Fixprom — Direct Storyboard Contact Sheet Image Renderer (`gpt-6.1-terra`)
 *
 * Renders the final 8-panel (`2x4`) or 9-panel (`3x3`) Storyboard Contact Sheet image
 * directly inside Fixprom using OpenAI `/v1/responses` (`image_generation` tool) on `gpt-6.1-terra`.
 * When the user uploads a model/character photo (`IMAGE_A`) and/or product/object photo (`IMAGE_B`),
 * those exact images are passed as high-detail `input_image` references (`action: 'edit'`) so the
 * uploaded model's face, hair/hijab, and outfit/product appear directly inside the storyboard panels.
 */

import {
  DEFAULT_LLM_CONFIG,
  buildLlmSamplingParams,
  normalizeLlmConfig,
} from './llm-config.mjs';
import {
  callOpenAIResponsesImageTool,
  extractSafeImageDataUrl,
} from './responses-image-client.mjs';
import { isSafeVisionImageSource } from './ai-vision.mjs';
import {
  getCategoryMediaRule,
  normalizeReferenceLockMode,
} from './category-media-rules.mjs';

export const STORYBOARD_RENDER_CREDIT_COSTS = Object.freeze({
  medium: 5,
  high: 15,
});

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
 */
export function resolveStoryboardCanvasSize({ panelCount = 8, aspectRatio = '9:16' } = {}) {
  const ratio = String(aspectRatio || '9:16').trim();
  if (Number(panelCount) === 8) {
    // 2 columns x 4 rows: vertical 1024x1536 gives all 4 rows generous height so panels 5-8 never clip
    if (ratio === '16:9') return '1536x1024';
    return '1024x1536';
  }
  // 9-panel (3x3) grid adapts cleanly to target aspect ratio
  if (ratio === '16:9') return '1536x1024';
  if (ratio === '1:1') return '1024x1024';
  return '1024x1536';
}

function compactText(text = '', maxLen = 220) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

/**
 * Compiles `imagePromptJson` (CODE BLOCK 1) + uploaded reference locks into a high-precision
 * English visual prompt for `gpt-6.1-terra` `image_generation`.
 */
export function buildStoryboardRenderPrompt({
  imagePromptJson = {},
  scenes = [],
  categoryId = '',
  referenceLockMode = 'face_and_outfit',
  hasModelImage = false,
  hasProductImage = false,
  productBrandName = '',
} = {}) {
  const rawPanels = Array.isArray(imagePromptJson?.panels) ? imagePromptJson.panels : [];
  const totalPanels =
    Number(imagePromptJson?.grid_layout?.total_panels) === 9 || rawPanels.length === 9 ? 9 : 8;
  const isPlaybook8 = totalPanels === 8;

  const style = compactText(
    imagePromptJson?.style || 'Cinematic Realistic — high-craft 35mm film still photography, crisp detail',
    240
  );
  const aspectRatio = String(imagePromptJson?.aspect_ratio || (isPlaybook8 ? '9:16' : '16:9')).trim();
  const anchor = compactText(
    imagePromptJson?.global_consistency?.anchor_description ||
      'Consistent protagonist with identical face, hair, and wardrobe across all panels',
    340
  );
  const lighting = compactText(
    imagePromptJson?.global_consistency?.lighting || 'Natural cinematic directional lighting with soft depth',
    160
  );
  const palette = compactText(
    imagePromptJson?.global_consistency?.color_palette || 'Harmonious cinema color grade',
    120
  );
  const environment = compactText(
    imagePromptJson?.global_consistency?.environment || 'Grounded, cohesive story environment',
    200
  );

  const mediaRule = getCategoryMediaRule(categoryId, isPlaybook8 ? 'clip' : 'ad');
  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);

  const refDirectives = [];
  if (hasModelImage) {
    if (mediaRule.mediaMode === 'location_scene') {
      refDirectives.push(
        'UPLOADED LOCATION LOCK (INPUT IMAGE 1): Replicate the exact architecture, terrain, lighting mood, and color palette from Input Image 1 consistently across all panels.'
      );
    } else if (lockMode === 'face_only_adaptive') {
      refDirectives.push(
        'UPLOADED MODEL IDENTITY LOCK (INPUT IMAGE 1 = PRIMARY PROTAGONIST): Render the EXACT real person/subject from Input Image 1 directly inside the storyboard panels — preserve 100% identical face shape, eyes, nose, skin tone, and hair/hijab structure from Input Image 1, while adapting their costume naturally to each panel’s story setting.'
      );
    } else {
      refDirectives.push(
        'UPLOADED MODEL FULL LOCK (INPUT IMAGE 1 = PRIMARY PROTAGONIST): Render the EXACT person/character/subject from Input Image 1 directly inside every panel featuring the protagonist — preserve 100% identical face, eyes, skin tone, hair/hijab/fur, accessories, AND exact clothing/colors from Input Image 1. Never replace them with a generic face.'
      );
    }
  }

  if (hasProductImage) {
    const prodImgIdx = hasModelImage ? 2 : 1;
    refDirectives.push(
      `UPLOADED PRODUCT/OBJECT LOCK (INPUT IMAGE ${prodImgIdx}): Render the exact product packaging, shape, material, colors, and brand silhouette from Input Image ${prodImgIdx}${productBrandName ? ` (${productBrandName})` : ''} consistently without distorting proportions.`
    );
  }

  const panelLines = [];
  for (let i = 0; i < totalPanels; i++) {
    const pNum = i + 1;
    const p = rawPanels[i] || {};
    const sc = Array.isArray(scenes) ? scenes[i] : null;
    const shot = compactText(p.shot_type || sc?.camera?.shot || 'Medium Shot', 48);
    const cam = compactText(p.camera || (sc?.camera ? `${sc.camera.angle}, ${sc.camera.movement}` : 'Eye-level'), 60);
    const beat = compactText(p.beat || sc?.beatTitle || `Beat ${pNum}`, 48);
    const act = compactText(
      p.action ||
        sc?.englishAction ||
        String(p.description || '').replace(/^\[Panel[^\]]*\]\s*/i, '') ||
        `Sequential story beat ${pNum}`,
      185
    );
    panelLines.push(`Panel ${pNum} (${shot}, ${cam} — ${beat}): ${act}`);
  }

  const gridInstruction = isPlaybook8
    ? [
        'TASK: Render ONE high-resolution 8-panel cinematic storyboard contact sheet arranged in a strict 2-column by 4-row grid (2x4 = EXACTLY 8 rectangular frames separated by thin crisp white gutters):',
        '- Row 1 (top): Panel 1 (left) | Panel 2 (right)',
        '- Row 2 (upper-mid): Panel 3 (left) | Panel 4 (right)',
        '- Row 3 (lower-mid): Panel 5 (left) | Panel 6 (right)',
        '- Row 4 (bottom): Panel 7 (left) | Panel 8 (right)',
        'CRITICAL LAYOUT & ZERO-TEXT RULES: Start the top edge directly with Panel 1 & Panel 2. DO NOT draw any top title header banner, poster title bar, legend icons bar, subtitle captions, speech bubbles, or camera labels. Place only a tiny discreet number (1..8) in each panel’s top-left corner. ALL 8 panels must be 100% visible without cropping Row 4.',
      ].join('\n')
    : [
        'TASK: Render ONE high-resolution 9-panel commercial storyboard contact sheet arranged in a strict 3-column by 3-row grid (3x3 = EXACTLY 9 rectangular frames separated by thin crisp white gutters, reading left-to-right, top-to-bottom from Panel 1 to Panel 9):',
        '- Row 1: Panel 1 | Panel 2 | Panel 3',
        '- Row 2: Panel 4 | Panel 5 | Panel 6',
        '- Row 3: Panel 7 | Panel 8 | Panel 9',
        'CRITICAL LAYOUT RULES: Place a tiny clean number badge (1..9) in the top-left corner of each panel. Keep frames clean and photographic with zero speech bubbles, zero watermarks, and all 9 panels completely visible.',
      ].join('\n');

  return [
    gridInstruction,
    refDirectives.length > 0 ? refDirectives.join('\n') : null,
    `VISUAL STYLE (${aspectRatio} framing feel): ${style}`,
    `GLOBAL SUBJECT CONTINUITY: ${anchor}`,
    `ENVIRONMENT & LIGHTING: ${environment} | Lighting: ${lighting} | Palette: ${palette}`,
    `SEQUENTIAL ${totalPanels}-PANEL BREAKDOWN:\n${panelLines.join('\n')}`,
    'QUALITY GUARDRAILS: Identical protagonist face and outfit continuity across every panel, anatomically accurate hands and fingers, sharp optical focus, clean white grid borders, zero extra or merged panels.',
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
  modelImage = '',
  productImage = '',
  referenceLockMode = 'face_and_outfit',
  productBrandName = '',
  llmConfig = DEFAULT_LLM_CONFIG,
  apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 58_000,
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
  const safeProductImg = normalizeSafeReferenceImage(productImage);
  const imageDataUrls = [safeModelImg, safeProductImg].filter(Boolean);

  const panelCount =
    Number(imagePromptJson?.grid_layout?.total_panels) === 9 ||
    (Array.isArray(imagePromptJson?.panels) && imagePromptJson.panels.length === 9)
      ? 9
      : 8;
  const resolvedAspectRatio = String(
    aspectRatio || imagePromptJson?.aspect_ratio || (panelCount === 8 ? '9:16' : '16:9')
  ).trim();
  const resolvedQuality = quality === 'high' ? 'high' : 'medium';
  const size = resolveStoryboardCanvasSize({
    panelCount,
    aspectRatio: resolvedAspectRatio,
  });

  const promptUsed = buildStoryboardRenderPrompt({
    imagePromptJson,
    scenes,
    categoryId,
    referenceLockMode,
    hasModelImage: Boolean(safeModelImg),
    hasProductImage: Boolean(safeProductImg),
    productBrandName,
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
    samplingParams,
    promptText: promptUsed,
    imageDataUrls,
    size,
    quality: resolvedQuality,
    action: imageDataUrls.length > 0 ? 'edit' : 'generate',
    outputFormat: 'png',
    apiKey,
    fetchImpl,
    timeoutMs,
  });

  if (!apiRes.ok) {
    return apiRes;
  }

  return {
    ok: true,
    imageDataUrl: apiRes.imageDataUrl,
    promptUsed,
    modelUsed: activeModel,
    quality: resolvedQuality,
    panelCount,
    aspectRatio: resolvedAspectRatio,
    size,
    usedModelReference: Boolean(safeModelImg),
    usedProductReference: Boolean(safeProductImg),
    creditsCost: STORYBOARD_RENDER_CREDIT_COSTS[resolvedQuality],
  };
}
