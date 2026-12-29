export type ReferenceLockMode = 'face_and_outfit' | 'face_only_adaptive';

export type CategoryMediaMode =
  | 'commercial_ad'
  | 'pet_subject'
  | 'location_scene'
  | 'stickman_traits'
  | 'presenter_hands'
  | 'era_transform_character'
  | 'kids_stylized_character'
  | 'presenter_or_subject'
  | 'character_reference';

export interface CategoryMediaRule {
  categoryId: string;
  mediaMode: CategoryMediaMode;
  supportsUpload: boolean;
  supportsProductUpload: boolean;
  supportsModelUpload: boolean;
  usesOutfit3QuarterView: boolean;
  allowProductCta: boolean;
  supportsLockModeToggle: boolean;
  defaultLockMode: ReferenceLockMode;
  uploadTitle: string;
  modelSlotLabel: string;
  productSlotLabel: string;
  helperText: string;
}

export const COMMERCIAL_CATEGORY_IDS: Set<string>;
export const NON_MODEL_CATEGORY_IDS: Set<string>;
export const HOW_TO_PRESENTER_CATEGORY_IDS: Set<string>;
export const HUMAN_CHARACTER_CATEGORY_IDS: Set<string>;
export const ERA_TRANSFORM_CATEGORY_IDS: Set<string>;
export const KIDS_STYLIZED_CATEGORY_IDS: Set<string>;
export const THOUGHT_EXPERIMENT_CATEGORY_IDS: Set<string>;
export const CREATIVE_OBJECT_STORY_CATEGORY_IDS: Set<string>;

export function normalizeReferenceLockMode(rawMode?: unknown, categoryId?: string): ReferenceLockMode;
export function getCategoryMediaRule(categoryId?: string, storyboardType?: string): CategoryMediaRule;

export function buildCharacterAnchorDirective(params?: {
  categoryId?: string;
  modelDescription?: string;
  imageARef?: string;
  imageBRef?: string;
  visionNotes?: string;
  characters?: string;
  referenceLockMode?: ReferenceLockMode;
}): {
  directiveText: string;
  anchorHint: string;
  ingredientsReferences: Array<{
    id: string;
    description: string;
    used_in_panels: number[];
  }>;
};

export function buildVisionIdeasDirective(params?: {
  categoryId?: string;
  hasModelImg?: boolean;
  hasProductImg?: boolean;
  referenceLockMode?: ReferenceLockMode;
}): string;

export function buildVisionStoryDirective(params?: {
  categoryId?: string;
  subcategoryId?: string;
  isAdOrAffiliate?: boolean;
  hasModelImg?: boolean;
  hasProductImg?: boolean;
  referenceLockMode?: ReferenceLockMode;
}): string;

export function synchronizeReferenceLocksOnPackage<T>(
  parsedPkg: T,
  options?: {
    hasModelImg?: boolean;
    hasProductImg?: boolean;
    categoryId?: string;
    referenceLockMode?: ReferenceLockMode;
  }
): T;
