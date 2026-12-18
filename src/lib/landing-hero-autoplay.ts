export const SLIDE_INTERVAL_MS = 4000;

export function slideIndex(index: number, length: number) {
  return length ? ((index % length) + length) % length : 0;
}

export function orderGallery<T extends { id: string; contentCategoryIds: string[] }>(
  tools: T[], categories: { id: string }[]
) {
  const unique = new Map<string, T>();
  for (const category of categories) {
    for (const tool of tools) {
      if (tool.contentCategoryIds.includes(category.id) && !unique.has(tool.id))
        unique.set(tool.id, tool);
    }
  }
  return Array.from(unique.values());
}
