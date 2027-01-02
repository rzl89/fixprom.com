import { describe, it, expect, vi, afterEach } from 'vitest';
import { Script } from 'node:vm';
import handler, { executeTool } from '../../api/mcp.js';
import { motionIntake, validateMotionSpec, compileMotionHtml } from '../lib/flowstoryboard/motion-graphic.mjs';

vi.mock('../lib/flowstoryboard/developer-apikey.mjs', () => ({
  verifyDeveloperApiKey: async () => ({ ok: true, planActive: true, mcpEligible: true, userId: 'fixture' }),
}));
afterEach(() => vi.unstubAllGlobals());
const sample = () => ({
  title: 'Air sawah', duration: 20, captions: true,
  cast: [{id:'ani',name:'Ani',outfit:'caping',skin:'sawo'}],
  scenes: [
    {seconds:10,environment:'sawah',camera:'wide',voiceover:'Petani melihat air mengalir ke sawah.',caption:'Air masuk ke sawah',
      objects:[{type:'petani',x:0,z:0,scale:1,character:'ani',motion:'none'},{type:'padi',x:2,z:0,scale:1}]},
    {seconds:10,environment:'sawah',camera:'close',voiceover:'Air dibagi lewat saluran kecil.',caption:'Saluran kecil',
      objects:[{type:'air',x:0,z:0,scale:1,motion:'slide'}]},
  ],
});
async function rpc(method,params={}) {
  const result={};const res={setHeader(){},status(s){result.status=s;return this},json(b){result.body=b;return this}};
  await handler({method:'POST',query:{},headers:{authorization:'Bearer fxp_'+'a'.repeat(64)},
    body:{jsonrpc:'2.0',id:1,method,params}},res);
  return result;
}
describe('MCP-only 3D Motion Graphic',()=>{
  it('appears in the viral menu and visual group, not the commercial menu',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>Response.json({data:[
      {id:'microdrama',name:'Microdrama'},{id:'product-story',name:'Iklan'},{id:'affiliate-marketing',name:'Affiliate'},
    ]})));
    const call=async args=>(await rpc('tools/call',{name:'start_flowstoryboard',arguments:args})).body.result;
    const menu=await call({entryPoint:'viral'});
    const item=menu.structuredContent.choices.find(x=>x.id==='3d-motion-graphic');
    expect(item.label).toBe('3D Motion Graphic');
    const group=await call({entryPoint:'viral',groupId:'visual_ai'});
    expect(group.structuredContent.choices.map(x=>x.id)).toContain('3d-motion-graphic');
    const commercial=await call({entryPoint:'commercial'});
    expect(commercial.structuredContent.choices.map(x=>x.id)).not.toContain('3d-motion-graphic');
    expect((await call(item.next.arguments)).structuredContent.stage).toBe('form');
  });
  it('keeps choices, requests explicit review and invalidates changed input',()=>{
    const form=motionIntake({configure:true}).structuredContent;
    expect(form.questions.find(q=>q.id==='duration').options).toHaveLength(4);
    const ideas=motionIntake({answers:{...form.answers,source:'ideas'}}).structuredContent;
    expect(ideas.task).toBe('ideas');
    const answers={...ideas.resume.arguments.answers,ideaNumber:'2',selectedIdea:'Air sawah'};
    const review=motionIntake({answers}).structuredContent;
    expect(review.stage).toBe('review');
    expect(motionIntake({...review.choices[0].next.arguments}).structuredContent.compiler).toBe('build_3d_motion_graphic_html');
    expect(motionIntake({answers:{...answers,duration:'45s'},confirmReview:review.review}).structuredContent.stage).toBe('review');
  });
  it('supports own topic and keeps Indonesian VO guidance',()=>{
    const r=motionIntake({answers:{source:'own',topic:'Warung di desa',duration:'30s',castMode:'local'}});
    expect(r.structuredContent.stage).toBe('review');
    const approved=motionIntake(r.structuredContent.choices[0].next.arguments).structuredContent;
    expect(approved.instructions).toContain('Bahasa Indonesia');
    expect(approved.catalog.environments).toContain('kampung');
  });
  it('compiles offline HTML and safely encodes user text',async()=>{
    const s=sample();s.title='</script><script>alert(1)</script>';
    const r=await executeTool('build_3d_motion_graphic_html',{spec:s});
    expect(r.isError).not.toBe(true);
    expect(r.content[0].text).toContain('<!doctype html>');
    expect(r.content[0].text).toContain('\u003c/script>');
    expect(r.content[0].text).not.toContain('</script><script>alert(1)');
    expect(r.content[0].text).toContain('MediaRecorder');
    const script=r.content[0].text.split('<script>')[1].split('</script>')[0];
    expect(()=>new Script(script)).not.toThrow();
    expect(r.structuredContent).toMatchObject({duration:20,sceneCount:2});
  });
  it('rejects wrong timing, unknown geometry, bad cast and oversized scenes',()=>{
    for(const mutate of [
      s=>s.duration=30,
      s=>s.scenes[0].objects[0].type='script',
      s=>s.scenes[0].objects[0].character='missing',
      s=>s.scenes[0].objects[0].x=Infinity,
      s=>s.scenes[0].objects[0].color='red',
      s=>s.cast.push(s.cast[0]),
      s=>s.scenes[0].objects=Array(11).fill(s.scenes[0].objects[0]),
    ]){let s=sample();mutate(s);expect(validateMotionSpec(s).ok).toBe(false);expect(compileMotionHtml(s).isError).toBe(true)}
  });
  it('warns about pacing without generating paid calls',()=>{
    const s=sample();s.scenes[0].voiceover='kata '.repeat(40);
    expect(validateMotionSpec(s).warnings).toHaveLength(1);
    expect(validateMotionSpec(s).ok).toBe(true);
  });
});
