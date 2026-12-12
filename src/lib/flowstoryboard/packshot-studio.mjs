/**
 * Product Packshot Studio — v3 Engine
 * Derived directly from packshot_studio_v3.json & packshot_studio_v3_panduan.md.
 * Supports 1–4 multi-view reference photos, 6 studio presets, 10 material lighting setups,
 * Brand Style Profile consistency overrides, Two-Stage copy-ready prompts, Single-Pass
 * generation via OpenAI Responses API (gpt-6.1-terra + image_generation tool),
 * and Vision QA inspection with structured 7-criterion scoring + fix_hint.
 */

import {
  DEFAULT_LLM_CONFIG,
  buildLlmSamplingParams,
  normalizeLlmConfig,
  resolveGeminiImageModel,
} from './llm-config.mjs';
import {
  callOpenAIResponsesImageTool,
  callOpenAIResponsesJson,
  extractSafeImageDataUrl,
} from './responses-image-client.mjs';

export const PACKSHOT_CREDIT_COSTS = {
  medium: 15,
  high: 40,
  qa: 4,
};

export const PACKSHOT_VIEW_OPTIONS = [
  { id: 'front', label: 'Depan (Front)' },
  { id: 'left', label: 'Samping Kiri (Left)' },
  { id: 'right', label: 'Samping Kanan (Right)' },
  { id: 'back', label: 'Belakang (Back)' },
  { id: 'top', label: 'Atas (Top)' },
  { id: 'detail', label: 'Detail Label / Tekstur' },
];

export const PACKSHOT_ASPECT_RATIOS = [
  { id: '1:1', label: '1:1 Persegi (1024×1024)', size: '1024x1024' },
  { id: '16:9', label: '16:9 Banner Landscape (1536×1024)', size: '1536x1024' },
  { id: '4:5', label: '4:5 Portrait Feed (1024×1536)', size: '1024x1536' },
];

