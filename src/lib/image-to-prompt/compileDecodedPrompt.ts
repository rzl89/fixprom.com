/**
 * Fixprom Image-to-Prompt Visual Decoder — Phase 4 Client-Side Multi-Format Compiler
 * Pure synchronous TypeScript compiler (0 API requests, 0 LLM tokens).
 * Transforms DecodedVisualLayers + Quick-Remix overrides into 4 production-ready formats
 * and emits exact `highlightedClauses` so the UI highlights remixed clauses live.
 */

import type { DecodedVisualLayers } from './decodedVisualSchema';
import type { StandardCinemaAspectRatio } from './imagePreprocessor';

export type DecodedOutputFormat = 'narrative' | 'json' | 'i2v_10s' | 'compact_params';

export type AspectRatioOverride = 'keep' | '9:16' | '16:9' | '1:1' | '4:5' | '2.39:1';
export type LensOverride =
  | 'keep'
  | '16mm_ultrawide'
  | '35mm_cinema'
  | '50mm_natural'
  | '85mm_macro_portrait'
  | 'anamorphic_239';
export type LightingOverride =
  | 'keep'
  | 'golden_hour'
  | 'studio_softbox'
  | 'moody_chiaroscuro'
  | 'neon_cyberpunk'
  | 'overcast_natural';
export type CameraMotionOverride =
  | 'keep'
  | 'slow_push_in'
  | 'orbit_45'
  | 'pan_horizontal'
  | 'handheld_doc'
  | 'static_tripod'
  | 'crane_reveal';

export interface DecoderRemixOverrides {
  aspectRatio: AspectRatioOverride;
  lens: LensOverride;
  lighting: LightingOverride;
  cameraMotion: CameraMotionOverride;
}

export const DEFAULT_REMIX_OVERRIDES: Readonly<DecoderRemixOverrides> = Object.freeze({
  aspectRatio: 'keep',
  lens: 'keep',
  lighting: 'keep',
  cameraMotion: 'keep',
});

export const LENS_OVERRIDE_SPECS: Record<
  Exclude<LensOverride, 'keep'>,
  { labelId: string; labelEn: string; clause: string; shortTag: string }
> = {
  '16mm_ultrawide': {
    labelId: '16mm Ultra-Wide',
    labelEn: '16mm Ultra-Wide',
    clause:
      '16mm ultra-wide cinema prime lens at f/4 with expansive spatial perspective, pronounced foreground scale, and crisp edge-to-edge architectural geometry',
    shortTag: '16mm ultra-wide lens, expansive foreground perspective',
  },
  '35mm_cinema': {
    labelId: '35mm Cinema',
    labelEn: '35mm Cinema',
    clause:
      '35mm Cooke S4 cinema prime lens at f/2.8 with natural human field of view, organic depth separation, and classic narrative framing',
    shortTag: '35mm cinema prime f/2.8, natural cinematic depth',
  },
  '50mm_natural': {
    labelId: '50mm Natural',
    labelEn: '50mm Natural',
    clause:
      '50mm standard prime lens at f/2.0 delivering zero-distortion human eye perspective and smooth subject-background separation',
    shortTag: '50mm prime f/2.0, zero-distortion natural perspective',
  },
  '85mm_macro_portrait': {
    labelId: '85mm Macro/Portrait',
    labelEn: '85mm Macro/Portrait',
    clause:
      '85mm telephoto portrait & macro prime lens at f/1.8 with flattering optical compression, razor-sharp surface micro-detail, and creamy bokeh falloff',
    shortTag: '85mm portrait macro lens f/1.8, creamy optical bokeh',
  },
  anamorphic_239: {
    labelId: 'Anamorphic 2.39:1',
    labelEn: 'Anamorphic 2.39:1',
    clause:
      'Panavision 40mm 2x anamorphic widescreen cinema lens with oval bokeh highlights, subtle horizontal amber-blue lens breathing, and theatrical scope framing',
    shortTag: '40mm 2x anamorphic cinema lens, oval bokeh, scope framing',
  },
};

export const LIGHTING_OVERRIDE_SPECS: Record<
  Exclude<LightingOverride, 'keep'>,
  { labelId: string; labelEn: string; clause: string; shortTag: string }
