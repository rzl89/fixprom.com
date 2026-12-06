/**
 * Zero-dependency strict runtime validator & sanitizer for DecodedVisualSchema.
 * Runs identically in Node.js serverless (.mjs) and Vite browser bundles.
 */

function cleanLayerString(value, maxLen = 900) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim().slice(0, maxLen);
}

/**
 * Normalize motion_i2v_blueprint whether the Vision LLM returns:
 * - { beat_00_03, beat_03_07, beat_07_10 }
 * - { "00:00-00:03": "...", "00:03-00:07": "...", "00:07-00:10": "..." }
 * - or a single formatted timecode paragraph.
 */
export function normalizeMotionBlueprint(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const b1 = cleanLayerString(
      raw.beat_00_03 || raw['00:00-00:03'] || raw['00:00–00:03'] || raw.opening || '',
      450
    );
    const b2 = cleanLayerString(
      raw.beat_03_07 || raw['00:03-00:07'] || raw['00:03–00:07'] || raw.middle || '',
      450
    );
    const b3 = cleanLayerString(
      raw.beat_07_10 || raw['00:07-00:10'] || raw['00:07–00:10'] || raw.closing || '',
      450
    );
    if (b1 && b2 && b3) {
      return { beat_00_03: b1, beat_03_07: b2, beat_07_10: b3 };
    }
  }

  if (typeof raw === 'string' && raw.trim()) {
    const text = raw.trim();
    const m1 = text.match(/00:00\s*[-–]\s*00:03\s*:?\s*([\s\S]*?)(?=00:03\s*[-–]\s*00:07|$)/i);
    const m2 = text.match(/00:03\s*[-–]\s*00:07\s*:?\s*([\s\S]*?)(?=00:07\s*[-–]\s*00:10|$)/i);
    const m3 = text.match(/00:07\s*[-–]\s*00:10\s*:?\s*([\s\S]*?)$/i);
    if (m1?.[1]?.trim() && m2?.[1]?.trim() && m3?.[1]?.trim()) {
      return {
        beat_00_03: cleanLayerString(m1[1], 450),
        beat_03_07: cleanLayerString(m2[1], 450),
        beat_07_10: cleanLayerString(m3[1], 450),
      };
    }

    const sentences = text
      .split(/(?<=[.!?])\s+/)
      .map((s) => cleanLayerString(s, 400))
      .filter(Boolean);
    if (sentences.length >= 3) {
      return {
        beat_00_03: sentences[0],
        beat_03_07: sentences[1],
        beat_07_10: sentences.slice(2).join(' '),
      };
    }
    return {
      beat_00_03: `Anchor exact starting frame composition; ${cleanLayerString(text, 320)}`,
      beat_03_07: 'Maintain smooth stabilized camera drift with subtle natural micro-movement across foreground and ambient lighting.',
      beat_07_10: 'Settle smoothly into a balanced hero hold with gentle depth-of-field breathing and zero subject morphing.',
    };
  }

  return null;
}

export const DECODED_VISUAL_REQUIRED_KEYS = Object.freeze([
  'scene_summary',
  'subject_and_styling',
  'camera_and_optics',
  'lighting_and_atmosphere',
  'color_and_film_stock',
  'composition_and_environment',
  'motion_i2v_blueprint',
  'negative_constraints',
]);

