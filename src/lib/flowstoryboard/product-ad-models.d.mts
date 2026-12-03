export interface GalleryModelEntry {
  id: string;
  label: string;
  gender: string;
  genderLabel: string;
  hijab: boolean;
  previewImage: string;
  ageRange: string;
  skinTone: string;
  hairStyle: string;
  facialFeatures: string;
  bodyType: string;
  ethnicity: string;
  defaultStyle: string;
  bestFor: string[];
  appearanceAnchor: string;
  isOverridden?: boolean;
}

export type GalleryModelOverrides = Record<string, Partial<GalleryModelEntry>>;

export const AI_MODEL_GALLERY_SETTINGS_KEY: string;
export const AI_MODEL_UPLOAD_RULES: {
  maxFileBytes: number;
  minWidth: number;
  minHeight: number;
  maxOutputDim: number;
  outputQuality: number;
  allowedMimeTypes: string[];
};

export const AI_MODEL_GALLERY: GalleryModelEntry[];
export const OUTFIT_3QV_VERBATIM_PROMPT: string;
export const KODE_BLOK_1_PRECISION_LOCK_RULE: {
  pixel_exact_lock: string;
  anti_obstruction_label_bpom_logo: string;
  real_world_physical_scale: string;
};

export function classifyUniversalProductType(
  productCategory?: string,
  productName?: string,
  extraHint?: string
): 'wearable' | 'digital' | 'physical';

export function buildUniversal3QuarterViewPrompt(options?: {
  image1FaceRef?: string;
  image2OutfitRef?: string;
  productCategory?: string;
  productName?: string;
  stylingNotes?: string;
}): {
  title: string;
  productType: 'wearable' | 'digital' | 'physical';
  image1FaceRef: string;
  image2OutfitRef: string;
  prompt: string;
  kodeBlok1PrecisionRules: typeof KODE_BLOK_1_PRECISION_LOCK_RULE;
};

export function buildOutfit3QuarterViewPrompt(options?: {
  image1FaceRef?: string;
  image2OutfitRef?: string;
  productCategory?: string;
  productName?: string;
  universal?: boolean;
}): {
  title: string;
  productType?: 'wearable' | 'digital' | 'physical';
  image1FaceRef: string;
  image2OutfitRef: string;
  prompt: string;
  kodeBlok1PrecisionRules?: typeof KODE_BLOK_1_PRECISION_LOCK_RULE;
};

export function buildVisualStyleProductCalibration(options?: {
  visualStyleId?: string;
  visualStyleName?: string;
  visualStyleDescription?: string;
  visualStylePromptKeywords?: string;
  visualStyleNegativePrompt?: string;
  productCategory?: string;
  productName?: string;
  includeModel?: boolean;
}): {
  visualStyleId: string;
  visualStyleName: string;
  productType: 'wearable' | 'digital' | 'physical';
  productCategory: string;
  lightingAndMaterialMatch: string;
  kodeBlok0Cue: string;
  kodeBlok1Rule: string;
  kodeBlok2MotionCue: string;
  calibrationText: string;
};

export function isValidGalleryPreviewImage(value: string): boolean;
export function normalizeGalleryOverrides(raw?: Record<string, unknown>): GalleryModelOverrides;
export function mergeGalleryModels(overrides?: GalleryModelOverrides): GalleryModelEntry[];
export function listProductAdModels(gender?: string, customModels?: GalleryModelEntry[]): GalleryModelEntry[];

