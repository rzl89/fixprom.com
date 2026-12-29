import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { buildStaticFirstIdeasSystemPrompt, buildStaticFirstStorySystemPrompt } from '../../api/generate.js';
import { executeTool } from '../../api/mcp.js';
import { buildTimeTravelLocationDirective } from '../data/time-travel-locations.mjs';
import { buildStoryboardRenderPrompt } from '../lib/flowstoryboard/storyboard-image-renderer.mjs';
import { compileCanonicalStoryboardBlueprint } from '../lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { resolveEffectivePanelSpec } from '../lib/flowstoryboard/adaptive-panel-engine.mjs';

beforeEach(() => { vi.stubGlobal('fetch', vi.fn(async () => Response.json([]))); });
afterEach(() => { vi.unstubAllGlobals(); });

const categoryId = 'time-travel';
const cameraMode = 'auto';
const settings = { categoryId, cameraMode };
it.each([
  ['world_titanic_1912', 'Titanik', '15 April 1912'],
  ['world_cretaceous_66m', 'Meteor zaman dinosaurus', 'asteroid trail'],
])(
  'applies the same witness event to Studio, MCP and render prompts for %s',
  async (locationId, topic, key) => {
    const location = buildTimeTravelLocationDirective({ categoryId, locationId, stage: 'storyboard' });
    const web = buildStaticFirstStorySystemPrompt({
      ...settings,
      timeTravelStoryLocationDirective: location,
    }).systemPrompt;
    const ideas = buildStaticFirstIdeasSystemPrompt({
      ...settings,
      timeTravelIdeasLocationDirective: location,
    }).systemPrompt;
    const mcp = await executeTool('flowstoryboard_prepare_blueprint', { ...settings, premise: topic }, {});
    const list = await executeTool('generate_viral_ideas', { ...settings, category: categoryId, topic }, {});
    const render = buildStoryboardRenderPrompt({
      ...settings,
      timeTravelLocationId: locationId,
      imagePromptJson: { grid_layout: { total_panels: 9 } },
    });
    for (const s of [
      web,
      ideas,
      mcp.structuredContent.timeTravelCreativeRules,
      list.structuredContent.directives.join(' '),
      render,
    ]) {
      expect(s).toContain('MIXED WITNESS POV');
      expect(s).toContain(key);
      expect(s).toContain('ACTUAL DEFINING EVENT');
      expect(s).toContain('7. Defining spectacle');
      expect(s).not.toContain('7. Iconic instant');
      expect(s).not.toContain('NEVER hide the vlogger');
    }
    const templates = mcp.structuredContent.templates;
    expect(templates.image_json.panels[6]).toMatchObject({
      beat: 'Defining spectacle',
      camera: expect.stringContaining('Eye-level POV'),
    });
    expect(templates.video_json.timeline[6].camera_move).toContain('hold steady');
    expect(templates.video_json.audio_design.voiceover.coverage_rule).toContain('event sound');
    expect(web).toContain('9 sequential scene items');
    expect(render).not.toContain('commercial storyboard');
  },
);
it('compiles the nine-shot witness sequence into matching stills and timeline', () => {
  const scenes = Array.from({ length: 9 }, (_, i) => ({
    englishAction: 'The water rises against rail ' + (i + 1),
    camera: { angle: 'Selfie' },
  }));
  const result = compileCanonicalStoryboardBlueprint(
    { scenes },
    { ...settings, includeVoiceover: false, totalSec: 15 },
  );
  expect(result.imagePromptJson.panels).toHaveLength(9);
  expect(result.videoPromptJson.timeline).toHaveLength(9);
  for (const [idx, panel] of result.imagePromptJson.panels.entries()) {
    const pov = [2, 4, 5, 6, 7, 9].includes(idx + 1);
    expect(panel.camera.includes('Eye-level POV')).toBe(pov);
    expect(panel.description.includes('host behind lens')).toBe(pov);
    expect(result.scenes[idx].voiceoverLine).toBe('');
  }
  expect(resolveEffectivePanelSpec({ categoryId, mode: 'auto' }).panelCount).toBe(9);
  expect(resolveEffectivePanelSpec({ categoryId, mode: '4' }).panelCount).toBe(4);
  expect(buildStoryboardRenderPrompt({ categoryId: 'microdrama' })).not.toContain('TIME TRAVEL EYEWITNESS');
});

