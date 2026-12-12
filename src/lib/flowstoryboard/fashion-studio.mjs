/**
 * Fashion Studio — OUTFIT 3 QUARTER VIEW Image Fusion Engine
 * Combines Image 1 (Model Face / AI Gallery Anchor) + Image 2 (Outfit / Dress Reference)
 * into a 3-view studio sheet (#FFFFFF or custom studio backdrop) via OpenAI Responses API (/v1/responses)
 * driven by gpt-6.1-terra + image_generation tool.
 */

import {
  AI_MODEL_GALLERY,
  OUTFIT_3QV_VERBATIM_PROMPT,
} from './product-ad-models.mjs';
import {
  DEFAULT_LLM_CONFIG,
  buildLlmSamplingParams,
  normalizeLlmConfig,
  resolveGeminiImageModel,
} from './llm-config.mjs';
import {
  arrayBufferToBase64,
  callOpenAIResponsesImageTool,
  extractSafeImageDataUrl,
  parseImageDataUrlToBlob,
} from './responses-image-client.mjs';

export { parseImageDataUrlToBlob };

export const FASHION_3QV_CREDIT_COSTS = {
  medium: 15,
  high: 40,
};

export const STUDIO_3QV_CREDIT_COST = 15;

export const STUDIO_3QV_PRODUCT_CATEGORIES = [
  { id: 'wearable', label: 'Fashion & Busana (Outfit / Dress)', badge: 'Baju / Hijab / Busana' },
];

export const STUDIO_3QV_BACKGROUND_OPTIONS = [
  {
    id: 'auto',
    label: 'Otomatis Sesuai Produk (Smart Context)',
    hint: 'Pilih latar studio alami paling cocok dengan kategori produk',
    promptDirective: '',
  },
  {
    id: 'pure_white',
    label: 'Studio Putih Bersih (#FFFFFF)',
    hint: 'Polos kontras tinggi untuk marketplace & e-commerce',
    promptDirective:
      'PURE SOLID WHITE background (#FFFFFF) for the entire canvas, zero clutter, no dividing lines, clean seamless studio sweep.',
  },
  {
    id: 'warm_cream',
    label: 'Warm Cream / Aesthetic Beige Studio',
    hint: 'Lembut & editorial hangat untuk fashion, hijab & skincare',
    promptDirective:
      'Warm pastel cream-beige editorial studio cyclorama backdrop (#F6F1EA) with soft seamless gradient falloff, gentle diffused daylight warmth, and zero visual clutter.',
  },
  {
    id: 'cafe_timber',
    label: 'Kafe & Meja Kayu Hangat (F&B)',
    hint: 'Nuansa kafe cozy & natural bokeh yang menggugah selera',
    promptDirective:
      'Warm artisan cafe studio environment with subtle pale oak timber tabletop accent in foreground and creamy golden sunlit architectural bokeh in background while keeping model face and product label 100% razor-sharp.',
  },
  {
    id: 'modern_tech',
    label: 'Meja Kerja Modern / Tech Studio',
    hint: 'Bersih futuristik minimalis untuk gadget & SaaS',
    promptDirective:
      'Clean modern minimalist tech desk studio environment with smooth matte concrete architectural background, soft indirect cool-neutral key fill, and unobtrusive depth bokeh.',
  },
  {
    id: 'luxury_dark',
    label: 'Luxury Dark Charcoal + Rim Light',
    hint: 'Kontras premium elegan untuk parfum, jam & produk mewah',
    promptDirective:
      'Refined deep matte charcoal luxury studio backdrop (#18181D) with crisp sculpted silver-warm rim light outlining hair, shoulders, and product edges while front key light keeps face and product label 100% luminous and readable.',
  },
  {
    id: 'outdoor_natural',
    label: 'Outdoor Pagi Natural / Lifestyle Bokeh',
    hint: 'Cahaya pagi segar organik dengan depth-of-field halus',
    promptDirective:
      'Soft golden-hour morning outdoor lifestyle daylight setting with creamy organic greenery and airy architectural bokeh, gentle natural skin tones, zero harsh flare obscuring face or product.',
  },
];

