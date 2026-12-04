import type { DurationRange, StoryboardVideoPromptJSON } from '@/types';

export interface PanelTimelineSpec {
  totalSeconds: number;
  panelCount: number;
  slots: string[];
  panelSeconds: number[];
  commercialVoWindows: [string, string];
  hookWindow: string;
  midWindow: string;
  endWindow: string;
  perPanelWordLimit: number;
  commercialMaxWords: number;
  playbookWordBudgetLabel: string;
  sliceSummaryLabel: string;
}

export function parseDurationSeconds(rawInput?: unknown, fallbackSeconds?: number): number;
export function formatDurationPreset(seconds: unknown): DurationRange;
export function buildPanelTimelineSpec(totalSecondsInput?: unknown, panelCountInput?: number): PanelTimelineSpec;
export function synchronizeVideoJsonDuration(
  videoJson: StoryboardVideoPromptJSON,
  totalSecondsInput: unknown,
  panelCountInput?: number
): StoryboardVideoPromptJSON;
export function synchronizePlanSummaryDuration(
  planSummary: string[] | undefined,
  totalSecondsInput: unknown
): string[];
