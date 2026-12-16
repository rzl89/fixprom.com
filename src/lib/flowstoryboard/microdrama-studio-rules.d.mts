import type { MicrodramaStoryType } from '@/types';

export interface MicrodramaStoryTypeEntry {
  id: Exclude<MicrodramaStoryType, 'auto'>;
  labelId: string;
  labelEn: string;
  promiseId: string;
  promiseEn: string;
}

export const MICRODRAMA_RULES_VERSION: string;
export const MICRODRAMA_STORY_TYPES: ReadonlyArray<MicrodramaStoryTypeEntry>;
export const MICRODRAMA_STORY_TYPE_IDS: ReadonlyArray<Exclude<MicrodramaStoryType, 'auto'>>;
export function normalizeMicrodramaStoryType(raw?: string): MicrodramaStoryType;
export function getMicrodramaStoryType(raw?: string): MicrodramaStoryTypeEntry | null;

export const MICRODRAMA_EPISODE_PRESETS: ReadonlyArray<number>;
export const MICRODRAMA_DEFAULT_EPISODE_COUNT: number;
export const MICRODRAMA_RECOMMENDED_DURATIONS: ReadonlyArray<number>;
export const MICRODRAMA_DEFAULT_DURATION_SECONDS: number;
export const MICRODRAMA_SITE_LIMITS: Readonly<Record<string, number>>;
export const MICRODRAMA_SCRIPT_LIMITS: Readonly<Record<string, number>>;
export const MICRODRAMA_DIALOGUE_BUDGETS: Readonly<
  Record<number, { minWords: number; maxWords: number; ceiling: number }>
>;

export const MICRODRAMA_PANEL_WORDS_PER_SECOND: number;
export function getMicrodramaPanelWordLimit(panelSeconds?: number): number;

export function getMicrodramaDialogueBudget(durationSeconds?: number): {
  seconds: number;
  minWords: number;
  maxWords: number;
  ceiling: number;
};

export function estimateMicrodramaEpisodeLength(input?: {
  words?: number;
  lines?: number;
  actionParagraphs?: number;
  finalLook?: boolean;
}): { speechSeconds: number; silenceSeconds: number; totalSeconds: number };

export function evaluateMicrodramaEpisodeLength(input?: {
  words?: number;
  lines?: number;
  actionParagraphs?: number;
  finalLook?: boolean;
  durationSeconds?: number;
}): {
  speechSeconds: number;
  silenceSeconds: number;
  totalSeconds: number;
  targetSeconds: number;
  toleranceMin: number;
  toleranceMax: number;
  withinTolerance: boolean;
  budget: { seconds: number; minWords: number; maxWords: number; ceiling: number };
};

export interface MicrodramaLocale {
  id: string;
  countryId: string;
  countryEn: string;
  localeLabelId: string;
  namesGuidanceId: string;
}

export const MICRODRAMA_COUNTRIES: Readonly<Record<string, MicrodramaLocale>>;
export function resolveMicrodramaLocale(input?: {
  culturalStylePreset?: string;
  visualStyleId?: string;
}): MicrodramaLocale;
export function buildMicrodramaSettingGuidance(input?: {
  culturalStylePreset?: string;
  visualStyleId?: string;
}): string;

export interface MicrodramaEpisodePlanItem {
  episodeNumber: number;
  role: string;
  duty: string;
}
export function getMicrodramaEpisodePlan(totalEpisodes?: number): MicrodramaEpisodePlanItem[];

export const MICRODRAMA_CORE_PROMPT_FIELDS: {
  creativeFramework: string;
  hookStyle: string;
  visualGuidance: string;
  globalGuidance: string;
  customDirective: string;
  negativePrompt: string;
};

export function buildMicrodramaIdeasRules(input?: {
  totalEpisodes?: number;
  storyType?: string;
  culturalStylePreset?: string;
  visualStyleId?: string;
  hasModelImg?: boolean;
  hasCoStarImg?: boolean;
}): string;

export function buildMicrodramaDialogueRules(input?: { dialogLanguage?: string }): string;

export function buildMicrodramaStoryboardRules(input?: {
  episodeNumber?: number;
  totalEpisodes?: number;
  storyType?: string;
  seriesBible?: unknown;
  previousEpisodeContext?: unknown;
  hasModelImg?: boolean;
  hasCoStarImg?: boolean;
  durationSeconds?: number;
  panelCount?: number;
  culturalStylePreset?: string;
  visualStyleId?: string;
  dialogLanguage?: string;
}): string;

export function buildMicrodramaShootingScript(input?: {
  title?: string;
  seriesTitle?: string;
  episodeTitle?: string;
  episodeNumber?: number;
  totalEpisodes?: number;
  durationSeconds?: number;
  styleLabel?: string;
  characters?: unknown[];
  scenes?: unknown[];
  worldBible?: unknown;
  culturalStylePreset?: string;
  visualStyleId?: string;
  dialogLanguage?: string;
}): {
  text: string;
  wordCount: number;
  lineCount: number;
  actionParagraphCount: number;
  weightedActionBeatCount?: number;
  estimatedSeconds: number;
  targetSeconds: number;
  withinTolerance: boolean;
  checkLine: string;
  locale: MicrodramaLocale;
};
