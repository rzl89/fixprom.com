import { describe, it, expect, vi, afterEach } from 'vitest';
import { categoryCount, clearChoice, pricingSelection, readChoice, rememberChoice } from '@/lib/creator-flow';
import { buildGroupedCategoriesCatalog, buildGuidedQuickPickStepText } from '@/lib/flowstoryboard/mcp-quick-pick-catalog.mjs';

describe('creator journey', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('counts entries instead of subtracting retired IDs', () => {
    expect(categoryCount([{id:'a'},{id:'b'}], ['retired','b','b'])).toBe(1);
  });
  it('respects MCP visibility in both the text and the structured menu', () => {
    const categories = [{id:'microdrama'}];
    expect(buildGroupedCategoriesCatalog(categories,true).flatMap(g=>g.categories).map(c=>c.id)).toEqual(['microdrama']);
    const text = buildGuidedQuickPickStepText({categories,visibleOnly:true});
    expect(text).toContain('1 Kategori Konten');
    expect(text).not.toContain('howto-cooking');
  });
  it('preserves tier and cycle, with safe defaults', () => {
    for (const tier of ['pro','studio'])
      expect(pricingSelection('?plan='+tier+'&billing=yearly')).toEqual({plan:tier,cycle:'yearly'});
    expect(pricingSelection('?plan=unknown&billing=no')).toEqual({plan:null,cycle:'monthly'});
  });
  it('remembers only supported destinations for a short period', () => {
    vi.useFakeTimers();
    const map = new Map();
    vi.stubGlobal('localStorage',{getItem:map.get.bind(map),setItem:map.set.bind(map),removeItem:map.delete.bind(map)});
    rememberChoice({toolsQuery:'?tool=photo-grid&allCategories=1'});
    expect(readChoice()?.toolsQuery).toBe('?tool=photo-grid&allCategories=1');
    clearChoice();
    expect(readChoice()).toBeNull();
    rememberChoice({toolsQuery:'https://example.org'});
    expect(readChoice()).toBeNull();
    rememberChoice({categoryId:'time-travel'});
    expect(readChoice()?.categoryId).toBe('time-travel');
    vi.advanceTimersByTime(1800001);
    expect(readChoice()).toBeNull();
  });
});
