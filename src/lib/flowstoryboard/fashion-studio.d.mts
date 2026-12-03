import type { GalleryModelEntry } from './product-ad-models.mjs';
import type { LlmConfig } from './llm-config.mjs';

export const FASHION_3QV_CREDIT_COSTS: {
  medium: number;
  high: number;
};

export const STUDIO_3QV_PRODUCT_CATEGORIES: Array<{
  id: string;
  label: string;
  badge: string;
}>;

export function parseImageDataUrlToBlob(dataUrl: string): {
  blob: Blob;
  mimeType: string;
  ext: string;
} | null;

export function buildFashion3QuarterViewPrompt(options?: {
  faceMode?: 'custom' | 'gallery';
  galleryModelId?: string;
  outfitNotes?: string;
  productCategory?: string;
  productName?: string;
  hasFaceImage?: boolean;
  models?: GalleryModelEntry[];
}): string;

export function generateFashion3QuarterViewImage(options?: {
  faceImage?: string;
  outfitImage?: string;
  faceMode?: 'custom' | 'gallery';
  galleryModelId?: string;
  outfitNotes?: string;
  productCategory?: string;
  productName?: string;
  quality?: 'medium' | 'high';
  visionTemperature?: number;
  llmConfig?: Partial<LlmConfig>;
  inputFidelity?: 'high' | 'low' | '';
  models?: GalleryModelEntry[];
  apiKey?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<{
  ok: boolean;
  status?: number;
  reason?: string;
  error?: string;
  imageDataUrl?: string;
  promptUsed?: string;
  quality?: 'medium' | 'high';
  size?: string;
  creditsCost?: number;
}>;
