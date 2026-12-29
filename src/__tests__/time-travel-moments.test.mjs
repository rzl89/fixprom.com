import { buildStoryboardRenderPrompt } from '../lib/flowstoryboard/storyboard-image-renderer.mjs';
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { executeTool } from '../../api/mcp.js';
import { travelEvents, travelDurations, travelLabel, isMovedTimeTravelLocation, isDrasticTimeTravelEvent, getPostEventDetail } from '../lib/flowstoryboard/time-travel-events.mjs';
import { FANTASY_MYTHOLOGY_IDEAS, getFantasyStoryIdeaById } from '../data/fantasy-mythology-ideas.mjs';
import { researchTravel, researchBrief } from '../lib/flowstoryboard/time-travel-research.mjs';
import { alignTravelStory, reviewTravelIdeas } from '../lib/flowstoryboard/time-travel-review.mjs';
import { intake } from '../lib/flowstoryboard/mcp-intake.mjs';
import { FLOWSTORYBOARD_STYLES_REGISTRY } from '../lib/flowstoryboard/visual-styles-registry.mjs';
import {
  buildTimeTravelLocationDirective,
  getTimeTravelLocationById,
} from '../data/time-travel-locations.mjs';
import { buildPanelTimelineSpec } from '../lib/flowstoryboard/video-duration.mjs';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
const categoryId = 'time-travel';
const topic = 'perjalanan ke tahun 3 juta tahun yang lalu di jakarta';
beforeEach(() =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json([])),
  ),
);
afterEach(() => vi.unstubAllGlobals());
it('locks all cards through MCP review and confirmation, with a stable surprise', () => {
  const run = (args) => intake({ id: categoryId }, args, FLOWSTORYBOARD_STYLES_REGISTRY, []);
  for (const id of [...travelEvents.map((e) => e.id), 'surprise']) {
    const first = run({ answers: { timeTravelLocationId: id, references: 'skip' } }).structuredContent;
    expect(first.stage).toBe('review');
    const confirmed = run(first.choices[0].next.arguments).inputs;
    const location = getTimeTravelLocationById(confirmed.timeTravelLocationId);
    expect(location?.id).toBe(first.answers.timeTravelLocationId);
    expect(confirmed).toMatchObject({ duration: '30s', renderImage: true, dialogueMode: 'narration' });
  }
  for (const travelEra of ['past', 'future']) {
    const seen = [];
    for (let i = 0; i < travelEvents.filter(e => e.future === (travelEra === 'future')).length; i++) {
      const first = run({ answers: { travelEra, travelSeen: seen.join(','), timeTravelLocationId: 'surprise', references: 'skip' } }).structuredContent;
      expect(first.stage).toBe('review');
      const confirmed = run(first.choices[0].next.arguments).inputs;
      expect(getTimeTravelLocationById(confirmed.timeTravelLocationId)).not.toBeNull();
      expect(travelEvents.find(e => e.id === confirmed.timeTravelLocationId).future).toBe(travelEra === 'future');
      expect(seen).not.toContain(confirmed.timeTravelLocationId);
      seen.push(confirmed.timeTravelLocationId);
    }
  }
  const custom = run({
    answers: { timeTravelLocationId: 'custom', topic, duration: '45s', references: 'skip' },
  }).structuredContent;
  const inputs = run(custom.choices[0].next.arguments).inputs;
  expect(inputs.duration).toBe('45s');
  expect(inputs.topic).toBe(topic);
  expect(inputs.timeTravelLocationId).toBeUndefined();
});
it('keeps the six migrated folklore ideas exclusive to Fantasy and refuses obsolete Time Travel IDs', async () => {
  const moved = FANTASY_MYTHOLOGY_IDEAS.filter(idea => idea.id.startsWith('folklore_'));
  expect(moved).toHaveLength(6);
  for (const { id } of moved) {
    expect(getFantasyStoryIdeaById(id)?.group).toBe('legenda_nusantara');
    expect(travelEvents.some(e => e.id === id)).toBe(false);
    expect(getTimeTravelLocationById(id)).toBeNull();
    expect(isMovedTimeTravelLocation(id)).toBe(true);
    expect(isDrasticTimeTravelEvent({ locationId: id })).toBe(false);
    expect(getPostEventDetail({ locationId: id })).toBe('');
    const response = intake({ id: categoryId }, { answers: { timeTravelLocationId: id, references: 'skip' } }, FLOWSTORYBOARD_STYLES_REGISTRY, []);
    expect(response.isError).toBe(true);
    expect(response.content[0].text).toContain('Fantasy & Mythology');
    for (const tool of ['generate_viral_ideas', 'flowstoryboard_prepare_blueprint', 'flowstoryboard_pro']) {
      const result = await executeTool(tool, { categoryId, timeTravelLocationId: id });
      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain('Fantasy & Mythology');
    }
  }
  const list = await executeTool('list_time_travel_locations', {});
  expect(list.structuredContent.groups.map(g => g.id)).not.toContain('nusantara_folklore');
  expect((await executeTool('list_time_travel_locations', { group: 'nusantara_folklore' })).isError).toBe(true);
  expect(isMovedTimeTravelLocation('ai_tt_nusantara_folklore_123_1')).toBe(true);
  const rule = buildTimeTravelLocationDirective({ categoryId });
  expect(rule).not.toMatch(/Malin Kundang|Sangkuriang|Timun Mas/);
  expect(rule).toContain('Fantasy & Mythology');
  expect(buildTimeTravelLocationDirective({ categoryId: 'fantasy-mythology' })).toBe('');
});