it.each([
  ['auto', [1,3,8]],
  ['vlog_host', [1,2,3,4,5,6,7,8,9]],
  ['first_person_pov', []],
])('matches camera and timing across web and MCP for %s', async (mode,faces)=>{
  const scenes=Array.from({length:9},(_,i)=>({englishAction:'Ash advances over the fishing boats '+i,camera:{angle:'Selfie',movement:'Drone orbit'}}));
  const args={ categoryId,cameraMode:mode,timeTravelLocationId:'krakatau_selat_sunda_1883',duration:'30s' };
  const result=compileCanonicalStoryboardBlueprint({scenes},{...args,totalSec:30,includeVoiceover:false});
  const mcp=await executeTool('flowstoryboard_prepare_blueprint',args,{});
  for(const [i,panel] of result.imagePromptJson.panels.entries()){
    const pov=!faces.includes(i+1);
    const clip=result.videoPromptJson.timeline[i];
    expect(panel.camera.includes('Eye-level POV')).toBe(pov);
    expect(clip.camera_move.includes('Eye-level POV')).toBe(pov);
    expect(clip.camera_move).not.toContain('Drone orbit');
    const templates=mcp.structuredContent.templates;
    expect(templates.image_json.panels[i].camera.includes('Eye-level POV')).toBe(pov);
    expect(templates.video_json.timeline[i].camera_move.includes('Eye-level POV')).toBe(pov);
    if(i===6){
      expect(clip.camera_move).toContain('hold steady');
      expect(templates.video_json.timeline[i].camera_move).toContain('hold steady');
    }
  }
});

import { validateWitnessStateChain, witnessContinuityAt } from '../lib/flowstoryboard/time-travel-witness.mjs';

const historicalStyle = {
  id: 'imax_epic_historical', label: 'Hyper-Realistic Historical / IMAX 65mm Epic',
  promptKeywords: 'Monumental IMAX 65mm, sweeping atmospheric depth with volumetric sunlight and mist, historically authentic weathered stone, wood, and handwoven textile fidelity, grand scale framing',
  negativePrompt: 'blur',
};
const lunarArgs = { categoryId, timeTravelLocationId: 'world_apollo11_1969', cameraMode: 'auto' };
function lunarScenes(count = 9) {
  const climax = witnessContinuityAt(1, count, { lunar: true }).climax;
  let start = 'Eagle remains high above the surface';
  return Array.from({ length: count }, (_, idx) => {
    const panel = idx + 1;
    const end = panel === climax ? 'Eagle is grounded with thrust off' : panel < climax ? 'Eagle descends to lower altitude ' + panel : start;
    const eventState = { phase: witnessContinuityAt(panel, count, { lunar: true }).phase, start, end };
    start = end;
    return { englishAction: 'The host witnesses the event beside the fixed rock', englishSfx: 'Engine roaring and wind', eventState };
  });
}

