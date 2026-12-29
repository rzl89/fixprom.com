import { describe, it, expect } from 'vitest';
import { intake } from '../lib/flowstoryboard/mcp-intake.mjs';
import { MCP_ALL_24_CATEGORIES } from '../lib/flowstoryboard/mcp-quick-pick-catalog.mjs';
import { FLOWSTORYBOARD_STYLES_REGISTRY } from '../lib/flowstoryboard/visual-styles-registry.mjs';
import { topics } from '../lib/studio-topics.mjs';
import { getCategoryMediaRule } from '../lib/flowstoryboard/category-media-rules.mjs';

const run = (id, args) =>
  intake({ id, subcategories: topics[id] }, args, FLOWSTORYBOARD_STYLES_REGISTRY, ['15s', '30s', '60s']);
describe('Brief and review', () => {
  it.each(MCP_ALL_24_CATEGORIES.filter((c) => !['affiliate-marketing', 'product-story'].includes(c.id)))(
    '$id asks for the core idea and waits for a guided review',
    ({ id }) => {
      const first = run(id, {}).structuredContent;
      expect(first.stage).toBe('brief');
      expect(first.questions.map((q) => q.id)).toEqual(id === 'microdrama' ? ['dramaStory'] : id === 'time-travel' ? ['timeTravelLocationId'] : ['topic']);
      const media = getCategoryMediaRule(id);
      const keys = first.referenceSlots.map((s) => s.id);
      expect(keys.includes('imageARef')).toBe(Boolean(media.supportsModelUpload));
      expect(keys.includes('imageBRef')).toBe(Boolean(media.supportsProductUpload));
      expect(keys.includes('coStarNotes')).toBe(Boolean(media.supportsCoStarUpload));
      for (const action of ['ideas', 'storyboard', 'render']) {
        const answers = { action, topic: 'Topik pengguna', references: 'skip' };
        const third = run(id, { answers }).structuredContent;
        expect(third.stage).toBe('review');
        expect(third.choices.map((x) => x.id)).toEqual(['generate', 'edit', 'back']);
        if (action !== 'ideas') expect(run(id, third.choices[2].next.arguments).structuredContent.stage).toBe('brief');
        const done = run(id, third.choices[0].next.arguments);
        expect(done.inputs).toMatchObject({
          categoryId: id,
          topic: answers.topic,
          renderImage: action === 'render',
          duration: third.answers.duration,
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
    expect(step.stage).toBe('review');
    expect(step.answers).toMatchObject({ duration: '30s', aspectRatio: '16:9' });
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

import { productPlan, productFields, productDraft } from '../lib/flowstoryboard/product-production.mjs';
it.each([8, 10, 15, 30, 45, 60])(
  'covers exactly %i seconds with continuous shots and bounded speech',
  (duration) => {
    const id = 'product-story';
    const answers = Object.fromEntries(productFields(id).map((f) => [f.id, f.options[0].id]));
    for (const dialogueMode of ['none', 'narration', 'character_dialogue', 'auto']) {
      const plan = productPlan(id, { ...answers, duration: duration + 's', dialogueMode });
      const draft = productDraft(plan, 'Contoh', '');
      expect(draft.timeline).toHaveLength(plan.segments.length);
      for (const clip of draft.timeline) {
        expect(clip.actions.at(-1).to).toBe(clip.end - clip.start);
        expect(clip.prompt).toContain(clip.start ? 'Extend the previous' : 'clean first frame');
        if (dialogueMode === 'none') expect(clip.prompt).toContain('No speech');
      }
      let cursor = 0;
      for (const segment of plan.segments) {
        expect(segment.start).toBe(cursor);
        expect(segment.end - cursor).toBeLessThanOrEqual(8);
        expect(segment.max_spoken_words).toBe(
          dialogueMode === 'none' ? 0 : Math.floor((segment.end - cursor - 1) * 2.2),
        );
        cursor = segment.end;
      }
      expect(cursor).toBe(duration);
      expect(plan.segments.flatMap((s) => s.shots.map((x) => x.panel))).toEqual(
        Array.from({ length: plan.panelCount }, (_, i) => i + 1),
      );
    }
  },
);


it('starts a complete explicit request without a review and defaults spoken copy to Indonesian', () => {
  const args = { generateNow: true, answers: { topic: 'Sehari di Majapahit', action: 'storyboard' } };
  expect(run('time-travel', args).inputs).toMatchObject({
    voiceoverLanguage: 'ID', duration: '30s', cameraMode: 'auto', renderImage: false,
  });
  expect(run('stickman', args).inputs).toMatchObject({ voiceoverLanguage: 'NONE' });
  expect(run('time-travel', { ...args, generateNow: false }).structuredContent.stage).toBe('review');
  expect(run('time-travel', { ...args, confirmReview: 'stale' }).structuredContent.stage).toBe('review');
});

it('asks for the two required product inputs together and retains an explicit language override', () => {
  const args = { generateNow: true, answers: { dialogLanguage: 'english', duration: '30s', action: 'storyboard' } };
  const missing = run('product-story', args).structuredContent;
  expect(missing.generateNow).toBe(true);
  expect(missing.questions.map((q) => q.id)).toEqual(['productName', 'imageBRef']);
  const result = run('product-story', {
    generateNow: missing.generateNow,
    answers: { ...missing.answers, productName: 'Sabun', imageBRef: 'Sabun pada kemasan karton' },
  });
  expect(result.inputs).toMatchObject({ dialogLanguage: 'english', duration: '30s', renderImage: false });
  expect(result.product.instructions).toContain('Berikan prompt gambar storyboard dalam teks');
});


it('keeps generator settings out of the form and falls back to Universal for an unknown generator', () => {
  for (const id of ['time-travel', 'affiliate-marketing', 'product-story']) {
    const form = run(id, { configure: true, answers: { targetModel: 'unknown' } }).structuredContent;
    expect(form.questions.every((q) => q.id !== 'targetModel')).toBe(true);
    const answers = { topic: 'Majapahit', productName: 'Lensa', imageBRef: 'Lensa pada kardus' };
    expect(run(id, { generateNow: true, answers: { ...answers, targetModel: 'unknown' } }).inputs.targetModel)
      .toBe('universal-neutral');
    expect(run(id, { generateNow: true, answers: { ...answers, targetModel: 'google-veo-3-1' } }).inputs.targetModel)
      .toBe('google-veo-3-1');
  }
});

it('keeps the exact human-like animal theme selected through review and confirmation', () => {
  const id = 'animal-pet';
  const theme = topics[id].find(t => t.id === 'animal-humanlike');
  const step = run(id, { answers: { topic: theme.name, action:'storyboard', references:'skip' } }).structuredContent;
  expect(step.stage).toBe('review');
  expect(step.answers.subcategoryId).toBe(theme.id);
  expect(run(id, step.choices[0].next.arguments).inputs).toMatchObject({
    categoryId:id, subcategoryId:theme.id, subcatName:theme.name, renderImage:false,
  });
});
