import { NANO_BANANA_TOOLS } from '@/data/nano-banana-tools.mjs';
import { getAiImageToolDisplay, getAiImageToolPreview } from '@/data/ai-image-tools-meta';

export interface PublicAiImageTool {
  id: string;
  kind: 'nano_banana' | 'flagship';
  title: string;
  description: string;
  badge: string;
  previewUrl: string;
  fallbackUrl: string;
  visualCategory: string;
  contentCategoryIds: string[];
  /** Destination on the public tools page. Studio tabs use `?tab=`; catalog tools use `?tool=`. */
  toolsQuery: string;
}

type RawNanoTool = {
  id: string;
  title: string;
  description: string;
  category: string;
  primaryContentCategory?: string;
  relatedContentCategories?: string[];
  inputMode?: string;
  inputSlots?: Array<{ id: string }>;
};

const FLAGSHIP_TOOLS: PublicAiImageTool[] = [
  {
    id: 'outfit-3-quarter-view',
    kind: 'flagship',
    title: 'Outfit 3 Quarter View Studio',
    description: 'Gabungkan foto wajah model atau 9 AI Gallery dengan foto outfit menjadi satu lembar katalog 3 sudut siap masuk Storyboard.',
    badge: 'Fashion 3-Sudut',
    previewUrl: '/previews/fashion-3qv/outfit-3-quarter-view.jpg',
    fallbackUrl: '/previews/ai-image-tools/photography.jpg',
    visualCategory: 'Photography',
    contentCategoryIds: ['product-story', 'affiliate-marketing'],
    toolsQuery: '?tab=fashion_3qv',
  },
  {
    id: 'product-packshot-studio-v3',
    kind: 'flagship',
    title: 'Product Packshot Studio v3',
    description: 'Studio foto produk komersial dengan 6 preset studio, 10 profil material, dan inspeksi otomatis Vision QA.',
    badge: 'Packshot + Vision QA',
    previewUrl: '/previews/packshot/luxury_dark.jpg',
    fallbackUrl: '/previews/ai-image-tools/product-brand.jpg',
    visualCategory: 'Product & Brand',
    contentCategoryIds: ['product-story', 'affiliate-marketing'],
    toolsQuery: '?tab=packshot_studio',
  },
  {
    id: 'character-turnaround-studio-v3',
    kind: 'flagship',
    title: 'Character Turnaround Studio v3',
    description: 'Hasilkan satu lembar karakter utuh dengan 5 sudut badan, ekspresi wajah, dan detail tangan dari satu foto referensi.',
    badge: 'Karakter 5-Sudut',
    previewUrl: '/previews/character-turnaround/character-turnaround-v3.jpg',
    fallbackUrl: '/previews/ai-image-tools/illustration-3d.jpg',
    visualCategory: 'Illustration & 3D',
    contentCategoryIds: ['microdrama', 'relatable-animated', 'ai-transformation', 'kids-animation', 'fantasy-mythology', 'mystery-horror'],
    toolsQuery: '?tab=character_turnaround',
  },
];

const NANO_PUBLIC_TOOLS: PublicAiImageTool[] = (NANO_BANANA_TOOLS as RawNanoTool[]).map((raw) => {
  const display = getAiImageToolDisplay(raw as never, 'id');
  const preview = getAiImageToolPreview(raw.id, raw.category);
  const contentCategoryIds = Array.from(new Set([
    raw.primaryContentCategory || '',
    ...(raw.relatedContentCategories || []),
  ].filter(Boolean)));
  return {
    id: raw.id,
    kind: 'nano_banana',
    title: display.title,
    description: display.description,
    badge: display.functionBadge || display.inputBadge?.label || 'AI Image Tool',
    previewUrl: preview.url,
    fallbackUrl: preview.fallbackUrl,
    visualCategory: raw.category,
    contentCategoryIds,
    toolsQuery: `?tool=${encodeURIComponent(raw.id)}&allCategories=1`,
  };
});

/** Static public catalog: 73 nano tools + 3 flagship studios that are actually rendered on /tools. */
const PUBLIC_TOOLS_ID: PublicAiImageTool[] = [...NANO_PUBLIC_TOOLS, ...FLAGSHIP_TOOLS];

export const PUBLIC_AI_IMAGE_TOOL_IDS: string[] = PUBLIC_TOOLS_ID.map((tool) => tool.id);

export function getLocalizedPublicAiImageTools(lang: 'id' | 'en'): PublicAiImageTool[] {
  if (lang !== 'en') return PUBLIC_TOOLS_ID;
  const flagshipEnglish: Record<string, { title: string; description: string }> = {
    'outfit-3-quarter-view': {
      title: 'Outfit 3 Quarter View Studio',
      description: 'Combine a model face or AI Gallery photo with a garment photo into one 3-angle catalog sheet ready for Storyboard.',
    },
    'product-packshot-studio-v3': {
      title: 'Product Packshot Studio v3',
      description: 'Commercial product photo studio with 6 studio presets, 10 material profiles, and automated Vision QA.',
    },
    'character-turnaround-studio-v3': {
      title: 'Character Turnaround Studio v3',
      description: 'Generate one complete character sheet with 5 full-body views, facial expressions, and hand details from one reference photo.',
    },
  };
  const englishNano = new Map<string, { title: string; description: string; badge: string }>();
  for (const raw of NANO_BANANA_TOOLS as RawNanoTool[]) {
    const display = getAiImageToolDisplay(raw as never, 'en');
    englishNano.set(raw.id, { title: display.title, description: display.description, badge: display.functionBadge || 'AI Image Tool' });
  }
  return PUBLIC_TOOLS_ID.map((tool) => {
    if (tool.kind === 'flagship') return { ...tool, ...(flagshipEnglish[tool.id] || {}) };
    const en = englishNano.get(tool.id);
    return en ? { ...tool, ...en } : tool;
  });
}

/** Returns active public tools only. `null` means visibility is not verified yet (fail closed). */
export function getActivePublicAiImageTools(lang: 'id' | 'en', hiddenToolIds: ReadonlySet<string> | null): PublicAiImageTool[] {
  if (hiddenToolIds === null) return [];
  return getLocalizedPublicAiImageTools(lang).filter((tool) => !hiddenToolIds.has(tool.id));
}

export function getVisiblePublicAiImageToolCount(hiddenToolIds: ReadonlySet<string> | null): number | null {
  if (hiddenToolIds === null) return null;
  return PUBLIC_AI_IMAGE_TOOL_IDS.reduce((count, id) => count + (hiddenToolIds.has(id) ? 0 : 1), 0);
}

/** Every tool mapped to a content category, including related-category mappings. */
export function getPublicToolsForCategory(tools: PublicAiImageTool[], categoryId: string): PublicAiImageTool[] {
  return tools.filter((tool) => tool.contentCategoryIds.includes(categoryId));
}
