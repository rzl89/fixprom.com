/**
 * Universal interactive Studio widget for FlowStoryboard Pro (100% click-first, zero-typing).
 * Integrates Main Menu, Product Ad Studio (dropzone + Vision + AI Model Gallery + Ratio Cards),
 * Cinematic Storyboard Studio (24 categories + topic presets + AI Idea Cards), and direct
 * `tools/call` 9-Panel Storyboard Result Viewer with silent ChatGPT `ui/update-model-context` sync.
 */
import { buildMcpAppBridgeSnippet, SHARED_RESULT_CSS } from './mcp-app-bridge.mjs';
import { getProductAdSharedAssets } from './chatgpt-product-widget.mjs';
import { AI_MODEL_GALLERY } from './product-ad-models.mjs';
import {
  COMMERCIAL_CATEGORY_IDS,
  NON_MODEL_CATEGORY_IDS,
  HOW_TO_PRESENTER_CATEGORY_IDS,
} from './category-media-rules.mjs';

export const FLOWSTORYBOARD_WIDGET_URI = 'ui://widget/flowstoryboard-workflow.html';
export const FLOWSTORYBOARD_WIDGET_MIME = 'text/html;profile=mcp-app';

export function getFlowStoryboardToolMeta(
  invoking = 'Menyiapkan studio pilihan FlowStoryboard Pro...',
  invoked = 'Studio interaktif FlowStoryboard Pro siap',
) {
  return {
    ui: { resourceUri: FLOWSTORYBOARD_WIDGET_URI, visibility: ['model', 'app'] },
    'openai/outputTemplate': FLOWSTORYBOARD_WIDGET_URI,
    'openai/widgetAccessible': true,
    'openai/toolInvocation/invoking': invoking,
    'openai/toolInvocation/invoked': invoked,
  };
}

