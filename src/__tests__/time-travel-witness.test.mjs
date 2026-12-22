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
  ['folklore_malin_kundang_padang', 'Malin Kundang', 'wet stone texture'],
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
      expect(s).toContain('ONE MINUTE AFTER THE PEAK');
      expect(s).toContain('7. Most intense consequence');
      expect(s).not.toContain('7. Iconic instant');
      expect(s).not.toContain('NEVER hide the vlogger');
    }
    const templates = mcp.structuredContent.templates;
    expect(templates.image_json.panels[6]).toMatchObject({
      beat: 'Most intense consequence',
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
