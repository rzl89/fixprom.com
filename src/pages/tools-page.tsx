import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Sparkles,
  Lock,
  ArrowRight,
  Upload,
  X,
  Download,
  Copy,
  Check,
  Wand2,
  Package,
  Camera,
  UserCheck,
  Layers,
  Zap,
  Eye,
  ZoomIn,
} from 'lucide-react';
import { BentoTile, Button, Badge, Input, Textarea } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useSubscriptionStore, calculateActionCredits, isPaidTier, defaultCreditsForTier } from '@/stores/subscription-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import { useAdminStore } from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { supabase } from '@/lib/supabase';
import { compressImageToDataUrl } from '@/lib/image-compress';
import {
  AI_MODEL_GALLERY,
  mergeGalleryModels,
  type GalleryModelEntry,
} from '@/lib/flowstoryboard/product-ad-models.mjs';
import {
  STUDIO_3QV_CREDIT_COST,
  STUDIO_3QV_PRODUCT_CATEGORIES,
  STUDIO_3QV_BACKGROUND_OPTIONS,
  STUDIO_3QV_POSE_STYLES,
  STUDIO_3QV_ASPECT_RATIOS,
  resolveStudio3qvAspectRatio,
  buildFashion3QuarterViewPrompt,
  type Studio3qvAspectRatioId,
} from '@/lib/flowstoryboard/fashion-studio.mjs';
import { PackshotStudioWorkspace } from '@/components/tools/PackshotStudioWorkspace';
import { NanoBananaPromptStudio } from '@/components/tools/NanoBananaPromptStudio';

type ToolTabId = 'fashion_3qv' | 'packshot_studio' | 'nano_banana_studio' | 'character_soon';

