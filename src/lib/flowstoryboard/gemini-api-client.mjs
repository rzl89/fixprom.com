/**
 * Fixprom — Google Gemini API Adapter (Native REST v1beta)
 *
 * Powers Full Gemini API mode (Text, JSON, Vision, Storyboard, Render Gambar,
 * Outfit 3QV, Packshot Studio, AI Image Tools) using Gemini API Key (`AQ.` or `AIza...`)
 * configured in Admin Panel or `GEMINI_API_KEY`.
 */

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

const ASPECT_RATIO_TOKEN_MAP = Object.freeze({
  '1024x1024': '1:1',
  '1536x1024': '16:9',
  '1024x1536': '9:16',
  '1:1': '1:1',
  '4:5': '3:4',
  '3:4': '3:4',
  '4:3': '4:3',
  '9:16': '9:16',
  '16:9': '16:9',
});

export function resolveGeminiAspectRatio(sizeOrRatio = '9:16') {
  const clean = String(sizeOrRatio || '').trim();
  return ASPECT_RATIO_TOKEN_MAP[clean] || '9:16';
}

function parseDataUrlParts(rawUrl = '') {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  const match = /^data:(image\/(png|jpeg|jpg|webp|gif));base64,([a-z0-9+/=\s]+)$/i.exec(trimmed);
  if (!match) return null;
  const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const data = match[3].replace(/\s+/g, '');
  if (!data) return null;
  return { mimeType, data };
}

/**
 * Formats Google Gemini HTTP errors into clear, actionable Bahasa Indonesia messages,
 * highlighting Free-Tier rate limits or billing requirements on image generation.
 */
function redactGeminiCredential(value) {
  return String(value || '').replace(/(?:AIza|AQ\.)[A-Za-z0-9_-]{12,}/g, '[REDACTED]');
}

export function formatGeminiApiError(status, rawMessage = '', isImageGeneration = false) {
  const msg = redactGeminiCredential(rawMessage).trim();
  const code = Number(status) || 500;
  const isQuotaOrBilling =
    code === 429 ||
    /RESOURCE_EXHAUSTED|quota|rate[_\s-]*limit|limit:\s*0|billing|free[_\s-]*tier|enabled\s+for\s+billing/i.test(
      msg
    );
  const isAuthErr =
    code === 401 ||
    (code === 403 && !isQuotaOrBilling) ||
    /API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(msg);

  if (isImageGeneration && (isQuotaOrBilling || (code === 400 && /image|modality|free/i.test(msg)))) {
    return `Generate gambar dengan Gemini API Free ditolak oleh Google (kuota render gambar plan gratis = 0 atau limit harian/menit tercapai; detail: ${msg || `HTTP ${code}`}). Aktifkan billing di Google AI Studio atau pilih model OpenAI di dropdown Admin Panel.`;
  }
  if (isAuthErr) {
    return `API Key Gemini ditolak oleh Google (${msg || `HTTP ${code}`}). Periksa kembali kunci Gemini (AQ. atau AIza...) di Admin Panel.`;
  }
  if (isQuotaOrBilling) {
    return `Kuota atau batas permintaan (rate limit) Gemini API sementara tercapai (${msg || `HTTP ${code}`}). Tunggu beberapa saat atau gunakan model gemini-3.5-flash-lite.`;
  }
  return msg ? `Gemini API error (HTTP ${code}): ${msg}` : `Gemini API gagal merespons (HTTP ${code}).`;
}

/**
 * Converts OpenAI-style messages array (system/user/assistant, text + image_url)
 * into Gemini `systemInstruction` + `contents`.
 */
export function convertMessagesToGeminiPayload({
  messages = [],
  temperature = 0.75,
  jsonMode = true,
  maxOutputTokens,
} = {}) {
  const systemTexts = [];
  const contents = [];

  for (const msg of Array.isArray(messages) ? messages : []) {
    if (!msg || typeof msg !== 'object') continue;
    const role = String(msg.role || 'user').toLowerCase();
    const parts = [];

    if (typeof msg.content === 'string') {
      if (msg.content.trim()) {
        parts.push({ text: msg.content });
      }
    } else if (Array.isArray(msg.content)) {
      for (const item of msg.content) {
        if (!item || typeof item !== 'object') continue;
        if ((item.type === 'text' || item.type === 'input_text') && typeof item.text === 'string' && item.text.trim()) {
          parts.push({ text: item.text });
        } else if (item.type === 'image_url' || item.type === 'input_image') {
          const url = typeof item.image_url === 'string' ? item.image_url : item.image_url?.url || '';
          const parsedImg = parseDataUrlParts(url);
          if (parsedImg) {
            parts.push({
              inlineData: {
                mimeType: parsedImg.mimeType,
                data: parsedImg.data,
              },
            });
          } else if (url && url.startsWith('https://')) {
            parts.push({ text: `[Reference Image URL: ${url}]` });
          }
        }
      }
    }

    if (parts.length === 0) continue;

    if (role === 'system' || role === 'developer') {
      for (const p of parts) {
        if (p.text) systemTexts.push(p.text);
      }
      continue;
    }

    contents.push({
      role: role === 'assistant' || role === 'model' ? 'model' : 'user',
      parts,
    });
  }

  const clampedTemp = Number.isFinite(Number(temperature))
    ? Math.min(2, Math.max(0, Number(temperature)))
    : 0.75;

  const generationConfig = {
    temperature: clampedTemp,
    ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    ...(Number.isFinite(Number(maxOutputTokens)) && Number(maxOutputTokens) > 0
      ? { maxOutputTokens: Math.round(Number(maxOutputTokens)) }
      : {}),
  };

  return {
    ...(systemTexts.length > 0
      ? { systemInstruction: { parts: [{ text: systemTexts.join('\n\n') }] } }
      : {}),
    contents: contents.length > 0 ? contents : [{ role: 'user', parts: [{ text: 'Proceed.' }] }],
    generationConfig,
  };
}

