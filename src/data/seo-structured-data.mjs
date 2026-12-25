import { LANDING_FAQ_ITEMS, SEO_TOPIC_GUIDES, SITE_ORIGIN, resolveRouteSeoMeta } from './seo-topic-clusters.mjs';

export function buildRouteJsonLd(pathname, language = 'id') {
  const meta = resolveRouteSeoMeta(pathname, language);
  if (!meta.isIndexable) return null;
  const en = language === 'en';
  const inLanguage = en ? 'en-US' : 'id-ID';
  const url = meta.canonicalUrl;
  const organization = {
    '@type': 'Organization', '@id': SITE_ORIGIN + '/#organization', name: 'Fixprom',
    url: SITE_ORIGIN + '/', logo: SITE_ORIGIN + '/fixprom-icon-2026.png',
    contactPoint: { '@type': 'ContactPoint', email: 'support@fixprom.com', contactType: 'customer service', availableLanguage: ['Indonesian', 'English'] },
  };
  const website = {
    '@type': 'WebSite', '@id': SITE_ORIGIN + '/#website', name: 'Fixprom',
    url: SITE_ORIGIN + '/', inLanguage: ['id-ID', 'en-US'], publisher: { '@id': organization['@id'] },
  };
  const page = {
    '@type': pathname === '/katalog-kategori' ? 'CollectionPage' : 'WebPage',
    '@id': url + '#page', url, name: meta.title, description: meta.description, inLanguage,
    isPartOf: { '@id': website['@id'] }, publisher: { '@id': organization['@id'] },
  };
  const nodes = [organization, website, page];
  const faq = (items) => ({
    '@type': 'FAQPage', '@id': url + '#faq', url, inLanguage,
    mainEntity: items.map(({ question, answer }) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })),
  });
  if (url === SITE_ORIGIN + '/') {
    // No unsupported ratings, zero-price promises or guarantees of rendered identity.
    nodes.push({
      '@type': 'SoftwareApplication', '@id': SITE_ORIGIN + '/#webapp', name: 'Fixprom',
      url, applicationCategory: 'MultimediaApplication', operatingSystem: 'Web browser',
      description: meta.description, inLanguage: ['id-ID', 'en-US'],
      publisher: { '@id': organization['@id'] },
      featureList: en
        ? ['AI content ideas and scripts', 'Visual storyboard and per-panel image/video prompts', 'Indonesian dialogue and voiceover', 'Character and product reference instructions', 'MCP workflow for eligible Creator Pro and Studio Business customers']
        : ['Ide konten dan naskah AI', 'Storyboard visual dan prompt gambar/video per panel', 'Dialog dan voiceover Bahasa Indonesia', 'Instruksi referensi karakter dan produk', 'Alur MCP untuk pelanggan Creator Pro dan Studio Business yang memenuhi syarat'],
    });
    nodes.push(faq(LANDING_FAQ_ITEMS.map(item => ({question:en ? item.questionEn : item.questionId, answer:en ? item.answerEn : item.answerId}))));
  } else {
    const guide = SEO_TOPIC_GUIDES.find(item => SITE_ORIGIN + item.path === url);
    if (guide) {
      nodes.push({
        '@type': 'TechArticle', '@id': url + '#article', mainEntityOfPage: {'@id':page['@id']},
        headline: en ? guide.titleEn : guide.titleId, description: en ? guide.metaDescriptionEn : guide.metaDescriptionId,
        inLanguage, author: {'@id':organization['@id']}, publisher: {'@id':organization['@id']},
      });
      if (guide.faqs.length) nodes.push(faq(guide.faqs.map(item => ({question:en ? item.qEn : item.qId, answer:en ? item.aEn : item.aId}))));
      nodes.push({'@type':'BreadcrumbList',itemListElement:[
        {'@type':'ListItem',position:1,name:'Fixprom',item:SITE_ORIGIN+'/'},
        {'@type':'ListItem',position:2,name:en?'Categories and guides':'Kategori dan panduan',item:SITE_ORIGIN+'/katalog-kategori'},
        {'@type':'ListItem',position:3,name:en?guide.titleEn:guide.titleId,item:url},
      ]});
    }
  }
  return { '@context': 'https://schema.org', '@graph': nodes };
}

// Escape characters that can close a script element in HTML, even for future data-driven guides.
export function serializeRouteJsonLd(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}
