export type NanoBananaInputSlot = {
  id: string;
  label: string;
  hint: string;
  required: boolean;
  accept: string[];
  maxFiles: number;
};

export type NanoBananaToolSource = {
  repository: string;
  sourceFile: string;
  sourceId: string;
  url: string;
  author: string;
  sourceDate: string | null;
  originalModel: string;
  historicalLikes: number | null;
  historicalViews: number | null;
  license: 'CC BY 4.0';
  modified: boolean;
};

export type NanoBananaTool = {
  id: string;
  defaultVariantId?: string;
  title: string;
  description: string;
  category: string;
  inputMode: 'image_required' | 'image_optional' | 'text_only';
  inputSlots: NanoBananaInputSlot[];
  output: {
    kind: 'single-image';
    format: 'png';
    aspectRatios: string[];
  };
  promptTemplate: string;
  primaryContentCategory: string;
  relatedContentCategories: string[];
  variants?: Array<{
    id: string;
    labelId: string;
    labelEn: string;
    promptTemplate: string;
    source: NanoBananaToolSource;
  }>;
  sources?: NanoBananaToolSource[];
  source: NanoBananaToolSource;
};

export const NANO_BANANA_LICENSE: {
  name: string;
  url: string;
  attribution: string;
  changes: string;
};

export const NANO_BANANA_CATEGORIES: string[];
export const NANO_BANANA_TOOLS: NanoBananaTool[];
export const NANO_BANANA_CATALOG_STATS: {
  total: number;
  imageRequired: number;
  textOnly: number;
  categoryCounts: Record<string, number>;
};


export const AI_IMAGE_TOOLS_FLAGSHIP_COUNT: number;
export const AI_IMAGE_TOOLS_TOTAL: number;
