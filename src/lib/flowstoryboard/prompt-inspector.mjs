import { voiceTagToVideoDeliveryPhrase } from './category-defaults.mjs'
import { directionIssues, cameraFields } from './scene-direction.mjs'

const list = x => Array.isArray(x) ? x : []
const str = x => typeof x === 'string' ? x : ''
const range = t => /^(\d+(?:\.\d+)?)s?\s*[-–]\s*(\d+(?:\.\d+)?)s?$/.exec(str(t))?.slice(1).map(Number)
const quoted = /(\bVO(?:\s*\[[^\]]*\])?(?:\s*\([^)]*\))?\s*:\s*")(.+)("$)/i
const parts = path => path.replace(/\[(\d+)\]/g,'.$1').split('.')
const read = (obj,path) => parts(path).reduce((a,k)=>a?.[k],obj)
const linesOf = v => list(v?.audio_design?.voiceover?.lines)
const textConflict = /^(?:no )?(?:text|readable documents|all text|on-screen text|letters|labels)$/i

export function inspectPair(image,video) {
  const issues=[]
  const panels=list(image?.panels), clips=list(video?.timeline)
  const add=(path,problem,solution,suggestion,safe=false)=>{
    const value=read({image,video},path)
    issues.push({path,problem,solution,value,suggestion,safe:safe && typeof suggestion==='string'})
  }
  const checkProse=(path,text)=>{
    if(!str(text)) return
    const clean=text.replace(/([\p{L}\d])\.\.(?!\.) (?=[A-Z])/gu,'$1. ')
    if(clean!==text) add(path,'Titik ganda','Gunakan satu titik.',clean,true)
    const sentences=text.split(/(?<=[.!?])\s+/)
    const duplicate=sentences.find((s,i)=>s.length>40 && sentences[i-1]===s)
    if(duplicate) add(path,'Instruksi berulang','Hapus pengulangan jika tidak disengaja.',text.replace(duplicate+' '+duplicate,duplicate))
  }
  if(panels.length && Number.isInteger(image?.grid_layout?.total_panels) && image.grid_layout.total_panels!==panels.length)
    add('image.grid_layout.total_panels','Jumlah panel berbeda dari metadata','Periksa jumlah baris dan kolom sebelum menyesuaikan jumlah panel.',String(panels.length))
  if(panels.length && clips.length && panels.length!==clips.length)
    add('video.timeline','Jumlah klip dan panel berbeda','Periksa klip yang digabung atau hilang sebelum ekspor.')
  if(image?.aspect_ratio && video?.aspect_ratio && image.aspect_ratio!==video.aspect_ratio)
    add('video.aspect_ratio','Rasio video berbeda','Cocokkan dengan rasio panel.',image.aspect_ratio)
  const hasText=[image,video].some(o=>list(o?.in_world_text).length || list(o?.on_screen_text?.placements).length)
  for(const [key,o] of Object.entries({image,video})){
    const neg=str(o?.negative_prompt).split(',').map(v=>v.trim())
    if(hasText && neg.some(s=>textConflict.test(s)))
      add(key+'.negative_prompt','Larangan teks dapat menghilangkan tulisan wajib','Batasi larangan pada teks tambahan.',neg.map(s=>textConflict.test(s)?'unrequested text overlays':s).join(', '))
    if(neg.some((s,i)=>s && neg.indexOf(s)<i))
      add(key+'.negative_prompt','Larangan identik berulang','Simpan satu salinan.',[...new Set(neg)].join(', '),true)
  }
  panels.forEach((p,i)=>{
    const base='image.panels['+i+'].'
    checkProse(base+'description',p?.description)
    if(directionIssues({panels:[p],negative_prompt:image.negative_prompt}).some(m=>m.includes('kamera')))
      add(base+'shot_type','Kamera dan jenis shot berbeda','Pilih ukuran shot sesuai kamera awal dan cocokkan deskripsi.',cameraFields(p?.camera)?.shot)
    if(/^primary focal story element$|^tbd$|^placeholder$/i.test(str(p?.key_object)))
      add(base+'key_object','Objek belum spesifik','Ganti dengan nama objek utama yang terlihat.')
    if(p?.event_state?.start && clips[i]?.event_state?.start && p.event_state.start!==clips[i].event_state.start)
      add(base+'event_state.start','Awal adegan berbeda','Cocokkan keadaan gambar dengan awal video.',clips[i].event_state.start)
  })
  const refs=new Set(list(image?.ingredients_references).map(r=>r?.id))
  if(panels.length) list(video?.ingredients_references).forEach((r,i)=>{
    if(typeof r==='string' && !refs.has(r)) add('video.ingredients_references['+i+']','Referensi tidak ditemukan','Pilih ID yang tersedia pada gambar atau lengkapi referensi asli.')
  })
  let end=0
  clips.forEach((c,i)=>{
    const base='video.timeline['+i+'].'
    const [a,b]=range(c?.time)||[]
    const hint=str(panels[i]?.time_hint)
    if(/^\d+(?:\.\d+)?s$/.test(hint) && b>a && Math.abs(parseFloat(hint)-(b-a))>.01)
      add('image.panels['+i+'].time_hint','Durasi panel berbeda dari video','Ikuti rentang klip jika waktunya benar.',Number((b-a).toFixed(6))+'s')
    const shots=list(c?.shots)
    shots.forEach((shot,j)=>{
      const dialogue=list(shot?.dialogue)
      const count=dialogue.reduce((n,t)=>n+str(t?.line).split(/\s+/).filter(Boolean).length,0)
      dialogue.forEach((turn,k)=>{
        const path=base+'shots['+j+'].dialogue['+k+'].line'
        if(!str(turn?.line).trim()) return
        if(shot.duration_seconds>0 && count>shot.duration_seconds*2.6)
          add(path,'Dialog padat dalam satu shot','Ringkas dialog atau beri waktu tambahan. Pertahankan urutan pembicara.')
        if(/\b(?:dan|atau|untuk|dari|karena|the|and|because)$/i.test(turn.line.trim()))
          add(path,'Ujung dialog perlu diperiksa','Periksa naskah asli atau pertahankan jika dialog sengaja terputus.')
      })
    })
    if(!(b>a) || (end!=null && Math.abs(a-end)>.001))
      add(base+'time','Rentang waktu tidak berurutan','Periksa awal klip terhadap akhir sebelumnya dan durasi klip.')
    end=b
    if(c?.event_state?.start && clips[i-1]?.event_state?.end && c.event_state.start!==clips[i-1].event_state.end)
      add(base+'event_state.start','Kontinuitas perlu ditinjau','Periksa perpindahan lokasi atau samakan dengan akhir klip sebelumnya.',clips[i-1].event_state.end)
    checkProse(base+'action',c?.action)
    if(/peaceful visit/i.test(str(c?.action)) && /capture the irreversible change/i.test(c.action))
      add(base+'action','Klimaks fisik pada kunjungan damai','Pertahankan penemuan lokasi tanpa memaksakan bencana.',c.action.replace(/CLIMAX: capture the irreversible change[^.]*\./i,'CLIMAX: Reveal the destination in a continuous shot.'))
  })
  if(clips.length && Number.isFinite(end) && Number.isFinite(video.duration_seconds) && Math.abs(end-video.duration_seconds)>.001)
    add('video.duration_seconds','Durasi total berbeda','Periksa akhir klip terakhir.',end)
  linesOf(video).forEach((v,i)=>{
    const line=str(v?.line).trim()
    if(!line) return
    const base='video.audio_design.voiceover.lines['+i+'].'
    const [a,b]=range(v.time)||[]
    const words=line.split(/\s+/)
    const clip=clips.find(c=>c?.time===v.time)
    const spoken=str(clip?.audio).match(quoted)?.[2]
    if(spoken && spoken!==line) add(base+'line','Narasi berbeda dari audio klip','Gunakan ucapan di klip atau edit narasi.',spoken)
    if(!clip && clips.length && a!=null && b!=null && (a<0 || b<=a || b>Number(video.duration_seconds)))
      add(base+'time','Waktu narasi di luar video','Gunakan rentang waktu yang tersedia.')
    if(words.length>=3 && !/[.!?…]["”']?$/.test(line))
      add(base+'line','Kalimat mungkin terpotong','Bandingkan dengan naskah asli. Tambahkan titik hanya jika kalimat lengkap.',line+'.')
    const limit=Number(/per-shot word caps: ([0-9, ]+)/i.exec(str(video?.audio_design?.voiceover?.total_word_limit))?.[1].split(',')[clips.indexOf(clip)])
    if(b>a && (words.length>(b-a)*2.3 || (limit>0 && words.length>limit)))
      add(base+'line','Narasi berpotensi terlalu cepat','Ringkas menjadi sekitar '+(limit>0?limit:Math.max(1,Math.floor((b-a)*2.1)))+' kata atau tambah waktu.')
    if(/gasps|panicked|rushed/i.test(str(v.voice_tag)) && /peaceful visit|walking vlog route/i.test(str(clip?.action)))
      add(base+'voice_tag','Ekspresi tegang pada rute wisata','Gunakan nada kagum bila sesuai adegan.','[awed, low voice]')
  })
  return issues
}

export function editPair(pair,issue,input) {
  const {path,value}=issue
  const keys=parts(path)
  if(!['image','video'].includes(keys[0]) || keys.some(k=>['__proto__','constructor','prototype'].includes(k)) ||
    !['string','number'].includes(typeof value) || read(pair,path)!==value) return pair
  const next=structuredClone(pair)
  const key=keys.pop()
  const target=keys.reduce((a,k)=>a[k],next)
  const newValue=typeof value==='number'?Number(input):String(input).trim()
  if(!newValue || (typeof newValue==='number' && (!Number.isFinite(newValue)||newValue<0))) return pair
  target[key]=newValue
  const {image,video}=next
  const clips=list(video?.timeline)
  if(path.includes('.shots[') && key==='line'){
    const p=image?.panels?.[Number(keys[2])]
    if(p?.voiceover===value) p.voiceover=newValue
    else if(target.speaker && p?.voiceover===target.speaker+': '+value) p.voiceover=target.speaker+': '+newValue
  }
  if(path.includes('.voiceover.lines[')){
    const matched=clips.filter(c=>c?.time===target.time)
    if(matched.length===1){
      const c=matched[0]
      if(key==='line') {
        const audio=str(c.audio)
        if(quoted.test(audio)) c.audio=audio.replace(quoted,(_,prefix,_line,suffix)=>prefix+newValue+suffix)
        else if(audio.includes('"'+value+'"')) c.audio=audio.replace('"'+value+'"',()=>'"'+newValue+'"')
        const p=list(image?.panels)[clips.indexOf(c)]
        if(p?.voiceover===value) p.voiceover=newValue
        else if(target.speaker && p?.voiceover===target.speaker+': '+value) p.voiceover=target.speaker+': '+newValue
      }
      if(key==='voice_tag'){
        const old=voiceTagToVideoDeliveryPhrase(value)
        const cue=voiceTagToVideoDeliveryPhrase(newValue)
        c.audio=str(c.audio).replace(quoted,(_,prefix,line,suffix)=>
          (prefix.includes('('+old+')') ? prefix.replace('('+old+')',()=> '('+cue+')') :
            prefix.replace(/:\s*"$/,()=> ' ('+cue+'): "'))+line+suffix)
      }
    }
  }
  if(key==='time' && range(newValue)){
    if(range(newValue)[1]<=range(newValue)[0]) return pair
    if(path.startsWith('video.timeline[')) for(const v of linesOf(video)) if(v?.time===value) v.time=newValue
    const p=list(image?.panels)[clips.indexOf(target)]
    if(p?.time===value) p.time=newValue
    for(const placement of list(video?.on_screen_text?.placements)) if(placement?.appears_at===value) placement.appears_at=newValue
    const [a,b]=range(newValue)
    if(p?.time_hint && b>a) p.time_hint=Number((b-a).toFixed(6))+'s'
  }
  if(key==='shot_type'||key==='key_object'){
    const marker=key==='shot_type'?value+' (':'Key prop: '+value
    target.description=str(target.description).replace(marker,()=>key==='shot_type'?newValue+' (':'Key prop: '+newValue)
  }
  if(key==='shot_type' && typeof target.description==='string'){
    const start=target.description.indexOf(newValue+' (')
    const stop=target.description.indexOf('). Subject:',start)
    if(start>=0 && stop>start && target.camera) target.description=target.description.slice(0,start)+newValue+' ('+target.camera+target.description.slice(stop)
  }
  if(key==='action'){
    const clip=clips.indexOf(target)
    const p=image?.panels?.[clip]
    if(p?.action===value) p.action=newValue
  }
  if(key==='start'){
    const i=Number(keys[2])
    for(const row of [image.panels?.[i],clips[i]]){
      if(row?.event_state?.start===value) row.event_state.start=newValue
      for(const field of ['action','description']) if(str(row?.[field]).includes('Physical start: '+value))
        row[field]=row[field].replace('Physical start: '+value,()=> 'Physical start: '+newValue)
    }
  }
  return next
}

export function safePair(image,video){
  const fixes=inspectPair(image,video).filter(i=>i.safe)
  if(!fixes.length) return {image,video}
  const next=structuredClone({image,video})
  for(const fix of fixes){
    const keys=parts(fix.path)
    const field=keys.pop()
    const obj=keys.reduce((a,k)=>a[k],next)
    if(obj[field]===fix.value) obj[field]=fix.suggestion
  }
  return next
}
