import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { CONTENT_CATEGORIES } from '@/context-engine/categories';
import { studioStyle } from '@/lib/studio-style';
import { VISUAL_STYLES } from '@/lib/visual-styles-catalog';
import { dramas, findDrama, fightStyles } from '@/lib/flowstoryboard/drama-catalog.mjs';
import { resolveStyleSpec } from '@/lib/flowstoryboard/kids-animation-prompt.mjs';
import { compileCanonicalStoryboardBlueprint } from '@/lib/flowstoryboard/storyboard-fast-compiler.mjs';
import { buildStoryboardRenderPrompt } from '@/lib/flowstoryboard/storyboard-image-renderer.mjs';
import { buildMusePrompts } from '@/lib/muse-prompts';
import type {Project,StoryboardImagePromptJSON,StoryboardVideoPromptJSON} from '@/types';

describe('Studio gallery', () => {
  it('ships unique poster and style assets and keeps previous story references', () => {
    const assets = [...dramas.map(x=>x.poster), ...VISUAL_STYLES.map(x=>x.sampleImageUrl)];
    expect(new Set(assets.map(url=>{
      const data = readFileSync('public'+url);
      expect(data.toString('ascii',8,12)).toBe('WEBP');
      return createHash('sha256').update(data).digest('hex');
    })).size).toBe(104);
    expect(findDrama('warisan')?.title).toBe('Kunci Rumah Ibu');
    expect(fightStyles).toHaveLength(10);
    for (const genre of new Set(dramas.map(x=>x.genre))) expect(dramas.filter(x=>x.genre===genre)).toHaveLength(3);
    expect(new Set(dramas.map(x=>x.twist))).toHaveLength(54);
    expect(new Set(dramas.map(x=>x.ending))).toHaveLength(54);
  });
  it.each(CONTENT_CATEGORIES.map(x=>x.id))('offers six different real styles for %s',categoryId=>{
    const rec = studioStyle({categoryId});
    const ids = [rec.styleId,...rec.alternatives];
    expect(new Set(ids).size).toBe(6);
    for(const id of ids) expect(VISUAL_STYLES.some(x=>x.id===id)).toBe(true);
  });
  it.each(VISUAL_STYLES.map(s=>s.id))('propagates the %s medium and exclusions',id=>{
    const styleSpec = resolveStyleSpec(id);
    const result = compileCanonicalStoryboardBlueprint({scenes:[{englishAction:'A leaf unfolds.'}]},
      {categoryId:'what-if',styleSpec,includeVoiceover:false});
    const image = result.imagePromptJson as StoryboardImagePromptJSON;
    const video = result.videoPromptJson as StoryboardVideoPromptJSON;
    expect(image.style).toContain(styleSpec.label);
    expect(video.style).toContain(styleSpec.label);
    expect(video.negative_prompt).toContain('texture flicker');
    expect(image.negative_prompt).toContain(styleSpec.negativePrompt.split(',')[0].trim());
  });
  it('repairs only continuous poses and sends equipment to rendering, video and Muse',()=>{
    const scene = { englishAction:'Sinta dodges the strike.', englishEquipment:'Red sash tied on her left hip.', negativePrompt:'custom visual restriction' };
    const result = compileCanonicalStoryboardBlueprint({scenes:[
      {...scene,fightState:{start:'Guard up',end:'Left foot forward'}},
      {...scene,fightState:{start:'Right foot forward',end:'Guard lowered',continues:true}},
      {...scene,fightState:{start:'Seated',end:'Standing',continues:false}},
    ]},{categoryId:'microdrama',styleSpec:resolveStyleSpec('kinetic_fight'),includeVoiceover:false});
    const project = {...result,categoryId:'microdrama'} as Project;
    const image = result.imagePromptJson as StoryboardImagePromptJSON;
    const video = result.videoPromptJson as StoryboardVideoPromptJSON;
    expect(project.scenes[1].fightState?.start).toBe('Left foot forward');
    expect(project.scenes[2].fightState?.start).toBe('Seated');
    expect(project.scenes[1].negativePrompt).toContain('custom visual restriction');
    expect(video.negative_prompt).toContain('phantom strikes');
    expect(video.timeline[1].action).toContain('Left foot forward');
    const prompt = buildStoryboardRenderPrompt({categoryId:project.categoryId,imagePromptJson:image,scenes:project.scenes});
    expect(prompt).toContain('Left foot forward');
    expect(prompt).toContain(scene.englishEquipment);
    expect(buildMusePrompts(project,image,video,false,'image').clips[1].prompt()).toContain('Left foot forward');
  });
});
