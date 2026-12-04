import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { NANO_BANANA_TOOLS } from '@/data/nano-banana-tools.mjs';
import {
  getCategoryToolRecommendations,
  LANDING_SHOWCASE_ITEMS,
} from '@/lib/category-tool-recommendations';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';

describe('31-Category AI Visual Tools Integration & Landing Showcase', () => {
  it('maps every single one of the 31 categories to valid, existing AI Image Tools', () => {
    expect(CONTENT_CATEGORIES).toHaveLength(31);
    const validToolIds = new Set(
      (NANO_BANANA_TOOLS as Array<{ id: string }>).map((tool) => tool.id)
    );

    for (const cat of CONTENT_CATEGORIES) {
      const bundle = getCategoryToolRecommendations(cat.id, 'id');
      expect(bundle.categoryId).toBe(cat.id);
      expect(bundle.tools.length).toBeGreaterThanOrEqual(3);

      for (const tool of bundle.tools) {
        expect(tool.toolId).toBeTruthy();
        expect(validToolIds.has(tool.toolId!)).toBe(true);
        expect(tool.previewUrl.startsWith('/previews/')).toBe(true);
        expect(tool.reason.length).toBeGreaterThan(10);
      }

      if (cat.id === 'product-story' || cat.id === 'affiliate-marketing') {
        expect(bundle.isCommercial).toBe(true);
        expect(bundle.fashionPrimary?.studioTab).toBe('fashion_3qv');
        expect(bundle.fashionPrimary?.isFashion3qv).toBe(true);
        expect(bundle.fashionPrimary?.targetSlot).toBe('product');
        expect(bundle.nonFashionPrimary?.studioTab).toBe('packshot_studio');
        expect(bundle.nonFashionPrimary?.isFashion3qv).toBe(false);
        expect(bundle.nonFashionPrimary?.targetSlot).toBe('product');
      } else {
        expect(bundle.isCommercial).toBe(false);
        expect(bundle.fashionPrimary).toBeUndefined();
        expect(bundle.nonFashionPrimary).toBeUndefined();
      }
    }
  });

  it('verifies all Landing Page visual showcase items point to real preview images on disk', () => {
    expect(LANDING_SHOWCASE_ITEMS.length).toBeGreaterThanOrEqual(12);
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const item of LANDING_SHOWCASE_ITEMS) {
      const diskPath = path.join(publicDir, item.imageUrl.replace(/^\//, ''));
      expect(fs.existsSync(diskPath)).toBe(true);
    }
  });

  it('transfers generated assets cleanly via useStudioBridgeStore and consumes once', () => {
    const store = useStudioBridgeStore.getState();
    store.startToolFromStudio({
      source: 'studio',
      categoryId: 'product-story',
      categoryName: 'Cerita Iklan Produk',
      targetSlot: 'product',
      productBrandName: 'Gamis Satin Cream',
      isFashion3qv: true,
    });

    expect(useStudioBridgeStore.getState().returnContext?.categoryId).toBe('product-story');

    store.completeToolToStudio({
      dataUrl: 'data:image/png;base64,ZmFrZQ==',
      fileName: 'outfit-3qv.png',
      categoryId: 'product-story',
      targetSlot: 'product',
      toolTitle: 'Outfit 3 Quarter View',
      isFashion3qv: true,
    });

    expect(useStudioBridgeStore.getState().returnContext).toBeNull();
    const consumed = useStudioBridgeStore.getState().consumeTransferredAsset();
    expect(consumed?.categoryId).toBe('product-story');
    expect(consumed?.isFashion3qv).toBe(true);
    expect(useStudioBridgeStore.getState().consumeTransferredAsset()).toBeNull();
  });
});
