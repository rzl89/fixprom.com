/**
 * Universal clickable workflow widget for FlowStoryboard Pro.
 * Covers the main menu, cinematic category/idea intake, and all production settings.
 * Product media upload continues in the dedicated product-ad widget.
 */
export const FLOWSTORYBOARD_WIDGET_URI = 'ui://widget/flowstoryboard-workflow.html';
export const FLOWSTORYBOARD_WIDGET_MIME = 'text/html;profile=mcp-app';

export function getFlowStoryboardToolMeta(invoking = 'Menyiapkan pilihan FlowStoryboard Pro...', invoked = 'Pilihan FlowStoryboard Pro siap') {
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
:root{color-scheme:dark;--bg:#171717;--panel:#222;--panel2:#2b2b2b;--line:#3b3b3b;--text:#f4f4f5;--muted:#a1a1aa;--accent:#f08a00}
*{box-sizing:border-box}body{margin:0;padding:16px;background:var(--bg);color:var(--text);font:13px/1.5 Inter,system-ui,sans-serif}
main{max-width:760px;margin:auto;background:var(--panel);border:1px solid var(--line);border-radius:18px;overflow:hidden}
header{padding:18px 20px;border-bottom:1px solid var(--line)}h1{font-size:17px;margin:0 0 4px}header p{margin:0;color:var(--muted)}
.content{padding:18px;display:grid;gap:18px}.section{display:grid;gap:9px}.section h2{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#d4d4d8;margin:0}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.choice{border:1px solid var(--line);background:var(--panel2);color:var(--text);border-radius:12px;padding:12px;text-align:left;cursor:pointer;min-height:58px}
.choice[aria-pressed=true]{border-color:var(--accent);background:#3a2b18;box-shadow:inset 0 0 0 1px var(--accent)}
.choice strong{display:block;font-size:13px}.choice small{display:block;color:var(--muted);margin-top:3px}
label{display:grid;gap:5px;color:#d4d4d8;font-size:12px}input,select,textarea{width:100%;border:1px solid var(--line);border-radius:10px;background:#151515;color:var(--text);padding:10px;font:inherit}
textarea{min-height:76px;resize:vertical}.hint{color:var(--muted);font-size:11px}
footer{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 18px;border-top:1px solid var(--line)}
button.primary{background:var(--accent);color:#171717;border:0;border-radius:11px;padding:11px 17px;font-weight:700;cursor:pointer}
button.secondary{background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:11px;padding:10px 13px;cursor:pointer}
.hidden{display:none!important}.pill{font-size:11px;color:var(--muted)}
@media(max-width:540px){.grid,.choices{grid-template-columns:1fr}footer{align-items:stretch;flex-direction:column}footer button{width:100%}}
</style></head>
<body><main>
<header><h1>⚡ FlowStoryboard Pro Studio</h1><p>Pilih dengan klik. Semua parameter produksi tersedia dalam satu panel.</p></header>
<div class="content">
<section class="section" id="menu-section"><h2>1. Jenis proyek</h2><div class="choices" id="menu-choices">
<button class="choice" data-menu="ad_model"><strong>Product Advertisement WITH Model</strong><small>Foto produk + foto/model AI</small></button>
<button class="choice" data-menu="ad_no_model"><strong>Product Advertisement WITHOUT Model</strong><small>Iklan fokus pada produk</small></button>
<button class="choice" data-menu="cinematic"><strong>Cinematic Storyboard</strong><small>Film pendek, drama, animasi, dan 31 kategori viral</small></button>
</div></section>
<section class="section hidden" id="ideas-section"><h2>Pilih ide yang akan dikembangkan</h2><div class="choices" id="idea-choices"></div></section>
<section class="section hidden" id="cinematic-section"><h2>2. Kategori konten</h2><label>Kategori<select id="category"></select></label><div class="hint">Pilih kategori yang paling sesuai. Anda juga dapat memilih kategori umum atau menulis ide sendiri.</div>
<label>Topik / premis cerita<textarea id="premise" placeholder="Tulis ide cerita atau topik (opsional jika ingin AI membuat ide)"></textarea></label>
<div class="grid"><label>Jumlah ide AI<select id="idea-count"><option value="1">1 ide</option><option value="3" selected>3 ide</option><option value="5">5 ide</option></select></label><label>Bahasa output<select id="output-language"><option value="ID">Bahasa Indonesia</option><option value="EN">English</option></select></label></div>
</section>
<section class="section hidden" id="settings-section"><h2>3. Pengaturan produksi</h2>
<div class="grid"><label>Gaya visual<select id="style"></select></label><label>Durasi video<select id="duration"><option value="10s">10 detik</option><option value="15s" selected>15 detik</option><option value="30s">30 detik</option><option value="60s">60 detik</option></select></label>
<label>Aspect ratio<select id="ratio"><option value="9:16" selected>9:16 — TikTok / Reels / Shorts</option><option value="4:5">4:5 — Instagram Feed</option><option value="16:9">16:9 — YouTube / Landscape</option><option value="1:1">1:1 — Square</option></select></label>
<label>Voiceover<select id="voice"><option value="ID" selected>Bahasa Indonesia</option><option value="EN">English</option><option value="NONE">Tanpa voiceover (visual + SFX)</option></select></label>
</div>
<label>CTA / teks penutup<input id="cta" type="text" value="Ikuti untuk info selanjutnya"></label>
<label>Catatan tambahan (opsional)<textarea id="notes" placeholder="Target audiens, suasana, karakter, batasan, atau detail lain"></textarea></label>
</section>
<div class="hint" id="status">Pilih jenis proyek untuk menampilkan parameter berikutnya.</div>
</div>
<footer><span class="pill">Widget interaktif • pilihan tersimpan saat dikirim ke chat</span><div style="display:flex;gap:8px"><button class="secondary" id="reset">Reset</button><button class="primary" id="submit">Terapkan pilihan</button></div></footer>
</main>
<script>
(function(){
 const $=id=>document.getElementById(id);
 const state={menu:'',categories:[],styles:[],ideas:[],selectedIdea:null,view:'main'};
 const defaults=[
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
 function hydrate(){
  const oa=window.openai||{}, out=oa.toolOutput||oa.structuredContent||{};
  state.categories=Array.isArray(out.categories)?out.categories:[];
  state.styles=Array.isArray(out.styles)?out.styles:defaults;
  state.ideas=Array.isArray(out.ideas)?out.ideas:[];
  state.view=out.view||'main';
  if(state.view==='ideas' && state.ideas.length){$('ideas-section').classList.remove('hidden');$('menu-section').classList.add('hidden');$('cinematic-section').classList.add('hidden');$('settings-section').classList.add('hidden');const wrap=$('idea-choices');wrap.innerHTML='';state.ideas.forEach((idea,i)=>{const b=document.createElement('button');b.className='choice';b.type='button';b.innerHTML='<strong></strong><small></small>';b.querySelector('strong').textContent=idea.title||('Ide '+(i+1));b.querySelector('small').textContent=idea.hook||idea.premise||'';b.addEventListener('click',()=>{state.selectedIdea=idea;wrap.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));b.setAttribute('aria-pressed','true')});wrap.appendChild(b)});$('status').textContent='Klik salah satu ide, lalu tekan Terapkan pilihan.'}
  const cat=$('category');cat.innerHTML='';
  const cats=state.categories.length?state.categories:[{id:'general',name:'Umum / Ide Bebas',desc:'Ide cerita pilihan Anda'}];
  cats.forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.name+(c.group?' — '+c.group:'');cat.appendChild(o)});
  const st=$('style');st.innerHTML='';
  state.styles.forEach(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.name;st.appendChild(o)});
  if(!st.options.length) defaults.forEach(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.name;st.appendChild(o)});
 }
 function choose(menu){
  state.menu=menu;
  document.querySelectorAll('[data-menu]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.menu===menu)));
  const cin=menu==='cinematic';
  $('cinematic-section').classList.toggle('hidden',!cin);
  $('settings-section').classList.toggle('hidden',!cin);
  $('status').textContent=cin?'Lengkapi kategori, ide, dan pengaturan produksi.':'Anda akan diarahkan ke form iklan produk untuk upload foto dan parameter visual.';
 }
 document.querySelectorAll('[data-menu]').forEach(b=>b.addEventListener('click',()=>choose(b.dataset.menu)));
 $('reset').addEventListener('click',()=>{state.menu='';document.querySelectorAll('[data-menu]').forEach(b=>b.setAttribute('aria-pressed','false'));$('cinematic-section').classList.add('hidden');$('settings-section').classList.add('hidden');$('ideas-section').classList.add('hidden');$('premise').value='';$('notes').value='';$('cta').value='Ikuti untuk info selanjutnya';$('status').textContent='Pilih jenis proyek untuk menampilkan parameter berikutnya.'});
 $('submit').addEventListener('click',async()=>{
  if(state.view==='ideas'){if(!state.selectedIdea){$('status').textContent='Pilih salah satu ide terlebih dahulu.';return}const idea=state.selectedIdea;const prompt='Saya memilih ide storyboard berikut: '+JSON.stringify(idea)+'. Gunakan ide ini sebagai premise, lalu lanjutkan flowstoryboard_pro dengan parameter produksi yang sudah saya pilih sebelumnya. Jangan minta saya mengetik ulang parameter.';const oa=window.openai||{};if(typeof oa.sendFollowUpMessage==='function'){await oa.sendFollowUpMessage({prompt,scrollToBottom:true});$('status').textContent='Ide terpilih dikirim ke ChatGPT.'}return}
  if(!state.menu){$('status').textContent='Pilih salah satu jenis proyek terlebih dahulu.';return}
  let prompt='';
  if(state.menu==='ad_model') prompt='Saya memilih Product Advertisement WITH Model. Panggil start_product_ad dengan argumen modelMode=\"custom\" untuk membuka widget upload foto produk dan pilihan model.';
  else if(state.menu==='ad_no_model') prompt='Saya memilih Product Advertisement WITHOUT Model. Panggil start_product_ad dengan argumen modelMode=\"none\"; tetap wajibkan foto produk.';
  else {
   const data={projectType:'cinematic',categoryId:$('category').value,categoryName:$('category').selectedOptions[0]?.textContent||'',premise:$('premise').value.trim(),ideaCount:Number($('idea-count').value),outputLanguage:$('output-language').value,visualStyleId:$('style').value,duration:$('duration').value,aspectRatio:$('ratio').value,voiceoverLanguage:$('voice').value,ctaText:$('cta').value.trim(),notes:$('notes').value.trim()};
   prompt='Saya memilih Cinematic Storyboard. Gunakan parameter terpilih berikut: '+JSON.stringify(data)+'. Jika premis kosong, panggil generate_viral_ideas sebanyak ideaCount untuk kategori ini dan tampilkan pilihan ide sebagai kartu/pilihan klik. Setelah ide dipilih, panggil flowstoryboard_pro dengan semua parameter produksi di atas. Jangan minta saya mengetik kode parameter.';
  }
  const oa=window.openai||{};
  if(typeof oa.sendFollowUpMessage==='function'){await oa.sendFollowUpMessage({prompt,scrollToBottom:true});$('status').textContent='Pilihan dikirim ke ChatGPT.'}
  else {$('status').textContent='Host chat belum menyediakan pengiriman otomatis. Salin pilihan dari chat setelah widget ditutup.'}
 });
 hydrate();window.addEventListener('openai:set_globals',hydrate);
})();
</script></body></html>`;
}
