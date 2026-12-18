import { CreditExample } from '@/components/landing/CreditExample';
import { categoryCount } from '@/lib/creator-flow';
import { CreatorDemo } from '@/components/landing/CreatorDemo';
import { clearChoice, rememberChoice } from '@/lib/creator-flow';
import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, Navigate, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  UserCircle2,
  LogIn,
  Menu,
  X,
  Lock,
  Grid3X3,
  BookOpen,
  ChevronDown,
  Flame,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FixpromLogo } from '@/components/ui/fixprom-logo';
import { LandingHeroDemo } from '@/components/landing/LandingHeroDemo';
import { LandingToolDirectory } from '@/components/landing/LandingToolDirectory';
import { useAuthStore, hasPersistedAuthSessionHint } from '@/stores/auth-store';
import {
  useAdminStore,
  getWebDeletedCategoryIds,
  sortCategoriesWithHighlights,
} from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { useAiImageToolsVisibility } from '@/hooks/useAiImageToolsVisibility';
import { getActivePublicAiImageTools, getPublicToolsForCategory, type PublicAiImageTool } from '@/lib/ai-image-tools-public';
import { CONTENT_CATEGORIES, getLocalizedCategories } from '@/context-engine';
import { shouldRedirectAuthenticatedLanding } from '@/lib/studio-ux-guards';
import {
  LANDING_FAQ_ITEMS,
  LONGTAIL_SEO_GUIDES,
  PILLAR_SEO_GUIDES,
} from '@/data/seo-topic-clusters.mjs';

interface LandingPageProps {
  scrollToSection?: string;
}

type CategoryTabId =
  | 'featured'
  | 'Storytelling & Entertainment'
  | 'Visual & AI Creativity'
  | 'Social & Short-form Formats'
  | 'knowledge'
  | 'all';

