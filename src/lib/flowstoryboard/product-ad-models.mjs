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
    label: 'Aira — Corporate Blazer Indonesia',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: false,
    previewImage: '/previews/models/f_01.jpg?v=20261202',
    ageRange: '24–28',
    skinTone: 'Kuning langsat cerah merona (NC20–25)',
    hairStyle: 'Rambut bob hitam rapi sebahu belah samping halus',
    facialFeatures: 'Wajah oval simetris cantik Indonesia modern, rahang tegas, tatapan kalem berwibawa, riasan studio minimalis flawless, blazer hitam formal dengan inner putih',
    bodyType: 'Ramping & proporsional ideal (168 cm)',
    ethnicity: 'Indonesia (Urban Profesional)',
    defaultStyle: '01_cinematic_realistic',
    bestFor: ['officewear', 'fashion', 'skincare', 'tech accessories', 'saas'],
    appearanceAnchor:
      'Aira — 24–28 yo stunning Indonesian urban professional woman, symmetrical oval face, sleek chin-length black bob hair, warm calm expression, minimal clean makeup, glowing NC20–25 skin, wearing tailored black blazer over crisp white inner top, slender ideal model posture & proportions (168 cm)',
  },
  {
    id: 'f_02',
    label: 'Sari — Natural Casual Utility',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: false,
    previewImage: '/previews/models/f_02.jpg?v=20261202',
    ageRange: '23–27',
    skinTone: 'Kuning langsat hangat glowing (NC25)',
    hairStyle: 'Rambut cokelat tua panjang bergelombang lembut belah samping',
    facialFeatures: 'Wajah cantik ramah khas Indonesia modern, senyum natural hangat memikat, tulang pipi tegas, jumpsuit katun olive bersabuk rapi',
    bodyType: 'Atletis ramping & proporsional ideal (169 cm)',
    ethnicity: 'Indonesia (Natural Studio)',
    defaultStyle: '10_documentary_realism',
    bestFor: ['skincare', 'dailywear', 'fashion', 'wellness', 'eco', 'F&B'],
    appearanceAnchor:
      'Sari — 23–27 yo radiant Indonesian woman with warm captivating natural smile, long glossy dark-brown soft wavy hair, glowing NC25 dewy skin, balanced symmetrical features, wearing tailored belted olive-green utility jumpsuit, slender fit ideal proportions (169 cm)',
  },
  {
    id: 'f_03',
    label: 'Mika — Chic Trench Editorial',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: false,
    previewImage: '/previews/models/f_03.jpg?v=20261202',
    ageRange: '21–26',
    skinTone: 'Putih gading hangat cerah (NC20)',
    hairStyle: 'Rambut pixie-bob cokelat hangat berponi tipis rapi',
    facialFeatures: 'Wajah simetris manis elegan, mata cerah ekspresif, bibir natural lembut, trench coat krem klasik dipadu turtleneck hitam',
    bodyType: 'Ramping proporsional ideal (167 cm)',
    ethnicity: 'Indonesia (Modern Editorial)',
    defaultStyle: '15_ugc_handheld',
    bestFor: ['outerwear', 'beauty products', 'fashion accessories', 'TikTok affiliate', 'gadgets'],
    appearanceAnchor:
      'Mika — 21–26 yo stylish Indonesian editorial woman, refined symmetrical face, warm chestnut-brown short layered bob with wispy bangs, clean natural beauty look, NC20 clear glowing skin, wearing structured beige trench coat over charcoal turtleneck, slender ideal model posture (167 cm)',
  },
  {
    id: 'f_04',
    label: 'Rania — Modest Executive Hijab',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: true,
    previewImage: '/previews/models/f_04.jpg?v=20261202',
    ageRange: '25–30',
    skinTone: 'Kuning langsat bersih bercahaya (NC25)',
    hairStyle: 'Berhijab — Pashmina abu-abu slate rapi elegan menutupi leher',
    facialFeatures: 'Wajah cantik anggun berhijab khas Indonesia, tulang pipi halus, senyum kalem berkelas, kemeja garis hitam-putih & rok navy rapi',
    bodyType: 'Tinggi semampai & postur ideal (170 cm)',
    ethnicity: 'Indonesia (Modest Modern)',
    defaultStyle: '18_dark_editorial_3d',
    bestFor: ['modest fashion', 'hijab', 'officewear', 'luxury goods', 'fragrance', 'skincare'],
    appearanceAnchor:
      'Rania — 25–30 yo poised gorgeous Indonesian modest fashion woman ALWAYS wearing a neatly draped slate-gray pashmina hijab with matching inner cap, clean glowing NC25 skin, calm gentle smile, symmetrical features, wearing crisp black-and-white vertical striped blouse tucked into tailored navy skirt, tall slender ideal posture (170 cm)',
  },
  {
    id: 'f_05',
    label: 'Dewi — Modern Emerald Hijab',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: true,
    previewImage: '/previews/models/f_05.jpg?v=20261202',
    ageRange: '23–28',
    skinTone: 'Kuning langsat hangat cerah (NC25–30)',
    hairStyle: 'Berhijab — Pashmina krem-champagne rapi elegan',
    facialFeatures: 'Wajah cantik manis natural Indonesia, senyum tulus menawan, alis rapi, blus hijau emerald lengan panjang & celana hitam rapi',
    bodyType: 'Ramping & postur proporsional ideal (167 cm)',
    ethnicity: 'Indonesia (Sunda / Modern Nusantara)',
    defaultStyle: '10_documentary_realism',
    bestFor: ['hijab', 'muslimah', 'gamis', 'tunik', 'organic beauty', 'skincare', 'wellness'],
    appearanceAnchor:
      'Dewi — 23–28 yo radiant beautiful Indonesian modest fashion woman ALWAYS wearing a neatly draped warm beige-champagne chiffon hijab with inner cap, bright expressive eyes, warm gentle smile, glowing NC25–30 skin, wearing emerald-green modest long-sleeve blouse and tailored black trousers, slender ideal proportions (167 cm)',
  },
  {
    id: 'f_06',
    label: 'Clara — Evening Satin Glamour',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: false,
    previewImage: '/previews/models/f_06.jpg?v=20261202',
    ageRange: '24–29',
    skinTone: 'Putih gading hangat bercahaya (NC20–25)',
    hairStyle: 'Rambut hitam panjang bergelombang lembut belah samping glamor',
    facialFeatures: 'Wajah cantik anggun memikat, tulang pipi tegas, senyum tipis elegan, gaun slip satin midnight navy mewah',
    bodyType: 'Tinggi ramping & postur ideal (171 cm)',
    ethnicity: 'Indonesia (Luxury Lifestyle)',
    defaultStyle: '18_dark_editorial_3d',
    bestFor: ['evening dress', 'luxury fashion', 'perfume', 'jewellery', 'skincare'],
    appearanceAnchor:
      'Clara — 24–29 yo glamorous stunning Indonesian luxury model, long glossy jet-black wavy hair, sculpted symmetrical features, radiant NC20–25 skin, poised graceful slight smile, wearing midnight navy silk satin slip dress, tall slender ideal model build (171 cm)',
  },
  {
    id: 'f_07',
    label: 'Nadia — Cozy Minimalist Knit',
    gender: 'Female',
    genderLabel: 'Wanita',
    hijab: false,
    previewImage: '/previews/models/f_07.jpg?v=20261202',
    ageRange: '22–27',
    skinTone: 'Kuning langsat cerah glowing (NC25)',
    hairStyle: 'Rambut cokelat tua panjang bergelombang lembut belah tengah',
    facialFeatures: 'Wajah cantik bersahabat & elegan, senyum cerah alami, sweater rajut ivory & celana bahan krem senada',
    bodyType: 'Ramping & proporsional ideal (168 cm)',
    ethnicity: 'Indonesia (Clean Lifestyle)',
    defaultStyle: '01_cinematic_realistic',
    bestFor: ['knitwear', 'casual fashion', 'skincare', 'home lifestyle', 'wellness'],
    appearanceAnchor:
      'Nadia — 22–27 yo graceful beautiful Indonesian lifestyle model, warm radiant smile, long glossy dark-brown wavy hair, clear luminous NC25 skin, wearing soft ivory knit crewneck sweater and tailored cream trousers, slender proportional ideal build (168 cm)',
  },
  {
    id: 'm_01',
    label: 'Raka — Executive Black Suit',
    gender: 'Male',
    genderLabel: 'Pria',
    hijab: false,
    previewImage: '/previews/models/m_01.jpg?v=20261202',
    ageRange: '26–32',
    skinTone: 'Kuning langsat bersih (NW25)',
    hairStyle: 'Rambut hitam pendek sleek comma/side-part rapi maskulin',
    facialFeatures: 'Wajah ganteng maskulin simetris khas model profesional Indonesia, rahang tegas, tulang pipi kuat, setelan jas hitam & kemeja putih',
    bodyType: 'Tinggi bahu bidang & atletis ideal (181 cm)',
    ethnicity: 'Indonesia (Eksekutif Modern)',
    defaultStyle: '07_3d_product_commercial',
    bestFor: ['formalwear', 'luxury watches', 'perfume', 'grooming', 'fintech', 'saas'],
    appearanceAnchor:
      'Raka — 26–32 yo strikingly handsome Indonesian male executive model, chiseled symmetrical jawline, high sculpted cheekbones, sharp confident eyes, sleek black comma/side-part hair, clean-shaven NW25 skin, wearing tailored black suit jacket and crisp white dress shirt, tall broad-shouldered athletic ideal posture (181 cm)',
  },
  {
    id: 'm_02',
    label: 'Faiz — Clean Cozy Knitwear',
    gender: 'Male',
    genderLabel: 'Pria',
    hijab: false,
    previewImage: '/previews/models/m_02.jpg?v=20261202',
    ageRange: '21–26',
    skinTone: 'Kuning langsat cerah hangat (NW20–25)',
    hairStyle: 'Rambut cokelat-hitam lembut belah tengah gaya modern natural',
    facialFeatures: 'Wajah ganteng bersih proporsional anak muda Indonesia, hidung tegas, senyum kalem bersahabat, sweater rajut krem & celana senada',
    bodyType: 'Atletis ramping & proporsional ideal (178 cm)',
    ethnicity: 'Indonesia (Modern Casual)',
    defaultStyle: '01_cinematic_realistic',
    bestFor: ['menswear', 'knitwear', 'skincare pria', 'tech gadgets', 'lifestyle'],
    appearanceAnchor:
      'Faiz — 21–26 yo handsome clean-cut young Indonesian male model, symmetrical balanced facial features, gentle approachable calm expression, soft two-block dark-brown hair, clear NW20–25 skin, wearing cream knit crewneck sweater and matching tailored trousers, lean athletic ideal build (178 cm)',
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

/**
 * Check whether the active product belongs strictly to Fashion / Apparel / Outfit ads.
 * OUTFIT 3 QUARTER VIEW is reserved exclusively for Fashion Product Ads WITH Model.
 */
export function isFashionProductCategory(productCategory = '', productName = '', extraHint = '') {
  const cat = String(productCategory || '').trim().toLowerCase();
  if (cat === '4') return true;
  const combined = `${cat} ${String(productName || '')} ${String(extraHint || '')}`.toLowerCase();
  return /\b(fashion|apparel|pakaian|baju|dress|gamis|hijab|kerudung|pashmina|tunik|kemeja|jaket|hoodie|blazer|sweater|knitwear|kaos|celana|rok|outfit|busana|outerwear|wearable)\b/i.test(
    combined
  );
}

export function buildOutfit3QuarterViewPrompt({
  image1FaceRef = '',
  image2OutfitRef = '',
} = {}) {
  const faceNote = image1FaceRef
    ? `Image 1 (The character's FACE reference / IMAGE_A): ${image1FaceRef}`
    : "Image 1 (The character's FACE reference / IMAGE_A): No model photo supplied; generate one consistent original model identity automatically.";
  const outfitNote = image2OutfitRef
    ? `Image 2 (The OUTFIT / DRESS reference / IMAGE_B): ${image2OutfitRef}`
    : 'Image 2 (The OUTFIT / DRESS reference / IMAGE_B): No outfit/product photo supplied; create a consistent original outfit concept from the ad brief. No upload is required.';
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
• IMAGE_A = Image 1 (The character's FACE & identity reference — an attached model photo when available; otherwise an automatically generated consistent model)
• IMAGE_B = Image 2 (The PRODUCT / OUTFIT / DRESS reference — an attached product/outfit photo when available; otherwise an AI-created concept; neither photo is mandatory)
1. Face Lock (Image 1 / IMAGE_A): 100% pixel-perfect match across all views and panels — zero changes to facial features, bone structure, or skin tone.
2. Product / Outfit Lock (Image 2 / IMAGE_B): Exact match to color, cut, texture, label placement, and proportions across all panels.
3. Three-Quarter Anchor First: Always produce KODE BLOK 0 (OUTFIT 3 QUARTER VIEW verbatim prompt with Image 1 & Image 2 mapping) before KODE BLOK 1 (9-Panel Image JSON) and KODE BLOK 2 (Video JSON).`;

export function isValidGalleryPreviewImage(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v) return false;
  if (/^\/previews\/models\/[a-z0-9_-]+\.(jpg|jpeg|png|webp)(\?[a-z0-9_=&-]+)?$/i.test(v)) return true;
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
  productCategory = '',
  productKeyFeatures = [],
  ctaText = '',
  visualStyleId = '01_cinematic_realistic',
  visualStyleName = '',
  visualStyleDescription = '',
  visualStylePromptKeywords = '',
  visualStyleNegativePrompt = '',
  models = AI_MODEL_GALLERY,
  enableUniversal3QV = false,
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

  const hasExplicitProductRef = Boolean(imageBRef || referenceImageNotes);
  const hasExplicitModelRef = Boolean(galleryModel || imageARef || modelDescription);
  const shouldActivateUniversal = Boolean(
    isAd || enableUniversal3QV || hasExplicitProductRef || (hasExplicitModelRef && productOrTitle)
  );

  if (!shouldActivateUniversal && !hasExplicitModelRef && includeModel === undefined) {
    return {
      activeModel: null,
      useModel: true,
      directiveText: '',
      ingredientsReferences: [],
      anchorHint: '',
      kodeBlok1PrecisionRules: null,
    };
  }

  const useModel = !isModelDisabled;
  const resolvedModelText = !useModel
    ? 'NO HUMAN MODEL (Product-only commercial showcase — hands optional only if strictly required for interaction)'
    : galleryModel
      ? `AI Gallery Model [${galleryModel.id}]: ${galleryModel.appearanceAnchor}`
      : imageARef || modelDescription || characters || 'AI-generated human model, automatically cast to suit the product and brand; maintain the same facial identity, body proportions, and styling across all nine panels (no user-selected gallery model)';

  const hasSourceProductReference = Boolean(imageBRef || referenceImageNotes);
  const resolvedProductText =
    imageBRef ||
    referenceImageNotes ||
    (productOrTitle ? `Product "${productOrTitle}" (AI-created visual concept; no user product photo supplied)` : '');

  const isFashionAd = Boolean(isAd && isFashionProductCategory(productCategory, productOrTitle, resolvedProductText));

  if (!isAd && !hasExplicitModelRef && includeModel === undefined) {
    return {
      activeModel: null,
      useModel: true,
      isFashionAd: false,
      directiveText: '',
      ingredientsReferences: [],
      anchorHint: '',
      outfit3QuarterView: null,
    };
  }

  const featuresList = Array.isArray(productKeyFeatures)
    ? productKeyFeatures.filter(Boolean)
    : typeof productKeyFeatures === 'string' && productKeyFeatures.trim()
      ? productKeyFeatures.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  const outfit3QuarterView = isFashionAd && useModel
    ? buildOutfit3QuarterViewPrompt({
        image1FaceRef: resolvedModelText,
        image2OutfitRef: resolvedProductText,
      })
    : null;

  const ingredientsReferences = [];
  if (isFashionAd && useModel && outfit3QuarterView) {
    ingredientsReferences.push({
      id: 'REF_OUTFIT_3QV_01',
      description: `Primary 3-angle fused reference generated via OUTFIT 3 QUARTER VIEW (Left profile, Center front, Right profile on #FFFFFF studio) combining Image 1 FACE (${resolvedModelText}) and Image 2 OUTFIT/DRESS (${resolvedProductText || productOrTitle || 'fashion outfit'}).`,
      used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    });
  }
  if (useModel && (galleryModel || imageARef || modelDescription)) {
    ingredientsReferences.push({
      id: 'REF_MODEL_01 (IMAGE_A)',
      description: resolvedModelText,
      used_in_panels: [1, 2, 3, 5, 6, 7, 8],
    });
  }
  if (resolvedProductText && hasSourceProductReference) {
    ingredientsReferences.push({
      id: 'REF_PRODUCT_01 (IMAGE_B)',
      description: resolvedProductText,
      used_in_panels: [3, 4, 5, 6, 7, 8, 9],
    });
  }

  const lines = [];
  if (isFashionAd && useModel && outfit3QuarterView) {
    lines.push(
      `FASHION PRODUCT AD REFERENCE PROCESS (OUTFIT 3 QUARTER VIEW — EMBED DIRECTLY INTO CODE BLOCK 1, DO NOT OUTPUT A SEPARATE CODE BLOCK 0):\n${outfit3QuarterView.prompt}`
    );
    lines.push(
      `CODE BLOCK 1 (IMAGE_JSON) INTEGRATION RULE:\n` +
      `- Do NOT output a separate KODE BLOK 0.\n` +
      `- Embed this OUTFIT 3 QUARTER VIEW process directly as the primary reference in CODE BLOCK 1 ("ingredients_references" using REF_OUTFIT_3QV_01 mapped to panels [1..9], "global_consistency.anchor_description", and all 9 "panels[].description" entries) so the 9-panel storyboard renders from the exact fused 3-quarter face (Image 1) + outfit/dress (Image 2).`
    );
    lines.push(`ACTIVE MODEL REFERENCE (Image 1 / IMAGE_A): ${resolvedModelText}`);
  } else if (useModel) {
    lines.push(`ACTIVE MODEL REFERENCE (IMAGE_A): ${resolvedModelText}`);
  } else {
    lines.push('PRODUCT-ONLY MODE (NO HUMAN PRESENTER): Focus 100% on hero product cinematography, macro texture, and environment.');
  }
  if (resolvedProductText) {
    lines.push(hasSourceProductReference
      ? `ACTIVE PRODUCT REFERENCE (IMAGE_B — SOURCE ATTACHMENT DETECTED): ${resolvedProductText}`
      : `AI-CREATED PRODUCT CONCEPT (NO SOURCE IMAGE — DO NOT CLAIM THIS IS THE USER'S ACTUAL PRODUCT): ${resolvedProductText}`);
  }
  if (featuresList.length > 0) {
    lines.push(`PRODUCT KEY FEATURES TO HIGHLIGHT IN PANELS 4–6: ${featuresList.join(' | ')}`);
  }
  if (ctaText) {
    lines.push(`PANEL 9 CTA TEXT: "${ctaText}"`);
  }

  const anchorHint = isFashionAd && useModel
    ? `Based on OUTFIT 3 QUARTER VIEW (REF_OUTFIT_3QV_01): ${resolvedModelText} wearing exact ${resolvedProductText || productOrTitle || 'Image 2 outfit/dress'} — 100% pixel-perfect face match to Image 1 & exact outfit match to Image 2 across left, center, and right views`
    : useModel
      ? `${resolvedModelText} showcasing ${resolvedProductText || productOrTitle || 'IMAGE_B product'}`
      : `Hero Product: ${resolvedProductText || productOrTitle || 'IMAGE_B product'} — exact packaging, color, label, and proportions`;

  return {
    activeModel: galleryModel,
    useModel,
    isFashionAd,
    directiveText: lines.join('\n\n'),
    ingredientsReferences,
    anchorHint,
    outfit3QuarterView,
  };
}
