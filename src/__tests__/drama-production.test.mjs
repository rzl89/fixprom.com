import { expect, it } from 'vitest';
import { dramas } from '../lib/flowstoryboard/drama-catalog.mjs';
import { fitDrama } from '../lib/flowstoryboard/delivery.mjs';
import { storyboard } from '../lib/flowstoryboard/master-narrative.mjs';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { connectScript, dramaImage, dramaVideo, validateDrama } from '../lib/flowstoryboard/drama-output.mjs';
import { buildContinuousClipSegmentsPack, buildPreviousEpisodeBridgeContext } from '../lib/flowstoryboard/microdrama-series-engine.mjs';
import { generateStoryboardVideoJson, validateStoryboardPackage } from '../lib/prompt-compiler.ts';

const cast = [
  { name:'Zia', appearance:'Short hair', clothing:'Green jacket', englishAnchor:'Short hair. Canonical wardrobe locked across all Microdrama shots: Green jacket. AND Copper bird.' },
  { name:'Ori', appearance:'Copper bird', englishAnchor:'Copper bird' },
];
const options = { categoryId:'microdrama', totalSec:30, targetPanelCount:4, dialogLanguage:'indonesian', targetAspectRatio:'9:16' };
const turn = { speaker:'Zia', line:'Tunggu.', delivery:'Pelan', gesture:'Angkat tangan' };
const first = { action:'Layar bertuliskan “Jalur 09”.', englishAction:'Screen reads “Route 09”.', camera:'Pan left', state:'Door open', turns:[turn], start:0, end:3 };
const second = { action:'Huruf pada pintu: TUTUP 10 HARI.', englishAction:'Sign: CLOSED 10 DAYS.', camera:'Tilt up', sfx:'Whistle', turns:[], transition:'Fade', start:3, end:5 };
const base = { duration_seconds:5, audio_design:{ music_mood:'Soft', sfx_layers:'Rain', voiceover:{lines:[{line:'stale'}]} }, negative_prompt:'no text, NO TALKING, watermark, Watermark' };

it.each([...new Set(dramas.map(item => item.genre))])('preserves the active %s script in standalone and continuing episodes', genre => {
  const story = dramas.find(item => item.genre === genre);
  for (const episodeNumber of [1,2]) {
    const script = { genre, characters:cast, scenes:[{ title:story.title, beats:[
      first, second, {action:story.conflict, turns:[{speaker:'Ori', line:story.hook}]},
      {action:story.twist, turns:[]}, {action:story.ending, turns:[]},
    ] }] };
    const previousEpisodeContext = episodeNumber === 2 ? {lockedCharacters:cast.toReversed()} : null;
    const draft = storyboard(fitDrama(script,4,previousEpisodeContext),4,30,episodeNumber === 2);
    const pkg = connectScript(compileCanonicalStoryboardBlueprint(draft, {
      ...options, episodicConfig:{episodeNumber, totalEpisodes:episodeNumber === 1 ? 1 : 4, previousEpisodeContext},
    }), draft);
    const {characters, scenes, videoPromptJson:video, imagePromptJson:image} = pkg;
    const prompt = JSON.stringify(video);
    expect(prompt).not.toMatch(/Canonical wardrobe|CLOSED 10 DAYS|Route 09|spoken VO|Lawan Bicara/);
    expect(prompt).toContain('TUTUP 10 HARI');
    expect(prompt).toContain('Jalur 09');
    expect(video.consistency_lock).toBe(image.global_consistency.anchor_description);
    expect(video.consistency_lock.split('\n').find(line => line.startsWith('Zia'))).not.toContain('Copper');
    expect(video.timeline.flatMap(p => p.shots.flatMap(s => s.dialogue.map(t => t.line)))).toEqual(['Tunggu.',story.hook]);
    expect(validateDrama(video, scenes, characters).issues).toEqual([]);
    const project = { ...pkg, categoryId:'microdrama', selectedIdea:{estimatedDuration:'30s'}, masterStoryboardVideoPrompt:video };
    const rebuilt = generateStoryboardVideoJson(project, image);
    expect(rebuilt.timeline).toEqual(video.timeline);
    expect(validateStoryboardPackage(image,rebuilt,scenes,characters).timingTotal10s).toBe(true);
    expect(buildPreviousEpisodeBridgeContext(pkg).lockedCharacters.map(c => c.englishAnchor).sort()).toEqual(['Copper bird','Short hair.']);
  }
});

