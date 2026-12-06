import {
  IMAGE_TO_PROMPT_SAMPLES as RawSamples,
  findSamplePresetByHashOrId as rawFindSample,
} from './image-to-prompt-samples.mjs';
import type { DecodedVisualLayers } from '@/lib/image-to-prompt/decodedVisualSchema';
import type { StandardCinemaAspectRatio } from '@/lib/image-to-prompt/imagePreprocessor';

export interface ImageToPromptSamplePreset {
  id: string;
  imageHash: string;
  previewUrl: string;
  labelId: string;
  labelEn: string;
  subtitleId: string;
  subtitleEn: string;
  aspectRatio: StandardCinemaAspectRatio;
  originalWidth: number;
  originalHeight: number;
  dominantColors: [string, string, string, string, string];
  decodedLayers: DecodedVisualLayers;
}

export const IMAGE_TO_PROMPT_SAMPLES = RawSamples as unknown as ReadonlyArray<ImageToPromptSamplePreset>;

export function findSamplePresetByHashOrId(
  hashOrId: string
): ImageToPromptSamplePreset | null {
  return rawFindSample(hashOrId) as ImageToPromptSamplePreset | null;
}
