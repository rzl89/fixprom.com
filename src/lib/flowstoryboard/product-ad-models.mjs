/**
 * Shared Product Advertisement Model Gallery & OUTFIT_3_QUARTER_VIEW Fusion Rules
 * Used by api/v1-tools.js, api/mcp.js, api/generate.js, and ToolsPage.
 */

export const AI_MODEL_GALLERY_SETTINGS_KEY = 'ai_model_gallery_overrides';

export const AI_MODEL_UPLOAD_RULES = {
  maxFileBytes: 2 * 1024 * 1024, // 2 MB raw file max
  minWidth: 400,
  minHeight: 400,
  maxOutputDim: 768,
  outputQuality: 0.88,
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
};

const MAX_OVERRIDE_DATAURL_LEN = 800_000;
const GALLERY_CACHE_TTL_MS = 60_000;

export const AI_MODEL_GALLERY = [
  {
    id: 'f_01',
    label: 'Aira — Modern Urban Indonesia',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: false,
    previewImage: '/previews/models/f_01.jpg',
    ageRange: '24–28',
    skinTone: 'Sawo matang cerah (NC25–30)',
    hairStyle: 'Rambut hitam lurus sebahu belah samping rapi',
    facialFeatures: 'Wajah oval simetris cantik khas Indonesia modern, mata almond ekspresif, tulang pipi tegas, rahang proporsional, riasan clean minimal',
    bodyType: 'Ramping & proporsional ideal (168 cm)',
    ethnicity: 'Indonesia (Jawa / Jakarta Modern)',
    defaultStyle: '01_cinematic_realistic',
    bestFor: ['skincare', 'fashion', 'tech accessories', 'lifestyle'],
    appearanceAnchor:
      'Aira — 24–28 yo stunningly beautiful Indonesian woman (Javanese/Jakarta heritage), symmetrical oval face, almond expressive eyes, defined cheekbones, warm glowing NC25–30 skin, sleek shoulder-length straight black side-parted hair, clean minimal makeup, slender ideal model posture & proportions (168 cm)',
  },
  {
    id: 'f_02',
    label: 'Sari — Natural Beauty Indonesia',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: false,
    previewImage: '/previews/models/f_02.jpg',
    ageRange: '20–25',
    skinTone: 'Kuning langsat–sawo matang glowing (NC35)',
    hairStyle: 'Rambut hitam panjang bergelombang belah tengah berkilau',
    facialFeatures: 'Wajah Indonesia klasik simetris menawan, mata bulat ekspresif cerah, senyum hangat memikat, kulit dewy sehat bercahaya',
    bodyType: 'Atletis ramping & proporsional ideal (167 cm)',
    ethnicity: 'Indonesia (Jawa Klasik)',
    defaultStyle: '10_documentary_realism',
    bestFor: ['skincare', 'health supplements', 'sports apparel', 'F&B', 'natural', 'eco'],
    appearanceAnchor:
      'Sari — 20–25 yo stunning Indonesian Javanese woman, symmetrical classic Indonesian facial beauty, warm radiant golden-tan NC35 dewy skin, long glossy wavy black center-parted hair, bright expressive eyes, warm captivating smile, fit athletic proportional ideal model build (167 cm)',
  },
  {
    id: 'f_03',
    label: 'Mika — Gen-Z Modern Indonesia',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: false,
    previewImage: '/previews/models/f_03.jpg',
    ageRange: '19–23',
    skinTone: 'Kuning langsat cerah merona (NC20)',
    hairStyle: 'Rambut hitam panjang bergelombang lembut belah tengah',
    facialFeatures: 'Wajah oval-heart cantik proporsional khas Indonesia modern, rahang tegas halus, riasan lembut alami',
    bodyType: 'Semampai ramping & proporsional ideal (165 cm)',
    ethnicity: 'Indonesia (Manado / Modern Nusantara)',
    defaultStyle: '15_ugc_handheld',
    bestFor: ['beauty products', 'fashion accessories', 'TikTok affiliate', 'gadgets', 'ugc'],
    appearanceAnchor:
      'Mika — 19–23 yo very pretty young Indonesian woman (Manado / Modern Nusantara heritage), symmetrical oval-heart face, smooth clear jawline, glowing fair-warm NC20 skin, long dark-brown-black soft wavy center-parted hair, poised youthful expression, slender balanced ideal proportions (165 cm)',
  },
  {
    id: 'f_04',
    label: 'Rania — Luxury Modest Hijab',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: true,
    previewImage: '/previews/models/f_04.jpg',
    ageRange: '26–32',
    skinTone: 'Putih gading hangat bersih (NC25)',
    hairStyle: 'Berhijab — Pashmina/chiffon putih bersih rapi elegan',
    facialFeatures: 'Wajah cantik anggun Indonesia, tulang pipi tegas, alis rapi simetris, rahang ideal, riasan editorial lembut berkelas',
    bodyType: 'Tinggi semampai & postur ideal (170 cm)',
    ethnicity: 'Indonesia (Minang / Indo-Arab)',
    defaultStyle: '18_dark_editorial_3d',
    bestFor: ['modest fashion', 'hijab', 'luxury goods', 'fragrance', 'perfume', 'premium fashion', 'jewellery'],
    appearanceAnchor:
      'Rania — 26–32 yo elegant gorgeous Indonesian modest fashion woman ALWAYS wearing a neatly draped clean white luxury chiffon hijab framing her symmetrical sculpted face, high cheekbones, defined eyebrows, calm poised gaze, clear NC25 skin, tall slender ideal model posture (170 cm)',
  },
  {
    id: 'f_05',
    label: 'Dewi — Modern Casual Hijab',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: true,
    previewImage: '/previews/models/f_05.jpg',
    ageRange: '23–28',
    skinTone: 'Kuning langsat cerah merona (NC30)',
    hairStyle: 'Berhijab — Hijab segi empat olive-sage rapi modern',
    facialFeatures: 'Wajah cantik natural Sunda-Indonesia simetris, mata hitam berbinar ramah, kulit glowing sehat, senyum tulus menawan',
    bodyType: 'Ramping & postur proporsional ideal (166 cm)',
    ethnicity: 'Indonesia (Sunda / Jawa Barat)',
    defaultStyle: '10_documentary_realism',
    bestFor: ['hijab', 'muslimah', 'organic beauty', 'gamis', 'eco products', 'wellness', 'skincare'],
    appearanceAnchor:
      'Dewi — 23–28 yo radiant beautiful Indonesian Sundanese woman ALWAYS wearing a neat modern dark olive-green voile square hijab pinned cleanly under the chin, showcasing her bright symmetrical Indonesian face, sparkling dark eyes, soft natural rosy lips, warm radiant smile, glowing NC30 skin, slim proportional ideal build (166 cm)',
  },
  {
    id: 'm_01',
    label: 'Raka — Modern Athletic Indonesia',
    gender: 'Male',
    genderLabel: 'Pria',
    hijab: false,
    previewImage: '/previews/models/m_01.jpg',
    ageRange: '25–30',
    skinTone: 'Sawo matang bersih (NW30)',
    hairStyle: 'Rambut hitam pendek side-part rapi bersih',
    facialFeatures: 'Wajah ganteng maskulin khas Indonesia modern, rahang tegas simetris, tulang pipi kuat, sorot mata tajam percaya diri, senyum hangat',
    bodyType: 'Atletis bahu bidang & proporsional ideal (178 cm)',
    ethnicity: 'Indonesia (Bali / Nusantara)',
    defaultStyle: '01_cinematic_realistic',
    bestFor: ['tech gadgets', 'grooming', 'menswear', 'fintech apps', 'saas'],
    appearanceAnchor:
      'Raka — 25–30 yo strikingly handsome Indonesian man (Balinese/Nusantara heritage), chiseled symmetrical jawline, strong cheekbones, sharp confident dark eyes, short clean neat black side-part hair, subtle clean mustache/grooming, warm calm smile, warm NW30 skin, lean athletic broad-shouldered ideal posture (178 cm)',
  },
  {
    id: 'm_02',
    label: 'Faiz — Youthful Streetwear Indonesia',
    gender: 'Male',
    genderLabel: 'Pria',
    hijab: false,
    previewImage: '/previews/models/m_02.jpg',
    ageRange: '20–25',
    skinTone: 'Sawo matang hangat (NW35)',
    hairStyle: 'Rambut hitam ikal bertekstur rapi model modern crop',
    facialFeatures: 'Wajah ganteng kharismatik anak muda Indonesia, hidung mancung proporsional, rahang bersih tegas, tatapan tajam memikat',
    bodyType: 'Atletis ramping & postur ideal (176 cm)',
    ethnicity: 'Indonesia (Sunda / Betawi)',
    defaultStyle: '15_ugc_handheld',
    bestFor: ['streetwear', 'fashion', 'sneakers', 'electronics', 'TikTok Shop affiliate'],
    appearanceAnchor:
      'Faiz — 20–25 yo handsome charismatic young Indonesian man (Sundanese/Betawi heritage), symmetrical handsome face, clean defined jaw and proportional nose, sharp expressive dark eyes, textured dark-black wavy-curly crop hair, warm golden-tan NW35 skin, fit proportional lean ideal build (176 cm)',
  },
  {
    id: 'm_03',
    label: 'Hendra — Executive Premium Indonesia',
    gender: 'Male',
    genderLabel: 'Pria',
    hijab: false,
    previewImage: '/previews/models/m_03.jpg',
    ageRange: '30–36',
    skinTone: 'Kuning langsat bersih (NW25)',
    hairStyle: 'Rambut hitam rapi model executive sleek comb-over',
    facialFeatures: 'Wajah ganteng dewasa khas eksekutif Indonesia, tulang pipi tegas, rahang bersih simetris, senyum ramah berwibawa',
    bodyType: 'Bahu bidang atletis & tinggi ideal (180 cm)',
    ethnicity: 'Indonesia (Indo-Nusantara)',
    defaultStyle: '07_3d_product_commercial',
    bestFor: ['luxury watches', 'perfume', 'menswear', 'premium skincare', 'property', 'financial services', 'saas'],
    appearanceAnchor:
      'Hendra — 30–36 yo distinguished handsome Indonesian executive man (Indo-Nusantara heritage), sculpted cheekbones, clean symmetrical masculine jawline, sleek classic neat black executive hair, poised confident warm smile, clear NW25 skin, tall broad-shouldered fit ideal athletic posture (180 cm)',
  },
];

