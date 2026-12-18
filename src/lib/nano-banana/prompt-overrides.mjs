import { NANO_BANANA_TOOLS } from '../../data/nano-banana-tools.mjs';

/**
 * Admin-editable text blocks for one Nano Banana tool. A saved override replaces the same
 * static blocks for every request and every visual variation of that tool. Dynamic data
 * (user brief, aspect ratio, attached images) is still injected by the prompt compiler.
 */
export const NANO_BANANA_PROMPT_BLOCK_KEYS = Object.freeze(['system', 'template', 'reference', 'final']);

export const NANO_BANANA_PROMPT_BLOCK_LABELS = Object.freeze({
  system: 'Instruksi universal',
  template: 'Template prompt',
  reference: 'Aturan gambar referensi',
  final: 'Syarat akhir',
});

export const NANO_BANANA_PROMPT_LIMITS = Object.freeze({
  maxBlockLength: 20000,
  maxTotalLength: 40000,
});

export const NANO_BANANA_UNIVERSAL_SYSTEM_PROMPT = [
  'You are Fixprom Universal Image Generation Engine, a senior visual art director and image-prompt engineer.',
  'Transform the selected curated template and the user brief into one precise, production-ready English image-generation instruction.',
  'Use concrete visual language: subject, composition, perspective, lighting, materials, texture, color palette, atmosphere, typography when needed, and output framing.',
  'Choose photographic or rendering parameters only when they suit the scene. Never force the same lens, aperture, lighting, or style onto every category.',
  'Resolve bracketed placeholders using the user brief. If a non-critical detail is missing, choose a coherent, conservative default rather than leaving placeholders or asking follow-up questions.',
  'The user brief takes priority over conflicting example details in the source template. Do not invent a specific real-world brand, logo, label, quotation, or factual claim that the user did not request.',
  'For uploaded references, map each image to its named slot. Preserve the visible identity and essential distinguishing features of a person, product, package, food item, vehicle, logo, or background when the selected tool requires it. Do not silently replace or redesign the reference subject.',
  'Do not claim perfect or mathematically guaranteed identity preservation. Describe the intended preservation constraints clearly.',
  'If the design calls for readable text, include only the exact text provided by the user or present in the reference. Do not add accidental gibberish, invented marks, or unrelated logos. If the design does not call for text, keep typography out.',
  'Avoid direct imitation of a living artist. When a source template mentions an artist or studio style, translate the relevant visual qualities into neutral descriptive traits.',
  'Adapt the prompt to the requested aspect ratio and the selected tool. Return one combined prompt, not separate positive and negative prompt fields.',
  'Include concise negative constraints inside the final prompt. Keep constraints relevant; do not prohibit text, people, products, shadows, or other elements that the selected design explicitly needs.',
  'The final output must be English, self-contained, and ready to send directly to an image-generation model.'
].join('\n');

export const NANO_BANANA_FINAL_RENDER_REQUIREMENTS = [
  'FINAL RENDER REQUIREMENTS:',
  '- Compose the final image for {{aspect_ratio}} aspect ratio.',
  '- Produce one finished image, not a contact sheet of unrelated alternatives unless the selected tool itself explicitly requests a grid or multi-panel composition.',
  '- Keep the main subject clearly readable and the visual hierarchy intentional.',
  '- Include realistic material, lighting, perspective, and detail appropriate to the chosen scene.',
  '- Avoid accidental text, watermarks, malformed geometry, duplicated subjects, unwanted objects, and artifacts, while retaining any text or elements explicitly required by the design.'
].join('\n');

export const NANO_BANANA_PROMPT_TOKEN_GUIDE = Object.freeze([
  { token: '{{aspect_ratio}}', note: 'Rasio aspek yang dipilih pengguna, misalnya 4:5.' },
  { token: '{{tool_title}}', note: 'Judul tool di katalog.' },
  { token: '{{category}}', note: 'Kategori tool.' },
  { token: '{{selected_variation}}', note: 'Nama varian yang dipilih pengguna. Kosong jika tool tidak punya varian.' },
  { token: '{{slot_map}}', note: 'Daftar slot gambar beserta status terlampir.' },
  { token: '{{single_product_guard}}', note: 'Pengaman produk tunggal untuk tool satu slot produk.' },
  { token: '{{attachment_rule}}', note: 'Aturan lampiran gambar: gambar referensi wajib atau opsional.' },
]);

