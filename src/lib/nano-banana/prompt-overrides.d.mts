import type { NanoBananaTool } from '../../data/nano-banana-tools.mjs';

export type NanoBananaPromptBlockKey = 'system' | 'template' | 'reference' | 'final';
export type NanoBananaPromptBlocks = Record<NanoBananaPromptBlockKey, string>;
export type NanoBananaPromptValidationError = {
  field: string;
  code: string;
  message: string;
};
export type NanoBananaPromptValidationResult =
  | { ok: true; blocks: NanoBananaPromptBlocks }
  | { ok: false; errors: NanoBananaPromptValidationError[] };
export type NanoBananaPromptTokenContext = {
  tool?: Partial<NanoBananaTool> | null;
  selectedVariant?: { labelEn?: string } | null;
  aspectRatio?: string;
  referenceImages?: Array<{ slotId?: string }>;
};

export const NANO_BANANA_PROMPT_BLOCK_KEYS: readonly NanoBananaPromptBlockKey[];
export const NANO_BANANA_PROMPT_BLOCK_LABELS: Record<NanoBananaPromptBlockKey, string>;
export const NANO_BANANA_PROMPT_LIMITS: { maxBlockLength: number; maxTotalLength: number };
export const NANO_BANANA_UNIVERSAL_SYSTEM_PROMPT: string;
export const NANO_BANANA_FINAL_RENDER_REQUIREMENTS: string;
export const NANO_BANANA_PROMPT_TOKEN_GUIDE: ReadonlyArray<{ token: string; note: string }>;

export function findNanoBananaTool(toolId: string): NanoBananaTool | null;
export function buildDefaultNanoBananaReferenceTemplate(tool: Partial<NanoBananaTool> | null | undefined): string;
export function getNanoBananaPromptDefaults(tool: Partial<NanoBananaTool> | null | undefined): NanoBananaPromptBlocks;
export function getNanoBananaReferenceParts(
  tool: Partial<NanoBananaTool> | null | undefined,
  referenceImages?: Array<{ slotId?: string }>
): { slotMap: string; singleProductGuard: string; attachmentRule: string };
export function renderNanoBananaPromptTokens(template: string, context?: NanoBananaPromptTokenContext): string;
export function validateNanoBananaPromptOverride(value: unknown): NanoBananaPromptValidationResult;
export function promptOverrideFromRow(row: Record<string, unknown> | null | undefined): NanoBananaPromptBlocks | null;
export function normalizeNanoBananaPromptOverride(value: unknown): NanoBananaPromptBlocks | null;
export function collectNanoBananaPromptWarnings(input: {
  tool: Partial<NanoBananaTool> | null | undefined;
  blocks: Partial<Record<NanoBananaPromptBlockKey, string>> | null | undefined;
  defaults?: NanoBananaPromptBlocks;
}): string[];
