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
.choice.primary{border-color:rgba(245,158,11,.5);background:#2b2419}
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
  var productPhoto = false;
  var modelPhoto = false;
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
  function setBusy(value,message){
    busy=value;
    var status=document.getElementById('wizard-status');
    if(status)status.textContent=message||'';
    root.querySelectorAll('button').forEach(function(b){b.disabled=value;});
  }
  function showHome(){
    project='';ideas=[];busy=false;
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
    grid.appendChild(card('Dengan model manusia','AI menentukan karakter yang sesuai. Tidak ada galeri model atau pemilihan model.',function(){includeModel=true;showAdPhotoChoice();},true));
    grid.appendChild(card('Tanpa model manusia','Fokus pada produk, detail, kemasan, dan suasana komersial.',function(){includeModel=false;showAdPhotoChoice();}));
    root.appendChild(grid);
    addBack();
    bridge.updateModelContext('Pengguna memilih Proyek Produk Iklan. Langkah berikutnya hanya pilihan apakah iklan memakai model manusia atau tidak.',{view:'ad_model_choice'});
    bridge.notifySize();
  }
  function showAdPhotoChoice(){
    root.innerHTML='';
    heading('Referensi produk','Lampirkan foto produk di chat sebelum memilih tombol pertama. AI akan membaca detail produk secara otomatis.');
    var grid=el('div','choices');
    grid.appendChild(card('Foto produk sudah dilampirkan','Gunakan gambar produk yang tersedia pada percakapan ini.',function(){productPhoto=true;showAdModelPhotoChoice();},true));
    grid.appendChild(card('Buat konsep iklan otomatis','Tidak memakai foto produk. AI akan membuat konsep produk visual yang sesuai konteks.',function(){productPhoto=false;showAdModelPhotoChoice();}));
    root.appendChild(grid);
    addBack();
    bridge.notifySize();
  }
  function showAdModelPhotoChoice(){
    if(!includeModel){modelPhoto=false;confirmAd();return;}
    root.innerHTML='';
    heading('Referensi model','Apakah Anda ingin memakai foto model sendiri? Pilihan model AI akan ditentukan otomatis, tanpa galeri.');
    var grid=el('div','choices');
    grid.appendChild(card('Gunakan foto model terlampir','Pakai wajah dan identitas visual dari foto yang sudah dilampirkan di chat.',function(){modelPhoto=true;confirmAd();},true));
    grid.appendChild(card('AI buat model otomatis','AI memilih karakter yang paling sesuai dengan iklan.',function(){modelPhoto=false;confirmAd();}));
    root.appendChild(grid);
    addBack();
    bridge.notifySize();
  }
  async function confirmAd(){
    root.innerHTML='';
    heading('Siap membuat iklan','Pilihan proyek sudah lengkap. Parameter teknis akan diatur otomatis.');
    var summary=el('div','note',
      'Jenis: Produk Iklan • Model: '+(includeModel?'Dengan model':'Tanpa model')+
      ' • Foto produk: '+(productPhoto?'Terlampir':'Konsep otomatis')+
      (includeModel?' • Referensi model: '+(modelPhoto?'Foto terlampir':'Dibuat AI'):''));
    root.appendChild(summary);
    var status=el('p','status','');
    status.id='wizard-status';root.appendChild(status);
    var actions=el('div','actions');
    actions.appendChild(button('Buat Storyboard Iklan',sendAd,'primary'));
    actions.appendChild(button('Kembali',showAdPhotoChoice));
    root.appendChild(actions);
    addBack();
    bridge.updateModelContext('Pilihan Iklan Produk: includeModel='+includeModel+', productPhotoAttached='+productPhoto+', modelPhotoAttached='+modelPhoto+'. Jangan meminta input parameter tambahan; gunakan default produksi.',{view:'ad_ready',includeModel:includeModel,productPhoto:productPhoto,modelPhoto:modelPhoto});
    bridge.notifySize();
  }
  async function sendAd(){
    setBusy(true,'Menyiapkan instruksi storyboard iklan...');
    var prompt=[
      'Buatkan proyek PRODUCT ADVERTISEMENT untuk Fixprom FlowStoryboard Pro.',
      'Gunakan kuota model AI percakapan ini untuk menyusun hasil; jangan meminta parameter tambahan.',
      'Pilihan pengguna: '+(includeModel?'IKLAN DENGAN MODEL MANUSIA':'IKLAN TANPA MODEL MANUSIA')+'.',
      'Foto produk tersedia pada lampiran percakapan: '+(productPhoto?'YA':'TIDAK; buat konsep produk secara otomatis berdasarkan konteks percakapan')+'.',
      includeModel?'Foto model sendiri tersedia pada lampiran percakapan: '+(modelPhoto?'YA; gunakan foto itu sebagai identitas visual model':'TIDAK; tentukan model yang sesuai secara otomatis, tanpa galeri model')+'.':'',
      'Periksa seluruh lampiran gambar yang tersedia di percakapan. Identifikasi jenis produk secara otomatis dari gambar/konteks. Jika produk fashion/apparel dan memakai model, aktifkan OUTFIT 3 QUARTER VIEW dan sematkan referensi REF_OUTFIT_3QV_01 ke Image JSON.',
      'Gunakan default teknis otomatis: gaya ultra-photorealistic cinematic (01_cinematic_realistic), durasi 15 detik, rasio 9:16, voiceover Bahasa Indonesia, CTA dibuat otomatis.',
      'Gunakan tool flowstoryboard_prepare_blueprint dengan projectType="ad", includeModel='+String(includeModel)+', duration="15s", visualStyleId="01_cinematic_realistic", aspectRatio="9:16", voiceoverLanguage="ID". Infer productCategory dari lampiran; gunakan kode 4 khusus fashion/apparel, dan kode kategori yang sesuai untuk jenis produk lain. Jangan menampilkan menu kategori atau galeri model kepada pengguna.',
      'Hasil akhir wajib lengkap: ringkasan konsep, Image JSON 9-panel, Video JSON, prompt video per klip, negative prompts, dan panduan penggunaan. Pastikan detail produk dan label tidak direka jika gambar referensi tidak cukup jelas.'
    ].filter(Boolean).join('\n');
    try{
      await bridge.updateModelContext(prompt,{view:'ad_generation',includeModel:includeModel,productPhotoAttached:productPhoto,modelPhotoAttached:modelPhoto});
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
      var result=await bridge.callTool('generate_viral_ideas',{
        topic:'Pilih sendiri ide video pendek paling menarik, relevan, dan realistis untuk audiens Indonesia. Variasikan tema kehidupan, fenomena sosial, dan pengalaman manusia; jangan minta topik dari pengguna.',
        category:'relatable-animated',
        count:3,
        tone:'edukatif-santai',
        targetAudience:'Gen Z dan Milenial Indonesia',
        duration:'15s'
      });
      ideas=result&&result.data&&Array.isArray(result.data.ideas)?result.data.ideas:[];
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
  async function confirmCinematic(idea,index){
    root.innerHTML='';
    heading('Siap membuat Cinematic Storyboard','AI akan mengembangkan ide yang dipilih menjadi storyboard 9 panel.');
    root.appendChild(el('div','note',(idea.title||('Ide '+(index+1)))+' • '+(idea.hook||idea.premise||'')));
    var status=el('p','status','');
    status.id='wizard-status';root.appendChild(status);
    var actions=el('div','actions');
    actions.appendChild(button('Buat Cinematic Storyboard',function(){sendCinematic(idea,index);},'primary'));
    actions.appendChild(button('Pilih ide lain',renderIdeas));
    root.appendChild(actions);
    addBack();
    bridge.notifySize();
  }
  async function sendCinematic(idea,index){
    setBusy(true,'Menyiapkan instruksi storyboard...');
    var prompt=[
      'Buatkan CINEMATIC STORYBOARD melalui Fixprom FlowStoryboard Pro.',
      'Ide pilihan pengguna: '+JSON.stringify({title:idea.title||('Ide '+(index+1)),hook:idea.hook||'',premise:idea.premise||'',realWorldBasis:idea.realWorldBasis||'',category:idea.category||'relatable-animated'}),
      'Jangan menanyakan kategori, topik, parameter teknis, atau input teks tambahan. Kategori ditentukan otomatis berdasarkan ide terpilih.',
      'Gunakan kuota model AI percakapan ini. Gunakan flowstoryboard_prepare_blueprint untuk menyusun blueprint deterministik dengan projectType="cinematic", categoryId sesuai ide, visualStyleId="01_cinematic_realistic", duration="15s", aspectRatio="9:16", voiceoverLanguage="ID".',
      'Hasil akhir wajib lengkap: ringkasan cerita, hook, Image JSON 9-panel, Video JSON, prompt video per klip, negative prompts, dan panduan penggunaan. Buat narasi Bahasa Indonesia yang alami, hook langsung masuk konflik, dan pertahankan konsistensi karakter/lokasi di seluruh panel.'
    ].join('\n');
    try{
      await bridge.updateModelContext(prompt,{view:'cinematic_generation',selectedIdea:idea});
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
