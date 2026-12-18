import { publicCategories, usePublicCatalog } from '@/hooks/usePublicCatalog';
import React, { useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Film, Flame, Grid3X3, Palette, Search, Sparkles } from 'lucide-react';
import { FixpromLogo } from '@/components/ui/fixprom-logo';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth-store';
import { sortCategoriesWithHighlights } from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { VISUAL_STYLES } from '@/lib/visual-styles-catalog';
import { SEO_TOPIC_GUIDES, getSeoGuideByCategoryId } from '@/data/seo-topic-clusters.mjs';
import { resolveMcpCategorySmartDefaults } from '@/lib/flowstoryboard/mcp-quick-pick-catalog.mjs';

export const PublicCategoriesCatalogPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { language, setLanguage, t } = useLanguageStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const {catalog, error, retry} = usePublicCatalog();
  const {categoryHighlights = {}, categoryOrder = []} = catalog || {};
  const categories = useMemo(()=>publicCategories(language,catalog),[language,catalog]);

  const groups = useMemo(() => {
    const set = new Set<string>();
    categories.forEach((c) => {
      if (c.group) set.add(c.group);
    });
    return Array.from(set);
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = categories.filter((c) => {
      const matchGroup = selectedGroup === 'all' || c.group === selectedGroup;
      if (!matchGroup) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
      );
    });
    return sortCategoriesWithHighlights(filtered, categoryHighlights, categoryOrder);
  }, [categories, searchQuery, selectedGroup, categoryHighlights, categoryOrder]);

  if (!catalog) return <div className="p-8 text-center">{error ? <button onClick={retry}>{t('Coba lagi','Retry')}</button> : t('Memuat katalog…','Loading catalog…')}</div>;

  const handleTryCategory = (categoryId?: string) => {
    navigate(
      user ? '/studio' : '/signup',
      categoryId ? { state: { categoryId } } : undefined
    );
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      {/* Sticky Editorial Header */}
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-md border-b border-paper-line px-4 sm:px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <NavLink to="/" state={{ allowLanding: true }} className="flex items-center gap-2.5">
            <FixpromLogo className="w-8 h-8" />
            <div className="leading-tight">
              <span className="font-display font-bold text-base text-ink block">Fixprom</span>
              <span className="text-[11px] text-ink-secondary hidden sm:block">
                {t(`Direktori ${categories.length} Kategori & ${VISUAL_STYLES.length} Gaya Visual AI`, `${categories.length} Categories & ${VISUAL_STYLES.length} AI Visual Styles Directory`)}
              </span>
            </div>
          </NavLink>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex items-center rounded-full border border-paper-line bg-paper-subtle p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${
                  language === 'id' ? 'bg-ink text-paper' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 rounded-full cursor-pointer ${
                  language === 'en' ? 'bg-ink text-paper' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                EN
              </button>
            </div>

            <Button variant="ink" size="sm" onClick={() => handleTryCategory()} icon={<ArrowRight className="w-3.5 h-3.5" />}>
              {user ? t('Buka Studio', 'Open Studio') : t('Daftar Gratis', 'Sign Up Free')}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-6 py-10 sm:py-14">
        <div className="max-w-6xl mx-auto space-y-12">
          {/* Breadcrumb + Hero */}
          <div className="space-y-4 max-w-3xl">
            <NavLink
              to="/"
              state={{ allowLanding: true }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t('Kembali ke Beranda Fixprom', 'Back to Fixprom Home')}
            </NavLink>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF2DC] border border-[#F0CFA0] text-[#B85D14] text-xs font-bold">
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>{t('Katalog Resmi Fixprom Studio', 'Official Fixprom Studio Catalog')}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-ink tracking-tight leading-[1.12]">
              {t(
                `${categories.length} Kategori Ide Konten TikTok, Reels & YouTube Shorts Viral + ${VISUAL_STYLES.length} Gaya Visual Video AI`,
                `${categories.length} Viral TikTok, Reels & YouTube Shorts Categories + ${VISUAL_STYLES.length} Cinematic AI Video Styles`
              )}
            </h1>

            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              {t(
                'Setiap kategori di Fixprom dilengkapi kerangka cerita retensi tinggi, rekomendasi gaya visual sinematik otomatis, pengunci konsistensi wajah karakter (IMAGE_A), serta kompilasi kode JSON siap tempel ke Google Veo 3.1 (Flow), Kling 3.0, Seedance 2.5, dan OpenAI Sora 2.',
                'Every Fixprom category ships with a high-retention story framework, auto-recommended visual style, IMAGE_A character face consistency lock, and native JSON export for Google Veo 3.1 (Flow), Kling 3.0, Seedance 2.5, and Sora 2.'
              )}
            </p>
          </div>

          {/* Search & Group Filter Bar */}
          <div className="space-y-3">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'Cari kategori (misal: Time Travel, Stickman, Animasi Anak, POV)...',
                  'Search categories (e.g. Time Travel, Stickman, Kids Animation, POV)...'
                )}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-paper-line text-sm text-ink focus:outline-none focus:border-cinema-accent"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedGroup('all')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  selectedGroup === 'all'
                    ? 'bg-ink text-paper'
                    : 'bg-white border border-paper-line text-ink-secondary hover:text-ink'
                }`}
              >
                {t(`Semua Kategori (${categories.length})`, `All Categories (${categories.length})`)}
              </button>
              {groups.map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setSelectedGroup(grp)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                    selectedGroup === grp
                      ? 'bg-ink text-paper'
                      : 'bg-white border border-paper-line text-ink-secondary hover:text-ink'
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>
          </div>

          {/* 24 Categories Grid */}
          <section aria-label={`${categories.length} Kategori Konten`} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCategories.map((cat, index) => {
              const smart = resolveMcpCategorySmartDefaults(cat.id);
              const matchingGuide = getSeoGuideByCategoryId(cat.id);
              const highlightRule = categoryHighlights[cat.id];
              const isHighlighted = Boolean(highlightRule?.enabled);
              return (
                <article
                  key={cat.id}
                  data-category-id={cat.id}
                  className={`p-5 rounded-2xl border transition-colors flex flex-col justify-between gap-4 shadow-2xs ${
                    isHighlighted
                      ? 'bg-[#fffaf0] border-amber-400 ring-1 ring-amber-400/35 hover:border-amber-500'
                      : 'bg-white border-paper-line hover:border-cinema-accent/60'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      {isHighlighted ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-gradient-to-r from-amber-500 to-rose-600 text-white px-2 py-0.5 rounded-md shadow-2xs">
                          <Flame className="w-3 h-3 fill-current" />
                          <span>{highlightRule.badgeText}</span>
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] font-bold text-cinema-accent bg-[#FFF2DC] px-2 py-0.5 rounded-md">
                          #{String(index + 1).padStart(2, '0')} • {cat.id}
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-ink-muted">{cat.group}</span>
                    </div>

                    <h2 className="font-display text-lg font-bold text-ink leading-snug">{cat.name}</h2>

                    <p className="text-xs text-ink-secondary leading-relaxed">{cat.description}</p>

                    {smart?.visualStyleName && (
                      <div className="pt-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          <Sparkles className="w-3 h-3" />
                          {t('Gaya Otomatis:', 'Auto Style:')} {smart.visualStyleName}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-paper-line flex items-center justify-between gap-2 flex-wrap">
                    {matchingGuide ? (
                      <NavLink
                        to={matchingGuide.path}
                        className="text-[11px] font-semibold text-ink-secondary hover:text-cinema-accent inline-flex items-center gap-1"
                      >
                        <BookOpen className="w-3 h-3 text-cinema-accent" />
                        {t('Contoh Prompt', 'Prompt Guide')}
                      </NavLink>
                    ) : (
                      <span className="text-[11px] text-ink-muted">
                        {cat.subcategories?.length || 0} {t('sub-format viral', 'viral sub-formats')}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleTryCategory(cat.id)}
                      className="text-xs font-bold text-cinema-accent hover:text-ink inline-flex items-center gap-1 cursor-pointer"
                    >
                      {t('Buat Storyboard', 'Build Storyboard')}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>

          {/* 26 Visual Styles Reference Section */}
          <section className="pt-8 border-t border-paper-line space-y-5">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cinema-accent">
                <Palette className="w-4 h-4" />
                <span>{t(`${VISUAL_STYLES.length} Gaya Visual Sinematik Resmi`, `${VISUAL_STYLES.length} Official Cinematic Visual Styles`)}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                {t(
                  `Galeri ${VISUAL_STYLES.length} Gaya Visual Video AI dengan Negative Prompt Terkunci`,
                  `${VISUAL_STYLES.length} AI Video Visual Styles with Built-In Anti-Drift Negative Prompts`
                )}
              </h2>
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                {t(
                  'Mulai dari IMAX 65mm Sejarah Nusantara, Stylized 3D Pixar Anak, Stickman Minimalis, Anime Shinkai, Macro ASMR Kuliner, hingga Korean Webtoon — setiap gaya memiliki kata kunci optik dan pelindung anti-distorsi otomatis.',
                  'From IMAX 65mm Historical Cinema, Stylized 3D Pixar, and Minimalist Stickman to Shinkai Anime, Macro ASMR, and Korean Webtoon — every style locks camera optics and negative prompt guardrails.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {VISUAL_STYLES.map((style, i) => (
                <div
                  key={style.id}
                  className="p-4 rounded-xl bg-white border border-paper-line space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-cinema-accent">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted">{style.id}</span>
                  </div>
                  <h3 className="font-display font-bold text-sm text-ink">{style.name}</h3>
                  <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
                    {style.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Pillar Guides Hub */}
          <section className="pt-8 border-t border-paper-line space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-ink flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-cinema-accent" />
              <span>
                {t(
                  'Panduan Mendalam Prompt Video AI & Konsistensi Karakter',
                  'In-Depth AI Video Prompt & Character Consistency Guides'
                )}
              </span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SEO_TOPIC_GUIDES.filter(g => categories.some(c => c.id === g.recommendedCategoryId)).map((g) => (
                <NavLink
                  key={g.slug}
                  to={g.path}
                  className="p-5 rounded-2xl bg-white border border-paper-line hover:border-cinema-accent/60 transition-colors flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-cinema-accent flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5" />
                      {language === 'en' ? g.clusterBadgeEn : g.clusterBadgeId}
                    </span>
                    <h3 className="font-display font-bold text-base text-ink group-hover:text-cinema-accent transition-colors">
                      {language === 'en' ? g.titleEn : g.titleId}
                    </h3>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {language === 'en' ? g.metaDescriptionEn : g.metaDescriptionId}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-ink inline-flex items-center gap-1">
                    {t('Baca Panduan & Salin Contoh Prompt', 'Read Guide & Copy Sample Prompts')}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </NavLink>
              ))}
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-paper-line px-4 sm:px-6 py-8 bg-[#EFECE4] text-xs text-ink-secondary">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FixpromLogo className="w-6 h-6" />
            <span className="font-semibold text-ink">© 2026 Fixprom Editorial Studio</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <NavLink to="/" state={{ allowLanding: true }} className="hover:text-ink">
              {t('Beranda', 'Home')}
            </NavLink>
            <NavLink to="/panduan/prompt-video-ai" className="hover:text-ink">
              {t('Panduan Prompt Veo 3.1 & Kling 3.0', 'Veo 3.1 & Kling 3.0 Guide')}
            </NavLink>
            <NavLink to="/panduan/konsistensi-karakter-ai" className="hover:text-ink">
              {t('Kunci Konsistensi Wajah', 'Character Face Lock')}
            </NavLink>
            <NavLink to="/pricing" className="hover:text-ink">
              {t('Harga', 'Pricing')}
            </NavLink>
          </div>
        </div>
      </footer>
    </div>
  );
};
