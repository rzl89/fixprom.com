/**
 * OpenAI Apps SDK / MCP Apps UI Widget for Product Advertisement Form
 * Resource URI: ui://widget/product-ad-form.html
 * MIME Type: text/html;profile=mcp-app
 *
 * 100% click-first UX + ChatGPT Dark Mode UI (#171717 / #212121 / #10a37f) with inline CSS (zero CDN).
 * Exports reusable `getProductAdSharedAssets` so both standalone Product Ad and the unified
 * FlowStoryboard Workflow Studio share one dropzone, Vision compressor, gallery, ratio cards,
 * direct `tools/call` storyboard generator, and 1-click Copy Result Viewer with zero duplication.
 */

import {
  AI_MODEL_GALLERY,
  OUTFIT_3QV_VERBATIM_PROMPT,
} from './product-ad-models.mjs';
import { buildMcpAppBridgeSnippet, SHARED_RESULT_CSS } from './mcp-app-bridge.mjs';

const KODE_BLOK_1_PRECISION_LOCK_RULE = {
  pixel_exact_lock: '100% Pixel-Exact Identity & Product Lock',
  anti_obstruction_label_bpom_logo: 'Anti-Obstruction Label/BPOM/Logo Lock',
  real_world_physical_scale: 'Real-World Physical Scale & Harmony',
};

export const PRODUCT_AD_WIDGET_URI = 'ui://widget/product-ad-form.html';
export const PRODUCT_AD_WIDGET_MIME = 'text/html;profile=mcp-app';

export function getProductAdToolMeta() {
  return {
    ui: { resourceUri: PRODUCT_AD_WIDGET_URI, visibility: ['model', 'app'] },
    'openai/outputTemplate': PRODUCT_AD_WIDGET_URI,
    'openai/widgetAccessible': true,
    'openai/toolInvocation/invoking': 'Menyiapkan widget upload aset & pilihan klik Iklan Produk...',
    'openai/toolInvocation/invoked': 'Widget upload & pilihan klik Iklan Produk siap',
  };
}