export const STUDIO_3QV_POSE_STYLES = [
  {
    id: 'auto',
    label: 'Otomatis Sesuai Produk (Natural Anti-Kaku)',
    hint: 'Menyesuaikan produk agar pose rileks & tidak terlihat seperti robot',
    promptDirective:
      'Adaptive natural anti-stiffness posing tailored to product category: relaxed shoulder slope, natural weight shift, soft organic hand articulation, warm micro-smile or calm attentive eyes, with natural subtle variation across Left, Center, and Right views.',
  },
  {
    id: 'casual_friendly',
    label: 'Tersenyum Hangat & Santai',
    hint: 'Ekspresi ramah bersahabat, bahu rileks, eye-contact nyaman',
    promptDirective:
      'Warm authentic approachable smile (not rigid teeth grin), relaxed dropped shoulders, subtle organic head tilt and conversational posture as if greeting a viewer warmly.',
  },
  {
    id: 'product_demo',
    label: 'Aktif Memegang / Demonstrasi Produk',
    hint: 'Fokus interaksi produk alami dengan posisi jari tidak menutupi label',
    promptDirective:
      'Active natural creator demonstration pose: model cradles, presents, or gently angles the product toward camera with light fingertip support at edges/base only, slight natural lean-in, authentic micro-engagement without covering logos or labels.',
  },
  {
    id: 'editorial_confident',
    label: 'Editorial Elegan & Percaya Diri',
    hint: 'Postur high-fashion graceful, dagu tenang, garis bahu elegan',
    promptDirective:
      'Editorial campaign poise: graceful elongated neck, composed high-fashion chin angle, confident serene eyes, subtle asymmetry in stance/arms across each view for luxury commercial polish.',
  },
  {
    id: 'candid_ugc',
    label: 'Candid Dinamis / UGC Authentic',
    hint: 'Nuansa foto kreator sungguhan yang spontan & relatable',
    promptDirective:
      'Authentic UGC creator mid-motion candids: relaxed natural breathing posture, subtle hand motion and lively spontaneous eye expressions, avoiding mirrored clones across panels while keeping face and product 100% identical.',
  },
];

export const STUDIO_3QV_ASPECT_RATIOS = [
  {
    id: 'wide',
    label: 'Wide (3:2)',
    size: '1536x1024',
    orientation: 'horizontal',
    badge: '1536×1024 • Standar Studio',
    description: '3 sudut sejajar horizontal (Kiri • Depan • Kanan)',
  },
  {
    id: '16:9',
    label: '16:9 Widescreen',
    size: '1536x864',
    orientation: 'horizontal',
    badge: '1536×864 • YouTube / Web',
    description: 'Layar lebar sinematik 3 sudut horizontal sejajar',
  },
  {
    id: '9:16',
    label: '9:16 Vertical Story',
    size: '864x1536',
    orientation: 'vertical',
    badge: '864×1536 • TikTok / Reels',
    description: '3 frame bertumpuk vertikal agar wajah & produk tetap besar',
  },
];

export function resolveStudio3qvAspectRatio(aspectRatio = 'wide') {
  const normalized = String(aspectRatio || '').trim().toLowerCase();
  return (
    STUDIO_3QV_ASPECT_RATIOS.find((item) => item.id.toLowerCase() === normalized) ||
    STUDIO_3QV_ASPECT_RATIOS[0]
  );
}

export function resolveStudio3qvSize(aspectRatio = 'wide') {
  return resolveStudio3qvAspectRatio(aspectRatio).size;
}

function resolveSmartBackgroundDirective(backgroundId = 'pure_white') {
  const bgOption =
    STUDIO_3QV_BACKGROUND_OPTIONS.find((item) => item.id === backgroundId) ||
    STUDIO_3QV_BACKGROUND_OPTIONS.find((item) => item.id === 'pure_white');
  if (bgOption && bgOption.id !== 'auto') {
    return bgOption.promptDirective;
  }

  return 'Clean high-end editorial studio cyclorama backdrop (#F6F4F1) with soft sculptural depth and flattering diffused wrap light that keeps fabric drape crisp.';
}

function resolvePoseDirective(poseStyleId = 'auto') {
  const poseOption =
    STUDIO_3QV_POSE_STYLES.find((item) => item.id === poseStyleId) || STUDIO_3QV_POSE_STYLES[0];

  return [
    `MODEL POSE & NATURAL ANTI-STIFFNESS DIRECTION (${poseOption.label}):`,
    `- ${poseOption.promptDirective}`,
    '- Show effortless natural garment movement, subtle collar/sleeve adjustment or relaxed arm placement, natural asymmetric stance between Left, Center, and Right frames.',
    '- Strict Anti-Clone Rule: Avoid stiff symmetrical mannequin arms or robotic identical frozen posture across panels — introduce subtle lifelike head tilt, breathing posture, and gentle movement per angle while locking facial identity and outfit 100%.',
  ].join('\n');
}

/**
 * Build the Fashion OUTFIT 3 QUARTER VIEW prompt, adapting background, natural pose, and aspect ratio.
 */