it('uses short queries, retains era and never injects source snippets into system directives', async () => {
  const search = vi.fn(async () =>
    Response.json({
      query: { search: [{ title: 'Pliosen', pageid: 4, snippet: '<b>Pliosen</b> adalah kala geologi.' }] },
    }),
  );
  const refs = await researchTravel(topic, search);
  expect(search.mock.calls[0][0].searchParams.get('srsearch')).toBe('Pliosen');
  expect(refs[0].url).toBe('https://id.wikipedia.org/?curid=4');
  const brief = researchBrief(topic, refs);
  expect(brief).toContain('kala geologi');
  const rule = buildTimeTravelLocationDirective({ categoryId, userBrief: brief, stage: 'storyboard' });
  expect(rule).toContain('Pliocene');
  expect(rule).not.toMatch(/kala geologi|asteroid trail|tram ride/i);
  expect(
    await researchTravel(topic, async () => {
      throw Error('offline');
    }),
  ).toEqual([]);
  expect(researchBrief(topic, [])).toContain('ilustrasi hipotetis');
  expect(travelLabel('Biak 2115')).toContain('masa depan');
  expect(travelLabel('Malin Kundang')).toBe('Legenda');
});
const idea = {
  storyBeats: [
    'Titik membesar — Host: "Itu apa?"',
    'Daun bergoyang',
    'Langit berpijar — Host: "Terang sekali!"',
  ],
};
it('keeps solo reactions and rechecks only repaired lines once, excluding the wrong era', async () => {
  const review = vi
    .fn()
    .mockResolvedValueOnce({
      verdicts: [
        { index: 0, connected: true },
        { index: 1, connected: false, patches: [{ beat: 3, line: 'Silau sekali!' }] },
        { index: 2, connected: false },
      ],
    })
    .mockResolvedValueOnce({ verdicts: [{ index: 1, connected: true }] });
  const results = await reviewTravelIdeas([idea, idea, idea], 3, topic, review);
  expect(review).toHaveBeenCalledTimes(2);
  expect(review.mock.calls[1][0].allowRepair).toBe(false);
  expect(review.mock.calls[1][0].candidates).toHaveLength(1);
  expect(results).toHaveLength(2);
  expect(results[0]).toEqual(idea);
  expect(results[1].storyBeats[2]).toBe('Langit berpijar — Host: "Silau sekali!"');
});
it('separates a service failure from a rejected idea', async () => {
  await expect(reviewTravelIdeas([idea], 3, topic, async () => ({}))).rejects.toMatchObject({ status: 502 });
  await expect(
    reviewTravelIdeas([idea], 3, topic, async () => {
      throw { status: 429 };
    }),
  ).rejects.toMatchObject({ status: 429 });
  expect(
    await reviewTravelIdeas([idea], 3, topic, async () => ({ verdicts: [{ index: 0, connected: false }] })),
  ).toEqual([]);
});
it.each(travelDurations)(
  'synchronizes duration-scaled spoken panels and anti-duplication in Studio and MCP for %s',
  async (duration) => {
    const spec = buildPanelTimelineSpec(duration, 9, categoryId);
    const activePanels = spec.recommendedSpokenPanels;
    const sampleLines =
      parseInt(duration) <= 16
        ? [
            'Dek miring.',
            'Relnya basah.',
            'Lampu berkedip.',
            'Ombak naik!',
          ]
        : [
            'Dek ini terasa miring.',
            'Lihat relnya mulai basah.',
            'Lampu lorong mulai berkedip.',
            'Ombak menghantam dinding baja.',
            'Haluan perlahan menghilang.',
            'Air terus naik di tangga.',
            'Di depan masih ada cahaya.',
            'Aku masih memegang pagar.',
            'Sunyi kembali di laut.',
          ];
    const sampleTags = [
      'calm, observant',
      'curious, hushed',
      'tense, uneasy',
      'urgent, breathless',
      'awed, low voice',
      'somber, reflective',
      'watchful',
      'nervous',
      'quietly astonished',
    ];
    const scenes = spec.slots.map((_, i) => {
      const idx = activePanels.indexOf(i + 1);
      return {
        englishAction: 'The water reaches marker ' + i,
        englishSfx: 'Water rushing',
        narration: idx >= 0 && i + 1 !== 7 ? sampleLines[idx] : '',
        voiceTag: idx >= 0 && i + 1 !== 7 ? sampleTags[idx] : '',
      };
    });
    const peakLine =
      parseInt(duration) >= 45
        ? 'Air laut menyapu seluruh haluan dan lampu padam.'
        : parseInt(duration) <= 16
          ? 'Airnya naik cepat!'
          : 'Airnya naik cepat sekali!';
    const check = vi.fn(async () => ({
      visualsMatch: true,
      patches: [{ panel: 7, line: peakLine, voiceTag: 'shocked, tense' }],
    }));
    expect(await alignTravelStory(scenes, spec, { brief: 'Titanic', voiced: true }, check)).toBe(true);
    expect(check).toHaveBeenCalledTimes(1);
    const result = compileCanonicalStoryboardBlueprint(
      { scenes },
      {
        categoryId,
        cameraMode: 'vlog_host',
        includeVoiceover: true,
        dialogueMode: 'narration',
        totalSec: parseInt(duration),
        dialogLanguage: 'indonesian',
      },
    );
    const b = (
      await executeTool(
        'flowstoryboard_prepare_blueprint',
        { categoryId, duration, timeTravelLocationId: 'world_titanic_1912' },
        {},
      )
    ).structuredContent;
    const expected = activePanels.map((p) => spec.slots[p - 1]);
    expect(b.timeline.voiceover_windows).toEqual(expected);
    // A validation call receives the actual host-authored lines, not an empty template.
    b.templates.video_json.audio_design.voiceover.lines = result.videoPromptJson.audio_design.voiceover.lines;
    const checked = await executeTool(
      'flowstoryboard_validate',
      {
        category_id: categoryId,
        duration_preset: duration,
        image_json: b.templates.image_json,
        video_json: b.templates.video_json,
      },
      {},
    );
    for (const video of [
      result.videoPromptJson,
      b.templates.video_json,
      checked.structuredContent.canonical_video_json,
    ]) {
      expect(video.timeline.map((v) => v.time)).toEqual(spec.slots);
      expect(video.audio_design.voiceover.lines.map((l) => l.time)).toEqual(expected);
    }
    expect(result.scenes[6].voiceoverLine).toContain(peakLine);
    expect(b.templates.image_json.panels[6].time).toEqual(spec.slots[6]);
    expect(
      await alignTravelStory(scenes, spec, { brief: topic, voiced: true }, async () => ({
        visualsMatch: false,
        patches: [],
      })),
    ).toBe(false);
  },
);

