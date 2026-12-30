// @ts-nocheck
import { describe, expect, it, vi } from 'vitest';
import {
  buildTemplateVariationDirective,
  findCategoryTemplateById,
  getTemplateIdeasForCategory,
  resolveVariationArchetype,
} from '@/lib/category-template-ideas';
import {
  findSharedCategoryTemplateById,
  getSharedTemplateIdeasForCategory,
} from '@/lib/flowstoryboard/category-template-ideas.mjs';
import { buildMcpQuickStudioHtml } from '@/lib/flowstoryboard/mcp-quick-studio-widget.mjs';
import { executeTool } from '../../api/mcp.js';

describe('Category template ideas & isolated variation axes', () => {
  it('strictly isolates template ideas per category with zero cross-category mixing', () => {
    const stickman = getTemplateIdeasForCategory('stickman', 'id').flatMap((g) => g.items);
    const fantasy = getTemplateIdeasForCategory('fantasy-mythology', 'id').flatMap((g) => g.items);
    const cooking = getTemplateIdeasForCategory('howto-cooking', 'id').flatMap((g) => g.items);
    const mystery = getTemplateIdeasForCategory('mystery-horror', 'id').flatMap((g) => g.items);
    const edu = getTemplateIdeasForCategory('educational-facts', 'id').flatMap((g) => g.items);
    const whatIf = getTemplateIdeasForCategory('what-if', 'id').flatMap((g) => g.items);

    expect(stickman.length).toBeGreaterThan(0);
    expect(fantasy.length).toBeGreaterThan(0);
    expect(cooking.length).toBeGreaterThan(0);
    expect(mystery.length).toBe(15);
    expect(getTemplateIdeasForCategory('mystery-horror', 'id')).toHaveLength(5);
    expect(edu.length).toBe(15);
    expect(getTemplateIdeasForCategory('educational-facts', 'id')).toHaveLength(5);
    expect(whatIf.length).toBe(15);
    expect(getTemplateIdeasForCategory('what-if', 'id')).toHaveLength(5);

    const stickmanIds = new Set(stickman.map((i) => i.id));
    const fantasyIds = new Set(fantasy.map((i) => i.id));
    const cookingIds = new Set(cooking.map((i) => i.id));
    const mysteryIds = new Set(mystery.map((i) => i.id));

    for (const id of fantasyIds) expect(stickmanIds.has(id)).toBe(false);
    for (const id of cookingIds) expect(stickmanIds.has(id)).toBe(false);
    for (const id of cookingIds) expect(fantasyIds.has(id)).toBe(false);
    for (const id of mysteryIds) expect(stickmanIds.has(id)).toBe(false);
    for (const id of mysteryIds) expect(fantasyIds.has(id)).toBe(false);

    // Cross-category lookup must return null
    expect(findCategoryTemplateById('stickman', 'folklore_danau_toba')).toBeNull();
    expect(findCategoryTemplateById('howto-cooking', stickman[0].id)).toBeNull();
    expect(findCategoryTemplateById('stickman', 'mh_pocong_gang_makam')).toBeNull();
    expect(findCategoryTemplateById('mystery-horror', 'mh_pocong_gang_makam')?.badge).toBe('Pocong');
    expect(findCategoryTemplateById('what-if', 'ef_luka_kertas_perih')).toBeNull();
    expect(findCategoryTemplateById('educational-facts', 'wi_internet_mati_7hari')).toBeNull();
    expect(findCategoryTemplateById('educational-facts', 'ef_luka_kertas_perih')?.badge).toBe('Tubuh');
    expect(findCategoryTemplateById('what-if', 'wi_internet_mati_7hari')?.badge).toBe('Internet');
  });

  it('uses distinct variation indicators for storytelling, how-to/education, kids, what-if, and visual sensory', () => {
    expect(resolveVariationArchetype('stickman')).toBe('storytelling');
    expect(resolveVariationArchetype('fantasy-mythology')).toBe('storytelling');
    expect(resolveVariationArchetype('howto-cooking')).toBe('howto_education');
    expect(resolveVariationArchetype('howto-science')).toBe('howto_education');
    expect(resolveVariationArchetype('kids-animation')).toBe('kids');
    expect(resolveVariationArchetype('what-if')).toBe('what_if');
    expect(resolveVariationArchetype('scenic-aesthetic')).toBe('visual_sensory');

    const stickmanTpl = getTemplateIdeasForCategory('stickman')[0].items[0];
    const cookingTpl = getTemplateIdeasForCategory('howto-cooking')[0].items[0];
    const kidsTpl = getTemplateIdeasForCategory('kids-animation')[0]?.items[0];

    const storyDir = buildTemplateVariationDirective('stickman', stickmanTpl, 'seed-1');
    const howtoDir = buildTemplateVariationDirective('howto-cooking', cookingTpl, 'seed-1');

    expect(storyDir).toContain('Pemicu konflik');
    expect(storyDir).toContain('Arah penutup');
    expect(storyDir).not.toContain('Detail bahan / objek');

    expect(howtoDir).toContain('Masalah harian');
    expect(howtoDir).toContain('Detail bahan / objek');
    expect(howtoDir).not.toContain('Pemicu konflik');

    if (kidsTpl) {
      const kidsDir = buildTemplateVariationDirective('kids-animation', kidsTpl, 'seed-1');
      expect(kidsDir).toContain('Kejadian lucu ramah anak');
      expect(kidsDir).toContain('Pesan baik');
      expect(kidsDir).not.toContain('Pemicu konflik');
    }
  });

  it('produces varied directives for the same template across different seeds while keeping template context locked', () => {
    const template = getTemplateIdeasForCategory('stickman')[0].items[0];
    const variants = new Set(
      ['a1', 'b2', 'c3', 'd4', 'e5', 'f6'].map((seed) => {
        const dir = buildTemplateVariationDirective('stickman', template, seed);
        expect(dir).toContain(template.label);
        return dir.replace(`seed ${seed}`, 'seed X');
      }),
    );
    expect(variants.size).toBeGreaterThan(1);
  });

  it('syncs template ideas and unique variations into MCP Quick Studio widget and blueprint tool', async ({ onTestFinished }) => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json([])));
    onTestFinished(() => vi.unstubAllGlobals());
    const html = buildMcpQuickStudioHtml({
      categories: [{ id: 'stickman', name: 'Animasi Stickman' }],
    });
    expect(html).toContain('templateGroupsByCat');
    expect(html).toContain('Pilihan ide template');

    const stickmanTpl = getSharedTemplateIdeasForCategory('stickman', 'id')[0].items[0];
    expect(findSharedCategoryTemplateById('howto-cooking', stickmanTpl.id)).toBeNull();

    const first = await executeTool(
      'flowstoryboard_prepare_blueprint',
      { categoryId: 'stickman', templateId: stickmanTpl.id, duration: '30s', includeModel: false },
      {},
    );
    expect(first.structuredContent.templateId).toBe(stickmanTpl.id);
    expect(first.structuredContent.templateVariationDirective).toContain('ARAHAN VARIASI UNIK [storytelling');

    const crossCategory = await executeTool(
      'flowstoryboard_prepare_blueprint',
      { categoryId: 'howto-cooking', templateId: stickmanTpl.id, duration: '30s', includeModel: false },
      {},
    );
    expect(crossCategory.structuredContent.templateVariationDirective).toBeUndefined();
  }, 15000);
});
