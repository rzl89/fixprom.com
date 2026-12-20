// @ts-nocheck
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { computeGridPanelCropRects } from '../lib/keyframe-splitter';
import {
  buildAdaptiveImageRenderGridInstruction,
  resolveEffectivePanelSpec,
} from '../lib/flowstoryboard/adaptive-panel-engine.mjs';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { buildPanelTimelineSpec, allocateVoiceoverAcrossPanels } from '../lib/flowstoryboard/video-duration.mjs';
import { DEFAULT_CATEGORY_PROMPTS } from '../lib/flowstoryboard/category-defaults.mjs';

function makeSyntheticGridRgba({
  width,
  height,
  cols,
  rows,
  gutterWidth = 8,
  outerMargin = 6,
}) {
  const data = new Uint8ClampedArray(width * height * 4);
  // Fill dark colored scene cells by default
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 90;
    data[i + 1] = 75;
    data[i + 2] = 70;
    data[i + 3] = 255;
  }
  const paintWhitePixel = (x, y) => {
    const idx = (y * width + x) * 4;
    data[idx] = 255;
    data[idx + 1] = 255;
    data[idx + 2] = 255;
    data[idx + 3] = 255;
  };
  // Outer white borders
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < outerMargin; x++) paintWhitePixel(x, y);
    for (let x = width - outerMargin; x < width; x++) paintWhitePixel(x, y);
  }
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < outerMargin; y++) paintWhitePixel(x, y);
    for (let y = height - outerMargin; y < height; y++) paintWhitePixel(x, y);
  }
  // Vertical gutters
  for (let c = 1; c < cols; c++) {
    const cx = Math.round((width * c) / cols);
    for (let dx = -Math.floor(gutterWidth / 2); dx <= Math.floor(gutterWidth / 2); dx++) {
      const gx = cx + dx;
      if (gx >= 0 && gx < width) {
        for (let y = 0; y < height; y++) paintWhitePixel(gx, y);
      }
    }
  }
  // Horizontal gutters
  for (let r = 1; r < rows; r++) {
    const cy = Math.round((height * r) / rows);
    for (let dy = -Math.floor(gutterWidth / 2); dy <= Math.floor(gutterWidth / 2); dy++) {
      const gy = cy + dy;
      if (gy >= 0 && gy < height) {
        for (let x = 0; x < width; x++) paintWhitePixel(x, gy);
      }
    }
  }
  return data;
}

