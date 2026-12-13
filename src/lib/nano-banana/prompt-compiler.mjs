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
  const ratio = ['1:1', '16:9', '3:4', '4:5', '9:16'].includes(aspectRatio) ? aspectRatio : '4:5';
  const slots = Array.isArray(tool.inputSlots) ? tool.inputSlots : [];
  const hasSuppliedRefs = Array.isArray(referenceImages) && referenceImages.length > 0;
  const singleProductGuard =
    slots.length === 1 && ['product', 'package', 'food', 'object'].includes(slots[0]?.id)
      ? 'STRICT SINGLE-PRODUCT LOCK: Focus 100% exclusively on the SINGLE uploaded product in Slot 1. NEVER introduce, duplicate, or merge a second unrelated product or copy sample brand labels from template text unless visible on the user photo.'
      : '';
  const referenceInstructions = slots.length
    ? [
        'REFERENCE IMAGE MAP (use only the supplied images):',
        ...slots.map((slot, index) => {
          const supplied = referenceImages.find((item) => item?.slotId === slot.id);
          return String(index + 1) + '. ' + slot.label + ': ' + (supplied ? 'an image is attached for this slot' : 'no image attached') + '. ' + (slot.hint || '');
        }),
        singleProductGuard,
        hasSuppliedRefs
          ? 'CRITICAL IMAGE-TO-IMAGE OVERRIDE: Replace any generic example person, pet, food dish, logo, object, or product mentioned in the curated source template with the actual subject shown in the attached reference image(s). Preserve its recognizable identity, facial features, proportions, colors, packaging/labels, or silhouette while applying the template’s camera perspective, lighting, layout, and artistic styling.'
          : 'OPTIONAL REFERENCE NOTE: No reference image was uploaded for this optional-reference tool. Generate the visual concept faithfully from the USER CUSTOMIZATION and curated template.',
      ]
        .filter(Boolean)
        .join('\n')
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



/**
 * Compiles a ready-to-paste, model-neutral prompt for external AI platforms.
 * The user attaches the actual reference images manually in the order shown.
 */
export function buildNanoBananaExternalPrompt({
  tool,
  variantId = '',
  userBrief = '',
  aspectRatio = '4:5',
} = {}) {
  if (!tool || typeof tool.promptTemplate !== 'string') {
    throw new Error('AI Image Tools configuration is missing.');
  }

  const attachmentSlots = Array.isArray(tool.inputSlots) ? tool.inputSlots : [];
  const referenceImages = attachmentSlots.map((slot) => ({
    slotId: slot.id,
    name: slot.label || slot.id,
    dataUrl: 'external-reference-placeholder',
  }));

  let compiled = buildNanoBananaPrompt({
    tool,
    variantId,
    userBrief,
    aspectRatio,
    referenceImages,
  });

  // Optional slots must remain optional in the external prompt. The internal
  // image-generation compiler still receives the same arguments as before.
  for (const slot of attachmentSlots) {
    if (!slot.required) {
      compiled = compiled.replace(
        `${slot.label || slot.id}: an image is attached for this slot.`,
        `${slot.label || slot.id}: an optional reference image may be attached for this slot.`
      );
    }
  }

  const attachmentGuide = attachmentSlots.length
    ? [
        'EXTERNAL PLATFORM IMAGE ATTACHMENT GUIDE:',
        'Before submitting this prompt, attach the real reference image(s) to the same message in the external AI platform.',
        ...attachmentSlots.map((slot, index) =>
          `${index + 1}. ${slot.label || slot.id} — ${slot.required ? 'REQUIRED' : 'OPTIONAL'}: ${slot.hint || 'Use this image as the visual reference for this slot.'}`
        ),
        'Keep the attachment order consistent with the numbered slots above. The attached images are the visual source of truth; do not replace their main subject with generic examples from the prompt.',
      ].join('\n')
    : [
        'EXTERNAL PLATFORM IMAGE ATTACHMENT GUIDE:',
        'This tool does not require a reference image. Attach an image only when your specific use case needs one, and explain what it should guide.',
      ].join('\n');

  return [
    'READY-TO-PASTE PROMPT FOR AN EXTERNAL AI IMAGE MODEL',
    'Use the instructions below as the complete user prompt. Read the attached reference image(s) together with these instructions.',
    '',
    attachmentGuide,
    '',
    compiled,
    '',
    'FINAL USER INSTRUCTION: Generate the requested image directly. Do not merely describe the image or return another prompt. If a required reference image is missing, ask the user to attach it before generating.',
  ].join('\n');
}


export { NANO_BANANA_LICENSE };
