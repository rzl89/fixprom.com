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
import {
  HERO_AUTOPLAY_MS,
  HERO_TOOL_STEPS_PER_CATEGORY,
  advanceLandingHeroAutoplay,
  type LandingHeroAutoState,
} from '@/lib/landing-hero-autoplay';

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

describe('Landing hero autoplay cadence', () => {
  const tools = getActivePublicAiImageTools('id', new Set());
  const categories = CONTENT_CATEGORIES.slice(0, 3).map((category) => ({ id: category.id, name: category.name }));

  it('uses a 4 second slide interval and three tool steps per category before rotating category', () => {
    expect(HERO_AUTOPLAY_MS).toBe(4000);
    expect(HERO_TOOL_STEPS_PER_CATEGORY).toBe(3);
    const firstCategoryId = categories[0].id;
    const secondCategoryId = categories[1].id;
    const tick1 = advanceLandingHeroAutoplay({ categoryId: null, step: 0 }, categories, tools);
    expect(tick1).toEqual({ categoryId: firstCategoryId, step: 1 });
    const tick2 = advanceLandingHeroAutoplay(tick1, categories, tools);
    expect(tick2).toEqual({ categoryId: firstCategoryId, step: 2 });
    const tick3 = advanceLandingHeroAutoplay(tick2, categories, tools);
    expect(tick3).toEqual({ categoryId: secondCategoryId, step: 0 });
    const tick4 = advanceLandingHeroAutoplay(tick3, categories, tools);
    expect(tick4).toEqual({ categoryId: secondCategoryId, step: 1 });
  });

  it('wraps to the first playable category and skips categories with no active tools', () => {
    const playable = categories.slice(0, 2);
    let state: LandingHeroAutoState = { categoryId: null, step: 0 };
    for (let index = 0; index < HERO_TOOL_STEPS_PER_CATEGORY * 2; index += 1) {
      state = advanceLandingHeroAutoplay(state, playable, tools);
    }
    expect(state).toEqual({ categoryId: playable[0].id, step: 0 });
    const onlyProductTools = tools.filter((tool) => tool.id === 'product-packshot-studio-v3');
    const skipped = advanceLandingHeroAutoplay(
      { categoryId: null, step: 0 },
      [categories[0], { id: 'product-story', name: 'Product Story' }],
      onlyProductTools
    );
    expect(skipped).toEqual({ categoryId: 'product-story', step: 0 });
  });

  it('ships slide transition, indicators, arrows, swipe handling, pause/play, reduced motion, and stop-on-touch controls', () => {
    const hero = read('src/components/landing/LandingHeroDemo.tsx');
    expect(read('src/lib/landing-hero-autoplay.ts')).toContain('HERO_AUTOPLAY_MS = 4000');
    expect(hero).toContain('HERO_AUTOPLAY_MS');
    expect(hero).toContain('window.setInterval');
    expect(hero).toContain('transition-transform duration-700');
    expect(hero).toContain("style={{ transform: `translateX(-${activeOffset * (100 / visibleCount)}%)` }}");
    expect(hero).toContain('data-autoplay-toggle');
    expect(hero).toContain('aria-label={lang === \'en\' ? \'Previous tool\' : \'Tool sebelumnya\'}');
    expect(hero).toContain('onPointerDown={handlePointerDown}');
    expect(hero).toContain('onPointerUp={finishSwipe}');
    expect(hero).toContain('SWIPE_THRESHOLD_PX = 36');
    expect(hero).toContain('const stopAutoplay = () => setIsPlaying(false)');
    expect(hero).toContain('prefers-reduced-motion: reduce');
    expect(hero).toContain('const visibleCount = isDesktop ? 3 : 1');
    expect(hero).toContain('data-hero-carousel');
    expect(hero).toContain('role="tablist"');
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
    expect(landing).toContain('categoryTabCounts.storytelling');
    expect(landing).toContain('categoryTabCounts.visual');
    expect(landing).toContain('categoryTabCounts.social');
    expect(landing).toContain('categoryTabCounts.knowledge');
    expect(landing).not.toContain('Cerita & Hiburan (6)');
    expect(landing).not.toContain('Sosial & Komersial (7)');
    expect(landing).not.toContain('Edukasi, Sains & How-To (12)');
    expect(landing).toContain('<LandingHeroDemo');
    expect(landing).toContain('<LandingToolDirectory');
    expect(landing).toContain('getPublicToolsForCategory(activePublicTools, cat.id)');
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

  it('landing hero is an interactive matcher using real previews and both landings follow admin order', () => {
    const hero = read('src/components/landing/LandingHeroDemo.tsx');
    const directory = read('src/components/landing/LandingToolDirectory.tsx');
    const landing = read('src/pages/landing-page.tsx');
    expect(hero).toContain('getPublicToolsForCategory(tools, activeCategory.id)');
    expect(hero).toContain('onShowAll(activeCategory.id)');
    expect(hero).toContain("tool.previewUrl");
    expect(hero).toContain("onRetryVisibility");
    expect(directory).toContain('getPublicToolsForCategory(tools, category.id)');
    expect(directory).toContain('data-tool-id={tool.id}');
    expect(directory).toContain('data-directory-category={category.id}');
    expect(directory).toContain('aria-expanded={isOpen}');
    expect(landing).toContain('categories={orderedAvailableCategories}');
    expect(landing).toContain('const showDirectoryCategory = (categoryId: string)');
  });
});