export const PACKSHOT_PRESETS = {
  marketplace_white: {
    id: 'marketplace_white',
    label: 'Marketplace White',
    subtitle: 'Clean E-Commerce • #FFFFFF (1:1)',
    previewImage: '/previews/packshot/marketplace_white.jpg?v=20261202',
    style: 'clean e-commerce',
    camera_angle: 'slight high 15°',
    fill_percent: 85,
    background: 'pure white RGB 255,255,255, seamless, no visible horizon',
    surface: 'seamless white, same tone as background',
    props: 'none',
    shadow: 'faint soft contact shadow directly under the product',
    atmosphere: 'neutral and clean',
    aspect_ratio: '1:1',
    key_direction: 'front-left 45°',
    fill_ratio: '2:1 (low contrast, even)',
    lens: '90mm equivalent, f/10',
    composition: 'centered, even margins on all sides',
  },
  hero_banner: {
    id: 'hero_banner',
    label: 'Hero Banner',
    subtitle: 'Editorial Web Header • Ruang Teks Kiri (16:9)',
    previewImage: '/previews/packshot/hero_banner.jpg?v=20261202',
    style: 'premium editorial',
    camera_angle: 'eye-level 0°',
    fill_percent: 45,
    background: 'soft gradient in a neutral tone that complements the brand colors',
    surface: 'satin surface with subtle clean reflection',
    props: 'none, or one abstract shape behind the product',
    shadow: 'subtle floor reflection',
    atmosphere: 'premium, calm',
    aspect_ratio: '16:9',
    key_direction: 'front-left 45° with soft rim light from behind-right',
    fill_ratio: '3:1',
    lens: '85mm equivalent, f/9',
    composition: 'product on the right third, left third left empty as copy space',
  },
  lifestyle: {
    id: 'lifestyle',
    label: 'Minimal Lifestyle',
    subtitle: 'Meja / Rak Natural + Bokeh Halus (4:5)',
    previewImage: '/previews/packshot/lifestyle.jpg?v=20261202',
    style: 'minimal lifestyle',
    camera_angle: 'three-quarter 30°',
    fill_percent: 50,
    background: 'softly blurred real environment fitting the product category (kitchen counter, shelf, or desk)',
    surface: 'natural wood or stone that fits the category',
    props: 'at most 2 contextual props, smaller than the product, beside or behind it, never covering the label',
    shadow: 'soft natural shadow from window light',
    atmosphere: 'warm natural daylight',
    aspect_ratio: '4:5',
    key_direction: 'side window light from the left, about 60°',
    fill_ratio: '3:1',
    lens: '85mm equivalent, f/5.6 with gentle background blur, product fully sharp',
    composition: 'rule of thirds, product as the clear hero',
  },
  luxury_dark: {
    id: 'luxury_dark',
    label: 'Luxury Dark',
    subtitle: 'Charcoal Moody + Akrilik Reflektif (4:5)',
    previewImage: '/previews/packshot/luxury_dark.jpg?v=20261202',
    style: 'luxury dark',
    camera_angle: 'eye-level 0°',
    fill_percent: 60,
    background: 'deep charcoal gradient, nearly black at the edges',
    surface: 'black glossy acrylic with a clean mirror reflection of the product',
    props: 'none',
    shadow: 'reflection only, no hard shadow',
    atmosphere: 'moody, premium, controlled',
    aspect_ratio: '4:5',
    key_direction: 'two thin rim lights from behind-left and behind-right plus a soft top light',
    fill_ratio: '6:1 (high contrast, label kept legible by a small soft front fill)',
    lens: '100mm equivalent, f/11',
    composition: 'centered, low horizon, generous dark space above',
  },
  flatlay: {
    id: 'flatlay',
    label: 'Top-Down Flatlay',
    subtitle: 'Angle Tegak 90° Matte Linen (1:1)',
    previewImage: '/previews/packshot/flatlay.jpg?v=20261202',
    style: 'top-down flat-lay',
    camera_angle: 'top-down 90°',
    fill_percent: 55,
    background: 'matte neutral surface',
    surface: 'matte paper or linen texture in a neutral tone',
    props: 'at most 3 flat props arranged along the margins, never overlapping the product',
    shadow: 'soft short shadow consistent with a window at top-left',
    atmosphere: 'bright, airy',
    aspect_ratio: '1:1',
    key_direction: 'large soft window light from top-left',
    fill_ratio: '3:1',
    lens: '50mm equivalent, f/8, camera parallel to the surface',
    composition: 'product centered or on a grid intersection, balanced negative space',
  },
  detail_macro: {
    id: 'detail_macro',
    label: 'Detail Macro',
    subtitle: 'Close-Up Tekstur & Label (1:1)',
    previewImage: '/previews/packshot/detail_macro.jpg?v=20261202',
    style: 'macro detail',
    camera_angle: 'close three-quarter 30°',
    fill_percent: 'crop to the label or texture region; the product may leave the frame',
    background: 'soft neutral, out of focus',
    surface: "same surface as the product's resting plane, softly blurred",
    props: 'none',
    shadow: 'soft, minimal',
    atmosphere: 'clean, tactile',
    aspect_ratio: '1:1',
    key_direction: 'soft side light to reveal texture, front fill to keep the label legible',
    fill_ratio: '3:1',
    lens: '100mm macro equivalent, f/11, focus on the logo or label',
    composition: 'tight crop on the most distinctive area, one clear focal point',
  },
};

