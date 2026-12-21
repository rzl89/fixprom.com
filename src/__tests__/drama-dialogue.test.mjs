import { afterEach, expect, it, vi } from 'vitest';
import { executeTool } from '../../api/mcp.js';
import {
  parseDramaBeat,
  closingQuestion,
  dramaSpeech,
  reviewDramaPreviews,
  dramaTurnIssues,
} from '../lib/flowstoryboard/drama-dialogue.mjs';
import { buildPreviousEpisodeBridgeContext } from '../lib/flowstoryboard/microdrama-series-engine.mjs';
import {
  buildMicrodramaDialogueRules,
  buildMicrodramaStoryboardRules,
} from '../lib/flowstoryboard/microdrama-studio-rules.mjs';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { lines, panels, beats } from './fixtures/drama-conversation.mjs';
const review = { index: 0, connected: true, panels };
const idea = { title: 'Dua tanda tangan', storyBeats: beats };
const limits = Array(8).fill(16);
afterEach(() => vi.unstubAllGlobals());
it('separates legacy speaker suffixes from actions in both screenshots and never guesses from the action', () => {
  expect(
    parseDramaBeat(
      'Panel 3 — Petugas arsip menunjukkan jam dinding. Petugas: "Berkas harus keluar sebelum lima."',
    ),
  ).toEqual({
    visualDesc: 'Petugas arsip menunjukkan jam dinding.',
    speakerLabel: 'Petugas',
    spokenLine: 'Berkas harus keluar sebelum lima.',
  });
  expect(parseDramaBeat('Panel 5 [Pintu] — Rani meraih map — Pak Darman: “Tunggu dulu!”')).toEqual({
    visualDesc: 'Rani meraih map',
    speakerLabel: 'Pak Darman',
    spokenLine: 'Tunggu dulu!',
  });
  expect(parseDramaBeat('Rani melihat Sinta. “Tunggu!”').speakerLabel).toBe('');
  expect(parseDramaBeat(beats[7])).toEqual({ visualDesc: lines[7][1], speakerLabel: '', spokenLine: '' });
});
it('reviews an entire batch once, preserving visuals, speaker, and the final silent reaction', async () => {
  const draft = {
    ...idea,
    storyBeats: beats.map((b) => b.replace('gak', 'tidak').replace('tapi', 'tetapi')),
  };
  const ask = vi.fn(async () =>
    JSON.stringify({ reviews: [review, { ...review, index: 1, connected: false }] }),
  );
  const result = await reviewDramaPreviews([draft, idea], limits, '', ask);
  expect(ask).toHaveBeenCalledTimes(1);
  expect(result).toEqual([idea]);
  expect(closingQuestion(result[0].storyBeats)).toEqual({
    speaker: 'Rani',
    question: lines[6][2],
    action: lines[7][1],
  });
  expect(closingQuestion(beats.slice(0, 7))).toBeNull();
});
it('rejects a second reveal, speaker swap, wrong reply target or overlong turn without falling back to the draft', async () => {
  for (const [idx, changes] of [
    [7, { dialogueSpeaker: 'Darman', dialogue: 'Mau aku bacakan nama kedua?', reactionOnly: false }],
    [1, { dialogueSpeaker: 'Sinta' }],
    [2, { replyToPanel: 1 }],
    [0, { dialogue: 'Bukan '.repeat(18) }],
  ]) {
    const altered = panels.map((row, i) => (i === idx ? { ...row, ...changes } : row));
    expect(
      await reviewDramaPreviews([idea], limits, '', async () =>
        JSON.stringify({ reviews: [{ ...review, panels: altered }] }),
      ),
    ).toEqual([]);
  }
});
it('tracks the preceding speaker across a pause and errors when the reviewer attributes speech to a reaction', () => {
  expect(dramaTurnIssues([panels[0], panels[7], { ...panels[2], replyToPanel: 1 }])).toEqual([]);
  expect(dramaTurnIssues([{ ...panels[0], reactionOnly: true }])).not.toEqual([]);
});
it('passes actual previous speech and forms of address into both Indonesian and Korean production styles', () => {
  const previousEpisodeContext = buildPreviousEpisodeBridgeContext({ episodeNumber: 1, scenes: panels });
  expect(previousEpisodeContext.spokenTurns).toHaveLength(7);
  for (const culturalStylePreset of ['indonesia_modern', 'korean_drama_realistic']) {
    const rules = buildMicrodramaStoryboardRules({
      episodeNumber: 2,
      totalEpisodes: 4,
      culturalStylePreset,
      previousEpisodeContext,
    });
    expect(rules).toContain(lines[6][2]);
    expect(rules).toContain('Pak, saya harus periksa');
    expect(rules).toContain('gak akan');
    expect(rules).not.toContain('yes, but...');
  }
  expect(buildMicrodramaDialogueRules({ dialogLanguage: 'english' })).not.toContain('gak akan');
});
it('keeps the last question and the silent listener separate in the video timeline', () => {
  const scenes = panels.map((r, i) => ({
    ...r,
    dialogue: r.dialogue ? r.dialogueSpeaker + ': "' + r.dialogue + '"' : '',
    action: lines[i][1],
    englishAction:
      i === 7
        ? 'Sinta lowers her eyes and slowly grips her sleeve without speaking.'
        : 'Rani looks at Sinta across the open folder as Darman holds the page steady.',
    silentBeatReason: i === 7 ? 'Sinta terdiam.' : '',
    visibleCharacters: ['Rani', 'Sinta', 'Darman'],
  }));
  const pkg = compileCanonicalStoryboardBlueprint(
    { characters: ['Rani', 'Sinta', 'Darman'].map((name) => ({ name, role: name })), scenes },
    {
      categoryId: 'microdrama',
      includeVoiceover: true,
      dialogueMode: 'character_dialogue',
      dialogLanguage: 'indonesian',
      totalSec: 60,
      targetPanelCount: 8,
    },
  );
  expect(pkg.videoPromptJson.timeline[6].audio).toContain(lines[6][2]);
  expect(pkg.videoPromptJson.timeline[6].audio).toContain('speaker: Rani');
  expect(pkg.scenes[7].dialogue).toBeFalsy();
  expect(pkg.videoPromptJson.timeline[7].audio).not.toContain(lines[6][2]);
});
it('shares the guidance with MCP ideas and storyboard, respecting selected language and category', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json([])),
  );
  for (const tool of ['flowstoryboard_pro', 'generate_viral_ideas']) {
    const run = async (categoryId, voiceoverLanguage) =>
      (
        await executeTool(tool, {
          categoryId,
          category: categoryId,
          voiceoverLanguage,
          topic: 'Dokumen',
          duration: '60s',
        })
      ).structuredContent;
    const result = await run('microdrama', 'ID');
    expect(result.execution).toBe('chat_host');
    expect(result.directions || result.directives).toContain(dramaSpeech());
    expect(JSON.stringify(await run('microdrama', 'JV'))).not.toContain('gak akan');
  }
});
