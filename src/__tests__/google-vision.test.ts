// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  isSafeVisionImageSource,
  buildVisionImageInput,
  parseVisionAnnotation,
  analyzeImageWithGoogleVision,
  enrichVisionAttachments,
} from '../lib/flowstoryboard/google-vision.mjs';

describe('Google Cloud Vision API Helper (google-vision.mjs)', () => {
  it('validates safe data URLs and public HTTPS URLs while blocking SSRF targets', () => {
    expect(isSafeVisionImageSource('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isSafeVisionImageSource('https://cdn.fixprom.com/product.jpg')).toBe(true);

    expect(isSafeVisionImageSource('')).toBe(false);
    expect(isSafeVisionImageSource('http://cdn.fixprom.com/product.jpg')).toBe(false);
    expect(isSafeVisionImageSource('https://localhost/internal.png')).toBe(false);
    expect(isSafeVisionImageSource('https://127.0.0.1/secret.png')).toBe(false);
    expect(isSafeVisionImageSource('https://169.254.169.254/latest/meta-data')).toBe(false);
    expect(isSafeVisionImageSource('https://192.168.1.10/cam.jpg')).toBe(false);
  });

  it('builds Cloud Vision image payload for base64 data URLs and HTTPS URLs', () => {
    expect(buildVisionImageInput('data:image/jpeg;base64,/9j/4AAQ')).toEqual({
      content: '/9j/4AAQ',
    });
    expect(buildVisionImageInput('https://example.com/bottle.png')).toEqual({
      source: { imageUri: 'https://example.com/bottle.png' },
    });
    expect(buildVisionImageInput('http://insecure.example.com/bottle.png')).toBeNull();
  });

  it('parses Cloud Vision annotations into logos, OCR text, objects, labels, and hex colors', () => {
    const parsed = parseVisionAnnotation({
      logoAnnotations: [{ description: 'GlowSkin' }],
      fullTextAnnotation: { text: 'GlowSkin\nVitamin C Serum\n30ml' },
      localizedObjectAnnotations: [{ name: 'Bottle' }, { name: 'Cosmetics' }],
      labelAnnotations: [{ description: 'Skin care' }, { description: 'Liquid' }],
      imagePropertiesAnnotation: {
        dominantColors: {
          colors: [
            { color: { red: 255, green: 170, blue: 0 }, pixelFraction: 0.45 },
            { color: { red: 20, green: 30, blue: 40 }, pixelFraction: 0.25 },
          ],
        },
      },
    });

    expect(parsed.ok).toBe(true);
    expect(parsed.logos).toEqual(['GlowSkin']);
    expect(parsed.texts).toBe('GlowSkin Vitamin C Serum 30ml');
    expect(parsed.objects).toEqual(['Bottle', 'Cosmetics']);
    expect(parsed.labels).toEqual(['Skin care', 'Liquid']);
    expect(parsed.dominantColors).toEqual(['#FFAA00', '#141E28']);
    expect(parsed.summary).toContain('Logos: GlowSkin');
    expect(parsed.summary).toContain('Packaging/OCR Text: "GlowSkin Vitamin C Serum 30ml"');
    expect(parsed.summary).toContain('Dominant Colors: #FFAA00, #141E28');
  });

  it('fails gracefully when GOOGLE_VISION_API_KEY is missing without calling fetch', async () => {
    let called = false;
    const res = await analyzeImageWithGoogleVision('https://example.com/a.png', {
      apiKey: '',
      fetchImpl: async () => {
        called = true;
        return new Response('{}', { status: 200 });
      },
    });
    expect(called).toBe(false);
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('GOOGLE_VISION_API_KEY_MISSING');
  });

  it('enriches IMAGE_B and IMAGE_A in parallel via Cloud Vision REST API', async () => {
    const calls = [];
    const mockFetch = async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      const imageUri = JSON.parse(init.body).requests[0].image.source?.imageUri || '';
      const isProduct = imageUri.includes('product');
      return new Response(
        JSON.stringify({
          responses: [
            isProduct
              ? {
                  logoAnnotations: [{ description: 'AuraCare' }],
                  fullTextAnnotation: { text: 'HYDRA MIST 100ML' },
                  labelAnnotations: [{ description: 'Cosmetics' }],
                }
              : {
                  labelAnnotations: [{ description: 'Portrait' }, { description: 'Smile' }],
                  localizedObjectAnnotations: [{ name: 'Person' }],
                },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const enriched = await enrichVisionAttachments({
      productImage: 'https://cdn.example.com/product.jpg',
      modelImage: 'https://cdn.example.com/model.jpg',
      apiKey: 'AIzaTestKey123',
      fetchImpl: mockFetch,
    });

    expect(calls).toHaveLength(2);
    expect(calls[0].url).toBe('https://vision.googleapis.com/v1/images:annotate?key=AIzaTestKey123');
    expect(enriched.used).toBe(true);
    expect(enriched.product?.logos).toEqual(['AuraCare']);
    expect(enriched.model?.objects).toEqual(['Person']);
    expect(enriched.combinedNotes).toContain('IMAGE_B (Product — Cloud Vision):');
    expect(enriched.combinedNotes).toContain('IMAGE_A (Model — Cloud Vision):');
  });
});