export const OUTFIT_3QV_VERBATIM_PROMPT = `OUTFIT 3 QUARTER VIEW
You are given two reference images:
• Image 1 = The character's FACE reference
• Image 2 = The OUTFIT / DRESS reference
TASK: Generate a SINGLE LANDSCAPE-ORIENTED image containing three distinct medium close-up (waist-up) views of the exact same character placed side-by-side. 
- LEFT SIDE: Left profile view of the character (facing left).
- CENTER: Front-facing view of the character (looking directly at the camera).
- RIGHT SIDE: Right profile view of the character (facing right).
CRITICAL FACE & OUTFIT RULE: 
- The face must be a 100% pixel-perfect match to Image 1 across ALL THREE views. No changes to facial features, bone structure, or skin tone.
- The outfit must exactly match Image 2 across ALL THREE views.
- All three views must look like the exact same person wearing the exact same clothes.
DETAILS:
- Framing: Each of the three views must be a medium close-up (waist-up shot, framed from head to stomach).
- Background: PURE SOLID WHITE background (#FFFFFF) for the entire landscape image, no shadows, no dividing lines, no objects.
- Lighting: Soft, even cinematic studio lighting illuminating all three views equally.
CAMERA & QUALITY (CINEMATIC MASTERPIECE):
- Camera: Shot on ARRI Alexa 65 with 35mm Prime Lens (to perfectly fit three views in a landscape frame)
- Resolution: Exceeding 4K, native 8K RAW cinematic still
- Quality: Ultra-High Definition, hyper-detailed, photorealistic masterpiece, flawless skin texture, sharp focus on all three faces, professional color grading.`;

