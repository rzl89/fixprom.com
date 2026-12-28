import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import handler, { buildStaticFirstStorySystemPrompt } from '../../api/generate.js';
import { witnessContinuityAt } from '../lib/flowstoryboard/time-travel-witness.mjs';
import { normalizeTravelStoryboardDraft } from '../lib/flowstoryboard/time-travel-review.mjs';
const {charge,usage} = vi.hoisted(()=>({charge:vi.fn(),usage:new Map()}));
vi.mock('@supabase/supabase-js',()=>({
  createClient:()=>({
    auth:{getUser:async()=>({data:{user:{id:'fixture-user'}}})},
    rpc:async(name,params)=>{
      if(name==='deduct_user_credits'){charge(params.deduct_amount);return {data:{success:true,balance:73}}}
      return {data:false};
    },
    from:(table)=>({
      select(){return this},eq(){return this},in:async()=>({data:[]}),
      maybeSingle:async()=>({data:table==='profiles'?{plan_tier:'pro',credits_balance:76}:null}),
      async insert(row){if(table!=='openai_usage_calls')return {error:{code:'WRONG_TABLE'}};usage.set(row.id,{...row});return {error:null}},
      update(patch){return {eq:async(_,id)=>{usage.set(id,{...usage.get(id),...patch});return {error:null}}}}
    })
  })
}));
beforeEach(()=>vi.stubEnv('OPENAI_API_KEY','sk-test-only-travel-fixture'));
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();charge.mockReset();usage.clear()});

const categoryId='time-travel', locationId='pakuan_pajajaran_siliwangi';
const loci=['green foothill trail','cloth market lane','timber audience pavilion','courtyard beside pottery','woven cloth foreground','gate and distant green hills','open courtyard and arriving residents','market lane with attentive people','panoramic court settlement'];
function scenes(count=9){
  return Array.from({length:count},(_,i)=>({
    sceneNumber:i+1,
    beatTitle:'Penemuan '+(i+1),
    englishAction:'The witness observes a new period-specific detail at the '+loci[i]+', while nearby residents respond to the same ongoing gathering.',
    englishSetting:'Illustrative Pakuan Pajajaran '+loci[i]+' in warm humid afternoon light',
    englishKeyObject:'Period detail '+(i+1),
    action:'Host melihat detail baru dari lingkungan yang sama.',
    summary:'Pengalaman visual berlanjut secara alami.',
    eventState:{phase:witnessContinuityAt(i+1,count).phase,start:'Physical state '+i,end:'Physical state '+(i+1)},
    voiceoverLine:'',narration:'',dialogue:''
  }));
}
const idea={id:'idea_manual_fixture',isDirectUserBrief:true,categoryId,title:'Pakuan Pajajaran',premise:'Pengalaman di Pakuan Pajajaran sekitar 1500 M',synopsis:'Mengamati kehidupan permukiman Sunda tanpa mengubah sejarah.',hook:'Tiba di permukiman',storyBeats:['Generic beat one','Generic beat two','Generic beat three','Generic beat four'],cameraMode:'auto',timeTravelLocationId:locationId};
async function invoke(response,voiced=false){
  const provider=vi.fn(async (url,init)=>{
    if(!String(url).includes('/chat/completions'))return Response.json([]);
    return Response.json({model:'gpt-6.1-terra',choices:[{message:{content:typeof response==='string'?response:JSON.stringify(response)}}],usage:{prompt_tokens:200,completion_tokens:100,total_tokens:300}});
  });
  vi.stubGlobal('fetch',provider);
  const res={setHeader(){},status(code){this.code=code;return this},json(body){this.body=body}};
  await handler({method:'POST',headers:{authorization:'Bearer fixture'},body:{action:'develop_story',payload:{idea,categoryId,timeTravelLocationId:locationId,customTopic:idea.premise,duration:'30s',targetSceneCount:9,includeVoiceoverInVideo:voiced,dialogueMode:voiced?'narration':'none',dialogLanguage:voiced?'indonesian':'none',cameraMode:'auto',bundleImageRender:false}}},res);
  return {res,provider};
}