/**
 * Escapes raw unescaped control characters (U+0000..U+001F) inside JSON string literals
 * while preserving valid escape sequences and whitespace outside strings.
 */
export function sanitizeJsonStringControlChars(rawText = '') {
  const text = String(rawText || '');
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        out += ch;
        inString = false;
        continue;
      }
      const code = ch.charCodeAt(0);
      if (code < 0x20) {
        if (ch === '\n') out += '\\n';
        else if (ch === '\r') out += '\\r';
        else if (ch === '\t') out += '\\t';
        else out += `\\u${code.toString(16).padStart(4, '0')}`;
        continue;
      }
      out += ch;
    } else {
      if (ch === '"') inString = true;
      out += ch;
    }
  }
  return out;
}

/**
 * Parses JSON returned by an LLM (Gemini/OpenAI), stripping accidental markdown code
 * fences and repairing unescaped control characters inside string literals.
 */
export function parseSafeLlmJson(rawText = '') {
  let cleaned = String(rawText || '').trim();
  const fenceMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(cleaned);
  if (fenceMatch) cleaned = fenceMatch[1].trim();
  try {
    return JSON.parse(cleaned);
  } catch (firstErr) {
    const sanitized = sanitizeJsonStringControlChars(cleaned);
    try {
      return JSON.parse(sanitized);
    } catch {
      const start = sanitized.indexOf('{');
      const end = sanitized.lastIndexOf('}');
      if (start !== -1 && end > start) {
        return JSON.parse(sanitized.slice(start, end + 1));
      }
      throw firstErr;
    }
  }
}

/**
 * Calls Google Gemini `:generateContent` for Text, JSON, or Multimodal Vision tasks.
 */
