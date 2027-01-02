import { BYOK_VIDEO_CONNECT_RELEASED } from '@/lib/connect-release.mjs';
import {fetchWithOpenRouter,useOpenRouterEnabled} from '@/lib/openrouter-selection';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  ImagePlus,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { useSubscriptionStore, calculateActionCredits } from '@/stores/subscription-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import { supabase } from '@/lib/supabase';
import { compressImageToDataUrl } from '@/lib/image-compress';
import { buildAiImageToolExternalPrompt } from '@/lib/ai-image-tool-external-prompts';
import { copyAiImageToolPromptOnce } from '@/lib/ai-image-tool-prompt-copy';
import { useLanguageStore } from '@/stores/language-store';
import { useRegisterActiveRenderTask } from '@/stores/navigation-guard-store';
import { useAiImageToolsVisibility } from '@/hooks/useAiImageToolsVisibility';
import { useAiImagePromptOverrides } from '@/hooks/useAiImagePromptOverrides';
import { useByokStore } from '@/stores/byok-store';
import { CONTENT_CATEGORIES } from '@/context-engine';
import {
  NANO_BANANA_CATALOG_STATS,
  NANO_BANANA_TOOLS,
} from '@/data/nano-banana-tools.mjs';
import {
  AI_IMAGE_SLOT_TRANSLATIONS,
  getAiImageCategoryMeta,
  getAiImageToolDisplay,
  getAiImageToolPreview,
} from '@/data/ai-image-tools-meta';

type Quality = 'medium' | 'high';
type AspectRatio = '1:1' | '16:9' | '3:4' | '4:5' | '9:16';
type ToolDefinition = {
  id: string;
  title: string;
  description: string;
  category: string;
  inputMode: 'image_required' | 'image_optional' | 'text_only';
  output: { kind: string; format: string; aspectRatios: string[] };
  primaryContentCategory: string;
  relatedContentCategories: string[];
  variants?: Array<{
    id: string;
    labelId: string;
    labelEn: string;
    promptTemplate: string;
    source: ToolDefinition['source'];
  }>;
  sources?: ToolDefinition['source'][];
  inputSlots: Array<{ id: string; label: string; hint: string; required: boolean }>;
  promptTemplate: string;
  defaultVariantId?: string;
  source: {
    author: string;
    url: string;
    license: string;
    sourceDate: string | null;
    historicalLikes: number | null;
  };
};
type UploadedReference = { name: string; dataUrl: string };

type CatalogCatalogItem =
  | {
      kind: 'flagship';
      id: string;
      tabTarget: 'fashion_3qv' | 'packshot_studio' | 'character_turnaround';
      category: string;
      inputMode: 'image_required';
      inputBadgeId: string;
      inputBadgeEn: string;
      previewUrl: string;
      fallbackUrl: string;
      titleId: string;
      titleEn: string;
      badgeId: string;
      badgeEn: string;
      descId: string;
      descEn: string;
      outputId: string;
      outputEn: string;
      bestForId: string;
      bestForEn: string;
      recommendationReason?: string;
    }
  | {
      kind: 'nano_banana';
      tool: ToolDefinition;
      recommendationReason?: string;
    };

const tools = NANO_BANANA_TOOLS as ToolDefinition[];
const NANO_BANANA_CATEGORIES = Object.keys(NANO_BANANA_CATALOG_STATS.categoryCounts);

const normalizeCatalogSearchText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const CATEGORY_SEARCH_ALIASES: Record<string, string> = {
  Photography: 'fotografi foto portrait potret wajah selfie headshot kamera',
  'Illustration & 3D': 'ilustrasi gambar 3d karakter maskot figur boneka chibi',
  'Product & Brand': 'produk brand kemasan packaging iklan komersial katalog packshot flat lay',
  'Food & Drink': 'kuliner makanan minuman resep hidangan menu kue kopi',
  'Poster Design': 'poster desain promosi banner campaign iklan sosial media',
  'UI & Graphic': 'grafis tipografi typography logo antarmuka ui aplikasi mockup infografis',
};

const FLAGSHIP_SEARCH_ALIASES: Record<string, string> = {
  'outfit-3-quarter-view': 'outfit 3qv fashion pakaian baju busana gamis hijab katalog model tiga sudut',
  'product-packshot-studio-v3': 'foto produk packshot kemasan ecommerce marketplace shopee tokopedia katalog produk komersial',
  'character-turnaround-studio-v3': 'karakter character turnaround lembar karakter ekspresi pose rotasi model 3d animasi',
};

const FLAGSHIP_STUDIO_ITEMS: Array<Extract<CatalogCatalogItem, { kind: 'flagship' }>> = [
  {
    kind: 'flagship',
    id: 'outfit-3-quarter-view',
    tabTarget: 'fashion_3qv',
    category: 'Photography',
    inputMode: 'image_required',
    inputBadgeId: 'Wajib 2 Foto (Wajah/Galeri + Outfit)',
    inputBadgeEn: 'Needs 2 Photos (Face/Gallery + Outfit)',
    previewUrl: '/previews/fashion-3qv/outfit-3-quarter-view.jpg',
    fallbackUrl: '/previews/ai-image-tools/photography.jpg',
    titleId: 'Outfit 3 Quarter View Studio',
    titleEn: 'Outfit 3 Quarter View Studio',
    badgeId: 'Unggulan · Fashion 3-Sudut',
    badgeEn: 'Featured · 3-Angle Fashion',
    descId:
      'Gabungkan foto wajah model (atau 9 AI Gallery) + foto outfit/busana menjadi 1 lembar katalog 3 sudut siap masuk Storyboard.',
    descEn:
      'Combine a model face photo (or 9 AI Gallery models) + garment photo into a 3-angle catalog sheet ready for Storyboard.',
    outputId: '1 lembar katalog studio berisikan 3 sudut sekaligus (Kiri, Depan, Kanan) dengan wajah & detail kain terkunci presisi.',
    outputEn: '1 clean 3-angle catalog sheet (Left, Front, Right) locking exact face identity & garment details.',
    bestForId: 'Kreator Affiliate fashion/gamis/hijab, toko baju & referensi konsisten video AI.',
    bestForEn: 'Fashion affiliate creators, apparel stores & consistent AI video references.',
  },
  {
    kind: 'flagship',
    id: 'product-packshot-studio-v3',
    tabTarget: 'packshot_studio',
    category: 'Product & Brand',
    inputMode: 'image_required',
    inputBadgeId: 'Wajib 1–4 Foto Produk',
    inputBadgeEn: 'Needs 1–4 Product Photos',
    previewUrl: '/previews/packshot/luxury_dark.jpg',
    fallbackUrl: '/previews/ai-image-tools/product-brand.jpg',
    titleId: 'Product Packshot Studio v3',
    titleEn: 'Product Packshot Studio v3',
    badgeId: 'Unggulan · Packshot + Vision QA',
    badgeEn: 'Featured · Packshot + Vision QA',
    descId:
      'Studio foto produk komersial (1–4 foto) dengan 6 preset studio, 10 profil material & inspeksi otomatis Vision QA.',
    descEn:
      'Commercial multi-angle product packshot studio (1–4 photos) with 6 studio presets, 10 material profiles & automated Vision QA.',
    outputId: '1 foto packshot komersial presisi (putih #FFFFFF, Hero Banner 16:9, Dark Luxury, atau Lifestyle) dengan label 100% terbaca.',
    outputEn: '1 sharp studio packshot (#FFFFFF, 16:9 Hero Banner, Dark Luxury, or Lifestyle) preserving exact label typography.',
    bestForId: 'Foto utama Shopee/Tokopedia, iklan Meta/Google Ads & katalog skincare/parfum/F&B.',
    bestForEn: 'Marketplace hero images, paid social ads & skincare/fragrance/F&B brand catalogs.',
  },
  {
    kind: 'flagship',
    id: 'character-turnaround-studio-v3',
    tabTarget: 'character_turnaround',
    category: 'Illustration & 3D',
    inputMode: 'image_required',
    inputBadgeId: '1 Foto Karakter / Galeri',
    inputBadgeEn: '1 Character Photo / Gallery',
    previewUrl: '/previews/character-turnaround/character-turnaround-v3.jpg',
    fallbackUrl: '/previews/ai-image-tools/illustration-3d.jpg',
    titleId: 'Character Turnaround Studio v3',
    titleEn: 'Character Turnaround Studio v3',
    badgeId: 'Unggulan · 1 Sheet Utuh Lengkap',
    badgeEn: 'Featured · All-in-One Sheet',
    descId:
      'Hasilkan 1 lembar karakter utuh lengkap (5 sudut badan penuh + ekspresi wajah & detail tangan) dari 1 foto referensi dalam 1 klik.',
    descEn:
      'Generate 1 complete all-in-one character turnaround sheet (5 full-body views + facial expressions & hand details) from 1 reference photo.',
    outputId: '1 lembar utuh 16:9 berisi 5 sudut lengkap (Depan, 3/4, Kiri, Belakang, Kanan) + ekspresi wajah & detail tangan di latar #D9D9D9 bersih.',
    outputEn: '1 complete 16:9 sheet combining 5 full-body views + facial expressions & hand details on clean #D9D9D9.',
    bestForId: 'Referensi karakter Microdrama/Veo/Flow, modeling 3D, animasi 2D & kunci tokoh Storyboard.',
    bestForEn: 'Microdrama/Veo/Flow character locks, 3D modeling, 2D animation & Storyboard character refs.',
  },
];

