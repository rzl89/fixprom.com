import type {
  CameraPerspectiveMode,
  DialogLanguage,
  DialogueMode,
  DurationRange,
  Platform,
} from '@/types';

export interface CategoryTropeOption {
  id: string;
  labelId: string;
  labelEn: string;
  promptRuleEn: string;
}

export interface CategoryClosingOption {
  id: string;
  labelId: string;
  labelEn: string;
  promptRuleEn: string;
}

export interface CategoryNarrativeTaxonomy {
  tropeFieldLabelId: string;
  tropeFieldLabelEn: string;
  closingFieldLabelId: string;
  closingFieldLabelEn: string;
  signaturePropDefaultId: string;
  signaturePropRuleEn: string;
  tropes: readonly CategoryTropeOption[];
  closings: readonly CategoryClosingOption[];
}

export interface CategoryViralPreset {
  duration: DurationRange;
  platform: Platform;
  cameraMode: CameraPerspectiveMode;
  dialogLanguage: DialogLanguage;
  dialogueMode: DialogueMode;
  defaultEpisodes: 1 | 3 | 5 | 8;
  storyboardType: 'clip' | 'ad';
  defaultIdeaCount: number;
  defaultTargetModel: string;
  recommendedVideoModelId: string;
  recommendedVideoModelLabel: string;
  recommendedVideoModelReasonId: string;
  viralPresetBadgeId: string;
}

export const MICRODRAMA_CANONICAL_TROPES: readonly CategoryTropeOption[];
export const MICRODRAMA_CANONICAL_CLIFFHANGERS: readonly CategoryClosingOption[];
export const CATEGORY_VIRAL_PRESETS: Readonly<Record<string, CategoryViralPreset>>;

export function getCategoryNarrativeTaxonomy(categoryId?: string): CategoryNarrativeTaxonomy;
export function normalizeCategoryTropeId(rawTrope?: unknown, categoryId?: string): string;
export function normalizeCategoryClosingId(rawClosing?: unknown, categoryId?: string): string;
export function getCategoryViralPreset(categoryId?: string): CategoryViralPreset;
export function buildCategoryViralArcDirective(params?: {
  categoryId?: string;
  tropeArchetype?: string;
  cliffhangerStyle?: string;
  stage?: 'ideas' | 'storyboard';
}): string;