export async function callGeminiGenerateContent({
  model = 'gemini-helium',
  messages = [],
  temperature = 0.75,
  jsonMode = true,
  maxOutputTokens,
  apiKey = '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 120_000,
} = {}) {
  const key = String(apiKey || '').trim();
  if (!key) {
    return {
      ok: false,
      status: 500,
      reason: 'GEMINI_API_KEY_MISSING',
      error: 'API Key Gemini belum diatur di Admin Panel (atau env GEMINI_API_KEY).',
    };
  }
  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      status: 500,
      reason: 'FETCH_UNAVAILABLE',
      error: 'Fetch client tidak tersedia.',
    };
  }

  const targetModel = String(model || 'gemini-helium').trim();
  const payload = convertMessagesToGeminiPayload({
    messages,
    temperature,
    jsonMode,
    maxOutputTokens,
  });

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const endpoint = `${GEMINI_API_BASE}/models/${encodeURIComponent(targetModel)}:generateContent`;
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      ...(controller ? { signal: controller.signal } : {}),
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const rawErrMsg = redactGeminiCredential(data?.error?.message || `HTTP ${response.status}`);
      return {
        ok: false,
        status: response.status,
        reason: `GEMINI_HTTP_${response.status}`,
        rawErrorMessage: rawErrMsg,
        error: formatGeminiApiError(response.status, rawErrMsg, false),
      };
    }

    const candidate = Array.isArray(data?.candidates) ? data.candidates[0] : null;
    const textParts = Array.isArray(candidate?.content?.parts)
      ? candidate.content.parts
          .filter((p) => typeof p?.text === 'string' && !p?.thought)
          .map((p) => p.text)
      : [];
    const rawContent = textParts.join('\n').trim();
    const content = jsonMode && rawContent ? sanitizeJsonStringControlChars(rawContent) : rawContent;

    if (!content) {
      const finishReason = candidate?.finishReason || data?.promptFeedback?.blockReason || 'EMPTY_OUTPUT';
      return {
        ok: false,
        status: 502,
        reason: `GEMINI_${finishReason}`,
        error:
          finishReason === 'SAFETY'
            ? 'Respons dibatasi filter keamanan Gemini. Sesuaikan deskripsi lalu coba ulang.'
            : `Gemini tidak mengembalikan output teks (${finishReason}).`,
      };
    }

    const usageMeta = data?.usageMetadata || {};
    const promptTokens = Number(usageMeta.promptTokenCount || 0) || 0;
    const completionTokens = Number(usageMeta.candidatesTokenCount || 0) || 0;
    const cachedTokens = Number(usageMeta.cachedContentTokenCount || 0) || 0;

    return {
      ok: true,
      status: 200,
      content,
      modelUsed: data?.modelVersion || targetModel,
      usage: {
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        total_tokens: Number(usageMeta.totalTokenCount || promptTokens + completionTokens) || 0,
        cached_tokens: cachedTokens,
        cache_hit_percent:
          promptTokens > 0 ? Math.round((cachedTokens / promptTokens) * 1000) / 10 : 0,
      },
    };
  } catch (err) {
    return {
      ok: false,
      status: err?.name === 'AbortError' ? 504 : 500,
      reason: err?.name === 'AbortError' ? 'GEMINI_TIMEOUT' : 'GEMINI_NETWORK_ERROR',
      error:
        err?.name === 'AbortError'
          ? `Gemini API tidak merespons dalam ${Math.round(timeoutMs / 1000)} detik.`
          : redactGeminiCredential(err?.message) || 'Gagal menghubungi server Gemini API.',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Calls Google Gemini Image Generation (`gemini-3.1-flash-lite-image` / Nano Banana 3 / legacy `gemini-2.5-flash-image`)
 * with optional input reference images for edits, Outfit 3QV, Packshots, and Storyboard grids.
 */
export async function callGeminiImageGeneration({
  model = 'gemini-3.1-flash-lite-image',
  promptText = '',
  imageDataUrls = [],
  size = '9:16',
  apiKey = '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 150_000,
} = {}) {
  const key = String(apiKey || '').trim();
  if (!key) {
    return {
      ok: false,
      status: 500,
      reason: 'GEMINI_API_KEY_MISSING',
      error: 'API Key Gemini belum diatur di Admin Panel (atau env GEMINI_API_KEY).',
    };
  }
  if (typeof fetchImpl !== 'function') {
    return {
      ok: false,
      status: 500,
      reason: 'FETCH_UNAVAILABLE',
      error: 'Fetch client tidak tersedia.',
    };
  }

  const targetModel = String(model || 'gemini-3.1-flash-lite-image').trim();
  const aspectRatio = resolveGeminiAspectRatio(size);
  const parts = [{ text: String(promptText || '').trim() }];

  for (const rawUrl of Array.isArray(imageDataUrls) ? imageDataUrls : []) {
    const parsed = parseDataUrlParts(rawUrl);
    if (parsed) {
      parts.push({
        inlineData: {
          mimeType: parsed.mimeType,
          data: parsed.data,
        },
      });
    }
  }

  const endpoint = `${GEMINI_API_BASE}/models/${encodeURIComponent(targetModel)}:generateContent`;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  const sendImageReq = async (includeImageConfig) => {
    const body = {
      contents: [{ role: 'user', parts }],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        ...(includeImageConfig ? { imageConfig: { aspectRatio } } : {}),
      },
    };
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      ...(controller ? { signal: controller.signal } : {}),
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    return { response, data };
  };

  try {
    let { response, data } = await sendImageReq(true);
    if (
      !response.ok &&
      response.status === 400 &&
      /imageConfig|aspectRatio|Unknown name/i.test(String(data?.error?.message || ''))
    ) {
      ({ response, data } = await sendImageReq(false));
    }

    if (!response.ok) {
      const rawErrMsg = redactGeminiCredential(data?.error?.message || `HTTP ${response.status}`);
      const isQuotaOrBilling =
        response.status === 429 ||
        response.status === 403 ||
        /quota|billing|limit:\s*0|RESOURCE_EXHAUSTED/i.test(rawErrMsg);
      return {
        ok: false,
        status: response.status,
        reason: isQuotaOrBilling ? 'GEMINI_IMAGE_QUOTA_OR_BILLING' : `GEMINI_IMAGE_HTTP_${response.status}`,
        error: formatGeminiApiError(response.status, rawErrMsg, true),
      };
    }

    const candParts = Array.isArray(data?.candidates?.[0]?.content?.parts)
      ? data.candidates[0].content.parts
      : [];
    const imagePart = candParts.find((p) => p?.inlineData?.data);
    if (!imagePart?.inlineData?.data) {
      const finishReason = data?.candidates?.[0]?.finishReason || 'EMPTY_IMAGE_RESULT';
      return {
        ok: false,
        status: 502,
        reason: `GEMINI_${finishReason}`,
        error: `Gemini tidak mengembalikan data gambar (${finishReason}). Pastikan model gambar Gemini aktif di AI Studio.`,
      };
    }

    const mimeType = imagePart.inlineData.mimeType || 'image/png';
    return {
      ok: true,
      imageDataUrl: `data:${mimeType};base64,${imagePart.inlineData.data}`,
      modelUsed: data?.modelVersion || targetModel,
    };
  } catch (err) {
    return {
      ok: false,
      status: err?.name === 'AbortError' ? 504 : 500,
      reason: err?.name === 'AbortError' ? 'GEMINI_IMAGE_TIMEOUT' : 'GEMINI_IMAGE_NETWORK_ERROR',
      error: redactGeminiCredential(err?.message) || 'Terjadi gangguan jaringan saat memproses gambar di Gemini API.',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
