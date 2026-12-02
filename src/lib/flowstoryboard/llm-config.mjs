/**
 * Fixprom — Centralized LLM & Vision Anti-Hallucination Configuration
 * Shared between Admin Panel (Supabase system_settings `llm_config`),
 * Web AI Gateway (/api/generate), MCP/API (/api/v1-tools), AI Vision, and Fashion Studio.
 */

export const LLM_CONFIG_SETTINGS_KEY = 'llm_config';

export const DEFAULT_LLM_CONFIG = {
  defaultModel: 'gpt-6.1-terra',
  temperature: 0.9,
  visionTemperature: 0.15,
  visionReasoningEffort: 'none', // 'none' enables temperature on gpt-6.1-terra; 'low' | 'medium' omits temperature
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

let cachedLlmConfig = null;
let cachedAtMs = 0;
const CACHE_TTL_MS = 15_000;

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
