import type { CategoryPromptOverrides } from '@/types';

export const CATEGORY_PROMPT_SETTINGS_KEY: 'category_prompt_overrides';

export function resolveCategoryPrompt(
  categoryId: string,
  overrides?: Partial<CategoryPromptOverrides> | null
): (CategoryPromptOverrides['categories'][string] & Record<string, any> & {
  id: string;
  disableBuiltinDirective: boolean;
  isCustomized: boolean;
}) | null;

export function resolveCategoryWithOverrides<T extends { id: string }>(
  category: T,
  overrides?: Partial<CategoryPromptOverrides> | null
): (T & Record<string, any> & { isCustomized: boolean; disableBuiltinDirective: boolean }) | null;

export function buildCategorySystemPrompt(
  categoryPrompt?: (Record<string, any> & { id?: string }) | null
): string;

export function getBuiltinCategoryDirective(categoryId: string): string;

export function buildLiveTrendDirectiveForCategory(
  trendRadarConfig: Record<string, any> | null | undefined,
  categoryId?: string,
  trendApproach?: 'balanced' | 'trend_first' | string
): { directiveBlock: string; matchedTrends: any[] };

export function clearCategoryPromptCache(): void;

export function fetchCategoryPromptOverrides(
  supabaseClient: any
): Promise<CategoryPromptOverrides>;

export function fetchActiveTrendRadar(supabaseClient: any): Promise<Record<string, any> | null>;
