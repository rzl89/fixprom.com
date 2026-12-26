import {useEffect,useState} from 'react';
import {supabase} from '@/lib/supabase';
export interface OpenRouterSelection { enabled:boolean; textModel:string; imageModel:string }
const empty:OpenRouterSelection={enabled:false,textModel:'',imageModel:''};
const prefix='fixprom_openrouter_selection_';
export function readOpenRouterSelection(userId:string):OpenRouterSelection{
 try{const parsed=JSON.parse(localStorage.getItem(prefix+userId)||'null');if(parsed&&typeof parsed.enabled==='boolean'&&typeof parsed.textModel==='string'&&typeof parsed.imageModel==='string')return parsed;}catch{}
 return {...empty};
}
export function saveOpenRouterSelection(userId:string,selection:OpenRouterSelection){if(userId)localStorage.setItem(prefix+userId,JSON.stringify(selection));}
export async function openRouterRequestFields(){
 const {data:{session}}=await supabase.auth.getSession();
 if(!session?.user?.id)return {};
 const s=readOpenRouterSelection(session.user.id);
 return s.enabled?{byokProvider:'openrouter',byokTextModel:s.textModel,byokImageModel:s.imageModel}:{};
}
export async function fetchWithOpenRouter(url:string,init:RequestInit){
 const parsed=JSON.parse(String(init.body||'{}'));
 if(parsed.payload?.imageProvider==='renderful')return fetch(url,init);
 const selected=await openRouterRequestFields();
 if(!('byokProvider' in selected))return fetch(url,init);
 delete parsed.customApiKey;
 return fetch(url,{...init,body:JSON.stringify({...parsed,...selected})});
}

export function useOpenRouterEnabled(){
 const [enabled,setEnabled]=useState(false);
 useEffect(()=>{let active=true;const refresh=()=>void supabase.auth.getSession().then(({data:{session}})=>{if(active)setEnabled(!!session?.user?.id&&readOpenRouterSelection(session.user.id).enabled);});refresh();window.addEventListener('focus',refresh);const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>setTimeout(refresh,0));return()=>{active=false;window.removeEventListener('focus',refresh);subscription.unsubscribe();};},[]);
 return enabled;
}
