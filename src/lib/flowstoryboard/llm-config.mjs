/**
 * Fixprom — Centralized LLM & Vision Anti-Hallucination Configuration
 * Shared between Admin Panel (Supabase system_settings `llm_config`),
 * Web AI Gateway (/api/generate), MCP/API (/api/v1-tools), AI Vision, and Fashion Studio.
 */

export const LLM_CONFIG_SETTINGS_KEY = 'llm_config';

export const LLM_PROVIDER_CATALOG = Object.freeze([
  {
    id: 'gemini-helium',
    provider: 'gemini',
    label: 'Google Gemini Helium (Free Tier · Cepat & Default)',
    badge: 'Gemini Free',
    description: 'Tersedia di Free Tier. Model flagship cepat dan hemat (~40% lebih ringkas output) untuk Ide, Storyboard, dan Vision.',
  },
  {
    id: 'gemini-3.5-flash-lite',
    provider: 'gemini',
    label: 'Google Gemini 3.5 Flash-Lite (Free Tier · Hemat Kuota)',
    badge: 'Gemini Free',
    description: 'Tersedia di Free Tier. Paling ringan dan cepat untuk kuota tinggi.',
  },
  {
    id: 'gemini-4-neon',
    provider: 'gemini',
    label: 'Google Gemini 4 Neon (Paid Tier · Intelligence Seimbang)',
    badge: 'Paid Only',
    description: 'Memerlukan billing/Paid Tier di Google AI Studio. Keseimbangan kecerdasan frontier dan kecepatan.',
  },
  {
    id: 'gemini-4-carbon',
    provider: 'gemini',
    label: 'Google Gemini 4 Carbon (Paid Tier · Deep Reasoning)',
    badge: 'Paid Only',
    description: 'Memerlukan billing/Paid Tier di Google AI Studio. Penalaran mendalam untuk naskah kompleks.',
  },
  {
    id: 'gpt-6.1-terra',
    provider: 'openai',
    label: 'OpenAI GPT-6.1 Terra (Default OpenAI + Prompt Caching)',
    badge: 'OpenAI',
    description: 'Model utama OpenAI dengan KV Prompt Cache & Render Gambar Responses API.',
  },
  {
    id: 'gpt-6-luna',
    provider: 'openai',
    label: 'OpenAI GPT-6 Luna (Reasoning)',
    badge: 'OpenAI',
    description: 'Model reasoning mendalam OpenAI.',
  },
  {
    id: 'gpt-4o',
    provider: 'openai',
    label: 'OpenAI GPT-4o (Stabil)',
    badge: 'OpenAI',
    description: 'Model serbaguna OpenAI yang cepat & stabil.',
  },
  {
    id: 'gpt-4o-mini',
    provider: 'openai',
    label: 'OpenAI GPT-4o Mini (Hemat)',
    badge: 'OpenAI',
    description: 'Opsi ekonomis OpenAI.',
  },
  {
    id: 'o3-mini',
    provider: 'openai',
    label: 'OpenAI o3-mini (Reasoning)',
    badge: 'OpenAI',
    description: 'Analitik reasoning OpenAI.',
  },
]);

export const GEMINI_IMAGE_MODELS = Object.freeze([
  {
    id: 'gemini-3.1-flash-lite-image',
    label: 'Gemini 3.1 Flash-Lite Image (Default Gambar Terbaru)',
  },
  {
    id: 'gemini-nano-banana-3',
    label: 'Nano Banana 3 (Gemini 3 Pro Image — Kualitas Tinggi)',
  },
  {
    id: 'gemini-2.5-flash-image',
    label: 'Gemini 2.5 Flash Image (Legacy — shutdown 15 Mar 2027)',
  },
]);

export const OPENAI_IMAGE_MODELS = Object.freeze([
  {
    id: 'gpt-image-2.6-sunburst',
    label: 'OpenAI GPT Image 2.6 Sunburst',
  },
  {
    id: 'gpt-image-2.5-sunburst',
    label: 'OpenAI GPT Image 2.5 Sunburst',
  },
  {
    id: 'gpt-image-2',
    label: 'OpenAI GPT Image 2',
  },
]);

