import { expect, it } from 'vitest';
import { categoryControls, styles } from '../../assistant/studio.mjs';
import { CONTENT_CATEGORIES } from '../context-engine/categories';
import { parameterIntake } from '../lib/flowstoryboard/mcp-parameters.mjs';
import { FLOWSTORYBOARD_STYLES_REGISTRY as catalog } from '../lib/flowstoryboard/visual-styles-registry.mjs';
import { parseDurationSeconds } from '../lib/flowstoryboard/video-duration.mjs';
import { topics } from '../lib/studio-topics.mjs';

// Compare the two public experiences in tests only. MCP runs without the Assistant bundle.
it('matches Assistant choices and completes standard intake across the catalog', () => {
  for (const category of categoryControls(CONTENT_CATEGORIES)) {
    const { id } = category;
    const ask = (args) => parameterIntake({ id, subcategories: topics[id] }, args, catalog);
    const form = ask({}).structuredContent;
    const options = (key) => form.questions.find((q) => q.id === key)?.options || [];
    expect(options('visualStyleId').map((o) => o.label)).toEqual(
      styles.map((s) => s.name),
    );
    expect(options('duration').map((o) => parseDurationSeconds(o.id))).toEqual(category.durations);
    expect(options('totalEpisodes').map((o) => Number(o.id))).toEqual(
      category.episodic ? category.episodes : [],
    );
    if (id !== 'microdrama')
      expect(
        options('subcategoryId')
          .slice(1)
          .map((o) => o.id),
      ).toEqual(category.subcategories.map((s) => s.id));
    for (const duration of options('duration')) {
      const ideas = ask({
        answers: {
          ...form.answers,
          duration: duration.id,
          productName: 'Tumbler',
          photo: 'auto',
          visualStyleId: catalog[20].id,
        },
      });
      expect(ideas.inputs.count).toBe(10);
      const answers = {
        ...ideas.resume.arguments.answers,
        selectedIdea: 'Test',
        ideaNumber: '2',
        imageBRef: 'Botol merah',
      };
      const review = ask({ answers, generateNow: true }).structuredContent;
      expect(review.stage).toBe('review');
      const approved = ask(review.choices[0].next.arguments);
      expect(approved.inputs.formats).toEqual([
        'Image JSON',
        'Gambar storyboard',
        'Prompt video utama',
        'Prompt video per panel',
      ]);
      expect(approved.inputs.visualStyleId).toBe('21_motion_explainer');
    }
  }
});