it('locks lunar physics and the visible touchdown across prompt generation, rendering, timeline and individual outputs', async () => {
  const location = buildTimeTravelLocationDirective({ ...lunarArgs, locationId: lunarArgs.timeTravelLocationId, stage: 'storyboard' });
  const web = buildStaticFirstStorySystemPrompt({ ...lunarArgs, styleSpec: historicalStyle, timeTravelStoryLocationDirective: location }).systemPrompt;
  expect(web).toContain('eventState');
  expect(web).toContain('LUNAR ENVIRONMENT LOCK');
  expect(web).not.toContain('volumetric sunlight and mist');
  const result = compileCanonicalStoryboardBlueprint({ scenes: lunarScenes() }, { ...lunarArgs, styleSpec: historicalStyle, totalSec: 30, includeVoiceover: false });
  expect(result.imagePromptJson.style).not.toContain('wood, and handwoven textile');
  expect(result.imagePromptJson.global_consistency.environment).toContain('clear pressure helmet stays sealed');
  expect(result.scenes[4].imagePrompt).toContain('landing-pad gap never increases');
  expect(result.scenes[6].videoPrompt).toContain('landing pads contact the surface');
  expect(result.scenes[6].videoPrompt).toContain('ONE uninterrupted shot');
  expect(result.videoPromptJson.timeline[6].action).toContain('no cut before touchdown');
  expect(result.videoPromptJson.timeline[7].action).toContain('no thruster restart');
  expect(result.videoPromptJson.timeline[8].action).toContain('earned emotional response');
  expect(result.videoPromptJson.audio_design.sfx_layers).toContain('no airborne engine roar');
  expect(result.videoPromptJson.audio_design.voiceover.lines).toEqual([]);
  expect(result.scenes.every(s => !s.voiceoverLine)).toBe(true);
  expect(result.imagePromptJson.panels[6].event_state).toEqual(result.videoPromptJson.timeline[6].event_state);
  const render = buildStoryboardRenderPrompt({ ...lunarArgs, imagePromptJson: result.imagePromptJson, scenes: result.scenes });
  expect(render).toContain('LUNAR ENVIRONMENT LOCK');
  expect(render).toContain('Exact opening physical state');
  expect(render).not.toContain('historically authentic weathered stone, wood');
  const mcp = (await executeTool('flowstoryboard_prepare_blueprint', { ...lunarArgs, duration: '30s', voiceoverLanguage: 'NONE' }, {})).structuredContent;
  expect(mcp.timeTravelCreativeRules).toContain('LUNAR ENVIRONMENT LOCK');
  expect(mcp.templates.image_json.panels[6].description).toContain('immediately before the irreversible change');
  expect(mcp.templates.video_json.timeline[6].action).toContain('no cut before touchdown');
  expect(mcp.templates.video_json.timeline[7].action).toContain('no thruster restart');
  expect(mcp.templates.video_json.audio_design.sfx_layers).toContain('no airborne engine roar');
  expect(mcp.strictValidatorRules.join(' ')).toContain('Fill every event_state.start/end');
  expect(mcp.templates.video_json.timeline[6]).not.toHaveProperty('0');
});

it('requires a linked event state ledger, rejects a reset and a skipped climax', () => {
  const scenes = lunarScenes();
  expect(validateWitnessStateChain(scenes)).toBe('');
  const reset = structuredClone(scenes);
  reset[4].eventState.start = 'Eagle is high above the surface again';
  expect(validateWitnessStateChain(reset)).toContain('discontinuity');
  const rewind = structuredClone(scenes);
  rewind[4].eventState.end = rewind[1].eventState.start;
  expect(validateWitnessStateChain(rewind)).toContain('replays');
  const skipped = structuredClone(scenes);
  skipped[6].eventState.end = skipped[6].eventState.start;
  expect(validateWitnessStateChain(skipped)).toContain('no visible climax');
  expect(validateWitnessStateChain([])).toContain('incomplete');
});

it('keeps legacy saved projects readable and does not apply lunar rules to other categories', () => {
  const raw = { scenes: [{ englishAction: 'Subject studies a landmark' }] };
  const plain = compileCanonicalStoryboardBlueprint(raw, { categoryId: 'product-story', styleSpec: historicalStyle, includeVoiceover: false, targetPanelCount: 1 });
  expect(plain.imagePromptJson.style).toContain('volumetric sunlight and mist');
  expect(plain.scenes[0].videoPrompt).not.toContain('LUNAR ENVIRONMENT LOCK');
  const legacy = compileCanonicalStoryboardBlueprint({ scenes: lunarScenes().map(({ eventState, ...s }) => s) }, { ...lunarArgs, styleSpec: historicalStyle, totalSec: 30, includeVoiceover: false });
  expect(legacy.imagePromptJson.panels).toHaveLength(9);
  expect(legacy.videoPromptJson.timeline[6].action).toContain('no cut before touchdown');
});