export const PACKSHOT_MATERIALS = {
  matte_plastic: {
    id: 'matte_plastic',
    label: 'Plastik Matte (Matte Plastic)',
    setup: 'Large soft diffused key with gentle fill; broad soft gradients across the surfaces so molding details and texture read clearly.',
    avoid: 'specular hot spots, hard shadows',
  },
  glossy_plastic: {
    id: 'glossy_plastic',
    label: 'Plastik Glossy (Glossy Plastic)',
    setup: 'Large softbox plus two thin strip lights at the sides to draw clean edge highlights; reflections are smooth gradients.',
    avoid: 'hot spots on the logo, messy reflections of studio equipment',
  },
  glass: {
    id: 'glass',
    label: 'Botol / Toples Kaca (Glass)',
    setup: 'Diffused backlight with dark edge definition (or white edge strips on a dark field) plus a soft front fill that keeps the label readable.',
    avoid: 'flat lighting that makes the glass disappear, glare on the label',
  },
  transparent_liquid: {
    id: 'transparent_liquid',
    label: 'Cairan Transparan / Serum',
    setup: 'Diffused backlight so the liquid glows in its true color; low soft front fill; visible meniscus and clean refraction.',
    avoid: 'murky color, bubbles that are not in the reference',
  },
  brushed_metal: {
    id: 'brushed_metal',
    label: 'Logam Brushed / Aluminium',
    setup: 'Large softbox at a grazing angle to reveal the directional grain; gradient reflection running along the brushing direction.',
    avoid: 'blown highlights, mirror-chrome look',
  },
  polished_metal: {
    id: 'polished_metal',
    label: 'Logam Kilap / Chrome',
    setup: 'Very large gradient softbox with black and white flags to shape continuous reflections that define the form.',
    avoid: 'visible studio equipment in reflections, hot spots',
  },
  paper_cardboard: {
    id: 'paper_cardboard',
    label: 'Kertas / Kardus / Pouch Kertas',
    setup: 'Soft diffused key and fill with slight directionality to show fold edges and paper grain.',
    avoid: 'glare on coated print, shifted ink colors',
  },
  fabric_leather: {
    id: 'fabric_leather',
    label: 'Kain / Kulit / Kanvas',
    setup: 'Soft side key at about 60° to emphasize weave or grain, low fill.',
    avoid: 'flat frontal light that erases texture, artificial plastic sheen',
  },
  food_jar_sauce: {
    id: 'food_jar_sauce',
    label: 'Kemasan Makanan / Saus / Jar',
    setup: 'Soft side-back key for a rim light on the glass and contents, with front fill so the label stays legible; contents show natural color and gloss.',
    avoid: 'greasy overexposure, muddy or dull contents',
  },
  electronics_screen: {
    id: 'electronics_screen',
    label: 'Elektronik / Layar / Gadget',
    setup: 'Large soft key with controlled angle to avoid glare; the screen shows only what the reference shows (off or the same content).',
    avoid: 'screen glare, invented UI or content',
  },
};

export const PACKSHOT_DEFAULT_STYLE_PROFILE = {
  id: 'default-catalog',
  name: 'Brand Katalog Default',
  camera_angle: 'slight high 15°',
  key_direction: 'front-left 45°',
  fill_ratio: '2:1',
  color_temperature: '5500K',
  background: 'pure white RGB 255,255,255',
  shadow: 'faint soft contact shadow',
  lens: '90mm equivalent, f/10',
  extra_notes: '',
};

export const PACKSHOT_NEGATIVE_PROMPT =
  'altered logo, changed label, misspelled text, extra products, duplicate objects, deformed shape, wrong color, invented side, watermark, random text, blurry, plastic-looking, overexposed highlights, props covering the label';

export const PACKSHOT_QA_MINIMUMS = {
  shape_silhouette: 8,
  proportions: 8,
  color_accuracy: 8,
  logo_integrity: 9,
  text_fidelity: 9,
  regulatory_marks: 9,
  spec_compliance: 7,
};

/**
 * Resolve OpenAI image_generation size token from Packshot aspect ratio.
 */
export function resolvePackshotOutputSize(aspectRatio = '1:1') {
  const clean = String(aspectRatio || '1:1').trim();
  if (clean === '16:9' || clean === '3:2') return '1536x1024';
  if (clean === '4:5' || clean === '2:3' || clean === '9:16') return '1024x1536';
  return '1024x1024';
}

function resolveEffectivePackshotConfig({
  presetId = 'marketplace_white',
  materialId = 'matte_plastic',
  overrides = {},
  styleProfile = null,
} = {}) {
  const basePreset = PACKSHOT_PRESETS[presetId] || PACKSHOT_PRESETS.marketplace_white;
  const material = PACKSHOT_MATERIALS[materialId] || PACKSHOT_MATERIALS.matte_plastic;
  const sp = styleProfile && typeof styleProfile === 'object' ? styleProfile : null;

  const effectivePreset = {
    ...basePreset,
    ...(overrides?.cameraAngle?.trim() ? { camera_angle: overrides.cameraAngle.trim() } : {}),
    ...(overrides?.background?.trim() ? { background: overrides.background.trim() } : {}),
    ...(overrides?.surface?.trim() ? { surface: overrides.surface.trim() } : {}),
    ...(overrides?.props?.trim() ? { props: overrides.props.trim() } : {}),
    ...(overrides?.aspectRatio?.trim() ? { aspect_ratio: overrides.aspectRatio.trim() } : {}),
    ...(overrides?.fillPercent ? { fill_percent: overrides.fillPercent } : {}),
    ...(sp?.camera_angle?.trim() ? { camera_angle: sp.camera_angle.trim() } : {}),
    ...(sp?.key_direction?.trim() ? { key_direction: sp.key_direction.trim() } : {}),
    ...(sp?.fill_ratio?.trim() ? { fill_ratio: sp.fill_ratio.trim() } : {}),
    ...(sp?.background?.trim() ? { background: sp.background.trim() } : {}),
    ...(sp?.shadow?.trim() ? { shadow: sp.shadow.trim() } : {}),
    ...(sp?.lens?.trim() ? { lens: sp.lens.trim() } : {}),
  };

  return { basePreset, effectivePreset, material, styleProfile: sp };
}

