import { SUPPORTED_PANEL_COUNTS, resolveEffectivePanelSpec } from './adaptive-panel-engine.mjs'
import { panelRange } from './drama-validation.mjs'
import { dramaTextNegative } from './drama-text.mjs'
import { directionIssues, sheetRatio } from './scene-direction.mjs'
import { isCommercialCategory } from './commercial-continuity.mjs'

const filled = x => typeof x === 'string' && x.trim().length > 0
const same = (a,b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a-b)<0.00001

export function adaptiveCategory(img, vid, category) {
  const id = category || img?.category_id || vid?.category_id
  if (id === 'microdrama') return id
  if (!id || isCommercialCategory(id) || id === 'time-travel') return ''
  const grid = img?.grid_layout
  return grid?.format_mode && grid.total_panels !== 9 ? id : ''
}

export function normalizeAdaptive(img,vid,id) {
  const g = img.grid_layout
  if (g && g.columns * g.rows === img.panels?.length) {
    img.panel_aspect_ratio = img.aspect_ratio
    img.canvas_aspect_ratio = sheetRatio(img.aspect_ratio,g.columns,g.rows)
  }
  if (id === 'microdrama') {
    for (const o of [img,vid]) {
      if (filled(o.negative_prompt)) o.negative_prompt = dramaTextNegative(id,o.negative_prompt)
    }
  }
  return {image_json:img,video_json:vid,voice_profile:null}
}

export function checkAdaptive(img,vid,id,durations,add) {
  const grid = img.grid_layout
  const panels = Array.isArray(img.panels) ? img.panels : []
  const clips = Array.isArray(vid.timeline) ? vid.timeline : []
  const n = panels.length
  const check = (ok,key,msg) => add(ok?'pass':'fail',key,ok ? 'OK' : msg)
  check([img,vid].every(o=>!o.category_id || o.category_id===id),'cross.category','Kategori gambar dan video berbeda.')
  check(SUPPORTED_PANEL_COUNTS.includes(n) && n===grid?.total_panels &&
    panels.every((p,i)=>p?.panel===i+1),'image.panels.count','Jumlah atau urutan panel tidak cocok.')
  if (!SUPPORTED_PANEL_COUNTS.includes(n)) return
  const layout = resolveEffectivePanelSpec({explicitPanelCount:n,categoryId:id,
    aspectRatio:String(img.aspect_ratio),duration:vid.duration_seconds+'s'}).gridLayout
  check(grid?.columns===layout.columns && grid?.rows===layout.rows && layout.total_panels===n,
    'image.grid_layout','Dimensi grid tidak sesuai dengan format panel.')
  check(['16:9','9:16','1:1','4:5'].includes(img.aspect_ratio) && img.aspect_ratio===vid.aspect_ratio,
    'cross.aspect_ratio','Rasio panel berbeda atau tidak didukung.')
  check(filled(img.style) && img.style===vid.style,'cross.style','Samakan gaya visual.')
  check([img,vid].every(o=>filled(o.task) && filled(o.negative_prompt)),'cross.fields','Lengkapi task dan negative_prompt.')
  check(filled(img.global_consistency?.anchor_description) && img.global_consistency.anchor_description===vid.consistency_lock,
    'cross.anchor','Identitas karakter berbeda.')
  check(panels.every(p=>filled(p?.description) && filled(p?.camera) && filled(p?.shot_type)),
    'image.panels.fields','Lengkapi deskripsi dan kamera tiap panel.')
  const refs = img.ingredients_references
  check(Array.isArray(refs) && refs.every(r=>filled(r?.id) && filled(r.description) &&
    Array.isArray(r.used_in_panels) && r.used_in_panels.length && r.used_in_panels.every(k=>Number.isInteger(k)&&k>=1&&k<=n)) &&
    new Set(refs.map(r=>r.id)).size===refs.length &&
    (vid.ingredients_references===undefined || JSON.stringify(vid.ingredients_references)===JSON.stringify(refs.map(r=>r.id))),
    'cross.references','Periksa ID referensi dan nomor panel.')
  check(clips.length===n && clips.every((c,i)=>c?.frame_ref==='panel '+(i+1) && filled(c.action)),
    'video.timeline.order','Setiap panel harus memiliki aksi video berurutan.')
  let end=0
  const valid = clips.length===n && (!durations || (Array.isArray(durations) && durations.length===n)) &&
    clips.every((c,i)=>{
      const [a,b] = panelRange(c?.time) || []
      const hint = panels[i]?.time_hint
      if (!same(a,end) || !(b>a) || (durations && !same(b-a,durations[i])) ||
        (hint!=null && !same(b-a,Number(String(hint).replace(/s$/,''))))) return false
      end=b
      return true
    })
  check(valid && same(end,vid.duration_seconds),'timing.config','Periksa urutan, durasi, dan batas waktu panel.')
  for (const message of directionIssues(img)) add('warn','image.direction',message)
  if (img.in_world_text && JSON.stringify(img.in_world_text)!==JSON.stringify(vid.in_world_text))
    add('warn','cross.in_world_text','Samakan tulisan properti pada gambar dan video.')
}
