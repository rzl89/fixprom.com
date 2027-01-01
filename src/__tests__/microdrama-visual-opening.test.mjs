import { describe, expect, it, vi, afterEach } from 'vitest';
import { MICRODRAMA_VISUAL_OPENING } from '../lib/flowstoryboard/microdrama-visual-opening.mjs';
import { masterNarrative, episodeWriter } from '../lib/flowstoryboard/master-narrative.mjs';
import {
  MICRODRAMA_CORE_PROMPT_FIELDS,
  buildMicrodramaIdeasRules,
  buildMicrodramaStoryboardRules,
} from '../lib/flowstoryboard/microdrama-studio-rules.mjs';
import { executeTool } from '../../api/mcp.js';
import { resolveCategoryPrompt, buildCategorySystemPrompt } from '../lib/flowstoryboard/category-prompt-registry.mjs';

afterEach(() => vi.unstubAllGlobals());

describe('Microdrama visual opening', () => {
  it('keeps one directive in the Web writer, idea planning and storyboard instructions', () => {
    expect(masterNarrative).toContain(MICRODRAMA_VISUAL_OPENING);
    expect(episodeWriter(60, '9:16')).toContain(MICRODRAMA_VISUAL_OPENING);
    expect(MICRODRAMA_CORE_PROMPT_FIELDS.hookStyle).toContain(MICRODRAMA_VISUAL_OPENING);
    expect(buildMicrodramaIdeasRules({ totalEpisodes: 4 })).toContain(MICRODRAMA_VISUAL_OPENING);
    expect(buildMicrodramaStoryboardRules({ episodeNumber: 2 })).toContain(MICRODRAMA_VISUAL_OPENING);
    expect(MICRODRAMA_VISUAL_OPENING).toContain('0–3 detik');
    expect(MICRODRAMA_VISUAL_OPENING).toContain('cliffhanger sebelumnya');
    expect(MICRODRAMA_VISUAL_OPENING).toContain('Jangan memaksa ledakan');
  });

  it('delivers the same rule through MCP ideas and storyboard without leaking it to other categories', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json([])));
    for (const [tool, args] of [
      ['generate_viral_ideas', { category: 'microdrama' }],
      ['flowstoryboard_prepare_blueprint', { categoryId: 'microdrama' }],
    ]) {
      const result = await executeTool(tool, args);
      expect(JSON.stringify(result.structuredContent)).toContain(MICRODRAMA_VISUAL_OPENING.split('\n')[0]);
    }
    const other = buildCategorySystemPrompt(resolveCategoryPrompt('time-travel'));
    expect(other).not.toContain(MICRODRAMA_VISUAL_OPENING);
  });
});
