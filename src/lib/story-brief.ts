/**
 * Normalisasi brief cerita sebelum masuk ke idea/storyboard generator.
 *
 * Label UI seperti "Tema Pilihan:" bukan bagian dari cerita: jangan sampai
 * ikut menjadi judul, nama karakter, atau kalimat voiceover.
 */

const THEME_LABEL = /^\s*Tema Pilihan:\s*/i;
const STORY_DASH = /\s[—–]\s/;
const REVEAL = /\s+(?:ternyata|tapi|namun|tetapi)\s+/i;

/** Buang label "Tema Pilihan: ..." dan sisakan bagian ceritanya. */
export function stripThemeLabel(text = ''): string {
  const raw = String(text || '').trim();
  if (!THEME_LABEL.test(raw)) return raw;
  const rest = raw.replace(THEME_LABEL, '').trim();
  const dashIndex = rest.search(STORY_DASH);
  return dashIndex >= 0 ? rest.slice(dashIndex + 3).trim() : rest;
}

/** Pecah brief menjadi klausa cerita yang berurutan. */
export function splitStoryClauses(text = ''): string[] {
  return stripThemeLabel(text)
    .split(/[.!?]+\s+|\s*[—–]\s*|\s+(?:tapi|namun|tetapi|karena|lalu|kemudian|akhirnya)\s+/gi)
    .map((part) => part.trim().replace(/^[,;:.\s]+|[,;:.!?\s]+$/g, ''))
    .filter((part) => part.length >= 6);
}

/** Judul pendek dari kalimat cerita pertama, tanpa memotong di tengah kata. */
export function deriveIdeaTitle(text = '', maxLength = 72): string {
  const body = stripThemeLabel(text);
  const firstSentence = (body.split(/[.!?]/)[0] || body).trim();
  const clean = firstSentence.replace(/^["“”']|["“”']$/g, '').trim();
  if (!clean) return '';
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, Math.max(12, maxLength - 3));
  const lastSpace = cut.lastIndexOf(' ');
  const safeCut = lastSpace > maxLength / 2 ? cut.slice(0, lastSpace) : cut;
  return `${safeCut.trim()}...`;
}

/** Beat cerita ringkas dari klausa yang benar-benar ada di brief. */
export function deriveStoryBeats(text = ''): string[] {
  const setup = deriveConflict(text);
  const ending = deriveEnding(text);
  const middle = splitStoryClauses(text).filter(
    (clause) =>
      clause !== setup &&
      clause !== ending &&
      !clause.includes(setup) &&
      !clause.includes(ending)
  );
  const arc = [...new Set([setup, ...middle, ending].filter(Boolean))].slice(0, 5);
  if (arc.length === 0) return [];
  const labels = ['Setup', 'Pemicu', 'Eskalasi', 'Klimaks', 'Resolusi'];
  return arc
    .map(
      (clause, index) =>
        `Beat ${index + 1} (${labels[Math.min(index, labels.length - 1)]}): ${clause}`
    );
}

/** Konflik yang paling mungkin dari brief, tanpa mengarang fakta baru. */
export function deriveConflict(text = ''): string {
  const body = stripThemeLabel(text);
  const revealIndex = body.search(REVEAL);
  if (revealIndex > 0) return body.slice(0, revealIndex).trim();
  const clauses = splitStoryClauses(body);
  return (
    clauses.find((clause) =>
      /(tapi|namun|ternyata|salah|konflik|dituduh|bertengkar|kehilangan|gagal)/i.test(clause)
    ) ||
    clauses[0] ||
    ''
  );
}

/** Ending hanya diisi bila brief memang punya bagian penutup. */
export function deriveEnding(text = ''): string {
  const body = stripThemeLabel(text);
  const revealIndex = body.search(REVEAL);
  if (revealIndex > 0) {
    const tail = body.slice(revealIndex).trim();
    return tail.charAt(0).toUpperCase() + tail.slice(1);
  }
  const clauses = splitStoryClauses(body);
  return clauses.length > 1 ? clauses[clauses.length - 1] : '';
}
