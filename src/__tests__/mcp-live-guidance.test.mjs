import { afterEach, describe, expect, it, vi } from 'vitest';
import {masterNarrative} from '../lib/flowstoryboard/master-narrative.mjs';
import { executeTool } from '../../api/mcp.js';
import { DEFAULT_CATEGORY_PROMPTS } from '../lib/flowstoryboard/category-defaults.mjs';
import {
  buildCategorySystemPrompt, resolveCategoryPrompt,
  CATEGORY_PROMPT_SETTINGS_KEY,
} from '../lib/flowstoryboard/category-prompt-registry.mjs';
import { TREND_RADAR_SETTINGS_KEY } from '../lib/flowstoryboard/trend-radar-curator.mjs';

afterEach(() => vi.unstubAllGlobals());

function mockSettings(values) {
  const read = vi.fn(async (url) => {
    const request = new URL(url);
    const key = request.searchParams.get('key')?.replace(/^eq\./, '');
    const value = values[key];
    return Response.json(value ? [{ value }] : []);
  });
  vi.stubGlobal('fetch', read);
  return read;
}

describe('Published category guidance in remote MCP', () => {
  it.each(Object.keys(DEFAULT_CATEGORY_PROMPTS))('uses the Studio rules for %s ideas and storyboards', async (categoryId) => {
    mockSettings({});
    const expected = categoryId === 'microdrama' ? masterNarrative : buildCategorySystemPrompt(resolveCategoryPrompt(categoryId));
    const ideas = await executeTool('generate_viral_ideas', { category: categoryId });
    const story = await executeTool('flowstoryboard_prepare_blueprint', { categoryId });
    expect(ideas.structuredContent.directives).toContain(expected);
    expect(story.structuredContent.creativeGuidance).toContain(expected);
  });

  it('follows edits and removals on the next request and isolates the selected category', async () => {
    const categoryId = 'time-travel';
    const settings = {
      [CATEGORY_PROMPT_SETTINGS_KEY]: { categories: {
        [categoryId]: { customDirective: 'creative_v1', other: 'internal_value' },
        'product-story': { customDirective: 'unrelated_rule' },
      } },
      [TREND_RADAR_SETTINGS_KEY]: { items: [
        { title: 'trend_v1', categoryRelevance: [categoryId] },
        { title: 'other_trend', categoryRelevance: ['product-story'] },
      ] },
    };
    const read = mockSettings(settings);
    const ideas = await executeTool('generate_viral_ideas', { category: categoryId });
    expect(ideas.content[0].text).toContain('creative_v1');
    expect(ideas.content[0].text).toContain('trend_v1');
    settings[CATEGORY_PROMPT_SETTINGS_KEY].categories[categoryId].customDirective = 'creative_v2';
    settings[TREND_RADAR_SETTINGS_KEY].items[0].title = 'trend_v2';
    const story = await executeTool('flowstoryboard_pro', { categoryId, voiceoverLanguage: 'NONE' });
    expect(story.structuredContent.execution).toBe('chat_host');
    expect(story.content[0].text).toContain('creative_v2');
    expect(story.content[0].text).toContain('trend_v2');
    expect(story.content[0].text).toContain('Confirmed silent mode');
    expect(story.content[0].text).not.toMatch(/creative_v1|trend_v1|other_trend|unrelated_rule|internal_value/);
    delete settings[CATEGORY_PROMPT_SETTINGS_KEY];
    delete settings[TREND_RADAR_SETTINGS_KEY];
    const reset = await executeTool('flowstoryboard_prepare_blueprint', { categoryId });
    expect(reset.structuredContent.creativeGuidance).toContain(buildCategorySystemPrompt(resolveCategoryPrompt(categoryId)));
    expect(reset.content[0].text).not.toMatch(/creative_v2|trend_v2/);
    expect(read).toHaveBeenCalledTimes(6);
    for (const [url, options] of read.mock.calls) {
      expect(new URL(url).pathname).toBe('/rest/v1/system_settings');
      expect(options.method).toBe('GET');
    }
  });
});
