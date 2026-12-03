/**
 * Product & Model Studio — Universal 3 QUARTER VIEW Image Fusion Engine
 * Combines Image 1 (Model Face / AI Gallery Anchor) + Image 2 (Any Product or Outfit/Apparel)
 * into a single landscape 3-view studio sheet (#FFFFFF background) via OpenAI Responses API (/v1/responses)
 * driven by gpt-6.1-terra + image_generation tool.
 */

import {
  AI_MODEL_GALLERY,
  OUTFIT_3QV_VERBATIM_PROMPT,
  KODE_BLOK_1_PRECISION_LOCK_RULE,
  buildUniversal3QuarterViewPrompt,
} from './product-ad-models.mjs';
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

export const STUDIO_3QV_PRODUCT_CATEGORIES = [
  { id: 'wearable', label: 'Fashion & Busana (Wearable)', badge: 'Baju / Hijab / Aksesoris Pakai' },
  { id: 'skincare', label: 'Skincare, Parfum & Kosmetik', badge: 'Dipegang • Label & BPOM Jelas' },
  { id: 'fnb', label: 'Makanan & Minuman (F&B)', badge: 'Dipegang • Kemasan & Halal Jelas' },
  { id: 'gadget', label: 'Gadget & Elektronik', badge: 'Dipegang / Demo Presisi' },
  { id: 'physical', label: 'Produk Fisik Lainnya', badge: 'Universal • Skala Fisik 1:1' },
  { id: 'digital', label: 'Aplikasi / Software / SaaS', badge: 'Tampil Utuh di Layar HP/Laptop' },
];

/**
 * Build the universal OUTFIT 3 QUARTER VIEW prompt, adapting reference interaction to wearable vs physical vs digital products.
 */
export function buildFashion3QuarterViewPrompt({
  faceMode = 'custom',
  galleryModelId = '',
  outfitNotes = '',
  productCategory = '',
  productName = '',
  hasFaceImage = true,
  models = AI_MODEL_GALLERY,
} = {}) {
  const modelList = Array.isArray(models) && models.length > 0 ? models : AI_MODEL_GALLERY;
  const galleryModel = modelList.find((m) => m.id === galleryModelId) || modelList[0];
  const catTrimmed = String(productCategory || '').trim().toLowerCase();
  const isWearableDefault = !catTrimmed || catTrimmed === 'wearable';

  const productLabel = productName?.trim()
    ? `PRODUCT / OUTFIT "${productName.trim()}" (${isWearableDefault ? 'Wearable/Outfit' : productCategory})`
    : isWearableDefault
      ? 'OUTFIT / DRESS reference'
      : `PRODUCT reference (${productCategory})`;

  const refBlock =
    faceMode === 'gallery' && !hasFaceImage
      ? `REFERENCE MAPPING:
- Use this exact model identity as the FACE & APPEARANCE lock: ${galleryModel.appearanceAnchor}
- Reference Image 1 (attached): ${productLabel}. Reproduce 100% faithfully: shape, silhouette, packaging/texture, seams, logos, exact Brand HEX colors, OCR text, and regulatory marks.`
      : `REFERENCE MAPPING:
- Reference Image 1 (attached first): Character FACE reference (${faceMode === 'gallery' ? `${galleryModel.label}${galleryModel.appearanceAnchor ? ` (${galleryModel.appearanceAnchor})` : ''}` : 'User custom uploaded model'}). Preserve 100% exact facial identity, skin tone, bone structure, hair/hijab silhouette, and expression.
- Reference Image 2 (attached second): ${productLabel}. Reproduce 100% faithfully: silhouette, structure, texture, logos, label typography, regulatory marks (BPOM/Halal/SNI/barcode), and true colors.`;

  const extra = String(outfitNotes || '').trim();
  const extraBlock = extra ? `\n\nADDITIONAL STYLING & PRODUCT INTEGRATION NOTES:\n${extra}` : '';

  if (isWearableDefault) {
    return `${OUTFIT_3QV_VERBATIM_PROMPT}\n\n${refBlock}${extraBlock}`;
  }

  const universal = buildUniversal3QuarterViewPrompt({
    image1FaceRef: faceMode === 'gallery' ? galleryModel.label : 'Uploaded custom model photo',
    image2OutfitRef: productName?.trim() || productCategory,
    productCategory,
    productName,
    stylingNotes: outfitNotes,
  });

  const precisionFooter = [
    'PRECISION INTEGRATION LOCK:',
    `- ${KODE_BLOK_1_PRECISION_LOCK_RULE.pixel_exact_lock}`,
    `- ${KODE_BLOK_1_PRECISION_LOCK_RULE.anti_obstruction_label_bpom_logo}`,
    `- ${KODE_BLOK_1_PRECISION_LOCK_RULE.real_world_physical_scale}`,
  ].join('\n');

  return `${universal.prompt}\n\n${refBlock}\n\n${precisionFooter}${extraBlock}`;
}

/**
 * Call OpenAI Responses API (/v1/responses) with configured defaultModel (default: gpt-6.1-terra)
 * and image_generation tool to fuse Model Face + Any Product/Outfit into a 1536x1024 landscape PNG.
 */
export async function generateFashion3QuarterViewImage({
  faceImage = '',
  outfitImage = '',
  faceMode = 'custom',
  galleryModelId = '',
  outfitNotes = '',
  productCategory = '',
  productName = '',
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
      error: 'Foto Produk / Outfit (Image 2) wajib berupa gambar PNG, JPG, atau WEBP yang valid.',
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
    productCategory,
    productName,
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
