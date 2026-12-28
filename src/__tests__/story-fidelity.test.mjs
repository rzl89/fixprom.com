import { expect, it } from 'vitest';
import { narrativeSource, planNarration, reviewScenes, storyRules } from '../lib/flowstoryboard/story-fidelity.mjs';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { synchronizeVideoJsonDuration } from '../lib/flowstoryboard/video-duration.mjs';

const source = 'Visual: Stasiun tua\nVO: Aku menunggu ibu.\nVisual: Kereta berlalu\nNarasi: Kereta terakhir sudah pergi.';
const spoken = 'Aku menunggu ibu. Kereta terakhir sudah pergi.';
it('separates narration from directions, topics, dialogue and silent modes', () => {
  expect(narrativeSource('stickman',source,'auto')).toBe(spoken);
  expect(narrativeSource('stickman','Visual: hujan VO: Aku menunggu. SFX: air','narration')).toBe('Aku menunggu.');
  expect(narrativeSource('what-if',spoken,'narration')).toBe(spoken);
  expect(narrativeSource('what-if','Hujan di stasiun','narration')).toBe('');
  expect(narrativeSource('time-travel','Pengalaman di Pakuan sekitar 1500 M','narration')).toBe('');
  for (const mode of ['none','character_dialogue']) expect(narrativeSource('stickman',source,mode)).toBe('');
  expect(narrativeSource('microdrama',source,'auto')).toBe('');
  expect(storyRules('microdrama',source)).toContain('Preserve supplied spoken lines');
  expect(storyRules('product-story',source)).toBe('');
  expect(storyRules('stickman','')).toBe('');
});
it('keeps the original text across scenes, image panels and resynchronized video slots', () => {
  const narrationPlan = planNarration(spoken,8);
  const scenes = Array.from({length:8},()=>({summary:'Ibu menunggu kereta',englishAction:'Mother waits for a train.',narration:'Kalimat asing.'}));
  const pkg = compileCanonicalStoryboardBlueprint({scenes},{categoryId:'stickman',dialogueMode:'narration',targetPanelCount:8,totalSec:30,narrationPlan});
  expect(pkg.scenes.map(s=>s.voiceoverLine)).toEqual(narrationPlan);
  expect(pkg.imagePromptJson.panels.map(p=>p.voiceover)).toEqual(narrationPlan);
  for (const video of [pkg.videoPromptJson,synchronizeVideoJsonDuration(pkg.videoPromptJson,60,8)]) {
    expect(video.audio_design.voiceover.lines.map(l=>l.line).join(' ')).toBe(spoken);
    expect(JSON.stringify(video.timeline)).not.toContain('Kalimat asing');
  }
});
it('flags unrelated scenes, changed lines and speech that exceeds its time slot', () => {
  const pkg = {scenes:[{summary:'Kapal berlabuh',voiceoverLine:'Pergi'}],imagePromptJson:{panels:[{action:'Ship docks'}]}};
  expect(reviewScenes(pkg,source,[spoken],[1])).toHaveLength(4);
});
