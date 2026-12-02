import type { LlmConfig } from './llm-config.mjs';

export const PACKSHOT_CREDIT_COSTS: {
  medium: number;
  high: number;
  qa: number;
};

export interface PackshotViewOption {
  id: 'front' | 'left' | 'right' | 'back' | 'top' | 'detail';
  label: string;
}

export const PACKSHOT_VIEW_OPTIONS: PackshotViewOption[];

export const PACKSHOT_ASPECT_RATIOS: Array<{
  id: '1:1' | '16:9' | '4:5';
  label: string;
  size: '1024x1024' | '1536x1024' | '1024x1536';
}>;

export interface PackshotPreset {
  id: string;
  label: string;
  subtitle: string;
  previewImage: string;
  style: string;
  camera_angle: string;
  fill_percent: number | string;
  background: string;
  surface: string;
  props: string;
  shadow: string;
  atmosphere: string;
  aspect_ratio: string;
  key_direction: string;
  fill_ratio: string;
  lens: string;
  composition: string;
}

export const PACKSHOT_PRESETS: Record<string, PackshotPreset>;

export interface PackshotMaterial {
  id: string;
  label: string;
  setup: string;
  avoid: string;
}

export const PACKSHOT_MATERIALS: Record<string, PackshotMaterial>;

export interface PackshotStyleProfile {
  id: string;
  name: string;
  camera_angle?: string;
  key_direction?: string;
  fill_ratio?: string;
  color_temperature?: string;
  background?: string;
  shadow?: string;
  lens?: string;
  extra_notes?: string;
}

export const PACKSHOT_DEFAULT_STYLE_PROFILE: PackshotStyleProfile;
export const PACKSHOT_NEGATIVE_PROMPT: string;

export const PACKSHOT_QA_MINIMUMS: {
  shape_silhouette: number;
  proportions: number;
  color_accuracy: number;
  logo_integrity: number;
  text_fidelity: number;
  regulatory_marks: number;
  spec_compliance: number;
};

export interface PackshotReferenceInput {
  dataUrl: string;
  view?: 'front' | 'left' | 'right' | 'back' | 'top' | 'detail';
  name?: string;
}

export interface PackshotPromptOverrides {
  aspectRatio?: string;
  background?: string;
  surface?: string;
  props?: string;
  cameraAngle?: string;
  fillPercent?: number | string;
}

export interface PackshotQaEvaluation {
  passed: boolean;
  overallScore: number;
  scores: Record<string, number>;
  minimums: Record<string, number>;
  single_product_only: boolean;
  no_extra_text_or_watermark: boolean;
  detected_hex: string[];
  issues: string[];
  fix_hint: string;
  failedCriteria: Array<{ key: string; score: number; min: number }>;
}

export function resolvePackshotOutputSize(aspectRatio?: string): '1024x1024' | '1536x1024' | '1024x1536';

export function buildPackshotPrompt(options?: {
  productName?: string;
  productCategory?: string;
  materialId?: string;
  dimensionsCm?: { w?: string | number; h?: string | number; d?: string | number };
  brandColorsHex?: string[] | string;
  regulatoryMarks?: string[] | string;
  presetId?: string;
  overrides?: PackshotPromptOverrides;
  styleProfile?: PackshotStyleProfile | null;
  referenceViews?: string[];
  fixHint?: string;
  minLongEdgePx?: number;
}): string;

export function buildPackshotTwoStagePrompts(options?: {
  presetId?: string;
  materialId?: string;
  overrides?: PackshotPromptOverrides;
  styleProfile?: PackshotStyleProfile | null;
}): {
  stage1Cutout: string;
  stage2ScenePlate: string;
  stage3Composite: string;
  stage4Harmonize: string;
};

export function buildPackshotQaPrompt(options?: {
  presetId?: string;
  overrides?: PackshotPromptOverrides;
  styleProfile?: PackshotStyleProfile | null;
  brandColorsHex?: string[] | string;
  referenceViews?: string[];
}): string;

export function evaluatePackshotQaResult(rawQa?: Record<string, unknown>): PackshotQaEvaluation;

export function generatePackshotImage(options?: {
  referenceImages?: PackshotReferenceInput[];
  productName?: string;
  productCategory?: string;
  materialId?: string;
  dimensionsCm?: { w?: string | number; h?: string | number; d?: string | number };
  brandColorsHex?: string[] | string;
  regulatoryMarks?: string[] | string;
  presetId?: string;
  overrides?: PackshotPromptOverrides;
  styleProfile?: PackshotStyleProfile | null;
  fixHint?: string;
  quality?: 'medium' | 'high';
  visionTemperature?: number;
  llmConfig?: Partial<LlmConfig>;
  apiKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<{
  ok: boolean;
  status?: number;
  reason?: string;
  error?: string;
  imageDataUrl?: string;
  promptUsed?: string;
  quality?: 'medium' | 'high';
  size?: string;
  aspectRatio?: string;
  creditsCost?: number;
}>;

export function inspectPackshotWithVisionQa(options?: {
  referenceImages?: PackshotReferenceInput[];
  packshotImage?: string;
  presetId?: string;
  overrides?: PackshotPromptOverrides;
  styleProfile?: PackshotStyleProfile | null;
  brandColorsHex?: string[] | string;
  visionTemperature?: number;
  llmConfig?: Partial<LlmConfig>;
  apiKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<{
  ok: boolean;
  status?: number;
  reason?: string;
  error?: string;
  qaPromptUsed?: string;
  evaluation?: PackshotQaEvaluation;
  creditsCost?: number;
}>;
