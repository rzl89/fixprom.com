/**
 * Fixprom — Build-Time Static HTML Pre-Renderer for SEO & GEO (Zero Serverless Function Overhead)
 *
 * Runs automatically after `vite build` (`postbuild` hook).
 * Generates crawl-ready static `dist/<route>/index.html` files for every public route in `sitemap.xml`
 * with unique `<title>`, `<meta name="description">`, self-referencing `<link rel="canonical">`,
 * OpenGraph/Twitter tags, route-specific Schema.org JSON-LD, and semantic initial HTML inside `<div id="root">`
 * (matching the React UI 1:1 with zero cloaking; React replaces `#root` seamlessly on interactive hydration/mount).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LANDING_FAQ_ITEMS,
  SEO_LAST_UPDATED,
  SEO_TOPIC_GUIDES,
  SITE_ORIGIN,
  resolveRouteSeoMeta,
} from '../src/data/seo-topic-clusters.mjs';
import { buildRouteJsonLd, serializeRouteJsonLd } from '../src/data/seo-structured-data.mjs';
import { VISUAL_STYLES_REGISTRY } from '../src/lib/flowstoryboard/visual-styles-registry.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = process.env.FIXPROM_SEO_DIST_DIR ? path.resolve(process.env.FIXPROM_SEO_DIST_DIR) : path.resolve(__dirname, '../dist');
const BASE_HTML_PATH = path.join(DIST_DIR, 'index.html');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function applyHeadMeta(
  baseHtml,
  { title, description, keywords, canonicalUrl, robots, isIndexable = true, jsonLdObj }
) {
  let html = baseHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(
    /<meta\s+name="title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  if (keywords) {
    html = html.replace(
      /<meta\s+name="keywords"[\s\S]*?content="[^"]*"\s*\/?>/i,
      `<meta name="keywords" content="${escapeHtml(keywords)}" />`
    );
  }
  if (robots) {
    html = html.replace(
      /<meta\s+name="robots"[\s\S]*?content="[^"]*"\s*\/?>/i,
      `<meta name="robots" content="${escapeHtml(robots)}" />`
    );
  }

  // One canonical per URL. Language toggling is not a distinct URL.
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(/\s*<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>/gi, '');
  html = html.replace(/data-fixprom-analytics-surface="[^"]*"/, `data-fixprom-analytics-surface="${isIndexable ? 'public' : 'private'}"`);

  // OpenGraph & Twitter
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );

  // No home/product schema may leak into login, admin or unknown route output.
  const schemaPattern = /<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/i;
  html = html.replace(schemaPattern, jsonLdObj && isIndexable
    ? '<script type="application/ld+json" id="fixprom-jsonld">' + serializeRouteJsonLd(jsonLdObj) + '</script>'
    : '');

  return html;
}

function injectSemanticRootHtml(html, innerSemanticMarkup) {
  const bootSplash =
    '<div data-app-boot-splash="1" aria-hidden="true" style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#FAF8F5;"><div style="width:28px;height:28px;border:2.5px solid rgba(217,119,6,0.25);border-top-color:#d97706;border-radius:9999px;animation:fpBootSpin 0.8s linear infinite;"></div></div>';
  return html.replace(
    '<div id="root"></div>',
    `<div id="root">${bootSplash}${innerSemanticMarkup}</div>`
  );
}

function buildHomepageSemanticShell() {
  const faqMarkup = LANDING_FAQ_ITEMS.map(
    (f) =>
      `<details><summary><strong>${escapeHtml(f.questionId)}</strong></summary><p>${escapeHtml(f.answerId)}</p></details>`
  ).join('');

  return `<main data-seo-prerender-shell="1" style="max-width:1080px;margin:0 auto;padding:40px 20px;font-family:system-ui,sans-serif;">
    <header>
      <h1>Fixprom — Generator Prompt Video AI &amp; Storyboard</h1>
      <p>Ubah ide atau deskripsi produk menjadi naskah, storyboard visual dan prompt gambar/video per adegan. Buat konten affiliate, iklan produk, Time Travel dan format kreator lainnya dengan narasi Bahasa Indonesia.</p>
      <nav aria-label="Navigasi Utama">
        <a href="/katalog-kategori">Kategori Ide Konten Viral &amp; ${VISUAL_STYLES_REGISTRY.length} Gaya Visual</a> |
        <a href="/panduan/prompt-video-ai">Panduan Prompt Veo 3.1 &amp; Kling 3.0</a> |
        <a href="/panduan/konsistensi-karakter-ai">Cara Konsisten Wajah di Video AI</a> |
        <a href="/pricing">Harga &amp; Paket</a>
      </nav>
    </header>
    <section aria-label="Panduan penggunaan Fixprom">
      <h2>Panduan dan contoh prompt video</h2>
      <ul>${SEO_TOPIC_GUIDES.filter(g => ['prompt-video-ai','konsistensi-karakter-ai','prompt-time-travel-sejarah-ai','prompt-video-affiliate-tiktok-shopee','prompt-iklan-produk-komersial-ai'].includes(g.slug)).map(g => `<li><a href="${escapeHtml(g.path)}">${escapeHtml(g.titleId)}</a></li>`).join('')}</ul>
    </section>
    <section>
      <h2>Pertanyaan Umum (FAQ)</h2>
      ${faqMarkup}
    </section>
  </main>`;
}

function buildGuideSemanticShell(guide) {
  const rowsHtml = guide.comparisonRows
    .map(
      (r) =>
        `<tr><td><strong>${escapeHtml(r.model)}</strong></td><td>${escapeHtml(r.strengthId)}</td><td><code>${escapeHtml(r.syntaxCue)}</code></td></tr>`
    )
    .join('');

  const sectionsHtml = guide.sections
    .map(
      (s) =>
        `<section><h2>${escapeHtml(s.headingId)}</h2><p>${escapeHtml(s.bodyId)}</p></section>`
    )
    .join('');

  const samplesHtml = guide.samplePrompts
    .map(
      (sp) =>
        `<section><h3>${escapeHtml(sp.titleId)} (${escapeHtml(sp.badgeId)})</h3><pre><code>${escapeHtml(sp.code)}</code></pre></section>`
    )
    .join('');

  const faqHtml = guide.faqs
    .map((f) => `<div><h3>${escapeHtml(f.qId)}</h3><p>${escapeHtml(f.aId)}</p></div>`)
    .join('');

  const guideIdx = Math.max(
    0,
    SEO_TOPIC_GUIDES.findIndex((g) => g.slug === guide.slug)
  );
  const neighborGuides = Array.from(
    { length: Math.min(6, SEO_TOPIC_GUIDES.length - 1) },
    (_, offset) => SEO_TOPIC_GUIDES[(guideIdx + offset + 1) % SEO_TOPIC_GUIDES.length]
  );
  const otherLinks = neighborGuides
    .map((g) => `<li><a href="${escapeHtml(g.path)}">${escapeHtml(g.titleId)}</a></li>`)
    .join('');

  return `<main data-seo-prerender-shell="1" style="max-width:920px;margin:0 auto;padding:40px 20px;font-family:system-ui,sans-serif;">
    <article>
      <nav><a href="/">Beranda Fixprom</a> / <a href="/katalog-kategori">Kategori Viral</a> / <span>${escapeHtml(guide.slug)}</span></nav>
      <header>
        <p><small>Diperbarui: ${SEO_LAST_UPDATED} • ${escapeHtml(guide.clusterBadgeId)}</small></p>
        <h1>${escapeHtml(guide.titleId)}</h1>
        <p>${escapeHtml(guide.metaDescriptionId)}</p>
      </header>
      <section aria-label="Ringkasan Inti">
        <h2>Ringkasan Inti (TL;DR)</h2>
        <p>${escapeHtml(guide.tldrId)}</p>
      </section>
      <section>
        <h2>${escapeHtml(guide.comparisonTitleId)}</h2>
        <table>
          <thead><tr><th>Model / Mode</th><th>Keunggulan Utama</th><th>Kunci Struktur Prompt</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </section>
      ${sectionsHtml}
      <section>
        <h2>Contoh Prompt Video AI Siap Salin</h2>
        ${samplesHtml}
      </section>
      <section>
        <h2>Pertanyaan yang Sering Diajukan</h2>
        ${faqHtml}
      </section>
      <nav aria-label="Panduan Terkait">
        <h2>Panduan Prompt Video AI Terkait</h2>
        <ul>${otherLinks}<li><a href="/katalog-kategori">Direktori Lengkap Kategori Viral &amp; ${VISUAL_STYLES_REGISTRY.length} Gaya Visual</a></li></ul>
      </nav>
    </article>
  </main>`;
}

function buildCatalogSemanticShell() {
  const styleItems = VISUAL_STYLES_REGISTRY.map(
    (s) => `<li><strong>${escapeHtml(s.code)} — ${escapeHtml(s.label)}</strong>: ${escapeHtml(s.description)}</li>`
  ).join('');

  return `<main data-seo-prerender-shell="1" style="max-width:1080px;margin:0 auto;padding:40px 20px;font-family:system-ui,sans-serif;">
    <nav><a href="/">Beranda Fixprom</a> / <span>Katalog Kategori &amp; ${VISUAL_STYLES_REGISTRY.length} Gaya Visual</span></nav>
    <h1>Kategori Ide Konten TikTok, Reels &amp; YouTube Shorts Viral + ${VISUAL_STYLES_REGISTRY.length} Gaya Visual Video AI</h1>
    <p>Direktori resmi Fixprom Studio: setiap kategori memiliki struktur hook 0–3 detik, pengunci wajah karakter IMAGE_A, dan output JSON untuk Google Veo 3.1 (Flow), Kling 3.0, Seedance 2.5, serta OpenAI Sora 2.</p>
    <section aria-label="Panduan konten">
      <h2>Panduan kategori dan contoh prompt</h2>
      <ul>${SEO_TOPIC_GUIDES.map(g=>`<li><a href="${escapeHtml(g.path)}">${escapeHtml(g.titleId)}</a></li>`).join('')}</ul>
    </section>
    <section>
      <h2>Daftar Lengkap ${VISUAL_STYLES_REGISTRY.length} Gaya Visual Sinematik Resmi</h2>
      <ul>${styleItems}</ul>
    </section>
  </main>`;
}

function writeRouteHtml(routePath, htmlContent) {
  const cleanRel = routePath.replace(/^\/+/, '').replace(/\/+$/, '');
  const targetDir = cleanRel ? path.join(DIST_DIR, cleanRel) : DIST_DIR;
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), htmlContent, 'utf8');
}

function run() {
  if (!fs.existsSync(BASE_HTML_PATH)) {
    console.warn('[prerender-seo] dist/index.html not found, skipping static pre-render.');
    return;
  }

  const rawTemplate = fs.readFileSync(BASE_HTML_PATH, 'utf8');

  // 1. Enhance root dist/index.html with semantic crawlable shell
  const homeMeta = resolveRouteSeoMeta('/', 'id');
  const homeHtml = injectSemanticRootHtml(
    applyHeadMeta(rawTemplate, { ...homeMeta, jsonLdObj: buildRouteJsonLd('/', 'id') }),
    buildHomepageSemanticShell()
  );
  writeRouteHtml('/', homeHtml);

  // 2. Pre-render all 4 Topic-Cluster Pillar Guides (/panduan/:slug)
  for (const guide of SEO_TOPIC_GUIDES) {
    const meta = resolveRouteSeoMeta(guide.path, 'id');
    const jsonLdObj = buildRouteJsonLd(guide.path, 'id');
    const guideHtml = injectSemanticRootHtml(
      applyHeadMeta(rawTemplate, { ...meta, jsonLdObj }),
      buildGuideSemanticShell(guide)
    );
    writeRouteHtml(guide.path, guideHtml);
  }

  // 3. Pre-render Public 24-Category & 27-Style Directory (/katalog-kategori)
  const catalogMeta = resolveRouteSeoMeta('/katalog-kategori', 'id');
  const catalogJsonLd = buildRouteJsonLd('/katalog-kategori', 'id');
  const catalogHtml = injectSemanticRootHtml(
    applyHeadMeta(rawTemplate, { ...catalogMeta, jsonLdObj: catalogJsonLd }),
    buildCatalogSemanticShell()
  );
  writeRouteHtml('/katalog-kategori', catalogHtml);

  // 4. Pre-render Public Pricing, Help, and Privacy routes with unique title/description/self-canonical
  const simplePublicRoutes = [
    {
      path: '/pricing',
      heading: 'Harga & Paket Kredit Generator Prompt Video AI & Storyboard Visual — Fixprom',
      summary:
        'Bandingkan paket dan kredit, masa aktif, storyboard, AI Image Tools, dan akses MCP. Biaya penyedia video mengikuti layanan yang digunakan.',
    },
    {
      path: '/help',
      heading: 'Pusat Bantuan, Tutorial Storyboard Video AI & Kontak Resmi — Fixprom',
      summary:
        'Dokumentasi lengkap cara membuat prompt video AI konsisten karakter untuk Google Veo 3.1 (Flow), Kling 3.0, Seedance 2.5, dan Sora 2 serta panduan koneksi OAuth 2.1 MCP Server.',
    },
    {
      path: '/privacy',
      heading: 'Kebijakan Privasi & Pengaturan Data — Fixprom',
      summary:
        'Informasi tentang data akun dan kreator, kunci API, cookie, pilihan analitik dan layanan pihak ketiga.',
    },
  ];

  for (const r of simplePublicRoutes) {
    const meta = resolveRouteSeoMeta(r.path, 'id');
    const shell = `<main data-seo-prerender-shell="1" style="max-width:860px;margin:0 auto;padding:40px 20px;font-family:system-ui,sans-serif;">
      <nav><a href="/">Beranda Fixprom</a> / <span>${escapeHtml(r.path.slice(1))}</span></nav>
      <h1>${escapeHtml(r.heading)}</h1>
      <p>${escapeHtml(r.summary)}</p>
      <p><a href="/katalog-kategori">Lihat Kategori Viral</a> | <a href="/panduan/prompt-video-ai">Panduan Prompt Veo 3.1 &amp; Kling 3.0</a></p>
    </main>`;
    const pageHtml = injectSemanticRootHtml(applyHeadMeta(rawTemplate, { ...meta, jsonLdObj: buildRouteJsonLd(r.path, 'id') }), shell);
    writeRouteHtml(r.path, pageHtml);
  }

  // 5. Pre-render Auth & Protected App Shells with clean empty #root and explicit noindex, nofollow & self-canonical
  const nonIndexableAppRoutes = [
    '/login',
    '/signup',
    '/auth/confirm',
    '/aktivasi-langganan',
    '/studio',
    '/tools',
    '/tools/image-to-prompt',
    '/byok',
    '/projects',
    '/settings',
    '/developer-tools',
    '/connect',
    '/asisten-prompt',
  ];
  for (const appPath of nonIndexableAppRoutes) {
    const appMeta = resolveRouteSeoMeta(appPath, 'id');
    const appHtml = applyHeadMeta(rawTemplate, appMeta);
    writeRouteHtml(appPath, appHtml);
  }

  // A route that is not a real public or app page gets Vercel's actual 404 status,
  // not a 200 homepage with the wrong canonical. Keep the private SPA entry available.
  const privateFallback = applyHeadMeta(rawTemplate, {
    title: 'Halaman Tidak Ditemukan — Fixprom', description: 'Halaman ini tidak tersedia. Kembali ke beranda Fixprom.',
    canonicalUrl: SITE_ORIGIN + '/', robots: 'noindex, nofollow', isIndexable: false,
  }).replace(/<link\s+rel="canonical"[^>]*>/i, '');
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), injectSemanticRootHtml(privateFallback,
    '<main data-seo-prerender-shell="1" style="padding:40px;font-family:system-ui"><h1>Halaman Tidak Ditemukan</h1><p><a href="/">Kembali ke Fixprom</a></p></main>'), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'app-shell.html'), privateFallback, 'utf8');

  console.log(
    `[prerender-seo] Pre-rendered ${1 + SEO_TOPIC_GUIDES.length + 1 + simplePublicRoutes.length} indexable SEO pages (+ ${nonIndexableAppRoutes.length} clean noindex app shells) into dist/!`
  );
}

run();
