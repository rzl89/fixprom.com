/**
 * Single Source of Truth: 31-Category Visual Reference, Model Photo Upload & AI Vision Rules
 * Shared across MCP widgets, api/mcp.js, api/v1-tools.js, api/generate.js, and Web Studio.
 */

export const COMMERCIAL_CATEGORY_IDS = new Set([
  'product-story',
  'affiliate-marketing',
]);

// Non-human portrait gallery categories (all 3 support tailored custom reference uploads!)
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

export const ERA_TRANSFORM_CATEGORY_IDS = new Set([
  'time-travel',
  'ai-transformation',
  'fantasy-mythology',
]);

export const KIDS_STYLIZED_CATEGORY_IDS = new Set([
  'kids-animation',
]);

export const THOUGHT_EXPERIMENT_CATEGORY_IDS = new Set([
  'what-if',
  'educational-facts',
]);

export const CREATIVE_OBJECT_STORY_CATEGORY_IDS = new Set([
  'miniature-giant',
  'food-imagination',
]);

export function normalizeReferenceLockMode(rawMode, categoryId = '') {
  if (rawMode === 'face_and_outfit' || rawMode === 'face_only_adaptive') {
    return rawMode;
  }
  return ERA_TRANSFORM_CATEGORY_IDS.has(String(categoryId || '').trim())
    ? 'face_only_adaptive'
    : 'face_and_outfit';
}

/**
 * Determine upload slots, lock modes, and labels for ANY of the 31 categories.
 * @param {string} categoryId
 * @param {string} [storyboardType] - Optional explicit 'ad' | 'clip'
 */