const creditCostFor = (quality: Quality) =>
  calculateActionCredits(quality === 'high' ? 'nano_banana_high' : 'nano_banana_medium', 0).totalCost;

export const NanoBananaPromptStudio: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const { language: lang, t } = useLanguageStore();
  const openRouterActive=useOpenRouterEnabled();
  const { hasSufficientCredits, syncCreditsBalance } = useSubscriptionStore();
  const { returnContext, completeToolToStudio } = useStudioBridgeStore();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const { hiddenToolIds, status: visibilityStatus, retry: retryVisibility } = useAiImageToolsVisibility();
  const { overrides: promptOverrides, refresh: refreshPromptOverrides } = useAiImagePromptOverrides();
  const selectedContentCategoryId = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const requested = params.get('contentCategory');
    if (requested && CONTENT_CATEGORIES.some((item) => item.id === requested)) return requested;
    if (params.get('allCategories') === '1') return '';
    const contextCategory = returnContext?.categoryId || '';
    return CONTENT_CATEGORIES.some((item) => item.id === contextCategory) ? contextCategory : '';
  }, [location.search, returnContext?.categoryId]);

  const selectedToolId = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const wanted = params.get('tool');
    if (wanted && !hiddenToolIds.has(wanted) && tools.some((item) => item.id === wanted)) {
      return wanted;
    }
    return null;
  }, [location.search, hiddenToolIds]);
  const [userBrief, setUserBrief] = useState(() => returnContext?.brief || '');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [uploaded, setUploaded] = useState<Record<string, UploadedReference>>({});
  const [quality, setQuality] = useState<Quality>('medium');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultImage, setResultImage] = useState('');
  const [resultPrompt, setResultPrompt] = useState('');
  const renderfulConnected = useByokStore((state) => state.credentials.some((credential) => credential.providerId === 'renderful' && credential.status === 'active'));
  const fetchVaultStatus = useByokStore((state) => state.fetchVaultStatus);
  const renderfulInvoke = useByokStore((state) => state.renderfulInvoke);
  const [globalImageEngine, setGlobalImageEngine] = useState<'platform' | 'renderful'>(() => {
    if (typeof window === 'undefined') return 'platform';
    return window.localStorage.getItem('fixprom_image_engine_global_v1') === 'renderful' ? 'renderful' : 'platform';
  });
  const [toolImageEngines, setToolImageEngines] = useState<Record<string, 'platform' | 'renderful'>>(() => {
    if (typeof window === 'undefined') return {};
    try { return JSON.parse(window.localStorage.getItem('fixprom_image_engine_tools_v1') || '{}') || {}; } catch { return {}; }
  });
  const [byokModels, setByokModels] = useState<Array<{ id: string; name?: string }>>([]);
  const [byokModel, setByokModel] = useState('');
  const [byokModelsLoading, setByokModelsLoading] = useState(false);
  const [byokModelsError, setByokModelsError] = useState('');
  const [byokRetryTick, setByokRetryTick] = useState(0);
  useEffect(() => { queueMicrotask(() => { void fetchVaultStatus(); }); }, [fetchVaultStatus]);

  // Isolate tool state cleanly whenever user switches between different AI Image Tools
  useEffect(() => {
    setUploaded({});
    setResultImage('');
    setResultPrompt('');
    setSelectedVariantId('');
    setUserBrief(returnContext?.brief || '');
    const nextTool = tools.find((tItem) => tItem.id === selectedToolId);
    const defaultRatio = nextTool?.output?.aspectRatios?.[0];
    if (defaultRatio === '3:4' || defaultRatio === '4:5' || defaultRatio === '1:1' || defaultRatio === '16:9' || defaultRatio === '9:16') {
      setAspectRatio(defaultRatio);
    }
  }, [selectedToolId]); // eslint-disable-line react-hooks/exhaustive-deps

  useRegisterActiveRenderTask(
    'nanobanana-image-render',
    isGenerating,
    'Sedang merender gambar AI Image Tool...',
    'Rendering AI Image Tool visual...'
  );

  useEffect(() => {
    if (returnContext?.brief && !userBrief) {
      setUserBrief(returnContext.brief);
    }
  }, [returnContext, userBrief]);

  const selectedTool = tools.find((tool) => tool.id === selectedToolId && !hiddenToolIds.has(tool.id)) || null;
  const availableNanoTools = useMemo(() => tools.filter((tool) => !hiddenToolIds.has(tool.id)), [hiddenToolIds]);
  const availableFlagshipTools = useMemo(() => FLAGSHIP_STUDIO_ITEMS.filter((item) => !hiddenToolIds.has(item.id)), [hiddenToolIds]);
  const visibleToolTotal = availableNanoTools.length + availableFlagshipTools.length;
  const visibleImageRequired = availableNanoTools.filter((tool) => tool.inputMode === 'image_required').length + availableFlagshipTools.length;
  const visibleImageOptional = availableNanoTools.filter((tool) => tool.inputMode === 'image_optional').length;
  const activeVariant = selectedTool?.variants?.find((variant) => variant.id === selectedVariantId)
    || selectedTool?.variants?.find((variant) => variant.id === selectedTool.defaultVariantId)
    || selectedTool?.variants?.[0]
    || null;
  const selectedSource = activeVariant?.source || selectedTool?.source;
  const creditCost = openRouterActive ? 0 : creditCostFor(quality);
  const imageEngine = selectedTool ? (toolImageEngines[selectedTool.id] || globalImageEngine) : globalImageEngine;

  const usesOwnKey = imageEngine === 'renderful';
  const byokService = selectedTool && selectedTool.inputMode !== 'text_only' && (selectedTool.inputMode === 'image_required' || selectedTool.inputSlots.some((slot) => Boolean(uploaded[slot.id]))) ? 'image-to-image' : 'text-to-image';
  useEffect(() => {
    let cancelled = false;
    void queueMicrotask(async () => {
      if (cancelled) return;
      if (!selectedTool || !renderfulConnected || imageEngine !== 'renderful') { setByokModelsLoading(false); setByokModels([]); setByokModelsError(''); setByokModel(''); return; }
      setByokModelsLoading(true); setByokModelsError(''); setByokModels([]); setByokModel('');
      try {
        const response = await renderfulInvoke({ byokAction: 'renderful_models', type: byokService });
        if (cancelled) return;
        if (!response.ok) { setByokModelsError(response.message || 'Katalog model Renderful gagal dimuat.'); return; }
        const loaded = Array.isArray(response.data?.models) ? response.data.models : [];
        setByokModels(loaded); if (loaded.length === 0) setByokModelsError('Tidak ada model yang tersedia untuk layanan ini.');
      } catch { if (!cancelled) setByokModelsError('Katalog model Renderful gagal dimuat.'); }
      finally { if (!cancelled) setByokModelsLoading(false); }
    });
    return () => { cancelled = true; };
  }, [selectedTool, renderfulConnected, imageEngine, byokService, renderfulInvoke, byokRetryTick]);
  const selectedByokModel = byokModels.some((item) => item.id === byokModel) ? byokModel : byokModels.length === 1 ? byokModels[0].id : '';
  const selectedExternalPrompt = useMemo(
    () => selectedTool
      ? buildAiImageToolExternalPrompt(selectedTool.id, {
          userBrief,
          variantId: activeVariant?.id || '',
          aspectRatio,
          promptOverride: (promptOverrides[selectedTool.id] as Record<string, string> | undefined) || null,
        })
      : '',
    [selectedTool, userBrief, activeVariant, aspectRatio, promptOverrides]
  );

  const allCatalogItems = useMemo<CatalogCatalogItem[]>(() => [
    ...availableFlagshipTools,
    ...availableNanoTools.map((tool): CatalogCatalogItem => ({ kind: 'nano_banana', tool })),
  ], [availableFlagshipTools, availableNanoTools]);

  const categoryCounts = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    for (const categoryName of NANO_BANANA_CATEGORIES) counts[categoryName] = 0;
    for (const item of allCatalogItems) {
      const itemCategory = item.kind === 'flagship' ? item.category : item.tool.category;
      counts[itemCategory] = (counts[itemCategory] || 0) + 1;
    }
    return counts;
  }, [allCatalogItems]);

  const filteredItems = useMemo(() => {
    const searchTerms = normalizeCatalogSearchText(query).split(' ').filter(Boolean);
    return allCatalogItems.filter((item) => {
      const itemCategory = item.kind === 'flagship' ? item.category : item.tool.category;
      if (category !== 'All' && itemCategory !== category) return false;
      if (searchTerms.length === 0) return true;

      let searchableFields: string[];
      if (item.kind === 'flagship') {
        searchableFields = [
          item.id, item.category, item.titleId, item.titleEn, item.badgeId, item.badgeEn,
          item.descId, item.descEn, item.outputId, item.outputEn, item.bestForId, item.bestForEn,
          CATEGORY_SEARCH_ALIASES[item.category] || '',
          FLAGSHIP_SEARCH_ALIASES[item.id] || '',
        ];
      } else {
        const tool = item.tool;
        const displayId = getAiImageToolDisplay(tool, 'id');
        const displayEn = getAiImageToolDisplay(tool, 'en');
        const categoryMeta = getAiImageCategoryMeta(tool.category);
        searchableFields = [
          tool.id, tool.title, tool.description, tool.category,
          tool.primaryContentCategory, ...(tool.relatedContentCategories || []),
          tool.inputMode, tool.output.kind, tool.output.format, ...(tool.output.aspectRatios || []),
          displayId.title, displayId.description, displayId.outputSummary, displayId.bestFor,
          displayId.inputBadge.label, displayId.functionBadge,
          displayEn.title, displayEn.description, displayEn.outputSummary, displayEn.bestFor,
          displayEn.inputBadge.label, displayEn.functionBadge,
          categoryMeta.labelId, categoryMeta.labelEn,
          CATEGORY_SEARCH_ALIASES[tool.category] || '',
          ...tool.inputSlots.flatMap((slot) => [slot.id, slot.label, slot.hint]),
          ...(tool.variants || []).flatMap((variant) => [variant.id, variant.labelId, variant.labelEn]),
        ];
      }

      const searchableText = normalizeCatalogSearchText(searchableFields.join(' '));
      return searchTerms.every((term) => searchableText.includes(term));
    });
  }, [allCatalogItems, category, query]);

  if (visibilityStatus !== 'ready') {
    return (
      <section className="rounded-2xl border border-paper-line bg-white p-10 text-center">
        {visibilityStatus === 'loading' ? (
          <div className="flex flex-col items-center gap-3 text-ink-secondary" role="status" aria-live="polite">
            <Loader2 className="h-5 w-5 animate-spin text-cinema-accent" aria-hidden="true" />
            <p className="text-sm font-medium">{t('Memeriksa ketersediaan AI Image Tools...', 'Checking AI Image Tools availability...')}</p>
          </div>
        ) : (
          <div className="mx-auto flex max-w-md flex-col items-center gap-3" role="alert">
            <AlertTriangle className="h-6 w-6 text-cinema-accent" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-ink">
              {t('Katalog belum dapat dimuat', 'Catalog could not be loaded')}
            </h2>
            <p className="text-sm leading-relaxed text-ink-secondary">
              {t(
                'Status ketersediaan tool belum dapat diverifikasi. Muat ulang status agar tool yang sudah dihapus tetap tidak tampil.',
                'Tool availability could not be verified. Retry so permanently deleted tools stay hidden.'
              )}
            </p>
            <button
              type="button"
              onClick={retryVisibility}
              className="mt-1 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-xs font-semibold text-paper transition-colors hover:bg-[#292826] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('Coba Lagi', 'Try Again')}
            </button>
          </div>
        )}
      </section>
    );
  }

  const selectTool = (tool: ToolDefinition) => {
    setUserBrief(returnContext?.brief || '');
    if (returnContext?.referenceImageDataUrl && tool.inputSlots[0]) {
      setUploaded({
        [tool.inputSlots[0].id]: {
          name: returnContext.referenceFileName || 'decoded-reference.webp',
          dataUrl: returnContext.referenceImageDataUrl,
        },
      });
    } else {
      setUploaded({});
    }
    setResultImage('');
    setResultPrompt('');
    navigate(`/tools?tool=${encodeURIComponent(tool.id)}${selectedContentCategoryId ? `&contentCategory=${encodeURIComponent(selectedContentCategoryId)}` : '&allCategories=1'}`);
  };

  const handleUpload = async (slotId: string, file?: File) => {
    if (!file || !selectedTool) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast({
        type: 'error',
        title: t('Format gambar tidak valid', 'Invalid image format'),
        message: t('Unggah file PNG, JPG, atau WEBP saja.', 'Upload PNG, JPG, or WEBP files only.'),
      });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast({
        type: 'error',
        title: t('Ukuran gambar terlalu besar', 'Image is too large'),
        message: t('Ukuran file asli maksimal 10 MB.', 'The original image must be 10 MB or smaller.'),
      });
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file, 768, 0.78);
      if (!dataUrl.startsWith('data:image/') || dataUrl.length > 2_500_000) {
        throw new Error(
          t(
            'Gambar hasil kompresi masih terlalu besar. Gunakan resolusi lebih kecil.',
            'The compressed image is still too large. Try a smaller image.'
          )
        );
      }
      setUploaded((current) => ({ ...current, [slotId]: { name: file.name, dataUrl } }));
      setResultImage('');
    } catch (error) {
      showToast({
        type: 'error',
        title: t('Gagal memproses gambar', 'Could not process image'),
        message:
          error instanceof Error
            ? error.message
            : t('Silakan pilih gambar lain.', 'Please choose another image.'),
      });
    }
  };

  const handleGenerate = async () => {
    if (!selectedTool) return;
    const selectedDisplay = getAiImageToolDisplay(selectedTool, lang);

    const hasAnyUploaded = selectedTool.inputSlots.some((slot) => Boolean(uploaded[slot.id]));
    if (selectedTool.inputMode === 'text_only' && !userBrief.trim()) {
      showToast({
        type: 'warning',
        title: t('Masukkan deskripsi visual', 'Add an image idea'),
        message: t(
          'Jelaskan subjek, objek, atau suasana gambar yang ingin dibuat.',
          'Describe the subject or visual you want to generate.'
        ),
      });
      return;
    }
    if (selectedTool.inputMode === 'image_optional' && !hasAnyUploaded && !userBrief.trim()) {
      showToast({
        type: 'warning',
        title: t('Unggah foto atau isi deskripsi', 'Upload a photo or enter a description'),
        message: t(
          'Untuk tool ini, unggah foto referensi atau tuliskan deskripsi konsep di kolom teks.',
          'Upload an optional reference image or describe your concept in the text box.'
        ),
      });
      return;
    }
    const missingSlot = selectedTool.inputSlots.find((slot) => slot.required && !uploaded[slot.id]);
    if (missingSlot) {
      const slotLabel =
        lang === 'id'
          ? AI_IMAGE_SLOT_TRANSLATIONS[missingSlot.id]?.labelId || missingSlot.label
          : missingSlot.label;
      showToast({
        type: 'warning',
        title: t('Gambar referensi wajib diunggah', 'Reference image required'),
        message: t(`Unggah terlebih dahulu: ${slotLabel}.`, `Upload: ${slotLabel}.`),
      });
      return;
    }
    if (usesOwnKey && (!renderfulConnected || byokModelsLoading || !selectedByokModel)) {
      showToast({ type: 'warning', title: t('Pilih model Renderful', 'Choose a Renderful model'), message: byokModelsError || 'Pilih model dari katalog lalu coba lagi.' });
      return;
    }
    if (!openRouterActive && imageEngine === 'platform' && !hasSufficientCredits(creditCost)) {
      showToast({
        type: 'warning',
        title: t('Saldo kredit tidak mencukupi', 'Not enough credits'),
        message: t(
          `Dibutuhkan ${creditCost} kredit untuk generate gambar ini. Silakan top up atau upgrade paket.`,
          `This generation needs ${creditCost} credits. Upgrade or top up to continue.`
        ),
      });
      navigate('/pricing');
      return;
    }

    setIsGenerating(true);
    setResultImage('');
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error(
          t(
            'Sesi login Anda telah berakhir. Silakan login kembali.',
            'Your Fixprom session has expired. Please sign in again.'
          )
        );
      }

      const referenceImages = selectedTool.inputSlots
        .filter((slot) => uploaded[slot.id])
        .map((slot) => ({ slotId: slot.id, dataUrl: uploaded[slot.id].dataUrl }));

      const response = await fetchWithOpenRouter('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session.access_token,
        },
        body: JSON.stringify({
          action: 'nano_banana_generate',
          payload: {
            toolId: selectedTool.id,
            variantId: activeVariant?.id || '',
            userBrief: userBrief.trim(),
            referenceImages,
            quality,
            aspectRatio,
            imageProvider: imageEngine,
            ...(usesOwnKey ? { imageModel: selectedByokModel } : {}),
          },
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success || !data.imageDataUrl) {
        throw new Error(
          data.message ||
            data.error ||
            t('Gagal menghasilkan gambar AI.', 'Image generation failed.')
        );
      }

      setResultImage(data.imageDataUrl);
      setResultPrompt(data.promptUsed || '');
      if (imageEngine === 'platform' && typeof data.newBalance === 'number') {
        syncCreditsBalance(data.newBalance, 'nano_banana_' + quality, data.creditsCost ?? creditCost);
      }
      const usedCredits = imageEngine === 'renderful' ? 0 : (data.creditsCost ?? creditCost);
      showToast({
        type: 'success',
        title: t('Gambar AI Berhasil Dibuat!', 'Image generated!'),
        message: t(
          imageEngine === 'renderful' ? `${selectedDisplay.title} siap diunduh memakai key Renderful Anda.` : `${selectedDisplay.title} siap diunduh (-${usedCredits} Kredit).`,
          imageEngine === 'renderful' ? `Your ${selectedDisplay.title} image is ready using your Renderful key.` : `Your ${selectedDisplay.title} image is ready (-${usedCredits} credits).`
        ),
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: t('Gagal Generate Gambar', 'Generation failed'),
        message:
          error instanceof Error
            ? error.message
            : t('Terjadi kesalahan tak terduga.', 'An unexpected error occurred.'),
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const slug = (selectedTool?.id || 'ai-image-tool').replace(/[^a-z0-9-]/g, '');
    const anchor = document.createElement('a');
    anchor.href = resultImage;
    anchor.download = 'fixprom-ai-image-' + slug + '-' + Date.now() + '.png';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleCopyToolPrompt = async (toolId: string, toolName: string, prompt: string) => {
    try {
      const copied = await copyAiImageToolPromptOnce(toolId, toolName, prompt);
      syncCreditsBalance(copied.balance, 'copy_ai_image_tool_prompt', copied.charged);
      showToast({
        type: 'success',
        title: t('Prompt berhasil disalin', 'Prompt copied successfully'),
        message: copied.charged > 0
          ? t('1 kredit digunakan untuk copy pertama tool ini. Copy berikutnya untuk tool yang sama gratis.', '1 credit was used for this tool’s first copy. Future copies of this tool are free.')
          : t('Tool ini sudah pernah Anda copy. Tidak ada kredit yang dipotong.', 'You have already copied this tool. No credits were deducted.'),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : t('Gagal menyalin prompt.', 'Could not copy the prompt.');
      showToast({
        type: 'warning',
        title: t('Prompt belum disalin', 'Prompt not copied'),
        message,
      });
      if ((error as { code?: string })?.code === 'INSUFFICIENT_CREDITS') navigate('/pricing');
    }
  };

  const handleCopyCatalogItem = async (item: CatalogCatalogItem) => {
    const toolId = item.kind === 'flagship' ? item.id : item.tool.id;
    const toolName = item.kind === 'flagship'
      ? item.titleEn
      : getAiImageToolDisplay(item.tool, 'en').title;
    const freshOverrides = await refreshPromptOverrides();
    const latestOverrides = freshOverrides || promptOverrides;
    const prompt = buildAiImageToolExternalPrompt(toolId, {
      promptOverride: (latestOverrides[toolId] as Record<string, string> | undefined) || null,
    });
    await handleCopyToolPrompt(toolId, toolName, prompt);
  };

  const handleCopyPrompt = async () => {
    if (!selectedTool || !selectedExternalPrompt) return;
    const freshOverrides = await refreshPromptOverrides();
    const latestOverrides = freshOverrides || promptOverrides;
    const latestPrompt = buildAiImageToolExternalPrompt(selectedTool.id, {
      userBrief,
      variantId: activeVariant?.id || '',
      aspectRatio,
      promptOverride: (latestOverrides[selectedTool.id] as Record<string, string> | undefined) || null,
    });
    await handleCopyToolPrompt(selectedTool.id, getAiImageToolDisplay(selectedTool, 'en').title, latestPrompt);
  };

  const renderImageEngineSelector = (perTool: boolean) => (
    <div className="rounded-xl border border-paper-line bg-white p-4 space-y-3" data-image-engine-selector>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <label className="block flex-1">
          <span className="mb-1 block text-xs font-semibold text-ink">{perTool ? t('Pengaturan mesin untuk tool ini', 'Engine override for this tool') : t('Pilih mesin render gambar', 'Choose image render engine')}</span>
          <select
            disabled={isGenerating}
            value={perTool ? (toolImageEngines[selectedTool?.id || ''] || 'inherit') : globalImageEngine}
            onChange={(event) => {
              const value = event.target.value;
              if (perTool && selectedTool) {
                const next = { ...toolImageEngines };
                if (value === 'inherit') delete next[selectedTool.id]; else next[selectedTool.id] = value as 'platform' | 'renderful';
                setToolImageEngines(next); window.localStorage.setItem('fixprom_image_engine_tools_v1', JSON.stringify(next));
              } else {
                const engine = value === 'renderful' ? 'renderful' : 'platform';
                setGlobalImageEngine(engine); window.localStorage.setItem('fixprom_image_engine_global_v1', engine);
              }
            }}
            aria-label={perTool ? 'Pilih provider render untuk tool ini' : 'Pilih provider render gambar'}
            className="min-h-11 w-full cursor-pointer rounded-xl border border-paper-line bg-paper px-3 py-2 text-base text-ink outline-none focus:border-cinema-accent sm:text-sm"
          >
            {perTool && <option value="inherit">Ikuti default global</option>}
            <option value="platform">Fixprom</option>
            {(BYOK_VIDEO_CONNECT_RELEASED || renderfulConnected || imageEngine === 'renderful') &&
              <option value="renderful" disabled={!BYOK_VIDEO_CONNECT_RELEASED && !renderfulConnected}>Renderful (API key saya)</option>}
          </select>
        </label>
        {usesOwnKey && renderfulConnected && selectedTool && (
          <label className="block flex-1">
            <span className="mb-1 block text-xs font-semibold text-ink">Model Renderful · {byokService === 'image-to-image' ? 'Image to Image' : 'Text to Image'}</span>
            <div className="flex gap-2">
              <select value={selectedByokModel} onChange={(event) => setByokModel(event.target.value)} disabled={byokModelsLoading || !byokModels.length} aria-label="Pilih model Renderful untuk gambar" className="min-h-11 w-full cursor-pointer rounded-xl border border-paper-line bg-paper px-3 py-2 text-base text-ink outline-none focus:border-cinema-accent disabled:opacity-50 sm:text-sm">
                {byokModels.length !== 1 && <option value="">{byokModelsLoading ? 'Memuat katalog model...' : byokModels.length ? 'Pilih model...' : 'Katalog belum tersedia'}</option>}
                {byokModels.map((item) => <option key={item.id} value={item.id}>{item.name || item.id}</option>)}
              </select>
              <button type="button" onClick={() => setByokRetryTick((value) => value + 1)} disabled={byokModelsLoading} aria-label="Muat ulang katalog model Renderful" className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-paper-line bg-paper text-ink-secondary hover:text-ink disabled:opacity-50"><RefreshCw className={'h-3.5 w-3.5 ' + (byokModelsLoading ? 'animate-spin' : '')} /></button>
            </div>
            {byokModelsError && <span role="alert" className="mt-1 block text-[11px] text-red-700">{byokModelsError}</span>}
          </label>
        )}
      </div>
      {imageEngine === 'renderful' ? (
        <p className="text-[11px] leading-relaxed text-ink-secondary">{renderfulConnected
          ? t('Biaya mengikuti tarif model di akun Renderful Anda.', 'Your Renderful account is billed at the model’s rate.')
          : BYOK_VIDEO_CONNECT_RELEASED
            ? t('Hubungkan dan verifikasi API key Renderful di halaman BYOK untuk melanjutkan.', 'Connect and verify your Renderful API key in BYOK to continue.')
            : t('Koneksi Renderful belum tersedia. Pilih Fixprom untuk memakai kredit Fixprom.', 'The Renderful connection is unavailable. Select Fixprom to use Fixprom credits.')}</p>
      ) : (
        <p className="text-[11px] leading-relaxed text-ink-secondary">Render memakai kredit Fixprom. {renderfulConnected ? 'Anda dapat memilih Renderful untuk memakai API key sendiri.' : BYOK_VIDEO_CONNECT_RELEASED ? 'Hubungkan API key provider gambar di halaman BYOK untuk memakai kuota sendiri.' : ''}</p>
      )}
    </div>
  );

  return (
    <section className="space-y-5">
      {!selectedTool && renderImageEngineSelector(false)}
      {!selectedTool ? (
        <>
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-cinema-accent">
                  {t('AI Image Tools · 6 Kategori Visual', 'AI Image Tools · 6 Visual Categories')}
                </div>
                <h2 className="mt-1 font-display text-xl font-bold text-ink">
                  {t('Jelajahi Semua AI Image Tools', 'Explore All AI Image Tools')}
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-ink-secondary">
                  {t(
                    'Temukan seluruh ' + visibleToolTotal + ' tools berdasarkan nama, fungsi, kategori, input, atau hasil gambar.',
                    'Find all ' + visibleToolTotal + ' tools by name, function, category, input type, or visual output.'
                  )}
                </p>
              </div>
              <div className="rounded-lg border border-paper-line bg-white px-3 py-2 text-xs text-ink-muted">
                <strong className="text-ink">{visibleToolTotal}</strong> {t('tools tersedia', 'tools available')} · {visibleImageRequired} {t('wajib foto', 'require photo')} · {visibleImageOptional} {t('foto opsional', 'optional photo')}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {NANO_BANANA_CATEGORIES.map((categoryName) => {
                const meta = getAiImageCategoryMeta(categoryName);
                const isSelected = category === categoryName;
                const count = categoryCounts[categoryName] || 0;
                return (
                  <button
                    key={categoryName}
                    type="button"
                    onClick={() => setCategory(isSelected ? 'All' : categoryName)}
                    aria-pressed={isSelected}
                    className={'group relative overflow-hidden rounded-xl border bg-white text-left transition-colors duration-150 cursor-pointer ' +
                      (isSelected ? 'border-ink ring-2 ring-ink/10' : 'border-paper-line hover:border-ink/35')}
                  >
                    <div className="relative h-36 w-full overflow-hidden border-b border-paper-line bg-paper-subtle">
                      <img
                        src={meta.previewImage}
                        alt={lang === 'id' ? meta.labelId : meta.labelEn}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-paper">
                        <span>{meta.symbol}</span>
                        <span>{lang === 'id' ? meta.badgeId : meta.badgeEn}</span>
                      </div>
                      <div className="absolute right-2.5 top-2.5 rounded-md border border-white/15 bg-ink/85 px-2.5 py-1 text-[11px] font-mono text-paper">
                        {count} {t('tools', 'tools')}
                      </div>
                    </div>
                    <div className="space-y-1.5 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-ink group-hover:text-cinema-accent">
                          {lang === 'id' ? meta.labelId : meta.labelEn}
                        </h3>
                        <span className="shrink-0 text-xs font-semibold text-cinema-accent">
                          {isSelected ? t('Aktif ✓', 'Active ✓') : t('Filter →', 'Filter →')}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                        {lang === 'id' ? meta.summaryId : meta.summaryEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t(
                'Cari berdasarkan fungsi, kategori, atau nama… contoh: foto produk, karakter 3D, poster makanan',
                'Search by function, category, or name… e.g. product photo, 3D character, food poster'
              )}
              aria-label={t('Cari AI Image Tools', 'Search AI Image Tools')}
              className="w-full rounded-xl border border-paper-line bg-white py-3 pl-10 pr-3 text-base text-ink outline-none placeholder:text-ink-muted focus:border-ink sm:text-sm"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setCategory('All')}
              aria-pressed={category === 'All'}
              className={'whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ' +
                (category === 'All'
                  ? 'border-ink bg-ink text-paper font-semibold'
                  : 'border-paper-line bg-white text-ink-secondary hover:border-ink/35 hover:text-ink')}
            >
              {t('Semua Kategori (' + visibleToolTotal + ')', 'All Categories (' + visibleToolTotal + ')')}
            </button>
            {NANO_BANANA_CATEGORIES.map((categoryName) => {
              const meta = getAiImageCategoryMeta(categoryName);
              const isSelected = category === categoryName;
              return (
                <button
                  key={categoryName}
                  type="button"
                  onClick={() => setCategory(isSelected ? 'All' : categoryName)}
                  aria-pressed={isSelected}
                  className={'whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ' +
                    (isSelected
                      ? 'border-ink bg-ink text-paper font-semibold'
                      : 'border-paper-line bg-white text-ink-secondary hover:border-ink/35 hover:text-ink')}
                >
                  {meta.symbol} {lang === 'id' ? meta.labelId : meta.labelEn} ({categoryCounts[categoryName] || 0})
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-display text-base font-bold text-ink">
              {category === 'All'
                ? t('Semua tools visual', 'All visual tools')
                : (lang === 'id'
                    ? getAiImageCategoryMeta(category).labelId
                    : getAiImageCategoryMeta(category).labelEn)}
            </h3>
            <p className="text-xs text-ink-muted tabular-nums">
              {query.trim()
                ? t(filteredItems.length + ' dari ' + visibleToolTotal + ' tools cocok', filteredItems.length + ' of ' + visibleToolTotal + ' tools match')
                : t('Menampilkan ' + filteredItems.length + ' dari ' + visibleToolTotal + ' tools', 'Showing ' + filteredItems.length + ' of ' + visibleToolTotal + ' tools')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map((item) => {
              if (item.kind === 'flagship') {
                const catMeta = getAiImageCategoryMeta(item.category);
                const title = lang === 'id' ? item.titleId : item.titleEn;
                const desc = lang === 'id' ? item.descId : item.descEn;
                const outputText = lang === 'id' ? item.outputId : item.outputEn;
                const bestForText = lang === 'id' ? item.bestForId : item.bestForEn;
                const inputLabel = lang === 'id' ? item.inputBadgeId : item.inputBadgeEn;
                return (
                  <div key={item.id} className="overflow-hidden rounded-xl border border-cinema-accent/40 bg-white">
                    <button
                      type="button"
                      onClick={() => navigate('/tools?tab=' + item.tabTarget + (selectedContentCategoryId ? '&contentCategory=' + encodeURIComponent(selectedContentCategoryId) : ''))}
                      className="group flex w-full flex-col justify-between text-left transition-colors duration-150 hover:bg-paper-subtle cursor-pointer"
                    >
                    <div>
                      <div className="relative aspect-video w-full overflow-hidden border-b border-paper-line bg-paper-subtle">
                        <img
                          src={item.previewUrl}
                          alt={title}
                          loading="lazy"
                          onError={(event) => {
                            if (event.currentTarget.src !== window.location.origin + item.fallbackUrl) {
                              event.currentTarget.src = item.fallbackUrl;
                            }
                          }}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <span className="absolute left-2.5 top-2.5 rounded-md bg-ink/85 px-2 py-0.5 text-[10px] font-semibold text-paper">
                          {inputLabel}
                        </span>
                      </div>
                      <div className="space-y-2 p-4">
                        <h3 className="font-display text-sm font-bold text-ink group-hover:text-cinema-accent">{title}</h3>
                        <p className="text-xs leading-relaxed text-ink-secondary">{desc}</p>
                        <div className="space-y-1 border-t border-paper-line/80 pt-1.5 text-[11px] leading-snug">
                          <div><strong className="text-emerald-800">{t('Hasil akhir: ', 'Output: ')}</strong>{outputText}</div>
                          <div className="text-ink-secondary"><strong className="text-ink">{t('Cocok untuk: ', 'Best for: ')}</strong>{bestForText}</div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-paper-line bg-[#fbf7f2] px-4 py-2.5">
                      <span className="text-xs font-medium text-ink-secondary">{lang === 'id' ? catMeta.labelId : catMeta.labelEn}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-cinema-accent">
                        {usesOwnKey ? t('Hanya Fixprom', 'Fixprom only') : t('Buka studio', 'Open studio')} <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    </button>
                    {(toolImageEngines[item.id] || globalImageEngine) === 'platform' && (<div className="border-t border-paper-line bg-[#fbf7f2] p-2.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyCatalogItem(item)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-paper-line bg-white px-3 py-2 text-xs font-semibold text-ink hover:border-cinema-accent hover:text-cinema-accent cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" /> {t('Copy Prompt · 1 Kredit pertama kali', 'Copy Prompt · 1 credit first time')}
                      </button>
                    </div>)}
                  </div>
                );
              }

              const tool = item.tool;
              const display = getAiImageToolDisplay(tool, lang);
              const preview = getAiImageToolPreview(tool.id, tool.category);
              const catMeta = getAiImageCategoryMeta(tool.category);
              return (
                <div key={tool.id} className="overflow-hidden rounded-xl border border-paper-line bg-white">
                  <button
                    type="button"
                    onClick={() => selectTool(tool)}
                    className="group flex w-full flex-col justify-between text-left transition-colors duration-150 hover:bg-paper-subtle cursor-pointer"
                  >
                  <div>
                    <div className="relative aspect-video w-full overflow-hidden border-b border-paper-line bg-paper-subtle">
                      <img
                        src={preview.url}
                        alt={display.title}
                        loading="lazy"
                        onError={(event) => {
                          if (event.currentTarget.src !== window.location.origin + preview.fallbackUrl) {
                            event.currentTarget.src = preview.fallbackUrl;
                          }
                        }}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span
                        className={'absolute left-2.5 top-2.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold ' +
                          (display.inputBadge.kind === 'required'
                            ? 'border-paper-line bg-white/95 text-ink'
                            : display.inputBadge.kind === 'optional'
                              ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900'
                              : 'border-cinema-accent/20 bg-cinema-accent/10 text-cinema-accent')}
                      >
                        {display.inputBadge.label}
                      </span>
                      {tool.variants && tool.variants.length > 1 && (
                        <span className="absolute right-2.5 top-2.5 rounded-md bg-cinema-accent px-2 py-0.5 text-[10px] font-semibold text-white">
                          {tool.variants.length} {t('variasi', 'variations')}
                        </span>
                      )}
                    </div>
                    <div className="space-y-2 p-4">
                      <h3 className="font-display text-sm font-bold text-ink group-hover:text-cinema-accent">{display.title}</h3>
                      <p className="text-xs leading-relaxed text-ink-secondary">{display.description}</p>
                      <div className="space-y-1 border-t border-paper-line/80 pt-1.5 text-[11px] leading-snug">
                        <div><strong className="text-emerald-800">{t('Hasil akhir: ', 'Output: ')}</strong>{display.outputSummary}</div>
                        {display.bestFor && <div className="text-ink-secondary"><strong className="text-ink">{t('Cocok untuk: ', 'Best for: ')}</strong>{display.bestFor}</div>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-paper-line bg-[#fbf7f2] px-4 py-2.5">
                    <span className="text-xs font-medium text-ink-secondary">{lang === 'id' ? catMeta.labelId : catMeta.labelEn}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-cinema-accent">
                      {t('Gunakan tool', 'Use tool')} <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  </button>
                  {(toolImageEngines[tool.id] || globalImageEngine) === 'platform' && (<div className="border-t border-paper-line bg-[#fbf7f2] p-2.5">
                    <button
                      type="button"
                      onClick={() => void handleCopyCatalogItem(item)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-paper-line bg-white px-3 py-2 text-xs font-semibold text-ink hover:border-cinema-accent hover:text-cinema-accent cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" /> {t('Copy Prompt · 1 Kredit pertama kali', 'Copy Prompt · 1 credit first time')}
                    </button>
                  </div>)}
                </div>
              );
            })}
          </div>

          {filteredItems.length === 0 && (
            <div className="rounded-xl border border-dashed border-[#c7bfb0] bg-white p-10 text-center text-sm text-ink-secondary">
              {t('Tidak ada tool yang cocok. Coba kata kunci atau kategori lain.', 'No tools match this search. Try another keyword or category.')}
            </div>
          )}
        </>
      ) : (
        (() => {
          const display = getAiImageToolDisplay(selectedTool, lang);
          const preview = getAiImageToolPreview(selectedTool.id, selectedTool.category);
          return (
            <>
              <button
                type="button"
                onClick={() => navigate('/tools')}
                className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-ink cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />{' '}
                {t('Kembali ke semua AI Image Tools', 'Back to all AI Image Tools')}
              </button>
              {renderImageEngineSelector(true)}

              <div className="rounded-xl border border-paper-line bg-white p-4 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-paper-line pb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <img
                      src={preview.url}
                      alt={display.title}
                      onError={(e) => {
                        if (e.currentTarget.src !== window.location.origin + preview.fallbackUrl) {
                          e.currentTarget.src = preview.fallbackUrl;
                        }
                      }}
                      className="aspect-video w-full sm:w-40 shrink-0 rounded-xl border border-paper-line object-cover"
                    />
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wide text-cinema-accent">
                        {display.functionBadge}
                      </div>
                      <h2 className="mt-1 font-display text-lg sm:text-xl font-bold text-ink">
                        {display.title}
                      </h2>
                      <p className="mt-1 text-xs text-ink-secondary">{display.description}</p>
                      <div className="mt-2.5 p-2.5 rounded-lg bg-paper border border-paper-line text-xs space-y-1">
                        <div>
                          <span className="font-semibold text-emerald-800">{t('Hasil Akhir Gambar: ', 'Final Visual Output: ')}</span>
                          <span className="text-ink">{display.outputSummary}</span>
                        </div>
                        {display.bestFor && (
                          <div>
                            <span className="font-semibold text-ink">{t('Cocok untuk: ', 'Best for: ')}</span>
                            <span className="text-ink-secondary">{display.bestFor}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span
                      className={
                        'w-fit rounded-md border px-2.5 py-1 text-xs font-semibold ' +
                        (selectedTool.inputMode === 'image_required'
                          ? 'border-cinema-accent/25 bg-cinema-accent/10 text-cinema-accent'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800')
                      }
                    >
                      {display.inputBadge.label}
                    </span>
                  </div>
                </div>

                {selectedTool.inputSlots.length > 0 && (
                  <div className={selectedTool.inputSlots.length === 1 ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 md:grid-cols-2 gap-3'}>
                    {selectedTool.inputSlots.map((slot) => {
                      const image = uploaded[slot.id];
                      const slotLabel =
                        lang === 'id'
                          ? AI_IMAGE_SLOT_TRANSLATIONS[slot.id]?.labelId || slot.label
                          : slot.label;
                      const slotHint =
                        lang === 'id'
                          ? AI_IMAGE_SLOT_TRANSLATIONS[slot.id]?.hintId || slot.hint
                          : slot.hint;
                      return (
                        <div
                          key={slot.id}
                          className="rounded-xl border border-paper-line bg-paper p-3.5 space-y-3"
                        >
                          <div>
                            <div className="text-xs font-semibold text-ink">
                              {slotLabel}{' '}
                              {slot.required ? (
                                <span className="text-red-600">*</span>
                              ) : (
                                <span className="font-normal text-emerald-800">
                                  ({t('Opsional', 'Optional')})
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-ink-secondary">{slotHint}</p>
                          </div>
                          {image ? (
                            <div className="flex items-center gap-3 bg-white p-2.5 rounded-lg border border-paper-line">
                              <img
                                src={image.dataUrl}
                                alt={slotLabel}
                                className="h-16 w-16 rounded-lg border border-paper-line object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-xs font-semibold text-ink">{image.name}</div>
                                <div className="text-xs text-emerald-800">
                                  {t('Terkompresi & siap diproses', 'Compressed and ready')}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setUploaded((current) => {
                                    const next = { ...current };
                                    delete next[slot.id];
                                    return next;
                                  })
                                }
                                className="rounded-lg p-2 text-ink-muted hover:bg-red-50 hover:text-red-700 cursor-pointer"
                                aria-label={t('Hapus gambar referensi', 'Remove reference image')}
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#c7bfb0] bg-white p-5 text-center transition-colors hover:border-cinema-accent">
                              <ImagePlus className="h-6 w-6 text-cinema-accent" />
                              <span className="mt-2 text-xs font-semibold text-ink">
                                {slot.required
                                  ? t('Unggah Gambar Referensi', 'Upload reference image')
                                  : t('Unggah Gambar Referensi (Opsional)', 'Upload reference image (optional)')}
                              </span>
                              <span className="mt-1 text-xs text-ink-muted">
                                {t(
                                  'PNG, JPG, WEBP · maks 10 MB sebelum kompresi otomatis',
                                  'PNG, JPG, WEBP · max 10 MB before compression'
                                )}
                              </span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  event.target.value = '';
                                  void handleUpload(slot.id, file);
                                }}
                              />
                            </label>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {selectedTool.variants && selectedTool.variants.length > 1 && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-ink">
                      {t('Pilih variasi hasil', 'Choose a visual variation')}
                    </label>
                    <select
                      value={activeVariant?.id || ''}
                      onChange={(event) => {
                        setSelectedVariantId(event.target.value);
                        setResultImage('');
                        setResultPrompt('');
                      }}
                      className="w-full rounded-xl border border-paper-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-ink"
                    >
                      {selectedTool.variants.map((variant) => (
                        <option key={variant.id} value={variant.id}>
                          {lang === 'id' ? variant.labelId : variant.labelEn}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-ink-muted">
                      {t('Setiap variasi memakai arahan visual dan referensi kreatif yang berbeda.', 'Each variation uses its own visual direction and source inspiration.')}
                    </p>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                    <label className="text-xs font-semibold text-ink">
                      {t('Deskripsi & Instruksi Kustomisasi', 'Description & Customization Instructions')}
                      {selectedTool.inputMode === 'image_optional' &&
                        !selectedTool.inputSlots.some((slot) => Boolean(uploaded[slot.id])) && (
                          <span className="text-red-600"> *</span>
                        )}
                    </label>
                    <span className="text-xs text-cinema-accent font-medium">
                      {display.inputGuide}
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    maxLength={4000}
                    value={userBrief}
                    onChange={(event) => setUserBrief(event.target.value)}
                    placeholder={display.placeholder}
                    className="w-full resize-y rounded-xl border border-paper-line bg-paper p-3.5 text-base sm:text-sm text-ink placeholder:text-ink-muted outline-none focus:border-ink focus:bg-white"
                  />
                  <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>
                      {t(
                        'Bisa ditulis dalam Bahasa Indonesia maupun Inggris.',
                        'Write in Indonesian or English.'
                      )}
                    </span>
                    <span className="font-mono">{userBrief.length}/4000</span>
                  </div>
                </div>

                <div className={usesOwnKey ? "grid grid-cols-1" : "grid grid-cols-1 sm:grid-cols-3 gap-3"}>
                  <label className="space-y-1.5">
                    <span className="block text-xs font-semibold text-ink">
                      {t('Rasio Output', 'Output ratio')}
                    </span>
                    <select
                      value={aspectRatio}
                      onChange={(event) => setAspectRatio(event.target.value as AspectRatio)}
                      className="w-full rounded-xl border border-paper-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-ink cursor-pointer"
                    >
                      <option value="1:1">1:1 Square (Feed)</option>
                      <option value="3:4">3:4 Vertical (Commercial Studio)</option>
                      <option value="16:9">16:9 Landscape (Wide)</option>
                      <option value="4:5">4:5 Portrait (Catalog/IG)</option>
                      <option value="9:16">9:16 Vertical (Reels/TikTok)</option>
                    </select>
                  </label>
                  {!usesOwnKey && (<>
                  <label className="space-y-1.5">
                    <span className="block text-xs font-semibold text-ink">
                      {t('Kualitas Render', 'Generation quality')}
                    </span>
                    <select
                      value={quality}
                      onChange={(event) => setQuality(event.target.value as Quality)}
                      className="w-full rounded-xl border border-paper-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-ink cursor-pointer"
                    >
                      <option value="medium">
                        {t(
                          `Standard · ${(openRouterActive?0:creditCostFor('medium'))} Kredit`,
                          `Standard · ${(openRouterActive?0:creditCostFor('medium'))} credits`
                        )}
                      </option>
                      <option value="high">
                        {t(
                          `Ultra HD · ${(openRouterActive?0:creditCostFor('high'))} Kredit`,
                          `Ultra HD · ${(openRouterActive?0:creditCostFor('high'))} credits`
                        )}
                      </option>
                    </select>
                  </label>
                  <div className="flex flex-col justify-end rounded-xl border border-cinema-accent/25 bg-[#fbf7f2] p-3">
                    <span className="text-[11px] uppercase tracking-wide text-ink-muted font-semibold">
                      {t('Biaya per Gambar', 'Cost per image')}
                    </span>
                    <strong className="mt-1 font-display text-lg text-cinema-accent tabular-nums">
                      {creditCost} {t('Kredit', 'credits')}
                    </strong>
                  </div>
                  </>)}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-paper-line pt-4">
                  <div className="text-xs text-ink-muted">
                    {usesOwnKey ? t('Gambar dan instruksi dikirim ke Renderful.', 'Images and instructions are sent to Renderful.') : selectedTool.inputMode === 'image_required'
                      ? t(
                          'Foto referensi diproses secara privat hanya untuk sesi pembuatan gambar ini.',
                          'Reference images are processed privately for this generation only.'
                        )
                      : t(
                          'Siap merender visual sesuai rasio & kualitas pilihan Anda.',
                          'Ready to render in your selected ratio and quality.'
                        )}
                  </div>
                  {!usesOwnKey && (<button
                    type="button"
                    onClick={() => void handleCopyPrompt()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-paper-line bg-white px-4 py-3 text-sm font-semibold text-ink transition-colors hover:border-cinema-accent hover:text-cinema-accent cursor-pointer"
                  >
                    <Copy className="h-4 w-4" /> {t('Copy Prompt · 1 Kredit pertama kali', 'Copy Prompt · 1 credit first time')}
                  </button>)}
                  <button
                    type="button"
                    disabled={isGenerating || (usesOwnKey && (!renderfulConnected || byokModelsLoading || !selectedByokModel))}
                    onClick={() => void handleGenerate()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-paper transition-colors hover:bg-[#292826] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                  >
                    {isGenerating ? (
                      <span className="animate-pulse">
                        {t('Sedang Merender Gambar AI...', 'Generating image...')}
                      </span>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />{' '}
                        {usesOwnKey ? t('Generate dengan Renderful', 'Generate with Renderful') : t(
                          `Generate Gambar · ${creditCost} Kredit`,
                          `Generate image · ${creditCost} credits`
                        )}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {resultImage && (
                <div className="rounded-xl border border-emerald-200 bg-white p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                        <Check className="h-4 w-4 text-emerald-700" />{' '}
                        {t('Gambar AI berhasil dibuat', 'Image generated successfully')}
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">
                        {display.title}{activeVariant ? ` · ${lang === 'id' ? activeVariant.labelId : activeVariant.labelEn}` : ''} · {aspectRatio} · PNG
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const primarySlotId = selectedTool.inputSlots?.[0]?.id || '';
                          const isProductLikeTool =
                            selectedTool.category === 'Product & Brand' ||
                            selectedTool.category === 'Food & Drink' ||
                            ['product', 'package', 'food', 'object', 'logo'].includes(primarySlotId) ||
                            ['product-story', 'affiliate-marketing'].includes(selectedTool.primaryContentCategory);
                          const inferredSlot =
                            returnContext?.targetSlot ||
                            (isProductLikeTool ? 'product' : 'model');
                          completeToolToStudio({
                            dataUrl: resultImage,
                            fileName: `${selectedTool.id}-${Date.now()}.png`,
                            categoryId:
                              returnContext?.categoryId || selectedContentCategoryId || selectedTool.primaryContentCategory ||
                              (isProductLikeTool
                                ? 'product-story'
                                : 'microdrama'),
                            targetSlot: inferredSlot,
                            toolTitle: display.title,
                            isFashion3qv: false,
                            promptUsed: resultPrompt,
                          });
                          navigate('/studio');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-paper hover:bg-[#292826] cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>
                          {returnContext
                            ? t(
                                `Gunakan ke Storyboard (${returnContext.categoryName})`,
                                `Use in Storyboard (${returnContext.categoryName})`
                              )
                            : t('Gunakan ke Storyboard Studio', 'Use in Storyboard Studio')}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleDownload}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" /> {t('Unduh PNG', 'Download PNG')}
                      </button>
                    </div>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-paper-line bg-paper">
                    <img
                      src={resultImage}
                      alt={'Generated ' + display.title}
                      className="mx-auto max-h-180 w-full object-contain"
                    />
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-paper-line bg-white p-3 text-xs leading-relaxed text-ink-muted">
                {t('Inspirasi template:', 'Template credit:')}{' '}
                <a
                  href={selectedSource?.url || selectedTool.source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cinema-accent font-medium hover:underline"
                >
                  {selectedSource?.author || selectedTool.source.author}
                </a>
                {' · '}CC BY 4.0
              </div>
            </>
          );
        })()
      )}
    </section>
  );
};
