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

export function isValidGalleryPreviewImage(value: string): boolean;
export function normalizeGalleryOverrides(raw?: Record<string, unknown>): GalleryModelOverrides;
export function mergeGalleryModels(overrides?: GalleryModelOverrides): GalleryModelEntry[];
export function listProductAdModels(gender?: string, customModels?: GalleryModelEntry[]): GalleryModelEntry[];

