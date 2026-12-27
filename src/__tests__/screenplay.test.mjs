import { expect, it } from 'vitest';
import { formatScript, repairScript, scriptRules, scriptIssues, shotNotes } from '../lib/flowstoryboard/screenplay.mjs';
import { dramas } from '../lib/flowstoryboard/drama-catalog.mjs';
import { buildPreviousEpisodeBridgeContext } from '../lib/flowstoryboard/microdrama-series-engine.mjs';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { buildMusePrompts } from '../lib/muse-prompts';

const characters = ['Rian','Pak Hasan'].map(name => ({ name, clothing:'Blue cotton shirt with orange life jacket' }));
const lines = ['Pak, mesinnya mati!', 'Coba periksa tangkinya dulu.', 'Masih penuh, Pak!', 'Tunggu. Kamu dengar itu?'];
const scenes = lines.map((line,i) => {
  const speaker = characters[i%2].name;
  return {sceneNumber:i+1, action:['Rian menarik tali.','Hasan menunjuk tangki.','Rian membuka tutup tangki.','Hasan menoleh.'][i],
    englishAction:'The fisherman turns toward the boat engine and steadies his hand on the railing ' + i,
    dialogueSpeaker:speaker, dialogue:speaker + ': "' + line + '"', visibleCharacters:[speaker],
    dialogueIntent:'menanggapi', dialogueRespondsTo:'mesin', englishSfx:'Three knocks underneath the boat',
    script:{title:i<2?'Mesin mati':'Ketukan', delivery:'berbisik',sfx:'Tiga ketukan',vfx:'Kilat',endCard:'BERSAMBUNG…',
      transition:'CUT TO BLACK',directionEn:'Lightning reveals the fishing net.',state:'Rian menggenggam senter, jasnya basah.'}};
});
it('keeps a distinct writing cue for every catalog genre', () => {
  const keys = new Set(dramas.map(d=>d.genre));
  expect(keys.size).toBe(18);
  for (const key of keys) expect(scriptRules('Genre — '+key,60,8,1,4)).toContain(key+' — ');
  expect(scriptRules('Genre — Survival',60,8,1,4)).toContain('Hindari unsur gaib');
  expect(scriptRules('',60,8,4,4)).toContain('Tuntaskan');
});
it('groups alternating speakers, preserves handoff and keeps editing text out of Muse and footage', () => {
  const pkg=compileCanonicalStoryboardBlueprint({characters,scenes},{categoryId:'microdrama',targetPanelCount:4,totalSec:60,episodicConfig:{episodeNumber:1,totalEpisodes:1}});
  const project={characters,categoryId:'microdrama',scenes:pkg.scenes};
  expect(pkg.validationReport.microdramaQualityRuleCompliant).toBe(true);
  const text=formatScript({...project,title:'Ombak',episode:1,total:1,seconds:60});
  expect(text.match(/ADEGAN \d/g)).toHaveLength(2);
  for (const line of lines) expect(text).toContain('“'+line+'”');
  expect(text).toContain('PAK HASAN (berbisik)');
  expect(text).not.toContain('BERSAMBUNG');
  expect(buildPreviousEpisodeBridgeContext(project).lastState).toContain('jasnya basah');
  const muse=buildMusePrompts(project,pkg.imagePromptJson,pkg.videoPromptJson,true,'text').full();
  expect(muse).toContain('Lightning reveals');
  expect(muse).not.toContain('BERSAMBUNG');
  expect(JSON.stringify(pkg.videoPromptJson)).not.toContain('BERSAMBUNG');
  expect(shotNotes(scenes[3].script,true,true).endCard).toBe('BERSAMBUNG…');
  expect(shotNotes(scenes[3].script,false,true).endCard).toBe('');
});
it('repairs the draft and checks every revision before delivery',async()=>{
  const drafts=[{characters,scenes:[]},{characters,scenes}];
  const result=await repairScript({draft:{},remaining:()=>60000,inspect:async d=>{
    const issues=scriptIssues(d,4);
    return issues.length?{issues}:{package:d};
  },revise:async()=>drafts.shift()});
  expect(result.package.scenes).toEqual(scenes);
  expect(drafts).toHaveLength(0);
});
it('never releases a corrupt script after the provider budget expires',async()=>{
  const result=await repairScript({draft:{},remaining:()=>0,inspect:async()=>({issues:['missing cast']})});
  expect(result.package).toBeUndefined();
});
it('detects a stuck provider without repeatedly submitting the same failed draft',async()=>{
  let calls=0;
  const result=await repairScript({draft:{},remaining:()=>60000,inspect:async()=>({issues:['missing cast']}),revise:async()=>{calls++;return {};}});
  expect(calls).toBe(2);
  expect(result.package).toBeUndefined();
});
