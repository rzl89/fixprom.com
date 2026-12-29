import {it,expect} from 'vitest';
import {dramaGrid} from '../lib/flowstoryboard/drama-grid.mjs';
import {computeGridPanelCropRects, panelSize} from '../lib/keyframe-splitter.ts';
import {dramaImage, validateDrama, dramaVideo} from '../lib/flowstoryboard/drama-output.mjs';
import {episodeWriter} from '../lib/flowstoryboard/master-narrative.mjs';
import {resolveStoryboardCanvasSize, buildStoryboardRenderPrompt} from '../lib/flowstoryboard/storyboard-image-renderer.mjs';

for (const ratio of ['9:16','16:9','1:1']) {
  it.each([1,2,4,6,8,9])('aligns '+ratio+' panels, prompt and PNG exports for %i cells', count=>{
    const grid=dramaGrid(count,ratio);
    const [w,h]=ratio.split(':').map(Number);
    const categoryId='microdrama';
    const {columns,rows}=grid;
    expect(columns*rows).toBe(count);
    const imagePromptJson=dramaImage({aspect_ratio:ratio,panels:Array.from({length:count},()=>({action:'Move'}))},[],[]);
    expect(imagePromptJson.grid_layout).toMatchObject({columns,rows});
    const prompt=buildStoryboardRenderPrompt({categoryId,imagePromptJson});
    expect(prompt).toContain('EACH panel for '+ratio);
    const [width,height]=resolveStoryboardCanvasSize({panelCount:count,categoryId,aspectRatio:ratio}).split('x').map(Number);
    const cells=computeGridPanelCropRects({data:new Uint8ClampedArray(width*height*4),width,height,panelCount:count,columns});
    expect(cells).toHaveLength(count);
    for (const [i,{row,col,rect}] of cells.entries()) {
      expect((row-1)*columns+col).toBe(i+1);
      const target=panelSize(rect.width,rect.height,ratio);
      expect(target.width*h).toBe(target.height*w);
      expect(target.width).toBeGreaterThanOrEqual(rect.width);
      expect(target.height).toBeGreaterThanOrEqual(rect.height);
    }
    if (count===8 && w<h) expect(grid).toMatchObject({columns:4,rows:2,size:'1024x1024'});
    if (count===8 && w>h) expect(grid).toMatchObject({columns:2,rows:4,size:'1024x1024'});
  });
}
it('scales the writer and counts speech alone without modifying locked lines',()=>{
  for (const [seconds,min,max,status] of [[30,35,45,'within'],[60,70,90,'below']]) {
    expect(episodeWriter(seconds,'9:16')).toContain(min+'–'+max+' kata dialog');
    const line=Array(40).fill('kata').join(' ');
    const turns=[{speaker:'Nama Panjang',line,gesture:'Tangan naik',delivery:'tegas'}];
    const scenes=[{beats:[{start:0,end:seconds,action:'Berdiri',turns}]}];
    const video=dramaVideo({duration_seconds:seconds},scenes);
    expect(validateDrama(video,scenes)).toMatchObject({words:40,wordStatus:status,budget:{minWords:min,maxWords:max}});
    expect(video.timeline[0].shots[0].dialogue[0].line).toBe(line);
  }
});
