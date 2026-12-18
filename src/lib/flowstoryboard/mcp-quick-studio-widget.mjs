import { choices, profiles, fallback, common, persistent, episodeOptions } from '../creative-brief.mjs';
/**
 * Fixprom FlowStoryboard-Pro v2.7 — Interactive Grouped 24-Category Quick Studio MCP App Widget
 * (`ui://widget/flowstoryboard-quick-studio.html` · `text/html;profile=mcp-app`)
 *
 * Compatible with ChatGPT Connectors / Apps SDK (`window.openai`) and Claude MCP Apps (`io.modelcontextprotocol/ui`).
 * Implements:
 *   - Screen 1: Displays ALL 24 Official Fixprom Categories neatly grouped under 6 Category Groups
 *               (with quick group filter pills + "Semua Kategori" default view + search box — NEVER auto-skips to 1 category!)
 *   - Screen 2: Opens ONLY after user clicks 1 of the 24 categories -> pre-fills Smart Auto-Defaults
 *               (Best Visual Style + 2 1-click Matched Alternatives, 15s, 9:16, Auto Camera, ID/NONE Voice, 3 vs 15 Credits)
 *               + Optional Expandable Drawer ("⚙️ Ubah Parameter") + 1-click Generate!
 */

import { buildMcpAppBridgeSnippet } from './mcp-app-bridge.mjs';
import {
  MCP_ALL_24_CATEGORIES,
  visibleMcpGroups,
  MCP_CATEGORY_STYLE_MAP,
  MCP_PRODUCT_AD_SUBCATEGORIES,
  MCP_TARGET_VIDEO_MODELS,
} from './mcp-quick-pick-catalog.mjs';
import { SILENT_BY_DEFAULT_CATEGORIES } from './category-defaults.mjs';
import { TIME_TRAVEL_LOCATIONS } from '../../data/time-travel-locations.mjs';

export const MCP_QUICK_STUDIO_URI = 'ui://widget/flowstoryboard-quick-studio.html';
export const MCP_QUICK_STUDIO_MIME = 'text/html;profile=mcp-app';

