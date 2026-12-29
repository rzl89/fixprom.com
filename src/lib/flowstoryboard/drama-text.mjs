/** Text on physical story props is distinct from editorial overlays. */
export const DRAMA_TEXT_RULE = 'Preserve exact script-required lettering on in-world signs, documents, labels and screens in the specified panel, legible and unchanged across the image and video. Never add floating captions, subtitles, speech bubbles, watermarks, panel numbers or unrelated lettering.';

export function dramaTextNegative(category, negative) {
  if (category !== 'microdrama') return negative;
  const clauses = String(negative || '').split(',').map(s=>s.trim()).filter(Boolean);
  const broad = /^(?:no\s+)?(?:text|texts|labels|on[- ]screen text|readable documents|name labels|no text other than the specified on_screen_text placements|no text artifacts beyond specified on_screen_text)$/i;
  return [...new Set(clauses.map(s=>broad.test(s) ? 'unintended text overlays' : s))].join(', ');
}

export function dramaVideoNegative(negative) {
  const groups = [
    [/^(?:visible storyboard grid|visible contact sheet|multi-panel collage(?: grid)?|simultaneous panels|split-screen(?: borders)?|picture-in-picture|white panel gutters|grid borders|corner panel numbers.*|panel labels|first-frame storyboard flash)$/, 'visible storyboard grid or contact sheet, split frames, gutters or panel labels, first-frame grid flash'],
    [/^(?:rushed fast-talking voiceover|slurred mumbled words|cut-off speech at end of video|swallowed clipped or incomplete syllables|mispronounced .*|unclear consonants .*)$/, 'rushed, mumbled, mispronounced or cut-off speech'],
    [/^(?:added filler words.*|omitted substituted.*|voiceover that contradicts.*|narrator voiceover|no voiceover covering the full duration)$/, 'narration, ad-libs, missing or altered dialogue'],
    [/^(?:unplanned character changes|identity swaps|unplanned costume changes)$/, 'identity swaps or unplanned costume changes'],
    [/^(?:unintended text overlays|unrequested editorial text overlays|floating character name labels|title cards)$/, 'unrequested text overlays or altered prop lettering'],
    [/^(?:flashback scenes|documentary interview format|first-person pov|vlog selfie framing|sitcom laugh track|melodramatic crying close-ups|dream reset)$/, 'unscripted changes to genre, viewpoint or chronology'],
    [/^(?:incorrect shadows|contradictory shadows)$/, 'incorrect shadows'],
    [/^loud 0dbfs clipping .*/, 'clipping or masked dialogue'],
  ];
  const clauses = dramaTextNegative('microdrama', negative).split(',').map(s => s.trim());
  const result = new Map();
  for (const clause of [...clauses, 'visible storyboard grid', 'identity swaps', 'extra limbs',
    'discontinuous objects', 'unmotivated camera jumps', 'wrong speaker lip movement',
    'narrator voiceover', 'unintended text overlays', 'clipping or masked dialogue']) {
    if (!clause || /^(?:no )?(?:talking|speech|dialogue|no dialogue|silent video|morphing product shape)$/i.test(clause)) continue;
    const key = clause.toLowerCase();
    const value = groups.find(([pattern]) => pattern.test(key))?.[1] || clause;
    for (const token of value.split(', ')) result.set(token.toLowerCase(), token);
  }
  return [...result.values()].join(', ');
}
