// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  FASHION_3QV_CREDIT_COSTS,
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

  it('calls /v1/images/edits with multipart image[] and falls back cleanly on 404', async () => {
    const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
    const seenModels = [];
    const mockFetch = async (_url, init) => {
      const form = init.body;
      const model = form.get('model');
      seenModels.push({
        model,
        size: form.get('size'),
        quality: form.get('quality'),
        imagesCount: form.getAll('image[]').length,
        hasFidelity: form.has('input_fidelity'),
      });
      if (model === 'gpt-image-1.5') {
        return new Response(JSON.stringify({ error: { message: 'Unsupported' } }), { status: 404 });
      }
      return new Response(
        JSON.stringify({
          data: [{ b64_json: 'ZmFrZV9wbmdfcmVzdWx0' }],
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

    expect(seenModels).toHaveLength(2);
    expect(seenModels[0]).toEqual({
      model: 'gpt-image-1.5',
      size: '1536x1024',
      quality: 'medium',
      imagesCount: 2,
      hasFidelity: true,
    });
    expect(seenModels[1]).toEqual({
      model: 'gpt-image-2.5-sunburst',
      size: '1536x1024',
      quality: 'medium',
      imagesCount: 2,
      hasFidelity: false,
    });
    expect(res.ok).toBe(true);
    expect(res.imageDataUrl).toBe('data:image/png;base64,ZmFrZV9wbmdfcmVzdWx0');
    expect(res.creditsCost).toBe(12);
  });

  it('maps visionTemperature to input_fidelity high (<=0.35) and low (>0.35)', async () => {
    const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
    const fidelities = [];
    const mockFetch = async (_url, init) => {
      fidelities.push(init.body.get('input_fidelity'));
      return new Response(
        JSON.stringify({ data: [{ b64_json: 'ZmFrZV9wbmdfcmVzdWx0' }] }),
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

    expect(fidelities).toEqual(['high', 'low']);
  });

  it('sends both Image 1 (FACE) and Image 2 (Outfit) when gallery model portrait is provided or fetched', async () => {
    const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
    let capturedImageCount = 0;
    let capturedPrompt = '';
    const mockFetch = async (url, init) => {
      if (String(url).includes('/previews/models/f_04.jpg')) {
        return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 });
      }
      capturedImageCount = init.body.getAll('image[]').length;
      capturedPrompt = init.body.get('prompt');
      return new Response(
        JSON.stringify({ data: [{ b64_json: 'ZmFrZV9wbmdfcmVzdWx0' }] }),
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
      capturedImageCount = init.body.getAll('image[]').length;
      capturedPrompt = init.body.get('prompt');
      return new Response(
        JSON.stringify({ data: [{ b64_json: 'ZmFrZV9wbmdfcmVzdWx0' }] }),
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
});
