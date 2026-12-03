// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  FASHION_3QV_CREDIT_COSTS,
  STUDIO_3QV_CREDIT_COST,
  STUDIO_3QV_PRODUCT_CATEGORIES,
  STUDIO_3QV_BACKGROUND_OPTIONS,
  STUDIO_3QV_POSE_STYLES,
  STUDIO_3QV_ASPECT_RATIOS,
  resolveStudio3qvSize,
  parseImageDataUrlToBlob,
  buildFashion3QuarterViewPrompt,
  generateFashion3QuarterViewImage,
} from '../lib/flowstoryboard/fashion-studio.mjs';
import { calculateActionCredits } from '../stores/subscription-store';

describe('Fashion Studio — OUTFIT 3 QUARTER VIEW (fashion-studio.mjs)', () => {
  it('defines exact credit costs (12 Medium, 32 High) matching calculateActionCredits', () => {
    expect(FASHION_3QV_CREDIT_COSTS.medium).toBe(12);
    expect(FASHION_3QV_CREDIT_COSTS.high).toBe(32);

    expect(calculateActionCredits('fashion_3qv_medium').totalCost).toBe(12);
    expect(calculateActionCredits('fashion_3qv_high').totalCost).toBe(32);
  });

  it('builds verbatim OUTFIT 3 QUARTER VIEW prompt for custom face and gallery model modes', () => {
    const customPrompt = buildFashion3QuarterViewPrompt({
      faceMode: 'custom',
      hasFaceImage: true,
      outfitNotes: 'Keep pearl buttons visible',
    });
    expect(customPrompt).toContain('OUTFIT 3 QUARTER VIEW');
    expect(customPrompt).toContain('PURE SOLID WHITE background (#FFFFFF)');
    expect(customPrompt).toContain('Reference Image 1 (attached first): Character FACE reference');
    expect(customPrompt).toContain('Reference Image 2 (attached second): OUTFIT / DRESS reference');
    expect(customPrompt).toContain('Keep pearl buttons visible');

    const galleryPrompt = buildFashion3QuarterViewPrompt({
      faceMode: 'gallery',
      galleryModelId: 'f_01',
      hasFaceImage: false,
    });
    expect(galleryPrompt).toContain('Aira');
    expect(galleryPrompt).toContain('OUTFIT / DRESS reference');

    // Non-fashion / universal product categories supported by Product & Model 3-Quarter View Studio
    expect(STUDIO_3QV_PRODUCT_CATEGORIES.map((c) => c.id)).toContain('skincare');
    const skincarePrompt = buildFashion3QuarterViewPrompt({
      faceMode: 'custom',
      hasFaceImage: true,
      productCategory: 'skincare',
      productName: 'Glow Serum 30ml',
      outfitNotes: 'Hold serum near chest, keep BPOM label crisp',
    });
    expect(skincarePrompt).toContain('OUTFIT 3 QUARTER VIEW');
    expect(skincarePrompt).toContain('PHYSICAL / NON-FASHION UNIVERSAL PRODUCT');
    expect(skincarePrompt).toContain('PRECISION INTEGRATION LOCK');
    expect(skincarePrompt).toContain('Glow Serum 30ml');
    expect(skincarePrompt).toContain('Hold serum near chest, keep BPOM label crisp');
  });

  it('parses valid base64 data URLs and rejects invalid image inputs', () => {
    const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
    const parsed = parseImageDataUrlToBlob(samplePng);
    expect(parsed).not.toBeNull();
    expect(parsed.mimeType).toBe('image/png');
    expect(parsed.ext).toBe('png');
    expect(parsed.blob.size).toBeGreaterThan(0);

    expect(parseImageDataUrlToBlob('')).toBeNull();
    expect(parseImageDataUrlToBlob('data:text/plain;base64,SGVsbG8=')).toBeNull();
  });

  it('calls /v1/responses with gpt-6.1-terra and image_generation tool without silent fallback on 404', async () => {
    const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
    const seenCalls = [];
    const mockFetch = async (url, init) => {
      const body = JSON.parse(init.body);
      seenCalls.push({
        url,
        model: body.model,
        reasoning: body.reasoning,
        temperature: body.temperature,
        toolChoice: body.tool_choice,
        tool: body.tools?.[0],
        imageInputs: body.input?.[0]?.content?.filter((c) => c.type === 'input_image') || [],
      });
      return new Response(
        JSON.stringify({
          output: [
            {
              type: 'image_generation_call',
              status: 'completed',
              result: 'ZmFrZV9wbmdfcmVzdWx0',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const res = await generateFashion3QuarterViewImage({
      faceImage: samplePng,
      outfitImage: samplePng,
      faceMode: 'custom',
      quality: 'medium',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(seenCalls).toHaveLength(1);
    expect(seenCalls[0].url).toBe('https://api.openai.com/v1/responses');
    expect(seenCalls[0].model).toBe('gpt-6.1-terra');
    expect(seenCalls[0].reasoning).toEqual({ effort: 'none' });
    expect(seenCalls[0].temperature).toBe(0.15);
    expect(seenCalls[0].toolChoice).toEqual({ type: 'image_generation' });
    expect(seenCalls[0].tool).toEqual({
      type: 'image_generation',
      action: 'edit',
      size: '1536x1024',
      quality: 'medium',
      output_format: 'png',
    });
    expect('model' in seenCalls[0].tool).toBe(false);
    expect('input_fidelity' in seenCalls[0].tool).toBe(false);
    expect(seenCalls[0].imageInputs).toHaveLength(2);
    expect(res.ok).toBe(true);
    expect(res.imageDataUrl).toBe('data:image/png;base64,ZmFrZV9wbmdfcmVzdWx0');
    expect(res.creditsCost).toBe(12);

    const errCalls = [];
    const mock404Fetch = async (url) => {
      errCalls.push(url);
      return new Response(JSON.stringify({ error: { message: 'Model not available' } }), { status: 404 });
    };
    const errRes = await generateFashion3QuarterViewImage({
      faceImage: samplePng,
      outfitImage: samplePng,
      faceMode: 'custom',
      apiKey: 'sk-test-123',
      fetchImpl: mock404Fetch,
    });
    expect(errCalls).toHaveLength(1);
    expect(errRes.ok).toBe(false);
    expect(errRes.status).toBe(404);
    expect(errRes.error).toBe('Model not available');
  });

  it('forwards visionTemperature when reasoning is none and omits unsupported input_fidelity', async () => {
    const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
    const captured = [];
    const mockFetch = async (_url, init) => {
      const body = JSON.parse(init.body);
      captured.push({
        temperature: body.temperature,
        hasFidelity: 'input_fidelity' in (body.tools?.[0] || {}),
      });
      return new Response(
        JSON.stringify({ output: [{ type: 'image_generation_call', result: 'ZmFrZV9wbmdfcmVzdWx0' }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    await generateFashion3QuarterViewImage({
      faceImage: samplePng,
      outfitImage: samplePng,
      faceMode: 'custom',
      visionTemperature: 0.15,
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    await generateFashion3QuarterViewImage({
      faceImage: samplePng,
      outfitImage: samplePng,
      faceMode: 'custom',
      visionTemperature: 0.55,
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(captured).toEqual([
      { temperature: 0.15, hasFidelity: false },
      { temperature: 0.55, hasFidelity: false },
    ]);
  });

  it('sends both Image 1 (FACE) and Image 2 (Outfit) when gallery model portrait is provided or fetched', async () => {
    const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
    let capturedImageCount = 0;
    let capturedPrompt = '';
    const mockFetch = async (url, init) => {
      if (String(url).includes('/previews/models/f_04.jpg')) {
        return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 });
      }
      const body = JSON.parse(init.body);
      const parts = body.input?.[0]?.content || [];
      capturedImageCount = parts.filter((p) => p.type === 'input_image').length;
      capturedPrompt = parts.find((p) => p.type === 'input_text')?.text || '';
      return new Response(
        JSON.stringify({ output: [{ type: 'image_generation_call', result: 'ZmFrZV9wbmdfcmVzdWx0' }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const res = await generateFashion3QuarterViewImage({
      outfitImage: samplePng,
      faceMode: 'gallery',
      galleryModelId: 'f_04',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(res.ok).toBe(true);
    expect(capturedImageCount).toBe(2);
    expect(capturedPrompt).toContain('Rania');
    expect(capturedPrompt).toContain('Reference Image 1 (attached first)');
  });

  it('uses overridden gallery model data URL portrait and custom anchor when models array is passed', async () => {
    const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
    let capturedImageCount = 0;
    let capturedPrompt = '';
    const mockFetch = async (_url, init) => {
      const body = JSON.parse(init.body);
      const parts = body.input?.[0]?.content || [];
      capturedImageCount = parts.filter((p) => p.type === 'input_image').length;
      capturedPrompt = parts.find((p) => p.type === 'input_text')?.text || '';
      return new Response(
        JSON.stringify({ output: [{ type: 'image_generation_call', result: 'ZmFrZV9wbmdfcmVzdWx0' }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const res = await generateFashion3QuarterViewImage({
      outfitImage: samplePng,
      faceMode: 'gallery',
      galleryModelId: 'f_01',
      models: [
        {
          id: 'f_01',
          label: 'Nadia — Custom Indonesian Hijab',
          gender: 'Female',
          genderLabel: 'Wanita',
          hijab: true,
          previewImage: samplePng,
          appearanceAnchor: 'Nadia — custom Indonesian hijab face override',
        },
      ],
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(res.ok).toBe(true);
    expect(capturedImageCount).toBe(2);
    expect(capturedPrompt).toContain('Nadia — Custom Indonesian Hijab');
    expect(capturedPrompt).toContain('custom Indonesian hijab face override');
  });

  it('supports 7 background presets, 5 anti-stiffness pose styles, and 3 aspect ratios (wide, 16:9, 9:16) at flat 12 credits', async () => {
    expect(STUDIO_3QV_CREDIT_COST).toBe(12);
    expect(STUDIO_3QV_BACKGROUND_OPTIONS).toHaveLength(7);
    expect(STUDIO_3QV_POSE_STYLES).toHaveLength(5);
    expect(STUDIO_3QV_ASPECT_RATIOS.map((r) => [r.id, r.size])).toEqual([
      ['wide', '1536x1024'],
      ['16:9', '1536x864'],
      ['9:16', '864x1536'],
    ]);
    expect(resolveStudio3qvSize('16:9')).toBe('1536x864');
    expect(resolveStudio3qvSize('9:16')).toBe('864x1536');
    expect(resolveStudio3qvSize('wide')).toBe('1536x1024');

    const prompt916 = buildFashion3QuarterViewPrompt({
      faceMode: 'custom',
      productCategory: 'fnb',
      productName: 'Kopi Susu Gula Aren',
      backgroundId: 'cafe_timber',
      poseStyleId: 'candid_ugc',
      aspectRatio: '9:16',
    });
    expect(prompt916).toContain('VERTICAL 9:16 (864x1536)');
    expect(prompt916).toContain('TOP PANEL');
    expect(prompt916).toContain('MIDDLE PANEL');
    expect(prompt916).toContain('BOTTOM PANEL');
    expect(prompt916).toContain('artisan cafe studio environment');
    expect(prompt916).toContain('Strict Anti-Clone Rule');

    const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
    let capturedTool = null;
    const mockFetch = async (_url, init) => {
      const body = JSON.parse(init.body);
      capturedTool = body.tools?.[0] || null;
      return new Response(
        JSON.stringify({ output: [{ type: 'image_generation_call', result: 'ZmFrZV9wbmdfcmVzdWx0' }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const res916 = await generateFashion3QuarterViewImage({
      faceImage: samplePng,
      outfitImage: samplePng,
      aspectRatio: '9:16',
      backgroundId: 'luxury_dark',
      poseStyleId: 'editorial_confident',
      quality: 'high',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });
    expect(res916.ok).toBe(true);
    expect(res916.size).toBe('864x1536');
    expect(res916.aspectRatio).toBe('9:16');
    expect(res916.creditsCost).toBe(12);
    expect(capturedTool?.size).toBe('864x1536');
    expect(capturedTool?.quality).toBe('medium');
  });
});
