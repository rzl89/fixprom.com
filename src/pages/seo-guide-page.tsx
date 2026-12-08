import React, { useState } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Film,
  Grid3X3,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { FixpromLogo } from '@/components/ui/fixprom-logo';
import { Button } from '@/components/ui/button';
import { NotFoundPage } from '@/pages/not-found-page';
import { useAuthStore } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';
import {
  SEO_LAST_UPDATED,
  SEO_TOPIC_GUIDES,
  getSeoGuideBySlug,
} from '@/data/seo-topic-clusters.mjs';

export const SeoGuidePage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { language, setLanguage, t } = useLanguageStore();
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const guide = slug ? getSeoGuideBySlug(slug) : SEO_TOPIC_GUIDES[0];
  if (slug && !guide) {
    return <NotFoundPage />;
  }
  const activeGuide = guide || SEO_TOPIC_GUIDES[0];
  const activeIdx = Math.max(
    0,
    SEO_TOPIC_GUIDES.findIndex((g) => g.slug === activeGuide.slug)
  );
  // Balanced circular internal-link mesh: link to 6 neighboring guides so crawl equity distributes evenly across all 18 guides
  const otherGuides = Array.from(
    { length: Math.min(6, SEO_TOPIC_GUIDES.length - 1) },
    (_, offset) => SEO_TOPIC_GUIDES[(activeIdx + offset + 1) % SEO_TOPIC_GUIDES.length]
  );

  const handleCopyPrompt = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIdx(idx);
    setTimeout(() => {
      setCopiedIdx((prev) => (prev === idx ? null : prev));
    }, 2200);
  };

  const handleOpenStudio = () => {
    navigate(user ? '/studio' : '/signup', {
      state: { categoryId: activeGuide.recommendedCategoryId },
    });
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-md border-b border-paper-line px-4 sm:px-6 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <NavLink to="/" state={{ allowLanding: true }} className="flex items-center gap-2.5">
              <FixpromLogo className="w-8 h-8" />
              <div className="leading-tight">
                <span className="font-display font-bold text-base text-ink block">Fixprom</span>
                <span className="text-[11px] text-ink-secondary hidden sm:block">
                  {t('Panduan Prompt Video AI & Storyboard', 'AI Video Prompt & Storyboard Guides')}
                </span>
              </div>
            </NavLink>
          </div>

          <div className="flex items-center gap-2.5">
            <NavLink
              to="/katalog-kategori"
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink px-3 py-1.5 rounded-lg hover:bg-paper-subtle transition-colors"
            >
              <Grid3X3 className="w-3.5 h-3.5 text-cinema-accent" />
              {t('31 Kategori Viral', '31 Viral Categories')}
            </NavLink>

            <div className="inline-flex items-center rounded-full border border-paper-line bg-paper-subtle p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                  language === 'id' ? 'bg-ink text-paper' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 rounded-full cursor-pointer transition-colors ${
                  language === 'en' ? 'bg-ink text-paper' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                EN
              </button>
            </div>

            <Button variant="ink" size="sm" onClick={handleOpenStudio} icon={<ArrowRight className="w-3.5 h-3.5" />}>
              {user ? t('Buka Studio', 'Open Studio') : t('Coba Gratis', 'Try Free')}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Article Body */}
      <main className="flex-1 px-4 sm:px-6 py-10 sm:py-14">
        <article className="max-w-4xl mx-auto space-y-10">
          {/* Breadcrumbs & Freshness Metadata */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            <div className="flex items-center gap-2 flex-wrap">
              <NavLink to="/" state={{ allowLanding: true }} className="hover:text-ink inline-flex items-center gap-1 font-medium">
                <ArrowLeft className="w-3.5 h-3.5" />
                {t('Beranda Fixprom', 'Fixprom Home')}
              </NavLink>
              <span>/</span>
              <NavLink to="/katalog-kategori" className="hover:text-ink font-medium">
                {t('Panduan & Katalog Prompt', 'Prompt Guides & Catalog')}
              </NavLink>
              <span>/</span>
              <span className="text-ink font-semibold">{activeGuide.slug}</span>
            </div>
            <time dateTime={SEO_LAST_UPDATED} className="font-mono text-[11px] text-ink-muted">
              {t(`Diperbarui: ${SEO_LAST_UPDATED}`, `Updated: ${SEO_LAST_UPDATED}`)}
            </time>
          </nav>

          {/* Hero Title & Badge */}
          <header className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF2DC] border border-[#F0CFA0] text-[#B85D14] text-xs font-bold">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{language === 'en' ? activeGuide.clusterBadgeEn : activeGuide.clusterBadgeId}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-ink tracking-tight leading-[1.14]">
              {language === 'en' ? activeGuide.titleEn : activeGuide.titleId}
            </h1>

            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              {language === 'en' ? activeGuide.metaDescriptionEn : activeGuide.metaDescriptionId}
            </p>
          </header>

          {/* GEO Citation Summary / TL;DR Box */}
          <section
            aria-label={t('Ringkasan Cepat', 'Quick Summary')}
            className="p-5 sm:p-6 rounded-2xl bg-white border border-paper-line shadow-2xs space-y-2.5"
          >
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-cinema-accent">
              <Sparkles className="w-4 h-4" />
              <span>{t('Ringkasan Inti (TL;DR)', 'Key Takeaway (TL;DR)')}</span>
            </div>
            <p className="text-sm sm:text-[15px] text-ink leading-relaxed font-medium">
              {language === 'en' ? activeGuide.tldrEn : activeGuide.tldrId}
            </p>
          </section>

          {/* Structured Comparison Table (GEO & Featured Snippet Magnet) */}
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
              {language === 'en' ? activeGuide.comparisonTitleEn : activeGuide.comparisonTitleId}
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-paper-line bg-white shadow-2xs">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#F4F1EA] border-b border-paper-line text-ink">
                    <th className="py-3.5 px-4 font-bold">{t('Model / Mode', 'Model / Mode')}</th>
                    <th className="py-3.5 px-4 font-bold">{t('Keunggulan Utama', 'Primary Strength')}</th>
                    <th className="py-3.5 px-4 font-bold">{t('Kunci Struktur Prompt', 'Key Prompt Syntax Cue')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-paper-line">
                  {activeGuide.comparisonRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-paper/60">
                      <td className="py-3.5 px-4 font-bold text-ink whitespace-nowrap">{row.model}</td>
                      <td className="py-3.5 px-4 text-ink-secondary leading-relaxed">
                        {language === 'en' ? row.strengthEn : row.strengthId}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] sm:text-xs text-[#9A4B0E] bg-[#FFFDF9]">
                        {row.syntaxCue}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Deep-Dive Technical Sections */}
          <div className="space-y-8">
            {activeGuide.sections.map((sec, idx) => (
              <section key={idx} className="space-y-3">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                  {language === 'en' ? sec.headingEn : sec.headingId}
                </h2>
                <p className="text-sm sm:text-[15px] text-ink-secondary leading-relaxed">
                  {language === 'en' ? sec.bodyEn : sec.bodyId}
                </p>
              </section>
            ))}
          </div>

          {/* Ready-to-Copy Production Prompts */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink flex items-center gap-2">
                <Film className="w-5 h-5 text-cinema-accent" />
                <span>
                  {t(
                    'Contoh Prompt Video AI Siap Salin (Teruji Produksi)',
                    'Ready-to-Copy Production AI Video Prompts'
                  )}
                </span>
              </h2>
            </div>

            <div className="space-y-5">
              {activeGuide.samplePrompts.map((sample, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-paper-line bg-white overflow-hidden shadow-2xs"
                >
                  <div className="px-4 sm:px-5 py-3.5 bg-[#F6F3EC] border-b border-paper-line flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-cinema-accent block">
                        {language === 'en' ? sample.badgeEn : sample.badgeId}
                      </span>
                      <h3 className="font-display font-bold text-sm sm:text-base text-ink mt-0.5">
                        {language === 'en' ? sample.titleEn : sample.titleId}
                      </h3>
                    </div>
                    <Button
                      variant="ink"
                      size="sm"
                      onClick={() => handleCopyPrompt(sample.code, idx)}
                      icon={
                        copiedIdx === idx ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )
                      }
                    >
                      {copiedIdx === idx
                        ? t('Prompt Tersalin!', 'Prompt Copied!')
                        : t('Salin Prompt', 'Copy Prompt')}
                    </Button>
                  </div>
                  <pre className="p-4 sm:p-5 bg-[#181715] text-[#F5F1E8] font-mono text-xs leading-relaxed whitespace-pre-wrap overflow-x-auto">
                    {sample.code}
                  </pre>
                </div>
              ))}
            </div>
          </section>

          {/* Mid-Article Conversion CTA Card */}
          <section className="p-6 sm:p-8 rounded-2xl bg-[#181715] text-[#FAF8F5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#E59A23]">
                {t('Otomasi Storyboard 8/9 Panel + Kunci Wajah', '8/9-Panel Storyboard + Face Lock Automation')}
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                {t(
                  'Buat Storyboard Visual & JSON Video Spesifik Ide Anda dalam Hitungan Detik',
                  'Generate Custom Visual Storyboards & Video JSON Prompts in Seconds'
                )}
              </h2>
              <p className="text-xs sm:text-sm text-[#CEC7B8] leading-relaxed">
                {t(
                  'Tidak perlu menyusun kode JSON manual. Pilih dari 31 kategori viral, kunci foto karakter IMAGE_A, dan ekspor langsung ke Google Flow / Veo 3.1, Kling 3.0, Seedance 2.5, atau ChatGPT/Claude MCP.',
                  'Skip manual JSON formatting. Pick from 31 viral categories, lock your IMAGE_A character face, and export straight to Google Flow / Veo 3.1, Kling 3.0, Seedance 2.5, or MCP.'
                )}
              </p>
            </div>
            <Button
              variant="primary"
              size="lg"
              onClick={handleOpenStudio}
              icon={<ArrowRight className="w-4 h-4" />}
              className="shrink-0 bg-[#E59A23] hover:bg-[#D48A17] text-[#181715] font-bold border-none"
            >
              {user ? t('Buka Content Idea Studio', 'Open Idea Studio') : t('Mulai Gratis Sekarang', 'Start Free Now')}
            </Button>
          </section>

          {/* Guide-Specific FAQ */}
          {activeGuide.faqs.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-cinema-accent" />
                <span>{t('Pertanyaan yang Sering Diajukan', 'Frequently Asked Questions')}</span>
              </h2>
              <div className="space-y-3">
                {activeGuide.faqs.map((faq, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-white border border-paper-line space-y-2">
                    <h3 className="font-display font-bold text-sm sm:text-base text-ink">
                      {language === 'en' ? faq.qEn : faq.qId}
                    </h3>
                    <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                      {language === 'en' ? faq.aEn : faq.aId}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Related Topic-Cluster Internal Links */}
          <section className="pt-6 border-t border-paper-line space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
                {t('Panduan Prompt Video AI & Format Viral Lainnya', 'More AI Video Prompt & Viral Format Guides')}
              </h2>
              <NavLink
                to="/katalog-kategori"
                className="text-xs font-bold text-cinema-accent hover:underline inline-flex items-center gap-1"
              >
                {t('Lihat Semua 31 Kategori', 'View All 31 Categories')}
                <ArrowRight className="w-3.5 h-3.5" />
              </NavLink>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {otherGuides.map((g) => (
                <NavLink
                  key={g.slug}
                  to={g.path}
                  className="p-4 rounded-xl bg-white border border-paper-line hover:border-cinema-accent/60 transition-colors flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cinema-accent">
                      {language === 'en' ? g.clusterBadgeEn : g.clusterBadgeId}
                    </span>
                    <h3 className="font-display font-bold text-sm text-ink group-hover:text-cinema-accent transition-colors leading-snug">
                      {language === 'en' ? g.titleEn : g.titleId}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-ink-secondary group-hover:text-ink inline-flex items-center gap-1">
                    {t('Baca Panduan', 'Read Guide')}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </NavLink>
              ))}
            </div>
          </section>
        </article>
      </main>

      {/* Footer */}
      <footer className="border-t border-paper-line px-4 sm:px-6 py-8 bg-[#EFECE4] text-xs text-ink-secondary">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FixpromLogo className="w-6 h-6" />
            <span className="font-semibold text-ink">Fixprom Editorial Studio</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <NavLink to="/" state={{ allowLanding: true }} className="hover:text-ink">
              {t('Beranda', 'Home')}
            </NavLink>
            <NavLink to="/katalog-kategori" className="hover:text-ink">
              {t('31 Kategori Viral', '31 Categories')}
            </NavLink>
            <NavLink to="/pricing" className="hover:text-ink">
              {t('Harga', 'Pricing')}
            </NavLink>
            <NavLink to="/help" className="hover:text-ink">
              {t('Bantuan', 'Support')}
            </NavLink>
            <NavLink to="/privacy" className="hover:text-ink">
              {t('Privasi', 'Privacy')}
            </NavLink>
          </div>
        </div>
      </footer>
    </div>
  );
};
