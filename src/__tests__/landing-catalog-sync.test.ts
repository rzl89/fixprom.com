import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { CONTENT_CATEGORIES } from '@/context-engine';
import {
  PUBLIC_AI_IMAGE_TOOL_IDS,
  getActivePublicAiImageTools,
  getLocalizedPublicAiImageTools,
  getPublicToolsForCategory,
  getVisiblePublicAiImageToolCount,
} from '@/lib/ai-image-tools-public';
import { SLIDE_INTERVAL_MS, orderGallery, slideIndex } from '@/lib/landing-hero-autoplay';
const read = (relativePath: string) => fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf-8').replace(/\r\n/g, '\n');

describe('Public AI Image Tools catalog is the single source of truth for counts', () => {
  it('contains exactly the 73 nano tools plus 3 flagship studios rendered by /tools', () => {
    const tools = getLocalizedPublicAiImageTools('id');
    expect(tools).toHaveLength(76);
    expect(PUBLIC_AI_IMAGE_TOOL_IDS).toHaveLength(76);
    expect(new Set(PUBLIC_AI_IMAGE_TOOL_IDS).size).toBe(76);
    expect(tools.filter((tool) => tool.kind === 'nano_banana')).toHaveLength(73);
    expect(tools.filter((tool) => tool.kind === 'flagship').map((tool) => tool.id)).toEqual([
      'outfit-3-quarter-view',
      'product-packshot-studio-v3',
      'character-turnaround-studio-v3',
    ]);
    expect(PUBLIC_AI_IMAGE_TOOL_IDS).not.toContain('product-ad-storyboard');
  });

  it('counts active public tools dynamically and ignores hidden IDs that are not rendered on the public web', () => {
    expect(getVisiblePublicAiImageToolCount(null)).toBeNull();
    expect(getVisiblePublicAiImageToolCount(new Set())).toBe(76);
    expect(getVisiblePublicAiImageToolCount(new Set(['cinematic-selfie-identity-lock']))).toBe(75);
    expect(getVisiblePublicAiImageToolCount(new Set(['cinematic-selfie-identity-lock', 'character-turnaround-studio-v3']))).toBe(74);
    expect(getVisiblePublicAiImageToolCount(new Set(['product-ad-storyboard']))).toBe(76);
  });

  it('withholds every tool until visibility is verified, then removes only hidden active tools', () => {
    const verified = getActivePublicAiImageTools('id', new Set());
    expect(verified).toHaveLength(76);
    expect(getActivePublicAiImageTools('id', null)).toEqual([]);
    const afterDelete = getActivePublicAiImageTools('id', new Set(['cinematic-selfie-identity-lock', 'outfit-3-quarter-view']));
    expect(afterDelete).toHaveLength(74);
    expect(afterDelete.some((tool) => tool.id === 'cinematic-selfie-identity-lock')).toBe(false);
    expect(afterDelete.some((tool) => tool.id === 'outfit-3-quarter-view')).toBe(false);
  });
});

describe('Independent public carousels', () => {
  it('advances one card per four seconds in either direction and wraps', () => {
    expect(SLIDE_INTERVAL_MS).toBe(4000);
    expect(slideIndex(-1, 29)).toBe(28);
    expect(slideIndex(21, 21)).toBe(0);
    expect(slideIndex(1, 0)).toBe(0);
    expect(slideIndex(1, 1)).toBe(0);
  });
  it('keeps admin category priority and shows each mapped tool exactly once', () => {
    const first = {id:'a',contentCategoryIds:['food']};
    const shared = {id:'b',contentCategoryIds:['food','drama']};
    const hidden = {id:'c',contentCategoryIds:['hidden']};
    expect(orderGallery([first,shared,shared,hidden],[{id:'drama'},{id:'food'}])).toEqual([shared,first]);
    expect(orderGallery([first,shared,hidden],[])).toEqual([]);
  });
  it('cycles through all active items once per loop including narrow catalogs', () => {
    for (const n of [1,2,4,5,21,29]) {
      const seen = Array.from({length:n},(_,i)=>slideIndex(i+3,n));
      expect(new Set(seen).size).toBe(n);
      expect(slideIndex(n+3,n)).toBe(seen[0]);
    }
  });
});

