import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  parseCategoryOrderValue,
  sortCategoriesWithHighlights,
  getEffectiveCategoryOrder,
  moveCategoryInOrder,
  type CategoryHighlightItem,
} from '@/stores/admin-store';
import { parseHiddenAiImageToolIds } from '@/hooks/useAiImageToolsVisibility';

const read = (relativePath: string) => fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf-8').replace(/\r\n/g, '\n');
const sample = [
  { id: 'time-travel', name: 'Time Travel' },
  { id: 'stickman', name: 'Stickman' },
  { id: 'microdrama', name: 'Microdrama' },
  { id: 'affiliate-marketing', name: 'Affiliate' },
];
const highlights: Record<string, CategoryHighlightItem> = {
  stickman: { enabled: true, badgeText: 'Trending', pinToTop: false },
  'affiliate-marketing': { enabled: true, badgeText: 'Booming', pinToTop: true },
  microdrama: { enabled: true, badgeText: 'Lagi Viral', pinToTop: true },
};

describe('Admin-managed category order helper', () => {
  it('sanitizes arrays and { order } payloads, removes duplicates, and caps length', () => {
    expect(parseCategoryOrderValue(null)).toEqual([]);
    expect(parseCategoryOrderValue('not-an-array')).toEqual([]);
    expect(parseCategoryOrderValue([' microdrama ', 'stickman', 'microdrama', '', 42, 'x'.repeat(161)])).toEqual(['microdrama', 'stickman']);
    expect(parseCategoryOrderValue({ order: ['time-travel', 'microdrama'] })).toEqual(['time-travel', 'microdrama']);
    expect(parseCategoryOrderValue(Array.from({ length: 150 }, (_, i) => `cat-${i}`))).toHaveLength(100);
  });

  it('makes the explicit Admin order authoritative over legacy pinToTop highlights', () => {
    const ordered = sortCategoriesWithHighlights(sample, highlights, ['stickman', 'time-travel', 'affiliate-marketing', 'microdrama']);
    expect(ordered.map((category) => category.id)).toEqual(['stickman', 'time-travel', 'affiliate-marketing', 'microdrama']);
    expect(getEffectiveCategoryOrder(sample, highlights, ['affiliate-marketing', 'microdrama'])).toEqual([
      'affiliate-marketing',
      'microdrama',
      'time-travel',
      'stickman',
    ]);
  });

  it('keeps legacy highlight ordering when no explicit order is stored', () => {
    expect(sortCategoriesWithHighlights(sample, highlights, [])).toEqual(sortCategoriesWithHighlights(sample, highlights));
    expect(sortCategoriesWithHighlights(sample, highlights, [])).toEqual([
      sample[2], // microdrama (first pinned, original order)
      sample[3], // affiliate-marketing (second pinned)
      sample[0],
      sample[1],
    ]);
  });

  it('moves a category up or down by one position and preserves non-visible categories at the end', () => {
    const allIds = ['time-travel', 'stickman', 'microdrama', 'affiliate-marketing', 'deleted-category'];
    const movedDown = moveCategoryInOrder(sample, highlights, [], 'microdrama', 1, allIds);
    expect(movedDown).toEqual(['affiliate-marketing', 'microdrama', 'time-travel', 'stickman', 'deleted-category']);
    const movedUp = moveCategoryInOrder(sample, highlights, movedDown, 'stickman', -1, allIds);
    expect(movedUp).toEqual(['affiliate-marketing', 'microdrama', 'stickman', 'time-travel', 'deleted-category']);
    expect(moveCategoryInOrder(sample, highlights, movedDown, 'affiliate-marketing', -1, allIds)).toEqual(movedDown);
    expect(moveCategoryInOrder(sample, highlights, movedDown, 'stickman', 1, allIds)).toEqual(movedDown);
  });

  it('persists category_order through admin API, public settings, store sync, realtime, and web pages', () => {
    const api = read('api/admin-users.js');
    const store = read('src/stores/admin-store.ts');
    const manager = read('src/components/admin/CategoryOrderManager.tsx');
    const adminPage = read('src/pages/admin-panel-page.tsx');
    expect(api).toContain("'category_order'");
    expect(api).toContain("'save_category_order'");
    expect(api).toMatch(/await upsertSetting\('category_order', order\)/);
    expect(store).toContain("CATEGORY_ORDER_SETTINGS_KEY = 'category_order'");
    expect(store).toContain("adminApiPost('save_category_order', { order: cleaned })");
    expect(store).toContain('partial.categoryOrder = parseCategoryOrderValue');
    expect(store).toContain('get().fetchCategoryOrder()');
    expect(store).toContain('rec?.key === CATEGORY_ORDER_SETTINGS_KEY');
    expect(manager).toContain('saveCategoryOrder(nextOrder)');
    expect(manager).toContain('moveCategoryInOrder(');
    expect(adminPage).toContain('<CategoryOrderManager />');
    expect(read('src/pages/landing-page.tsx')).toContain('sortCategoriesWithHighlights(availableCategories, categoryHighlights, categoryOrder)');
    expect(read('src/pages/public-categories-catalog-page.tsx')).toContain('sortCategoriesWithHighlights(filtered, categoryHighlights, categoryOrder)');
    expect(read('src/pages/idea-studio-page.tsx')).toContain('categoryHighlights,\n    categoryOrder');
  });
});

