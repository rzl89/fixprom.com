import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  Check,
  UserCircle2,
  LogIn,
  Menu,
  X,
  ZoomIn,
  Lock,
  Film,
  ScanFace,
  Grid3X3,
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

type HeroStageId = 'identity' | 'storyboard' | 'timeline';
type CategoryTabId =
  | 'featured'
  | 'Storytelling & Entertainment'
  | 'Visual & AI Creativity'
  | 'Social & Short-form Formats'
  | 'knowledge'
  | 'all';

const FEATURED_CATEGORY_IDS = [
  'time-travel-rekonstruksi-sejarah',
  'kuliner-ekstrem-asmr-masak',
  'fashion-lookbook-editorial',
  'drama-pendek-twist-ending',
  'eksperimen-sains-visual-3d',
  'iklan-produk-komersial-umkm',
  'pov-sinematik-orang-pertama',
  'animasi-stickman-minimalis',
];

export const LandingPage: React.FC<LandingPageProps> = ({ scrollToSection }) => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { syncAllRemoteSettings } = useAdminStore();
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

  const proMonthlyEquivalent = Math.round(proPriceYearly / 12);
  const yearlySavings = proPriceMonthly * 12 - proPriceYearly;
  const discountPct = Math.max(1, Math.round((yearlySavings / (proPriceMonthly * 12)) * 100));
  const studioMonthlyEquivalent = Math.round(studioPriceYearly / 12);
  const studioYearlySavings = studioPriceMonthly * 12 - studioPriceYearly;

  const { language, setLanguage, t } = useLanguageStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [heroStage, setHeroStage] = useState<HeroStageId>('storyboard');
  const [showcaseFilter, setShowcaseFilter] = useState<'all' | LandingShowcaseItem['group']>('all');
  const [zoomedShowcase, setZoomedShowcase] = useState<LandingShowcaseItem | null>(null);
  const [categoryTab, setCategoryTab] = useState<CategoryTabId>('featured');
  const [activeTab, setActiveTab] = useState<'fixprom' | 'generic'>('fixprom');
  const [copied, setCopied] = useState(false);

  const filteredShowcaseItems =
    showcaseFilter === 'all'
      ? LANDING_SHOWCASE_ITEMS
      : LANDING_SHOWCASE_ITEMS.filter((item) => item.group === showcaseFilter);

  const availableCategories = useMemo(() => {
    const rawVisible = CONTENT_CATEGORIES.filter((c) => !deletedCategoryIds.includes(c.id));
    const localized = getLocalizedCategories(language).filter((c) => !deletedCategoryIds.includes(c.id));
    const rawGroupById = new Map(rawVisible.map((c) => [c.id, c.group || 'General']));
    return localized.map((cat) => ({
      ...cat,
      canonicalGroup: rawGroupById.get(cat.id) || cat.group || 'General',
    }));
  }, [language, deletedCategoryIds]);

  const filteredCategories = useMemo(() => {
    if (categoryTab === 'all') return availableCategories;
    if (categoryTab === 'featured') {
      const picked = availableCategories.filter((c) => FEATURED_CATEGORY_IDS.includes(c.id));
      return picked.length >= 6 ? picked.slice(0, 8) : availableCategories.slice(0, 8);
    }
    if (categoryTab === 'knowledge') {
      return availableCategories.filter(
        (c) =>
          c.canonicalGroup === 'Education, Facts & Mystery' ||
          c.canonicalGroup === 'How-To & Viral Knowledge'
      );
    }
    return availableCategories.filter((c) => c.canonicalGroup === categoryTab);
  }, [availableCategories, categoryTab]);

  const handleOpenShowcaseTool = (item: LandingShowcaseItem) => {
    const query = item.toolId
      ? `/tools?tab=${item.studioTab}&tool=${encodeURIComponent(item.toolId)}`
      : `/tools?tab=${item.studioTab}`;
    navigate(user ? query : '/signup');
  };

  useEffect(() => {
    void syncAllRemoteSettings();
  }, [syncAllRemoteSettings]);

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

  const samplePrompt = {
    fixprom: {
      model: 'Kling 3.0 Omni / Google Veo 3.1',
      camera: 'Tracking forward, 35mm anamorphic, f/2.0, eye-level gimbal',
      lighting: 'Volumetric golden hour with warm tungsten corridor fill',
      subject:
        'IMAGE_A identity lock: Rian Adiputra (26, Indonesian male, neat undercut, charcoal overshirt jacket, brown leather wristwatch) walks through a contemporary Bandung cafe corridor toward an illuminated terrace. Natural fabric physics, authentic skin pore texture, zero morphing.',
      negative:
        'blurry, plastic skin, oversaturated, deformed hands, extra fingers, mutated limbs, text artifacts, watermark, identity drift',
      audio:
        'Ambient espresso bar acoustics, soft acoustic guitar (lip-sync cue [01.2s–03.8s]: "Tunggu, kamu lihat cahaya di ujung lorong itu?")',
    },
    generic: {
      model: t('Prompt AI Biasa (Tanpa Struktur)', 'Unstructured Generic Prompt'),
      camera: t('Tidak terdefinisi — sudut kamera berubah acak antar-shot', 'Undefined — camera angle drifts randomly'),
      lighting: 'Hyperrealistic, 8k, octane render, unreal engine 5, masterpiece, glowing neon light',
      subject:
        'A handsome Indonesian man in futuristic street, highly detailed face, walking, trending on artstation, cinematic beauty, dramatic atmosphere.',
      negative: 'bad quality, worst quality',
      audio: t('Tidak ada timecode dialog atau arahan akustik ruangan.', 'No dialogue timecode or room acoustic direction.'),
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
    <div className="min-h-screen theme-editorial bg-[#F6F4EE] text-[#141413] selection:bg-[#B85D14]/15 selection:text-[#141413] overflow-x-clip">
      {/* Editorial Top Bar */}
      <header className="sticky top-0 z-50 bg-[#F6F4EE]/92 backdrop-blur-md border-b border-[#DDD6C9] px-4 sm:px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <NavLink to="/" className="flex items-center gap-2.5 group min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg overflow-hidden shrink-0 border border-[#CFC7B8] bg-white transition-transform duration-150 ease-[var(--ease-out)] group-hover:scale-[1.03]">
              <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <span className="font-display text-base font-bold tracking-tight text-[#141413] block leading-none">
                Fixprom
              </span>
              <span className="hidden sm:block text-xs text-[#57534E] leading-tight mt-0.5 truncate">
                {t('Studio Storyboard & Prompt Video AI', 'AI Storyboard & Video Prompt Studio')}
              </span>
            </div>
          </NavLink>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-[#57534E]">
            <button
              type="button"
              onClick={() => scrollTo('galeri-visual')}
              className="text-[#141413] hover:text-[#B85D14] font-semibold transition-colors duration-150 cursor-pointer"
            >
              {t('Galeri 82 Tools', '82 Visual Tools')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('demo')}
              className="hover:text-[#141413] transition-colors duration-150 cursor-pointer"
            >
              {t('Spesifikasi Prompt', 'Prompt Spec')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('fitur')}
              className="hover:text-[#141413] transition-colors duration-150 cursor-pointer"
            >
              {t('Arsitektur Studio', 'Architecture')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('kategori')}
              className="hover:text-[#141413] transition-colors duration-150 cursor-pointer tabular-nums"
            >
              {t(`${activeCategoryCount} Kategori`, `${activeCategoryCount} Categories`)}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('harga')}
              className="hover:text-[#141413] transition-colors duration-150 cursor-pointer"
            >
              {t('Harga', 'Pricing')}
            </button>
            <NavLink
              to="/help"
              className="hover:text-[#141413] transition-colors duration-150 cursor-pointer"
            >
              {t('Bantuan', 'Support')}
            </NavLink>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Language Switcher */}
            <div className="flex items-center p-0.5 rounded-lg bg-[#ECE8DE] border border-[#DDD6C9] text-xs">
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                  language === 'id'
                    ? 'bg-white text-[#141413] shadow-2xs'
                    : 'text-[#57534E] hover:text-[#141413]'
                }`}
                title="Bahasa Indonesia"
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                  language === 'en'
                    ? 'bg-white text-[#141413] shadow-2xs'
                    : 'text-[#57534E] hover:text-[#141413]'
                }`}
                title="English"
              >
                EN
              </button>
            </div>

            {user ? (
              <>
                <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#DDD6C9] text-xs text-[#57534E]">
                  <UserCircle2 className="w-3.5 h-3.5 text-[#B85D14]" />
                  <span className="max-w-[120px] truncate">{user.email}</span>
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
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#141413] px-2.5 py-2 transition-colors duration-150"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  {t('Masuk', 'Sign In')}
                </NavLink>
                <Button
                  variant="ink"
                  size="sm"
                  onClick={() => navigate('/signup')}
                  icon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  {t('Daftar Gratis', 'Get Started')}
                </Button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg bg-white border border-[#DDD6C9] text-[#141413] hover:bg-[#ECE8DE] transition-colors duration-150 cursor-pointer"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden mt-3 pt-3 border-t border-[#DDD6C9] space-y-1 animate-fade-in">
            <button
              type="button"
              onClick={() => scrollTo('galeri-visual')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[#141413] hover:bg-[#ECE8DE] transition-colors"
            >
              {t('Galeri 82 Tools Visual', '82 Visual Tools Gallery')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('demo')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-[#57534E] hover:bg-[#ECE8DE] hover:text-[#141413] transition-colors"
            >
              {t('Spesifikasi Prompt', 'Prompt Specification')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('fitur')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-[#57534E] hover:bg-[#ECE8DE] hover:text-[#141413] transition-colors"
            >
              {t('Arsitektur Studio', 'Studio Architecture')}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('kategori')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-[#57534E] hover:bg-[#ECE8DE] hover:text-[#141413] transition-colors"
            >
              {t(`${activeCategoryCount} Kategori Konten`, `${activeCategoryCount} Content Categories`)}
            </button>
            <button
              type="button"
              onClick={() => scrollTo('harga')}
              className="w-full text-left px-3 py-2 rounded-lg text-xs text-[#57534E] hover:bg-[#ECE8DE] hover:text-[#141413] transition-colors"
            >
              {t('Harga & Paket', 'Plans & Pricing')}
            </button>
            <NavLink
              to="/help"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-left px-3 py-2 rounded-lg text-xs text-[#57534E] hover:bg-[#ECE8DE] hover:text-[#141413] transition-colors"
            >
              {t('Pusat Bantuan & Kontak', 'Help & Support')}
            </NavLink>
            {!user && (
              <NavLink
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-xs font-semibold text-[#B85D14] hover:bg-[#ECE8DE] transition-colors"
              >
                {t('Masuk ke Akun Studio', 'Sign In to Studio')}
              </NavLink>
            )}
          </div>
        )}
      </header>

      {/* Hero: Asymmetric Production Stage ("Prove, Don't Claim") */}
      <section className="px-4 sm:px-6 pt-10 pb-14 sm:pt-14 sm:pb-20 border-b border-[#DDD6C9]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
          {/* Left Column: Editorial Headline + Direct Action */}
          <div className="lg:col-span-5 space-y-6 lg:pt-2">
            <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.1rem] font-bold tracking-[-0.03em] text-[#141413] leading-[1.07]">
              {t(
                'Dari Ide & Foto Model ke Storyboard 9 Panel Siap Render.',
                'From Concept & Model Photo to a 9-Panel Production Storyboard.'
              )}
            </h1>

            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              {t(
                `Kunci identitas wajah & busana model pada ${activeCategoryCount} kategori cerita, 26 gaya sinematik 2026, dan 82 AI Visual Tools. Kompilasi otomatis ke timecode multi-adegan untuk Google Veo 3.1, Kling 3.0, Sora 2, Runway, serta MCP ChatGPT, Claude & Gemini.`,
                `Lock facial identity and wardrobe across ${activeCategoryCount} narrative formats, 26 cinematic 2026 styles, and 82 AI Visual Tools. Compile multi-shot timecodes directly for Google Veo 3.1, Kling 3.0, Sora 2, Runway, and MCP for ChatGPT, Claude & Gemini.`
              )}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Button
                variant="ink"
                size="lg"
                onClick={() => navigate(user ? '/studio' : '/signup')}
                icon={<ArrowRight className="w-4 h-4" />}
                className="w-full sm:w-auto"
              >
                {user
                  ? t('Buka Ruang Produksi', 'Enter Production Studio')
                  : t('Mulai Gratis · 20 Kredit AI', 'Start Free · 20 AI Credits')}
              </Button>

              <Button
                variant="editorial-secondary"
                size="lg"
                onClick={() => scrollTo('galeri-visual')}
                className="w-full sm:w-auto"
              >
                {t('Lihat 82 Visual Tools', 'Inspect 82 Visual Tools')}
              </Button>
            </div>

            {/* Flat Editorial Colophon Ledger (Replaces 4-Card Hero Metric Cliché) */}
            <dl className="pt-6 border-t border-[#DDD6C9] grid grid-cols-2 gap-x-6 gap-y-3 text-xs tabular-nums">
              <div>
                <dt className="text-[#57534E]">{t('Format Cerita & Gaya', 'Formats & Visual Styles')}</dt>
                <dd className="font-semibold text-[#141413] mt-0.5">
                  {activeCategoryCount} {t('Kategori', 'Categories')} · 26 {t('Gaya 2026', '2026 Styles')}
                </dd>
              </div>
              <div>
                <dt className="text-[#57534E]">{t('Ekosistem Gambar Studio', 'Studio Image Suite')}</dt>
                <dd className="font-semibold text-[#141413] mt-0.5">
                  82 AI Tools · Outfit 3QV · Packshot
                </dd>
              </div>
              <div>
                <dt className="text-[#57534E]">{t('Kompilator Video AI', 'Video Engine Compilers')}</dt>
                <dd className="font-semibold text-[#141413] mt-0.5">
                  11 Engine (Veo 3.1, Kling 3.0, Sora 2)
                </dd>
              </div>
              <div>
                <dt className="text-[#57534E]">{t('Integrasi Agentic', 'Agentic Integration')}</dt>
                <dd className="font-semibold text-[#141413] mt-0.5">
                  MCP Resmi (ChatGPT, Claude, Gemini)
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Column: Interactive 3-Stage Production Sheet */}
          <div className="lg:col-span-7">
            <div className="rounded-xl bg-white border border-[#DDD6C9] overflow-hidden">
              {/* Sheet Header & Stage Switcher */}
              <div className="px-4 py-3 bg-[#EFECE4] border-b border-[#DDD6C9] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs font-mono text-[#57534E]">
                  <span className="w-2 h-2 rounded-full bg-[#B85D14]" />
                  <span className="font-semibold text-[#141413]">FIXPROM-SHEET</span>
                  <span>·</span>
                  <span className="tabular-nums">30.0s / 9:16</span>
                </div>

                <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#E4DFD3] border border-[#D5CEC0]">
                  <button
                    type="button"
                    onClick={() => setHeroStage('identity')}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      heroStage === 'identity'
                        ? 'bg-white text-[#141413] font-semibold'
                        : 'text-[#57534E] hover:text-[#141413]'
                    }`}
                  >
                    <ScanFace className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t('1. IMAGE_A', '1. IMAGE_A')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroStage('storyboard')}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      heroStage === 'storyboard'
                        ? 'bg-white text-[#141413] font-semibold'
                        : 'text-[#57534E] hover:text-[#141413]'
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t('2. 9-Panel', '2. 9-Panel')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroStage('timeline')}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                      heroStage === 'timeline'
                        ? 'bg-white text-[#141413] font-semibold'
                        : 'text-[#57534E] hover:text-[#141413]'
                    }`}
                  >
                    <Film className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t('3. Video 30s', '3. 30s Video')}</span>
                  </button>
                </div>
              </div>

              {/* Stage Content */}
              {heroStage === 'identity' && (
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                    <div className="sm:col-span-5 rounded-lg overflow-hidden border border-[#E5DFD3] bg-[#F6F4EE]">
                      <div className="aspect-[4/5] w-full overflow-hidden bg-stone-200">
                        <img
                          src="/previews/models/f_01.jpg"
                          alt="Uploaded Model Reference IMAGE_A"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2.5 border-t border-[#E5DFD3] flex items-center justify-between text-xs font-mono">
                        <span className="font-semibold text-[#141413]">IMAGE_A</span>
                        <span className="text-[#1F6F4A] font-medium">Vision Locked</span>
                      </div>
                    </div>

                    <div className="sm:col-span-7 flex flex-col justify-between space-y-3">
                      <div className="rounded-lg overflow-hidden border border-[#E5DFD3]">
                        <div className="aspect-video w-full overflow-hidden bg-stone-200">
                          <img
                            src="/previews/styles/25_imax-epic-historical.jpg"
                            alt="IMAX 65mm Nusantara Historical Style"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="px-3 py-2 bg-[#F6F4EE] border-t border-[#E5DFD3] flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#141413]">Style #25 · IMAX 65mm Nusantara</span>
                          <span className="font-mono text-[#57534E]">Time Travel</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#E5DFD3] space-y-1.5 text-xs">
                        <div className="font-mono text-[#B85D14] font-semibold">
                          AI VISION CHARACTER BIBLE (31 KATEGORI)
                        </div>
                        <p className="text-[#57534E] leading-relaxed">
                          {t(
                            'Foto model yang diunggah dianalisis otomatis (fitur wajah, hijab/rambut, warna kulit, siluet pakaian) lalu dikunci sebagai protagonis utama di seluruh panel storyboard.',
                            'Uploaded model photos are analyzed via AI Vision (facial structure, hijab/hair, skin tone, garment silhouette) and locked across all storyboard panels.'
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {heroStage === 'storyboard' && (
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-7 rounded-lg overflow-hidden border border-[#E5DFD3] bg-[#F6F4EE]">
                      <img
                        src="/previews/ai-image-tools/tools/9-panel-consistent-photoshoot.jpg"
                        alt="9-Panel Consistent Storyboard Contact Sheet"
                        className="w-full aspect-[4/3] object-cover"
                      />
                    </div>
                    <div className="sm:col-span-5 space-y-3 text-xs">
                      <div className="font-mono font-semibold text-[#B85D14]">
                        CODE BLOCK 1 · STORYBOARD GRID
                      </div>
                      <h3 className="font-display text-base font-bold text-[#141413] leading-snug">
                        {t(
                          'Lembar Kontak 9 Panel Konsisten Tanpa Drift Wajah',
                          'Zero-Drift 9-Panel Contact Sheet'
                        )}
                      </h3>
                      <p className="text-[#57534E] leading-relaxed">
                        {t(
                          'Setiap panel memiliki sudut lensa berbeda (Establishing Wide, Medium Tracking, Macro Insert, Low-Angle Hero) namun mempertahankan subjek IMAGE_A yang identik.',
                          'Each panel varies camera framing (Establishing Wide, Medium Tracking, Macro Insert, Low-Angle Hero) while preserving exact IMAGE_A identity.'
                        )}
                      </p>
                      <div className="pt-2.5 border-t border-[#E5DFD3] space-y-1.5 font-mono text-xs text-[#141413] tabular-nums">
                        <div className="flex justify-between">
                          <span className="text-[#57534E]">Grid Layout</span>
                          <span>3×3 Contact Sheet</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#57534E]">Character Ref</span>
                          <span>IMAGE_A (--cw 100)</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#57534E]">Target Ratio</span>
                          <span>9:16 Reels / TikTok</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {heroStage === 'timeline' && (
                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-[#E5DFD3]">
                    <span className="font-mono font-semibold text-[#B85D14]">
                      CODE BLOCK 2 · MULTI-SHOT VIDEO TIMELINE
                    </span>
                    <span className="font-mono font-semibold text-[#1F6F4A] tabular-nums">
                      totalDurationSec: 30.0s (6×5.0s)
                    </span>
                  </div>

                  <div className="divide-y divide-[#E5DFD3] text-xs font-mono tabular-nums">
                    {[
                      {
                        time: '00.0s–05.0s',
                        shot: 'Shot 01 · Hook',
                        spec: '35mm anamorphic push-in on IMAGE_A stepping into Trowulan market mist.',
                      },
                      {
                        time: '05.0s–10.0s',
                        shot: 'Shot 02 · Reveal',
                        spec: 'Lateral tracking f/2.0; warm torchlight catches terracotta reliefs & batik.',
                      },
                      {
                        time: '10.0s–20.0s',
                        shot: 'Shot 03–04 · Core',
                        spec: 'Over-shoulder dialogue + macro hand detail inspecting brass astrolabe.',
                      },
                      {
                        time: '20.0s–30.0s',
                        shot: 'Shot 05–06 · Payoff',
                        spec: 'Crane pull-back to royal courtyard silhouette + Indonesian voiceover lock.',
                      },
                    ].map((row) => (
                      <div key={row.time} className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                        <span className="sm:col-span-3 text-[#B85D14] font-semibold">{row.time}</span>
                        <span className="sm:col-span-3 text-[#141413] font-semibold">{row.shot}</span>
                        <span className="sm:col-span-6 text-[#57534E] font-sans">{row.spec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sheet Footer */}
              <div className="px-4 py-2.5 bg-[#F6F4EE] border-t border-[#DDD6C9] flex items-center justify-between text-xs text-[#57534E]">
                <span>
                  {t(
                    'Klik tab 1–3 di atas untuk melihat alur kerja nyata studio.',
                    'Switch tabs 1–3 above to inspect the live studio pipeline.'
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => navigate(user ? '/studio' : '/signup')}
                  className="font-semibold text-[#141413] hover:text-[#B85D14] inline-flex items-center gap-1 transition-colors duration-150 cursor-pointer"
                >
                  <span>{t('Coba Alur Ini', 'Run Pipeline')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Real Output Showcase Section: 82 AI Visual Tools */}
      <section id="galeri-visual" className="px-4 sm:px-6 py-14 sm:py-20 bg-[#EFECE4] border-b border-[#DDD6C9]">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141413] tracking-tight">
                {t(
                  '82 AI Visual Tools, Outfit 3 Quarter View & Packshot Studio',
                  '82 AI Visual Tools, Outfit 3 Quarter View & Packshot Studio'
                )}
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {t(
                  'Hasil render nyata dari ekosistem kreatif Fixprom — mulai dari lembar katalog pakaian 3 sudut, foto packshot produk komersial dengan Vision QA, transfer wajah ke karakter 3D, hingga infografis sains.',
                  'Authentic studio outputs — from 3-angle fashion catalog sheets and commercial product packshots with Vision QA to 3D character transfers and scientific infographics.'
                )}
              </p>
            </div>

            <Button
              variant="ink"
              size="sm"
              onClick={() => navigate(user ? '/tools' : '/signup')}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
              className="shrink-0 self-start md:self-auto"
            >
              {t('Jelajahi Semua 82 Tools', 'Explore All 82 Tools')}
            </Button>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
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
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
                  showcaseFilter === tab.id
                    ? 'bg-[#141413] text-[#F6F4EE] border-[#141413] font-semibold'
                    : 'bg-white text-[#57534E] border-[#DDD6C9] hover:border-[#B8B0A0] hover:text-[#141413]'
                }`}
              >
                {language === 'en' ? tab.labelEn : tab.labelId}
              </button>
            ))}
          </div>

          {/* Contact Sheet Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredShowcaseItems.map((item) => (
              <article
                key={item.id}
                className="group rounded-xl overflow-hidden bg-white border border-[#DDD6C9] hover:border-[#B85D14]/60 transition-colors duration-150 flex flex-col justify-between"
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
                    className="relative aspect-video w-full overflow-hidden bg-[#ECE8DE] border-b border-[#E5DFD3] cursor-pointer"
                  >
                    <img
                      src={item.imageUrl}
                      alt={language === 'en' ? item.titleEn : item.titleId}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-[var(--ease-out)]"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md text-xs font-medium bg-white/92 text-[#141413] border border-[#DDD6C9] backdrop-blur-xs">
                      {language === 'en' ? item.badgeEn : item.badgeId}
                    </span>
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#141413]/85 text-xs font-medium text-[#F6F4EE] group-hover:bg-[#B85D14] transition-colors duration-150">
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>{t('Perbesar', 'Inspect')}</span>
                    </span>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <h3 className="font-display text-base font-bold text-[#141413] leading-snug">
                      {language === 'en' ? item.titleEn : item.titleId}
                    </h3>
                    <p className="text-xs text-[#57534E] leading-relaxed line-clamp-2">
                      {language === 'en' ? item.descEn : item.descId}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-[#E5DFD3] bg-[#FAF8F4] flex items-center justify-between text-xs">
                  <span className="text-[#57534E]">
                    {language === 'en' ? item.groupLabelEn : item.groupLabelId}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenShowcaseTool(item)}
                    className="inline-flex items-center gap-1 font-semibold text-[#B85D14] hover:text-[#96490D] transition-colors duration-150 cursor-pointer"
                  >
                    <span>{t('Gunakan Tool Ini', 'Open Tool')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Prompt Quality Ledger Comparison */}
      <section id="demo" className="px-4 sm:px-6 py-14 sm:py-20 border-b border-[#DDD6C9]">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141413] tracking-tight">
                {t(' Anatomi Instruksi Director-Grade vs Generik', 'Director-Grade Spec vs Generic Prompt')}
              </h2>
              <p className="text-sm text-[#57534E]">
                {t(
                  'Bandingkan bagaimana engine video membaca optik kamera, fisika gerakan, dan kunci karakter terstruktur.',
                  'Compare how generative video engines interpret structured camera optics, motion physics, and identity locks.'
                )}
              </p>
            </div>

            <div className="inline-flex p-1 rounded-lg bg-[#ECE8DE] border border-[#DDD6C9] text-xs self-start">
              <button
                type="button"
                onClick={() => setActiveTab('fixprom')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors duration-150 cursor-pointer ${
                  activeTab === 'fixprom'
                    ? 'bg-[#141413] text-[#F6F4EE]'
                    : 'text-[#57534E] hover:text-[#141413]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{t('Spesifikasi Fixprom', 'Fixprom Spec')}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('generic')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors duration-150 cursor-pointer ${
                  activeTab === 'generic'
                    ? 'bg-[#B91C1C] text-white'
                    : 'text-[#57534E] hover:text-[#141413]'
                }`}
              >
                {t('Prompt AI Biasa', 'Generic Prompt')}
              </button>
            </div>
          </div>

          {/* Single-Elevation Specification Sheet */}
          <div className="rounded-xl bg-white border border-[#DDD6C9] overflow-hidden">
            <div className="px-4 sm:px-6 py-3.5 bg-[#EFECE4] border-b border-[#DDD6C9] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span
                  className={`font-mono font-semibold px-2.5 py-0.5 rounded-md border ${
                    activeTab === 'fixprom'
                      ? 'bg-white text-[#141413] border-[#CFC7B8]'
                      : 'bg-red-50 text-[#B91C1C] border-red-200'
                  }`}
                >
                  {samplePrompt[activeTab].model}
                </span>
                <span className="text-[#57534E] font-mono tabular-nums">
                  {t('Shot 01 · 00.0s–05.0s Hook', 'Shot 01 · 00.0s–05.0s Hook')}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#141413] hover:bg-white px-2.5 py-1.5 rounded-md border border-[#CFC7B8] transition-colors duration-150 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#1F6F4A]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t('Tersalin', 'Copied') : t('Salin Spesifikasi', 'Copy Spec')}</span>
              </button>
            </div>

            <div className="divide-y divide-[#E5DFD3] text-xs">
              <div className="p-4 sm:px-6 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                <div className="sm:col-span-3 font-mono font-semibold text-[#57534E] uppercase tracking-wider">
                  {t('Optik & Kamera', 'Camera & Lens')}
                </div>
                <div className="sm:col-span-9 font-mono text-[#141413]">
                  {samplePrompt[activeTab].camera}
                </div>
              </div>

              <div className="p-4 sm:px-6 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                <div className="sm:col-span-3 font-mono font-semibold text-[#57534E] uppercase tracking-wider">
                  {t('Aksi & Karakter', 'Subject & Physics')}
                </div>
                <div className="sm:col-span-9 font-mono text-[#141413] leading-relaxed">
                  {samplePrompt[activeTab].subject}
                </div>
              </div>

              <div className="p-4 sm:px-6 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                <div className="sm:col-span-3 font-mono font-semibold text-[#57534E] uppercase tracking-wider">
                  {t('Negative Guard', 'Negative Guard')}
                </div>
                <div className="sm:col-span-9 font-mono text-[#9A3412]">
                  {samplePrompt[activeTab].negative}
                </div>
              </div>

              <div className="p-4 sm:px-6 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                <div className="sm:col-span-3 font-mono font-semibold text-[#57534E] uppercase tracking-wider">
                  {t('Audio & Dialog', 'Audio & Lip-Sync')}
                </div>
                <div className="sm:col-span-9 font-mono text-[#1F6F4A]">
                  {samplePrompt[activeTab].audio}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Studio Architecture: Clean 2x2 Architectural Hairline Sheet */}
      <section id="fitur" className="px-4 sm:px-6 py-14 sm:py-20 max-w-6xl mx-auto space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141413] tracking-tight">
            {t('Empat Mesin Inti di Dalam Satu Ruang Kerja', 'Four Production Engines in One Workspace')}
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            {t(
              'Dirancang khusus agar kreator, brand UMKM, dan tim agensi tidak perlu berpindah-pindah dokumen saat merancang konten video pendek.',
              'Engineered so short-form creators, brands, and agencies never lose visual continuity between ideation and final render.'
            )}
          </p>
        </div>

        <div className="rounded-xl bg-white border border-[#DDD6C9] overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E5DFD3]">
          <div className="divide-y divide-[#E5DFD3]">
            <div className="p-6 sm:p-7 space-y-3">
              <div className="font-mono text-xs font-semibold text-[#B85D14]">01 / NARRATIVE & CONTEXT</div>
              <h3 className="font-display text-lg font-bold text-[#141413]">
                {t('Naskah & Konteks Budaya Natural', 'Grounded Cultural & Narrative Scripts')}
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {t(
                  'Susun hook 3 detik pertama, beat cerita, dan dialog yang hidup dalam Bahasa Indonesia kasual, nuansa lokal Nusantara, maupun Inggris internasional.',
                  'Develop 3-second retention hooks, story beats, and natural dialogue across Indonesian regional nuances or global English.'
                )}
              </p>
              <p className="pt-2 text-xs font-mono text-[#57534E]">
                Preset: Indonesia Natural · Urban Editorial · Nusantara Historical
              </p>
            </div>

            <div className="p-6 sm:p-7 space-y-3">
              <div className="font-mono text-xs font-semibold text-[#B85D14]">03 / VISION CONTINUITY</div>
              <h3 className="font-display text-lg font-bold text-[#141413]">
                {t('Kunci Identitas Karakter & Produk (IMAGE_A / IMAGE_B)', 'Character & Product Continuity Bible')}
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {t(
                  'Unggah foto wajah model atau kemasan produk — AI Vision membaca atribut fisik secara akurat dan menguncinya dari panel pembuka hingga penutup di seluruh 31 kategori.',
                  'Upload model portraits or product packaging — AI Vision extracts exact visual traits and locks them across every storyboard shot.'
                )}
              </p>
              <p className="pt-2 text-xs font-mono text-[#57534E]">
                Pipeline: Gemini Vision Analysis · Midjourney --cref / --cw 100 · I2V Anchor
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#E5DFD3]">
            <div className="p-6 sm:p-7 space-y-3">
              <div className="font-mono text-xs font-semibold text-[#B85D14]">02 / MULTI-ENGINE COMPILER</div>
              <h3 className="font-display text-lg font-bold text-[#141413]">
                {t('Kompilator Timecode Presisi 11 Engine Video', 'Precision Timecode Compiler for 11 Engines')}
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {t(
                  'Pilih durasi 10s, 15s, 30s, atau 60s — Fixprom memecah durasi menjadi segmen 5 detik yang presisi untuk Google Veo 3.1, OpenAI Sora 2, Kling 3.0, Runway Gen-4.5, Seedance, dan Luma.',
                  'Select 10s, 15s, 30s, or 60s — Fixprom calculates exact multi-shot segments tailored to Google Veo 3.1, Sora 2, Kling 3.0, Runway Gen-4.5, and Luma.'
                )}
              </p>
              <p className="pt-2 text-xs font-mono text-[#57534E]">
                Output: CODE BLOCK 1 (Storyboard Sheet) + CODE BLOCK 2 (Multi-Shot JSON)
              </p>
            </div>

            <div className="p-6 sm:p-7 space-y-3">
              <div className="font-mono text-xs font-semibold text-[#B85D14]">04 / COMMERCIAL VISUAL SUITE</div>
              <h3 className="font-display text-lg font-bold text-[#141413]">
                {t('Outfit 3 Quarter View, Packshot & 82 AI Image Tools', 'Outfit 3QV, Packshot & 82 Specialized Tools')}
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                {t(
                  'Gabungkan foto model & pakaian menjadi lembar katalog 3 sudut, produksi packshot komersial dengan pemeriksaan kualitas otomatis, atau panggil seluruh tool langsung dari ChatGPT & Claude via MCP.',
                  'Merge model and garment photos into 3-angle catalog sheets, render commercial packshots with Vision QA, or invoke tools via MCP.'
                )}
              </p>
              <p className="pt-2 text-xs font-mono text-[#1F6F4A]">
                Ready for UMKM Catalogs, Affiliates & Creative Agencies
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 31 Categories Showcase — Compacted via Interactive Group Tabs */}
      <section id="kategori" className="px-4 sm:px-6 py-14 sm:py-20 bg-[#EFECE4] border-y border-[#DDD6C9]">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141413] tracking-tight tabular-nums">
                {t(
                  `${activeCategoryCount} Format Konten Video Berdaya Retensi Tinggi`,
                  `${activeCategoryCount} High-Retention Short-Form Categories`
                )}
              </h2>
              <p className="text-sm text-[#57534E]">
                {t(
                  'Jelajahi format berdasarkan kelompok produksi atau buka langsung di Studio.',
                  'Browse validated narrative formats by production group or launch directly in Studio.'
                )}
              </p>
            </div>
            <Button
              variant="editorial-secondary"
              size="sm"
              onClick={() => navigate(user ? '/studio' : '/signup')}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
              className="self-start sm:self-auto"
            >
              {t('Buka Semua di Studio', 'Open All in Studio')}
            </Button>
          </div>

          {/* Interactive Category Group Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'featured' as const, labelId: 'Unggulan (8)', labelEn: 'Featured (8)' },
              {
                id: 'Storytelling & Entertainment' as const,
                labelId: 'Cerita & Hiburan (6)',
                labelEn: 'Storytelling (6)',
              },
              {
                id: 'Visual & AI Creativity' as const,
                labelId: 'Kreativitas Visual & AI (6)',
                labelEn: 'Visual & AI (6)',
              },
              {
                id: 'Social & Short-form Formats' as const,
                labelId: 'Sosial & Komersial (7)',
                labelEn: 'Social & Commercial (7)',
              },
              {
                id: 'knowledge' as const,
                labelId: 'Edukasi, Sains & How-To (12)',
                labelEn: 'Education & How-To (12)',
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
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors duration-150 active:scale-[0.98] cursor-pointer tabular-nums ${
                  categoryTab === tab.id
                    ? 'bg-[#141413] text-[#F6F4EE] border-[#141413] font-semibold'
                    : 'bg-white text-[#57534E] border-[#DDD6C9] hover:border-[#B8B0A0] hover:text-[#141413]'
                }`}
              >
                {language === 'en' ? tab.labelEn : tab.labelId}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredCategories.map((cat) => {
              const isMaintenance = Boolean(categoryVisibility[cat.id]?.landing);
              return (
                <div
                  key={cat.id}
                  onClick={() => {
                    if (isMaintenance) return;
                    navigate('/studio', { state: { categoryId: cat.id } });
                  }}
                  className={`p-3.5 rounded-xl border transition-colors duration-150 flex flex-col justify-between overflow-hidden ${
                    isMaintenance
                      ? 'bg-[#ECE8DE] border-[#D5CEC0] opacity-70 cursor-not-allowed'
                      : 'bg-white border-[#DDD6C9] hover:border-[#B85D14] cursor-pointer group'
                  }`}
                >
                  <div>
                    {cat.thumbnailUrl && (
                      <div className="relative aspect-video rounded-lg overflow-hidden mb-3 bg-[#ECE8DE] border border-[#E5DFD3]">
                        <img
                          src={cat.thumbnailUrl}
                          alt={cat.name}
                          loading="lazy"
                          className={`w-full h-full object-cover transition-transform duration-300 ease-[var(--ease-out)] ${
                            isMaintenance ? 'grayscale opacity-60' : 'group-hover:scale-[1.03]'
                          }`}
                        />
                        {isMaintenance && (
                          <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-[#141413]/90 text-white">
                            <Lock className="w-3 h-3" />
                            <span>{t('Pemeliharaan', 'Maintenance')}</span>
                          </span>
                        )}
                      </div>
                    )}

                    <div className="space-y-1">
                      <h3 className="font-display text-sm font-bold text-[#141413] group-hover:text-[#B85D14] transition-colors line-clamp-1">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-[#57534E] line-clamp-2 leading-relaxed">
                        {isMaintenance
                          ? t(
                              'Sedang dalam pemeliharaan terjadwal untuk peningkatan kualitas.',
                              'Temporarily locked for scheduled quality maintenance.'
                            )
                          : cat.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2.5 mt-3 border-t border-[#E5DFD3] flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-[#57534E]">{cat.suggestedDuration?.[0] || '15–60s'}</span>
                    {isMaintenance ? (
                      <span className="text-[#9A3412] font-sans font-medium">
                        {t('Terkunci', 'Locked')}
                      </span>
                    ) : (
                      <span className="text-[#B85D14] font-sans font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform duration-150">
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

      {/* Editorial Pricing Section */}
      <section id="harga" className="px-4 sm:px-6 py-14 sm:py-20 max-w-6xl mx-auto space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141413] tracking-tight">
              {t('Paket Produksi yang Transparan', 'Transparent Production Plans')}
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              {t(
                `Mulai gratis ${trialDurationHours} jam dengan 20 kredit AI. Tingkatkan ke Creator Pro untuk produksi harian atau Studio Business untuk skala katalog & agensi.`,
                `Start with a ${trialDurationHours}-hour Free Trial and 20 AI credits. Upgrade to Creator Pro for daily publishing or Studio Business for catalog scale.`
              )}
            </p>
          </div>

          {/* Monthly / Yearly Segmented Control */}
          <div className="inline-flex p-1 rounded-lg bg-[#ECE8DE] border border-[#DDD6C9] self-start">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors duration-150 cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-white text-[#141413]'
                  : 'text-[#57534E] hover:text-[#141413]'
              }`}
            >
              {t('Bulanan', 'Monthly')}
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors duration-150 flex items-center gap-1.5 cursor-pointer tabular-nums ${
                billingCycle === 'yearly'
                  ? 'bg-white text-[#141413]'
                  : 'text-[#57534E] hover:text-[#141413]'
              }`}
            >
              <span>{t('Tahunan', 'Yearly')}</span>
              <span className="bg-[#1F6F4A] text-white text-xs font-semibold px-1.5 py-0.5 rounded">
                {t(`-${discountPct}%`, `-${discountPct}%`)}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Plan 1: Free Trial */}
          <div className="p-6 rounded-xl bg-white border border-[#DDD6C9] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#57534E] uppercase tracking-wider">
                    {t('Eksplorasi Awal', 'Free Trial')}
                  </span>
                  <span className="text-xs font-mono text-[#57534E] tabular-nums">
                    {trialDurationHours} {t('Jam', 'Hours')}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
                  <span className="font-display text-3xl font-bold text-[#141413]">Rp 0</span>
                  <span className="text-xs text-[#57534E]">
                    / {trialDurationHours} {t('jam', 'hours')}
                  </span>
                </div>
                <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
                  {t(
                    'Untuk menguji kualitas ide cerita dan penyusunan storyboard multi-adegan secara langsung.',
                    'For testing script concepts and multi-scene storyboard compilation firsthand.'
                  )}
                </p>
              </div>

              <ul className="space-y-2.5 text-xs text-[#57534E] pt-4 border-t border-[#E5DFD3]">
                {[
                  t('20 Kredit AI (~5 paket ide & storyboard naskah)', '20 AI Credits (~5 script & storyboard packs)'),
                  t('3 Kategori Unggulan (Time Travel, Stickman, POV)', '3 Featured Categories (Time Travel, Stickman, POV)'),
                  t('Generator hook 1–3 detik & beat naskah', '1–3s Hook & narrative beat generator'),
                  t('Akses Prompt Production Desk & Story Studio', 'Access to Prompt Production Desk & Story Studio'),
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
              onClick={() => navigate(user ? '/studio' : '/signup')}
              className="w-full"
            >
              {t('Mulai Trial Gratis', 'Start Free Trial')}
            </Button>
          </div>

          {/* Plan 2: Creator Pro */}
          <div className="p-6 rounded-xl bg-white border-2 border-[#141413] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#B85D14] uppercase tracking-wider">
                    Creator Pro
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#141413] text-[#F6F4EE] text-xs font-medium">
                    {t('Paling Populer', 'Most Popular')}
                  </span>
                </div>

                {billingCycle === 'monthly' ? (
                  <div className="mt-3 flex items-baseline gap-1.5 tabular-nums">
                    <span className="font-display text-3xl font-bold text-[#141413]">
                      Rp {proPriceMonthly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-[#57534E]">/ {t('bulan', 'month')}</span>
                  </div>
                ) : (
                  <div className="mt-3 tabular-nums">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-bold text-[#141413]">
                        Rp {proPriceYearly.toLocaleString('id-ID')}
                      </span>
                      <span className="text-xs text-[#57534E]">/ {t('tahun', 'year')}</span>
                    </div>
                    <p className="text-xs text-[#1F6F4A] mt-1 font-medium">
                      {t(
                        `Setara ~Rp ${proMonthlyEquivalent.toLocaleString('id-ID')}/bulan`,
                        `~Rp ${proMonthlyEquivalent.toLocaleString('id-ID')}/month equivalent`
                      )}
                    </p>
                  </div>
                )}

                <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
                  {t(
                    'Untuk kreator aktif yang memproduksi konten harian di TikTok, Reels, dan YouTube Shorts.',
                    'For daily creators publishing across TikTok, Reels, and YouTube Shorts.'
                  )}
                </p>
              </div>

              <ul className="space-y-2.5 text-xs text-[#141413] pt-4 border-t border-[#E5DFD3]">
                {[
                  t('350 Kredit AI / bulan (~115 storyboard atau ~23 foto studio)', '350 AI Credits / month (~115 storyboards or ~23 studio photos)'),
                  t(`Semua ${activeCategoryCount} Kategori Konten Terbuka Penuh`, `All ${activeCategoryCount} Content Categories Unlocked`),
                  t('AI Creative Tools (Outfit 3QV, Packshot & 82 AI Image Tools)', 'AI Creative Tools (Outfit 3QV, Packshot & 82 AI Image Tools)'),
                  t('1 Brand Style Profile tersimpan di Packshot Studio', '1 Saved Brand Style Profile in Packshot Studio'),
                  t('Integrasi MCP Resmi ke ChatGPT, Claude & Gemini + API Key', 'Official MCP for ChatGPT, Claude & Gemini + API Key'),
                  t('Konektor BYOK 11 Engine Video AI & Top-Up kapan saja', 'BYOK 11 Video AI Connectors & anytime Credit Top-Ups'),
                ].map((feat, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#B85D14] shrink-0 mt-0.5" />
                    <span className="font-medium">{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Button
              variant="ink"
              size="md"
              onClick={() => navigate('/pricing')}
              icon={<ArrowRight className="w-4 h-4" />}
              className="w-full"
            >
              {t('Aktifkan Creator Pro', 'Choose Creator Pro')}
            </Button>
          </div>

          {/* Plan 3: Studio Business */}
          <div className="p-6 rounded-xl bg-white border border-[#DDD6C9] flex flex-col justify-between space-y-6">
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
                    <span className="font-display text-3xl font-bold text-[#141413]">
                      Rp {studioPriceMonthly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-[#57534E]">/ {t('bulan', 'month')}</span>
                  </div>
                ) : (
                  <div className="mt-3 tabular-nums">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-bold text-[#141413]">
                        Rp {studioPriceYearly.toLocaleString('id-ID')}
                      </span>
                      <span className="text-xs text-[#57534E]">/ {t('tahun', 'year')}</span>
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

                <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
                  {t(
                    'Untuk brand UMKM, katalog toko online multi-produk, dan tim agensi kreatif.',
                    'For e-commerce brands, multi-product catalogs, and creative agencies.'
                  )}
                </p>
              </div>

              <ul className="space-y-2.5 text-xs text-[#57534E] pt-4 border-t border-[#E5DFD3]">
                {[
                  t('1.000 Kredit AI / bulan (~330 storyboard atau ~66 foto studio)', '1,000 AI Credits / month (~330 storyboards or ~66 studio photos)'),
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
              onClick={() => navigate('/pricing')}
              icon={<ArrowRight className="w-4 h-4" />}
              className="w-full"
            >
              {t('Pilih Studio Business', 'Choose Studio Business')}
            </Button>
          </div>
        </div>
      </section>

      {/* Bottom Closing Strip */}
      <section className="px-4 sm:px-6 py-14 sm:py-16 bg-[#EFECE4] border-t border-[#DDD6C9]">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#141413] tracking-tight">
              {t('Mulai Produksi Storyboard Pertama Anda Hari Ini.', 'Build Your First Production Storyboard Today.')}
            </h2>
            <p className="text-sm text-[#57534E]">
              {t(
                'Daftar tanpa kartu kredit, unggah foto referensi karakter atau produk, dan kompilasi prompt siap render.',
                'Sign up without a credit card, lock your model or product photo, and compile camera-ready prompts.'
              )}
            </p>
          </div>
          <Button
            variant="ink"
            size="lg"
            onClick={() => navigate(user ? '/studio' : '/signup')}
            icon={<ArrowRight className="w-4 h-4" />}
            className="shrink-0"
          >
            {user ? t('Buka Studio Produksi', 'Open Studio') : t('Daftar Gratis Sekarang', 'Get Started Free')}
          </Button>
        </div>
      </section>

      {/* Editorial Footer */}
      <footer className="border-t border-[#DDD6C9] px-4 sm:px-6 py-10 bg-[#F6F4EE] text-xs text-[#57534E]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-[#CFC7B8] bg-white">
              <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="font-display font-bold text-[#141413]">Fixprom</span>
              <p className="text-xs text-[#57534E]">
                {t('Studio Ide, Visual Produk & Prompt Video AI', 'AI Storyboard, Product Visual & Video Prompt Studio')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium">
            <NavLink to={user ? '/studio' : '/signup'} className="hover:text-[#141413] transition-colors">
              {t('Buka Studio', 'Studio')}
            </NavLink>
            <NavLink to="/pricing" className="hover:text-[#141413] transition-colors">
              {t('Harga & Paket', 'Pricing')}
            </NavLink>
            <NavLink to={user ? '/byok' : '/login'} className="hover:text-[#141413] transition-colors">
              {t('Konektor BYOK', 'BYOK Connect')}
            </NavLink>
            <NavLink to="/help" className="hover:text-[#141413] transition-colors">
              {t('Bantuan & Kontak', 'Support')}
            </NavLink>
            <NavLink to="/privacy" className="hover:text-[#141413] transition-colors">
              {t('Privasi', 'Privacy')}
            </NavLink>
          </div>

          <div className="text-xs text-[#57534E]">
            © 2026 Fixprom. {t('Dirancang untuk kreator & studio visual.', 'Built for creators & visual studios.')}
          </div>
        </div>
      </footer>

      {/* Lightbox Preview Modal */}
      <Modal
        isOpen={Boolean(zoomedShowcase)}
        onClose={() => setZoomedShowcase(null)}
        title={zoomedShowcase ? (language === 'en' ? zoomedShowcase.titleEn : zoomedShowcase.titleId) : ''}
        subtitle={zoomedShowcase ? (language === 'en' ? zoomedShowcase.badgeEn : zoomedShowcase.badgeId) : ''}
        maxWidth="lg"
        surface="light"
      >
        {zoomedShowcase && (
          <div className="space-y-4">
            <div className="rounded-lg overflow-hidden border border-[#DDD6C9] bg-[#ECE8DE]">
              <img
                src={zoomedShowcase.imageUrl}
                alt={language === 'en' ? zoomedShowcase.titleEn : zoomedShowcase.titleId}
                className="w-full max-h-[65vh] object-contain mx-auto"
              />
            </div>
            <p className="text-sm text-[#57534E] leading-relaxed">
              {language === 'en' ? zoomedShowcase.descEn : zoomedShowcase.descId}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E5DFD3]">
              <Button variant="editorial-ghost" size="sm" onClick={() => setZoomedShowcase(null)}>
                {t('Tutup', 'Close')}
              </Button>
              <Button
                variant="ink"
                size="sm"
                icon={<ArrowRight className="w-3.5 h-3.5" />}
                onClick={() => {
                  const target = zoomedShowcase;
                  setZoomedShowcase(null);
                  handleOpenShowcaseTool(target);
                }}
              >
                {user ? t('Buka Tool di Studio', 'Open Tool in Studio') : t('Coba di Studio', 'Try in Studio')}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
