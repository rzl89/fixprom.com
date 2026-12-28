/** Text on physical story props is distinct from editorial overlays. */
export const DRAMA_TEXT_RULE = 'Preserve exact script-required lettering on in-world signs, documents, labels and screens in the specified panel, legible and unchanged across the image and video. Never add floating captions, subtitles, speech bubbles, watermarks, panel numbers or unrelated lettering.';

export function dramaTextNegative(category, negative) {
  if (category !== 'microdrama') return negative;
  const clauses = String(negative || '').split(',').map(s=>s.trim()).filter(Boolean);
  const broad = /^(?:no\s+)?(?:text|texts|labels|on[- ]screen text|readable documents|name labels|no text other than the specified on_screen_text placements|no text artifacts beyond specified on_screen_text)$/i;
  return [...new Set(clauses.map(s=>broad.test(s) ? 'unintended text overlays' : s))].join(', ');
}
