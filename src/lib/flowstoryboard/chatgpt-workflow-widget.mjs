/**
 * Universal clickable workflow widget for FlowStoryboard Pro.
 * 100% click-first UX: presets & pill buttons for every parameter; manual text inputs are optional toggles.
 * Product media upload continues in the dedicated product-ad widget.
 */
import { buildMcpAppBridgeSnippet } from './mcp-app-bridge.mjs';

export const FLOWSTORYBOARD_WIDGET_URI = 'ui://widget/flowstoryboard-workflow.html';
export const FLOWSTORYBOARD_WIDGET_MIME = 'text/html;profile=mcp-app';

export function getFlowStoryboardToolMeta(
  invoking = 'Menyiapkan pilihan FlowStoryboard Pro...',
  invoked = 'Pilihan FlowStoryboard Pro siap',
) {
  return {
    ui: { resourceUri: FLOWSTORYBOARD_WIDGET_URI },
    'openai/outputTemplate': FLOWSTORYBOARD_WIDGET_URI,
    'openai/widgetAccessible': true,
    'openai/toolInvocation/invoking': invoking,
    'openai/toolInvocation/invoked': invoked,
  };
}

export function buildFlowStoryboardWidgetHtml() {
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>FlowStoryboard Pro — Studio Interaktif</title>
<style>
:root{color-scheme:dark;--bg:#171717;--panel:#212121;--panel2:#2b2b2b;--line:#383838;--text:#f4f4f5;--muted:#a1a1aa;--accent:#10a37f;--amber:#f59e0b}
*{box-sizing:border-box}
body{margin:0;padding:16px;background:var(--bg);color:var(--text);font:13px/1.5 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
main{max-width:740px;margin:auto;background:var(--panel);border:1px solid var(--line);border-radius:20px;overflow:hidden}
header{padding:16px 20px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:12px}
h1{font-size:16px;margin:0 0 2px}
header p{margin:0;color:var(--muted);font-size:12px}
.content{padding:18px 20px;display:grid;gap:20px}
.section{display:grid;gap:10px}
.sec-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.section h2{font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:#d4d4d8;margin:0}
.choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.choice{border:1px solid var(--line);background:var(--panel2);color:var(--text);border-radius:13px;padding:11px 12px;text-align:left;cursor:pointer;min-height:56px;transition:all .15s}
.choice:hover{border-color:#52525b}
.choice[aria-pressed=true]{border-color:var(--amber);background:#332615;box-shadow:inset 0 0 0 1px var(--amber)}
.choice strong{display:block;font-size:13px}
.choice small{display:block;color:var(--muted);margin-top:2px;font-size:11.5px}
.pills{display:flex;flex-wrap:wrap;gap:7px}
.pill-btn{border:1px solid var(--line);background:var(--panel2);color:#e4e4e7;border-radius:999px;padding:7px 12px;font-size:12px;font-weight:500;cursor:pointer;transition:all .15s}
.pill-btn:hover{border-color:#52525b}
.pill-btn[aria-pressed=true]{border-color:var(--accent);background:rgba(16,163,127,.18);color:#6ee7b7;font-weight:600}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
label{display:grid;gap:6px;color:#d4d4d8;font-size:12px;font-weight:500}
input,select,textarea{width:100%;border:1px solid var(--line);border-radius:11px;background:#151515;color:var(--text);padding:9px 11px;font:inherit}
textarea{min-height:72px;resize:vertical}
.toggle-link{background:none;border:0;color:var(--amber);font-size:11.5px;cursor:pointer;padding:0;text-align:left;text-decoration:underline}
.hint{color:var(--muted);font-size:11.5px}
footer{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 20px;border-top:1px solid var(--line);background:#1b1b1e}
button.primary{background:var(--amber);color:#171717;border:0;border-radius:11px;padding:10px 18px;font-weight:700;cursor:pointer}
button.secondary{background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:11px;padding:9px 13px;cursor:pointer}
.hidden{display:none!important}
.pill-note{font-size:11px;color:var(--muted)}
@media(max-width:560px){.grid,.choices{grid-template-columns:1fr}footer{align-items:stretch;flex-direction:column}footer button{width:100%}}
</style></head>
<body><main>
<header>
  <div>
    <h1>⚡ FlowStoryboard Pro Studio</h1>
    <p>Cukup klik pilihan — tanpa perlu mengetik manual.</p>
  </div>
  <button class="secondary" id="reset" type="button">Reset</button>
</header>

<div class="content">
  <!-- 1. MENU UTAMA -->
  <section class="section" id="menu-section">
    <h2>1. Pilih Jenis Proyek</h2>
    <div class="choices" id="menu-choices">
      <button type="button" class="choice" data-menu="ad_model"><strong>Product Ad WITH Model</strong><small>Upload foto produk + foto/AI model (OUTFIT_3QV)</small></button>
      <button type="button" class="choice" data-menu="ad_no_model"><strong>Product Ad WITHOUT Model</strong><small>Iklan fokus pada produk &amp; visual kemasan</small></button>
      <button type="button" class="choice" data-menu="cinematic"><strong>Cinematic Storyboard</strong><small>Film pendek, drama, animasi &amp; 31 kategori viral</small></button>
    </div>
  </section>

  <!-- IDE VIEW (saat generate_viral_ideas dipanggil) -->
  <section class="section hidden" id="ideas-section">
    <h2>Pilih Ide Viral yang Ingin Dijadikan Storyboard</h2>
    <div class="choices" id="idea-choices"></div>
  </section>

  <!-- 2. KATEGORI & TOPIK KLIK (untuk Cinematic) -->
  <section class="section hidden" id="cinematic-section">
    <h2>2. Kategori Konten &amp; Topik (Cukup Klik)</h2>
    <label>Kategori Konten (31 Pilihan)<select id="category"></select></label>

    <div>
      <div class="sec-head" style="margin-bottom:6px">
        <span style="font-size:12px;font-weight:500;color:#d4d4d8">Pilih Arah Topik / Ide</span>
        <button type="button" class="toggle-link" id="toggle-manual-premise">+ Tulis topik manual (opsional)</button>
      </div>
      <div class="pills" id="topic-pills"></div>
      <div id="manual-premise-wrap" class="hidden" style="margin-top:8px">
        <textarea id="premise" placeholder="Opsional: tulis ide cerita sendiri..."></textarea>
      </div>
    </div>

    <div class="grid">
      <div>
        <span style="display:block;font-size:12px;font-weight:500;color:#d4d4d8;margin-bottom:6px">Jumlah Ide AI</span>
        <div class="pills" id="count-pills">
          <button type="button" class="pill-btn" data-count="1" aria-pressed="false">1 Ide</button>
          <button type="button" class="pill-btn" data-count="3" aria-pressed="true">3 Ide</button>
          <button type="button" class="pill-btn" data-count="5" aria-pressed="false">5 Ide</button>
        </div>
      </div>
      <div>
        <span style="display:block;font-size:12px;font-weight:500;color:#d4d4d8;margin-bottom:6px">Bahasa Ide</span>
        <div class="pills" id="lang-pills">
          <button type="button" class="pill-btn" data-lang="ID" aria-pressed="true">Indonesia</button>
          <button type="button" class="pill-btn" data-lang="EN" aria-pressed="false">English</button>
        </div>
      </div>
    </div>
  </section>

  <!-- 3. PENGATURAN PRODUKSI (100% KLIK) -->
  <section class="section hidden" id="settings-section">
    <h2>3. Pengaturan Produksi (Semua Klik)</h2>
    <label>Gaya Visual (01–22)<select id="style"></select></label>

    <div class="grid">
      <div>
        <span style="display:block;font-size:12px;font-weight:500;color:#d4d4d8;margin-bottom:6px">Durasi Video</span>
        <div class="pills" id="dur-pills">
          <button type="button" class="pill-btn" data-dur="10s" aria-pressed="false">10s</button>
          <button type="button" class="pill-btn" data-dur="15s" aria-pressed="true">15s</button>
          <button type="button" class="pill-btn" data-dur="30s" aria-pressed="false">30s</button>
          <button type="button" class="pill-btn" data-dur="60s" aria-pressed="false">60s</button>
        </div>
      </div>
      <div>
        <span style="display:block;font-size:12px;font-weight:500;color:#d4d4d8;margin-bottom:6px">Aspect Ratio</span>
        <div class="pills" id="ratio-pills">
          <button type="button" class="pill-btn" data-ratio="9:16" aria-pressed="true">9:16</button>
          <button type="button" class="pill-btn" data-ratio="4:5" aria-pressed="false">4:5</button>
          <button type="button" class="pill-btn" data-ratio="16:9" aria-pressed="false">16:9</button>
          <button type="button" class="pill-btn" data-ratio="1:1" aria-pressed="false">1:1</button>
        </div>
      </div>
    </div>

    <div>
      <span style="display:block;font-size:12px;font-weight:500;color:#d4d4d8;margin-bottom:6px">Voiceover</span>
      <div class="pills" id="vo-pills">
        <button type="button" class="pill-btn" data-vo="ID" aria-pressed="true">ID (Bahasa Indonesia)</button>
        <button type="button" class="pill-btn" data-vo="EN" aria-pressed="false">EN (English)</button>
        <button type="button" class="pill-btn" data-vo="NONE" aria-pressed="false">NONE (Visual &amp; SFX saja)</button>
      </div>
    </div>

    <div>
      <div class="sec-head" style="margin-bottom:6px">
        <span style="font-size:12px;font-weight:500;color:#d4d4d8">CTA / Penutup</span>
        <button type="button" class="toggle-link" id="toggle-manual-cta">+ Tulis CTA manual (opsional)</button>
      </div>
      <div class="pills" id="cta-pills"></div>
      <div id="manual-cta-wrap" class="hidden" style="margin-top:8px">
        <input id="cta" type="text" placeholder="Opsional: tulis teks CTA sendiri..." />
      </div>
    </div>

    <div>
      <div class="sec-head" style="margin-bottom:6px">
        <span style="font-size:12px;font-weight:500;color:#d4d4d8">Audiens &amp; Mood (Pilih Klik)</span>
        <button type="button" class="toggle-link" id="toggle-manual-notes">+ Catatan manual (opsional)</button>
      </div>
      <div class="pills" id="mood-pills"></div>
      <div id="manual-notes-wrap" class="hidden" style="margin-top:8px">
        <textarea id="notes" placeholder="Opsional: detail tambahan..."></textarea>
      </div>
    </div>
  </section>

  <div class="hint" id="status">Klik salah satu jenis proyek di atas untuk memulai.</div>
</div>

<footer>
  <span class="pill-note">Bebas ketik • Semua parameter tersedia dalam klik</span>
  <button class="primary" id="submit" type="button">Terapkan Pilihan</button>
</footer>
</main>

<script>
(function(){
 ${buildMcpAppBridgeSnippet()}
 var $=function(id){return document.getElementById(id);};
 var TOPIC_PRESETS=[
  {id:'auto_ai',label:'Generate Ide AI Otomatis',premise:''},
  {id:'daily_twist',label:'Konflik Sehari-hari & Plot Twist',premise:'Situasi harian yang relatable dengan twist tak terduga di akhir.'},
  {id:'hidden_facts',label:'Fakta Unik & Misteri Nyata',premise:'Mengungkap fakta mengejutkan di balik hal yang sering ditemui setiap hari.'},
  {id:'emotional_story',label:'Drama Emosional Menyentuh',premise:'Kisah perjuangan singkat yang membangun empati lalu berakhir mengharukan.'},
  {id:'fast_howto',label:'Tips Praktis 60 Detik',premise:'Langkah cepat dan visual yang mudah langsung dipraktikkan.'},
  {id:'pov_experience',label:'POV Pengalaman Langsung',premise:'Sudut pandang orang pertama yang imersif dari detik awal.'}
 ];
 var CTA_PRESETS=['Ikuti untuk info selanjutnya','Simpan & Bagikan Video Ini','Cek Link di Bio','Komentar Pendapatmu','Tanpa CTA / Loop Alami'];
 var MOOD_PRESETS=['Gen Z & Milenial Indonesia','Santai & Relatable','Dramatis Sinematik','Cepat & Enerjik','Edukasi Ringan'];
 var DEFAULT_STYLES=[
  {id:'01_cinematic_realistic',name:'01 — Ultra Photorealistic Cinematic'},
  {id:'02_anime_ghibli',name:'02 — Studio Ghibli Anime'},
  {id:'03_3d_animation',name:'03 — 3D Cartoon Animation'},
  {id:'04_2d_cartoon',name:'04 — 2D Cartoon'},
  {id:'05_modern_anime',name:'05 — Modern Anime'},
  {id:'06_claymation',name:'06 — Stop-Motion / Claymation'},
  {id:'07_3d_product_commercial',name:'07 — Glossy 3D Commercial'},
  {id:'08_vintage_35mm',name:'08 — Vintage 35mm'},
  {id:'09_neon_music_video',name:'09 — Neon Music Video'},
  {id:'10_documentary_realism',name:'10 — Documentary Realism'},
  {id:'11_stickman',name:'11 — Stickman Minimalist'},
  {id:'12_stylized_pixar',name:'12 — Stylized 3D Character'},
  {id:'13_surreal_fantasy',name:'13 — Surreal / Fantasy'},
  {id:'14_minimalist_faceless',name:'14 — Minimalist Faceless'},
  {id:'15_ugc_handheld',name:'15 — UGC Smartphone'},
  {id:'16_spiderverse_halftone',name:'16 — Spider-Verse Comic'},
  {id:'17_y2k_minidv',name:'17 — Y2K / MiniDV'},
  {id:'18_dark_editorial_3d',name:'18 — Dark Editorial 3D'},
  {id:'19_isometric_diorama',name:'19 — Isometric Diorama'},
  {id:'20_paper_felt_craft',name:'20 — Paper / Felt Craft'},
  {id:'21_motion_explainer',name:'21 — Motion Graphic'},
  {id:'22_dark_noir_mystery',name:'22 — Dark Noir Mystery'}
 ];

 var state={
  menu:'',categories:[],styles:[],ideas:[],selectedIdea:null,view:'main',
  topicId:'auto_ai',ideaCount:3,outputLanguage:'ID',duration:'15s',ratio:'9:16',
  voice:'ID',cta:'Ikuti untuk info selanjutnya',moods:['Gen Z & Milenial Indonesia']
 };

 function renderPresetPills(){
  var tp=$('topic-pills');tp.innerHTML='';
  TOPIC_PRESETS.forEach(function(p){
   var b=document.createElement('button');b.type='button';b.className='pill-btn';
   b.textContent=p.label;b.setAttribute('aria-pressed',String(state.topicId===p.id));
   b.addEventListener('click',function(){
    state.topicId=p.id;
    if(p.premise && $('manual-premise-wrap').classList.contains('hidden')) $('premise').value=p.premise;
    else if(p.id==='auto_ai') $('premise').value='';
    renderPresetPills();
   });
   tp.appendChild(b);
  });

  var cp=$('cta-pills');cp.innerHTML='';
  CTA_PRESETS.forEach(function(c){
   var b=document.createElement('button');b.type='button';b.className='pill-btn';
   b.textContent=c;b.setAttribute('aria-pressed',String(state.cta===c));
   b.addEventListener('click',function(){state.cta=c;$('cta').value='';renderPresetPills();});
   cp.appendChild(b);
  });

  var mp=$('mood-pills');mp.innerHTML='';
  MOOD_PRESETS.forEach(function(m){
   var active=state.moods.indexOf(m)!==-1;
   var b=document.createElement('button');b.type='button';b.className='pill-btn';
   b.textContent=m;b.setAttribute('aria-pressed',String(active));
   b.addEventListener('click',function(){
    var idx=state.moods.indexOf(m);
    if(idx===-1) state.moods.push(m); else state.moods.splice(idx,1);
    renderPresetPills();
   });
   mp.appendChild(b);
  });
 }

 function bindSingleGroup(containerId,attr,key){
  $(containerId).querySelectorAll('button').forEach(function(b){
   b.addEventListener('click',function(){
    state[key]=attr==='count'?Number(b.dataset[attr]):b.dataset[attr];
    $(containerId).querySelectorAll('button').forEach(function(x){
     x.setAttribute('aria-pressed',String(x===b));
    });
   });
  });
 }

 bindSingleGroup('count-pills','count','ideaCount');
 bindSingleGroup('lang-pills','lang','outputLanguage');
 bindSingleGroup('dur-pills','dur','duration');
 bindSingleGroup('ratio-pills','ratio','ratio');
 bindSingleGroup('vo-pills','vo','voice');

 $('toggle-manual-premise').addEventListener('click',function(){
  $('manual-premise-wrap').classList.toggle('hidden');
 });
 $('toggle-manual-cta').addEventListener('click',function(){
  $('manual-cta-wrap').classList.toggle('hidden');
 });
 $('toggle-manual-notes').addEventListener('click',function(){
  $('manual-notes-wrap').classList.toggle('hidden');
 });

 var bridge=null;
 function hydrate(payload){
  var data=payload||(bridge?bridge.getData():{toolOutput:{}});
  var out=(data&&data.toolOutput)||{};
  state.categories=Array.isArray(out.categories)?out.categories:state.categories;
  state.styles=Array.isArray(out.styles)&&out.styles.length?out.styles:(state.styles.length?state.styles:DEFAULT_STYLES);
  state.ideas=Array.isArray(out.ideas)?out.ideas:state.ideas;
  state.view=out.view||state.view||'main';

  if(state.view==='ideas' && state.ideas.length){
   $('ideas-section').classList.remove('hidden');
   $('menu-section').classList.add('hidden');
   $('cinematic-section').classList.add('hidden');
   $('settings-section').classList.add('hidden');
   var wrap=$('idea-choices');wrap.innerHTML='';
   state.ideas.forEach(function(idea,i){
    var b=document.createElement('button');b.className='choice';b.type='button';
    b.innerHTML='<strong></strong><small></small>';
    b.querySelector('strong').textContent=idea.title||('Ide '+(i+1));
    b.querySelector('small').textContent=idea.hook||idea.premise||'';
    b.addEventListener('click',function(){
     state.selectedIdea=idea;
     wrap.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});
    });
    wrap.appendChild(b);
   });
   $('status').textContent='Klik salah satu ide di atas, lalu tekan Terapkan Pilihan.';
  }

  var cat=$('category');
  var prevCat=cat.value;
  cat.innerHTML='';
  var cats=state.categories.length?state.categories:[{id:'relatable-animated',name:'Relatable Animated',desc:'Cerita harian relatable'}];
  cats.forEach(function(c){
   var o=document.createElement('option');o.value=c.id;
   o.textContent=c.name+(c.group?' — '+c.group:'');
   cat.appendChild(o);
  });
  if(prevCat && cats.some(function(c){return c.id===prevCat;})) cat.value=prevCat;

  var st=$('style');
  var prevSt=st.value;
  st.innerHTML='';
  state.styles.forEach(function(s){
   var o=document.createElement('option');o.value=s.id;o.textContent=s.name;st.appendChild(o);
  });
  if(prevSt && state.styles.some(function(s){return s.id===prevSt;})) st.value=prevSt;
  if(bridge) bridge.notifySize();
 }

 function choose(menu){
  state.menu=menu;
  document.querySelectorAll('[data-menu]').forEach(function(b){
   b.setAttribute('aria-pressed',String(b.dataset.menu===menu));
  });
  var cin=menu==='cinematic';
  $('cinematic-section').classList.toggle('hidden',!cin);
  $('settings-section').classList.toggle('hidden',!cin);
  $('status').textContent=cin
   ? 'Semua parameter sudah berbentuk pilihan klik. Atur lalu tekan Terapkan Pilihan.'
   : 'Tekan Terapkan Pilihan untuk membuka widget upload foto produk, model & rasio video.';
  if(bridge) bridge.notifySize();
 }
 document.querySelectorAll('[data-menu]').forEach(function(b){
  b.addEventListener('click',function(){choose(b.dataset.menu);});
 });

 $('reset').addEventListener('click',function(){
  state.menu='';state.selectedIdea=null;state.topicId='auto_ai';
  document.querySelectorAll('[data-menu]').forEach(function(b){b.setAttribute('aria-pressed','false');});
  $('cinematic-section').classList.add('hidden');
  $('settings-section').classList.add('hidden');
  $('ideas-section').classList.add('hidden');
  $('premise').value='';$('notes').value='';$('cta').value='';
  renderPresetPills();
  $('status').textContent='Klik salah satu jenis proyek di atas untuk memulai.';
  if(bridge) bridge.notifySize();
 });

 $('submit').addEventListener('click',async function(){
  if(state.view==='ideas'){
   if(!state.selectedIdea){$('status').textContent='Klik salah satu kartu ide terlebih dahulu.';return;}
   var p='Saya mengklik ide berikut: '+JSON.stringify(state.selectedIdea)+'. Langsung panggil flowstoryboard_pro dengan ide ini dan parameter produksi yang sudah dipilih. Jangan tanya ketik manual.';
   try{
    await bridge.sendPrompt(p);
    $('status').textContent='Ide dikirim ke ChatGPT.';
   }catch(err){
    $('status').textContent=(err&&err.message)||'Host chat tidak mendukung pengiriman otomatis widget.';
   }
   return;
  }
  if(!state.menu){$('status').textContent='Klik salah satu jenis proyek di atas terlebih dahulu.';return;}
  var prompt='';
  if(state.menu==='ad_model'){
   prompt='Saya memilih Product Advertisement WITH Model. Panggil start_product_ad dengan argumen modelMode="custom" untuk membuka widget upload foto produk, model & pilihan rasio.';
  } else if(state.menu==='ad_no_model'){
   prompt='Saya memilih Product Advertisement WITHOUT Model. Panggil start_product_ad dengan argumen modelMode="none" untuk membuka widget upload foto produk & rasio.';
  } else {
   var preset=TOPIC_PRESETS.find(function(x){return x.id===state.topicId;});
   var finalPremise=$('premise').value.trim()||(preset?preset.premise:'');
   var finalCta=$('cta').value.trim()||state.cta;
   var finalNotes=[].concat(state.moods).concat($('notes').value.trim()?[$('notes').value.trim()]:[]).join('; ');
   var data={
    projectType:'cinematic',
    categoryId:$('category').value,
    categoryName:$('category').selectedOptions[0]?$('category').selectedOptions[0].textContent:'',
    premise:finalPremise,
    ideaCount:state.ideaCount,
    outputLanguage:state.outputLanguage,
    visualStyleId:$('style').value,
    duration:state.duration,
    aspectRatio:state.ratio,
    voiceoverLanguage:state.voice,
    ctaText:finalCta,
    notes:finalNotes
   };
   prompt='Saya memilih Cinematic Storyboard dari widget klik: '+JSON.stringify(data)+'. '+(!finalPremise?'Panggil generate_viral_ideas sebanyak ideaCount untuk kategori ini agar ide tampil sebagai kartu klik. ':'Langsung panggil flowstoryboard_pro dengan seluruh parameter di atas. ')+'Jangan minta saya mengetik apa pun.';
  }
  try{
   await bridge.sendPrompt(prompt);
   $('status').textContent='Pilihan dikirim ke ChatGPT.';
  }catch(err){
   $('status').textContent=(err&&err.message)||'Host chat tidak mendukung pengiriman otomatis widget.';
  }
 });

 renderPresetPills();
 bridge=initFixpromMcpBridge('Fixprom FlowStoryboard Pro Studio',hydrate);
 hydrate(bridge.getData());
})();
</script></body></html>`;
}
