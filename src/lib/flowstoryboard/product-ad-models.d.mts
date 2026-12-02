export interface GalleryModelEntry {
  id: string;
  label: string;
  gender: string;
  ageRange: string;
  skinTone: string;
  hairStyle: string;
  facialFeatures: string;
  bodyType: string;
  ethnicity: string;
  defaultStyle: string;
  bestFor: string[];
  appearanceAnchor: string;
}

export const AI_MODEL_GALLERY: GalleryModelEntry[];
export const OUTFIT_3QV_VERBATIM_PROMPT: string;
