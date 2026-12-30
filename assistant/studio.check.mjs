import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {studioData,styles} from './studio.mjs'
const {contracts,schemas}=studioData()
const compose=runInNewContext(readFileSync(new URL('./prompts.js',import.meta.url),'utf8')+'\ncompose')

test('studio timing, schema, bilingual prompts and speech settings',()=>{
 assert.equal(Object.keys(contracts).length,102)
 for(const [key,spec] of Object.entries(contracts)){
  const [index,ratio,duration,audio]=key.split(',')
  const seconds=Number(duration),cat=Number(index),speech=audio==='true'
  const schema=schemas[spec.schema]
  assert.equal(spec.n,spec.slots.length)
  assert.equal(spec.n,spec.rows*spec.columns)
  assert.equal(spec.n,[8,9,8,9][cat])
  let cursor=0
  for(const slot of spec.slots){
   const [start,end]=slot.split('-').map(parseFloat)
   assert.equal(cursor,start)
   assert.ok(end>start)
   cursor=end
  }
  assert.equal(cursor,seconds)
  for(const english of [true,false])for(const style of styles){
   const blocks=compose({cat,app:'ChatGPT',english,spoken:false,topic:'Test',ratio,seconds,spec,style,schema,speech,on:Array(7).fill(true)})
   const prompt=blocks.flat().join('\n')
   assert.doesNotMatch(prompt,/undefined|NaN|3 ide cerita|Propose three ideas/)
   assert.ok(prompt.includes(english?'exactly 10 numbered ideas':'tepat 10 ide'))
   assert.ok(prompt.indexOf('SETUJUI PRODUKSI')>0 && prompt.indexOf('SETUJUI PRODUKSI')<prompt.indexOf('Code Block 1'))
   assert.match(blocks.at(-1)[1],english?/only the step 1 form/:/hanya formulir langkah 1/)
   assert.ok(prompt.includes(style.promptKeywords))
   assert.ok(prompt.includes(english?'Self-check and repair':'Verifikasi mandiri dan perbaikan'))
   for(const slot of spec.slots)assert.ok(prompt.includes(slot))
   const code=blocks.filter(([name])=>name.startsWith('Code Block'))
   assert.equal(code.length,2)
   assert.deepEqual(Array.from(code,([,body])=>JSON.parse(body.split('\n')[0])),schema)
   if(cat===0)assert.equal(schema[1].timeline[0].shots[0].dialogue[0].speaker,'string')
  }
 }
})

test('all 127 nonempty output combinations include exactly the requested sections',()=>{
 const spec=contracts['0,9:16,30,true']
 const input={cat:0,app:'Claude',english:true,speech:true,topic:'A',ratio:'9:16',seconds:30,spec,style:styles[0],schema:schemas[spec.schema]}
 const headings=['Code Block 1 — Image JSON','Code Block 2 — Video JSON','Render last','Main video prompt','Per-panel video prompts','Individual image prompts','Character Sheet']
 assert.throws(()=>compose({...input,on:Array(7).fill(false)}))
 for(let mask=1;mask<128;mask++){
  const on=headings.map((_,i)=>Boolean(mask&(1<<i)))
  const blocks=compose({...input,on})
  const titles=blocks.map(([title])=>title)
  for(const [i,title] of headings.entries())assert.equal(titles.includes(title),on[i],title)
 }
})
