import { describe, expect, it, vi } from 'vitest';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { buildMusePrompts, museDirections, refineAction } from '@/lib/muse-prompts';
import { compileCanonicalStoryboardBlueprint } from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import type { Project, StoryboardImagePromptJSON, StoryboardVideoPromptJSON } from '@/types';

function example(categoryId: string) {
  const result = compileCanonicalStoryboardBlueprint({
    characters: [{ name: 'Rani', englishAnchor: 'A woman in a blue coat' }],
    worldBible: { englishEnvironment: 'A quiet workshop at dawn' },
    scenes: Array.from({ length: 9 }, (_, i) => ({
      englishAction: i ? 'Rani looks down at the table.' : 'Rani turns the handle.',
      englishSetting: 'A quiet workshop at dawn',
      englishEquipment: i ? '' : 'Rani holds a brass wrench in her left hand.',
      englishSfx: 'Soft footsteps',
      englishKeyObject: 'oak table',
      keyObject: 'meja kayu',
      englishReaction: 'Her eyes widen.',
    })),
  }, { categoryId, includeVoiceover: false, totalSec: 15, panelMode: 'manual', targetPanelCount: 9 });
  const project = { ...result, categoryId } as Project;
  const video = result.videoPromptJson as StoryboardVideoPromptJSON;
  return { project, video, image: result.imagePromptJson as StoryboardImagePromptJSON };
}

describe('Muse.ai text export', () => {
  it.each(CONTENT_CATEGORIES.map(c => c.id))('compiles both modes in %s without a network call', id => {
    const { project, image, video } = example(id);
    for (const mode of ['image', 'text'] as const) {
      const pack = buildMusePrompts(project, image, video, false, mode);
      expect(pack.clips).toHaveLength(project.scenes.length);
      const all = pack.full();
      expect(all).toContain(museDirections[id]);
      expect(all).not.toMatch(/[{}[\]`]|undefined|NaN|meja kayu|IMAGE_A|dB|WPM/);
      expect(all.includes('reference in order')).toBe(mode === 'image');
      expect(pack.clips[0].prompt()).toContain('brass wrench in her left hand');
      expect(pack.clips[1].prompt()).not.toContain('wrench');
      expect(pack.clips[0].prompt().includes('supplied scene image')).toBe(mode === 'image');
      expect(all).toContain(video.timeline.at(-1)!.time);
      expect(all).toContain('No speech');
    }
  });

  it('keeps speaker, original dialogue, silence and equipment changes across clips', () => {
    const { project, image, video } = example('microdrama');
    video.dialogue_mode = 'character_dialogue';
    video.audio_design.voiceover.lines = [{ time: video.timeline[1].time, speaker: 'Rani', line: 'Tunggu di sini!' }];
    project.scenes[0].dialogue = 'stale';
    project.scenes[1].englishEquipment = 'The silver sword stays in its scabbard.';
    const pack = buildMusePrompts(project, image, video, true, 'text');
    expect(pack.clips[0].prompt()).not.toMatch(/stale|Tunggu|sword/);
    expect(pack.clips[1].prompt()).toContain('Rani says “Tunggu di sini!”');
    expect(pack.full({ 1: 'Rani pauses.' })).toContain('Rani pauses. The silver sword stays in its scabbard.');
    expect(buildMusePrompts(project, image, video, false, 'text').full()).not.toContain('Tunggu');
  });

  it('places a commercial narration window only at its starting shot', () => {
    const { project, image, video } = example('affiliate-marketing');
    video.dialogue_mode = 'narration';
    video.audio_design.voiceover.lines = [{ time: video.timeline[1].time.split('-')[0] + '-5.0s', line: 'Perhatikan warnanya.' }];
    const pack = buildMusePrompts(project, image, video, true, 'image');
    expect(pack.clips[1].prompt()).toContain('The narrator says “Perhatikan warnanya.”');
    expect(pack.full().match(/Perhatikan/g)).toHaveLength(1);
  });

  it('leaves the action unchanged when local AI is unavailable or returns structured data', async () => {
    expect(await refineAction('test')).toBeNull();
    const destroy = vi.fn();
    const model = { availability: async () => 'available', create: async () => ({ prompt: async () => '{}', destroy }) };
    await expect(refineAction('test', model)).rejects.toThrow();
    expect(destroy).toHaveBeenCalled();
  });
});
