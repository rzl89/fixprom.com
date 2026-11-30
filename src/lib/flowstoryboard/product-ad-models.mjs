/**
 * Shared Product Advertisement Model Gallery & OUTFIT_3_QUARTER_VIEW Fusion Rules
 * Used by api/v1-tools.js and api/mcp.js.
 */

export const AI_MODEL_GALLERY = [
  {
    id: 'f_01',
    label: 'Aira — Modern Urban Professional',
    gender: 'Female',
    ageRange: '24–28',
    skinTone: 'Medium warm (NC30)',
    hairStyle: 'Shoulder-length black straight hair, side-parted',
    facialFeatures: 'Almond-shaped eyes, defined cheekbones, natural lip tone, clean minimal makeup',
    bodyType: 'Slender',
    ethnicity: 'Southeast Asian',
    defaultStyle: '01_cinematic_realistic',
    bestFor: ['skincare', 'fashion', 'tech accessories', 'lifestyle'],
    appearanceAnchor:
      'Aira — 24–28 yo female, medium warm skin NC30, shoulder-length black straight side-parted hair, almond-shaped eyes, defined cheekbones, natural lip tone, minimal makeup, slender build, Southeast Asian',
  },
  {
    id: 'f_02',
    label: 'Sari — Natural Beauty Advocate',
    gender: 'Female',
    ageRange: '20–25',
    skinTone: 'Deep warm (NC45)',
    hairStyle: 'Long wavy black hair, center-parted',
    facialFeatures: 'Full lips, wide expressive eyes, warm honey glow, fresh dewy no-makeup look',
    bodyType: 'Athletic',
    ethnicity: 'Indonesian / Javanese',
    defaultStyle: '10_documentary_realism',
    bestFor: ['skincare', 'health supplements', 'sports apparel', 'F&B', 'natural', 'eco'],
    appearanceAnchor:
      'Sari — 20–25 yo female, deep warm skin NC45, long wavy black center-parted hair, full lips, wide expressive eyes, warm honey dewy glow, athletic build, Indonesian / Javanese',
  },
  {
    id: 'f_03',
    label: 'Mika — Gen-Z Creator',
    gender: 'Female',
    ageRange: '18–22',
    skinTone: 'Light olive (NC20)',
    hairStyle: 'Short bob with wispy bangs, dark brown',
    facialFeatures: 'Round face, cute button nose, glossy natural lip, effortless youthful energy',
    bodyType: 'Petite',
    ethnicity: 'East Asian / mixed',
    defaultStyle: '15_ugc_handheld',
    bestFor: ['beauty products', 'fashion accessories', 'TikTok affiliate', 'gadgets', 'ugc'],
    appearanceAnchor:
      'Mika — 18–22 yo female, light olive skin NC20, short dark-brown bob with wispy bangs, round face, button nose, glossy natural lip, petite build, East Asian / mixed',
  },
  {
    id: 'f_04',
    label: 'Rania — Luxury Lifestyle Host',
    gender: 'Female',
    ageRange: '28–35',
    skinTone: 'Medium cool (NC25)',
    hairStyle: 'Elegant bun or sleek high ponytail, jet-black',
    facialFeatures: 'High cheekbones, sculpted jaw, cool-toned matte skin, sophisticated minimal makeup',
    bodyType: 'Tall, slim',
    ethnicity: 'Middle Eastern / South Asian',
    defaultStyle: '18_dark_editorial_3d',
    bestFor: ['luxury goods', 'fragrance', 'perfume', 'premium fashion', 'jewellery'],
    appearanceAnchor:
      'Rania — 28–35 yo female, medium cool skin NC25, jet-black sleek high ponytail or bun, high cheekbones, sculpted jaw, cool-toned matte skin, sophisticated minimal makeup, tall slim build, Middle Eastern / South Asian',
  },
  {
    id: 'f_05',
    label: 'Dewi — Eco & Wellness Advocate',
    gender: 'Female',
    ageRange: '25–32',
    skinTone: 'Warm golden (NC35)',
    hairStyle: 'Loose braids or natural curls, dark brown',
    facialFeatures: 'Freckles across nose bridge, natural radiant glow, warm earthy tones, eco-conscious energy',
    bodyType: 'Curvy, natural',
    ethnicity: 'Sundanese / mixed Indonesian',
    defaultStyle: '10_documentary_realism',
    bestFor: ['organic beauty', 'eco products', 'wellness supplements', 'herbal F&B', 'skincare'],
    appearanceAnchor:
      'Dewi — 25–32 yo female, warm golden skin NC35, dark-brown loose braids or natural curls, freckles on nose bridge, natural radiant glow, curvy natural build, Sundanese / mixed Indonesian',
  },
  {
    id: 'm_01',
    label: 'Raka — Confident Tech Professional',
    gender: 'Male',
    ageRange: '25–30',
    skinTone: 'Medium warm (NW30)',
    hairStyle: 'Short textured undercut, black',
    facialFeatures: 'Strong angular jaw, light stubble, sharp eyes, clean modern grooming',
    bodyType: 'Athletic / lean',
    ethnicity: 'Indonesian / Balinese',
    defaultStyle: '01_cinematic_realistic',
    bestFor: ['tech gadgets', 'grooming', 'menswear', 'fintech apps', 'saas'],
    appearanceAnchor:
      'Raka — 25–30 yo male, medium warm skin NW30, short black textured undercut, strong angular jaw, light stubble, sharp eyes, clean grooming, athletic lean build, Indonesian / Balinese',
  },
  {
    id: 'm_02',
    label: 'Faiz — Youthful Streetwear Creator',
    gender: 'Male',
    ageRange: '19–24',
    skinTone: 'Deep warm (NW40)',
    hairStyle: 'Medium curly fade, natural dark brown',
    facialFeatures: 'Wide smile, full cheeks, high energy expression, street-ready energy',
    bodyType: 'Slim casual',
    ethnicity: 'Sundanese / Betawi',
    defaultStyle: '15_ugc_handheld',
    bestFor: ['streetwear', 'fashion', 'sneakers', 'electronics', 'TikTok Shop affiliate'],
    appearanceAnchor:
      'Faiz — 19–24 yo male, deep warm skin NW40, medium natural dark-brown curly fade, wide smile, full cheeks, high energy, slim casual build, Sundanese / Betawi',
  },
  {
    id: 'm_03',
    label: 'Hendra — Premium Lifestyle',
    gender: 'Male',
    ageRange: '30–38',
    skinTone: 'Medium neutral (NW25)',
    hairStyle: 'Short side-part, dark charcoal',
    facialFeatures: 'Mature defined features, well-groomed beard, premium executive presence',
    bodyType: 'Broad-shouldered, fit',
    ethnicity: 'Indonesian / mixed',
    defaultStyle: '07_3d_product_commercial',
    bestFor: ['luxury watches', 'perfume', 'premium skincare', 'property', 'financial services', 'saas'],
    appearanceAnchor:
      'Hendra — 30–38 yo male, medium neutral skin NW25, short dark-charcoal side-part hair, defined mature features, well-groomed beard, premium executive presence, broad-shouldered fit build, Indonesian / mixed',
  },
];