export function getCategoryMediaRule(categoryId = '', storyboardType = '') {
  const id = String(categoryId || '').trim();
  const isCommercial =
    COMMERCIAL_CATEGORY_IDS.has(id) ||
    (COMMERCIAL_CATEGORY_IDS.has(id) && String(storyboardType || '').toLowerCase() === 'ad') ||
    (String(storyboardType || '').toLowerCase() === 'ad' && COMMERCIAL_CATEGORY_IDS.has(id));

  if (isCommercial) {
    return {
      categoryId: id,
      mediaMode: 'commercial_ad',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      usesOutfit3QuarterView: true,
      allowProductCta: true,
      supportsLockModeToggle: true,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Referensi Visual Produk & Model (Opsional)',
      modelSlotLabel: 'Foto Model / Presenter (IMAGE_A — Opsional)',
      productSlotLabel: 'Foto Produk / Kemasan / Outfit (IMAGE_B — Opsional)',
      helperText:
        'Mode Iklan Produk: AI Vision mengunci identitas wajah & outfit model (IMAGE_A) serta detail presisi produk, logo, label, dan warna kemasan (IMAGE_B) di seluruh 9 panel storyboard.',
    };
  }

  if (id === 'animal-pet') {
    return {
      categoryId: id,
      mediaMode: 'pet_subject',
      supportsUpload: true,
      supportsProductUpload: false,
      supportsModelUpload: true,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: false,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Hewan Peliharaan / Karakter Hewan (Opsional)',
      modelSlotLabel: 'Foto Kucing / Anjing / Hewan Asli (IMAGE_A — Opsional)',
      productSlotLabel: '',
      helperText:
        'Mode Hewan Peliharaan: AI Vision menganalisis ras, warna/corak bulu, warna mata, proporsi tubuh, dan kalung/aksesoris hewan dari foto (IMAGE_A) agar muncul konsisten di seluruh 8 panel storyboard.',
    };
  }

  if (id === 'scenic-aesthetic') {
    return {
      categoryId: id,
      mediaMode: 'location_scene',
      supportsUpload: true,
      supportsProductUpload: false,
      supportsModelUpload: true,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: false,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Lokasi / Pemandangan Referensi (Opsional)',
      modelSlotLabel: 'Foto Lokasi / Arsitektur / Alam Asli (IMAGE_A — Opsional)',
      productSlotLabel: '',
      helperText:
        'Mode Sinematik Lokasi: AI Vision mengekstrak arsitektur, vegetasi, pencahayaan, palet warna, dan atmosfer lokasi dari foto (IMAGE_A) menjadi latar utama yang konsisten di seluruh 8 panel storyboard.',
    };
  }

  if (id === 'stickman') {
    return {
      categoryId: id,
      mediaMode: 'stickman_traits',
      supportsUpload: true,
      supportsProductUpload: false,
      supportsModelUpload: true,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: false,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Referensi Ciri Khas / Aksesoris Stickman (Opsional)',
      modelSlotLabel: 'Foto Ciri Khas / Aksesoris Tokoh (IMAGE_A — Opsional)',
      productSlotLabel: '',
      helperText:
        'Mode Stickman: AI Vision mengekstrak aksesoris ikonik dari foto (kacamata, topi, siluet rambut/hijab, warna dasi/hoodie/item) menjadi ciri khas figur stickman tanpa merusak gaya minimalis 2D.',
    };
  }

  const isHowTo = HOW_TO_PRESENTER_CATEGORY_IDS.has(id) || id.startsWith('howto-');
  if (isHowTo) {
    return {
      categoryId: id,
      mediaMode: 'presenter_hands',
      supportsUpload: true,
      supportsProductUpload: true,
      supportsModelUpload: true,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: true,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Host / Instruktur & Objek Tutorial (Opsional)',
      modelSlotLabel: 'Foto Host / Presenter / Tangan (IMAGE_A — Opsional)',
      productSlotLabel: 'Foto Objek / Bahan / Alat yang Dibahas (IMAGE_B — Opsional)',
      helperText:
        'Mode Tutorial & Restorasi (Non-Iklan): Foto IMAGE_A mengunci wajah/tangan/pakaian instruktur dan IMAGE_B mengunci bentuk fisik objek/bahan tutorial di semua 8 panel (tanpa CTA iklan produk).',
    };
  }

  if (ERA_TRANSFORM_CATEGORY_IDS.has(id)) {
    return {
      categoryId: id,
      mediaMode: 'era_transform_character',
      supportsUpload: true,
      supportsProductUpload: false,
      supportsModelUpload: true,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: true,
      defaultLockMode: 'face_only_adaptive',
      uploadTitle: 'Upload Foto Model / Pemeran Utama Lintas Era & Transformasi (Opsional)',
      modelSlotLabel: 'Foto Wajah & Karakter Model (IMAGE_A — Opsional)',
      productSlotLabel: '',
      helperText:
        'Mode Lintas Era / Transformasi: AI Vision mengunci 100% identitas wajah, struktur muka, warna kulit, usia, rambut/hijab & ciri khas foto (IMAGE_A). Pilih apakah pakaian tetap utuh sesuai foto atau beradaptasi mengikuti era sejarah/cerita.',
    };
  }

  if (KIDS_STYLIZED_CATEGORY_IDS.has(id)) {
    return {
      categoryId: id,
      mediaMode: 'kids_stylized_character',
      supportsUpload: true,
      supportsProductUpload: false,
      supportsModelUpload: true,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: true,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Anak / Hewan / Karakter untuk Diubah ke Animasi 3D (Opsional)',
      modelSlotLabel: 'Foto Subjek Karakter Animasi 3D (IMAGE_A — Menggantikan Tokoh Default)',
      productSlotLabel: '',
      helperText:
        'Mode Animasi Anak: Jika foto diupload, AI Vision mengubah subjek foto (IMAGE_A) menjadi tokoh utama animasi 3D menggemaskan yang konsisten di seluruh 8 panel (otomatis menggantikan karakter Baby Elephant default).',
    };
  }

  if (THOUGHT_EXPERIMENT_CATEGORY_IDS.has(id)) {
    return {
      categoryId: id,
      mediaMode: 'presenter_or_subject',
      supportsUpload: true,
      supportsProductUpload: false,
      supportsModelUpload: true,
      usesOutfit3QuarterView: false,
      allowProductCta: false,
      supportsLockModeToggle: true,
      defaultLockMode: 'face_and_outfit',
      uploadTitle: 'Upload Foto Host Sains / Subjek Simulasi Visual (Opsional)',
      modelSlotLabel: 'Foto Presenter / Subjek Eksperimen (IMAGE_A — Opsional)',
      productSlotLabel: '',
      helperText:
        'Mode Sains & Eksperimen: Foto IMAGE_A dihadirkan sebagai Presenter Visual / Subjek pengamat langsung di dalam simulasi sebab-akibat ilmiah pada seluruh 8 panel storyboard.',
    };
  }

  const supportsObjectSlot = CREATIVE_OBJECT_STORY_CATEGORY_IDS.has(id);

  return {
    categoryId: id,
    mediaMode: 'character_reference',
    supportsUpload: true,
    supportsProductUpload: supportsObjectSlot,
    supportsModelUpload: true,
    usesOutfit3QuarterView: false,
    allowProductCta: false,
    supportsLockModeToggle: true,
    defaultLockMode: 'face_and_outfit',
    uploadTitle: supportsObjectSlot
      ? 'Upload Foto Karakter & Objek Visual Kreatif (Opsional)'
      : 'Upload Foto Karakter / Model Cerita (Opsional)',
    modelSlotLabel: 'Foto Karakter / Pemeran Utama (IMAGE_A — Opsional)',
    productSlotLabel: supportsObjectSlot ? 'Foto Objek / Makanan Utama (IMAGE_B — Opsional)' : '',
    helperText:
      'Mode Cerita Sinematik (Non-Iklan): Foto dianalisis AI Vision Fixprom untuk mengunci identitas wajah, rambut, usia & pakaian model (IMAGE_A) secara konsisten di Character Bible dan seluruh 8 panel storyboard.',
  };
}

