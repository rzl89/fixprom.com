import { describe, it, expect } from 'vitest';
import { parseCatalog, publicCategories, mappedActiveTools, chooseExample } from '@/hooks/usePublicCatalog';
import { getActivePublicAiImageTools } from '@/lib/ai-image-tools-public';
import { sortCategoriesWithHighlights } from '@/stores/admin-store';

const settings = {
  hidden_categories: {rules:{'stickman':{studio:true},'microdrama':{landing:true},'time-travel':{mcp:true}}},
  deleted_categories: {rules:{'howto-cooking':{web:true},'old-id':{web:true}}},
  category_order: ['affiliate-marketing','product-story'],
  pricing_config: {proPriceMonthly:69000,proPriceYearly:589000,studioPriceMonthly:149000,studioPriceYearly:1290000,trialDurationHours:24},
};
const catalog = parseCatalog({ok:true,settings});
const categories = publicCategories('id', catalog);
const tools = getActivePublicAiImageTools('id',new Set());
const id = 'product-9-panel-campaign-storyboard';
describe('public landing catalog',()=>{
  it('excludes web deletions and maintenance, preserves MCP-only exclusions on web',()=>{
    const ids = categories.map(c=>c.id);
    expect(ids).toContain('time-travel');
    for(const name of ['microdrama','stickman','howto-cooking']) expect(ids).not.toContain(name);
    expect(ids).toEqual(publicCategories('en',catalog).map(c=>c.id));
  });
  it('fails closed when rules, prices or tool status are missing',()=>{
    expect(publicCategories('id',null)).toEqual([]);
    expect(()=>parseCatalog({ok:true,settings:{}})).toThrow();
    expect(parseCatalog({ok:true,settings:{...settings,pricing_config:{}}}).pricing).toBeNull();
    expect(mappedActiveTools(tools,null,categories)).toEqual([]);
  });
  it('counts a multi-category tool once and hides it if no eligible mapping remains',()=>{
    const active = new Set([id,'unregistered']);
    expect(mappedActiveTools(tools,active,categories).map(t=>t.id)).toEqual([id]);
    expect(mappedActiveTools(tools,active,[{id:'microdrama'}])).toHaveLength(0);
  });
  it('prefers Microdrama, otherwise picks an eligible example in admin order',()=>{
    const ordered = sortCategoriesWithHighlights(categories,catalog.categoryHighlights,catalog.categoryOrder);
    expect(chooseExample(ordered,tools)?.image).toContain('9-panel-product-campaign-generator.jpg');
    expect(chooseExample(ordered,tools)?.category.id).toBe('affiliate-marketing');
    expect(chooseExample(ordered,[])).toBeNull();
    expect(chooseExample([...ordered,{id:'microdrama'}],tools)?.category.id).toBe('microdrama');
  });
});
