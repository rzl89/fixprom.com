import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LANDING_FAQ_ITEMS,
  LONGTAIL_SEO_GUIDES,
  NOINDEX_ROBOTS,
  PILLAR_SEO_GUIDES,
  SEO_TOPIC_GUIDES,
  SITE_ORIGIN,
  getSeoGuideByCategoryId,
  getSeoGuideBySlug,
  resolveRouteSeoMeta,
} from '@/data/seo-topic-clusters.mjs';

describe('Fixprom SEO, GEO & Topic-Cluster Traffic Engine', () => {
  const rootDir = process.cwd();

  it('keeps public/sitemap.xml 100% free of login-walled ProtectedRoute URLs and includes all Topic-Cluster pillar URLs', () => {
    const sitemap = fs.readFileSync(path.join(rootDir, 'public/sitemap.xml'), 'utf8');
    const locMatches = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(PILLAR_SEO_GUIDES).toHaveLength(4);
    expect(LONGTAIL_SEO_GUIDES).toHaveLength(14);
    expect(SEO_TOPIC_GUIDES).toHaveLength(18);
    expect(locMatches).toHaveLength(23);

    // Must never contain login-walled routes that trigger redirects to /login
    const forbiddenProtectedPaths = [
      '/studio',
      '/tools',
      '/tools/image-to-prompt',
      '/prompt-desk',
      '/trends',
      '/byok',
      '/projects',
      '/settings',
      '/developer-tools',
    ];
    for (const forbidden of forbiddenProtectedPaths) {
      expect(locMatches).not.toContain(`${SITE_ORIGIN}${forbidden}`);
    }

    // Must contain homepage, 24-category directory, and all 4 Topic-Cluster pillar guides
    expect(locMatches).toContain(`${SITE_ORIGIN}/`);
    expect(locMatches).toContain(`${SITE_ORIGIN}/katalog-kategori`);
    for (const guide of SEO_TOPIC_GUIDES) {
      expect(locMatches).toContain(`${SITE_ORIGIN}${guide.path}`);
    }
  });

  it('maintains 100% question-and-answer parity between index.html JSON-LD FAQPage and visible LANDING_FAQ_ITEMS', () => {
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    expect(indexHtml).toContain('background-color: #FAF8F5');
    expect(indexHtml).not.toContain('background-color: #09090b');

    const jsonLdMatch = indexHtml.match(
      /<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i
    );
    expect(jsonLdMatch).toBeTruthy();
    const parsed = JSON.parse(jsonLdMatch![1]);
    const faqNode = parsed['@graph'].find((n: { '@type': string }) => n['@type'] === 'FAQPage');
    expect(faqNode).toBeTruthy();
    expect(faqNode.mainEntity).toHaveLength(LANDING_FAQ_ITEMS.length);

    LANDING_FAQ_ITEMS.forEach((item, idx) => {
      expect(faqNode.mainEntity[idx].name).toBe(item.questionId);
      expect(faqNode.mainEntity[idx].acceptedAnswer.text).toBe(item.answerId);
    });
  });

  it('upgrades public/llms.txt and public/llms-full.txt for 2026 GEO citations without stale Cursor/Windsurf or 22-style claims', () => {
    const llmsTxt = fs.readFileSync(path.join(rootDir, 'public/llms.txt'), 'utf8');
    const llmsFullTxt = fs.readFileSync(path.join(rootDir, 'public/llms-full.txt'), 'utf8');

    for (const doc of [llmsTxt, llmsFullTxt]) {
      expect(doc).not.toMatch(/Cursor|Windsurf|22 Visual Styles/i);
      expect(doc).toContain('Google Veo 3.1');
      expect(doc).toContain('Kling 3.0');
      expect(doc).toContain('Seedance 2.5');
      expect(doc).toContain('OpenAI Sora 2');
      expect(doc).toContain('/panduan/prompt-video-ai');
      expect(doc).toContain('/panduan/konsistensi-karakter-ai');
      expect(doc).toContain('/panduan/prompt-time-travel-sejarah-ai');
      expect(doc).toContain('/panduan/prompt-animasi-3d-stickman-pov');
      expect(doc).toContain('/katalog-kategori');
      for (const guide of LONGTAIL_SEO_GUIDES) {
        expect(doc).toContain(guide.path);
      }
    }
  });

  it('resolves unique bilingual titles, descriptions, indexable robots, and self-referencing canonical URLs across all public routes', () => {
    const seenTitlesId = new Set<string>();
    const seenCanonicals = new Set<string>();

    const routesToCheck = [
      '/',
      '/katalog-kategori',
      '/pricing',
      '/help',
      '/privacy',
      ...SEO_TOPIC_GUIDES.map((g) => g.path),
    ];

    for (const route of routesToCheck) {
      const metaId = resolveRouteSeoMeta(route, 'id');
      const metaEn = resolveRouteSeoMeta(route, 'en');
      expect(metaId.title.length).toBeGreaterThan(25);
      expect(metaEn.title.length).toBeGreaterThan(25);
      expect(metaId.title).not.toBe(metaEn.title);
      expect(metaId.canonicalUrl).toBe(`${SITE_ORIGIN}${route === '/' ? '/' : route}`);
      expect(metaId.isIndexable).toBe(true);
      expect(metaId.robots).toContain('index, follow');
      seenTitlesId.add(metaId.title);
      seenCanonicals.add(metaId.canonicalUrl);
    }

    expect(seenTitlesId.size).toBe(routesToCheck.length);
    expect(seenCanonicals.size).toBe(routesToCheck.length);

    // Every single pillar & long-tail guide must avoid thin-content: rich TL;DR, comparison table, copy-paste prompt & FAQ
    for (const guide of SEO_TOPIC_GUIDES) {
      expect(guide.tldrId.length).toBeGreaterThan(120);
      expect(guide.comparisonRows.length).toBeGreaterThanOrEqual(2);
      expect(guide.sections.length).toBeGreaterThanOrEqual(1);
      expect(guide.samplePrompts.length).toBeGreaterThanOrEqual(1);
      expect(guide.faqs.length).toBeGreaterThanOrEqual(1);
    }
    expect(getSeoGuideByCategoryId('affiliate-marketing')?.slug).toBe('prompt-video-affiliate-tiktok-shopee');
    expect(getSeoGuideByCategoryId('scenic-aesthetic')?.slug).toBe('prompt-visual-scenic-estetik-transisi-halus');
    expect(getSeoGuideByCategoryId('ai-transformation')?.slug).toBe('prompt-transformasi-before-after-renovasi-ai');
  });

  it('eliminates GSC "Alternate page with proper canonical tag" by enforcing root-absolute Vite base, BrowserRouter clean URLs, 301 legacy redirects, and noindex on non-public/404 paths', () => {
    const viteConfig = fs.readFileSync(path.join(rootDir, 'vite.config.ts'), 'utf8');
    expect(viteConfig).toContain("base: '/'");
    expect(viteConfig).not.toContain("base: './'");

    const appTsx = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf8');
    expect(appTsx).toContain('BrowserRouter as Router');
    expect(appTsx).not.toContain('HashRouter');

    const mainTsx = fs.readFileSync(path.join(rootDir, 'src/main.tsx'), 'utf8');
    expect(mainTsx).not.toContain('`/#${');
    expect(mainTsx).toContain("window.location.hash.startsWith('#/')");

    // Non-indexable auth, protected studio, and 404 paths must get noindex, nofollow and NEVER point canonical back to root /
    for (const nonPublic of ['/login', '/signup', '/studio', '/tools', '/trends', '/byok', '/panduan/unknown-404-slug', '/halaman-tidak-ada']) {
      const meta = resolveRouteSeoMeta(nonPublic, 'id');
      expect(meta.isIndexable).toBe(false);
      expect(meta.robots).toBe(NOINDEX_ROBOTS);
      expect(meta.canonicalUrl).toBe(`${SITE_ORIGIN}${nonPublic}`);
      expect(meta.canonicalUrl).not.toBe(`${SITE_ORIGIN}/`);
    }

    const vercelCfg = JSON.parse(fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8'));
    expect(vercelCfg.cleanUrls).toBeUndefined();
    expect(vercelCfg.trailingSlash).toBe(false);

    const redirectMap = new Map(
      (vercelCfg.redirects || []).map((r: { source: string; destination: string; statusCode: number }) => [
        r.source,
        r,
      ])
    );
    expect(redirectMap.get('/kategori')).toMatchObject({
      destination: '/katalog-kategori',
      statusCode: 301,
    });
    expect(redirectMap.get('/fitur')).toMatchObject({
      destination: '/',
      statusCode: 301,
    });
  });
});
