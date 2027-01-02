import { extname } from 'node:path';
import { AI_IMAGE_PREVIEW_OVERRIDES } from './ai-image-preview-overrides.mjs';

const ALIASES = {
  'product-9-panel-campaign-storyboard': '9-panel-product-campaign-generator.jpg',
  'product-flat-lay-studio': 'ai-product-flat-lay-generator.jpg',
  'brand-logo-sculpture-studio': 'brand-logo-ice-sculpture.jpg',
  'food-commercial-hero-studio': 'cinematic-food-advertising.jpg',
  'fashion-editorial-poster': 'personal-high-fashion-poster.jpg',
};
const SOURCE_IDS = new Set(Object.values(ALIASES).map((file) => file.slice(0, -extname(file).length)));

export function buildAiImagePreviewMap(files) {
  const map = {};
  for (const file of [...files].sort()) {
    const ext = extname(file).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) continue;
    const id = file.slice(0, -ext.length).trim().replace(/^(?:#\d+|0\d|\d{2,})[-_.\s]+/, '').toLowerCase();
    if (id && !SOURCE_IDS.has(id)) map[id] = `/previews/ai-image-tools/tools/${file}`;
  }
  for (const [id, file] of Object.entries(ALIASES)) {
    if (files.includes(file)) map[id] = `/previews/ai-image-tools/tools/${file}`;
  }
  return Object.assign(map, AI_IMAGE_PREVIEW_OVERRIDES);
}
