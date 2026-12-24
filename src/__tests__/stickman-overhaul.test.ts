// @ts-nocheck
import { describe, it, expect, vi } from 'vitest';
import {
  STICKMAN_SUBCATEGORY_IDS,
  STICKMAN_SUBCATEGORY_PROFILES,
  buildStickmanSubcategoryDirective,
  getStickmanSubcategoryProfile,
  resolveStickmanRecommendedPanels,
  validateStickmanContinuity,
} from '@/lib/flowstoryboard/stickman-profile-registry.mjs';
import {
  buildCategorySystemPrompt,
  resolveCategoryPrompt,
} from '@/lib/flowstoryboard/category-prompt-registry.mjs';
import { resolveWebCategory, adminIssues } from '@/lib/flowstoryboard/web-category-policy.mjs';
import { resolveIdeaCategoryFamily } from '@/lib/flowstoryboard/category-experience-engine.mjs';
import { resolveRecommendedPanelCount } from '@/lib/flowstoryboard/adaptive-panel-engine.mjs';
import { recommendVisualStyle } from '@/lib/visual-style-recommender';
import { buildPublishingPackFallback } from '@/lib/flowstoryboard/kids-animation-prompt.mjs';
import { buildPanelTimelineSpec } from '@/lib/flowstoryboard/video-duration.mjs';
import { hostCreativeGuidance } from '@/lib/flowstoryboard/mcp-host-generation.mjs';
import { executeTool } from '../../api/mcp.js';