/**
 * Build Character/Anchor Lock directive for non-commercial categories (MCP + Backend shared).
 */
export function buildCharacterAnchorDirective({
  categoryId = '',
  modelDescription = '',
  imageARef = '',
  imageBRef = '',
  visionNotes = '',
  characters = '',
  referenceLockMode,
} = {}) {
  const rule = getCategoryMediaRule(categoryId);
  if (rule.mediaMode === 'commercial_ad') {
    return {
      directiveText: '',
      anchorHint: '',
      ingredientsReferences: [],
    };
  }

  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);
  const combined = [modelDescription, imageARef, imageBRef, visionNotes, characters]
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

  let roleLabel = 'STORY CHARACTER / MODEL ANCHOR REFERENCE (IMAGE_A)';
  let modeSpecificRule =
    lockMode === 'face_only_adaptive'
      ? '1. IDENTITY FACE LOCK + ADAPTIVE ERA/STORY WARDROBE: Lock 100% exact gender, approximate age, ethnicity/skin tone, facial bone structure, eye shape, hairstyle/hijab, and signature facial accessories (e.g. glasses/beard) from IMAGE_A across ALL panels, while adapting clothing/costume naturally to fit the historical era, transformation stage, or fantasy world in each beat.'
      : '1. FULL FACE + WARDROBE CONTINUITY LOCK: Keep exact gender, age, facial features, skin tone, hairstyle/hijab, AND exact outfit/colors/accessories from IMAGE_A 100% consistent across anchor_description, Character Bible, all storyboard panels, and consistency_lock.';

  if (rule.mediaMode === 'presenter_hands') {
    roleLabel = 'HOST / PRESENTER / HANDS & TUTORIAL OBJECT REFERENCE (IMAGE_A / IMAGE_B)';
  } else if (rule.mediaMode === 'pet_subject') {
    roleLabel = 'ANIMAL / PET PROTAGONIST VISUAL LOCK (IMAGE_A)';
    modeSpecificRule =
      '1. EXACT ANIMAL BREED & COAT LOCK: Transcribe the exact animal species, breed, fur/feather color & markings, eye color, ear/tail shape, body size, and collar/accessories from IMAGE_A into characters[0] and lock across all 8 panels.';
  } else if (rule.mediaMode === 'location_scene') {
    roleLabel = 'SCENIC LOCATION & ARCHITECTURE VISUAL LOCK (IMAGE_A)';
    modeSpecificRule =
      '1. EXACT LOCATION & ATMOSPHERE LOCK: Transcribe the exact landscape, architectural structures, foliage, water/sky features, lighting direction, and color palette from IMAGE_A into worldBible, global_consistency.environment, and every panel.';
  } else if (rule.mediaMode === 'stickman_traits') {
    roleLabel = 'STICKMAN SIGNATURE ACCESSORY & TRAIT LOCK (IMAGE_A)';
    modeSpecificRule =
      '1. STICKMAN TRAIT EXTRACTION: Keep pure minimalist 2D stickman anatomy, while extracting 2-3 recognizable signature traits from IMAGE_A (e.g. glasses, cap/hat/hijab silhouette, spiky/curly hair silhouette, or accent-colored tie/jacket/item) onto the main stickman across all 8 panels.';
  } else if (rule.mediaMode === 'kids_stylized_character') {
    roleLabel = 'STYLIZED 3D ANIMATED PROTAGONIST FROM PHOTO (IMAGE_A — OVERRIDES DEFAULT ANIMALS)';
    modeSpecificRule =
      lockMode === 'face_only_adaptive'
        ? '1. STYLIZED 3D CHARACTER OVERRIDE (FACE LOCK + STORY OUTFIT): Transform the exact subject in IMAGE_A (person, child, or pet) into an adorable 3D animated protagonist preserving recognizable face, hair/fur, skin tone, and features. DO NOT use default Baby Elephant & Baby Duck unless IMAGE_A depicts them.'
        : '1. STYLIZED 3D CHARACTER OVERRIDE (FULL LOCK): Transform the exact subject in IMAGE_A (person, child, or pet) into an adorable 3D animated protagonist preserving recognizable face, hair/fur, skin tone, AND exact outfit colors/style across all 8 panels. DO NOT use default Baby Elephant & Baby Duck unless IMAGE_A depicts them.';
  } else if (rule.mediaMode === 'presenter_or_subject') {
    roleLabel = 'VISUAL SCIENCE HOST / SIMULATION SUBJECT LOCK (IMAGE_A)';
    modeSpecificRule =
      '1. ON-SCREEN HOST / SIMULATION SUBJECT OVERRIDE: Feature the exact person/subject from IMAGE_A on-screen across the 8 panels as the visual science presenter or real-world observer experiencing/demonstrating the cause-and-effect phenomenon (while keeping objective scientific/factual storytelling).';
  }

  const directiveText = [
    `NON-COMMERCIAL CHARACTER ANCHOR LOCK (${roleLabel}):`,
    `Reference Details: ${combined}`,
    modeSpecificRule,
    '2. PRIORITY #1 VISUAL OVERRIDE: Whenever the attached photo IMAGE_A differs in gender, age, appearance, or species from generic placeholder text in the story premise, ALWAYS override the character appearance to match IMAGE_A!',
    '3. STRICT NON-COMMERCIAL RULE: Do NOT generate OUTFIT 3 QUARTER VIEW, do NOT insert commercial product packaging/brand logos, and do NOT include sales CTAs.',
  ].join('\n');

  const refs = [
    {
      id: 'REF_CHARACTER_01 (IMAGE_A)',
      description: combined,
      used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    },
  ];

  return {
    directiveText,
    anchorHint: combined,
    ingredientsReferences: refs,
  };
}