it('rejects duplicate lines, near-duplicate phrasing, and consecutive identical voiceTags', async () => {
  const spec = buildPanelTimelineSpec('30s', 9, categoryId);
  const baseScenes = () =>
    spec.slots.map((_, i) => ({
      englishAction: 'Ash cloud rises over Anyer ' + i,
      englishSfx: 'Distant volcanic rumble',
      narration: i === 1 ? 'Langitnya gelap banget.' : i === 6 ? 'Awan abu menutup matahari!' : '',
      voiceTag: i === 1 ? 'awed, low voice' : i === 6 ? 'urgent, tense' : '',
    }));

  const exactDup = baseScenes();
  exactDup[6].narration = 'Langitnya gelap banget.';
  expect(
    await alignTravelStory(exactDup, spec, { brief: 'Krakatau 1883', voiced: true }, async () => ({
      visualsMatch: true,
      patches: [],
    })),
  ).toBe(false);

  const nearDup = baseScenes();
  nearDup[6].narration = 'Langitnya mulai gelap banget!';
  expect(
    await alignTravelStory(nearDup, spec, { brief: 'Krakatau 1883', voiced: true }, async () => ({
      visualsMatch: true,
      patches: [],
    })),
  ).toBe(false);

  const dupTag = baseScenes();
  dupTag[6].voiceTag = 'awed, low voice';
  expect(
    await alignTravelStory(dupTag, spec, { brief: 'Krakatau 1883', voiced: true }, async () => ({
      visualsMatch: true,
      patches: [],
    })),
  ).toBe(false);

  const fixed = await alignTravelStory(exactDup, spec, { brief: 'Krakatau 1883', voiced: true }, async () => ({
    visualsMatch: true,
    patches: [{ panel: 7, line: 'Cahaya matahari hilang tertutup abu!', voiceTag: 'shocked, hushed' }],
  }));
  expect(fixed).toBe(true);
  expect(exactDup[6].narration).toBe('Cahaya matahari hilang tertutup abu!');
  expect(exactDup[6].voiceTag).toBe('shocked, hushed');
});

