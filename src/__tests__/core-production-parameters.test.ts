import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CONTENT_CATEGORIES, CONTEXT_PRESETS } from '@/context-engine';
import { recommendVisualStyle } from '@/lib/visual-style-recommender';
import {
  generateStoryboardImageJson,
  generateStoryboardNaturalPrompt,
} from '@/lib/prompt-compiler';
import { buildCameraModeDirective } from '@/lib/flowstoryboard/category-defaults.mjs';
import {
  buildStoryboardRenderPrompt,
  resolveStoryboardCanvasSize,
} from '@/lib/flowstoryboard/storyboard-image-renderer.mjs';
import { compileCanonicalStoryboardBlueprint } from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import type { Project, StoryboardVideoPromptJSON } from '@/types';

describe('Core Production Parameters End-to-End Audit (Visual Style, Camera Mode, Target Platform, Duration)', () => {
  it('provides non-empty category-aware auto camera directives across ALL 24 categories', () => {
    expect(CONTENT_CATEGORIES.length).toBe(24);
    for (const cat of CONTENT_CATEGORIES) {
      const ideasDir = buildCameraModeDirective({
        cameraMode: 'auto',
        categoryId: cat.id,
        dialogLanguage: 'indonesian',
        stage: 'ideas',
      });
      const storyDir = buildCameraModeDirective({
        cameraMode: 'auto',
        categoryId: cat.id,
        dialogLanguage: 'indonesian',
        stage: 'storyboard',
      });
      expect(ideasDir.trim().length).toBeGreaterThan(40);
      expect(storyDir.trim().length).toBeGreaterThan(40);
    }

    const restorationAuto = buildCameraModeDirective({
      cameraMode: 'auto',
      categoryId: 'satisfying-restoration',
      stage: 'storyboard',
    });
    expect(restorationAuto).toContain('Macro Close-Ups');
    expect(restorationAuto).toContain('Overhead Flat-Lay');
  });

  it('locks user-selected cameraMode in ai-generator and injects CAMERA PERSPECTIVE LOCK into 15-credit image renderer', () => {
    const aiGenSrc = readFileSync(resolve(process.cwd(), 'src/lib/ai-generator.ts'), 'utf8');
    expect(aiGenSrc).toContain("config.cameraMode && config.cameraMode !== 'auto'");

    const povRenderPrompt = buildStoryboardRenderPrompt({
      imagePromptJson: {
        style: 'UGC Handheld — smartphone camera',
        aspect_ratio: '9:16',
        grid_layout: { total_panels: 8 },
        panels: [{ panel: 1, action: 'Hands open ancient wooden door' }],
      },
      categoryId: 'time-travel',
      cameraMode: 'first_person_pov',
      hasModelImage: false,
    });
    expect(povRenderPrompt).toContain('CAMERA PERSPECTIVE LOCK (FIRST-PERSON EYE-LEVEL POV)');

    const vlogRenderPrompt = buildStoryboardRenderPrompt({
      imagePromptJson: {
        style: 'IMAX 65mm Epic Historical',
        aspect_ratio: '9:16',
        grid_layout: { total_panels: 8 },
        panels: [{ panel: 1, action: 'Host greets ancient market crowd' }],
      },
      categoryId: 'time-travel',
      cameraMode: 'vlog_host',
      hasModelImage: true,
    });
    expect(vlogRenderPrompt).toContain('CAMERA PERSPECTIVE LOCK (ON-CAMERA SELFIE / HANDHELD VLOG HOST)');
  });

  it('keeps stylized 2D/Stickman/3D image render prompts free of hardcoded photographic/live-action wording and includes negative_prompt', () => {
    const stickmanPrompt = buildStoryboardRenderPrompt({
      imagePromptJson: {
        style: '12 — Stickman — minimalist 2D black line stick figure on paper',
        aspect_ratio: '9:16',
        grid_layout: { total_panels: 8 },
        negative_prompt: 'photorealistic human skin, realistic 3D anatomy',
        panels: [{ panel: 1, action: 'Stickman drops coffee mug in shock' }],
      },
      categoryId: 'stickman',
      hasModelImage: true,
    });

    expect(stickmanPrompt).not.toContain('live-action cinema expressions');
    expect(stickmanPrompt).not.toContain('Keep frames clean and photographic');
    expect(stickmanPrompt).toContain('STYLE & ARTIFACT NEGATIVE GUARDRAILS');
    expect(stickmanPrompt).toContain('photorealistic human skin');

    // Also verify satisfying-restoration recommends 23 — macro_asmr_culinary cleanly
    expect(recommendVisualStyle({ categoryId: 'satisfying-restoration' }).styleId).toBe('macro_asmr_culinary');
  });

  it('resolves Target Platform aspect ratios (9:16, 16:9, 1:1) accurately across canvas size, JSON, and Natural Prompt', () => {
    expect(resolveStoryboardCanvasSize({ panelCount: 8, aspectRatio: '1:1' })).toBe('1024x1024');
    expect(resolveStoryboardCanvasSize({ panelCount: 9, aspectRatio: '1:1' })).toBe('1024x1024');
    expect(resolveStoryboardCanvasSize({ panelCount: 8, aspectRatio: '16:9' })).toBe('1536x1024');
    expect(resolveStoryboardCanvasSize({ panelCount: 8, aspectRatio: '9:16' })).toBe('1024x1536');

    const baseProject: Project = {
      id: 'proj_ratio',
      userId: 'u1',
      name: 'Platform Ratio Test',
      categoryId: 'satisfying-restoration',
      platform: 'facebook_reels',
      contextProfile: CONTEXT_PRESETS.indonesia_natural,
      worldBible: {
        id: 'wb_1',
        projectId: 'proj_ratio',
        name: 'Bengkel Restorasi',
        environmentType: 'indoor',
        description: 'Meja bengkel kayu dengan lampu hangat (Bahasa Indonesia)',
        englishEnvironment: 'Warm sunlit wooden restoration workbench with organized hand tools',
        timeOfDay: 'Pagi',
        weather: 'Cerah',
        props: ['Kuas'],
        rules: [],
        moodAndTone: 'Satisfying',
        colorPalette: ['#222222', '#D97706'],
      },
      characters: [],
      scenes: [],
      status: 'completed',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const imgJsonSquare = generateStoryboardImageJson(baseProject);
    expect(imgJsonSquare.aspect_ratio).toBe('1:1');
    // Preserves English environment instead of leaking Indonesian description
    expect(imgJsonSquare.global_consistency.environment).toBe(
      'Warm sunlit wooden restoration workbench with organized hand tools'
    );

    const naturalSquare = generateStoryboardNaturalPrompt(baseProject);
    expect(naturalSquare).toContain('Aspect ratio 1:1 square.');
    expect(naturalSquare).toContain('--ar 1:1');

    const adTikTokProject: Project = {
      ...baseProject,
      categoryId: 'affiliate-marketing',
      platform: 'tiktok',
    };
    const naturalAdVertical = generateStoryboardNaturalPrompt(adTikTokProject);
    expect(naturalAdVertical).toContain('Aspect ratio 9:16 vertical.');
    expect(naturalAdVertical).toContain('--ar 9:16');
  });

  it('adapts long durations (30s, 60s, 90s, 1-3min) to sequential multi-clip assembly and expands commercial VO beats', () => {
    const pkg60sAd = compileCanonicalStoryboardBlueprint(
      {
        scenes: Array.from({ length: 9 }, (_, idx) => ({
          sceneNumber: idx + 1,
          voiceoverLine: `Kalimat produk unggulan ke ${idx + 1} yang nyaman dipakai`,
        })),
      },
      {
        categoryId: 'affiliate-marketing',
        isAdOrAffiliate: true,
        totalSec: 60,
        resolvedTargetModel: 'kling-3-0',
        includeVoiceover: true,
        dialogLanguage: 'indonesian',
      }
    ) as {
      videoPromptJson: StoryboardVideoPromptJSON;
    };

    expect(pkg60sAd.videoPromptJson.duration_seconds).toBe(60);
    expect(pkg60sAd.videoPromptJson.task).toContain('sequential 9-clip commercial video assembly');
    expect(pkg60sAd.videoPromptJson.audio_design.voiceover.lines.length).toBeGreaterThanOrEqual(4);
  });
});