function formatDimensionsText(dimensionsCm) {
  if (!dimensionsCm || typeof dimensionsCm !== 'object') {
    return 'Preserve exact real-world proportions from reference';
  }
  const w = String(dimensionsCm.w ?? '').trim();
  const h = String(dimensionsCm.h ?? '').trim();
  const d = String(dimensionsCm.d ?? '').trim();
  if (!w && !h && !d) return 'Preserve exact real-world proportions from reference';
  return `${w || '?'} × ${h || '?'} × ${d || '?'} cm`;
}

function formatBrandColorsText(brandColorsHex) {
  const list = Array.isArray(brandColorsHex)
    ? brandColorsHex.map((c) => String(c || '').trim()).filter(Boolean)
    : String(brandColorsHex || '')
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
  return list.length > 0 ? list.join(', ') : 'Preserve exact original colors from reference';
}

function formatRegulatoryMarksList(regulatoryMarks) {
  const list = Array.isArray(regulatoryMarks)
    ? regulatoryMarks.map((c) => String(c || '').trim()).filter(Boolean)
    : String(regulatoryMarks || '')
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
  return list;
}

/**
 * Build the complete Product Packshot Studio v3 prompt following packshot_studio_v3.json.
 */
export function buildPackshotPrompt({
  productName = '',
  productCategory = '',
  materialId = 'matte_plastic',
  dimensionsCm = {},
  brandColorsHex = '',
  regulatoryMarks = '',
  presetId = 'marketplace_white',
  overrides = {},
  styleProfile = null,
  referenceViews = ['front'],
  fixHint = '',
  minLongEdgePx = 2048,
} = {}) {
  const { effectivePreset, material, styleProfile: sp } = resolveEffectivePackshotConfig({
    presetId,
    materialId,
    overrides,
    styleProfile,
  });

  const viewsList = Array.isArray(referenceViews) && referenceViews.length > 0 ? referenceViews : ['front'];
  const isMultiRef = viewsList.length > 1;
  const referencePolicy = isMultiRef
    ? `The attached images are different views of the same product (${viewsList.join(', ')}). Treat them together as the authoritative source; every side of the product must follow the view that shows it.`
    : "The attached image is the single authoritative source of the product's appearance.";
  const viewPolicy = isMultiRef
    ? 'The camera angle may differ from any single reference. Reconstruct each visible side strictly from the matching reference view. Do not show any side that no reference view covers.'
    : 'Show only sides visible in the reference. Keep the viewing angle within 15° of the reference angle. Never invent unseen sides.';

  const regList = formatRegulatoryMarksList(regulatoryMarks);
  const regulatoryPolicy =
    regList.length > 0
      ? `Keep these marks exactly as shown in the reference, never add, remove, or alter them: ${regList.join(', ')}. Keep every other informational mark (barcode, nutrition and ingredient panels, certification icons) exactly as well.`
      : 'Keep any BPOM, Halal, SNI, barcode, nutrition, ingredient, or certification marks exactly as in the reference. Never add, remove, or alter them.';

  const fillDesc =
    typeof effectivePreset.fill_percent === 'number'
      ? `Product fills ${effectivePreset.fill_percent}% of the frame height.`
      : `Composition crop note: ${effectivePreset.fill_percent}.`;

  const lines = [
    'PRODUCT PACKSHOT STUDIO — v3',
    '',
    '0. PRIORITY ORDER (higher wins on conflict)',
    '1) Product fidelity  2) Label legibility  3) Composition  4) Style and mood',
    '',
    '1. REFERENCE AND PRODUCT DATA',
    referencePolicy,
    `Product: ${productName.trim() || 'Unnamed Product'} | Category: ${productCategory.trim() || 'Consumer Product'} | Dominant material: ${material.id} | Real size: ${formatDimensionsText(dimensionsCm)}`,
    `Brand colors (anchor; override any color cast in the photo): ${formatBrandColorsText(brandColorsHex)}`,
    'Correct only photographic flaws: perspective distortion, dust, fingerprints, handling scratches, unwanted reflections, white-balance cast. Never correct the design itself.',
    '',
    '2. PRODUCT IDENTITY LOCK',
    'Reproduce exactly as in the reference: silhouette, proportions (height:width:depth ratio), cap/lid/closure shape, color distribution, packaging structure, logo position and size, label layout, surface finish.',
    'Text: copy every visible character exactly as in the reference. If text is too small to read, keep it as the same graphic texture in the same place; never substitute other words.',
    regulatoryPolicy,
    viewPolicy,
    '',
    '3. PHOTOGRAPHY DIRECTION',
    `Style: ${effectivePreset.style}`,
    `Camera: ${effectivePreset.camera_angle}. Composition: ${effectivePreset.composition}. ${fillDesc}`,
    `Lens: ${effectivePreset.lens}, low distortion; focus plane on the main logo or label.`,
    `Aspect ratio ${effectivePreset.aspect_ratio}, at least ${minLongEdgePx}px on the long edge, sRGB.`,
    '',
    '4. LIGHTING (matched to the material)',
    material.setup,
    `Key light from ${effectivePreset.key_direction}; fill ratio about ${effectivePreset.fill_ratio}. Avoid: ${material.avoid}.`,
    'All highlights, shadows, and reflections follow this one light direction.',
    `Shadow: ${effectivePreset.shadow}.`,
    '',
    '5. ENVIRONMENT',
    `Background: ${effectivePreset.background}`,
    `Surface: ${effectivePreset.surface}`,
    `Props: ${effectivePreset.props}`,
    `Mood: ${effectivePreset.atmosphere}. Mood affects light and color temperature only, never the product.`,
    '',
    '6. QUALITY',
    'Photorealistic materials, crisp edges, natural micro-contrast, accurate colors, clean professional retouching limited to dust and stray marks, high detail.',
    '',
    '7. SINGLE-PRODUCT RULE',
    'Exactly one product, in one piece, the same physical item as the reference.',
    'The frame contains only the product, the surface, and the listed props.',
    "No watermarks, captions, or any text beyond the product's own printing.",
    '',
    '8. SELF-CHECK BEFORE FINALIZING',
    'Compare with the reference: shape, proportions, color, logo position, label text, and regulatory marks all match. If anything differs, regenerate before output.',
  ];

  if (sp) {
    lines.push(
      '',
      `SERIES CONSISTENCY: follow this style profile (${sp.name || sp.id || 'brand profile'}) exactly: camera_angle=${effectivePreset.camera_angle}, key_direction=${effectivePreset.key_direction}, fill_ratio=${effectivePreset.fill_ratio}, color_temperature=${sp.color_temperature || '5500K'}, background=${effectivePreset.background}, shadow=${effectivePreset.shadow}, lens=${effectivePreset.lens}${sp.extra_notes ? `, notes=${sp.extra_notes}` : ''}.`
    );
  }

  const trimmedHint = String(fixHint || '').trim();
  if (trimmedHint) {
    lines.push('', `CORRECTION FROM PREVIOUS ATTEMPT: ${trimmedHint}`);
  }

  lines.push('', `NEGATIVE PROMPT: ${PACKSHOT_NEGATIVE_PROMPT}`);
  return lines.join('\n');
}

