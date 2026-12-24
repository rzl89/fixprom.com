export interface StickmanSubcategoryProfile {
  id: string;
  nameId: string;
  nameEn: string;
  family: string;
  creativeFramework: string;
  hookStyle: string;
  worldRules: string;
  beats: readonly string[];
  visualAction: string;
  endingRule: string;
  defaultAudioNote: string;
  hashtagsId: readonly string[];
  hashtagsEn: readonly string[];
  titleTagId: string;
  titleTagEn: string;
}

export const STICKMAN_CATEGORY_ID: 'stickman';
export const STICKMAN_CORE_LOCK_RULES: string;
export const STICKMAN_SUBCATEGORY_PROFILES: Readonly<Record<string, StickmanSubcategoryProfile>>;
export const STICKMAN_SUBCATEGORY_IDS: readonly string[];

export function getStickmanSubcategoryProfile(subcategoryId?: string): StickmanSubcategoryProfile | null;

export function resolveStickmanRecommendedPanels(
  subcategoryId?: string,
  durationSeconds?: number
): { panelCount: number; reasonId: string; reasonEn: string };

export function buildStickmanSubcategoryDirective(options?: {
  subcategoryId?: string;
  panelCount?: number;
  durationSeconds?: number;
  speechMode?: string;
  dialogLanguage?: string;
}): string;

export interface StickmanContinuityIssue {
  code: string;
  message: string;
  scene?: number;
}

export function validateStickmanContinuity(options?: {
  idea?: Record<string, any> | null;
  scenes?: any[];
  subcategoryId?: string;
  speechMode?: string;
  dialogLanguage?: string;
  panelCount?: number;
  durationSeconds?: number;
  imageJson?: Record<string, any> | null;
  videoJson?: Record<string, any> | null;
}): { ok: boolean; issues: StickmanContinuityIssue[] };