export function buildOutfit3QuarterViewPrompt({ image1FaceRef = '', image2OutfitRef = '' } = {}) {
  const faceNote = image1FaceRef ? `Image 1 (Character FACE / IMAGE_A): ${image1FaceRef}` : 'Image 1 (Character FACE / IMAGE_A): Gunakan foto model yang diunggah.';
  const outfitNote = image2OutfitRef ? `Image 2 (PRODUCT / OUTFIT / IMAGE_B): ${image2OutfitRef}` : 'Image 2 (PRODUCT / OUTFIT / IMAGE_B): Gunakan foto produk/pakaian yang diunggah.';
  return {
    title: 'OUTFIT 3 QUARTER VIEW',
    image1FaceRef: faceNote,
    image2OutfitRef: outfitNote,
    prompt: OUTFIT_3QV_VERBATIM_PROMPT,
  };
}

export const OUTFIT_3QV_SYSTEM_PROMPT = `REFERENCE IMAGE FUSION RULE (OUTFIT_3_QUARTER_VIEW):
${OUTFIT_3QV_VERBATIM_PROMPT}

PANEL APPLICATION RULES (9-PANEL STORYBOARD):
• IMAGE_A = Image 1 (The character's FACE & identity reference — uploaded model photo OR selected AI model gallery entry)
• IMAGE_B = Image 2 (The PRODUCT / OUTFIT / DRESS reference — uploaded product photo, mandatory for Product Ad)
1. Face Lock (Image 1 / IMAGE_A): 100% pixel-perfect match across all views and panels — zero changes to facial features, bone structure, or skin tone.
2. Product / Outfit Lock (Image 2 / IMAGE_B): Exact match to color, cut, texture, label placement, and proportions across all panels.
3. Three-Quarter Anchor First: Always produce KODE BLOK 0 (OUTFIT 3 QUARTER VIEW verbatim prompt with Image 1 & Image 2 mapping) before KODE BLOK 1 (9-Panel Image JSON) and KODE BLOK 2 (Video JSON).`;

