import {
  VISUAL_STYLES_REGISTRY,
  findVisualStyleEntry,
} from '@/lib/flowstoryboard/visual-styles-registry.mjs';

export interface VisualStyleItem {
  id: string;
  name: string;
  category: 'Cinematic' | 'Animation' | 'Artistic' | 'Commercial' | 'Stylized';
  description: string;
  promptKeywords: string;
  sampleImageUrl: string;
  negativePrompt?: string;
}

export const VISUAL_STYLES: VisualStyleItem[] = VISUAL_STYLES_REGISTRY.map((entry) => ({
  id: entry.id,
  name: entry.name,
  category: entry.category,
  description: entry.description,
  promptKeywords: entry.promptKeywords,
  sampleImageUrl: entry.sampleImageUrl,
  negativePrompt: entry.negativePrompt,
}));

export function getVisualStyleById(id: string): VisualStyleItem {
  const entry = findVisualStyleEntry(id);
  return (
    VISUAL_STYLES.find((v) => v.id === entry.id) ||
    VISUAL_STYLES[0]
  );
}

export function getStyleNegativePrompt(styleId: string): string {
  const entry = findVisualStyleEntry(styleId);
  return (
    entry?.negativePrompt ||
    'style drift, inconsistent rendering, low quality, blurry panels, deformed anatomy'
  );
}
