import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  Upload,
  X,
  Sparkles,
  Copy,
  Check,
  Eye,
  Wand2,
  Download,
  ShieldCheck,
  AlertTriangle,
  SlidersHorizontal,
  Bookmark,
  Trash2,
  RefreshCw,
  ZoomIn,
  ArrowRight,
} from 'lucide-react';
import { BentoTile, Button, Badge, Input, Textarea } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useSubscriptionStore, calculateActionCredits } from '@/stores/subscription-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import { supabase } from '@/lib/supabase';
import { compressImageToDataUrl, compressDataUrlForMaxDim } from '@/lib/image-compress';
import {
  PACKSHOT_PRESETS,
  PACKSHOT_MATERIALS,
  PACKSHOT_VIEW_OPTIONS,
  PACKSHOT_ASPECT_RATIOS,
  PACKSHOT_DEFAULT_STYLE_PROFILE,
  PACKSHOT_CREDIT_COSTS,
  resolvePackshotOutputSize,
  buildPackshotPrompt,
  buildPackshotTwoStagePrompts,
  buildPackshotQaPrompt,
  type PackshotPreset,
  type PackshotStyleProfile,
  type PackshotQaEvaluation,
} from '@/lib/flowstoryboard/packshot-studio.mjs';

const STYLE_PROFILES_STORAGE_KEY = 'fixprom_packshot_style_profiles_v1';

interface UploadedRefItem {
  id: string;
  name: string;
  dataUrl: string;
  view: 'front' | 'left' | 'right' | 'back' | 'top' | 'detail';
}

const QA_CRITERIA_LABELS: Record<string, string> = {
  shape_silhouette: 'Bentuk & Siluet',
  proportions: 'Proporsi',
  color_accuracy: 'Akurasi Warna',
  logo_integrity: 'Integritas Logo',
  text_fidelity: 'Akurasi Teks',
  regulatory_marks: 'Tanda Regulasi',
  spec_compliance: 'Kepatuhan Spec',
};

function loadSavedStyleProfiles(): PackshotStyleProfile[] {
  try {
    const raw = localStorage.getItem(STYLE_PROFILES_STORAGE_KEY);
    if (!raw) return [PACKSHOT_DEFAULT_STYLE_PROFILE];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // ignore storage errors
  }
  return [PACKSHOT_DEFAULT_STYLE_PROFILE];
}