export function isValidGalleryPreviewImage(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v) return false;
  if (/^\/previews\/models\/[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(v)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=\s]+$/i.test(v)) {
    return v.length <= MAX_OVERRIDE_DATAURL_LEN;
  }
  try {
    const parsed = new URL(v);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?$)/.test(host)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

const BASE_MODEL_BY_ID = new Map(AI_MODEL_GALLERY.map((m) => [m.id, m]));

function cleanTextField(val, maxLen = 280) {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : undefined;
}

export function normalizeGalleryOverrides(raw = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [id, entry] of Object.entries(raw)) {
    const base = BASE_MODEL_BY_ID.get(id);
    if (!base || !entry || typeof entry !== 'object') continue;
    const clean = {};

    const label = cleanTextField(entry.label, 120);
    if (label && label !== base.label) clean.label = label;

    const gRaw = String(entry.gender || '').trim().toLowerCase();
    if (gRaw === 'female' || gRaw === 'male') {
      const normalizedGender = gRaw === 'female' ? 'Female' : 'Male';
      if (normalizedGender !== base.gender) {
        clean.gender = normalizedGender;
        clean.genderLabel = normalizedGender === 'Female' ? 'Wanita' : 'Pria';
      }
    }

    if (typeof entry.hijab === 'boolean' && entry.hijab !== base.hijab) {
      clean.hijab = entry.hijab;
    }

    if (typeof entry.previewImage === 'string' && isValidGalleryPreviewImage(entry.previewImage)) {
      const img = entry.previewImage.trim();
      if (img !== base.previewImage) clean.previewImage = img;
    }

    for (const field of ['ageRange', 'skinTone', 'hairStyle', 'facialFeatures', 'bodyType', 'ethnicity', 'appearanceAnchor']) {
      const val = cleanTextField(entry[field], field === 'appearanceAnchor' ? 600 : 220);
      if (val && val !== base[field]) clean[field] = val;
    }

    if (Array.isArray(entry.bestFor)) {
      const tags = entry.bestFor.map((t) => String(t || '').trim()).filter(Boolean).slice(0, 12);
      if (tags.length > 0 && tags.join('|') !== base.bestFor.join('|')) {
        clean.bestFor = tags;
      }
    }

    if (Object.keys(clean).length > 0) {
      out[id] = clean;
    }
  }
  return out;
}