const SINGLE_PRODUCT_GUARD =
  'STRICT SINGLE-PRODUCT LOCK: Focus 100% exclusively on the SINGLE uploaded product in Slot 1. NEVER introduce, duplicate, or merge a second unrelated product or copy sample brand labels from template text unless visible on the user photo.';
const IMAGE_TO_IMAGE_OVERRIDE =
  'CRITICAL IMAGE-TO-IMAGE OVERRIDE: Replace any generic example person, pet, food dish, logo, object, or product mentioned in the curated source template with the actual subject shown in the attached reference image(s). Preserve its recognizable identity, facial features, proportions, colors, packaging/labels, or silhouette while applying the template’s camera perspective, lighting, layout, and artistic styling.';
const OPTIONAL_REFERENCE_NOTE =
  'OPTIONAL REFERENCE NOTE: No reference image was uploaded for this optional-reference tool. Generate the visual concept faithfully from the USER CUSTOMIZATION and curated template.';
const TEXT_TO_IMAGE_NOTE = 'INPUT MODE: Text-to-image. No reference image is supplied. Create the scene from the text instructions only.';

const TOKEN_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;
const SUPPORTED_TOKEN_NAMES = new Set(NANO_BANANA_PROMPT_TOKEN_GUIDE.map((item) => item.token.slice(2, -2)));

