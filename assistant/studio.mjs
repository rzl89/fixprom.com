// Only export public creator-facing metadata, field types, layout and timing.
import { resolveEffectivePanelSpec } from '../src/lib/flowstoryboard/adaptive-panel-engine.mjs'
import { buildPanelTimelineSpec, parseDurationSeconds } from '../src/lib/flowstoryboard/video-duration.mjs'
import { compileCanonicalStoryboardBlueprint } from '../src/lib/flowstoryboard/storyboard-fast-compiler.mjs'
import { connectScript } from '../src/lib/flowstoryboard/drama-output.mjs'
import { getMicrodramaDialogueBudget, MICRODRAMA_EPISODE_PRESETS } from '../src/lib/flowstoryboard/microdrama-studio-rules.mjs'
import { studioCategoryDurations, studioCategoryEpisodes } from '../src/lib/flowstoryboard/studio-category-options.mjs'
import { getCategoryViralPreset } from '../src/lib/flowstoryboard/category-viral-presets.mjs'
import { COMMERCIAL_CATEGORY_IDS, NON_MODEL_CATEGORY_IDS } from '../src/lib/flowstoryboard/category-media-rules.mjs'
import { VISUAL_STYLES_REGISTRY } from '../src/lib/flowstoryboard/visual-styles-registry.mjs'
import { fieldsFor, choices } from '../src/lib/creative-brief.mjs'
import { dramaStyles } from '../src/lib/flowstoryboard/drama-catalog.mjs'
import { DIALOGUE_PSYCHOLOGY_PRESETS } from '../src/lib/flowstoryboard/dialogue-psychology.mjs'
import { publicGuidance, humanlikeGuidance } from './category-guidance.mjs'

