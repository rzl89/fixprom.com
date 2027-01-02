import { NANO_BANANA_LICENSE } from '../../data/nano-banana-tools.mjs';
import {
  NANO_BANANA_UNIVERSAL_SYSTEM_PROMPT,
  getNanoBananaPromptDefaults,
  renderNanoBananaPromptTokens,
} from './prompt-overrides.mjs';

export { NANO_BANANA_LICENSE, NANO_BANANA_UNIVERSAL_SYSTEM_PROMPT };

function cleanText(value, maxLength = 4000) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function overrideBlock(promptOverride, key) {
  const value = promptOverride && typeof promptOverride === 'object' ? promptOverride[key] : undefined;
  return typeof value === 'string' && value.trim() ? value : '';
}

/**
 * Compiles the prompt sent to the image model. When an admin override exists, its template
 * applies to every variation of the tool and its system/reference/final blocks replace the
 * code defaults. User brief, aspect ratio and uploaded image status are always injected here.
 */
export function buildNanoBananaPrompt({
  tool,
  variantId = '',
  userBrief = '',
  aspectRatio = '4:5',
  referenceImages = [],
  promptOverride = null,
} = {}) {
  if (!tool || typeof tool.promptTemplate !== 'string') {
    throw new Error('AI Image Tools configuration is missing.');
  }
  const brief = cleanText(userBrief);
  const selectedVariant = Array.isArray(tool.variants)
    ? tool.variants.find((variant) => variant.id === variantId)
      || tool.variants.find((variant) => variant.id === tool.defaultVariantId) || tool.variants[0]
    : null;
  const defaults = getNanoBananaPromptDefaults(tool);
  const overrideTemplate = overrideBlock(promptOverride, 'template');
  const resolvedTemplate = overrideTemplate || selectedVariant?.promptTemplate || tool.promptTemplate;
  const ratio = ['1:1', '16:9', '3:4', '4:5', '9:16'].includes(aspectRatio) ? aspectRatio : '4:5';
  const tokenContext = { tool, selectedVariant, aspectRatio: ratio, referenceImages };
  const systemPrompt = overrideBlock(promptOverride, 'system') || defaults.system;
  const referencePrompt = overrideBlock(promptOverride, 'reference') || defaults.reference;
  const finalPrompt = overrideBlock(promptOverride, 'final') || defaults.final;

  return [
    renderNanoBananaPromptTokens(systemPrompt, tokenContext),
    '',
    'FIXPROM TOOL: ' + tool.title,
    selectedVariant ? 'SELECTED VISUAL VARIATION: ' + selectedVariant.labelEn : '',
    'CATEGORY: ' + tool.category,
    'REQUESTED ASPECT RATIO: ' + ratio,
    '',
    'CURATED SOURCE TEMPLATE — adapt its visual concept to the current request:',
    renderNanoBananaPromptTokens(resolvedTemplate, tokenContext),
    '',
    'USER CUSTOMIZATION:',
    brief || 'No additional customization was supplied. Resolve remaining non-critical placeholders with coherent defaults.',
    '',
    renderNanoBananaPromptTokens(referencePrompt, tokenContext),
    '',
    renderNanoBananaPromptTokens(finalPrompt, tokenContext),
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
  promptOverride = null,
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
    promptOverride,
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
