import type { GalleryModelEntry } from './product-ad-models.mjs';

export const FASHION_3QV_CREDIT_COSTS: {
  medium: number;
  high: number;
};

export function parseImageDataUrlToBlob(dataUrl: string): {
  blob: Blob;
  mimeType: string;
  ext: string;
} | null;

export function buildFashion3QuarterViewPrompt(options?: {
  faceMode?: 'custom' | 'gallery';
  galleryModelId?: string;
  outfitNotes?: string;
  hasFaceImage?: boolean;
  models?: GalleryModelEntry[];
}): string;

export function generateFashion3QuarterViewImage(options?: {
  faceImage?: string;
  outfitImage?: string;
  faceMode?: 'custom' | 'gallery';
  galleryModelId?: string;
  outfitNotes?: string;
  quality?: 'medium' | 'high';
  visionTemperature?: number;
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
