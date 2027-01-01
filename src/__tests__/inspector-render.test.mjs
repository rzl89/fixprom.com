import { it,expect } from 'vitest'
import {createElement as h} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import { PromptInspector, MarkedJson, usePromptInspector } from '../components/studio/PromptInspector.tsx'
function Fixture(){
  const inspect=usePromptInspector()
  const review=inspect('demo',{},{
    duration_seconds:3,
    timeline:[{time:'0s-3s',action:'Waves.. Hold.'}],
    audio_design:{voiceover:{lines:[{line:'Check this <script>',time:'0s-3s'}]}}
  })
  return h('section',null,h(PromptInspector,{review}),h('pre',null,h(MarkedJson,{review,kind:'video'})))
}
it('marks the affected field and exposes reversible local controls without rendering user HTML',()=>{
  const html=renderToStaticMarkup(h(Fixture))
  for(const label of ['Urungkan','Terapkan saran','Edit manual','Abaikan','video.audio_design.voiceover.lines[0].line','bg-amber-300','Waves. Hold.']) expect(html).toContain(label)
  expect(html).not.toContain('<script>')
})
