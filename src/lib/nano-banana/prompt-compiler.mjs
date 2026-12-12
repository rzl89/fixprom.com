import { NANO_BANANA_LICENSE } from '../../data/nano-banana-tools.mjs';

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

function cleanText(value, maxLength = 4000) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

export function buildNanoBananaPrompt({ tool, variantId = '', userBrief = '', aspectRatio = '4:5', referenceImages = [] } = {}) {
  if (!tool || typeof tool.promptTemplate !== 'string') {
    throw new Error('AI Image Tools configuration is missing.');
  }
  const brief = cleanText(userBrief);
  const selectedVariant = Array.isArray(tool.variants)
    ? tool.variants.find((variant) => variant.id === variantId) || tool.variants[0]
    : null;
  const resolvedTemplate = selectedVariant?.promptTemplate || tool.promptTemplate;
  const ratio = ['1:1', '16:9', '4:5', '9:16'].includes(aspectRatio) ? aspectRatio : '4:5';
  const slots = Array.isArray(tool.inputSlots) ? tool.inputSlots : [];
  const hasSuppliedRefs = Array.isArray(referenceImages) && referenceImages.length > 0;
  const referenceInstructions = slots.length
    ? [
        'REFERENCE IMAGE MAP (use only the supplied images):',
        ...slots.map((slot, index) => {
          const supplied = referenceImages.find((item) => item?.slotId === slot.id);
          return String(index + 1) + '. ' + slot.label + ': ' + (supplied ? 'an image is attached for this slot' : 'no image attached') + '. ' + (slot.hint || '');
        }),
        hasSuppliedRefs
          ? 'CRITICAL IMAGE-TO-IMAGE OVERRIDE: Replace any generic example person, pet, food dish, logo, object, or product mentioned in the curated source template with the actual subject shown in the attached reference image(s). Preserve its recognizable identity, facial features, proportions, colors, packaging/labels, or silhouette while applying the template’s camera perspective, lighting, layout, and artistic styling.'
          : 'OPTIONAL REFERENCE NOTE: No reference image was uploaded for this optional-reference tool. Generate the visual concept faithfully from the USER CUSTOMIZATION and curated template.',
      ].join('\n')
    : 'INPUT MODE: Text-to-image. No reference image is supplied. Create the scene from the text instructions only.';

  return [
    NANO_BANANA_UNIVERSAL_SYSTEM_PROMPT,
    '',
    'FIXPROM TOOL: ' + tool.title,
    selectedVariant ? 'SELECTED VISUAL VARIATION: ' + selectedVariant.labelEn : '',
    'CATEGORY: ' + tool.category,
    'REQUESTED ASPECT RATIO: ' + ratio,
    '',
    'CURATED SOURCE TEMPLATE — adapt its visual concept to the current request:',
    resolvedTemplate,
    '',
    'USER CUSTOMIZATION:',
    brief || 'No additional customization was supplied. Resolve remaining non-critical placeholders with coherent defaults.',
    '',
    referenceInstructions,
    '',
    'FINAL RENDER REQUIREMENTS:',
    '- Compose the final image for ' + ratio + ' aspect ratio.',
    '- Produce one finished image, not a contact sheet of unrelated alternatives unless the selected tool itself explicitly requests a grid or multi-panel composition.',
    '- Keep the main subject clearly readable and the visual hierarchy intentional.',
    '- Include realistic material, lighting, perspective, and detail appropriate to the chosen scene.',
    '- Avoid accidental text, watermarks, malformed geometry, duplicated subjects, unwanted objects, and artifacts, while retaining any text or elements explicitly required by the design.'
  ].join('\n');
}

export { NANO_BANANA_LICENSE };
