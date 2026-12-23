/**
 * Shared OpenAI Responses API helper for image generation tools & Vision JSON inspection.
 * Keeps the configured main model. Storyboard calls can recover an inaccessible image tool model.
 */

import {
  shouldRetryWithoutPromptCacheKey,
  extractOpenAIUsageWithCacheMetrics,
  resolveLlmProviderForKey,
  resolveLlmModelForKey,
  resolveGeminiImageModel,
} from './llm-config.mjs';
import {
  callGeminiGenerateContent,
  callGeminiImageGeneration,
} from './gemini-api-client.mjs';

const OPENAI_RESPONSES_ENDPOINT = 'https://api.openai.com/v1/responses';
const MAX_IMAGE_DATAURL_LEN = 2_500_000;
const DEFAULT_IMAGE_TIMEOUT_MS = 150_000;
const DEFAULT_VISION_TIMEOUT_MS = 60_000;

/**
 * Validate and normalize a safe base64 image data URL.
 */
export function extractSafeImageDataUrl(dataUrl, maxLen = MAX_IMAGE_DATAURL_LEN) {
  if (typeof dataUrl !== 'string') return null;
  const trimmed = dataUrl.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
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

/**
 * Convert an ArrayBuffer into base64 safely across Node and browser runtimes.
 */
export function arrayBufferToBase64(arrayBuffer) {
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
 * Extract plain/JSON text from an OpenAI /v1/responses payload.
 */
export function extractResponsesText(payload) {
  if (!payload || typeof payload !== 'object') return '';
  if (typeof payload.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  const chunks = [];
  if (Array.isArray(payload.output)) {
    for (const item of payload.output) {
      if (item?.type === 'message' && Array.isArray(item.content)) {
        for (const c of item.content) {
          if (typeof c?.text === 'string' && c.text.trim()) {
            chunks.push(c.text.trim());
          }
        }
      }
    }
  }
  return chunks.join('\n').trim();
}

// Providers can return a different raster format than the requested output_format.
// Inspect only the small file header; do not re-encode the provider's original bytes.
function detectRasterMime(base64) {
  try {
    const header = atob(base64.replace(/\s+/g, '').slice(0, 16));
    if (header.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
    if (header.startsWith('\xff\xd8\xff')) return 'image/jpeg';
    if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP') return 'image/webp';
    if (header.startsWith('GIF87a') || header.startsWith('GIF89a')) return 'image/gif';
  } catch {
    // Unrecognized header is handled before the storyboard can be settled.
  }
  return '';
}

// A mainline Responses model may be available while the automatically selected
// image tool model is not. Retry only a definite access rejection for that tool.
function deniedImageModel(status, error) {
  if (![400, 403, 404].includes(status)) return '';
  const message = String(error?.message || '');
  if (/moderation|safety|policy|quota|billing|verification/i.test(message + ' ' + error?.code)) return '';
  if (error?.code !== 'model_not_found' &&
      !/does not have access to (?:the )?model|do not have access to|model .*does not exist/i.test(message)) return '';
  return message.match(/\bgpt-image-[a-z0-9.-]+/i)?.[0]?.replace(/\.$/, '') || '';
}

/**
 * Call OpenAI /v1/responses with tool_choice { type: 'image_generation' }.
 */
export async function callOpenAIResponsesImageTool({
  model = 'gpt-6.1-terra',
  geminiImageModel = '',
  samplingParams = {},
  promptText = '',
  imageDataUrls = [],
  size = '1024x1024',
  quality = 'medium',
  action = 'edit',
  outputFormat = 'png',
  apiKey = '',
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_IMAGE_TIMEOUT_MS,
  recoverStoryboardModel = false,
}) {
  const key = String(apiKey || '').trim();
  if (!key) {
    return { ok: false, status: 500, reason: 'OPENAI_API_KEY_MISSING', error: 'API Key server belum dikonfigurasi.' };
  }
  if (typeof fetchImpl !== 'function') {
    return { ok: false, status: 500, reason: 'FETCH_UNAVAILABLE', error: 'Fetch client tidak tersedia.' };
  }

  model = resolveLlmModelForKey(model, key);
  if (resolveLlmProviderForKey(model, key) === 'gemini') {
    const resolvedGemImgModel =
      String(geminiImageModel || '').trim() ||
      resolveGeminiImageModel({ defaultModel: model });
    return await callGeminiImageGeneration({
      model: resolvedGemImgModel,
      promptText,
      imageDataUrls,
      size,
      apiKey: key,
      fetchImpl,
      timeoutMs,
    });
  }

  const userContent = [
    { type: 'input_text', text: promptText },
    ...imageDataUrls.filter(Boolean).map((url) => ({
      type: 'input_image',
      image_url: url,
      detail: 'high',
    })),
  ];

  // Use the default image tool on the first request, including reference edits.
  const requestBody = {
    model,
    ...samplingParams,
    input: [{ role: 'user', content: userContent }],
    tool_choice: { type: 'image_generation' },
    tools: [
      {
        type: 'image_generation',
        action,
        size,
        quality,
        output_format: outputFormat,
      },
    ],
  };

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const send = async (toolModel) => {
      const body = toolModel
        ? { ...requestBody, tools: [{ ...requestBody.tools[0], model: toolModel }] }
        : requestBody;
      const response = await fetchImpl(OPENAI_RESPONSES_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        ...(controller ? { signal: controller.signal } : {}),
        body: JSON.stringify(body),
      });
      return { response, payload: await response.json().catch(() => ({})) };
    };

    let { response, payload } = await send();
    let selectedImageModel;
    if (recoverStoryboardModel) {
      const unavailable = new Set();
      for (const candidate of ['gpt-image-2.5-sunburst', 'gpt-image-2']) {
        const denied = deniedImageModel(response.status, payload?.error);
        if (!denied) break;
        unavailable.add(denied);
        if (unavailable.has(candidate)) continue;
        selectedImageModel = candidate;
        ({ response, payload } = await send(candidate));
      }
      if (deniedImageModel(response.status, payload?.error)) {
        return {
          ok: false, status: response.status, reason: 'STORYBOARD_IMAGE_MODEL_UNAVAILABLE',
          error: 'Proyek API yang digunakan untuk gambar belum mendapat akses ke model render. Periksa izin model pada kunci API gambar. Naskah dan prompt tetap tersedia.',
        };
      }
    }
    if (!response.ok) {
      if (recoverStoryboardModel && /safety|moderation|content_policy/i.test(
        String(payload?.error?.code || '') + ' ' + String(payload?.error?.message || '')
      )) {
        return { ok: false, status: 400, reason: 'STORYBOARD_IMAGE_POLICY', error: 'Penyedia gambar menolak konten. Periksa kembali deskripsi dan foto referensi.' };
      }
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
    const resolvedMime = (() => {
      const fmt = String(outputFormat || 'png').trim().toLowerCase();
      if (fmt === 'jpg' || fmt === 'jpeg') return 'image/jpeg';
      if (fmt === 'webp') return 'image/webp';
      return 'image/png';
    })();
    let imageDataUrl = rawResult
      ? (rawResult.startsWith('data:image/') || rawResult.startsWith('http')
        ? rawResult
        : `data:${resolvedMime};base64,${rawResult}`)
      : '';

    if (rawResult && !rawResult.startsWith('http')) {
      const embedded = /^data:image\/[a-z0-9.+-]+;base64,([\s\S]+)$/i.exec(rawResult);
      const encoded = embedded?.[1] || (rawResult.startsWith('data:') ? '' : rawResult);
      const actualMime = detectRasterMime(encoded);
      if (actualMime) {
        imageDataUrl = `data:${actualMime};base64,${encoded}`;
      } else if (recoverStoryboardModel) {
        return {
          ok: false, status: 502, reason: 'INVALID_IMAGE_RESULT',
          error: 'Penyedia gambar mengembalikan format gambar yang tidak dikenali.',
        };
      }
    }

    if (!imageDataUrl) {
      return {
        ok: false,
        status: 502,
        reason: 'EMPTY_IMAGE_RESULT',
        error: 'Server gambar tidak mengembalikan output gambar.',
      };
    }

    return { ok: true, imageDataUrl, ...(selectedImageModel && { imageModel: selectedImageModel }) };
  } catch (err) {
    return {
      ok: false,
      status: err?.name === 'AbortError' ? 504 : 500,
      reason: err?.name === 'AbortError' ? 'IMAGE_EDIT_TIMEOUT' : 'IMAGE_EDIT_NETWORK_ERROR',
      error:
        err?.name === 'AbortError'
          ? `Server gambar melewati batas waktu (${Math.round(timeoutMs / 1000)} detik). Naskah tetap aman; silakan coba render ulang.`
          : err?.message || 'Terjadi gangguan jaringan saat memproses gambar.',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Call OpenAI /v1/responses expecting JSON output (used by Vision QA Inspector).
 */
export async function callOpenAIResponsesJson({
  model = 'gpt-6.1-terra',
  samplingParams = {},
  systemPrompt = '',
  userContentParts = [],
  maxOutputTokens = 700,
  promptCacheKey,
  apiKey = '',
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_VISION_TIMEOUT_MS,
}) {
  const key = String(apiKey || '').trim();
  if (!key) {
    return { ok: false, status: 500, reason: 'OPENAI_API_KEY_MISSING', error: 'API Key server belum dikonfigurasi.' };
  }
  if (typeof fetchImpl !== 'function') {
    return { ok: false, status: 500, reason: 'FETCH_UNAVAILABLE', error: 'Fetch client tidak tersedia.' };
  }

  model = resolveLlmModelForKey(model, key);
  if (resolveLlmProviderForKey(model, key) === 'gemini') {
    const targetGeminiModel = model;
    const gemMessages = [
      ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
      { role: 'user', content: userContentParts },
    ];
    const gemRes = await callGeminiGenerateContent({
      model: targetGeminiModel,
      messages: gemMessages,
      temperature: Number(samplingParams?.temperature ?? 0.15),
      jsonMode: true,
      maxOutputTokens,
      apiKey: key,
      fetchImpl,
      timeoutMs,
    });
    if (!gemRes.ok) return gemRes;
    try {
      const cleaned = String(gemRes.content || '')
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
      return {
        ok: true,
        data: JSON.parse(cleaned),
        rawText: gemRes.content,
        usage: gemRes.usage,
        modelUsed: gemRes.modelUsed,
      };
    } catch (err) {
      return {
        ok: false,
        status: 502,
        reason: 'GEMINI_VISION_PARSE_ERROR',
        error: err?.message || 'Respons Vision QA Gemini bukan JSON valid.',
      };
    }
  }

  const input = [];
  if (systemPrompt) {
    input.push({
      role: 'system',
      content: [{ type: 'input_text', text: systemPrompt }],
    });
  }
  input.push({
    role: 'user',
    content: userContentParts,
  });

  const requestBody = {
    model,
    ...samplingParams,
    ...(promptCacheKey ? { prompt_cache_key: promptCacheKey } : {}),
    max_output_tokens: maxOutputTokens,
    text: { format: { type: 'json_object' } },
    input,
  };

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const sendReq = (bodyObj) =>
      fetchImpl(OPENAI_RESPONSES_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        ...(controller ? { signal: controller.signal } : {}),
        body: JSON.stringify(bodyObj),
      });

    let response = await sendReq(requestBody);
    let payload = await response.json().catch(() => ({}));
    if (!response.ok && requestBody.prompt_cache_key && shouldRetryWithoutPromptCacheKey(response.status, payload?.error?.message)) {
      const retryBody = { ...requestBody };
      delete retryBody.prompt_cache_key;
      response = await sendReq(retryBody);
      payload = await response.json().catch(() => ({}));
    }
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        reason: `VISION_QA_HTTP_${response.status}`,
        error: payload?.error?.message || `Vision QA gagal (HTTP ${response.status}).`,
      };
    }

    const rawText = extractResponsesText(payload);
    if (!rawText) {
      return {
        ok: false,
        status: 502,
        reason: 'EMPTY_QA_RESPONSE',
        error: 'Vision QA tidak mengembalikan respons JSON.',
      };
    }

    const cleanedJson = rawText.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
    const parsed = JSON.parse(cleanedJson);
    return {
      ok: true,
      data: parsed,
      rawText,
      usage: extractOpenAIUsageWithCacheMetrics(payload?.usage),
    };
  } catch (err) {
    return {
      ok: false,
      status: err?.name === 'AbortError' ? 504 : 500,
      reason: err?.name === 'AbortError' ? 'VISION_QA_TIMEOUT' : 'VISION_QA_ERROR',
      error: err?.message || 'Gagal menjalankan analisis Vision QA.',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