export const styles=VISUAL_STYLES_REGISTRY.map(({name,label,promptKeywords,negativePrompt})=>({name,label,promptKeywords,negativePrompt}))
const ratios=['9:16','16:9','1:1']
export const episodeGroup=n=>Number(n)>1?'series':'single'
export const subVariant=(id,sub)=>['stickman','animal-pet'].includes(id)?sub||'':sub?'selected':''
export const contractKey=(id,sub,ratio,seconds,voice,episodes)=>[id,subVariant(id,sub),ratio,seconds,voice,episodeGroup(episodes)].join(',')
function shape(value){
 if(Array.isArray(value))return value.length ? [shape(value[0])] : []
 if(value && typeof value==='object')return Object.fromEntries(Object.entries(value)
  .filter(([,v])=>v!==undefined).map(([k,v])=>[k,shape(v)]))
 return typeof value
}
export function contract(categoryId,subcategoryId,ratio,seconds,voice,episodes=1){
 const drama=categoryId==='microdrama', isAdOrAffiliate=COMMERCIAL_CATEGORY_IDS.has(categoryId)
 const panel=resolveEffectivePanelSpec({mode:'auto',categoryId,subcategoryId,duration:seconds+'s',
  isAdOrAffiliate,totalEpisodes:episodes,aspectRatio:ratio})
 const n=panel.panelCount
 const timing=buildPanelTimelineSpec(seconds,n,categoryId)
 const scenes=timing.slots.map((slot,i)=>{
  const [start,end]=slot.split('-').map(parseFloat)
  return {sceneNumber:i+1,voiceoverLine:voice?'Test line':'',
   beats:[{start,end,turns:[{speaker:'A',line:'Test',delivery:'normal',gesture:'nod'}]}]}
 })
 const pkg=compileCanonicalStoryboardBlueprint({scenes},{categoryId,isAdOrAffiliate,idea:{subcategoryId},
  totalSec:seconds,targetPanelCount:n,panelMode:panel.mode,targetAspectRatio:ratio,
  episodicConfig:{totalEpisodes:episodes},hasProductImg:isAdOrAffiliate,includeVoiceover:voice,
  dialogueMode:drama?'character_dialogue':voice?'auto':'none'})
 if(drama)connectScript(pkg,{scenes})
 const {imagePromptJson:image,videoPromptJson:video}=pkg
 const {rows,columns}=image.grid_layout
 if(image.panels.length!==n||video.timeline.length!==n||rows*columns!==n)throw Error('Inconsistent panel layout: '+categoryId)
 const audio=shape(video.audio_design)
 if(audio.voiceover?.lines&&voice)audio.voiceover.lines=[{time:'string',line:'string'}]
 const videoFields=shape(video)
 videoFields.audio_design=audio
 return {categoryId,n,rows,columns,slots:timing.slots,image:shape(image),video:videoFields,
  budget:drama?getMicrodramaDialogueBudget(seconds):undefined,
  max:timing.maxTotalVoWords,spoken:timing.recommendedSpokenPanels,
  caps:timing.travelSpeechProfile?.panelWordCaps||timing.commercialCopyProfile?.panelWordCaps,
  windows:timing.commercialVoWindows}
}
export function categoryControls(categories){
 return categories.map(c=>{
  const id=c.id,preset=getCategoryViralPreset(id),episodes=studioCategoryEpisodes(id)
  if(!publicGuidance[id])throw Error('Missing public guidance: '+id)
  const durations=studioCategoryDurations(id).map(d=>parseDurationSeconds(d))
  return {id,name:c.name,nameEn:c.nameEn||c.name,description:c.description,descriptionEn:c.descriptionEn||c.description,
   group:c.group,thumbnail:c.thumbnailUrl?.split('/').at(-1),guidance:publicGuidance[id],
   commercial:COMMERCIAL_CATEGORY_IDS.has(id),nonHuman:NON_MODEL_CATEGORY_IDS.has(id),
   episodic:episodes.some(n=>n>1),episodes,defaultEpisodes:episodes.includes(preset.defaultEpisodes)?preset.defaultEpisodes:1,
   durations,defaultDuration:durations.includes(parseDurationSeconds(preset.duration))?parseDurationSeconds(preset.duration):durations[0],
   defaultSpeech:preset.dialogLanguage!=='none',subcategories:c.subcategories.map(s=>({id:s.id,name:s.name,nameEn:s.nameEn||s.name,description:s.description,descriptionEn:s.descriptionEn||s.description,
    ...(s.id==='animal-humanlike'?{guidance:humanlikeGuidance}:{})})),
   fields:[...narrativeFields(id),...fieldsFor(id).map(name=>[name,choices[name]||[]])]}
 })
}
export function studioData(categories){
 const entries=categoryControls(categories),contracts={},schemas=[],records=[],recordIndexes=new Map(),schemaIndexes=new Map()
 for(const c of entries){
  const subs=[...new Map(['',...c.subcategories.map(s=>s.id)].map(sub=>[subVariant(c.id,sub),sub])).values()]
  for(const sub of subs)for(const ratio of ratios)for(const seconds of c.durations)
  for(const voice of [true,false])for(const episodes of c.episodic?[1,4]:[1]){
   if(c.id==='microdrama'&&!voice)continue
   const {image,video,...data}=contract(c.id,sub,ratio,seconds,voice,episodes)
   const schema=JSON.stringify([image,video])
   if(!schemaIndexes.has(schema)){schemaIndexes.set(schema,schemas.length);schemas.push(JSON.parse(schema))}
   const record={...data,schema:schemaIndexes.get(schema)}
   const sig=JSON.stringify(record)
   if(!recordIndexes.has(sig)){recordIndexes.set(sig,records.length);records.push(record)}
   contracts[contractKey(c.id,sub,ratio,seconds,voice,episodes)]=recordIndexes.get(sig)
  }
 }
 return {genres:[...new Set(dramas.map(d=>d.genre))],categories:entries,contracts,schemas,records,recommendedEpisodes:MICRODRAMA_EPISODE_PRESETS}
}
export function controls(models){
 return {dramaStyles:Object.values(dramaStyles),models:models.map(m=>m.displayName),
  emotions:DIALOGUE_PSYCHOLOGY_PRESETS.map(p=>p.labelId)}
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
