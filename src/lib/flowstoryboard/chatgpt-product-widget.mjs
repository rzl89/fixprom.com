/**
 * OpenAI Apps SDK / MCP Apps UI Widget for Product Advertisement Form
 * Resource URI: ui://widget/product-ad-form.html
 * MIME Type: text/html;profile=mcp-app
 *
 * Provides 2 in-chat image upload slots (IMAGE_B Product + IMAGE_A Model) with live thumbnail preview,
 * AI Model Gallery picker, full production settings, and window.openai.uploadFile + sendFollowUpMessage integration.
 */

import { AI_MODEL_GALLERY } from './product-ad-models.mjs';

export const PRODUCT_AD_WIDGET_URI = 'ui://widget/product-ad-form.html';
export const PRODUCT_AD_WIDGET_MIME = 'text/html;profile=mcp-app';

export function getProductAdToolMeta() {
  return {
    ui: { resourceUri: PRODUCT_AD_WIDGET_URI },
    'openai/outputTemplate': PRODUCT_AD_WIDGET_URI,
    'openai/widgetAccessible': true,
    'openai/toolInvocation/invoking': 'Menyiapkan formulir Iklan Produk & kolom upload foto...',
    'openai/toolInvocation/invoked': 'Formulir Iklan Produk & kolom upload foto siap',
  };
}