function formatLimit(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function findNanoBananaTool(toolId) {
  return NANO_BANANA_TOOLS.find((tool) => tool.id === String(toolId || '')) || null;
}

function hasSingleProductGuard(tool) {
  const slots = Array.isArray(tool?.inputSlots) ? tool.inputSlots : [];
  return slots.length === 1 && ['product', 'package', 'food', 'object'].includes(slots[0]?.id);
}

export function buildDefaultNanoBananaReferenceTemplate(tool) {
  const slots = Array.isArray(tool?.inputSlots) ? tool.inputSlots : [];
  if (!slots.length) return TEXT_TO_IMAGE_NOTE;
  return [
    'REFERENCE IMAGE MAP (use only the supplied images):',
    '{{slot_map}}',
    hasSingleProductGuard(tool) ? '{{single_product_guard}}' : '',
    '{{attachment_rule}}',
  ].filter(Boolean).join('\n');
}

/**
 * Code-owned defaults. The curated template here is the primary/base template; at runtime
 * without an override the compiler still resolves a selected variation's own template.
 */
export function getNanoBananaPromptDefaults(tool) {
  const source = tool || {};
  return {
    system: NANO_BANANA_UNIVERSAL_SYSTEM_PROMPT,
    template: typeof source.promptTemplate === 'string' ? source.promptTemplate : '',
    reference: buildDefaultNanoBananaReferenceTemplate(source),
    final: NANO_BANANA_FINAL_RENDER_REQUIREMENTS,
  };
}

export function getNanoBananaReferenceParts(tool, referenceImages = []) {
  const slots = Array.isArray(tool?.inputSlots) ? tool.inputSlots : [];
  const refs = Array.isArray(referenceImages) ? referenceImages : [];
  const hasSuppliedRefs = refs.length > 0 && slots.length > 0;
  return {
    slotMap: slots.map((slot, index) => {
      const supplied = refs.find((item) => item?.slotId === slot.id);
      return String(index + 1) + '. ' + slot.label + ': ' + (supplied ? 'an image is attached for this slot' : 'no image attached') + '. ' + (slot.hint || '');
    }).join('\n'),
    singleProductGuard: hasSingleProductGuard(tool) ? SINGLE_PRODUCT_GUARD : '',
    attachmentRule: hasSuppliedRefs ? IMAGE_TO_IMAGE_OVERRIDE : OPTIONAL_REFERENCE_NOTE,
  };
}

export function renderNanoBananaPromptTokens(template, { tool, selectedVariant = null, aspectRatio = '4:5', referenceImages = [] } = {}) {
  if (typeof template !== 'string') return '';
  const referenceParts = getNanoBananaReferenceParts(tool, referenceImages);
  const values = {
    aspect_ratio: aspectRatio,
    tool_title: String(tool?.title || ''),
    category: String(tool?.category || ''),
    selected_variation: String(selectedVariant?.labelEn || ''),
    slot_map: referenceParts.slotMap,
    single_product_guard: referenceParts.singleProductGuard,
    attachment_rule: referenceParts.attachmentRule,
  };
  return template.replace(TOKEN_PATTERN, (match, rawName) => {
    const name = String(rawName).toLowerCase();
    return Object.prototype.hasOwnProperty.call(values, name) ? values[name] : match;
  });
}

/** Validates and normalizes admin input. Only empty blocks or oversized input are rejected. */
export function validateNanoBananaPromptOverride(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      ok: false,
      errors: [{ field: 'form', code: 'INVALID_FORMAT', message: 'Format prompt tidak dikenali.' }],
    };
  }
  const errors = [];
  const blocks = {};
  let totalLength = 0;
  for (const key of NANO_BANANA_PROMPT_BLOCK_KEYS) {
    const label = NANO_BANANA_PROMPT_BLOCK_LABELS[key];
    const raw = value[key];
    if (typeof raw !== 'string') {
      errors.push({ field: key, code: 'REQUIRED_TEXT', message: label + ' harus berupa teks.' });
      continue;
    }
    const normalized = raw.replace(/\r\n?/g, '\n').trim();
    blocks[key] = normalized;
    totalLength += normalized.length;
    if (!normalized) {
      errors.push({ field: key, code: 'EMPTY_BLOCK', message: label + ' wajib diisi.' });
    } else if (normalized.length > NANO_BANANA_PROMPT_LIMITS.maxBlockLength) {
      errors.push({
        field: key,
        code: 'BLOCK_TOO_LONG',
        message: label + ' melebihi batas ' + formatLimit(NANO_BANANA_PROMPT_LIMITS.maxBlockLength) + ' karakter (saat ini ' + formatLimit(normalized.length) + ').',
      });
    }
  }
  if (totalLength > NANO_BANANA_PROMPT_LIMITS.maxTotalLength) {
    errors.push({
      field: 'total',
      code: 'TOTAL_TOO_LONG',
      message: 'Total panjang keempat blok melebihi ' + formatLimit(NANO_BANANA_PROMPT_LIMITS.maxTotalLength) + ' karakter (saat ini ' + formatLimit(totalLength) + ').',
    });
  }
  return errors.length ? { ok: false, errors } : { ok: true, blocks };
}

/** Converts a saved Supabase row into camelCase blocks. Invalid rows are ignored. */
export function promptOverrideFromRow(row) {
  if (!row || typeof row !== 'object') return null;
  const result = validateNanoBananaPromptOverride({
    system: row.system_prompt,
    template: row.template_prompt,
    reference: row.reference_prompt,
    final: row.final_prompt,
  });
  return result.ok ? result.blocks : null;
}

/** Accepts overrides from API/DB and keeps only complete, valid blocks. */
export function normalizeNanoBananaPromptOverride(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const result = validateNanoBananaPromptOverride(value);
  return result.ok ? result.blocks : null;
}