export function getProductAdSharedAssets(styles = [], idPrefix = '', _initialCategories = []) {
  const p = idPrefix;
  const ids = {
    mediaFileInput: 'media-file-input',
    dropzone: 'dropzone',
    previewGrid: 'preview-grid',
    fileCountBadge: 'file-count-badge',
    modelModeLabel: 'model-mode-label',
    catPills: 'cat-pills',
    brandPills: 'brand-pills',
    toggleManualBrand: 'toggle-manual-brand',
    manualBrandWrap: 'manual-brand-wrap',
    prodName: 'prod-name',
    featurePills: 'feature-pills',
    toggleManualFeatures: 'toggle-manual-features',
    manualFeaturesWrap: 'manual-features-wrap',
    prodFeatures: 'prod-features',
    galleryWrap: 'gallery-wrap',
    galleryCards: 'gallery-cards',
    ratioGrid: 'ratio-grid',
    selectedRatioLabel: 'selected-ratio-label',
    styleSelect: `${p}ad-style-select`,
    styleGrid: `${p}ad-style-grid`,
    stylePreviewBox: `${p}ad-style-preview`,
    durPills: `${p}dur-pills`,
    voPills: `${p}vo-pills`,
    ctaPills: `${p}cta-pills`,
    toggleManualCta: `${p}toggle-manual-cta`,
    manualCtaWrap: `${p}manual-cta-wrap`,
    ctaInput: `${p}cta-input`,
  };

  const DEFAULT_22_VISUAL_STYLES = [
    { id: '01_cinematic_realistic', name: '01 — Ultra Photorealistic Cinematic', description: 'Pencahayaan dramatis 35mm film look, tekstur kulit nyata, shallow depth of field, warna sinematik natural.', negative_prompt: 'no cartoon look, no illustration look, no plastic or over-smoothed skin, no CGI look' },
    { id: '02_anime_ghibli', name: '02 — Studio Ghibli Anime', description: 'Ilustrasi indah bergaya anime klasik Ghibli, palet warna pastel hangat, latar lukisan tangan kaya detail.', negative_prompt: 'no photorealism, no 3D render look, no glossy plastic shading, no neon lighting' },
    { id: '03_3d_animation', name: '03 — 3D Cartoon Animation', description: 'Animasi 3D modern berkualitas studio layar lebar (Pixar/Disney), karakter ekspresif, pencahayaan lembut.', negative_prompt: 'no photorealism, no flat 2D look, no uncanny realistic skin' },
    { id: '04_2d_cartoon', name: '04 — 2D Cartoon (Flat Colors, Bold Outlines)', description: 'Kartun 2D klasik dengan garis tegas, warna flat solid cerah, visual bersih dan dinamis.', negative_prompt: 'no 3D rendering, no photorealism, no soft gradient shading' },
    { id: '05_modern_anime', name: '05 — Modern Anime (Shonen Style)', description: 'Anime modern penuh energi, efek aksi dinamis, garis karakter tajam, pencahayaan kontras tinggi.', negative_prompt: 'no retro 80s anime, no western cartoon, no 3D CGI' },
    { id: '06_claymation', name: '06 — Stop-Motion / Claymation', description: 'Tekstur lempung plastisin otentik, sidik jari mikro halus, pencahayaan studio meja miniatur.', negative_prompt: 'no smooth CGI, no live-action actors, no flat 2D' },
    { id: '07_3d_product_commercial', name: '07 — Glossy 3D Commercial (Studio Look)', description: 'Render studio iklan 3D mewah, refleksi bersih tajam, partikel melayang mikro, lighting softbox studio.', negative_prompt: 'no amateur photography, no harsh direct flash, no dirty background' },
    { id: '08_vintage_35mm', name: '08 — Vintage Retro 35mm Film', description: 'Grain film organik Kodak Portra 400, nuansa warna hangat retro 70/80-an, flare lensa alami.', negative_prompt: 'no digital sharp look, no modern CGI, no high-gloss studio lighting' },
    { id: '09_neon_music_video', name: '09 — Neon Stylized Music-Video Look', description: 'Pencahayaan neon cyberpunk vibran, suasana malam dramatis, kontras magenta dan cyan mencolok.', negative_prompt: 'no dull muted colors, no flat daylight look, no washed-out neon' },
    { id: '10_documentary_realism', name: '10 — Documentary Realism', description: 'Tampilan dokumenter otentik, pencahayaan alami tanpa polesan studio, kamera genggam stabil, realistis.', negative_prompt: 'no stylized color grading, no glamour lighting, no staged posing' },
    { id: '11_stickman', name: '11 — Stickman Minimalist Animation (Viral Spec)', description: 'Karakter figur stik bergaris putih bersih di atas latar gelap dengan ekspresi cepat yang viral.', negative_prompt: 'no photorealism, no 3D render, no complex anatomical humans' },
    { id: '12_stylized_pixar', name: '12 — Stylized Pixar / 3D Character', description: 'Karakter 3D CGI menggemaskan dengan mata ekspresif, pencahayaan volumetric hangat.', negative_prompt: 'no 2D comic art, no flat 2D illustration, no live-action photo' },
    { id: '13_surreal_fantasy', name: '13 — Surreal / Fantasy Ethereal', description: 'Dunia fantasi magis dengan partikel bercahaya bioluminescent, warna pastel mimpi, atmosfer etereal.', negative_prompt: 'no mundane office lighting, no flat documentary realism' },
    { id: '14_minimalist_faceless', name: '14 — Minimalist Faceless Aesthetic', description: 'Siluet elegan tanpa detail wajah rumit, palet warna monokrom atau earth-tone modern.', negative_prompt: 'no hyper-detailed facial close-ups, no cluttered neon backgrounds' },
    { id: '15_ugc_handheld', name: '15 — UGC Smartphone Handheld (Raw TikTok Look)', description: 'Rekaman kamera smartphone alami tanpa lighting studio, tekstur kulit autentik untuk hook UGC.', negative_prompt: 'no studio softbox lighting, no airbrushed skin, no CGI look' },
    { id: '16_spiderverse_halftone', name: '16 — Spider-Verse 2.5D Comic Halftone', description: 'Animasi 3D bergaya buku komik 2.5D dengan titik halftone Ben-Day dan garis tinta ekspresif.', negative_prompt: 'no photorealism, no smooth gradients without halftone' },
    { id: '17_y2k_minidv', name: '17 — Y2K / MiniDV Camcorder Retro', description: 'Estetika kamera digital awal 2000-an dengan bloom sorotan sensor CCD dan nostalgia retro.', negative_prompt: 'no modern 4K razor sharpness, no HDR tone mapping' },
    { id: '18_dark_editorial_3d', name: '18 — Dark Moody Editorial / 3D Glassmorphism', description: 'Visual tech & produk premium berlatar obsidian gelap dengan rim light cyan-indigo tajam.', negative_prompt: 'no bright daylight, no cluttered pastel background' },
    { id: '19_isometric_diorama', name: '19 — Cozy Isometric / Tilt-Shift Diorama', description: 'Miniatur ruang isometrik hangat dengan efek tilt-shift bokeh dan lampu keemasan.', negative_prompt: 'no wide flat horizon, no gritty harsh shadows' },
    { id: '20_paper_felt_craft', name: '20 — Paper Cutout / Felt Craft Stop-Motion', description: 'Kerajinan potongan kertas karton berlapis dan kain felt wol dengan bayangan studio nyata.', negative_prompt: 'no glossy metallic reflections, no photorealistic human skin' },
    { id: '21_motion_explainer', name: '21 — Motion Graphic / Infographic Explainer', description: 'Animasi motion-graphics vektor 2D/2.5D modern dengan kartu data dan aksen kontras tinggi.', negative_prompt: 'no photorealistic human skin, no messy cluttered backgrounds' },
    { id: '22_dark_noir_mystery', name: '22 — Dark Atmospheric Noir / Mystery', description: 'Sinematografi neo-noir penuh ketegangan dengan bayangan chiaroscuro dalam & pantulan dramatis.', negative_prompt: 'no bright pastel colors, no cheerful cartoon look' },
  ];

  const effectiveStyles =
    Array.isArray(styles) && styles.length >= 22
      ? styles.map((s, idx) => ({
          id: s.id,
          name: /^\d{2}/.test(String(s.name || ''))
            ? s.name
            : `${String(idx + 1).padStart(2, '0')} — ${s.name}`,
          description: s.description || '',
          negative_prompt: s.negative_prompt || '',
        }))
      : DEFAULT_22_VISUAL_STYLES;

  const modelsJson = JSON.stringify(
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

  const stylesJson = JSON.stringify(effectiveStyles).replace(/<\//g, '<\\/');
  const idsJson = JSON.stringify(ids).replace(/<\//g, '<\\/');
  const outfit3qvJson = JSON.stringify(OUTFIT_3QV_VERBATIM_PROMPT).replace(/<\//g, '<\\/');
  const precisionLockJson = JSON.stringify(KODE_BLOK_1_PRECISION_LOCK_RULE).replace(/<\//g, '<\\/');

  const css = `
  .ad-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  @media (max-width: 520px) { .ad-grid-2 { grid-template-columns: 1fr; } }
  .ad-sec-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; gap: 8px; flex-wrap: wrap; }
  .ad-sec-label { font-size: 11.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #d4d4d8; margin: 0; }
  .ad-badge-count { font-size: 11px; font-weight: 500; padding: 2px 10px; border-radius: 999px; background: #2b2b2b; color: #a1a1aa; border: 1px solid #383838; }
  .ad-badge-accent { font-size: 12px; font-weight: 500; color: #10a37f; }
  .ad-field-label { display: block; font-size: 11.5px; font-weight: 500; color: #a1a1aa; margin-bottom: 6px; }
  .ad-toggle-link { background: none; border: none; color: #fbbf24; font-size: 11.5px; cursor: pointer; padding: 0; text-decoration: underline; }
  .ad-pills { display: flex; flex-wrap: wrap; gap: 7px; }
  .ad-pill-btn {
    padding: 7px 11px; border-radius: 999px; border: 1px solid #383838; background: #2b2b2b;
    color: #e4e4e7; font-size: 12px; font-weight: 500; cursor: pointer; transition: all 0.15s;
  }
  .ad-pill-btn:hover { background: #343434; border-color: #71717a; }
  .ad-pill-btn.active { background: rgba(16, 163, 127, 0.18); border-color: #10a37f; color: #6ee7b7; font-weight: 600; }
  .dropzone {
    display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
    padding: 20px 16px; border-radius: 16px; border: 2px dashed rgba(82, 82, 91, 0.85);
    background: rgba(43, 43, 43, 0.6); cursor: pointer; transition: border-color 0.15s, background 0.15s; outline: none;
  }
  .dropzone:hover, .dropzone.drag-active { border-color: rgba(16, 163, 127, 0.85); background: rgba(16, 163, 127, 0.08); }
  .dz-icon {
    width: 42px; height: 42px; border-radius: 13px; background: #212121; border: 1px solid #383838;
    display: flex; align-items: center; justify-content: center; margin-bottom: 8px; color: #d4d4d8;
  }
  .dz-title { margin: 0; font-size: 13.5px; font-weight: 500; color: #e4e4e7; }
  .dz-sub { margin: 4px 0 0; font-size: 11.5px; color: #a1a1aa; }
  .preview-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 12px; }
  @media (max-width: 480px) { .preview-grid { grid-template-columns: repeat(2, 1fr); } }
  .prev-card { border-radius: 14px; overflow: hidden; background: #2b2b2b; border: 1px solid #383838; display: flex; flex-direction: column; }
  .prev-img-wrap { position: relative; aspect-ratio: 1 / 1; width: 100%; background: #18181b; overflow: hidden; }
  .prev-img-wrap img { position: relative; z-index: 2; width: 100%; height: 100%; object-fit: cover; display: block; }
  .prev-canvas { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; object-fit: cover; display: block; }
  .btn-remove {
    position: absolute; top: 6px; right: 6px; z-index: 4; width: 26px; height: 26px; border-radius: 999px;
    background: rgba(0, 0, 0, 0.72); border: none; color: #e4e4e7;
    display: flex; align-items: center; justify-content: center; cursor: pointer;
  }
  .btn-remove:hover { background: #ef4444; color: #ffffff; }
  .btn-tag {
    position: absolute; bottom: 6px; left: 6px; z-index: 4; padding: 2px 8px; font-size: 11px; font-weight: 600;
    border-radius: 8px; border: 1px solid transparent; cursor: pointer; backdrop-filter: blur(6px);
  }
  .tag-produk { background: rgba(16, 185, 129, 0.25); color: #6ee7b7; border-color: rgba(16, 185, 129, 0.4); }
  .tag-model { background: rgba(14, 165, 233, 0.25); color: #7dd3fc; border-color: rgba(14, 165, 233, 0.4); }
  .tag-referensi { background: rgba(245, 158, 11, 0.25); color: #fcd34d; border-color: rgba(245, 158, 11, 0.4); }
  .prev-meta { padding: 7px 9px; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .prev-name { font-size: 11px; color: #e4e4e7; margin: 0; }
  .prev-size { font-size: 10px; color: #71717a; flex-shrink: 0; }
  .prev-host { padding: 0 9px 7px; font-size: 10px; color: #a1a1aa; }
  .mode-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .gallery-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-top: 8px; }
  @media (max-width: 500px) { .mode-grid, .gallery-grid { grid-template-columns: 1fr; } }
  .mode-btn, .gallery-card {
    padding: 9px 10px; border-radius: 12px; border: 1px solid #383838;
    background: rgba(43, 43, 43, 0.7); color: #d4d4d8; text-align: left; cursor: pointer; transition: all 0.15s;
  }
  .gallery-card { display: flex; align-items: center; gap: 10px; }
  .gallery-avatar { width: 46px; height: 56px; border-radius: 9px; object-fit: cover; object-position: top; border: 1px solid #3f3f46; flex-shrink: 0; background: #18181b; }
  .gallery-meta { min-width: 0; flex: 1; }
  .gender-badge { display: inline-block; font-size: 9.5px; font-weight: 600; padding: 1px 6px; border-radius: 999px; margin-right: 4px; margin-bottom: 3px; }
  .gender-f { background: rgba(244, 63, 94, 0.18); color: #fda4af; border: 1px solid rgba(244, 63, 94, 0.35); }
  .gender-m { background: rgba(14, 165, 233, 0.18); color: #7dd3fc; border: 1px solid rgba(14, 165, 233, 0.35); }
  .hijab-badge { background: rgba(16, 185, 129, 0.18); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.35); }
  .mode-btn:hover, .gallery-card:hover { background: #343434; }
  .mode-btn.active, .gallery-card.active { background: rgba(16, 163, 127, 0.15); border-color: #10a37f; color: #f4f4f5; }
  .mode-title { display: block; font-size: 12px; font-weight: 600; }
  .mode-desc { display: block; font-size: 10.5px; color: #a1a1aa; margin-top: 2px; }
  .ratio-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 9px; }
  @media (max-width: 500px) { .ratio-grid { grid-template-columns: repeat(2, 1fr); } }
  .ratio-btn {
    display: flex; align-items: center; gap: 10px; padding: 10px 11px; border-radius: 14px;
    border: 1px solid #383838; background: rgba(43, 43, 43, 0.7); color: #d4d4d8;
    text-align: left; cursor: pointer; transition: all 0.15s;
  }
  .ratio-btn:hover { background: #343434; border-color: #71717a; }
  .ratio-btn.active { background: rgba(16, 163, 127, 0.15); border-color: #10a37f; color: #f4f4f5; }
  .ratio-icon-box { width: 32px; height: 32px; border-radius: 10px; background: #212121; border: 1px solid #383838; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .ratio-shape { display: block; border-radius: 3px; border: 2px solid #a1a1aa; }
  .ratio-btn.active .ratio-shape { border-color: #10a37f; background: rgba(16, 163, 127, 0.2); }
  .ratio-platform { display: block; font-size: 12.5px; font-weight: 600; }
  .ratio-sub { display: block; font-size: 11px; color: #a1a1aa; }
  .ratio-btn.active .ratio-sub { color: #10a37f; font-weight: 500; }
  .ad-section-stack { display: flex; flex-direction: column; gap: 20px; }
  .ad-input {
    width: 100%; padding: 9px 11px; background: #2b2b2b; border: 1px solid #383838;
    border-radius: 12px; color: #f4f4f5; font-size: 12.5px; font-family: inherit; outline: none;
  }
  .ad-input:focus { border-color: #10a37f; }
  .ad-style-grid {
    display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px;
    max-height: 196px; overflow-y: auto; padding-right: 4px; margin-top: 8px;
  }
  @media (max-width: 520px) { .ad-style-grid { grid-template-columns: 1fr; } }
  .ad-style-chip {
    display: flex; flex-direction: column; align-items: flex-start; text-align: left;
    padding: 7px 9px; border-radius: 10px; border: 1px solid #383838;
    background: rgba(39, 39, 42, 0.7); color: #d4d4d8; cursor: pointer; transition: all 0.15s;
  }
  .ad-style-chip:hover { background: #343434; border-color: #71717a; }
  .ad-style-chip.active { background: rgba(16, 163, 127, 0.16); border-color: #10a37f; color: #f4f4f5; }
  .ad-style-chip-title { font-size: 11.5px; font-weight: 600; line-height: 1.25; }
  .ad-style-chip-desc { font-size: 10px; color: #a1a1aa; margin-top: 2px; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .ad-style-preview {
    margin-top: 8px; padding: 9px 11px; border-radius: 11px;
    background: rgba(16, 163, 127, 0.08); border: 1px solid rgba(16, 163, 127, 0.32);
    font-size: 11px; color: #d4d4d8; line-height: 1.45;
  }
  .ad-style-preview strong { color: #6ee7b7; }
  `;

  const sectionsHtml = `
  <div class="ad-section-stack">
    <section aria-labelledby="upload-section-title">
      <div class="ad-sec-head">
        <label id="upload-section-title" for="${ids.mediaFileInput}" class="ad-sec-label">1. Upload Gambar (Produk &amp; Model)</label>
        <span id="${ids.fileCountBadge}" class="ad-badge-count">0 file</span>
      </div>

      <div id="${ids.dropzone}" role="button" tabindex="0" aria-label="Klik atau seret gambar produk dan model ke sini" class="dropzone">
        <input type="file" id="${ids.mediaFileInput}" accept="image/*" multiple class="hidden" />
        <div class="dz-icon">
          <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
        </div>
        <p class="dz-title">Klik untuk pilih atau seret gambar ke sini</p>
        <p class="dz-sub">Upload gambar Produk &amp; Model sekaligus • Klik label badge di kartu untuk ubah Produk / Model</p>
      </div>

      <div id="${ids.previewGrid}" class="preview-grid hidden"></div>
    </section>

    <section>
      <div class="ad-sec-head">
        <h2 class="ad-sec-label">2. Kategori, Produk &amp; Model (Cukup Klik)</h2>
        <span class="ad-badge-accent" id="${ids.modelModeLabel}">Upload Foto Sendiri</span>
      </div>

      <div style="margin-bottom:12px;">
        <span class="ad-field-label">Kategori Produk Komersial (6 Pilihan Presisi)</span>
        <div class="ad-pills" id="${ids.catPills}"></div>
      </div>

      <div style="margin-bottom:12px;">
        <div class="ad-sec-head" style="margin-bottom:6px;">
          <span class="ad-field-label" style="margin:0;">Identitas Produk / Brand</span>
          <button type="button" class="ad-toggle-link" id="${ids.toggleManualBrand}">+ Tulis nama brand manual (opsional)</button>
        </div>
        <div class="ad-pills" id="${ids.brandPills}"></div>
        <div id="${ids.manualBrandWrap}" class="hidden" style="margin-top:8px;">
          <input id="${ids.prodName}" class="ad-input" type="text" placeholder="Opsional: ketik nama produk/brand spesifik..." />
        </div>
      </div>

      <div style="margin-bottom:12px;">
        <div class="ad-sec-head" style="margin-bottom:6px;">
          <span class="ad-field-label" style="margin:0;">Fitur Utama Produk (Bisa pilih lebih dari 1)</span>
          <button type="button" class="ad-toggle-link" id="${ids.toggleManualFeatures}">+ Tulis fitur manual (opsional)</button>
        </div>
        <div class="ad-pills" id="${ids.featurePills}"></div>
        <div id="${ids.manualFeaturesWrap}" class="hidden" style="margin-top:8px;">
          <input id="${ids.prodFeatures}" class="ad-input" type="text" placeholder="Opsional: fitur tambahan..." />
        </div>
      </div>

      <span class="ad-field-label">Pilihan Model (IMAGE_A)</span>
      <div class="mode-grid" role="radiogroup" aria-label="Pilihan model">
        <button type="button" class="mode-btn active" data-ad-mode="custom">
          <span class="mode-title">A. Foto Model Sendiri</span>
          <span class="mode-desc">Pakai foto berlabel Model di atas</span>
        </button>
        <button type="button" class="mode-btn" data-ad-mode="gallery">
          <span class="mode-title">B. AI Model Gallery</span>
          <span class="mode-desc">Klik dari 9 model resmi</span>
        </button>
        <button type="button" class="mode-btn" data-ad-mode="none">
          <span class="mode-title">C. Tanpa Model</span>
          <span class="mode-desc">Fokus produk saja</span>
        </button>
      </div>

      <div id="${ids.galleryWrap}" class="hidden" style="margin-top:10px;">
        <span class="ad-field-label">Klik Salah Satu Model AI Gallery</span>
        <div id="${ids.galleryCards}" class="gallery-grid"></div>
      </div>
    </section>

    <section aria-labelledby="ratio-section-title">
      <div class="ad-sec-head">
        <h2 id="ratio-section-title" class="ad-sec-label">3. Pilihan Rasio Video</h2>
        <span id="${ids.selectedRatioLabel}" class="ad-badge-accent">TikTok (9:16)</span>
      </div>
      <div id="${ids.ratioGrid}" role="radiogroup" aria-label="Pilih rasio video" class="ratio-grid"></div>
    </section>

    <section>
      <div class="ad-sec-head">
        <h2 class="ad-sec-label">4. Gaya Visual, Durasi, Voiceover &amp; CTA</h2>
      </div>

      <div style="margin-bottom:12px;">
        <div class="ad-sec-head" style="margin-bottom:6px;">
          <label class="ad-field-label" for="${ids.styleSelect}" style="margin:0;">22 Gaya Visual Resmi (Dikalibrasi Presisi Sesuai Produk)</label>
          <span class="ad-badge-count">22 Gaya Visual</span>
        </div>
        <select id="${ids.styleSelect}" class="ad-input" aria-label="Pilih salah satu dari 22 Gaya Visual"></select>
        <div id="${ids.styleGrid}" class="ad-style-grid" role="listbox" aria-label="Daftar 22 Gaya Visual"></div>
        <div id="${ids.stylePreviewBox}" class="ad-style-preview"></div>
      </div>

      <div class="ad-grid-2" style="margin-bottom:12px;">
        <div>
          <span class="ad-field-label">Durasi Video</span>
          <div class="ad-pills" id="${ids.durPills}">
            <button type="button" class="ad-pill-btn" data-ad-dur="10s">10s</button>
            <button type="button" class="ad-pill-btn active" data-ad-dur="15s">15s</button>
            <button type="button" class="ad-pill-btn" data-ad-dur="30s">30s</button>
            <button type="button" class="ad-pill-btn" data-ad-dur="60s">60s</button>
          </div>
        </div>
        <div>
          <span class="ad-field-label">Voiceover</span>
          <div class="ad-pills" id="${ids.voPills}">
            <button type="button" class="ad-pill-btn active" data-ad-vo="ID">ID (Disarankan)</button>
            <button type="button" class="ad-pill-btn" data-ad-vo="EN">EN</button>
            <button type="button" class="ad-pill-btn" data-ad-vo="NONE">NONE</button>
          </div>
        </div>
      </div>

      <div>
        <div class="ad-sec-head" style="margin-bottom:6px;">
          <span class="ad-field-label" style="margin:0;">Teks CTA Panel 9</span>
          <button type="button" class="ad-toggle-link" id="${ids.toggleManualCta}">+ Tulis CTA manual (opsional)</button>
        </div>
        <div class="ad-pills" id="${ids.ctaPills}"></div>
        <div id="${ids.manualCtaWrap}" class="hidden" style="margin-top:8px;">
          <input id="${ids.ctaInput}" class="ad-input" type="text" placeholder="Opsional: teks CTA kustom..." />
        </div>
      </div>
    </section>
  </div>
  `;

  const initFnJs = `
function initFixpromProductAdController(opts) {
  var bridge = opts.bridge;
  var IDS = ${idsJson};
  var MODELS = ${modelsJson};
  var STYLES = ${stylesJson};
  var VERBATIM_OUTFIT_3QV = ${outfit3qvJson};
  var PRECISION_LOCK = ${precisionLockJson};
  var $ad = function (k) { return document.getElementById(IDS[k]); };

  var CATEGORIES = [
    { id: '1', label: '1. Skincare & Beauty', features: ['Mencerahkan & Glowing', 'Cepat Meresap', 'Melembapkan 24 Jam', 'BPOM & Aman Harian'] },
    { id: '2', label: '2. F&B / Minuman', features: ['Rasa Autentik Creamy', 'Bahan Segar Pilihan', 'Kemasan Praktis', 'Cocok Temani Aktivitas'] },
    { id: '3', label: '3. Gadget & Tech', features: ['Desain Ringkas & Elegan', 'Baterai Tahan Lama', 'Koneksi Cepat', 'Fitur Pintar Harian'] },
    { id: '4', label: '4. Fashion & Apparel', features: ['Bahan Adem & Nyaman', 'Cutting Rapi Elegan', 'Anti Kusut', 'Jahitan Rapi Premium'] },
    { id: '5', label: '5. Parfum & Luxury', features: ['Wangi Tahan 12 Jam', 'Aroma Mewah Berkelas', 'Botol Eksklusif', 'Cocok Acara Spesial'] },
    { id: '6', label: '6. Software / SaaS', features: ['Otomatisasi 1 Klik', 'Hemat Waktu Kerja', 'Integrasi Mudah', 'Dashboard Real-Time'] }
  ];

  function classifyProductTypeClient(catText, prodName) {
    var txt = String(catText || '') + ' ' + String(prodName || '');
    if (/fashion|apparel|pakaian|baju|dress|gamis|hijab|kerudung|pashmina|tunik|kemeja|jaket|hoodie|blazer|sweater|knitwear|kaos|celana|rok|sepatu|sandal|kacamata|jam tangan|jewelry|perhiasan|outfit|busana|outerwear|tas/i.test(txt)) {
      return 'wearable';
    }
    if (/saas|software|aplikasi|app|website|web app|dashboard|ebook|platform|digital|fintech|plugin|kursus|course|ai tool/i.test(txt)) {
      return 'digital';
    }
    return 'physical';
  }

  function buildUniversalOutfit3qvClient(catText, prodName) {
    var pType = classifyProductTypeClient(catText, prodName);
    if (pType === 'wearable') {
      return VERBATIM_OUTFIT_3QV;
    }
    var modeRule = pType === 'digital'
      ? '- PRODUCT MODE (DIGITAL / SOFTWARE / SAAS): The model wears clean neutral studio attire matching Image 1 and holds/presents a smartphone, tablet, or laptop displaying the EXACT UI screen from Image 2 clearly toward camera across ALL THREE views (no invented screens).'
      : '- PRODUCT MODE (PHYSICAL / NON-FASHION UNIVERSAL PRODUCT): Keep Image 1 character in clean neutral studio attire while naturally holding, cradling, or showcasing the EXACT Image 2 product near chest/shoulder height across ALL THREE views, with primary front label/logo cleanly facing camera, fingers never obscuring logo/text/BPOM/Halal/SNI marks, and accurate 1:1 real-world physical scale.';
    return [
      'OUTFIT 3 QUARTER VIEW',
      'You are given two reference images:',
      '• Image 1 = The character FACE & IDENTITY reference',
      '• Image 2 = The PRODUCT reference (' + pType.toUpperCase() + ')',
      'TASK: Generate a SINGLE LANDSCAPE-ORIENTED image containing three distinct medium close-up (waist-up) views of the exact same character integrated cleanly with the exact Image 2 product placed side-by-side.',
      '- LEFT SIDE: Left profile / 3/4 view of the character + Image 2 product cleanly visible.',
      '- CENTER: Front-facing view of the character looking directly at camera + Image 2 product cleanly visible.',
      '- RIGHT SIDE: Right profile / 3/4 view of the character + Image 2 product cleanly visible.',
      'CRITICAL FACE, PRODUCT & INTEGRATION RULES:',
      '- Face Lock: 100% pixel-exact match to Image 1 across ALL THREE views (no changes to facial features, skin tone, or hair/hijab).',
      '- Product Lock: Reproduce Image 2 silhouette, packaging, cap/lid, Brand HEX colors, logo, OCR text, barcode, and regulatory marks pixel-identically.',
      modeRule,
      'DETAILS:',
      '- Framing: Each view is medium close-up (waist-up, head to stomach).',
      '- Background: PURE SOLID WHITE background (#FFFFFF) with no dividing lines or extra clutter.',
      'CAMERA & QUALITY (CINEMATIC MASTERPIECE): Shot on ARRI Alexa 65 with 35mm Prime Lens, 8K RAW photographic precision.'
    ].join('\\n');
  }

  function buildStyleProductCalibrationClient(styleObj, prodCatLabel, prodName, withModel) {
    var sId = (styleObj && styleObj.id) ? String(styleObj.id) : '01_cinematic_realistic';
    var sName = (styleObj && styleObj.name) ? String(styleObj.name) : sId;
    var sDesc = (styleObj && styleObj.description) ? String(styleObj.description) : '';
    var pType = classifyProductTypeClient(prodCatLabel, prodName);
    var isStylized = /anime|ghibli|cartoon|claymation|stickman|pixar|spiderverse|paper_felt|motion_explainer|surreal|isometric/i.test(sId);
    var isDarkOrNeon = /neon|dark_editorial|noir/i.test(sId);
    var fidelityNote = pType === 'wearable'
      ? 'Pertahankan potongan baju/hijab, tekstur kain, jahitan, kancing, dan warna HEX asli IMAGE_B secara presisi.'
      : pType === 'digital'
        ? 'Pastikan tampilan layar UI/aplikasi dari IMAGE_B bersih tanpa silau atau teks terdistorsi.'
        : 'Pertahankan siluet kemasan/botol/kotak, tutup, warna brand HEX, logo, teks OCR, dan label BPOM/Halal/SNI dari IMAGE_B 100% akurat dan terbaca.';
    var styleSyncNote = isStylized
      ? 'Terapkan gaya visual "' + sName + '" secara penuh pada atmosfer, pencahayaan, dan lingkungan sambil menjaga identitas logo, bentuk kemasan, dan teks produk IMAGE_B tetap akurat.'
      : isDarkOrNeon
        ? 'Kalibrasikan pencahayaan "' + sName + '" dengan rim-light terpisah dan key-light netral khusus pada permukaan produk agar label & warna produk IMAGE_B tetap 100% akurat.'
        : 'Selaraskan lighting, color grading, refleksi material, dan mood "' + sName + '" secara presisi dengan karakter material produk (' + (prodName || prodCatLabel) + ').';
    return {
      styleId: sId,
      styleName: sName,
      styleDescription: sDesc,
      productType: pType,
      summaryLine: sName + ' → ' + (prodName || prodCatLabel) + ': ' + fidelityNote + ' ' + styleSyncNote,
      kodeBlokRule: 'Kalibrasi "' + sName + '" ke produk "' + (prodName || prodCatLabel) + '" (' + pType.toUpperCase() + ', ' + (withModel ? 'WITH MODEL' : 'WITHOUT MODEL') + '): ' + fidelityNote + ' ' + styleSyncNote
    };
  }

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
    categoryId: '1',
    brandPreset: 'auto_from_photo',
    selectedFeatures: ['Mencerahkan & Glowing', 'Cepat Meresap'],
    modelMode: 'custom',
    galleryModelId: MODELS[0] ? MODELS[0].id : 'f_01',
    selectedRatioId: 'tiktok',
    styleId: STYLES[0] ? STYLES[0].id : '01_cinematic_realistic',
    duration: '15s',
    voiceover: 'ID',
    cta: 'Pesan Sekarang'
  };

  var notify = function (m) { if (typeof opts.onToast === 'function') opts.onToast(m); };

  var styleSelect = $ad('styleSelect');
  (STYLES.length ? STYLES : [{ id: '01_cinematic_realistic', name: '01 — Ultra Photorealistic Cinematic', description: '' }]).forEach(function (s) {
    var opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    styleSelect.appendChild(opt);
  });
  styleSelect.value = state.styleId;

  function renderStylePickerAndCalibration() {
    var styleGrid = $ad('styleGrid');
    var previewBox = $ad('stylePreviewBox');
    var activeStyle = STYLES.find(function (s) { return s.id === state.styleId; }) || STYLES[0];
    var quickCatObj = CATEGORIES.find(function (c) { return c.id === state.categoryId; }) || CATEGORIES[0];
    var prodInputEl = $ad('prodName');
    var prodLabel = (prodInputEl && prodInputEl.value.trim()) ? prodInputEl.value.trim() : quickCatObj.label;

    if (styleGrid) {
      styleGrid.innerHTML = '';
      STYLES.forEach(function (s) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'ad-style-chip' + (s.id === state.styleId ? ' active' : '');
        chip.setAttribute('role', 'option');
        chip.setAttribute('aria-selected', String(s.id === state.styleId));
        var t = document.createElement('span');
        t.className = 'ad-style-chip-title';
        t.textContent = s.name;
        var d = document.createElement('span');
        d.className = 'ad-style-chip-desc';
        d.textContent = s.description || 'Gaya visual sinematik terkalibrasi produk.';
        chip.appendChild(t);
        chip.appendChild(d);
        chip.addEventListener('click', function () {
          state.styleId = s.id;
          styleSelect.value = s.id;
          renderStylePickerAndCalibration();
          updateSummary();
        });
        styleGrid.appendChild(chip);
      });
    }

    if (previewBox && activeStyle) {
      var cal = buildStyleProductCalibrationClient(activeStyle, quickCatObj.label, prodLabel, state.modelMode !== 'none');
      previewBox.innerHTML =
        '<div><strong>Gaya Terpilih:</strong> ' + activeStyle.name + '</div>' +
        (activeStyle.description ? '<div style="color:#a1a1aa;margin-top:2px;">' + activeStyle.description + '</div>' : '') +
        '<div style="color:#6ee7b7;margin-top:4px;"><strong>Kalibrasi Presisi ke Produk (' + quickCatObj.label + '):</strong> ' + cal.kodeBlokRule + '</div>';
    }
  }

  styleSelect.addEventListener('change', function () {
    state.styleId = styleSelect.value;
    renderStylePickerAndCalibration();
    updateSummary();
  });

  function renderCategoryAndFeaturePills() {
    var catWrap = $ad('catPills');
    catWrap.innerHTML = '';
    CATEGORIES.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ad-pill-btn' + (state.categoryId === c.id ? ' active' : '');
      b.textContent = c.label;
      b.addEventListener('click', function () {
        state.categoryId = c.id;
        state.selectedFeatures = c.features.slice(0, 2);
        renderCategoryAndFeaturePills();
        renderStylePickerAndCalibration();
        updateSummary();
      });
      catWrap.appendChild(b);
    });

    var currentCat = CATEGORIES.find(function (c) { return c.id === state.categoryId; }) || CATEGORIES[0];
    var featWrap = $ad('featurePills');
    featWrap.innerHTML = '';
    currentCat.features.forEach(function (feat) {
      var active = state.selectedFeatures.indexOf(feat) !== -1;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ad-pill-btn' + (active ? ' active' : '');
      b.textContent = feat;
      b.addEventListener('click', function () {
        var idx = state.selectedFeatures.indexOf(feat);
        if (idx === -1) state.selectedFeatures.push(feat);
        else state.selectedFeatures.splice(idx, 1);
        renderCategoryAndFeaturePills();
      });
      featWrap.appendChild(b);
    });
  }

  function renderBrandAndCtaPills() {
    var bp = $ad('brandPills');
    bp.innerHTML = '';
    BRAND_PRESETS.forEach(function (preset) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ad-pill-btn' + (state.brandPreset === preset.id ? ' active' : '');
      b.textContent = preset.label;
      b.addEventListener('click', function () {
        state.brandPreset = preset.id;
        $ad('prodName').value = '';
        renderBrandAndCtaPills();
      });
      bp.appendChild(b);
    });

    var cp = $ad('ctaPills');
    cp.innerHTML = '';
    CTA_PRESETS.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ad-pill-btn' + (state.cta === c ? ' active' : '');
      b.textContent = c;
      b.addEventListener('click', function () {
        state.cta = c;
        $ad('ctaInput').value = '';
        renderBrandAndCtaPills();
      });
      cp.appendChild(b);
    });
  }

  function renderGalleryCards() {
    var galleryCards = $ad('galleryCards');
    galleryCards.innerHTML = '';
    MODELS.forEach(function (m) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-card' + (state.galleryModelId === m.id ? ' active' : '');
      btn.dataset.modelId = m.id;
      var genderText = m.genderLabel || (m.gender === 'Female' ? 'Wanita' : 'Pria');
      var genderClass = m.gender === 'Female' ? 'gender-badge gender-f' : 'gender-badge gender-m';
      var hijabHtml = m.hijab ? '<span class="gender-badge hijab-badge">Berhijab</span>' : '';
      var imgHtml = m.previewImage
        ? '<img class="gallery-avatar" src="' + m.previewImage + '" alt="' + m.label + '" />'
        : '';
      btn.innerHTML =
        imgHtml +
        '<div class="gallery-meta">' +
          '<div><span class="' + genderClass + '">' + genderText + '</span>' + hijabHtml + '</div>' +
          '<span class="mode-title">' + m.id + ' — ' + m.label + '</span>' +
          '<span class="mode-desc">' + (m.ethnicity || '') + (m.ageRange ? ' • ' + m.ageRange + ' th' : '') + '</span>' +
        '</div>';
      btn.addEventListener('click', function () {
        state.galleryModelId = m.id;
        renderGalleryCards();
      });
      galleryCards.appendChild(btn);
    });
  }

  $ad('toggleManualBrand').addEventListener('click', function () { $ad('manualBrandWrap').classList.toggle('hidden'); bridge.notifySize(); });
  $ad('prodName').addEventListener('input', function () { renderStylePickerAndCalibration(); });
  $ad('toggleManualFeatures').addEventListener('click', function () { $ad('manualFeaturesWrap').classList.toggle('hidden'); bridge.notifySize(); });
  $ad('toggleManualCta').addEventListener('click', function () { $ad('manualCtaWrap').classList.toggle('hidden'); bridge.notifySize(); });

  $ad('durPills').querySelectorAll('button').forEach(function (b) {
    b.addEventListener('click', function () {
      state.duration = b.dataset.adDur;
      $ad('durPills').querySelectorAll('button').forEach(function (x) { x.classList.toggle('active', x === b); });
      updateSummary();
    });
  });

  $ad('voPills').querySelectorAll('button').forEach(function (b) {
    b.addEventListener('click', function () {
      state.voiceover = b.dataset.adVo;
      $ad('voPills').querySelectorAll('button').forEach(function (x) { x.classList.toggle('active', x === b); });
    });
  });

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  async function prepareItemMedia(item) {
    if (!item.dataUrl && bridge && typeof bridge.fileToDataUrl === 'function') {
      item.dataUrl = await bridge.fileToDataUrl(item.file, 768);
    }
    if (window.openai && typeof window.openai.uploadFile === 'function' && !item.fileId) {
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
          item.hostStatus = 'Siap • Vision + fileId';
          renderPreviews();
          return;
        }
      } catch (_) {}
    }
    item.hostStatus = item.dataUrl ? 'Siap analisis Vision' : 'Preview siap';
    renderPreviews();
  }

  function handleFiles(fileList) {
    try {
      var validImages = Array.prototype.filter.call(fileList, function (f) {
        return f.type && f.type.indexOf('image/') === 0;
      });
      if (validImages.length === 0) {
        notify('Hanya file gambar (PNG, JPG, WEBP) yang didukung.');
        return;
      }
      validImages.forEach(function (file) {
        var url = URL.createObjectURL(file);
        var defaultTagIndex = state.files.length === 0 ? 0 : (state.modelMode === 'custom' && !state.files.some(function (x) { return IMAGE_TAGS[x.tagIndex] === 'Model'; }) ? 1 : 0);
        var item = {
          id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now() + Math.random()),
          file: file,
          url: url,
          tagIndex: defaultTagIndex,
          fileId: null,
          downloadUrl: null,
          dataUrl: null,
          hostStatus: 'Menyiapkan...'
        };
        state.files.push(item);
        void prepareItemMedia(item);
      });
      renderPreviews();
      updateSummary();
      notify(validImages.length + ' gambar ditambahkan.');
    } catch (_) {
      notify('Terjadi kesalahan saat membaca file.');
    }
  }

  function renderPreviews() {
    var previewGrid = $ad('previewGrid');
    var fileCountBadge = $ad('fileCountBadge');
    previewGrid.innerHTML = '';
    if (state.files.length === 0) {
      previewGrid.classList.add('hidden');
      fileCountBadge.textContent = '0 file';
      bridge.notifySize();
      return;
    }
    previewGrid.classList.remove('hidden');
    fileCountBadge.textContent = state.files.length + ' file';
    state.files.forEach(function (item) {
      var card = document.createElement('div');
      card.className = 'prev-card';
      var currentTag = IMAGE_TAGS[item.tagIndex];
      var tagClass = currentTag === 'Produk' ? 'tag-produk' : currentTag === 'Model' ? 'tag-model' : 'tag-referensi';
      var imgSrc = item.dataUrl || item.downloadUrl || '';
      card.innerHTML =
        '<div class="prev-img-wrap">' +
          '<canvas class="prev-canvas" data-canvas-id="' + item.id + '"></canvas>' +
          (imgSrc ? '<img src="' + imgSrc + '" alt="' + item.file.name.replace(/"/g, '&quot;') + '" />' : '') +
          '<button type="button" data-remove-id="' + item.id + '" aria-label="Hapus gambar" class="btn-remove">' +
            '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>' +
          '</button>' +
          '<button type="button" data-tag-id="' + item.id + '" title="Klik untuk ganti label" class="btn-tag ' + tagClass + '">' + currentTag + '</button>' +
        '</div>' +
        '<div class="prev-meta"><p class="prev-name truncate"></p><span class="prev-size">' + formatFileSize(item.file.size) + '</span></div>' +
        '<div class="prev-host truncate">' + (item.hostStatus || '') + '</div>';
      card.querySelector('.prev-name').textContent = item.file.name;
      var imgEl = card.querySelector('img');
      if (imgEl) {
        imgEl.addEventListener('error', function () { imgEl.style.display = 'none'; });
      }
      var canvasEl = card.querySelector('canvas');
      if (canvasEl && bridge && typeof bridge.drawBitmapToCanvas === 'function') {
        void bridge.drawBitmapToCanvas(item.file, canvasEl, 360);
      }
      previewGrid.appendChild(card);
    });
    bridge.notifySize();
  }

  function renderRatioOptions() {
    var ratioGrid = $ad('ratioGrid');
    ratioGrid.innerHTML = '';
    RATIO_OPTIONS.forEach(function (opt) {
      var isSelected = opt.id === state.selectedRatioId;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(isSelected));
      btn.className = 'ratio-btn' + (isSelected ? ' active' : '');
      btn.innerHTML =
        '<div class="ratio-icon-box"><span class="ratio-shape" style="width:' + opt.w + 'px;height:' + opt.h + 'px;"></span></div>' +
        '<div style="min-width:0;flex:1;"><span class="ratio-platform truncate">' + opt.platform + '</span><span class="ratio-sub">' + opt.ratio + ' • ' + opt.desc + '</span></div>';
      btn.addEventListener('click', function () {
        state.selectedRatioId = opt.id;
        renderRatioOptions();
        updateSummary();
      });
      ratioGrid.appendChild(btn);
    });
  }

  function syncModelModeUI() {
    document.querySelectorAll('[data-ad-mode]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.adMode === state.modelMode);
    });
    $ad('galleryWrap').classList.toggle('hidden', state.modelMode !== 'gallery');
    $ad('modelModeLabel').textContent =
      state.modelMode === 'custom' ? 'Upload Foto Sendiri' : state.modelMode === 'gallery' ? 'AI Model Gallery' : 'Tanpa Model';
    bridge.notifySize();
  }

  document.querySelectorAll('[data-ad-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.modelMode = btn.dataset.adMode;
      syncModelModeUI();
      updateSummary();
    });
  });

  function updateSummary() {
    var activeRatio = RATIO_OPTIONS.find(function (r) { return r.id === state.selectedRatioId; });
    var ratioText = activeRatio ? activeRatio.platform + ' (' + activeRatio.ratio + ')' : '-';
    $ad('selectedRatioLabel').textContent = ratioText;
    if (typeof opts.onSummaryChange === 'function') {
      opts.onSummaryChange('Siap digunakan • ' + state.files.length + ' gambar, ' + ratioText + ', ' + state.duration);
    }
  }

  var previewGrid = $ad('previewGrid');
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
      var item = state.files.find(function (f) { return f.id === tagBtn.dataset.tagId; });
      if (item) {
        item.tagIndex = (item.tagIndex + 1) % IMAGE_TAGS.length;
        renderPreviews();
      }
    }
  });

  var dropzone = $ad('dropzone');
  var fileInput = $ad('mediaFileInput');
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
    dropzone.addEventListener(evt, function (e) { e.preventDefault(); e.stopPropagation(); dropzone.classList.add('drag-active'); });
  });
  ['dragleave', 'drop'].forEach(function (evt) {
    dropzone.addEventListener(evt, function (e) { e.preventDefault(); e.stopPropagation(); dropzone.classList.remove('drag-active'); });
  });
  dropzone.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files);
  });

  function reset() {
    state.files.forEach(function (f) { URL.revokeObjectURL(f.url); });
    state.files = [];
    state.categoryId = '4';
    state.brandPreset = 'auto_from_photo';
    state.selectedFeatures = ['Bahan Adem & Nyaman', 'Cutting Rapi Elegan'];
    state.selectedRatioId = 'tiktok';
    state.styleId = STYLES[0] ? STYLES[0].id : '01_cinematic_realistic';
    styleSelect.value = state.styleId;
    state.modelMode = 'custom';
    state.duration = '15s';
    state.voiceover = 'ID';
    state.cta = 'Pesan Sekarang';
    $ad('prodName').value = '';
    $ad('prodFeatures').value = '';
    $ad('ctaInput').value = '';
    renderCategoryAndFeaturePills();
    renderBrandAndCtaPills();
    renderStylePickerAndCalibration();
    syncModelModeUI();
    renderPreviews();
    renderRatioOptions();
    updateSummary();
  }

  function hydrate(data) {
    var out = (data && data.toolOutput) || {};
    var inp = (data && data.toolInput) || {};
    if (Array.isArray(out.models) && out.models.length > 0) {
      MODELS = out.models;
      if (!MODELS.some(function (m) { return m.id === state.galleryModelId; })) {
        state.galleryModelId = MODELS[0].id;
      }
      renderGalleryCards();
    }
    var brand = out.defaultProductName || inp.productName || inp.ideaTitle || inp.productOrTitle || '';
    if (brand && !$ad('prodName').value) {
      $ad('prodName').value = brand;
      $ad('manualBrandWrap').classList.remove('hidden');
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
    renderStylePickerAndCalibration();
  }

  async function submit() {
    var productImages = state.files.filter(function (f) { return IMAGE_TAGS[f.tagIndex] === 'Produk'; });
    var modelImages = state.files.filter(function (f) { return IMAGE_TAGS[f.tagIndex] === 'Model'; });
    var extraRefs = state.files.filter(function (f) { return IMAGE_TAGS[f.tagIndex] === 'Referensi'; });

    if (state.files.length === 0 || (productImages.length === 0 && extraRefs.length === 0)) {
      notify('Unggah minimal 1 foto berlabel Produk terlebih dahulu.');
      return { ok: false };
    }
    if (state.modelMode === 'custom' && modelImages.length === 0) {
      notify('Unggah foto berlabel Model atau klik B (AI Model Gallery) / C (Tanpa Model).');
      return { ok: false };
    }

    for (var i = 0; i < state.files.length; i++) {
      await prepareItemMedia(state.files[i]);
    }

    var activeRatio = RATIO_OPTIONS.find(function (r) { return r.id === state.selectedRatioId; }) || RATIO_OPTIONS[0];
    var brandPresetObj = BRAND_PRESETS.find(function (b) { return b.id === state.brandPreset; });
    var resolvedProductName = $ad('prodName').value.trim() ||
      (state.brandPreset === 'auto_from_photo' ? '' : (brandPresetObj ? brandPresetObj.label : ''));
    var featuresArr = [].concat(state.selectedFeatures);
    if ($ad('prodFeatures').value.trim()) featuresArr.push($ad('prodFeatures').value.trim());
    var resolvedCta = $ad('ctaInput').value.trim() || state.cta;

    var primaryProduct = productImages[0] || extraRefs[0];
    var primaryModel = modelImages[0] || null;
    var gm = state.modelMode === 'gallery' ? MODELS.find(function (m) { return m.id === state.galleryModelId; }) : null;

    var quickCatObj = CATEGORIES.find(function (c) { return c.id === state.categoryId; });
    var resolvedProductCategory = quickCatObj ? quickCatObj.label : state.categoryId;
    var resolvedBlueprintCatId = 'product-story';
    var selectedStyleObj = STYLES.find(function (s) { return s.id === (styleSelect.value || state.styleId); }) || STYLES[0];
    var clientStyleCalibration = buildStyleProductCalibrationClient(selectedStyleObj, resolvedProductCategory, resolvedProductName, state.modelMode !== 'none');

    var detailPayload = {
      productName: resolvedProductName || '[AUTO_READ_FROM_IMAGE_B]',
      productCategory: resolvedProductCategory,
      categoryId: resolvedBlueprintCatId,
      productFeatures: featuresArr.join(', '),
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

    var visionNotes = '';
    try {
      notify('Menganalisis foto produk & model via AI Vision...');
      var visRes = await bridge.callTool('analyze_vision_assets', {
        productImage: (primaryProduct && (primaryProduct.dataUrl || primaryProduct.downloadUrl)) || '',
        modelImage: (primaryModel && (primaryModel.dataUrl || primaryModel.downloadUrl)) || '',
        categoryId: resolvedBlueprintCatId,
        storyboardType: 'ad',
      });
      if (visRes && visRes.data && visRes.data.vision && visRes.data.vision.used) {
        visionNotes = visRes.data.vision.combinedNotes || '';
      }
    } catch (_) {}

    var blueprintArgs = {
      projectType: 'ad',
      categoryId: resolvedBlueprintCatId,
      productCategory: resolvedProductCategory,
      brandName: resolvedProductName || undefined,
      productName: resolvedProductName || undefined,
      productKeyFeatures: featuresArr,
      includeModel: state.modelMode !== 'none',
      modelId: state.modelMode === 'gallery' ? state.galleryModelId : state.modelMode === 'custom' ? 'custom_upload' : 'none',
      imageARef: state.modelMode === 'gallery' && gm ? gm.appearanceAnchor : (primaryModel ? 'Uploaded custom model photo: ' + primaryModel.file.name + (primaryModel.fileId ? ' (fileId=' + primaryModel.fileId + ')' : '') : undefined),
      imageBRef: 'Uploaded hero product photo (' + primaryProduct.file.name + (primaryProduct.fileId ? ', fileId=' + primaryProduct.fileId : '') + ')' + (featuresArr.length ? ' featuring ' + featuresArr.join(', ') : ''),
      visionNotes: visionNotes || undefined,
      aspectRatio: activeRatio.ratio,
      visualStyleId: styleSelect.value,
      duration: state.duration,
      voiceoverLanguage: state.voiceover,
      ctaText: resolvedCta
    };

    var bp = null;
    try {
      notify('Menyiapkan blueprint & aturan OUTFIT 3 QUARTER VIEW...');
      var bpRes = await bridge.callTool('flowstoryboard_prepare_blueprint', blueprintArgs);
      if (bpRes && bpRes.data && bpRes.data.timeline) bp = bpRes.data;
    } catch (_) {}

    var timelineSlotsText = bp && bp.timeline && Array.isArray(bp.timeline.slots)
      ? bp.timeline.slots.join(', ') + ' (total ' + bp.timeline.total_seconds + 's; VO windows: ' + (bp.timeline.voiceover_windows || []).join(', ') + ')'
      : '9 panel proporsional untuk durasi ' + state.duration;
    var styleNegText = bp && bp.negativePrompts ? ('Image negative: ' + bp.negativePrompts.image_negative_prompt + ' | Video negative: ' + bp.negativePrompts.video_negative_prompt) : '';
    var prodFileDesc = productImages.concat(extraRefs).map(function (f) {
      return f.file.name + (f.fileId ? ' (fileId=' + f.fileId + ')' : '') + (f.downloadUrl ? ' [url=' + f.downloadUrl + ']' : '');
    }).filter(Boolean).join('; ');
    var modelFileDesc = state.modelMode === 'custom' && modelImages.length
      ? modelImages.map(function (f) { return f.file.name + (f.fileId ? ' (fileId=' + f.fileId + ')' : '') + (f.downloadUrl ? ' [url=' + f.downloadUrl + ']' : ''); }).join('; ')
      : state.modelMode === 'gallery' && gm
        ? 'AI Gallery Model ' + gm.id + ' (' + gm.label + '): ' + gm.appearanceAnchor
        : 'Tanpa model (fokus pada produk)';

    var fallbackOutfitPrompt = buildUniversalOutfit3qvClient(resolvedProductCategory, resolvedProductName);
    var activeOutfitPrompt = (bp && bp.outfit3QuarterView && bp.outfit3QuarterView.prompt) ? bp.outfit3QuarterView.prompt : fallbackOutfitPrompt;
    var precisionRules = (bp && bp.kodeBlok1PrecisionRules) ? bp.kodeBlok1PrecisionRules : PRECISION_LOCK;

    var kodeBlok0Spec = state.modelMode !== 'none'
      ? [
          '',
          'WAJIB KODE BLOK 0 (OUTFIT 3 QUARTER VIEW — Universal Model + Product Fusion):',
          'Pertama, tampilkan KODE BLOK 0 berjudul "OUTFIT 3 QUARTER VIEW" dengan isi prompt seperti berikut (adaptif sesuai kategori produk + rincian visual Image 1 FACE dari IMAGE_A & Image 2 PRODUCT dari IMAGE_B hasil analisis gambar di atas):',
          '\\u0060\\u0060\\u0060text',
          activeOutfitPrompt,
          '\\u0060\\u0060\\u0060'
        ].join('\\n')
      : '';

    var styleCalibRuleText = (bp && bp.styleProductCalibration && bp.styleProductCalibration.kodeBlok1Rule)
      ? bp.styleProductCalibration.kodeBlok1Rule
      : clientStyleCalibration.kodeBlokRule;

    var kodeBlok1LockSpec = [
      '',
      'WAJIB KODE BLOK 1 (IMAGE JSON — ATURAN PRESISI LANGSUNG DI DALAM KODE BLOK 1):',
      'Sertakan 4 field kunci berikut langsung di dalam global_consistency KODE BLOK 1 & terapkan di seluruh 9 panel:',
      '- pixel_exact_lock: ' + precisionRules.pixel_exact_lock,
      '- anti_obstruction_label_bpom_logo: ' + precisionRules.anti_obstruction_label_bpom_logo,
      '- real_world_physical_scale: ' + precisionRules.real_world_physical_scale,
      '- style_product_calibration: ' + styleCalibRuleText
    ].join('\\n');

    var summaryContext = [
      'Data & file upload Iklan Produk dari widget FlowStoryboard Pro:',
      '- Mode Proyek: ' + (state.modelMode === 'none' ? 'Product Ad WITHOUT Model' : 'Product Ad WITH Model'),
      '- Kategori Produk: ' + resolvedProductCategory,
      '- Nama Produk / Brand: ' + (resolvedProductName || '[ANALISIS OTOMATIS DARI FOTO IMAGE_B]'),
      '- Fitur Utama: ' + (featuresArr.join(', ') || '-'),
      '- IMAGE_B (Image 2 — Foto Produk Wajib): ' + prodFileDesc,
      '- IMAGE_A (Image 1 — Referensi Model): ' + modelFileDesc,
      '- Platform & Aspect Ratio: ' + activeRatio.platform + ' (' + activeRatio.ratio + ')',
      '- Gaya Visual Dipilih: ' + selectedStyleObj.id + ' (' + selectedStyleObj.name + ') | Durasi & Timeline: ' + timelineSlotsText + ' | Voiceover: ' + state.voiceover + ' | CTA Panel 9: ' + resolvedCta,
      '- Kalibrasi Gaya Visual × Produk (WAJIB PRESISI): ' + styleCalibRuleText,
      visionNotes ? '- Analisis AI Vision (OCR/Logo/Warna): ' + visionNotes : null,
      styleNegText ? '- Negative Prompts Fixprom: ' + styleNegText : null,
      kodeBlok0Spec || null,
      kodeBlok1LockSpec,
      '',
      'INSTRUKSI EKSEKUSI (PAKAI KUOTA LLM & VISION CHATGPT USER — JANGAN PANGGIL ULANG TOOL GENERATOR SERVER):',
      '1. Gunakan Vision ChatGPT Anda untuk menganalisis detail visual foto IMAGE_B (' + prodFileDesc + ')' + (state.modelMode === 'custom' ? ' dan IMAGE_A (' + modelFileDesc + ')' : '') + ' secara presisi.',
      state.modelMode !== 'none'
        ? '2. Hasilkan lengkap dalam 1 respons chat: (a) KODE BLOK 0: OUTFIT 3 QUARTER VIEW (tulis lengkap + rincian Image 1 FACE & Image 2 PRODUCT sesuai jenis produk & kalibrasi gaya "' + selectedStyleObj.name + '"), (b) KODE BLOK 1: Image JSON (9-Panel Grid 3x3 yang WAJIB menyematkan pixel_exact_lock, anti_obstruction_label_bpom_logo, real_world_physical_scale, dan style_product_calibration di global_consistency), (c) KODE BLOK 2: Video JSON sesuai timeline ' + state.duration + ', voiceover ' + state.voiceover + ', serta gaya visual "' + selectedStyleObj.name + '" tanpa distorsi produk, serta (d) Prompt Video Per Klip + Publishing Pack.'
        : '2. Hasilkan lengkap dalam 1 respons chat: (a) KODE BLOK 1: Image JSON (9-Panel Grid 3x3 fokus produk IMAGE_B dengan pixel_exact_lock, anti_obstruction_label_bpom_logo, real_world_physical_scale, dan style_product_calibration untuk gaya "' + selectedStyleObj.name + '" langsung di global_consistency), (b) KODE BLOK 2: Video JSON sesuai timeline ' + state.duration + ', voiceover ' + state.voiceover + ', dan gaya "' + selectedStyleObj.name + '", serta (c) Prompt Video Per Klip + Publishing Pack.',
      '3. Anda boleh memanggil flowstoryboard_validate (gratis, tanpa biaya LLM server) untuk memvalidasi JSON akhir. Dilarang menyuruh user mengetik ulang perintah.'
    ].filter(Boolean).join('\\n');

    await bridge.updateModelContext(summaryContext, {
      view: 'product_ad_ready',
      productCategory: state.categoryId,
      modelMode: state.modelMode,
      aspectRatio: activeRatio.ratio,
      duration: state.duration,
      voiceoverLanguage: state.voiceover,
      imageBFiles: productImages.concat(extraRefs).map(function (f) { return { name: f.file.name, fileId: f.fileId }; }),
      imageAFiles: modelImages.map(function (f) { return { name: f.file.name, fileId: f.fileId }; }),
    });

    await bridge.sendPrompt(summaryContext);
    return { ok: true, mode: 'prompt_sent' };
  }

  renderCategoryAndFeaturePills();
  renderBrandAndCtaPills();
  renderStylePickerAndCalibration();
  renderGalleryCards();
  syncModelModeUI();
  renderRatioOptions();
  updateSummary();

  return {
    setModelMode: function (mode) {
      if (['custom', 'gallery', 'none'].indexOf(mode) !== -1) {
        state.modelMode = mode;
        syncModelModeUI();
        updateSummary();
      }
    },
    reset: reset,
    hydrate: hydrate,
    submit: submit
  };
}
  `.trim();

  return { css, sectionsHtml, initFnJs };
}

export function buildProductAdWidgetHtml(styles = [], initialCategories = []) {
  const { css, sectionsHtml, initFnJs } = getProductAdSharedAssets(styles, '', initialCategories);
  return `<!DOCTYPE html>
<html lang="id" class="dark">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>FlowStoryboard Pro — Media &amp; Parameter Iklan Produk</title>
<style>
  :root {
    --bg: #171717; --surface: #212121; --elevated: #2b2b2b; --hover: #343434;
    --border: #383838; --accent: #10a37f; --accent-hover: #0e8f6f;
    --text: #f4f4f5; --text-soft: #e4e4e7; --muted: #a1a1aa;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 16px; background: var(--bg); color: var(--text);
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    font-size: 13px; line-height: 1.45; -webkit-font-smoothing: antialiased;
  }
  .hidden { display: none !important; }
  .truncate { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .widget-main {
    width: 100%; max-width: 660px; margin: 0 auto; background: var(--surface);
    border: 1px solid var(--border); border-radius: 24px; overflow: hidden;
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
  }
  .widget-header { padding: 16px 22px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .header-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .header-icon {
    width: 36px; height: 36px; border-radius: 12px; background: rgba(16, 163, 127, 0.15);
    border: 1px solid rgba(16, 163, 127, 0.3); color: var(--accent); display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .header-title { margin: 0; font-size: 15px; font-weight: 600; color: var(--text); }
  .header-sub { margin: 2px 0 0; font-size: 12px; color: var(--muted); }
  .btn-reset {
    padding: 6px 12px; font-size: 12px; font-weight: 500; color: var(--muted); background: var(--elevated);
    border: 1px solid var(--border); border-radius: 12px; cursor: pointer; flex-shrink: 0;
  }
  .btn-reset:hover { background: var(--hover); color: var(--text); }
  .widget-body { padding: 20px 22px; }
  .widget-footer {
    padding: 14px 22px; background: rgba(43, 43, 43, 0.5); border-top: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  }
  .summary-wrap { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); min-width: 0; flex: 1; }
  .dot-accent { width: 8px; height: 8px; border-radius: 999px; background: var(--accent); flex-shrink: 0; }
  .btn-apply {
    padding: 10px 20px; border: none; border-radius: 12px; background: var(--accent);
    color: #ffffff; font-size: 13px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;
  }
  .btn-apply:hover { background: var(--accent-hover); }
  .btn-apply:disabled { opacity: 0.55; cursor: not-allowed; }
  .toast { position: fixed; bottom: 18px; left: 50%; transform: translate(-50%, 8px); z-index: 50; opacity: 0; pointer-events: none; transition: opacity 0.25s, transform 0.25s; }
  .toast.show { opacity: 1; transform: translate(-50%, 0); }
  .toast-inner { padding: 9px 15px; border-radius: 12px; background: #18181b; border: 1px solid var(--border); color: var(--text); font-size: 12px; font-weight: 500; display: flex; align-items: center; gap: 8px; }
  ${css}
  ${SHARED_RESULT_CSS}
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
        <p class="header-sub truncate">Upload aset lalu klik semua parameter — generate langsung di widget</p>
      </div>
    </div>
    <button type="button" id="reset-widget-btn" class="btn-reset">Reset</button>
  </header>

  <div id="ad-form-container" class="widget-body">
    ${sectionsHtml}
  </div>
  <div id="ad-result-container" class="widget-body hidden"></div>

  <footer id="ad-footer" class="widget-footer">
    <div class="summary-wrap">
      <span class="dot-accent"></span>
      <span id="widget-summary" class="truncate">Siap digunakan • 0 gambar, TikTok (9:16), 15s</span>
    </div>
    <button type="button" id="apply-widget-btn" class="btn-apply">
      <span>Generate Storyboard</span>
      <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
      </svg>
    </button>
  </footer>
</main>

<div id="toast-container" aria-live="polite" class="toast">
  <div class="toast-inner"><span class="dot-accent"></span><span id="toast-text">Pengaturan diterapkan</span></div>
</div>

<script>
(function () {
  ${buildMcpAppBridgeSnippet()}
  ${initFnJs}

  var toastContainer = document.getElementById('toast-container');
  var toastText = document.getElementById('toast-text');
  var widgetSummary = document.getElementById('widget-summary');
  var formWrap = document.getElementById('ad-form-container');
  var resultWrap = document.getElementById('ad-result-container');
  var footerWrap = document.getElementById('ad-footer');
  var applyBtn = document.getElementById('apply-widget-btn');
  var toastTimer = null;

  function showToast(msg) {
    toastText.textContent = msg;
    toastContainer.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastContainer.classList.remove('show'); }, 2800);
  }

  var adCtrl = null;
  var bridge = initFixpromMcpBridge('Fixprom FlowStoryboard Pro — Product Ad', function (data) {
    if (adCtrl) adCtrl.hydrate(data);
  });

  adCtrl = initFixpromProductAdController({
    bridge: bridge,
    onToast: showToast,
    onSummaryChange: function (txt) { widgetSummary.textContent = txt; }
  });
  adCtrl.hydrate(bridge.getData());

  document.getElementById('reset-widget-btn').addEventListener('click', function () {
    resultWrap.classList.add('hidden');
    formWrap.classList.remove('hidden');
    footerWrap.classList.remove('hidden');
    adCtrl.reset();
    showToast('Widget berhasil di-reset.');
  });

  applyBtn.addEventListener('click', async function () {
    applyBtn.disabled = true;
    var oldHtml = applyBtn.innerHTML;
    applyBtn.textContent = 'Memproses...';
    try {
      var res = await adCtrl.submit();
      if (res && res.mode === 'direct_result' && res.result) {
        formWrap.classList.add('hidden');
        footerWrap.classList.add('hidden');
        resultWrap.classList.remove('hidden');
        bridge.renderStoryboardResult(resultWrap, res.result, function () {
          resultWrap.classList.add('hidden');
          formWrap.classList.remove('hidden');
          footerWrap.classList.remove('hidden');
          bridge.notifySize();
        });
        showToast('Storyboard 9-Panel siap disalin!');
      } else if (res && (res.mode === 'prompt_sent' || res.mode === 'prompt_fallback')) {
        showToast('Dikirim ke ChatGPT! ChatGPT sedang menganalisis foto & menyusun KODE BLOK 0, 1 & 2.');
      }
    } catch (err) {
      showToast('Gagal memproses: ' + (err && err.message ? err.message : 'error'));
    }
    applyBtn.innerHTML = oldHtml;
    applyBtn.disabled = false;
  });
})();
</script>
</body>
</html>`;
}