export function buildFashion3QuarterViewPrompt({
  faceMode = 'custom',
  galleryModelId = '',
  outfitNotes = '',
  productCategory: _productCategory = 'wearable',
  productName = '',
  backgroundId = 'pure_white',
  poseStyleId = 'auto',
  aspectRatio = 'wide',
  hasFaceImage = true,
  models = AI_MODEL_GALLERY,
} = {}) {
  const modelList = Array.isArray(models) && models.length > 0 ? models : AI_MODEL_GALLERY;
  const galleryModel = modelList.find((m) => m.id === galleryModelId) || modelList[0];
  const ratioMeta = resolveStudio3qvAspectRatio(aspectRatio);
  const bgDirective = resolveSmartBackgroundDirective(backgroundId);
  const poseBlock = resolvePoseDirective(poseStyleId);

  const outfitLabel = productName?.trim()
    ? `OUTFIT / DRESS "${productName.trim()}"`
    : 'OUTFIT / DRESS reference';

  const refBlock =
    faceMode === 'gallery' && !hasFaceImage
      ? `REFERENCE MAPPING:
- Use this exact model identity as the FACE & APPEARANCE lock: ${galleryModel.appearanceAnchor}
- Reference Image 1 (attached): ${outfitLabel}. Reproduce 100% faithfully: garment silhouette, fabric texture, seams, pleats, and true colors.`
      : `REFERENCE MAPPING:
- Reference Image 1 (attached first): Character FACE reference (${faceMode === 'gallery' ? `${galleryModel.label}${galleryModel.appearanceAnchor ? ` (${galleryModel.appearanceAnchor})` : ''}` : 'User custom uploaded model'}). Preserve 100% exact facial identity, skin tone, bone structure, hair/hijab silhouette, and expression.
- Reference Image 2 (attached second): ${outfitLabel}. Reproduce 100% faithfully: garment silhouette, fabric texture, seams, pleats, and true colors.`;

  const extra = String(outfitNotes || '').trim();
  const extraBlock = extra ? `\n\nADDITIONAL FASHION STYLING NOTES:\n${extra}` : '';

  const isLegacyPureWhiteWide =
    backgroundId === 'pure_white' &&
    poseStyleId === 'auto' &&
    ratioMeta.id === 'wide';

  if (isLegacyPureWhiteWide) {
    return `${OUTFIT_3QV_VERBATIM_PROMPT}\n\n${refBlock}\n\n${poseBlock}${extraBlock}`;
  }

  const framingTask =
    ratioMeta.orientation === 'vertical'
      ? [
          `TASK & ASPECT RATIO (${ratioMeta.size} VERTICAL PORTRAIT 9:16): Generate a SINGLE VERTICAL 9:16 (${ratioMeta.size}) image cleanly organized into THREE distinct medium close-up (waist-up) panels stacked vertically from TOP to BOTTOM:`,
          '- TOP PANEL: Left profile / 3/4 view of the character wearing the exact Image 2 outfit (facing left).',
          '- MIDDLE PANEL: Front-facing view of the character wearing the exact Image 2 outfit (looking directly at the camera).',
          '- BOTTOM PANEL: Right profile / 3/4 view of the character wearing the exact Image 2 outfit (facing right).',
          '- Ensure generous vertical breathing room inside each stacked frame so the model face and outfit remain large, crisp, and completely uncropped for mobile 9:16 Reels/TikTok.',
        ]
      : [
          `TASK & ASPECT RATIO (${ratioMeta.size} ${ratioMeta.id === '16:9' ? 'WIDESCREEN 16:9' : 'LANDSCAPE WIDE'}): Generate a SINGLE HORIZONTAL ${ratioMeta.size} image containing three distinct medium close-up (waist-up) views of the exact same character placed side-by-side:`,
          '- LEFT SIDE: Left profile view of the character (facing left).',
          '- CENTER: Front-facing view of the character (looking directly at the camera).',
          '- RIGHT SIDE: Right profile view of the character (facing right).',
        ];

  const basePrompt = [
    'OUTFIT 3 QUARTER VIEW',
    'You are given two reference images:',
    "• Image 1 = The character's FACE reference",
    '• Image 2 = The OUTFIT / DRESS reference',
    ...framingTask,
    'CRITICAL FACE & OUTFIT RULE:',
    '- The face must be a 100% pixel-perfect match to Image 1 across ALL THREE views. No changes to facial features, bone structure, or skin tone.',
    '- The outfit must exactly match Image 2 across ALL THREE views (exact fabric drape, buttons, seams, prints, and colors).',
    '- All three views must look like the exact same person wearing the exact same clothes naturally without stiff robotic repetition.',
    'DETAILS:',
    '- Framing: Each of the three views must be a medium close-up (waist-up shot, framed from head to stomach).',
    `- Background: ${bgDirective}`,
    '- Lighting: Soft, even cinematic studio lighting matched realistically to the selected environment.',
    'CAMERA & QUALITY (CINEMATIC MASTERPIECE):',
    `- Camera: Shot on ARRI Alexa 65 with 35mm Prime Lens calibrated cleanly for ${ratioMeta.size} three-view framing`,
    '- Resolution: Exceeding 4K, native 8K RAW cinematic still',
    '- Quality: Ultra-High Definition, hyper-detailed, photorealistic masterpiece, flawless skin texture, sharp focus on all three faces, professional color grading.',
  ].join('\n');

  return `${basePrompt}\n\n${refBlock}\n\n${poseBlock}${extraBlock}`;
}

