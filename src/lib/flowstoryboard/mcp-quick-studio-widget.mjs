/**
 * Fixprom FlowStoryboard-Pro v2.7 — Interactive 3-Click Guided MCP App Widget
 * (`ui://widget/flowstoryboard-quick-studio.html` · `text/html;profile=mcp-app`)
 *
 * Compatible with ChatGPT Connectors / Apps SDK (`window.openai`) and Claude MCP Apps (`io.modelcontextprotocol/ui`).
 * Implements:
 *   - Click 1: Pick 1 of 6 Top-Level Category Groups
 *   - Click 2: Pick Specific Category (5–10 buttons) + 1-Click Credit Mode (3 Credits JSON vs 15 Credits Photo+Render)
 *   - Smart Auto-Defaults: Automatically selects best Visual Style + 2 1-click Matched Alternatives, 15s, 9:16, Auto Camera, ID/NONE Voice
 *   - Optional Expandable Drawer ("⚙️ Ubah Parameter"): 1-click pills for Duration, Ratio, Camera Mode, Language, Dialogue Format, & 12 Video AI Engines
 *   - Click 3: Generate Ideas (1–5) or Generate Storyboard Directly!
 */

import { buildMcpAppBridgeSnippet } from './mcp-app-bridge.mjs';
import {
  MCP_CATEGORY_GROUPS,
  MCP_CATEGORY_STYLE_MAP,
  MCP_PRODUCT_AD_SUBCATEGORIES,
  MCP_TARGET_VIDEO_MODELS,
} from './mcp-quick-pick-catalog.mjs';
import { SILENT_BY_DEFAULT_CATEGORIES } from './category-defaults.mjs';
import { TIME_TRAVEL_LOCATIONS } from '../../data/time-travel-locations.mjs';

export const MCP_QUICK_STUDIO_URI = 'ui://widget/flowstoryboard-quick-studio.html';
export const MCP_QUICK_STUDIO_MIME = 'text/html;profile=mcp-app';

export function getMcpQuickStudioToolMeta(
  invoking = 'Menyiapkan menu 1-klik FlowStoryboard Pro...',
  invoked = 'Menu interaktif 3-klik FlowStoryboard Pro siap'
) {
  return {
    ui: { resourceUri: MCP_QUICK_STUDIO_URI, visibility: ['model', 'app'] },
    'openai/outputTemplate': MCP_QUICK_STUDIO_URI,
    'openai/widgetAccessible': true,
    'openai/toolInvocation/invoking': invoking,
    'openai/toolInvocation/invoked': invoked,
  };
}