it('adapts the climax to 4 scenes, keeps the selected POV and avoids replaying an aftermath', () => {
  const four = compileCanonicalStoryboardBlueprint({ scenes: lunarScenes(4) }, { ...lunarArgs, totalSec: 15, targetPanelCount: 4, cameraMode: 'first_person_pov', includeVoiceover: false });
  expect(four.videoPromptJson.timeline).toHaveLength(4);
  expect(four.videoPromptJson.timeline[2].action).toContain('no cut before touchdown');
  expect(four.videoPromptJson.timeline[3].action).toContain('no thruster restart');
  expect(witnessContinuityAt(7, 9, { drastic: true }).motion).toContain('no second strike or reset');
});

it('reports new MCP event-state mismatches in both text and structured validation', async () => {
  const b = (await executeTool('flowstoryboard_prepare_blueprint', { ...lunarArgs, duration: '30s' }, {})).structuredContent;
  const scenes = lunarScenes();
  const img = b.templates.image_json;
  const vid = b.templates.video_json;
  img.panels.forEach((p, i) => { p.event_state = scenes[i].eventState; });
  vid.timeline.forEach((p, i) => { p.event_state = { ...scenes[i].eventState }; });
  const validate = () => executeTool('flowstoryboard_validate', { category_id: categoryId, duration_preset: '30s', image_json: img, video_json: vid }, {});
  expect((await validate()).structuredContent.time_travel_continuity.ok).toBe(true);
  vid.timeline[4].event_state.start = 'Eagle jumps back upward';
  const failed = await validate();
  expect(failed.structuredContent.valid).toBe(false);
  expect(failed.structuredContent.time_travel_continuity.ok).toBe(false);
  expect(failed.content[0].text).toContain('PERLU PERBAIKAN');
});

import { witnessVisualAt, witnessVisualDirection, witnessShot, witnessDirection } from '../lib/flowstoryboard/time-travel-witness.mjs';

it.each([1, 2, 4, 6, 8, 9])('uses distinct visual discoveries without breaking physical state for %i frames', count => {
  for (const drastic of [false, true]) {
    const states = Array.from({length: count}, (_, idx) => witnessContinuityAt(idx + 1, count, {drastic}));
    expect(states.every(state => state.still.includes('VISUAL DISCOVERY'))).toBe(true);
    expect(witnessVisualDirection(count)).toContain('TIME TRAVEL VISUAL DISCOVERY');
    if (count > 2) {
      expect(witnessVisualAt(states[0].climax, count).focus).toBe('defining spectacle');
      expect(witnessVisualAt(count, count).focus).toBe('changed world');
    }
    if (count === 2) expect(witnessVisualAt(1, count).shot).toBe(witnessVisualAt(2, count).shot);
  }
});

it.each(['auto', 'first_person_pov', 'vlog_host', 'cinematic_third_person'])('varies shot focus, preserving %s camera perspective', camera => {
  const shots = Array.from({length: 9}, (_, i) => witnessShot(i + 1, camera));
  expect(new Set(shots.map(shot => shot.visualFocus)).size).toBe(9);
  expect(new Set(shots.map(shot => shot.shot)).size).toBeGreaterThan(4);
  expect(witnessDirection(camera)).not.toContain('Keep the same sightline from 4 through 7');
  expect(witnessDirection(camera)).toContain('A quiet historical encounter can be astonishing');
  expect(shots[6].movement).toContain('hold steady');
  if (camera === 'first_person_pov') expect(shots.every(shot => shot.pov)).toBe(true);
  if (camera === 'cinematic_third_person') expect(shots.every(shot => !shot.pov && !shot.shot.includes('selfie'))).toBe(true);
});

