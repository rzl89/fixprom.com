import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import handler from '../../api/generate.js';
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
beforeEach(()=>vi.stubEnv('OPENAI_API_KEY','sk-test-only-script-fixture'));
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();charge.mockReset();usage.clear()});
it('keeps an episode with incomplete visual beats and multiple speakers after one call',async()=>{
  const categoryId='microdrama';
  const characters=['Rian','Pak Hasan'].map(name=>({name,clothing:'An orange life jacket and blue shirt'}));
  const dialogue=['Pak, mesinnya mati!','Bahan bakarnya masih ada?', 'Masih penuh, Pak!', 'Coba lihat ke belakang.', 'Ada jaring, Pak!', 'Kok bisa nyangkut di situ?', 'Tadi ada yang narik.', 'Siapa yang narik, Rian?'];
  const panels=dialogue.map((line,i)=>{
    const name=characters[i%2].name;
    return {sceneNumber:i+1,replyToPanel:i,reactionOnly:false,dialogueSpeaker:name,dialogue:line,
      visibleCharacters:[name],dialogueIntent:'menjawab',dialogueRespondsTo:'mesin',action:'Aksi '+i,
      englishAction:'The fisherman holds the railing of the wooden fishing boat and points to rope number '+i,
      script:{title:['Mesin','Tangki','Jaring','Ketukan'][i>>1],sfx:'Ketukan',vfx:'Kilatan',directionEn:'Lightning illuminates the deck.',state:'Rian menunduk.'}};
  });
  const book={characters:characters.map(c=>({...c,englishAnchor:c.name+' in an orange life jacket'})),scenes:[0,2,4,6].map(i=>({
    title:panels[i].script.title,place:'Perahu',time:'Sore',beats:panels.slice(i,i+2).map(p=>({...p,...p.script,
      turns:[{speaker:p.dialogueSpeaker,line:p.dialogue}]}))}))};
  book.scenes[0].beats[0].turns.push({speaker:'Pak Hasan',line:'Apa?'});
  book.scenes[2].beats.pop();
  const replies=[book];
  const requests=[];
  vi.stubGlobal('fetch',async(url,init)=>{
    if(!String(url).includes('/chat/completions'))return Response.json([]);
    requests.push(JSON.parse(init.body).messages);
    return Response.json({model:'fixture',choices:[{message:{content:JSON.stringify(replies.shift() || {})}}],usage:{prompt_tokens:20,completion_tokens:10,total_tokens:30}});
  });
  const idea={categoryId,title:'Di Laut',premise:'Perahu rusak',userBrief:'Genre — Survival',isDirectUserBrief:true,estimatedDuration:'60s',visualStyle:'microdrama_vertical'};
  const res={setHeader(){},status(code){this.code=code;return this},json(body){this.body=body}};
  await handler({method:'POST',headers:{authorization:'Bearer fixture'},body:{action:'develop_story',payload:{idea,categoryId,duration:'60s',episodicConfig:{totalEpisodes:4,episodeNumber:2,previousEpisodeContext:{lastState:'Jaring putus.'}},targetSceneCount:8,includeVoiceoverInVideo:true,dialogueMode:'character_dialogue',dialogLanguage:'indonesian',bundleImageRender:false}}},res);
  expect(res.code,JSON.stringify(res.body?.validationReport || res.body?.message)).toBe(200);
  expect(requests).toHaveLength(1);
  expect(requests[0][1].content).toContain('Jaring putus.');
  expect(requests[0][0].content).toContain('MASTER NARRATIVE SYSTEM');
  expect(requests[0][0].content).toContain('70–90 kata dialog');
  expect(res.body.package.scenes.flatMap(s=>s.beats.flatMap(b=>b.turns))).toHaveLength(8);
  expect(res.body.package.scenes).toHaveLength(8);
  expect(res.body.package.videoPromptJson.audio_design.voiceover).toBeUndefined();
  expect(JSON.stringify(res.body.package.videoPromptJson.timeline)).toContain('Apa?');
  expect(requests[0][0].content).toContain('Hindari unsur gaib');
  expect(res.body.package.scenes[7].script.title).toBe('Ketukan');
  expect(charge).toHaveBeenCalledTimes(1);
});