export function resolveLlmProviderFromModel(model = '') {
  const clean = String(model || '').trim().toLowerCase();
  if (clean.startsWith('gemini-') || clean.startsWith('models/gemini-')) {
    return 'gemini';
  }
  return 'openai';
}

// Classify by prefix even before format validation, so malformed Gemini keys are never sent to OpenAI.
export function isGeminiApiKey(apiKey = '') {
  const key = String(apiKey || '').trim();
  return key.startsWith('AIza') || key.startsWith('AQ.');
}

export function isValidGeminiApiKeyFormat(apiKey = '') {
  return /^(?:AIza|AQ\.)[A-Za-z0-9_-]{20,250}$/.test(String(apiKey || '').trim());
}

export function resolveLlmProviderForKey(model = '', apiKey = '') {
  if (isGeminiApiKey(apiKey)) return 'gemini';
  if (String(apiKey || '').trim().startsWith('sk-')) return 'openai';
  return resolveLlmProviderFromModel(model);
}

// A caller supplying a key for a different provider needs a compatible model,
// never a request containing their key sent to the other provider.
export function resolveLlmModelForKey(model = '', apiKey = '') {
  const configured = String(model || '').trim() || 'gpt-6.1-terra';
  const provider = resolveLlmProviderForKey(configured, apiKey);
  if (provider !== resolveLlmProviderFromModel(configured)) {
    return provider === 'gemini' ? 'gemini-helium' : 'gpt-6.1-terra';
  }
  return provider === 'gemini' ? configured.replace(/^models\//i, '') : configured;
}

export function resolveGeminiImageModel(llmConfig = DEFAULT_LLM_CONFIG) {
  const configured = String(llmConfig?.geminiImageModel || '').trim();
  if (configured && configured.toLowerCase().startsWith('gemini-')) {
    return configured;
  }
  const primary = String(llmConfig?.defaultModel || '').trim();
  if (primary.toLowerCase().includes('image')) {
    return primary;
  }
  return 'gemini-3.1-flash-lite-image';
}

export const DEFAULT_LLM_CONFIG = {
  defaultModel: 'gpt-6.1-terra',
  geminiImageModel: 'gemini-3.1-flash-lite-image',
  temperature: 0.9,
  visionTemperature: 0.15,
  visionReasoningEffort: 'none', // 'none' enables temperature on gpt-6.1-terra; 'low' | 'medium' omits temperature
  enablePromptCaching: true,
};

const VALID_VISION_EFFORTS = new Set(['none', 'low', 'medium']);

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num * 100) / 100));
}

export function normalizeLlmConfig(raw = {}) {
  const effort = String(raw?.visionReasoningEffort || '').trim().toLowerCase();
  return {
    defaultModel:
      typeof raw?.defaultModel === 'string' && raw.defaultModel.trim()
        ? raw.defaultModel.trim()
        : DEFAULT_LLM_CONFIG.defaultModel,
    geminiImageModel:
      typeof raw?.geminiImageModel === 'string' && raw.geminiImageModel.trim()
        ? raw.geminiImageModel.trim()
        : DEFAULT_LLM_CONFIG.geminiImageModel,
    temperature: clampNumber(raw?.temperature, 0, 2, DEFAULT_LLM_CONFIG.temperature),
    visionTemperature: clampNumber(
      raw?.visionTemperature,
      0,
      1,
      DEFAULT_LLM_CONFIG.visionTemperature
    ),
    visionReasoningEffort: VALID_VISION_EFFORTS.has(effort)
      ? effort
      : DEFAULT_LLM_CONFIG.visionReasoningEffort,
    enablePromptCaching:
      typeof raw?.enablePromptCaching === 'boolean'
        ? raw.enablePromptCaching
        : DEFAULT_LLM_CONFIG.enablePromptCaching,
  };
}