export const ToolsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const { t } = useLanguageStore();
  const {
    subscription,
    hasSufficientCredits,
    syncCreditsBalance,
  } = useSubscriptionStore();
  const { returnContext, completeToolToStudio, clearReturnContext } = useStudioBridgeStore();
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 69000);
  const aiModelGalleryOverrides = useAdminStore((s) => s.settings.aiModelGalleryOverrides);
  const fetchAiModelGalleryOverrides = useAdminStore((s) => s.fetchAiModelGalleryOverrides);
  const galleryModels = useMemo(
    () => mergeGalleryModels(aiModelGalleryOverrides),
    [aiModelGalleryOverrides]
  );

  useEffect(() => {
    void fetchAiModelGalleryOverrides();
  }, [fetchAiModelGalleryOverrides]);

  const formattedMonthlyPrice = `Rp ${proPriceMonthly.toLocaleString('id-ID')}`;
  const isPro = isPaidTier(subscription.tier);
  const tierLabel = subscription.tier === 'studio' ? 'Studio Business' : 'Creator Pro';

  const [activeTool, setActiveTool] = useState<ToolTabId>(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    if (tab === 'packshot_studio' || tab === 'nano_banana_studio' || tab === 'fashion_3qv') {
      return tab;
    }
    return 'fashion_3qv';
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab');
    const toolParam = params.get('tool');
    if (toolParam) {
      setActiveTool('nano_banana_studio');
    } else if (tab === 'packshot_studio' || tab === 'nano_banana_studio' || tab === 'fashion_3qv') {
      setActiveTool(tab);
    }
  }, [location.search]);

  const [faceMode, setFaceMode] = useState<'custom' | 'gallery'>('custom');
  const [galleryModelId, setGalleryModelId] = useState<string>(AI_MODEL_GALLERY[0]?.id || 'f_01');
  const [galleryGenderFilter, setGalleryGenderFilter] = useState<'all' | 'Female' | 'Male'>('all');
  const [zoomedGalleryModel, setZoomedGalleryModel] = useState<GalleryModelEntry | null>(null);
  const [faceImage, setFaceImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [outfitImage, setOutfitImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [productCategory3qv] = useState<string>('wearable');
  const [productName3qv, setProductName3qv] = useState<string>(() => returnContext?.productBrandName || '');

  useEffect(() => {
    if (returnContext?.productBrandName && !productName3qv) {
      setProductName3qv(returnContext.productBrandName);
    }
  }, [returnContext, productName3qv]);
  const [backgroundId3qv, setBackgroundId3qv] = useState<string>('auto');
  const [poseStyleId3qv, setPoseStyleId3qv] = useState<string>('auto');
  const [aspectRatio3qv, setAspectRatio3qv] = useState<Studio3qvAspectRatioId>('wide');
  const [outfitNotes, setOutfitNotes] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [resultImageUrl, setResultImageUrl] = useState<string>('');
  const [resultPrompt, setResultPrompt] = useState<string>('');
  const [showPromptPreview, setShowPromptPreview] = useState<boolean>(false);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const creditCalc = calculateActionCredits('fashion_3qv_medium', 0);
  const creditCost = creditCalc.totalCost || STUDIO_3QV_CREDIT_COST;

  const activeCategoryMeta =
    STUDIO_3QV_PRODUCT_CATEGORIES.find((c) => c.id === productCategory3qv) || STUDIO_3QV_PRODUCT_CATEGORIES[0];
  const activeRatioMeta = resolveStudio3qvAspectRatio(aspectRatio3qv);
  const activeBackgroundMeta =
    STUDIO_3QV_BACKGROUND_OPTIONS.find((b) => b.id === backgroundId3qv) || STUDIO_3QV_BACKGROUND_OPTIONS[0];
  const activePoseMeta =
    STUDIO_3QV_POSE_STYLES.find((p) => p.id === poseStyleId3qv) || STUDIO_3QV_POSE_STYLES[0];

  const livePromptText = buildFashion3QuarterViewPrompt({
    faceMode,
    galleryModelId,
    outfitNotes,
    productCategory: productCategory3qv,
    productName: productName3qv,
    backgroundId: backgroundId3qv,
    poseStyleId: poseStyleId3qv,
    aspectRatio: aspectRatio3qv,
    hasFaceImage: faceMode === 'custom' ? Boolean(faceImage) : Boolean(galleryModelId),
    models: galleryModels,
  });

  // Creator Pro Exclusive Lock Screen
  if (!isPro) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center animate-fade-in p-4">
        <div className="max-w-md w-full text-center space-y-6 p-6 sm:p-8 rounded-xl bg-white border border-paper-line">
          <div className="w-14 h-14 rounded-xl bg-cinema-accent/10 border border-cinema-accent/25 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-cinema-accent" />
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
              AI Creative Tools Studio
            </h2>
            <p className="text-sm font-semibold text-cinema-accent">
              {t(`Fitur eksklusif Creator Pro — ${formattedMonthlyPrice}/bln`, `Exclusive to Creator Pro — ${formattedMonthlyPrice}/mo`)}
            </p>
            <p className="text-xs text-ink-secondary leading-relaxed pt-1">
              {t(
                'Gabungkan foto wajah model & foto outfit / dress fashion menjadi 1 lembar studio 3 sudut pandang (Kiri, Depan, Kanan) siap pakai untuk katalog dan iklan video AI.',
                'Combine a model face photo and a fashion outfit / dress photo into a clean 3-angle studio sheet (Left, Front, Right).'
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-paper border border-paper-line text-left space-y-2.5">
            {[
              'Outfit 3 Quarter View Studio (Khusus Fashion & Busana)',
              'Product Packshot Studio v3 (1–4 Sudut, 6 Preset Komersial & Vision QA)',
              'AI Image Tools — 80 Tools Spesialis (Fotografi, 3D, Produk, Kuliner, Poster & UI)',
              'Salin Prompt Lengkap Gratis (0 Kredit)',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs text-ink-secondary">
                <Sparkles className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <Button
            variant="ink"
            size="lg"
            icon={<ArrowRight className="w-4 h-4 text-paper" />}
            onClick={() => navigate('/pricing')}
            className="w-full font-semibold"
          >
            {t('Upgrade ke Creator Pro Sekarang', 'Upgrade to Creator Pro Now')}
          </Button>
        </div>
      </div>
    );
  }

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(resultPrompt || livePromptText);
      setCopiedPrompt(true);
      showToast({
        type: 'success',
        title: 'Prompt Tersalin! (0 Kredit / Gratis)',
        message: 'Prompt OUTFIT 3 QUARTER VIEW siap digunakan.',
      });
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      showToast({
        type: 'error',
        title: 'Gagal Menyalin',
        message: 'Silakan salin manual dari kotak preview prompt.',
      });
      setShowPromptPreview(true);
    }
  };

  const handleGenerateImage = async () => {
    if (!outfitImage) {
      showToast({
        type: 'warning',
        title: 'Foto Outfit / Dress Wajib Diunggah',
        message: 'Silakan unggah foto outfit / busana fashion (Image 2) terlebih dahulu.',
      });
      return;
    }
    if (faceMode === 'custom' && !faceImage) {
      showToast({
        type: 'warning',
        title: 'Foto Wajah Model Belum Ada',
        message: 'Unggah foto wajah model (Image 1) atau pilih salah satu model dari AI Model Gallery.',
      });
      return;
    }
    if (!hasSufficientCredits(creditCost)) {
      showToast({
        type: 'warning',
        title: 'Saldo Kredit Tidak Cukup',
        message: `Dibutuhkan ${creditCost} Kredit untuk generate gambar rasio ${activeRatioMeta.label} (${activeRatioMeta.size}).`,
      });
      navigate('/pricing');
      return;
    }

    setIsGenerating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Sesi login tidak ditemukan. Silakan login ulang.');
      }

      let resolvedFaceDataUrl = faceMode === 'custom' ? faceImage?.dataUrl || '' : '';
      if (faceMode === 'gallery') {
        const activeGalleryModel = galleryModels.find((m) => m.id === galleryModelId);
        if (activeGalleryModel?.previewImage) {
          if (activeGalleryModel.previewImage.startsWith('data:image/')) {
            resolvedFaceDataUrl = activeGalleryModel.previewImage;
          } else {
            try {
              const imgResp = await fetch(activeGalleryModel.previewImage);
              if (imgResp.ok) {
                const blob = await imgResp.blob();
                resolvedFaceDataUrl = await new Promise<string>((resolve) => {
                  const reader = new FileReader();
                  reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
                  reader.onerror = () => resolve('');
                  reader.readAsDataURL(blob);
                });
              }
            } catch {
              // Backend will fallback to fetching portrait or appearanceAnchor
            }
          }
        }
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: 'fashion_outfit_3qv',
          payload: {
            faceImage: resolvedFaceDataUrl,
            outfitImage: outfitImage.dataUrl,
            faceMode,
            galleryModelId: faceMode === 'gallery' ? galleryModelId : '',
            outfitNotes: outfitNotes.trim(),
            productCategory: productCategory3qv,
            productName: productName3qv.trim(),
            backgroundId: backgroundId3qv,
            poseStyleId: poseStyleId3qv,
            aspectRatio: aspectRatio3qv,
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.imageDataUrl) {
        throw new Error(data.message || data.error || 'Gagal menggabungkan foto model & produk.');
      }

      setResultImageUrl(data.imageDataUrl);
      setResultPrompt(data.promptUsed || livePromptText);
      if (typeof data.newBalance === 'number') {
        syncCreditsBalance(data.newBalance, 'fashion_outfit_3qv_medium', data.creditsCost ?? creditCost);
      }

      showToast({
        type: 'success',
        title: 'Gambar Product & Model 3-Quarter View Berhasil Dibuat!',
        message: `Hasil rasio ${activeRatioMeta.label} (${data.size || activeRatioMeta.size}) siap diunduh (-${data.creditsCost ?? creditCost} Kredit).`,
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Generate Gambar',
        message: err?.message || 'Terjadi kesalahan saat memproses gambar.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadResult = () => {
    if (!resultImageUrl) return;
    const link = document.createElement('a');
    link.href = resultImageUrl;
    link.download = `fixprom-outfit-3qv-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 sm:p-6 rounded-xl bg-white border border-paper-line">
        <div className="space-y-1 max-w-2xl">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight">
            Kumpulan Studio Tools Spesialis Visual
          </h1>
          <p className="text-xs sm:text-sm text-ink-secondary">
            {t(
              'Pusat studio visual Fixprom: Outfit 3 Quarter View khusus fashion, Product Packshot Studio multi-sudut, dan 80 AI Image Tools spesialis per kategori.',
              'Fixprom visual hub: Fashion Outfit 3 Quarter View, multi-angle Product Packshot Studio, and 80 specialized AI Image Tools by category.'
            )}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-paper border border-paper-line text-xs font-mono text-ink shrink-0 tabular-nums">
          <Zap className="w-3.5 h-3.5 text-cinema-accent" />
          <span>
            {tierLabel} · <strong>{subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)} Kredit</strong>
          </span>
        </div>
      </div>

      {/* Active 2-Way Storyboard Bridge Context Banner */}
      {returnContext && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5 text-ink-secondary">
            <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-emerald-900">
                Terhubung ke Kategori: {returnContext.categoryName}
              </span>
              <p className="text-xs text-emerald-800 mt-0.5">
                Setelah gambar selesai dirender, klik tombol <strong>Gunakan ke Storyboard</strong> agar hasilnya otomatis terpasang ke slot referensi tanpa perlu download-upload ulang.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const backTo = returnContext.source === 'prompt-desk' ? '/prompt-desk' : '/studio';
              clearReturnContext();
              navigate(backTo);
            }}
            className="shrink-0"
          >
            Kembali ke {returnContext.source === 'prompt-desk' ? 'Prompt Desk' : 'Studio'}
          </Button>
        </div>
      )}

      {/* Tool Selector Grid (Modular Tools Hub) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveTool('fashion_3qv')}
          className={`p-4 rounded-xl border text-left transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
            activeTool === 'fashion_3qv'
              ? 'bg-white border-ink ring-2 ring-ink/12'
              : 'bg-white border-paper-line hover:border-ink/35'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="w-9 h-9 rounded-lg bg-cinema-accent/10 border border-cinema-accent/25 flex items-center justify-center text-cinema-accent">
              <Package className="w-4 h-4" />
            </div>
            <Badge variant="emerald">Aktif</Badge>
          </div>
          <h3 className="font-display text-sm font-bold text-ink">Outfit 3 Quarter View</h3>
          <p className="text-xs text-ink-secondary mt-1">
            Gabungkan foto wajah (Image 1) + outfit / dress fashion (Image 2) dalam 3 rasio (Wide, 16:9, 9:16) &amp; background studio.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTool('packshot_studio')}
          className={`p-4 rounded-xl border text-left transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
            activeTool === 'packshot_studio'
              ? 'bg-white border-ink ring-2 ring-ink/12'
              : 'bg-white border-paper-line hover:border-ink/35'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <Camera className="w-4 h-4" />
            </div>
            <Badge variant="emerald">Aktif · v3</Badge>
          </div>
          <h3 className="font-display text-sm font-bold text-ink">Product Packshot Studio</h3>
          <p className="text-xs text-ink-secondary mt-1">
            Studio packshot produk 1–4 foto dengan 6 preset komersial, 10 lighting material &amp; Vision QA.
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTool('nano_banana_studio')}
          className={`p-4 rounded-xl border text-left transition-colors duration-150 active:scale-[0.98] cursor-pointer ${
            activeTool === 'nano_banana_studio'
              ? 'bg-white border-ink ring-2 ring-ink/12'
              : 'bg-white border-paper-line hover:border-ink/35'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="w-9 h-9 rounded-lg bg-cinema-accent/10 border border-cinema-accent/25 flex items-center justify-center text-cinema-accent">
              <Sparkles className="w-4 h-4" />
            </div>
            <Badge variant="amber">80 Tools</Badge>
          </div>
          <h3 className="font-display text-sm font-bold text-ink">AI Image Tools</h3>
          <p className="text-xs text-ink-secondary mt-1">
            {t(
              '80 tools spesialis (Fotografi, 3D, Produk, Kuliner, Poster & UI) dengan preview visual per kategori.',
              '80 specialized tools (Photo, 3D, Product, Food, Poster & UI) with visual previews per category.'
            )}
          </p>
        </button>

        <div className="p-4 rounded-xl border border-paper-line bg-paper-subtle/60 opacity-75">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="w-9 h-9 rounded-lg bg-white border border-paper-line flex items-center justify-center text-ink-muted">
              <Layers className="w-4 h-4" />
            </div>
            <Badge variant="zinc">Segera Hadir</Badge>
          </div>
          <h3 className="font-display text-sm font-bold text-ink-secondary">Character Turnaround Sheet</h3>
          <p className="text-xs text-ink-muted mt-1">
            Buat lembar konsistensi karakter multi-ekspresi untuk cerita drama &amp; animasi.
          </p>
        </div>
      </div>

      {activeTool === 'nano_banana_studio' ? (
        <NanoBananaPromptStudio />
      ) : activeTool === 'packshot_studio' ? (
        <PackshotStudioWorkspace />
      ) : (
      /* Active Tool Workspace: Product & Model 3-Quarter View Studio */
      <BentoTile className="p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-paper-line">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-ink flex items-center gap-2">
              <Package className="w-5 h-5 text-cinema-accent" />
              <span>Fashion Studio — Outfit 3 Quarter View</span>
            </h2>
            <p className="text-xs text-ink-secondary mt-0.5">
              Khusus iklan &amp; katalog fashion: gabungkan wajah model (Image 1) + outfit / dress (Image 2) dalam 3 sudut pandang (Kiri, Depan, Kanan) dengan background &amp; gaya model natural.
            </p>
          </div>
          <Badge variant="amber">{activeRatioMeta.badge}</Badge>
        </div>

        {/* Optional Fashion Outfit Name */}
        <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              Detail Produk Fashion &amp; Busana
            </span>
            <Badge variant="zinc">{activeCategoryMeta.badge}</Badge>
          </div>
          <Input
            label="Nama Outfit / Produk Fashion (Opsional)"
            placeholder="Contoh: Gamis Silk Satin Cream / Blazer Linen / Kebaya Modern"
            value={productName3qv}
            onChange={(e) => setProductName3qv(e.target.value)}
          />
        </div>

        {/* Two Upload Slots */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Slot 1: Image 1 — Face Reference */}
          <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-cinema-accent" />
                <span>Image 1 — Referensi Wajah Model (FACE)</span>
              </span>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-paper-subtle border border-paper-line">
                <button
                  type="button"
                  onClick={() => setFaceMode('custom')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    faceMode === 'custom' ? 'bg-white text-ink border border-paper-line font-semibold shadow-2xs' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Upload Foto
                </button>
                <button
                  type="button"
                  onClick={() => setFaceMode('gallery')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    faceMode === 'gallery' ? 'bg-white text-ink border border-paper-line font-semibold shadow-2xs' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {galleryModels.length} AI Gallery
                </button>
              </div>
            </div>

            {faceMode === 'custom' ? (
              faceImage ? (
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-paper-line">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={faceImage.dataUrl}
                      alt="Preview wajah model"
                      className="w-16 h-16 rounded-lg object-cover border border-paper-line shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">{faceImage.name}</p>
                      <p className="text-xs text-emerald-800 font-medium">Foto Wajah Siap</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFaceImage(null)}
                    className="p-2 rounded-lg bg-paper hover:bg-red-50 text-ink-muted hover:text-red-700 cursor-pointer"
                    aria-label="Hapus foto wajah"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-[#c7bfb0] hover:border-cinema-accent bg-white text-center cursor-pointer transition-colors">
                  <Upload className="w-6 h-6 text-cinema-accent" />
                  <span className="text-xs font-semibold text-ink">Klik untuk pilih Foto Wajah Model</span>
                  <span className="text-xs text-ink-muted">Close-up wajah jelas (PNG, JPG, WEBP)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (!f) return;
                      const dataUrl = await compressImageToDataUrl(f, 1024, 0.9);
                      setFaceImage({ name: f.name, dataUrl });
                    }}
                  />
                </label>
              )
            ) : (
              <div className="space-y-3">
                {/* Gender Filter Pills */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      { id: 'all', label: `Semua (${galleryModels.length})` },
                      {
                        id: 'Female',
                        label: `Wanita (${galleryModels.filter((m) => m.gender === 'Female').length} · ${galleryModels.filter((m) => m.gender === 'Female' && m.hijab).length} Hijab)`,
                      },
                      { id: 'Male', label: `Pria (${galleryModels.filter((m) => m.gender === 'Male').length})` },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setGalleryGenderFilter(opt.id as 'all' | 'Female' | 'Male')}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                          galleryGenderFilter === opt.id
                            ? 'bg-ink border-ink text-paper font-semibold'
                            : 'bg-white border-paper-line text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-ink-muted">Wajah &amp; Postur Ideal Indonesia</span>
                </div>

                {/* Model Cards with Portrait Preview & Gender Badges */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto pr-1">
                  {galleryModels.filter((m) => galleryGenderFilter === 'all' || m.gender === galleryGenderFilter).map((m) => {
                    const isSelected = galleryModelId === m.id;
                    const isFemale = m.gender === 'Female';
                    return (
                      <div
                        key={m.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setGalleryModelId(m.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setGalleryModelId(m.id);
                          }
                        }}
                        className={`group relative flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                          isSelected
                            ? 'bg-white border-ink ring-2 ring-ink/12 text-ink'
                            : 'bg-white border-paper-line text-ink-secondary hover:border-ink/35'
                        }`}
                      >
                        <div className="relative w-14 h-16 rounded-lg overflow-hidden border border-paper-line bg-paper-subtle shrink-0">
                          <img
                            src={m.previewImage}
                            alt={`Preview ${m.label}`}
                            loading="lazy"
                            className="w-full h-full object-cover object-top"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setZoomedGalleryModel(m);
                            }}
                            aria-label={`Perbesar foto ${m.label}`}
                            title="Perbesar foto wajah model"
                            className="absolute bottom-1 right-1 p-1 rounded-md bg-ink/80 text-paper hover:bg-cinema-accent hover:text-white transition-colors opacity-85 group-hover:opacity-100 cursor-pointer"
                          >
                            <ZoomIn className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-paper-subtle text-ink border border-paper-line">
                              {m.genderLabel || (isFemale ? 'Wanita' : 'Pria')}
                            </span>
                            {m.hijab && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                Berhijab
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold truncate text-ink">{m.label}</div>
                          <div className="text-xs text-ink-secondary truncate">
                            {m.ethnicity} · {m.ageRange} th
                          </div>
                          <div className="text-xs text-ink-muted truncate">{m.bodyType}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Gallery Model Summary Bar */}
                {(() => {
                  const active = galleryModels.find((m) => m.id === galleryModelId) || galleryModels[0];
                  if (!active) return null;
                  return (
                    <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-paper-line">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={active.previewImage}
                          alt={active.label}
                          className="w-9 h-9 rounded-lg object-cover object-top border border-paper-line shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink truncate">
                            Terpilih: {active.label} ({active.genderLabel}{active.hijab ? ' · Berhijab' : ''})
                          </p>
                          <p className="text-xs text-ink-muted truncate">
                            Siap digunakan sebagai referensi wajah model utama
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setZoomedGalleryModel(active)}
                        className="shrink-0 px-2.5 py-1 rounded-lg bg-paper hover:bg-paper-subtle border border-paper-line text-xs text-ink font-medium cursor-pointer"
                      >
                        Lihat Foto
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {/* Slot 2: Image 2 — Outfit / Dress Reference */}
          <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <Package className="w-4 h-4 text-emerald-700" />
                <span>Image 2 — Referensi Outfit / Dress (Wajib)</span>
              </span>
              <Badge variant="emerald">Fashion / Busana</Badge>
            </div>

            {outfitImage ? (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-paper-line">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={outfitImage.dataUrl}
                    alt="Preview outfit atau busana"
                    className="w-16 h-16 rounded-lg object-cover border border-paper-line shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">{outfitImage.name}</p>
                    <p className="text-xs text-emerald-800 font-medium">Foto Outfit Siap</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOutfitImage(null)}
                  className="p-2 rounded-lg bg-paper hover:bg-red-50 text-ink-muted hover:text-red-700 cursor-pointer"
                  aria-label="Hapus foto outfit"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-[#c7bfb0] hover:border-cinema-accent bg-white text-center cursor-pointer transition-colors">
                <Upload className="w-6 h-6 text-cinema-accent" />
                <span className="text-xs font-semibold text-ink">Klik untuk pilih Foto Outfit / Dress</span>
                <span className="text-xs text-ink-muted">Foto baju, gamis, hijab, atau setelan fashion</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (!f) return;
                    const dataUrl = await compressImageToDataUrl(f, 1024, 0.9);
                    setOutfitImage({ name: f.name, dataUrl });
                  }}
                />
              </label>
            )}
          </div>
        </div>

        {/* Studio Environment & Model Pose Controls */}
        <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              Pengaturan Background Studio &amp; Gaya Pose Model
            </span>
            <Badge variant="zinc">Menyesuaikan Kategori Produk</Badge>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="studio-3qv-background"
                className="text-xs font-semibold text-ink block"
              >
                Background Studio
              </label>
              <select
                id="studio-3qv-background"
                value={backgroundId3qv}
                onChange={(e) => setBackgroundId3qv(e.target.value)}
                className="w-full rounded-xl bg-white border border-paper-line px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:border-ink cursor-pointer"
              >
                {STUDIO_3QV_BACKGROUND_OPTIONS.map((bg) => (
                  <option key={bg.id} value={bg.id}>
                    {bg.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-ink-secondary">{activeBackgroundMeta.hint}</p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="studio-3qv-pose-style"
                className="text-xs font-semibold text-ink block"
              >
                Gaya Pose &amp; Ekspresi Model
              </label>
              <select
                id="studio-3qv-pose-style"
                value={poseStyleId3qv}
                onChange={(e) => setPoseStyleId3qv(e.target.value)}
                className="w-full rounded-xl bg-white border border-paper-line px-3.5 py-2.5 text-xs text-ink focus:outline-none focus:border-ink cursor-pointer"
              >
                {STUDIO_3QV_POSE_STYLES.map((pose) => (
                  <option key={pose.id} value={pose.id}>
                    {pose.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-ink-secondary">{activePoseMeta.hint}</p>
            </div>
          </div>
        </div>

        {/* Aspect Ratio Selection + Optional Styling Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-ink block">
                Rasio Foto Output
              </label>
              <Badge variant="amber">{creditCost} Kredit / Generate</Badge>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {STUDIO_3QV_ASPECT_RATIOS.map((ratio) => {
                const selected = aspectRatio3qv === ratio.id;
                return (
                  <button
                    key={ratio.id}
                    type="button"
                    onClick={() => setAspectRatio3qv(ratio.id)}
                    className={`p-3 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                      selected
                        ? 'bg-white border-ink ring-2 ring-ink/12 text-ink'
                        : 'bg-paper border-paper-line text-ink-secondary hover:border-ink/35 hover:text-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-ink">{ratio.label}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25">
                        {ratio.size}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary mt-1.5 leading-snug">{ratio.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Textarea
              label="Catatan Styling Fashion (Opsional)"
              rows={3}
              placeholder="Contoh: Pastikan hijab pashmina senada warna krem, detail kancing mutiara tetap terlihat, bahan satin jatuh natural..."
              value={outfitNotes}
              onChange={(e) => setOutfitNotes(e.target.value)}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-paper-line">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              icon={copiedPrompt ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
              onClick={handleCopyPrompt}
            >
              {copiedPrompt ? 'Prompt Tersalin (Gratis)' : 'Salin Prompt Lengkap (Gratis / 0 Kredit)'}
            </Button>

            <button
              type="button"
              onClick={() => setShowPromptPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-ink-secondary hover:text-ink hover:bg-paper-subtle transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showPromptPreview ? 'Sembunyikan Prompt' : 'Lihat Prompt'}</span>
            </button>
          </div>

          <Button
            variant="ink"
            size="lg"
            loading={isGenerating}
            disabled={isGenerating}
            icon={<Wand2 className="w-4 h-4 text-paper" />}
            onClick={handleGenerateImage}
          >
            {isGenerating
              ? 'Menggabungkan Foto Studio...'
              : `Generate Gambar Langsung (${creditCost} Kredit)`}
          </Button>
        </div>

        {/* Optional Prompt Preview Drawer */}
        {showPromptPreview && (
          <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-cinema-accent">System Prompt: OUTFIT 3 QUARTER VIEW</span>
              <span className="text-xs text-emerald-800 font-medium">0 Kredit untuk salin prompt</span>
            </div>
            <pre className="text-xs text-ink font-mono whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
              {resultPrompt || livePromptText}
            </pre>
          </div>
        )}

        {/* Result Viewer */}
        {resultImageUrl && (
          <div className="p-5 rounded-xl bg-paper border border-emerald-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-emerald-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  <span>Hasil Studio — OUTFIT 3 QUARTER VIEW ({activeRatioMeta.label} · {activeRatioMeta.size})</span>
                </h3>
                <p className="text-xs text-ink-secondary mt-0.5">
                  {activeRatioMeta.description} · Background: {activeBackgroundMeta.label}.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ink"
                  size="md"
                  icon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => {
                    completeToolToStudio({
                      dataUrl: resultImageUrl,
                      fileName: `outfit-3qv-${Date.now()}.png`,
                      categoryId: returnContext?.categoryId || 'product-story',
                      targetSlot: 'product',
                      toolTitle: 'Outfit 3 Quarter View',
                      isFashion3qv: true,
                      promptUsed: resultPrompt || livePromptText,
                    });
                    navigate('/studio');
                  }}
                >
                  {returnContext
                    ? `Gunakan ke Storyboard (${returnContext.categoryName})`
                    : 'Gunakan ke Storyboard Iklan Fashion'}
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  icon={<Download className="w-4 h-4" />}
                  onClick={handleDownloadResult}
                >
                  Download PNG
                </Button>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden border border-paper-line bg-white">
              <img
                src={resultImageUrl}
                alt="Hasil penggabungan Product & Model 3-Quarter View"
                className="w-full h-auto object-contain max-h-135 mx-auto"
              />
            </div>
          </div>
        )}
      </BentoTile>
      )}

      {/* Zoomed Portrait Preview Modal for AI Gallery */}
      {zoomedGalleryModel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-xs p-4"
          onClick={() => setZoomedGalleryModel(null)}
        >
          <div
            className="max-w-md w-full rounded-2xl bg-white border border-paper-line p-4 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                  <span className="px-2 py-0.5 rounded text-xs font-semibold bg-paper-subtle text-ink border border-paper-line">
                    {zoomedGalleryModel.genderLabel || (zoomedGalleryModel.gender === 'Female' ? 'Wanita' : 'Pria')}
                  </span>
                  {zoomedGalleryModel.hijab && (
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Berhijab
                    </span>
                  )}
                </div>
                <h3 className="font-display text-sm font-bold text-ink">{zoomedGalleryModel.label}</h3>
                <p className="text-xs text-ink-secondary">
                  {zoomedGalleryModel.ethnicity} · {zoomedGalleryModel.ageRange} th · {zoomedGalleryModel.bodyType}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedGalleryModel(null)}
                className="p-1.5 rounded-lg bg-paper hover:bg-paper-subtle text-ink-secondary hover:text-ink cursor-pointer"
                aria-label="Tutup preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-paper-line bg-paper-subtle">
              <img
                src={zoomedGalleryModel.previewImage}
                alt={`Preview wajah ${zoomedGalleryModel.label}`}
                className="w-full max-h-105 object-cover object-top"
              />
            </div>

            <div className="text-xs text-ink-secondary space-y-1 bg-paper p-3 rounded-xl border border-paper-line">
              <p><strong className="text-ink">Ciri Wajah:</strong> {zoomedGalleryModel.facialFeatures}</p>
              <p><strong className="text-ink">Rambut / Hijab:</strong> {zoomedGalleryModel.hairStyle}</p>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setZoomedGalleryModel(null)}>
                Tutup
              </Button>
              <Button
                variant="ink"
                size="sm"
                onClick={() => {
                  setGalleryModelId(zoomedGalleryModel.id);
                  setZoomedGalleryModel(null);
                }}
              >
                Pilih Model Ini
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
