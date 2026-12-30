import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createJiti} from 'jiti'
import {studioData,styles,contractKey} from './studio.mjs'
import {resolveEffectivePanelSpec} from '../src/lib/flowstoryboard/adaptive-panel-engine.mjs'
import {studioCategoryEpisodes,studioCategoryDurations} from '../src/lib/flowstoryboard/studio-category-options.mjs'
import {parseDurationSeconds} from '../src/lib/flowstoryboard/video-duration.mjs'
const load=createJiti(import.meta.url,{alias:{'@':process.cwd()+'/src'},fsCache:false})
const {CONTENT_CATEGORIES}=await load.import('../src/context-engine/categories.ts')
const {categories,contracts,records,schemas,genres}=studioData(CONTENT_CATEGORIES)
const compose=runInNewContext(readFileSync(new URL('./prompts.js',import.meta.url),'utf8')+'\ncompose')
const lookup=(id,sub,ratio,seconds,speech,episodes)=>records[contracts[contractKey(id,sub,ratio,seconds,speech,episodes)]]

test('all Studio categories, subcategories, duration, aspect, speech and episode controls have valid canonical contracts',()=>{
 assert.deepEqual(categories.map(c=>c.id),CONTENT_CATEGORIES.map(c=>c.id))
 for(const c of categories){
  assert.deepEqual(c.subcategories.map(s=>s.id),CONTENT_CATEGORIES.find(x=>x.id===c.id).subcategories.map(s=>s.id))
  assert.deepEqual(c.episodes,studioCategoryEpisodes(c.id))
  assert.deepEqual(c.durations,studioCategoryDurations(c.id).map(x=>parseDurationSeconds(x)))
  for(const sub of ['',...c.subcategories.map(s=>s.id)])for(const ratio of ['9:16','16:9','1:1'])
  for(const seconds of c.durations)for(const speech of c.id==='microdrama'?[true]:[true,false])
  for(const episodes of c.episodes){
   const spec=lookup(c.id,sub,ratio,seconds,speech,episodes)
   assert.ok(spec,`${c.id} ${sub} ${ratio} ${seconds} ${speech} ${episodes}`)
   const p=resolveEffectivePanelSpec({categoryId:c.id,subcategoryId:sub,duration:seconds+'s',isAdOrAffiliate:c.commercial,totalEpisodes:episodes,aspectRatio:ratio})
   assert.equal(spec.n,p.panelCount)
   assert.equal(spec.n,spec.slots.length)
   assert.equal(spec.n,spec.rows*spec.columns)
   let cursor=0
   for(const slot of spec.slots){const [start,end]=slot.split('-').map(parseFloat);assert.equal(cursor,start);assert.ok(end>start);cursor=end}
   assert.equal(cursor,seconds)
   const schema=schemas[spec.schema]
   assert.ok(schema[0].panels[0])
   assert.ok(schema[1].timeline[0])
   if(c.id==='microdrama')assert.equal(schema[1].timeline[0].shots[0].dialogue[0].speaker,'string')
  }
 }
 const drama=categories.find(c=>c.id==='microdrama')
 assert.deepEqual(drama.episodes.slice(0,4),[1,4,8,12])
 assert.equal(drama.defaultEpisodes,4)
 assert.equal(lookup('scenic-aesthetic','','9:16',15,false,1).n,1)
 assert.equal(lookup('satisfying-restoration','','9:16',10,false,1).n,2)
 assert.equal(lookup('affiliate-marketing','','9:16',15,true,1).n,4)
})

test('every category contract composes bilingual prompts with exact schema and no missing fields',()=>{
 for(const [key,index] of Object.entries(contracts)){
  const [id,variant,ratio,duration,audio,series]=key.split(',')
  const category=categories.find(c=>c.id===id)
  const subcategoryId=variant==='selected'?category.subcategories[0].id:variant
  const spec=records[index],seconds=Number(duration),speech=audio==='true',schema=schemas[spec.schema]
  for(const english of [true,false]){
   const blocks=compose({category,app:'ChatGPT',english,spoken:false,topic:'Test',ratio,seconds,spec,style:styles[0],schema,speech,on:Array(7).fill(true),setup:{episodes:series==='series'?category.episodes.at(-1):1,subcategoryId}})
   const prompt=blocks.flat().join('\n')
   assert.doesNotMatch(prompt,/undefined|NaN|3 ide cerita|Propose three ideas/)
   assert.ok(prompt.includes(english?'exactly 10 numbered ideas':'tepat 10 ide'))
   assert.ok(prompt.indexOf('SETUJUI PRODUKSI')>0 && prompt.indexOf('SETUJUI PRODUKSI')<prompt.indexOf('Code Block 1'))
   assert.match(blocks.at(-1)[1],english?/Show exactly 10 ideas now/:/Tampilkan sekarang tepat 10 ide/)
   assert.ok(prompt.includes(english?'Self-check and repair':'Verifikasi mandiri dan perbaikan'))
   for(const slot of spec.slots)assert.ok(prompt.includes(slot))
   const code=blocks.filter(([name])=>name.startsWith('Code Block'))
   assert.deepEqual(Array.from(code,([,body])=>JSON.parse(body.split('\n')[0])),schema)
  }
 }
})

