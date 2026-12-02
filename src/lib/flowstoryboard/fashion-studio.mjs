/**
 * Fashion Studio — OUTFIT 3 QUARTER VIEW Image Fusion Engine
 * Combines Image 1 (Model Face / AI Gallery Anchor) + Image 2 (Outfit / Dress)
 * into a single landscape 3-view studio sheet (#FFFFFF background) via OpenAI Responses API (/v1/responses)
 * driven by gpt-6.1-terra + image_generation tool.
 */

import { AI_MODEL_GALLERY, OUTFIT_3QV_VERBATIM_PROMPT } from './product-ad-models.mjs';
import {
  DEFAULT_LLM_CONFIG,
  buildLlmSamplingParams,
  normalizeLlmConfig,
} from './llm-config.mjs';
import {
  arrayBufferToBase64,
  callOpenAIResponsesImageTool,
  extractSafeImageDataUrl,
  parseImageDataUrlToBlob,
} from './responses-image-client.mjs';

export { parseImageDataUrlToBlob };

export const FASHION_3QV_CREDIT_COSTS = {
  medium: 12,
  high: 32,
};

/**
 * Build the verbatim OUTFIT 3 QUARTER VIEW prompt, adapting reference guidance to custom vs gallery anchor.
 */
export function buildFashion3QuarterViewPrompt({
  faceMode = 'custom',
  galleryModelId = '',
  outfitNotes = '',
  hasFaceImage = true,
  models = AI_MODEL_GALLERY,
} = {}) {
  const modelList = Array.isArray(models) && models.length > 0 ? models : AI_MODEL_GALLERY;
  const galleryModel = modelList.find((m) => m.id === galleryModelId) || modelList[0];

  const refBlock =
    faceMode === 'gallery' && !hasFaceImage
      ? `REFERENCE MAPPING:
- Use this exact model identity as the FACE & APPEARANCE lock: ${galleryModel.appearanceAnchor}
- Reference Image 1 (attached): OUTFIT / DRESS reference. Reproduce 100% faithfully: silhouette, fabric texture, seams, pleats, collar, buttons, patterns, embroidery, and true garment colors.`
      : `REFERENCE MAPPING:
- Reference Image 1 (attached first): Character FACE reference (${faceMode === 'gallery' ? `${galleryModel.label}${galleryModel.appearanceAnchor ? ` (${galleryModel.appearanceAnchor})` : ''}` : 'User custom uploaded model'}). Preserve 100% exact facial identity, skin tone, bone structure, hair/hijab silhouette, and expression.
- Reference Image 2 (attached second): OUTFIT / DRESS reference. Reproduce 100% faithfully: silhouette, fabric texture, seams, pleats, collar, buttons, patterns, embroidery, and true garment colors.`;

  const extra = String(outfitNotes || '').trim();
  const extraBlock = extra ? `\n\nADDITIONAL STYLING & OUTFIT LOCK NOTES:\n${extra}` : '';

  return `${OUTFIT_3QV_VERBATIM_PROMPT}\n\n${refBlock}${extraBlock}`;
}

/**
 * Call OpenAI Responses API (/v1/responses) with configured defaultModel (default: gpt-6.1-terra)
 * and image_generation tool to fuse Face + Outfit into a 1536x1024 landscape PNG.
 * Never falls back silently to unapproved models.
 */
export async function generateFashion3QuarterViewImage({
  faceImage = '',
  outfitImage = '',
  faceMode = 'custom',
  galleryModelId = '',
  outfitNotes = '',
  quality = 'medium',
  visionTemperature,
  llmConfig = DEFAULT_LLM_CONFIG,
  inputFidelity: _inputFidelity = '',
  models = AI_MODEL_GALLERY,
  apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 55_000,
} = {}) {
  const outfitData = extractSafeImageDataUrl(outfitImage);
  if (!outfitData) {
    return {
      ok: false,
      status: 400,
      reason: 'INVALID_OUTFIT_IMAGE',
      error: 'Foto Outfit / Produk Fashion (Image 2) wajib berupa gambar PNG, JPG, atau WEBP yang valid.',
    };
  }

  const modelList = Array.isArray(models) && models.length > 0 ? models : AI_MODEL_GALLERY;
  let faceDataUrl = faceImage ? extractSafeImageDataUrl(faceImage)?.dataUrl || '' : '';
  if (faceMode === 'gallery' && !faceDataUrl && galleryModelId) {
    const galleryModel = modelList.find((m) => m.id === galleryModelId);
    if (galleryModel?.previewImage) {
      if (galleryModel.previewImage.startsWith('data:image/')) {
        faceDataUrl = extractSafeImageDataUrl(galleryModel.previewImage)?.dataUrl || '';
      } else if (typeof fetchImpl === 'function') {
        try {
          const previewUrl = galleryModel.previewImage.startsWith('http')
            ? galleryModel.previewImage
            : `https://www.fixprom.com${galleryModel.previewImage}`;
          const previewResp = await fetchImpl(previewUrl);
          if (previewResp.ok) {
            const arrBuf = await previewResp.arrayBuffer();
            if (arrBuf.byteLength > 0) {
              faceDataUrl = `data:image/jpeg;base64,${arrayBufferToBase64(arrBuf)}`;
            }
          }
        } catch {
          // Fallback smoothly to text appearanceAnchor if CDN fetch is unavailable
        }
      }
    }
  }
  if (faceMode === 'custom' && !faceDataUrl) {
    return {
      ok: false,
      status: 400,
      reason: 'INVALID_FACE_IMAGE',
      error: 'Foto Wajah Model (Image 1) wajib diunggah atau pilih model dari AI Model Gallery.',
    };
  }

  const effectiveConfig = normalizeLlmConfig({
    ...(llmConfig || DEFAULT_LLM_CONFIG),
    ...(typeof visionTemperature === 'number' && Number.isFinite(visionTemperature)
      ? { visionTemperature }
      : {}),
  });
  const activeModel = effectiveConfig.defaultModel || 'gpt-6.1-terra';
  const resolvedQuality = quality === 'high' ? 'high' : 'medium';
  const creditsCost = FASHION_3QV_CREDIT_COSTS[resolvedQuality];
  const promptUsed = buildFashion3QuarterViewPrompt({
    faceMode,
    galleryModelId,
    outfitNotes,
    hasFaceImage: Boolean(faceDataUrl),
    models: modelList,
  });

  const samplingParams = buildLlmSamplingParams({
    model: activeModel,
    hasVisionImages: true,
    llmConfig: effectiveConfig,
    apiSurface: 'responses',
  });

  const apiRes = await callOpenAIResponsesImageTool({
    model: activeModel,
    samplingParams,
    promptText: promptUsed,
    imageDataUrls: [...(faceDataUrl ? [faceDataUrl] : []), outfitData.dataUrl],
    size: '1536x1024',
    quality: resolvedQuality,
    action: 'edit',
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
    quality: resolvedQuality,
    size: '1536x1024',
    creditsCost,
  };
}