describe('AI Image Tools public visibility response', () => {
  it('accepts only an explicit hiddenToolIds array and rejects HTML or malformed payloads', () => {
    expect(parseHiddenAiImageToolIds({ ok: true, hiddenToolIds: ['deleted-tool', ' inactive-tool ', 'deleted-tool', 7, ''] })).toEqual([
      'deleted-tool',
      'inactive-tool',
    ]);
    expect(parseHiddenAiImageToolIds({ ok: true, hiddenToolIds: [] })).toEqual([]);
    expect(parseHiddenAiImageToolIds('<!doctype html><html></html>')).toBeNull();
    expect(parseHiddenAiImageToolIds({ ok: true })).toBeNull();
    expect(parseHiddenAiImageToolIds(null)).toBeNull();
  });

  it('serves public_status from the existing admin API and keeps legacy route compatibility', () => {
    const api = read('api/admin-users.js');
    const vercel = JSON.parse(read('vercel.json'));
    expect(api).toContain("action === 'ai_image_tools_public_status' || action === 'public_status'");
    expect(api).toContain("activeToolIds: rows.filter(item => item.status === 'active' && !item.deleted_at)");
    expect(api).toContain("hiddenToolIds: rows.filter(item => item.status !== 'active' || item.deleted_at)");
    expect(api).toContain("res.setHeader('Cache-Control', 'no-store, max-age=0')");
    expect(vercel.rewrites).toContainEqual({ source: '/api/ai-image-tools-admin', destination: '/api/admin-users' });
    expect(read('vite.config.ts')).toContain("if (routeName === 'ai-image-tools-admin') routeName = 'admin-users'");
  });

  it('public catalog waits for verified visibility, hides deleted IDs, fails closed, and offers retry', () => {
    const hook = read('src/hooks/useAiImageToolsVisibility.ts');
    const studio = read('src/components/tools/NanoBananaPromptStudio.tsx');
    const landing = read('src/pages/landing-page.tsx');
    expect(hook).toContain("export const AI_IMAGE_TOOLS_PUBLIC_STATUS_URL = '/api/admin-users?action=ai_image_tools_public_status'");
    expect(hook).toContain("status, setStatus] = useState<AiImageToolsVisibilityStatus>('loading')");
    expect(hook).toContain("setStatus('error')");
    expect(hook).toContain('const retry = useCallback');
    expect(studio).toContain('useAiImageToolsVisibility()');
    expect(studio).not.toContain('/api/ai-image-tools-admin?action=public_status');
    expect(studio).toContain("if (visibilityStatus !== 'ready')");
    expect(studio).toContain('onClick={retryVisibility}');
    expect(studio).toContain('tools.filter((tool) => !hiddenToolIds.has(tool.id))');
    expect(landing).toContain('useAiImageToolsVisibility()');
    expect(landing).toContain('getActivePublicAiImageTools(language, visibilityReady ? hiddenAiImageToolIds : null)');
    expect(read('src/lib/ai-image-tools-public.ts')).toContain('if (hiddenToolIds === null) return [];');
    expect(read('src/lib/category-tool-recommendations.ts')).toContain('hiddenToolIds === null || Boolean(hiddenToolIds?.has(toolId))');
    expect(read('src/pages/idea-studio-page.tsx')).toContain("aiImageVisibilityStatus === 'ready' ? hiddenAiImageToolIds : null");
    expect(read('api/generate.js')).toContain("if (data && data.status !== 'active')");
  });
});
