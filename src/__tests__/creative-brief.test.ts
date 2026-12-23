import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CONTENT_CATEGORIES } from '@/context-engine/categories';
import { topics } from '@/lib/studio-topics.mjs';
import { compileBrief, fieldsFor, profiles, suggestFields, episodeOptions } from '@/lib/creative-brief.mjs';
import { normalizeEpisodicConfig } from '@/lib/flowstoryboard/microdrama-series-engine.mjs';
import { buildMcpQuickStudioHtml } from '@/lib/flowstoryboard/mcp-quick-studio-widget.mjs';

describe('Creative direction', () => {
  it('keeps Node and Studio topic labels and IDs in sync', () => {
    expect(topics).toEqual(
      Object.fromEntries(
        CONTENT_CATEGORIES.map((c) => [c.id, c.subcategories.map(({ id, name }) => ({ id, name }))]),
      ),
    );
    expect(Object.keys(profiles)).toHaveLength(21);
    expect(fieldsFor('future')).toContain('Topik');
  });
  it.each(Object.keys(profiles))('keeps a category-specific schema for %s', (id) => {
    const keys = fieldsFor(id);
    expect(topics[id]).toBeDefined();
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual(expect.arrayContaining(['Audiens', 'Kreativitas', 'Tujuan', 'Hindari']));
    const values = Object.fromEntries(keys.map((k) => [k, 'A']));
    expect(compileBrief(id, { values }).values).toEqual(values);
  });
  it('does not inject first topics in either Studio generation path', () => {
    const src = readFileSync('src/lib/ai-generator.ts', 'utf8');
    expect(src).not.toMatch(/subcategories(?:\?\.)?\[0\]/);
    expect(compileBrief('microdrama', {}, 'Thriller').text).not.toContain('Romansa');
  });
  it('retains facts and locks when varying and discards foreign keys', () => {
    const out = compileBrief(
      'affiliate-marketing',
      {
        values: {
          Genre: 'Horor',
          Audiens: 'Remaja',
          Tujuan: 'Jual',
          'Keunggulan terverifikasi': '500 ml',
          Hindari: 'Diskon',
        },
        locks: ['Audiens'],
        vary: true,
      },
      'Botol',
    );
    expect(out.audience).toBe('Remaja');
    expect(out.values).toEqual({
      Audiens: 'Remaja',
      'Keunggulan terverifikasi': '500 ml',
      Hindari: 'Diskon',
    });
    expect(out.text).toContain('Jangan mengarang');
    expect(out.text).toContain('Botol');
  });
  it('suggests locally and waits for opt-in', () => {
    const text = 'Thriller tentang seorang ibu, berlatar Jakarta, dengan akhir bahagia';
    expect(suggestFields('microdrama', text)).toMatchObject({
      Genre: 'Thriller',
      Latar: 'Jakarta',
      'Akhir cerita': 'Bahagia',
    });
    expect(compileBrief('microdrama', {}, text).summary).toBe('');
    expect(compileBrief('kids-animation', { values: { 'Usia penonton': '7–9 tahun' } }).audience).toBe(
      '7–9 tahun',
    );
  });
  it.each(episodeOptions)('honors manual %i episode selection', (n) => {
    expect(
      normalizeEpisodicConfig({ totalEpisodes: n, episodeCountMode: 'manual' }, 'microdrama').totalEpisodes,
    ).toBe(n);
  });
  it('includes the shared controls in Quick Studio', () => {
    const html = buildMcpQuickStudioHtml({ categories: [{ id: 'microdrama', name: 'Drama' }] });
    expect(html).toContain('Kejadian sebelumnya');
    expect(html).toContain('creativeBrief');
    expect(html).not.toContain('Pilih detail');
    expect(html).not.toContain('Tema, audiens dan arahan tambahan');
  });
});