export const OUTFIT_3QV_SYSTEM_PROMPT = `REFERENCE IMAGE FUSION RULE (OUTFIT_3_QUARTER_VIEW v1.0):
You are given two reference inputs:
  • IMAGE_A = The character's FACE & appearance reference (uploaded model photo OR selected AI model gallery entry)
  • IMAGE_B = The PRODUCT / OUTFIT reference (uploaded product photo — mandatory for Product Ad)

For EVERY storyboard panel where the model appears:
1. Face Lock (IMAGE_A): The model's face must be a 100% pixel-perfect match to IMAGE_A — zero changes to facial bone structure, skin tone, eye shape, or key facial traits across all 9 panels.
2. Product Lock (IMAGE_B): The product or outfit in the panel must exactly match IMAGE_B — same color, texture, shape, label placement, and proportions.
3. Three-Quarter & Identity Continuity: The model holding, wearing, or interacting with the product must look like the exact same person in every panel (3/4 view angle when presenting outfit/product, natural pose continuity).
4. Setting & Lighting Discipline: Clean, brand-appropriate studio or lifestyle setting with consistent lighting across panels.
5. Quality Target: Shot on ARRI Alexa 65 equivalent clarity, 8K RAW cinematic still fidelity, sharp focus, authentic skin texture.`;

/**
 * Filter gallery models by optional gender ("female" | "male").
 */
export function listProductAdModels(gender) {
  const g = String(gender || '').trim().toLowerCase();
  if (!g || g === 'all' || g === 'any') return AI_MODEL_GALLERY;
  return AI_MODEL_GALLERY.filter((m) => m.gender.toLowerCase() === g);
}

/**
 * Rank top 3 AI gallery models for a product category and brand vibe.
 */
export function recommendProductAdModels({
  productCategory = '',
  brandVibe = '',
  genderPreference = '',
} = {}) {
  const catWords = String(productCategory).toLowerCase().split(/[\s,/_-]+/).filter(Boolean);
  const vibeWords = String(brandVibe).toLowerCase().split(/[\s,/_-]+/).filter(Boolean);
  const gPref = String(genderPreference).trim().toLowerCase();

  const candidates = listProductAdModels(gPref === 'female' || gPref === 'male' ? gPref : '');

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
} = {}) {
  const normalizedModelId = String(modelId || '').trim();
  const isModelDisabled =
    includeModel === false ||
    normalizedModelId.toLowerCase() === 'none' ||
    normalizedModelId.toLowerCase() === 'no_model';

  const galleryModel =
    !isModelDisabled && normalizedModelId && normalizedModelId !== 'custom_upload'
      ? AI_MODEL_GALLERY.find((m) => m.id === normalizedModelId) || null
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

  return {
    activeModel: galleryModel,
    useModel,
    directiveText: lines.join('\n\n'),
    ingredientsReferences,
    anchorHint,
  };
}