describe('Anti-Glitch Storyboard Grid Cropper & Affiliate I2V Guardrails', () => {
  it('detects outer borders & internal white gutters across 4, 6, 8, and 9 panel grids cleanly', () => {
    for (const cfg of [
      { panelCount: 4, cols: 2, rows: 2, width: 400, height: 600 },
      { panelCount: 6, cols: 2, rows: 3, width: 400, height: 600 },
      { panelCount: 8, cols: 2, rows: 4, width: 400, height: 800 },
      { panelCount: 9, cols: 3, rows: 3, width: 600, height: 600 },
    ]) {
      const data = makeSyntheticGridRgba(cfg);
      const rects = computeGridPanelCropRects({
        data,
        width: cfg.width,
        height: cfg.height,
        panelCount: cfg.panelCount,
      });

      expect(rects).toHaveLength(cfg.panelCount);
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i].rect;
        expect(r.width).toBeGreaterThan(80);
        expect(r.height).toBeGreaterThan(80);
        // Verify center pixel of each cropped rectangle is colored scene content (not white gutter)
        const midX = r.x + Math.floor(r.width / 2);
        const midY = r.y + Math.floor(r.height / 2);
        const pIdx = (midY * cfg.width + midX) * 4;
        expect(data[pIdx]).toBe(90);
        // Verify edges also fall inside non-white pixels (white gutters stripped cleanly)
        const topLeftIdx = (r.y * cfg.width + r.x) * 4;
        expect(data[topLeftIdx]).toBe(90);
      }
    }
  });

  it('enforces zero corner panel numbers and mirror-free backgrounds on affiliate-marketing image rendering', () => {
    const spec4 = resolveEffectivePanelSpec({
      mode: 'auto',
      categoryId: 'affiliate-marketing',
      duration: '15s',
      isAdOrAffiliate: true,
    });
    expect(spec4.panelCount).toBe(4);
    expect(spec4.gridLayout.panel_numbers).toContain('zero panel numbers');
    expect(spec4.negativeGridGuardrails).toContain('corner number badges');

    const gridInst4 = buildAdaptiveImageRenderGridInstruction({
      panelCount: 4,
      aspectRatio: '9:16',
      categoryId: 'affiliate-marketing',
    });
    expect(gridInst4).toContain('STRICT ZERO-BADGE & ANTI-MIRROR-CLONE RULES');
    expect(gridInst4).toContain('ANTI-MIRROR-CLONE');
    expect(gridInst4).not.toContain('Place only a tiny discreet number');
  });

  it('keeps 15s 4-panel Affiliate closing panel VO alive with checkout CTA, off-camera macro VO, and anti-collage I2V guardrails', () => {
    const spec15 = buildPanelTimelineSpec(15, 4);
    expect(spec15.recommendedSpokenPanels).toEqual([1, 2, 3, 4]);
    expect(spec15.finalPanelWordLimit).toBeGreaterThan(0);

    const alloc = allocateVoiceoverAcrossPanels(
      [
        { rawVo: 'Gamis brokat ini jatuhnya super rapi pas dipakai.', faceVisible: true },
        { rawVo: 'Potongannya bikin siluet badan kelihatan lebih jenjang.', faceVisible: true },
        { rawVo: 'Detail lengan brokatnya halus dan nggak bikin gerah.', faceVisible: false },
        { rawVo: 'Biar nggak kehabisan warnanya, cek keranjang kuning sekarang.', faceVisible: true },
      ],
      spec15
    );
    expect(alloc.panelLines[0]).toBeTruthy();
    expect(alloc.panelLines[3]).toContain('keranjang kuning');

    const pkg = compileCanonicalStoryboardBlueprint(
      {
        planSummary: ['Affiliate showcase 15s'],
        characters: [
          {
            name: 'Nadia',
            role: 'Presenter Affiliate',
            appearance: 'Hijab motif netral, wajah ramah',
            clothing: 'Gamis brokat pink keunguan lembut',
            englishAnchor: 'Young Indonesian woman wearing soft dusty-pink brocade gamis dress and soft patterned hijab in a bright sunlit mirror-free studio.',
          },
        ],
        worldBible: {
          name: 'Studio Siang Polos Tanpa Cermin',
          description: 'Ruang studio terang dinding krem polos tanpa cermin latar.',
          englishEnvironment: 'Bright minimalist sunlit studio corner with plain warm cream plaster wall and linen curtain, zero mirrors.',
          colorPalette: ['#E8D6D8', '#F6F1EA'],
        },
        audioMood: { musicMood: 'Upbeat acoustic', sfxLayers: 'Soft fabric rustle' },
        scenes: [
          {
            sceneNumber: 1,
            beatTitle: 'Hook Produk',
            englishAction: 'Creator smiles with natural eye contact looking into camera while showing dress silhouette',
            voiceoverLine: 'Gamis brokat ini jatuhnya rapi banget pas dipakai.',
          },
          {
            sceneNumber: 2,
            beatTitle: 'Warna & Cutting',
            englishAction: 'Creator gently turns in three-quarter view showing full A-line skirt drape',
            voiceoverLine: 'Cutting-nya bikin kelihatan jenjang seharian.',
          },
          {
            sceneNumber: 3,
            beatTitle: 'Detail Lengan',
            englishAction: 'Macro close-up of wrist cuff and delicate floral brocade fabric cuff texture in hands',
            voiceoverLine: 'Detail lengan brokatnya halus dan adem dipakai.',
          },
          {
            sceneNumber: 4,
            beatTitle: 'Ajakan Checkout',
            englishAction: 'Creator faces camera confidently gesturing warmly toward bottom yellow basket CTA',
            voiceoverLine: 'Yuk langsung cekout di keranjang kuning sekarang.',
          },
        ],
      },
      {
        categoryId: 'affiliate-marketing',
        totalSec: 15,
        targetAspectRatio: '9:16',
        targetPanelCount: 4,
        isAdOrAffiliate: true,
        includeVoiceover: true,
      }
    );

    expect(pkg.videoPromptJson.source_image).toContain('One clean full-screen start frame per clip');
    expect(pkg.videoPromptJson.storyboard_reference_rule).toContain('never the contact sheet');
    expect(pkg.videoPromptJson.storyboard_reference_rule).toContain('row-major order');
    expect(pkg.videoPromptJson.storyboard_reference_rule).toContain('full-screen');
    expect(pkg.videoPromptJson.single_frame_i2v_rule).toContain('Never put a storyboard sheet');
    expect(pkg.videoPromptJson.negative_prompt).toContain('multi-panel collage grid');
    expect(pkg.videoPromptJson.negative_prompt).toContain('opening frame displaying the full storyboard grid');
    expect(pkg.videoPromptJson.negative_prompt).toContain('twin clone holding phone in mirror');
    expect(pkg.videoPromptJson.timeline[2].action).toContain('Off-Camera Voiceover');
    expect(pkg.videoPromptJson.timeline[3].audio).toContain('keranjang kuning');

    // A model-supplied Video JSON must receive the same mandatory grid-reference lock.
    const modelSuppliedBlueprint = {
      ...pkg,
      videoPromptJson: {
        ...pkg.videoPromptJson,
        task: 'legacy model-generated I2V task',
        source_image: 'legacy instruction: use uploaded grid as the first frame',
        single_frame_i2v_rule: 'Crop and upload each individual panel as a separate image.',
        storyboard_reference_rule: undefined,
        negative_prompt: 'legacy model negative prompt',
      },
    };
    const modelSuppliedPkg = compileCanonicalStoryboardBlueprint(modelSuppliedBlueprint, {
      categoryId: 'affiliate-marketing',
      totalSec: 15,
      targetAspectRatio: '9:16',
      targetPanelCount: 4,
      isAdOrAffiliate: true,
      includeVoiceover: true,
    });
    expect(modelSuppliedPkg.videoPromptJson.source_image).toContain('One clean full-screen start frame per clip');
    expect(modelSuppliedPkg.videoPromptJson.storyboard_reference_rule).toContain('never the contact sheet');
    expect(modelSuppliedPkg.videoPromptJson.single_frame_i2v_rule).toContain('Never put a storyboard sheet');
    expect(modelSuppliedPkg.videoPromptJson.negative_prompt).toContain('opening frame displaying the full storyboard grid');
  });

  it('bans mirror clones, collage animation, and stiff fashion translationese across defaults & UI cropper', () => {
    const aff = DEFAULT_CATEGORY_PROMPTS['affiliate-marketing'];
    expect(aff.visualGuidance.toLowerCase()).toContain('cermin');
    expect(aff.globalGuidance).toContain('lengan padu');
    expect(aff.negativePrompt).toContain('twin clone holding phone in mirror');

    const generateJs = readFileSync(resolve(process.cwd(), 'api/generate.js'), 'utf8');
    expect(generateJs).toContain('buildCategorySystemPrompt');
    expect(generateJs).toContain('resolveCategoryPrompt(categoryId');
    expect(generateJs).toContain('getCategoryNegativePrompt');

    const resultPanel = readFileSync(
      resolve(process.cwd(), 'src/components/studio/StoryboardResultPanel.tsx'),
      'utf8'
    );
    expect(resultPanel).toContain('splitStoryboardGridPanels');
    expect(resultPanel).toContain('Unduh Panel 1 (Frame Awal I2V)');
    expect(resultPanel).toContain('panelCount >= 4 && (');
    // The verbose affiliate instruction box was intentionally removed from the clean result page.
    expect(resultPanel).not.toContain('Satu Gambar Grid = Sumber Seluruh Adegan');

    const studioPage = readFileSync(
      resolve(process.cwd(), 'src/pages/idea-studio-page.tsx'),
      'utf8'
    );
    expect(studioPage).toContain("activeCategory.id !== 'affiliate-marketing' && (");
    expect(studioPage).not.toContain('Generate Naskah Voiceover AI');
    expect(studioPage).not.toContain('Generate ${ideaCount} Voiceover AI');
    expect(studioPage).toContain('voiceover secara otomatis dalam satu proses');
  });
});