export function mergeGalleryModels(overrides = {}) {
  const cleanOverrides = normalizeGalleryOverrides(overrides);
  return AI_MODEL_GALLERY.map((base) => {
    const ov = cleanOverrides[base.id];
    if (!ov) return { ...base, isOverridden: false };
    const mergedGender = ov.gender || base.gender;
    return {
      ...base,
      ...ov,
      gender: mergedGender,
      genderLabel: mergedGender === 'Female' ? 'Wanita' : 'Pria',
      isOverridden: true,
    };
  });
}

let cachedGalleryOverrides = null;
let cachedGalleryAt = 0;

export function clearGalleryModelsCache() {
  cachedGalleryOverrides = null;
  cachedGalleryAt = 0;
}

export async function fetchGalleryOverrides(supabaseClient, { forceRefresh = false } = {}) {
  if (!forceRefresh && cachedGalleryOverrides && Date.now() - cachedGalleryAt < GALLERY_CACHE_TTL_MS) {
    return cachedGalleryOverrides;
  }
  if (!supabaseClient) {
    return {};
  }
  try {
    const { data, error } = await supabaseClient
      .from('system_settings')
      .select('value')
      .eq('key', AI_MODEL_GALLERY_SETTINGS_KEY)
      .maybeSingle();

    if (!error && data && data.value && typeof data.value === 'object') {
      const normalized = normalizeGalleryOverrides(data.value);
      cachedGalleryOverrides = normalized;
      cachedGalleryAt = Date.now();
      return normalized;
    }
  } catch {
    // Graceful fallback to static defaults
  }
  return cachedGalleryOverrides || {};
}

export async function fetchGalleryModels(supabaseClient, opts = {}) {
  const overrides = await fetchGalleryOverrides(supabaseClient, opts);
  return mergeGalleryModels(overrides);
}

/**
 * Filter gallery models by optional gender ("female" | "male").
 */
export function listProductAdModels(gender, customModels = AI_MODEL_GALLERY) {
  const list = Array.isArray(customModels) && customModels.length > 0 ? customModels : AI_MODEL_GALLERY;
  const g = String(gender || '').trim().toLowerCase();
  if (!g || g === 'all' || g === 'any') return list;
  return list.filter((m) => m.gender.toLowerCase() === g);
}

/**
 * Rank top 3 AI gallery models for a product category and brand vibe.
 */