export const LandingPage: React.FC<LandingPageProps> = ({ scrollToSection }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, initialized } = useAuthStore();
  const allowLandingExplicitly =
    location.search.includes('home=1') ||
    Boolean(scrollToSection) ||
    Boolean((location.state as { allowLanding?: boolean } | null)?.allowLanding);

  const shouldAutoRedirectToStudio = shouldRedirectAuthenticatedLanding({
    isAuthenticated: Boolean(user),
    initialized,
    search: location.search,
    scrollToSection,
    allowLandingState: Boolean((location.state as { allowLanding?: boolean } | null)?.allowLanding),
  });

  const isBootingExistingSessionToStudio =
    !initialized && !allowLandingExplicitly && hasPersistedAuthSessionHint();
  const { syncAllRemoteSettings } = useAdminStore();
  const {
    proPriceMonthly = 69000,
    proPriceYearly = 599000,
    studioPriceMonthly = 149000,
    studioPriceYearly = 1290000,
    trialDurationHours = 24,
    categoryVisibility = {},
    categoryHighlights = {},
    categoryOrder = [],
    categoryDeleteRules,
    deletedCategoryIds: legacyDeletedIds = [],
  } = useAdminStore((s) => s.settings);
  const deletedCategoryIds = getWebDeletedCategoryIds(categoryDeleteRules, legacyDeletedIds);
  const activeCategoryCount = categoryCount(CONTENT_CATEGORIES, deletedCategoryIds);

  const proMonthlyEquivalent = Math.round(proPriceYearly / 12);
  const yearlySavings = proPriceMonthly * 12 - proPriceYearly;
  const discountPct = Math.max(0, ...[[proPriceMonthly,proPriceYearly],[studioPriceMonthly,studioPriceYearly]].map(([month,year]) => month > 0 ? Math.round(100 * (1 - year / (12 * month))) : 0));
  const studioMonthlyEquivalent = Math.round(studioPriceYearly / 12);
  const studioYearlySavings = studioPriceMonthly * 12 - studioPriceYearly;

  const { language, setLanguage, t } = useLanguageStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [directoryCategoryId, setDirectoryCategoryId] = useState<string | null>(null);
  const [categoryTab, setCategoryTab] = useState<CategoryTabId>('featured');

  const {
    hiddenToolIds: hiddenAiImageToolIds,
    status: aiImageVisibilityStatus,
    visibleToolCount,
    retry: retryAiImageVisibility,
  } = useAiImageToolsVisibility();
  const displayAiToolCount = visibleToolCount === null ? '…' : String(visibleToolCount);
  const visibilityReady = aiImageVisibilityStatus === 'ready';
  const activePublicTools = useMemo(
    () => getActivePublicAiImageTools(language, visibilityReady ? hiddenAiImageToolIds : null),
    [language, visibilityReady, hiddenAiImageToolIds]
  );

  const availableCategories = useMemo(() => {
    const rawVisible = CONTENT_CATEGORIES.filter((c) => !deletedCategoryIds.includes(c.id));
    const localized = getLocalizedCategories(language).filter((c) => !deletedCategoryIds.includes(c.id));
    const rawGroupById = new Map(rawVisible.map((c) => [c.id, c.group || 'General']));
    return localized.map((cat) => ({
      ...cat,
      canonicalGroup: rawGroupById.get(cat.id) || cat.group || 'General',
    }));
  }, [language, deletedCategoryIds]);

  const orderedAvailableCategories = useMemo(
    () => sortCategoriesWithHighlights(availableCategories, categoryHighlights, categoryOrder),
    [availableCategories, categoryHighlights, categoryOrder]
  );

  const filteredCategories = useMemo(() => {
    if (categoryTab === 'featured') return orderedAvailableCategories.slice(0, 8);
    if (categoryTab === 'all') return orderedAvailableCategories;
    if (categoryTab === 'knowledge') {
      return orderedAvailableCategories.filter(
        (c) =>
          c.canonicalGroup === 'Education, Facts & Mystery' ||
          c.canonicalGroup === 'How-To & Viral Knowledge'
      );
    }
    return orderedAvailableCategories.filter((c) => c.canonicalGroup === categoryTab);
  }, [orderedAvailableCategories, categoryTab]);

  const categoryTabCounts = useMemo(() => ({
    featured: Math.min(8, orderedAvailableCategories.length),
    storytelling: orderedAvailableCategories.filter((category) => category.canonicalGroup === 'Storytelling & Entertainment').length,
    visual: orderedAvailableCategories.filter((category) => category.canonicalGroup === 'Visual & AI Creativity').length,
    social: orderedAvailableCategories.filter((category) => category.canonicalGroup === 'Social & Short-form Formats').length,
    knowledge: orderedAvailableCategories.filter((category) =>
      category.canonicalGroup === 'Education, Facts & Mystery' ||
      category.canonicalGroup === 'How-To & Viral Knowledge'
    ).length,
  }), [orderedAvailableCategories]);

  const handleOpenPublicTool = (tool: PublicAiImageTool) => {
    if (!user) rememberChoice({toolsQuery: tool.toolsQuery});
    navigate(user ? `/tools${tool.toolsQuery}` : '/signup');
  };

  const showDirectoryCategory = (categoryId: string) => {
    setDirectoryCategoryId(categoryId);
    window.setTimeout(() => scrollTo('galeri-visual'), 50);
  };

  useEffect(() => {
    void syncAllRemoteSettings();
  }, [syncAllRemoteSettings]);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const target = document.getElementById(id);
    if (target instanceof HTMLDetailsElement) target.open = true;
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (scrollToSection) {
      const timer = setTimeout(() => {
        scrollTo(scrollToSection);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [scrollToSection]);

  if (shouldAutoRedirectToStudio) {
    return (
      <>
        <div className="min-h-screen bg-paper flex items-center justify-center">
          <div className="text-center space-y-3">
            <FixpromLogo className="w-10 h-10 mx-auto" />
            <div className="w-6 h-6 border-2 border-cinema-accent/25 border-t-cinema-accent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-ink-secondary">Memuat ruang kerja studio...</p>
          </div>
        </div>
        <Navigate to="/studio" replace />
      </>
    );
  }

  if (isBootingExistingSessionToStudio) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="text-center space-y-3">
          <FixpromLogo className="w-10 h-10 mx-auto" />
          <div className="w-6 h-6 border-2 border-cinema-accent/25 border-t-cinema-accent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-ink-secondary">Memuat ruang kerja studio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-editorial bg-paper text-ink selection:bg-cinema-accent/15 selection:text-ink overflow-x-clip [&_section]:scroll-mt-20 [&_details]:scroll-mt-20">
      {/* Editorial Top Bar */}
      <header className="sticky top-0 z-50 bg-paper/92 backdrop-blur-md border-b border-paper-line px-4 sm:px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <NavLink to="/?home=1" className="flex items-center gap-2.5 group min-w-0">
            <FixpromLogo className="w-8 h-8 sm:w-9 sm:h-9 transition-transform duration-150 ease-out group-hover:scale-[1.03]" />
            <div className="min-w-0">
              <span className="font-display text-base font-bold tracking-tight text-ink block leading-none">
                Fixprom
              </span>
              <span className="hidden sm:block text-xs text-ink-secondary leading-tight mt-0.5 truncate">
                {t('Studio Storyboard & Prompt Video AI', 'AI Storyboard & Video Prompt Studio')}
              </span>
            </div>
          </NavLink>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-ink-secondary">
            <button
              type="button"
              onClick={() => scrollTo('galeri-visual')}
              className="text-ink hover:text-cinema-accent font-semibold transition-colors duration-150 cursor-pointer"
            >
              {t(`Galeri alat`, `${displayAiToolCount} Visual Tools`)}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('demo')}
              className="hover:text-ink transition-colors duration-150 cursor-pointer"
            >
              {t('Demo', 'Demo')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('fitur')}
              className="hover:text-ink transition-colors duration-150 cursor-pointer"
            >
              {t('Cara Kerja', 'How it works')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('kategori')}
              className="hover:text-ink transition-colors duration-150 cursor-pointer tabular-nums"
            >
              {t(`${activeCategoryCount} Kategori`, `${activeCategoryCount} Categories`)}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('harga')}
              className="hover:text-ink transition-colors duration-150 cursor-pointer"
            >
              {t('Harga', 'Pricing')}
            </button>
            <NavLink
              to="/help"
              className="hover:text-ink transition-colors duration-150 cursor-pointer"
            >
              {t('Bantuan', 'Support')}
            </NavLink>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Language Switcher */}
            <div className="flex items-center p-0.5 rounded-lg bg-paper-subtle border border-paper-line text-xs">
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors duration-150 cursor-pointer ${language === 'id'
                  ? 'bg-white text-ink shadow-2xs'
                  : 'text-ink-secondary hover:text-ink'
                  }`}
                title="Bahasa Indonesia"
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors duration-150 cursor-pointer ${language === 'en'
                  ? 'bg-white text-ink shadow-2xs'
                  : 'text-ink-secondary hover:text-ink'
                  }`}
                title="English"
              >
                EN
              </button>
            </div>

            {user ? (
              <>
                <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-paper-line text-xs text-ink-secondary">
                  <UserCircle2 className="w-3.5 h-3.5 text-cinema-accent" />
                  <span className="max-w-30 truncate">{user.email}</span>
                </div>
                <Button
                  variant="ink"
                  size="sm"
                  onClick={() => navigate('/studio')}
                  icon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  {t('Buka Studio', 'Open Studio')}
                </Button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink px-2.5 py-2 transition-colors duration-150"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  {t('Masuk', 'Sign In')}
                </NavLink>
                <Button
                  variant="ink"
                  size="sm"
                  onClick={() => {clearChoice(); navigate('/signup')}}
                  icon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  {t('Daftar Gratis', 'Get Started')}
                </Button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg bg-white border border-paper-line text-ink hover:bg-paper-subtle transition-colors duration-150 cursor-pointer"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden mt-3 pt-3 border-t border-paper-line space-y-1 animate-fade-in">
            <button
              type="button"
              onClick={() => scrollTo('galeri-visual')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-ink hover:bg-paper-subtle transition-colors"
            >
              {t(`Galeri alat Visual`, `${displayAiToolCount} Visual Tools Gallery`)}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('demo')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
            >
              {t('Demo', 'Demoification')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('fitur')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
            >
              {t('Cara Kerja', 'Studio How it works')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('kategori')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
            >
              {t(`${activeCategoryCount} Kategori Konten`, `${activeCategoryCount} Content Categories`)}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('harga')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
            >
              {t('Harga & Paket', 'Plans & Pricing')}
            </button>
            <NavLink
              to="/help"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-left px-3 py-2 rounded-lg text-xs text-ink-secondary hover:bg-paper-subtle hover:text-ink transition-colors"
            >
              {t('Pusat Bantuan & Kontak', 'Help & Support')}
            </NavLink>
            {!user && (
              <NavLink
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-xs font-semibold text-cinema-accent hover:bg-paper-subtle transition-colors"
              >
                {t('Masuk ke Akun Studio', 'Sign In to Studio')}
              </NavLink>
            )}
          </div>
        )}
      </header>

      <section id="demo" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 lg:py-16 grid lg:grid-cols-[.92fr_1.08fr] items-center gap-8 lg:gap-12">
        <div>
          <p className="text-xs text-cinema-accent font-bold tracking-widest uppercase mb-4 flex gap-3 items-center"><span className="w-8 h-px bg-current"/>{t('Studio kreator AI','AI creator studio')}</p>
          <h1 className="font-display text-[clamp(2.15rem,4.3vw,3.9rem)] leading-[1.03] tracking-[-0.045em] font-bold text-balance">
            {t('Dari satu ide jadi storyboard dan ', 'Turn one idea into a storyboard and ')}<span className="text-[#aa4b0b]">{t('prompt video AI.', 'AI video prompts.')}</span>
          </h1>
          <p className="mt-5 text-base leading-relaxed text-ink-secondary max-w-lg">{t('Susun adegan, buat gambar karakter, lalu salin instruksi untuk membuat video di Veo, Kling, atau Sora. Cocok untuk TikTok, Reels, dan Shorts, bahkan kalau kamu baru mulai.', 'Plan scenes, create character images and copy prompts for Veo, Kling or Sora. Make your first TikTok, Reel or Short with step-by-step guidance.')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="ink" onClick={()=>{clearChoice();navigate(user?'/studio':'/signup')}}>{user?t('Buka Studio','Open Studio'):t('Coba Gratis · 25 Kredit','Try Free · 25 Credits')} <ArrowRight className="inline ml-1" size={16}/></Button>
            <Button variant="editorial-secondary" onClick={()=>scrollTo('harga')}>{t('Lihat Paket','See plans')}</Button>
          </div>
          <p className="mt-3 text-xs text-ink-secondary">{t(`Uji coba ${trialDurationHours} jam untuk akun yang memenuhi syarat. Tanpa kartu kredit.`,`${trialDurationHours}-hour trial for eligible accounts. No credit card required.`)}</p>
        </div>
        <CreatorDemo/>
      </section>
      <section id="fitur" className="border-y border-paper-line bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-9 grid sm:grid-cols-3 gap-6">
          {[
            [t('Temukan ide','Find an idea'),t('Pilih kategori seperti ulasan produk atau cerita pendek. Tentukan topik dan siapa yang akan menonton.', 'Choose a category like product reviews or short stories, then define the topic and audience.')],
            [t('Susun adegan','Plan your scenes'),t('Gunakan foto referensi untuk membantu menjaga tampilan karakter atau produk dalam storyboard hingga 9 panel.', 'Use reference photos to guide character or product consistency across up to nine panels.')],
            [t('Buat video','Make a video'),t('Salin prompt ke layanan video AI pilihanmu. Untuk membuat video lewat konektor, gunakan kunci API sendiri. Biaya penyedia bisa berlaku.', 'Copy prompts to your video service or connect your own API key. Provider fees may apply.')],
          ].map(([title,copy],i)=><div key={title}><h2 className="font-display font-bold text-xl"><span className="text-cinema-accent text-sm font-mono mr-3">0{i+1}</span>{title}</h2><p className="mt-2 text-sm leading-relaxed text-ink-secondary">{copy}</p></div>)}
        </div>
      </section>
      <section id="contoh" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid lg:grid-cols-2 gap-8 items-center">
        <div>
          <h2 className="font-display text-3xl font-bold tracking-tight mb-3">{t('Mau bikin iklan produk?', 'Making a product ad?')}</h2>
          <p className="text-ink-secondary leading-relaxed mb-5">{t('Lihat bagaimana satu botol parfum tampil dalam sembilan komposisi. Pilih kategori untuk menemukan alat gambar yang sesuai dengan idemu.', 'See one perfume bottle in nine compositions. Pick a category to find image tools for your project.')}</p>
          <img loading="lazy" className="rounded-xl w-full aspect-video object-cover" src="/previews/ai-image-tools/tools/9-panel-product-campaign-generator.jpg" alt={t('Sembilan foto produk parfum','Nine perfume product photos')}/>
        </div>
        <div className="min-w-0">
            <LandingHeroDemo
              categories={orderedAvailableCategories}
              tools={activePublicTools}
              visibilityStatus={aiImageVisibilityStatus}
              lang={language}
              onOpenTool={handleOpenPublicTool}
              onShowAll={showDirectoryCategory}
              onRetryVisibility={retryAiImageVisibility}
            />
        </div>
      </section>
      {/* 24 Categories Showcase — Compacted via Interactive Group Tabs */}
      <section id="kategori" className="px-4 sm:px-6 py-14 sm:py-20 bg-[#EFECE4] border-y border-paper-line">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight tabular-nums">
                {t(
                  `${activeCategoryCount} kategori untuk ide kontenmu`,
                  `${activeCategoryCount} High-Retention Short-Form Categories`
                )}
              </h2>
              <p className="text-sm text-ink-secondary">
                {t(
                  'Jelajahi format berdasarkan kelompok produksi atau buka langsung di Studio.',
                  'Browse validated narrative formats by production group or launch directly in Studio.'
                )}
              </p>
            </div>
            <Button
              variant="editorial-secondary"
              size="sm"
              onClick={() => { clearChoice(); navigate(user ? '/studio' : '/signup'); }}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
              className="self-start sm:self-auto"
            >
              {t('Buka Semua di Studio', 'Open All in Studio')}
            </Button>
          </div>

          {/* Interactive Category Group Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'featured' as const, labelId: `Unggulan (${categoryTabCounts.featured})`, labelEn: `Featured (${categoryTabCounts.featured})` },
              {
                id: 'Storytelling & Entertainment' as const,
                labelId: `Cerita & Hiburan (${categoryTabCounts.storytelling})`,
                labelEn: `Storytelling (${categoryTabCounts.storytelling})`,
              },
              {
                id: 'Visual & AI Creativity' as const,
                labelId: `Kreativitas Visual & AI (${categoryTabCounts.visual})`,
                labelEn: `Visual & AI (${categoryTabCounts.visual})`,
              },
              {
                id: 'Social & Short-form Formats' as const,
                labelId: `Sosial & Komersial (${categoryTabCounts.social})`,
                labelEn: `Social & Commercial (${categoryTabCounts.social})`,
              },
              {
                id: 'knowledge' as const,
                labelId: `Edukasi, Sains & How-To (${categoryTabCounts.knowledge})`,
                labelEn: `Education & How-To (${categoryTabCounts.knowledge})`,
              },
              {
                id: 'all' as const,
                labelId: `Semua (${activeCategoryCount})`,
                labelEn: `All (${activeCategoryCount})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors duration-150 active:scale-[0.98] cursor-pointer tabular-nums ${categoryTab === tab.id
                  ? 'bg-ink text-paper border-ink font-semibold'
                  : 'bg-white text-ink-secondary border-paper-line hover:border-[#B8B0A0] hover:text-ink'
                  }`}
              >
                {language === 'en' ? tab.labelEn : tab.labelId}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredCategories.map((cat) => {
              const isMaintenance = Boolean(categoryVisibility[cat.id]?.landing);
              const highlightRule = categoryHighlights[cat.id];
              const isHighlighted = !isMaintenance && Boolean(highlightRule?.enabled);
              const mappedTools = getPublicToolsForCategory(activePublicTools, cat.id);
              return (
                <div
                  key={cat.id}
                  data-category-id={cat.id}
                  onClick={() => {
                    if (isMaintenance) return;
                    if (!user) { rememberChoice({categoryId: cat.id}); navigate('/signup'); return; }
                    navigate('/studio', { state: { categoryId: cat.id } });
                  }}
                  className={`p-3.5 rounded-xl border transition-colors duration-150 flex flex-col justify-between overflow-hidden ${isMaintenance
                    ? 'bg-paper-subtle border-[#D5CEC0] opacity-70 cursor-not-allowed'
                    : isHighlighted
                    ? 'bg-[#fffaf0] border-amber-400 ring-1 ring-amber-400/35 hover:border-amber-500 cursor-pointer group'
                    : 'bg-white border-paper-line hover:border-cinema-accent cursor-pointer group'
                    }`}
                >
                  <div>
                    {cat.thumbnailUrl && (
                      <div className="relative aspect-video rounded-lg overflow-hidden mb-3 bg-paper-subtle border border-[#E5DFD3]">
                        <img
                          src={cat.thumbnailUrl}
                          alt={cat.name}
                          loading="lazy"
                          className={`w-full h-full object-cover transition-transform duration-300 ease-out ${isMaintenance ? 'grayscale opacity-60' : 'group-hover:scale-[1.03]'
                            }`}
                        />
                        {isHighlighted && (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-gradient-to-r from-amber-500 to-rose-600 text-white shadow-xs">
                            <Flame className="w-3 h-3 fill-current" />
                            <span>{highlightRule.badgeText}</span>
                          </span>
                        )}
                        {isMaintenance && (
                          <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-ink/90 text-white">
                            <Lock className="w-3 h-3" />
                            <span>{t('Pemeliharaan', 'Maintenance')}</span>
                          </span>
                        )}
                      </div>
                    )}

                    <div className="space-y-1">
                      <h3 className="font-display text-sm font-bold text-ink group-hover:text-cinema-accent transition-colors line-clamp-1">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                        {isMaintenance
                          ? t(
                            'Sedang dalam pemeliharaan terjadwal untuk peningkatan kualitas.',
                            'Temporarily locked for scheduled quality maintenance.'
                          )
                          : cat.description}
                      </p>
                      <div className="flex items-center gap-2 pt-1.5">
                        {mappedTools.length > 0 ? (
                          <>
                            <span className="flex -space-x-1.5" aria-hidden="true">
                              {mappedTools.slice(0, 3).map((tool) => (
                                <img
                                  key={tool.id}
                                  src={tool.previewUrl}
                                  alt=""
                                  width={28}
                                  height={28}
                                  loading="lazy"
                                  onError={(event) => {
                                    if (event.currentTarget.dataset.fallbackApplied === 'true') return;
                                    event.currentTarget.dataset.fallbackApplied = 'true';
                                    event.currentTarget.src = tool.fallbackUrl;
                                  }}
                                  className="h-7 w-7 rounded-md border-2 border-white bg-paper-subtle object-cover"
                                />
                              ))}
                            </span>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                showDirectoryCategory(cat.id);
                              }}
                              aria-label={t(`Lihat ${mappedTools.length} AI Image Tools untuk ${cat.name}`, `View ${mappedTools.length} AI Image Tools for ${cat.name}`)}
                              className="min-h-8 cursor-pointer rounded-md text-left text-[11px] font-semibold text-ink-secondary underline decoration-paper-line underline-offset-2 transition-colors hover:text-cinema-accent hover:decoration-cinema-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50"
                            >
                              {mappedTools.length} {t('AI Image Tools terkait', 'related AI Image Tools')}
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-ink-muted">
                            {aiImageVisibilityStatus === 'loading'
                              ? t('Memuat tool terkait...', 'Loading related tools...')
                              : aiImageVisibilityStatus === 'error'
                                ? t('Status tool belum tersedia', 'Tool status unavailable')
                                : t('Belum ada tool aktif untuk kategori ini', 'No active tools for this category yet')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 mt-3 border-t border-[#E5DFD3] flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-ink-secondary">{cat.suggestedDuration?.[0] || '15–60s'}</span>
                    {isMaintenance ? (
                      <span className="text-[#9A3412] font-sans font-medium">
                        {t('Terkunci', 'Locked')}
                      </span>
                    ) : (
                      <span className="text-cinema-accent font-sans font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform duration-150">
                        <span>{t('Susun Ide', 'Build')}</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <details id="galeri-visual" className="border-b border-paper-line">
        <summary className="cursor-pointer max-w-6xl mx-auto p-6 font-display font-bold text-xl">{t(`Jelajahi ${displayAiToolCount} alat gambar AI`, `Explore ${displayAiToolCount} AI image tools`)}</summary>
      <LandingToolDirectory
        id="daftar-alat"
        categories={orderedAvailableCategories}
        tools={activePublicTools}
        visibilityStatus={aiImageVisibilityStatus}
        lang={language}
        activeCategoryId={directoryCategoryId}
        onSelectCategory={setDirectoryCategoryId}
        onOpenTool={handleOpenPublicTool}
        onRetryVisibility={retryAiImageVisibility}
      />
      </details>
      {/* Editorial Pricing Section */}
      <section id="harga" className="px-4 sm:px-6 py-14 sm:py-20 max-w-6xl mx-auto space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {t('Pilih paket sesuai kebutuhanmu', 'Transparent Production Plans')}
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {t(
                `Akun yang memenuhi syarat mendapat 25 kredit selama ${trialDurationHours} jam. Jumlah kredit yang dipakai bergantung pada alat dan hasil yang kamu pilih. Biaya layanan video pihak ketiga terpisah.`,
                `Eligible accounts get 25 credits for ${trialDurationHours} hours. Credit usage varies by tool. External video fees are separate.`
              )}
            </p>
          </div>

          {/* Monthly / Yearly Segmented Control */}
          <div className="inline-flex p-1 rounded-lg bg-paper-subtle border border-paper-line self-start">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors duration-150 cursor-pointer ${billingCycle === 'monthly'
                ? 'bg-white text-ink'
                : 'text-ink-secondary hover:text-ink'
                }`}
            >
              {t('Bulanan', 'Monthly')}
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors duration-150 flex items-center gap-1.5 cursor-pointer tabular-nums ${billingCycle === 'yearly'
                ? 'bg-white text-ink'
                : 'text-ink-secondary hover:text-ink'
                }`}
            >
              <span>{t('Tahunan', 'Yearly')}</span>
              <span className="bg-[#1F6F4A] text-white text-xs font-semibold px-1.5 py-0.5 rounded">
                {t(`Hemat hingga ${discountPct}%`, `Save up to ${discountPct}%`)}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Plan 1: Free Trial */}
          <div className="p-6 rounded-xl bg-white border border-paper-line flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-ink-secondary uppercase tracking-wider">
                    {t('Eksplorasi Awal', 'Free Trial')}
                  </span>
                  <span className="text-xs font-mono text-ink-secondary tabular-nums">
                    {trialDurationHours} {t('Jam', 'Hours')}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
                  <span className="font-display text-3xl font-bold text-ink">Rp 0</span>
                  <span className="text-xs text-ink-secondary">
                    / {trialDurationHours} {t('jam', 'hours')}
                  </span>
                </div>
                <p className="text-xs text-ink-secondary mt-2 leading-relaxed">
                  {t(
                    'Untuk menguji kualitas ide cerita dan penyusunan storyboard multi-adegan secara langsung.',
                    'For testing script concepts and multi-scene storyboard compilation firsthand.'
                  )}
                </p>
              </div>

              <ul className="space-y-2.5 text-xs text-ink-secondary pt-4 border-t border-[#E5DFD3]">
                {[
                  t(`25 kredit selama ${trialDurationHours} jam sejak uji coba aktif untuk akun yang memenuhi syarat`, `25 credits for ${trialDurationHours} hours from trial activation for eligible accounts`),
                  t('Semua Kategori Konten & AI Image Tools Terbuka Penuh', 'All Content Categories & AI Image Tools Unlocked'),
                  t('Generator hook 1–3 detik & beat naskah', '1–3s Hook & narrative beat generator'),
                  t('Akses Content Idea Studio & Generator JSON Terpadu', 'Access to Unified Content Idea & JSON Studio'),
                  t('Ekspor storyboard Markdown & JSON', 'Markdown & JSON storyboard export'),
                ].map((feat, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1F6F4A] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              variant="editorial-secondary"
              size="md"
              onClick={() => { clearChoice(); navigate(user ? '/studio' : '/signup'); }}
              className="w-full"
            >
              {t('Mulai Trial Gratis', 'Start Free Trial')}
            </Button>
          </div>

          {/* Plan 2: Creator Pro */}
          <div className="p-6 rounded-xl bg-white border-2 border-ink flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-cinema-accent uppercase tracking-wider">
                    Creator Pro
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-ink text-paper text-xs font-medium">
                    {t('Paling Populer', 'Most Popular')}
                  </span>
                </div>

                {billingCycle === 'monthly' ? (
                  <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
                    <span className="font-display text-3xl font-bold text-ink">
                      Rp {proPriceMonthly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-ink-secondary">/ {t('bulan', 'month')}</span>
                  </div>
                ) : (
                  <div className="mt-3 tabular-nums">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-bold text-ink">
                        Rp {proPriceYearly.toLocaleString('id-ID')}
                      </span>
                      <span className="text-xs text-ink-secondary">/ {t('tahun', 'year')}</span>
                    </div>
                    <p className="text-xs text-[#1F6F4A] mt-1 font-medium">
                      {t(
                        `Setara ~Rp ${proMonthlyEquivalent.toLocaleString('id-ID')}/bulan`,
                        `~Rp ${proMonthlyEquivalent.toLocaleString('id-ID')}/month equivalent`
                      )}
                    </p>
                  </div>
                )}

                <p className="text-xs text-ink-secondary mt-2 leading-relaxed">
                  {t(
                    'Untuk kreator aktif yang memproduksi konten harian di TikTok, Reels, dan YouTube Shorts.',
                    'For daily creators publishing across TikTok, Reels, and YouTube Shorts.'
                  )}
                </p>
              </div>

              <ul className="space-y-2.5 text-xs text-ink pt-4 border-t border-[#E5DFD3]">
                {[
                  t('350 Kredit AI / bulan (~23 paket Storyboard + Gambar Visual otomatis atau foto studio)', '350 AI Credits / month (~23 full Storyboard + Image bundles or studio photos)'),
                  t(`Semua ${activeCategoryCount} Kategori Konten Terbuka Penuh`, `All ${activeCategoryCount} Content Categories Unlocked`),
                  t(`AI Image Tools (${displayAiToolCount} Tools Aktif dalam 6 Kategori, termasuk Outfit 3QV, Packshot Studio & Character Turnaround)`, `AI Image Tools (${displayAiToolCount} Active Tools across 6 Categories, incl. Outfit 3QV, Packshot Studio & Character Turnaround)`),
                  t('1 Brand Style Profile tersimpan di Packshot Studio', '1 Saved Brand Style Profile in Packshot Studio'),
                  t('Hubungkan studio lewat MCP ke ChatGPT, Claude & Gemini + API Key', 'Official MCP for ChatGPT, Claude & Gemini + API Key'),
                  t('Hubungkan layanan video dengan kunci API sendiri', 'BYOK 11 Video AI Connectors & anytime Credit Top-Ups'),
                ].map((feat, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-cinema-accent shrink-0 mt-0.5" />
                    <span className="font-medium">{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              variant="ink"
              size="md"
              onClick={() => navigate(`/pricing?plan=pro&billing=${billingCycle}`)}
              icon={<ArrowRight className="w-4 h-4" />}
              className="w-full"
            >
              {t('Pilih Creator Pro', 'Choose Creator Pro')}
            </Button>
          </div>

          {/* Plan 3: Studio Business */}
          <div className="p-6 rounded-xl bg-white border border-paper-line flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#1F6F4A] uppercase tracking-wider">
                    Studio Business
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#EBF5F0] text-[#1F6F4A] border border-[#C6E4D4] text-xs font-mono font-semibold tabular-nums">
                    1.000 {t('Kredit', 'Credits')}
                  </span>
                </div>

                {billingCycle === 'monthly' ? (
                  <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
                    <span className="font-display text-3xl font-bold text-ink">
                      Rp {studioPriceMonthly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-ink-secondary">/ {t('bulan', 'month')}</span>
                  </div>
                ) : (
                  <div className="mt-3 tabular-nums">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-bold text-ink">
                        Rp {studioPriceYearly.toLocaleString('id-ID')}
                      </span>
                      <span className="text-xs text-ink-secondary">/ {t('tahun', 'year')}</span>
                    </div>
                    <p className="text-xs text-[#1F6F4A] mt-1 font-medium">
                      {studioYearlySavings > 0
                        ? t(
                          `~Rp ${studioMonthlyEquivalent.toLocaleString('id-ID')}/bln (Hemat Rp ${studioYearlySavings.toLocaleString('id-ID')})`,
                          `~Rp ${studioMonthlyEquivalent.toLocaleString('id-ID')}/mo (Save Rp ${studioYearlySavings.toLocaleString('id-ID')})`
                        )
                        : `~Rp ${studioMonthlyEquivalent.toLocaleString('id-ID')}/bln`}
                    </p>
                  </div>
                )}

                <p className="text-xs text-ink-secondary mt-2 leading-relaxed">
                  {t(
                    'Untuk brand UMKM, katalog toko online multi-produk, dan tim agensi kreatif.',
                    'For e-commerce brands, multi-product catalogs, and creative agencies.'
                  )}
                </p>
              </div>

              <ul className="space-y-2.5 text-xs text-ink-secondary pt-4 border-t border-[#E5DFD3]">
                {[
                  t('1.000 Kredit AI / bulan (~66 paket Storyboard + Gambar Visual otomatis atau foto studio)', '1,000 AI Credits / month (~66 full Storyboard + Image bundles or studio photos)'),
                  t('Seluruh fitur Creator Pro + hemat ~25% biaya per kredit', 'Everything in Creator Pro + ~25% lower cost per credit'),
                  t('Multi-Brand Style Profile tanpa batas untuk katalog & klien', 'Unlimited Multi-Brand Style Profiles for client catalogs'),
                  t('Akses penuh API Key, MCP Server & REST API eksternal', 'Full API Key, MCP Server & external REST API'),
                  t('Jalur Dukungan Prioritas Studio Business', 'Dedicated Studio Business Priority Support'),
                ].map((feat, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#1F6F4A] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              variant="editorial-secondary"
              size="md"
              onClick={() => navigate(`/pricing?plan=studio&billing=${billingCycle}`)}
              icon={<ArrowRight className="w-4 h-4" />}
              className="w-full"
            >
              {t('Pilih Studio Business', 'Choose Studio Business')}
            </Button>
          </div>
        </div>
        <CreditExample/>
      </section>
      <details className="border-y border-paper-line"><summary className="max-w-6xl mx-auto p-6 font-semibold cursor-pointer">{t('Panduan dan contoh prompt video', 'Guides and video prompt examples')}</summary>
      <section
        id="panduan"
        className="px-4 sm:px-6 py-14 sm:py-16 bg-paper border-t border-paper-line"
      >
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cinema-accent">
                <BookOpen className="w-3.5 h-3.5" />
                {t(
                  'Panduan Prompt Video AI & Format Kreator Viral',
                  'AI Video Prompt & Viral Creator Format Guides'
                )}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                {t(
                  'Rumus Konsistensi Karakter & Prompt Siap Salin untuk Veo 3.1, Kling 3.0 & Sora 2',
                  'Character Consistency Formulas & Copyable Prompts for Veo 3.1, Kling 3.0 & Sora 2'
                )}
              </h2>
            </div>

            <NavLink
              to="/katalog-kategori"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-ink bg-white hover:bg-paper-subtle border border-paper-line px-4 py-2.5 rounded-xl shrink-0 transition-colors"
            >
              <Grid3X3 className="w-3.5 h-3.5 text-cinema-accent" />
              {t(`Jelajahi Katalog ${activeCategoryCount} Kategori & 27 Gaya`, `Browse All ${activeCategoryCount} Categories & 27 Styles`)}
              <ArrowRight className="w-3.5 h-3.5" />
            </NavLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {PILLAR_SEO_GUIDES.map((guide) => (
              <NavLink
                key={guide.slug}
                to={guide.path}
                className="p-5 rounded-2xl bg-white border border-paper-line hover:border-cinema-accent/60 transition-colors flex flex-col justify-between gap-4 group shadow-2xs"
              >
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-cinema-accent block">
                    {language === 'en' ? guide.clusterBadgeEn : guide.clusterBadgeId}
                  </span>
                  <h3 className="font-display font-bold text-sm sm:text-[15px] text-ink group-hover:text-cinema-accent transition-colors leading-snug">
                    {language === 'en' ? guide.titleEn : guide.titleId}
                  </h3>
                  <p className="text-xs text-ink-secondary leading-relaxed line-clamp-3">
                    {language === 'en' ? guide.metaDescriptionEn : guide.metaDescriptionId}
                  </p>
                </div>
                <span className="text-xs font-bold text-ink inline-flex items-center gap-1 pt-2 border-t border-paper-line">
                  {t('Baca Panduan & Contoh Prompt', 'Read Guide & Sample Prompts')}
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </NavLink>
            ))}
          </div>

          {/* 14 Long-Tail Viral Format & Category Guides Directory (Click-Depth 1 SEO Hub) */}
          <div className="pt-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-display text-sm sm:text-base font-bold text-ink">
                {t(
                  ' Rumus & Contoh Prompt Spesifik Format Konten Viral Populer:',
                  'Copyable Prompt Formulas by Viral Short-Form Category:'
                )}
              </h3>
              <span className="text-xs text-ink-muted">
                {t('14 panduan kategori siap copy-paste', '14 ready-to-copy category guides')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {LONGTAIL_SEO_GUIDES.map((guide) => (
                <NavLink
                  key={guide.slug}
                  to={guide.path}
                  className="px-4 py-3.5 rounded-xl bg-white border border-paper-line hover:border-cinema-accent/60 transition-colors flex items-start justify-between gap-3 group"
                >
                  <div className="space-y-1 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cinema-accent block truncate">
                      {language === 'en' ? guide.clusterBadgeEn : guide.clusterBadgeId}
                    </span>
                    <span className="font-display font-bold text-xs sm:text-[13px] text-ink group-hover:text-cinema-accent transition-colors leading-snug line-clamp-2 block">
                      {language === 'en' ? guide.titleEn : guide.titleId}
                    </span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-cinema-accent shrink-0 mt-1 group-hover:translate-x-0.5 transition-all" />
                </NavLink>
              ))}
            </div>
          </div>
        </div>
      </section>
      </details>
      {/* Visible FAQ Section (100% Synchronized with Schema.org FAQPage JSON-LD) */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="px-4 sm:px-6 py-14 sm:py-16 bg-[#F6F3EC] border-t border-paper-line"
      >
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="space-y-2 text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-cinema-accent">
              {t('Pertanyaan Umum (FAQ)', 'Frequently Asked Questions')}
            </span>
            <h2
              id="faq-heading"
              className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight"
            >
              {t(
                'Seputar Generator Prompt Video AI, Konsistensi Wajah & Format Viral',
                'About AI Video Prompt Generation, Face Consistency & Viral Formats'
              )}
            </h2>
          </div>

          <div className="space-y-3">
            {LANDING_FAQ_ITEMS.map((item, idx) => (
              <details
                key={item.id}
                open={idx === 0}
                className="group rounded-2xl bg-white border border-paper-line px-5 py-4 shadow-2xs"
              >
                <summary className="list-none flex items-center justify-between gap-4 cursor-pointer font-display font-bold text-sm sm:text-base text-ink">
                  <span>{language === 'en' ? item.questionEn : item.questionId}</span>
                  <ChevronDown className="w-4 h-4 text-ink-secondary shrink-0 group-open:rotate-180 transition-transform" />
                </summary>
                <p className="mt-3 pt-3 border-t border-paper-line text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  {language === 'en' ? item.answerEn : item.answerId}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Closing Strip */}
      <section className="px-4 sm:px-6 py-14 sm:py-16 bg-[#EFECE4] border-t border-paper-line">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {t('Buat storyboard pertamamu hari ini.', 'Build Your First Production Storyboard Today.')}
            </h2>
            <p className="text-sm text-ink-secondary">
              {t(
                'Daftar tanpa kartu kredit, unggah foto referensi karakter atau produk, dan salin prompt untuk video pertamamu.',
                'Sign up without a credit card, lock your model or product photo, and compile camera-ready prompts.'
              )}
            </p>
          </div>
          <Button
            variant="ink"
            size="lg"
            onClick={() => { clearChoice(); navigate(user ? '/studio' : '/signup'); }}
            icon={<ArrowRight className="w-4 h-4" />}
            className="shrink-0"
          >
            {user ? t('Buka Studio Produksi', 'Open Studio') : t('Daftar Gratis Sekarang', 'Get Started Free')}
          </Button>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer className="border-t border-paper-line px-4 sm:px-6 py-10 bg-paper text-xs text-ink-secondary">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <FixpromLogo className="w-8 h-8" />
            <div>
              <span className="font-display font-bold text-ink">Fixprom</span>
              <p className="text-xs text-ink-secondary">
                {t('Studio Ide, Visual Produk & Prompt Video AI', 'AI Storyboard, Product Visual & Video Prompt Studio')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium">
            <NavLink to={user ? '/studio' : '/signup'} className="hover:text-ink transition-colors">
              {t('Buka Studio', 'Studio')}
            </NavLink>
            <NavLink to="/katalog-kategori" className="hover:text-ink transition-colors">
              {t(`${activeCategoryCount} Kategori Viral`, `${activeCategoryCount} Categories`)}
            </NavLink>
            <NavLink to="/panduan/prompt-video-ai" className="hover:text-ink transition-colors">
              {t('Panduan Prompt Veo 3.1 & Kling', 'Veo 3.1 & Kling Guide')}
            </NavLink>
            <NavLink to="/panduan/konsistensi-karakter-ai" className="hover:text-ink transition-colors">
              {t('Konsistensi Karakter AI', 'Character Lock')}
            </NavLink>
            <NavLink to="/pricing" className="hover:text-ink transition-colors">
              {t('Harga & Paket', 'Pricing')}
            </NavLink>
            <NavLink to="/help" className="hover:text-ink transition-colors">
              {t('Bantuan & Kontak', 'Support')}
            </NavLink>
            <NavLink to="/privacy" className="hover:text-ink transition-colors">
              {t('Privasi', 'Privacy')}
            </NavLink>
          </div>

          <div className="text-xs text-ink-secondary">
            © 2026 Fixprom. {t('Dirancang untuk kreator & studio visual.', 'Built for creators & visual studios.')}
          </div>
        </div>
      </footer>

    </div>
  );
};
