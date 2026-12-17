import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, afterEach } from 'vitest';
import {
  QUARKS_MOTION_PRESETS,
  getQuarksMotionPreset,
  prefersReducedMotion,
  shouldEnableQuarksWebGL,
} from '@/lib/quarks-motion-presets';

const ROOT = path.resolve(__dirname, '../..');

describe('Three.Quarks motion graphic presets & integration', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('defines Amber/Gold and Emerald palettes for both editorial_hero and motion_explainer_21', () => {
    const hero = getQuarksMotionPreset('editorial_hero');
    const style21 = getQuarksMotionPreset('motion_explainer_21');

    expect(Object.keys(QUARKS_MOTION_PRESETS)).toEqual([
      'editorial_hero',
      'motion_explainer_21',
    ]);

    expect(hero.surfaceMode).toBe('light_editorial');
    expect(hero.blendingMode).toBe('normal');
    expect(hero.colors.amberCore.hex).toMatch(/^#[0-9A-F]{6}$/i);
    expect(hero.colors.emeraldAccent.hex).toMatch(/^#[0-9A-F]{6}$/i);
    expect(hero.ambientParticleCount).toBeGreaterThan(0);

    expect(style21.surfaceMode).toBe('dark_slate');
    expect(style21.blendingMode).toBe('additive');
    expect(style21.badge).toBe('3D Live VFX');
    expect(style21.burstCount).toBeGreaterThan(0);
    expect(style21.colors.amberSoft.rgb).toHaveLength(3);
    expect(style21.colors.emeraldSoft.rgb).toHaveLength(3);
  });

  it('disables WebGL gracefully when prefers-reduced-motion is active or in headless env', () => {
    // In Node test environment without canvas WebGL context, shouldEnableQuarksWebGL() returns false safely
    expect(shouldEnableQuarksWebGL()).toBe(false);

    (globalThis as { window?: unknown }).window = {
      matchMedia: (query: string) => ({
        matches: query.includes('prefers-reduced-motion: reduce'),
      }),
    };

    expect(prefersReducedMotion()).toBe(true);
    expect(shouldEnableQuarksWebGL()).toBe(false);
  });

  it('lazy-loads QuarksMotionScene via React.lazy inside QuarksMotionCanvas', () => {
    const canvasSource = fs.readFileSync(
      path.join(ROOT, 'src/components/visual/QuarksMotionCanvas.tsx'),
      'utf8'
    );
    expect(canvasSource).toContain("React.lazy(() => import('./QuarksMotionScene'))");
    expect(canvasSource).toContain('QuarksStaticFallback');
    expect(canvasSource).toContain('Trigger Burst VFX');
  });

  it('keeps Three.Quarks for Style #21 while the refreshed Landing Hero uses the real interactive catalog stage', () => {
    const landingSource = fs.readFileSync(
      path.join(ROOT, 'src/pages/landing-page.tsx'),
      'utf8'
    );
    expect(landingSource).not.toContain('<QuarksMotionCanvas');
    expect(landingSource).toContain('<LandingHeroDemo');
    expect(landingSource).toContain('getActivePublicAiImageTools');
    expect(landingSource).toContain('<LandingToolDirectory');

    const studioSource = fs.readFileSync(
      path.join(ROOT, 'src/pages/idea-studio-page.tsx'),
      'utf8'
    );
    expect(studioSource).toContain("cur.id === 'motion_explainer'");
    expect(studioSource).toContain('variant="motion_explainer_21"');
    expect(studioSource).toContain("style.id === 'motion_explainer'");
    expect(studioSource).toContain('3D Live VFX');

    const registrySource = fs.readFileSync(
      path.join(ROOT, 'src/lib/flowstoryboard/visual-styles-registry.mjs'),
      'utf8'
    );
    expect(registrySource).toContain("id: 'motion_explainer'");
    expect(registrySource).toContain('volumetric orbital particle streams');
    expect(registrySource).toContain('emerald and amber accent glow');
  });
});
