import React,{useEffect,useState} from 'react';
import {supabase} from '@/lib/supabase';
import {useByokStore} from '@/stores/byok-store';
import {readOpenRouterSelection,saveOpenRouterSelection,type OpenRouterSelection} from '@/lib/openrouter-selection';
type Model={id:string;name:string};
export function OpenRouterSettings(){
 const credentials=useByokStore(s=>s.credentials);
 const invoke=useByokStore(s=>s.renderfulInvoke);
 const ready=credentials.some(c=>c.providerId==='openrouter'&&c.status==='active');
 const [uid,setUid]=useState('');
 const [selection,setSelection]=useState<OpenRouterSelection>({enabled:false,textModel:'',imageModel:''});
 const [textModels,setTextModels]=useState<Model[]>([]);
 const [imageModels,setImageModels]=useState<Model[]>([]);
 const [message,setMessage]=useState('');
 const [loading,setLoading]=useState(false);
 useEffect(()=>{void supabase.auth.getSession().then(({data:{session}})=>{if(session?.user?.id){setUid(session.user.id);setSelection(readOpenRouterSelection(session.user.id));}});},[]);
 const load=async()=>{
  setLoading(true);setMessage('');
  try{
   const [a,b]=await Promise.all([invoke({byokAction:'openrouter_catalog',service:'text'}),invoke({byokAction:'openrouter_catalog',service:'image-to-image'})]);
   if(!a.ok||!b.ok){setMessage('Katalog OpenRouter tidak dapat dimuat. Periksa koneksi API key.');return;}
   setTextModels(Array.isArray(a.data?.models)?a.data.models:[]);setImageModels(Array.isArray(b.data?.models)?b.data.models:[]);
  }finally{setLoading(false);}
 };
 const save=(enabled:boolean)=>{
  if(!uid||enabled&&(!ready||!textModels.some(m=>m.id===selection.textModel)||!imageModels.some(m=>m.id===selection.imageModel)))return;
  const next={...selection,enabled};saveOpenRouterSelection(uid,next);setSelection(next);setMessage(enabled?'OpenRouter dipilih untuk permintaan Web Studio. Tidak ada fallback ke API Fixprom.':'Sumber standar Fixprom kembali dipilih; berlaku biaya kredit sesuai fitur.');
 };
 return <section className="rounded-xl border border-paper-line bg-white p-5 space-y-3">
  <h2 className="font-display text-lg font-bold text-ink">OpenRouter untuk Web Studio</h2>
  <p className="text-sm text-ink-secondary">Hubungkan API key OpenRouter pada kartu konektor. Pilih model teks (JSON dan vision) serta model gambar dengan referensi. Jika diaktifkan, permintaan Studio memakai saldo OpenRouter Anda; tidak ada kredit AI Fixprom untuk panggilan BYOK. Katalog model tidak menjamin akses atau saldo.</p>
  <button type="button" className="rounded-md border border-paper-line px-3 py-2 text-sm" disabled={!ready||loading} onClick={()=>void load()}>{loading?'Memuat…':'Muat katalog resmi'}</button>
  <div className="grid gap-3 sm:grid-cols-2">
   <label className="text-sm">Model teks dan vision<select aria-label="Model teks OpenRouter" className="mt-1 block w-full min-w-0 rounded-md border border-paper-line p-2" value={selection.textModel} onChange={e=>setSelection({...selection,textModel:e.target.value})}><option value="">Pilih model</option>{textModels.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
   <label className="text-sm">Model gambar<select aria-label="Model gambar OpenRouter" className="mt-1 block w-full min-w-0 rounded-md border border-paper-line p-2" value={selection.imageModel} onChange={e=>setSelection({...selection,imageModel:e.target.value})}><option value="">Pilih model</option>{imageModels.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
  </div>
  {selection.enabled&&<p className="text-xs break-words">Aktif pada browser ini: {selection.textModel} · {selection.imageModel}</p>}
  <div className="flex flex-wrap gap-2"><button type="button" className="rounded-md bg-cinema-accent px-3 py-2 text-white text-sm" disabled={!ready||!textModels.some(m=>m.id===selection.textModel)||!imageModels.some(m=>m.id===selection.imageModel)} onClick={()=>save(true)}>Gunakan OpenRouter</button><button type="button" className="rounded-md border border-paper-line px-3 py-2 text-sm" onClick={()=>save(false)}>Gunakan Fixprom</button></div>
  {message&&<p role="status" className="text-sm">{message}</p>}
 </section>;
}
