import { describe, expect, it } from 'vitest';
import {
  KEYFRAME_MORPH_MAX_SECONDS,
  buildAdaptiveImageRenderGridInstruction,
  buildKeyframeInterpolationSpec,
  resolveEffectivePanelSpec,
  stripDialogueFromKeyframeAction,
} from '@/lib/flowstoryboard/adaptive-panel-engine.mjs';
import { computeKeyframeCropRects, resolveKeyframeSheetLayout } from '@/lib/keyframe-splitter';

function buildSyntheticSheet(params: {
  width: number;
  height: number;
  layout: 'side_by_side' | 'stacked';
  margin: number;
  dividerFrom: number;
  dividerTo: number;
}) {
  const { width, height, layout, margin, dividerFrom, dividerTo } = params;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const along = layout === 'side_by_side' ? x : y;
      const span = layout === 'side_by_side' ? width : height;
      const isMargin =
        x < margin || y < margin || x >= width - margin || y >= height - margin;
      const isDivider = along >= dividerFrom && along <= dividerTo;
      if (isMargin || isDivider) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
      } else if (along < span / 2) {
        data[i] = 180;
        data[i + 1] = 40;
        data[i + 2] = 40;
      } else {
        data[i] = 30;
        data[i + 1] = 60;
        data[i + 2] = 170;
      }
      data[i + 3] = 255;
    }
  }
  return data;
}