export const PackshotStudioWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { subscription, hasSufficientCredits, syncCreditsBalance } = useSubscriptionStore();
  const { returnContext, completeToolToStudio } = useStudioBridgeStore();
  const isStudioTier = subscription.tier === 'studio';

  const [refImages, setRefImages] = useState<UploadedRefItem[]>([]);
  const [productName, setProductName] = useState<string>('');
  const [productCategory, setProductCategory] = useState<string>('');
  const [materialId, setMaterialId] = useState<string>('glass');
  const [dimW, setDimW] = useState<string>('');
  const [dimH, setDimH] = useState<string>('');
  const [dimD, setDimD] = useState<string>('');
  const [brandColorsHex, setBrandColorsHex] = useState<string>('');
  const [regulatoryMarks, setRegulatoryMarks] = useState<string>('');

  const [presetId, setPresetId] = useState<string>('marketplace_white');
  const [aspectRatioOverride, setAspectRatioOverride] = useState<string>('');
  const [bgOverride, setBgOverride] = useState<string>('');
  const [surfaceOverride, setSurfaceOverride] = useState<string>('');
  const [propsOverride, setPropsOverride] = useState<string>('');
  const [cameraOverride, setCameraOverride] = useState<string>('');
  const [fillOverride, setFillOverride] = useState<string>('');
  const [fixHint, setFixHint] = useState<string>('');
  const [showAdvancedOverrides, setShowAdvancedOverrides] = useState<boolean>(false);

  const [styleProfiles, setStyleProfiles] = useState<PackshotStyleProfile[]>(() => loadSavedStyleProfiles());
  const [useStyleProfile, setUseStyleProfile] = useState<boolean>(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    () => loadSavedStyleProfiles()[0]?.id || PACKSHOT_DEFAULT_STYLE_PROFILE.id
  );
  const [profileDraft, setProfileDraft] = useState<PackshotStyleProfile>(
    () => loadSavedStyleProfiles()[0] || PACKSHOT_DEFAULT_STYLE_PROFILE
  );
  const [newProfileName, setNewProfileName] = useState<string>('');

  const [quality, setQuality] = useState<'medium' | 'high'>('medium');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isRunningQa, setIsRunningQa] = useState<boolean>(false);
  const [resultImageUrl, setResultImageUrl] = useState<string>('');
  const [resultPrompt, setResultPrompt] = useState<string>('');
  const [resultSize, setResultSize] = useState<string>('1024x1024');
  const [qaResult, setQaResult] = useState<PackshotQaEvaluation | null>(null);

  const [showPromptPreview, setShowPromptPreview] = useState<boolean>(false);
  const [promptTab, setPromptTab] = useState<'single' | 'twostage' | 'qa'>('single');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [zoomedPreset, setZoomedPreset] = useState<PackshotPreset | null>(null);

  useEffect(() => {
    if (returnContext?.productBrandName && !productName) {
      setProductName(returnContext.productBrandName);
    }
  }, [returnContext, productName]);

  useEffect(() => {
    try {
      localStorage.setItem(STYLE_PROFILES_STORAGE_KEY, JSON.stringify(styleProfiles));
    } catch {
      // ignore storage quota errors
    }
  }, [styleProfiles]);

  const activePreset = PACKSHOT_PRESETS[presetId] || PACKSHOT_PRESETS.marketplace_white;
  const activeMaterial = PACKSHOT_MATERIALS[materialId] || PACKSHOT_MATERIALS.matte_plastic;
  const effectiveAspectRatio = aspectRatioOverride || activePreset.aspect_ratio;
  const effectiveOutputSize = resolvePackshotOutputSize(effectiveAspectRatio);
  const activeStyleProfile = useStyleProfile ? profileDraft : null;

  const creditCost = calculateActionCredits(
    quality === 'high' ? 'packshot_high' : 'packshot_medium',
    0
  ).totalCost || PACKSHOT_CREDIT_COSTS[quality];
  const qaCreditCost = calculateActionCredits('packshot_qa', 0).totalCost || PACKSHOT_CREDIT_COSTS.qa;

  const overrides = useMemo(
    () => ({
      aspectRatio: aspectRatioOverride,
      background: bgOverride,
      surface: surfaceOverride,
      props: propsOverride,
      cameraAngle: cameraOverride,
      fillPercent: fillOverride,
    }),
    [aspectRatioOverride, bgOverride, surfaceOverride, propsOverride, cameraOverride, fillOverride]
  );

  const referenceViews = useMemo(
    () => (refImages.length > 0 ? refImages.map((r) => r.view) : ['front']),
    [refImages]
  );

  const liveMainPrompt = useMemo(
    () =>
      buildPackshotPrompt({
        productName,
        productCategory,
        materialId,
        dimensionsCm: { w: dimW, h: dimH, d: dimD },
        brandColorsHex,
        regulatoryMarks,
        presetId,
        overrides,
        styleProfile: activeStyleProfile,
        referenceViews,
        fixHint,
      }),
    [
      productName,
      productCategory,
      materialId,
      dimW,
      dimH,
      dimD,
      brandColorsHex,
      regulatoryMarks,
      presetId,
      overrides,
      activeStyleProfile,
      referenceViews,
      fixHint,
    ]
  );

  const twoStagePrompts = useMemo(
    () =>
      buildPackshotTwoStagePrompts({
        presetId,
        materialId,
        overrides,
        styleProfile: activeStyleProfile,
      }),
    [presetId, materialId, overrides, activeStyleProfile]
  );

  const liveQaPrompt = useMemo(
    () =>
      buildPackshotQaPrompt({
        presetId,
        overrides,
        styleProfile: activeStyleProfile,
        brandColorsHex,
        referenceViews,
      }),
    [presetId, overrides, activeStyleProfile, brandColorsHex, referenceViews]
  );

  const activePromptPreviewText = useMemo(() => {
    if (promptTab === 'twostage') {
      return [
        twoStagePrompts.stage1Cutout,
        '',
        twoStagePrompts.stage2ScenePlate,
        '',
        twoStagePrompts.stage3Composite,
        '',
        twoStagePrompts.stage4Harmonize,
      ].join('\n');
    }
    if (promptTab === 'qa') return liveQaPrompt;
    return resultPrompt || liveMainPrompt;
  }, [promptTab, twoStagePrompts, liveQaPrompt, resultPrompt, liveMainPrompt]);

  const handleUploadReferences = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = 4 - refImages.length;
    if (remaining <= 0) {
      showToast({
        type: 'warning',
        title: 'Maksimal 4 Foto Referensi',
        message: 'Hapus salah satu foto terlebih dahulu jika ingin mengganti sudut.',
      });
      return;
    }

    const defaultViewOrder: UploadedRefItem['view'][] = ['front', 'left', 'back', 'top'];
    const added: UploadedRefItem[] = [];
    for (let i = 0; i < Math.min(files.length, remaining); i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;
      try {
        const dataUrl = await compressImageToDataUrl(file, 768, 0.86);
        const usedViews = new Set([...refImages.map((r) => r.view), ...added.map((a) => a.view)]);
        const nextView = defaultViewOrder.find((v) => !usedViews.has(v)) || 'detail';
        added.push({
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          dataUrl,
          view: nextView,
        });
      } catch {
        showToast({
          type: 'error',
          title: 'Gagal Membaca Gambar',
          message: `File "${file.name}" tidak dapat diproses.`,
        });
      }
    }

    if (added.length > 0) {
      setRefImages((prev) => [...prev, ...added].slice(0, 4));
    }
  };

  const handleSaveStyleProfile = () => {
    const name = newProfileName.trim() || profileDraft.name || 'Brand Profile';
    if (newProfileName.trim()) {
      if (!isStudioTier && styleProfiles.length >= 1) {
        showToast({
          type: 'warning',
          title: 'Multi-Brand Style Profile — Studio Business',
          message:
            'Paket Creator Pro mencakup 1 Brand Style Profile aktif (kosongkan kolom nama baru untuk meng-update profil Anda). Upgrade ke Studio Business untuk menyimpan banyak profil brand & klien tanpa batas.',
        });
        return;
      }
      const newEntry: PackshotStyleProfile = {
        ...profileDraft,
        id: `brand-${Date.now().toString(36)}`,
        name,
      };
      setStyleProfiles((prev) => [...prev, newEntry]);
      setSelectedProfileId(newEntry.id);
      setNewProfileName('');
      showToast({
        type: 'success',
        title: 'Style Profile Baru Disimpan',
        message: `Profil "${name}" tersimpan untuk konsistensi katalog.`,
      });
    } else {
      setStyleProfiles((prev) =>
        prev.map((p) => (p.id === profileDraft.id ? { ...profileDraft, name } : p))
      );
      showToast({
        type: 'success',
        title: 'Style Profile Diperbarui',
        message: `Profil "${name}" berhasil diperbarui.`,
      });
    }
  };

  const handleDeleteStyleProfile = (id: string) => {
    if (styleProfiles.length <= 1) {
      showToast({
        type: 'warning',
        title: 'Minimal 1 Profil',
        message: 'Sisakan minimal satu template Style Profile.',
      });
      return;
    }
    const remaining = styleProfiles.filter((p) => p.id !== id);
    setStyleProfiles(remaining);
    setSelectedProfileId(remaining[0].id);
    setProfileDraft(remaining[0]);
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(activePromptPreviewText);
      setCopiedPrompt(true);
      showToast({
        type: 'success',
        title: 'Prompt Tersalin! (0 Kredit / Gratis)',
        message:
          promptTab === 'twostage'
            ? 'Rangkaian prompt Two-Stage siap digunakan.'
            : promptTab === 'qa'
              ? 'Prompt Vision QA Inspector siap digunakan.'
              : 'Prompt Product Packshot v3 siap digunakan.',
      });
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setShowPromptPreview(true);
      showToast({
        type: 'error',
        title: 'Gagal Menyalin',
        message: 'Silakan salin manual dari kotak preview prompt.',
      });
    }
  };

  const runPackshotGeneration = async (overrideFixHint?: string) => {
    if (refImages.length === 0) {
      showToast({
        type: 'warning',
        title: 'Foto Referensi Wajib Diunggah',
        message: 'Unggah minimal 1 foto produk asli (maksimal 4 sudut).',
      });
      return;
    }
    if (!productName.trim() || !productCategory.trim()) {
      showToast({
        type: 'warning',
        title: 'Data Produk Belum Lengkap',
        message: 'Nama Produk dan Kategori Produk wajib diisi untuk mengunci identitas visual.',
      });
      return;
    }
    if (!hasSufficientCredits(creditCost)) {
      showToast({
        type: 'warning',
        title: 'Saldo Kredit Tidak Cukup',
        message: `Dibutuhkan ${creditCost} Kredit untuk generate kualitas ${quality === 'high' ? 'HD' : 'Medium'}.`,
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

      const activeHint = typeof overrideFixHint === 'string' ? overrideFixHint : fixHint;
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: 'packshot_studio_generate',
          payload: {
            referenceImages: refImages.map((r) => ({ dataUrl: r.dataUrl, view: r.view })),
            productName: productName.trim(),
            productCategory: productCategory.trim(),
            materialId,
            dimensionsCm: { w: dimW.trim(), h: dimH.trim(), d: dimD.trim() },
            brandColorsHex: brandColorsHex.trim(),
            regulatoryMarks: regulatoryMarks.trim(),
            presetId,
            overrides,
            styleProfile: activeStyleProfile,
            fixHint: activeHint.trim(),
            quality,
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.imageDataUrl) {
        throw new Error(data.message || data.error || 'Gagal membuat foto Product Packshot.');
      }

      setResultImageUrl(data.imageDataUrl);
      setResultPrompt(data.promptUsed || liveMainPrompt);
      setResultSize(data.size || effectiveOutputSize);
      setQaResult(null);

      if (typeof data.newBalance === 'number') {
        syncCreditsBalance(data.newBalance, `packshot_${quality}`, data.creditsCost ?? creditCost);
      }

      showToast({
        type: 'success',
        title: 'Product Packshot Berhasil Dibuat!',
        message: `Resolusi ${data.size || effectiveOutputSize} siap diunduh (-${data.creditsCost ?? creditCost} Kredit).`,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses gambar.';
      showToast({
        type: 'error',
        title: 'Gagal Generate Packshot',
        message,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRunVisionQa = async () => {
    if (!resultImageUrl || refImages.length === 0) return;
    if (!hasSufficientCredits(qaCreditCost)) {
      showToast({
        type: 'warning',
        title: 'Saldo Kredit Tidak Cukup',
        message: `Dibutuhkan ${qaCreditCost} Kredit untuk menjalankan Vision QA Inspector.`,
      });
      navigate('/pricing');
      return;
    }

    setIsRunningQa(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Sesi login tidak ditemukan. Silakan login ulang.');
      }

      const compactPackshot = await compressDataUrlForMaxDim(resultImageUrl, 1024, 0.88);
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: 'packshot_studio_qa',
          payload: {
            referenceImages: refImages.map((r) => ({ dataUrl: r.dataUrl, view: r.view })),
            packshotImage: compactPackshot,
            presetId,
            overrides,
            styleProfile: activeStyleProfile,
            brandColorsHex: brandColorsHex.trim(),
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.evaluation) {
        throw new Error(data.message || data.error || 'Vision QA gagal dijalankan.');
      }

      setQaResult(data.evaluation);
      if (data.evaluation.fix_hint) {
        setFixHint(data.evaluation.fix_hint);
      }
      if (typeof data.newBalance === 'number') {
        syncCreditsBalance(data.newBalance, 'packshot_qa', data.creditsCost ?? qaCreditCost);
      }

      showToast({
        type: data.evaluation.passed ? 'success' : 'warning',
        title: data.evaluation.passed
          ? `QA LULUS! Skor ${data.evaluation.overallScore}/10`
          : `QA Perlu Perbaikan (${data.evaluation.overallScore}/10)`,
        message: data.evaluation.passed
          ? 'Produk, logo, warna, dan teks sesuai referensi.'
          : 'Fix hint terisi otomatis. Klik Regenerasi untuk memperbaiki detail.',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal menjalankan Vision QA Inspector.';
      showToast({
        type: 'error',
        title: 'Vision QA Gagal',
        message,
      });
    } finally {
      setIsRunningQa(false);
    }
  };

  const handleDownloadResult = () => {
    if (!resultImageUrl) return;
    const slug = (productName.trim() || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const link = document.createElement('a');
    link.href = resultImageUrl;
    link.download = `fixprom-packshot-${slug}-${presetId}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <BentoTile className="p-5 sm:p-6 bg-[#111115] border-white/10 space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/5">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Camera className="w-5 h-5 text-amber-400" />
            <span>Product Packshot Studio v3</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Ubah foto produk mentah (1–4 sudut) menjadi packshot studio komersial dengan Identity Lock, 10 Pencahayaan Material &amp; Vision QA.
          </p>
        </div>
        <Badge variant="amber">
          {effectiveAspectRatio} • {effectiveOutputSize} PNG
        </Badge>
      </div>

      {/* Step 1: 1-4 Multi-View Product Reference Upload */}
      <div className="p-4 rounded-2xl bg-[#16161f] border border-white/10 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
            <Camera className="w-4 h-4" />
            <span>1. Foto Referensi Produk (1–4 Sudut • Wajib Minimal 1)</span>
          </span>
          <Badge variant={refImages.length > 1 ? 'emerald' : 'zinc'}>
            {refImages.length > 1
              ? `${refImages.length} Foto: Rekonstruksi Multi-Sudut Aktif`
              : '1 Foto: Single-View Lock (Sudut ≤ 15°)'}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {refImages.map((item) => (
            <div
              key={item.id}
              className="p-2.5 rounded-xl bg-black/35 border border-white/10 space-y-2 flex flex-col justify-between"
            >
              <div className="relative rounded-lg overflow-hidden bg-zinc-900 aspect-square border border-white/5">
                <img
                  src={item.dataUrl}
                  alt={`Referensi ${item.view}`}
                  className="w-full h-full object-contain"
                />
                <button
                  type="button"
                  onClick={() => setRefImages((prev) => prev.filter((r) => r.id !== item.id))}
                  className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-black/75 hover:bg-red-500/80 text-zinc-200 transition-colors cursor-pointer"
                  aria-label="Hapus foto produk"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] text-zinc-300 truncate">{item.name}</p>
                <select
                  value={item.view}
                  onChange={(e) => {
                    const nextView = e.target.value as UploadedRefItem['view'];
                    setRefImages((prev) =>
                      prev.map((r) => (r.id === item.id ? { ...r, view: nextView } : r))
                    );
                  }}
                  className="w-full rounded-lg bg-[#14141d] border border-white/10 px-2 py-1.5 text-[11px] text-zinc-200 focus:outline-none focus:border-amber-500/50"
                >
                  {PACKSHOT_VIEW_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      Sudut: {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}

          {refImages.length < 4 && (
            <label className="flex flex-col items-center justify-center min-h-[170px] rounded-xl border border-dashed border-white/15 hover:border-emerald-400/50 bg-black/25 hover:bg-black/40 cursor-pointer transition-colors p-4 text-center">
              <Upload className="w-5 h-5 text-emerald-400 mb-2" />
              <span className="text-xs font-medium text-zinc-200">
                Tambah Foto ({refImages.length}/4)
              </span>
              <span className="text-[11px] text-zinc-500 mt-1">
                Depan, samping, belakang, atau close-up label
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleUploadReferences}
              />
            </label>
          )}
        </div>
      </div>

      {/* Step 2: Product Identity Metadata + Material Lighting */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-4 rounded-2xl bg-[#16161f] border border-white/10 space-y-3">
          <h3 className="text-xs font-semibold text-white">2. Identitas &amp; Kunci Label Produk</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Nama Produk *"
              placeholder="Contoh: Serum Brightening 30ml"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
            />
            <Input
              label="Kategori Produk *"
              placeholder="Contoh: Skincare, Minuman, Elektronik"
              value={productCategory}
              onChange={(e) => setProductCategory(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-300">
              Material Dominan &amp; Pencahayaan Studio
            </label>
            <select
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
              className="w-full rounded-xl bg-[#0e0e13] border border-white/10 px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500/50"
            >
              {Object.values(PACKSHOT_MATERIALS).map((mat) => (
                <option key={mat.id} value={mat.id}>
                  {mat.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-amber-300/90 bg-amber-500/5 border border-amber-500/15 rounded-lg p-2">
              <strong>Lighting Setup:</strong> {activeMaterial.setup}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#16161f] border border-white/10 space-y-3">
          <h3 className="text-xs font-semibold text-white">Spesifikasi Fisik &amp; Brand (Opsional)</h3>
          <div className="grid grid-cols-3 gap-2">
            <Input
              label="Lebar (cm)"
              placeholder="W (mis. 5)"
              value={dimW}
              onChange={(e) => setDimW(e.target.value)}
            />
            <Input
              label="Tinggi (cm)"
              placeholder="H (mis. 12)"
              value={dimH}
              onChange={(e) => setDimH(e.target.value)}
            />
            <Input
              label="Tebal (cm)"
              placeholder="D (mis. 5)"
              value={dimD}
              onChange={(e) => setDimD(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Warna Brand HEX"
              placeholder="Contoh: #1E3A8A, #F59E0B"
              value={brandColorsHex}
              onChange={(e) => setBrandColorsHex(e.target.value)}
            />
            <Input
              label="Tanda Regulasi / Label"
              placeholder="Contoh: BPOM, Halal, SNI, barcode"
              value={regulatoryMarks}
              onChange={(e) => setRegulatoryMarks(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Step 3: 6 Studio Presets + Ratio Override */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-xs font-semibold text-white">
            3. Pilih Preset Studio Komersial (6 Gaya)
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-400">Rasio Output:</span>
            <select
              value={aspectRatioOverride}
              onChange={(e) => setAspectRatioOverride(e.target.value)}
              className="rounded-lg bg-[#16161f] border border-white/10 px-2.5 py-1 text-[11px] text-zinc-200 focus:outline-none focus:border-amber-500/50"
            >
              <option value="">Otomatis Preset ({activePreset.aspect_ratio})</option>
              {PACKSHOT_ASPECT_RATIOS.map((ar) => (
                <option key={ar.id} value={ar.id}>
                  {ar.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {Object.values(PACKSHOT_PRESETS).map((preset) => {
            const active = preset.id === presetId;
            return (
              <div
                key={preset.id}
                role="button"
                tabIndex={0}
                onClick={() => setPresetId(preset.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPresetId(preset.id);
                  }
                }}
                className={`group rounded-2xl border overflow-hidden text-left transition-colors duration-150 cursor-pointer flex flex-col ${
                  active
                    ? 'bg-amber-500/12 border-amber-500/60 text-white shadow-lg shadow-amber-500/10'
                    : 'bg-[#16161f] border-white/10 text-zinc-300 hover:border-white/25'
                }`}
              >
                <div className="relative h-36 sm:h-40 w-full bg-[#0c0c12] overflow-hidden border-b border-white/5">
                  <img
                    src={preset.previewImage}
                    alt={`Preview preset ${preset.label}`}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
                  <span className="absolute top-2 right-2 text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/75 border border-white/15 text-amber-300">
                    {preset.aspect_ratio}
                  </span>
                  {active && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-bold shadow">
                      <Check className="w-3 h-3" />
                      Dipilih
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setZoomedPreset(preset);
                    }}
                    className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/75 hover:bg-amber-500 text-zinc-200 hover:text-black border border-white/15 text-[10px] font-medium transition-colors cursor-pointer"
                    title={`Perbesar preview ${preset.label}`}
                    aria-label={`Perbesar preview ${preset.label}`}
                  >
                    <ZoomIn className="w-3 h-3" />
                    <span>Preview</span>
                  </button>
                </div>

                <div className="p-3 space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{preset.label}</span>
                    <span className="text-[10px] text-zinc-400">{preset.camera_angle}</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-snug">{preset.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 4: Brand Style Profile & Preset Overrides */}
      <div className="rounded-2xl bg-[#16161f] border border-white/10 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvancedOverrides((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-xs font-semibold text-zinc-200 hover:bg-white/5 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-sky-400" />
            <span>Brand Style Profile (Konsistensi Katalog) &amp; Override Manual</span>
          </span>
          <span className="text-[11px] text-zinc-400">
            {useStyleProfile ? `Aktif: ${profileDraft.name}` : showAdvancedOverrides ? 'Tutup' : 'Buka Pengaturan'}
          </span>
        </button>

        {showAdvancedOverrides && (
          <div className="p-4 pt-2 border-t border-white/5 space-y-4">
            {/* Brand Style Profile Manager (localStorage) */}
            <div className="p-3.5 rounded-xl bg-black/30 border border-white/5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-sky-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useStyleProfile}
                    onChange={(e) => setUseStyleProfile(e.target.checked)}
                    className="rounded border-white/20 bg-black text-amber-500"
                  />
                  <span>Aktifkan Brand Style Profile (seragamkan pencahayaan &amp; latar seluruh katalog)</span>
                </label>

                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant={isStudioTier ? 'emerald' : 'amber'}>
                    {isStudioTier
                      ? `Studio Business • ${styleProfiles.length} Profil Tersimpan`
                      : 'Creator Pro • 1 Profil Brand'}
                  </Badge>
                  <select
                    value={selectedProfileId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedProfileId(nextId);
                      const found = styleProfiles.find((p) => p.id === nextId);
                      if (found) setProfileDraft(found);
                    }}
                    className="rounded-lg bg-[#14141d] border border-white/10 px-2.5 py-1 text-[11px] text-zinc-200"
                  >
                    {styleProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDeleteStyleProfile(selectedProfileId)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 cursor-pointer"
                    title="Hapus profil terpilih"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <Input
                  label="Sudut Kamera"
                  value={profileDraft.camera_angle || ''}
                  onChange={(e) => setProfileDraft((d) => ({ ...d, camera_angle: e.target.value }))}
                />
                <Input
                  label="Arah Key Light"
                  value={profileDraft.key_direction || ''}
                  onChange={(e) => setProfileDraft((d) => ({ ...d, key_direction: e.target.value }))}
                />
                <Input
                  label="Fill Ratio & Kelvin"
                  value={profileDraft.fill_ratio || ''}
                  onChange={(e) => setProfileDraft((d) => ({ ...d, fill_ratio: e.target.value }))}
                />
                <Input
                  label="Latar Belakang Brand"
                  value={profileDraft.background || ''}
                  onChange={(e) => setProfileDraft((d) => ({ ...d, background: e.target.value }))}
                />
                <Input
                  label="Lensa"
                  value={profileDraft.lens || ''}
                  onChange={(e) => setProfileDraft((d) => ({ ...d, lens: e.target.value }))}
                />
                <Input
                  label={
                    isStudioTier
                      ? 'Simpan Sebagai Profil Brand Baru (Multi-Brand)'
                      : 'Tambah Profil Baru (Khusus Studio Business)'
                  }
                  placeholder={
                    isStudioTier
                      ? 'Contoh: Klien Skincare B...'
                      : 'Kosongkan untuk update profil aktif...'
                  }
                  value={newProfileName}
                  onChange={(e) => setNewProfileName(e.target.value)}
                />
              </div>

              <div className="flex justify-end">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Bookmark className="w-3.5 h-3.5" />}
                  onClick={handleSaveStyleProfile}
                >
                  {newProfileName.trim() ? 'Simpan Profil Baru' : 'Update Profil Terpilih'}
                </Button>
              </div>
            </div>

            {/* Session Preset Overrides */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <Input
                label="Override Latar (opsional)"
                placeholder="mis. marble krem lembut"
                value={bgOverride}
                onChange={(e) => setBgOverride(e.target.value)}
              />
              <Input
                label="Override Permukaan"
                placeholder="mis. batu travertine matte"
                value={surfaceOverride}
                onChange={(e) => setSurfaceOverride(e.target.value)}
              />
              <Input
                label="Override Properti"
                placeholder="mis. 1 daun hijau di belakang"
                value={propsOverride}
                onChange={(e) => setPropsOverride(e.target.value)}
              />
              <Input
                label="Override Sudut / % Frame"
                placeholder="mis. eye-level 0°"
                value={cameraOverride}
                onChange={(e) => setCameraOverride(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label="% Tinggi Produk di Frame (opsional)"
                placeholder="mis. 70"
                value={fillOverride}
                onChange={(e) => setFillOverride(e.target.value)}
              />
              <Input
                label="Correction / Fix Hint (otomatis terisi dari QA)"
                placeholder="Contoh: posisi logo agak kanan, kembalikan tepat di tengah"
                value={fixHint}
                onChange={(e) => setFixHint(e.target.value)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Quality Tier Selection */}
      <div className="space-y-2.5">
        <span className="text-xs font-semibold text-white">Kualitas Hasil Packshot ({effectiveOutputSize})</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setQuality('medium')}
            className={`p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
              quality === 'medium'
                ? 'bg-amber-500/15 border-amber-500/50 text-white'
                : 'bg-[#16161f] border-white/10 text-zinc-400 hover:border-white/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Standard (Medium)</span>
              <Badge variant="amber">{PACKSHOT_CREDIT_COSTS.medium} Kredit</Badge>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              Cepat &amp; hemat kredit untuk preview katalog marketplace
            </p>
          </button>

          <button
            type="button"
            onClick={() => setQuality('high')}
            className={`p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
              quality === 'high'
                ? 'bg-amber-500/15 border-amber-500/50 text-white'
                : 'bg-[#16161f] border-white/10 text-zinc-400 hover:border-white/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">HD (High Detail)</span>
              <Badge variant="amber">{PACKSHOT_CREDIT_COSTS.high} Kredit</Badge>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              Ketajaman label mikro, tekstur kaca/logam &amp; refleksi studio paling akurat
            </p>
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-white/5">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            icon={copiedPrompt ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            onClick={handleCopyPrompt}
          >
            {copiedPrompt ? 'Prompt Tersalin!' : 'Salin Prompt (Gratis / 0 Kredit)'}
          </Button>
          <button
            type="button"
            onClick={() => setShowPromptPreview((v) => !v)}
            className="px-3 py-2 rounded-xl text-xs text-zinc-400 hover:text-zinc-200 hover:bg-white/5 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{showPromptPreview ? 'Sembunyikan Prompt' : 'Lihat Prompt (v3 • Two-Stage • QA)'}</span>
          </button>
        </div>

        <Button
          variant="primary"
          size="lg"
          loading={isGenerating}
          disabled={isGenerating}
          icon={<Wand2 className="w-4 h-4 text-black" />}
          onClick={() => void runPackshotGeneration()}
          className="font-bold"
        >
          {isGenerating ? 'Memproses Packshot Studio...' : `Generate Packshot (${creditCost} Kredit)`}
        </Button>
      </div>

      {/* Prompt Preview Modal/Panel (Single-Pass, Two-Stage, Vision QA — 0 Kredit) */}
      {showPromptPreview && (
        <div className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[
                { id: 'single' as const, label: 'Prompt Utama v3' },
                { id: 'twostage' as const, label: 'Two-Stage (Cutout → Harmonize)' },
                { id: 'qa' as const, label: 'Prompt Vision QA' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPromptTab(t.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                    promptTab === t.id
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-zinc-400 hover:text-zinc-200 bg-white/5'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-zinc-500">Salin Gratis (0 Kredit)</span>
          </div>
          <Textarea
            readOnly
            value={activePromptPreviewText}
            rows={10}
            className="text-[11px] font-mono text-zinc-300 bg-black/60"
          />
        </div>
      )}

      {/* Result Viewer + Vision QA Inspector */}
      {resultImageUrl && (
        <div className="p-5 rounded-2xl bg-[#0c0c10] border border-emerald-500/30 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>
                  Hasil Product Packshot — {activePreset.label} ({resultSize})
                </span>
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Produk terisolasi presisi dengan pencahayaan material {activeMaterial.label}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="emerald"
                size="md"
                icon={<ArrowRight className="w-4 h-4" />}
                onClick={() => {
                  completeToolToStudio({
                    dataUrl: resultImageUrl,
                    fileName: `packshot-${presetId}-${Date.now()}.png`,
                    categoryId: returnContext?.categoryId || 'product-story',
                    targetSlot: 'product',
                    toolTitle: `Packshot Studio (${activePreset.label})`,
                    isFashion3qv: false,
                    promptUsed: resultPrompt || liveMainPrompt,
                  });
                  navigate('/studio');
                }}
                className="font-bold"
              >
                {returnContext
                  ? `Gunakan ke Storyboard (${returnContext.categoryName})`
                  : 'Gunakan ke Storyboard Iklan Produk'}
              </Button>
              <Button
                variant="secondary"
                size="md"
                loading={isRunningQa}
                disabled={isRunningQa}
                icon={<ShieldCheck className="w-4 h-4 text-sky-400" />}
                onClick={() => void handleRunVisionQa()}
              >
                {isRunningQa ? 'Menganalisis QA...' : `Jalankan Vision QA (${qaCreditCost} Kredit)`}
              </Button>
              <Button
                variant="primary"
                size="md"
                icon={<Download className="w-4 h-4 text-black" />}
                onClick={handleDownloadResult}
                className="font-bold"
              >
                Download PNG
              </Button>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border border-white/10 bg-[#141418] p-2">
            <img
              src={resultImageUrl}
              alt={`Hasil Packshot ${productName}`}
              className="w-full h-auto object-contain max-h-[540px] mx-auto rounded-lg"
            />
          </div>

          {/* Vision QA Report Panel */}
          {qaResult && (
            <div
              className={`p-4 rounded-xl border space-y-3 ${
                qaResult.passed
                  ? 'bg-emerald-950/20 border-emerald-500/30'
                  : 'bg-amber-950/20 border-amber-500/30'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {qaResult.passed ? (
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                  )}
                  <span className="text-sm font-bold text-white">
                    {qaResult.passed
                      ? `Vision QA LULUS (${qaResult.overallScore}/10)`
                      : `Vision QA Perlu Perbaikan (${qaResult.overallScore}/10)`}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <Badge variant={qaResult.single_product_only ? 'emerald' : 'zinc'}>
                    Produk Tunggal: {qaResult.single_product_only ? 'Ya' : 'Tidak'}
                  </Badge>
                  <Badge variant={qaResult.no_extra_text_or_watermark ? 'emerald' : 'zinc'}>
                    Bebas Watermark: {qaResult.no_extra_text_or_watermark ? 'Ya' : 'Tidak'}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {Object.entries(qaResult.scores).map(([key, score]) => {
                  const minScore = qaResult.minimums[key] ?? 8;
                  const ok = score >= minScore;
                  return (
                    <div
                      key={key}
                      className={`p-2 rounded-lg border text-center ${
                        ok
                          ? 'bg-emerald-500/10 border-emerald-500/25'
                          : 'bg-rose-500/10 border-rose-500/30'
                      }`}
                    >
                      <div className="text-[10px] text-zinc-400 truncate">
                        {QA_CRITERIA_LABELS[key] || key}
                      </div>
                      <div className={`text-sm font-bold font-mono mt-0.5 ${ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {score}/{minScore}
                      </div>
                    </div>
                  );
                })}
              </div>

              {qaResult.detected_hex.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-300">
                  <span>Warna Terdeteksi:</span>
                  {qaResult.detected_hex.map((hex) => (
                    <span
                      key={hex}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/40 border border-white/10 font-mono"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                      {hex}
                    </span>
                  ))}
                </div>
              )}

              {qaResult.issues.length > 0 && (
                <ul className="text-xs text-zinc-300 list-disc list-inside space-y-0.5">
                  {qaResult.issues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
              )}

              {qaResult.fix_hint && (
                <div className="p-3 rounded-lg bg-black/40 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-zinc-300">
                    <strong className="text-amber-300">Saran Perbaikan (fix_hint):</strong> {qaResult.fix_hint}
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={isGenerating}
                    disabled={isGenerating}
                    icon={<RefreshCw className="w-3.5 h-3.5 text-black" />}
                    onClick={() => void runPackshotGeneration(qaResult.fix_hint)}
                    className="shrink-0 font-bold"
                  >
                    Regenerasi dengan Fix Hint ({creditCost} Kredit)
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      {/* Preset Zoom Preview Modal */}
      {zoomedPreset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setZoomedPreset(null)}
        >
          <div
            className="max-w-lg w-full rounded-2xl bg-[#14141d] border border-white/15 p-4 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="amber">{zoomedPreset.aspect_ratio}</Badge>
                  <span className="text-[11px] font-mono text-zinc-400">{zoomedPreset.lens}</span>
                </div>
                <h3 className="text-sm font-bold text-white">{zoomedPreset.label}</h3>
                <p className="text-[11px] text-zinc-400">{zoomedPreset.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedPreset(null)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white cursor-pointer"
                aria-label="Tutup preview preset"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0b0b10]">
              <img
                src={zoomedPreset.previewImage}
                alt={`Contoh hasil preset ${zoomedPreset.label}`}
                className="w-full max-h-[420px] object-contain mx-auto"
              />
            </div>

            <div className="text-[11px] text-zinc-400 space-y-1 bg-black/30 p-3 rounded-xl border border-white/5">
              <p><strong className="text-zinc-200">Sudut &amp; Isi Frame:</strong> {zoomedPreset.camera_angle} • {typeof zoomedPreset.fill_percent === 'number' ? `${zoomedPreset.fill_percent}% frame` : zoomedPreset.fill_percent}</p>
              <p><strong className="text-zinc-200">Pencahayaan:</strong> {zoomedPreset.key_direction} ({zoomedPreset.fill_ratio})</p>
              <p><strong className="text-zinc-200">Latar &amp; Permukaan:</strong> {zoomedPreset.background} — {zoomedPreset.surface}</p>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setZoomedPreset(null)}>
                Tutup
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setPresetId(zoomedPreset.id);
                  setZoomedPreset(null);
                }}
              >
                Pilih Preset Ini
              </Button>
            </div>
          </div>
        </div>
      )}
    </BentoTile>
  );
};
