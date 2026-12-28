import { dramaTextNegative } from './drama-text.mjs';
import { VISUAL_STYLES_REGISTRY } from './visual-styles-registry.mjs';
import { readFileSync } from 'node:fs';
import { getCategoryNegativePrompt } from './category-defaults.mjs';

export const spec = JSON.parse(readFileSync(new URL('./spec.json', import.meta.url), 'utf8'));

for (const entry of VISUAL_STYLES_REGISTRY) {
  spec.styles[entry.code] ??= { label: entry.label, negatives: entry.negativePrompt.split(", ") };
}
export const STYLE_CODES = Object.keys(spec.styles);
export const SECTION_IDS = Object.keys(spec.sections);
export const LANGS = [...Object.keys(spec.voiceoverLanguageStrings), 'NONE'];

/** Susun negative_prompt final sesuai aturan "Negative prompt composition". */
export function composeNegativePrompts({
  styleCode,
  voiceoverLanguage,
  userDialogueSupplied = false,
  categoryId = '',
  includeVoiceover = true,
}) {
  const style = spec.styles[styleCode];
  if (!style) throw new Error('style_code tidak dikenal: ' + styleCode);
  const isSilent = voiceoverLanguage === 'NONE' || includeVoiceover === false;
  const catNeg = categoryId ? getCategoryNegativePrompt(categoryId) : '';
  const lang = isSilent ? [] : [...(spec.languageNegatives[voiceoverLanguage] || [])];
  if (!isSilent && userDialogueSupplied) {
    for (let i = 0; i < Math.min(3, lang.length); i++) lang[i] += spec.dialogueException;
  }
  const silentVideoNegs = isSilent ? ['no voiceover, no spoken narration, no talking, no speech'] : [];
  const image = [spec.baseNegatives.image, ...style.negatives, ...(catNeg ? [catNeg] : [])].join(', ');
  const video = [spec.baseNegatives.video, ...style.negatives, ...lang, ...silentVideoNegs, ...(catNeg ? [catNeg] : [])].join(', ');
  return { style_label: style.label, image_negative_prompt: dramaTextNegative(categoryId,image), video_negative_prompt: dramaTextNegative(categoryId,video) };
}