/**
 * Multimodal directive injected into `generate_ideas` when user already attached IMAGE_A / IMAGE_B.
 */
export function buildVisionIdeasDirective({
  categoryId = '',
  hasModelImg = false,
  hasProductImg = false,
  referenceLockMode,
} = {}) {
  if (!hasModelImg && !hasProductImg) return '';
  const rule = getCategoryMediaRule(categoryId);
  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);

  const lines = [
    '=== ATTACHED VISUAL REFERENCE GROUNDING FOR IDEA GENERATION (MANDATORY) ===',
  ];

  if (hasModelImg) {
    if (rule.mediaMode === 'pet_subject') {
      lines.push(
        '- IMAGE_A (Uploaded Pet/Animal Photo): Inspect the attached animal photo and make this EXACT animal (species, breed, coat color, vibe) the star protagonist of every generated idea!'
      );
    } else if (rule.mediaMode === 'location_scene') {
      lines.push(
        '- IMAGE_A (Uploaded Location Photo): Inspect the attached location/scenery photo and set every generated cinematic idea inside this EXACT environment, architecture, and mood!'
      );
    } else if (rule.mediaMode === 'stickman_traits') {
      lines.push(
        '- IMAGE_A (Uploaded Trait Reference): Design stickman comedy/story ideas where the main stickman carries the recognizable signature accessory/style seen in IMAGE_A.'
      );
    } else if (rule.mediaMode === 'kids_stylized_character') {
      lines.push(
        '- IMAGE_A (Uploaded Character Reference): Make the stylized 3D animated version of the subject in IMAGE_A (child/person/pet) the main hero of every story idea (OVERRIDING default Baby Elephant & Baby Duck).'
      );
    } else if (rule.mediaMode === 'presenter_or_subject') {
      lines.push(
        '- IMAGE_A (Uploaded Host/Subject Photo): Frame each scientific/factual thought-experiment idea so the person/subject in IMAGE_A appears as the visual presenter or on-screen observer witnessing the phenomenon.'
      );
    } else {
      lines.push(
        `- IMAGE_A (Uploaded Model/Protagonist Photo): Inspect the attached photo carefully (gender, approximate age, hairstyle/hijab, glasses, vibe, ${lockMode === 'face_only_adaptive' ? 'face identity with era/story-adaptive wardrobe' : 'exact outfit & look'}). EVERY generated idea MUST feature a main character whose gender, age, and identity match IMAGE_A — NEVER invent a conflicting protagonist (e.g. never write an old man if IMAGE_A is a young woman)!`
      );
    }
  }

  if (hasProductImg) {
    lines.push(
      rule.mediaMode === 'commercial_ad'
        ? '- IMAGE_B (Uploaded Product Photo): Inspect the exact product, brand text, category, and packaging in IMAGE_B and center every commercial/affiliate idea on this exact product.'
        : '- IMAGE_B (Uploaded Tutorial/Story Object Photo): Inspect the exact object/ingredient/item in IMAGE_B and center every tutorial/restoration/creative idea around this exact item.'
    );
  }

  return lines.join('\n');
}