/**
 * Fashion Studio (/v1/images/edits) fidelity mapping:
 * When Admin sets visionTemperature <= 0.35 (precision mode), force input_fidelity: 'high'.
 */
export function resolveImageEditFidelity(visionTemperature = DEFAULT_LLM_CONFIG.visionTemperature) {
  const temp = clampNumber(visionTemperature, 0, 1, DEFAULT_LLM_CONFIG.visionTemperature);
  return temp <= 0.35 ? 'high' : 'low';
}

/**
 * Build OpenAI API compliant sampling / reasoning parameters for Chat Completions or Responses API.
 * Per OpenAI GPT-6 docs: temperature is only permitted when reasoning_effort is 'none' (or on non-reasoning models).
 */
export function buildLlmSamplingParams({
  model = DEFAULT_LLM_CONFIG.defaultModel,
  temperature,
  hasVisionImages = false,
  llmConfig = DEFAULT_LLM_CONFIG,
  apiSurface = 'chat', // 'chat' | 'responses'
} = {}) {
  const normalized = normalizeLlmConfig(llmConfig);
  const modelId = String(model || normalized.defaultModel).trim();
  const isGpt6Series = modelId.startsWith('gpt-6.');
  const isStrictReasoningOnly =
    modelId.includes('luna') ||
    modelId.startsWith('o1') ||
    modelId.startsWith('o3') ||
    modelId.startsWith('o4');

  const setEffort = (effort) =>
    apiSurface === 'responses' ? { reasoning: { effort } } : { reasoning_effort: effort };

  if (isStrictReasoningOnly) {
    return setEffort('medium');
  }

  if (isGpt6Series) {
    if (hasVisionImages) {
      const effort = normalized.visionReasoningEffort;
      if (effort === 'none') {
        return {
          ...setEffort('none'),
          temperature: normalized.visionTemperature,
        };
      }
      return setEffort(effort);
    }
    return {
      ...setEffort('none'),
      temperature: clampNumber(temperature, 0, 2, normalized.temperature),
    };
  }

  const chosenTemp = hasVisionImages
    ? normalized.visionTemperature
    : clampNumber(temperature, 0, 2, normalized.temperature);
  return { temperature: chosenTemp };
}

function sanitizeCacheSegment(raw = '', maxLen = 15) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen);
}

/**
 * Computes a short, deterministic, non-reversible 8-char hex fingerprint for BYOK tenant cache-key isolation.
 * Pure JS (zero node:* dependencies) so Vite browser bundles and serverless runtimes share the same module.
 */
export function hashApiKeyFingerprint(apiKey = '') {
  const clean = String(apiKey || '').trim();
  if (!clean) return 'server00';
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 = (Math.imul(h2, 33) ^ ch) >>> 0;
  }
  const mixed = ((h1 >>> 0) ^ (h2 >>> 0)) >>> 0;
  return mixed.toString(16).padStart(8, '0').slice(0, 8);
}

/**
 * Builds an OpenAI-compliant `prompt_cache_key` (max 64 chars) to maximize KV prefix cache hit rates
 * on `gpt-6.1-terra` while strictly isolating BYOK custom API keys per tenant fingerprint.
 * Returns `undefined` when prompt caching is disabled or when targeting a non-OpenAI base URL.
 */
export function buildOpenAIPromptCacheKey({
  scope = 'general',
  archetype = '',
  categoryId = '',
  variant = '',
  isByok = false,
  apiKey = '',
  endpointUrl = 'https://api.openai.com',
  llmConfig = DEFAULT_LLM_CONFIG,
} = {}) {
  const normalized = normalizeLlmConfig(llmConfig);
  if (!normalized.enablePromptCaching) {
    return undefined;
  }
  if (endpointUrl && !String(endpointUrl).toLowerCase().includes('api.openai.com')) {
    return undefined;
  }

  const tenantPart = isByok ? `byok_${hashApiKeyFingerprint(apiKey)}` : 'srv';
  const scopePart = sanitizeCacheSegment(scope, 10) || 'gen';
  const archPart = sanitizeCacheSegment(archetype, 10);
  const catPart = sanitizeCacheSegment(categoryId, 15);
  const varPart = sanitizeCacheSegment(variant, 8);

  const key = ['fp3', tenantPart, scopePart, archPart, catPart, varPart]
    .filter(Boolean)
    .join('_')
    .slice(0, 64);

  return key || undefined;
}

