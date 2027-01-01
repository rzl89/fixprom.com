import { it } from 'vitest'
import assert from 'node:assert/strict'
import { inspectPair, editPair, safePair } from '../lib/flowstoryboard/prompt-inspector.mjs'
import { buildPanelTimelineSpec, allocateVoiceoverAcrossPanels } from '../lib/flowstoryboard/video-duration.mjs'
import { witnessContinuityAt } from '../lib/flowstoryboard/time-travel-witness.mjs'

it('keeps narration and does not infer panic from punctuation',()=>{
  const spec=buildPanelTimelineSpec(30,9,'time-travel')
  const raw=['Here we are!','','See the red sails beside the pier.','','','','','','The tower is visible from here.']
  const out=allocateVoiceoverAcrossPanels(raw,spec)
  assert.deepEqual(out.panelLines,raw)
  assert.equal(out.panelVoiceTags[8],'')
  assert.doesNotMatch(witnessContinuityAt(7,9).motion,/irreversible change/)
  assert.match(witnessContinuityAt(7,9,{lunar:true}).motion,/touchdown/)
  assert.match(witnessContinuityAt(7,9,{drastic:true}).motion,/irreversible change/)
})

it('edits matching speech and cue without mutating the undo snapshot or changing Foley',()=>{
  const line='The distant bell', time='0s-4s'
  const image={panels:[{voiceover:line}]}
  const video={duration_seconds:4,timeline:[{time,action:'A peaceful visit.. Close shot.',audio:'SFX: bell | VO [POV] (in a tense, gasped half-whisper): "'+line+'"'}],
    audio_design:{voiceover:{lines:[{line,time,voice_tag:'[gasps, whispering]'}]}}}
  const base={image,video}
  const pair=safePair(image,video)
  assert.match(video.timeline[0].action,/visit\.\./)
  assert.doesNotMatch(pair.video.timeline[0].action,/visit\.\./)
  const issues=inspectPair(pair.image,pair.video)
  assert.equal(issues.length,2)
  const changed=editPair(pair,issues[0],'The distant bell rings.')
  const result=editPair(changed,issues[1],issues[1].suggestion)
  assert.match(result.video.timeline[0].audio,/SFX: bell .*The distant bell rings\./)
  assert.doesNotMatch(result.video.timeline[0].audio,/gasped/)
  assert.equal(result.image.panels[0].voiceover,'The distant bell rings.')
  assert.equal(base.image.panels[0].voiceover,line)
  assert.equal(inspectPair(result.image,result.video).length,0)
})

it('leaves ambiguous instructions and protected text for review',()=>{
  const image={negative_prompt:'no text, watermark, watermark',in_world_text:[{text:'EXIT'}],panels:[{camera:'close-up',shot_type:'Wide Shot',key_object:'Primary focal story element'}]}
  const video={timeline:[{time:'1s-2s'}],duration_seconds:3,ingredients_references:['REF_MISSING']}
  const pair=safePair(image,video)
  assert.equal(pair.image.negative_prompt,'no text, watermark')
  const issues=inspectPair(pair.image,pair.video)
  for(const key of ['negative_prompt','shot_type','key_object','time','duration_seconds','references[0]'])
    assert.ok(issues.some(i=>i.path.endsWith(key)),key)
  assert.equal(editPair(pair,{path:'image.__proto__.polluted',value:'x'},'yes'),pair)
  assert.doesNotThrow(()=>inspectPair(null,{}))
})

it('retains complete narration in a shared budget and reports fast speech',()=>{
  const spec=buildPanelTimelineSpec(30,8,'what-if')
  const line='We pass the old gate and find the hidden garden beside the river.'
  assert.equal(allocateVoiceoverAcrossPanels([line,'','','','','','',''],spec).panelLines[0],line)
  const v={audio_design:{voiceover:{lines:[{line,time:'0s-3s'}]}}}
  assert.ok(inspectPair(null,v).some(x=>x.problem.includes('cepat')))
})

it('synchronizes a shot dialogue correction only with its own matching panel',()=>{
  const turn={speaker:'A',line:'Here and'}
  const video={timeline:[{time:'0s-2s',shots:[{dialogue:[turn]}]}]}
  const image={panels:[{voiceover:'A: Here and'}]}
  const finding=inspectPair(image,video).find(x=>x.path.endsWith('.line'))
  const pair=editPair({image,video},finding,'Here and now.')
  assert.equal(pair.image.panels[0].voiceover,'A: Here and now.')
  assert.equal(turn.line,'Here and')
})
