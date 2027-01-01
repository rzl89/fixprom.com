import { useState } from 'react'
import { inspectPair, editPair, safePair } from '../../lib/flowstoryboard/prompt-inspector.mjs'

import type { StoryboardImagePromptJSON, StoryboardVideoPromptJSON } from '@/types'
type Pair = { image: StoryboardImagePromptJSON, video: StoryboardVideoPromptJSON }
type Issue = {path:string,problem:string,solution:string,value:any,suggestion?:string,safe:boolean}
type Snapshot = {pair:Pair,ignored:string[],message:string}
type Revision = {source:string,current:Snapshot,undo:Snapshot[]}
const id = (x:Issue) => JSON.stringify([x.path,x.problem,x.value])
const inspect = (pair:Pair):Issue[] => inspectPair(pair.image,pair.video)

export function usePromptInspector() {
  const [state,setState]=useState<Revision>()
  return (project:string|undefined,image:Pair["image"],video:Pair["video"])=>{
    const source=JSON.stringify([project,image,video])
    const saved=state?.source===source?state:undefined
    const initial={pair:{image,video},ignored:[],message:''}
    const original=saved?[]:inspect(initial.pair)
    const auto=original.filter(x=>x.safe)
    const current:Snapshot=saved?.current ?? (auto.length ? {...initial,pair:safePair(image,video),message:auto.length+' koreksi teknis otomatis. Periksa atau urungkan.'}:initial)
    const history:Snapshot[]=saved?.undo ?? (auto.length?[initial]:[])
    const issues=(current===initial?original:inspect(current.pair)).filter(x=>!current.ignored.includes(id(x)))
    const commit=(next:Snapshot)=>setState({source,current:next,undo:[...history.slice(-9),current]})
    const undo=()=>{if(history.length) setState({source,current:history[history.length-1],undo:history.slice(0,-1)})}
    function apply(x:Issue,v:string){
      const pair=editPair(current.pair,x,v)
      if(pair===current.pair) return
      commit({...current,pair,message:'Diperbarui • '+x.path})
    }
    const ignored=(x:Issue)=>commit({...current,ignored:[...current.ignored,id(x)],message:'Diabaikan • '+x.path})
    const fix=()=>commit({...current,pair:safePair(current.pair.image,current.pair.video),message:'Koreksi teknis diterapkan.'})
    return {...current.pair,issues,apply,ignored,fix,undo,canUndo:!!history.length,message:current.message,auto:!saved?auto:[]}
  }
}
type Review = ReturnType<ReturnType<typeof usePromptInspector>>
const btn='rounded-lg border border-current/25 px-2.5 py-1.5 text-xs font-medium hover:underline disabled:opacity-40'
function Finding({x,review}:{x:Issue,review:Review}){
  const [draft,setDraft]=useState<string|null>(null)
  const editable=['string','number'].includes(typeof x.value)
  const times=draft?.split('s-').map(x=>Number(x.replace(/s$/,'')))
  const bad=draft!==null && (!draft.trim() || (x.path.endsWith('.time') && times && !(times[1]>times[0])) || (typeof x.value==='number' && !(Number.isFinite(+draft) && +draft>0)) ||
    (x.path.endsWith('.time') && !/^\d+(?:\.\d+)?s-\d+(?:\.\d+)?s$/.test(draft)))
  return <li className="border-t border-paper-line py-3 space-y-2">
    <b>{x.problem}</b>
    <code className="block break-all text-xs">{x.path}</code>
    {editable && <p className="max-h-28 overflow-auto break-words">{String(x.value)}</p>}
    <p>{x.solution}</p>
    {x.suggestion && <p className="max-h-28 overflow-auto break-words">Saran • {x.suggestion}</p>}
    {draft!==null && <><textarea className="bg-paper text-ink border rounded-lg p-2 w-full" aria-label={x.path} rows={3} value={draft} onChange={e=>setDraft(e.target.value)}/>
      {bad && <p>Periksa nilai. Format waktu misalnya 0.0s-3.3s.</p>}</>}
    <div className="flex flex-wrap gap-2">
      {draft===null ? <>
        {x.suggestion && <button type="button" className={btn} onClick={()=>review.apply(x,x.suggestion!)}>Terapkan saran</button>}
        {editable && <button type="button" className={btn} onClick={()=>setDraft(String(x.value))}>Edit manual</button>}
        <button type="button" className={btn} onClick={()=>review.ignored(x)}>Abaikan</button>
      </>:<>
        <button type="button" className={btn} disabled={bad||draft===String(x.value)} onClick={()=>review.apply(x,draft)}>Terapkan</button>
        <button type="button" className={btn} onClick={()=>setDraft(null)}>Batal</button>
      </>}
    </div>
  </li>
}

export function PromptInspector({review}:{review:Review}){
  const n=review.issues.length
  return <section className="rounded-xl border border-paper-line bg-paper p-3 text-sm text-ink space-y-2">
    <details>
      <summary className="font-semibold cursor-pointer">Periksa JSON · {n?n+' temuan':'Tidak ada temuan aktif'}</summary>
      <p className="my-2 text-xs">Perubahan berlaku untuk JSON sesi ini. Salin hasil sebelum berpindah proyek. Gambar yang sudah dirender tidak berubah.</p>
      {review.auto.map(x=><p key={id(x)} className="text-xs break-all">{x.problem} · {x.path} · {x.solution}</p>)}
      {review.issues.some(x=>x.safe) && <button type="button" className={btn} onClick={review.fix}>Perbaiki semua yang aman</button>}
      <ul className="max-h-96 overflow-auto">{review.issues.map(x=><Finding key={id(x)} x={x} review={review}/>)}</ul>
    </details>
    <div className="flex items-center flex-wrap gap-2 text-xs break-all">
      <span role="status">{review.message}</span>
      {review.canUndo && <button type="button" className={btn} onClick={review.undo}>Urungkan</button>}
    </div>
  </section>
}

export function MarkedJson({review,kind}:{review:Review,kind:'image'|'video'}){
  const root=review[kind]
  const marks=new Map(review.issues.map(x=>[x.path,x.problem]))
  const labels:(string|undefined)[]=[]
  let line=0
  const json=JSON.stringify(root,null,2)
  function walk(v:any,path:string){
    labels[line++]=marks.get(path)
    if(!v || typeof v!=='object') return
    const entries=Object.entries(v)
    for(const [k,item] of entries) walk(item,path+(Array.isArray(v)?'['+k+']':'.'+k))
    if(entries.length) line++
  }
  if(!marks.size || !json) return json
  walk(JSON.parse(json),kind)
  const rows=json.split('\n')
  return <>{rows.map((row,i)=><span key={i} title={labels[i]} className={labels[i]?'bg-amber-300 text-black rounded-sm':undefined}>{row}{i<rows.length-1?'\n':''}</span>)}</>
}
