export type VisionReasoningEffort = 'none' | 'low' | 'medium';

export interface LlmConfig {
  defaultModel: string;
  temperature: number;
  visionTemperature: number;
  visionReasoningEffort: VisionReasoningEffort;
}

export const LLM_CONFIG_SETTINGS_KEY: string;
export const DEFAULT_LLM_CONFIG: LlmConfig;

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
