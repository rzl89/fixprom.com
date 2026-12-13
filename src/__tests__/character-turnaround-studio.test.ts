// @ts-nocheck
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  TURNAROUND_COMPANION_SHEETS,
  TURNAROUND_PURPOSES,
  TURNAROUND_QA_CHECKLIST,
  TURNAROUND_SINGLE_VIEWS,
  buildCanonExtractorSystemPrompt,
  buildTurnaroundJsonSpec,
  buildTurnaroundMasterPrompt,
  createEmptyCharacterCanon,
  formatCanonText,
} from '../lib/flowstoryboard/character-turnaround-studio.mjs';
import {
  computeSubjectBoundsFromRgba,
  extractPaletteFromRgba,
  rgbToHex,
} from '../lib/turnaround-canvas';
import { calculateActionCredits } from '../stores/subscription-store';
import { NANO_BANANA_TOOLS } from '../data/nano-banana-tools.mjs';
import { AI_IMAGE_TOOL_OUTCOMES } from '../data/ai-image-tools-outcomes';
import { getAiImageToolDisplay } from '../data/ai-image-tools-meta';

describe('Character Turnaround Studio v3 (Canon, 2-Track Generation, Companion Sheets & Canvas Tools)', () => {
  it('formats structured Character Canon and Canon Extractor prompt strictly from PDF v3 rules', () => {
    const canon = {
      ...createEmptyCharacterCanon('rina_kafe', 'v01'),
      typeApparentAge: 'Indonesian woman, mid 20s, slim athletic build',
      skinTone: 'Warm olive-tan (#D2A47E)',
      outfit: 'Blazer linen olive (#5A614D) | crisp cream blouse (#F6F1E8)',
      asymmetricMarks: 'Small mole on character LEFT cheekbone',
      backViewInference: 'Plain olive linen back panel with zero new logos or pockets',
      openQuestions: 'Check shoe color if full body cropped at ankles',
    };

    const text = formatCanonText(canon);
    expect(text).toContain('CHARACTER ID: rina_kafe');
    expect(text).toContain('CANON VERSION: v01');
    expect(text).toContain('BACK-VIEW INFERENCE: Plain olive linen back panel');
    expect(text).toContain('OPEN QUESTIONS / USER OVERRIDES');

    const extractorSys = buildCanonExtractorSystemPrompt({
      characterNotes: 'Back of jacket plain without print',
    });
    expect(extractorSys).toContain('LEFT and RIGHT MUST always mean the CHARACTER');
    expect(extractorSys).toContain('Back of jacket plain without print');
  });

  it('compiles Track 1 sheets (Standard, V1 3D, V2 Video AI V-1/V-2, V3 2D), Track 2 (C0..C4), and D1..D5 companions', () => {
    expect(TURNAROUND_PURPOSES.length).toBe(4);
    expect(TURNAROUND_SINGLE_VIEWS.map((v) => v.id)).toEqual(['C0', 'C1', 'C2', 'C3', 'C4']);
    expect(TURNAROUND_COMPANION_SHEETS.map((d) => d.id)).toEqual([
      'D1_expression',
      'D2_head',
      'D3_hands_props',
      'D5_costume_variant',
    ]);
    expect(TURNAROUND_QA_CHECKLIST.length).toBe(8);

    const std = buildTurnaroundMasterPrompt({ mode: 'track1_sheet', purposeId: 'standard_5view' });
    expect(std.viewCount).toBe(5);
    expect(std.aspectRatio).toBe('16:9');
    expect(std.promptText).toContain('#D9D9D9');
    expect(std.promptText).toContain('STRICTLY NO text, NO letters, NO view labels');

    const completeSheet = buildTurnaroundMasterPrompt({
      mode: 'track1_sheet',
      purposeId: 'complete_all_in_one',
    });
    expect(completeSheet.viewCount).toBe(5);
    expect(completeSheet.aspectRatio).toBe('16:9');
    expect(completeSheet.promptText).toContain('COMPANION STRIP');
    expect(completeSheet.promptText).toContain('4 head-and-shoulders facial expressions');
    expect(completeSheet.promptText).toContain('2 anatomical hand studies');

    const previewFile = path.resolve(
      process.cwd(),
      'public/previews/character-turnaround/character-turnaround-v3.jpg'
    );
    expect(fs.existsSync(previewFile)).toBe(true);

    const v1Tpose = buildTurnaroundMasterPrompt({
      mode: 'track1_sheet',
      purposeId: 'modeling_3d',
      useTpose: true,
    });
    expect(v1Tpose.viewCount).toBe(3);
    expect(v1Tpose.promptText).toContain('90° from torso');
    expect(v1Tpose.promptText).toContain('zero perspective distortion');

    const v2Expr = buildTurnaroundMasterPrompt({
      mode: 'track1_sheet',
      purposeId: 'video_ai_ref',
      videoSubMode: 'v2_expressions',
    });
    expect(v2Expr.viewCount).toBe(3);
    expect(v2Expr.viewLabels).toEqual(['NEUTRAL', 'GENTLE SMILE', 'SPEAKING']);

    const v3Anim = buildTurnaroundMasterPrompt({
      mode: 'track1_sheet',
      purposeId: 'animation_2d',
    });
    expect(v3Anim.promptText).toContain('Flat 2D character design sheet');
    expect(v3Anim.promptText).toContain('ZERO gradients');

    const c4 = buildTurnaroundMasterPrompt({ mode: 'track2_view', viewId: 'C4' });
    expect(c4.aspectRatio).toBe('4:5');
    expect(c4.promptText).toContain('NOT a mirror of the left profile');

    const d5 = buildTurnaroundMasterPrompt({
      mode: 'companion',
      companionId: 'D5_costume_variant',
      newOutfitSpec: 'Oversized charcoal hoodie (#202022) and white sneakers',
    });
    expect(d5.promptText).toContain('Oversized charcoal hoodie (#202022)');

    const jsonSpec = buildTurnaroundJsonSpec({ purposeId: 'modeling_3d', useTpose: true });
    expect(jsonSpec.meta.schema).toBe('fixprom_character_turnaround_v3');
    expect(jsonSpec.negative_prompt).toContain('mirrored asymmetric details');
  });

  it('extracts bounding box and dominant subject hex palette while skipping #D9D9D9 background pixels', () => {
    expect(rgbToHex(90, 97, 77)).toBe('#5A614D');

    // Create a 10x10 RGBA buffer with #D9D9D9 bg and a 4x4 colored character square at (3..6, 3..6)
    const width = 10;
    const height = 10;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        const isSubject = x >= 3 && x <= 6 && y >= 3 && y <= 6;
        rgba[i] = isSubject ? 90 : 217;
        rgba[i + 1] = isSubject ? 97 : 217;
        rgba[i + 2] = isSubject ? 77 : 217;
        rgba[i + 3] = 255;
      }
    }

    const bounds = computeSubjectBoundsFromRgba(rgba, width, height);
    expect(bounds.found).toBe(true);
    expect(bounds.left).toBe(3);
    expect(bounds.right).toBe(6);
    expect(bounds.top).toBe(3);
    expect(bounds.bottom).toBe(6);

    const swatches = extractPaletteFromRgba(rgba, 5);
    expect(swatches.length).toBe(1);
    expect(swatches[0].hex).toBe('#5A614D');
    expect(swatches[0].percent).toBe(100);
  });

  it('updates tools-page header (removes Gambar 1 description & updates the curated catalog count to 77 total tools) and wires credits', () => {
    const toolsPagePath = path.resolve(process.cwd(), 'src/pages/tools-page.tsx');
    const content = fs.readFileSync(toolsPagePath, 'utf8');
    expect(content).not.toContain('Pilih langsung dari 6 kategori visual (82 tools aktif)');
    expect(content).toContain('77 TOOLS');
    expect(content).toContain('31 KATEGORI KONTEN');
    expect(content).toContain('CharacterTurnaroundWorkspace');

    expect(calculateActionCredits('character_turnaround_canon', 0).totalCost).toBe(1);
    expect(calculateActionCredits('character_turnaround_medium', 0).totalCost).toBe(15);
    expect(calculateActionCredits('character_turnaround_high', 0).totalCost).toBe(40);
  });

  it('provides complete Indonesian & English outcome descriptions, use-cases, and input badges for all 73 curated catalog templates', () => {
    expect(NANO_BANANA_TOOLS.length).toBe(73);
    for (const tool of NANO_BANANA_TOOLS) {
      const outcome = AI_IMAGE_TOOL_OUTCOMES[tool.id];
      expect(outcome, `Missing outcome entry for ${tool.id}`).toBeDefined();
      expect(outcome.outputId.length).toBeGreaterThan(15);
      expect(outcome.bestForId.length).toBeGreaterThan(10);

      const displayId = getAiImageToolDisplay(tool, 'id');
      expect(displayId.inputBadge.label.length).toBeGreaterThan(3);
      expect(displayId.outputSummary).toBe(outcome.outputId);
      expect(displayId.bestFor).toBe(outcome.bestForId);
    }
  });
});
