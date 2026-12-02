/**
 * OpenAI Apps SDK / MCP Apps UI Widget for Product Advertisement Form
 * Resource URI: ui://widget/product-ad-form.html
 * MIME Type: text/html;profile=mcp-app
 *
 * 100% click-first UX + ChatGPT Dark Mode UI (#171717 / #212121 / #10a37f) with inline CSS (zero CDN).
 * Provides unified multi-file dropzone (Produk/Model/Referensi tags), clickable Product & Feature chips
 * (with optional manual toggle), clickable 8 AI Model Gallery cards, visual Ratio cards (9:16, 4:5, 16:9, 1:1),
 * clickable Duration/Voiceover/CTA pills, and window.openai.uploadFile + sendFollowUpMessage.
 */

import { AI_MODEL_GALLERY } from './product-ad-models.mjs';

export const PRODUCT_AD_WIDGET_URI = 'ui://widget/product-ad-form.html';
export const PRODUCT_AD_WIDGET_MIME = 'text/html;profile=mcp-app';

export function getProductAdToolMeta() {
  return {
    ui: { resourceUri: PRODUCT_AD_WIDGET_URI },
    'openai/outputTemplate': PRODUCT_AD_WIDGET_URI,
    'openai/widgetAccessible': true,
    'openai/toolInvocation/invoking': 'Menyiapkan widget upload aset & pilihan klik Iklan Produk...',
    'openai/toolInvocation/invoked': 'Widget upload & pilihan klik Iklan Produk siap',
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

  return `<!DOCTYPE html>
<html lang="id" class="dark">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>FlowStoryboard Pro — Media &amp; Parameter Iklan Produk</title>
<style>
  :root {
    --bg: #171717;
    --surface: #212121;
    --elevated: #2b2b2b;
    --hover: #343434;
    --border: #383838;
    --accent: #10a37f;
    --accent-hover: #0e8f6f;
    --text: #f4f4f5;
    --text-soft: #e4e4e7;
    --muted: #a1a1aa;
    --subtle: #71717a;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 16px;
    background: var(--bg);
    color: var(--text);
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px;
    line-height: 1.45;
    -webkit-font-smoothing: antialiased;
  }
  .hidden { display: none !important; }
  .truncate { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .widget-main {
    width: 100%;
    max-width: 640px;
    margin: 0 auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 24px;
    overflow: hidden;
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
  }
  .widget-header {
    padding: 16px 22px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .header-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .header-icon {
    width: 36px;
    height: 36px;
    border-radius: 12px;
    background: rgba(16, 163, 127, 0.15);
    border: 1px solid rgba(16, 163, 127, 0.3);
    color: var(--accent);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .header-title { margin: 0; font-size: 15px; font-weight: 600; color: var(--text); }
  .header-sub { margin: 2px 0 0; font-size: 12px; color: var(--muted); }
  .btn-reset {
    padding: 6px 12px;
    font-size: 12px;
    font-weight: 500;
    color: var(--muted);
    background: var(--elevated);
    border: 1px solid var(--border);
    border-radius: 12px;
    cursor: pointer;
    flex-shrink: 0;
  }
  .btn-reset:hover { background: var(--hover); color: var(--text); }
  .widget-body { padding: 20px 22px; display: flex; flex-direction: column; gap: 22px; }
  .sec-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; gap: 8px; flex-wrap: wrap; }
  .sec-label {
    font-size: 11.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #d4d4d8;
    margin: 0;
  }
  .badge-count {
    font-size: 11px;
    font-weight: 500;
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--elevated);
    color: var(--muted);
    border: 1px solid var(--border);
  }
  .badge-accent { font-size: 12px; font-weight: 500; color: var(--accent); }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  @media (max-width: 520px) { .grid-2 { grid-template-columns: 1fr; } }
  .field-label { display: block; font-size: 11.5px; font-weight: 500; color: var(--muted); margin-bottom: 6px; }
  .toggle-link {
    background: none; border: none; color: #fbbf24; font-size: 11.5px;
    cursor: pointer; padding: 0; text-decoration: underline;
  }
  input[type="text"], select {
    width: 100%;
    padding: 9px 11px;
    background: var(--elevated);
    border: 1px solid var(--border);
    border-radius: 12px;
    color: var(--text);
    font-size: 12.5px;
    font-family: inherit;
    outline: none;
  }
  input[type="text"]:focus, select:focus { border-color: var(--accent); }
  /* Pills & Click Chips */
  .pills { display: flex; flex-wrap: wrap; gap: 7px; }
  .pill-btn {
    padding: 7px 11px;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--elevated);
    color: #e4e4e7;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.15s;
  }
  .pill-btn:hover { background: var(--hover); border-color: #71717a; }
  .pill-btn.active {
    background: rgba(16, 163, 127, 0.18);
    border-color: var(--accent);
    color: #6ee7b7;
    font-weight: 600;
  }
  /* Dropzone */
  .dropzone {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 20px 16px;
    border-radius: 16px;
    border: 2px dashed rgba(82, 82, 91, 0.85);
    background: rgba(43, 43, 43, 0.6);
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s;
    outline: none;
  }
  .dropzone:hover, .dropzone.drag-active {
    border-color: rgba(16, 163, 127, 0.85);
    background: rgba(16, 163, 127, 0.08);
  }
  .dz-icon {
    width: 42px; height: 42px; border-radius: 13px;
    background: var(--surface); border: 1px solid var(--border);
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 8px; color: #d4d4d8;
  }
  .dz-title { margin: 0; font-size: 13.5px; font-weight: 500; color: var(--text-soft); }
  .dz-sub { margin: 4px 0 0; font-size: 11.5px; color: var(--muted); }
  .preview-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 12px; }
  @media (max-width: 480px) { .preview-grid { grid-template-columns: repeat(2, 1fr); } }
  .prev-card { border-radius: 14px; overflow: hidden; background: var(--elevated); border: 1px solid var(--border); display: flex; flex-direction: column; }
  .prev-img-wrap { position: relative; aspect-ratio: 1 / 1; width: 100%; background: #18181b; overflow: hidden; }
  .prev-img-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .btn-remove {
    position: absolute; top: 6px; right: 6px; width: 26px; height: 26px; border-radius: 999px;
    background: rgba(0, 0, 0, 0.72); border: none; color: #e4e4e7;
    display: flex; align-items: center; justify-content: center; cursor: pointer;
  }
  .btn-remove:hover { background: #ef4444; color: #ffffff; }
  .btn-tag {
    position: absolute; bottom: 6px; left: 6px; padding: 2px 8px; font-size: 11px; font-weight: 600;
    border-radius: 8px; border: 1px solid transparent; cursor: pointer; backdrop-filter: blur(6px);
  }
  .tag-produk { background: rgba(16, 185, 129, 0.25); color: #6ee7b7; border-color: rgba(16, 185, 129, 0.4); }
  .tag-model { background: rgba(14, 165, 233, 0.25); color: #7dd3fc; border-color: rgba(14, 165, 233, 0.4); }
  .tag-referensi { background: rgba(245, 158, 11, 0.25); color: #fcd34d; border-color: rgba(245, 158, 11, 0.4); }
  .prev-meta { padding: 7px 9px; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .prev-name { font-size: 11px; color: var(--text-soft); margin: 0; }
  .prev-size { font-size: 10px; color: var(--subtle); flex-shrink: 0; }
  .prev-host { padding: 0 9px 7px; font-size: 10px; color: var(--muted); }
  /* Model Mode & Gallery Cards */
  .mode-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .gallery-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 8px; }
  @media (max-width: 500px) { .mode-grid, .gallery-grid { grid-template-columns: 1fr; } }
  .mode-btn, .gallery-card {
    padding: 9px 10px; border-radius: 12px; border: 1px solid var(--border);
    background: rgba(43, 43, 43, 0.7); color: #d4d4d8; text-align: left; cursor: pointer; transition: all 0.15s;
  }
  .mode-btn:hover, .gallery-card:hover { background: var(--hover); }
  .mode-btn.active, .gallery-card.active {
    background: rgba(16, 163, 127, 0.15); border-color: var(--accent); color: var(--text);
  }
  .mode-title { display: block; font-size: 12px; font-weight: 600; }
  .mode-desc { display: block; font-size: 10.5px; color: var(--muted); margin-top: 2px; }
  /* Ratio Cards */
  .ratio-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; }
  @media (max-width: 500px) { .ratio-grid { grid-template-columns: repeat(2, 1fr); } }
  .ratio-btn {
    display: flex; align-items: center; gap: 10px; padding: 10px 11px; border-radius: 14px;
    border: 1px solid var(--border); background: rgba(43, 43, 43, 0.7); color: #d4d4d8;
    text-align: left; cursor: pointer; transition: all 0.15s;
  }
  .ratio-btn:hover { background: var(--hover); border-color: #71717a; }
  .ratio-btn.active { background: rgba(16, 163, 127, 0.15); border-color: var(--accent); color: var(--text); }
  .ratio-icon-box {
    width: 32px; height: 32px; border-radius: 10px; background: var(--surface);
    border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .ratio-shape { display: block; border-radius: 3px; border: 2px solid #a1a1aa; }
  .ratio-btn.active .ratio-shape { border-color: var(--accent); background: rgba(16, 163, 127, 0.2); }
  .ratio-platform { display: block; font-size: 12.5px; font-weight: 600; }
  .ratio-sub { display: block; font-size: 11px; color: var(--muted); }
  .ratio-btn.active .ratio-sub { color: var(--accent); font-weight: 500; }
  /* Footer & Toast */
  .widget-footer {
    padding: 14px 22px; background: rgba(43, 43, 43, 0.5); border-top: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  }
  .summary-wrap { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); min-width: 0; flex: 1; }
  .dot-accent { width: 8px; height: 8px; border-radius: 999px; background: var(--accent); flex-shrink: 0; }
  .btn-apply {
    padding: 10px 20px; border: none; border-radius: 12px; background: var(--accent);
    color: #ffffff; font-size: 13px; font-weight: 600; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  }
  .btn-apply:hover { background: var(--accent-hover); }
  .btn-apply:disabled { opacity: 0.55; cursor: not-allowed; }
  .toast {
    position: fixed; bottom: 18px; left: 50%; transform: translate(-50%, 8px); z-index: 50;
    opacity: 0; pointer-events: none; transition: opacity 0.25s, transform 0.25s;
  }
  .toast.show { opacity: 1; transform: translate(-50%, 0); }
  .toast-inner {
    padding: 9px 15px; border-radius: 12px; background: #18181b; border: 1px solid var(--border);
    color: var(--text); font-size: 12px; font-weight: 500; display: flex; align-items: center; gap: 8px;
  }
</style>
</head>
<body>

<main id="chatgpt-video-widget" class="widget-main">
  <header class="widget-header">
    <div class="header-left">
      <div class="header-icon">
        <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z" />
        </svg>
      </div>
      <div style="min-width:0;">
        <h1 class="header-title truncate">Media, Model &amp; Rasio Video</h1>
        <p class="header-sub truncate">Upload aset lalu klik semua parameter — tanpa perlu mengetik</p>
      </div>
    </div>
    <button type="button" id="reset-widget-btn" class="btn-reset">Reset</button>
  </header>

  <div class="widget-body">
    <!-- 1. UPLOAD GAMBAR -->
    <section aria-labelledby="upload-section-title">
      <div class="sec-head">
        <label id="upload-section-title" for="media-file-input" class="sec-label">1. Upload Gambar (Produk &amp; Model)</label>
        <span id="file-count-badge" class="badge-count">0 file</span>
      </div>

      <div id="dropzone" role="button" tabindex="0" aria-label="Klik atau seret gambar produk dan model ke sini" class="dropzone">
        <input type="file" id="media-file-input" accept="image/*" multiple class="hidden" />
        <div class="dz-icon">
          <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
        </div>
        <p class="dz-title">Klik untuk pilih atau seret gambar ke sini</p>
        <p class="dz-sub">Upload gambar Produk &amp; Model sekaligus • Klik label badge di kartu untuk ubah Produk / Model</p>
      </div>

      <div id="preview-grid" class="preview-grid hidden"></div>
    </section>

    <!-- 2. KATEGORI, NAMA PRODUK (KLIK), FITUR (KLIK) & PILIHAN MODEL (KLIK) -->
    <section>
      <div class="sec-head">
        <h2 class="sec-label">2. Kategori, Produk &amp; Model (Cukup Klik)</h2>
        <span class="badge-accent" id="model-mode-label">Upload Foto Sendiri</span>
      </div>

      <div style="margin-bottom:12px;">
        <span class="field-label">Kategori Produk</span>
        <div class="pills" id="cat-pills"></div>
      </div>

      <div style="margin-bottom:12px;">
        <div class="sec-head" style="margin-bottom:6px;">
          <span class="field-label" style="margin:0;">Identitas Produk / Brand</span>
          <button type="button" class="toggle-link" id="toggle-manual-brand">+ Tulis nama brand manual (opsional)</button>
        </div>
        <div class="pills" id="brand-pills"></div>
        <div id="manual-brand-wrap" class="hidden" style="margin-top:8px;">
          <input id="prod-name" type="text" placeholder="Opsional: ketik nama produk/brand spesifik..." />
        </div>
      </div>

      <div style="margin-bottom:12px;">
        <div class="sec-head" style="margin-bottom:6px;">
          <span class="field-label" style="margin:0;">Fitur Utama Produk (Bisa pilih lebih dari 1)</span>
          <button type="button" class="toggle-link" id="toggle-manual-features">+ Tulis fitur manual (opsional)</button>
        </div>
        <div class="pills" id="feature-pills"></div>
        <div id="manual-features-wrap" class="hidden" style="margin-top:8px;">
          <input id="prod-features" type="text" placeholder="Opsional: fitur tambahan..." />
        </div>
      </div>

      <span class="field-label">Pilihan Model (IMAGE_A)</span>
      <div class="mode-grid" role="radiogroup" aria-label="Pilihan model">
        <button type="button" class="mode-btn active" data-mode="custom">
          <span class="mode-title">A. Foto Model Sendiri</span>
          <span class="mode-desc">Pakai foto berlabel Model di atas</span>
        </button>
        <button type="button" class="mode-btn" data-mode="gallery">
          <span class="mode-title">B. AI Model Gallery</span>
          <span class="mode-desc">Klik dari 8 model resmi</span>
        </button>
        <button type="button" class="mode-btn" data-mode="none">
          <span class="mode-title">C. Tanpa Model</span>
          <span class="mode-desc">Fokus produk saja</span>
        </button>
      </div>

      <div id="gallery-wrap" class="hidden" style="margin-top:10px;">
        <span class="field-label">Klik Salah Satu Model AI Gallery</span>
        <div id="gallery-cards" class="gallery-grid"></div>
      </div>
    </section>

    <!-- 3. PILIHAN RASIO VIDEO -->
    <section aria-labelledby="ratio-section-title">
      <div class="sec-head">
        <h2 id="ratio-section-title" class="sec-label">3. Pilihan Rasio Video</h2>
        <span id="selected-ratio-label" class="badge-accent">TikTok (9:16)</span>
      </div>
      <div id="ratio-grid" role="radiogroup" aria-label="Pilih rasio video" class="ratio-grid"></div>
    </section>

    <!-- 4. PENGATURAN PRODUKSI (100% KLIK) -->
    <section>
      <div class="sec-head">
        <h2 class="sec-label">4. Gaya Visual, Durasi, Voiceover &amp; CTA</h2>
      </div>

      <div style="margin-bottom:12px;">
        <label class="field-label" for="style-select">Gaya Visual (01–22)</label>
        <select id="style-select"></select>
      </div>

      <div class="grid-2" style="margin-bottom:12px;">
        <div>
          <span class="field-label">Durasi Video</span>
          <div class="pills" id="dur-pills">
            <button type="button" class="pill-btn" data-dur="10s">10s</button>
            <button type="button" class="pill-btn active" data-dur="15s">15s</button>
            <button type="button" class="pill-btn" data-dur="30s">30s</button>
            <button type="button" class="pill-btn" data-dur="60s">60s</button>
          </div>
        </div>
        <div>
          <span class="field-label">Voiceover</span>
          <div class="pills" id="vo-pills">
            <button type="button" class="pill-btn active" data-vo="ID">ID (Disarankan)</button>
            <button type="button" class="pill-btn" data-vo="EN">EN</button>
            <button type="button" class="pill-btn" data-vo="NONE">NONE</button>
          </div>
        </div>
      </div>

      <div>
        <div class="sec-head" style="margin-bottom:6px;">
          <span class="field-label" style="margin:0;">Teks CTA Panel 9</span>
          <button type="button" class="toggle-link" id="toggle-manual-cta">+ Tulis CTA manual (opsional)</button>
        </div>
        <div class="pills" id="cta-pills"></div>
        <div id="manual-cta-wrap" class="hidden" style="margin-top:8px;">
          <input id="cta-input" type="text" placeholder="Opsional: teks CTA kustom..." />
        </div>
      </div>
    </section>
  </div>

  <footer class="widget-footer">
    <div class="summary-wrap">
      <span class="dot-accent"></span>
      <span id="widget-summary" class="truncate">Siap digunakan • 0 gambar, TikTok (9:16), 15s</span>
    </div>
    <button type="button" id="apply-widget-btn" class="btn-apply">
      <span>Terapkan</span>
      <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
      </svg>
    </button>
  </footer>
</main>

<div id="toast-container" aria-live="polite" class="toast">
  <div class="toast-inner">
    <span class="dot-accent"></span>
    <span id="toast-text">Pengaturan diterapkan</span>
  </div>
</div>

<script>
(function () {
  var MODELS = ${modelsJson};
  var STYLES = ${stylesJson};

  var CATEGORIES = [
    { id: '1', label: '1. Skincare & Beauty', features: ['Mencerahkan & Glowing', 'Cepat Meresap', 'Melembapkan 24 Jam', 'BPOM & Aman Harian'] },
    { id: '2', label: '2. F&B / Minuman', features: ['Rasa Autentik Creamy', 'Bahan Segar Pilihan', 'Kemasan Praktis', 'Cocok Temani Aktivitas'] },
    { id: '3', label: '3. Gadget & Tech', features: ['Desain Ringkas & Elegan', 'Baterai Tahan Lama', 'Koneksi Cepat', 'Fitur Pintar Harian'] },
    { id: '4', label: '4. Fashion & Apparel', features: ['Bahan Adem & Nyaman', 'Cutting Rapi Elegan', 'Anti Kusut', 'Jahitan Rapi Premium'] },
    { id: '5', label: '5. Parfum & Luxury', features: ['Wangi Tahan 12 Jam', 'Aroma Mewah Berkelas', 'Botol Eksklusif', 'Cocok Acara Spesial'] },
    { id: '6', label: '6. Software / SaaS', features: ['Otomatisasi 1 Klik', 'Hemat Waktu Kerja', 'Integrasi Mudah', 'Dashboard Real-Time'] }
  ];

  var BRAND_PRESETS = [
    { id: 'auto_from_photo', label: 'Baca Otomatis dari Foto (IMAGE_B)' },
    { id: 'skincare_hero', label: 'Serum Skincare Harian' },
    { id: 'fashion_gamis', label: 'Gamis & Hijab Premium' },
    { id: 'coffee_bottle', label: 'Kopi Botol Artisanal' },
    { id: 'smart_gadget', label: 'Smartwatch / Gadget Modern' }
  ];

  var CTA_PRESETS = ['Pesan Sekarang', 'Cek Keranjang Kuning', 'Klaim Promo Hari Ini', 'Klik Link di Bio', 'Chat Admin Sekarang'];

  var RATIO_OPTIONS = [
    { id: 'tiktok', platform: 'TikTok', ratio: '9:16', desc: 'Vertikal Full', w: 14, h: 24 },
    { id: 'reels', platform: 'IG Reels', ratio: '9:16', desc: 'Vertikal Full', w: 14, h: 24 },
    { id: 'youtube', platform: 'YouTube', ratio: '16:9', desc: 'Lanskap HD', w: 24, h: 14 },
    { id: 'shorts', platform: 'YT Shorts', ratio: '9:16', desc: 'Vertikal Pendek', w: 14, h: 24 },
    { id: 'feed', platform: 'IG Feed', ratio: '4:5', desc: 'Potret', w: 16, h: 20 },
    { id: 'square', platform: 'Square', ratio: '1:1', desc: 'Persegi', w: 18, h: 18 }
  ];

  var IMAGE_TAGS = ['Produk', 'Model', 'Referensi'];

  var state = {
    files: [],
    categoryId: '4',
    brandPreset: 'auto_from_photo',
    selectedFeatures: ['Bahan Adem & Nyaman', 'Cutting Rapi Elegan'],
    modelMode: 'custom',
    galleryModelId: MODELS[0] ? MODELS[0].id : 'f_01',
    selectedRatioId: 'tiktok',
    duration: '15s',
    voiceover: 'ID',
    cta: 'Pesan Sekarang'
  };

  var dropzone = document.getElementById('dropzone');
  var fileInput = document.getElementById('media-file-input');
  var previewGrid = document.getElementById('preview-grid');
  var fileCountBadge = document.getElementById('file-count-badge');
  var ratioGrid = document.getElementById('ratio-grid');
  var selectedRatioLabel = document.getElementById('selected-ratio-label');
  var widgetSummary = document.getElementById('widget-summary');
  var resetBtn = document.getElementById('reset-widget-btn');
  var applyBtn = document.getElementById('apply-widget-btn');
  var toastContainer = document.getElementById('toast-container');
  var toastText = document.getElementById('toast-text');
  var styleSelect = document.getElementById('style-select');
  var prodNameEl = document.getElementById('prod-name');
  var prodFeaturesEl = document.getElementById('prod-features');
  var ctaInputEl = document.getElementById('cta-input');
  var galleryWrap = document.getElementById('gallery-wrap');
  var galleryCards = document.getElementById('gallery-cards');
  var modelModeLabel = document.getElementById('model-mode-label');

  STYLES.forEach(function (s) {
    var opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    styleSelect.appendChild(opt);
  });

  function renderCategoryAndFeaturePills() {
    var cp = document.getElementById('cat-pills');
    cp.innerHTML = '';
    CATEGORIES.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill-btn' + (state.categoryId === c.id ? ' active' : '');
      b.textContent = c.label;
      b.addEventListener('click', function () {
        state.categoryId = c.id;
        state.selectedFeatures = c.features.slice(0, 2);
        renderCategoryAndFeaturePills();
      });
      cp.appendChild(b);
    });

    var activeCat = CATEGORIES.find(function (c) { return c.id === state.categoryId; }) || CATEGORIES[0];
    var fp = document.getElementById('feature-pills');
    fp.innerHTML = '';
    activeCat.features.forEach(function (feat) {
      var isAct = state.selectedFeatures.indexOf(feat) !== -1;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill-btn' + (isAct ? ' active' : '');
      b.textContent = feat;
      b.addEventListener('click', function () {
        var idx = state.selectedFeatures.indexOf(feat);
        if (idx === -1) state.selectedFeatures.push(feat);
        else state.selectedFeatures.splice(idx, 1);
        renderCategoryAndFeaturePills();
      });
      fp.appendChild(b);
    });
  }

  function renderBrandAndCtaPills() {
    var bp = document.getElementById('brand-pills');
    bp.innerHTML = '';
    BRAND_PRESETS.forEach(function (br) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill-btn' + (state.brandPreset === br.id ? ' active' : '');
      b.textContent = br.label;
      b.addEventListener('click', function () {
        state.brandPreset = br.id;
        if (br.id === 'auto_from_photo') prodNameEl.value = '';
        renderBrandAndCtaPills();
      });
      bp.appendChild(b);
    });

    var ctap = document.getElementById('cta-pills');
    ctap.innerHTML = '';
    CTA_PRESETS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill-btn' + (state.cta === c ? ' active' : '');
      b.textContent = c;
      b.addEventListener('click', function () {
        state.cta = c;
        ctaInputEl.value = '';
        renderBrandAndCtaPills();
      });
      ctap.appendChild(b);
    });
  }

  function renderGalleryCards() {
    galleryCards.innerHTML = '';
    MODELS.forEach(function (m) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-card' + (state.galleryModelId === m.id ? ' active' : '');
      btn.innerHTML =
        '<span class="mode-title">' + m.label + '</span>' +
        '<span class="mode-desc">' + m.gender + ' • Cocok: ' + m.bestFor + '</span>';
      btn.addEventListener('click', function () {
        state.galleryModelId = m.id;
        renderGalleryCards();
      });
      galleryCards.appendChild(btn);
    });
  }

  document.getElementById('toggle-manual-brand').addEventListener('click', function () {
    document.getElementById('manual-brand-wrap').classList.toggle('hidden');
  });
  document.getElementById('toggle-manual-features').addEventListener('click', function () {
    document.getElementById('manual-features-wrap').classList.toggle('hidden');
  });
  document.getElementById('toggle-manual-cta').addEventListener('click', function () {
    document.getElementById('manual-cta-wrap').classList.toggle('hidden');
  });

  document.getElementById('dur-pills').querySelectorAll('button').forEach(function (b) {
    b.addEventListener('click', function () {
      state.duration = b.dataset.dur;
      document.getElementById('dur-pills').querySelectorAll('button').forEach(function (x) {
        x.classList.toggle('active', x === b);
      });
      updateSummary();
    });
  });

  document.getElementById('vo-pills').querySelectorAll('button').forEach(function (b) {
    b.addEventListener('click', function () {
      state.voiceover = b.dataset.vo;
      document.getElementById('vo-pills').querySelectorAll('button').forEach(function (x) {
        x.classList.toggle('active', x === b);
      });
    });
  });

  function hydrateFromHost() {
    var oa = window.openai || {};
    var out = oa.toolOutput || oa.structuredContent || {};
    var inp = oa.toolInput || {};
    var brand = out.defaultProductName || inp.productName || inp.ideaTitle || inp.productOrTitle || '';
    if (brand && !prodNameEl.value) {
      prodNameEl.value = brand;
      document.getElementById('manual-brand-wrap').classList.remove('hidden');
    }
    var cat = out.defaultProductCategory || inp.productCategory || '';
    if (cat && CATEGORIES.some(function (c) { return c.id === String(cat); })) {
      state.categoryId = String(cat);
      renderCategoryAndFeaturePills();
    }
    var modeArg = inp.modelMode || out.defaultModelMode || '';
    if (modeArg && ['custom', 'gallery', 'none'].indexOf(modeArg) !== -1) {
      state.modelMode = modeArg;
      syncModelModeUI();
    }
  }
  hydrateFromHost();
  window.addEventListener('openai:set_globals', hydrateFromHost);

  var toastTimer = null;
  function showToast(message) {
    toastText.textContent = message;
    toastContainer.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastContainer.classList.remove('show');
    }, 2600);
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  async function uploadItemToHost(item) {
    if (window.openai && typeof window.openai.uploadFile === 'function') {
      try {
        item.hostStatus = 'Mengunggah...';
        renderPreviews();
        var res = await window.openai.uploadFile(item.file, { library: true });
        if (res && res.fileId) {
          item.fileId = res.fileId;
          if (typeof window.openai.getFileDownloadUrl === 'function') {
            try {
              var dl = await window.openai.getFileDownloadUrl({ fileId: res.fileId });
              if (dl && dl.downloadUrl) item.downloadUrl = dl.downloadUrl;
            } catch (_) {}
          }
          item.hostStatus = 'fileId: ' + res.fileId;
          renderPreviews();
          return;
        }
      } catch (err) {
        item.hostStatus = 'Preview siap (gagal unggah host)';
        renderPreviews();
        return;
      }
    }
    item.hostStatus = 'Preview siap';
    renderPreviews();
  }

  function handleFiles(fileList) {
    try {
      var validImages = Array.prototype.filter.call(fileList, function (f) {
        return f.type && f.type.indexOf('image/') === 0;
      });
      if (validImages.length === 0) {
        showToast('Hanya file gambar (PNG, JPG, WEBP) yang didukung.');
        return;
      }
      validImages.forEach(function (file) {
        var url = URL.createObjectURL(file);
        var defaultTagIndex = state.files.length % 2 === 0 ? 0 : 1;
        var item = {
          id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now() + Math.random()),
          file: file,
          url: url,
          tagIndex: defaultTagIndex,
          fileId: null,
          downloadUrl: null,
          hostStatus: 'Menyiapkan...'
        };
        state.files.push(item);
        void uploadItemToHost(item);
      });
      renderPreviews();
      updateSummary();
      showToast(validImages.length + ' gambar ditambahkan.');
    } catch (err) {
      showToast('Terjadi kesalahan saat membaca file.');
    }
  }

  function renderPreviews() {
    previewGrid.innerHTML = '';
    if (state.files.length === 0) {
      previewGrid.classList.add('hidden');
      fileCountBadge.textContent = '0 file';
      return;
    }
    previewGrid.classList.remove('hidden');
    fileCountBadge.textContent = state.files.length + ' file';

    state.files.forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'prev-card';
      var currentTag = IMAGE_TAGS[item.tagIndex];
      var tagClass = currentTag === 'Produk' ? 'tag-produk' : currentTag === 'Model' ? 'tag-model' : 'tag-referensi';

      card.innerHTML =
        '<div class="prev-img-wrap">' +
          '<img src="' + item.url + '" alt="' + item.file.name.replace(/"/g, '&quot;') + '" />' +
          '<button type="button" data-remove-id="' + item.id + '" aria-label="Hapus gambar" class="btn-remove">' +
            '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>' +
          '</button>' +
          '<button type="button" data-tag-id="' + item.id + '" title="Klik untuk ganti label" class="btn-tag ' + tagClass + '">' + currentTag + '</button>' +
        '</div>' +
        '<div class="prev-meta">' +
          '<p class="prev-name truncate"></p>' +
          '<span class="prev-size">' + formatFileSize(item.file.size) + '</span>' +
        '</div>' +
        '<div class="prev-host truncate">' + (item.hostStatus || '') + '</div>';

      card.querySelector('.prev-name').textContent = item.file.name;
      previewGrid.appendChild(card);
    });
  }

  function renderRatioOptions() {
    ratioGrid.innerHTML = '';
    RATIO_OPTIONS.forEach(function (opt) {
      var isSelected = opt.id === state.selectedRatioId;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(isSelected));
      btn.className = 'ratio-btn' + (isSelected ? ' active' : '');

      btn.innerHTML =
        '<div class="ratio-icon-box">' +
          '<span class="ratio-shape" style="width:' + opt.w + 'px;height:' + opt.h + 'px;"></span>' +
        '</div>' +
        '<div style="min-width:0;flex:1;">' +
          '<span class="ratio-platform truncate">' + opt.platform + '</span>' +
          '<span class="ratio-sub">' + opt.ratio + ' • ' + opt.desc + '</span>' +
        '</div>';

      btn.addEventListener('click', function () {
        state.selectedRatioId = opt.id;
        renderRatioOptions();
        updateSummary();
      });
      ratioGrid.appendChild(btn);
    });
  }

  function syncModelModeUI() {
    document.querySelectorAll('.mode-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.mode === state.modelMode);
    });
    galleryWrap.classList.toggle('hidden', state.modelMode !== 'gallery');
    modelModeLabel.textContent =
      state.modelMode === 'custom'
        ? 'Upload Foto Sendiri'
        : state.modelMode === 'gallery'
        ? 'AI Model Gallery'
        : 'Tanpa Model';
  }

  document.querySelectorAll('.mode-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.modelMode = btn.dataset.mode;
      syncModelModeUI();
      updateSummary();
    });
  });

  function updateSummary() {
    var activeRatio = RATIO_OPTIONS.find(function (r) { return r.id === state.selectedRatioId; });
    var ratioText = activeRatio ? activeRatio.platform + ' (' + activeRatio.ratio + ')' : '-';
    selectedRatioLabel.textContent = ratioText;
    widgetSummary.textContent = 'Siap digunakan • ' + state.files.length + ' gambar, ' + ratioText + ', ' + state.duration;
  }

  previewGrid.addEventListener('click', function (e) {
    var removeBtn = e.target.closest('[data-remove-id]');
    if (removeBtn) {
      var idToRemove = removeBtn.dataset.removeId;
      var target = state.files.find(function (f) { return f.id === idToRemove; });
      if (target) URL.revokeObjectURL(target.url);
      state.files = state.files.filter(function (f) { return f.id !== idToRemove; });
      renderPreviews();
      updateSummary();
      return;
    }
    var tagBtn = e.target.closest('[data-tag-id]');
    if (tagBtn) {
      var idToTag = tagBtn.dataset.tagId;
      var item = state.files.find(function (f) { return f.id === idToTag; });
      if (item) {
        item.tagIndex = (item.tagIndex + 1) % IMAGE_TAGS.length;
        renderPreviews();
      }
    }
  });

  dropzone.addEventListener('click', function () { fileInput.click(); });
  dropzone.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
  });
  fileInput.addEventListener('change', function (e) {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
      fileInput.value = '';
    }
  });

  ['dragenter', 'dragover'].forEach(function (evt) {
    dropzone.addEventListener(evt, function (e) {
      e.preventDefault(); e.stopPropagation(); dropzone.classList.add('drag-active');
    });
  });
  ['dragleave', 'drop'].forEach(function (evt) {
    dropzone.addEventListener(evt, function (e) {
      e.preventDefault(); e.stopPropagation(); dropzone.classList.remove('drag-active');
    });
  });
  dropzone.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  });

  resetBtn.addEventListener('click', function () {
    state.files.forEach(function (f) { URL.revokeObjectURL(f.url); });
    state.files = [];
    state.categoryId = '4';
    state.brandPreset = 'auto_from_photo';
    state.selectedFeatures = ['Bahan Adem & Nyaman', 'Cutting Rapi Elegan'];
    state.selectedRatioId = 'tiktok';
    state.modelMode = 'custom';
    state.duration = '15s';
    state.voiceover = 'ID';
    state.cta = 'Pesan Sekarang';
    prodNameEl.value = '';
    prodFeaturesEl.value = '';
    ctaInputEl.value = '';
    renderCategoryAndFeaturePills();
    renderBrandAndCtaPills();
    syncModelModeUI();
    renderPreviews();
    renderRatioOptions();
    updateSummary();
    showToast('Widget berhasil di-reset.');
  });

  applyBtn.addEventListener('click', async function () {
    var productImages = state.files.filter(function (f) { return IMAGE_TAGS[f.tagIndex] === 'Produk'; });
    var modelImages = state.files.filter(function (f) { return IMAGE_TAGS[f.tagIndex] === 'Model'; });
    var extraRefs = state.files.filter(function (f) { return IMAGE_TAGS[f.tagIndex] === 'Referensi'; });

    if (state.files.length === 0 || (productImages.length === 0 && extraRefs.length === 0)) {
      showToast('Unggah minimal 1 foto berlabel Produk terlebih dahulu.');
      return;
    }

    if (state.modelMode === 'custom' && modelImages.length === 0) {
      showToast('Unggah foto berlabel Model atau klik B (AI Model Gallery) / C (Tanpa Model).');
      return;
    }

    applyBtn.disabled = true;
    for (var i = 0; i < state.files.length; i++) {
      if (!state.files[i].fileId) await uploadItemToHost(state.files[i]);
    }

    var activeRatio = RATIO_OPTIONS.find(function (r) { return r.id === state.selectedRatioId; }) || RATIO_OPTIONS[0];
    var brandPresetObj = BRAND_PRESETS.find(function (b) { return b.id === state.brandPreset; });
    var resolvedProductName = prodNameEl.value.trim() ||
      (state.brandPreset === 'auto_from_photo' ? '[AUTO_READ_FROM_IMAGE_B]' : (brandPresetObj ? brandPresetObj.label : '[AUTO_READ_FROM_IMAGE_B]'));
    var resolvedFeatures = [].concat(state.selectedFeatures).concat(prodFeaturesEl.value.trim() ? [prodFeaturesEl.value.trim()] : []).join(', ');
    var resolvedCta = ctaInputEl.value.trim() || state.cta;

    var detailPayload = {
      productName: resolvedProductName,
      productCategory: state.categoryId,
      productFeatures: resolvedFeatures,
      modelMode: state.modelMode,
      galleryModelId: state.modelMode === 'gallery' ? state.galleryModelId : null,
      images: state.files.map(function (item) {
        return {
          name: item.file.name,
          size: item.file.size,
          type: item.file.type,
          label: IMAGE_TAGS[item.tagIndex],
          fileId: item.fileId,
          downloadUrl: item.downloadUrl,
          file: item.file
        };
      }),
      ratio: activeRatio,
      visualStyleId: styleSelect.value,
      duration: state.duration,
      voiceoverLanguage: state.voiceover,
      ctaText: resolvedCta
    };

    window.dispatchEvent(new CustomEvent('chatgptWidgetSubmit', { detail: detailPayload }));

    var primaryProduct = productImages.length ? productImages : extraRefs;
    var productText = primaryProduct.map(function (f) {
      return f.file.name + (f.fileId ? ' (fileId=' + f.fileId + ')' : '') + (f.downloadUrl ? ' [url=' + f.downloadUrl + ']' : '');
    }).join('; ');

    var modelLines = [];
    if (state.modelMode === 'custom') {
      var mText = modelImages.map(function (f) {
        return f.file.name + (f.fileId ? ' (fileId=' + f.fileId + ')' : '') + (f.downloadUrl ? ' [url=' + f.downloadUrl + ']' : '');
      }).join('; ');
      modelLines.push('- Pilihan Model: Upload foto model sendiri (custom_upload, includeModel: true)');
      modelLines.push('- IMAGE_A (Foto Model): ' + mText);
    } else if (state.modelMode === 'gallery') {
      var gm = MODELS.find(function (m) { return m.id === state.galleryModelId; });
      modelLines.push('- Pilihan Model: AI Model Gallery -> modelId=' + state.galleryModelId + (gm ? ' (' + gm.label + ')' : '') + ', includeModel: true');
      if (gm) modelLines.push('- imageARef: ' + gm.appearanceAnchor);
    } else {
      modelLines.push('- Pilihan Model: Tanpa model (includeModel: false, modelId: "none")');
    }

    var promptText = [
      'Berikut parameter & aset upload Iklan Produk dari Widget ChatGPT (100% pilihan klik):',
      '- Kategori Produk: ' + state.categoryId,
      '- Nama Produk / Brand: ' + resolvedProductName,
      resolvedFeatures ? '- Fitur Utama: ' + resolvedFeatures : null,
      '- IMAGE_B (Foto Produk Wajib): ' + productText,
      extraRefs.length && productImages.length ? '- Referensi Tambahan: ' + extraRefs.map(function (f) { return f.file.name + (f.fileId ? ' (fileId=' + f.fileId + ')' : ''); }).join('; ') : null,
      modelLines.join('\\n'),
      '- Platform & Rasio: ' + activeRatio.platform + ' -> aspectRatio="' + activeRatio.ratio + '"',
      '- Pengaturan Produksi: visualStyleId="' + detailPayload.visualStyleId + '", duration="' + detailPayload.duration + '", voiceoverLanguage="' + detailPayload.voiceoverLanguage + '", ctaText="' + detailPayload.ctaText + '"',
      '',
      'INSTRUKSI UNTUK CHATGPT: Baca detail visual dari fileId IMAGE_B (termasuk nama produk/brand bila [AUTO_READ_FROM_IMAGE_B]) dan IMAGE_A bila ada, lalu langsung panggil tool flowstoryboard_pro dengan projectType="ad", seluruh parameter produksi di atas, imageBRef berisi deskripsi lengkap IMAGE_B, serta modelId/imageARef/includeModel sesuai pilihan agar aturan OUTFIT_3_QUARTER_VIEW aktif di semua 9 panel. Jangan minta user mengetik ulang apa pun.'
    ].filter(Boolean).join('\\n');

    if (window.openai && typeof window.openai.sendFollowUpMessage === 'function') {
      try {
        await window.openai.sendFollowUpMessage({ prompt: promptText, scrollToBottom: true });
        showToast('Terkirim! ' + state.files.length + ' gambar • ' + activeRatio.platform + ' (' + activeRatio.ratio + ')');
      } catch (err) {
        showToast('Gagal kirim ke ChatGPT: ' + (err && err.message ? err.message : 'error'));
      }
    } else {
      showToast('Tersimpan: ' + state.files.length + ' gambar • ' + activeRatio.platform + ' (' + activeRatio.ratio + ')');
    }
    applyBtn.disabled = false;
  });

  renderCategoryAndFeaturePills();
  renderBrandAndCtaPills();
  renderGalleryCards();
  syncModelModeUI();
  renderRatioOptions();
  updateSummary();
})();
</script>
</body>
</html>`;
}
