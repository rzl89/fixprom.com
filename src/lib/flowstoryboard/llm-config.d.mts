export type VisionReasoningEffort = 'none' | 'low' | 'medium';
export type LlmProvider = 'openai' | 'gemini';

export interface LlmConfig {
  defaultModel: string;
  geminiImageModel?: string;
  temperature: number;
  visionTemperature: number;
  visionReasoningEffort: VisionReasoningEffort;
  enablePromptCaching?: boolean;
}

export interface LlmCatalogOption {
  id: string;
  provider: LlmProvider;
  label: string;
  badge: string;
  description: string;
}

export interface GeminiImageModelOption {
  id: string;
  label: string;
}

export const LLM_CONFIG_SETTINGS_KEY: string;
export const LLM_PROVIDER_CATALOG: readonly LlmCatalogOption[];
export const GEMINI_IMAGE_MODELS: readonly GeminiImageModelOption[];
export const OPENAI_IMAGE_MODELS: readonly GeminiImageModelOption[];
export const DEFAULT_LLM_CONFIG: LlmConfig & { geminiImageModel: string; enablePromptCaching: boolean };

export function resolveLlmProviderFromModel(model?: string): LlmProvider;
export function isGeminiApiKey(apiKey?: string): boolean;
export function isValidGeminiApiKeyFormat(apiKey?: string): boolean;
export function resolveLlmProviderForKey(model?: string, apiKey?: string): LlmProvider;
export function resolveLlmModelForKey(model?: string, apiKey?: string): string;
export function resolveGeminiImageModel(llmConfig?: Partial<LlmConfig>): string;
export function normalizeLlmConfig(raw?: Partial<LlmConfig>): LlmConfig;
export function resolveImageEditFidelity(visionTemperature?: number): 'high' | 'low';
export function buildLlmSamplingParams(options?: {
  model?: string;
  temperature?: number;
  hasVisionImages?: boolean;
  llmConfig?: Partial<LlmConfig>;
  apiSurface?: 'chat' | 'responses';
}): Record<string, unknown>;
export function clearLlmConfigCache(): void;
export function fetchLlmConfig(supabaseClient: unknown): Promise<LlmConfig>;