export function recommendProductAdModels({
  productCategory = '',
  brandVibe = '',
  genderPreference = '',
  models = AI_MODEL_GALLERY,
} = {}) {
  const catWords = String(productCategory).toLowerCase().split(/[\s,/_-]+/).filter(Boolean);
  const vibeWords = String(brandVibe).toLowerCase().split(/[\s,/_-]+/).filter(Boolean);
  const gPref = String(genderPreference).trim().toLowerCase();

  const candidates = listProductAdModels(gPref === 'female' || gPref === 'male' ? gPref : '', models);

  const scored = candidates.map((model) => {
    let score = 10;
    const reasons = [];
    const haystack = `${model.label} ${model.bestFor.join(' ')} ${model.appearanceAnchor}`.toLowerCase();

    for (const w of catWords) {
      if (w.length >= 2 && haystack.includes(w)) {
        score += 25;
        reasons.push(`Cocok untuk kategori "${w}"`);
      }
    }
    for (const w of vibeWords) {
      if (w.length >= 2 && haystack.includes(w)) {
        score += 18;
        reasons.push(`Selaras dengan vibe "${w}"`);
      }
    }
    if (gPref && model.gender.toLowerCase() === gPref) {
      score += 15;
    }

    return {
      ...model,
      matchScore: Math.min(99, score),
      matchReason: reasons.length
        ? [...new Set(reasons)].slice(0, 3).join(' • ')
        : `Profil serbaguna (${model.bestFor.slice(0, 2).join(', ')})`,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);
  return scored.slice(0, 3);
}

/**
 * Build OUTFIT_3QV & model/product fusion instructions for generate_storyboard.
 */
export function buildProductAdDirective({
  isAd = false,
  includeModel,
  modelId = '',
  modelDescription = '',
  imageARef = '',
  imageBRef = '',
  referenceImageNotes = '',
  characters = '',
  productOrTitle = '',
  productKeyFeatures = [],
  ctaText = '',
  models = AI_MODEL_GALLERY,
} = {}) {
  const modelList = Array.isArray(models) && models.length > 0 ? models : AI_MODEL_GALLERY;
  const normalizedModelId = String(modelId || '').trim();
  const isModelDisabled =
    includeModel === false ||
    normalizedModelId.toLowerCase() === 'none' ||
    normalizedModelId.toLowerCase() === 'no_model';

  const galleryModel =
    !isModelDisabled && normalizedModelId && normalizedModelId !== 'custom_upload'
      ? modelList.find((m) => m.id === normalizedModelId) || null
      : null;

  const hasExplicitAdMedia = Boolean(
    galleryModel || imageARef || imageBRef || modelDescription || normalizedModelId || includeModel !== undefined
  );

  if (!isAd && !hasExplicitAdMedia) {
    return {
      activeModel: null,
      useModel: true,
      directiveText: '',
      ingredientsReferences: [],
      anchorHint: '',
    };
  }

  const useModel = !isModelDisabled;
  const resolvedModelText = !useModel
    ? 'NO HUMAN MODEL (Product-only commercial showcase — hands optional only if strictly required for interaction)'
    : galleryModel
      ? `AI Gallery Model [${galleryModel.id}]: ${galleryModel.appearanceAnchor}`
      : imageARef || modelDescription || characters || 'User-uploaded custom model photo (IMAGE_A — maintain exact face & build continuity)';

  const resolvedProductText =
    imageBRef ||
    referenceImageNotes ||
    (productOrTitle ? `Product "${productOrTitle}" (IMAGE_B reference — exact packaging, color, label & shape)` : '');

  const featuresList = Array.isArray(productKeyFeatures)
    ? productKeyFeatures.filter(Boolean)
    : typeof productKeyFeatures === 'string' && productKeyFeatures.trim()
      ? productKeyFeatures.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  const ingredientsReferences = [];
  if (useModel && (galleryModel || imageARef || modelDescription)) {
    ingredientsReferences.push({
      id: 'REF_MODEL_01 (IMAGE_A)',
      description: resolvedModelText,
      used_in_panels: [1, 2, 3, 5, 6, 7, 8],
    });
  }
  if (resolvedProductText) {
    ingredientsReferences.push({
      id: 'REF_PRODUCT_01 (IMAGE_B)',
      description: resolvedProductText,
      used_in_panels: [3, 4, 5, 6, 7, 8, 9],
    });
  }

  const lines = [];
  if (useModel) {
    lines.push(OUTFIT_3QV_SYSTEM_PROMPT);
    lines.push(`ACTIVE MODEL REFERENCE (IMAGE_A): ${resolvedModelText}`);
  } else {
    lines.push('PRODUCT-ONLY MODE (NO HUMAN PRESENTER): Focus 100% on hero product cinematography, macro texture, and environment.');
  }
  if (resolvedProductText) {
    lines.push(`ACTIVE PRODUCT REFERENCE (IMAGE_B — MANDATORY): ${resolvedProductText}`);
  }
  if (featuresList.length > 0) {
    lines.push(`PRODUCT KEY FEATURES TO HIGHLIGHT IN PANELS 4–6: ${featuresList.join(' | ')}`);
  }
  if (ctaText) {
    lines.push(`PANEL 9 CTA TEXT: "${ctaText}"`);
  }

  const anchorHint = useModel
    ? `${resolvedModelText} | Holding/wearing product: ${resolvedProductText || productOrTitle || 'IMAGE_B product'} | Face pixel-perfect to IMAGE_A, product pixel-perfect to IMAGE_B`
    : `Hero Product: ${resolvedProductText || productOrTitle || 'IMAGE_B product'} — exact packaging, color, label, and proportions`;

  const outfit3QuarterView = useModel
    ? buildOutfit3QuarterViewPrompt({
        image1FaceRef: resolvedModelText,
        image2OutfitRef: resolvedProductText,
      })
    : null;

  return {
    activeModel: galleryModel,
    useModel,
    directiveText: lines.join('\n\n'),
    ingredientsReferences,
    anchorHint,
    outfit3QuarterView,
  };
}
