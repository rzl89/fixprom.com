import type { GalleryModelEntry } from './product-ad-models.mjs';
import type { LlmConfig } from './llm-config.mjs';

export const FASHION_3QV_CREDIT_COSTS: {
  medium: number;
  high: number;
};

export const STUDIO_3QV_CREDIT_COST: number;

export const STUDIO_3QV_PRODUCT_CATEGORIES: Array<{
  id: string;
  label: string;
  badge: string;
}>;

export const STUDIO_3QV_BACKGROUND_OPTIONS: Array<{
  id: string;
  label: string;
  hint: string;
  promptDirective: string;
}>;

export const STUDIO_3QV_POSE_STYLES: Array<{
  id: string;
  label: string;
  hint: string;
  promptDirective: string;
}>;

export type Studio3qvAspectRatioId = 'wide' | '16:9' | '9:16';

export const STUDIO_3QV_ASPECT_RATIOS: Array<{
  id: Studio3qvAspectRatioId;
  label: string;
  size: '1536x1024' | '1536x864' | '864x1536';
  orientation: 'horizontal' | 'vertical';
  badge: string;
  description: string;
}>;

export function resolveStudio3qvAspectRatio(aspectRatio?: string): {
  id: Studio3qvAspectRatioId;
  label: string;
  size: '1536x1024' | '1536x864' | '864x1536';
  orientation: 'horizontal' | 'vertical';
  badge: string;
  description: string;
};

export function resolveStudio3qvSize(aspectRatio?: string): '1536x1024' | '1536x864' | '864x1536';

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
  backgroundId?: string;
  poseStyleId?: string;
  aspectRatio?: Studio3qvAspectRatioId | string;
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
  backgroundId?: string;
  poseStyleId?: string;
  aspectRatio?: Studio3qvAspectRatioId | string;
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
  aspectRatio?: Studio3qvAspectRatioId;
  creditsCost?: number;
}>;
