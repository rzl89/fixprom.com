export interface LandingFaqItem {
  id: string;
  questionId: string;
  answerId: string;
  questionEn: string;
  answerEn: string;
}

export interface SeoRouteMetaEntry {
  path: string;
  titleId: string;
  titleEn: string;
  descriptionId: string;
  descriptionEn: string;
  keywords: string;
}

export interface SeoGuideComparisonRow {
  model: string;
  strengthId: string;
  strengthEn: string;
  syntaxCue: string;
}

export interface SeoGuideSection {
  headingId: string;
  headingEn: string;
  bodyId: string;
  bodyEn: string;
}

export interface SeoGuideSamplePrompt {
  badgeId: string;
  badgeEn: string;
  titleId: string;
  titleEn: string;
  code: string;
}

export interface SeoGuideFaq {
  qId: string;
  aId: string;
  qEn: string;
  aEn: string;
}

export interface SeoTopicGuide {
  slug: string;
  path: string;
  clusterBadgeId: string;
  clusterBadgeEn: string;
  recommendedCategoryId: string;
  titleId: string;
  titleEn: string;
  metaTitleId: string;
  metaTitleEn: string;
  metaDescriptionId: string;
  metaDescriptionEn: string;
  keywords: string;
  tldrId: string;
  tldrEn: string;
  comparisonTitleId: string;
  comparisonTitleEn: string;
  comparisonRows: SeoGuideComparisonRow[];
  sections: SeoGuideSection[];
  samplePrompts: SeoGuideSamplePrompt[];
  faqs: SeoGuideFaq[];
}

export declare const SEO_LAST_UPDATED: string;
export declare const SITE_ORIGIN: string;
export declare const DEFAULT_INDEX_ROBOTS: string;
export declare const NOINDEX_ROBOTS: string;
export declare const LANDING_FAQ_ITEMS: LandingFaqItem[];
export declare const SEO_ROUTE_META: Record<string, SeoRouteMetaEntry>;
export declare const PILLAR_SEO_GUIDES: SeoTopicGuide[];
export declare const LONGTAIL_SEO_GUIDES: SeoTopicGuide[];
export declare const SEO_TOPIC_GUIDES: SeoTopicGuide[];

export declare function getSeoGuideBySlug(slug?: string): SeoTopicGuide | null;
export declare function getSeoGuideByCategoryId(categoryId?: string): SeoTopicGuide | null;
export declare function resolveRouteSeoMeta(
  pathname?: string,
  lang?: 'id' | 'en' | string
): {
  canonicalUrl: string;
  title: string;
  description: string;
  keywords: string;
  robots: string;
  isIndexable: boolean;
};
