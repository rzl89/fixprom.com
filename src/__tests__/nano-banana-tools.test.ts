// @ts-nocheck
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  NANO_BANANA_CATEGORIES,
  AI_IMAGE_TOOLS_FLAGSHIP_COUNT,
  AI_IMAGE_TOOLS_TOTAL,
  NANO_BANANA_CATALOG_STATS,
  NANO_BANANA_LICENSE,
  NANO_BANANA_TOOLS,
} from '../data/nano-banana-tools.mjs';
import { getAiImageToolDisplay, getAiImageToolPreview } from '../data/ai-image-tools-meta';
import { AI_IMAGE_TOOL_INPUT_ASSIST } from '../data/ai-image-tools-placeholders';
import {
  generateNanoBananaImage,
  getNanoBananaTool,
  NANO_BANANA_CREDIT_COSTS,
  validateNanoBananaInput,
} from '../lib/flowstoryboard/nano-banana-engine.mjs';
import { buildNanoBananaPrompt, buildNanoBananaExternalPrompt } from '../lib/nano-banana/prompt-compiler.mjs';
import { buildAiImageToolExternalPrompt } from '../lib/ai-image-tool-external-prompts';
import { calculateActionCredits } from '../stores/subscription-store';
import { CONTENT_CATEGORIES } from '../context-engine';

const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';