/**
 * Detects whether an upstream HTTP 400 error was caused by an OpenAI-compatible proxy/gateway
 * rejecting `prompt_cache_key`, enabling a seamless zero-downtime retry without the field.
 */
export function shouldRetryWithoutPromptCacheKey(status, errorMessage = '') {
  if (Number(status) !== 400) return false;
  const msg = String(errorMessage || '');
  return /prompt_cache_key|unknown[_\s-]*parameter|unrecognized[_\s-]*(request[_\s-]*)?argument|extra[_\s-]*forbidden|additional[_\s-]*properties/i.test(
    msg
  );
}

/**
 * Normalizes token usage from OpenAI Chat Completions or Responses API, surfacing Prompt Cache hit metrics.
 */
export function extractOpenAIUsageWithCacheMetrics(rawUsage = null) {
  const u = rawUsage && typeof rawUsage === 'object' ? rawUsage : {};
  const promptTokens = Math.max(0, Number(u.prompt_tokens ?? u.input_tokens ?? 0) || 0);
  const completionTokens = Math.max(0, Number(u.completion_tokens ?? u.output_tokens ?? 0) || 0);
  const totalTokens = Math.max(0, Number(u.total_tokens ?? promptTokens + completionTokens) || 0);
  const rawCached =
    u?.prompt_tokens_details?.cached_tokens ??
    u?.input_tokens_details?.cached_tokens ??
    u?.cached_tokens ??
    0;
  const cachedTokens = Math.min(promptTokens, Math.max(0, Number(rawCached) || 0));
  const uncachedPromptTokens = Math.max(0, promptTokens - cachedTokens);
  const cacheHitPercent =
    promptTokens > 0 ? Math.round((cachedTokens / promptTokens) * 1000) / 10 : 0;

  return {
    prompt_tokens: promptTokens,
    completion_tokens: completionTokens,
    total_tokens: totalTokens,
    cached_tokens: cachedTokens,
    uncached_prompt_tokens: uncachedPromptTokens,
    cache_hit_percent: cacheHitPercent,
    ...(u.prompt_tokens_details ? { prompt_tokens_details: u.prompt_tokens_details } : {}),
    ...(u.input_tokens_details ? { input_tokens_details: u.input_tokens_details } : {}),
    ...(u.completion_tokens_details ? { completion_tokens_details: u.completion_tokens_details } : {}),
    ...(u.output_tokens_details ? { output_tokens_details: u.output_tokens_details } : {}),
  };
}

let cachedLlmConfig = null;
let cachedAtMs = 0;
const CACHE_TTL_MS = 60_000;

export function clearLlmConfigCache() {
  cachedLlmConfig = null;
  cachedAtMs = 0;
}

export async function fetchLlmConfig(supabaseClient) {
  const now = Date.now();
  if (cachedLlmConfig && now - cachedAtMs < CACHE_TTL_MS) {
    return cachedLlmConfig;
  }
  if (!supabaseClient) {
    return DEFAULT_LLM_CONFIG;
  }
  try {
    const { data, error } = await supabaseClient
      .from('system_settings')
      .select('value')
      .eq('key', LLM_CONFIG_SETTINGS_KEY)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      cachedLlmConfig = normalizeLlmConfig(data.value);
      cachedAtMs = now;
      return cachedLlmConfig;
    }
  } catch {
    // Fail open to defaults
  }
  return DEFAULT_LLM_CONFIG;
}