it('anchors the final render in the illustrated era even when a location photo is absent', () => {
  const render = buildStoryboardRenderPrompt({
    categoryId,
    timeTravelLocationId: 'jakarta_pliocene',
    imagePromptJson: { grid_layout: { total_panels: 9 } },
  });
  expect(render).toContain('Pliocene reconstruction');
  expect(render).toContain('DISASTER SPECTACLE TIMING LOCK');
  expect(render).toContain('7. Defining spectacle');
  expect(render).not.toContain('7. Iconic instant');
});
it('rejects a second failed repair and preserves a muted storyboard', async () => {
  const request = vi.fn(async () => ({
    verdicts: [{ index: 0, connected: false, patches: [{ beat: 3, line: 'Terang sekali!' }] }],
  }));
  expect(await reviewTravelIdeas([idea], 3, topic, request)).toEqual([]);
  expect(request).toHaveBeenCalledTimes(2);
  const scenes = Array.from({ length: 9 }, () => ({
    englishAction: 'Watch the tide',
    narration: 'Suara tambahan',
  }));
  expect(
    await alignTravelStory(
      scenes,
      buildPanelTimelineSpec(30, 9, categoryId),
      { brief: topic, voiced: false },
      async () => ({ visualsMatch: true, patches: [] }),
    ),
  ).toBe(true);
  expect(scenes.every((s) => !s.narration && !s.dialogue && !s.voiceoverLine)).toBe(true);
});

it('accepts solo host variants, hyphen/quote quirks, repaired multi-speaker links, and re-indexed single verdicts', async () => {
  const krakatauSolo = {
    title: 'Abu Krakatau di Anyer',
    suggestedLocation: 'Anyer, Selat Sunda, 1883',
    storyBeats: [
      'Di dermaga kayu dekat perahu "jukung", air surut menjauh - Penjelajah Waktu: "Lho, airnya surut sejauh itu?".',
      'Burung laut terbang menjauhi cakrawala.',
      'Awan abu menutup langit — Penjelajah Waktu: "Langitnya langsung gelap!"',
    ],
  };
  const soloReview = vi.fn(async (payload) => {
    expect(payload.candidates[0].invalidStructure).toBe(false);
    expect(payload.candidates[0].title).toBe('Abu Krakatau di Anyer');
    return { verdicts: [{ index: 0, connected: true }] };
  });
  const soloRes = await reviewTravelIdeas([krakatauSolo], 3, 'krakatau_selat_sunda_1883', soloReview);
  expect(soloRes).toHaveLength(1);
  expect(soloRes[0].storyBeats[0]).toBe(
    'Di dermaga kayu dekat perahu \'jukung\', air surut menjauh — Penjelajah Waktu: "Lho, airnya surut sejauh itu?"',
  );

  const missingLinksExchange = {
    title: 'Nelayan Anyer 1883',
    suggestedLocation: 'Anyer, 1883',
    storyBeats: [
      'Nelayan menunjuk cakrawala - Nelayan: "Jangan tambatkan perahu di sini!"',
      'Ombak menarik pasir pantai.',
      'Host mundur ke bukit - Host: "Baik Pak, saya naik!"',
    ],
  };
  const repairReview = vi
    .fn()
    .mockResolvedValueOnce({
      verdicts: [
        {
          index: 0,
          connected: false,
          patches: [{ beat: 3, line: '"Baik Pak, saya ikut naik sekarang!"' }],
          timeTravelDialogueLinks: [
            { beat: 3, previousBeat: 1, anchor: 'tambatkan perahu', relation: 'answer' },
          ],
        },
      ],
    })
    .mockResolvedValueOnce({ verdicts: [{ index: 0, connected: true }] });
  const repaired = await reviewTravelIdeas([missingLinksExchange], 3, 'krakatau_selat_sunda_1883', repairReview);
  expect(repaired).toHaveLength(1);
  expect(repaired[0].storyBeats[2]).toBe('Host mundur ke bukit — Host: "Baik Pak, saya ikut naik sekarang!"');

  const reindexReview = vi
    .fn()
    .mockResolvedValueOnce({
      verdicts: [
        { index: 0, connected: false },
        {
          index: 1,
          connected: false,
          patches: [{ beat: 3, line: 'Gelap sekali!' }],
        },
      ],
    })
    .mockResolvedValueOnce({ verdicts: [{ index: 0, connected: true }] });
  const reindexed = await reviewTravelIdeas([idea, idea], 3, topic, reindexReview);
  expect(reindexed).toHaveLength(1);
  expect(reindexed[0].storyBeats[2]).toBe('Langit berpijar — Host: "Gelap sekali!"');
});
