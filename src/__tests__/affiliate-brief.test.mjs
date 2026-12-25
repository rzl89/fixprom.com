import { describe, it, expect } from 'vitest';
import { affiliateFacts, affiliateDirection } from '../lib/flowstoryboard/affiliate-brief.mjs';
import { productPlan, productFields } from '../lib/flowstoryboard/product-production.mjs';
import { intake } from '../lib/flowstoryboard/mcp-intake.mjs';
import { buildStaticFirstStorySystemPrompt } from '../../api/generate.js';
import { buildPanelTimelineSpec } from '../lib/flowstoryboard/video-duration.mjs';

const id = 'affiliate-marketing';
const listing =
  'Frame ringan, bahan TR90. Bobot 12,5 g. Frame ringan! Harga Rp99.000. Diskon 30%! #viral\nPengiriman tiap hari. Wajib video unboxing.';
const settings = Object.fromEntries(productFields(id).map((f) => [f.id, f.options[0].id]));

describe('Affiliate listing and dialogue', () => {
  it('preserves material, decimal and unit while removing boilerplate and repetitions', () => {
    expect(affiliateFacts(listing)).toEqual(['Frame ringan', 'bahan TR90', 'Bobot 12,5 g']);
    expect(affiliateFacts('Bluetooth 5.3 • Baterai 5.000 mAh | IPX4')).toEqual([
      'Bluetooth 5.3',
      'Baterai 5.000 mAh',
      'IPX4',
    ]);
    expect(affiliateFacts('Pengiriman Senin. #viral')).toEqual([]);
  });
  it('only includes supplied offers on request', () => {
    expect(affiliateFacts(listing, 'Sebutkan harga')).toContain('Harga Rp99.000');
    expect(affiliateFacts(listing, 'Jangan sebut harga')).not.toContain('Harga Rp99.000');
  });
  it.each([
    [8, 1],
    [10, 1],
    [15, 2],
    [30, null],
    [45, null],
    [60, null],
  ])('uses the same %i-second limits in both hosts', (totalSec, limit) => {
    const direction = affiliateDirection(totalSec);
    const timelineSpec = buildPanelTimelineSpec(totalSec, 9, id);
    const { systemPrompt } = buildStaticFirstStorySystemPrompt({
      categoryId: id,
      isAdOrAffiliate: true,
      totalSec,
      timelineSpec,
    });
    expect(systemPrompt).toContain(direction);
    expect(systemPrompt).toContain('Maximum ' + timelineSpec.maxTotalVoWords + ' spoken words');
    if (limit) expect(direction).toContain('Maximum ' + limit + ' distinct');
    else {
      expect(direction).toContain('No fixed limit on the number of supported product points');
      expect(direction).toContain('never pad or invent claims');
      expect(timelineSpec.commercialCopyProfile.targetMin).toBeGreaterThanOrEqual(50);
      expect(timelineSpec.commercialCopyProfile.activePanels).toHaveLength(9);
    }
    expect(productPlan(id, { ...settings, duration: totalSec + 's' }).instructions).toContain(direction);
  });
  it('respects silence and leaves cinematic ads separate', () => {
    const silent = affiliateDirection(30, false);
    expect(
      buildStaticFirstStorySystemPrompt({ categoryId: id, totalSec: 30, includeVoiceover: false })
        .systemPrompt,
    ).toContain(silent);
    expect(productPlan(id, { ...settings, duration: '30s', dialogueMode: 'none' }).instructions).toContain(
      silent,
    );
    expect(
      buildStaticFirstStorySystemPrompt({ categoryId: 'product-story', isAdOrAffiliate: true }).systemPrompt,
    ).not.toContain('needsProductDetail');
  });
  it('keeps MCP intake steps and binds approval to the listing', () => {
    const answers = {
      ...settings,
      productName: 'Kacamata',
      imageBRef: 'Bingkai hitam',
      productDescription: listing,
    };
    const review = intake({ id }, { answers }).structuredContent;
    expect(review.stage).toBe('review');
    const args = review.choices[0].next.arguments;
    const result = intake({ id }, args);
    expect(result.inputs.productFacts).toEqual(affiliateFacts(listing));
    expect(result.inputs.productDescription).toBeUndefined();
    expect(
      intake({ id }, { ...args, answers: { ...answers, productDescription: 'Bahan titanium' } })
        .structuredContent.stage,
    ).toBe('review');
  });
});