/**
 * Build the Two-Stage workflow prompt set from packshot_studio_v3.json (for 0-credit Copy Prompt export).
 */
export function buildPackshotTwoStagePrompts({
  presetId = 'marketplace_white',
  materialId = 'matte_plastic',
  overrides = {},
  styleProfile = null,
} = {}) {
  const { effectivePreset, material } = resolveEffectivePackshotConfig({
    presetId,
    materialId,
    overrides,
    styleProfile,
  });

  return {
    stage1Cutout:
      'Step 1 (Cutout): Remove the background of each reference photo to a transparent PNG with clean edges (matting). Fix perspective distortion and dust only. Do not repaint any product pixel.',
    stage2ScenePlate: [
      'Step 2 (Scene Plate — Empty Studio):',
      'Empty studio scene for a product packshot, no product in the frame.',
      `Background: ${effectivePreset.background}. Surface: ${effectivePreset.surface}. Props: ${effectivePreset.props}.`,
      `Lighting: ${material.setup} Key light from ${effectivePreset.key_direction}.`,
      `Leave a clear empty area at the center-bottom where a product will be placed (${typeof effectivePreset.fill_percent === 'number' ? `${effectivePreset.fill_percent}% fill` : effectivePreset.fill_percent}). Aspect ratio ${effectivePreset.aspect_ratio}. No text, no watermark.`,
    ].join('\n'),
    stage3Composite: `Step 3 (Composite): Place the cutout on the scene plate so it matches ${typeof effectivePreset.fill_percent === 'number' ? `${effectivePreset.fill_percent}%` : effectivePreset.fill_percent} of the frame height, using real dimensions for scale relative to props. Keep the product pixels untouched.`,
    stage4Harmonize: [
      'Step 4 (Harmonize):',
      `Blend this product into the scene realistically: add a contact shadow (${effectivePreset.shadow}) and surface reflection consistent with the key light from ${effectivePreset.key_direction}, and match edge color temperature.`,
      'Do not change the product itself: its shape, logo, label, text, and colors stay pixel-identical.',
    ].join('\n'),
  };
}

