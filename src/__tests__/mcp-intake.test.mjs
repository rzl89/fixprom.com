import { describe, it, expect } from 'vitest';
import { intake } from '../lib/flowstoryboard/mcp-intake.mjs';
import { MCP_ALL_24_CATEGORIES } from '../lib/flowstoryboard/mcp-quick-pick-catalog.mjs';
import { FLOWSTORYBOARD_STYLES_REGISTRY } from '../lib/flowstoryboard/visual-styles-registry.mjs';
import { topics } from '../lib/studio-topics.mjs';
import { getCategoryMediaRule } from '../lib/flowstoryboard/category-media-rules.mjs';

const run = (id, args) =>
  intake({ id, subcategories: topics[id] }, args, FLOWSTORYBOARD_STYLES_REGISTRY, ['15s', '30s', '60s']);
describe('Three-stage chat intake', () => {
  it.each(MCP_ALL_24_CATEGORIES)(
    '$id combines references, offers one video proposal and waits for review',
    ({ id }) => {
      const first = run(id, {}).structuredContent;
      expect(first.stage).toBe('brief');
      expect(first.questions.map((q) => q.id)).toEqual(['topic', 'action', 'references']);
      const media = getCategoryMediaRule(id);
      const keys = first.referenceSlots.map((s) => s.id);
      expect(keys.includes('imageARef')).toBe(Boolean(media.supportsModelUpload));
      expect(keys.includes('imageBRef')).toBe(Boolean(media.supportsProductUpload));
      expect(keys.includes('coStarNotes')).toBe(Boolean(media.supportsCoStarUpload));
      for (const action of ['ideas', 'storyboard', 'render']) {
        const answers = { action, topic: 'Topik pengguna', references: 'skip' };
        const second = run(id, { answers }).structuredContent;
        expect(second.stage).toBe('video');
        expect(second.questions.map((q) => q.id)).toEqual(['videoChoice']);
        const third = run(id, { answers: { ...answers, videoChoice: 'accept' } }).structuredContent;
        expect(third.stage).toBe('review');
        expect(third.choices.map((x) => x.id)).toEqual(['generate', 'edit', 'back']);
        expect(run(id, third.choices[2].next.arguments).structuredContent.stage).toBe('video');
        const done = run(id, third.choices[0].next.arguments);
        expect(done.inputs).toMatchObject({
          categoryId: id,
          topic: answers.topic,
          renderImage: action === 'render',
          duration: second.proposal.duration,
        });
        expect(done.inputs.count).toBe(action === 'ideas' ? 3 : undefined);
        expect(FLOWSTORYBOARD_STYLES_REGISTRY.some((s) => s.id === done.inputs.visualStyleId)).toBe(true);
      }
    },
  );
  it('keeps supplied files, locations, hook and overrides without extra questions', () => {
    const answers = {
      action: 'render',
      topic: 'Majapahit',
      customLocation: 'Trowulan',
      imageARef: 'Tokoh berbaju merah',
      duration: '30s',
      aspectRatio: '16:9',
      tropeArchetype: 'custom',
      cliffhangerStyle: 'sunset',
    };
    const step = run('time-travel', { answers }).structuredContent;
    expect(step.stage).toBe('video');
    expect(step.proposal).toMatchObject({ duration: '30s', aspectRatio: '16:9' });
    const review = run('time-travel', { answers: { ...answers, videoChoice: 'accept' } }).structuredContent;
    expect(run('time-travel', review.choices[0].next.arguments).inputs).toMatchObject({
      topic: 'Majapahit\nTrowulan',
      imageARef: answers.imageARef,
      tropeArchetype: 'custom',
      cliffhangerStyle: 'sunset',
    });
  });
});

it('handles multiple references in the same brief, then edits the video in one step', () => {
  const answers = { topic: 'Candi', action: 'render', references: 'imageARef, imageBRef, customLocation' };
  const upload = run('time-travel', { answers }).structuredContent;
  expect(upload.stage).toBe('brief');
  expect(upload.questions.map((q) => q.id)).toEqual(['imageBRef', 'imageARef', 'customLocation']);
  Object.assign(answers, {
    imageARef: 'Pemandu',
    imageBRef: 'Relief',
    customLocation: 'Prambanan',
    videoChoice: 'edit',
  });
  const edit = run('time-travel', { answers }).structuredContent;
  expect(edit.questions.map((q) => q.id)).toEqual(['changes']);
  Object.assign(answers, { videoChoice: 'accept', duration: '30s', dialogLanguage: 'none' });
  const review = run('time-travel', { answers }).structuredContent;
  expect(run('time-travel', review.choices[0].next.arguments).inputs).toMatchObject({
    duration: '30s',
    voiceoverLanguage: 'NONE',
    imageARef: 'Pemandu',
    imageBRef: 'Relief',
  });
});
