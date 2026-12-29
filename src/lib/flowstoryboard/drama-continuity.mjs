// Earlier episodes stored the entire cast after the first character's wardrobe marker.
export function individualAnchor(character) {
  return String(character?.englishAnchor || '')
    .split(/\s*Canonical wardrobe locked across all (?:Microdrama )?shots:|\s+AND\s+\[IMAGE_COSTAR/i)[0]
    .trim();
}

export function dramaIdentity(character, index = 0) {
  const name = character.name || character.id || '#' + (index + 1);
  const anchors = (Array.isArray(character.consistencyAnchors) ? character.consistencyAnchors : [])
    .filter(a => !/^WARDROBE LOCK:|^Identitas visual konsisten antar panel$/i.test(a));
  const details = [character.age != null && 'age ' + character.age,
    character.appearance, character.clothing, ...anchors, character.voiceStyle && 'Voice — ' + character.voiceStyle];
  const anchor = individualAnchor(character);
  if (anchor && anchor !== name && !details.includes(anchor)) details.unshift(anchor);
  return name + ' — ' + ([...new Set(details.filter(Boolean))].join(' | ') || 'Match the storyboard reference.');
}

export function dramaLock(characters, fallback = '') {
  if (!characters?.length) return fallback || 'Match each character to the storyboard.';
  return characters.map((character, index) => {
    const description = dramaIdentity(character, index);
    const marker = index === 0 ? 'IMAGE_A' : index === 1 ? 'IMAGE_COSTAR' : '';
    const ref = marker && fallback?.match(new RegExp('\\[' + marker + '[^\\]]*\\]'))?.[0];
    return ref && !description.includes(marker) ? ref + ' ' + description : description;
  }).join('\n');
}

// Literal prop lettering belongs to the script, even when the visual translation differs.
export function visualAction(beat) {
  const source = typeof beat.action === 'string' ? beat.action : '';
  const translated = beat.englishAction || '';
  const literals = source.match(/["“«「][^"”»」]+["”»」]|(?<![\p{L}\p{N}])\p{Lu}{2,}(?:[ -]+(?:\p{Lu}+|\d+))*(?![\p{L}\p{N}])/gu) || [];
  if (literals.some(s => !translated.includes(s))) return source;
  return translated || source;
}

export function shotDirection(beat, multi) {
  return [...new Set([
    multi && beat.camera, beat.directionEn, beat.insert, beat.reaction, beat.vfx,
    beat.state && 'Continuity — ' + beat.state,
    beat.pauseSeconds > 0 && 'Pause ' + beat.pauseSeconds + 's.',
    multi && beat.transition,
  ].filter(Boolean))].join(' ');
}

export function spokenWords(value) {
  const line = String(value || '').trim();
  return /[\p{Script=Han}\p{Script=Thai}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(line) && typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter(undefined, { granularity:'word' }).segment(line)].filter(s => s.isWordLike).length
    : line.split(/\s+/).filter(Boolean).length;
}

export function shotCost(turn) {
  const words = spokenWords(turn.line);
  const slow = /bisik|lelah|ragu|sedih|pelan|whisper|slow/i.test(turn.delivery);
  return words / (slow ? 1.9 : 2.5) + 0.2 + (turn.gesture ? .25 : 0) + (/\.{2,}|…/.test(turn.line) ? .4 : 0);
}