describe('Nano Banana Prompt Studio — Image-to-Image catalog contracts', () => {
  it('exposes the exact 77-tool inventory and verifies every AI Image Tools preview asset', () => {
    expect(AI_IMAGE_TOOLS_FLAGSHIP_COUNT).toBe(4);
    expect(AI_IMAGE_TOOLS_TOTAL).toBe(77);
    expect(NANO_BANANA_CATALOG_STATS.total + AI_IMAGE_TOOLS_FLAGSHIP_COUNT).toBe(77);

    const previewMap = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'src/data/ai-image-tools-previews.json'), 'utf8')
    );
    expect(Object.keys(previewMap)).toHaveLength(73);
    for (const [previewId, previewUrl] of Object.entries(previewMap)) {
      const manifestAsset = path.resolve(process.cwd(), 'public', previewUrl.replace(/^\/+/, ''));
      expect(fs.existsSync(manifestAsset), 'Missing preview asset for ' + previewId).toBe(true);
    }
    for (const tool of NANO_BANANA_TOOLS) {
      const preview = getAiImageToolPreview(tool.id, tool.category);
      expect(preview.isCustomToolPreview, 'Tool is missing its dedicated preview: ' + tool.id).toBe(true);
      const assetPath = path.resolve(process.cwd(), 'public', preview.url.replace(/^\/+/, ''));
      expect(fs.existsSync(assetPath), 'Missing resolved tool preview for ' + tool.id).toBe(true);
    }

    const studioPreviewPaths = [
      'public/previews/fashion-3qv/outfit-3-quarter-view.jpg',
      'public/previews/packshot/luxury_dark.jpg',
      'public/previews/character-turnaround/character-turnaround-v3.jpg',
      'public/previews/ai-image-tools/product-brand.jpg',
    ];
    for (const assetPath of studioPreviewPaths) {
      expect(fs.existsSync(path.resolve(process.cwd(), assetPath)), 'Missing studio preview: ' + assetPath).toBe(true);
    }

    const catalogSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/tools/NanoBananaPromptStudio.tsx'),
      'utf8'
    );
    expect(catalogSource).toContain('searchTerms.every');
    expect(catalogSource).toContain('NANO_BANANA_CATEGORIES.map');
    expect(catalogSource).toContain('getAiImageToolPreview(tool.id, tool.category)');
    expect(catalogSource).not.toContain('contentCategory.thumbnailUrl');
    expect(catalogSource).not.toContain('selectedContentCategory.thumbnailUrl');
  });

  it('contains 73 unique curated Image-to-Image templates (68 required photo + 5 optional photo)', () => {
    expect(NANO_BANANA_TOOLS).toHaveLength(73);
    expect(new Set(NANO_BANANA_TOOLS.map((tool) => tool.id)).size).toBe(73);
    expect(NANO_BANANA_CATALOG_STATS).toMatchObject({
      total: 73,
      imageRequired: 68,
      imageOptional: 5,
      textOnly: 0,
    });
    expect(NANO_BANANA_CATEGORIES).toHaveLength(6);
    expect(NANO_BANANA_TOOLS.every((tool) => tool.inputSlots.length > 0)).toBe(true);
    expect(
      NANO_BANANA_TOOLS.filter((tool) => tool.inputMode === 'image_required').every((tool) =>
        tool.inputSlots.some((slot) => slot.required === true)
      )
    ).toBe(true);
    expect(
      NANO_BANANA_TOOLS.filter((tool) => tool.inputMode === 'image_optional').every((tool) =>
        tool.inputSlots.every((slot) => slot.required === false)
      )
    ).toBe(true);
  });

  it('provides unique tool-specific shadow placeholders and input guides across all 73 tools', () => {
    const placeholdersId = new Set();
    const placeholdersEn = new Set();
    for (const tool of NANO_BANANA_TOOLS) {
      expect(AI_IMAGE_TOOL_INPUT_ASSIST[tool.id]).toBeDefined();
      const displayId = getAiImageToolDisplay(tool, 'id');
      const displayEn = getAiImageToolDisplay(tool, 'en');
      expect(displayId.placeholder.startsWith('Contoh: ')).toBe(true);
      expect(displayEn.placeholder.startsWith('Example: ')).toBe(true);
      expect(displayId.inputGuide.length).toBeGreaterThan(15);
      expect(displayEn.inputGuide.length).toBeGreaterThan(15);
      placeholdersId.add(displayId.placeholder);
      placeholdersEn.add(displayEn.placeholder);
    }
    expect(placeholdersId.size).toBe(73);
    expect(placeholdersEn.size).toBe(73);
  });

  it('retains per-template source attribution and CC BY 4.0 notice', () => {
    expect(NANO_BANANA_LICENSE.url).toBe('https://creativecommons.org/licenses/by/4.0/');
    expect(NANO_BANANA_TOOLS.every((tool) => tool.source.url.startsWith('https://'))).toBe(true);
    expect(NANO_BANANA_TOOLS.every((tool) => tool.source.license === 'CC BY 4.0')).toBe(true);
  });

  it('maps every retained template to a valid primary and related Fixprom content category', () => {
    const validCategoryIds = new Set(CONTENT_CATEGORIES.map((category) => category.id));
    for (const tool of NANO_BANANA_TOOLS) {
      expect(validCategoryIds.has(tool.primaryContentCategory)).toBe(true);
      expect(Array.isArray(tool.relatedContentCategories)).toBe(true);
      expect(tool.relatedContentCategories.every((id) => validCategoryIds.has(id))).toBe(true);
      expect(tool.relatedContentCategories).not.toContain(tool.primaryContentCategory);
    }
  });

  it('keeps consolidated creative modes selectable with their original prompts and source attribution', () => {
    const expected = [
      ['product-9-panel-campaign-storyboard', ['dynamic_splash', 'hero_moody_splash', 'storyboard_sequence']],
      ['product-flat-lay-studio', ['clean-flatlay', 'ingredient-flatlay']],
      ['brand-logo-sculpture-studio', ['ice', 'cloud', 'soap', 'monument']],
      ['food-commercial-hero-studio', ['cinematic', 'commercial']],
      ['fashion-editorial-poster', ['high-fashion', 'social-editorial']],
    ];
    for (const [toolId, variants] of expected) {
      const tool = NANO_BANANA_TOOLS.find((item) => item.id === toolId);
      expect(tool?.variants?.map((variant) => variant.id)).toEqual(variants);
      expect(tool?.variants?.every((variant) =>
        variant.promptTemplate.length > 50 &&
        variant.source.url.startsWith('https://') &&
        variant.source.license === 'CC BY 4.0'
      )).toBe(true);
    }
  });

  it('removes superseded duplicate tool IDs from the canonical catalog', () => {
    const removed = [
      'product-reference-9-panel-storyboard',
      'product-ingredient-flat-lay',
      'cloud-shaped-brand-logo',
      'logo-to-soap-sculpture-generator',
      'monumental-3d-brand-sculpture',
      'hyper-realistic-commercial-food-photography',
      'fashion-social-editorial-poster',
    ];
    const ids = new Set(NANO_BANANA_TOOLS.map((tool) => tool.id));
    for (const id of removed) expect(ids.has(id)).toBe(false);
  });

  it('keeps the agreed image-generation credit costs in sync with the shared calculator', () => {
    expect(NANO_BANANA_CREDIT_COSTS).toEqual({ medium: 15, high: 40 });
    expect(calculateActionCredits('nano_banana_medium').totalCost).toBe(15);
    expect(calculateActionCredits('nano_banana_high').totalCost).toBe(40);
  });
});

