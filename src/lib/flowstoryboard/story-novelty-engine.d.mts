export type StoryFormat = 'microdrama' | 'mini_series';
export type EpisodeCountMode = 'auto' | 'manual';

export interface StoryDNA {
  version: number;
  storyFormat: StoryFormat;
  totalEpisodes: number;
  genreMix: string[];
  premise: string;
  conflictEngine: string;
  protagonistDrive: string;
  characterDynamics: string[];
  twistMechanism: string;
  setting: string;
  endingType: string;
  themes: string[];
  fingerprint: string;
}

export const STORY_GENRE_OPTIONS: readonly string[];
export const INDONESIAN_STORY_WORLDS: readonly string[];

export function normalizeStoryFormat(
  value?: unknown,
  categoryId?: string
): StoryFormat;

export function resolveStoryEpisodeCount(params?: {
  storyFormat?: StoryFormat;
  episodeCountMode?: EpisodeCountMode;
  totalEpisodes?: number;
  premise?: string;
  synopsis?: string;
  conflict?: string;
  categoryId?: string;
}): number;

export function buildStoryDNA(
  idea?: Record<string, unknown>,
  options?: {
    storyFormat?: StoryFormat;
    totalEpisodes?: number;
  }
): StoryDNA;

export function storyDnaToText(dna?: Partial<StoryDNA> | null): string;

export function scoreStorySimilarity(
  left?: Record<string, unknown>,
  right?: Record<string, unknown>
): number;

export function buildStoryCreativityDirective(params?: {
  categoryId?: string;
  storyFormat?: StoryFormat;
  totalEpisodes?: number;
  episodeCountMode?: EpisodeCountMode;
  culture?: string;
  creativeEntropy?: string;
  history?: Array<Record<string, unknown>>;
}): string;
