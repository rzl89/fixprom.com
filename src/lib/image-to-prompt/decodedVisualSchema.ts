import {
  DecodedVisualSchema as RuntimeSchema,
  DECODED_VISUAL_JSON_SCHEMA,
  DECODED_VISUAL_REQUIRED_KEYS,
  normalizeMotionBlueprint,
} from '@/lib/flowstoryboard/decoded-visual-schema.mjs';

export type AnalysisDepth = 'standard' | 'cinema_pro';

export interface MotionI2VBlueprint {
  beat_00_03: string;
  beat_03_07: string;
  beat_07_10: string;
}

export interface ClipInterrogatorMetadata {
  raw_prompt: string;
  blip_caption: string;
  raw_tags: string[];
  clean_style_tags: string[];
  clip_model: string;
  mode: string;
}

export interface DecodedVisualLayers {
  scene_summary: string;
  subject_and_styling: string;
  camera_and_optics: string;
  lighting_and_atmosphere: string;
  color_and_film_stock: string;
  composition_and_environment: string;
  motion_i2v_blueprint: MotionI2VBlueprint;
  negative_constraints: string;
  clip_interrogator?: ClipInterrogatorMetadata;
}

export type SafeParseResult =
  | { success: true; data: DecodedVisualLayers }
  | { success: false; errors: string[] };

export const DecodedVisualSchema = RuntimeSchema as unknown as {
  safeParse: (input: unknown) => SafeParseResult;
  parse: (input: unknown) => DecodedVisualLayers;
};

export { DECODED_VISUAL_JSON_SCHEMA, DECODED_VISUAL_REQUIRED_KEYS, normalizeMotionBlueprint };