it('retains exact turns and pauses, warns on an infeasible shot, gaps and overlaps', () => {
  const scenes = [{beats:[{...first,end:1,pauseSeconds:1},second]}];
  const video = dramaVideo(base,scenes,cast);
  expect(video.timeline[0].shots[0].dialogue).toEqual([turn]);
  expect(video.timeline[0].shots.map(s => s.duration_seconds)).toEqual([1,2]);
  expect(video.timeline[0].shots[1].direction).toContain('Tilt up');
  expect(video.timeline[0].shots[1].sound).toBe('Whistle');
  expect(video.audio_design).not.toHaveProperty('voiceover');
  expect(video.audio_design.sfx_layers).toContain('Rain');
  expect(video.negative_prompt.match(/watermark/gi)).toHaveLength(1);
  expect(video.negative_prompt).not.toMatch(/no talking/i);
  expect(dramaVideo(video,scenes,cast)).toEqual(video);
  const report = validateDrama(video,scenes,cast);
  expect(report.issues.join(' ')).toMatch(/perlu sekitar.*durasi/);
  expect(report.cues[0].start).toBeNull();
  const overlap = [{beats:[first]},{beats:[{...second,start:2}]}];
  expect(validateDrama(dramaVideo(base,overlap), overlap).timing).toBe(false);
});

it('does not invent a speaking partner, split long quotes or reassign unnamed dialogue', () => {
  const line = 'Aku punya lima belas menit untuk mencari jawaban sebelum kita semua terpaksa meninggalkan rumah ini.';
  const draft = fitDrama({characters:cast.slice(0,1),scenes:[{action:'Menunggu', turns:[{line}]}]},1);
  const pkg = compileCanonicalStoryboardBlueprint(storyboard(draft,1,30,false),{...options,targetPanelCount:1});
  expect(pkg.characters).toHaveLength(1);
  expect(draft.scenes[0].beats[0].turns).toMatchObject([{speaker:'',line}]);
  const scenes = [{beats:[{...first,turns:[{speaker:'',line}]}]}];
  expect(validateDrama(dramaVideo(base,scenes),scenes).issues.join()).toContain('pembicara');
});

it('repairs saved references without mutation and keeps prop text in segmented prompts', () => {
  const scenes = [{beats:[first,second]}];
  const image = {global_consistency:{anchor_description:cast[0].englishAnchor},panels:[{description:first.englishAction}]};
  const clean = dramaImage(image,scenes,cast);
  expect(image.panels[0].description).toContain('Route 09');
  expect(JSON.stringify(clean)).not.toContain('Route 09');
  expect(dramaImage(clean,scenes,cast)).toEqual(clean);
  const pack = buildContinuousClipSegmentsPack({...options, scenes,characters:cast,panelCount:1,totalSeconds:5});
  expect(pack.copyAllSegmentsPromptText).toContain('TUTUP 10 HARI');
  expect(pack.copyAllSegmentsPromptText).not.toMatch(/Route 09|CLOSED 10 DAYS|Canonical wardrobe/);
  expect(pack.fullContinuousVoiceoverScript).toBe('Tunggu.');
});

it('distinguishes dialogue pressure from an invalid timeline and keeps all named roles in render prompts', async () => {
  const { buildStoryboardRenderPrompt } = await import('../lib/flowstoryboard/storyboard-image-renderer.mjs');
  const { synchronizeVideoJsonDuration } = await import('../lib/flowstoryboard/video-duration.mjs');
  const characters = Array.from({length:6}, (_,i) => ({name:'Actor '+i, appearance:'Detailed reference for the performer with a distinct silhouette '+i}));
  const scenes = [{beats:[{...first, pauseSeconds:4, turns:[{...turn,speaker:'Actor 0'}]}, second]}];
  const video = dramaVideo(base,scenes,characters);
  expect(validateDrama(video,scenes,characters)).toMatchObject({timelineValid:true,dialogueValid:true,timing:false});
  const changed = synchronizeVideoJsonDuration(video,15,1);
  expect(changed.timeline).toEqual(video.timeline);
  expect(validateDrama(changed,scenes,characters).timelineValid).toBe(false);
  const image = dramaImage({aspect_ratio:'9:16',grid_layout:{total_panels:1},panels:[{}]},scenes,characters);
  const render = buildStoryboardRenderPrompt({imagePromptJson:image,scenes,categoryId:'microdrama'});
  expect(render).toContain('Actor 5');
  expect(render).toContain('Pan left');
  expect(render).toContain('Jalur 09');
  expect(render).not.toContain('Route 09');
});