export function buildProductAdWidgetHtml(styles = []) {
  const modelsJson = JSON.stringify(
    AI_MODEL_GALLERY.map((m) => ({
      id: m.id,
      label: m.label,
      gender: m.gender,
      bestFor: m.bestFor.join(', '),
      appearanceAnchor: m.appearanceAnchor,
    })),
  ).replace(/<\//g, '<\\/');

  const stylesJson = JSON.stringify(
    (styles || []).map((s) => ({
      id: s.id,
      name: s.name,
    })),
  ).replace(/<\//g, '<\\/');

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>FlowStoryboard Pro — Form Iklan Produk</title>
<style>
  :root {
    --bg: #ffffff;
    --surface: #f8f9fb;
    --border: #e5e7eb;
    --text: #111827;
    --muted: #6b7280;
    --accent: #111827;
    --accent-text: #ffffff;
    --badge-bg: #fee2e2;
    --badge-text: #b91c1c;
    --ok-bg: #dcfce7;
    --ok-text: #15803d;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #18181b;
      --surface: #27272a;
      --border: #3f3f46;
      --text: #f4f4f5;
      --muted: #a1a1aa;
      --accent: #f59e0b;
      --accent-text: #111827;
      --badge-bg: #451a1a;
      --badge-text: #fca5a5;
      --ok-bg: #14532d;
      --ok-text: #86efac;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 16px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: var(--bg);
    color: var(--text);
    font-size: 13px;
    line-height: 1.45;
  }
  .card {
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 16px;
    background: var(--bg);
    max-width: 680px;
    margin: 0 auto;
  }
  .sec { margin-bottom: 16px; padding-bottom: 14px; border-bottom: 1px solid var(--border); }
  .sec:last-of-type { border-bottom: none; padding-bottom: 0; }
  .sec-title { font-size: 14px; font-weight: 700; margin: 0 0 10px; }
  label.field-label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 5px; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  @media (max-width: 520px) { .grid-2 { grid-template-columns: 1fr; } }
  input[type="text"], select {
    width: 100%;
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--surface);
    color: var(--text);
    font-size: 13px;
    outline: none;
  }
  input[type="text"]:focus, select:focus { border-color: #f59e0b; }
  .radio-group { display: flex; flex-direction: column; gap: 8px; }
  .radio-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 8px 10px;
    border: 1px solid var(--border);
    border-radius: 10px;
    cursor: pointer;
    background: var(--surface);
  }
  .radio-item input { margin-top: 2px; }
  .radio-desc { font-size: 11px; color: var(--muted); display: block; }
  .badge {
    display: inline-block;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--badge-bg);
    color: var(--badge-text);
    margin-left: 6px;
    vertical-align: middle;
  }
  .badge.ok { background: var(--ok-bg); color: var(--ok-text); }
  .dropzone {
    border: 1.5px dashed var(--border);
    border-radius: 12px;
    padding: 12px;
    background: var(--surface);
    text-align: center;
    cursor: pointer;
    transition: border-color 0.15s ease;
    position: relative;
  }
  .dropzone:hover, .dropzone.drag { border-color: #f59e0b; }
  .dropzone input[type="file"] { display: none; }
  .preview-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
    text-align: left;
  }
  .preview-img {
    width: 64px;
    height: 64px;
    object-fit: cover;
    border-radius: 8px;
    border: 1px solid var(--border);
    flex-shrink: 0;
  }
  .preview-meta { flex: 1; min-width: 0; }
  .preview-name { font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .preview-status { font-size: 11px; color: var(--muted); margin-top: 2px; }
  .btn-clear {
    background: transparent;
    border: 1px solid var(--border);
    color: var(--muted);
    border-radius: 7px;
    padding: 4px 8px;
    font-size: 11px;
    cursor: pointer;
  }
  .btn-submit {
    width: 100%;
    padding: 11px 16px;
    border: none;
    border-radius: 999px;
    background: var(--accent);
    color: var(--accent-text);
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    margin-top: 4px;
  }
  .btn-submit:disabled { opacity: 0.55; cursor: not-allowed; }
  .msg { font-size: 12px; margin-top: 8px; padding: 8px 10px; border-radius: 8px; display: none; }
  .msg.err { display: block; background: var(--badge-bg); color: var(--badge-text); }
  .msg.ok { display: block; background: var(--ok-bg); color: var(--ok-text); }
  .hidden { display: none !important; }
</style>
</head>
<body>
<div class="card">
  <!-- 1. Produk -->
  <div class="sec">
    <p class="sec-title">1. Kategori &amp; Info Produk</p>
    <div class="grid-2" style="margin-bottom:8px;">
      <div>
        <label class="field-label" for="prod-cat">Kategori Produk</label>
        <select id="prod-cat">
          <option value="1">1. Skincare &amp; Beauty</option>
          <option value="2">2. Makanan &amp; Minuman / F&amp;B</option>
          <option value="3">3. Gadget &amp; Teknologi</option>
          <option value="4" selected>4. Fashion &amp; Apparel</option>
          <option value="5">5. Parfum &amp; Luxury</option>
          <option value="6">6. Software / SaaS</option>
        </select>
      </div>
      <div>
        <label class="field-label" for="prod-name">Nama Produk / Brand <span class="badge">Wajib</span></label>
        <input id="prod-name" type="text" placeholder="Contoh: Yumna Hijab &amp; Gamis" />
      </div>
    </div>
    <div>
      <label class="field-label" for="prod-features">Fitur Utama Produk (opsional, pisah koma)</label>
      <input id="prod-features" type="text" placeholder="Contoh: Bahan ceruty adem, cutting flowy elegan, anti kusut" />
    </div>
  </div>

  <!-- 2. Pilihan Model -->
  <div class="sec">
    <p class="sec-title">2. Pilihan Model</p>
    <div class="radio-group">
      <label class="radio-item">
        <input type="radio" name="modelMode" value="custom" checked />
        <div>
          <strong>A. Upload foto model sendiri</strong>
          <span class="radio-desc">Unggah foto wajah/penampilan model pilihan Anda di kotak IMAGE_A di bawah.</span>
        </div>
      </label>
      <label class="radio-item">
        <input type="radio" name="modelMode" value="gallery" />
        <div>
          <strong>B. AI Model Gallery (8 Model Resmi)</strong>
          <span class="radio-desc">Pilih persona model AI yang tersedia tanpa perlu upload foto model.</span>
        </div>
      </label>
      <label class="radio-item">
        <input type="radio" name="modelMode" value="none" />
        <div>
          <strong>C. Tanpa model</strong>
          <span class="radio-desc">Iklan fokus pada produk saja tanpa presenter manusia.</span>
        </div>
      </label>
    </div>

    <div id="gallery-wrap" class="hidden" style="margin-top:10px;">
      <label class="field-label" for="gallery-select">Pilih Model dari AI Model Gallery</label>
      <select id="gallery-select"></select>
    </div>
  </div>

  <!-- 3. 2 Kotak Upload Foto -->
  <div class="sec">
    <p class="sec-title">3. Upload Foto Referensi</p>

    <div style="margin-bottom:12px;">
      <label class="field-label">IMAGE_B — Foto Produk <span class="badge">Wajib</span></label>
      <div id="dz-b" class="dropzone" tabindex="0">
        <input id="file-b" type="file" accept="image/*" />
        <div id="empty-b">
          <strong>Klik atau tarik foto produk ke sini</strong>
          <div class="radio-desc">JPG / PNG / WebP — foto asli produk (misal: gamis, botol serum, kemasan)</div>
        </div>
        <div id="prev-b" class="preview-wrap hidden">
          <img id="img-b" class="preview-img" alt="Preview Foto Produk" />
          <div class="preview-meta">
            <div id="name-b" class="preview-name"></div>
            <div id="stat-b" class="preview-status">Menyiapkan preview...</div>
          </div>
          <button type="button" id="clear-b" class="btn-clear">Hapus</button>
        </div>
      </div>
    </div>

    <div id="slot-a-wrap">
      <label class="field-label">IMAGE_A — Foto Model <span class="badge">Wajib (Mode A)</span></label>
      <div id="dz-a" class="dropzone" tabindex="0">
        <input id="file-a" type="file" accept="image/*" />
        <div id="empty-a">
          <strong>Klik atau tarik foto model ke sini</strong>
          <div class="radio-desc">Foto wajah/penampilan model manusia untuk dikunci konsistensinya</div>
        </div>
        <div id="prev-a" class="preview-wrap hidden">
          <img id="img-a" class="preview-img" alt="Preview Foto Model" />
          <div class="preview-meta">
            <div id="name-a" class="preview-name"></div>
            <div id="stat-a" class="preview-status">Menyiapkan preview...</div>
          </div>
          <button type="button" id="clear-a" class="btn-clear">Hapus</button>
        </div>
      </div>
    </div>
  </div>

  <!-- 4. Pengaturan Produksi Lengkap -->
  <div class="sec">
    <p class="sec-title">4. Pengaturan Storyboard</p>
    <div class="grid-2" style="margin-bottom:8px;">
      <div>
        <label class="field-label" for="style-select">Gaya Visual (01–22)</label>
        <select id="style-select"></select>
      </div>
      <div>
        <label class="field-label" for="cta-input">Teks CTA Panel 9</label>
        <input id="cta-input" type="text" value="Pesan Sekarang" placeholder="Contoh: Beli Sekarang" />
      </div>
    </div>
    <div class="grid-2" style="grid-template-columns: repeat(3, 1fr);">
      <div>
        <label class="field-label" for="dur-select">Durasi</label>
        <select id="dur-select">
          <option value="10s">10 detik</option>
          <option value="15s" selected>15 detik</option>
          <option value="30s">30 detik</option>
          <option value="60s">60 detik</option>
        </select>
      </div>
      <div>
        <label class="field-label" for="ratio-select">Rasio</label>
        <select id="ratio-select">
          <option value="9:16" selected>9:16 (Reels/TikTok)</option>
          <option value="16:9">16:9 (YouTube)</option>
          <option value="1:1">1:1 (Feed)</option>
        </select>
      </div>
      <div>
        <label class="field-label" for="vo-select">Voiceover</label>
        <select id="vo-select">
          <option value="ID" selected>ID (Disarankan)</option>
          <option value="EN">EN (English)</option>
          <option value="NONE">NONE (Tanpa VO)</option>
        </select>
      </div>
    </div>
  </div>

  <button id="submit-btn" type="button" class="btn-submit">Kirim Data Produk &amp; Buat Storyboard</button>
  <div id="status-msg" class="msg"></div>
</div>

<script>
(function() {
  var MODELS = ${modelsJson};
  var STYLES = ${stylesJson};

  var gallerySelect = document.getElementById('gallery-select');
  MODELS.forEach(function(m) {
    var opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = m.label + ' (' + m.gender + ' — ' + m.bestFor + ')';
    gallerySelect.appendChild(opt);
  });

  var styleSelect = document.getElementById('style-select');
  STYLES.forEach(function(s) {
    var opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    styleSelect.appendChild(opt);
  });

  // Hydrate initial values from window.openai.toolOutput / toolInput if provided
  function hydrateFromHost() {
    var oa = window.openai || {};
    var out = oa.toolOutput || oa.structuredContent || {};
    var inp = oa.toolInput || {};
    var brand = out.defaultProductName || inp.ideaTitle || inp.productOrTitle || '';
    if (brand && !document.getElementById('prod-name').value) {
      document.getElementById('prod-name').value = brand;
    }
    var cat = out.defaultProductCategory || inp.productCategory || '';
    if (cat && document.getElementById('prod-cat').querySelector('option[value="' + cat + '"]')) {
      document.getElementById('prod-cat').value = cat;
    }
  }
  hydrateFromHost();
  window.addEventListener('openai:set_globals', hydrateFromHost);

  var uploads = {
    B: { file: null, fileId: null, downloadUrl: null },
    A: { file: null, fileId: null, downloadUrl: null }
  };

  function getModelMode() {
    var checked = document.querySelector('input[name="modelMode"]:checked');
    return checked ? checked.value : 'custom';
  }

  function syncModelModeUI() {
    var mode = getModelMode();
    document.getElementById('gallery-wrap').classList.toggle('hidden', mode !== 'gallery');
    document.getElementById('slot-a-wrap').classList.toggle('hidden', mode !== 'custom');
  }
  document.querySelectorAll('input[name="modelMode"]').forEach(function(r) {
    r.addEventListener('change', syncModelModeUI);
  });
  syncModelModeUI();

  async function uploadToChatGptHost(slot, file) {
    var statEl = document.getElementById('stat-' + slot.toLowerCase());
    if (window.openai && typeof window.openai.uploadFile === 'function') {
      try {
        statEl.textContent = 'Mengunggah ke ChatGPT...';
        var res = await window.openai.uploadFile(file, { library: true });
        if (res && res.fileId) {
          uploads[slot].fileId = res.fileId;
          if (typeof window.openai.getFileDownloadUrl === 'function') {
            try {
              var dl = await window.openai.getFileDownloadUrl({ fileId: res.fileId });
              if (dl && dl.downloadUrl) uploads[slot].downloadUrl = dl.downloadUrl;
            } catch (_) {}
          }
          statEl.innerHTML = 'Siap dikirim <span class="badge ok">fileId: ' + res.fileId + '</span>';
          return;
        }
      } catch (err) {
        statEl.textContent = 'Preview siap (upload host gagal: ' + (err && err.message ? err.message : 'error') + ')';
        return;
      }
    }
    statEl.textContent = 'Preview lokal siap (window.openai.uploadFile tidak tersedia di preview ini)';
  }

  function bindDropzone(slot) {
    var low = slot.toLowerCase();
    var dz = document.getElementById('dz-' + low);
    var input = document.getElementById('file-' + low);
    var emptyEl = document.getElementById('empty-' + low);
    var prevEl = document.getElementById('prev-' + low);
    var imgEl = document.getElementById('img-' + low);
    var nameEl = document.getElementById('name-' + low);
    var clearBtn = document.getElementById('clear-' + low);

    function handleFile(file) {
      if (!file || !file.type.startsWith('image/')) return;
      uploads[slot] = { file: file, fileId: null, downloadUrl: null };
      nameEl.textContent = file.name + ' (' + Math.max(1, Math.round(file.size / 1024)) + ' KB)';
      var reader = new FileReader();
      reader.onload = function(ev) {
        imgEl.src = ev.target.result;
        emptyEl.classList.add('hidden');
        prevEl.classList.remove('hidden');
      };
      reader.readAsDataURL(file);
      void uploadToChatGptHost(slot, file);
    }

    dz.addEventListener('click', function(e) {
      if (e.target === clearBtn) return;
      input.click();
    });
    input.addEventListener('change', function() {
      if (input.files && input.files[0]) handleFile(input.files[0]);
    });
    dz.addEventListener('dragover', function(e) { e.preventDefault(); dz.classList.add('drag'); });
    dz.addEventListener('dragleave', function() { dz.classList.remove('drag'); });
    dz.addEventListener('drop', function(e) {
      e.preventDefault();
      dz.classList.remove('drag');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    });
    clearBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      input.value = '';
      uploads[slot] = { file: null, fileId: null, downloadUrl: null };
      imgEl.src = '';
      prevEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
    });
  }

  bindDropzone('B');
  bindDropzone('A');

  function showMsg(text, isErr) {
    var box = document.getElementById('status-msg');
    box.textContent = text;
    box.className = 'msg ' + (isErr ? 'err' : 'ok');
  }

  document.getElementById('submit-btn').addEventListener('click', async function() {
    var btn = this;
    var prodName = document.getElementById('prod-name').value.trim();
    var prodCat = document.getElementById('prod-cat').value;
    var prodFeatures = document.getElementById('prod-features').value.trim();
    var mode = getModelMode();
    var galleryId = gallerySelect.value;
    var styleId = styleSelect.value;
    var cta = document.getElementById('cta-input').value.trim() || 'Pesan Sekarang';
    var dur = document.getElementById('dur-select').value;
    var ratio = document.getElementById('ratio-select').value;
    var vo = document.getElementById('vo-select').value;

    if (!prodName) {
      showMsg('Isi Nama Produk / Brand terlebih dahulu.', true);
      return;
    }
    if (!uploads.B.file) {
      showMsg('Foto Produk (IMAGE_B) wajib diunggah pada kotak upload di atas.', true);
      return;
    }
    if (mode === 'custom' && !uploads.A.file) {
      showMsg('Foto Model (IMAGE_A) wajib diunggah jika memilih opsi A (Upload foto model sendiri).', true);
      return;
    }

    btn.disabled = true;
    showMsg('Mengirim data produk & referensi foto ke obrolan ChatGPT...', false);

    // Ensure uploadFile completed if available
    if (!uploads.B.fileId && uploads.B.file) await uploadToChatGptHost('B', uploads.B.file);
    if (mode === 'custom' && !uploads.A.fileId && uploads.A.file) await uploadToChatGptHost('A', uploads.A.file);

    var selectedGalleryModel = MODELS.find(function(m) { return m.id === galleryId; });
    var modelLines = [];
    if (mode === 'custom') {
      modelLines.push('- Pilihan Model: Upload foto model sendiri (custom_upload, includeModel: true)');
      modelLines.push('- IMAGE_A (Foto Model): file=' + uploads.A.file.name + (uploads.A.fileId ? ', fileId=' + uploads.A.fileId : '') + (uploads.A.downloadUrl ? ', url=' + uploads.A.downloadUrl : ''));
    } else if (mode === 'gallery' && selectedGalleryModel) {
      modelLines.push('- Pilihan Model: AI Model Gallery -> modelId=' + selectedGalleryModel.id + ' (' + selectedGalleryModel.label + '), includeModel: true');
      modelLines.push('- imageARef: ' + selectedGalleryModel.appearanceAnchor);
    } else {
      modelLines.push('- Pilihan Model: Tanpa model (includeModel: false, modelId: "none")');
    }

    var promptText = [
      'Berikut data lengkap Iklan Produk dari formulir interaktif:',
      '- Kategori Produk: ' + prodCat,
      '- Nama Produk / Brand: ' + prodName,
      prodFeatures ? '- Fitur Utama: ' + prodFeatures : null,
      '- IMAGE_B (Foto Produk Wajib): file=' + uploads.B.file.name + (uploads.B.fileId ? ', fileId=' + uploads.B.fileId : '') + (uploads.B.downloadUrl ? ', url=' + uploads.B.downloadUrl : ''),
      modelLines.join('\\n'),
      '- Pengaturan Produksi: visualStyleId=' + styleId + ', duration=' + dur + ', aspectRatio=' + ratio + ', voiceoverLanguage=' + vo + ', ctaText="' + cta + '"',
      '',
      'INSTRUKSI UNTUK CHATGPT: Baca detail visual dari fileId IMAGE_B (dan IMAGE_A bila ada) tersebut secara teliti (warna, kemasan, label, model/outfit), lalu langsung panggil tool flowstoryboard_pro dengan projectType="ad", parameter produksi di atas, imageBRef berisi deskripsi lengkap IMAGE_B, serta modelId/imageARef/includeModel sesuai pilihan agar aturan OUTFIT_3_QUARTER_VIEW aktif di semua 9 panel.'
    ].filter(Boolean).join('\\n');

    if (window.openai && typeof window.openai.sendFollowUpMessage === 'function') {
      try {
        await window.openai.sendFollowUpMessage({ prompt: promptText, scrollToBottom: true });
        showMsg('Data & foto berhasil dikirim ke ChatGPT! Memproses storyboard...', false);
      } catch (err) {
        btn.disabled = false;
        showMsg('Gagal mengirim pesan follow-up ke ChatGPT: ' + (err && err.message ? err.message : 'error'), true);
        return;
      }
    } else {
      showMsg('Siap! (Di luar runtime ChatGPT widget, salin payload dari console atau jalankan di ChatGPT MCP.)', false);
    }
    btn.disabled = false;
  });
})();
</script>
</body>
</html>`;
}