describe('2-Keyframe Morphing Workflow (10s cap, visual-only prompt, crop-ready render & in-browser splitter)', () => {
  it('allows 2-Keyframe mode strictly for satisfying-restoration <= 10s and downgrades/disallows others cleanly', () => {
    expect(KEYFRAME_MORPH_MAX_SECONDS).toBe(10);

    const ok10 = resolveEffectivePanelSpec({ mode: '2', categoryId: 'satisfying-restoration', duration: '10s' });
    expect(ok10.panelCount).toBe(2);
    expect(ok10.keyframeDurationLimited).toBe(false);

    const limited15 = resolveEffectivePanelSpec({ mode: '2', categoryId: 'satisfying-restoration', duration: '15s' });
    expect(limited15.panelCount).toBe(6);
    expect(limited15.keyframeDurationLimited).toBe(true);
    expect(limited15.keyframeLimitNoticeId).toContain('maksimal 10 detik');

    const limited30 = resolveEffectivePanelSpec({ mode: '2', categoryId: 'satisfying-restoration', duration: '30s' });
    expect(limited30.panelCount).toBe(8);
    expect(limited30.keyframeDurationLimited).toBe(true);

    // Non-restoration categories (howto-productivity, time-travel, ai-transformation) NEVER use 2-Keyframe
    const nonRestTimeTravel = resolveEffectivePanelSpec({ mode: '2', categoryId: 'time-travel', duration: '10s' });
    expect(nonRestTimeTravel.panelCount).toBe(9);
    const nonRestTransform = resolveEffectivePanelSpec({ mode: '2', categoryId: 'ai-transformation', duration: '10s' });
    expect(nonRestTransform.panelCount).toBe(4);

    // Stale idea hint (recommendedPanelCount = 2) on a non-restoration 30s video is also clamped away from 2
    const staleHint = resolveEffectivePanelSpec({
      mode: 'auto',
      explicitPanelCount: 2,
      categoryId: 'ai-transformation',
      duration: '30s',
    });
    expect(staleHint.panelCount).toBe(4);
  });

  it('builds a pure visual & SFX morph prompt (zero lip-sync) and separates dialogue for editing', () => {
    const scenes = [
      {
        englishAction:
          'Raka points at the white block while Kemi raises the snagged plumb cord; Kemi speaks with synchronized lips, Raka listens closed-lipped, then they alternate',
        voiceoverLine: 'Kemi: "Talinya nyangkut di sini!"',
      },
      {
        englishAction:
          'Raka faces Kemi as he frees the cord; the plumb hangs straight, then a sledge rope tightens. Raka speaks; Kemi listens closed-lipped, then they alternate',
        voiceoverLine: 'Raka: "Sekarang sudah lurus."',
      },
    ];

    const spec = buildKeyframeInterpolationSpec({
      categoryId: 'howto-productivity',
      totalSec: 30,
      aspectRatio: '9:16',
      scenes,
      anchor: 'Raka and Kemi',
      styleLabel: 'Cinematic',
    });

    expect(spec.clip_duration_seconds).toBe(10);
    expect(spec.exceeds_clip_limit).toBe(true);
    expect(spec.morph_transition_prompt).toContain('10s');
    expect(spec.morph_transition_prompt).toContain('zero lip-sync');
    expect(spec.first_frame_keyframe.state_summary).toContain('Raka points at the white block');
    expect(spec.first_frame_keyframe.state_summary).not.toMatch(/speaks|lips|listens|alternate/i);
    expect(spec.last_frame_keyframe.state_summary).not.toMatch(/speaks|listens|alternate/i);
    expect(spec.voiceover_for_editing).toEqual([
      'Kemi: "Talinya nyangkut di sini!"',
      'Raka: "Sekarang sudah lurus."',
    ]);

    expect(stripDialogueFromKeyframeAction('Kemi speaks softly; Raka listens')).toBe(
      'Natural expressive still pose with relaxed mouth'
    );
  });

  it('renders crop-ready 2-panel keyframe sheets without number badges', () => {
    for (const ratio of ['9:16', '16:9']) {
      const instr = buildAdaptiveImageRenderGridInstruction({ panelCount: 2, aspectRatio: ratio });
      expect(instr).toContain('DO NOT draw any panel numbers');
      expect(instr).not.toContain('Place only a tiny discreet number');
    }
    const spec2 = resolveEffectivePanelSpec({
      mode: '2',
      categoryId: 'satisfying-restoration',
      duration: '10s',
    });
    expect(spec2.gridLayout.panel_numbers).toContain('strictly NONE');
  });

  it('splits side-by-side and stacked keyframe sheets while trimming the white divider and outer margins', () => {
    expect(resolveKeyframeSheetLayout('9:16')).toBe('side_by_side');
    expect(resolveKeyframeSheetLayout('1:1')).toBe('side_by_side');
    expect(resolveKeyframeSheetLayout('16:9')).toBe('stacked');

    const sideData = buildSyntheticSheet({
      width: 300,
      height: 200,
      layout: 'side_by_side',
      margin: 6,
      dividerFrom: 148,
      dividerTo: 152,
    });
    const side = computeKeyframeCropRects({ data: sideData, width: 300, height: 200, layout: 'side_by_side' });
    expect(side.dividerDetected).toBe(true);
    expect(side.start.x).toBeGreaterThanOrEqual(6);
    expect(side.start.x + side.start.width).toBeLessThanOrEqual(148);
    expect(side.end.x).toBeGreaterThan(152);
    expect(side.end.x + side.end.width).toBeLessThanOrEqual(294);
    expect(side.start.y).toBeGreaterThanOrEqual(6);
    expect(side.start.y + side.start.height).toBeLessThanOrEqual(194);

    const stackData = buildSyntheticSheet({
      width: 200,
      height: 300,
      layout: 'stacked',
      margin: 0,
      dividerFrom: 149,
      dividerTo: 151,
    });
    const stack = computeKeyframeCropRects({ data: stackData, width: 200, height: 300, layout: 'stacked' });
    expect(stack.dividerDetected).toBe(true);
    expect(stack.start.y).toBe(0);
    expect(stack.start.y + stack.start.height).toBeLessThanOrEqual(149);
    expect(stack.end.y).toBeGreaterThan(151);
    expect(stack.end.y + stack.end.height).toBe(300);
    expect(stack.start.width).toBe(200);
  });
});
