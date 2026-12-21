import { recommendVisualStyle as style } from '../lib/visual-style-recommender.ts';
import { resolveStyleSpec as spec } from '../lib/flowstoryboard/kids-animation-prompt.mjs';
import { buildAdaptivePanelPromptDirective as adapt } from '../lib/flowstoryboard/adaptive-panel-engine.mjs';
import {
  DEFAULT_CATEGORY_PROMPTS as all,
  SILENT_BY_DEFAULT_CATEGORIES as silent,
  getCategoryNegativePrompt as neg,
  buildCameraModeDirective as camera,
} from '../lib/flowstoryboard/category-defaults.mjs';
import { buildStaticFirstStorySystemPrompt as build } from '../../api/generate.js';
import {
  resolveCategoryPrompt as resolve,
  buildCategorySystemPrompt as system,
} from '../lib/flowstoryboard/category-prompt-registry.mjs';
import { getCategoryViralPreset as get } from '../lib/flowstoryboard/category-viral-presets.mjs';
import { resolveEffectivePanelSpec as panel } from '../lib/flowstoryboard/adaptive-panel-engine.mjs';
import { buildPanelTimelineSpec as timeline } from '../lib/flowstoryboard/video-duration.mjs';
import { compileCanonicalStoryboardBlueprint as compile } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { buildStoryboardRenderPrompt as render } from '../lib/flowstoryboard/storyboard-image-renderer.mjs';
import { describe, expect, it, vi } from 'vitest';
import { CONTENT_CATEGORIES } from '../context-engine/categories.ts';
import { webDirection } from '../lib/flowstoryboard/web-category-direction.mjs';
import { webSubcategories } from '../lib/flowstoryboard/web-subcategories.mjs';
import {
  ownTopic,
  categoryHistory,
  categoryIssue,
  webTrend,
  renderIssue,
  resolveWebCategory,
} from '../lib/flowstoryboard/web-category-policy.mjs';
import { buildEnhanceIdeaPrompts } from '../../api/generate.js';

const visible = CONTENT_CATEGORIES.filter((c) => !['comedy-meme', 'howto-productivity'].includes(c.id));
const ids = visible.map((c) => c.id);

