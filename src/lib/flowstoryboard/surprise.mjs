// Keep an independent draw bag per filter. Never start a new round with the previous card.
export function drawCard(cards, current, seen = [], random = Math.random) {
  if (!cards.length) return null;
  const used = new Set([...seen, current].filter(Boolean));
  let pool = cards.filter((c) => !used.has(c.id));
  if (!pool.length) {
    used.clear();
    pool = cards.filter((c) => c.id !== current);
  }
  const card = pool.length ? pool[Math.floor(random() * pool.length)] : cards[0];
  used.add(card.id);
  return { card, seen: [...used] };
}
