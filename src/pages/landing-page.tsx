import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Copy,
  Layers,
  Camera,
  Compass,
  Check,
  Eye,
  UserCircle2,
  LogIn,
  Menu,
  X,
  ZoomIn,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useAuthStore } from '@/stores/auth-store';
import { useAdminStore, getWebDeletedCategoryIds } from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { CONTENT_CATEGORIES, getLocalizedCategories } from '@/context-engine';
import {
  LANDING_SHOWCASE_ITEMS,
  type LandingShowcaseItem,
} from '@/lib/category-tool-recommendations';

interface LandingPageProps {
  scrollToSection?: string;
}

export const LandingPage: React.FC<LandingPageProps> = ({ scrollToSection }) => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { fetchPricingConfig, fetchHiddenCategoryIds, fetchDeletedCategoryIds, syncAllRemoteSettings } = useAdminStore();
  const {
    proPriceMonthly = 69000,
    proPriceYearly = 599000,
    studioPriceMonthly = 149000,
    studioPriceYearly = 1290000,
    trialDurationHours = 24,
    categoryVisibility = {},
    categoryDeleteRules,
    deletedCategoryIds: legacyDeletedIds = [],
  } = useAdminStore((s) => s.settings);
  const deletedCategoryIds = getWebDeletedCategoryIds(categoryDeleteRules, legacyDeletedIds);
  const activeCategoryCount = CONTENT_CATEGORIES.length - deletedCategoryIds.length;

  // Dynamic pricing calculations
  const proMonthlyEquivalent = Math.round(proPriceYearly / 12);
  const yearlySavings = (proPriceMonthly * 12) - proPriceYearly;
  const discountPct = Math.max(1, Math.round((yearlySavings / (proPriceMonthly * 12)) * 100));
  const studioMonthlyEquivalent = Math.round(studioPriceYearly / 12);
  const studioYearlySavings = (studioPriceMonthly * 12) - studioPriceYearly;
  const { language, setLanguage, t } = useLanguageStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [showcaseFilter, setShowcaseFilter] = useState<'all' | LandingShowcaseItem['group']>('all');
  const [zoomedShowcase, setZoomedShowcase] = useState<LandingShowcaseItem | null>(null);

  const filteredShowcaseItems =
    showcaseFilter === 'all'
      ? LANDING_SHOWCASE_ITEMS
      : LANDING_SHOWCASE_ITEMS.filter((item) => item.group === showcaseFilter);

  const handleOpenShowcaseTool = (item: LandingShowcaseItem) => {
    const query = item.toolId
      ? `/tools?tab=${item.studioTab}&tool=${encodeURIComponent(item.toolId)}`
      : `/tools?tab=${item.studioTab}`;
    navigate(user ? query : '/signup');
  };

  // Sync pricing & category config on mount
  useEffect(() => {
    void syncAllRemoteSettings();
  }, [syncAllRemoteSettings, fetchPricingConfig, fetchHiddenCategoryIds, fetchDeletedCategoryIds]);

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (scrollToSection) {
      const timer = setTimeout(() => {
        scrollTo(scrollToSection);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [scrollToSection]);

  // Interactive Demo state: comparison between standard AI slop and Fixprom prompt
  const [activeTab, setActiveTab] = useState<'fixprom' | 'generic'>('fixprom');
  const [copied, setCopied] = useState(false);

  const samplePrompt = {
    fixprom: {
      model: 'Kling 3.0 Omni / Google Veo 3.1',
      camera: 'Tracking forward, 35mm anamorphic, f/2.0, eye-level',
      lighting: 'Volumetric golden hour with soft rim light',
      subject:
        'Rian Adiputra (26, Indonesian male, neat undercut, charcoal overshirt jacket, brown leather wristwatch) walks through a contemporary Bandung cafe corridor toward an illuminated terrace. Natural physics, fabric folds react to forward motion, authentic skin pore texture.',
      negative:
        'blurry, plastic skin, oversaturated, deformed hands, extra fingers, mutated limbs, text artifacts, watermark, low quality, glitch',
      audio: 'Ambient cafe background audio, distant acoustic guitar (post-dub dialogue: "Tunggu, kamu lihat itu?")',
    },
    generic: {
      model: t('Prompt AI Biasa (Generik)', 'Generic AI Prompt'),
      camera: t('Tidak terdefinisi (sudut kamera acak)', 'Undefined (random camera angle)'),
      lighting: 'Hyperrealistic, 8k, octane render, unreal engine 5, masterpiece, glowing light',
      subject:
        'A handsome Indonesian man in futuristic Jakarta street, highly detailed face, walking, trending on artstation, cinematic beauty, dramatic atmosphere.',
      negative: 'bad quality, worst quality',
      audio: t('Tidak ada arahan audio atau dialog.', 'No audio or dialogue direction.'),
    },
  };

  const handleCopyPrompt = () => {
    const text =
      activeTab === 'fixprom'
        ? `[Camera: ${samplePrompt.fixprom.camera}] Subject: ${samplePrompt.fixprom.subject} Lighting: ${samplePrompt.fixprom.lighting}. Negative: ${samplePrompt.fixprom.negative}`
        : samplePrompt.generic.subject;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#06060a] text-zinc-100 selection:bg-amber-500/30 selection:text-amber-200 overflow-x-clip">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-[#06060a]/90 backdrop-blur-md border-b border-white/5 px-3.5 sm:px-6 py-3 sm:py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
          <NavLink to="/" className="flex items-center gap-2.5 sm:gap-3 group min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden shrink-0 border border-amber-500/30 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
              <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <span className="text-sm sm:text-base font-bold tracking-tight text-white flex items-center gap-1.5">
                <span>Fixprom</span>
              </span>
              <p className="hidden sm:block text-[10px] text-zinc-500 leading-none truncate">
                {t('Studio Ide & Prompt Video AI', 'AI Video Idea & Prompt Studio')}
              </p>
            </div>
          </NavLink>

          <nav className="hidden md:flex items-center gap-6 text-xs text-zinc-400">
            <button
              type="button"
              onClick={() => scrollTo('galeri-visual')}
              className="text-amber-300 hover:text-amber-200 font-semibold transition-colors cursor-pointer"
            >
              {t('Galeri 80+ Tools', '80+ Visual Tools')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('demo')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              {t('Contoh Prompt', 'Prompt Demo')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('fitur')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              {t('Fitur Studio', 'Studio Features')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('kategori')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              {t(activeCategoryCount + ' Kategori', activeCategoryCount + ' Categories')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('harga')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              {t('Harga', 'Pricing')}
            </button>
            <NavLink
              to="/help"
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              {t('Bantuan & Kontak', 'Help & Contact')}
            </NavLink>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Language Switcher (ID / EN) */}
            <div className="flex items-center p-0.5 rounded-xl bg-zinc-900 border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                  language === 'id'
                    ? 'bg-amber-500 text-black shadow-md'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                }`}
                title="Bahasa Indonesia"
              >
                <span>ID</span>
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
                  language === 'en'
                    ? 'bg-amber-500 text-black shadow-md'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                }`}
                title="English"
              >
                <span>EN</span>
              </button>
            </div>

            {user ? (
              /* Logged in: show user badge + go to studio */
              <>
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-400">
                  <UserCircle2 className="w-3.5 h-3.5 text-amber-400" />
                  <span className="max-w-[120px] truncate">{user.email}</span>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/studio')}
                  className="text-[11px] sm:text-xs px-2.5 sm:px-3"
                  icon={<ArrowRight className="w-3.5 h-3.5 text-black" />}
                >
                  {t('Buka Studio', 'Open Studio')}
                </Button>
              </>
            ) : (
              /* Guest: show login + signup */
              <>
                <NavLink
                  to="/login"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 px-3 py-2 transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  {t('Masuk', 'Sign In')}
                </NavLink>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/signup')}
                  className="text-[11px] sm:text-xs px-2.5 sm:px-3"
                  icon={<ArrowRight className="w-3.5 h-3.5 text-black" />}
                >
                  {t('Daftar Gratis', 'Get Started')}
                </Button>
              </>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-3 pt-3 border-t border-white/10 space-y-2 animate-fade-in">
            <button
              type="button"
              onClick={() => scrollTo('galeri-visual')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-amber-300 font-semibold hover:bg-white/5 transition-colors"
            >
              {t('Galeri 80+ Tools Visual', '80+ Visual Tools Gallery')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('demo')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-300 hover:bg-white/5 transition-colors"
            >
              {t('Contoh Prompt', 'Prompt Demo')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('fitur')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-300 hover:bg-white/5 transition-colors"
            >
              {t('Fitur Studio', 'Studio Features')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('kategori')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-300 hover:bg-white/5 transition-colors"
            >
              {t(activeCategoryCount + ' Kategori', activeCategoryCount + ' Categories')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('harga')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-300 hover:bg-white/5 transition-colors"
            >
              {t('Harga', 'Pricing')}
            </button>
            <NavLink
              to="/help"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-300 hover:bg-white/5 transition-colors"
            >
              {t('Bantuan & Kontak', 'Help & Contact')}
            </NavLink>
            {!user && (
              <NavLink
                to="/login"
                className="block px-3 py-2 rounded-lg text-xs text-amber-400 hover:bg-white/5 transition-colors"
              >
                {t('Masuk ke Akun', 'Sign In to Account')}
              </NavLink>
            )}
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 md:pt-24 md:pb-28 overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[600px] h-[250px] sm:h-[350px] bg-amber-500/5 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center space-y-6 relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            <span>{t('Studio Ide Viral, Foto Produk AI & Storyboard Video', 'Viral Ideas, AI Product Studio & Video Storyboards')}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.15]">
            {t('Generator Prompt Video AI &', 'AI Video Prompt Generator &')}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-200 to-amber-500">
              {t('Storyboard 9 Panel Siap Produksi', '9-Panel Storyboard Studio')}
            </span>
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            {t(
              'Susun ide konten TikTok, Reels & Shorts, foto katalog produk & fashion studio, hingga storyboard 9 panel dengan ' + activeCategoryCount + ' kategori dan 22 gaya visual. Terhubung ke ChatGPT, Claude & Gemini untuk Google Veo, Kling, Sora, dan Runway.',
              'Create TikTok, Reels & Shorts ideas, studio product & fashion visuals, and 9-panel storyboards across ' + activeCategoryCount + ' categories and 22 visual styles. Connected to ChatGPT, Claude & Gemini for Google Veo, Kling, Sora, and Runway.'
            )}
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate(user ? '/studio' : '/signup')}
              icon={<ArrowRight className="w-4 h-4 text-black" />}
              className="w-full sm:w-auto"
            >
              {user
                ? t('Buka Studio', 'Open Studio')
                : t('Mulai Gratis - Tanpa Kartu Kredit', 'Start Free - No Credit Card Required')}
            </Button>

            <button
              type="button"
              onClick={() => scrollTo('galeri-visual')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold border border-amber-500/30 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4 text-amber-400" />
              {t('Lihat Hasil 80+ AI Visual Tools', 'Explore 80+ AI Visual Outputs')}
            </button>
          </div>

          {/* Above-the-Fold Hero Visual Strip (4 Real Studio Outputs) */}
          <div className="pt-6 max-w-5xl mx-auto">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-left">
              {LANDING_SHOWCASE_ITEMS.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setZoomedShowcase(item)}
                  className="group relative rounded-2xl overflow-hidden border border-white/15 bg-card shadow-xl shadow-black/40 hover:border-amber-400/60 transition-all text-left cursor-pointer"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
                    <img
                      src={item.imageUrl}
                      alt={language === 'en' ? item.titleEn : item.titleId}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/25 to-transparent" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-semibold bg-black/75 text-amber-300 border border-amber-500/30 backdrop-blur-xs">
                      {language === 'en' ? item.badgeEn : item.badgeId}
                    </span>
                    <span className="absolute top-2 right-2 p-1 rounded-lg bg-black/70 text-zinc-200 opacity-80 group-hover:opacity-100 group-hover:bg-amber-500 group-hover:text-black transition-all">
                      <ZoomIn className="w-3 h-3" />
                    </span>
                    <div className="absolute bottom-2 left-2.5 right-2.5">
                      <p className="text-[11px] sm:text-xs font-bold text-white line-clamp-1 group-hover:text-amber-200">
                        {language === 'en' ? item.titleEn : item.titleId}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Social proof metric chips */}
          <div className="pt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-left">
            <div className="p-3.5 rounded-xl bg-card border border-white/5">
              <div className="text-xl font-bold font-mono text-amber-400">{activeCategoryCount}</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                {t('Kategori Konten Video', 'Short-Form Categories')}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-card border border-white/5">
              <div className="text-xl font-bold font-mono text-amber-400">80+ Tools</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                {t('Studio Foto Produk, Fashion & AI', 'Product, Fashion & AI Image Studios')}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-card border border-white/5">
              <div className="text-xl font-bold font-mono text-emerald-400">11 Engine</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                {t('Veo 3.1, Sora 2, Kling & Runway', 'Veo 3.1, Sora 2, Kling & Runway')}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-card border border-white/5">
              <div className="text-xl font-bold font-mono text-amber-400">MCP Resmi</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                {t('Terhubung ChatGPT, Claude & Gemini', 'ChatGPT, Claude & Gemini Ready')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Real Output Showcase Section: 80 AI Image Tools, Outfit 3QV & Packshot Studio */}
      <section id="galeri-visual" className="px-4 sm:px-6 py-14 sm:py-20 bg-[#09090d] border-t border-white/5">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{t('Hasil Render Nyata Studio Fixprom', 'Real Fixprom Studio Outputs')}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {t(
                  '80+ AI Image Tools, Outfit 3 Quarter View & Packshot Studio',
                  '80+ AI Image Tools, Outfit 3 Quarter View & Packshot Studio'
                )}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                {t(
                  'Siapkan seluruh kebutuhan visual dalam satu ekosistem — mulai dari lembar katalog pakaian 3 sudut, foto packshot produk komersial, transfer wajah ke karakter 3D, kuliner Nusantara, hingga infografis sains yang terhubung langsung ke 31 kategori storyboard.',
                  'Produce every visual asset in one studio — from 3-angle fashion sheets, commercial product packshots, and photo-to-3D character transfers to culinary visuals and 3D infographics integrated directly into 31 storyboard categories.'
                )}
              </p>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(user ? '/tools' : '/signup')}
              icon={<ArrowRight className="w-3.5 h-3.5 text-black" />}
              className="shrink-0"
            >
              {t('Jelajahi Semua 82 Tools', 'Explore All 82 Tools')}
            </Button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: 'all' as const, labelId: 'Semua Unggulan (12)', labelEn: 'Featured All (12)' },
              { id: 'catalog' as const, labelId: 'Katalog Produk & Packshot', labelEn: 'Product & Packshot' },
              { id: 'fashion' as const, labelId: 'Fashion & Kunci Wajah', labelEn: 'Fashion & Face Lock' },
              { id: 'character3d' as const, labelId: 'Karakter 3D & Dunia', labelEn: '3D Characters & Worlds' },
              { id: 'culinary' as const, labelId: 'Kuliner & F&B', labelEn: 'Food & Culinary' },
              { id: 'poster_ui' as const, labelId: 'Poster, Sains & Infografis', labelEn: 'Poster, Science & UI' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setShowcaseFilter(tab.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-all cursor-pointer ${
                  showcaseFilter === tab.id
                    ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-card text-zinc-300 border-white/10 hover:border-amber-500/40 hover:text-white'
                }`}
              >
                {language === 'en' ? tab.labelEn : tab.labelId}
              </button>
            ))}
          </div>

          {/* Visual Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredShowcaseItems.map((item) => (
              <div
                key={item.id}
                className="group rounded-2xl overflow-hidden bg-card border border-white/10 hover:border-amber-500/45 transition-all flex flex-col justify-between shadow-lg shadow-black/30"
              >
                <div>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setZoomedShowcase(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setZoomedShowcase(item);
                      }
                    }}
                    className="relative aspect-video w-full overflow-hidden bg-zinc-900 border-b border-white/5 cursor-pointer"
                  >
                    <img
                      src={item.imageUrl}
                      alt={language === 'en' ? item.titleEn : item.titleId}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-card via-black/20 to-transparent" />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-black/75 text-amber-300 border border-white/15 backdrop-blur-xs">
                      {language === 'en' ? item.badgeEn : item.badgeId}
                    </span>
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/75 text-[10px] font-medium text-zinc-200 border border-white/15 group-hover:bg-amber-500 group-hover:text-black group-hover:border-amber-400 transition-colors">
                      <ZoomIn className="w-3 h-3" />
                      <span>{t('Perbesar', 'Zoom')}</span>
                    </span>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <h3 className="text-sm font-bold text-white group-hover:text-amber-200 transition-colors">
                      {language === 'en' ? item.titleEn : item.titleId}
                    </h3>
                    <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                      {language === 'en' ? item.descEn : item.descId}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-white/5 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-zinc-500">
                    {language === 'en' ? item.groupLabelEn : item.groupLabelId}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenShowcaseTool(item)}
                    className="inline-flex items-center gap-1 font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                  >
                    <span>{t('Gunakan Tool Ini', 'Try This Tool')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Demo Section */}
      <section id="demo" className="px-4 sm:px-6 py-12 sm:py-16 bg-[#0b0b0e] border-y border-white/5">
        <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-xl sm:text-3xl font-bold text-white tracking-tight">
              {t('Perbandingan Kualitas Prompt Video', 'Prompt Quality Comparison')}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-xl mx-auto">
              {t(
                'Perhatikan perbedaan antara prompt AI generik yang boros token vs prompt terstruktur Fixprom yang dipahami engine AI video.',
                'Compare generic AI prompts that waste tokens against Fixprom structured prompts engineered for generative video engines.'
              )}
            </p>
          </div>

          {/* Tab selector */}
          <div className="flex justify-center">
            <div className="flex flex-col sm:inline-flex sm:flex-row w-full sm:w-auto p-1 rounded-xl bg-black/60 border border-white/10 text-xs gap-1 sm:gap-0">
              <button
                onClick={() => setActiveTab('fixprom')}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-lg font-semibold transition-all ${
                  activeTab === 'fixprom'
                    ? 'bg-amber-500 text-black shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {t('Prompt Fixprom (Director-Grade)', 'Fixprom Prompt (Director-Grade)')}
              </button>
              <button
                onClick={() => setActiveTab('generic')}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 rounded-lg font-semibold transition-all ${
                  activeTab === 'generic'
                    ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {t('Prompt AI Biasa (Generik)', 'Generic AI Prompt')}
              </button>
            </div>
          </div>

          {/* Prompt card */}
          <div className="rounded-2xl bg-card border border-white/10 p-4 sm:p-6 space-y-5 shadow-2xl relative">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                    activeTab === 'fixprom'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-red-500/20 text-red-300 border border-red-500/30'
                  }`}
                >
                  {samplePrompt[activeTab].model}
                </span>
                <span className="text-xs text-zinc-500">
                  {t('Scene 1 / Detik 0-3 Hook', 'Scene 1 / 0-3s Hook')}
                </span>
              </div>
              <button
                onClick={handleCopyPrompt}
                className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white px-2.5 py-1 rounded bg-black/40 border border-white/5 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t('Tersalin', 'Copied') : t('Salin Prompt', 'Copy Prompt')}</span>
              </button>
            </div>

            <div className="space-y-4 text-xs font-mono">
              <div>
                <span className="text-zinc-500 block uppercase tracking-wider text-[10px] mb-1">
                  {t('Gerakan Kamera & Lensa', 'Camera Movement & Lens Optics')}
                </span>
                <p className="p-3 rounded-lg bg-black/40 border border-white/5 text-zinc-200">
                  {samplePrompt[activeTab].camera}
                </p>
              </div>

              <div>
                <span className="text-zinc-500 block uppercase tracking-wider text-[10px] mb-1">
                  {t('Prompt Video (Aksi Subjek & Detail Visual)', 'Video Prompt (Subject Action & Visual Detail)')}
                </span>
                <p className="p-3 rounded-lg bg-black/40 border border-white/5 text-amber-200/90 leading-relaxed">
                  {samplePrompt[activeTab].subject}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[10px] mb-1">
                    {t('Negative Prompt (Kontrol Kualitas Visual)', 'Negative Prompt (Visual Quality Guard)')}
                  </span>
                  <p className="p-2.5 rounded-lg bg-black/40 border border-white/5 text-red-300/80 text-[11px]">
                    {samplePrompt[activeTab].negative}
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[10px] mb-1">
                    {t('Instruksi Audio & Lip-Sync', 'Audio & Lip-Sync Direction')}
                  </span>
                  <p className="p-2.5 rounded-lg bg-black/40 border border-white/5 text-blue-300/80 text-[11px]">
                    {samplePrompt[activeTab].audio}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Bento Grid */}
      <section id="fitur" className="px-4 sm:px-6 py-14 sm:py-20 max-w-6xl mx-auto space-y-10 sm:space-y-12">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('Arsitektur Studio Konten yang Bekerja', 'Production Studio Architecture')}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-xl mx-auto">
            {t(
              'Empat pilar yang menghubungkan kreativitas cerita Anda ke generator video AI kelas industri.',
              'Four core pillars connecting creative story concepts to industry-grade AI video generators.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Tile 1: Contextual Storytelling */}
          <div className="md:col-span-7 p-6 rounded-2xl bg-card border border-white/10 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {t('Gaya Bahasa & Latar Cerita Natural', 'Natural Cultural & Narrative Grounding')}
              </h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                {t(
                  'Susun naskah dan dialog yang terasa hidup — mulai dari Bahasa Indonesia kasual, Jawa, Sunda, hingga Inggris dengan latar lokasi dan suasana yang relevan bagi audiens.',
                  'Craft natural scripts and dialogue in Indonesian, regional nuances, or English with relatable settings tailored to your audience.'
                )}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between text-xs font-mono text-zinc-400">
              <span>{t('Preset Tersedia:', 'Available Presets:')}</span>
              <span className="text-amber-400">Indonesia Natural, Urban Modern, Nusantara Mystery</span>
            </div>
          </div>

          {/* Tile 2: Vendor Model Compiler */}
          <div className="md:col-span-5 p-6 rounded-2xl bg-card border border-white/10 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {t('Kompilator Prompt 11 Engine Video AI', '11-Engine Video Prompt Compiler')}
              </h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                {t(
                  'Setiap model AI video memiliki struktur instruksi berbeda. Fixprom menyusun ulang storyboard Anda ke format kamera Google Veo 3.1, OpenAI Sora 2, Kling 3.0, Runway Gen-4.5, Seedance 2.5, hingga Luma.',
                  'Every AI video model reads instructions differently. Fixprom compiles your storyboard into camera-ready syntax for Google Veo 3.1, OpenAI Sora 2, Kling 3.0, Runway Gen-4.5, Seedance 2.5, and Luma.'
                )}
              </p>
            </div>
          </div>

          {/* Tile 3: Consistency Bibles */}
          <div className="md:col-span-5 p-6 rounded-2xl bg-card border border-white/10 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {t('Konsistensi Karakter & Properti Antar-Adegan', 'Scene-to-Scene Character Continuity')}
              </h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                {t(
                  'Menjaga detail wajah, busana, aksesori, dan pencahayaan tetap seragam dari panel pertama hingga penutup agar hasil video berkesinambungan.',
                  'Locks facial identity, wardrobe details, props, and lighting across all storyboard panels so sequential shots stay consistent.'
                )}
              </p>
            </div>
          </div>

          {/* Tile 4: AI Creative Tools & Product Catalog Studio */}
          <div className="md:col-span-7 p-6 rounded-2xl bg-card border border-white/10 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {t('AI Creative Tools: Fashion 3QV, Packshot & 80 Tools Visual', 'AI Creative Tools: Fashion 3QV, Packshot & 80 Image Tools')}
              </h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                {t(
                  'Bukan sekadar teks — gabungkan foto wajah model & busana menjadi lembar katalog 3 sudut (Outfit 3 Quarter View), buat foto produk komersial dengan Vision QA, atau pilih dari 80 AI Image Tools spesialis.',
                  'Combine model portraits and garments into 3-angle studio sheets, render multi-angle commercial packshots with Vision QA, or launch 80 specialized AI image tools.'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('Siap dipakai untuk katalog UMKM, afiliasi & agensi kreatif', 'Built for e-commerce catalogs, affiliates & creative teams')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 31 Categories Showcase */}
      <section id="kategori" className="px-4 sm:px-6 py-14 sm:py-16 bg-[#0b0b0e] border-y border-white/5">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {t(activeCategoryCount + ' Format Konten Berdaya Retensi Tinggi', activeCategoryCount + ' High-Retention Content Formats')}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                {t(
                  'Kategori terkurasi dari format video pendek dengan performa tervalidasi di TikTok, Reels, dan Shorts.',
                  'Curated short-form categories validated for audience retention across TikTok, Reels, and YouTube Shorts.'
                )}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/studio')}
              icon={<ArrowRight className="w-3.5 h-3.5 text-zinc-400" />}
            >
              {t('Buka Semua di Studio', 'View All in Studio')}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 text-xs">
            {getLocalizedCategories(language).filter((cat) => !deletedCategoryIds.includes(cat.id)).map((cat) => {
              const isMaintenance = Boolean(categoryVisibility[cat.id]?.landing);
              return (
              <div
                key={cat.id}
                className={`p-3 rounded-xl border transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-lg shadow-black/20 ${
                  isMaintenance
                    ? 'bg-[#0d0d12] border-rose-500/25 opacity-65 cursor-not-allowed'
                    : 'bg-[#111115] border-white/5 hover:border-amber-500/40 hover:bg-[#14141c] cursor-pointer group'
                }`}
                onClick={() => {
                  if (isMaintenance) return;
                  navigate('/studio', { state: { categoryId: cat.id } });
                }}
              >
                <div>
                  {cat.thumbnailUrl && (
                    <div className="relative aspect-video rounded-lg overflow-hidden mb-3 bg-black/50 border border-white/5">
                      <img
                        src={cat.thumbnailUrl}
                        alt={cat.name}
                        loading="lazy"
                        className={`w-full h-full object-cover transition-transform duration-300 ease-out ${isMaintenance ? 'grayscale opacity-50' : 'group-hover:scale-105'}`}
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[9px] font-mono font-medium bg-black/80 text-amber-300 border border-white/10 backdrop-blur-xs">
                        {cat.group ? cat.group.split(' ')[0] : 'General'}
                      </span>
                      {isMaintenance && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-rose-950/90 text-rose-300 border border-rose-500/40 backdrop-blur-xs">
                          🔒 {t('Sedang Maintenance', 'Maintenance')}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-zinc-400">
                      <span className={`font-semibold line-clamp-1 ${isMaintenance ? 'text-zinc-300' : 'text-white group-hover:text-amber-300 transition-colors'}`}>
                        {cat.name}
                      </span>
                      {!cat.thumbnailUrl && (
                        <span className="text-[10px] font-mono text-zinc-500">
                          {cat.group ? cat.group.split(' ')[0] : 'General'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                      {isMaintenance
                        ? t('Sedang dalam perbaikan sementara dan terkunci untuk sementara waktu.', 'Currently under maintenance and temporarily locked.')
                        : cat.description}
                    </p>
                  </div>
                </div>
                <div className="pt-2.5 mt-2.5 border-t border-white/5 flex items-center justify-between text-[10px] text-zinc-500 font-mono">
                  <span>{cat.suggestedDuration?.[0] || '15-60s'}</span>
                  {isMaintenance ? (
                    <span className="text-rose-400 font-semibold">
                      {t('Sedang Dalam Perbaikan', 'Under Maintenance')}
                    </span>
                  ) : (
                    <span className="group-hover:translate-x-1 transition-transform text-amber-400 font-bold">
                      {t('Eksplorasi Ide →', 'Explore Ideas →')}
                    </span>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="harga" className="px-4 sm:px-6 py-14 sm:py-20 max-w-6xl mx-auto space-y-8 sm:space-y-10">
        <div className="text-center space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('Pilihan Paket & Langganan', 'Flexible Plans & Pricing')}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-xl mx-auto">
            {t(
              `Mulai gratis ${trialDurationHours} jam dengan 20 kredit AI. Tingkatkan ke Creator Pro untuk konten harian atau Studio Business untuk kebutuhan brand & agensi.`,
              `Start with a ${trialDurationHours}-hour Free Trial and 20 AI credits. Upgrade to Creator Pro for daily content or Studio Business for brands & agencies.`
            )}
          </p>

          {/* Monthly / Yearly Toggle */}
          <div className="pt-2 flex items-center justify-center">
            <div className="bg-field p-1 rounded-xl border border-white/10 inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 text-xs font-medium rounded-lg transition-all cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-amber-500 text-black font-semibold shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {t('Bulanan', 'Monthly')}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-2 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                  billingCycle === 'yearly'
                    ? 'bg-amber-500 text-black font-semibold shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span>{t('Tahunan', 'Yearly')}</span>
                <span className="bg-emerald-500 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase">
                  {t(`Hemat ${discountPct}%`, `Save ${discountPct}%`)}
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Plan 1: Free Trial */}
          <div className="p-6 rounded-2xl bg-card border border-white/10 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <span className="text-xs font-mono font-bold text-zinc-400 uppercase tracking-wider">
                  {t('Trial Eksplorasi', 'Free Exploration')}
                </span>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-white">Rp 0</span>
                  <span className="text-xs text-zinc-500">/ {trialDurationHours} {t('jam', 'hours')}</span>
                </div>
                <p className="text-xs text-zinc-400 mt-2">
                  {t(
                    'Cocok untuk mencoba langsung kualitas ide naskah dan penyusunan storyboard multi-adegan.',
                    'Ideal for testing script ideas and multi-scene storyboard compilation firsthand.'
                  )}
                </p>
              </div>

              <div className="space-y-2.5 text-xs text-zinc-400 pt-2 border-t border-white/5">
                {[
                  t('Alokasi 20 Kredit AI (~5 paket ide & storyboard naskah)', '20 AI Credits (~5 script idea & storyboard packs)'),
                  t('3 Kategori Konten Unggulan (Time Travel, Stickman, POV)', '3 Featured Categories (Time Travel, Stickman, POV)'),
                  t('Generator ide hook 1–3 detik & story beats', '1–3s Hook & narrative beat generator'),
                  t('Akses Prompt Production Desk & Story Studio', 'Access to Prompt Production Desk & Story Studio'),
                  t('Ekspor storyboard Markdown & JSON', 'Export storyboard in Markdown & JSON'),
                ].map((feat, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant="ghost"
              size="md"
              onClick={() => navigate(user ? '/studio' : '/signup')}
              className="w-full"
            >
              {t('Mulai Trial Gratis', 'Start Free Trial')}
            </Button>
          </div>

          {/* Plan 2: Creator Pro (Featured) */}
          <div className="p-6 rounded-2xl bg-linear-to-b from-[#18181f] to-card border-2 border-amber-500/40 space-y-6 flex flex-col justify-between relative shadow-xl shadow-amber-500/5">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-bold uppercase tracking-wider">
              {t('Paling Populer', 'Most Popular')}
            </div>

            <div className="space-y-4">
              <div>
                <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">
                  Creator Pro
                </span>
                {billingCycle === 'monthly' ? (
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-white">
                      Rp {proPriceMonthly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-zinc-400">/ {t('bulan', 'month')}</span>
                  </div>
                ) : (
                  <div className="mt-2">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-white">
                        Rp {proPriceYearly.toLocaleString('id-ID')}
                      </span>
                      <span className="text-xs text-zinc-400">/ {t('tahun', 'year')}</span>
                    </div>
                    <p className="text-[11px] text-emerald-400 mt-1 font-medium">
                      {t(
                        `Setara ~Rp ${proMonthlyEquivalent.toLocaleString('id-ID')}/bln`,
                        `~Rp ${proMonthlyEquivalent.toLocaleString('id-ID')}/mo`
                      )}
                    </p>
                  </div>
                )}
                <p className="text-xs text-zinc-400 mt-2">
                  {t(
                    'Untuk konten kreator harian yang memproduksi video di TikTok, Reels, & Shorts.',
                    'For daily short-form creators producing across TikTok, Reels, and YouTube Shorts.'
                  )}
                </p>
              </div>

              <div className="space-y-2.5 text-xs text-zinc-300 pt-2 border-t border-white/5">
                {[
                  t('350 Kredit AI / bulan (hingga ~115 storyboard atau ~23 foto studio)', '350 AI Credits / month (up to ~115 storyboards or ~23 studio images)'),
                  t('Semua ' + activeCategoryCount + ' Kategori Konten Terbuka Penuh', 'All ' + activeCategoryCount + ' Short-Form Categories Unlocked'),
                  t('AI Creative Tools (Outfit 3QV, Packshot Studio & 80 AI Image Tools)', 'AI Creative Tools (Outfit 3QV, Packshot Studio & 80 AI Image Tools)'),
                  t('1 Brand Style Profile tersimpan di Packshot Studio', '1 Saved Brand Style Profile in Packshot Studio'),
                  t('Integrasi Plugin MCP ke ChatGPT, Claude & Gemini + API Key', 'MCP Plugin Integration for ChatGPT, Claude & Gemini + API Key'),
                  t('Konektor BYOK 11 Engine Video AI & Top-Up Kredit kapan saja', 'BYOK 11 Video AI Connectors & anytime Credit Top-Ups'),
                ].map((feat, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="font-medium text-zinc-100">{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('/pricing')}
              className="w-full"
            >
              {t('Aktifkan Creator Pro', 'Activate Creator Pro')}
            </Button>
          </div>

          {/* Plan 3: Studio Business */}
          <div className="p-6 rounded-2xl bg-card border border-emerald-500/35 space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
                    Studio Business
                  </span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    1.000 {t('Kredit', 'Credits')}
                  </span>
                </div>
                {billingCycle === 'monthly' ? (
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-white">
                      Rp {studioPriceMonthly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-zinc-500">/ {t('bulan', 'month')}</span>
                  </div>
                ) : (
                  <div className="mt-2">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-white">
                        Rp {studioPriceYearly.toLocaleString('id-ID')}
                      </span>
                      <span className="text-xs text-zinc-500">/ {t('tahun', 'year')}</span>
                    </div>
                    <p className="text-[11px] text-emerald-400 mt-1 font-medium">
                      {studioYearlySavings > 0
                        ? t(
                            `Setara ~Rp ${studioMonthlyEquivalent.toLocaleString('id-ID')}/bln (Hemat Rp ${studioYearlySavings.toLocaleString('id-ID')})`,
                            `~Rp ${studioMonthlyEquivalent.toLocaleString('id-ID')}/mo (Save Rp ${studioYearlySavings.toLocaleString('id-ID')})`
                          )
                        : `~Rp ${studioMonthlyEquivalent.toLocaleString('id-ID')}/bln`}
                    </p>
                  </div>
                )}
                <p className="text-xs text-zinc-400 mt-2">
                  {t(
                    'Untuk brand UMKM, toko online katalog besar, dan tim agensi kreatif.',
                    'For e-commerce brands, large product catalogs, and creative agencies.'
                  )}
                </p>
              </div>

              <div className="space-y-2.5 text-xs text-zinc-300 pt-2 border-t border-white/5">
                {[
                  t('1.000 Kredit AI / bulan (hingga ~330 storyboard atau ~66 foto studio)', '1,000 AI Credits / month (up to ~330 storyboards or ~66 studio images)'),
                  t('Seluruh fitur Creator Pro + lebih hemat ~25% biaya per kredit', 'Everything in Creator Pro + ~25% lower cost per credit'),
                  t('Multi-Brand Style Profile tanpa batas untuk katalog & agensi', 'Unlimited Multi-Brand Style Profiles for catalogs & agencies'),
                  t('Akses penuh API Key, MCP Server & REST API eksternal', 'Full API Key, MCP Server & REST API access'),
                  t('Jalur Dukungan Prioritas Studio Business di Pusat Bantuan', 'Dedicated Studio Business Priority Support Queue'),
                ].map((feat, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant="emerald"
              size="md"
              onClick={() => navigate('/pricing')}
              className="w-full font-bold"
            >
              {t('Pilih Studio Business', 'Choose Studio Business')}
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Bottom Banner */}
      <section className="px-4 sm:px-6 py-14 sm:py-16 max-w-4xl mx-auto text-center space-y-6">
        <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
          {t('Siap Menghasilkan Video AI Berkualitas Tinggi?', 'Ready to Produce High-Retention AI Videos?')}
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-xl mx-auto">
          {t(
            'Mulai susun ide cerita, kunci karakter konsisten, dan kompilasi prompt siap pakai sekarang.',
            'Develop narrative hooks, lock visual character consistency, and compile production-ready prompts now.'
          )}
        </p>
        <div>
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate(user ? '/studio' : '/signup')}
            icon={<ArrowRight className="w-4 h-4 text-black" />}
          >
            {user ? t('Buka Studio Produksi', 'Open Production Studio') : t('Mulai Gratis Sekarang', 'Get Started Free Now')}
          </Button>
        </div>
      </section>

      {/* Footer (Clean, Zero GitHub Link) */}
      <footer className="border-t border-white/5 px-4 sm:px-6 py-10 sm:py-12 bg-[#06060a] text-xs text-zinc-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-amber-500/30">
              <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="font-bold text-zinc-300">Fixprom</span>
              <p className="text-[11px] text-zinc-600">
                {t('Studio Ide & Prompt Video Pendek AI', 'Short-form AI Video Prompt & Context Studio')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-[11px]">
            <NavLink to={user ? '/studio' : '/signup'} className="hover:text-zinc-300 transition-colors">
              {t('Buka Studio', 'Open Studio')}
            </NavLink>
            <NavLink to="/pricing" className="hover:text-zinc-300 transition-colors">
              {t('Langganan & Paket', 'Plans & Pricing')}
            </NavLink>
            <NavLink to={user ? '/byok' : '/login'} className="hover:text-zinc-300 transition-colors">
              {t('Konektor BYOK', 'BYOK Connect')}
            </NavLink>
            <NavLink to="/help" className="hover:text-zinc-300 transition-colors">
              {t('Bantuan & Kontak', 'Help & Support')}
            </NavLink>
          </div>

          <div className="text-[11px] text-zinc-600">
            © 2026 Fixprom. {t('Dibuat untuk kreator video pendek', 'Engineered for short-form video creators')}
          </div>
        </div>
      </footer>
      {/* Lightbox Preview Modal for Landing Showcase */}
      <Modal
        isOpen={Boolean(zoomedShowcase)}
        onClose={() => setZoomedShowcase(null)}
        title={zoomedShowcase ? (language === 'en' ? zoomedShowcase.titleEn : zoomedShowcase.titleId) : ''}
        subtitle={zoomedShowcase ? (language === 'en' ? zoomedShowcase.badgeEn : zoomedShowcase.badgeId) : ''}
        maxWidth="lg"
      >
        {zoomedShowcase && (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden border border-white/10 bg-black/50">
              <img
                src={zoomedShowcase.imageUrl}
                alt={language === 'en' ? zoomedShowcase.titleEn : zoomedShowcase.titleId}
                className="w-full max-h-[65vh] object-contain mx-auto"
              />
            </div>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {language === 'en' ? zoomedShowcase.descEn : zoomedShowcase.descId}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
              <Button variant="ghost" size="sm" onClick={() => setZoomedShowcase(null)}>
                {t('Tutup', 'Close')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={<ArrowRight className="w-3.5 h-3.5 text-black" />}
                onClick={() => {
                  const target = zoomedShowcase;
                  setZoomedShowcase(null);
                  handleOpenShowcaseTool(target);
                }}
              >
                {user ? t('Buka Tool di Studio', 'Open Tool in Studio') : t('Coba Sekarang di Studio', 'Try Now in Studio')}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