describe('Landing categories and tools are mapped consistently', () => {
  it('maps every official category to relevant active tools and every public tool to valid categories', () => {
    const tools = getActivePublicAiImageTools('id', new Set());
    const validCategoryIds = new Set(CONTENT_CATEGORIES.map((category) => category.id));
    for (const tool of tools) {
      expect(tool.contentCategoryIds.length, tool.id).toBeGreaterThan(0);
      for (const categoryId of tool.contentCategoryIds) {
        expect(validCategoryIds.has(categoryId), `${tool.id} -> ${categoryId}`).toBe(true);
      }
    }
    for (const category of CONTENT_CATEGORIES) {
      const mapped = getPublicToolsForCategory(tools, category.id);
      expect(mapped.length, category.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('uses primary and related content categories for nano tools and curated categories for flagship studios', () => {
    const tools = getActivePublicAiImageTools('id', new Set());
    const byId = new Map(tools.map((tool) => [tool.id, tool]));
    expect(byId.get('cinematic-selfie-identity-lock')?.contentCategoryIds).toEqual(
      expect.arrayContaining(['time-travel', 'microdrama', 'relatable-animated'])
    );
    expect(byId.get('outfit-3-quarter-view')?.contentCategoryIds).toEqual(['product-story', 'affiliate-marketing']);
    expect(byId.get('product-packshot-studio-v3')?.contentCategoryIds).toEqual(['product-story', 'affiliate-marketing']);
    expect(getPublicToolsForCategory(tools, 'product-story').some((tool) => tool.id === 'product-packshot-studio-v3')).toBe(true);
    expect(getPublicToolsForCategory(tools, 'stickman').length).toBeGreaterThan(0);
    expect(byId.get('cinematic-selfie-identity-lock')?.toolsQuery).toContain('?tool=cinematic-selfie-identity-lock');
  });

  it('derives landing and pricing counts from live visibility instead of hardcoded 77 or 24', () => {
    const landing = read('src/pages/landing-page.tsx');
    const pricing = read('src/pages/pricing-page.tsx');
    const sidebar = read('src/components/layout/sidebar.tsx');
    const catalog = read('src/pages/public-categories-catalog-page.tsx');
    for (const source of [landing, pricing]) {
      expect(source).not.toMatch(/\b77\b/);
      expect(source).not.toContain('Product Advertising Storyboard, Outfit');
    }
    expect(landing).toContain('useAiImageToolsVisibility()');
    expect(landing).toContain('displayAiToolCount');
    expect(landing).toContain('activeCategoryCount');
    expect(landing).not.toContain('Cerita & Hiburan (6)');
    expect(landing).not.toContain('Sosial & Komersial (7)');
    expect(landing).not.toContain('Edukasi, Sains & How-To (12)');
    expect(landing).toContain('<LandingHeroDemo');
    expect(landing).toContain('<LandingToolDirectory');
    expect(landing).toContain('orderGallery(activePublicTools, orderedAvailableCategories)');
    expect(landing).not.toContain('QuarksMotionCanvas');
    expect(landing).not.toContain('LANDING_SHOWCASE_ITEMS');
    expect(pricing).toContain('useAiImageToolsVisibility()');
    expect(pricing).toContain('displayAiToolCount');
    expect(sidebar).toContain('useAiImageToolsVisibility()');
    expect(sidebar).not.toContain('AI_IMAGE_TOOLS_TOTAL');
    expect(sidebar).toContain('visibleToolBadge');
    expect(catalog).not.toContain("'24 Viral TikTok");
    expect(catalog).not.toContain('26 Cinematic');
    expect(catalog).toContain('${categories.length}');
  });

  it('uses independent carousels with details instead of the old matching UI', () => {
    const ideas = read('src/components/landing/LandingHeroDemo.tsx');
    const tools = read('src/components/landing/LandingToolDirectory.tsx');
    const gallery = read('src/components/landing/CatalogCarousel.tsx');
    expect(ideas).toContain('kind="kategori"');
    expect(ideas).not.toContain('<select');
    expect(tools).toContain('kind="galeri-visual"');
    expect(tools).not.toContain('<details');
    expect(gallery).toContain('prefers-reduced-motion: reduce');
    expect(gallery).toContain('onTouchEnd');
    expect(gallery).toContain('node.showModal()');
    expect(gallery).toContain('data-autoplay-toggle');
  });
});