/**
 * Multimodal directive injected into `develop_story` when user attached IMAGE_A / IMAGE_B.
 */
export function buildVisionStoryDirective({
  categoryId = '',
  isAdOrAffiliate = false,
  hasModelImg = false,
  hasProductImg = false,
  referenceLockMode,
} = {}) {
  if (!hasModelImg && !hasProductImg) return '';
  const rule = getCategoryMediaRule(categoryId, isAdOrAffiliate ? 'ad' : 'clip');
  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);

  if (isAdOrAffiliate) {
    return [
      '=== AI VISION PRODUCT & MODEL GROUNDING (PRIORITY #1 OVERRIDE) ===',
      hasProductImg
        ? '- IMAGE_B (Attached Product Photo): Visually inspect and transcribe exact brand name, packaging OCR text, logos, container shape, material, and dominant hex colors verbatim into global_consistency.anchor_description, ingredients_references, and every panel.'
        : null,
      hasModelImg
        ? `- IMAGE_A (Attached Model Photo): Visually inspect and transcribe exact gender, approximate age, skin tone, facial structure, hairstyle/hijab, and ${lockMode === 'face_only_adaptive' ? 'facial identity (allowing styling adaptation per scene)' : 'exact outfit, colors, and accessories'} into characters[0], global_consistency.anchor_description, consistency_lock, and ALL 9 panels. If the text idea mentions a different gender/person, OVERRIDE it with IMAGE_A.`
        : null,
    ]
      .filter(Boolean)
      .join('\n');
  }

  const baseDirective = buildCharacterAnchorDirective({
    categoryId,
    imageARef: hasModelImg ? 'Attached high-res photo IMAGE_A (inspect directly via AI Vision)' : '',
    imageBRef: hasProductImg ? 'Attached high-res object/material photo IMAGE_B (inspect directly via AI Vision)' : '',
    referenceLockMode: lockMode,
  });

  const extractionMandate = [
    '=== MANDATORY AI VISION EXTRACTION INTO STORYBOARD JSON ===',
    hasModelImg
      ? rule.mediaMode === 'location_scene'
        ? '- Inspect IMAGE_A and write a hyper-specific visual description of its architecture, terrain, flora, lighting, and color palette into worldBible.description, imagePromptJson.global_consistency.environment, imagePromptJson.global_consistency.anchor_description, videoPromptJson.consistency_lock, and ALL 8 panels.'
        : `- Inspect IMAGE_A directly and write a hyper-specific English visual description (exact gender/species, age, face shape, skin/coat tone, hair/hijab/fur details, glasses/accessories, and ${lockMode === 'face_only_adaptive' ? 'canonical facial identity + era-appropriate costume per beat' : 'exact clothing, fabric, and colors'}) into:`
      : null,
    hasModelImg && rule.mediaMode !== 'location_scene'
      ? '  1) characters[0].appearance, characters[0].clothing, and characters[0].consistencyAnchors\n  2) imagePromptJson.global_consistency.anchor_description (MUST start with "[IMAGE_A Subject Lock]" followed by the detailed visual traits from IMAGE_A)\n  3) imagePromptJson.ingredients_references[0].description\n  4) EVERY scene\'s imagePrompt & videoPrompt AND EVERY imagePromptJson.panels[1..8].description\n  5) videoPromptJson.consistency_lock (exact match with anchor_description).'
      : null,
    hasProductImg
      ? '- Inspect IMAGE_B directly and lock the exact physical object/tool/ingredient shape, material, color, and texture across key_object, panels[1..8].description, and scenes[1..8].props (strictly non-commercial, zero ad CTAs).'
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  return [baseDirective.directiveText, extractionMandate].filter(Boolean).join('\n\n');
}