> = {
  golden_hour: {
    labelId: 'Golden Hour',
    labelEn: 'Golden Hour',
    clause:
      'warm low-angle golden hour sunlight grazing across the scene with glowing amber rim highlights, long soft directional shadows, and sunlit atmospheric warmth',
    shortTag: 'warm golden hour rim sunlight, long directional shadows',
  },
  studio_softbox: {
    labelId: 'Studio Commercial Softbox',
    labelEn: 'Studio Commercial Softbox',
    clause:
      'controlled commercial studio lighting featuring a large diffused overhead octabox key light, clean white bounce fill, and crisp specular edge separation',
    shortTag: 'commercial studio softbox key light, clean bounce fill',
  },
  moody_chiaroscuro: {
    labelId: 'Moody Chiaroscuro',
    labelEn: 'Moody Chiaroscuro',
    clause:
      'dramatic high-contrast chiaroscuro single-source side lighting carving sculptural highlights out of deep velvety shadows with subtle volumetric haze',
    shortTag: 'dramatic chiaroscuro side lighting, deep sculptural shadows',
  },
  neon_cyberpunk: {
    labelId: 'Neon Cyberpunk',
    labelEn: 'Neon Cyberpunk',
    clause:
      'stylized nocturnal dual-tone neon lighting casting electric cyan key reflections against magenta-amber rim highlights on damp reflective surfaces',
    shortTag: 'dual-tone cyan and amber neon night lighting, wet reflections',
  },
  overcast_natural: {
    labelId: 'Overcast Natural',
    labelEn: 'Overcast Natural',
    clause:
      'soft, shadowless overcast daylight acting as a giant natural sky diffuser with true-to-life material color fidelity and gentle tonal roll-off',
    shortTag: 'soft overcast natural daylight, gentle tonal roll-off',
  },
};

export const CAMERA_MOTION_OVERRIDE_SPECS: Record<
  Exclude<CameraMotionOverride, 'keep'>,
  { labelId: string; labelEn: string; directive: string; beatLead: string }
> = {
  slow_push_in: {
    labelId: 'Slow Push-In',
    labelEn: 'Slow Push-In',
    directive: 'Motorized ultra-smooth dolly push-in advancing steadily toward the hero subject',
    beatLead: 'Initiate a smooth motorized dolly push-in along the optical axis',
  },
  orbit_45: {
    labelId: 'Orbit Melingkar Halus',
    labelEn: 'Orbit 45°',
    directive: 'Stabilized 45-degree circular parallax arc orbiting smoothly around the central subject',
    beatLead: 'Begin a stabilized 45-degree parallax orbit revealing three-dimensional foreground-to-background separation',
  },
  pan_horizontal: {
    labelId: 'Geser Samping Halus (Panning)',
    labelEn: 'Smooth Lateral Pan',
    directive: 'Smooth stabilized horizontal slider pan maintaining exact subject distance and framing',
    beatLead: 'Glide smoothly sideways on a lateral camera slider with subtle foreground parallax',
  },
  handheld_doc: {
    labelId: 'Handheld Documentary',
    labelEn: 'Handheld Documentary',
    directive: 'Organic cinema-verité handheld camera breathing with subtle human micro-parallax',
    beatLead: 'Engage organic cinema handheld breathing with tactile documentary presence',
  },
  static_tripod: {
    labelId: 'Static Tripod',
    labelEn: 'Static Tripod',
    directive: 'Locked-off heavy cinema tripod frame where only natural subject and environmental physics move',
    beatLead: 'Hold a rock-steady locked tripod frame with zero camera translation',
  },
  crane_reveal: {
    labelId: 'Crane Reveal',
    labelEn: 'Crane Reveal',
    directive: 'Graceful jib/crane vertical rise tilting gently to unveil surrounding architectural depth',
    beatLead: 'Elevate smoothly on a stabilized cinema crane while maintaining subject framing',
  },
};

export interface CompiledDecodedPrompts {
  effectiveAspectRatio: string;
  narrative: string;
  clip_tags: string;
  json: string;
  i2v_10s: string;
  compact_params: string;
  highlightedClauses: string[];
  activeOverrideCount: number;
  hasClipInterrogator: boolean;
}

