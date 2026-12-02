export type CategoryMediaMode = 'commercial_ad' | 'character_reference' | 'presenter_hands' | 'none';

export interface CategoryMediaRule {
  categoryId: string;
  mediaMode: CategoryMediaMode;
  supportsUpload: boolean;
  supportsProductUpload: boolean;
  supportsModelUpload: boolean;
  usesOutfit3QuarterView: boolean;
  allowProductCta: boolean;
  uploadTitle: string;
  modelSlotLabel: string;
  productSlotLabel: string;
  helperText: string;
}

export const COMMERCIAL_CATEGORY_IDS: Set<string>;
export const NON_MODEL_CATEGORY_IDS: Set<string>;
export const HOW_TO_PRESENTER_CATEGORY_IDS: Set<string>;
export const HUMAN_CHARACTER_CATEGORY_IDS: Set<string>;

export function getCategoryMediaRule(categoryId?: string, storyboardType?: string): CategoryMediaRule;

export function buildCharacterAnchorDirective(input?: {
  categoryId?: string;
  modelDescription?: string;
  imageARef?: string;
  visionNotes?: string;
  characters?: string;
}): {
  directiveText: string;
  anchorHint: string;
  ingredientsReferences: Array<{
    id: string;
    description: string;
    used_in_panels: number[];
  }>;
};