export const DecodedVisualSchema = {
  safeParse(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return {
        success: false,
        errors: ['Root payload must be a JSON object.'],
      };
    }

    const errors = [];
    const scene_summary = cleanLayerString(input.scene_summary, 500);
    const subject_and_styling = cleanLayerString(input.subject_and_styling, 900);
    const camera_and_optics = cleanLayerString(input.camera_and_optics, 700);
    const lighting_and_atmosphere = cleanLayerString(input.lighting_and_atmosphere, 700);
    const color_and_film_stock = cleanLayerString(input.color_and_film_stock, 700);
    const composition_and_environment = cleanLayerString(input.composition_and_environment, 800);
    const motion_i2v_blueprint = normalizeMotionBlueprint(input.motion_i2v_blueprint);
    const negative_constraints = cleanLayerString(input.negative_constraints, 600);

    if (scene_summary.length < 8) errors.push('scene_summary is missing or too short.');
    if (subject_and_styling.length < 12) errors.push('subject_and_styling is missing or too short.');
    if (camera_and_optics.length < 10) errors.push('camera_and_optics is missing or too short.');
    if (lighting_and_atmosphere.length < 10) errors.push('lighting_and_atmosphere is missing or too short.');
    if (color_and_film_stock.length < 10) errors.push('color_and_film_stock is missing or too short.');
    if (composition_and_environment.length < 10) errors.push('composition_and_environment is missing or too short.');
    if (!motion_i2v_blueprint) errors.push('motion_i2v_blueprint must contain 3 valid timecode beats (00:00-00:03, 00:03-00:07, 00:07-00:10).');
    if (negative_constraints.length < 8) errors.push('negative_constraints is missing or too short.');

    if (errors.length > 0) {
      return { success: false, errors };
    }

    let clip_interrogator = undefined;
    if (
      input.clip_interrogator &&
      typeof input.clip_interrogator === 'object' &&
      typeof input.clip_interrogator.raw_prompt === 'string' &&
      input.clip_interrogator.raw_prompt.trim()
    ) {
      clip_interrogator = {
        raw_prompt: cleanLayerString(input.clip_interrogator.raw_prompt, 1200),
        blip_caption: cleanLayerString(input.clip_interrogator.blip_caption || '', 400),
        raw_tags: Array.isArray(input.clip_interrogator.raw_tags)
          ? input.clip_interrogator.raw_tags
              .map((t) => cleanLayerString(t, 120))
              .filter(Boolean)
              .slice(0, 16)
          : [],
        clean_style_tags: Array.isArray(input.clip_interrogator.clean_style_tags)
          ? input.clip_interrogator.clean_style_tags
              .map((t) => cleanLayerString(t, 120))
              .filter(Boolean)
              .slice(0, 8)
          : [],
        clip_model: cleanLayerString(input.clip_interrogator.clip_model || 'ViT-L-14/openai', 80),
        mode: cleanLayerString(input.clip_interrogator.mode || 'fast', 24),
      };
    }

    return {
      success: true,
      data: {
        scene_summary,
        subject_and_styling,
        camera_and_optics,
        lighting_and_atmosphere,
        color_and_film_stock,
        composition_and_environment,
        motion_i2v_blueprint,
        negative_constraints,
        ...(clip_interrogator ? { clip_interrogator } : {}),
      },
    };
  },

  parse(input) {
    const result = this.safeParse(input);
    if (!result.success) {
      throw new Error(`Invalid DecodedVisualSchema: ${result.errors.join(' ')}`);
    }
    return result.data;
  },
};

/**
 * JSON Schema definition compatible with OpenAI Structured Outputs / Gemini responseSchema.
 */
export const DECODED_VISUAL_JSON_SCHEMA = Object.freeze({
  type: 'object',
  additionalProperties: false,
  required: [
    'scene_summary',
    'subject_and_styling',
    'camera_and_optics',
    'lighting_and_atmosphere',
    'color_and_film_stock',
    'composition_and_environment',
    'motion_i2v_blueprint',
    'negative_constraints',
  ],
  properties: {
    scene_summary: { type: 'string' },
    subject_and_styling: { type: 'string' },
    camera_and_optics: { type: 'string' },
    lighting_and_atmosphere: { type: 'string' },
    color_and_film_stock: { type: 'string' },
    composition_and_environment: { type: 'string' },
    motion_i2v_blueprint: {
      type: 'object',
      additionalProperties: false,
      required: ['beat_00_03', 'beat_03_07', 'beat_07_10'],
      properties: {
        beat_00_03: { type: 'string' },
        beat_03_07: { type: 'string' },
        beat_07_10: { type: 'string' },
      },
    },
    negative_constraints: { type: 'string' },
  },
});