test('all style and output flags; 12-episode Microdrama has exact count and text-only Character Sheet',()=>{
 const category=categories.find(c=>c.id==='microdrama')
 const spec=lookup(category.id,'','9:16',90,true,12)
 const input={category,app:'Claude',english:true,speech:true,topic:'A',ratio:'9:16',seconds:90,spec,style:styles[0],schema:schemas[spec.schema],setup:{episodes:12}}
 const headings=['Code Block 1 — Image JSON','Code Block 2 — Video JSON','Render last','Main video prompt','Per-panel video prompts','Individual image prompts','Character Sheet']
 assert.throws(()=>compose({...input,on:Array(7).fill(false)}))
 for(let mask=1;mask<128;mask++){
  const on=headings.map((_,i)=>Boolean(mask&(1<<i)))
  const blocks=compose({...input,on})
  const titles=blocks.map(([title])=>title)
  for(const [i,title] of headings.entries())assert.equal(titles.includes(title),on[i],title)
 }
 for(const style of styles){
  const p=compose({...input,style,on:Array(7).fill(true)}).flat().join('\n')
  assert.ok(p.includes(style.promptKeywords))
  assert.match(p,/Outline 12 episodes/)
  assert.match(p,/Produce only episode 1/)
  assert.match(p,/Do not render this sheet/)
 }
})

test('Microdrama applies the catalog or custom genre to every idea and supports automatic selection',async()=>{
 const {dramas}=await import('../src/lib/flowstoryboard/drama-catalog.mjs')
 assert.deepEqual(genres,[...new Set(dramas.map(d=>d.genre))])
 const category=categories.find(c=>c.id==='microdrama')
 const spec=lookup(category.id,'','9:16',90,true,4)
 for(const english of [true,false])for(const genre of ['',...genres,'Komedi romantis']){
  const settings=genre?{Genre:genre}:{}
  const prompt=compose({category,app:'ChatGPT',english,speech:true,topic:'',ratio:'9:16',seconds:90,spec,
   style:styles[0],schema:schemas[spec.schema],on:Array(7).fill(true),setup:{settings}}).flat().join('\n')
  assert.doesNotMatch(prompt,/Available subcategories|Subkategori yang tersedia/)
  if(genre){
   assert.ok(prompt.includes(JSON.stringify(settings)))
   assert.match(prompt,english?/All 10 ideas/:/Semua 10 ide/)
  }else assert.match(prompt,english?/Choose the genre automatically/:/Pilih genre secara otomatis/)
 }
})

test('copied prompts start with ideas rather than another form in both languages',()=>{
 const category=categories.find(c=>c.id==='microdrama')
 const spec=lookup(category.id,'','9:16',60,true,4)
 for(const english of [false,true]){
  const blocks=compose({category,app:'ChatGPT',english,speech:true,topic:'',ratio:'9:16',seconds:60,
   spec,style:styles[0],schema:schemas[spec.schema],on:Array(7).fill(true),setup:{photo:'ask',episodes:4}})
  const first=blocks[0][1],last=blocks.at(-1)[1],prompt=blocks.flat().join('\n')
  assert.match(first,english?/first reply must contain exactly 10 ideas immediately/:/Jawaban pertama LANGSUNG berisi tepat 10 ide/)
  assert.match(last,english?/Show exactly 10 ideas now/:/Tampilkan sekarang tepat 10 ide/)
  assert.doesNotMatch(prompt,/Show only the step 1 form|hanya formulir langkah 1|End with A\. Use settings|Akhiri dengan A\. Gunakan parameter/)
  assert.match(prompt,/SETUJUI PRODUKSI/)
  assert.match(prompt,english?/after idea selection/:/ide dipilih/)
 }
})