describe('Animasi Stickman Overhaul — 6 Subcategories, Continuity & Web/MCP Parity', () => {
  it('defines 6 distinct Stickman subcategory profiles with unique frameworks, hooks, and endings', () => {
    expect(STICKMAN_SUBCATEGORY_IDS).toEqual([
      'stickman-comedy',
      'stickman-life-lesson',
      'stickman-action',
      'stickman-daily-relatable',
      'stickman-vs-creator',
      'stickman-gaming',
    ]);

    const frameworks = new Set(STICKMAN_SUBCATEGORY_IDS.map((id) => STICKMAN_SUBCATEGORY_PROFILES[id].creativeFramework));
    const hooks = new Set(STICKMAN_SUBCATEGORY_IDS.map((id) => STICKMAN_SUBCATEGORY_PROFILES[id].hookStyle));
    const endings = new Set(STICKMAN_SUBCATEGORY_IDS.map((id) => STICKMAN_SUBCATEGORY_PROFILES[id].endingRule));
    expect(frameworks.size).toBe(6);
    expect(hooks.size).toBe(6);
    expect(endings.size).toBe(6);

    // Non-comedy subcategories must not be collapsed into 'comedy' family
    expect(resolveIdeaCategoryFamily('stickman-comedy')).toBe('comedy');
    expect(resolveIdeaCategoryFamily('stickman-life-lesson')).toBe('relationships');
    expect(resolveIdeaCategoryFamily('stickman-action')).toBe('challenge');
    expect(resolveIdeaCategoryFamily('stickman-gaming')).toBe('challenge');
    expect(resolveIdeaCategoryFamily('stickman-vs-creator')).toBe('transformation');
  });

  it('keeps 2D minimalist Stickman style primary even for stickman-action', () => {
    const rec = recommendVisualStyle({ categoryId: 'stickman', subcategoryId: 'stickman-action' });
    expect(rec.styleId).toBe('stickman');
    expect(rec.styleId).not.toBe('spiderverse_halftone');
  });

  it('cannot strip core Stickman 2D lock or subcategory rules via disableBuiltinDirective', () => {
    const resolved = resolveCategoryPrompt('stickman', {
      categories: { stickman: { disableBuiltinDirective: true } },
    });
    const prompt = buildCategorySystemPrompt(resolved, {
      subcategoryId: 'stickman-vs-creator',
      panelCount: 6,
      durationSeconds: 15,
      speechMode: 'none',
      dialogLanguage: 'none',
    });
    expect(prompt).toContain('STICKMAN 2D CORE IDENTITY & CONTINUITY LOCK (NON-OVERRIDABLE)');
    expect(prompt).toContain('STICKMAN SUBCATEGORY PROFILE: stickman-vs-creator');
    expect(prompt).toContain('Exactly 6 ordered panels across 15s');
    expect(prompt).toContain('AUDIO MODE (SILENT PANTOMIME DEFAULT)');
  });

  it('quarantines microdrama terms in ANY Stickman admin override field without mutating stored text', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const raw = Object.freeze({
        customDirective: 'Gunakan alur microdrama dengan konflik warisan keluarga.',
        visualGuidance: 'Garis hitam tebal 2D konsisten di latar putih bersih.',
      });
      expect(adminIssues('stickman', raw)).toContain('Istilah microdrama perlu ditinjau');
      const active = resolveWebCategory('stickman', { categories: { stickman: raw } });
      expect(active.customDirective).not.toMatch(/microdrama/i);
      expect(active.visualGuidance).toBe(raw.visualGuidance);
      expect(raw.customDirective).toMatch(/microdrama/i);
    } finally {
      warn.mockRestore();
    }
  });

  it('tailors publishing pack fallback hashtags and titles per Stickman subcategory', () => {
    const lesson = buildPublishingPackFallback({ categoryId: 'stickman', subcategoryId: 'stickman-life-lesson', title: 'Berbagi Payung' });
    const action = buildPublishingPackFallback({ categoryId: 'stickman', subcategoryId: 'stickman-action', title: 'Duel Atap' });
    const gaming = buildPublishingPackFallback({ categoryId: 'stickman', subcategoryId: 'stickman-gaming', title: 'Stage Terakhir' });

    expect(lesson.hashtags).toContain('#PelajaranHidup');
    expect(lesson.hashtags).not.toContain('#AnimasiLucu');
    expect(action.hashtags).toContain('#StickmanAction');
    expect(gaming.hashtags).toContain('#StickmanGaming');
  });

  it('recommends adaptive panel counts across 10s, 15s, 30s, and 60s without hardcoding 8 panels', () => {
    expect(resolveRecommendedPanelCount({ categoryId: 'stickman', subcategoryId: 'stickman-comedy', duration: '10s' }).panelCount).toBe(4);
    expect(resolveRecommendedPanelCount({ categoryId: 'stickman', subcategoryId: 'stickman-comedy', duration: '15s' }).panelCount).toBe(4);
    expect(resolveRecommendedPanelCount({ categoryId: 'stickman', subcategoryId: 'stickman-action', duration: '15s' }).panelCount).toBe(6);
    expect(resolveRecommendedPanelCount({ categoryId: 'stickman', subcategoryId: 'stickman-comedy', duration: '30s' }).panelCount).toBe(6);
    expect(resolveRecommendedPanelCount({ categoryId: 'stickman', subcategoryId: 'stickman-gaming', duration: '30s' }).panelCount).toBe(8);
    expect(resolveRecommendedPanelCount({ categoryId: 'stickman', subcategoryId: 'stickman-life-lesson', duration: '60s' }).panelCount).toBe(8);
    expect(resolveStickmanRecommendedPanels('stickman-vs-creator', 15).panelCount).toBe(6);
  });

  it('accepts a valid causal silent Stickman storyboard and rejects disconnected, repeated, spoken, or photorealistic drift', () => {
    const timeline = buildPanelTimelineSpec(15, 4, 'stickman');
    const validScenes = [
      {
        characterIds: ['CHAR_A'],
        start_state: 'CHAR_A stands at start platform holding key',
        action: 'CHAR_A leaps toward locked gate holding key',
        end_state: 'CHAR_A lands near locked gate holding key',
        consequence: 'Reaches gate obstacle',
      },
      {
        characterIds: ['CHAR_A'],
        start_state: 'CHAR_A stands near locked gate holding key',
        action: 'Trap spike springs beside locked gate blocking CHAR_A',
        end_state: 'CHAR_A ducks behind crate near locked gate',
        consequence: 'Must adapt strategy',
      },
      {
        characterIds: ['CHAR_A'],
        start_state: 'CHAR_A crouches behind crate near locked gate',
        action: 'CHAR_A grabs glowing jump boost icon beside crate',
        end_state: 'CHAR_A powers up beside crate facing locked gate',
        consequence: 'Gains jump power-up',
      },
      {
        characterIds: ['CHAR_A'],
        start_state: 'CHAR_A powered up facing locked gate',
        action: 'CHAR_A vaults over trap spike and unlocks locked gate',
        end_state: 'Level clear as locked gate opens behind CHAR_A',
        consequence: 'Completes stage',
      },
    ];
    const valid = validateStickmanContinuity({
      idea: { title: 'Stage 1', hook: 'Gate locked', ending: 'Level clear', subcategoryId: 'stickman-gaming' },
      scenes: validScenes,
      subcategoryId: 'stickman-gaming',
      speechMode: 'none',
      dialogLanguage: 'none',
      panelCount: 4,
      durationSeconds: 15,
      videoJson: {
        duration_seconds: 15,
        timeline: timeline.slots.map((time) => ({ time })),
      },
    });
    expect(valid.ok).toBe(true);

    // Disconnected random scenes must FAIL
    const randomScenes = [
      { characterIds: ['CHAR_A'], start_state: 'desert oasis calm', action: 'CHAR_A walks past palm', end_state: 'desert oasis quiet' },
      { characterIds: ['CHAR_B'], start_state: 'space station airlock', action: 'CHAR_B floats in orbit', end_state: 'space station bright' },
    ];
    const disconnected = validateStickmanContinuity({ scenes: randomScenes, subcategoryId: 'stickman-action', speechMode: 'none' });
    expect(disconnected.ok).toBe(false);
    expect(disconnected.issues.some((i) => i.code === 'DISCONNECTED_STATE_CHAIN')).toBe(true);
    expect(disconnected.issues.some((i) => i.code === 'DISCONNECTED_CHARACTERS')).toBe(true);

    // Repeated identical action must FAIL
    const repeated = validateStickmanContinuity({
      scenes: [
        { action: 'CHAR_A jumps over box' },
        { action: 'CHAR_A jumps over box' },
      ],
      subcategoryId: 'stickman-comedy',
    });
    expect(repeated.ok).toBe(false);
    expect(repeated.issues.some((i) => i.code === 'REPEATED_SCENE_ACTION')).toBe(true);

    // Dialogue in silent mode must FAIL
    const spokenInSilent = validateStickmanContinuity({
      scenes: [{ action: 'CHAR_A stares at phone', voiceoverLine: 'Aduh baterai habis!' }],
      speechMode: 'none',
      dialogLanguage: 'none',
    });
    expect(spokenInSilent.ok).toBe(false);
    expect(spokenInSilent.issues.some((i) => i.code === 'SPEECH_IN_SILENT_MODE')).toBe(true);

    // Photorealistic drift must FAIL
    const drift = validateStickmanContinuity({
      scenes: [{ action: 'CHAR_A with photorealistic human skin pores looks startled' }],
      subcategoryId: 'stickman-action',
    });
    expect(drift.ok).toBe(false);
    expect(drift.issues.some((i) => i.code === 'PHOTOREALISTIC_STYLE_DRIFT')).toBe(true);

    // Subcategory mismatch must FAIL
    const mismatch = validateStickmanContinuity({
      idea: { subcategoryId: 'stickman-comedy' },
      scenes: [{ action: 'CHAR_A climbs ledge' }],
      subcategoryId: 'stickman-gaming',
    });
    expect(mismatch.ok).toBe(false);
    expect(mismatch.issues.some((i) => i.code === 'SUBCATEGORY_MISMATCH')).toBe(true);

    // Timeline gap / overlap must FAIL
    const gap = validateStickmanContinuity({
      scenes: [{ action: 'First step' }, { action: 'Second step' }],
      durationSeconds: 10,
      videoJson: { timeline: [{ time: '0.0s-4.0s' }, { time: '5.5s-10.0s' }] },
    });
    expect(gap.ok).toBe(false);
    expect(gap.issues.some((i) => i.code === 'TIMELINE_GAP_OR_OVERLAP')).toBe(true);
  });

  it('syncs Stickman subcategory rules & host-only guidance into MCP without calling Fixprom providers', async () => {
    const calledUrls: string[] = [];
    const mockFetch = vi.fn(async (url: string) => {
      const target = String(url);
      calledUrls.push(target);
      if (target.includes('/rest/v1/system_settings')) {
        return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } });
      }
      throw new Error(`MCP must not call external providers: ${target}`);
    });
    vi.stubGlobal('fetch', mockFetch);
    try {
      const directives = await hostCreativeGuidance(
        null,
        { categoryId: 'stickman', subcategoryId: 'stickman-vs-creator', duration: '15s', dialogueMode: 'none' },
        'storyboard',
      );
      const joined = directives.join('\n');
      expect(joined).toContain('STICKMAN SUBCATEGORY PROFILE: stickman-vs-creator');
      expect(joined).toContain('kursor/stylus memengaruhi dunia gambar');

      const bp = await executeTool('flowstoryboard_prepare_blueprint', {
        categoryId: 'stickman',
        subcategoryId: 'stickman-life-lesson',
        duration: '15s',
        dialogueMode: 'none',
        includeModel: false,
        visualStyleId: '11_stickman',
      });
      expect(bp.structuredContent.stickmanSubcategoryProfile.id).toBe('stickman-life-lesson');
      expect(bp.structuredContent.stickmanRecommendedPanels.panelCount).toBe(6);
      expect(bp.structuredContent.stickmanCreativeRules).toContain('stickman-life-lesson');
      expect(calledUrls.every((u) => u.includes('/rest/v1/system_settings'))).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