describe('Nine-panel commercial audio', () => {
  it.each(['affiliate-marketing', 'product-story'])('keeps sparse %s speech in the same scenes, timeline and VO list', (categoryId) => {
    const scenes = Array.from({ length: 9 }, (_, i) => ({
      sceneNumber: i + 1,
      englishAction: 'Keep the right earbud visible in the presenter’s hand.',
      voiceoverLine: ({ 1: 'Lenovo Erazer XT80.', 6: 'Baterai 40 jam, IPX7.', 8: 'Cek keranjang sekarang.' })[i] || '',
    }));
    const pkg = compileCanonicalStoryboardBlueprint({ scenes }, {
      categoryId, totalSec: 15, targetPanelCount: 9, isAdOrAffiliate: true, includeVoiceover: true,
    });
    const lines = pkg.videoPromptJson.audio_design.voiceover.lines.map(({ line }) => line);
    expect(lines).toEqual(['Lenovo Erazer X T 8 0.', 'Cek keranjang sekarang.']);
    expect(pkg.scenes.map((sc) => sc.voiceoverLine).filter(Boolean)).toEqual(lines);
    expect(pkg.videoPromptJson.timeline[1].audio).toContain(lines[0]);
    expect(pkg.videoPromptJson.timeline[6].audio).toContain(lines[1]);
    expect(pkg.imagePromptJson.grid_layout.panel_numbers).toContain('zero panel numbers');
    expect(pkg.videoPromptJson.timeline[5].start_from).toContain('shot 5');
  });
});