describe('AI Image Tools — external model copy prompts', () => {
  it('compiles complete English external prompts for all 73 Nano Banana templates', () => {
    expect(NANO_BANANA_TOOLS).toHaveLength(73);
    for (const tool of NANO_BANANA_TOOLS) {
      const prompt = buildNanoBananaExternalPrompt({
        tool,
        variantId: tool.variants?.[0]?.id || '',
        userBrief: 'Keep the main subject consistent with the attached reference.',
        aspectRatio: '4:5',
      });
      expect(prompt, tool.id).toContain('READY-TO-PASTE PROMPT FOR AN EXTERNAL AI IMAGE MODEL');
      expect(prompt, tool.id).toContain('EXTERNAL PLATFORM IMAGE ATTACHMENT GUIDE');
      expect(prompt, tool.id).toContain(tool.title);
      expect(prompt, tool.id).toContain('Generate the requested image directly');
      expect(prompt.length, tool.id).toBeGreaterThan(500);
      for (const slot of tool.inputSlots) {
        expect(prompt, tool.id + ':' + slot.id).toContain(slot.label);
      }
    }
  });

  it('builds the three flagship studio prompts with their correct reference-image mapping', () => {
    const outfit = buildAiImageToolExternalPrompt('outfit-3-quarter-view');
    expect(outfit).toContain('Reference Image 1 — Person / Face');
    expect(outfit).toContain('Reference Image 2 — Outfit / Garment');
    expect(outfit).toContain('OUTFIT 3 QUARTER VIEW');

    const packshot = buildAiImageToolExternalPrompt('product-packshot-studio-v3');
    expect(packshot).toContain('Reference Image 1–4 — Product views');
    expect(packshot).toContain('PRODUCT IDENTITY LOCK');
    expect(packshot).toContain('NEGATIVE PROMPT');

    const turnaround = buildAiImageToolExternalPrompt('character-turnaround-studio-v3');
    expect(turnaround).toContain('Reference Image 1 — Character identity');
    expect(turnaround).toContain('COMPLETE ALL-IN-ONE PRODUCTION SHEET LAYOUT');
    expect(turnaround).toContain('NEGATIVE PROMPT');

    const productAd = buildAiImageToolExternalPrompt('product-ad-storyboard', { aspectRatio: '16:9', stylePreset: 'minimalist-studio' });
    expect(productAd).toContain('Reference Image 1 — Product A');
    expect(productAd).toContain('Reference Image 2 — Product B');
    expect(productAd).toContain('ONE universal two-product advertising prompt preset');
    expect(productAd).toContain('Minimalist Studio');
    expect(productAd).toContain('exactly 2 columns × 3 rows');
    expect(productAd).toContain('16:9');
    expect(productAd).not.toContain('protein milk');
    expect(productAd).not.toContain('iced coffee');
  });

  it('provides a ready-to-paste external prompt for every one of the 77 catalog IDs', () => {
    const ids = [
      ...NANO_BANANA_TOOLS.map((tool) => tool.id),
      'outfit-3-quarter-view',
      'product-packshot-studio-v3',
      'character-turnaround-studio-v3',
      'product-ad-storyboard',
    ];
    expect(ids).toHaveLength(77);
    expect(new Set(ids).size).toBe(77);
    for (const id of ids) {
      const prompt = buildAiImageToolExternalPrompt(id);
      expect(prompt, id).toContain('READY-TO-PASTE PROMPT FOR AN EXTERNAL AI IMAGE MODEL');
      expect(prompt.length, id).toBeGreaterThan(500);
    }
  });

  it('wires first-copy billing and both catalog/detail copy controls', () => {
    const componentPaths = [
      'src/components/tools/NanoBananaPromptStudio.tsx',
      'src/pages/tools-page.tsx',
      'src/components/tools/PackshotStudioWorkspace.tsx',
      'src/components/tools/CharacterTurnaroundWorkspace.tsx',
    ];
    for (const filePath of componentPaths) {
      const content = fs.readFileSync(path.resolve(process.cwd(), filePath), 'utf8');
      expect(content, filePath).toContain('copyAiImageToolPromptOnce');
      expect(content, filePath).toContain('copy_ai_image_tool_prompt');
      expect(content, filePath).not.toContain('Lihat Prompt');
      expect(content, filePath).not.toContain('Sembunyikan Prompt');
      expect(content, filePath).not.toContain('showPromptPreview');
      expect(content, filePath).not.toContain('setShowPrompt');
      expect(content, filePath).not.toContain('Compiled English System Prompt');
    }

    const migrationPath = path.resolve(
      process.cwd(),
      'supabase/migrations/20261213094937_ai_image_tool_prompt_copy_credits.sql'
    );
    const migration = fs.readFileSync(migrationPath, 'utf8');
    expect(migration).toContain('primary key (user_id, tool_id)');
    expect(migration).toContain('claim_ai_image_tool_prompt_copy');
    expect(migration).toContain('INSUFFICIENT_CREDITS');
    expect(migration).toContain("action_type");
    expect(migration).toContain('private.claim_ai_image_tool_prompt_copy_internal');
    expect(migration).toContain('security invoker');
    expect(migration).toContain('set search_path = pg_catalog, auth');
  });
});