it('shares era-rich creative direction and distinct Pakuan panel context across web, MCP, compiler and contact sheet', async () => {
  const locationId = 'pakuan_pajajaran_siliwangi';
  const context = {categoryId, timeTravelLocationId: locationId, cameraMode: 'auto'};
  const loc = buildTimeTravelLocationDirective({categoryId, locationId, stage: 'storyboard'});
  const story = buildStaticFirstStorySystemPrompt({...context,timeTravelStoryLocationDirective:loc}).systemPrompt;
  const ideas = buildStaticFirstIdeasSystemPrompt({...context,timeTravelIdeasLocationDirective:loc}).systemPrompt;
  const host = await executeTool('flowstoryboard_prepare_blueprint', {...context,duration:'30s',premise:'Pakuan Pajajaran'}, {});
  const list = await executeTool('generate_viral_ideas', {...context,category: categoryId, topic:'Pakuan Pajajaran'}, {});
  for(const prompt of [story, ideas, host.structuredContent.timeTravelCreativeRules, list.structuredContent.directives.join(' ')]) {
    expect(prompt).toContain('TIME TRAVEL VISUAL DISCOVERY');
    expect(prompt).toContain('ANTI-MONOTONY');
    expect(prompt).toContain('No anachronisms');
  }
  expect(loc).toContain('broader court settlement');
  const scenes = Array.from({length:9}, (_, i) => ({
    englishAction:'The witness discovers a different place detail '+i,
    englishSetting:i===3?'A timber courtyard with woven goods and a green upland skyline':'Period-inspired settlement lane '+i,
    englishKeyObject:i===3?'Clay pottery beside a woven screen':'Distinct period object '+i,
  }));
  const compiled=compileCanonicalStoryboardBlueprint({scenes},{...context,totalSec:30,includeVoiceover:false});
  const render=buildStoryboardRenderPrompt({...context,imagePromptJson:compiled.imagePromptJson,scenes:compiled.scenes});
  expect(render).toContain('TIME TRAVEL VISUAL DISCOVERY');
  expect(render).toContain('Specific panel setting: A timber courtyard with woven goods and a green upland skyline');
  expect(render).toContain('Key visible object: Clay pottery beside a woven screen');
  expect(compiled.scenes[3].imagePrompt).toContain('VISUAL DISCOVERY');
  expect(compiled.scenes[3].videoPrompt).toContain('change spreads');
  expect(host.structuredContent.templates.image_json.panels[3].description).toContain('VISUAL DISCOVERY');
  expect(compiled.imagePromptJson.panels.map(p=>p.shot_type)).toEqual(host.structuredContent.templates.image_json.panels.map(p=>p.shot_type));
  expect(buildStoryboardRenderPrompt({categoryId:'microdrama'})).not.toContain('TIME TRAVEL VISUAL DISCOVERY');
});

it('rejects three identical visual compositions in a new Web storyboard or MCP image blueprint', async () => {
  const scenes = lunarScenes().map(s => ({
    ...s, englishSetting:'Same rock and horizon', englishKeyObject:'Same rock',
  }));
  expect(validateWitnessStateChain(scenes)).toContain('repeated visual composition');
  const diverse = scenes.map((s,i)=>({...s,englishKeyObject:'Distinct visible detail '+i}));
  expect(validateWitnessStateChain(diverse)).toBe('');
  const blueprint = (await executeTool('flowstoryboard_prepare_blueprint', {...lunarArgs,duration:'30s'}, {})).structuredContent;
  const img=blueprint.templates.image_json;
  const vid=blueprint.templates.video_json;
  img.panels.forEach((p,i)=>{p.event_state=scenes[i].eventState;p.description='Identical fixed vista with the same rock';});
  vid.timeline.forEach((p,i)=>{p.event_state={...scenes[i].eventState};});
  const rejected=await executeTool('flowstoryboard_validate',{category_id:categoryId,duration_preset:'30s',image_json:img,video_json:vid},{});
  expect(rejected.structuredContent.time_travel_continuity.ok).toBe(false);
  expect(rejected.structuredContent.time_travel_continuity.issues[0]).toContain('repeated visual composition');
});

