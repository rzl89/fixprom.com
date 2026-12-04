import { buildMcpAppBridgeSnippet } from './mcp-app-bridge.mjs';

export const MCP_PROJECT_WIZARD_URI = 'ui://widget/flowstoryboard-project-wizard.html';
export const MCP_PROJECT_WIZARD_MIME = 'text/html;profile=mcp-app';

export function getMcpProjectWizardToolMeta() {
  return {
    ui: { resourceUri: MCP_PROJECT_WIZARD_URI, visibility: ['model', 'app'] },
    'openai/outputTemplate': MCP_PROJECT_WIZARD_URI,
    'openai/widgetAccessible': true,
    'openai/toolInvocation/invoking': 'Membuka pilihan proyek FlowStoryboard Pro...',
    'openai/toolInvocation/invoked': 'Pilihan proyek FlowStoryboard Pro siap',
  };
}

export function buildMcpProjectWizardHtml() {
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>FlowStoryboard Pro — Project Wizard</title>
<style>
:root{color-scheme:dark;--bg:#111113;--panel:#1b1b1f;--panel2:#24242a;--line:#38383f;--text:#f5f5f5;--muted:#aaaab4;--accent:#f59e0b;--green:#10a37f}
*{box-sizing:border-box}
body{margin:0;padding:14px;background:var(--bg);color:var(--text);font:14px/1.5 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
main{max-width:680px;margin:0 auto;border:1px solid var(--line);border-radius:18px;background:var(--panel);overflow:hidden}
header{padding:16px 18px;border-bottom:1px solid var(--line)}
.brand{font-size:15px;font-weight:750;letter-spacing:.01em}
.subtitle{margin-top:3px;color:var(--muted);font-size:12px}
#content{padding:18px;display:grid;gap:14px;min-height:210px}
h2{margin:0;font-size:15px;line-height:1.35}
.lead{margin:0;color:var(--muted);font-size:12.5px}
.choices{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.choice{display:grid;gap:5px;align-content:center;min-height:78px;padding:14px;text-align:left;background:var(--panel2);color:var(--text);border:1px solid var(--line);border-radius:13px;cursor:pointer;transition:border-color .15s,background .15s}
.choice:hover{border-color:var(--accent);background:#30271a}
.choice strong{font-size:13px}
.choice small{color:var(--muted);font-size:11.5px;line-height:1.4}
.choice.primary,.choice[aria-pressed="true"]{border-color:rgba(245,158,11,.75);background:#302719;box-shadow:inset 0 0 0 1px rgba(245,158,11,.3)}
.actions{display:flex;flex-wrap:wrap;gap:8px}
.action{border:1px solid var(--line);background:var(--panel2);color:var(--text);padding:10px 13px;border-radius:11px;font-size:12.5px;font-weight:650;cursor:pointer}
.action:hover{border-color:var(--accent)}
.action.primary{background:var(--accent);border-color:var(--accent);color:#17130d}
.action:disabled{opacity:.55;cursor:wait}
.idea{display:grid;gap:5px;min-height:unset}
.idea small{font-size:11.5px;line-height:1.45}
.note{padding:11px 12px;border:1px solid var(--line);border-radius:11px;background:#17171a;color:var(--muted);font-size:11.5px}
.status{color:#9adac6;font-size:12px}
.back{justify-self:start;padding:0;background:none;border:0;color:#f5bd5e;font-size:12px;cursor:pointer}
.hidden{display:none!important}
footer{padding:11px 18px;border-top:1px solid var(--line);color:var(--muted);font-size:10.5px}
@media(max-width:480px){body{padding:8px}.choices{grid-template-columns:1fr}#content{padding:14px}.choice{min-height:68px}}
</style>
</head>
<body>
<main id="wizard">
<header>
  <div class="brand">⚡ FlowStoryboard Pro</div>
  <div class="subtitle">Pilih proyek. Detail teknis akan diatur otomatis.</div>
</header>
<section id="content" aria-live="polite"></section>
<footer>Storyboard 9 panel • Pengaturan produksi otomatis • Pilihan melalui tombol</footer>
</main>
<script>
${buildMcpAppBridgeSnippet()}
(function(){
  var root = document.getElementById('content');
  var bridge = initFixpromMcpBridge('FlowStoryboard Pro Project Wizard', function(){});
  var project = '';
  var includeModel = true;
  var selectedDuration = '15s';
  var selectedAspectRatio = '9:16';
  var ideas = [];
  var busy = false;

  function el(tag, cls, text){
    var node=document.createElement(tag);
    if(cls) node.className=cls;
    if(text!==undefined) node.textContent=text;
    return node;
  }
  function button(label, action, cls){
    var b=el('button','action'+(cls?' '+cls:''),label);
    b.type='button';
    b.addEventListener('click',function(){ if(!busy) action(); });
    return b;
  }
  function card(title,desc,action,primary){
    var b=el('button','choice'+(primary?' primary':''));
    b.type='button';
    var strong=el('strong','',title);
    var small=el('small','',desc);
    b.appendChild(strong);b.appendChild(small);
    b.addEventListener('click',function(){if(!busy)action();});
    return b;
  }
  function heading(title,desc){
    root.appendChild(el('h2','',title));
    if(desc)root.appendChild(el('p','lead',desc));
  }
  function optionCard(title,desc,isSelected,onSelect){
    var b=el('button','choice'+(isSelected?' primary':''));
    b.type='button';
    b.setAttribute('aria-pressed',String(Boolean(isSelected)));
    b.appendChild(el('strong','',title));
    b.appendChild(el('small','',desc));
    b.addEventListener('click',function(){if(!busy)onSelect();});
    return b;
  }
  function showProductionChoices(summary,onContinue,onBack){
    function render(){
      root.innerHTML='';
      heading('Durasi & rasio output','Pilih melalui tombol. Default produksi adalah 15 detik dan rasio 9:16.');
      root.appendChild(el('div','note',summary));
      root.appendChild(el('h2','','DURASI VIDEO'));
      var durations=el('div','choices');
      [
        {value:'10s',title:'10 detik',desc:'Iklan atau cerita singkat'},
        {value:'15s',title:'15 detik',desc:'Default • seimbang untuk short-form'},
        {value:'30s',title:'30 detik',desc:'Ruang cerita lebih panjang'},
        {value:'60s',title:'60 detik',desc:'Cerita lengkap dengan detail'}
      ].forEach(function(item){
        durations.appendChild(optionCard(item.title,item.desc,selectedDuration===item.value,function(){
          selectedDuration=item.value;render();
        }));
      });
      root.appendChild(durations);
      root.appendChild(el('h2','','RASIO VIDEO & IMAGE JSON'));
      var ratios=el('div','choices');
      [
        {value:'16:9',title:'16:9 Landscape',desc:'YouTube dan layar lebar'},
        {value:'9:16',title:'9:16 Portrait',desc:'Default • TikTok, Reels, Shorts'},
        {value:'1:1',title:'1:1 Square',desc:'Feed persegi'}
      ].forEach(function(item){
        ratios.appendChild(optionCard(item.title,item.desc,selectedAspectRatio===item.value,function(){
          selectedAspectRatio=item.value;render();
        }));
      });
      root.appendChild(ratios);
      root.appendChild(el('div','note','Pengaturan otomatis lainnya: Ultra Photorealistic Cinematic (01_cinematic_realistic) • Voiceover Bahasa Indonesia (ID). Tidak ada pengaturan lanjutan atau kolom teks.'));
      var actions=el('div','actions');
      actions.appendChild(button('Lanjutkan',onContinue,'primary'));
      actions.appendChild(button('Kembali',onBack));
      root.appendChild(actions);
      bridge.updateModelContext(
        'Parameter produksi FlowStoryboard Pro: duration='+selectedDuration+', aspectRatio='+selectedAspectRatio+', visualStyleId=01_cinematic_realistic, voiceoverLanguage=ID.',
        {view:'production_options',projectType:project,duration:selectedDuration,aspectRatio:selectedAspectRatio,visualStyleId:'01_cinematic_realistic',voiceoverLanguage:'ID'}
      );
      bridge.notifySize();
    }
    render();
  }
  function setBusy(value,message){
    busy=value;
    var status=document.getElementById('wizard-status');
    if(status)status.textContent=message||'';
    root.querySelectorAll('button').forEach(function(b){b.disabled=value;});
  }
  function showHome(){
    project='';ideas=[];busy=false;selectedDuration='15s';selectedAspectRatio='9:16';
    root.innerHTML='';
    heading('Pilih jenis proyek','Apa yang ingin Anda buat sekarang?');
    var grid=el('div','choices');
    grid.appendChild(card('Proyek Produk Iklan','Storyboard komersial untuk produk dan brand.',function(){project='ad';showAdModelChoice();},true));
    grid.appendChild(card('Cinematic Storyboard','Cerita pendek sinematik dengan ide yang dipilihkan AI.',function(){project='cinematic';loadIdeas();},true));
    root.appendChild(grid);
    bridge.updateModelContext('FlowStoryboard Pro: menu awal hanya menyediakan Proyek Produk Iklan dan Cinematic Storyboard.',{view:'project_home'});
    bridge.notifySize();
  }
  function addBack(){
    var b=el('button','back','← Kembali ke pilihan proyek');
    b.type='button';b.addEventListener('click',showHome);root.appendChild(b);
  }
  function showAdModelChoice(){
    root.innerHTML='';
    heading('Iklan Produk','Apakah iklan ingin menampilkan model manusia?');
    var grid=el('div','choices');
    grid.appendChild(card('Dengan model manusia','AI menentukan karakter yang sesuai. Referensi model yang sudah tersedia di chat akan dipakai otomatis.',function(){includeModel=true;confirmAd();},true));
    grid.appendChild(card('Tanpa model manusia','Fokus pada produk, detail, kemasan, dan suasana komersial.',function(){includeModel=false;confirmAd();}));
    root.appendChild(grid);
    addBack();
    bridge.updateModelContext('Pengguna memilih Proyek Produk Iklan. Langkah berikutnya hanya pilihan apakah iklan memakai model manusia atau tidak.',{view:'ad_model_choice'});
    bridge.notifySize();
  }
  function confirmAd(){
    var summary='Jenis: Produk Iklan • Model: '+(includeModel?'Dengan model manusia':'Tanpa model manusia')+
      ' • Referensi visual: dideteksi otomatis dari lampiran percakapan yang tersedia';
    showProductionChoices(summary,sendAd,showAdModelChoice);
  }
  async function sendAd(){
    setBusy(true,'Menyiapkan instruksi storyboard iklan...');
    var mcpParameters={
      projectType:'ad',
      includeModel:includeModel,
      visualStyleId:'01_cinematic_realistic',
      duration:selectedDuration,
      aspectRatio:selectedAspectRatio,
      voiceoverLanguage:'ID'
    };
    var prompt=[
      'Buatkan proyek PRODUCT ADVERTISEMENT untuk Fixprom FlowStoryboard Pro.',
      'Gunakan kuota model AI percakapan ini untuk menyusun hasil; jangan meminta parameter manual tambahan.',
      'Pilihan pengguna: '+(includeModel?'IKLAN DENGAN MODEL MANUSIA':'IKLAN TANPA MODEL MANUSIA')+'.',
      'AUTO REFERENCE DETECTION — TANPA LANGKAH UPLOAD / KONFIRMASI: periksa otomatis seluruh gambar yang sudah tersedia sebagai lampiran percakapan ini dengan native Vision. Jangan menanyakan apakah foto produk/model dilampirkan, jangan meminta pengguna mengunggah foto, dan jangan menampilkan instruksi upload sebagai langkah wizard.',
      'Jika gambar produk tersedia, petakan sebagai IMAGE_B / REF_PRODUCT_01 dan pertahankan bentuk fisik, kemasan, logo, label, warna, material, proporsi, serta tulisan asli yang benar-benar terlihat. Jika foto model tersedia dan includeModel=true, petakan sebagai IMAGE_A / REF_MODEL_01 dan pertahankan identitas wajah, rambut, warna kulit, proporsi tubuh, dan outfit yang terlihat. Untuk fashion, IMAGE_A adalah identitas wajah/model dan IMAGE_B adalah outfit/produk; aktifkan OUTFIT 3 QUARTER VIEW jika relevan.',
      'Jika tidak ada foto referensi di percakapan, lanjutkan tanpa bertanya: buat konsep visual produk/model original yang konsisten, nyatakan secara eksplisit bahwa konsep tersebut dibuat AI dan bukan representasi produk asli pengguna. Jangan mengarang klaim, logo, komposisi, label, atau spesifikasi seolah-olah berasal dari referensi.',
      'Identifikasi jenis produk otomatis dari gambar/konteks; jangan meminta nama brand, nama produk, fitur, kategori, atau CTA sebagai kolom manual.',
      'Jika produk fashion/apparel dan memakai model, aktifkan OUTFIT 3 QUARTER VIEW dan sematkan REF_OUTFIT_3QV_01 di Image JSON. Untuk productCategory, gunakan kode MCP 1 skincare, 2 F&B, 3 gadget, 4 fashion, 5 luxury, atau 6 SaaS sesuai hasil analisis.',
      'Parameter dasar yang dipilih lewat tombol widget untuk flowstoryboard_prepare_blueprint: '+JSON.stringify(mcpParameters)+'.',
      'Panggil flowstoryboard_prepare_blueprint dengan parameter tersebut setelah kategori produk dan referensi visual dikenali; tambahkan productCategory, imageARef/imageBRef, serta visionNotes jika tersedia. Jangan mengubah duration atau aspectRatio dari pilihan pengguna.',
      'Hasil akhir wajib lengkap: ringkasan konsep; Code Block 1 master Image JSON 9-panel; sembilan JSON gambar mandiri IMAGE_PANEL_01 sampai IMAGE_PANEL_09, masing-masing untuk generate still satu per satu; Code Block 2 master Video JSON; sembilan JSON image-to-video mandiri VIDEO_PANEL_01 sampai VIDEO_PANEL_09, satu untuk setiap still; prompt video per klip; strict negative prompts; self-validation report; dan panduan penggunaan. Setiap JSON panel harus memakai anchor_description yang sama persis, reference ID yang relevan, serta deskripsi dan slot waktu panelnya sendiri. Durasi setiap VIDEO_PANEL harus sama dengan durasi slot panel terkait dari blueprint; jangan mengulang voiceover master pada semua klip, distribusikan hanya baris voiceover yang memang jatuh pada slot panel tersebut. Panduan penggunaan wajib menjelaskan: salin JSON panel terkait ke Gemini, Google Flow, atau ChatGPT sambil melampirkan kembali foto produk dan foto model asli pada permintaan generate tersebut. Nama REF_/IMAGE_A/IMAGE_B hanya ID teks, bukan file gambar tertanam. Untuk image-to-video, gunakan hasil still panel yang sesuai sebagai source image dan tempel JSON VIDEO_PANEL dengan nomor yang sama. Jika menggunakan generator berbeda atau sesi baru, lampirkan ulang foto referensi asli. Pastikan detail produk, logo, tulisan kemasan, dan identitas model tidak direka jika gambar referensi tidak cukup jelas. Negative prompt memperkecil drift, tetapi tidak menjamin kecocokan piksel sempurna.'
    ].filter(Boolean).join('\\n');
    try{
      await bridge.updateModelContext(prompt,{
        view:'ad_generation',
        includeModel:includeModel,
        duration:selectedDuration,
        aspectRatio:selectedAspectRatio,
        mcpParameters:mcpParameters
      });
      await bridge.sendPrompt(prompt);
      setBusy(false,'Instruksi sudah dikirim ke ChatGPT untuk dibuatkan storyboard.');
    }catch(err){
      setBusy(false,(err&&err.message)||'Gagal mengirim instruksi. Coba lagi.');
    }
  }
  async function loadIdeas(){
    root.innerHTML='';
    heading('Cinematic Storyboard','AI akan menyiapkan beberapa ide cerita. Anda cukup memilih salah satunya.');
    var status=el('p','status','Sedang menyiapkan ide...');
    status.id='wizard-status';root.appendChild(status);
    var actions=el('div','actions');
    actions.appendChild(button('Kembali',showHome));
    root.appendChild(actions);
    bridge.notifySize();
    setBusy(true,'AI sedang memilih ide cerita...');
    try{
      var result=await bridge.callTool('generate_viral_ideas',{});
      ideas=result&&result.data&&Array.isArray(result.data.ideas)?result.data.ideas.slice(0,3):[];
      if(!ideas.length)throw new Error('AI belum menghasilkan ide. Silakan coba kembali.');
      renderIdeas();
    }catch(err){
      root.innerHTML='';
      heading('Ide belum tersedia','Terjadi kendala saat menyiapkan ide cerita.');
      root.appendChild(el('p','status',(err&&err.message)||'Silakan coba kembali.'));
      var retry=el('div','actions');
      retry.appendChild(button('Coba lagi',loadIdeas,'primary'));
      retry.appendChild(button('Kembali',showHome));
      root.appendChild(retry);
    }
    setBusy(false);
    bridge.notifySize();
  }
  function renderIdeas(){
    root.innerHTML='';
    heading('Pilih ide Cinematic Storyboard','Pilih satu kartu. Kategori dan topik tidak perlu diisi manual.');
    var grid=el('div','choices');
    ideas.forEach(function(idea,index){
      var title=idea.title||('Ide '+(index+1));
      var desc=[idea.hook,idea.premise].filter(Boolean).join(' — ');
      grid.appendChild(card(title,desc,function(){confirmCinematic(idea,index);},index===0));
    });
    root.appendChild(grid);
    addBack();
    bridge.updateModelContext('AI telah menyiapkan '+ideas.length+' ide Cinematic Storyboard. Pengguna akan memilih satu ide melalui tombol.',{view:'cinematic_ideas',ideas:ideas});
    bridge.notifySize();
  }
  function confirmCinematic(idea,index){
    var summary='Cinematic Storyboard • Ide dipilih: '+(idea.title||('Ide '+(index+1)))+
      ' • '+(idea.hook||idea.premise||'');
    showProductionChoices(summary,function(){sendCinematic(idea,index);},renderIdeas);
  }
  async function sendCinematic(idea,index){
    setBusy(true,'Menyiapkan instruksi storyboard...');
    var categoryId=idea.category||'relatable-animated';
    var mcpParameters={
      projectType:'cinematic',
      categoryId:categoryId,
      visualStyleId:'01_cinematic_realistic',
      duration:selectedDuration,
      aspectRatio:selectedAspectRatio,
      voiceoverLanguage:'ID'
    };
    var prompt=[
      'Buatkan CINEMATIC STORYBOARD melalui Fixprom FlowStoryboard Pro.',
      'Ide pilihan pengguna: '+JSON.stringify({title:idea.title||('Ide '+(index+1)),hook:idea.hook||'',premise:idea.premise||'',realWorldBasis:idea.realWorldBasis||'',category:categoryId}),
      'Jangan menanyakan kategori, topik, parameter teknis, atau input teks tambahan. Kategori ditentukan otomatis berdasarkan ide terpilih.',
      'Parameter dasar yang dipilih lewat tombol widget untuk flowstoryboard_prepare_blueprint: '+JSON.stringify(mcpParameters)+'.',
      'Panggil flowstoryboard_prepare_blueprint dengan parameter tersebut dan gunakan slot timeline serta negative prompts dari blueprint sebagai acuan. Jangan mengubah duration atau aspectRatio dari pilihan pengguna.',
      'Gunakan kuota model AI percakapan ini. Hasil akhir wajib lengkap: ringkasan cerita, hook, Image JSON 9-panel, Video JSON dengan sembilan slot waktu dari blueprint, prompt video per klip, negative prompts, self-validation report, dan panduan penggunaan.',
      'Buat narasi Bahasa Indonesia yang alami, hook langsung masuk konflik, dan pertahankan konsistensi karakter/lokasi di seluruh panel.'
    ].join('\\n');
    try{
      await bridge.updateModelContext(prompt,{
        view:'cinematic_generation',
        selectedIdea:idea,
        duration:selectedDuration,
        aspectRatio:selectedAspectRatio,
        mcpParameters:mcpParameters
      });
      await bridge.sendPrompt(prompt);
      setBusy(false,'Instruksi sudah dikirim ke ChatGPT untuk dibuatkan storyboard.');
    }catch(err){
      setBusy(false,(err&&err.message)||'Gagal mengirim instruksi. Coba lagi.');
    }
  }

  showHome();
})();
</script>
</body>
</html>`;
}
