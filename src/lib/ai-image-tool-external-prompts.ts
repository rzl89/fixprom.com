import { NANO_BANANA_TOOLS } from '@/data/nano-banana-tools.mjs';
import { buildNanoBananaExternalPrompt } from '@/lib/nano-banana/prompt-compiler.mjs';
import { buildFashion3QuarterViewPrompt } from '@/lib/flowstoryboard/fashion-studio.mjs';
import { buildPackshotPrompt } from '@/lib/flowstoryboard/packshot-studio.mjs';
import { buildTurnaroundMasterPrompt } from '@/lib/flowstoryboard/character-turnaround-studio.mjs';

type ToolPromptOptions = {
  userBrief?: string;
  variantId?: string;
  aspectRatio?: string;
  fashion?: Record<string, unknown>;
  packshot?: Record<string, unknown>;
  character?: Record<string, unknown>;
};

function withAttachmentGuide(title: string, slots: string[], prompt: string): string {
  const guide = [
    'READY-TO-PASTE PROMPT FOR AN EXTERNAL AI IMAGE MODEL',
    `FIXPROM TOOL: ${title}`,
    'Attach the actual reference image(s) to the same message as this prompt before submitting it.',
    ...slots.map((slot, index) => `${index + 1}. ${slot}`),
    'Use the attached image(s) as the visual source of truth. Keep the numbered reference order consistent. Do not replace the reference subject with a generic example.',
    '',
  ].join('\\n');
  return guide + prompt + '\\n\\nGenerate the requested image directly. Do not return only a description or another prompt.';
}

/**
 * One exported prompt builder for all 76 catalog entries, including the three
 * flagship studios. Defaults are safe, model-neutral and ready for attached
 * references on external AI platforms.
 */
export function buildAiImageToolExternalPrompt(toolId: string, options: ToolPromptOptions = {}): string {
  const { userBrief = '', variantId = '', aspectRatio = '4:5' } = options;

  if (toolId === 'outfit-3-quarter-view') {
    const prompt = buildFashion3QuarterViewPrompt({
      faceMode: 'custom',
      productCategory: 'wearable',
      productName: 'the exact garment shown in Reference Image 2',
      backgroundId: 'auto',
      poseStyleId: 'auto',
      aspectRatio: 'wide',
      hasFaceImage: true,
      ...(options.fashion || {}),
      outfitNotes: userBrief || String(options.fashion?.outfitNotes || ''),
    });
    return withAttachmentGuide('Outfit 3 Quarter View Studio', [
      'Reference Image 1 — Person / Face: upload a clear photo of the model. Preserve the same facial identity.',
      'Reference Image 2 — Outfit / Garment: upload the clothing photo. Preserve the exact garment, print, color, fabric and construction.',
    ], prompt);
  }

  if (toolId === 'product-packshot-studio-v3') {
    const prompt = buildPackshotPrompt({
      productName: 'the exact product shown in the attached reference image(s)',
      productCategory: 'identify the product category from the attached reference image(s)',
      ...(options.packshot || {}),
    });
    return withAttachmentGuide('Product Packshot Studio v3', [
      'Reference Image 1–4 — Product views: attach one to four photos of the same real product (front, side, back or label detail).',
      'Keep every logo, label, printed character, regulatory mark, packaging shape and product color faithful to the references.',
    ], prompt);
  }

  if (toolId === 'character-turnaround-studio-v3') {
    const prompt = buildTurnaroundMasterPrompt({
      mode: 'track1_sheet',
      purposeId: 'complete_all_in_one',
      hasReferenceImage: true,
      fallbackDescription: userBrief,
      ...(options.character || {}),
    }).promptText;
    return withAttachmentGuide('Character Turnaround Studio v3', [
      'Reference Image 1 — Character identity: attach one clear full-body or three-quarter character reference. The same character must remain identical in every view and expression.',
    ], prompt);
  }

  const tool = (NANO_BANANA_TOOLS as Array<any>).find((entry) => entry.id === toolId);
  if (!tool) throw new Error(`AI Image Tool "${toolId}" was not found.`);

  return buildNanoBananaExternalPrompt({
    tool,
    variantId,
    userBrief,
    aspectRatio,
  });
}