it('uses a true walking travel-vlog route in all live Web/MCP prompt and render entry points', async () => {
  const locationId = 'pakuan_pajajaran_siliwangi';
  const args = { categoryId, timeTravelLocationId: locationId, cameraMode: 'auto', duration:'30s' };
  const location = buildTimeTravelLocationDirective({ categoryId, locationId, stage:'storyboard' });
  const web = buildStaticFirstStorySystemPrompt({ ...args, timeTravelStoryLocationDirective:location }).systemPrompt;
  const ideas = buildStaticFirstIdeasSystemPrompt({ ...args, timeTravelIdeasLocationDirective:location }).systemPrompt;
  const mcp = (await executeTool('flowstoryboard_prepare_blueprint', args, {})).structuredContent;
  const hostIdeas = (await executeTool('generate_viral_ideas', {...args,category:categoryId,topic:'Pakuan Pajajaran'}, {})).structuredContent;
  for (const prompt of [web, ideas, mcp.timeTravelCreativeRules, hostIdeas.directives.join(' ')]) {
    expect(prompt).toContain('PROFESSIONAL WALKING TIME TRAVEL VLOG');
    expect(prompt).toContain('several DISTINCT nearby places');
    expect(prompt).toContain('OPENING ORIENTATION LINE (Panel 1)');
    expect(prompt).toContain('PROFESSIONAL VLOGGER SPEECH');
    expect(prompt).toContain('Do not skip the era/year');
  }
  const scenes = Array.from({length:9},(_,i)=>({
    englishAction:'Host reaches distinct nearby location '+i,
    englishSetting:'Pakuan Pajajaran route point '+i,
    englishKeyObject:'Era detail '+i,
  }));
  const compiled = compileCanonicalStoryboardBlueprint({scenes},{ ...args,totalSec:30,includeVoiceover:false });
  const render = buildStoryboardRenderPrompt({...args,imagePromptJson:compiled.imagePromptJson,scenes:compiled.scenes});
  expect(render).toContain('PROFESSIONAL WALKING TIME TRAVEL VLOG');
  for (const idx of [1,3,5]) {
    expect(compiled.scenes[idx].imagePrompt).toContain('WALKING VLOG ROUTE');
    expect(compiled.videoPromptJson.timeline[idx].camera_move.toLowerCase()).toMatch(/walk|continue/);
    expect(mcp.templates.video_json.timeline[idx].camera_move).toBe(compiled.videoPromptJson.timeline[idx].camera_move);
  }
  expect(mcp.templates.video_json.audio_design.voiceover.coverage_rule).toContain('Panel 1 introduces the era or year');
  expect(compiled.scenes.every(scene=>!scene.voiceoverLine)).toBe(true);
});

it('keeps safe event-specific motion, muted speech, and matched keyframes instead of forcing walking', () => {
  expect(witnessDirection('auto',9,{drastic:true})).toContain('Never force walking during immediate peril');
  expect(witnessDirection('auto',9,{lunar:true})).not.toContain('PROFESSIONAL WALKING TIME TRAVEL VLOG');
  expect(witnessShot(4,'auto',{lunar:true}).movement).toContain('Lean past the same landmark');
  expect(witnessContinuityAt(4,9,{lunar:true}).still).not.toContain('WALKING VLOG ROUTE');
  expect(witnessContinuityAt(4,9,{drastic:true}).still).not.toContain('WALKING VLOG ROUTE');
  expect(witnessDirection('first_person_pov',2)).toContain('Two matched keyframes keep the camera fixed');
  expect(witnessContinuityAt(1,2).still).not.toContain('WALKING VLOG ROUTE');
});

