import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguageStore } from '@/stores/language-store';
import { resolveRouteSeoMeta } from '@/data/seo-topic-clusters.mjs';

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return;
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  if (typeof document === 'undefined') return;
  let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function syncHreflangAlternates(href: string, isIndexable: boolean) {
  if (typeof document === 'undefined') return;
  const langs = ['id', 'en', 'x-default'] as const;
  for (const hl of langs) {
    const existing = document.querySelector(
      `link[rel="alternate"][hreflang="${hl}"]`
    ) as HTMLLinkElement | null;
    if (!isIndexable) {
      existing?.remove();
      continue;
    }
    let link = existing;
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'alternate');
      link.setAttribute('hreflang', hl);
      document.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }
}

export function DynamicSeoHead() {
  const { pathname } = useLocation();
  const { language } = useLanguageStore();

  useEffect(() => {
    const meta = resolveRouteSeoMeta(pathname, language);
    document.documentElement.lang = language === 'en' ? 'en' : 'id';
    document.title = meta.title;

    upsertMetaTag('name', 'title', meta.title);
    upsertMetaTag('name', 'description', meta.description);
    upsertMetaTag('name', 'keywords', meta.keywords);
    upsertMetaTag('name', 'robots', meta.robots);

    upsertMetaTag('property', 'og:title', meta.title);
    upsertMetaTag('property', 'og:description', meta.description);
    upsertMetaTag('property', 'og:url', meta.canonicalUrl);

    upsertMetaTag('name', 'twitter:title', meta.title);
    upsertMetaTag('name', 'twitter:description', meta.description);
    upsertMetaTag('name', 'twitter:url', meta.canonicalUrl);

    upsertCanonical(meta.canonicalUrl);
    syncHreflangAlternates(meta.canonicalUrl, meta.isIndexable);
  }, [pathname, language]);

  return null;
}
