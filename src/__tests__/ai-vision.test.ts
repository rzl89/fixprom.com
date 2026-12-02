// @ts-nocheck
import { describe, it, expect } from 'vitest';
import {
  isSafeVisionImageSource,
  enrichVisionAttachments,
} from '../lib/flowstoryboard/ai-vision.mjs';

describe('Fixprom AI Vision Helper (ai-vision.mjs)', () => {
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

  it('fails gracefully when OPENAI_API_KEY is missing without calling fetch', async () => {
    let called = false;
    const res = await enrichVisionAttachments({
      productImage: 'https://example.com/a.png',
      apiKey: '',
      fetchImpl: async () => {
        called = true;
        return new Response('{}', { status: 200 });
      },
    });
    expect(called).toBe(false);
    expect(res.used).toBe(false);
    expect(res.reason).toBe('OPENAI_API_KEY_MISSING');
  });

  it('batches IMAGE_B and IMAGE_A into a single Responses API call with detail: high and reasoning low', async () => {
    const calls = [];
    const mockFetch = async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      return new Response(
        JSON.stringify({
          output_text: JSON.stringify({
            product: {
              logos: ['AuraCare'],
              ocrText: 'HYDRA MIST 100ML',
              objects: ['Bottle'],
              colors: ['#0EA5E9', '#FFFFFF'],
              details: 'Frosted cyan spray bottle',
            },
            model: {
              objects: ['Person'],
              colors: ['#1E293B'],
              details: 'Southeast Asian female, shoulder-length black hair, white blazer',
            },
          }),
          usage: { input_tokens: 1450, output_tokens: 180, total_tokens: 1630 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const enriched = await enrichVisionAttachments({
      productImage: 'https://cdn.example.com/product.jpg',
      modelImage: 'https://cdn.example.com/model.jpg',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://api.openai.com/v1/responses');
    expect(calls[0].body.model).toBe('gpt-6.1-terra');
    expect(calls[0].body.reasoning).toEqual({ effort: 'none' });
    expect(calls[0].body.temperature).toBe(0.15);
    const imgParts = calls[0].body.input[1].content.filter((c) => c.type === 'input_image');
    expect(imgParts).toHaveLength(2);
    expect(imgParts[0].detail).toBe('high');
    expect(enriched.used).toBe(true);
    expect(enriched.product?.logos).toEqual(['AuraCare']);
    expect(enriched.model?.objects).toEqual(['Person']);
    expect(enriched.combinedNotes).toContain('IMAGE_B (Product — AI Vision):');
    expect(enriched.combinedNotes).toContain('IMAGE_A (Model — AI Vision):');
    expect(enriched.combinedNotes).not.toContain('gpt-6.1-terra');
  });

  it('falls back to gpt-4o Chat Completions if primary model returns 404', async () => {
    const urls = [];
    const mockFetch = async (url) => {
      urls.push(url);
      if (url.includes('/v1/responses')) {
        return new Response(JSON.stringify({ error: { message: 'Model not found' } }), { status: 404 });
      }
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  product: {
                    logos: ['FixBrand'],
                    ocrText: 'SERUM 30ML',
                    colors: ['#F59E0B'],
                    details: 'Amber glass dropper bottle',
                  },
                }),
              },
            },
          ],
          usage: { prompt_tokens: 900, completion_tokens: 80, total_tokens: 980 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    const enriched = await enrichVisionAttachments({
      productImage: 'https://cdn.example.com/serum.jpg',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
    });

    expect(urls).toEqual([
      'https://api.openai.com/v1/responses',
      'https://api.openai.com/v1/chat/completions',
    ]);
    expect(enriched.used).toBe(true);
    expect(enriched.product?.logos).toEqual(['FixBrand']);
  });

  it('respects custom llmConfig visionTemperature and visionReasoningEffort overrides', async () => {
    const calls = [];
    const mockFetch = async (_url, init) => {
      calls.push(JSON.parse(init.body));
      return new Response(
        JSON.stringify({
          output_text: JSON.stringify({
            product: { logos: ['BrandX'], ocrText: 'X', objects: ['Box'], colors: ['#000000'], details: 'Box' },
          }),
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    };

    await enrichVisionAttachments({
      productImage: 'https://cdn.example.com/box.jpg',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
      llmConfig: { visionTemperature: 0.05, visionReasoningEffort: 'none' },
    });

    await enrichVisionAttachments({
      productImage: 'https://cdn.example.com/box.jpg',
      apiKey: 'sk-test-123',
      fetchImpl: mockFetch,
      llmConfig: { visionTemperature: 0.25, visionReasoningEffort: 'low' },
    });

    expect(calls[0].reasoning).toEqual({ effort: 'none' });
    expect(calls[0].temperature).toBe(0.05);
    expect(calls[1].reasoning).toEqual({ effort: 'low' });
    expect('temperature' in calls[1]).toBe(false);
  });
});
