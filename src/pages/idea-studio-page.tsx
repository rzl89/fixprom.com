import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation, NavLink } from 'react-router-dom';
import {
  CONTENT_CATEGORIES,
  getCategoryById,
  getLocalizedCategories,
  CONTEXT_PRESETS,
  getContentArchetype,
  getArchetypeLabels,
} from '@/context-engine';
import { MODEL_CAPABILITIES } from '@/lib/model-catalog';
import { VISUAL_STYLES, getVisualStyleById } from '@/lib/visual-styles-catalog';
import { recommendVisualStyle } from '@/lib/visual-style-recommender';
import {
  BentoTile,
  Button,
  Badge,
  Input,
  Textarea,
  Select,
  Modal,
  GenerationProgressInfographic,
  ScoreInfographicCard,
  computeIdeaScoreMetrics,
} from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useProjectStore } from '@/stores/project-store';
import { useSubscriptionStore, calculateActionCredits, isPaidTier, defaultCreditsForTier } from '@/stores/subscription-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import { useAdminStore, getWebDeletedCategoryIds } from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { generateContentIdeas, developStoryFromIdea, enhanceUserIdea } from '@/lib/ai-generator';
import { SILENT_BY_DEFAULT_CATEGORIES } from '@/lib/prompt-compiler';
import { getCategoryMediaRule, normalizeReferenceLockMode } from '@/lib/flowstoryboard/category-media-rules.mjs';
import {
  getCategoryToolRecommendations,
  type RecommendedStudioTool,
} from '@/lib/category-tool-recommendations';
import { compressImageToDataUrl } from '@/lib/image-compress';
import type {
  ContentIdea,
  Platform,
  DurationRange,
  VisualStyle,
  ReferenceLockMode,
  ContextProfilePreset,
  DialogLanguage,
  DialogueMode,
} from '@/types';
import {
  Sparkles,
  Search,
  ArrowRight,
  Layers,
  Wand2,
  Clock,
  CheckCircle2,
  Info,
  Lock,
  Copy,
  Check,
  Zap,
  ShieldCheck,
  Crown,
  Upload,
  X,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react';

function buildManualIdea(params: {
  userPromptText: string;
  archetype: ReturnType<typeof getContentArchetype>;
  storyboardType: 'clip' | 'ad';
  productBrandName: string;
  duration: DurationRange;
  visualStyle: VisualStyle;
  categoryId: string;
  platform: Platform;
  targetModel: string;
  creativeFramework?: string;
  hookStyle?: string;
  globalGuidance?: string;
  productImage?: string;
  modelImage?: string;
  referenceLockMode?: ReferenceLockMode;
  productReferenceImages?: string[];
}): ContentIdea {
  const {
    userPromptText,
    archetype,
    storyboardType,
    productBrandName,
    duration,
    visualStyle,
    categoryId,
    platform,
    targetModel,
    creativeFramework,
    hookStyle,
    globalGuidance,
    productImage,
    modelImage,
    referenceLockMode,
    productReferenceImages,
  } = params;

  const isAd = storyboardType === 'ad' && archetype === 'commercial';
  const generatedTitle =
    isAd && productBrandName.trim()
      ? `${productBrandName.trim()} Commercial`
      : userPromptText.slice(0, 50) + (userPromptText.length > 50 ? '...' : '');

  const storyBeats = isAd
    ? [
        'Beat 1 (Hook): Masalah nyata konsumen langsung menarik perhatian di 3 detik pertama.',
        'Beat 2 (Reveal & Demo): Produk diperkenalkan sebagai solusi konkret lewat demonstrasi fitur.',
        'Beat 3 (Benefit): Bukti perubahan nyata dan manfaat utama dalam keseharian.',
        'Beat 4 (CTA): Penawaran dan ajakan bertindak yang ringkas.',
      ]
    : archetype === 'how_to'
    ? [
        'Beat 1 (Goal Hook): Tampilkan hasil akhir yang rapi terlebih dahulu.',
        'Beat 2 (Persiapan & Langkah Awal): Alat/bahan realistis dan proses tahap pertama.',
        'Beat 3 (Teknik Kunci): Detail momen transformasi yang mudah ditiru.',
        'Beat 4 (Hasil Akhir): Output nyata dan poin pelajaran utama.',
      ]
    : archetype === 'thought_experiment'
    ? [
        'Beat 1 (Hipotesis/Fakta): Pertanyaan atau fenomena nyata yang langsung memicu rasa ingin tahu.',
        'Beat 2 (Kondisi Awal & Pemicu): Situasi awal dan efek langsung berbasis logika nyata.',
        'Beat 3 (Kaskade Sebab-Akibat): Rantai dampak sistemik pada manusia atau lingkungan.',
        'Beat 4 (Konklusi): Wawasan nyata dan kesimpulan berbasis informasi faktual.',
      ]
    : [
        'Beat 1 (Establishing & Tokoh): Latar nyata dan situasi keseharian tokoh utama.',
        'Beat 2 (Pemicu & Eskalasi): Peristiwa nyata yang memunculkan konflik atau dilema.',
        'Beat 3 (Klimaks): Momen keputusan atau puncak emosi yang logis.',
        'Beat 4 (Resolusi): Akibat akhir dan makna cerita yang terasa manusiawi.',
      ];

  return {
    id: `idea_manual_${Date.now()}`,
    title: generatedTitle,
    hook: `[Detik 0-3] Pembuka visual: ${userPromptText.slice(0, 80)}`,
    premise: userPromptText,
    synopsis: userPromptText,
    storyBeats,
    conflict: isAd
      ? 'Hambatan atau kebutuhan nyata konsumen sebelum memakai produk'
      : 'Konflik, tantangan nyata, atau titik kritis utama dalam cerita',
    ending: isAd
      ? 'Ajakan bertindak (CTA) dan identitas brand penutup'
      : 'Resolusi logis dan dampak emosional atau pengetahuan penutup',
    estimatedDuration: duration,
    visualStyle,
    suggestedLocation: 'Latar nyata yang konsisten dengan tema cerita',
    localizationNotes: 'Format universal FlowStoryboard-Pro',
    creativeRationale: `Storyboard mandiri: ${isAd ? 'Product Commercial' : 'Cinematic Storyboard'}`,
    storyboardType: isAd ? 'ad' : 'clip',
    categoryId,
    platform,
    productBrandName: productBrandName.trim(),
    targetModel: targetModel || 'universal-neutral',
    targetAudience: 'Audiens umum & kreator konten digital',
    saved: true,
    creativeFramework,
    hookStyle,
    globalGuidance,
    productReferenceImage: productImage,
    modelReferenceImage: modelImage,
    referenceLockMode,
    productReferenceImages,
    createdAt: new Date().toISOString(),
  };
}

export const IdeaStudioPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const { language, t } = useLanguageStore();
  const { currentProject, createProject } = useProjectStore();
  const {
    subscription,
    isCategoryAccessible,
    incrementStoryboardCount,
    hasSufficientCredits,
    deductCredits,
  } = useSubscriptionStore();
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 69000);
  const isPaid = isPaidTier(subscription.tier);
  const tierDisplayName = subscription.tier === 'studio' ? 'Studio Business' : 'Creator Pro';
  const categoryVisibility = useAdminStore((s) => s.settings.categoryVisibility || {});
  const categoryDeleteRules = useAdminStore((s) => s.settings.categoryDeleteRules);
  const legacyDeletedCategoryIds = useAdminStore((s) => s.settings.deletedCategoryIds);
  const deletedCategoryIds = getWebDeletedCategoryIds(categoryDeleteRules, legacyDeletedCategoryIds);
  const activeCategoryCount = CONTENT_CATEGORIES.length - deletedCategoryIds.length;
  const proPriceLabel = `Rp ${Math.round(proPriceMonthly / 1000)}rb/bln`;

  const routeState = (location.state || {}) as { categoryId?: string; topic?: string };

  // Search & filter for categories
  const [categorySearch, setCategorySearch] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');

  // Generator form state — initialized from route state or current project if available
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(() => {
    if (routeState.categoryId && isCategoryAccessible(routeState.categoryId)) {
      return routeState.categoryId;
    }
    if (currentProject?.categoryId && isCategoryAccessible(currentProject.categoryId)) {
      return currentProject.categoryId;
    }
    return 'time-travel';
  });

  const savedStudioPrefs = (() => {
    try {
      const raw = localStorage.getItem('fixprom_user_studio_prefs');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  // ideaMode is locked to manual_input — user always types their own idea
  const ideaMode = 'manual_input' as const;
  const [commercialStoryboardType, setCommercialStoryboardType] = useState<'clip' | 'ad'>('ad');
  const [productBrandName, setProductBrandName] = useState<string>('');
  const [uploadedProductImage, setUploadedProductImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [uploadedModelImage, setUploadedModelImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [manualLockModeOverride, setManualLockModeOverride] = useState<{ catId: string; mode: ReferenceLockMode } | null>(null);
  const [bridgedToolBadge, setBridgedToolBadge] = useState<{ toolTitle: string; isFashion3qv?: boolean } | null>(null);
  const [transferredCoverAsset, setTransferredCoverAsset] = useState<{ name: string; dataUrl: string; toolTitle: string } | null>(null);
  const { startToolFromStudio, consumeTransferredAsset } = useStudioBridgeStore();
  const [selectedSubcatId, setSelectedSubcatId] = useState<string>('');
  const [platform, setPlatform] = useState<Platform>(() => savedStudioPrefs?.defaultPlatform || 'tiktok');
  const [duration, setDuration] = useState<DurationRange>(() => savedStudioPrefs?.defaultDuration || '10s');
  const [manualVisualStyle, setManualVisualStyle] = useState<{
    style: VisualStyle;
    forRecId: VisualStyle;
  } | null>(() =>
    savedStudioPrefs?.defaultVisualStyle
      ? {
          style: savedStudioPrefs.defaultVisualStyle,
          forRecId: recommendVisualStyle({
            categoryId:
              (routeState.categoryId && isCategoryAccessible(routeState.categoryId) && routeState.categoryId) ||
              (currentProject?.categoryId && isCategoryAccessible(currentProject.categoryId) && currentProject.categoryId) ||
              'time-travel',
            topic: routeState.topic || '',
          }).styleId,
        }
      : null
  );
  const [contextPreset] = useState<ContextProfilePreset>('indonesia_natural');
  const [dialogLanguage, setDialogLanguage] = useState<DialogLanguage>(() => {
    const initialCat =
      (routeState.categoryId && isCategoryAccessible(routeState.categoryId) && routeState.categoryId) ||
      (currentProject?.categoryId && isCategoryAccessible(currentProject.categoryId) && currentProject.categoryId) ||
      'time-travel';
    if (SILENT_BY_DEFAULT_CATEGORIES.has(initialCat)) return 'none';
    return savedStudioPrefs?.defaultDialogLanguage || 'indonesian';
  });
  const [manualDialogOverrideForCat, setManualDialogOverrideForCat] = useState<string | null>(null);
  const [dialogueMode, setDialogueMode] = useState<DialogueMode>(() => {
    return savedStudioPrefs?.defaultDialogueMode || 'auto';
  });
  const [additionalTheme, setAdditionalTheme] = useState(routeState.topic || '');
  const [ideaCount, setIdeaCount] = useState<number>(3);
  const [isEnhancingIdea, setIsEnhancingIdea] = useState(false);
  const [ideaEnhancedBadge, setIdeaEnhancedBadge] = useState(false);
  const [enhancedMetrics, setEnhancedMetrics] = useState<{
    viralScore: number;
    hookScore?: number;
    retentionScore?: number;
    visualFitScore?: number;
    rationale: string;
  } | null>(null);
  const [generationPhase, setGenerationPhase] = useState<'ideas' | 'enhance' | 'storyboard' | null>(null);
  const [targetModelOverride, setTargetModelOverride] = useState<string | null>(null);
  const targetModel =
    targetModelOverride ?? currentProject?.targetModel ?? savedStudioPrefs?.defaultModelId ?? 'universal-neutral';

  // Two-way reactive sync: listen to settings updates from Settings page or external events
  useEffect(() => {
    const handlePrefsUpdated = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        if (detail.defaultModelId) setTargetModelOverride(detail.defaultModelId);
        if (detail.defaultVisualStyle) {
          setManualVisualStyle({ style: detail.defaultVisualStyle, forRecId: detail.defaultVisualStyle });
        }
        if (detail.defaultPlatform) setPlatform(detail.defaultPlatform);
        if (detail.defaultDuration) setDuration(detail.defaultDuration);
        if (detail.defaultDialogLanguage) setDialogLanguage(detail.defaultDialogLanguage);
      }
    };
    window.addEventListener('fixprom:studio-prefs-updated', handlePrefsUpdated);
    return () => {
      window.removeEventListener('fixprom:studio-prefs-updated', handlePrefsUpdated);
    };
  }, []);

  // Instant Two-Way Handlers: automatically save parameter modifications to project & studio prefs
  const handleTargetModelChange = (newModelId: string) => {
    setTargetModelOverride(newModelId);
    useProjectStore.getState().updateCurrentProject({ targetModel: newModelId });
    try {
      const raw = localStorage.getItem('fixprom_user_studio_prefs');
      const current = raw ? JSON.parse(raw) : {};
      const updated = { ...current, defaultModelId: newModelId };
      localStorage.setItem('fixprom_user_studio_prefs', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('fixprom:studio-prefs-updated', { detail: updated }));
    } catch (e) {
      console.warn('Could not auto-save target model preference', e);
    }
  };

  const styleRecommendation = useMemo(
    () =>
      recommendVisualStyle({
        categoryId: selectedCategoryId,
        subcategoryId: selectedSubcatId,
        topic: additionalTheme,
      }),
    [selectedCategoryId, selectedSubcatId, additionalTheme]
  );

  const isUsingManualOverride =
    manualVisualStyle !== null && manualVisualStyle.forRecId === styleRecommendation.styleId;
  const visualStyle: VisualStyle = isUsingManualOverride
    ? manualVisualStyle.style
    : styleRecommendation.styleId;
  const isAutoRecommendedStyle = !isUsingManualOverride || visualStyle === styleRecommendation.styleId;

  const handleVisualStyleChange = (style: VisualStyle) => {
    if (style === styleRecommendation.styleId) {
      setManualVisualStyle(null);
    } else {
      setManualVisualStyle({ style, forRecId: styleRecommendation.styleId });
    }
    try {
      const raw = localStorage.getItem('fixprom_user_studio_prefs');
      const current = raw ? JSON.parse(raw) : {};
      localStorage.setItem('fixprom_user_studio_prefs', JSON.stringify({ ...current, defaultVisualStyle: style }));
    } catch {}
  };

  const handlePlatformChange = (p: Platform) => {
    setPlatform(p);
    try {
      const raw = localStorage.getItem('fixprom_user_studio_prefs');
      const current = raw ? JSON.parse(raw) : {};
      localStorage.setItem('fixprom_user_studio_prefs', JSON.stringify({ ...current, defaultPlatform: p }));
    } catch {}
  };

  const handleDurationChange = (d: DurationRange) => {
    setDuration(d);
    try {
      const raw = localStorage.getItem('fixprom_user_studio_prefs');
      const current = raw ? JSON.parse(raw) : {};
      localStorage.setItem('fixprom_user_studio_prefs', JSON.stringify({ ...current, defaultDuration: d }));
    } catch {}
  };

  const handleDialogLanguageChange = (l: DialogLanguage) => {
    setDialogLanguage(l);
    setManualDialogOverrideForCat(selectedCategoryId);
    try {
      const raw = localStorage.getItem('fixprom_user_studio_prefs');
      const current = raw ? JSON.parse(raw) : {};
      localStorage.setItem('fixprom_user_studio_prefs', JSON.stringify({ ...current, defaultDialogLanguage: l }));
    } catch {}
  };

  const handleDialogueModeChange = (m: DialogueMode) => {
    setDialogueMode(m);
    try {
      const raw = localStorage.getItem('fixprom_user_studio_prefs');
      const current = raw ? JSON.parse(raw) : {};
      localStorage.setItem('fixprom_user_studio_prefs', JSON.stringify({ ...current, defaultDialogueMode: m }));
    } catch {}
  };

  // Visual gallery & progressive disclosure state
  const [isVisualGalleryOpen, setIsVisualGalleryOpen] = useState(false);
  const [showCategoryTools, setShowCategoryTools] = useState(false);
  const [showAdvancedParams, setShowAdvancedParams] = useState(false);

  // Result state
  const [isGenerating, setIsGenerating] = useState(false);
  const [ideas, setIdeas] = useState<ContentIdea[]>([]);
  const [developingIdeaId, setDevelopingIdeaId] = useState<string | null>(null);
  const progressInfographicRef = useRef<HTMLDivElement>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const rawLocalizedCategories = getLocalizedCategories(language);
  const localizedCategories = rawLocalizedCategories.filter((cat) => !deletedCategoryIds.includes(cat.id));
  const activeCategory = (selectedCategoryId && !deletedCategoryIds.includes(selectedCategoryId)
    ? getCategoryById(selectedCategoryId, language)
    : null) || localizedCategories[0];
  const validSubcatId = activeCategory.subcategories.some((s) => s.id === selectedSubcatId)
    ? selectedSubcatId
    : activeCategory.subcategories[0]?.id || '';

  // Archetype-aware format & labels (commercial/ad strictly limited to commercial categories)
  const activeArchetype = getContentArchetype(activeCategory.id);
  const storyboardType: 'clip' | 'ad' =
    activeArchetype === 'commercial' ? commercialStoryboardType : 'clip';
  const archetypeLabels = getArchetypeLabels(activeArchetype, language as 'id' | 'en');
  const isAdOrAffiliateCategory =
    activeCategory.id === 'affiliate-marketing' ||
    activeCategory.id === 'product-story' ||
    (activeArchetype === 'commercial' && storyboardType === 'ad');
  const mediaRule = getCategoryMediaRule(activeCategory.id, isAdOrAffiliateCategory ? 'ad' : 'clip');
  const effectiveReferenceLockMode: ReferenceLockMode =
    manualLockModeOverride && manualLockModeOverride.catId === activeCategory.id
      ? manualLockModeOverride.mode
      : normalizeReferenceLockMode(mediaRule.defaultLockMode, activeCategory.id);
  const activeProductImgDataUrl = mediaRule.supportsProductUpload ? uploadedProductImage?.dataUrl : undefined;
  const activeModelImgDataUrl = mediaRule.supportsModelUpload ? uploadedModelImage?.dataUrl : undefined;
  const hasActiveVisionImages = Boolean(activeProductImgDataUrl || activeModelImgDataUrl);
  const activeStoryboardCost = hasActiveVisionImages ? 4 : 3;

  const categoryGroups = [
    'all',
    'Storytelling & Entertainment',
    'Visual & AI Creativity',
    'Education, Facts & Mystery',
    'Social & Short-form Formats',
    'How-To & Viral Knowledge',
  ];

  // Category-aware realistic placeholder examples for the autonomous custom idea / topic field
  const getCategoryIdeaPlaceholder = (
    categoryId: string,
    groupName: string,
    mode: 'ai_generate' | 'manual_input',
    lang: string
  ): string => {
    const isEn = lang === 'en';
    const byCategoryId: Record<string, { id: string; en: string }> = {
      'product-story': {
        id: 'Contoh: Pekerja komuter kulit kusam → demo serum vit-C 10 detik di cermin pagi → kulit segar cerah + promo keranjang kuning',
        en: 'Example: Tired commuter with dull skin → 10-second morning vit-C serum demo → visible glow result + limited promo CTA',
      },
      'affiliate-marketing': {
        id: 'Contoh: Review jujur blender portable setelah 30 hari dipakai anak kos, uji es batu langsung & perbandingan harga hemat',
        en: 'Example: Honest 30-day review of a portable blender in a small dorm room, live ice-crush test & value comparison',
      },
      'time-travel': {
        id: 'Contoh: Pekerja kantoran 2026 duduk di warung kopi dan bertemu dirinya versi 2016 untuk membahas pilihan karier & utang gaya hidup',
        en: 'Example: An office worker in 2026 sits in a neighborhood cafe across from their 2016 self, debating career choices and lifestyle debt',
      },
      'educational-facts': {
        id: 'Contoh: Fakta psikologi "revenge bedtime procrastination" — mengapa orang tetap scroll HP jam 2 pagi padahal besok kerja',
        en: 'Example: The psychology of "revenge bedtime procrastination" — why exhausted workers scroll at 2 AM despite early alarms',
      },
      'mystery-horror': {
        id: 'Contoh: Penjelasan ilmiah & kisah nyata di balik fenomena kelumpuhan tidur (tindihan) jam 3 pagi di kamar kos sempit',
        en: 'Example: The real science and nocturnal atmosphere behind sleep paralysis at 3 AM in a quiet apartment',
      },
      'what-if': {
        id: 'Contoh: Bagaimana jika seluruh listrik dan internet di kota besar mati total selama 72 jam — apa yang terjadi pada transaksi & logistik?',
        en: 'Example: What if a major city lost all power and internet for 72 hours — how would payments, food supply, and neighbors adapt?',
      },
      'satisfying-restoration': {
        id: 'Contoh: Restorasi kompor gas tua berkarat milik warung kaki lima hingga bersih mengilap dan menyala biru kembali',
        en: 'Example: Full mechanical restoration of a rusted street-vendor stove back to spotless condition and clean blue flame',
      },
    };

    if (byCategoryId[categoryId]) {
      return isEn ? byCategoryId[categoryId].en : byCategoryId[categoryId].id;
    }

    const byGroup: Record<string, { id: string; en: string }> = {
      'Storytelling & Entertainment': {
        id: 'Contoh: Driver ojol hujan deras menemukan dompet berisi uang SPP anak penumpang; konflik batin antara lelah bekerja dan kejujuran',
        en: 'Example: A delivery rider in heavy rain finds a wallet containing school tuition cash; an honest dilemma unfolds across 8 scenes',
      },
      'Visual & AI Creativity': {
        id: 'Contoh: Transformasi sudut pasar tradisional Indonesia dari tahun 1975 ke 2026 dengan aktivitas pedagang dan detail arsitektur nyata',
        en: 'Example: Visual transformation of a neighborhood street market from 1975 to 2026 showing real daily craft and architecture',
      },
      'Education, Facts & Mystery': {
        id: 'Contoh: Mengapa suara di ruang anechoic paling sunyi di dunia bisa membuat detak jantung terdengar keras — penjelasan fisika & psikologi',
        en: 'Example: Why the world’s quietest anechoic chamber amplifies your own heartbeat — real acoustics and perception explained',
      },
      'Social & Short-form Formats': {
        id: 'Contoh: Kebiasaan kucing duduk tepat di depan pintu kos 5 menit sebelum pemiliknya pulang kerja berdasarkan kepekaan rutinitas harian',
        en: 'Example: Why a house cat waits by the door exactly 5 minutes before its owner returns home from work',
      },
      'How-To & Viral Knowledge': {
        id: 'Contoh: Cara membuat kompos dapur tanpa bau di balkon apartemen sempit hanya pakai ember bekas dan serbuk kayu dalam 7 hari',
        en: 'Example: How to make odor-free kitchen compost on a small apartment balcony using a bucket and sawdust in 7 days',
      },
    };

    const fallback = byGroup[groupName] || byGroup['Storytelling & Entertainment'];
    if (mode === 'manual_input') {
      return isEn
        ? `Write your own concept/scene flow independently. ${fallback.en}`
        : `Tulis ide cerita atau urutan adegan versi Anda sendiri. ${fallback.id}`;
    }
    return isEn ? fallback.en : fallback.id;
  };

  const filteredCategories = localizedCategories.filter((cat) => {
    const matchGroup = selectedGroupId === 'all' || cat.group === selectedGroupId || (cat.groupEn && cat.groupEn === selectedGroupId);
    const matchSearch =
      categorySearch === '' ||
      cat.name.toLowerCase().includes(categorySearch.toLowerCase()) ||
      cat.description.toLowerCase().includes(categorySearch.toLowerCase());
    return matchGroup && matchSearch;
  });

  useEffect(() => {
    if (categoryVisibility[selectedCategoryId]?.studio || deletedCategoryIds.includes(selectedCategoryId)) {
      const firstVisible = localizedCategories.find(
        (cat) => !categoryVisibility[cat.id]?.studio && isCategoryAccessible(cat.id)
      ) || localizedCategories.find((cat) => !categoryVisibility[cat.id]?.studio) || localizedCategories[0];
      if (firstVisible && firstVisible.id !== selectedCategoryId) {
        setSelectedCategoryId(firstVisible.id);
        setSelectedSubcatId(firstVisible.subcategories[0]?.id || '');
      }
    }
  }, [categoryVisibility, deletedCategoryIds, selectedCategoryId, localizedCategories, isCategoryAccessible]);

  const handleCopyHook = async (idea: ContentIdea) => {
    try {
      await navigator.clipboard.writeText(idea.hook);
      setCopiedKey(`hook_${idea.id}`);
      showToast({
        type: 'info',
        title: 'Hook Tersalin',
        message: 'Hook 1-3 detik berhasil disalin ke clipboard.',
      });
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // fallback
    }
  };

  const handleCopyFullIdea = async (idea: ContentIdea) => {
    try {
      const formatted = `=== ${idea.title.toUpperCase()} ===
Format: ${idea.visualStyle} | Durasi: ${idea.estimatedDuration}
Kategori: ${activeCategory.name} (${archetypeLabels.badge})

HOOK:
${idea.hook}

${archetypeLabels.primaryLabel.toUpperCase()}:
${idea.premise}

${archetypeLabels.secondaryLabel.toUpperCase()}:
${idea.synopsis}

${archetypeLabels.beatsLabel.toUpperCase()}:
${idea.storyBeats.map((b) => `• ${b}`).join('\n')}

${archetypeLabels.endingLabel.toUpperCase()}:
${idea.ending}

LOKASI & SETTING:
${idea.suggestedLocation}

CATATAN LOKALISASI:
${idea.localizationNotes}`;

      await navigator.clipboard.writeText(formatted);
      setCopiedKey(`full_${idea.id}`);
      showToast({
        type: 'info',
        title: 'Ide Lengkap Tersalin',
        message: 'Seluruh struktur ide dan story beats berhasil disalin.',
      });
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // fallback
    }
  };

  const ideasResultRef = useRef<HTMLElement | null>(null);

  const handleGenerateIdeas = async (modeOverride?: 'ai_generate' | 'manual_input') => {
    const activeIdeaMode = modeOverride ?? ideaMode;
    if (categoryVisibility[selectedCategoryId]?.studio) {
      showToast({
        type: 'warning',
        title: t('Sedang Maintenance', 'Under Maintenance'),
        message: t(
          `Kategori "${activeCategory.name}" sedang dalam perbaikan sementara. Silakan pilih kategori lain.`,
          `Category "${activeCategory.name}" is currently under maintenance. Please choose another category.`
        ),
      });
      return;
    }
    // Check Free Trial category access
    if (!isCategoryAccessible(selectedCategoryId)) {
      showToast({
        type: 'warning',
        title: 'Fitur Eksklusif Creator Pro',
        message: `Fitur ini eksklusif Creator Pro — ${proPriceLabel}. Kategori "${activeCategory.name}" terbuka penuh di paket Creator Pro.`,
      });
      navigate('/pricing');
      return;
    }

    const inputWords = additionalTheme.trim().split(/\s+/).filter(Boolean).length;
    // Murni 1 ide = 1 kredit (1–5 kredit sesuai dropdown jumlah ide)
    const clampedIdeaCount = Math.min(Math.max(ideaCount, 1), 5);
    const ideaCreditsCost = clampedIdeaCount;

    // Check Credits
    if (!hasSufficientCredits(ideaCreditsCost)) {
      showToast({
        type: 'warning',
        title: t('Saldo Kredit Tidak Mencukupi', 'Insufficient Credits'),
        message: isPaid
          ? t(
              'Saldo kredit Anda tidak mencukupi untuk aksi ini. Silakan Top-Up kredit tambahan untuk melanjutkan.',
              'Not enough credits for this action. Please top up your credit balance to continue.'
            )
          : t(
              'Kuota kredit Free Trial Anda telah habis. Tingkatkan ke Creator Pro atau Studio Business untuk melanjutkan.',
              'Your Free Trial credits are exhausted. Upgrade to Creator Pro or Studio Business to continue.'
            ),
      });
      navigate('/pricing');
      return;
    }

    setIsGenerating(true);
    setGenerationPhase('ideas');
    try {
      const generated = await generateContentIdeas({
        projectId: currentProject?.id,
        categoryId: selectedCategoryId,
        subcategoryId: validSubcatId,
        platform,
        duration,
        visualStyle,
        contextProfile: CONTEXT_PRESETS[contextPreset],
        dialogLanguage,
        dialogueMode,
        trendApproach: 'trend_first',
        additionalTheme: additionalTheme.trim(),
        targetAudience: 'Audiens umum & kreator konten digital',
        ideaCount: clampedIdeaCount,
        storyboardType,
        ideaMode: activeIdeaMode,
        productBrandName: productBrandName.trim(),
        targetModel,
        creativeFramework: activeCategory.creativeFramework,
        hookStyle: activeCategory.hookStyle,
        globalGuidance: activeCategory.globalGuidance,
        productImage: activeProductImgDataUrl,
        modelImage: activeModelImgDataUrl,
        referenceLockMode: effectiveReferenceLockMode,
        productReferenceImages: [activeProductImgDataUrl, activeModelImgDataUrl].filter(Boolean) as string[],
      });

      setIdeas(generated);

      // Deduct credits atomically (1 ide = 1 kredit)
      await deductCredits(ideaCreditsCost, 'generate_ideas', {
        wordCount: inputWords,
      });

      showToast({
        type: 'success',
        title: `${generated.length} Ide Berhasil Dihasilkan!`,
        message: `Kategori: ${activeCategory.name} dengan profil ${CONTEXT_PRESETS[contextPreset].name}. (-${ideaCreditsCost} Kredit AI)`,
      });

      setTimeout(() => {
        ideasResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Menghasilkan Ide',
        message: err.message || 'Terjadi kesalahan pada engine generator.',
      });
    } finally {
      setIsGenerating(false);
      setGenerationPhase(null);
    }
  };

  const handleDevelopIdea = async (idea: ContentIdea) => {
    const ideaWords = `${idea.title} ${idea.hook} ${idea.premise} ${idea.synopsis}`.split(/\s+/).filter(Boolean).length;
    const creditCalculation = calculateActionCredits('generate_storyboard', ideaWords, {
      hasVisionImages: hasActiveVisionImages,
    });
    const storyboardCost = creditCalculation.totalCost;

    // Check Credits
    if (!hasSufficientCredits(storyboardCost)) {
      showToast({
        type: 'warning',
        title: t('Saldo Kredit Tidak Mencukupi', 'Insufficient Credits'),
        message: isPaid
          ? t(
              'Saldo kredit Anda tidak mencukupi untuk menyusun storyboard ini. Silakan Top-Up kredit tambahan.',
              'Not enough credits to develop this storyboard. Please top up your credit balance.'
            )
          : t(
              'Kuota kredit Free Trial Anda telah habis. Tingkatkan ke Creator Pro atau Studio Business untuk menyusun storyboard penuh.',
              'Your Free Trial credits are exhausted. Upgrade to Creator Pro or Studio Business to continue.'
            ),
      });
      navigate('/pricing');
      return;
    }

    setDevelopingIdeaId(idea.id);
    setGenerationPhase('storyboard');
    setTimeout(() => {
      progressInfographicRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
    try {
      // 1. Ensure project exists or create one
      let proj = currentProject;
      if (!proj) {
        proj = createProject(idea.title, idea.categoryId, contextPreset);
      }

      // 2. Generate Storyboard scenes, Character Bible & World Bible with model & language alignment
      const isAdOrAffiliate =
        idea.categoryId === 'affiliate-marketing' ||
        idea.categoryId === 'product-story' ||
        (getContentArchetype(idea.categoryId) === 'commercial' && (idea.storyboardType === 'ad' || storyboardType === 'ad'));
      const sceneCount = isAdOrAffiliate ? 9 : 8;
      const activeModel = targetModel || proj?.targetModel || savedStudioPrefs?.defaultModelId || 'universal-neutral';
      const developed = await developStoryFromIdea(
        idea,
        sceneCount,
        activeModel,
        dialogLanguage,
        {
          platform,
          visualStyle,
          duration,
          storyboardType,
          productBrandName: productBrandName.trim(),
          targetAudience: 'Audiens umum & kreator konten digital',
          customTopic: additionalTheme.trim(),
          creativeFramework: idea.creativeFramework || activeCategory.creativeFramework,
          hookStyle: idea.hookStyle || activeCategory.hookStyle,
          globalGuidance: idea.globalGuidance || activeCategory.globalGuidance,
          includeVoiceoverInVideo: dialogLanguage !== 'none',
          dialogueMode: idea.dialogueMode || dialogueMode,
          productImage: activeProductImgDataUrl,
          modelImage: activeModelImgDataUrl,
          referenceLockMode: effectiveReferenceLockMode,
        }
      );

      const attachedRefList = [activeProductImgDataUrl, activeModelImgDataUrl].filter(Boolean) as string[];

      // 3. Save to store atomically (overwriting old scenes & characters from previous storyboard)
      useProjectStore.getState().updateCurrentProject({
        name: idea.title,
        categoryId: idea.categoryId,
        targetModel: activeModel,
        platform,
        includeVoiceoverInVideo: dialogLanguage !== 'none',
        modelReferenceImage: activeModelImgDataUrl,
        modelReferenceName: activeModelImgDataUrl ? uploadedModelImage?.name : undefined,
        productReferenceImage: activeProductImgDataUrl,
        productReferenceName: activeProductImgDataUrl ? uploadedProductImage?.name : undefined,
        referenceLockMode: effectiveReferenceLockMode,
        productReferenceImages: attachedRefList.length > 0 ? attachedRefList : undefined,
        selectedIdea: {
          ...idea,
          platform,
          visualStyle,
          estimatedDuration: duration,
          storyboardType,
          productBrandName: productBrandName.trim(),
          targetModel: activeModel,
          modelReferenceImage: activeModelImgDataUrl,
          productReferenceImage: activeProductImgDataUrl,
          referenceLockMode: effectiveReferenceLockMode,
          productReferenceImages: attachedRefList.length > 0 ? attachedRefList : undefined,
        },
        creativeFramework: idea.creativeFramework || activeCategory.creativeFramework,
        hookStyle: idea.hookStyle || activeCategory.hookStyle,
        globalGuidance: idea.globalGuidance || activeCategory.globalGuidance,
        characters: developed.characters,
        worldBible: developed.worldBible,
        scenes: developed.scenes,
        masterStoryboardImagePrompt: developed.imagePromptJson,
        masterStoryboardVideoPrompt: developed.videoPromptJson,
        storyboardPlanSummary: developed.planSummary,
        storyboardValidationReport: developed.validationReport,
        publishingPack: developed.publishingPack,
      });

      // 4. Increment usage counter & deduct credits with audit metadata
      incrementStoryboardCount();
      await deductCredits(storyboardCost, 'generate_storyboard', {
        wordCount: ideaWords,
        isExtended: creditCalculation.isExtended,
      });

      showToast({
        type: 'success',
        title: 'Storyboard Siap di Production Desk!',
        message: `${isAdOrAffiliate ? '9-Panel Commercial Grid' : '8-Panel Infographic Storyboard'}, Video Prompt, dan Karakter telah siap diproduksi. (-${storyboardCost} Kredit AI)`,
      });

      // 5. Navigate to Prompt Desk
      navigate('/prompt-desk');
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Menyusun Storyboard',
        message: err.message,
      });
    } finally {
      setDevelopingIdeaId(null);
      setGenerationPhase(null);
    }
  };

  const handleDevelopManualIdea = async () => {
    const userPromptText = additionalTheme.trim();
    if (!userPromptText) {
      showToast({
        type: 'warning',
        title: 'Naskah / Ide Masih Kosong',
        message: 'Silakan tuliskan naskah cerita, ide adegan, atau konsep iklan produk Anda.',
      });
      return;
    }

    const inputWords = userPromptText.split(/\s+/).filter(Boolean).length;
    const creditCalculation = calculateActionCredits('generate_storyboard', inputWords, {
      hasVisionImages: hasActiveVisionImages,
    });
    const storyboardCost = creditCalculation.totalCost;

    if (!hasSufficientCredits(storyboardCost)) {
      showToast({
        type: 'warning',
        title: t('Saldo Kredit Tidak Mencukupi', 'Insufficient Credits'),
        message: isPaid
          ? t(
              'Saldo kredit Anda tidak mencukupi untuk menyusun storyboard ini. Silakan Top-Up kredit tambahan.',
              'Not enough credits to develop this storyboard. Please top up your credit balance.'
            )
          : t(
              'Kuota kredit Free Trial Anda telah habis. Tingkatkan ke Creator Pro atau Studio Business untuk menyusun storyboard penuh.',
              'Your Free Trial credits are exhausted. Upgrade to Creator Pro or Studio Business to continue.'
            ),
      });
      navigate('/pricing');
      return;
    }

    setIsGenerating(true);
    setGenerationPhase('storyboard');
    try {
      const manualIdea = buildManualIdea({
        userPromptText,
        archetype: activeArchetype,
        storyboardType,
        productBrandName,
        duration,
        visualStyle,
        categoryId: activeCategory.id,
        platform,
        targetModel,
        creativeFramework: activeCategory.creativeFramework,
        hookStyle: activeCategory.hookStyle,
        globalGuidance: activeCategory.globalGuidance,
        productImage: activeProductImgDataUrl,
        modelImage: activeModelImgDataUrl,
        referenceLockMode: effectiveReferenceLockMode,
        productReferenceImages: [activeProductImgDataUrl, activeModelImgDataUrl].filter(Boolean) as string[],
      });

      let proj = currentProject;
      if (!proj) {
        proj = createProject(manualIdea.title, activeCategory.id, contextPreset);
      }

      const isAdOrAffiliate =
        activeCategory.id === 'affiliate-marketing' ||
        activeCategory.id === 'product-story' ||
        (activeArchetype === 'commercial' && storyboardType === 'ad');
      const sceneCount = isAdOrAffiliate ? 9 : 8;
      const activeModel = targetModel || proj?.targetModel || savedStudioPrefs?.defaultModelId || 'universal-neutral';
      const developed = await developStoryFromIdea(
        manualIdea,
        sceneCount,
        activeModel,
        dialogLanguage,
        {
          platform,
          visualStyle,
          duration,
          storyboardType,
          productBrandName: productBrandName.trim(),
          targetAudience: 'Audiens umum & kreator konten digital',
          customTopic: userPromptText,
          creativeFramework: activeCategory.creativeFramework,
          hookStyle: activeCategory.hookStyle,
          globalGuidance: activeCategory.globalGuidance,
          includeVoiceoverInVideo: dialogLanguage !== 'none',
          dialogueMode,
          productImage: activeProductImgDataUrl,
          modelImage: activeModelImgDataUrl,
          referenceLockMode: effectiveReferenceLockMode,
        }
      );

      const manualAttachedRefs = [activeProductImgDataUrl, activeModelImgDataUrl].filter(Boolean) as string[];

      useProjectStore.getState().updateCurrentProject({
        name: manualIdea.title,
        categoryId: activeCategory.id,
        targetModel: activeModel,
        platform,
        includeVoiceoverInVideo: dialogLanguage !== 'none',
        modelReferenceImage: activeModelImgDataUrl,
        modelReferenceName: activeModelImgDataUrl ? uploadedModelImage?.name : undefined,
        productReferenceImage: activeProductImgDataUrl,
        productReferenceName: activeProductImgDataUrl ? uploadedProductImage?.name : undefined,
        referenceLockMode: effectiveReferenceLockMode,
        productReferenceImages: manualAttachedRefs.length > 0 ? manualAttachedRefs : undefined,
        selectedIdea: {
          ...manualIdea,
          modelReferenceImage: activeModelImgDataUrl,
          productReferenceImage: activeProductImgDataUrl,
          referenceLockMode: effectiveReferenceLockMode,
          productReferenceImages: manualAttachedRefs.length > 0 ? manualAttachedRefs : undefined,
        },
        creativeFramework: activeCategory.creativeFramework,
        hookStyle: activeCategory.hookStyle,
        globalGuidance: activeCategory.globalGuidance,
        characters: developed.characters,
        worldBible: developed.worldBible,
        scenes: developed.scenes,
        masterStoryboardImagePrompt: developed.imagePromptJson,
        masterStoryboardVideoPrompt: developed.videoPromptJson,
        storyboardPlanSummary: developed.planSummary,
        storyboardValidationReport: developed.validationReport,
        publishingPack: developed.publishingPack,
      });

      incrementStoryboardCount();
      await deductCredits(storyboardCost, 'generate_storyboard', {
        wordCount: inputWords,
        isExtended: creditCalculation.isExtended,
      });

      showToast({
        type: 'success',
        title: 'Storyboard Berhasil Disusun!',
        message: `${isAdOrAffiliate ? '9-Panel Commercial Grid' : '8-Panel Cinematic Storyboard'} dan Video Prompt telah siap. (-${storyboardCost} Kredit AI)`,
      });

      navigate('/prompt-desk');
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Menyusun Storyboard',
        message: err.message || 'Terjadi kesalahan pada engine storyboard.',
      });
    } finally {
      setIsGenerating(false);
      setGenerationPhase(null);
    }
  };

  // Consume 1-click transferred image from Outfit 3QV, Packshot Studio, or 80 AI Image Tools
  useEffect(() => {
    const asset = consumeTransferredAsset();
    if (!asset) return;

    const targetCat = getCategoryById(asset.categoryId);
    if (targetCat && isCategoryAccessible(targetCat.id)) {
      setSelectedCategoryId(targetCat.id);
      setSelectedSubcatId(targetCat.subcategories[0]?.id || '');
    }
    if (asset.categoryId === 'product-story' || asset.categoryId === 'affiliate-marketing') {
      setCommercialStoryboardType('ad');
    }

    const isCommercialTransferred =
      asset.categoryId === 'product-story' || asset.categoryId === 'affiliate-marketing';
    const rule = getCategoryMediaRule(asset.categoryId, isCommercialTransferred ? 'ad' : 'clip');
    if (asset.targetSlot === 'product' && rule.supportsProductUpload) {
      setUploadedProductImage({ name: asset.fileName, dataUrl: asset.dataUrl });
      setBridgedToolBadge({ toolTitle: asset.toolTitle, isFashion3qv: asset.isFashion3qv });
    } else if (rule.supportsModelUpload) {
      setUploadedModelImage({ name: asset.fileName, dataUrl: asset.dataUrl });
      setBridgedToolBadge({ toolTitle: asset.toolTitle, isFashion3qv: false });
    } else {
      setTransferredCoverAsset({
        name: asset.fileName,
        dataUrl: asset.dataUrl,
        toolTitle: asset.toolTitle,
      });
    }

    showToast({
      type: 'success',
      title: t('Gambar Berhasil Dipasang ke Storyboard!', 'Image Attached to Storyboard!'),
      message: `${asset.toolTitle} siap digunakan pada kategori ${targetCat?.name || asset.categoryId}.`,
    });

    setTimeout(() => {
      document.getElementById('idea-generator-form')?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  }, [consumeTransferredAsset, isCategoryAccessible, showToast, t]);

  const categoryToolBundle = useMemo(
    () => getCategoryToolRecommendations(selectedCategoryId, language),
    [selectedCategoryId, language]
  );

  const handleLaunchCategoryTool = (tool: RecommendedStudioTool) => {
    startToolFromStudio({
      source: 'studio',
      categoryId: activeCategory.id,
      categoryName: activeCategory.name,
      targetSlot: tool.targetSlot,
      brief: additionalTheme.trim(),
      productBrandName: productBrandName.trim(),
      isFashion3qv: Boolean(tool.isFashion3qv),
    });
    const url = tool.toolId
      ? `/tools?tab=${tool.studioTab}&tool=${encodeURIComponent(tool.toolId)}`
      : `/tools?tab=${tool.studioTab}`;
    navigate(url);
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Studio Header (Matte Darkroom, Zero Eyebrow Pill) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 sm:p-6 rounded-xl bg-[#131316] border border-white/[0.08]">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-100">
            {t('Pusat Produksi Ide, Katalog Produk & Storyboard Video AI', 'AI Content Ideas, Product Catalog & Storyboard Hub')}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            {t(
              `Pilih dari ${activeCategoryCount} kategori konten video pendek, rancang storyboard multi-adegan siap produksi, atau buka studio visual untuk fashion, packshot produk, dan 80 AI Image Tools.`,
              `Choose from ${activeCategoryCount} short-form categories, compile multi-scene storyboards, or launch dedicated studios for fashion, product packshots, and 80 AI Image Tools.`
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <NavLink
            to="/pricing"
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#18181D] hover:bg-[#1E1E24] border border-white/[0.1] text-xs font-semibold text-zinc-200 transition-colors tabular-nums"
            title={t('Klik untuk melihat kuota kredit atau beli paket', 'Click to view credit balance or plans')}
          >
            <Zap className="w-3.5 h-3.5 text-[#E59A23]" />
            <span>
              {t('Saldo:', 'Balance:')} {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)}{' '}
              {t('Kredit', 'Credits')}
            </span>
          </NavLink>
          <Button
            variant="primary"
            size="md"
            icon={<Wand2 className="w-4 h-4 text-[#111110]" />}
            onClick={() => {
              const el = document.getElementById('idea-generator-form');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            {t('Mulai Buat Storyboard', 'Create Storyboard')}
          </Button>
        </div>
      </div>

      {/* Quick Studio Launcher Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => {
            document.getElementById('idea-generator-form')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="p-4 rounded-xl bg-[#131316] border border-[#E59A23]/35 hover:border-[#E59A23]/70 text-left transition-colors duration-150 active:scale-[0.98] cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[#E59A23]/12 text-[#F2B249] border border-[#E59A23]/25 tabular-nums">
              {t(`${activeCategoryCount} Kategori`, `${activeCategoryCount} Categories`)}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#E59A23] group-hover:translate-x-0.5 transition-transform" />
          </div>
          <h4 className="font-display text-sm font-bold text-zinc-100">
            {t('Storyboard Video AI', 'AI Video Storyboard')}
          </h4>
          <p className="text-xs text-zinc-400 mt-1">
            {t('Susun ide hook & 8–9 panel adegan siap render (~3–4 Kredit)', 'Build hooks & 8–9 scene panels ready for render (~3–4 Credits)')}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/tools?tab=fashion_3qv')}
          className="p-4 rounded-xl bg-[#131316] border border-white/[0.08] hover:border-white/[0.2] text-left transition-colors duration-150 active:scale-[0.98] cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-sky-500/12 text-sky-300 border border-sky-500/25">
              {isPaid ? t('Terbuka', 'Unlocked') : 'Pro'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-sky-300 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <h4 className="font-display text-sm font-bold text-zinc-100">
            Outfit 3 Quarter View
          </h4>
          <p className="text-xs text-zinc-400 mt-1">
            {t('Gabungkan wajah model & busana menjadi katalog 3 sudut (15 Kredit)', 'Combine model face & outfit into a 3-angle sheet (15 Credits)')}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/tools?tab=packshot_studio')}
          className="p-4 rounded-xl bg-[#131316] border border-white/[0.08] hover:border-white/[0.2] text-left transition-colors duration-150 active:scale-[0.98] cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-emerald-500/12 text-emerald-300 border border-emerald-500/25">
              {isPaid ? t('Terbuka', 'Unlocked') : 'Pro'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-emerald-300 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <h4 className="font-display text-sm font-bold text-zinc-100">
            Product Packshot Studio
          </h4>
          <p className="text-xs text-zinc-400 mt-1">
            {t('Foto katalog produk komersial 6 preset + Vision QA (15–40 Kredit)', 'Commercial product photos with 6 presets + Vision QA (15–40 Credits)')}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/tools?tab=nano_banana_studio')}
          className="p-4 rounded-xl bg-[#131316] border border-white/[0.08] hover:border-white/[0.2] text-left transition-colors duration-150 active:scale-[0.98] cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-white/[0.06] text-zinc-300 border border-white/[0.1] tabular-nums">
              80 Tools
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#F2B249] group-hover:translate-x-0.5 transition-transform" />
          </div>
          <h4 className="font-display text-sm font-bold text-zinc-100">
            AI Image Tools
          </h4>
          <p className="text-xs text-zinc-400 mt-1">
            {t('80 tools spesialis fotografi, 3D, kuliner, poster & UI (15–40 Kredit)', '80 specialized photo, 3D, culinary, poster & UI tools (15–40 Credits)')}
          </p>
        </button>
      </div>

      {/* Clean Upgrade Notice Banner when Free Trial is exhausted */}
      {subscription.tier === 'free' && (subscription.status === 'expired' || (subscription.creditsBalance ?? 0) <= 0) && (
        <div className="p-4 rounded-xl border border-[#E59A23]/30 bg-[#181410] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#E59A23]/15 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4 text-[#E59A23]" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-white">
                {t('Kuota Free Trial Telah Habis', 'Free Trial Quota Reached')}
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed max-w-2xl">
                {t(
                  'Tingkatkan paket ke Creator Pro atau Studio Business untuk membuka seluruh kategori konten, studio gambar AI, dan kuota kredit bulanan penuh.',
                  'Upgrade to Creator Pro or Studio Business to unlock all content categories, AI image studios, and full monthly credits.'
                )}
              </p>
            </div>
          </div>
          <NavLink
            to="/pricing"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E59A23] hover:bg-[#EEAA36] text-[#111110] text-xs font-semibold shrink-0 transition-colors"
          >
            <Crown className="w-3.5 h-3.5" />
            {t('Lihat Paket Langganan', 'View Plans')}
          </NavLink>
        </div>
      )}

      {/* 1. Category Selection Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-semibold text-zinc-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>
                  {t('1. Pilih Kategori Konten', '1. Select Content Category')} ({activeCategoryCount}{' '}
                  {t('Kategori', 'Categories')})
                </span>
              </h3>
              {!isPaid ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] font-medium text-amber-300">
                  <Zap className="w-3 h-3 text-amber-400 fill-amber-400" />
                  Free Trial: 3 Kategori Aktif • Saldo: {subscription.creditsBalance ?? 20} Kredit
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-medium text-emerald-300">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  {tierDisplayName}: {activeCategoryCount} Kategori Aktif • Saldo: {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)} Kredit
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              {isPaid
                ? 'Seluruh ' + activeCategoryCount + ' kategori terbuka dengan alur cerita dan gaya hook spesifik.'
                : 'Free Trial membuka 3 kategori unggulan. Upgrade ke Creator Pro atau Studio Business untuk membuka seluruh ' + activeCategoryCount + ' kategori.'}
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="w-full sm:w-64">
              <Input
                placeholder={t('Cari kategori...', 'Search categories...')}
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
                icon={<Search className="w-3.5 h-3.5" />}
              />
            </div>
          </div>
        </div>

        {/* Category Group Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {categoryGroups.map((g) => (
            <button
              key={g}
              onClick={() => setSelectedGroupId(g)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedGroupId === g
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-zinc-900/60 text-zinc-400 hover:text-zinc-200 border border-white/5'
              }`}
            >
              {g === 'all' ? t('Semua Kategori', 'All Categories') : g}
            </button>
          ))}
        </div>

        {/* Pro Banner for Free Trial Users */}
        {!isPaid && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs">
            <div className="flex items-center gap-2 text-zinc-300">
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong className="text-amber-300">Mulai {proPriceLabel} di Creator Pro.</strong> Buka seluruh {activeCategoryCount} kategori konten, AI Creative Tools, dan konektor BYOK video.
              </span>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/pricing')}
              className="shrink-0"
            >
              Lihat Paket
            </Button>
          </div>
        )}

        {/* Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 max-h-[520px] overflow-y-auto p-1 pr-2">
          {filteredCategories.map((cat) => {
            const isSelected = selectedCategoryId === cat.id;
            const isAccessible = isCategoryAccessible(cat.id);
            const isMaintenance = Boolean(categoryVisibility[cat.id]?.studio);
            return (
              <div
                key={cat.id}
                onClick={() => {
                  if (isMaintenance) {
                    showToast({
                      type: 'warning',
                      title: t('Sedang Maintenance', 'Under Maintenance'),
                      message: t(
                        `Kategori "${cat.name}" sedang dalam perbaikan sementara dan tidak dapat dipilih saat ini.`,
                        `Category "${cat.name}" is currently under maintenance and temporarily locked.`
                      ),
                    });
                    return;
                  }
                  if (!isAccessible) {
                    showToast({
                      type: 'warning',
                      title: 'Fitur Eksklusif Creator Pro',
                      message: `Fitur ini eksklusif Creator Pro — ${proPriceLabel}. Kategori "${cat.name}" terbuka penuh di paket Creator Pro.`,
                    });
                    return;
                  }
                  setSelectedCategoryId(cat.id);
                  setSelectedSubcatId(cat.subcategories[0]?.id || '');
                  if (manualDialogOverrideForCat !== cat.id) {
                    if (SILENT_BY_DEFAULT_CATEGORIES.has(cat.id)) {
                      setDialogLanguage('none');
                    } else {
                      const prefLang = savedStudioPrefs?.defaultDialogLanguage;
                      setDialogLanguage(prefLang && prefLang !== 'none' ? prefLang : 'indonesian');
                    }
                  }
                  // ideaMode locked to manual_input — no ideaCount needed
                }}
              className={`p-3 rounded-xl border text-left transition-colors duration-150 flex flex-col justify-between group overflow-hidden ${
                  isMaintenance
                    ? 'bg-[#0E0E12] border-rose-500/25 opacity-65 cursor-not-allowed'
                    : !isAccessible
                    ? 'bg-[#111115] border-white/[0.06] opacity-70 hover:opacity-100 hover:border-[#E59A23]/30 cursor-pointer'
                    : isSelected
                    ? 'bg-[#191920] border-[#E59A23]/75 ring-1 ring-[#E59A23]/30 cursor-pointer'
                    : 'bg-[#131316] border-white/[0.08] hover:border-white/[0.2] hover:bg-[#17171C] cursor-pointer'
                }`}
              >
                <div>
                  {cat.thumbnailUrl && (
                    <div className="relative aspect-video rounded-lg overflow-hidden mb-2.5 bg-black/50 border border-white/5">
                      <img
                        src={cat.thumbnailUrl}
                        alt={cat.name}
                        loading="lazy"
                        className={`w-full h-full object-cover transition-transform duration-300 ease-out ${isMaintenance ? 'grayscale opacity-50' : 'group-hover:scale-105'}`}
                      />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[8.5px] font-mono font-medium bg-black/80 text-amber-300 border border-white/10 backdrop-blur-xs">
                        {cat.group ? cat.group.split(' ')[0] : 'General'}
                      </span>
                      {isMaintenance ? (
                        <span className="absolute top-1.5 right-1.5 flex items-center gap-1 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-rose-950/90 text-rose-300 border border-rose-500/40 backdrop-blur-xs">
                          <Lock className="w-2.5 h-2.5 text-rose-400" />
                          {t('Sedang Maintenance', 'Maintenance')}
                        </span>
                      ) : !isAccessible && (
                        <span className="absolute top-1.5 right-1.5 flex items-center gap-1 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-black/80 text-amber-400 border border-amber-500/30 backdrop-blur-xs">
                          <Lock className="w-2.5 h-2.5 text-amber-400" />
                          PRO
                        </span>
                      )}
                      {isSelected && isAccessible && !isMaintenance && (
                        <span className="absolute top-1.5 right-1.5 p-1 rounded-full bg-amber-500 text-black">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-semibold text-zinc-200 line-clamp-1 group-hover:text-amber-300 transition-colors">
                        {cat.name}
                      </span>
                      {!cat.thumbnailUrl && isSelected && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      {!cat.thumbnailUrl && !isAccessible && (
                        <span className="flex items-center gap-1 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-white/10 shrink-0">
                          <Lock className="w-2.5 h-2.5 text-amber-400" />
                          PRO
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">
                      {isMaintenance
                        ? t('Sedang dalam perbaikan sementara dan terkunci.', 'Currently under maintenance and temporarily locked.')
                        : cat.description}
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-zinc-400 font-mono">
                  <span>{cat.subcategories.length} {t('subkategori', 'subcategories')}</span>
                  <span className="text-amber-400/80">{cat.group.split(' ')[0]}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Active Category Creative Logic Inspector + Progressive Disclosure Visual Tools */}
      <BentoTile className="p-5 border-white/[0.08] bg-[#131316] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            {activeCategory.thumbnailUrl && (
              <img
                src={activeCategory.thumbnailUrl}
                alt={activeCategory.name}
                className="w-16 h-16 rounded-lg object-cover border border-white/[0.1] shrink-0"
              />
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-display text-base font-bold text-zinc-100">{activeCategory.name}</h4>
                <Badge variant="amber">{activeCategory.group}</Badge>
              </div>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{activeCategory.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap shrink-0">
            <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-mono tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#E59A23]" />
              <span>{activeCategory.suggestedDuration.join(', ')}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowCategoryTools((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E59A23]" />
              <span>
                {showCategoryTools || categoryToolBundle.isCommercial
                  ? t('Sembunyikan Tool Visual', 'Hide Visual Tools')
                  : t('Rekomendasi AI Visual Tools', 'Recommended Visual Tools')}
              </span>
              {showCategoryTools || categoryToolBundle.isCommercial ? (
                <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              )}
            </button>
          </div>
        </div>

        {(showCategoryTools || categoryToolBundle.isCommercial) && (
          <div className="space-y-3 pt-3 border-t border-white/[0.07]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div>
                <div className="text-xs font-semibold text-zinc-200">{categoryToolBundle.headline}</div>
                <p className="text-xs text-zinc-400 mt-0.5">{categoryToolBundle.subheadline}</p>
              </div>
              <Badge variant="emerald">{t('1-Klik Masuk Storyboard', '1-Click to Storyboard')}</Badge>
            </div>

            {categoryToolBundle.isCommercial &&
              categoryToolBundle.fashionPrimary &&
              categoryToolBundle.nonFashionPrimary && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {[categoryToolBundle.fashionPrimary, categoryToolBundle.nonFashionPrimary].map((primary) => {
                    const isFashion = primary.commercialTrack === 'fashion';
                    return (
                      <button
                        key={primary.key}
                        type="button"
                        onClick={() => handleLaunchCategoryTool(primary)}
                        className={`group flex flex-col sm:flex-row items-stretch gap-3.5 p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                          isFashion
                            ? 'bg-[#181510] border-[#E59A23]/30 hover:border-[#E59A23]/65'
                            : 'bg-[#101815] border-emerald-500/30 hover:border-emerald-400/65'
                        }`}
                      >
                        <div className="relative w-full sm:w-32 h-28 sm:h-auto rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0">
                          <img
                            src={primary.previewUrl}
                            alt={primary.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="flex-1 flex flex-col justify-between space-y-2">
                          <div>
                            <span
                              className={`inline-block text-xs font-semibold px-2 py-0.5 rounded border ${
                                isFashion
                                  ? 'bg-[#E59A23]/15 text-[#F2B249] border-[#E59A23]/30'
                                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              }`}
                            >
                              {primary.badge}
                            </span>
                            <h5 className="text-sm font-bold text-zinc-100 mt-1.5">{primary.title}</h5>
                            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{primary.reason}</p>
                          </div>
                          <div className="flex items-center justify-between pt-1 text-xs">
                            <span className="font-mono text-zinc-400">{primary.creditLabel}</span>
                            <span
                              className={`inline-flex items-center gap-1 font-semibold ${
                                isFashion ? 'text-[#F2B249]' : 'text-emerald-300'
                              }`}
                            >
                              <span>
                                {isFashion
                                  ? t('Siapkan Aset Fashion', 'Prepare Fashion Sheet')
                                  : t('Siapkan Packshot Produk', 'Prepare Product Packshot')}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

            {showCategoryTools && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {categoryToolBundle.tools.map((tool) => (
                  <button
                    key={tool.key}
                    type="button"
                    onClick={() => handleLaunchCategoryTool(tool)}
                    className="group flex items-start gap-3 p-3 rounded-xl bg-[#0F0F12] border border-white/[0.08] hover:border-[#E59A23]/45 text-left transition-colors duration-150 cursor-pointer"
                  >
                    <img
                      src={tool.previewUrl}
                      alt={tool.title}
                      loading="lazy"
                      onError={(e) => {
                        if (e.currentTarget.src !== window.location.origin + tool.fallbackPreviewUrl) {
                          e.currentTarget.src = tool.fallbackPreviewUrl;
                        }
                      }}
                      className="w-14 h-14 rounded-lg object-cover border border-white/10 shrink-0 group-hover:scale-105 transition-transform"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="inline-block text-xs font-medium text-[#F2B249] truncate max-w-full">
                        {tool.badge}
                      </span>
                      <h5 className="text-xs font-bold text-zinc-100 truncate">{tool.title}</h5>
                      <p className="text-xs text-zinc-400 line-clamp-2 leading-snug">{tool.reason}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </BentoTile>

      {/* 3. Studio Production Parameters Form */}
      <section id="idea-generator-form" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-zinc-100 flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-amber-400" />
            <span>2. Konfigurasi Parameter Produksi Konten</span>
          </h3>
          {!(activeArchetype === 'commercial' || isAdOrAffiliateCategory) && (
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-semibold self-start sm:self-auto ${archetypeLabels.colorClass}`}>
              <span>{archetypeLabels.badge}</span>
              <span className="opacity-65 font-normal">• {language === 'en' ? 'Auto by category' : 'Otomatis sesuai kategori'}</span>
            </div>
          )}
        </div>

        <BentoTile className="p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* 1. Gaya Visual dengan Preview Thumbnail & Galeri Contoh */}
            <div className="space-y-1.5">
              <Select
                label="Gaya Visual"
                value={visualStyle}
                onChange={(e) => handleVisualStyleChange(e.target.value as VisualStyle)}
                options={VISUAL_STYLES.map((v) => ({
                  value: v.id,
                  label: v.name,
                }))}
              />
              {(() => {
                const cur = getVisualStyleById(visualStyle);
                const recommendedStyle = getVisualStyleById(styleRecommendation.styleId);
                const isUsingRecommended = visualStyle === styleRecommendation.styleId;
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 p-1.5 rounded-lg bg-black/40 border border-white/10 text-xs">
                      <img
                        src={cur.sampleImageUrl}
                        alt={cur.name}
                        className="w-10 h-10 rounded-md object-cover border border-white/10 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-zinc-200 truncate">
                            {cur.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsVisualGalleryOpen(true)}
                            className="text-xs text-[#F2B249] hover:underline shrink-0 font-medium cursor-pointer"
                          >
                            Galeri (26)
                          </button>
                        </div>
                        <p className="text-xs text-zinc-400 line-clamp-1 mt-0.5 leading-tight">
                          {cur.description}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`flex items-start justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs leading-snug ${
                        isUsingRecommended
                          ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
                          : 'bg-[#E59A23]/10 border-[#E59A23]/25 text-[#F2B249]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-semibold">
                          {isAutoRecommendedStyle && isUsingRecommended
                            ? styleRecommendation.source === 'topic'
                              ? 'Rekomendasi AI (Topik): '
                              : 'Rekomendasi AI (Kategori): '
                            : `Saran AI: ${recommendedStyle.name} — `}
                        </span>
                        <span className="opacity-90">
                          {language === 'en' ? styleRecommendation.reasonEn : styleRecommendation.reasonId}
                        </span>
                      </div>
                      {!isUsingRecommended && (
                        <button
                          type="button"
                          onClick={() => handleVisualStyleChange(styleRecommendation.styleId)}
                          className="shrink-0 font-semibold text-amber-300 hover:text-amber-200 underline"
                        >
                          Pakai
                        </button>
                      )}
                    </div>
                    {styleRecommendation.alternatives && styleRecommendation.alternatives.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[10px] text-zinc-500">
                          {t('Alternatif cocok:', 'Matched alternatives:')}
                        </span>
                        {styleRecommendation.alternatives.map((altId) => {
                          const altStyle = getVisualStyleById(altId);
                          const isAltActive = visualStyle === altId;
                          const shortLabel = altStyle.name.replace(/^\d+\s*—\s*/, '');
                          return (
                            <button
                              key={altId}
                              type="button"
                              onClick={() => handleVisualStyleChange(altId)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] border transition cursor-pointer ${
                                isAltActive
                                  ? 'bg-amber-500/20 text-amber-200 border-amber-500/50 font-semibold'
                                  : 'bg-white/[0.03] text-zinc-300 border-white/10 hover:border-amber-500/35 hover:text-white'
                              }`}
                            >
                              <img
                                src={altStyle.sampleImageUrl}
                                alt={shortLabel}
                                className="w-3.5 h-3.5 rounded-xs object-cover shrink-0"
                              />
                              <span className="truncate max-w-[140px]">{shortLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* 4. Target Platform / Aspek Rasio */}
            <Select
              label="Target Platform"
              value={platform}
              onChange={(e) => handlePlatformChange(e.target.value as Platform)}
              options={[
                { value: 'tiktok', label: 'TikTok (9:16 Vertical)' },
                { value: 'instagram_reels', label: 'Instagram Reels (9:16)' },
                { value: 'youtube_shorts', label: 'YouTube Shorts (9:16)' },
                { value: 'multi_platform', label: 'YouTube / Widescreen (16:9 Landscape)' },
                { value: 'facebook_reels', label: 'Facebook / Feed Square (1:1)' },
              ]}
            />

            {/* 5. Durasi Video (Detik) */}
            <Select
              label="Durasi Video (Detik)"
              value={duration}
              onChange={(e) => handleDurationChange(e.target.value as DurationRange)}
              options={[
                { value: '10s', label: '10 Detik (Optimized for Omni Flash / Google Flow)' },
                { value: '15s', label: '15 Detik (Optimized for Seedance / Short-Form)' },
                { value: '5s', label: '5 Detik (Ultra Micro Hook)' },
                { value: '30s', label: '30 Detik (Story Hook & Eskalasi)' },
                { value: '60s', label: '60 Detik (Alur Cerita Mendalam)' },
                { value: '90s', label: '90 Detik (Mini Movie / Drama)' },
                { value: '1-3min', label: '1–3 Menit (Story Series Panjang)' },
              ]}
            />
          </div>

          {(activeArchetype === 'commercial' || isAdOrAffiliateCategory) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <Select
                label="Tipe Storyboard"
                value={storyboardType}
                onChange={(e) => setCommercialStoryboardType(e.target.value as 'clip' | 'ad')}
                options={[
                  { value: 'clip', label: 'Movie, Drama, atau Klip Animasi' },
                  { value: 'ad', label: 'Iklan Produk / Commercial' },
                ]}
              />
              {storyboardType === 'ad' && (
                <Input
                  label="Nama Produk / Brand (Opsional)"
                  placeholder="Contoh: Lumina Smart Glasses, Kopi Senja, GlowSkin Serum..."
                  value={productBrandName}
                  onChange={(e) => setProductBrandName(e.target.value)}
                />
              )}
            </div>
          )}

          {/* Progressive Disclosure: Advanced Narrative, Audio & Engine Parameters */}
          <div className="border-t border-white/[0.07] pt-3">
            <button
              type="button"
              onClick={() => setShowAdvancedParams((v) => !v)}
              className="w-full flex items-center justify-between gap-3 py-2 px-3 rounded-lg bg-[#0F0F12] hover:bg-[#16161B] border border-white/[0.08] text-xs transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 text-zinc-200 font-medium">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#E59A23]" />
                <span>{t('Parameter Lanjutan (Bahasa, Suara, Jumlah Ide & Engine AI)', 'Advanced Parameters (Language, Voice, Idea Count & Engine)')}</span>
              </div>
              <div className="flex items-center gap-2 text-zinc-400">
                <span className="hidden md:inline font-mono text-xs truncate max-w-[260px]">
                  {dialogLanguage} · {ideaCount} Ide · {targetModel}
                </span>
                {showAdvancedParams ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {showAdvancedParams && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
                <Select
                  label="Bahasa Dialog & Narasi"
                  value={dialogLanguage}
                  onChange={(e) => handleDialogLanguageChange(e.target.value as DialogLanguage)}
                  options={[
                    { value: 'indonesian', label: 'Bahasa Indonesia (Natural Santai)' },
                    { value: 'english', label: 'English' },
                    { value: 'javanese', label: 'Bahasa Jawa' },
                    { value: 'sundanese', label: 'Bahasa Sunda' },
                    { value: 'mixed', label: 'Campuran / Code-switching' },
                    { value: 'none', label: 'Tanpa Voiceover / Dialog (Visual & SFX Saja)' },
                  ]}
                />

                <Select
                  label="Format Dialog & Suara"
                  value={dialogLanguage === 'none' ? 'auto' : dialogueMode}
                  disabled={dialogLanguage === 'none'}
                  onChange={(e) => handleDialogueModeChange(e.target.value as DialogueMode)}
                  options={[
                    { value: 'auto', label: 'Otomatis (Sesuai Kategori)' },
                    { value: 'character_dialogue', label: 'Dialog Antar Karakter (Tanpa Narasi)' },
                    { value: 'narration', label: 'Narasi / Voiceover Pencerita' },
                  ]}
                />

                <Select
                  label="Jumlah Ide AI (1 Ide = 1 Kredit)"
                  value={String(ideaCount)}
                  onChange={(e) => setIdeaCount(Math.min(Math.max(Number(e.target.value), 1), 5))}
                  options={[
                    { value: '1', label: '1 Ide AI (1 Kredit)' },
                    { value: '2', label: '2 Ide AI (2 Kredit)' },
                    { value: '3', label: '3 Ide AI (3 Kredit)' },
                    { value: '4', label: '4 Ide AI (4 Kredit)' },
                    { value: '5', label: '5 Ide AI (5 Kredit)' },
                  ]}
                />

                <Select
                  label="Target Model AI (Prompt Video)"
                  value={targetModel}
                  onChange={(e) => handleTargetModelChange(e.target.value)}
                  options={MODEL_CAPABILITIES.map((m) => ({
                    value: m.modelId,
                    label: m.modelId === 'universal-neutral' ? `${m.displayName} • Default` : m.displayName,
                  }))}
                />
              </div>
            )}
          </div>

          {/* Upload Referensi Visual Category-Aware (Fixprom AI Vision • +1 Kredit saat dipakai) */}
          {mediaRule.supportsUpload && (
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <ImageIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-zinc-200">{mediaRule.uploadTitle}</span>
                  {bridgedToolBadge && hasActiveVisionImages && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Terhubung dari {bridgedToolBadge.toolTitle}
                      {bridgedToolBadge.isFashion3qv ? ' (Siap OUTFIT 3QV → CODE BLOCK 1)' : ''}
                    </span>
                  )}
                </div>
                <Badge variant={hasActiveVisionImages ? 'emerald' : 'zinc'}>
                  {hasActiveVisionImages
                    ? 'AI Vision Aktif (+1 Kredit)'
                    : mediaRule.usesOutfit3QuarterView
                    ? 'OUTFIT_3QV + Product Lock'
                    : 'Character / Anchor Lock'}
                </Badge>
              </div>
              <p className="text-[11px] text-zinc-400">{mediaRule.helperText}</p>
              <div className={`grid grid-cols-1 ${mediaRule.supportsProductUpload ? 'sm:grid-cols-2' : ''} gap-3`}>
                {mediaRule.supportsProductUpload && (
                  <div className="p-3 rounded-lg bg-[#14141c] border border-white/10 space-y-2">
                    <div className="text-[11px] font-medium text-emerald-300">{mediaRule.productSlotLabel}</div>
                    {uploadedProductImage ? (
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={uploadedProductImage.dataUrl}
                            alt="Preview produk"
                            className="w-11 h-11 rounded-md object-cover border border-white/10 shrink-0"
                          />
                          <span className="text-xs text-zinc-200 truncate">{uploadedProductImage.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setUploadedProductImage(null)}
                          className="p-1.5 rounded-md bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300"
                          aria-label="Hapus foto produk"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-white/20 hover:border-emerald-400/60 text-xs text-zinc-300 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{mediaRule.mediaMode === 'commercial_ad' ? 'Pilih Foto Produk' : 'Pilih Foto Objek / Bahan'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            const dataUrl = await compressImageToDataUrl(f);
                            setUploadedProductImage({ name: f.name, dataUrl });
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}

                {mediaRule.supportsModelUpload && (
                  <div className="p-3 rounded-lg bg-[#14141c] border border-white/10 space-y-2">
                    <div className="text-[11px] font-medium text-sky-300">{mediaRule.modelSlotLabel}</div>
                    {uploadedModelImage ? (
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={uploadedModelImage.dataUrl}
                            alt="Preview model"
                            className="w-11 h-11 rounded-md object-cover border border-white/10 shrink-0"
                          />
                          <span className="text-xs text-zinc-200 truncate">{uploadedModelImage.name}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setUploadedModelImage(null)}
                          className="p-1.5 rounded-md bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300"
                          aria-label="Hapus foto model"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-white/20 hover:border-sky-400/60 text-xs text-zinc-300 cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5 text-sky-400" />
                        <span>
                          {mediaRule.mediaMode === 'pet_subject'
                            ? 'Pilih Foto Hewan Peliharaan'
                            : mediaRule.mediaMode === 'location_scene'
                            ? 'Pilih Foto Lokasi / Pemandangan'
                            : mediaRule.mediaMode === 'stickman_traits'
                            ? 'Pilih Foto Ciri Khas / Aksesoris'
                            : 'Pilih Foto Model / Karakter'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f) return;
                            const dataUrl = await compressImageToDataUrl(f);
                            setUploadedModelImage({ name: f.name, dataUrl });
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}
              </div>

              {/* Mode Kunci Wajah & Pakaian (Face + Outfit vs Face Only Adaptive Era/Cerita) */}
              {uploadedModelImage && mediaRule.supportsLockModeToggle && (
                <div className="p-3 rounded-lg bg-[#111118] border border-sky-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold text-sky-300 block">
                      Mode Penguncian Foto Model (IMAGE_A):
                    </span>
                    <p className="text-[11px] text-zinc-400">
                      {effectiveReferenceLockMode === 'face_only_adaptive'
                        ? 'Wajah, rambut & ciri fisik dikunci 100% ke foto, namun pakaian/kostum menyesuaikan era sejarah, fantasi, atau transformasi cerita.'
                        : 'Wajah sekaligus pakaian/aksesoris dikunci 100% persis sesuai foto model di seluruh panel storyboard.'}
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg bg-black/60 p-1 border border-white/10 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setManualLockModeOverride({
                          catId: activeCategory.id,
                          mode: 'face_and_outfit',
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        effectiveReferenceLockMode === 'face_and_outfit'
                          ? 'bg-sky-500 text-black font-semibold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      <span>Wajah + Pakaian Utuh</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setManualLockModeOverride({
                          catId: activeCategory.id,
                          mode: 'face_only_adaptive',
                        })
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                        effectiveReferenceLockMode === 'face_only_adaptive'
                          ? 'bg-[#E59A23] text-[#111110] font-semibold'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <UserCheck className="w-3 h-3" />
                      <span>Wajah Saja (Kostum Adaptif)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}


          {transferredCoverAsset && (
            <div className="p-3.5 rounded-xl bg-emerald-950/25 border border-emerald-500/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={transferredCoverAsset.dataUrl}
                  alt={transferredCoverAsset.toolTitle}
                  className="w-14 h-14 rounded-lg object-cover border border-emerald-500/30 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-300 truncate">
                    Visual Konsep Tersimpan: {transferredCoverAsset.toolTitle}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">
                    Siap digunakan sebagai thumbnail / gambar referensi proyek Anda.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTransferredCoverAsset(null)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 shrink-0"
                aria-label="Hapus gambar konsep"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Kolom Ide / Topik (Opsional untuk Generate Ide AI, Wajib untuk Susun Storyboard Mandiri) */}
          <div className="pt-2 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-semibold text-zinc-200 tracking-wide">
                {t('Tulis Ide / Topik Anda (Opsional untuk Generate Ide AI)', 'Write Your Idea / Topic (Optional for AI Idea Gen)')}
              </label>

              {/* ✨ Kembangkan Ide Ini (1 Kredit) — shown when user has typed something */}
              {additionalTheme.trim().length > 0 && (
                <button
                  type="button"
                  disabled={isEnhancingIdea || isGenerating}
                  onClick={async () => {
                    const enhanceCost = 1;
                    if (!hasSufficientCredits(enhanceCost)) {
                      showToast({
                        type: 'warning',
                        title: t('Kredit Tidak Cukup', 'Insufficient Credits'),
                        message: 'Mengembangkan ide membutuhkan 1 Kredit AI.',
                      });
                      navigate('/pricing');
                      return;
                    }
                    setIsEnhancingIdea(true);
                    setGenerationPhase('enhance');
                    setIdeaEnhancedBadge(false);
                    try {
                      const rawWords = additionalTheme.trim().split(/\s+/).filter(Boolean).length;
                      const result = await enhanceUserIdea({
                        rawIdea: additionalTheme.trim(),
                        categoryId: selectedCategoryId,
                        platform,
                        visualStyle,
                        dialogLanguage,
                        uiLanguage: language as 'id' | 'en',
                      });
                      if (result.enhancedText && result.enhancedText !== additionalTheme.trim()) {
                        setAdditionalTheme(result.enhancedText);
                        setIdeaEnhancedBadge(true);
                        setEnhancedMetrics({
                          viralScore: result.viralScore || 85,
                          hookScore: result.hookScore,
                          retentionScore: result.retentionScore,
                          visualFitScore: result.visualFitScore,
                          rationale: result.rationale || '',
                        });
                        await deductCredits(enhanceCost, 'enhance_idea', { wordCount: rawWords });
                        showToast({
                          type: 'success',
                          title: 'Ide Dioptimalkan (-1 Kredit AI)',
                          message: result.viralScore
                            ? `Viral Score: ${result.viralScore}% — ${result.rationale || 'Ide Anda telah ditingkatkan untuk potensi viral lebih tinggi.'}`
                            : 'Ide Anda telah diperkuat untuk potensi viral lebih tinggi.',
                        });
                      }
                    } catch {
                      showToast({ type: 'error', title: 'Gagal mengembangkan ide', message: 'Coba lagi sebentar.' });
                    } finally {
                      setIsEnhancingIdea(false);
                      setGenerationPhase(null);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1A22] hover:bg-[#22222C] border border-white/[0.12] text-zinc-200 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97]"
                >
                  {isEnhancingIdea ? (
                    <span>Menganalisis...</span>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-[#E59A23]" />
                      <span>Kembangkan Ide Ini (1 Kredit)</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="relative">
              <Textarea
                rows={3}
                placeholder={getCategoryIdeaPlaceholder(
                  activeCategory.id,
                  activeCategory.groupEn || activeCategory.group,
                  'manual_input',
                  language
                )}
                helperText={
                  isAdOrAffiliateCategory
                    ? 'Ketik topik/produk Anda lalu klik "Generate Ide AI" untuk variasi sudut iklan, atau klik "Langsung Susun Storyboard".'
                    : `Kosongkan agar AI meriset ${ideaCount} ide viral untuk kategori "${activeCategory.name}", atau ketik ide mandiri Anda sendiri.`
                }
                value={additionalTheme}
                onChange={(e) => {
                  setAdditionalTheme(e.target.value);
                  if (ideaEnhancedBadge) setIdeaEnhancedBadge(false);
                  if (enhancedMetrics) setEnhancedMetrics(null);
                }}
              />
              {/* ✓ badge setelah ide dikembangkan */}
              {ideaEnhancedBadge && (
                <div className="absolute top-2 right-2 inline-flex items-center gap-1 bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[10px] font-semibold px-2 py-0.5 rounded-full pointer-events-none">
                  <Check className="w-3 h-3" /> Ide dioptimalkan ({enhancedMetrics?.viralScore ?? 85}%)
                </div>
              )}
            </div>

            {enhancedMetrics && (
              <ScoreInfographicCard
                compact
                title="Infografis Optimasi Ide Mandiri"
                overallPercent={Math.round(
                  (enhancedMetrics.viralScore +
                    (enhancedMetrics.hookScore ?? enhancedMetrics.viralScore) +
                    (enhancedMetrics.retentionScore ?? enhancedMetrics.viralScore) +
                    (enhancedMetrics.visualFitScore ?? enhancedMetrics.viralScore)) /
                    4
                )}
                metrics={[
                  { label: 'Potensi Viral', value: enhancedMetrics.viralScore, color: 'emerald' },
                  { label: 'Kekuatan Hook', value: enhancedMetrics.hookScore ?? enhancedMetrics.viralScore, color: 'amber' },
                  { label: 'Retensi Penonton', value: enhancedMetrics.retentionScore ?? enhancedMetrics.viralScore, color: 'violet' },
                  { label: 'Kesesuaian Visual', value: enhancedMetrics.visualFitScore ?? enhancedMetrics.viralScore, color: 'cyan' },
                ]}
              />
            )}
          </div>

          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pt-4 border-t border-white/5">
            <div className="space-y-1.5 text-xs">
              <div className="text-zinc-400">
                Engine:{' '}
                <span className="text-amber-400 font-medium">
                  {isAdOrAffiliateCategory
                    ? 'Commercial Ad Engine (9-Panel Grid)'
                    : activeArchetype === 'how_to'
                    ? 'How-To Tutorial Engine (8-Panel Grid)'
                    : activeArchetype === 'thought_experiment'
                    ? 'Explanatory Science Engine (8-Panel Grid)'
                    : 'Cinematic Story Engine (8-Panel Grid)'}
                </span>
                . Prompt teknis visual otomatis siap pakai.
              </div>
              <div className="inline-flex items-center gap-2 text-[11px] text-amber-300 font-mono bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
                <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                <span>
                  Generate Ide: <strong>{ideaCount} Kredit</strong> • Susun Storyboard:{' '}
                  <strong>
                    {activeStoryboardCost} Kredit
                    {hasActiveVisionImages ? ' (3 + 1 AI Vision)' : ''}
                  </strong>{' '}
                  • Saldo: <strong>{subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)} Kredit</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
              <Button
                variant="secondary"
                size="lg"
                loading={isGenerating && generationPhase === 'ideas'}
                disabled={isGenerating || isEnhancingIdea}
                icon={<Sparkles className="w-4 h-4 text-amber-400" />}
                onClick={() => void handleGenerateIdeas('ai_generate')}
                className="w-full sm:w-auto font-bold border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200"
              >
                {t(
                  `Generate ${ideaCount} Ide AI (${ideaCount} Kredit)`,
                  `Generate ${ideaCount} AI Ideas (${ideaCount} Credits)`
                )}
              </Button>

              <Button
                variant="primary"
                size="lg"
                loading={isGenerating && generationPhase === 'storyboard'}
                disabled={isGenerating || isEnhancingIdea}
                icon={<ArrowRight className="w-5 h-5 text-black" />}
                onClick={handleDevelopManualIdea}
                className="w-full sm:w-auto font-bold shadow-lg shadow-amber-500/20"
              >
                Langsung Susun Storyboard ({activeStoryboardCost} Kredit)
              </Button>
            </div>
          </div>
        </BentoTile>
      </section>

      {/* Live Percentage Progress Infographic during AI generation / enhancement */}
      <div ref={progressInfographicRef}>
        {(isGenerating || isEnhancingIdea || Boolean(developingIdeaId)) && (
          <GenerationProgressInfographic
            isActive={isGenerating || isEnhancingIdea || Boolean(developingIdeaId)}
            mode={generationPhase || (isEnhancingIdea ? 'enhance' : 'ideas')}
            itemCount={ideaCount}
            subtitle={
              generationPhase === 'ideas'
                ? `Menerapkan creative angle unik untuk ${ideaCount} ide sesuai parameter kategori, gaya visual, dan platform pilihan Anda.`
                : generationPhase === 'enhance'
                ? 'Menganalisis hook, premis, alur emosional, dan skor probabilitas viral dari ide Anda.'
                : 'Menyusun Character Bible, World Bible, panel storyboard, dan prompt video siap pakai.'
            }
          />
        )}
      </div>

      {/* 4. Generated Ideas Results Section */}
      {ideas.length > 0 && (
        <section ref={ideasResultRef} className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-zinc-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>
                  {t(`Hasil Eksplorasi: ${ideas.length} Ide Konten`, `Exploration Results: ${ideas.length} Content Ideas`)}
                </span>
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {t(
                  'Pilih ide terbaik untuk dikembangkan menjadi Character Bible, World Bible, dan adegan Storyboard.',
                  'Select the best idea to expand into Character Bible, World Bible, and Storyboard scenes.'
                )}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {ideas.map((idea, idx) => (
              <BentoTile
                key={idea.id}
                className="p-4 sm:p-6 border-white/10 hover:border-amber-500/30 space-y-4 bg-[#111115]"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                        #{idx + 1}
                      </span>
                      <h4 className="text-base font-bold text-zinc-100">{idea.title}</h4>
                      <Badge variant="zinc">{idea.estimatedDuration}</Badge>
                      <Badge variant="blue">{idea.visualStyle.replace(/_/g, ' ')}</Badge>
                      {idea.trendEvidence && (
                        <Badge variant="emerald">Trend-Inspired</Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={copiedKey === `hook_${idea.id}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      onClick={() => handleCopyHook(idea)}
                    >
                      {copiedKey === `hook_${idea.id}` ? t('Hook Tersalin', 'Hook Copied') : t('Salin Hook', 'Copy Hook')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={copiedKey === `full_${idea.id}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      onClick={() => handleCopyFullIdea(idea)}
                    >
                      {copiedKey === `full_${idea.id}` ? t('Ide Tersalin', 'Idea Copied') : t('Salin Ide', 'Copy Idea')}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      loading={developingIdeaId === idea.id}
                      icon={<ArrowRight className="w-4 h-4 text-black" />}
                      onClick={() => handleDevelopIdea(idea)}
                      title={t(
                        `Susun ${isAdOrAffiliateCategory ? '9 adegan commercial grid' : '8 adegan infographic storyboard'}, character bible, dan video prompt (-${activeStoryboardCost} Kredit AI)`,
                        `Generate ${isAdOrAffiliateCategory ? '9 commercial storyboard scenes' : '8 infographic storyboard scenes'}, character bible, and video prompt (-${activeStoryboardCost} AI Credits)`
                      )}
                    >
                      {t(`Kembangkan ke Storyboard (${activeStoryboardCost} Kredit)`, `Develop to Storyboard (${activeStoryboardCost} Credits)`)}
                    </Button>
                  </div>
                </div>

                {/* Hook Callout Box */}
                <div className="p-3 rounded-xl bg-[#E59A23]/10 border border-[#E59A23]/25 text-xs">
                  <span className="font-bold text-[#F2B249] block mb-0.5">
                    {t('Hook 1–3 Detik Pertama:', 'First 1–3s Hook:')}
                  </span>
                  <p className="text-zinc-200 italic font-mono">{idea.hook}</p>
                </div>

                {/* Infografis Persentase Skor & Potensi Viral Ide */}
                <ScoreInfographicCard
                  compact
                  title="Infografis Skor & Potensi Viral Ide"
                  {...computeIdeaScoreMetrics(idea)}
                />

                {/* Synopsis & Premise */}
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-zinc-400 font-semibold">{archetypeLabels.primaryLabel}: </span>
                    <span className="text-zinc-200">{idea.premise}</span>
                  </div>
                  <div>
                    <span className="text-zinc-400 font-semibold">{archetypeLabels.secondaryLabel}: </span>
                    <span className="text-zinc-300 leading-relaxed">{idea.synopsis}</span>
                  </div>
                </div>

                {/* Story Beats */}
                <div className="space-y-1.5 pt-2 border-t border-white/5">
                  <span className="text-xs font-semibold text-zinc-300 block">
                    {archetypeLabels.beatsLabel}:
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    {idea.storyBeats.map((beat, bIdx) => (
                      <div
                        key={bIdx}
                        className="p-2.5 rounded-lg bg-black/40 border border-white/5 text-zinc-300 text-[11px]"
                      >
                        {beat}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Conflict, Payoff, Location & Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs border-t border-white/5">
                  <div className="p-2.5 rounded-lg bg-[#14141a] space-y-0.5">
                    <span className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold">
                      {archetypeLabels.endingLabel}
                    </span>
                    <p className="text-zinc-300 text-[11px]">{idea.ending}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#14141a] space-y-0.5">
                    <span className="text-[10px] uppercase tracking-wider text-blue-400 font-semibold">
                      Saran Lokasi & Setting
                    </span>
                    <p className="text-zinc-300 text-[11px]">{idea.suggestedLocation}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#14141a] space-y-0.5">
                    <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">
                      Catatan Lokalisasi
                    </span>
                    <p className="text-zinc-300 text-[11px]">{idea.localizationNotes}</p>
                  </div>
                </div>
              </BentoTile>
            ))}
          </div>
        </section>
      )}

      {/* Modal Galeri Referensi Gaya Visual AI */}
      <Modal
        isOpen={isVisualGalleryOpen}
        onClose={() => setIsVisualGalleryOpen(false)}
        title="Galeri Referensi Gaya Visual AI"
        subtitle={`${VISUAL_STYLES.length} pilihan estetika visual untuk storyboard video Anda. Klik salah satu untuk memilih langsung.`}
        maxWidth="2xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[70vh] overflow-y-auto p-1 pr-2">
          {VISUAL_STYLES.map((style) => {
            const isSelected = visualStyle === style.id;
            const isCategoryCurated =
              style.id === styleRecommendation.styleId ||
              styleRecommendation.alternatives?.includes(style.id as VisualStyle);
            return (
              <div
                key={style.id}
                onClick={() => {
                  handleVisualStyleChange(style.id as VisualStyle);
                  setIsVisualGalleryOpen(false);
                }}
                className={`group p-3 rounded-xl border text-left cursor-pointer transition-colors duration-150 flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#191920] border-[#E59A23]/70 ring-1 ring-[#E59A23]/30'
                    : 'bg-[#131316] border-white/[0.08] hover:border-white/[0.22] hover:bg-[#17171C]'
                }`}
              >
                <div className="space-y-2">
                  <div className="relative aspect-video rounded-lg overflow-hidden border border-white/10 bg-black">
                    <img
                      src={style.sampleImageUrl}
                      alt={style.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded text-xs font-mono font-medium bg-black/80 text-[#F2B249] border border-white/10">
                      {style.category}
                    </span>
                    {isCategoryCurated && (
                      <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-500/90 text-black">
                        {style.id === styleRecommendation.styleId ? 'Rekomendasi' : 'Cocok'}
                      </span>
                    )}
                    {isSelected && (
                      <span className="absolute top-1.5 right-1.5 p-1 rounded-full bg-amber-500 text-black">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-zinc-100 line-clamp-1">{style.name}</h5>
                    <p className="text-[11px] text-zinc-400 line-clamp-2 mt-1 leading-relaxed">
                      {style.description}
                    </p>
                  </div>
                </div>
                <div className="pt-2 mt-2 border-t border-white/5 flex items-center justify-between text-[10px]">
                  <span className="text-zinc-500 font-mono truncate max-w-[130px]">
                    {style.promptKeywords.split(',')[0]}
                  </span>
                  <span className={`font-semibold ${isSelected ? 'text-amber-400' : 'text-zinc-400 group-hover:text-zinc-200'}`}>
                    {isSelected ? 'Terpilih ✓' : 'Pilih Gaya'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
};
