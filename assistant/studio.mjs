// Only export field types, layout and timing. No internal prompts or user data.
import { resolveEffectivePanelSpec } from '../src/lib/flowstoryboard/adaptive-panel-engine.mjs'
import { buildPanelTimelineSpec } from '../src/lib/flowstoryboard/video-duration.mjs'
import { compileCanonicalStoryboardBlueprint } from '../src/lib/flowstoryboard/storyboard-fast-compiler.mjs'
import { connectScript } from '../src/lib/flowstoryboard/drama-output.mjs'
import { getMicrodramaDialogueBudget } from '../src/lib/flowstoryboard/microdrama-studio-rules.mjs'

const ids=['microdrama','time-travel','fantasy-mythology','product-story']
function shape(value){
 if(Array.isArray(value))return value.length ? [shape(value[0])] : []
 if(value && typeof value==='object')return Object.fromEntries(Object.entries(value)
  .filter(([,v])=>v!==undefined).map(([k,v])=>[k,shape(v)]))
 return typeof value
}
export function contract(cat,ratio,seconds,voice){
 const categoryId=ids[cat], isAdOrAffiliate=cat===3
 const panel=resolveEffectivePanelSpec({mode:'auto',categoryId,duration:seconds+'s',
  isAdOrAffiliate,totalEpisodes:cat===0?3:1,aspectRatio:ratio})
 const n=panel.panelCount
 const timing=buildPanelTimelineSpec(seconds,n,categoryId)
 const scenes=timing.slots.map((slot,i)=>{
  const [start,end]=slot.split('-').map(parseFloat)
  return {sceneNumber:i+1,voiceoverLine:voice?'Test line':'',
   beats:[{start,end,turns:[{speaker:'A',line:'Test',delivery:'normal',gesture:'nod'}]}]}
 })
 const pkg=compileCanonicalStoryboardBlueprint({scenes},{categoryId,isAdOrAffiliate,
  totalSec:seconds,targetPanelCount:n,panelMode:panel.mode,targetAspectRatio:ratio,
  hasProductImg:isAdOrAffiliate,includeVoiceover:voice,dialogueMode:cat===0?'character_dialogue':voice?'auto':'none'})
 if(cat===0)connectScript(pkg,{scenes})
 const {imagePromptJson:image,videoPromptJson:video}=pkg
 const {rows,columns}=image.grid_layout
 if(image.panels.length!==n||video.timeline.length!==n||rows*columns!==n)throw Error('Inconsistent panel layout')
 const audio=shape(video.audio_design)
 if(audio.voiceover?.lines&&voice)audio.voiceover.lines=[{time:'string',line:'string'}]
 const videoFields=shape(video)
 videoFields.audio_design=audio
 return {categoryId,n,rows,columns,slots:timing.slots,image:shape(image),video:videoFields,
  budget:cat===0?getMicrodramaDialogueBudget(seconds):undefined,
  max:cat===3?timing.commercialMaxWords:timing.maxTotalVoWords,
  spoken:timing.recommendedSpokenPanels,caps:timing.travelSpeechProfile?.panelWordCaps,
  windows:timing.commercialVoWindows}
}
export function studioData(){
 const contracts={},schemas=[]
 for(const cat of ids.keys())for(const ratio of ['9:16','16:9','1:1'])
 for(const seconds of durations[cat])for(const voice of [true,false]){
  if(cat===0&&!voice)continue
  const {image,video,...data}=contract(cat,ratio,seconds,voice)
  const schema=JSON.stringify([image,video])
  if(!schemas.includes(schema))schemas.push(schema)
  contracts[[cat,ratio,seconds,voice]]={...data,schema:schemas.indexOf(schema)}
 }
 return {contracts,schemas:schemas.map(s=>JSON.parse(s))}
}

import { VISUAL_STYLES_REGISTRY } from '../src/lib/flowstoryboard/visual-styles-registry.mjs'
export const styles=VISUAL_STYLES_REGISTRY.map(({name,label,promptKeywords,negativePrompt})=>({name,label,promptKeywords,negativePrompt}))

import {fieldsFor,choices} from '../src/lib/creative-brief.mjs'
import {runtimes,seasons,dramaStyles} from '../src/lib/flowstoryboard/drama-catalog.mjs'
import {DIALOGUE_PSYCHOLOGY_PRESETS} from '../src/lib/flowstoryboard/dialogue-psychology.mjs'
export const durations=[
 runtimes.map(value=>value==='1-3min'?120:parseInt(value,10)),
 [15,30,45,60],[15,30,45,60],[8,10,15,30,45,60]
]
export function controls(categories,models){
 return {
  durations,seasons,dramaStyles:Object.values(dramaStyles),
  models:models.map(m=>m.displayName),
  emotions:DIALOGUE_PSYCHOLOGY_PRESETS.map(p=>p.labelId),
  fields:ids.map(id=>[...narrativeFields(id),...fieldsFor(id).map(name=>[name,choices[name]||[]])]),
  subcategories:ids.map(id=>categories.find(c=>c.id===id).subcategories.map(s=>s.name))
 }
}

import {getCategoryNarrativeTaxonomy} from '../src/lib/flowstoryboard/category-viral-presets.mjs'
import {travelEvents,isMovedTimeTravelLocation} from '../src/lib/flowstoryboard/time-travel-events.mjs'
import {TIME_TRAVEL_LOCATIONS} from '../src/data/time-travel-locations.mjs'
import {FANTASY_MYTHOLOGY_IDEAS} from '../src/data/fantasy-mythology-ideas.mjs'
import {dramas} from '../src/lib/flowstoryboard/drama-catalog.mjs'
function narrativeFields(id){
 const t=getCategoryNarrativeTaxonomy(id)
 const extra={
  microdrama:['Tema drama',dramas.map(d=>d.genre+' • '+d.title)],
  'fantasy-mythology':['Tema legenda atau fantasi',FANTASY_MYTHOLOGY_IDEAS.map(d=>d.titleId)],
  'time-travel':['Destinasi atau peristiwa',[
   ...travelEvents.map(e=>e.place+' • '+e.era+' • '+e.peak),
   ...TIME_TRAVEL_LOCATIONS.filter(l=>!isMovedTimeTravelLocation(l.id)).map(l=>l.titleId+' • '+l.eraBadge)
  ]]
 }
 return [
  ...(extra[id]?[extra[id]]:[]),
  [t.tropeFieldLabelId,t.tropes.filter(o=>o.id!=='auto').map(o=>o.labelId)],
  [t.closingFieldLabelId,t.closings.filter(o=>o.id!=='auto').map(o=>o.labelId)]
 ]
}