/**
 * Deterministic post-processor on the generated storyboard package to guarantee
 * `ingredients_references`, `anchor_description`, `panels[].description`, and `consistency_lock`
 * stay 100% synchronized with uploaded IMAGE_A / IMAGE_B references.
 */
export function synchronizeReferenceLocksOnPackage(
  parsedPkg,
  { hasModelImg = false, hasProductImg = false, categoryId = '', referenceLockMode } = {}
) {
  if (!parsedPkg || typeof parsedPkg !== 'object') return parsedPkg;
  if (!hasModelImg && !hasProductImg) return parsedPkg;

  const rule = getCategoryMediaRule(categoryId);
  const lockMode = normalizeReferenceLockMode(referenceLockMode, categoryId);
  const imgJson = parsedPkg.imagePromptJson;
  const vidJson = parsedPkg.videoPromptJson;
  if (!imgJson || typeof imgJson !== 'object') return parsedPkg;

  const rawChars = Array.isArray(parsedPkg.characters) ? parsedPkg.characters : [];
  const primaryChar = rawChars[0] || parsedPkg.character || null;

  // Build fallback anchor from CharacterBible if LLM left anchor_description generic
  const charDerivedAnchor = primaryChar
    ? [
        primaryChar.name ? `${primaryChar.name}:` : '',
        primaryChar.appearance || '',
        primaryChar.clothing
          ? lockMode === 'face_only_adaptive'
            ? `(Era/Story Adaptive Attire: ${primaryChar.clothing})`
            : `Wearing: ${primaryChar.clothing}.`
          : '',
        Array.isArray(primaryChar.consistencyAnchors) && primaryChar.consistencyAnchors.length > 0
          ? `Key traits: ${primaryChar.consistencyAnchors.join(', ')}.`
          : '',
      ]
        .filter(Boolean)
        .join(' ')
        .trim()
    : '';

  const existingAnchor = String(imgJson.global_consistency?.anchor_description || '').trim();
  const baseAnchor = existingAnchor.length >= 20 ? existingAnchor : charDerivedAnchor || existingAnchor;
  const refPrefix = hasModelImg
    ? rule.mediaMode === 'location_scene'
      ? '[IMAGE_A Location Lock] '
      : lockMode === 'face_only_adaptive'
      ? '[IMAGE_A Face Identity Lock — Adaptive Era/Story Attire] '
      : '[IMAGE_A Full Subject & Outfit Lock] '
    : '';

  const finalAnchor =
    baseAnchor && !baseAnchor.includes('IMAGE_A') && hasModelImg
      ? `${refPrefix}${baseAnchor}`
      : baseAnchor;

  imgJson.global_consistency = {
    ...(imgJson.global_consistency || {}),
    anchor_description: finalAnchor,
  };

  const panelCount = Array.isArray(imgJson.panels) ? imgJson.panels.length : 8;
  const panelNums = Array.from({ length: panelCount }, (_, i) => i + 1);

  // Synchronize ingredients_references
  const nextRefs = [];
  if (hasModelImg) {
    nextRefs.push({
      id: 'REF_CHARACTER_01',
      source_image: 'IMAGE_A (Uploaded Visual Reference)',
      description: finalAnchor || 'Uploaded primary subject reference photo (IMAGE_A)',
      used_in_panels: panelNums,
    });
  } else if (Array.isArray(imgJson.ingredients_references) && imgJson.ingredients_references[0]) {
    nextRefs.push(imgJson.ingredients_references[0]);
  } else {
    nextRefs.push({
      id: 'REF_CHARACTER_01',
      description: finalAnchor || 'Canonical protagonist reference',
      used_in_panels: panelNums,
    });
  }

  if (hasProductImg) {
    const existingSecond =
      Array.isArray(imgJson.ingredients_references) && imgJson.ingredients_references[1]
        ? imgJson.ingredients_references[1].description
        : '';
    nextRefs.push({
      id: rule.mediaMode === 'commercial_ad' ? 'REF_PRODUCT_02' : 'REF_OBJECT_02',
      source_image: 'IMAGE_B (Uploaded Product/Object Reference)',
      description:
        existingSecond ||
        (rule.mediaMode === 'commercial_ad'
          ? 'Exact uploaded product packaging, brand logo, and colorway from IMAGE_B'
          : 'Exact uploaded tutorial/story object and material from IMAGE_B'),
      used_in_panels: panelNums,
    });
  }

  imgJson.ingredients_references = nextRefs;

  // Guarantee every panel carries the locked subject reference if missing
  if (Array.isArray(imgJson.panels) && finalAnchor) {
    imgJson.panels = imgJson.panels.map((p) => {
      const desc = String(p?.description || '');
      if (hasModelImg && !desc.includes('IMAGE_A') && !desc.includes(existingAnchor.slice(0, 24))) {
        return {
          ...p,
          description: `${desc.trim()} Subject Continuity: ${finalAnchor}`.trim(),
        };
      }
      return p;
    });
  }

  if (vidJson && typeof vidJson === 'object') {
    vidJson.consistency_lock = finalAnchor;
    vidJson.ingredients_references = nextRefs.map((r) => r.id);
  }

  return parsedPkg;
}
