import type { ContentCategory } from '@/types';
import type { CategoryHighlightItem } from '@/stores/admin-store';
import { CatalogCarousel } from './CatalogCarousel';

interface Props {
  categories: ContentCategory[];
  highlights: Record<string, CategoryHighlightItem>;
  onStart: (id: string) => void;
}

export function LandingHeroDemo({categories, highlights, onStart}: Props) {
  return <CatalogCarousel kind="kategori" items={categories.map(category => ({
    id: category.id,
    name: category.name,
    description: category.description,
    image: category.thumbnailUrl || '/fixprom-icon-2026.png',
    badge: highlights[category.id]?.enabled ? highlights[category.id].badgeText : undefined,
    examples: category.subcategories.slice(0,3).map(topic=>topic.name),
    onStart: () => onStart(category.id),
  }))}/>;
}
