import { NANO_BANANA_TOOLS } from '../../data/nano-banana-tools.mjs';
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
import { buildNanoBananaPrompt } from '../nano-banana/prompt-compiler.mjs';

export const NANO_BANANA_CREDIT_COSTS = Object.freeze({ medium: 15, high: 40 });
export const NANO_BANANA_MAX_IMAGE_DATA_URL_LENGTH = 2_500_000;
export const NANO_BANANA_MAX_TOTAL_IMAGE_DATA_URL_LENGTH = 3_000_000;

const OUTPUT_SIZES = Object.freeze({
  '1:1': '1024x1024', '16:9': '1536x1024', '3:4': '1024x1536', '4:5': '1024x1536', '9:16': '1024x1536',
});

export function getNanoBananaTool(toolId) {
  return NANO_BANANA_TOOLS.find((tool) => tool.id === toolId) || null;
}

export function validateNanoBananaInput({ tool, userBrief = '', referenceImages = [] } = {}) {
  if (!tool) return { ok: false, status: 404, reason: 'UNKNOWN_TOOL', error: 'Tool AI Image Tools tidak ditemukan.' };
  if (typeof userBrief !== 'string' || userBrief.length > 4000) {
    return { ok: false, status: 400, reason: 'INVALID_USER_BRIEF', error: 'Instruksi tambahan terlalu panjang atau tidak valid (maksimal 4.000 karakter).' };
  }
  const refs = Array.isArray(referenceImages) ? referenceImages : [];
  const slots = Array.isArray(tool.inputSlots) ? tool.inputSlots : [];
  if (tool.inputMode === 'text_only' && refs.length > 0) {
    return { ok: false, status: 400, reason: 'UNEXPECTED_REFERENCE_IMAGES', error: 'Tool ini menggunakan mode Text-to-Image dan tidak menerima gambar referensi.' };
  }
  if (tool.inputMode === 'text_only' && !userBrief.trim()) {
    return { ok: false, status: 400, reason: 'MISSING_USER_BRIEF', error: 'Masukkan ide atau subjek gambar terlebih dahulu.' };
  }
  if (tool.inputMode === 'image_optional' && refs.length === 0 && !userBrief.trim()) {
    return {
      ok: false,
      status: 400,
      reason: 'MISSING_USER_BRIEF',
      error: 'Unggah gambar referensi atau tuliskan deskripsi konsep terlebih dahulu.',
    };
  }
  if (tool.inputMode === 'image_required' && refs.length === 0) {
    return { ok: false, status: 400, reason: 'MISSING_REFERENCE_IMAGE', error: 'Tool ini memerlukan gambar referensi dari pengguna.' };
  }

  const slotMap = new Map(slots.map((slot) => [slot.id, slot]));
  const seen = new Set();
  const normalized = [];
  let totalLength = 0;
  for (const item of refs) {
    const slotId = typeof item?.slotId === 'string' ? item.slotId : '';
    const slot = slotMap.get(slotId);
    if (!slot || seen.has(slotId)) {
      return { ok: false, status: 400, reason: 'INVALID_IMAGE_SLOT', error: 'Slot gambar tidak dikenal atau dikirim lebih dari satu kali.' };
    }
    const parsed = extractSafeImageDataUrl(item?.dataUrl, NANO_BANANA_MAX_IMAGE_DATA_URL_LENGTH);
    if (!parsed || !['image/png', 'image/jpeg', 'image/webp'].includes(parsed.mimeType)) {
      return { ok: false, status: 400, reason: 'INVALID_REFERENCE_IMAGE', error: 'Gambar harus berupa PNG, JPG, atau WEBP yang valid dan telah dikompresi.' };
    }
    seen.add(slotId);
    totalLength += parsed.dataUrl.length;
    normalized.push({ slotId, label: slot.label, dataUrl: parsed.dataUrl });
  }
  if (totalLength > NANO_BANANA_MAX_TOTAL_IMAGE_DATA_URL_LENGTH) {
    return { ok: false, status: 413, reason: 'REFERENCE_IMAGES_TOO_LARGE', error: 'Ukuran gabungan gambar terlalu besar. Kompres atau kecilkan gambar lalu coba kembali.' };
  }
  for (const slot of slots) {
    if (slot.required && !seen.has(slot.id)) {
      return { ok: false, status: 400, reason: 'MISSING_REQUIRED_IMAGE_SLOT', error: 'Gambar wajib belum diunggah: ' + slot.label + '.' };
    }
  }
  return { ok: true, referenceImages: normalized };
}