describe('Web Studio category boundaries', () => {
  it('gives every card a distinct creative profile and uses only its own catalog', () => {
    expect(ids).toHaveLength(22);
    for (const field of ['subject', 'camera', 'voice', 'music', 'sound', 'trend']) {
      expect(new Set(ids.map((id) => webDirection(id)[field])).size, field).toBe(ids.length);
    }
    for (const c of visible) {
      expect(webSubcategories[c.id], c.id).toEqual(
        Object.fromEntries(c.subcategories.map((t) => [t.id, t.name])),
      );
    }
  });
  it.each(ids)(
    '%s preserves category, timeline and negative constraints through compilation and rendering',
    (id) => {
      const preset = get(id),
        ad = ['product-story', 'affiliate-marketing'].includes(id),
        p = resolve(id),
        base = system(p);
      const { duration, dialogLanguage, dialogueMode } = preset;
      const cameraMode = id === 'time-travel' ? 'auto' : preset.cameraMode;
      const args = {
        categoryId: id,
        styleSpec: spec(style({ categoryId: id }).styleId),
        isAdOrAffiliate: ad,
        duration,
        cameraMode,
        dialogLanguage,
        dialogueMode,
        totalSec: parseInt(duration),
        includeVoiceover: dialogLanguage !== 'none' && !silent.has(id),
      };
      const ps = panel({ ...args, mode: 'auto' }),
        n = ps.panelCount;
      const sys = build({
        ...args,
        adaptivePanelDirective: adapt({ ...args, panelSpec: ps }),
        categorySystemPrompt: base,
        timelineSpec: timeline(args.totalSec, n, id),
        storyCameraModeDirective: id === 'microdrama' ? '' : camera({ ...args, stage: 'storyboard' }),
      }).systemPrompt;
      const scenes = Array.from({ length: n }, (_, i) => ({
        sceneNumber: i + 1,
        visualDescription: 'Objek uji',
        englishAction: 'Test object near the window',
        englishBeat: 'Test beat ' + i,
      }));
      const out = compile(
        { scenes },
        { ...args, idea: { categoryId: id }, targetPanelCount: n, panelMode: 'auto' },
      );
      const img = render({ ...args, scenes: out.scenes, imagePromptJson: out.imagePromptJson });

      expect(sys).toContain('WEB CATEGORY [' + id + ']');
      expect(sys).toContain(webDirection(id).camera);
      expect(renderIssue(id, out.imagePromptJson, out.scenes, cameraMode, args.includeVoiceover, n)).toBe('');
      expect(img).toContain(neg(id));
      expect(JSON.stringify(out.videoPromptJson)).toContain(neg(id));
      for (const other of ids.filter((key) => key !== id)) {
        expect(sys).not.toContain(webDirection(other).camera);
        expect(renderIssue(other, out.imagePromptJson, out.scenes, cameraMode)).toBe('category');
      }
    },
  );
  it.each(ids)('%s excludes topics, history and instructions from all other categories', (id) => {
    const valid = { categoryId: id, title: 'local' };
    expect(
      categoryHistory(id, [
        valid,
        { title: 'unknown' },
        ...ids.filter((k) => k !== id).map((categoryId) => ({ categoryId })),
      ]),
    ).toEqual([valid]);
    for (const other of ids.filter((k) => k !== id)) {
      for (const sub of Object.keys(webSubcategories[other])) expect(ownTopic(id, sub)).toBeNull();
      expect(categoryIssue(id, { seriesBible: { categoryId: other } })).toBe('category');
      expect(categoryIssue(id, { title: 'WEB CATEGORY [' + other + ']' })).toBe('directive');
      const foreign = {
        categoryRelevance: [other],
        title: 'FOREIGN_SENTINEL',
        description: 'FOREIGN_SENTINEL',
      };
      expect(webTrend({ items: [foreign] }, id).directiveBlock).toBe('');
      expect(
        JSON.stringify(webTrend({ items: [{ ...foreign, categoryRelevance: [id, other] }] }, id)),
      ).not.toContain('FOREIGN_SENTINEL');
    }
  });
  it('keeps a user setting without importing the workflow for that setting', () => {
    const { systemPrompt, userMsg } = buildEnhanceIdeaPrompts({
      categoryId: 'microdrama',
      rawIdea: 'Dua saudara bertengkar di Titanic',
      creativeDirection: { categoryId: 'time-travel', instruction: 'FOREIGN_SENTINEL' },
      previousEnhancements: [{ categoryId: 'time-travel', text: 'FOREIGN_SENTINEL' }],
    });
    expect(userMsg).toContain('Titanic');
    expect(userMsg).not.toContain('FOREIGN_SENTINEL');
    expect(systemPrompt).toContain('WEB CATEGORY [microdrama]');
    expect(systemPrompt).not.toContain(webDirection('time-travel').camera);
  });
  it('keeps commercial language and silent scenes independent', () => {
    const ad = buildEnhanceIdeaPrompts({ categoryId: 'product-story', rawIdea: 'Sepatu' });
    expect(ad.systemPrompt).not.toContain('Gue pakai ini');
    const scenic = buildEnhanceIdeaPrompts({
      categoryId: 'scenic-aesthetic',
      dialogLanguage: 'none',
      rawIdea: 'Danau',
    });
    expect(scenic.userMsg).not.toMatch(/bulging eyes|PANTOMIME/);
    expect(scenic.systemPrompt).not.toContain('DIALOGUE NATURALNESS');
  });
  it('quarantines a conflicting Stickman section without changing the stored text', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const original = Object.freeze({
        globalGuidance: 'Angkat microdrama',
        customDirective: 'Pertahankan ekspresi garis',
      });
      const active = resolveWebCategory('stickman', { categories: { stickman: original } });
      expect(system(active)).not.toMatch(/microdrama/i);
      expect(active.customDirective).toBe(original.customDirective);
      expect(original.globalGuidance).toBe('Angkat microdrama');
    } finally {
      warn.mockRestore();
    }
  });
  it('warns and uses the same category default without modifying the stored override', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const original = Object.freeze({ creativeFramework: 'WEB CATEGORY [time-travel]' });
      const active = resolveWebCategory('stickman', { categories: { stickman: original } });
      expect(active.creativeFramework).toEqual(all.stickman.creativeFramework);
      expect(warn).toHaveBeenCalledWith('STUDIO_PROMPT_REVIEW', 'stickman', expect.any(Array));
      expect(resolveWebCategory('unregistered')).toBeNull();
    } finally {
      warn.mockRestore();
    }
  });
  it('uses only the selected catalog label when enhancing a brief', () => {
    const id = 'howto-gardening';
    const [subcategoryId, label] = Object.entries(webSubcategories[id])[0];
    const { userMsg, systemPrompt } = buildEnhanceIdeaPrompts({
      categoryId: id,
      subcategoryId,
      subcatName: 'FOREIGN_SENTINEL',
      rawIdea: 'Tanaman saya',
      timeTravelLocationId: 'world_titanic_1912',
    });
    expect(userMsg).toContain(label);
    expect(userMsg + systemPrompt).not.toMatch(/FOREIGN_SENTINEL|Titanic/);
  });
});
