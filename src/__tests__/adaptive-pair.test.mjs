import { it } from 'vitest'
import assert from 'node:assert/strict'
import { canonicalizeStoryboardPair,validateStoryboard } from '../lib/flowstoryboard/validate.mjs'
import { resolveEffectivePanelSpec } from '../lib/flowstoryboard/adaptive-panel-engine.mjs'
import { sceneDetails,directionBrief } from '../lib/flowstoryboard/scene-direction.mjs'

function sample(n,category_id='microdrama') {
  const layout=resolveEffectivePanelSpec({categoryId:category_id,explicitPanelCount:n,aspectRatio:'9:16',duration:'30s'})
  const common={category_id,style:'Cinema',aspect_ratio:'9:16',negative_prompt:'watermark',ingredients_references:[]}
  const panels=Array.from({length:n},(_,i)=>({panel:i+1,camera:'close-up',shot_type:'Wide Shot',description:'Person at work'}))
  const seconds=n===8?[2.53,4.74,5.77,3.31,2.91,4.25,2.55,3.94]:panels.map(()=>30/n)
  let end=0
  const timeline=panels.map(p=>({frame_ref:'panel '+p.panel,action:'Repair',time:end+'s-'+(end=+(end+seconds[p.panel-1]).toFixed(2))+'s'}))
  return {image_json:{...common,task:layout.taskDescription,grid_layout:layout.gridLayout,global_consistency:{anchor_description:'Person'},panels},
    video_json:{...common,task:'Play',consistency_lock:'Person',duration_seconds:30,timeline}}
}

it('retains paid work and exact time when creative directions conflict',()=>{
  const pair=sample(8)
  const result=canonicalizeStoryboardPair(pair)
  assert.equal(result.image_json.canvas_aspect_ratio,'9:8')
  assert.equal(result.image_json.grid_layout.total_panels,8)
  assert.deepEqual(result.video_json.timeline,pair.video_json.timeline)
  const report=validateStoryboard(result)
  assert.ok(report.valid)
  assert.equal(report.summary.warnings,8)
  result.video_json.timeline[2].time='6s-13.04s'
  assert.equal(validateStoryboard(result).valid,false)
  assert.equal(result.image_json.panels.length,8)
})

it('uses actual adaptive layouts and keeps inconsistent data available for repair',()=>{
  for(const [n,id] of [[4,'microdrama'],[6,'microdrama'],[8,'what-if'],[2,'satisfying-restoration']]){
    const pair=sample(n,id)
    if(n===2) {
      pair.video_json.duration_seconds=8
      pair.video_json.timeline.forEach((c,i)=>c.time=i?'4s-8s':'0s-4s')
      pair.image_json.grid_layout=resolveEffectivePanelSpec({categoryId:id,explicitPanelCount:2,duration:'8s',aspectRatio:'9:16'}).gridLayout
    }
    assert.ok(validateStoryboard(pair).valid,id)
    pair.image_json.grid_layout.columns=99
    assert.equal(validateStoryboard(pair).valid,false)
  }
})

it('sets the camera, object and acting cue before compilation',()=>{
  const b=sceneDetails({camera:'two-shot dari atas',props:['clock'],reaction:'nervous'},[])
  assert.equal(b.camera.angle,'High angle')
  assert.equal(b.englishKeyObject,'clock')
  assert.equal(b.englishEmotion,'nervous')
  assert.match(directionBrief({gridLayout:sample(8).image_json.grid_layout},30,'9:16','cinematic_third_person'),/4x2/)
})