function ensureTrailingPeriod(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function sanitizeNegativeFlags(neg: string): string {
  return neg
    .replace(/\r?\n/g, ', ')
    .split(',')
    .map((item) => item.trim().replace(/^-\s*/, ''))
    .filter(Boolean)
    .slice(0, 10)
    .join(', ');
}

export function compileDecodedPrompt(params: {
  layers: DecodedVisualLayers;
  detectedAspectRatio: StandardCinemaAspectRatio | string;
  dominantColors: string[];
  overrides?: Partial<DecoderRemixOverrides>;
}): CompiledDecodedPrompts {
  const { layers, detectedAspectRatio, dominantColors } = params;
  const overrides: DecoderRemixOverrides = {
    ...DEFAULT_REMIX_OVERRIDES,
    ...(params.overrides || {}),
  };

  const highlightedClauses: string[] = [];
  let activeOverrideCount = 0;

  const effectiveAspectRatio =
    overrides.aspectRatio !== 'keep' ? overrides.aspectRatio : detectedAspectRatio || '16:9';
  if (overrides.aspectRatio !== 'keep') {
    activeOverrideCount += 1;
    highlightedClauses.push(`Aspect Ratio ${effectiveAspectRatio}`);
    highlightedClauses.push(`--ar ${effectiveAspectRatio}`);
    highlightedClauses.push(`"${effectiveAspectRatio}"`);
  }

  const effectiveCamera =
    overrides.lens !== 'keep'
      ? LENS_OVERRIDE_SPECS[overrides.lens].clause
      : layers.camera_and_optics;
  const shortCameraTag =
    overrides.lens !== 'keep'
      ? LENS_OVERRIDE_SPECS[overrides.lens].shortTag
      : layers.camera_and_optics;
  if (overrides.lens !== 'keep') {
    activeOverrideCount += 1;
    highlightedClauses.push(LENS_OVERRIDE_SPECS[overrides.lens].clause);
    highlightedClauses.push(LENS_OVERRIDE_SPECS[overrides.lens].shortTag);
  }

  const effectiveLighting =
    overrides.lighting !== 'keep'
      ? LIGHTING_OVERRIDE_SPECS[overrides.lighting].clause
      : layers.lighting_and_atmosphere;
  const shortLightingTag =
    overrides.lighting !== 'keep'
      ? LIGHTING_OVERRIDE_SPECS[overrides.lighting].shortTag
      : layers.lighting_and_atmosphere;
  if (overrides.lighting !== 'keep') {
    activeOverrideCount += 1;
    highlightedClauses.push(LIGHTING_OVERRIDE_SPECS[overrides.lighting].clause);
    highlightedClauses.push(LIGHTING_OVERRIDE_SPECS[overrides.lighting].shortTag);
  }

  const motionSpec =
    overrides.cameraMotion !== 'keep'
      ? CAMERA_MOTION_OVERRIDE_SPECS[overrides.cameraMotion]
      : null;
  if (motionSpec) {
    activeOverrideCount += 1;
    highlightedClauses.push(motionSpec.directive);
    highlightedClauses.push(motionSpec.beatLead);
  }

  const cleanColors = (dominantColors || []).filter((c) => /^#[0-9A-Fa-f]{6}$/.test(c)).slice(0, 5);
  const paletteLine =
    cleanColors.length > 0 ? `Exact color palette: ${cleanColors.join(', ')}.` : '';
  const cleanNegatives = sanitizeNegativeFlags(layers.negative_constraints);

  const clipMeta = layers.clip_interrogator;
  const hasClipInterrogator = Boolean(clipMeta && clipMeta.raw_prompt);
  const clipStyleClause =
    clipMeta && Array.isArray(clipMeta.clean_style_tags) && clipMeta.clean_style_tags.length > 0
      ? `Artistic & Medium Descriptors (CLIP): ${clipMeta.clean_style_tags.join(', ')}.`
      : '';

  // 1. Hybrid Forensic 1:1 Image Reconstruction Prompt (Vision 1:1 + Clean CLIP Style Tags)
  const narrative = [
    ensureTrailingPeriod(layers.scene_summary),
    `Subject & Details: ${ensureTrailingPeriod(layers.subject_and_styling)}`,
    `Layout & Background: ${ensureTrailingPeriod(layers.composition_and_environment)}`,
    `Camera & Framing: ${ensureTrailingPeriod(effectiveCamera)}`,
    `Lighting: ${ensureTrailingPeriod(effectiveLighting)}`,
    `Color & Finish: ${ensureTrailingPeriod(layers.color_and_film_stock)} ${paletteLine}`.trim(),
    clipStyleClause,
    `Target Aspect Ratio ${effectiveAspectRatio}. Strictly avoid: ${cleanNegatives}.`,
  ]
    .filter(Boolean)
    .join(' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // 2. Structured JSON Tab
  const effectiveMotionBlueprint = motionSpec
    ? {
        camera_choreography_override: motionSpec.directive,
        beat_00_03: `${motionSpec.beatLead}. ${layers.motion_i2v_blueprint.beat_00_03}`,
        beat_03_07: layers.motion_i2v_blueprint.beat_03_07,
        beat_07_10: layers.motion_i2v_blueprint.beat_07_10,
      }
    : layers.motion_i2v_blueprint;

  const jsonPayload = {
    schema: 'fixprom.visual_decoder.hybrid.v2',
    aspect_ratio: effectiveAspectRatio,
    dominant_hex_palette: cleanColors,
    remix_overrides: {
      aspect_ratio: overrides.aspectRatio,
      lens: overrides.lens,
      lighting: overrides.lighting,
      camera_motion: overrides.cameraMotion,
    },
    layers: {
      scene_summary: layers.scene_summary,
      subject_and_styling: layers.subject_and_styling,
      camera_and_optics: effectiveCamera,
      lighting_and_atmosphere: effectiveLighting,
      color_and_film_stock: layers.color_and_film_stock,
      composition_and_environment: layers.composition_and_environment,
    },
    ...(clipMeta ? { clip_interrogator: clipMeta } : {}),
    motion_i2v_10s: effectiveMotionBlueprint,
    negative_constraints: cleanNegatives,
  };
  const json = JSON.stringify(jsonPayload, null, 2);

  // 3. 10s Image-to-Video Tab
  const i2v_10s = [
    `[STARTING FRAME LOCK · Aspect Ratio ${effectiveAspectRatio}]`,
    `${ensureTrailingPeriod(layers.scene_summary)} Preserve exact subject identity, wardrobe/label geometry, and environment layout from the reference frame.`,
    `[OPTICS & LIGHTING] ${ensureTrailingPeriod(effectiveCamera)} ${ensureTrailingPeriod(effectiveLighting)}`,
    motionSpec ? `[CAMERA CHOREOGRAPHY] ${motionSpec.directive}.` : '',
    '',
    `00:00-00:03: ${motionSpec ? `${motionSpec.beatLead}; ` : ''}${ensureTrailingPeriod(layers.motion_i2v_blueprint.beat_00_03)}`,
    `00:03-00:07: ${ensureTrailingPeriod(layers.motion_i2v_blueprint.beat_03_07)}`,
    `00:07-00:10: ${ensureTrailingPeriod(layers.motion_i2v_blueprint.beat_07_10)}`,
    '',
    `[MOTION GUARDRAILS] Smooth 24fps physical continuity; avoid ${cleanNegatives}, sudden cuts, camera snapping, or object morphing.`,
  ]
    .filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '')
    .join('\n')
    .trim();

  // 4. Compact Tag / Parameter Tab (Flux / Midjourney ready)
  const compactDescriptors = [
    layers.scene_summary.replace(/[.!?]+$/, ''),
    layers.subject_and_styling.replace(/[.!?]+$/, ''),
    layers.composition_and_environment.replace(/[.!?]+$/, ''),
    shortCameraTag.replace(/[.!?]+$/, ''),
    shortLightingTag.replace(/[.!?]+$/, ''),
    layers.color_and_film_stock.replace(/[.!?]+$/, ''),
    cleanColors.length ? `color palette ${cleanColors.join(' ')}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const compact_params = `${compactDescriptors} --ar ${effectiveAspectRatio} --style raw --v 6.1${
    cleanNegatives ? ` --no ${cleanNegatives}` : ''
  }`;

  const clip_tags = clipMeta?.raw_prompt
    ? `${clipMeta.raw_prompt} --ar ${effectiveAspectRatio}`
    : compact_params;

  return {
    effectiveAspectRatio,
    narrative,
    clip_tags,
    json,
    i2v_10s,
    compact_params,
    highlightedClauses: Array.from(new Set(highlightedClauses.filter(Boolean))),
    activeOverrideCount,
    hasClipInterrogator,
  };
}