export async function generateNanoBananaImage({
  toolId = '', variantId = '', userBrief = '', referenceImages = [], quality = 'medium', aspectRatio = '4:5',
  llmConfig = DEFAULT_LLM_CONFIG, apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch, timeoutMs = 55_000, renderfulByok = null, promptOverride = null,
} = {}) {
  const tool = getNanoBananaTool(toolId);
  const validated = validateNanoBananaInput({ tool, userBrief, referenceImages });
  if (!validated.ok) return validated;

  const resolvedQuality = quality === 'high' ? 'high' : 'medium';
  const ratio = OUTPUT_SIZES[aspectRatio] ? aspectRatio : '4:5';
  const imageUrls = validated.referenceImages.map((item) => item.dataUrl);
  const promptUsed = buildNanoBananaPrompt({ tool, variantId, userBrief, aspectRatio: ratio, referenceImages: validated.referenceImages, promptOverride });
  const renderfulConfig = renderfulByok;
  if (renderfulConfig) {
    const { createRenderfulGeneration, getRenderfulGeneration } = await import('../renderful-client.mjs');
    if (!renderfulConfig.apiKey || !renderfulConfig.model) return { ok: false, status: 400, reason: 'RENDERFUL_CONFIG_INCOMPLETE', error: 'API key dan model Renderful wajib dipilih.' };
    const referenceUrls = Array.isArray(renderfulConfig.referenceUrls) ? renderfulConfig.referenceUrls.filter(Boolean) : [];
    if (imageUrls.length > 0 && referenceUrls.length !== imageUrls.length) return { ok: false, status: 400, reason: 'REFERENCE_UPLOAD_REQUIRED', error: 'Model image-to-image Renderful membutuhkan URL publik untuk setiap foto referensi.' };
    try {
      const created = await createRenderfulGeneration(renderfulConfig.apiKey, {
        type: referenceUrls.length ? 'image-to-image' : 'text-to-image',
        model: renderfulConfig.model,
        prompt: promptUsed,
        ...(referenceUrls.length ? { image_url: referenceUrls[0], ...(referenceUrls.length > 1 ? { images: referenceUrls } : {}) } : {}),
      }, fetchImpl);
      const deadline = Date.now() + Math.min(timeoutMs, 110_000);
      let task = created;
      while (task.status !== 'completed' && task.status !== 'failed') {
        if (Date.now() >= deadline) return { ok: false, status: 504, reason: 'RENDERFUL_TIMEOUT', error: 'Renderful belum selesai dalam batas waktu. Coba periksa dashboard Renderful sebelum mengirim ulang.' };
        await new Promise((resolve) => setTimeout(resolve, 2500));
        task = await getRenderfulGeneration(renderfulConfig.apiKey, created.id, fetchImpl);
      }
      if (task.status === 'failed' || !task.outputs?.[0]) return { ok: false, status: 502, reason: 'RENDERFUL_GENERATION_FAILED', error: task.error || 'Renderful gagal menghasilkan gambar.' };
      return { ok: true, imageDataUrl: task.outputs[0], promptUsed, quality: resolvedQuality, aspectRatio: ratio, size: OUTPUT_SIZES[ratio], inputMode: tool.inputMode, toolId: tool.id, variantId, creditsCost: 0, providerId: 'renderful', model: renderfulConfig.model, taskId: created.id };
    } catch (error) {
      return { ok: false, status: error?.status || 502, reason: error?.code || 'RENDERFUL_GENERATION_FAILED', error: error?.message || 'Renderful gagal menghasilkan gambar.' };
    }
  }
  const effectiveConfig = normalizeLlmConfig(llmConfig || DEFAULT_LLM_CONFIG);
  const activeModel = effectiveConfig.defaultModel || DEFAULT_LLM_CONFIG.defaultModel;
  const samplingParams = buildLlmSamplingParams({
    model: activeModel, hasVisionImages: imageUrls.length > 0,
    llmConfig: effectiveConfig, apiSurface: 'responses',
  });
  const apiRes = await callOpenAIResponsesImageTool({
    model: activeModel, geminiImageModel: resolveGeminiImageModel(effectiveConfig), samplingParams, promptText: promptUsed, imageDataUrls: imageUrls,
    size: OUTPUT_SIZES[ratio], quality: resolvedQuality,
    action: imageUrls.length > 0 ? 'edit' : 'generate', outputFormat: 'png',
    apiKey, fetchImpl, timeoutMs,
  });
  if (!apiRes.ok) return apiRes;
  return {
    ok: true, imageDataUrl: apiRes.imageDataUrl, promptUsed, quality: resolvedQuality,
    aspectRatio: ratio, size: OUTPUT_SIZES[ratio], inputMode: tool.inputMode,
    toolId: tool.id, variantId, creditsCost: NANO_BANANA_CREDIT_COSTS[resolvedQuality],
  };
}
