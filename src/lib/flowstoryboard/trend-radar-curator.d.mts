import type { TrendObservation, TrendRadarConfig, TrendRefreshSource } from '@/types';

export const TREND_RADAR_SETTINGS_KEY: string;
export const DEFAULT_REFRESH_INTERVAL_DAYS: number;
export const REFRESH_ATTEMPT_COOLDOWN_MS: number;
export const VALID_TREND_CATEGORY_IDS: string[];
export const SEED_EVERGREEN_TRENDS: TrendObservation[];

export function computeWeekLabels(dateInput?: Date): {
  weekLabelId: string;
  weekLabelEn: string;
};

export function normalizeTrendItem(
  raw?: Partial<TrendObservation> & Record<string, unknown>,
  index?: number,
  fallbackNowIso?: string
): TrendObservation;

export function normalizeTrendRadarConfig(
  raw?: Partial<TrendRadarConfig> & Record<string, unknown>,
  seedItems?: TrendObservation[],
  now?: Date
): TrendRadarConfig;

export function isTrendRadarDueForWeeklyRefresh(
  config?: Partial<TrendRadarConfig>,
  nowMs?: number
): boolean;

export function smartMergeWeeklyTrends(
  existingItems?: TrendObservation[],
  incomingAiItems?: Array<Partial<TrendObservation> & Record<string, unknown>>,
  nowIso?: string
): TrendObservation[];

export function curateWeeklyTrendsWithAi(options: {
  apiKey: string;
  existingItems?: TrendObservation[];
  now?: Date;
  preferredModel?: string;
  fetchImpl?: typeof fetch;
}): Promise<{
  ok: boolean;
  source: TrendRefreshSource;
  refreshedAt: string;
  weekLabelId: string;
  weekLabelEn: string;
  addedOrUpdatedCount: number;
  items: TrendObservation[];
}>;
