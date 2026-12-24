import type { CategoryPromptOverrides } from '@/types';

export const CATEGORY_PROMPT_SETTINGS_KEY: 'category_prompt_overrides';

export function containsForeignCategoryDirective(categoryId: string, text: string): boolean;

export function getCategoryClaimPolicy(categoryId: string): {
  categoryId: string;
  claimPolicy: string;
  aiDisclosure: string;
} | null;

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
  categoryPrompt?: (Record<string, any> & { id?: string }) | null,
  options?: {
    subcategoryId?: string;
    panelCount?: number;
    durationSeconds?: number;
    speechMode?: string;
    dialogLanguage?: string;
  }
): string;

export function getBuiltinCategoryDirective(categoryId: string): string;

export function buildLiveTrendDirectiveForCategory(
  trendRadarConfig: Record<string, any> | null | undefined,
  categoryId?: string,
  trendApproach?: 'balanced' | 'trend_first' | string
): { directiveBlock: string; matchedTrends: any[] };

export function fetchCategoryPromptOverrides(
  supabaseClient: any
): Promise<CategoryPromptOverrides>;

export function fetchActiveTrendRadar(supabaseClient: any): Promise<Record<string, any> | null>;
