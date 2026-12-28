import { expect, it } from 'vitest';
import { checkScript, storyboard, writer, editor } from '../lib/flowstoryboard/master-narrative.mjs';
import { scriptText, dramaVideo } from '../lib/flowstoryboard/drama-output.mjs';
import { normalizeEpisodeCountPreset } from '../lib/flowstoryboard/microdrama-series-engine.mjs';
import { parseDurationSeconds } from '../lib/flowstoryboard/video-duration.mjs';
import { runtimes } from '../lib/flowstoryboard/drama-catalog.mjs';

const turns=[{speaker:'Rian',line:'Pak, dengar?',gesture:'Rian menunduk.'},{speaker:'Pak Hasan',line:'Dari bawah?',delivery:'berbisik'}];
const book={
  characters:turns.map(t=>({name:t.speaker,clothing:'Jas hujan',englishAnchor:'Raincoat'})),
  scenes:[{title:'Ketukan',place:'Buritan',time:'Malam',beats:Array.from({length:10},(_,i)=>({
    action:'Ketukan ke-'+i,englishAction:'Knock '+i,turns:i?[]:turns,sfx:'Tok!',vfx:'Kilat',
    state:'Tali putus.',endCard:'BERSAMBUNG'
  }))}]
};

it.each([30,45,60,90,120,180])('distributes complete exchanges over %i seconds',seconds=>{
  expect(runtimes.map(v=>parseDurationSeconds(v))).toContain(seconds);
  expect(checkScript(book,8,seconds)).toEqual([]);
  const project={...storyboard(book,8,seconds,true),episodicConfig:{totalEpisodes:2}};
  const beats=project.scenes.flatMap(s=>s.beats);
  expect(beats).toHaveLength(10);
  expect(beats.flatMap(b=>b.turns)).toEqual(turns);
  expect(beats.at(-1).end).toBe(seconds);
  expect(beats.every((b,i)=>b.start===(beats[i-1]?.end||0)&&b.end>b.start)).toBe(true);
  expect(scriptText(project)).toContain('PAK HASAN (berbisik)');
  expect(scriptText(project)).not.toMatch(/SFX|Durasi|\[\d/);
  expect(scriptText(project,true)).toContain('SFX — Tok!');
  expect(scriptText(project).match(/BERSAMBUNG/g)).toHaveLength(1);
  expect(storyboard(book,8,seconds,false).scenes.at(-1).beats.at(-1).endCard).toBe('');
  const video=dramaVideo({audio_design:{voiceover:{}}},project.scenes);
  expect(video.timeline.flatMap(t=>t.shots.flatMap(s=>s.dialogue))).toEqual(turns);
  expect(video.audio_design.voiceover).toBeUndefined();
});

it('keeps master rules in both stages and supports saved seasons',()=>{
  for(const letter of 'ABCDEFGHI') for(const prompt of [writer,editor]) expect(prompt).toContain('## '+letter+'.');
  for(const n of [1,2,3,4,5,6,8,12]) expect(normalizeEpisodeCountPreset(n,'microdrama')).toBe(n);
});
it('removes old VO markers and requests correction of invalid dialogue',()=>{
  const script=scriptText({scenes:[{voiceoverLine:'1. [0.0s-7.5s] [gasps] Rian: "Pak!"'}]});
  expect(script).toContain('RIAN\n“Pak!”');
  expect(script).not.toMatch(/gasps|7.5s/);
  const bad=structuredClone(book);
  bad.scenes[0].beats[0].turns[0].line='[whispering] Pak!';
  expect(checkScript(bad,8,60).length).toBeGreaterThan(0);
});
