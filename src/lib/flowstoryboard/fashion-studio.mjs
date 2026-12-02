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
  resolveImageEditFidelity,
} from './llm-config.mjs';

export const FASHION_3QV_CREDIT_COSTS = {
  medium: 12,
  high: 32,
};

const OPENAI_RESPONSES_ENDPOINT = 'https://api.openai.com/v1/responses';
const IMAGE_GENERATION_TOOL_MODEL = 'gpt-image-1.5';
const MAX_IMAGE_DATAURL_LEN = 2_500_000;
const DEFAULT_TIMEOUT_MS = 55_000;

function extractSafeImageDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const trimmed = dataUrl.trim();
  if (!trimmed || trimmed.length > MAX_IMAGE_DATAURL_LEN) return null;
  const match = /^data:(image\/(png|jpeg|jpg|webp|gif));base64,([a-z0-9+/=\s]+)$/i.exec(trimmed);
  if (!match) return null;
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const cleanBase64 = match[3].replace(/\s+/g, '');
  return {
    dataUrl: `data:${mimeType};base64,${cleanBase64}`,
    mimeType,
    cleanBase64,
  };
}

function arrayBufferToBase64(arrayBuffer) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(arrayBuffer).toString('base64');
  }
  const bytes = new Uint8Array(arrayBuffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Parse a safe image base64 data URL into a Blob.
 */
export function parseImageDataUrlToBlob(dataUrl) {
  const parsed = extractSafeImageDataUrl(dataUrl);
  if (!parsed) return null;

  const { mimeType, cleanBase64 } = parsed;
  const ext = mimeType.split('/')[1] === 'jpeg' ? 'jpg' : mimeType.split('/')[1];
  const binaryStr = atob(cleanBase64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return {
    blob: new Blob([bytes], { type: mimeType }),
    mimeType,
    ext,
  };
}

/**
 * Build the exact OUTFIT 3 QUARTER VIEW prompt with explicit Image 1 & Image 2 mapping.
 */
export function buildFashion3QuarterViewPrompt({
  faceMode = 'custom',
  galleryModelId = '',
  outfitNotes = '',
  hasFaceImage = true,
  models = AI_MODEL_GALLERY,
} = {}) {
  const modelList = Array.isArray(models) && models.length > 0 ? models : AI_MODEL_GALLERY;
  const galleryModel =
    faceMode === 'gallery' && galleryModelId
      ? modelList.find((m) => m.id === galleryModelId) || null
      : null;

  const imageMappingLines = [];
  if (hasFaceImage && galleryModel && faceMode === 'gallery') {
    imageMappingLines.push(
      `• Reference Image 1 (attached first): Character FACE reference (${galleryModel.label} — ${galleryModel.appearanceAnchor}) — preserve 100% pixel-perfect facial features, skin tone, and hair/hijab from Reference Image 1.`
    );
    imageMappingLines.push(
      '• Reference Image 2 (attached second): OUTFIT / DRESS reference — dress this exact character in the exact fashion outfit/garment (exact fabric, cut, pattern, details, and colors).'
    );
  } else if (hasFaceImage && faceMode !== 'gallery') {
    imageMappingLines.push(
      '• Reference Image 1 (attached first): Character FACE reference — preserve 100% pixel-perfect facial features, skin tone, and hair.'
    );
    imageMappingLines.push(
      '• Reference Image 2 (attached second): OUTFIT / DRESS reference — dress the character in this exact fashion outfit/garment (exact fabric, cut, pattern, buttons/details, and colors).'
    );
  } else if (galleryModel) {
    imageMappingLines.push(
      `• Character FACE Specification (Image 1 persona): ${galleryModel.appearanceAnchor}`
    );
    imageMappingLines.push(
      '• Reference Image (attached): OUTFIT / DRESS reference — dress this exact character in the exact fashion outfit/garment shown in the uploaded photo.'
    );
  } else {
    imageMappingLines.push(
      '• Reference Image (attached): OUTFIT / DRESS reference — dress a realistic fashion studio model in this exact garment across all three views.'
    );
  }

  const trimmedNotes = String(outfitNotes || '').trim();
  const extraSection = trimmedNotes
    ? `\nADDITIONAL FASHION STYLING NOTES:\n- ${trimmedNotes}`
    : '';

  return `${OUTFIT_3QV_VERBATIM_PROMPT}\n\nREFERENCE MAPPING:\n${imageMappingLines.join('\n')}${extraSection}`;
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
  inputFidelity = '',
  models = AI_MODEL_GALLERY,
  apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const key = String(apiKey || '').trim();
  if (!key) {
    return { ok: false, status: 500, reason: 'OPENAI_API_KEY_MISSING', error: 'API Key server belum dikonfigurasi.' };
  }
  if (typeof fetchImpl !== 'function') {
    return { ok: false, status: 500, reason: 'FETCH_UNAVAILABLE', error: 'Fetch client tidak tersedia.' };
  }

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
      } else {
        try {
          const previewUrl = galleryModel.previewImage.startsWith('http')
            ? galleryModel.previewImage
            : `https://www.fixprom.com${galleryModel.previewImage}`;
          const previewResp = await fetchImpl(previewUrl);
          if (previewResp.ok) {
            const arrBuf = await previewResp.arrayBuffer();
            if (arrBuf.byteLength > 0) {
              const b64 = arrayBufferToBase64(arrBuf);
              faceDataUrl = `data:image/jpeg;base64,${b64}`;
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
  const resolvedFidelity = inputFidelity === 'high' || inputFidelity === 'low'
    ? inputFidelity
    : resolveImageEditFidelity(effectiveConfig.visionTemperature);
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

  const userContent = [
    { type: 'input_text', text: promptUsed },
    ...(faceDataUrl
      ? [{ type: 'input_image', image_url: faceDataUrl, detail: 'high' }]
      : []),
    { type: 'input_image', image_url: outfitData.dataUrl, detail: 'high' },
  ];

  const requestBody = {
    model: activeModel,
    ...samplingParams,
    input: [
      {
        role: 'user',
        content: userContent,
      },
    ],
    tools: [
      {
        type: 'image_generation',
        model: IMAGE_GENERATION_TOOL_MODEL,
        action: 'edit',
        size: '1536x1024',
        quality: resolvedQuality,
        output_format: 'png',
        ...(resolvedFidelity ? { input_fidelity: resolvedFidelity } : {}),
      },
    ],
  };

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetchImpl(OPENAI_RESPONSES_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      ...(controller ? { signal: controller.signal } : {}),
      body: JSON.stringify(requestBody),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        reason: `IMAGE_EDIT_HTTP_${response.status}`,
        error: payload?.error?.message || `Gagal menghasilkan gambar (HTTP ${response.status}).`,
      };
    }

    const outputItems = Array.isArray(payload?.output) ? payload.output : [];
    const imageCall = outputItems.find(
      (item) => item?.type === 'image_generation_call' && typeof item?.result === 'string' && item.result.trim().length > 0
    );
    const rawResult = imageCall?.result?.trim() || '';
    const imageDataUrl = rawResult
      ? (rawResult.startsWith('data:image/') || rawResult.startsWith('http')
        ? rawResult
        : `data:image/png;base64,${rawResult}`)
      : '';

    if (!imageDataUrl) {
      return {
        ok: false,
        status: 502,
        reason: 'EMPTY_IMAGE_RESULT',
        error: 'Server gambar tidak mengembalikan output gambar.',
      };
    }

    return {
      ok: true,
      imageDataUrl,
      promptUsed,
      quality: resolvedQuality,
      size: '1536x1024',
      creditsCost,
    };
  } catch (err) {
    return {
      ok: false,
      status: err?.name === 'AbortError' ? 504 : 500,
      reason: err?.name === 'AbortError' ? 'IMAGE_EDIT_TIMEOUT' : 'IMAGE_EDIT_NETWORK_ERROR',
      error: err?.message || 'Terjadi gangguan jaringan saat memproses gambar.',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
