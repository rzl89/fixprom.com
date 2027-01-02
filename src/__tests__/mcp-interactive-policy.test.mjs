import { describe, it, expect, vi, afterEach } from 'vitest';
import handler, { executeTool } from '../../api/mcp.js';
import { nativeChoiceGuide, withInteractiveChoicePolicy } from '../lib/flowstoryboard/mcp-choice-policy.mjs';

vi.mock('../lib/flowstoryboard/developer-apikey.mjs', () => ({
  verifyDeveloperApiKey: async () => ({ok:true,planActive:true,mcpEligible:true,userId:'fixture'}),
}));
afterEach(()=>vi.unstubAllGlobals());
async function rpc(method,params={}) {
  const result={};const res={setHeader(){},status(s){result.status=s;return this},json(b){result.body=b;return this}};
  await handler({method:'POST',query:{},headers:{authorization:'Bearer fxp_'+'a'.repeat(64)},
    body:{jsonrpc:'2.0',id:1,method,params}},res);return result;
}
describe('MCP native interactive choices',()=>{
  it('removes the retired tool and refuses stale category requests',async()=>{
    const list=(await rpc('tools/list')).body.result.tools;
    expect(list.map(t=>t.name)).not.toContain('build_3d_motion_graphic_html');
    expect((await executeTool('build_3d_motion_graphic_html',{})).isError).toBe(true);
    for(const name of ['start_flowstoryboard','flowstoryboard_prepare_blueprint']){
      const r=(await rpc('tools/call',{name,arguments:{categoryId:'3d-motion-graphic'}})).body.result;
      expect(r.isError).toBe(true);
    }
  });
  it('guides every parameter and next action without custom widgets',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>Response.json({data:[
      {id:'time-travel',name:'Time Travel'},{id:'microdrama',name:'Microdrama'},
      {id:'product-story',name:'Iklan'},{id:'affiliate-marketing',name:'Affiliate'},
      {id:'3d-motion-graphic',name:'Retired'},
    ]})));
    const hello=(await rpc('initialize')).body.result;
    expect(hello.instructions).toContain('setiap parameter dan perintah');
    const call=async args=>(await rpc('tools/call',{name:'start_flowstoryboard',arguments:args})).body.result;
    const home=await call({});
    expect(home.structuredContent.interactionPolicy).toMatchObject({controls:'host_native_when_available',customWidgets:false});
    expect(home.content.some(c=>c.type==='text'&&c.text.includes(nativeChoiceGuide))).toBe(true);
    const catalog=(await rpc('tools/call',{name:'list_categories',arguments:{}})).body.result;
    expect(catalog.structuredContent.categories.map(c=>c.id)).not.toContain('3d-motion-graphic');
    const viral=await call({entryPoint:'viral'});
    expect(viral.structuredContent.choices.map(c=>c.id)).toEqual(['time-travel','microdrama']);
    const form=await call({categoryId:'time-travel',configure:true});
    expect(form.structuredContent.questions.some(q=>q.options.length>1)).toBe(true);
    expect(form.structuredContent.interactionPolicy.fallback).toBe('short_labels_natural_reply');
    expect(form.content.some(c=>c.type==='text'&&c.text.includes(nativeChoiceGuide))).toBe(true);
    expect((await rpc('tools/list')).body.result.tools.every(t=>!t._meta?.ui)).toBe(true);
  });
  it('preserves outputs that are not choice flows',()=>{
    const r={content:[{type:'text',text:'ok'}],structuredContent:{valid:true}};
    expect(withInteractiveChoicePolicy(r)).toBe(r);
  });
});
