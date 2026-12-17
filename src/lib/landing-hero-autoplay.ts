import { getPublicToolsForCategory, type PublicAiImageTool } from '@/lib/ai-image-tools-public';

export const HERO_AUTOPLAY_MS = 4000;
export const HERO_TOOL_STEPS_PER_CATEGORY = 3;

export interface LandingHeroAutoState {
  categoryId: string | null;
  step: number;
}

export interface LandingHeroAutoCategory {
  id: string;
}

/**
 * Pure autoplay transition used by the hero interval. Every call advances one tool step.
 * After three steps in one category it moves to the next category that has active tools,
 * following the Admin-managed category order and wrapping at the end.
 */
export function advanceLandingHeroAutoplay(
  previous: LandingHeroAutoState,
  categories: LandingHeroAutoCategory[],
  tools: PublicAiImageTool[]
): LandingHeroAutoState {
  const current = categories.find((category) => category.id === previous.categoryId) || categories[0];
  const playable = categories.filter((category) => getPublicToolsForCategory(tools, category.id).length > 0);
  if (!current || playable.length === 0) return previous;
  const currentPlayable = playable.find((category) => category.id === current.id);
  if (!currentPlayable) {
    const currentIndex = categories.findIndex((category) => category.id === current.id);
    const next = playable.find((category) => categories.findIndex((item) => item.id === category.id) > currentIndex) || playable[0];
    return { categoryId: next.id, step: 0 };
  }
  const nextStep = previous.step + 1;
  if (nextStep >= HERO_TOOL_STEPS_PER_CATEGORY) {
    const currentIndex = playable.findIndex((category) => category.id === currentPlayable.id);
    const next = playable[(currentIndex + 1) % playable.length];
    return { categoryId: next.id, step: 0 };
  }
  return { categoryId: currentPlayable.id, step: nextStep };
}
