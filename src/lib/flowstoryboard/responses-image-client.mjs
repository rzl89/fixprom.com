/**
 * Shared OpenAI Responses API helper for image generation tools & Vision JSON inspection.
 * Strictly follows configured defaultModel (gpt-6.1-terra) without silent legacy fallbacks.
 */

import {
  shouldRetryWithoutPromptCacheKey,
  extractOpenAIUsageWithCacheMetrics,
  resolveLlmProviderFromModel,
  LOCKED_IMAGE_GENERATION_MODEL,
} from './llm-config.mjs';
import { callGeminiGenerateContent } from './gemini-api-client.mjs';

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

/**
 * Call OpenAI /v1/responses with tool_choice { type: 'image_generation' }.
 */
export async function callOpenAIResponsesImageTool({
  model: _requestedModel = LOCKED_IMAGE_GENERATION_MODEL,
  geminiImageModel: _ignoredGeminiImageModel = '',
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
}) {
  const key = String(apiKey || '').trim();
  if (!key) {
    return { ok: false, status: 500, reason: 'OPENAI_API_KEY_MISSING', error: 'API Key server belum dikonfigurasi.' };
  }
  if (typeof fetchImpl !== 'function') {
    return { ok: false, status: 500, reason: 'FETCH_UNAVAILABLE', error: 'Fetch client tidak tersedia.' };
  }

  // Strictly lock ALL Fixprom image generation to OpenAI gpt-6.1-terra only (no Gemini or alternative sub-models).
  if (key.startsWith('AIza')) {
    return {
      ok: false,
      status: 400,
      reason: 'IMAGE_MODEL_LOCKED_OPENAI',
      error:
        'Generate gambar dikunci mutlak ke model OpenAI gpt-6.1-terra sehingga wajib memakai OpenAI API Key (sk-...), bukan kunci Gemini (AIza...).',
    };
  }

  const lockedImageModel = LOCKED_IMAGE_GENERATION_MODEL;
  const userContent = [
    { type: 'input_text', text: promptText },
    ...imageDataUrls.filter(Boolean).map((url) => ({
      type: 'input_image',
      image_url: url,
      detail: 'high',
    })),
  ];

  // Lock BOTH top-level model and image_generation tool model explicitly to gpt-6.1-terra.
  // Never fall back or delegate silently to any alternative image engine.
  const requestBody = {
    model: lockedImageModel,
    ...samplingParams,
    input: [{ role: 'user', content: userContent }],
    tool_choice: { type: 'image_generation' },
    tools: [
      {
        type: 'image_generation',
        model: lockedImageModel,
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

    return { ok: true, imageDataUrl };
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

  if (resolveLlmProviderFromModel(model) === 'gemini' || key.startsWith('AIza')) {
    const targetGeminiModel =
      resolveLlmProviderFromModel(model) === 'gemini' ? model : 'gemini-2.5-flash';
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
