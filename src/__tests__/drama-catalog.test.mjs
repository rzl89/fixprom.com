import { existsSync } from 'node:fs';
import { expect, it, vi, afterEach } from 'vitest';
import { drawCard } from '../lib/flowstoryboard/surprise.mjs';
import { dramas, dramaBrief } from '../lib/flowstoryboard/drama-catalog.mjs';
import {
  continuityIssues,
  createSeasonPlan,
  dramaReferences,
} from '../lib/flowstoryboard/drama-production.mjs';
import { travelEvents } from '../lib/flowstoryboard/time-travel-events.mjs';
import { intake } from '../lib/flowstoryboard/mcp-intake.mjs';
import { FLOWSTORYBOARD_STYLES_REGISTRY } from '../lib/flowstoryboard/visual-styles-registry.mjs';
import { executeTool } from '../../api/mcp.js';
const run = (args, id = 'microdrama') => intake({ id }, args, FLOWSTORYBOARD_STYLES_REGISTRY, []);
afterEach(() => vi.unstubAllGlobals());
it('draws two distinct rounds, never repeating the previous selection at the boundary', () => {
  expect(drawCard([], '')).toBeNull();
  let current = '',
    seen = [];
  for (let round = 0; round < 2; round++) {
    const drawn = new Set();
    for (const _ of dramas) {
      const pick = drawCard(dramas, current, seen, () => 0);
      expect(pick.card.id).not.toBe(current);
      current = pick.card.id;
      seen = pick.seen;
      drawn.add(current);
    }
    expect(drawn.size).toBe(dramas.length);
  }
});
it('preserves independent past/future histories on MCP and locks the review to the chosen event', () => {
  let travelSeen = '';
  const ids = new Set();
  const futureCount = travelEvents.filter(e => e.future).length;
  const pastCount = travelEvents.length - futureCount;
  const eras = Array.from({ length: Math.max(futureCount, pastCount) }, (_, i) => [
    ...(i < futureCount ? ['future'] : []),
    ...(i < pastCount ? ['past'] : []),
  ]).flat();
  for (const travelEra of eras) {
    const step = run(
      { answers: { travelEra, travelSeen, timeTravelLocationId: 'surprise', references: 'skip' } },
      'time-travel',
    ).structuredContent;
    const answers = step.answers;
    travelSeen = answers.travelSeen;
    expect(travelEvents.find((e) => e.id === answers.timeTravelLocationId).future).toBe(
      travelEra === 'future',
    );
    ids.add(answers.timeTravelLocationId);
    expect(run(step.choices[0].next.arguments, 'time-travel').inputs.timeTravelLocationId).toBe(
      answers.timeTravelLocationId,
    );
  }
  expect(ids).toEqual(new Set(travelEvents.map(e => e.id)));
});
it('serves real posters with distinct conflicts and round trips each selection', () => {
  expect(new Set(dramas.map((d) => d.genre)).size).toBe(18);
  expect(dramas).toHaveLength(54);
  for (const card of dramas) {
    expect(existsSync('public' + card.poster)).toBe(true);
    const review = run({ answers: { dramaStory: card.id, references: 'skip' } }).structuredContent;
    const { inputs } = run(review.choices[0].next.arguments);
    expect(inputs).toMatchObject({
      genre: card.genre,
      totalEpisodes: 4,
      duration: '60s',
      episodeNumber: 1,
      renderImage: true,
    });
    expect(inputs.topic).toContain(card.conflict);
    expect(inputs.topic).toContain(card.hook);
  }
});
it('uses chat host only and times an eight panel episode in a Korean miniseries', async () => {
  const fetch = vi.fn(async () => Response.json([]));
  vi.stubGlobal('fetch', fetch);
  const step = run({
    answers: {
      dramaStory: 'warisan',
      cast1: 'Ira',
      cast2: 'Ari',
      cast3: 'Sari',
      cast4: 'Adi',
      duration: '120s',
      totalEpisodes: '12',
      culturalStylePreset: 'korean_drama_realistic',
    },
  }).structuredContent;
  const { inputs } = run(step.choices[0].next.arguments);
  expect(inputs).toMatchObject({
    totalEpisodes: 12,
    storyFormat: 'mini_series',
    duration: '1-3min',
    voiceoverLanguage: 'ID',
  });
  expect(inputs.referenceImageNotes).toContain('Adi');
  const { structuredContent: out } = await executeTool('flowstoryboard_pro', inputs);
  expect(out.execution).toBe('chat_host');
  expect(out.plan).toMatchObject({
    durationSeconds: 120,
    panels: 8,
    episodes: 12,
    production: 'Drama Korea',
  });
  expect(out.plan.slots).toHaveLength(8);
  expect(fetch.mock.calls.some(([u]) => /openai|generate|deduct_user_credits/i.test(String(u)))).toBe(false);
  const first = run({
    answers: { dramaStory: 'ideas', genre: 'Religi', references: 'skip' },
  }).structuredContent;
  expect(run(first.choices[0].next.arguments).inputs).toMatchObject({ count: 3, genre: 'Religi' });
});
it('keeps cast references in attachment order even with gaps and excludes photos from text', () => {
  const photo = 'data:image/jpeg;base64,AA';
  const cast = [{}, {}, { name: 'Ira', photo }, { name: 'Adi', photo }];
  const args = [cast, 'a', '', () => true];
  const refs = dramaReferences('microdrama', ...args);
  expect(refs.extras).toHaveLength(2);
  expect(refs.direction).toContain('Input image 2 = character 3 Ira');
  expect(dramaReferences('time-travel', ...args).extras).toEqual([]);
  expect(dramaReferences('microdrama', cast, '', '', () => false).extras).toEqual([]);
  expect(dramaBrief({ topic: 'Story', cast, style: 'indonesia_modern' })).not.toContain(photo);
});
it('repairs an incomplete outline once and preserves the full cast', async () => {
  const castSummary = ['Ira', 'Ari', 'Sari', 'Adi'].map((name) => ({ name, role: 'friend' }));
  const episodesOutline = [1, 2, 3, 4].map((episodeNumber) => ({
    episodeNumber,
    title: 'Pintu ' + episodeNumber,
    hook0to3s: 'Kunci',
    coreConflict: 'Rumah ' + episodeNumber,
    midTwist: 'Maling',
    endingCliffhanger: 'Kunci',
  }));
  const ask = vi
    .fn()
    .mockResolvedValueOnce({ content: '{}' })
    .mockResolvedValueOnce({ content: JSON.stringify({ episodesOutline, castSummary }) });
  const plan = await createSeasonPlan({ totalEpisodes: 4 }, ask);
  expect(plan.castSummary).toHaveLength(4);
  expect(plan.episodesOutline[3].title).toBe('Pintu 4');
  expect(ask.mock.calls[1][0][2]).toEqual({ role: 'assistant', content: '{}' });
  const swapped = vi.fn(async () => ({ content: JSON.stringify({ episodesOutline, castSummary }) }));
  await expect(
    createSeasonPlan({ totalEpisodes: 4, castNames: ['Ari', 'Ira'] }, swapped),
  ).rejects.toMatchObject({ status: 422 });
  expect(swapped).toHaveBeenCalledTimes(2);
  const invalid = vi.fn(async () => ({ content: '{}' }));
  await expect(createSeasonPlan({ totalEpisodes: 4 }, invalid)).rejects.toMatchObject({ status: 422 });
  expect(invalid).toHaveBeenCalledTimes(2);
});
it('flags repeated beats and unresolved transitions without rejecting silent panels', () => {
  expect(
    continuityIssues({
      unresolved: ['Lokasi'],
      panels: [
        { dialogue: 'Pergi!', englishAction: 'She leaves.' },
        { dialogue: 'Pergi', englishAction: 'She leaves' },
      ],
    }),
  ).toHaveLength(3);
  expect(continuityIssues({ panels: [{ dialogue: '' }, { dialogue: '' }] })).toEqual([]);
});
it('sends four separate image inputs to the render service without including base64 in the prompt', async () => {
  const { generateStoryboardGridImage } = await import('../lib/flowstoryboard/storyboard-image-renderer.mjs');
  const png =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const fetchImpl = vi.fn(async () =>
    Response.json({ output: [{ type: 'image_generation_call', result: png.split(',')[1] }] }),
  );
  const result = await generateStoryboardGridImage({
    apiKey: 'sk-test-only-storyboard-credential',
    fetchImpl,
    categoryId: 'microdrama',
    imagePromptJson: { grid_layout: { total_panels: 8 } },
    modelImage: png,
    coStarImage: png,
    dramaCast: [{ name: 'Ira' }, { name: 'Ari' }, { name: 'Sari', photo: png }, { name: 'Adi', photo: png }],
  });
  expect(result.ok).toBe(true);
  const content = JSON.parse(fetchImpl.mock.calls[0][1].body).input[0].content;
  expect(content.filter((c) => c.type === 'input_image')).toHaveLength(4);
  expect(result.promptUsed).toContain('Input image 4 = character 4 Adi');
  expect(result.promptUsed).not.toContain('base64');
});