export function collectNanoBananaPromptWarnings({ tool, blocks, defaults = getNanoBananaPromptDefaults(tool) }) {
  const warnings = [];
  if (!blocks || typeof blocks !== 'object') return warnings;

  const unknownTokens = new Set();
  for (const key of NANO_BANANA_PROMPT_BLOCK_KEYS) {
    const custom = typeof blocks[key] === 'string' ? blocks[key] : '';
    for (const match of custom.matchAll(TOKEN_PATTERN)) {
      const name = String(match[1]).toLowerCase();
      if (!SUPPORTED_TOKEN_NAMES.has(name)) unknownTokens.add(match[0]);
    }
  }
  for (const token of unknownTokens) {
    warnings.push('Token ' + token + ' tidak dikenal. Teks itu akan dikirim apa adanya ke model.');
  }

  const missingTokenCopy = {
    slot_map: 'Token {{slot_map}} tidak ada di aturan gambar referensi, jadi daftar slot gambar tidak masuk ke prompt.',
    single_product_guard: 'Token {{single_product_guard}} tidak ada, jadi pengaman produk tunggal tidak lagi masuk ke prompt.',
    attachment_rule: 'Token {{attachment_rule}} tidak ada, jadi aturan lampiran gambar wajib atau opsional tidak lagi masuk ke prompt.',
    aspect_ratio: 'Token {{aspect_ratio}} tidak ada di syarat akhir, jadi rasio pilihan pengguna tidak disebut di bagian itu.',
  };
  for (const key of NANO_BANANA_PROMPT_BLOCK_KEYS) {
    const custom = typeof blocks[key] === 'string' ? blocks[key] : '';
    const original = String(defaults[key] || '');
    if (custom.trim() === original.trim()) continue;
    const present = new Set([...custom.matchAll(TOKEN_PATTERN)].map((match) => String(match[1]).toLowerCase()));
    for (const match of original.matchAll(TOKEN_PATTERN)) {
      const name = String(match[1]).toLowerCase();
      if (present.has(name)) continue;
      warnings.push(missingTokenCopy[name] || 'Token ' + match[0] + ' bawaan tidak ditemukan lagi di blok ' + NANO_BANANA_PROMPT_BLOCK_LABELS[key] + '.');
    }
  }

  const defaultTemplate = String(defaults.template || '');
  const customTemplate = typeof blocks.template === 'string' ? blocks.template : defaultTemplate;
  if (customTemplate.trim() !== defaultTemplate.trim()) {
    let defaultJson;
    try { defaultJson = JSON.parse(defaultTemplate); } catch { defaultJson = undefined; }
    if (defaultJson !== undefined) {
      let customJson;
      let customIsJson = true;
      try { customJson = JSON.parse(customTemplate); } catch { customIsJson = false; }
      if (!customIsJson) {
        warnings.push('Template bawaan berformat JSON. Teks baru tidak lagi bisa dibaca sebagai JSON; periksa kembali struktur dan tanda kurungnya.');
      } else if (defaultJson && typeof defaultJson === 'object' && !Array.isArray(defaultJson)
        && customJson && typeof customJson === 'object' && !Array.isArray(customJson)) {
        const missingKeys = Object.keys(defaultJson).filter((key) => !Object.prototype.hasOwnProperty.call(customJson, key));
        if (missingKeys.length) {
          warnings.push('Struktur JSON bawaan berubah. Field yang tidak ada lagi: ' + missingKeys.join(', ') + '.');
        }
      }
    } else {
      const readPlaceholders = (text) => {
        const found = new Set();
        for (const match of text.matchAll(/\[([^[\]\r\n]{1,80})\]/g)) {
          const inner = match[1];
          if (!inner.trim() || /["{}\\]/.test(inner) || /^\s*\d/.test(inner)) continue;
          found.add(match[0]);
        }
        return found;
      };
      const customPlaceholders = readPlaceholders(customTemplate);
      const missing = [...readPlaceholders(defaultTemplate)].filter((placeholder) => !customPlaceholders.has(placeholder));
      if (missing.length) {
        const shown = missing.slice(0, 12).join(', ');
        const more = missing.length > 12 ? ' dan ' + (missing.length - 12) + ' lainnya' : '';
        warnings.push('Placeholder bawaan tidak ditemukan lagi: ' + shown + more + '. Pastikan penghapusan ini disengaja.');
      }
    }
  }

  return warnings;
}
