/**
 * Fixprom AI Vision helper powered by OpenAI GPT-6.1 Terra (with automatic gpt-4o fallback).
 * Supports both OpenAI Responses API (/v1/responses) and Chat Completions (/v1/chat/completions).
 * Enriches product (IMAGE_B) and model/character (IMAGE_A) images in a single batched call
 * to minimize token overhead and latency.
 */

import {
  DEFAULT_LLM_CONFIG,
  buildLlmSamplingParams,
  normalizeLlmConfig,
} from './llm-config.mjs';

const OPENAI_RESPONSES_ENDPOINT = 'https://api.openai.com/v1/responses';
const OPENAI_CHAT_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const PRIMARY_VISION_MODEL = 'gpt-6.1-terra';
const FALLBACK_VISION_MODEL = 'gpt-4o';
const DEFAULT_TIMEOUT_MS = 12000;
const MAX_BASE64_LENGTH = 1500000;

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^0\.0\.0\.0$/,
  /^\[?::1\]?$/,
];

/**
 * Validate whether a string is a safe base64 image data URL or public HTTPS image URL.
 */
export function isSafeVisionImageSource(source) {
  if (typeof source !== 'string') return false;
  const trimmed = source.trim();
  if (!trimmed || trimmed.length >= MAX_BASE64_LENGTH) return false;

  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(trimmed)) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (PRIVATE_HOST_PATTERNS.some((re) => re.test(parsed.hostname))) return false;
    return true;
  } catch {
    return false;
  }
}

function sanitizeText(val, maxLength = 240) {
  if (typeof val !== 'string') return '';
  const collapsed = val.replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  return collapsed.length > maxLength ? `${collapsed.slice(0, maxLength - 1)}…` : collapsed;
}

