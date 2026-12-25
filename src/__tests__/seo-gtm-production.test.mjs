import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {SEO_ROUTE_META,SEO_TOPIC_GUIDES,resolveRouteSeoMeta,SITE_ORIGIN,LANDING_FAQ_ITEMS} from '../data/seo-topic-clusters.mjs';
import {buildRouteJsonLd,serializeRouteJsonLd} from '../data/seo-structured-data.mjs';

const root=process.cwd(), raw=fs.readFileSync(path.join(root,'index.html'),'utf8');
const script=raw.match(/<script id="fixprom-analytics-bootstrap">([\s\S]*?)<\/script>/)[1];
function bootstrap({surface='public',consent=null,url='https://www.fixprom.com/',auth=false}={}) {
  const storage=new Map();
  if(consent) storage.set('fixprom_analytics_consent',consent);
  if(auth) storage.set('sb-fixture-auth-token','never-read-test-secret');
  const appended=[];
  let reloads=0;
  const location=new URL(url);location.reload=()=>reloads++;
  const document={documentElement:{getAttribute:()=>surface},head:{appendChild:tag=>appended.push(tag)},createElement:()=>({})};
  const localStorage={get length(){return storage.size},key:i=>[...storage.keys()][i],getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  const window={};
  vm.runInNewContext(script,{window,location,document,localStorage,URLSearchParams,Date});
  return {controller:window.__fixpromAnalytics,window,appended,storage,get reloads(){return reloads}};
}

describe('single consent-gated public GTM',()=>{
  it('includes only the confirmed container, without a consent-bypassing iframe',()=>{
    expect(raw.match(/GTM-[A-Z0-9]+/g)).toEqual(['GTM-MXR8X94J']);
    expect(raw).not.toContain('GTM-58QXPKJW');
    expect(raw).not.toContain('googletagmanager.com/ns.html');
  });
  it('does not send measurement before permission; grants analytics but never ad storage',()=>{
    const b=bootstrap();
    expect(b.appended).toEqual([]);
    b.controller.setConsent('denied');expect(b.appended).toEqual([]);
    b.controller.setConsent('granted');
    expect(b.appended.map(x=>x.src)).toEqual(['https://www.googletagmanager.com/gtm.js?id=GTM-MXR8X94J']);
    b.controller.setPublic(true);b.controller.setConsent('granted');
    expect(b.appended).toHaveLength(1);
    const calls=b.window.dataLayer.map(x=>Array.from(x));
    expect(calls[0]).toMatchObject(['consent','default',{analytics_storage:'denied',ad_storage:'denied'}]);
    expect(calls[1]).toMatchObject(['consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'}]);
    b.controller.setConsent('denied');
    expect(b.reloads).toBe(1);
  });
  it.each([
    {surface:'private',url:'https://www.fixprom.com/studio'},
    {surface:'public',url:'https://www.fixprom.com/?code=fake-oauth-secret'},
    {url:'https://www.fixprom.com/#access_token=fake-secret'},
    {url:'https://www.fixprom.com/?email=fake@example.test'},
    {url:'https://preview.vercel.app/'},
    {auth:true},
  ])('does not load on unsafe/private surfaces with saved consent: %j',opts=>{
    const b=bootstrap({...opts,consent:'granted'});
    expect(b.appended).toEqual([]);
    expect(b.controller.eligible()).toBe(false);
  });
  it('blocks a loaded public tag before entering private workspace; does not attach raw campaign URL',()=>{
    const b=bootstrap({consent:'granted',url:'https://www.fixprom.com/?utm_source=tiktok'});
    const calls=b.window.dataLayer.map(x=>Array.from(x));
    expect(calls.find(x=>x[0]==='set')[1].page_location).toBe('https://www.fixprom.com/');
    expect(JSON.stringify(calls)).not.toContain('utm_source');
    expect(b.controller.setPublic(false)).toBe(false);
    expect(b.appended).toHaveLength(1);
  });
});

