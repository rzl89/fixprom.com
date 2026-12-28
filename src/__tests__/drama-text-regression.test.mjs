import { describe,it,expect } from 'vitest';
import { dramaTextNegative,DRAMA_TEXT_RULE } from '../lib/flowstoryboard/drama-text.mjs';
import { composeNegativePrompts } from '../lib/flowstoryboard/spec.mjs';
import { masterNarrative } from '../lib/flowstoryboard/master-narrative.mjs';
import { connectScript } from '../lib/flowstoryboard/drama-output.mjs';
import { buildStoryboardRenderPrompt } from '../lib/flowstoryboard/storyboard-image-renderer.mjs';

describe('Microdrama prop lettering vs editorial overlays',()=>{
  it('keeps both exact story labels through image and video JSON and renderer',()=>{
    const actions=['On the metal door the sign reads "RESTRICTED".','Monitor displays "AIR RECOVERY DETECTED".'];
    const pkg={scenes:actions.map(englishAction=>({englishAction})),
      imagePromptJson:{category_id:'microdrama',aspect_ratio:'9:16',grid_layout:{total_panels:2},negative_prompt:'watermark, readable documents, on-screen text, labels',panels:actions.map((action,i)=>({panel:i+1,action,description:action}))},
      videoPromptJson:{negative_prompt:'no text, readable documents, captions',timeline:[{},{}]}};
    const draft={scenes:actions.map((englishAction,i)=>({beats:[{englishAction,action:englishAction,start:i*4,end:(i+1)*4,turns:[]}]}))};
    connectScript(pkg,draft);
    for(const label of ['RESTRICTED','AIR RECOVERY DETECTED']){
      expect(JSON.stringify(pkg.imagePromptJson)).toContain(label);
      expect(JSON.stringify(pkg.videoPromptJson)).toContain(label);
      expect(buildStoryboardRenderPrompt({categoryId:'microdrama',imagePromptJson:pkg.imagePromptJson,scenes:pkg.scenes})).toContain(label);
    }
    const rendered=buildStoryboardRenderPrompt({categoryId:'microdrama',imagePromptJson:pkg.imagePromptJson,scenes:pkg.scenes});
    expect(rendered).toContain(DRAMA_TEXT_RULE);
    expect(rendered).not.toMatch(/Strictly avoid[^\n]*readable documents/);
    expect(pkg.videoPromptJson.negative_prompt).not.toContain('readable documents');
    expect(pkg.videoPromptJson.negative_prompt).toContain('captions');
  });
  it('uses the same rule for the MCP blueprint and keeps other categories unchanged',()=>{
    expect(masterNarrative).toContain(DRAMA_TEXT_RULE);
    const negative=composeNegativePrompts({categoryId:'microdrama',styleCode:'01',voiceoverLanguage:'ID'});
    expect(negative.image_negative_prompt).not.toContain('no text other than the specified on_screen_text placements');
    expect(negative.video_negative_prompt).not.toContain('readable documents');
    expect(negative.image_negative_prompt).toContain('watermark');
    expect(dramaTextNegative('time-travel','no text, watermark')).toBe('no text, watermark');
  });
});