function extractResponsesOutputText(payload) {
  if (typeof payload?.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  if (!Array.isArray(payload?.output)) return '';
  const chunks = [];
  for (const item of payload.output) {
    if (!Array.isArray(item?.content)) continue;
    for (const part of item.content) {
      if ((part?.type === 'output_text' || part?.type === 'text') && typeof part?.text === 'string') {
        chunks.push(part.text);
      }
    }
  }
  return chunks.join('\n').trim();
}

function formatVisionSection(section) {
  if (!section || typeof section !== 'object') return null;
  const logos = Array.isArray(section.logos) ? section.logos.filter(Boolean).slice(0, 4) : [];
  const ocrText = sanitizeText(section.ocrText || section.ocr_text || '', 200);
  const colors = Array.isArray(section.colors) ? section.colors.filter(Boolean).slice(0, 4) : [];
  const details = sanitizeText(section.details || section.appearance || '', 260);
  const objects = Array.isArray(section.objects) ? section.objects.filter(Boolean).slice(0, 5) : [];

  const parts = [];
  if (logos.length) parts.push(`Logos/Brand: ${logos.join(', ')}`);
  if (ocrText) parts.push(`Packaging/OCR Text: "${ocrText}"`);
  if (objects.length) parts.push(`Objects: ${objects.join(', ')}`);
  if (colors.length) parts.push(`Colors: ${colors.join(', ')}`);
  if (details) parts.push(`Visual Details: ${details}`);

  const summary = parts.join(' | ');
  return {
    ok: Boolean(summary),
    logos,
    ocrText,
    objects,
    dominantColors: colors,
    details,
    summary,
  };
}

/**
 * Shared OpenAI caller supporting GPT-6.1 Terra (Responses API + Chat Completions fallback to gpt-4o).
 */
async function requestVisionAnalysis({
  systemPrompt,
  userText,
  images,
  apiKey,
  fetchImpl,
  timeoutMs,
  llmConfig = DEFAULT_LLM_CONFIG,
}) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  const normalizedConfig = normalizeLlmConfig(llmConfig);
  const responsesSampling = buildLlmSamplingParams({
    model: PRIMARY_VISION_MODEL,
    hasVisionImages: true,
    llmConfig: normalizedConfig,
    apiSurface: 'responses',
  });

  try {
    // 1. Primary: OpenAI Responses API with gpt-6.1-terra (detail: "high" caps patch budget at 2,500)
    const responsesBody = {
      model: PRIMARY_VISION_MODEL,
      ...responsesSampling,
      max_output_tokens: 550,
      text: { format: { type: 'json_object' } },
      input: [
        {
          role: 'system',
          content: [{ type: 'input_text', text: systemPrompt }],
        },
        {
          role: 'user',
          content: [
            { type: 'input_text', text: userText },
            ...images.map((img) => ({
              type: 'input_image',
              image_url: img.url,
              detail: 'high',
            })),
          ],
        },
      ],
    };

    let response = await fetchImpl(OPENAI_RESPONSES_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      ...(controller ? { signal: controller.signal } : {}),
      body: JSON.stringify(responsesBody),
    });

    if (response.ok) {
      const payload = await response.json().catch(() => ({}));
      const rawText = extractResponsesOutputText(payload);
      return {
        ok: true,
        rawText,
        usage: {
          inputTokens: payload?.usage?.input_tokens || 0,
          outputTokens: payload?.usage?.output_tokens || 0,
          totalTokens: payload?.usage?.total_tokens || 0,
        },
      };
    }

    // 2. Fallback: Chat Completions with gpt-4o if primary model/endpoint returns 400/404
    if (response.status === 400 || response.status === 404) {
      const chatBody = {
        model: FALLBACK_VISION_MODEL,
        temperature: normalizedConfig.visionTemperature,
        max_tokens: 550,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'text', text: userText },
              ...images.map((img) => ({
                type: 'image_url',
                image_url: { url: img.url, detail: 'high' },
              })),
            ],
          },
        ],
      };

      response = await fetchImpl(OPENAI_CHAT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        ...(controller ? { signal: controller.signal } : {}),
        body: JSON.stringify(chatBody),
      });

      const chatPayload = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          ok: false,
          reason: `VISION_HTTP_${response.status}`,
          error: chatPayload?.error?.message || `HTTP ${response.status}`,
        };
      }
      return {
        ok: true,
        rawText: chatPayload?.choices?.[0]?.message?.content || '',
        usage: {
          inputTokens: chatPayload?.usage?.prompt_tokens || 0,
          outputTokens: chatPayload?.usage?.completion_tokens || 0,
          totalTokens: chatPayload?.usage?.total_tokens || 0,
        },
      };
    }

    const errPayload = await response.json().catch(() => ({}));
    return {
      ok: false,
      reason: `VISION_HTTP_${response.status}`,
      error: errPayload?.error?.message || `HTTP ${response.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      reason: err?.name === 'AbortError' ? 'VISION_TIMEOUT' : 'VISION_NETWORK_ERROR',
      error: err?.message || 'Vision request failed',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Analyze IMAGE_B (product) and/or IMAGE_A (model/character) in a single batched AI Vision call.
 * Never throws; returns `{ used: false, combinedNotes: '' }` if key is missing or images invalid.
 */
export async function enrichVisionAttachments({
  productImage = '',
  modelImage = '',
  apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  llmConfig = DEFAULT_LLM_CONFIG,
} = {}) {
  const key = String(apiKey || '').trim();
  const hasProduct = isSafeVisionImageSource(productImage);
  const hasModel = isSafeVisionImageSource(modelImage);

  if (!key || typeof fetchImpl !== 'function' || (!hasProduct && !hasModel)) {
    return {
      used: false,
      reason: !key ? 'OPENAI_API_KEY_MISSING' : !hasProduct && !hasModel ? 'INVALID_IMAGE_SOURCE' : 'FETCH_UNAVAILABLE',
      product: null,
      model: null,
      combinedNotes: '',
      usage: null,
    };
  }

  const images = [];
  if (hasProduct) images.push({ role: 'product', label: 'Image 1 = IMAGE_B (Product / Packaging / Outfit)', url: productImage.trim() });
  if (hasModel) images.push({ role: 'model', label: `Image ${images.length + 1} = IMAGE_A (Model / Character / Presenter)`, url: modelImage.trim() });

  const systemPrompt =
    'You are an exact visual extraction engine for video storyboards. Return ONLY a concise JSON object with keys "product" and "model" (omit or set null if not provided). Each object has: "logos": string[], "ocrText": string (verbatim packaging/label text), "objects": string[], "colors": string[] (hex codes like #RRGGBB), "details": string (shape, material, facial features, hairstyle, age range, outfit). Be strictly factual.';
  const userText = `Extract exact visual details for:\n${images.map((i) => `- ${i.label}`).join('\n')}`;

  const result = await requestVisionAnalysis({
    systemPrompt,
    userText,
    images,
    apiKey: key,
    fetchImpl,
    timeoutMs,
    llmConfig,
  });

  if (!result.ok) {
    return {
      used: false,
      reason: result.reason,
      error: result.error || '',
      product: null,
      model: null,
      combinedNotes: '',
      usage: null,
    };
  }

  let parsed = {};
  try {
    parsed = JSON.parse(result.rawText || '{}');
  } catch {
    return {
      used: false,
      reason: 'VISION_PARSE_ERROR',
      product: null,
      model: null,
      combinedNotes: '',
      usage: result.usage || null,
    };
  }

  const productSection = hasProduct ? formatVisionSection(parsed?.product || parsed) : null;
  const modelSection = hasModel ? formatVisionSection(parsed?.model || (!hasProduct ? parsed : null)) : null;

  const notes = [];
  if (productSection?.ok) notes.push(`IMAGE_B (Product — AI Vision): ${productSection.summary}`);
  if (modelSection?.ok) notes.push(`IMAGE_A (Model — AI Vision): ${modelSection.summary}`);

  return {
    used: Boolean(productSection?.ok || modelSection?.ok),
    reason: productSection?.ok || modelSection?.ok ? 'OK' : 'NO_ANNOTATIONS',
    product: productSection,
    model: modelSection,
    combinedNotes: notes.join(' || '),
    usage: result.usage || null,
  };
}
