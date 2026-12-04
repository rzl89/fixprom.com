/**
 * Single Source of Truth: Category-Aware Image Upload & Model Reference Rules
 * Shared across MCP widgets, api/mcp.js, api/v1-tools.js, api/generate.js, and Web Studio.
 */

export const COMMERCIAL_CATEGORY_IDS = new Set([
  'product-story',
  'affiliate-marketing',
]);

export const NON_MODEL_CATEGORY_IDS = new Set([
  'stickman',
  'animal-pet',
  'scenic-aesthetic',
]);

export const HOW_TO_PRESENTER_CATEGORY_IDS = new Set([
  'satisfying-restoration',
  'howto-cooking',
  'howto-diy',
  'howto-survival',
  'howto-repair',
  'howto-home-hacks',
  'howto-gardening',
  'howto-outdoor',
  'howto-science',
  'howto-art',
  'howto-productivity',
]);

export const HUMAN_CHARACTER_CATEGORY_IDS = new Set([
  'microdrama',
  'social-relationship',
  'challenges-journey',
  'pov-experience',
  'time-travel',
  'comedy-meme',
  'ai-transformation',
  'fantasy-mythology',
  'relatable-animated',
  'kids-animation',
  'mystery-horror',
  'what-if',
  'educational-facts',
  'miniature-giant',
  'food-imagination',
]);

/**
 * Determine upload slots, prompt lock mode, and labels for a given category.
 * @param {string} categoryId
 * @param {string} [storyboardType] - Optional explicit 'ad' | 'clip'
 */
export function getCategoryMediaRule(categoryId = '', storyboardType = '') {
  const id = String(categoryId || '').trim();
  const isCommercial =
    COMMERCIAL_CATEGORY_IDS.has(id) ||
    String(storyboardType || '').toLowerCase() === 'ad';

  if (isCommercial) {
    return {
      categoryId: id,
      mediaMode: 'commercial_ad',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      usesOutfit3QuarterView: true,
      allowProductCta: true,
      uploadTitle: 'Referensi Visual Produk & Model (Opsional)',
      modelSlotLabel: 'Referensi Model (IMAGE_A — Opsional; terdeteksi otomatis dari lampiran percakapan)',
      productSlotLabel: 'Referensi Produk / Kemasan / Outfit (IMAGE_B — Opsional; terdeteksi otomatis dari lampiran percakapan)',
      helperText:
        'Mode Iklan Produk: referensi visual tidak wajib dan tidak memerlukan langkah upload/konfirmasi khusus. Jika gambar sudah tersedia pada percakapan, AI Vision mengunci identitas model, produk, kemasan, logo, label, warna, dan proporsi; jika tidak ada, AI membuat konsep visual baru yang dinyatakan sebagai konsep.',
    };
  }

  if (NON_MODEL_CATEGORY_IDS.has(id)) {
    return {
      categoryId: id,
      mediaMode: 'none',
      supportsUpload: false,
      supportsProductUpload: false,
      supportsModelUpload: false,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      uploadTitle: '',
      modelSlotLabel: '',
      productSlotLabel: '',
      helperText:
        'Kategori ini berfokus pada figur minimalis / hewan / pemandangan sehingga upload foto model manusia dinonaktifkan otomatis.',
    };
  }

  const isHowTo = HOW_TO_PRESENTER_CATEGORY_IDS.has(id) || id.startsWith('howto-');
  if (isHowTo) {
    return {
      categoryId: id,
      mediaMode: 'presenter_hands',
      supportsUpload: true,
      supportsProductUpload: false,
      supportsModelUpload: true,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      uploadTitle: 'Upload Foto Host / Tangan Instruktur (Opsional)',
      modelSlotLabel: 'Foto Host / Presenter / Tangan (IMAGE_A — Opsional)',
      productSlotLabel: '',
      helperText:
        'Mode Tutorial (Non-Iklan): Foto dipakai sebagai Character/Presenter Anchor Lock agar wajah/tangan & gaya busana konsisten di semua panel (tanpa OUTFIT_3_QUARTER_VIEW & tanpa CTA produk).',
    };
  }

  return {
    categoryId: id,
    mediaMode: 'character_reference',
    supportsUpload: true,
    supportsProductUpload: false,
    supportsModelUpload: true,
    usesOutfit3QuarterView: false,
    allowProductCta: false,
    uploadTitle: 'Upload Foto Karakter / Model Cerita (Opsional)',
    modelSlotLabel: 'Foto Karakter / Pemeran Utama (IMAGE_A — Opsional)',
    productSlotLabel: '',
    helperText:
      'Mode Cerita/Edukasi (Non-Iklan): Foto dianalisis AI Vision Fixprom untuk mengunci Character & Wardrobe Anchor Lock di semua panel (tanpa OUTFIT_3_QUARTER_VIEW & tanpa CTA produk).',
  };
}

/**
 * Build Character/Anchor Lock directive for non-commercial categories (Option 1).
 * Explicitly excludes OUTFIT_3_QUARTER_VIEW and commercial product CTAs.
 */
export function buildCharacterAnchorDirective({
  categoryId = '',
  modelDescription = '',
  imageARef = '',
  visionNotes = '',
  characters = '',
} = {}) {
  const rule = getCategoryMediaRule(categoryId);
  if (rule.mediaMode === 'commercial_ad' || rule.mediaMode === 'none') {
    return {
      directiveText: '',
      anchorHint: '',
      ingredientsReferences: [],
    };
  }

  const combined = [modelDescription, imageARef, visionNotes, characters]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join(' | ');

  if (!combined) {
    return {
      directiveText: '',
      anchorHint: '',
      ingredientsReferences: [],
    };
  }

  const roleLabel =
    rule.mediaMode === 'presenter_hands'
      ? 'HOST / PRESENTER / HANDS CHARACTER REFERENCE (IMAGE_A)'
      : 'STORY CHARACTER / MODEL ANCHOR REFERENCE (IMAGE_A)';

  const directiveText = [
    `NON-COMMERCIAL CHARACTER ANCHOR LOCK (${roleLabel}):`,
    `Reference Details: ${combined}`,
    '1. Character Continuity Lock: Keep facial features, hairstyle, skin tone, age, and wardrobe/props 100% consistent across anchor_description, all storyboard panels, and consistency_lock.',
    '2. STRICT NON-COMMERCIAL RULE: Do NOT generate OUTFIT 3 QUARTER VIEW, do NOT insert product packaging or brand logos, and do NOT include commercial sales CTAs.',
  ].join('\n');

  return {
    directiveText,
    anchorHint: combined,
    ingredientsReferences: [
      {
        id: 'REF_CHARACTER_01 (IMAGE_A)',
        description: combined,
        used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      },
    ],
  };
}