export function buildFlowStoryboardWidgetHtml(initialCategories = [], styles = []) {
  const adAssets = getProductAdSharedAssets(styles, 'wf-', initialCategories);
  const initCatsJson = JSON.stringify(Array.isArray(initialCategories) ? initialCategories : []).replace(/<\//g, '<\\/');
  const commercialCatsJson = JSON.stringify([...COMMERCIAL_CATEGORY_IDS]).replace(/<\//g, '<\\/');
  const nonModelCatsJson = JSON.stringify([...NON_MODEL_CATEGORY_IDS]).replace(/<\//g, '<\\/');
  const howToCatsJson = JSON.stringify([...HOW_TO_PRESENTER_CATEGORY_IDS]).replace(/<\//g, '<\\/');
  const charGalleryJson = JSON.stringify(
    AI_MODEL_GALLERY.map((m) => ({
      id: m.id,
      label: m.label,
      gender: m.gender,
      genderLabel: m.genderLabel || (m.gender === 'Female' ? 'Wanita' : 'Pria'),
      hijab: Boolean(m.hijab),
      ageRange: m.ageRange,
      ethnicity: m.ethnicity,
      previewImage: `https://www.fixprom.com${m.previewImage}`,
      bestFor: m.bestFor.join(', '),
      appearanceAnchor: m.appearanceAnchor,
    })),
  ).replace(/<\//g, '<\\/');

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
.hint{color:var(--muted);font-size:12px}
footer{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 20px;border-top:1px solid var(--line);background:#1b1b1e;flex-wrap:wrap}
button.primary{background:var(--amber);color:#171717;border:0;border-radius:11px;padding:10px 18px;font-weight:700;cursor:pointer}
button.primary:disabled{opacity:.55;cursor:not-allowed}
button.secondary{background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:11px;padding:9px 13px;cursor:pointer}
.hidden{display:none!important}
.truncate{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill-note{font-size:11.5px;color:var(--muted)}
@media(max-width:560px){.grid,.choices{grid-template-columns:1fr}footer{align-items:stretch;flex-direction:column}footer button{width:100%}}
${adAssets.css}
${SHARED_RESULT_CSS}
</style></head>
<body><main id="flowstoryboard-studio">
<header>
  <div>
    <h1>⚡ FlowStoryboard Pro Studio</h1>
    <p>Semua proses berjalan langsung di widget &amp; tersinkron dengan ChatGPT.</p>
  </div>
  <button class="secondary" id="reset" type="button">Reset</button>
</header>

<div class="content" id="studio-body">
  <!-- 1. MENU UTAMA -->
  <section class="section" id="menu-section">
    <h2>1. Pilih Jenis Proyek</h2>
    <div class="choices" id="menu-choices">
      <button type="button" class="choice" data-menu="ad_model"><strong>Product Ad WITH Model</strong><small>Upload produk + model (OUTFIT_3QV • 22 Gaya Visual Presisi)</small></button>
      <button type="button" class="choice" data-menu="ad_no_model"><strong>Product Ad WITHOUT Model</strong><small>Upload foto produk &amp; visual kemasan (22 Gaya Visual Presisi)</small></button>
      <button type="button" class="choice" data-menu="cinematic"><strong>Cinematic Storyboard</strong><small>Film pendek, drama, animasi &amp; 24 kategori viral</small></button>
    </div>
  </section>

  <!-- 1B. PRODUCT AD STUDIO LANGSUNG DI DALAM WIDGET -->
  <section class="section hidden" id="product-ad-studio">
    ${adAssets.sectionsHtml}
  </section>

  <!-- IDE VIEW (hasil langsung dari generate_viral_ideas) -->
  <section class="section hidden" id="ideas-section">
    <div class="sec-head">
      <h2>Pilih Ide Viral yang Ingin Dijadikan Storyboard</h2>
      <button type="button" class="toggle-link" id="back-to-cinematic">← Kembali ke parameter</button>
    </div>
    <div class="choices" id="idea-choices"></div>
  </section>

  <!-- 2. KATEGORI & TOPIK KLIK (untuk Cinematic) -->
  <section class="section hidden" id="cinematic-section">
    <h2>2. Kategori Konten &amp; Topik (Cukup Klik)</h2>
    <label>Kategori Konten (24 Pilihan)<select id="category"></select></label>

    <!-- Upload Referensi Model / Karakter Non-Iklan (otomatis tampil untuk kategori berkarakter manusia) -->
    <div id="char-upload-section" class="hidden" style="padding:12px;border-radius:14px;border:1px solid var(--line);background:rgba(43,43,43,.45);display:grid;gap:10px">
      <div class="sec-head">
        <span id="char-upload-title" style="font-size:12px;font-weight:600;color:#e4e4e7">Referensi Model / Karakter Manusia (Opsional)</span>
        <span id="char-upload-badge" class="ad-badge-count">Tanpa Foto</span>
      </div>
      <div class="pills" id="char-mode-pills">
        <button type="button" class="pill-btn" data-char-mode="none" aria-pressed="true">Tanpa Foto (Dari Teks)</button>
        <button type="button" class="pill-btn" data-char-mode="custom" aria-pressed="false">Upload Foto Sendiri</button>
        <button type="button" class="pill-btn" data-char-mode="gallery" aria-pressed="false">AI Model Gallery</button>
      </div>
      <div id="char-dropzone-wrap" class="hidden">
        <div id="char-dropzone" role="button" tabindex="0" class="dropzone" style="padding:14px 12px">
          <input type="file" id="char-file-input" accept="image/*" class="hidden" />
          <p class="dz-title" style="font-size:12.5px">Klik atau seret foto model/karakter ke sini</p>
          <p class="dz-sub">Dianalisis AI Vision Fixprom untuk mengunci wajah &amp; kostum di 9 panel</p>
        </div>
        <div id="char-preview-wrap" class="hidden" style="margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:12px;background:#212121;border:1px solid #383838">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            <img id="char-preview-img" src="" alt="Preview karakter" style="width:48px;height:48px;object-fit:cover;border-radius:8px;flex-shrink:0" />
            <div style="min-width:0">
              <div id="char-preview-name" class="truncate" style="font-size:12px;font-weight:600;color:#f4f4f5"></div>
              <div id="char-preview-status" style="font-size:11px;color:#6ee7b7"></div>
            </div>
          </div>
          <button type="button" id="char-remove-btn" class="secondary" style="padding:6px 10px;font-size:11px">Hapus</button>
        </div>
      </div>
      <div id="char-gallery-wrap" class="hidden">
        <div id="char-gallery-cards" class="gallery-grid"></div>
      </div>
      <div id="char-prod-wrap" style="padding-top:8px;border-top:1px dashed rgba(255,255,255,0.1);display:grid;gap:8px">
        <div class="sec-head" style="margin:0">
          <span style="font-size:11.5px;font-weight:600;color:#6ee7b7">Opsional: Foto Produk / Objek Utama (IMAGE_B)</span>
          <button type="button" id="char-prod-pick-btn" class="toggle-link" style="font-size:11px">+ Upload Produk (Aktifkan OUTFIT 3QV)</button>
          <input type="file" id="char-prod-input" accept="image/*" class="hidden" />
        </div>
        <div id="char-prod-preview" class="hidden" style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border-radius:12px;background:#212121;border:1px solid #383838">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            <img id="char-prod-img" src="" alt="Preview produk" style="width:44px;height:44px;object-fit:cover;border-radius:8px;flex-shrink:0" />
            <div style="min-width:0">
              <div id="char-prod-name" class="truncate" style="font-size:12px;font-weight:600;color:#f4f4f5"></div>
              <div id="char-prod-status" style="font-size:11px;color:#6ee7b7"></div>
            </div>
          </div>
          <button type="button" id="char-prod-remove-btn" class="secondary" style="padding:6px 10px;font-size:11px">Hapus</button>
        </div>
      </div>
      <p id="char-upload-hint" class="hint" style="margin:0;font-size:11px">Jika hanya foto Model/Karakter: Character Lock. Jika sertakan foto Produk (IMAGE_B) + Model (IMAGE_A): otomatis mengaktifkan KODE BLOK 0 (OUTFIT 3 QUARTER VIEW Universal) &amp; KODE BLOK 1 Precision Lock.</p>
    </div>

    <div>
      <div class="sec-head" style="margin-bottom:6px">
        <span style="font-size:12px;font-weight:500;color:#d4d4d8">Pilih Arah Topik / Ide</span>
        <button type="button" class="toggle-link" id="toggle-manual-premise">+ Tulis topik manual (opsional)</button>
      </div>
      <div class="pills" id="topic-pills"></div>
      <div id="manual-premise-wrap" class="hidden" style="margin-top:8px">
        <textarea id="premise" placeholder="Opsional: tulis premis cerita sendiri..."></textarea>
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
        <span style="display:block;font-size:12px;font-weight:500;color:#d4d4d8;margin-bottom:6px">Bahasa Output</span>
        <div class="pills" id="lang-pills">
          <button type="button" class="pill-btn" data-lang="ID" aria-pressed="true">ID (Indonesia)</button>
          <button type="button" class="pill-btn" data-lang="EN" aria-pressed="false">EN (English)</button>
        </div>
      </div>
    </div>
  </section>

  <!-- 3. PENGATURAN PRODUKSI KLIK (untuk Cinematic) -->
  <section class="section hidden" id="settings-section">
    <h2>3. Pengaturan Produksi (Cukup Klik)</h2>
    <label>Gaya Visual (01–22)<select id="style"></select></label>

    <div class="grid">
      <div>
        <span style="display:block;font-size:12px;font-weight:500;color:#d4d4d8;margin-bottom:6px">Durasi</span>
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

  <!-- HASIL STORYBOARD LANGSUNG DI DALAM WIDGET -->
  <section class="section hidden" id="workflow-result-view"></section>

  <div class="hint" id="status">Klik salah satu jenis proyek di atas untuk memulai.</div>
</div>

<footer id="studio-footer">
  <span class="pill-note" id="footer-note">Bebas ketik • Semua parameter tersedia dalam klik</span>
  <button class="primary" id="submit" type="button">Terapkan Pilihan</button>
</footer>
</main>

<script>
(function(){
 ${buildMcpAppBridgeSnippet()}
 ${adAssets.initFnJs}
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
  {id:'21_motion_explainer',name:'21 — Isometric Diagram / Motion Graphic Explainer'},
  {id:'22_dark_noir_mystery',name:'22 — Dark Noir Mystery'}
 ];

 var state={
  menu:'',categories:${initCatsJson},styles:[],ideas:[],selectedIdea:null,view:'main',
  topicId:'auto_ai',ideaCount:3,outputLanguage:'ID',duration:'15s',ratio:'9:16',
  voice:'ID',cta:'Ikuti untuk info selanjutnya',moods:['Gen Z & Milenial Indonesia']
 };

 var bridge=null;
 var adCtrl=null;
 var COMMERCIAL_CATS=${commercialCatsJson};
 var NON_MODEL_CATS=${nonModelCatsJson};
 var HOWTO_CATS=${howToCatsJson};
 var CHAR_GALLERY_MODELS=${charGalleryJson};
 var charState={mode:'none',galleryId:CHAR_GALLERY_MODELS[0]?CHAR_GALLERY_MODELS[0].id:'f_01',item:null,prodItem:null};

 function renderCharGallery(){
  var wrap=$('char-gallery-cards');if(!wrap)return;
  wrap.innerHTML='';
  CHAR_GALLERY_MODELS.forEach(function(m){
   var b=document.createElement('button');b.type='button';
   b.className='gallery-card'+(charState.galleryId===m.id?' active':'');
   var genderText=m.genderLabel||(m.gender==='Female'?'Wanita':'Pria');
   var genderClass=m.gender==='Female'?'gender-badge gender-f':'gender-badge gender-m';
   var hijabBadge=m.hijab?'<span class="gender-badge hijab-badge">Berhijab</span>':'';
   var imgTag=m.previewImage?'<img class="gallery-avatar" src="'+m.previewImage+'" alt="" />':'';
   b.innerHTML=imgTag+'<div class="gallery-meta"><div><span class="'+genderClass+'">'+genderText+'</span>'+hijabBadge+'</div><span class="mode-title"></span><span class="mode-desc"></span></div>';
   b.querySelector('.mode-title').textContent=m.id+' — '+m.label;
   b.querySelector('.mode-desc').textContent=(m.ethnicity||'')+(m.ageRange?' • '+m.ageRange+' th':'')+' • '+m.bestFor;
   b.addEventListener('click',function(){charState.galleryId=m.id;renderCharGallery();syncCharUploadUI();});
   wrap.appendChild(b);
  });
 }

 function syncCharUploadUI(){
  var catId=$('category')?$('category').value:'';
  var sec=$('char-upload-section');if(!sec)return;
  if(!catId||NON_MODEL_CATS.indexOf(catId)!==-1||COMMERCIAL_CATS.indexOf(catId)!==-1){
   sec.classList.add('hidden');
   if(bridge)bridge.notifySize();
   return;
  }
  sec.classList.remove('hidden');
  var isHowTo=HOWTO_CATS.indexOf(catId)!==-1||catId.indexOf('howto-')===0;
  $('char-upload-title').textContent=isHowTo
   ?'Referensi Foto Host / Tangan Instruktur (Opsional)'
   :'Referensi Foto Model / Karakter Cerita (Opsional)';
  $('char-upload-hint').textContent=charState.prodItem&&charState.mode!=='none'
   ?'Produk (IMAGE_B) + Model (IMAGE_A) aktif: OUTFIT 3 QUARTER VIEW Universal & KODE BLOK 1 Precision Lock diterapkan otomatis untuk kategori ini.'
   :isHowTo
    ?'Mode Tutorial: Tambahkan opsional foto Produk (IMAGE_B) di atas untuk mengaktifkan OUTFIT 3 QUARTER VIEW + Precision Lock.'
    :'Mode Cerita/Edukasi: Tambahkan opsional foto Produk (IMAGE_B) di atas agar menyatu presisi dengan Model lewat OUTFIT 3 QUARTER VIEW.';
  $('char-mode-pills').querySelectorAll('button').forEach(function(b){
   b.setAttribute('aria-pressed',String(b.dataset.charMode===charState.mode));
  });
  $('char-dropzone-wrap').classList.toggle('hidden',charState.mode!=='custom');
  $('char-gallery-wrap').classList.toggle('hidden',charState.mode!=='gallery');
  if(charState.mode==='custom'&&charState.item){
   $('char-preview-wrap').classList.remove('hidden');
   $('char-preview-img').src=charState.item.dataUrl||charState.item.downloadUrl||charState.item.url||'';
   $('char-preview-name').textContent=charState.item.file?charState.item.file.name:'Foto Karakter';
   $('char-preview-status').textContent=charState.item.hostStatus||'Siap analisis Vision';
   $('char-upload-badge').textContent='1 Foto Karakter'+(charState.prodItem?' + Produk':'');
  } else if(charState.mode==='gallery'){
   $('char-preview-wrap').classList.add('hidden');
   $('char-upload-badge').textContent='Gallery: '+charState.galleryId+(charState.prodItem?' + Produk':'');
  } else {
   $('char-preview-wrap').classList.add('hidden');
   $('char-upload-badge').textContent=charState.prodItem?'1 Foto Produk':'Tanpa Foto';
  }
  if(charState.prodItem){
   $('char-prod-preview').classList.remove('hidden');
   $('char-prod-img').src=charState.prodItem.dataUrl||charState.prodItem.downloadUrl||charState.prodItem.url||'';
   $('char-prod-name').textContent=charState.prodItem.file?charState.prodItem.file.name:'Foto Produk';
   $('char-prod-status').textContent=charState.prodItem.hostStatus||'Siap IMAGE_B Lock';
  } else {
   $('char-prod-preview').classList.add('hidden');
  }
  if(bridge)bridge.notifySize();
 }

 async function uploadWidgetMediaFile(file,stateKey,fallbackName){
  if(!file||!file.type||file.type.indexOf('image/')!==0){
   $('status').textContent='Hanya file gambar (PNG, JPG, WEBP) yang didukung.';
   return;
  }
  var item={file:file,url:URL.createObjectURL(file),dataUrl:null,fileId:null,downloadUrl:null,hostStatus:'Menyiapkan...'};
  if(stateKey==='item') charState.mode='custom';
  charState[stateKey]=item;
  syncCharUploadUI();
  if(bridge&&typeof bridge.fileToDataUrl==='function'){
   item.dataUrl=await bridge.fileToDataUrl(file,768);
  }
  if(window.openai&&typeof window.openai.uploadFile==='function'){
   try{
    item.hostStatus='Mengunggah...';syncCharUploadUI();
    var res=await window.openai.uploadFile(file,{library:true});
    if(res&&res.fileId){
     item.fileId=res.fileId;
     if(typeof window.openai.getFileDownloadUrl==='function'){
      try{var dl=await window.openai.getFileDownloadUrl({fileId:res.fileId});if(dl&&dl.downloadUrl)item.downloadUrl=dl.downloadUrl;}catch(_){}
     }
     item.hostStatus='Siap • Vision + fileId';
     syncCharUploadUI();
     return;
    }
   }catch(_){}
  }
  item.hostStatus=item.dataUrl?'Siap analisis AI Vision':(fallbackName||'Preview siap');
  syncCharUploadUI();
 }

 $('char-mode-pills').querySelectorAll('button').forEach(function(b){
  b.addEventListener('click',function(){charState.mode=b.dataset.charMode;syncCharUploadUI();});
 });
 $('char-dropzone').addEventListener('click',function(){$('char-file-input').click();});
 $('char-dropzone').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();$('char-file-input').click();}});
 $('char-file-input').addEventListener('change',function(e){if(e.target.files&&e.target.files[0]){void uploadWidgetMediaFile(e.target.files[0],'item','Foto Karakter');$('char-file-input').value='';}});
 ['dragenter','dragover'].forEach(function(evt){$('char-dropzone').addEventListener(evt,function(e){e.preventDefault();e.stopPropagation();$('char-dropzone').classList.add('drag-active');});});
 ['dragleave','drop'].forEach(function(evt){$('char-dropzone').addEventListener(evt,function(e){e.preventDefault();e.stopPropagation();$('char-dropzone').classList.remove('drag-active');});});
 $('char-dropzone').addEventListener('drop',function(e){if(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0])void uploadWidgetMediaFile(e.dataTransfer.files[0],'item','Foto Karakter');});
 $('char-remove-btn').addEventListener('click',function(){
  if(charState.item&&charState.item.url)URL.revokeObjectURL(charState.item.url);
  charState.item=null;syncCharUploadUI();
 });
 if($('char-prod-pick-btn')) $('char-prod-pick-btn').addEventListener('click',function(){$('char-prod-input').click();});
 if($('char-prod-input')) $('char-prod-input').addEventListener('change',function(e){if(e.target.files&&e.target.files[0]){void uploadWidgetMediaFile(e.target.files[0],'prodItem','Foto Produk');$('char-prod-input').value='';}});
 if($('char-prod-remove-btn')) $('char-prod-remove-btn').addEventListener('click',function(){
  if(charState.prodItem&&charState.prodItem.url)URL.revokeObjectURL(charState.prodItem.url);
  charState.prodItem=null;syncCharUploadUI();
 });
 $('category').addEventListener('change',function(){
  var selectedCat=$('category').value;
  if(COMMERCIAL_CATS.indexOf(selectedCat)!==-1){
   choose('ad_model');
   $('status').textContent='Kategori iklan ('+selectedCat+') otomatis dialihkan ke studio upload Produk & Model (OUTFIT_3_QUARTER_VIEW).';
   return;
  }
  syncCharUploadUI();
 });
 renderCharGallery();

 function renderIdeas(){
  var wrap=$('idea-choices');wrap.innerHTML='';
  state.ideas.forEach(function(idea,i){
   var b=document.createElement('button');b.className='choice';b.type='button';
   b.innerHTML='<strong></strong><small></small>';
   b.querySelector('strong').textContent=idea.title||('Ide '+(i+1));
   b.querySelector('small').textContent=idea.hook||idea.premise||'';
   b.setAttribute('aria-pressed',String(state.selectedIdea===idea));
   b.addEventListener('click',function(){
    state.selectedIdea=idea;
    wrap.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});
    $('submit').textContent='Generate Storyboard 9-Panel';
    $('status').textContent='Ide dipilih: '+(idea.title||'Ide '+(i+1))+'. Klik tombol Generate di kanan bawah.';
   });
   wrap.appendChild(b);
  });
 }

 function showStoryboardResult(sb){
  $('menu-section').classList.add('hidden');
  $('product-ad-studio').classList.add('hidden');
  $('cinematic-section').classList.add('hidden');
  $('settings-section').classList.add('hidden');
  $('ideas-section').classList.add('hidden');
  $('studio-footer').classList.add('hidden');
  $('workflow-result-view').classList.remove('hidden');
  bridge.renderStoryboardResult($('workflow-result-view'),sb,function(){
   $('workflow-result-view').classList.add('hidden');
   $('menu-section').classList.remove('hidden');
   $('studio-footer').classList.remove('hidden');
   if(state.menu==='ad_model'||state.menu==='ad_no_model') $('product-ad-studio').classList.remove('hidden');
   else if(state.menu==='cinematic'){
    $('cinematic-section').classList.remove('hidden');
    $('settings-section').classList.remove('hidden');
   }
   bridge.notifySize();
  });
  $('status').textContent='Selesai! Storyboard 9-Panel sudah tampil dan tersinkron ke ChatGPT.';
 }

 function renderPresetPills(){
  var tp=$('topic-pills');tp.innerHTML='';
  TOPIC_PRESETS.forEach(function(p){
   var b=document.createElement('button');b.type='button';b.className='pill-btn';
   b.textContent=p.label;b.setAttribute('aria-pressed',String(state.topicId===p.id));
   b.addEventListener('click',function(){
    state.topicId=p.id;
    if(p.premise && $('manual-premise-wrap').classList.contains('hidden')) $('premise').value=p.premise;
    else if(p.id==='auto_ai') $('premise').value='';
    $('submit').textContent=p.id==='auto_ai'?'Buat Ide AI Otomatis':'Generate Storyboard 9-Panel';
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

 $('toggle-manual-premise').addEventListener('click',function(){$('manual-premise-wrap').classList.toggle('hidden');bridge.notifySize();});
 $('toggle-manual-cta').addEventListener('click',function(){$('manual-cta-wrap').classList.toggle('hidden');bridge.notifySize();});
 $('toggle-manual-notes').addEventListener('click',function(){$('manual-notes-wrap').classList.toggle('hidden');bridge.notifySize();});
 $('back-to-cinematic').addEventListener('click',function(){
  state.view='main';state.selectedIdea=null;
  $('ideas-section').classList.add('hidden');
  $('menu-section').classList.remove('hidden');
  $('cinematic-section').classList.remove('hidden');
  $('settings-section').classList.remove('hidden');
  $('submit').textContent=state.topicId==='auto_ai'?'Buat Ide AI Otomatis':'Generate Storyboard 9-Panel';
  bridge.notifySize();
 });

  function hydrate(payload){
  var data=payload||(bridge?bridge.getData():{toolOutput:{}});
  var out=(data&&data.toolOutput)||{};
  if(Array.isArray(out.models)&&out.models.length){
   CHAR_GALLERY_MODELS=out.models;
   if(!CHAR_GALLERY_MODELS.some(function(m){return m.id===charState.galleryId;})){
    charState.galleryId=CHAR_GALLERY_MODELS[0].id;
   }
   renderCharGallery();
  }
  if(Array.isArray(out.categories)&&out.categories.length) state.categories=out.categories;
  if(Array.isArray(out.styles)&&out.styles.length) state.styles=out.styles;
  else if(!state.styles.length) state.styles=DEFAULT_STYLES;
  if(Array.isArray(out.ideas)&&out.ideas.length) state.ideas=out.ideas;
  state.view=out.view||state.view||'main';
  if(adCtrl) adCtrl.hydrate(data);

  if(state.view==='storyboard'&&(out.imageJson||out.videoJson)){
   showStoryboardResult(out);
   return;
  }

  if(state.view==='ideas'&&state.ideas.length){
   $('ideas-section').classList.remove('hidden');
   $('menu-section').classList.add('hidden');
   $('product-ad-studio').classList.add('hidden');
   $('cinematic-section').classList.add('hidden');
   $('settings-section').classList.add('hidden');
   renderIdeas();
   $('submit').textContent='Generate Storyboard 9-Panel';
   $('status').textContent='Klik salah satu ide di atas, lalu klik Generate Storyboard 9-Panel.';
  }

  var cat=$('category'), prevCat=cat.value;
  cat.innerHTML='';
  var cats=state.categories.length?state.categories:[{id:'relatable-animated',name:'Relatable Animated',desc:'Cerita harian relatable'}];
  cats.forEach(function(c){
   var o=document.createElement('option');o.value=c.id;
   o.textContent=c.name+(c.group?' — '+c.group:'');
   cat.appendChild(o);
  });
  if(prevCat&&cats.some(function(c){return c.id===prevCat;})) cat.value=prevCat;
  syncCharUploadUI();

  var st=$('style'), prevSt=st.value;
  st.innerHTML='';
  state.styles.forEach(function(s){
   var o=document.createElement('option');o.value=s.id;o.textContent=s.name;st.appendChild(o);
  });
  if(prevSt&&state.styles.some(function(s){return s.id===prevSt;})) st.value=prevSt;
  if(bridge) bridge.notifySize();
 }

 function choose(menu){
  state.menu=menu;state.view='main';
  document.querySelectorAll('[data-menu]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.menu===menu));});
  $('workflow-result-view').classList.add('hidden');
  $('ideas-section').classList.add('hidden');
  $('studio-footer').classList.remove('hidden');

  if(menu==='ad_model'||menu==='ad_no_model'){
   var mMode=menu==='ad_model'?'custom':'none';
   if(adCtrl) adCtrl.setModelMode(mMode);
   $('product-ad-studio').classList.remove('hidden');
   $('cinematic-section').classList.add('hidden');
   $('settings-section').classList.add('hidden');
   $('submit').textContent='Generate Iklan Produk 9-Panel';
   $('status').textContent=menu==='ad_model'
    ? 'Upload foto Produk & Model di atas lalu klik Generate Iklan Produk 9-Panel.'
    : 'Upload foto Produk di atas lalu klik Generate Iklan Produk 9-Panel.';
   if(bridge) void bridge.updateModelContext('User membuka form Product Advertisement ('+(menu==='ad_model'?'WITH Model':'WITHOUT Model')+') di dalam widget FlowStoryboard Pro.',{view:'product_ad',modelMode:mMode});
  } else {
   $('product-ad-studio').classList.add('hidden');
   $('cinematic-section').classList.remove('hidden');
   $('settings-section').classList.remove('hidden');
   syncCharUploadUI();
   $('submit').textContent=state.topicId==='auto_ai'?'Buat Ide AI Otomatis':'Generate Storyboard 9-Panel';
   $('status').textContent='Pilih kategori & parameter lalu klik tombol aksi di kanan bawah.';
   if(bridge) void bridge.updateModelContext('User memilih Cinematic Storyboard di widget FlowStoryboard Pro.',{view:'cinematic'});
  }
  if(bridge) bridge.notifySize();
 }
 document.querySelectorAll('[data-menu]').forEach(function(b){
  b.addEventListener('click',function(){choose(b.dataset.menu);});
 });

 $('reset').addEventListener('click',function(){
  state.menu='';state.selectedIdea=null;state.view='main';state.topicId='auto_ai';
  document.querySelectorAll('[data-menu]').forEach(function(b){b.setAttribute('aria-pressed','false');});
  $('menu-section').classList.remove('hidden');
  $('product-ad-studio').classList.add('hidden');
  $('cinematic-section').classList.add('hidden');
  $('settings-section').classList.add('hidden');
  $('ideas-section').classList.add('hidden');
  $('workflow-result-view').classList.add('hidden');
  $('studio-footer').classList.remove('hidden');
  $('premise').value='';$('notes').value='';$('cta').value='';
  if(charState.item&&charState.item.url)URL.revokeObjectURL(charState.item.url);
  charState={mode:'none',galleryId:CHAR_GALLERY_MODELS[0]?CHAR_GALLERY_MODELS[0].id:'f_01',item:null};
  renderCharGallery();syncCharUploadUI();
  if(adCtrl) adCtrl.reset();
  renderPresetPills();
  $('submit').textContent='Terapkan Pilihan';
  $('footer-note').textContent='Bebas ketik • Semua parameter tersedia dalam klik';
  $('status').textContent='Klik salah satu jenis proyek di atas untuk memulai.';
  if(bridge) bridge.notifySize();
 });

 $('submit').addEventListener('click',async function(){
  var btn=$('submit');
  if(state.menu==='ad_model'||state.menu==='ad_no_model'){
   btn.disabled=true;btn.textContent='Mengirim ke ChatGPT...';
   try{
    var adRes=await adCtrl.submit();
    if(adRes&&adRes.mode==='direct_result'&&adRes.result) showStoryboardResult(adRes.result);
    else if(adRes&&(adRes.mode==='prompt_sent'||adRes.mode==='prompt_fallback')){
     $('status').textContent='Parameter & foto dikirim ke ChatGPT! ChatGPT sedang memproses KODE BLOK 0, 1 & 2 dengan kuota ChatGPT Anda.';
    }
   }catch(err){
    $('status').textContent=(err&&err.message)||'Gagal mengirim iklan produk.';
   }
   btn.disabled=false;
   if($('workflow-result-view').classList.contains('hidden')) btn.textContent='Generate Iklan Produk 9-Panel';
   return;
  }

  async function resolveCharVisionAndRef(catId){
   if(NON_MODEL_CATS.indexOf(catId)!==-1||COMMERCIAL_CATS.indexOf(catId)!==-1) return {imageARef:'',imageBRef:'',modelId:'',visionNotes:''};
   var out={imageARef:'',imageBRef:'',modelId:'',visionNotes:''};
   var gm=charState.mode==='gallery'?CHAR_GALLERY_MODELS.find(function(m){return m.id===charState.galleryId;}):null;
   if(gm){out.imageARef=gm.appearanceAnchor;out.modelId=gm.id;}
   else if(charState.mode==='custom'&&charState.item){
    out.imageARef='Uploaded character photo: '+(charState.item.file?charState.item.file.name:'model.jpg')+(charState.item.fileId?' (fileId='+charState.item.fileId+')':'');
    out.modelId='custom_upload';
   }
   if(charState.prodItem){
    out.imageBRef='Uploaded product photo: '+(charState.prodItem.file?charState.prodItem.file.name:'product.jpg')+(charState.prodItem.fileId?' (fileId='+charState.prodItem.fileId+')':'');
   }
   var mSrc=charState.mode==='custom'&&charState.item?(charState.item.dataUrl||charState.item.downloadUrl||''):'';
   var pSrc=charState.prodItem?(charState.prodItem.dataUrl||charState.prodItem.downloadUrl||''):'';
   if(mSrc||pSrc){
    try{
     var vRes=await bridge.callTool('analyze_vision_assets',{modelImage:mSrc,productImage:pSrc,categoryId:catId,storyboardType:pSrc?'ad':'clip'});
     if(vRes&&vRes.data&&vRes.data.vision&&vRes.data.vision.used) out.visionNotes=vRes.data.vision.combinedNotes||'';
    }catch(_){}
   }
   return out;
  }

  function buildUniversalFusionLines(bp,charRef){
   if(!bp) return [];
   var lines=[];
   if(bp.outfit3QuarterView&&bp.outfit3QuarterView.prompt){
    lines.push('WAJIB KODE BLOK 0 (OUTFIT 3 QUARTER VIEW Universal):\\n\\u0060\\u0060\\u0060text\\n'+bp.outfit3QuarterView.prompt+'\\n\\u0060\\u0060\\u0060');
   }
   if(bp.kodeBlok1PrecisionRules){
    lines.push('WAJIB KODE BLOK 1 (Sertakan di image_json.global_consistency): pixel_exact_lock='+bp.kodeBlok1PrecisionRules.pixel_exact_lock+' | anti_obstruction_label_bpom_logo='+bp.kodeBlok1PrecisionRules.anti_obstruction_label_bpom_logo+' | real_world_physical_scale='+bp.kodeBlok1PrecisionRules.real_world_physical_scale);
   } else if(!charRef.imageBRef&&bp.characterAnchorDirective){
    lines.push('- Character Anchor Lock (Non-Iklan): '+bp.characterAnchorDirective);
   }
   return lines;
  }

  if(state.view==='ideas'){
    if(!state.selectedIdea){$('status').textContent='Klik salah satu kartu ide terlebih dahulu.';return;}
    btn.disabled=true;btn.textContent='Mengirim ke ChatGPT...';
    var ideaCatId=state.selectedIdea.category||$('category').value;
    var charRef1=await resolveCharVisionAndRef(ideaCatId);
    var cinArgs={
     projectType:charRef1.imageBRef?'ad':'cinematic',
     categoryId:ideaCatId,
     productCategory:charRef1.imageBRef?($('category').selectedOptions[0]?$('category').selectedOptions[0].textContent:ideaCatId):undefined,
     ideaTitle:state.selectedIdea.title||'',
     premise:state.selectedIdea.premise||state.selectedIdea.hook||'',
     modelId:charRef1.modelId||undefined,
     imageARef:charRef1.imageARef||undefined,
     imageBRef:charRef1.imageBRef||undefined,
     visionNotes:charRef1.visionNotes||undefined,
     visualStyleId:$('style').value,
     duration:state.duration,
     aspectRatio:state.ratio,
     voiceoverLanguage:state.voice,
     ctaText:$('cta').value.trim()||state.cta
    };
    var bpIdea=null;
    try{
     var bpR1=await bridge.callTool('flowstoryboard_prepare_blueprint',cinArgs);
     if(bpR1&&bpR1.data) bpIdea=bpR1.data;
    }catch(_){}
    var slots1=bpIdea&&bpIdea.timeline&&Array.isArray(bpIdea.timeline.slots)?bpIdea.timeline.slots.join(', '):state.duration;
    var neg1=bpIdea&&bpIdea.negativePrompts?('Image negative: '+bpIdea.negativePrompts.image_negative_prompt+' | Video negative: '+bpIdea.negativePrompts.video_negative_prompt):'';
    var fusion1=buildUniversalFusionLines(bpIdea,charRef1);
    var ideaPrompt=[
     'Ide dipilih dari widget FlowStoryboard Pro:',
     '- Ide: '+JSON.stringify(state.selectedIdea),
     '- Parameter: projectType="'+cinArgs.projectType+'", visualStyleId="'+cinArgs.visualStyleId+'", duration="'+cinArgs.duration+'", aspectRatio="'+cinArgs.aspectRatio+'", voiceoverLanguage="'+cinArgs.voiceoverLanguage+'", ctaText="'+cinArgs.ctaText+'"',
     charRef1.imageARef?'- Referensi Model/Karakter (IMAGE_A): '+charRef1.imageARef:null,
     charRef1.imageBRef?'- Referensi Produk (IMAGE_B): '+charRef1.imageBRef:null,
     charRef1.visionNotes?'- Analisis AI Vision: '+charRef1.visionNotes:null,
     fusion1.length?fusion1.join('\\n'):null,
     '- Slot Timeline Fixprom: '+slots1,
     neg1?'- Negative Prompts Fixprom: '+neg1:null,
     '',
     'INSTRUKSI EKSEKUSI (PAKAI KUOTA LLM CHATGPT USER — JANGAN PANGGIL TOOL GENERATOR SERVER):',
     'Susun lengkap dalam chat: '+(bpIdea&&bpIdea.outfit3QuarterView?'KODE BLOK 0 (OUTFIT 3 QUARTER VIEW Universal), ':'')+'KODE BLOK 1 (Image JSON 9-Panel Grid 3x3), KODE BLOK 2 (Video JSON), Prompt Video Per Klip, dan Publishing Pack sesuai blueprint Fixprom di atas. Anda boleh memanggil flowstoryboard_validate (gratis) untuk validasi JSON.'
    ].filter(Boolean).join('\\n');
   try{
    await bridge.updateModelContext(ideaPrompt,{view:'cinematic_idea_selected',cinArgs:cinArgs});
    await bridge.sendPrompt(ideaPrompt);
    $('status').textContent='Ide dikirim ke ChatGPT (memakai kuota ChatGPT Anda).';
   }catch(e2){$('status').textContent=(e2&&e2.message)||'Host tidak mendukung pengiriman otomatis.';}
   btn.disabled=false;btn.textContent='Generate Storyboard 9-Panel';
   return;
  }

  if(!state.menu){$('status').textContent='Klik salah satu jenis proyek di atas terlebih dahulu.';return;}
  var preset=TOPIC_PRESETS.find(function(x){return x.id===state.topicId;});
  var finalPremise=$('premise').value.trim()||(preset?preset.premise:'');
  var finalCta=$('cta').value.trim()||state.cta;
  var finalNotes=[].concat(state.moods).concat($('notes').value.trim()?[$('notes').value.trim()]:[]).join('; ');
  var catId=$('category').value;
  var catName=$('category').selectedOptions[0]?$('category').selectedOptions[0].textContent:'';

  btn.disabled=true;btn.textContent='Menyiapkan Blueprint...';
  var charRef2=await resolveCharVisionAndRef(catId);
  var cinBp=null;
  try{
   var bpR2=await bridge.callTool('flowstoryboard_prepare_blueprint',{
    projectType:charRef2.imageBRef?'ad':'cinematic',
    categoryId:catId,
    productCategory:charRef2.imageBRef?catName:undefined,
    modelId:charRef2.modelId||undefined,
    imageARef:charRef2.imageARef||undefined,
    imageBRef:charRef2.imageBRef||undefined,
    visionNotes:charRef2.visionNotes||undefined,
    visualStyleId:$('style').value,
    duration:state.duration,
    aspectRatio:state.ratio,
    voiceoverLanguage:state.voice,
    ctaText:finalCta
   });
   if(bpR2&&bpR2.data) cinBp=bpR2.data;
  }catch(_){}

  var slots2=cinBp&&cinBp.timeline&&Array.isArray(cinBp.timeline.slots)?cinBp.timeline.slots.join(', '):state.duration;
  var neg2=cinBp&&cinBp.negativePrompts?('Image negative: '+cinBp.negativePrompts.image_negative_prompt+' | Video negative: '+cinBp.negativePrompts.video_negative_prompt):'';
  var fusion2=buildUniversalFusionLines(cinBp,charRef2);

  var cinPrompt='';
  if(!finalPremise){
   cinPrompt=[
    'Berikut pilihan Cinematic Storyboard (Mode Ide AI Otomatis) dari widget FlowStoryboard Pro:',
    '- Kategori: '+catName+' ('+catId+')',
    '- Jumlah Ide: '+state.ideaCount+' ide realistis kehidupan nyata | Bahasa: '+state.outputLanguage,
    '- Audiens & Mood: '+finalNotes,
    charRef2.imageARef?'- Referensi Model/Karakter (IMAGE_A): '+charRef2.imageARef:null,
    charRef2.imageBRef?'- Referensi Produk (IMAGE_B): '+charRef2.imageBRef:null,
    charRef2.visionNotes?'- Analisis AI Vision: '+charRef2.visionNotes:null,
    fusion2.length?fusion2.join('\\n'):null,
    '- Parameter Storyboard Tersimpan: visualStyleId="'+$('style').value+'", duration="'+state.duration+'", aspectRatio="'+state.ratio+'", voiceoverLanguage="'+state.voice+'", ctaText="'+finalCta+'"',
    '- Slot Timeline Fixprom: '+slots2,
    neg2?'- Negative Prompts Fixprom: '+neg2:null,
    '',
    'INSTRUKSI EKSEKUSI (PAKAI KUOTA LLM CHATGPT USER — ZERO-TYPING):',
    'Buatkan '+state.ideaCount+' konsep ide cerita realistis dalam bahasa '+state.outputLanguage+' sebagai DAFTAR PILIHAN BERNOMOR (1., 2., 3., ...) beserta hook detik 0-3 dan premis singkat, lalu minta user cukup mengklik/memilih nomor 1-' + state.ideaCount + ' (DILARANG menyuruh user mengetik manual).'
   ].filter(Boolean).join('\\n');
  } else {
   cinPrompt=[
    'Berikut parameter lengkap Cinematic Storyboard dari widget FlowStoryboard Pro:',
    '- Kategori: '+catName+' ('+catId+')',
    '- Topik/Premis: '+finalPremise,
    '- Audiens & Mood: '+finalNotes,
    charRef2.imageARef?'- Referensi Model/Karakter (IMAGE_A): '+charRef2.imageARef:null,
    charRef2.imageBRef?'- Referensi Produk (IMAGE_B): '+charRef2.imageBRef:null,
    charRef2.visionNotes?'- Analisis AI Vision: '+charRef2.visionNotes:null,
    fusion2.length?fusion2.join('\\n'):null,
    '- Bahasa Output: '+state.outputLanguage+' | Gaya Visual: '+$('style').value+' | Durasi: '+state.duration+' ('+slots2+') | Rasio: '+state.ratio+' | Voiceover: '+state.voice+' | CTA: '+finalCta,
    neg2?'- Negative Prompts Fixprom: '+neg2:null,
    '',
    'INSTRUKSI EKSEKUSI (PAKAI KUOTA LLM CHATGPT USER — JANGAN PANGGIL TOOL GENERATOR SERVER):',
    'Susun lengkap dalam 1 respons: '+(cinBp&&cinBp.outfit3QuarterView?'KODE BLOK 0 (OUTFIT 3 QUARTER VIEW Universal), ':'')+'KODE BLOK 1 (Image JSON 9-Panel Grid 3x3), KODE BLOK 2 (Video JSON), Prompt Video Per Klip, dan Publishing Pack sesuai blueprint Fixprom di atas. Anda boleh memanggil flowstoryboard_validate (gratis) untuk validasi JSON.'
   ].filter(Boolean).join('\\n');
  }

  try{
   await bridge.updateModelContext(cinPrompt,{view:'cinematic_submitted',categoryId:catId,duration:state.duration,aspectRatio:state.ratio});
   await bridge.sendPrompt(cinPrompt);
   $('status').textContent='Pilihan dikirim ke ChatGPT (memakai kuota ChatGPT Anda).';
  }catch(e3){$('status').textContent=(e3&&e3.message)||'Host tidak mendukung pengiriman otomatis.';}
  btn.disabled=false;
  btn.textContent=!finalPremise?'Buat Ide AI Otomatis':'Generate Storyboard 9-Panel';
 });

 renderPresetPills();
 bridge=initFixpromMcpBridge('Fixprom FlowStoryboard Pro Studio',hydrate);
 adCtrl=initFixpromProductAdController({
  bridge:bridge,
  onToast:function(m){$('status').textContent=m;},
  onSummaryChange:function(txt){if(state.menu==='ad_model'||state.menu==='ad_no_model') $('footer-note').textContent=txt;}
 });
 hydrate(bridge.getData());
})();
</script></body></html>`;
}