export function getMcpQuickStudioToolMeta(
  invoking = 'Menyiapkan katalog kategori FlowStoryboard Pro...',
  invoked = 'Menu kategori FlowStoryboard Pro siap dipilih'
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
    choices, profiles, fallback, common, persistent, episodeOptions,
    allCategories: MCP_ALL_24_CATEGORIES,
    groups: visibleMcpGroups(categories),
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
<title>Fixprom FlowStoryboard Pro — Kategori Terstruktur</title>
<style>
:root{color-scheme:light dark;--bg:#faf8f5;--card:#ffffff;--subtle:#f3efe8;--line:#e2dcd1;--ink:#181715;--muted:#68635a;--accent:#b85d14;--accent-bg:#fdf4eb;--emerald:#0f766e;--emerald-bg:#ecfdf5}
@media(prefers-color-scheme:dark){:root{--bg:#141416;--card:#1d1d21;--subtle:#26262c;--line:#36363f;--ink:#f5f4f0;--muted:#a6a39c;--accent:#f59e0b;--accent-bg:#2e2416;--emerald:#34d399;--emerald-bg:#132a24}}
*{box-sizing:border-box}
body{margin:0;padding:12px;background:var(--bg);color:var(--ink);font:13.5px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif}
main{max-width:740px;margin:0 auto;border:1px solid var(--line);border-radius:18px;background:var(--card);overflow:hidden}
header{padding:14px 16px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:10px}
.brand{font-size:14.5px;font-weight:750}
.sub{font-size:11.5px;color:var(--muted);margin-top:2px}
.steps-bar{display:flex;gap:6px;padding:10px 16px;background:var(--subtle);border-bottom:1px solid var(--line);font-size:11.5px;font-weight:650;flex-wrap:wrap}
.step-pill{padding:4px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--muted)}
.step-pill.active{border-color:var(--accent);background:var(--accent-bg);color:var(--accent)}
.step-pill.done{border-color:var(--emerald);color:var(--emerald)}
#qs-body{padding:16px;display:grid;gap:14px}
h2{margin:0;font-size:14px;font-weight:700}
h3{margin:0;font-size:12.5px;font-weight:750;color:var(--ink)}
.hint{margin:2px 0 0;font-size:12px;color:var(--muted)}
.group-sec{display:grid;gap:8px;padding:12px;border-radius:14px;border:1px solid var(--line);background:var(--card)}
.group-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
.group-badge{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--subtle);color:var(--muted)}
.grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.card-btn{display:grid;gap:3px;align-content:start;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--subtle);color:var(--ink);text-align:left;cursor:pointer;transition:border-color .15s,background .15s}
.card-btn:hover{border-color:var(--accent)}
.card-btn[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-bg);box-shadow:inset 0 0 0 1px var(--accent)}
.card-btn.is-highlighted{border-color:#f59e0b;background:var(--accent-bg)}
.hl-pill{display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:750;padding:2px 7px;border-radius:999px;background:linear-gradient(90deg,#f59e0b,#e11d48);color:#fff;width:fit-content;margin-bottom:2px}
.card-btn strong{font-size:12.5px;line-height:1.3}
.card-btn small{font-size:11px;color:var(--muted);line-height:1.35}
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
      <div class="sub">Pilih 1 dari Kategori Resmi • Gaya Visual &amp; parameter terisi otomatis</div>
    </div>
    <button type="button" class="btn-secondary" id="qs-reset-btn">Semua Kategori</button>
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
    briefMode:'guided', values:{}, locks:[], vary:false, episodes:1, subcategoryId:'',
    activeFilterGroup: 'all',
    searchQuery: '',
    groupId: '',
    categoryId: '',
    productSubId: '4',
    hasProductSubSelected: false,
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

  function resolveGroupByCodeOrId(raw){
    if (!raw) return '';
    var clean = String(raw).toLowerCase().trim();
    for (var i = 0; i < DATA.groups.length; i++){
      if (DATA.groups[i].id.toLowerCase() === clean || DATA.groups[i].code.toLowerCase() === clean){
        return DATA.groups[i].id;
      }
    }
    return '';
  }

  var bridge = initFixpromMcpBridge('FlowStoryboard Quick Studio v2.7', function(merged){
    var out = (merged && merged.toolOutput) || {};
    if (Array.isArray(out.categories)) DATA.categories = out.categories;
    if (Array.isArray(out.groups)) DATA.groups = out.groups;
    if (Array.isArray(out.styles) && out.styles.length) DATA.styles = out.styles;
    if (Array.isArray(out.models) && out.models.length) DATA.models = out.models;
    if (out.initialGroupId && !state.categoryId){
      var mappedGrp = resolveGroupByCodeOrId(out.initialGroupId);
      if (mappedGrp) state.activeFilterGroup = mappedGrp;
      // CRITICAL: Never auto-skip Step 1 when only a group was clicked!
      state.step = 1;
    }
    if (out.selectedCategoryId){
      state.categoryId = out.selectedCategoryId;
      applySmartDefaultsForSelection();
      state.step = 2;
    }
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
      if (DATA.categories[i].id === catId && DATA.categories[i].name) return DATA.categories[i].name;
    }
    for (var j = 0; j < DATA.allCategories.length; j++){
      if (DATA.allCategories[j].id === catId) return DATA.allCategories[j].name;
    }
    return catId;
  }

  function getGroupForCategory(catId){
    for (var i = 0; i < DATA.groups.length; i++){
      if (DATA.groups[i].categoryIds.indexOf(catId) !== -1) return DATA.groups[i].id;
    }
    return 'storytelling';
  }

  function applySmartDefaultsForSelection(){
    if(state.lastCategory !== state.categoryId){
      Object.assign(state,{lastCategory:state.categoryId,topicText:'',ideas:[],values:{},locks:[],vary:false,episodes:1,subcategoryId:'',briefMode:'guided'});
    }
    var isSilent = DATA.silentCats.indexOf(state.categoryId) !== -1;
    state.dialogLanguage = isSilent ? 'none' : 'indonesian';
    state.dialogueMode = 'auto';
    state.cameraMode = 'auto';
    state.duration = '15s';
    state.aspectRatio = '9:16';
    state.showAllStyles = false;
    state.groupId = getGroupForCategory(state.categoryId);

    if (state.categoryId === 'product-story' && state.hasProductSubSelected){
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
    if (state.categoryId === 'product-story' && state.hasProductSubSelected){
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
    if (!state.categoryId){
      bridge.updateModelContext(
        'Menunggu user memilih 1 dari kategori di widget Quick Studio Fixprom (DILARANG memilihkan kategori otomatis sebelum user mengeklik salah satu dari kategori).',
        { awaitingCategorySelection: true, activeFilterGroup: state.activeFilterGroup }
      );
      return;
    }
    var summary = 'Pilihan Quick Studio Fixprom: group=' + state.groupId +
      ', categoryId=' + state.categoryId +
      (state.categoryId === 'product-story' && state.hasProductSubSelected ? ', productCategory=' + state.productSubId + ', includeModel=' + state.includeModel : '') +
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
      { n: 1, label: '1. Pilih 1 dari Kategori Konten' },
      { n: 2, label: '2. Parameter Otomatis & Generate' }
    ];
    items.forEach(function(it){
      var cls = 'step-pill' + (state.step === it.n ? ' active' : state.step > it.n ? ' done' : '');
      stepsEl.appendChild(el('span', cls, it.label));
    });
  }

  function renderStep1All31Categories(){
    bodyEl.appendChild(el('h2', '', 'Pilih 1 dari Kategori Konten Fixprom'));
    bodyEl.appendChild(el('p', 'hint', 'Seluruh kategori ditampilkan lengkap berdasarkan grup. Klik kategori mana pun untuk langsung mengisi parameter otomatis.'));

    // Filter Pills: Semua Kategori + 6 Groups
    var filterRow = el('div', 'pills');
    var allBtn = el('button', 'pill', '📋 Semua Kategori');
    allBtn.type = 'button';
    allBtn.setAttribute('aria-pressed', String(state.activeFilterGroup === 'all'));
    allBtn.addEventListener('click', function(){
      state.activeFilterGroup = 'all';
      render();
    });
    filterRow.appendChild(allBtn);

    DATA.groups.forEach(function(g){
      var gb = el('button', 'pill', g.icon + ' ' + g.title + ' (' + g.categoryIds.length + ')');
      gb.type = 'button';
      gb.setAttribute('aria-pressed', String(state.activeFilterGroup === g.id));
      gb.addEventListener('click', function(){
        state.activeFilterGroup = state.activeFilterGroup === g.id ? 'all' : g.id;
        render();
      });
      filterRow.appendChild(gb);
    });
    bodyEl.appendChild(filterRow);

    // Search input across all 24 categories
    var searchInp = el('input', 'text-inp');
    searchInp.type = 'search';
    searchInp.placeholder = '🔍 Cari dari kategori (misal: Time Travel, Stickman, Resep, Restorasi, Iklan)...';
    searchInp.value = state.searchQuery;
    searchInp.addEventListener('input', function(ev){
      state.searchQuery = ev.target.value;
      renderCategorySections(sectionsHolder);
      bridge.notifySize();
    });
    bodyEl.appendChild(searchInp);

    var sectionsHolder = el('div', '');
    sectionsHolder.style.display = 'grid';
    sectionsHolder.style.gap = '12px';
    renderCategorySections(sectionsHolder);
    bodyEl.appendChild(sectionsHolder);
  }

  function renderCategorySections(container){
    container.innerHTML = '';
    var q = String(state.searchQuery || '').toLowerCase().trim();
    var globalNum = 0;
    var renderedAny = false;

      DATA.groups.forEach(function(grp){
      var groupMatchesFilter = state.activeFilterGroup === 'all' || state.activeFilterGroup === grp.id;
      var catCards = [];
      var hlLookup = {};
      if (Array.isArray(DATA.categories)) {
        DATA.categories.forEach(function(dc){ if (dc && dc.id && dc.highlight && dc.highlight.enabled) hlLookup[dc.id] = dc.highlight; });
      }

      grp.categoryIds.forEach(function(cid){
        globalNum += 1;
        var cname = getCategoryName(cid);
        if (!q && !groupMatchesFilter) return;
        if (q && cname.toLowerCase().indexOf(q) === -1 && cid.toLowerCase().indexOf(q) === -1 && grp.title.toLowerCase().indexOf(q) === -1){
          return;
        }
        catCards.push({ num: globalNum, id: cid, name: cname, highlight: hlLookup[cid] || null });
      });

      catCards.sort(function(a, b){
        var ap = a.highlight && a.highlight.enabled && a.highlight.pinToTop ? 1 : 0;
        var bp = b.highlight && b.highlight.enabled && b.highlight.pinToTop ? 1 : 0;
        return bp - ap;
      });

      if (catCards.length === 0) return;
      renderedAny = true;

      var sec = el('div', 'group-sec');
      var head = el('div', 'group-head');
      head.appendChild(el('h3', '', grp.code + '. ' + grp.icon + ' ' + grp.title));
      head.appendChild(el('span', 'group-badge', catCards.length + ' Kategori'));
      sec.appendChild(head);

      var grid = el('div', 'grid-2');
      catCards.forEach(function(item){
        var isHl = Boolean(item.highlight && item.highlight.enabled);
        var b = el('button', isHl ? 'card-btn is-highlighted' : 'card-btn');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(state.categoryId === item.id));
        if (isHl){
          b.appendChild(el('span', 'hl-pill', '🔥 ' + (item.highlight.badgeText || 'Lagi Viral')));
        }
        var rec = DATA.styleRecMap[item.id];
        b.appendChild(el('strong', '', item.num + '. ' + item.name));
        b.appendChild(el('small', '', 'Gaya otomatis: ' + getStyleName(rec ? rec.styleId : '01_cinematic_realistic')));
        b.addEventListener('click', function(){
          state.categoryId = item.id;
          state.hasProductSubSelected = false;
          applySmartDefaultsForSelection();
          state.step = 2;
          render();
        });
        grid.appendChild(b);
      });
      sec.appendChild(grid);

      // Quick 6 commercial product focus chips inside Group A
      if (grp.isCommercialGroup && !q){
        var subLabel = el('span', 'hint', 'Atau klik langsung sub-fokus Iklan Produk spesifik:');
        sec.appendChild(subLabel);
        var subRow = el('div', 'pills');
        DATA.productSubcats.forEach(function(sub){
          var sp = el('button', 'pill', '🛍️ ' + sub.name);
          sp.type = 'button';
          sp.addEventListener('click', function(){
            state.categoryId = 'product-story';
            state.productSubId = sub.id;
            state.hasProductSubSelected = true;
            applySmartDefaultsForSelection();
            state.step = 2;
            render();
          });
          subRow.appendChild(sp);
        });
        sec.appendChild(subRow);
      }

      container.appendChild(sec);
    });

    if (!renderedAny){
      container.appendChild(el('p', 'hint', 'Tidak ada kategori yang cocok dengan kata kunci tersebut. Klik "Semua Kategori" untuk menampilkan seluruhnya.'));
    }

    if (state.activeFilterGroup !== 'all' && !q){
      var showAllWrap = el('div', 'actions');
      var showAllBtn = el('button', 'btn-secondary', '📋 Tampilkan Seluruh Kategori Semua Grup');
      showAllBtn.type = 'button';
      showAllBtn.addEventListener('click', function(){
        state.activeFilterGroup = 'all';
        render();
      });
      showAllWrap.appendChild(showAllBtn);
      container.appendChild(showAllWrap);
    }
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

  function briefArgs(){
    if(state.briefMode==='auto') return {creativeBrief:{}};
    return {
      creativeBrief:{values:state.values,locks:state.locks,vary:state.vary},
      totalEpisodes:state.categoryId==='microdrama'? state.episodes:undefined,
      subcategoryId:state.subcategoryId || undefined
    };
  }
  function currentText(){ return state.briefMode==='auto' ? undefined : state.topicText || undefined; }
  function renderBrief(){
    addPillGroup(bodyEl,'Mulai dari',[
      {label:'Beri Saya Ide',value:'auto'},{label:'Bantu Susun Ide',value:'guided'},
      {label:'Saya Sudah Punya Ide',value:'own'}
    ],state.briefMode,function(mode){state.briefMode=mode;state.ideas=[];});
    if(state.briefMode==='auto') return;
    var cat=DATA.categories.find(function(c){return c.id===state.categoryId;}) || {};
    var keys=cat.creativeFields || (DATA.profiles[state.categoryId] || DATA.fallback).concat(DATA.common);
    var details=el('details','');
    details.appendChild(el('summary','field-label','Tema, audiens dan arahan tambahan'));
    var summary=el('p','');
    function refresh(){
      summary.textContent='Ringkasan · tanpa kredit — '+(keys.filter(function(k){return state.values[k] && (!state.vary || state.locks.includes(k) || DATA.persistent.includes(k));}).map(function(k){
        return (state.locks.includes(k)?'🔒 ':'')+k+' · '+state.values[k];
      }).join(', ') || 'Otomatis');
    }
    if(state.categoryId==='microdrama'){
      addPillGroup(bodyEl,'Episode',DATA.episodeOptions.map(function(n){return {value:n,label:n===1?'Cerita tunggal':String(n)};}),state.episodes,function(n){state.episodes=n;});
    }
    var sub=el('select','');
    sub.setAttribute('aria-label','Subkategori');
    sub.add(new Option('Otomatis mengikuti ide',''));
    (cat.subcategories||[]).forEach(function(t){sub.add(new Option(t.name,t.id));});
    sub.value=state.subcategoryId;
    sub.onchange=function(){state.subcategoryId=sub.value;};
    details.appendChild(sub);
    keys.forEach(function(k,i){
      var row=el('div',''),title=el('label','field-label',k);
      var input=el('input','');
      input.type='text'; input.value=state.values[k]||''; input.maxLength=300; input.placeholder='Otomatis';
      input.id='creative-'+i; title.htmlFor=input.id;
      var list=el('datalist',''); list.id='options-'+i;input.setAttribute('list',list.id);
      (DATA.choices[k]||[]).forEach(function(v){list.appendChild(new Option(v,v));});
      var lock=el('button','pill'); lock.type='button';
      function sync(){
        input.readOnly=state.locks.includes(k);
        lock.disabled=!input.value.trim();
        lock.textContent=input.readOnly?'Buka kunci':'Kunci';
        refresh();
      }
      input.oninput=function(){state.values[k]=input.value;sync();};
      lock.onclick=function(){
        state.locks=input.readOnly?state.locks.filter(function(x){return x!==k;}):state.locks.concat(k);
        sync();
      };
      sync();row.append(title,input,list,lock);
      (i<3 && state.briefMode==='guided'?bodyEl:details).appendChild(row);
    });
    bodyEl.appendChild(details);
    var vary=el('input','');vary.type='checkbox';vary.checked=state.vary;
    vary.onchange=function(){state.vary=vary.checked;refresh();};
    var label=el('label','field-label','Variasikan isian yang tidak dikunci ');
    label.prepend(vary);bodyEl.append(label,summary);
  }
  function renderStep2ConfigureAndExecute(){
    var backBtn = el('button', 'btn-link', '← Kembali ke Daftar Lengkap Kategori');
    backBtn.type = 'button';
    backBtn.addEventListener('click', function(){ state.step = 1; state.ideas = []; render(); });
    bodyEl.appendChild(backBtn);

    var rec = getCurrentRecommendation();
    var titleLabel = state.categoryId === 'product-story' && state.hasProductSubSelected
      ? 'Cerita Produk & Iklan AI — ' + rec.name
      : getCategoryName(state.categoryId);

    bodyEl.appendChild(el('h2', '', '✅ Kategori Terpilih: ' + titleLabel));

    if (state.categoryId === 'product-story'){
      addPillGroup(
        bodyEl,
        'Sub-Fokus Produk Iklan',
        DATA.productSubcats.map(function(s){ return { value: s.id, label: s.name }; }),
        state.productSubId,
        function(v){
          state.productSubId = v;
          state.hasProductSubSelected = true;
          applySmartDefaultsForSelection();
        }
      );
    }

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
    var moreStylesBtn = el('button', 'pill', state.showAllStyles ? 'Sembunyikan 27 Gaya' : '+ Pilih dari 27 Gaya');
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

    if (state.showAdvanced){
      var drawer = el('div', 'drawer');
      addPillGroup(drawer, 'Durasi Video (Otomatis Segmentasi <= 8d/Klip jika >= 30d / Google Flow)', [
        { value: '5s', label: '5 Detik' },
        { value: '8s', label: '8 Detik (Google Flow)' },
        { value: '10s', label: '10 Detik' },
        { value: '15s', label: '15 Detik (Default)' },
        { value: '30s', label: '30 Detik (4 Klip)' },
        { value: '60s', label: '60 Detik (8 Klip)' },
        { value: '90s', label: '90 Detik (12 Klip)' }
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

    renderBrief();
    var topicWrap = el('div', '');
    topicWrap.appendChild(el('span', 'field-label', state.categoryId === 'product-story' ? 'Nama Produk / Brand (Opsional — atau lampirkan foto produk di chat)' : 'Topik Singkat (Opsional — kosongkan jika ingin AI pilihkan otomatis)'));
    var inp = el('input', 'text-inp');
    inp.type = 'text';
    inp.placeholder = state.categoryId === 'product-story' ? 'Contoh: Serum Vitamin C GlowSkin...' : 'Kosongkan untuk ide otomatis atau tulis 1 kalimat singkat...';
    inp.value = state.topicText;
    inp.addEventListener('input', function(ev){ state.topicText = ev.target.value; });
    topicWrap.appendChild(inp);
    if(state.briefMode!=='auto') bodyEl.appendChild(topicWrap);

    if(state.briefMode!=='auto'){
      var suggestions = el('div','pills');
      function detect(){
        suggestions.replaceChildren();
        var cat=DATA.categories.find(function(c){return c.id===state.categoryId;}) || {};
        (cat.creativeFields || (DATA.profiles[state.categoryId] || DATA.fallback).concat(DATA.common)).forEach(function(k){
          var v=(DATA.choices[k]||[]).find(function(item){return !state.values[k] && inp.value.toLowerCase().includes(item.toLowerCase());});
          if(!v) return;
          var b=el('button','pill','Terapkan '+k+' · '+v); b.type='button';
          b.onclick=function(){state.values[k]=v;render();};suggestions.appendChild(b);
        });
      }
      inp.addEventListener('input',detect);detect();bodyEl.appendChild(suggestions);
    }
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
    function validate(){
      var missing=state.briefMode==='own' && !state.topicText.trim();
      genSbBtn.disabled=genIdeasBtn.disabled=state.busy || missing;
    }
    inp.addEventListener('input',validate); validate();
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
        ...briefArgs(), topic: currentText(),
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
      ...briefArgs(),
      projectType: (state.categoryId === 'product-story' || state.categoryId === 'affiliate-marketing') ? 'ad' : 'cinematic',
      categoryId: state.categoryId,
      seriesBible: pickedIdea && pickedIdea.seriesBible || undefined,
      productCategory: state.categoryId === 'product-story' && state.hasProductSubSelected ? state.productSubId : undefined,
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
      ideaTitle: pickedIdea ? pickedIdea.title : currentText(),
      premise: pickedIdea ? [currentText(),pickedIdea.hook,pickedIdea.premise].filter(Boolean).join(' ') : currentText()
    };

    var prompt = mode === 'generate_ideas'
      ? 'Panggil generate_viral_ideas dengan parameter pilihan tombol saya berikut tanpa menanyakan ulang parameter: ' + JSON.stringify({
          category: state.categoryId,
          ...briefArgs(), topic: currentText(),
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
    state.activeFilterGroup = 'all';
    state.searchQuery = '';
    state.categoryId = ''; state.lastCategory = '';
    state.ideas = [];
    state.statusText = '';
    render();
  });

  function render(){
    renderSteps();
    bodyEl.innerHTML = '';
    if (state.step === 1 || !state.categoryId) renderStep1All31Categories();
    else renderStep2ConfigureAndExecute();
    syncContext();
    bridge.notifySize();
  }

  render();
})();
</script>
</body>
</html>`;
}