/**
 * Build Vision QA Inspector prompt following packshot_studio_v3.json `qa.vision_prompt_lines`.
 */
export function buildPackshotQaPrompt({
  presetId = 'marketplace_white',
  overrides = {},
  styleProfile = null,
  brandColorsHex = '',
  referenceViews = ['front'],
} = {}) {
  const { effectivePreset } = resolveEffectivePackshotConfig({
    presetId,
    overrides,
    styleProfile,
  });
  const viewsList = Array.isArray(referenceViews) && referenceViews.length > 0 ? referenceViews : ['front'];
  const fillSpec =
    typeof effectivePreset.fill_percent === 'number'
      ? `${effectivePreset.fill_percent}%`
      : String(effectivePreset.fill_percent);

  return [
    'You are a strict product-photo QA inspector.',
    `Image set A = the first ${viewsList.length} attached reference photo(s) of the real product (views: ${viewsList.join(', ')}). Image B = the final attached image (the generated packshot).`,
    `Preset requested: ${presetId}. Spec: aspect ratio ${effectivePreset.aspect_ratio}, background ${effectivePreset.background}, product fill ${fillSpec}.`,
    'Compare B against A only on product fidelity and spec compliance, not on artistic taste.',
    `Score each criterion from 0 to 10: shape_silhouette, proportions, color_accuracy (estimate the dominant brand colors as HEX in B and compare with ${formatBrandColorsText(brandColorsHex)}), logo_integrity (position, size, shape), text_fidelity (every readable word and number), regulatory_marks, spec_compliance.`,
    'Set single_product_only and no_extra_text_or_watermark to true or false.',
    'Return ONLY valid JSON, no markdown and no commentary:',
    '{"scores":{"shape_silhouette":0,"proportions":0,"color_accuracy":0,"logo_integrity":0,"text_fidelity":0,"regulatory_marks":0,"spec_compliance":0},"single_product_only":true,"no_extra_text_or_watermark":true,"detected_hex":["#RRGGBB"],"issues":["short factual issue"],"fix_hint":"one or two concrete sentences telling the generator what to restore, e.g. logo moved 10% right, restore the reference position"}',
  ].join('\n');
}

/**
 * Evaluate raw Vision QA JSON against packshot_studio_v3.json minimums & pass_rule.
 */
