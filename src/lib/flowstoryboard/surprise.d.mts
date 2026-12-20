export function drawCard<T extends { id: string }>(
  cards: T[],
  current: string,
  seen?: string[],
): { card: T; seen: string[] } | null;
