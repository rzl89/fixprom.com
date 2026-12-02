/**
 * Fashion Studio — OUTFIT 3 QUARTER VIEW Image Fusion Engine
 * Combines Image 1 (Model Face / AI Gallery Anchor) + Image 2 (Outfit / Dress)
 * into a single landscape 3-view studio sheet (#FFFFFF background) via OpenAI Image Edit API.
 */

import { AI_MODEL_GALLERY, OUTFIT_3QV_VERBATIM_PROMPT } from './product-ad-models.mjs';
import { DEFAULT_LLM_CONFIG, resolveImageEditFidelity } from './llm-config.mjs';

export const FASHION_3QV_CREDIT_COSTS = {
  medium: 12,
  high: 32,
};

const OPENAI_IMAGE_EDITS_ENDPOINT = 'https://api.openai.com/v1/images/edits';
const PRIMARY_IMAGE_MODEL = 'gpt-image-1.5';
const FALLBACK_IMAGE_MODEL = 'gpt-image-2.5-sunburst';
const MAX_IMAGE_DATAURL_LEN = 2_500_000;
const DEFAULT_TIMEOUT_MS = 55_000;

/**
 * Parse a safe image base64 data URL into a Blob for multipart upload.
 */
export function parseImageDataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const trimmed = dataUrl.trim();
  if (!trimmed || trimmed.length > MAX_IMAGE_DATAURL_LEN) return null;
  const match = /^data:(image\/(png|jpeg|jpg|webp|gif));base64,([a-z0-9+/=\s]+)$/i.exec(trimmed);
  if (!match) return null;

  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const ext = mimeType.split('/')[1] === 'jpeg' ? 'jpg' : mimeType.split('/')[1];
  const binaryStr = atob(match[3].replace(/\s+/g, ''));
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
 * Call OpenAI Image Edit API (/v1/images/edits) to fuse Face + Outfit into a 1536x1024 landscape PNG.
 */
export async function generateFashion3QuarterViewImage({
  faceImage = '',
  outfitImage = '',
  faceMode = 'custom',
  galleryModelId = '',
  outfitNotes = '',
  quality = 'medium',
  visionTemperature = DEFAULT_LLM_CONFIG.visionTemperature,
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

  const outfitBlob = parseImageDataUrlToBlob(outfitImage);
  if (!outfitBlob) {
    return {
      ok: false,
      status: 400,
      reason: 'INVALID_OUTFIT_IMAGE',
      error: 'Foto Outfit / Produk Fashion (Image 2) wajib berupa gambar PNG, JPG, atau WEBP yang valid.',
    };
  }

  const modelList = Array.isArray(models) && models.length > 0 ? models : AI_MODEL_GALLERY;
  let faceBlob = faceImage ? parseImageDataUrlToBlob(faceImage) : null;
  if (faceMode === 'gallery' && !faceBlob && galleryModelId) {
    const galleryModel = modelList.find((m) => m.id === galleryModelId);
    if (galleryModel?.previewImage) {
      if (galleryModel.previewImage.startsWith('data:image/')) {
        faceBlob = parseImageDataUrlToBlob(galleryModel.previewImage);
      } else {
        try {
          const previewUrl = galleryModel.previewImage.startsWith('http')
            ? galleryModel.previewImage
            : `https://www.fixprom.com${galleryModel.previewImage}`;
          const previewResp = await fetchImpl(previewUrl);
          if (previewResp.ok) {
            const arrBuf = await previewResp.arrayBuffer();
            if (arrBuf.byteLength > 0) {
              faceBlob = {
                blob: new Blob([arrBuf], { type: 'image/jpeg' }),
                mimeType: 'image/jpeg',
                ext: 'jpg',
              };
            }
          }
        } catch {
          // Fallback smoothly to text appearanceAnchor if CDN fetch is unavailable
        }
      }
    }
  }
  if (faceMode === 'custom' && !faceBlob) {
    return {
      ok: false,
      status: 400,
      reason: 'INVALID_FACE_IMAGE',
      error: 'Foto Wajah Model (Image 1) wajib diunggah atau pilih model dari AI Model Gallery.',
    };
  }

  const resolvedQuality = quality === 'high' ? 'high' : 'medium';
  const resolvedFidelity = inputFidelity === 'high' || inputFidelity === 'low'
    ? inputFidelity
    : resolveImageEditFidelity(visionTemperature);
  const creditsCost = FASHION_3QV_CREDIT_COSTS[resolvedQuality];
  const promptUsed = buildFashion3QuarterViewPrompt({
    faceMode,
    galleryModelId,
    outfitNotes,
    hasFaceImage: Boolean(faceBlob),
    models: modelList,
  });

  const buildMultipartForm = (modelId, fidelityValue) => {
    const fd = new FormData();
    fd.append('model', modelId);
    if (faceBlob) {
      fd.append('image[]', faceBlob.blob, `image1-face.${faceBlob.ext}`);
    }
    fd.append('image[]', outfitBlob.blob, `image2-outfit.${outfitBlob.ext}`);
    fd.append('prompt', promptUsed);
    fd.append('size', '1536x1024');
    fd.append('quality', resolvedQuality);
    fd.append('output_format', 'png');
    if (fidelityValue) {
      fd.append('input_fidelity', fidelityValue);
    }
    return fd;
  };

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    let response = await fetchImpl(OPENAI_IMAGE_EDITS_ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      ...(controller ? { signal: controller.signal } : {}),
      body: buildMultipartForm(PRIMARY_IMAGE_MODEL, resolvedFidelity),
    });

    if (!response.ok && (response.status === 400 || response.status === 404)) {
      response = await fetchImpl(OPENAI_IMAGE_EDITS_ENDPOINT, {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}` },
        ...(controller ? { signal: controller.signal } : {}),
        body: buildMultipartForm(FALLBACK_IMAGE_MODEL, ''),
      });
    }

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        reason: `IMAGE_EDIT_HTTP_${response.status}`,
        error: payload?.error?.message || `Gagal menghasilkan gambar (HTTP ${response.status}).`,
      };
    }

    const b64 = payload?.data?.[0]?.b64_json;
    const url = payload?.data?.[0]?.url;
    const imageDataUrl = b64 ? `data:image/png;base64,${b64}` : url || '';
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