export function evaluatePackshotQaResult(rawQa = {}) {
  const rawScores = rawQa?.scores && typeof rawQa.scores === 'object' ? rawQa.scores : {};
  const scores = {};
  const failedCriteria = [];
  let sum = 0;

  for (const [key, minScore] of Object.entries(PACKSHOT_QA_MINIMUMS)) {
    const val = Number(rawScores[key]);
    const clamped = Number.isFinite(val) ? Math.max(0, Math.min(10, Math.round(val * 10) / 10)) : 0;
    scores[key] = clamped;
    sum += clamped;
    if (clamped < minScore) {
      failedCriteria.push({ key, score: clamped, min: minScore });
    }
  }

  const singleProductOnly = rawQa?.single_product_only === true;
  const noExtraTextOrWatermark = rawQa?.no_extra_text_or_watermark === true;
  if (!singleProductOnly) {
    failedCriteria.push({ key: 'single_product_only', score: 0, min: 1 });
  }
  if (!noExtraTextOrWatermark) {
    failedCriteria.push({ key: 'no_extra_text_or_watermark', score: 0, min: 1 });
  }

  const passed = failedCriteria.length === 0;
  const overallScore = Math.round((sum / Object.keys(PACKSHOT_QA_MINIMUMS).length) * 10) / 10;

  return {
    passed,
    overallScore,
    scores,
    minimums: PACKSHOT_QA_MINIMUMS,
    single_product_only: singleProductOnly,
    no_extra_text_or_watermark: noExtraTextOrWatermark,
    detected_hex: Array.isArray(rawQa?.detected_hex)
      ? rawQa.detected_hex.map((h) => String(h || '').trim()).filter(Boolean).slice(0, 6)
      : [],
    issues: Array.isArray(rawQa?.issues)
      ? rawQa.issues.map((i) => String(i || '').trim()).filter(Boolean).slice(0, 8)
      : [],
    fix_hint: String(rawQa?.fix_hint || '').trim(),
    failedCriteria,
  };
}

/**
 * Generate a Single-Pass Product Packshot via OpenAI /v1/responses using configured defaultModel (gpt-6.1-terra).
 */
export async function generatePackshotImage({
  referenceImages = [],
  productName = '',
  productCategory = '',
  materialId = 'matte_plastic',
  dimensionsCm = {},
  brandColorsHex = '',
  regulatoryMarks = '',
  presetId = 'marketplace_white',
  overrides = {},
  styleProfile = null,
  fixHint = '',
  quality = 'medium',
  visionTemperature,
  llmConfig = DEFAULT_LLM_CONFIG,
  apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 55_000,
} = {}) {
  const refs = Array.isArray(referenceImages) ? referenceImages.slice(0, 4) : [];
  if (refs.length === 0) {
    return {
      ok: false,
      status: 400,
      reason: 'MISSING_REFERENCE_IMAGES',
      error: 'Unggah minimal 1 foto referensi produk terlebih dahulu.',
    };
  }

  const validImageUrls = [];
  const validViews = [];
  for (const ref of refs) {
    const src = typeof ref === 'string' ? ref : ref?.dataUrl || '';
    const parsed = extractSafeImageDataUrl(src);
    if (!parsed) {
      return {
        ok: false,
        status: 400,
        reason: 'INVALID_REFERENCE_IMAGE',
        error: 'Semua foto referensi produk harus berupa gambar PNG, JPG, atau WEBP yang valid (maks 2.5MB base64).',
      };
    }
    validImageUrls.push(parsed.dataUrl);
    validViews.push(typeof ref === 'object' && ref?.view ? String(ref.view) : 'front');
  }

  if (!String(productName || '').trim() || !String(productCategory || '').trim()) {
    return {
      ok: false,
      status: 400,
      reason: 'MISSING_PRODUCT_DATA',
      error: 'Nama produk dan kategori produk wajib diisi.',
    };
  }

  const resolvedQuality = quality === 'high' ? 'high' : 'medium';
  const creditsCost = PACKSHOT_CREDIT_COSTS[resolvedQuality];
  const { effectivePreset } = resolveEffectivePackshotConfig({
    presetId,
    materialId,
    overrides,
    styleProfile,
  });
  const outputSize = resolvePackshotOutputSize(effectivePreset.aspect_ratio);
  const promptUsed = buildPackshotPrompt({
    productName,
    productCategory,
    materialId,
    dimensionsCm,
    brandColorsHex,
    regulatoryMarks,
    presetId,
    overrides,
    styleProfile,
    referenceViews: validViews,
    fixHint,
  });

  const effectiveConfig = normalizeLlmConfig({
    ...(llmConfig || DEFAULT_LLM_CONFIG),
    ...(typeof visionTemperature === 'number' && Number.isFinite(visionTemperature)
      ? { visionTemperature }
      : {}),
  });
  const activeModel = effectiveConfig.defaultModel || 'gpt-6.1-terra';
  const samplingParams = buildLlmSamplingParams({
    model: activeModel,
    hasVisionImages: true,
    llmConfig: effectiveConfig,
    apiSurface: 'responses',
  });

  const apiRes = await callOpenAIResponsesImageTool({
    model: activeModel,
    geminiImageModel: resolveGeminiImageModel(effectiveConfig),
    samplingParams,
    promptText: promptUsed,
    imageDataUrls: validImageUrls,
    size: outputSize,
    quality: resolvedQuality,
    action: 'edit',
    outputFormat: 'png',
    apiKey,
    fetchImpl,
    timeoutMs,
  });

  if (!apiRes.ok) {
    return apiRes;
  }

  return {
    ok: true,
    imageDataUrl: apiRes.imageDataUrl,
    promptUsed,
    quality: resolvedQuality,
    size: outputSize,
    aspectRatio: effectivePreset.aspect_ratio,
    creditsCost,
  };
}