it('keeps a complete direct Time Travel storyboard on the 3-credit text path, without an unnecessary second provider call',async()=>{
  const {res,provider}=await invoke({scenes:scenes(),worldBible:{englishEnvironment:'Illustrative Pakuan Pajajaran court settlement and adjacent market lanes'}});
  expect(res.code,res.body?.message||res.body?.error).toBe(200);
  expect(res.body.package.scenes).toHaveLength(9);
  expect(res.body.creditsCost).toBe(3);
  expect(charge).toHaveBeenCalledExactlyOnceWith(3);
  expect(usage.size).toBe(1);
  expect([...usage.values()][0]).toMatchObject({status:'success',total_tokens:300});
  const call=provider.mock.calls.find(([url])=>String(url).includes('/chat/completions'));
  expect(call).toBeTruthy();
  const prompt=JSON.parse(call[1].body).messages.map(m=>m.content).join(' ');
  expect(prompt).not.toContain('Generic beat four');
  expect(prompt).toContain('exactly 9 items in sequence');
  expect(prompt).toContain('PROFESSIONAL WALKING TIME TRAVEL VLOG');
  expect(prompt).toContain('OPENING ORIENTATION LINE (Panel 1)');
});
it('preserves natural timed Indonesian lines in a full nine-panel direct storyboard',async()=>{
  const lines={1:'Pajajaran, sekitar tahun 1500!',2:'Lihat pasar kayu itu!',4:'Warga menuju pendapa.',7:'Gerbangnya terbuka lebar!',9:'Pajajaran benar-benar hidup.'};
  const voiced=scenes().map(s=>({...s,narration:lines[s.sceneNumber]||'',voiceTag:lines[s.sceneNumber]?'tone '+s.sceneNumber:''}));
  const {res}=await invoke({scenes:voiced},true);
  expect(res.code,res.body?.message||res.body?.error).toBe(200);
  expect(usage.size).toBe(1);
  expect(res.body.package.videoPromptJson.audio_design.voiceover.lines.length).toBe(5);
  expect(res.body.package.scenes[0].voiceoverLine).toContain('1500');
  expect(res.body.package.scenes).toHaveLength(9);
  expect(charge).toHaveBeenCalledExactlyOnceWith(3);
});
it('recovers a complete paid provider draft with a harmless storyboard wrapper and explicit English aliases',async()=>{
  const entries=scenes().reverse().map(({englishAction,englishSetting,englishKeyObject,...scene})=>({...scene,english_action:englishAction,english_setting:englishSetting,english_key_object:englishKeyObject}));
  const {res}=await invoke({storyboard:{scenes:entries}});
  expect(res.code,res.body?.message||res.body?.error).toBe(200);
  expect(res.body.package.scenes).toHaveLength(9);
  expect(res.body.package.scenes[0].englishAction).toContain(loci[0]);
  expect(usage.size).toBe(1);
  expect(charge).toHaveBeenCalledExactlyOnceWith(3);
});
it('fits four supplied scenes to nine panels with one charge',async()=>{
  const {res}=await invoke({scenes:scenes(4)});
  expect(res.code).toBe(200);
  expect(res.body.package.scenes).toHaveLength(9);
  expect(usage.size).toBe(1);
  expect(charge).toHaveBeenCalledExactlyOnceWith(3);
});
it('reports malformed provider JSON without repeating generation',async()=>{
  const {res}=await invoke('{"scenes": [');
  expect(res.code).toBe(422);
  expect(res.body).toMatchObject({error:'TIME_TRAVEL_INVALID_BLUEPRINT',reason:'parse_json',creditsCost:0});
  expect(usage.size).toBe(1);
  expect(charge).not.toHaveBeenCalled();
});
it('does not invent absent English actions, scenes or scene order',()=>{
  const incomplete=scenes();
  delete incomplete[5].englishAction;
  expect(normalizeTravelStoryboardDraft({scenes:incomplete},9)).toMatchObject({draft:null,issue:'missing_english_action',details:{panel:6}});
  const duplicate=scenes();duplicate[2].sceneNumber=2;
  expect(normalizeTravelStoryboardDraft({scenes:duplicate},9)).toMatchObject({draft:null,issue:'scene_order'});
});
it('uses concise schema only for Time Travel while preserving event and visual rules',()=>{
  const travel=buildStaticFirstStorySystemPrompt({categoryId}).systemPrompt;
  expect(travel).toContain('exactly 9 items in sequence');
  expect(travel).toContain('TIME TRAVEL VISUAL DISCOVERY');
  expect(travel).toContain('eventState');
  expect(travel).not.toContain('"characterActions": "string (Bahasa Indonesia)"');
  const other=buildStaticFirstStorySystemPrompt({categoryId:'microdrama'}).systemPrompt;
  expect(other).not.toContain('exactly 9 items in sequence');
  expect(other).toContain('"characterActions": "string (Bahasa Indonesia)"');
});

it('locks explicit travel narration before returning the package even if the model improvises', async () => {
  const original = idea.premise;
  try {
    idea.premise = 'Visual: Pasar Pakuan\nVO: Aku tiba di pasar Pakuan.\nVisual: Kain\nVO: Aku melihat kain tenun.';
    const {res,provider} = await invoke({scenes:scenes().map(s=>({...s,narration:'Aku pergi ke bulan.'}))},true);
    expect(res.code).toBe(200);
    const request = provider.mock.calls.find(([url])=>String(url).includes('/chat/completions'));
    expect(request[1].body).toContain('verbatimNarrationByScene');
    const pkg = res.body.package;
    const expected = 'Aku tiba di pasar Pakuan. Aku melihat kain tenun.';
    expect(pkg.scenes.map(s=>s.narration).filter(Boolean).join(' ')).toBe(expected);
    expect(pkg.videoPromptJson.audio_design.voiceover.lines.map(s=>s.line).join(' ')).toBe(expected);
    expect(pkg.fidelityWarnings.join(' ')).toContain('visual');
    expect(usage.size).toBe(1);
    expect(charge).toHaveBeenCalledExactlyOnceWith(3);
  } finally {
    idea.premise = original;
  }
});
