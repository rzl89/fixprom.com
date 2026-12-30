import { runtimes } from './drama-catalog.mjs';
import { travelDurations } from './time-travel-events.mjs';
import { MICRODRAMA_EPISODE_PRESETS } from './microdrama-studio-rules.mjs';
import { EPISODE_COUNT_PRESETS, isEpisodicCategorySupported } from './microdrama-series-engine.mjs';

export const STUDIO_STANDARD_DURATIONS = Object.freeze(['8s', '10s', '15s', '30s', '45s', '60s']);
export function studioCategoryDurations(categoryId) {
  return categoryId === 'microdrama' ? runtimes : categoryId === 'time-travel' ? travelDurations : STUDIO_STANDARD_DURATIONS;
}
export function studioCategoryEpisodes(categoryId) {
  if (categoryId === 'microdrama') return [
    ...MICRODRAMA_EPISODE_PRESETS,
    ...EPISODE_COUNT_PRESETS.map(p => p.count).filter(n => !MICRODRAMA_EPISODE_PRESETS.includes(n)),
  ];
  return isEpisodicCategorySupported(categoryId) ? [1, 3, 5, 8] : [1];
}