/**
 * Call OpenAI Responses API (/v1/responses) with configured defaultModel (default: gpt-6.1-terra)
 * and image_generation tool to fuse Model Face + Any Product/Outfit into the chosen aspect ratio PNG.
 */
export async function generateFashion3QuarterViewImage({
  faceImage = '',
  outfitImage = '',
  faceMode = 'custom',
  galleryModelId = '',
  outfitNotes = '',
  productCategory = '',
  productName = '',
  backgroundId = 'pure_white',
  poseStyleId = 'auto',
  aspectRatio = 'wide',
  quality: _quality = 'medium',
  visionTemperature,
  llmConfig = DEFAULT_LLM_CONFIG,
  inputFidelity: _inputFidelity = '',
  models = AI_MODEL_GALLERY,
  apiKey = process.env.OPENAI_API_KEY || '',
  fetchImpl = globalThis.fetch,
  timeoutMs = 55_000,
} = {}) {
  const outfitData = extractSafeImageDataUrl(outfitImage);
  if (!outfitData) {
    return {
      ok: false,
      status: 400,
      reason: 'INVALID_OUTFIT_IMAGE',
      error: 'Foto Produk / Outfit (Image 2) wajib berupa gambar PNG, JPG, atau WEBP yang valid.',
    };
  }

  const modelList = Array.isArray(models) && models.length > 0 ? models : AI_MODEL_GALLERY;
  let faceDataUrl = faceImage ? extractSafeImageDataUrl(faceImage)?.dataUrl || '' : '';
  if (faceMode === 'gallery' && !faceDataUrl && galleryModelId) {
    const galleryModel = modelList.find((m) => m.id === galleryModelId);
    if (galleryModel?.previewImage) {
      if (galleryModel.previewImage.startsWith('data:image/')) {
        faceDataUrl = extractSafeImageDataUrl(galleryModel.previewImage)?.dataUrl || '';
      } else if (typeof fetchImpl === 'function') {
        try {
          const previewUrl = galleryModel.previewImage.startsWith('http')
            ? galleryModel.previewImage
            : `https://www.fixprom.com${galleryModel.previewImage}`;
          const previewResp = await fetchImpl(previewUrl);
          if (previewResp.ok) {
            const arrBuf = await previewResp.arrayBuffer();
            if (arrBuf.byteLength > 0) {
              faceDataUrl = `data:image/jpeg;base64,${arrayBufferToBase64(arrBuf)}`;
            }
          }
        } catch {
          // Fallback smoothly to text appearanceAnchor if CDN fetch is unavailable
        }
      }
    }
  }
  if (faceMode === 'custom' && !faceDataUrl) {
    return {
      ok: false,
      status: 400,
      reason: 'INVALID_FACE_IMAGE',
      error: 'Foto Wajah Model (Image 1) wajib diunggah atau pilih model dari AI Model Gallery.',
    };
  }

  const effectiveConfig = normalizeLlmConfig({
    ...(llmConfig || DEFAULT_LLM_CONFIG),
    ...(typeof visionTemperature === 'number' && Number.isFinite(visionTemperature)
      ? { visionTemperature }
      : {}),
  });
  const activeModel = effectiveConfig.defaultModel || 'gpt-6.1-terra';
  const resolvedQuality = 'medium';
  const creditsCost = STUDIO_3QV_CREDIT_COST;
  const ratioMeta = resolveStudio3qvAspectRatio(aspectRatio);
  const promptUsed = buildFashion3QuarterViewPrompt({
    faceMode,
    galleryModelId,
    outfitNotes,
    productCategory,
    productName,
    backgroundId,
    poseStyleId,
    aspectRatio: ratioMeta.id,
    hasFaceImage: Boolean(faceDataUrl),
    models: modelList,
  });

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
    imageDataUrls: [...(faceDataUrl ? [faceDataUrl] : []), outfitData.dataUrl],
    size: ratioMeta.size,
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
    aspectRatio: ratioMeta.id,
    size: ratioMeta.size,
    creditsCost,
  };
}
