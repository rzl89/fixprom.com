import { readFileSync } from 'node:fs';

export const spec = JSON.parse(readFileSync(new URL('./spec.json', import.meta.url), 'utf8'));

export const STYLE_CODES = Object.keys(spec.styles);          // '01'..'10'
export const SECTION_IDS = Object.keys(spec.sections);
export const LANGS = ['ID', 'EN'];

/** Susun negative_prompt final sesuai aturan "Negative prompt composition". */
export function composeNegativePrompts({ styleCode, voiceoverLanguage, userDialogueSupplied = false }) {
  const style = spec.styles[styleCode];
  if (!style) throw new Error('style_code tidak dikenal: ' + styleCode);
  const lang = [...(spec.languageNegatives[voiceoverLanguage] || [])];
  if (userDialogueSupplied) for (let i = 0; i < Math.min(3, lang.length); i++) lang[i] += spec.dialogueException;
  const image = [spec.baseNegatives.image, ...style.negatives].join(', ');
  const video = [spec.baseNegatives.video, ...style.negatives, ...lang].join(', ');
  return { style_label: style.label, image_negative_prompt: image, video_negative_prompt: video };
}
