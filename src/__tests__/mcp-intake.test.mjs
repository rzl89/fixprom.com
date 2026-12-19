import { describe, it, expect } from 'vitest';
import { intake } from '../lib/flowstoryboard/mcp-intake.mjs';
import { MCP_ALL_24_CATEGORIES } from '../lib/flowstoryboard/mcp-quick-pick-catalog.mjs';
import { FLOWSTORYBOARD_STYLES_REGISTRY } from '../lib/flowstoryboard/visual-styles-registry.mjs';
import { topics } from '../lib/studio-topics.mjs';
import { getCategoryMediaRule } from '../lib/flowstoryboard/category-media-rules.mjs';

describe('Studio chat intake', () => {
  it.each(MCP_ALL_24_CATEGORIES)(
    '$id supports all three modes and only eligible reference slots',
    (category) => {
      for (const mode of ['guided', 'own', 'auto']) {
        const answers = { mode };
        const ask = (confirmReview) =>
          intake(
            { ...category, subcategories: topics[category.id] },
            { answers, confirmReview },
            FLOWSTORYBOARD_STYLES_REGISTRY,
            ['15s', '30s'],
          );
        const keys = new Set();
        let result = ask();
        for (let i = 0; i < 25 && result.structuredContent?.stage !== 'review'; i++) {
          for (const q of result.structuredContent.questions) {
            expect(keys.has(q.id), q.id).toBe(false);
            keys.add(q.id);
            expect(q.options.every((o) => o.id && o.label)).toBe(true);
            answers[q.id] =
              q.options.find((o) => o.id === 'skip' || o.id === 'none')?.id ||
              q.options[0]?.id ||
              'Cerita pengguna';
          }
          result = ask();
        }
        expect(result.structuredContent.stage).toBe('review');
        const media = getCategoryMediaRule(category.id);
        expect(keys.has('modelMode')).toBe(Boolean(media.supportsUpload && media.supportsModelUpload));
        expect(keys.has('productRef')).toBe(Boolean(media.supportsUpload && media.supportsProductUpload));
        expect(keys.has('coStarRef')).toBe(Boolean(media.supportsUpload && media.supportsCoStarUpload));
        expect(keys.has('timeTravelLocationId')).toBe(mode !== 'auto' && category.id === 'time-travel');
        for (const key of [
          'visualStyleId',
          'duration',
          'aspectRatio',
          'cameraMode',
          'dialogLanguage',
          'count',
        ])
          expect(keys.has(key), key).toBe(true);
        const { inputs } = ask(result.structuredContent.review);
        expect(inputs).toMatchObject({ categoryId: category.id, count: 1 });
        expect(
          FLOWSTORYBOARD_STYLES_REGISTRY.some((s) => s.id === inputs.visualStyleId),
          inputs.visualStyleId,
        ).toBe(true);
        expect(askWithBack().structuredContent.stage).not.toBe('review');
        function askWithBack() {
          return intake(
            category,
            result.structuredContent.choices[2].next.arguments,
            FLOWSTORYBOARD_STYLES_REGISTRY,
            ['15s', '30s'],
          );
        }
      }
    },
  );
});
