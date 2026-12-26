// Official API: https://openrouter.ai/docs/quickstart
import crypto from 'node:crypto';
const ORIGIN='https://openrouter.ai', API=ORIGIN+'/api/v1';
const MODEL=/^[a-zA-Z0-9_.:-]+\/[a-zA-Z0-9_.:/-]+$/;
export const isOpenRouterKey=key=>String(key||'').trim().startsWith('sk-or-');
function fail(message,status=400,code='OPENROUTER_REQUEST_FAILED'){return Object.assign(new Error(message),{status,code});}
function apiUrl(path){
 const u=new URL(path.startsWith('https://')?path:API+path);
 if(u.origin!==ORIGIN||!u.pathname.startsWith('/api/v1/')||u.username||u.password||u.hash)throw fail('URL OpenRouter tidak valid.');
 return u.href;
}
async function request(key,path,{method='GET',body,signal,fetchImpl=globalThis.fetch,timeoutMs=20000}={}){
 if(!isOpenRouterKey(key))throw fail('API key OpenRouter tidak valid.',400,'INVALID_OPENROUTER_KEY');
 const ctrl=signal?null:new AbortController(), timer=ctrl?setTimeout(()=>ctrl.abort(),timeoutMs):null;
 try{
 const res=await fetchImpl(apiUrl(path),{method,redirect:'error',signal:signal||ctrl.signal,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','X-OpenRouter-Title':'Fixprom'},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 const data=await res.json().catch(()=>({}));
 if(!res.ok||data?.error){const status=res.ok?502:res.status;throw fail(status===402?'Saldo atau batas key OpenRouter tidak mencukupi.':status===429?'Batas penggunaan OpenRouter tercapai.':status===401||status===403?'API key atau akses OpenRouter ditolak.':'OpenRouter menolak permintaan (HTTP '+status+').',status,'OPENROUTER_HTTP_'+status);}
 return data;
 }finally{if(timer)clearTimeout(timer);}
}
export async function verifyOpenRouterKey(key,fetchImpl=globalThis.fetch){
 const data=await request(key,'/key',{fetchImpl});
 if(!data?.data||typeof data.data!=='object')throw fail('Respons validasi OpenRouter tidak dikenali.',502);
 return {keyLimitRemaining:data.data.limit_remaining??null};
}
function modality(m,kind,dir='input'){
 const list=m?.architecture?.[dir+'_modalities']||m?.[dir+'_modalities']||[];
 return Array.isArray(list)&&list.some(x=>x===kind||x?.type===kind);
}
export async function listOpenRouterModels(key,service,fetchImpl=globalThis.fetch){
 if(!['text','text-to-image','image-to-image','text-to-video','image-to-video'].includes(service))throw fail('Layanan OpenRouter tidak didukung.');
 const vid=service.endsWith('-video'), img=service.endsWith('-image');
 const data=await request(key,vid?'/videos/models':img?'/images/models':'/models',{fetchImpl});
 if(!Array.isArray(data?.data))throw fail('Katalog OpenRouter tidak tersedia.',502);
 return data.data.filter(m=>{
 if(!MODEL.test(String(m?.id||'')))return false;
 if(vid){if(Array.isArray(m.supported_tasks)&&!m.supported_tasks.includes('generate'))return false; if(Array.isArray(m.required_input_modalities)&&m.required_input_modalities.some(x=>x!=='text'&&(service!=='image-to-video'||x!=='image')))return false;return service==='image-to-video'?Array.isArray(m.supported_frame_images)&&m.supported_frame_images.includes('first_frame'):modality(m,'text');}
 if(img)return modality(m,'image','output')&&modality(m,'text')&&(service!=='image-to-image'||modality(m,'image'));
 return modality(m,'text','output')&&modality(m,'text')&&modality(m,'image')&&Array.isArray(m.supported_parameters)&&m.supported_parameters.includes('response_format');
 }).map(m=>({id:m.id,name:m.name||m.id,provider:'OpenRouter',type:service,durations:m.supported_durations??null,ratios:m.supported_aspect_ratios??null,resolutions:m.supported_resolutions??null,raw:m}));
}
export async function publicOpenRouterCatalog(key,service,fetchImpl){return(await listOpenRouterModels(key,service,fetchImpl)).map(({raw,...rest})=>rest);}
async function getModel(key,service,id,fetchImpl){
 if(!MODEL.test(String(id||'')))throw fail('Pilih model OpenRouter dari katalog.',400,'MODEL_REQUIRED');
 const result=(await listOpenRouterModels(key,service,fetchImpl)).find(m=>m.id===id);
 if(!result)throw fail('Model tidak mendukung layanan ini di katalog OpenRouter terbaru.',400,'MODEL_NOT_IN_PROVIDER_CATALOG');
 return result;
}
function imageRef(url){
 const value=String(url||'');
 if(!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(value)){
 let u;try{u=new URL(value)}catch{throw fail('Gambar referensi tidak valid.')}
 if(u.protocol!=='https:'||u.username||u.password)throw fail('Gambar referensi harus HTTPS.');
 }
 return {type:'image_url',image_url:{url:value}};
}
function aspectFromSize(size){
 const m=/^(\d+)x(\d+)$/.exec(String(size||''));if(!m)return undefined;
 const q=Number(m[1])/Number(m[2]),r=s=>{const[a,b]=s.split(':').map(Number);return a/b;};
 return ['1:1','4:5','5:4','3:4','4:3','2:3','3:2','9:16','16:9'].sort((a,b)=>Math.abs(q-r(a))-Math.abs(q-r(b)))[0];
}
export async function generateOpenRouterImage({key,model,prompt,refs=[],aspectRatio,size,quality,signal,fetchImpl=globalThis.fetch}){
 if(!String(prompt||'').trim())throw fail('Prompt gambar wajib diisi.');
 const info=await getModel(key,refs.length?'image-to-image':'text-to-image',model,fetchImpl);
 const ar=aspectRatio||aspectFromSize(size);
 const body={model:info.id,prompt:String(prompt),n:1,response_format:'b64_json',...(refs.length?{input_references:refs.map(imageRef)}:{})};
 if(ar)body.aspect_ratio=ar;
 const params=info.raw.supported_parameters||{};
 if(quality&&params.quality&&(!params.quality.values||params.quality.values.includes(quality)))body.quality=quality;
 const result=await request(key,'/images',{method:'POST',body,signal,fetchImpl,timeoutMs:240000});
 const item=result?.data?.[0];if(!item?.b64_json||!/^[A-Za-z0-9+/=]+$/.test(item.b64_json))throw fail('OpenRouter tidak mengembalikan data gambar raster.',502,'INVALID_IMAGE_RESULT');
 const bytes=Buffer.from(item.b64_json,'base64'),mime=bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'image/png':bytes[0]===255&&bytes[1]===216?'image/jpeg':bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP'?'image/webp':null;
 if(!mime||bytes.length>3100000)throw fail('Format atau ukuran hasil gambar tidak didukung pengiriman Fixprom.',502,'INVALID_IMAGE_RESULT');
 return {imageDataUrl:'data:'+mime+';base64,'+item.b64_json,b64:item.b64_json,usage:result.usage,model:info.id};
}
export async function submitOpenRouterVideo({key,model,prompt,imageUrl='',duration,aspectRatio,resolution,fetchImpl=globalThis.fetch}){
 if(!String(prompt||'').trim())throw fail('Prompt video wajib diisi.');
 const info=await getModel(key,imageUrl?'image-to-video':'text-to-video',model,fetchImpl),seconds=Number(duration);
 if(!Number.isInteger(seconds)||seconds<=0||!Array.isArray(info.durations)||!info.durations.includes(seconds))throw fail('Pilih durasi yang didukung model.',400,'INVALID_VIDEO_DURATION');
 if(!Array.isArray(info.ratios)||!info.ratios.includes(aspectRatio))throw fail('Pilih rasio yang didukung model.',400,'INVALID_ASPECT_RATIO');
 if(!Array.isArray(info.resolutions)||!info.resolutions.includes(resolution))throw fail('Pilih resolusi yang didukung model.',400,'INVALID_RESOLUTION');
 const body={model:info.id,prompt:String(prompt),duration:seconds,aspect_ratio:aspectRatio,resolution,...(imageUrl?{frame_images:[{...imageRef(imageUrl),frame_type:'first_frame'}]}:{})};
 const result=await request(key,'/videos',{method:'POST',body,fetchImpl});
 if(!result.id||!result.polling_url)throw fail('ID tugas tidak dikembalikan; periksa dashboard OpenRouter sebelum mengulang.',502,'VIDEO_JOB_UNKNOWN');
 const pollingUrl=apiUrl(result.polling_url);
 if(!new URL(pollingUrl).pathname.startsWith('/api/v1/videos/'))throw fail('Polling URL tidak valid.',502);
 return {id:String(result.id),pollingUrl,status:'submitted'};
}
export async function pollOpenRouterVideo(key,pollingUrl,fetchImpl=globalThis.fetch){
 const result=await request(key,pollingUrl,{fetchImpl});
 if(['failed','cancelled','expired'].includes(result.status))return{status:'failed',error:'Tugas OpenRouter '+result.status+'. Periksa Activity OpenRouter sebelum mengulang.'};
 if(result.status!=='completed')return{status:'processing'};
 const outputUrl=(result.urls||[]).find(v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}});
 return outputUrl?{status:'succeeded',outputUrl}:{status:'failed',error:'Provider tidak memberikan link sementara. Unduh hasil melalui dashboard OpenRouter.'};
}
export function signOpenRouterJob(job,userId,secret,now=Date.now()){
 const body=Buffer.from(JSON.stringify({id:job.id,url:job.pollingUrl,uid:userId,exp:now+86400000})).toString('base64url');
 return body+'.'+crypto.createHmac('sha256',secret).update(body).digest('base64url');
}
export function verifyOpenRouterJob(token,userId,secret,now=Date.now()){
 const [body,sig,...rest]=String(token||'').split('.');
 if(!body||!sig||rest.length||body.length>4096)throw fail('ID tugas tidak valid.');
 const expected=crypto.createHmac('sha256',secret).update(body).digest(),provided=Buffer.from(sig,'base64url');
 if(provided.length!==expected.length||!crypto.timingSafeEqual(provided,expected))throw fail('ID tugas tidak valid.');
 const p=JSON.parse(Buffer.from(body,'base64url').toString());
 if(p.uid!==userId||p.exp<=now)throw fail('Tugas tidak tersedia untuk akun ini.',403);
 return apiUrl(p.url);
}
function asMessages(input){
 if(!Array.isArray(input))throw fail('Format pesan tidak didukung.');
 return input.map(m=>({role:m.role==='developer'?'system':m.role,content:typeof m.content==='string'?m.content:(m.content||[]).map(p=>p.type==='input_text'?{type:'text',text:p.text}:p.type==='input_image'?{type:'image_url',image_url:{url:p.image_url}}:p)}));
}
// Reuse existing scene/vision prompts and normalize real provider output. Never forward a key to original host.
export function makeOpenRouterFetch({key,textModel,imageModel,fetchImpl=globalThis.fetch}){
 return async(url,init={})=>{
 const headers=new Headers(init.headers);
 if(!headers.has('authorization')&&!headers.has('x-api-key')&&(!init.method||init.method==='GET'))return fetchImpl(url,init);
 try{
 const u=new URL(String(url));
 if(u.origin!=='https://api.openai.com'||!['/v1/chat/completions','/v1/responses'].includes(u.pathname))throw fail('Endpoint ini belum kompatibel dengan OpenRouter; tidak ada fallback.');
 const body=JSON.parse(String(init.body||'{}')),responses=u.pathname.endsWith('/responses');
 if(responses&&body.tools?.some(t=>t.type==='image_generation')){
 const tool=body.tools.find(t=>t.type==='image_generation'),parts=body.input.flatMap(m=>Array.isArray(m.content)?m.content:[]);
 const result=await generateOpenRouterImage({key,model:imageModel,prompt:parts.filter(p=>p.type==='input_text').map(p=>p.text).join('\n'),refs:parts.filter(p=>p.type==='input_image').map(p=>p.image_url),size:tool.size,quality:tool.quality,signal:init.signal,fetchImpl});
 return Response.json({model:result.model,usage:result.usage,output:[{type:'image_generation_call',result:result.b64}]});
 }
 const messages=asMessages(responses?body.input:body.messages),info=await getModel(key,'text',textModel,fetchImpl);
 const payload={model:info.id,messages,response_format:{type:'json_object'},provider:{require_parameters:true,allow_fallbacks:false}};
 const max=body.max_tokens||body.max_completion_tokens||body.max_output_tokens;
 if(Number.isInteger(max)&&max>0)payload.max_tokens=max;
 if(Number.isFinite(body.temperature)&&info.raw.supported_parameters.includes('temperature'))payload.temperature=body.temperature;
 const result=await request(key,'/chat/completions',{method:'POST',body:payload,signal:init.signal,fetchImpl});
 if(result.choices?.[0]?.finish_reason==='content_filter'||!result.choices?.[0]?.message?.content)throw fail('OpenRouter tidak mengembalikan respons teks yang dapat digunakan.',502);
 if(!responses)return Response.json(result);
 return Response.json({model:result.model,usage:{input_tokens:result.usage?.prompt_tokens||0,output_tokens:result.usage?.completion_tokens||0,total_tokens:result.usage?.total_tokens||0},output:[{type:'message',content:[{type:'output_text',text:result.choices[0].message.content}]}]});
 }catch(error){return Response.json({error:{message:error?.code?error.message:'Permintaan OpenRouter gagal. Periksa transaksi sebelum mengulang.',code:error?.code||'OPENROUTER_NETWORK_ERROR'}},{status:Number(error?.status)||502});}
 };
}