export function buildMcpQuickStudioHtml({ categories = [], styles = [], models = [] } = {}) {
  const safeJson = (val) => JSON.stringify(val).replace(/<\//g, '<\\/');

  const payloadJson = safeJson({
    groups: MCP_CATEGORY_GROUPS,
    productSubcats: MCP_PRODUCT_AD_SUBCATEGORIES,
    styleRecMap: MCP_CATEGORY_STYLE_MAP,
    silentCats: [...SILENT_BY_DEFAULT_CATEGORIES],
    videoModels: MCP_TARGET_VIDEO_MODELS,
    timeTravelPresets: TIME_TRAVEL_LOCATIONS.slice(0, 12).map((loc) => ({
      id: loc.id,
      title: loc.titleId,
      era: loc.eraBadge,
    })),
    categories,
    styles,
    models,
  });

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fixprom FlowStoryboard Pro — Studio 3-Klik</title>
<style>
:root{color-scheme:light dark;--bg:#faf8f5;--card:#ffffff;--subtle:#f3efe8;--line:#e2dcd1;--ink:#181715;--muted:#68635a;--accent:#b85d14;--accent-bg:#fdf4eb;--emerald:#0f766e;--emerald-bg:#ecfdf5}
@media(prefers-color-scheme:dark){:root{--bg:#141416;--card:#1d1d21;--subtle:#26262c;--line:#36363f;--ink:#f5f4f0;--muted:#a6a39c;--accent:#f59e0b;--accent-bg:#2e2416;--emerald:#34d399;--emerald-bg:#132a24}}
*{box-sizing:border-box}
body{margin:0;padding:12px;background:var(--bg);color:var(--ink);font:13.5px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif}
main{max-width:720px;margin:0 auto;border:1px solid var(--line);border-radius:18px;background:var(--card);overflow:hidden}
header{padding:14px 16px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:10px}
.brand{font-size:14.5px;font-weight:750}
.sub{font-size:11.5px;color:var(--muted);margin-top:2px}
.steps-bar{display:flex;gap:6px;padding:10px 16px;background:var(--subtle);border-bottom:1px solid var(--line);font-size:11.5px;font-weight:650;flex-wrap:wrap}
.step-pill{padding:4px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--muted)}
.step-pill.active{border-color:var(--accent);background:var(--accent-bg);color:var(--accent)}
.step-pill.done{border-color:var(--emerald);color:var(--emerald)}
#qs-body{padding:16px;display:grid;gap:14px}
h2{margin:0;font-size:14px;font-weight:700}
.hint{margin:2px 0 0;font-size:12px;color:var(--muted)}
.grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.card-btn{display:grid;gap:3px;align-content:start;padding:11px 12px;border-radius:13px;border:1px solid var(--line);background:var(--subtle);color:var(--ink);text-align:left;cursor:pointer;transition:border-color .15s,background .15s}
.card-btn:hover{border-color:var(--accent)}
.card-btn[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-bg);box-shadow:inset 0 0 0 1px var(--accent)}
.card-btn strong{font-size:13px;line-height:1.3}
.card-btn small{font-size:11.5px;color:var(--muted);line-height:1.35}
.auto-box{padding:12px 13px;border-radius:13px;border:1px solid var(--emerald);background:var(--emerald-bg);display:grid;gap:8px}
.auto-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.auto-title{font-size:12px;font-weight:750;color:var(--emerald)}
.pills{display:flex;flex-wrap:wrap;gap:6px}
.pill{padding:6px 11px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:11.5px;font-weight:600;cursor:pointer}
.pill:hover{border-color:var(--accent)}
.pill[aria-pressed="true"]{border-color:var(--accent);background:var(--accent);color:#fff}
.drawer{padding:12px;border-radius:13px;border:1px solid var(--line);background:var(--subtle);display:grid;gap:11px}
.field-label{font-size:11.5px;font-weight:700;margin-bottom:5px;display:block}
.text-inp{width:100%;padding:8px 11px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit}
.actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding-top:4px}
.btn-primary{padding:10px 16px;border-radius:11px;border:0;background:var(--accent);color:#fff;font-size:13px;font-weight:700;cursor:pointer}
.btn-secondary{padding:9px 13px;border-radius:11px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:12.5px;font-weight:650;cursor:pointer}
.btn-link{background:none;border:0;color:var(--accent);font-size:12px;font-weight:650;cursor:pointer;padding:0;text-decoration:underline}
.status-msg{font-size:12px;color:var(--emerald);font-weight:600}
@media(max-width:520px){.grid-2{grid-template-columns:1fr}}
</style>
</head>
<body>
<main id="qs-root">
  <header>
    <div>
      <div class="brand">⚡ Fixprom FlowStoryboard Pro</div>
      <div class="sub">Pilih kategori dalam 3 klik • Gaya Visual &amp; kamera terisi otomatis</div>
    </div>
    <button type="button" class="btn-secondary" id="qs-reset-btn">Ulangi</button>
  </header>
  <div class="steps-bar" id="qs-steps"></div>
  <section id="qs-body" aria-live="polite"></section>
</main>
<script>
${buildMcpAppBridgeSnippet()}
(function(){
  var DATA = ${payloadJson};
  var bodyEl = document.getElementById('qs-body');
  var stepsEl = document.getElementById('qs-steps');
  var resetBtn = document.getElementById('qs-reset-btn');

  var state = {
    step: 1,
    groupId: '',
    categoryId: '',
    productSubId: '4',
    includeModel: true,
    modelId: 'custom_upload',
    useReferenceBundle: false,
    visualStyleId: '01_cinematic_realistic',
    showAllStyles: false,
    showAdvanced: false,
    duration: '15s',
    aspectRatio: '9:16',
    cameraMode: 'auto',
    dialogLanguage: 'indonesian',
    dialogueMode: 'auto',
    ideaCount: 3,
    targetModel: 'universal-neutral',
    timeTravelLocationId: '',
    topicText: '',
    ideas: [],
    busy: false,
    statusText: ''
  };

  var bridge = initFixpromMcpBridge('FlowStoryboard Quick Studio v2.7', function(merged){
    var out = (merged && merged.toolOutput) || {};
    if (Array.isArray(out.categories) && out.categories.length) DATA.categories = out.categories;
    if (Array.isArray(out.styles) && out.styles.length) DATA.styles = out.styles;
    if (Array.isArray(out.models) && out.models.length) DATA.models = out.models;
    render();
  });

  function el(tag, cls, text){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function getStyleName(styleId){
    for (var i = 0; i < DATA.styles.length; i++){
      if (DATA.styles[i].id === styleId) return DATA.styles[i].name;
    }
    return styleId.replace(/^\\d+_/, '').replace(/_/g, ' ');
  }

  function getCategoryName(catId){
    for (var i = 0; i < DATA.categories.length; i++){
      if (DATA.categories[i].id === catId) return DATA.categories[i].name;
    }
    return catId;
  }

  function applySmartDefaultsForSelection(){
    var isSilent = DATA.silentCats.indexOf(state.categoryId) !== -1;
    state.dialogLanguage = isSilent ? 'none' : 'indonesian';
    state.dialogueMode = 'auto';
    state.cameraMode = 'auto';
    state.duration = '15s';
    state.aspectRatio = '9:16';
    state.showAllStyles = false;

    if (state.groupId === 'commercial_ad' && state.categoryId === 'product-story'){
      for (var i = 0; i < DATA.productSubcats.length; i++){
        if (DATA.productSubcats[i].id === state.productSubId){
          state.visualStyleId = DATA.productSubcats[i].styleId;
          return;
        }
      }
    }
    var rec = DATA.styleRecMap[state.categoryId];
    state.visualStyleId = rec ? rec.styleId : '01_cinematic_realistic';
  }

  function getCurrentRecommendation(){
    if (state.groupId === 'commercial_ad' && state.categoryId === 'product-story'){
      for (var i = 0; i < DATA.productSubcats.length; i++){
        if (DATA.productSubcats[i].id === state.productSubId) return DATA.productSubcats[i];
      }
    }
    return DATA.styleRecMap[state.categoryId] || {
      styleId: '01_cinematic_realistic',
      alternatives: ['10_documentary_realism', '15_ugc_handheld'],
      reason: 'Sinematografi realistis tajam sesuai kategori.'
    };
  }

  function syncContext(){
    var summary = 'Pilihan Quick Studio Fixprom: group=' + state.groupId +
      ', categoryId=' + state.categoryId +
      (state.categoryId === 'product-story' ? ', productCategory=' + state.productSubId + ', includeModel=' + state.includeModel : '') +
      ', useReferenceBundle=' + state.useReferenceBundle +
      ', visualStyleId=' + state.visualStyleId +
      ', duration=' + state.duration +
      ', aspectRatio=' + state.aspectRatio +
      ', cameraMode=' + state.cameraMode +
      ', dialogLanguage=' + state.dialogLanguage +
      ', dialogueMode=' + state.dialogueMode +
      ', targetModel=' + state.targetModel;
    bridge.updateModelContext(summary, state);
  }

  function renderSteps(){
    stepsEl.innerHTML = '';
    var items = [
      { n: 1, label: '1. Kelompok Konten' },
      { n: 2, label: '2. Kategori & Mode Kredit' },
      { n: 3, label: '3. Konfirmasi & Generate' }
    ];
    items.forEach(function(it){
      var cls = 'step-pill' + (state.step === it.n ? ' active' : state.step > it.n ? ' done' : '');
      stepsEl.appendChild(el('span', cls, it.label));
    });
  }

  function renderStep1(){
    bodyEl.appendChild(el('h2', '', 'Klik 1 Kelompok Konten yang Ingin Dibuat'));
    bodyEl.appendChild(el('p', 'hint', 'Tidak perlu mengetik parameter manual—cukup klik kartu kelompok di bawah ini.'));
    var grid = el('div', 'grid-2');
    DATA.groups.forEach(function(g){
      var b = el('button', 'card-btn');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(state.groupId === g.id));
      b.appendChild(el('strong', '', g.icon + ' ' + g.title));
      b.appendChild(el('small', '', g.shortDesc));
      b.addEventListener('click', function(){
        state.groupId = g.id;
        state.categoryId = g.isCommercialGroup ? 'product-story' : g.categoryIds[0];
        state.step = 2;
        applySmartDefaultsForSelection();
        render();
      });
      grid.appendChild(b);
    });
    bodyEl.appendChild(grid);
  }

  function renderStep2(){
    var grp = DATA.groups.filter(function(g){ return g.id === state.groupId; })[0] || DATA.groups[0];
    var backBtn = el('button', 'btn-link', '← Ganti Kelompok Konten');
    backBtn.type = 'button';
    backBtn.addEventListener('click', function(){ state.step = 1; render(); });
    bodyEl.appendChild(backBtn);

    bodyEl.appendChild(el('h2', '', grp.icon + ' Pilih Kategori di ' + grp.title));

    var catGrid = el('div', 'grid-2');
    if (grp.isCommercialGroup){
      DATA.productSubcats.forEach(function(sub){
        var isSel = state.categoryId === 'product-story' && state.productSubId === sub.id;
        var b = el('button', 'card-btn');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(isSel));
        b.appendChild(el('strong', '', sub.name));
        b.appendChild(el('small', '', sub.desc));
        b.addEventListener('click', function(){
          state.categoryId = 'product-story';
          state.productSubId = sub.id;
          applySmartDefaultsForSelection();
          state.step = 3;
          render();
        });
        catGrid.appendChild(b);
      });
      var affBtn = el('button', 'card-btn');
      affBtn.type = 'button';
      affBtn.setAttribute('aria-pressed', String(state.categoryId === 'affiliate-marketing'));
      affBtn.appendChild(el('strong', '', 'Affiliate & Review Jujur TikTok/Shopee'));
      affBtn.appendChild(el('small', '', 'Format UGC spill jujur & bukti pakai nyata'));
      affBtn.addEventListener('click', function(){
        state.categoryId = 'affiliate-marketing';
        applySmartDefaultsForSelection();
        state.step = 3;
        render();
      });
      catGrid.appendChild(affBtn);
    } else {
      grp.categoryIds.forEach(function(cid){
        var b = el('button', 'card-btn');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(state.categoryId === cid));
        var rec = DATA.styleRecMap[cid];
        b.appendChild(el('strong', '', getCategoryName(cid)));
        b.appendChild(el('small', '', 'Gaya otomatis: ' + getStyleName(rec ? rec.styleId : '01_cinematic_realistic')));
        b.addEventListener('click', function(){
          state.categoryId = cid;
          applySmartDefaultsForSelection();
          state.step = 3;
          render();
        });
        catGrid.appendChild(b);
      });
    }
    bodyEl.appendChild(catGrid);
  }

  function addPillGroup(container, labelText, options, currentVal, onPick){
    var wrap = el('div', '');
    wrap.appendChild(el('span', 'field-label', labelText));
    var row = el('div', 'pills');
    options.forEach(function(opt){
      var p = el('button', 'pill', opt.label);
      p.type = 'button';
      p.setAttribute('aria-pressed', String(String(currentVal) === String(opt.value)));
      p.addEventListener('click', function(){ onPick(opt.value); render(); });
      row.appendChild(p);
    });
    wrap.appendChild(row);
    container.appendChild(wrap);
  }

  function renderStep3(){
    var backBtn = el('button', 'btn-link', '← Kembali ke Pilihan Kategori');
    backBtn.type = 'button';
    backBtn.addEventListener('click', function(){ state.step = 2; state.ideas = []; render(); });
    bodyEl.appendChild(backBtn);

    var rec = getCurrentRecommendation();
    var titleLabel = state.categoryId === 'product-story'
      ? 'Iklan Produk — ' + rec.name
      : getCategoryName(state.categoryId);

    bodyEl.appendChild(el('h2', '', '✅ Siap Eksekusi: ' + titleLabel));

    // Mode Kredit 1-Klik (3 Kredit vs 15 Kredit)
    var creditWrap = el('div', 'grid-2');
    var c3 = el('button', 'card-btn');
    c3.type = 'button';
    c3.setAttribute('aria-pressed', String(!state.useReferenceBundle));
    c3.appendChild(el('strong', '', '⚡ 3 Kredit — Prompt JSON Cepat'));
    c3.appendChild(el('small', '', 'Semua kategori • Naskah + Image JSON + Video JSON siap copy-paste'));
    c3.addEventListener('click', function(){ state.useReferenceBundle = false; render(); });

    var c15 = el('button', 'card-btn');
    c15.type = 'button';
    c15.setAttribute('aria-pressed', String(state.useReferenceBundle));
    c15.appendChild(el('strong', '', '🖼️ 15 Kredit — Foto Referensi + Render Visual'));
    c15.appendChild(el('small', '', 'Kunci foto model/produk di chat + render gambar storyboard otomatis'));
    c15.addEventListener('click', function(){ state.useReferenceBundle = true; render(); });
    creditWrap.appendChild(c3);
    creditWrap.appendChild(c15);
    bodyEl.appendChild(creditWrap);

    if (state.categoryId === 'product-story'){
      addPillGroup(bodyEl, 'Mode Talent Iklan Produk', [
        { value: 'true', label: '👤 Dengan Model Manusia' + (state.productSubId === '4' ? ' (Auto OUTFIT 3QV)' : '') },
        { value: 'false', label: '📦 Tanpa Model (Fokus Produk)' }
      ], String(state.includeModel), function(v){ state.includeModel = v === 'true'; });
    }

    if (state.useReferenceBundle && DATA.models.length > 0 && state.includeModel){
      var modelOpts = [{ value: 'custom_upload', label: '📸 Pakai Foto Model di Chat (IMAGE_A)' }]
        .concat(DATA.models.map(function(m){ return { value: m.id, label: m.id + ' · ' + m.label + (m.hijab ? ' (Hijab)' : '') }; }));
      addPillGroup(bodyEl, 'Pilih Referensi Model (IMAGE_A)', modelOpts, state.modelId, function(v){ state.modelId = v; });
    }

    if (state.categoryId === 'time-travel' && DATA.timeTravelPresets.length > 0){
      var ttOpts = [{ value: '', label: '🎲 Acak Sejarah Nusantara & Dunia' }]
        .concat(DATA.timeTravelPresets.slice(0, 6).map(function(loc){ return { value: loc.id, label: loc.title }; }));
      addPillGroup(bodyEl, 'Lokasi Riset Time Travel (1-Klik)', ttOpts, state.timeTravelLocationId, function(v){ state.timeTravelLocationId = v; });
    }

    // Auto-Default Box + 2 Matched Visual Style Alternatives
    var autoBox = el('div', 'auto-box');
    var autoHead = el('div', 'auto-head');
    autoHead.appendChild(el('span', 'auto-title', '✨ Parameter Otomatis Terbaik (Siap Langsung Klik Generate)'));
    var advToggle = el('button', 'btn-link', state.showAdvanced ? 'Tutup Ubah Parameter ▲' : '⚙️ Ubah Parameter (Opsional) ▼');
    advToggle.type = 'button';
    advToggle.addEventListener('click', function(){ state.showAdvanced = !state.showAdvanced; render(); });
    autoHead.appendChild(advToggle);
    autoBox.appendChild(autoHead);

    autoBox.appendChild(el('div', 'hint',
      'Gaya: ' + getStyleName(state.visualStyleId) +
      ' • Durasi: ' + state.duration +
      ' • Rasio: ' + state.aspectRatio +
      ' • Kamera: ' + state.cameraMode +
      ' • Bahasa: ' + state.dialogLanguage +
      ' • Engine: ' + state.targetModel
    ));

    var styleQuickRow = el('div', 'pills');
    var recStyleIds = [rec.styleId].concat(rec.alternatives || []);
    recStyleIds.forEach(function(sid, idx){
      var p = el('button', 'pill', (idx === 0 ? '⭐ Rekomendasi: ' : 'Alternatif: ') + getStyleName(sid));
      p.type = 'button';
      p.setAttribute('aria-pressed', String(state.visualStyleId === sid));
      p.addEventListener('click', function(){ state.visualStyleId = sid; render(); });
      styleQuickRow.appendChild(p);
    });
    var moreStylesBtn = el('button', 'pill', state.showAllStyles ? 'Sembunyikan 26 Gaya' : '+ Pilih dari 26 Gaya');
    moreStylesBtn.type = 'button';
    moreStylesBtn.addEventListener('click', function(){ state.showAllStyles = !state.showAllStyles; render(); });
    styleQuickRow.appendChild(moreStylesBtn);
    autoBox.appendChild(styleQuickRow);

    if (state.showAllStyles && DATA.styles.length > 0){
      var allStyleRow = el('div', 'pills');
      DATA.styles.forEach(function(s){
        var sp = el('button', 'pill', s.name);
        sp.type = 'button';
        sp.setAttribute('aria-pressed', String(state.visualStyleId === s.id));
        sp.addEventListener('click', function(){ state.visualStyleId = s.id; render(); });
        allStyleRow.appendChild(sp);
      });
      autoBox.appendChild(allStyleRow);
    }
    bodyEl.appendChild(autoBox);

    // Optional Expandable Advanced Parameters (1-Click Pills)
    if (state.showAdvanced){
      var drawer = el('div', 'drawer');
      addPillGroup(drawer, 'Durasi Video', [
        { value: '5s', label: '5 Detik' },
        { value: '10s', label: '10 Detik' },
        { value: '15s', label: '15 Detik (Default)' },
        { value: '30s', label: '30 Detik' },
        { value: '60s', label: '60 Detik' }
      ], state.duration, function(v){ state.duration = v; });

      addPillGroup(drawer, 'Target Platform & Rasio', [
        { value: '9:16', label: 'TikTok / Reels / Shorts (9:16)' },
        { value: '16:9', label: 'YouTube Widescreen (16:9)' },
        { value: '1:1', label: 'Feed Square (1:1)' },
        { value: '4:5', label: 'Feed Portrait (4:5)' }
      ], state.aspectRatio, function(v){ state.aspectRatio = v; });

      addPillGroup(drawer, 'Mode Kamera & Interaksi', [
        { value: 'auto', label: 'Otomatis Sesuai Kategori' },
        { value: 'vlog_host', label: 'VLOG Host Pegang Kamera' },
        { value: 'first_person_pov', label: 'First-Person POV Mata Kamera' },
        { value: 'cinematic_third_person', label: 'Sinematik Multi-Angle' }
      ], state.cameraMode, function(v){ state.cameraMode = v; });

      addPillGroup(drawer, 'Bahasa Dialog & Narasi', [
        { value: 'indonesian', label: 'Bahasa Indonesia' },
        { value: 'english', label: 'English' },
        { value: 'javanese', label: 'Bahasa Jawa' },
        { value: 'sundanese', label: 'Bahasa Sunda' },
        { value: 'mixed', label: 'Campuran (ID+EN)' },
        { value: 'none', label: 'Tanpa Voiceover (SFX Saja)' }
      ], state.dialogLanguage, function(v){ state.dialogLanguage = v; });

      if (state.dialogLanguage !== 'none'){
        addPillGroup(drawer, 'Format Dialog & Suara', [
          { value: 'auto', label: 'Otomatis' },
          { value: 'character_dialogue', label: 'Dialog Antar Karakter' },
          { value: 'narration', label: 'Narasi Pencerita' }
        ], state.dialogueMode, function(v){ state.dialogueMode = v; });
      }

      addPillGroup(drawer, 'Jumlah Ide AI (1 Ide = 1 Kredit)', [
        { value: 1, label: '1 Ide (1 Kredit)' },
        { value: 2, label: '2 Ide (2 Kredit)' },
        { value: 3, label: '3 Ide (3 Kredit)' },
        { value: 5, label: '5 Ide (5 Kredit)' }
      ], state.ideaCount, function(v){ state.ideaCount = Number(v); });

      addPillGroup(drawer, 'Target Model AI Video (12 Engine)', DATA.videoModels.map(function(m){
        return { value: m.id, label: m.label };
      }), state.targetModel, function(v){ state.targetModel = v; });

      bodyEl.appendChild(drawer);
    }

    // Optional single-line topic/product hint
    var topicWrap = el('div', '');
    topicWrap.appendChild(el('span', 'field-label', state.categoryId === 'product-story' ? 'Nama Produk / Brand (Opsional — atau lampirkan foto produk di chat)' : 'Topik Singkat (Opsional — kosongkan jika ingin AI pilihkan otomatis)'));
    var inp = el('input', 'text-inp');
    inp.type = 'text';
    inp.placeholder = state.categoryId === 'product-story' ? 'Contoh: Serum Vitamin C GlowSkin...' : 'Kosongkan untuk ide otomatis atau tulis 1 kalimat singkat...';
    inp.value = state.topicText;
    inp.addEventListener('input', function(ev){ state.topicText = ev.target.value; });
    topicWrap.appendChild(inp);
    bodyEl.appendChild(topicWrap);

    if (state.ideas.length > 0){
      bodyEl.appendChild(el('h2', '', '💡 Pilih 1 Ide untuk Langsung Dijadikan Storyboard'));
      var ideaGrid = el('div', 'grid-2');
      state.ideas.forEach(function(idea){
        var ib = el('button', 'card-btn');
        ib.type = 'button';
        ib.appendChild(el('strong', '', idea.title || 'Ide Viral'));
        ib.appendChild(el('small', '', idea.hook || idea.premise || ''));
        ib.addEventListener('click', function(){ submitStoryboard(idea); });
        ideaGrid.appendChild(ib);
      });
      bodyEl.appendChild(ideaGrid);
    }

    var actRow = el('div', 'actions');
    var genSbBtn = el('button', 'btn-primary', state.useReferenceBundle ? '🚀 Susun Storyboard + Render Visual (15 Kredit)' : '🚀 Susun Storyboard Sekarang (3 Kredit)');
    genSbBtn.type = 'button';
    genSbBtn.disabled = state.busy;
    genSbBtn.addEventListener('click', function(){ submitStoryboard(null); });
    actRow.appendChild(genSbBtn);

    var genIdeasBtn = el('button', 'btn-secondary', '💡 Cari ' + state.ideaCount + ' Ide Konten Dulu (' + state.ideaCount + ' Kredit)');
    genIdeasBtn.type = 'button';
    genIdeasBtn.disabled = state.busy;
    genIdeasBtn.addEventListener('click', fetchIdeasInsideWidget);
    actRow.appendChild(genIdeasBtn);
    bodyEl.appendChild(actRow);

    if (state.statusText){
      bodyEl.appendChild(el('div', 'status-msg', state.statusText));
    }
  }

  async function fetchIdeasInsideWidget(){
    state.busy = true;
    state.statusText = 'Sedang men-generate ' + state.ideaCount + ' ide viral...';
    render();
    try {
      var res = await bridge.callTool('generate_viral_ideas', {
        category: state.categoryId,
        topic: state.topicText || undefined,
        count: state.ideaCount,
        duration: state.duration,
        cameraMode: state.cameraMode,
        dialogLanguage: state.dialogLanguage,
        dialogueMode: state.dialogueMode,
        targetModel: state.targetModel,
        timeTravelLocationId: state.categoryId === 'time-travel' ? state.timeTravelLocationId : undefined
      });
      var list = (res && res.data && Array.isArray(res.data.ideas)) ? res.data.ideas : [];
      state.ideas = list.slice(0, state.ideaCount);
      state.statusText = state.ideas.length ? 'Pilih salah satu kartu ide di atas untuk langsung menyusun storyboard!' : 'Ide siap dikirim lewat chat.';
    } catch (err) {
      await sendPromptToHost('generate_ideas', null);
      return;
    }
    state.busy = false;
    render();
  }

  async function submitStoryboard(pickedIdea){
    await sendPromptToHost('generate_storyboard', pickedIdea);
  }

  async function sendPromptToHost(mode, pickedIdea){
    state.busy = true;
    state.statusText = 'Mengirim pilihan terstruktur ke asisten AI...';
    render();
    var voCode = state.dialogLanguage === 'none' ? 'NONE' : state.dialogLanguage === 'english' ? 'EN' : 'ID';
    var params = {
      projectType: (state.categoryId === 'product-story' || state.categoryId === 'affiliate-marketing') ? 'ad' : 'cinematic',
      categoryId: state.categoryId,
      productCategory: state.categoryId === 'product-story' ? state.productSubId : undefined,
      includeModel: state.categoryId === 'product-story' ? state.includeModel : true,
      modelId: state.useReferenceBundle ? state.modelId : 'none',
      useReferenceBundle: state.useReferenceBundle,
      renderImage: state.useReferenceBundle,
      visualStyleId: state.visualStyleId,
      duration: state.duration,
      aspectRatio: state.aspectRatio,
      cameraMode: state.cameraMode,
      voiceoverLanguage: voCode,
      dialogLanguage: state.dialogLanguage,
      dialogueMode: state.dialogueMode,
      targetModel: state.targetModel,
      timeTravelLocationId: state.categoryId === 'time-travel' && state.timeTravelLocationId ? state.timeTravelLocationId : undefined,
      ideaTitle: pickedIdea ? pickedIdea.title : (state.topicText || undefined),
      premise: pickedIdea ? (pickedIdea.hook + ' ' + pickedIdea.premise) : (state.topicText || undefined)
    };

    var prompt = mode === 'generate_ideas'
      ? 'Panggil generate_viral_ideas dengan parameter pilihan tombol saya berikut tanpa menanyakan ulang parameter: ' + JSON.stringify({
          category: state.categoryId,
          topic: state.topicText || undefined,
          count: state.ideaCount,
          duration: state.duration,
          cameraMode: state.cameraMode,
          dialogLanguage: state.dialogLanguage,
          dialogueMode: state.dialogueMode,
          targetModel: state.targetModel
        })
      : 'Susun storyboard lengkap Fixprom FlowStoryboard Pro sekarang menggunakan parameter pilihan tombol saya (jangan menanyakan ulang parameter apa pun; periksa otomatis foto IMAGE_B / IMAGE_A di lampiran chat jika ada): ' + JSON.stringify(params);

    try {
      await bridge.updateModelContext(prompt, params);
      await bridge.sendPrompt(prompt);
      state.statusText = '✅ Pilihan terkirim! Asisten AI sedang menyusun hasil di bawah.';
    } catch (err) {
      state.statusText = (err && err.message) || 'Salin pilihan ini ke chat: ' + JSON.stringify(params);
    }
    state.busy = false;
    render();
  }

  resetBtn.addEventListener('click', function(){
    state.step = 1;
    state.groupId = '';
    state.ideas = [];
    state.statusText = '';
    render();
  });

  function render(){
    renderSteps();
    bodyEl.innerHTML = '';
    if (state.step === 1) renderStep1();
    else if (state.step === 2) renderStep2();
    else renderStep3();
    syncContext();
    bridge.notifySize();
  }

  render();
})();
</script>
</body>
</html>`;
}