/**
 * Inspect generated packshot against reference photo(s) using gpt-6.1-terra Vision QA.
 */
export async function inspectPackshotWithVisionQa({
  referenceImages = [],
  packshotImage = '',
  presetId = 'marketplace_white',
  overrides = {},
  styleProfile = null,
  brandColorsHex = '',
  visionTemperature,
  llmConfig = DEFAULT_LLM_CONFIG,
  apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 25_000,
} = {}) {
  const refs = Array.isArray(referenceImages) ? referenceImages.slice(0, 4) : [];
  if (refs.length === 0) {
    return {
      ok: false,
      status: 400,
      reason: 'MISSING_REFERENCE_IMAGES',
      error: 'Foto referensi produk dibutuhkan untuk Vision QA.',
    };
  }

  const refUrls = [];
  const refViews = [];
  for (const ref of refs) {
    const parsed = extractSafeImageDataUrl(typeof ref === 'string' ? ref : ref?.dataUrl || '');
    if (!parsed) {
      return {
        ok: false,
        status: 400,
        reason: 'INVALID_REFERENCE_IMAGE',
        error: 'Foto referensi produk tidak valid untuk Vision QA.',
      };
    }
    refUrls.push(parsed.dataUrl);
    refViews.push(typeof ref === 'object' && ref?.view ? String(ref.view) : 'front');
  }

  const parsedPackshot = extractSafeImageDataUrl(packshotImage, 6_000_000);
  if (!parsedPackshot) {
    return {
      ok: false,
      status: 400,
      reason: 'INVALID_PACKSHOT_IMAGE',
      error: 'Gambar hasil packshot tidak valid untuk dianalisis QA.',
    };
  }

  const qaPrompt = buildPackshotQaPrompt({
    presetId,
    overrides,
    styleProfile,
    brandColorsHex,
    referenceViews: refViews,
  });

  const effectiveConfig = normalizeLlmConfig({
    ...(llmConfig || DEFAULT_LLM_CONFIG),
    ...(typeof visionTemperature === 'number' && Number.isFinite(visionTemperature)
      ? { visionTemperature }
      : {}),
  });
  const activeModel = effectiveConfig.defaultModel || 'gpt-6.1-terra';
  const samplingParams = buildLlmSamplingParams({
    model: activeModel,
    hasVisionImages: true,
    llmConfig: effectiveConfig,
    apiSurface: 'responses',
  });

  const userContentParts = [
    { type: 'input_text', text: qaPrompt },
    ...refUrls.map((url) => ({ type: 'input_image', image_url: url, detail: 'high' })),
    { type: 'input_image', image_url: parsedPackshot.dataUrl, detail: 'high' },
  ];

  const apiRes = await callOpenAIResponsesJson({
    model: activeModel,
    samplingParams,
    userContentParts,
    maxOutputTokens: 700,
    apiKey,
    fetchImpl,
    timeoutMs,
  });

  if (!apiRes.ok) {
    return apiRes;
  }

  const evaluation = evaluatePackshotQaResult(apiRes.data);
  return {
    ok: true,
    qaPromptUsed: qaPrompt,
    evaluation,
    creditsCost: PACKSHOT_CREDIT_COSTS.qa,
  };
}