describe('production static prerender, canonical and GEO metadata',()=>{
  let dir;
  beforeAll(()=>{
    dir=fs.mkdtempSync(path.join(os.tmpdir(),'fixprom-seo-'));
    fs.writeFileSync(path.join(dir,'index.html'),raw);
    execFileSync(process.execPath,[path.join(root,'scripts/prerender-seo-pages.mjs')],{env:{...process.env,FIXPROM_SEO_DIST_DIR:dir}});
  });
  afterAll(()=>{if(dir)fs.rmSync(dir,{recursive:true,force:true});});
  const schemaOf=html=>JSON.parse(html.match(/<script type="application\/ld\+json" id="fixprom-jsonld">([\s\S]*?)<\/script>/)[1]);

  it('creates all canonical public HTML with one self-canonical, matching JSON-LD and crawlable text',()=>{
    const routes=[...Object.keys(SEO_ROUTE_META),...SEO_TOPIC_GUIDES.map(g=>g.path)];
    const sitemap=fs.readFileSync('public/sitemap.xml','utf8');
    expect([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]).sort()).toEqual(routes.map(r=>SITE_ORIGIN+r).sort());
    expect(sitemap).not.toContain('hreflang=');
    for(const route of routes){
      const html=fs.readFileSync(path.join(dir,route.slice(1),'index.html'),'utf8');
      expect(html.match(/rel="canonical"/g)).toHaveLength(1);
      expect(html).toContain('href="'+SITE_ORIGIN+route+'"');
      expect(html).toContain('data-fixprom-analytics-surface="public"');
      expect(html).toContain('data-seo-prerender-shell="1"');
      expect(html).not.toContain('hreflang=');
      expect(schemaOf(html)).toEqual(buildRouteJsonLd(route,'id'));
    }
    const home=schemaOf(fs.readFileSync(path.join(dir,'index.html'),'utf8'));
    expect(home['@graph'].find(n=>n['@type']==='FAQPage').mainEntity.map(q=>q.name)).toEqual(LANDING_FAQ_ITEMS.map(f=>f.questionId));
    const catalog=fs.readFileSync(path.join(dir,'katalog-kategori/index.html'),'utf8');
    expect(SEO_TOPIC_GUIDES.every(g=>catalog.includes('href="'+g.path+'"'))).toBe(true);
  });
  it('keeps auth/private and fallback HTML noindex, removes unrelated schema, and avoids catch-all homepage rewrites',()=>{
    for(const file of ['studio/index.html','login/index.html','auth/confirm/index.html','projects/index.html','app-shell.html','404.html']){
      const html=fs.readFileSync(path.join(dir,file),'utf8');
      expect(html).toContain('data-fixprom-analytics-surface="private"');
      expect(html).toContain('content="noindex, nofollow"');
      expect(html).not.toContain('type="application/ld+json"');
      expect(html).not.toContain('hreflang=');
      if(file.endsWith('404.html')||file==='app-shell.html')expect(html).not.toContain('rel="canonical"');
    }
    const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));
    expect(config.rewrites.some(r=>r.source==='/(.*)'&&r.destination==='/index.html')).toBe(false);
    expect(resolveRouteSeoMeta('/panduan/prompt-video-ai/unknown','id').isIndexable).toBe(false);
    expect(buildRouteJsonLd('/studio','id')).toBeNull();
    expect(buildRouteJsonLd('/panduan/unknown','id')).toBeNull();
    const robots=fs.readFileSync('public/robots.txt','utf8');
    expect(robots.match(/^User-agent:/gm)).toHaveLength(1);
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain('Sitemap: '+SITE_ORIGIN+'/sitemap.xml');
  });
  it('uses localized content in schema without declaring the same URL in multiple hreflang entries',()=>{
    const en=buildRouteJsonLd('/panduan/prompt-video-ai','en');
    expect(en['@graph'].find(n=>n['@type']==='TechArticle').headline).toBe(SEO_TOPIC_GUIDES[0].titleEn);
    expect(serializeRouteJsonLd({text:'</script><script>'})).not.toContain('</script>');
    const docs=fs.readFileSync('public/llms.txt','utf8')+fs.readFileSync('public/llms-full.txt','utf8');
    expect(docs).toContain('eligible current and former');
    expect(docs).not.toContain('render_storyboard_image');
    expect(docs).not.toMatch(/31.Categor|26 Visual Styles/i);
  });
});
