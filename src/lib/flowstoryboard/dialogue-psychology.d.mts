import type { DialoguePsychologyMode } from '@/types';

export interface DialoguePsychologyPreset {
  id: DialoguePsychologyMode;
  labelId: string;
  labelEn: string;
  shortLabelId: string;
  shortLabelEn: string;
  descriptionId: string;
  promptDirective: string;
}

export const DIALOGUE_PSYCHOLOGY_CATEGORY_IDS: Set<string>;
export const DIALOGUE_PSYCHOLOGY_PRESETS: DialoguePsychologyPreset[];
export const VALID_DIALOGUE_PSYCHOLOGY_MODES: Set<string>;

export function isDialoguePsychologyCategory(categoryId?: string): boolean;
export function normalizeDialoguePsychology(value?: string): DialoguePsychologyMode;
export function getDialoguePsychologyPreset(value?: string): DialoguePsychologyPreset;
export function buildDialoguePsychologyDirective(params?: {
  categoryId?: string;
  dialoguePsychology?: string;
  tropeArchetype?: string;
  cliffhangerStyle?: string;
  cameraMode?: string;
  dialogueMode?: string;
  dialogLanguage?: string;
}): string;