import { getSpectacleDetail, spectaclePanelDetail } from '../lib/flowstoryboard/time-travel-events.mjs';
it.each([
  ['krakatau_selat_sunda_1883', 'large tsunami surge', 'explosive ash column'],
  ['world_cretaceous_66m', 'actual impact contact', 'asteroid trail'],
  ['world_titanic_1912', 'actual visible hull rupture', 'sloping ship'],
])('preserves distinct event-scale physics in stills, timeline, render and MCP for %s', async (locationId, peak, early) => {
  const args = { categoryId, timeTravelLocationId: locationId, cameraMode: 'auto', includeVoiceover: false, totalSec: 30 };
  let start = 'opening physical state';
  const scenes = Array.from({ length: 9 }, (_, i) => {
    const end = 'physical state ' + (i + 1);
    const eventState = { phase: witnessContinuityAt(i+1, 9, {drastic:true}).phase, start, end };
    start = end;
    return { englishAction: 'Unique scene action ' + i, eventState };
  });
  const result = compileCanonicalStoryboardBlueprint({ scenes }, args);
  const image = result.imagePromptJson, video = result.videoPromptJson;
  expect(image.event_state_plan).toBe('spectacle');
  expect(video.event_state_plan).toBe('spectacle');
  expect(image.panels[6].description).toContain(peak);
  expect(result.scenes[6].imagePrompt).toContain(peak);
  expect(result.scenes[6].videoPrompt).toContain(peak);
  expect(video.timeline[6].action).toContain(peak);
  expect(image.panels[1].description).toContain(early);
  expect(image.panels[1].description).not.toContain(peak);
  expect(image.panels[6].event_state).toEqual(video.timeline[6].event_state);
  expect(validateWitnessStateChain(scenes,{drastic:true})).toBe('');
  const render = buildStoryboardRenderPrompt({...args, imagePromptJson:image, scenes:result.scenes});
  expect(render).toContain(peak);
  expect(render).not.toContain('ONE MINUTE AFTER THE PEAK');
  const mcp = (await executeTool('flowstoryboard_prepare_blueprint',{categoryId, timeTravelLocationId:locationId, cameraMode:'auto', duration:'30s', voiceoverLanguage:'NONE'},{})).structuredContent;
  expect(mcp.templates.image_json.event_state_plan).toBe('spectacle');
  expect(mcp.templates.video_json.event_state_plan).toBe('spectacle');
  expect(mcp.templates.image_json.panels[6].description).toContain(peak);
  expect(mcp.templates.video_json.timeline[6].action).toContain(peak);
  expect(mcp.templates.image_json.panels[1].description).not.toContain(peak);
  expect(mcp.templates.video_json.audio_design.voiceover.lines).toEqual([]);
});
it('scopes event details and retains saved aftermath projects', () => {
  expect(getSpectacleDetail({userBrief:'Gunung meletus di pulau lain'})).toContain('ocean location alone is insufficient');
  expect(getSpectacleDetail({userBrief:'Meteor jatuh di gurun'})).not.toContain('Chicxulub');
  expect(getSpectacleDetail({userBrief:'Kapal karam di laut'})).toContain('only if documented or physically plausible');
  expect(getSpectacleDetail({locationId:'future_mars_dawn'})).toBe('');
  expect(spectaclePanelDetail({locationId:'future_mars_dawn'},7)).toBe('');
  const legacy = buildStoryboardRenderPrompt({categoryId, timeTravelLocationId:'world_titanic_1912', imagePromptJson:{event_state_plan:'aftermath',grid_layout:{total_panels:9}}});
  expect(legacy).toContain('ONE MINUTE AFTER THE PEAK');
  expect(legacy).not.toContain('DISASTER SPECTACLE TIMING LOCK');
  expect(witnessContinuityAt(7,9,{legacyAftermath:true}).phase).toBe('strongest ongoing consequence');
  expect(buildStoryboardRenderPrompt({categoryId:'affiliate-marketing',imagePromptJson:{grid_layout:{total_panels:9}}})).not.toContain('DISASTER SPECTACLE TIMING LOCK');
});
