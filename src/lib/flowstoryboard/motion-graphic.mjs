import { sha256hex } from './crypto.mjs';
import { nativeChoiceGuide } from './mcp-choice-policy.mjs';
import { MOTION_TEMPLATE } from './motion-graphic-template.mjs';

export const MOTION_CATEGORY = { id: '3d-motion-graphic', name: '3D Motion Graphic', groupId: 'visual_ai',
  description: 'Video penjelasan 3D lokal dengan narasi Indonesia dan HTML mandiri.' };
export const MOTION_ENVIRONMENTS = ['sawah','kampung','pasar','warung','pelabuhan','kota','studio'];
export const MOTION_OBJECTS = ['rumah','warung','sekolah','petani','warga','pohon','padi','gerobak','becak','perahu','jembatan','air','grafik','panah','roda_gigi','boks'];
export const MOTION_OUTFITS = ['batik','kebaya','caping','kasual'];
export const MOTION_CAMERAS = ['wide','medium','close','pan'];
export const MOTION_MOVES = ['none','slide','float','rotate','pulse'];
const skins = ['sawo','hangat','gelap'];
const opt = (id,label=id) => ({id:String(id),label});
const clean = (v,n=6000) => typeof v==='string' ? v.trim().slice(0,n) : '';
const pick = (v,allowed,def) => allowed.includes(v) ? v : def;
const question = (id,label,options,extra={}) => ({id,label,options,...extra});
function result(data, message) {
  return {content:[{type:'text',text:message+'\n\n'+JSON.stringify(data)}],structuredContent:data};
}
function next(answers, extra={}) {
  return {tool:'start_flowstoryboard',arguments:{categoryId:MOTION_CATEGORY.id,answers,...extra}};
}
export function motionIntake(args={}) {
  const raw={...args,...(args.answers||{})};
  const answers={
    source:pick(raw.source,['ideas','own'],'ideas'),
    topic:clean(raw.topic,400),
    duration:pick(String(raw.duration||'30s'),['20s','30s','45s','60s'],'30s'),
    environment:pick(raw.environment,['auto',...MOTION_ENVIRONMENTS],'auto'),
    castMode:pick(raw.castMode,['local','none'],'local'),
    captions:pick(raw.captions,['on','off'],'on'),
    selectedIdea:clean(raw.selectedIdea,1200),
    ideaNumber:clean(raw.ideaNumber,2),
  };
  const questions=[
    question('source','Mulai dari mana?',[opt('ideas','10 ide konten'),opt('own','Tema sendiri')]),
    question('topic','Tema atau brief',[],{text:true,requiredWhen:['source','own']}),
    question('duration','Durasi',[20,30,45,60].map(n=>opt(n+'s',n+' detik'))),
    question('environment','Latar Indonesia',[opt('auto','Sesuaikan tema'),...MOTION_ENVIRONMENTS.map(x=>opt(x))]),
    question('castMode','Karakter',[opt('local','Karakter 3D sesuai konteks'),opt('none','Tanpa karakter')]),
    question('captions','Teks layar',[opt('on','Tampilkan'),opt('off','Tanpa teks layar')]),
  ];
  if(args.configure || (!args.answers && !raw.topic) || (answers.source==='own' && !answers.topic)) {
    return result({view:'chat_form',stage:'form',categoryId:MOTION_CATEGORY.id,form:true,questions,answers,
      instructions:nativeChoiceGuide},'Pilih pengaturan 3D Motion Graphic. '+nativeChoiceGuide);
  }
  if(answers.source==='ideas' && (!answers.selectedIdea || !/^(10|[1-9])$/.test(answers.ideaNumber))) {
    const resume=next(answers);
    const instructions='Tulis tepat 10 ide 3D Motion Graphic dalam bahasa Indonesia. Tiap ide: judul, hook visual, pesan, latar yang sesuai, dan premis singkat. '+
      'Hindari klaim tanpa sumber dan stereotip. Setelah pilihan, panggil start_flowstoryboard dengan answers yang sama serta ideaNumber dan selectedIdea lengkap. '+nativeChoiceGuide;
    return {content:[{type:'text',text:instructions+'\n'+JSON.stringify({answers,resume})}],
      structuredContent:{view:'host_generation',task:'ideas',execution:'chat_host',instructions,answers,resume}};
  }
  const review=sha256hex(JSON.stringify(answers)).slice(0,24);
  if(args.confirmReview!==review) {
    const choices=[
      {id:'approve',label:'SETUJUI PRODUKSI',next:next(answers,{confirmReview:review})},
      {id:'edit',label:'Ubah pengaturan',next:next(answers,{configure:true})},
      {id:'ideas',label:'Ganti ide',next:next({...answers,source:'ideas',selectedIdea:'',ideaNumber:''})},
    ];
    return result({view:'chat_review',stage:'review',categoryId:MOTION_CATEGORY.id,answers,review,choices},
      'Tinjau ringkasan sebelum produksi. Hanya setujui setelah pengguna memilih SETUJUI PRODUKSI. '+nativeChoiceGuide);
  }
  const instructions='Susun rencana 3D Motion Graphic orisinal berdasarkan brief yang disetujui. '+
    'Gunakan voiceover Bahasa Indonesia alami, sekitar 2 kata per detik, tiap adegan punya aksi visual yang menjelaskan narasi. '+
    'Buka dengan visual pemancing perhatian, lanjutkan sebab-akibat atau masalah dan solusi bila relevan, lalu perlihatkan hasil. '+
    'Variasikan sudut dan skala kamera, jangan ulang komposisi yang sama. Pertahankan identitas karakter dan ikuti pilihan castMode serta captions. '+
    'Pilih objek dari katalog compiler, jaga identitas karakter dan konteks sosial budaya tanpa stereotip. '+
    'Jangan mengarang fakta; bedakan ilustrasi dari fakta, sertakan sumber jika memakai klaim faktual. '+
    'Susun 2–12 adegan, durasi detik bulat per adegan total harus tepat sesuai pilihan. '+
    'Panggil build_3d_motion_graphic_html dengan spec yang lengkap. Berikan naskah VO dan file HTML dari hasil tool kepada pengguna. '+
    'Jangan panggil API AI admin atau merender di server. Jika host tidak bisa menyimpan file, tampilkan kode HTML lengkap agar disalin ke .html. '+
    'Audio tidak dibuat otomatis: user dapat memasukkan rekaman Indonesia di HTML.';
  return {content:[{type:'text',text:instructions+'\n'+JSON.stringify({answers})}],
    structuredContent:{view:'host_generation',task:'storyboard',execution:'chat_host',instructions,answers,
      compiler:'build_3d_motion_graphic_html',catalog:{environments:MOTION_ENVIRONMENTS,objects:MOTION_OBJECTS,
      outfits:MOTION_OUTFITS,cameras:MOTION_CAMERAS,motions:MOTION_MOVES}}};
}
const hex = v => typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v);
const validId = v => typeof v==='string' && /^[a-z][a-z0-9_]{0,31}$/.test(v);
const integer = (n,a,b) => Number.isInteger(n) && n>=a && n<=b;
export function validateMotionSpec(raw) {
  const errors=[],warnings=[];
  if(!raw || typeof raw!=='object' || Array.isArray(raw)) return {ok:false,errors:['spec wajib berupa objek.']};
  if((Array.isArray(raw.cast)&&raw.cast.length>8)||(Array.isArray(raw.scenes)&&raw.scenes.length>12))
    return {ok:false,errors:['Maksimal 8 karakter dan 12 adegan.']};
  const title=clean(raw.title,100);
  if(!title) errors.push('Judul wajib diisi.');
  if(!integer(raw.duration,10,90)) errors.push('Durasi harus bilangan bulat 10–90 detik.');
  if(!Array.isArray(raw.cast)||raw.cast.length>8) errors.push('cast harus berupa array maksimal 8 karakter.');
  const cast=[],ids=new Set();
  for(const c of Array.isArray(raw.cast)?raw.cast:[]) {
    if(!c||!validId(c.id)||ids.has(c.id)||!MOTION_OUTFITS.includes(c.outfit)||!skins.includes(c.skin)) {
      errors.push('Karakter harus punya id unik, outfit dan skin yang didukung.');continue;
    }
    ids.add(c.id);cast.push({id:c.id,name:clean(c.name,80)||c.id,outfit:c.outfit,skin:c.skin});
  }
  if(!Array.isArray(raw.scenes)||raw.scenes.length<2||raw.scenes.length>12) errors.push('scenes harus berisi 2–12 adegan.');
  let total=0,objectCount=0;const scenes=[];
  for(const [i,s] of (Array.isArray(raw.scenes)?raw.scenes:[]).entries()) {
    if(!s||typeof s!=='object'){errors.push('Adegan '+(i+1)+' tidak valid.');continue}
    if(!integer(s.seconds,1,30)) errors.push('Durasi adegan '+(i+1)+' harus 1–30 detik.');
    else total+=s.seconds;
    if(!MOTION_ENVIRONMENTS.includes(s.environment)||!MOTION_CAMERAS.includes(s.camera)) errors.push('Latar/kamera adegan '+(i+1)+' tidak didukung.');
    const voiceover=clean(s.voiceover,400),caption=clean(s.caption,90);
    if(!voiceover)errors.push('VO adegan '+(i+1)+' wajib diisi.');
    if(voiceover && integer(s.seconds,1,30) && voiceover.split(/\s+/).length/s.seconds>2.7) warnings.push('VO adegan '+(i+1)+' mungkin terlalu cepat.');
    if(!Array.isArray(s.objects)||!s.objects.length||s.objects.length>10)errors.push('Adegan '+(i+1)+' perlu 1–10 objek.');
    const objects=[];
    for(const o of Array.isArray(s.objects)?s.objects:[]){
      objectCount++;
      if(!o||!MOTION_OBJECTS.includes(o.type)||!Number.isFinite(o.x)||Math.abs(o.x)>5||
        !Number.isFinite(o.z)||Math.abs(o.z)>5||!Number.isFinite(o.scale)||o.scale<.3||o.scale>2||
        (o.motion&&!MOTION_MOVES.includes(o.motion))||(o.color&&!hex(o.color))||
        (o.character&&!ids.has(o.character))) {errors.push('Objek tidak valid pada adegan '+(i+1)+'.');continue}
      objects.push({type:o.type,x:o.x,z:o.z,scale:o.scale,motion:o.motion||'none',
        ...(o.color&&{color:o.color}),...(o.character&&{character:o.character})});
    }
    scenes.push({seconds:s.seconds,environment:s.environment,camera:s.camera,voiceover,caption,objects});
  }
  if(objectCount>60)errors.push('Maksimal 60 objek untuk menjaga beban browser.');
  if(total!==raw.duration)errors.push('Jumlah detik adegan harus sama dengan duration.');
  return {ok:!errors.length,errors,warnings,...(!errors.length&&{spec:{title,duration:raw.duration,
    captions:raw.captions!==false,cast,scenes}})};
}
export function compileMotionHtml(raw) {
  const check=validateMotionSpec(raw);
  if(!check.ok)return {isError:true,content:[{type:'text',text:check.errors.join('\n')}]};
  const encoded=JSON.stringify(check.spec).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  const html=MOTION_TEMPLATE.replace('__SCENE_DATA__',()=>encoded);
  return {content:[{type:'text',text:'HTML mandiri siap disimpan sebagai fixprom-3d-motion-graphic.html. '+
    'Berikan sebagai file jika aplikasi mendukung, atau tampilkan kode lengkap tanpa dipotong. '+
    'Buka di browser desktop, tambah audio VO Indonesia jika perlu, lalu ekspor. MP4 bergantung dukungan browser; alternatif WebM.\n'+
    'Peringatan: '+(check.warnings.join(' ')||'Tidak ada peringatan tempo.')+'\n\n'+html}],
    structuredContent:{view:'motion_graphic_html',fileName:'fixprom-3d-motion-graphic.html',warnings:check.warnings,
      duration:check.spec.duration,sceneCount:check.spec.scenes.length}};
}