describe('Nano Banana Prompt Studio — validation and generation', () => {
  it('rejects an image-required tool when the reference image is missing, including converted tools', () => {
    const selfieTool = getNanoBananaTool('cinematic-selfie-identity-lock');
    expect(validateNanoBananaInput({ tool: selfieTool, referenceImages: [] })).toMatchObject({
      ok: false,
      reason: 'MISSING_REFERENCE_IMAGE',
    });

    const convertedTool = getNanoBananaTool('motion-blur-silhouette-photography');
    expect(validateNanoBananaInput({ tool: convertedTool, referenceImages: [] })).toMatchObject({
      ok: false,
      reason: 'MISSING_REFERENCE_IMAGE',
    });
    // Optional description is valid when required image is uploaded
    expect(
      validateNanoBananaInput({
        tool: convertedTool,
        userBrief: '',
        referenceImages: [{ slotId: 'person', dataUrl: SAMPLE_PNG }],
      }).ok
    ).toBe(true);
  });

  it('supports optional-reference tools (map/world/UI) both with and without an uploaded image', async () => {
    const mapTool = getNanoBananaTool('3d-country-travel-guide');
    expect(mapTool.inputMode).toBe('image_optional');

    // Neither photo nor brief -> rejected
    expect(validateNanoBananaInput({ tool: mapTool, userBrief: '', referenceImages: [] })).toMatchObject({
      ok: false,
      reason: 'MISSING_USER_BRIEF',
    });

    // Brief only (no photo) -> action=generate
    const generateCalls = [];
    const mockFetchGenerate = async (url, init) => {
      generateCalls.push({ url, body: JSON.parse(init.body) });
      return new Response(
        JSON.stringify({
          output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const resWithoutPhoto = await generateNanoBananaImage({
      toolId: '3d-country-travel-guide',
      userBrief: 'Negara: INDONESIA (Pulau Bali) dengan Pura Ulun Danu & sawah Ubud.',
      referenceImages: [],
      aspectRatio: '9:16',
      quality: 'medium',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetchGenerate,
    });
    expect(resWithoutPhoto.ok).toBe(true);
    expect(generateCalls[0].body.tools[0].action).toBe('generate');

    // Photo uploaded (even with empty brief) -> action=edit
    const editCalls = [];
    const mockFetchEdit = async (url, init) => {
      editCalls.push({ url, body: JSON.parse(init.body) });
      return new Response(
        JSON.stringify({
          output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const resWithPhoto = await generateNanoBananaImage({
      toolId: '3d-country-travel-guide',
      userBrief: '',
      referenceImages: [{ slotId: 'scene', dataUrl: SAMPLE_PNG }],
      aspectRatio: '4:5',
      quality: 'medium',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetchEdit,
    });
    expect(resWithPhoto.ok).toBe(true);
    expect(editCalls[0].body.tools[0].action).toBe('edit');
  });

  it('builds a combined English prompt with Image-to-Image override, customization, ratio and reference slot map', () => {
    const tool = getNanoBananaTool('pizza-cheese-pull-macro');
    const prompt = buildNanoBananaPrompt({
      tool,
      userBrief: 'Martabak mozzarella lumer di piring kayu hangat.',
      aspectRatio: '4:5',
      referenceImages: [{ slotId: 'food', dataUrl: SAMPLE_PNG }],
    });
    expect(prompt).toContain('Fixprom Universal Image Generation Engine');
    expect(prompt).toContain('CRITICAL IMAGE-TO-IMAGE OVERRIDE');
    expect(prompt).toContain('Food / Dish Reference: an image is attached for this slot');
    expect(prompt).toContain('Martabak mozzarella lumer');
    expect(prompt).toContain('REQUESTED ASPECT RATIO: 4:5');
  });

  it('compiles the selected visual variation rather than the merged tool default', () => {
    const tool = getNanoBananaTool('brand-logo-sculpture-studio');
    const prompt = buildNanoBananaPrompt({
      tool,
      variantId: 'cloud',
      userBrief: 'Pertahankan bentuk logo Fixprom.',
      aspectRatio: '1:1',
      referenceImages: [{ slotId: 'logo', dataUrl: SAMPLE_PNG }],
    });
    expect(prompt).toContain('SELECTED VISUAL VARIATION: Cloud-Shaped Logo');
    expect(prompt).toContain('cloud');
    expect(prompt).toContain('Pertahankan bentuk logo Fixprom.');
  });

  it('passes the selected visual variant through the generation engine', async () => {
    const result = await generateNanoBananaImage({
      toolId: 'brand-logo-sculpture-studio',
      variantId: 'cloud',
      userBrief: 'Pertahankan bentuk dan warna logo Fixprom.',
      referenceImages: [{ slotId: 'logo', dataUrl: SAMPLE_PNG }],
      aspectRatio: '1:1',
      quality: 'medium',
      apiKey: 'sk-test-123',
      fetchImpl: async () => new Response(
        JSON.stringify({
          output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      ),
    });
    expect(result.ok).toBe(true);
    expect(result.variantId).toBe('cloud');
    expect(result.promptUsed).toContain('SELECTED VISUAL VARIATION: Cloud-Shaped Logo');
  });

  it('calls image_generation with action=edit and the required reference for image-to-image templates', async () => {
    const calls = [];
    const mockFetch = async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return new Response(
        JSON.stringify({
          output: [{ type: 'image_generation_call', status: 'completed', result: 'cGFja3Nob3RfcG5n' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const result = await generateNanoBananaImage({
      toolId: 'cinematic-selfie-identity-lock',
      userBrief: 'Preserve the face and use a warm editorial mood.',
      referenceImages: [{ slotId: 'person', dataUrl: SAMPLE_PNG }],
      aspectRatio: '4:5',
      quality: 'high',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].body.tools[0].action).toBe('edit');
    expect(calls[0].body.input[0].content.filter((part) => part.type === 'input_image')).toHaveLength(1);
    expect(result.ok).toBe(true);
    expect(result.creditsCost).toBe(40);
  });
});
