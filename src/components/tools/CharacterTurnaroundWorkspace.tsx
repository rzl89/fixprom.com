import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Layers,
  Palette,
  RefreshCw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Upload,
  UserCheck,
  Wand2,
  X,
  ZoomIn,
} from 'lucide-react';
import { Badge, BentoTile, Button, Input, Select, Textarea } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useSubscriptionStore, calculateActionCredits } from '@/stores/subscription-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import { useAdminStore } from '@/stores/admin-store';
import { useRegisterActiveRenderTask } from '@/stores/navigation-guard-store';
import { supabase } from '@/lib/supabase';
import { compressDataUrlForMaxDim, compressImageToDataUrl } from '@/lib/image-compress';
import {
  AI_MODEL_GALLERY,
  mergeGalleryModels,
} from '@/lib/flowstoryboard/product-ad-models.mjs';
import {
  TURNAROUND_COMPANION_SHEETS,
  TURNAROUND_CREDIT_COSTS,
  TURNAROUND_PURPOSES,
  TURNAROUND_QA_CHECKLIST,
  TURNAROUND_SINGLE_VIEWS,
  buildTurnaroundJsonSpec,
  buildTurnaroundMasterPrompt,
  createEmptyCharacterCanon,
  formatCanonText,
  type CharacterCanonShape,
} from '@/lib/flowstoryboard/character-turnaround-studio.mjs';
import {
  composeTurnaroundViews,
  cropTurnaroundSheetViews,
  extractDominantColorPalette,
  labelTurnaroundSheet,
  type CroppedTurnaroundView,
  type PaletteSwatch,
} from '@/lib/turnaround-canvas';

type GenerationMode = 'track1_sheet' | 'track2_view' | 'companion';
type PurposeId = 'standard_5view' | 'modeling_3d' | 'video_ai_ref' | 'animation_2d';
type SingleViewId = 'C0' | 'C1' | 'C2' | 'C3' | 'C4';
type CompanionId = 'D1_expression' | 'D2_head' | 'D3_hands_props' | 'D5_costume_variant';

function downloadDataUrlFile(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const CharacterTurnaroundWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { hasSufficientCredits, syncCreditsBalance } = useSubscriptionStore();
  const { returnContext, completeToolToStudio } = useStudioBridgeStore();
  const aiModelGalleryOverrides = useAdminStore((s) => s.settings.aiModelGalleryOverrides);
  const galleryModels = useMemo(
    () => mergeGalleryModels(aiModelGalleryOverrides),
    [aiModelGalleryOverrides]
  );

  // Reference source: uploaded file OR AI Model Gallery entry
  const [sourceMode, setSourceMode] = useState<'upload' | 'gallery'>('upload');
  const [uploadedRef, setUploadedRef] = useState<{ name: string; dataUrl: string } | null>(null);
  const [galleryModelId, setGalleryModelId] = useState<string>(AI_MODEL_GALLERY[0]?.id || 'f_01');
  const [frontMasterImage, setFrontMasterImage] = useState<string>('');
  const [track2ViewsMap, setTrack2ViewsMap] = useState<Partial<Record<SingleViewId, string>>>({});

  // Step 1: Character Canon Extractor
  const [characterId, setCharacterId] = useState<string>('char_01');
  const [characterNotes, setCharacterNotes] = useState<string>('');
  const [canon, setCanon] = useState<CharacterCanonShape>(() =>
    createEmptyCharacterCanon('char_01', 'v01')
  );
  const [showCanonFields, setShowCanonFields] = useState<boolean>(false);
  const [isExtractingCanon, setIsExtractingCanon] = useState<boolean>(false);

  // Step 2: Mode & Variant Settings
  const [generationMode, setGenerationMode] = useState<GenerationMode>('track1_sheet');
  const [purposeId, setPurposeId] = useState<PurposeId>('standard_5view');
  const [videoSubMode, setVideoSubMode] = useState<'v1_6view' | 'v2_expressions'>('v1_6view');
  const [viewId, setViewId] = useState<SingleViewId>('C0');
  const [companionId, setCompanionId] = useState<CompanionId>('D1_expression');
  const [useTpose, setUseTpose] = useState<boolean>(false);
  const [newOutfitSpec, setNewOutfitSpec] = useState<string>('');
  const [fixHint, setFixHint] = useState<string>('');
  const [quality, setQuality] = useState<'medium' | 'high'>('medium');

  // Output, Post-Processing Canvas Tools & QA Checklist
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [rawResultUrl, setRawResultUrl] = useState<string>('');
  const [labeledResultUrl, setLabeledResultUrl] = useState<string>('');
  const [showLabeledVersion, setShowLabeledVersion] = useState<boolean>(false);
  const [resultViewLabels, setResultViewLabels] = useState<string[]>([]);
  const [resultViewCount, setResultViewCount] = useState<number>(5);
  const [resultSize, setResultSize] = useState<string>('1536x1024');
  const [croppedViews, setCroppedViews] = useState<CroppedTurnaroundView[]>([]);
  const [paletteResult, setPaletteResult] = useState<{
    swatches: PaletteSwatch[];
    cardDataUrl: string;
  } | null>(null);
  const [qaChecked, setQaChecked] = useState<Record<string, boolean>>({});

  // Prompt Inspector (Copy-ready Text + JSON Spec)
  const [showPromptPreview, setShowPromptPreview] = useState<boolean>(false);
  const [promptFormatTab, setPromptFormatTab] = useState<'text' | 'canon' | 'json'>('text');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zoomedResult, setZoomedResult] = useState<boolean>(false);

  useRegisterActiveRenderTask(
    'character-turnaround-render',
    isGenerating || isExtractingCanon,
    'Sedang memproses Character Turnaround Studio...',
    'Processing Character Turnaround Studio...'
  );

  const selectedGalleryModel =
    galleryModels.find((m) => m.id === galleryModelId) || galleryModels[0] || AI_MODEL_GALLERY[0];

  const canonCost = calculateActionCredits('character_turnaround_canon', 0).totalCost;
  const generateCost = calculateActionCredits(
    quality === 'high' ? 'character_turnaround_high' : 'character_turnaround_medium',
    0
  ).totalCost;

  const activeReferenceDataUrl = useMemo(() => {
    if (generationMode === 'track2_view' && viewId !== 'C0' && frontMasterImage) {
      return frontMasterImage;
    }
    if (generationMode === 'companion' && companionId === 'D5_costume_variant' && frontMasterImage) {
      return frontMasterImage;
    }
    if (sourceMode === 'upload') return uploadedRef?.dataUrl || '';
    return '';
  }, [generationMode, viewId, frontMasterImage, companionId, sourceMode, uploadedRef]);

  const resolvedFallbackDescription = useMemo(() => {
    if (canon.outfit || canon.face || canon.hair) return '';
    if (characterNotes.trim()) return characterNotes.trim();
    if (sourceMode === 'gallery' && selectedGalleryModel) {
      return `${selectedGalleryModel.label} (${selectedGalleryModel.gender}): ${selectedGalleryModel.appearanceAnchor}`;
    }
    return '';
  }, [canon, characterNotes, sourceMode, selectedGalleryModel]);

  const liveCompiledPrompt = useMemo(
    () =>
      buildTurnaroundMasterPrompt({
        mode: generationMode,
        purposeId,
        videoSubMode,
        viewId,
        companionId,
        useTpose,
        hasReferenceImage: Boolean(activeReferenceDataUrl || sourceMode === 'gallery'),
        canon,
        fallbackDescription: resolvedFallbackDescription,
        newOutfitSpec,
        fixHint,
      }),
    [
      generationMode,
      purposeId,
      videoSubMode,
      viewId,
      companionId,
      useTpose,
      activeReferenceDataUrl,
      sourceMode,
      canon,
      resolvedFallbackDescription,
      newOutfitSpec,
      fixHint,
    ]
  );

  const liveJsonSpec = useMemo(
    () =>
      buildTurnaroundJsonSpec({
        purposeId,
        canon,
        useTpose,
      }),
    [purposeId, canon, useTpose]
  );

  const activeDisplayedImage =
    showLabeledVersion && labeledResultUrl ? labeledResultUrl : rawResultUrl;

  const copyWithFeedback = (key: string, text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast({
      type: 'success',
      title: 'Tersalin ke Clipboard!',
      message: `${label} siap digunakan.`,
    });
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
  };

  const resolveAuthHeaders = async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;
    if (!accessToken) {
      showToast({
        type: 'warning',
        title: 'Sesi Login Diperlukan',
        message: 'Silakan masuk ke akun Anda terlebih dahulu.',
      });
      navigate('/login');
      return null;
    }
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    };
  };

  const resolveUploadableReferenceUrl = async (): Promise<string> => {
    if (activeReferenceDataUrl) {
      return compressDataUrlForMaxDim(activeReferenceDataUrl, 1280, 0.9);
    }
    if (sourceMode === 'gallery' && selectedGalleryModel?.previewImage) {
      if (selectedGalleryModel.previewImage.startsWith('data:image/')) {
        return compressDataUrlForMaxDim(selectedGalleryModel.previewImage, 1280, 0.9);
      }
      const resp = await fetch(selectedGalleryModel.previewImage);
      const blob = await resp.blob();
      const reader = new FileReader();
      const rawData = await new Promise<string>((resolve, reject) => {
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Gagal membaca foto galeri.'));
        reader.readAsDataURL(blob);
      });
      return compressDataUrlForMaxDim(rawData, 1280, 0.9);
    }
    return '';
  };

  const handleUploadReference = async (file: File | undefined) => {
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 1408, 0.9);
      setUploadedRef({ name: file.name, dataUrl: compressed });
      setSourceMode('upload');
      showToast({
        type: 'success',
        title: 'Foto Referensi Terpasang',
        message: 'Lanjutkan dengan Ekstrak Canon (disarankan) atau langsung buat Turnaround Sheet.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Memuat Foto',
        message: err?.message || 'Gunakan gambar PNG, JPG, atau WEBP.',
      });
    }
  };

  const handleExtractCanon = async () => {
    if (!hasSufficientCredits(canonCost)) {
      showToast({
        type: 'warning',
        title: 'Kredit Tidak Mencukupi',
        message: `Ekstrak Canon AI membutuhkan ${canonCost} Kredit.`,
      });
      navigate('/pricing');
      return;
    }

    const headers = await resolveAuthHeaders();
    if (!headers) return;

    setIsExtractingCanon(true);
    try {
      const refUrl = await resolveUploadableReferenceUrl();
      if (!refUrl) {
        showToast({
          type: 'warning',
          title: 'Referensi Foto Belum Ada',
          message: 'Unggah foto karakter atau pilih model dari Galeri AI terlebih dahulu.',
        });
        return;
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'character_turnaround_canon',
          payload: {
            referenceImage: refUrl,
            characterId: characterId.trim() || 'char_01',
            characterNotes: characterNotes.trim(),
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || json?.error || 'Gagal mengekstrak Character Canon.');
      }

      if (json.canon) {
        setCanon(json.canon);
      }
      setShowCanonFields(true);
      syncCreditsBalance(
        json.newBalance,
        'character_turnaround_canon',
        json.creditsCost ?? canonCost
      );
      showToast({
        type: 'success',
        title: 'Character Canon Diekstrak (1 Kredit)',
        message:
          'Periksa bagian "Detail yang Perlu Dikonfirmasi (OPEN QUESTIONS)" agar tampak belakang & sisi tidak ditebak AI.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Ekstrak Canon Gagal',
        message: err?.message || 'Terjadi kesalahan saat menganalisis gambar.',
      });
    } finally {
      setIsExtractingCanon(false);
    }
  };

  const handleGenerateTurnaround = async () => {
    if (!hasSufficientCredits(generateCost)) {
      showToast({
        type: 'warning',
        title: 'Kredit Tidak Mencukupi',
        message: `Dibutuhkan ${generateCost} Kredit untuk merender lembar Turnaround.`,
      });
      navigate('/pricing');
      return;
    }

    const headers = await resolveAuthHeaders();
    if (!headers) return;

    setIsGenerating(true);
    try {
      const refUrl = await resolveUploadableReferenceUrl();
      if (!refUrl && !resolvedFallbackDescription) {
        showToast({
          type: 'warning',
          title: 'Butuh Foto atau Deskripsi Karakter',
          message: 'Unggah foto referensi karakter, pilih Galeri Model, atau isi deskripsi.',
        });
        return;
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'character_turnaround_generate',
          payload: {
            mode: generationMode,
            purposeId,
            videoSubMode,
            viewId,
            companionId,
            useTpose,
            referenceImages: refUrl ? [refUrl] : [],
            canon,
            fallbackDescription: resolvedFallbackDescription,
            newOutfitSpec,
            fixHint,
            quality,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success || !json?.imageDataUrl) {
        throw new Error(json?.message || json?.error || 'Gagal membuat gambar Turnaround.');
      }

      setRawResultUrl(json.imageDataUrl);
      setLabeledResultUrl('');
      setShowLabeledVersion(false);
      setCroppedViews([]);
      setPaletteResult(null);
      setResultViewLabels(Array.isArray(json.viewLabels) ? json.viewLabels : []);
      setResultViewCount(Number(json.viewCount) || 5);
      setResultSize(json.size || '1536x1024');

      // Store Front Master / Track 2 single-view outputs cleanly for chaining & composing
      if (generationMode === 'track2_view') {
        setTrack2ViewsMap((prev) => ({ ...prev, [viewId]: json.imageDataUrl }));
        if (viewId === 'C0') {
          setFrontMasterImage(json.imageDataUrl);
        }
      }

      syncCreditsBalance(
        json.newBalance,
        `character_turnaround_${quality}`,
        json.creditsCost ?? generateCost
      );
      showToast({
        type: 'success',
        title: 'Character Turnaround Berhasil Dibuat!',
        message: 'Gunakan fitur Label Rapi, Potong Per-View, & Palet Warna gratis (0 Kredit) di bawah.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Render Turnaround Gagal',
        message: err?.message || 'Coba ulangi dengan deskripsi Canon lebih rinci.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleAutoLabel = async () => {
    if (!rawResultUrl) return;
    if (showLabeledVersion) {
      setShowLabeledVersion(false);
      return;
    }
    try {
      const labels =
        resultViewLabels.length > 0 ? resultViewLabels : ['FRONT', '3/4 LEFT', 'LEFT', 'BACK', 'RIGHT'];
      const stamped = await labelTurnaroundSheet(rawResultUrl, labels, {
        title: `${canon.characterId || characterId} · ${canon.canonVersion || 'v01'}`,
      });
      setLabeledResultUrl(stamped);
      setShowLabeledVersion(true);
      showToast({
        type: 'success',
        title: 'Label Manual Terpasang (0 Kredit)',
        message: 'Label sudut dipasang presisi lewat Canvas tanpa risiko typo teks AI.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Memasang Label',
        message: err?.message || 'Canvas gagal memproses gambar.',
      });
    }
  };

  const handleCropViews = async () => {
    if (!rawResultUrl) return;
    try {
      const sliced = await cropTurnaroundSheetViews(rawResultUrl, resultViewCount, resultViewLabels);
      setCroppedViews(sliced);
      showToast({
        type: 'success',
        title: `${sliced.length} View Terpotong Rapi (0 Kredit)`,
        message: 'Unduh masing-masing sudut secara terpisah untuk Veo/Flow Ingredients atau 3D modeling.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Memotong View',
        message: err?.message || 'Coba unduh lembar penuh terlebih dahulu.',
      });
    }
  };

  const handleExtractPalette = async () => {
    const targetImg = rawResultUrl || frontMasterImage || uploadedRef?.dataUrl || '';
    if (!targetImg) return;
    try {
      const res = await extractDominantColorPalette(targetImg, 7);
      setPaletteResult(res);
      const hexLine = res.swatches.map((s) => s.hex).join(', ');
      if (hexLine) {
        setCanon((prev) => ({ ...prev, palette: hexLine }));
      }
      showToast({
        type: 'success',
        title: `${res.swatches.length} Warna Dominan Diekstrak (0 Kredit)`,
        message: 'Palet hex otomatis disinkronkan ke Character Canon Anda.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Mengekstrak Palet',
        message: err?.message || 'Canvas tidak dapat membaca gambar.',
      });
    }
  };

  const handleComposeTrack2Sheet = async () => {
    const orderedKeys: SingleViewId[] = ['C0', 'C1', 'C2', 'C3', 'C4'];
    const entries = orderedKeys
      .map((k) => {
        const url = track2ViewsMap[k];
        if (!url) return null;
        const spec = TURNAROUND_SINGLE_VIEWS.find((v) => v.id === k);
        return { dataUrl: url, label: spec?.shortLabel || k };
      })
      .filter((x): x is { dataUrl: string; label: string } => Boolean(x));

    if (entries.length < 2) {
      showToast({
        type: 'warning',
        title: 'Minimal 2 View Terkumpul',
        message: 'Render minimal C0 (Front Master) dan 1 view lain di Jalur 2 sebelum menggabungkan.',
      });
      return;
    }

    try {
      const composed = await composeTurnaroundViews(entries, {
        addLabels: true,
        title: `${canon.characterId || characterId} · ${canon.canonVersion || 'v01'}`,
      });
      setRawResultUrl(composed);
      setLabeledResultUrl(composed);
      setShowLabeledVersion(false);
      setResultViewLabels(entries.map((e) => e.label));
      setResultViewCount(entries.length);
      showToast({
        type: 'success',
        title: `${entries.length} View Berhasil Digabungkan (0 Kredit)`,
        message: 'Tinggi karakter, baseline kaki, dan label sudut sudah disejajarkan otomatis.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Menggabungkan View',
        message: err?.message || 'Periksa gambar view dan coba lagi.',
      });
    }
  };

  return (
    <BentoTile className="p-5 sm:p-6 space-y-6">
      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-paper-line">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-ink flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-cinema-accent" />
            <span>Character Turnaround Studio v3</span>
            <Badge variant="emerald">Multi-View · 3D · Video AI</Badge>
          </h2>
          <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
            Buat lembar turnaround karakter konsisten (Front, 3/4, Kiri, Belakang, Kanan), Ekspresi, Tangan &amp; Ganti Kostum tanpa label typo — siap untuk 3D, Animasi 2D, dan Google Flow / Kling.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Badge variant="zinc">Canon: {TURNAROUND_CREDIT_COSTS.canon} Kredit</Badge>
          <Badge variant="amber">Sheet: {generateCost} Kredit</Badge>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (5 cols): Step 1 Reference & Canon */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                1. Sumber Referensi Karakter
              </h3>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white border border-paper-line text-[11px]">
                <button
                  type="button"
                  onClick={() => setSourceMode('upload')}
                  className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                    sourceMode === 'upload' ? 'bg-ink text-paper' : 'text-ink-secondary'
                  }`}
                >
                  Unggah Foto
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode('gallery')}
                  className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                    sourceMode === 'gallery' ? 'bg-ink text-paper' : 'text-ink-secondary'
                  }`}
                >
                  Galeri Model (9)
                </button>
              </div>
            </div>

            {sourceMode === 'upload' ? (
              uploadedRef ? (
                <div className="relative rounded-xl overflow-hidden bg-white border border-paper-line p-2 flex items-center gap-3">
                  <img
                    src={uploadedRef.dataUrl}
                    alt={uploadedRef.name}
                    className="w-20 h-24 rounded-lg object-cover border border-paper-line shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-semibold text-ink truncate">{uploadedRef.name}</p>
                    <p className="text-[11px] text-ink-secondary">
                      Disarankan: pose tampak depan pencahayaan merata.
                    </p>
                    <button
                      type="button"
                      onClick={() => setUploadedRef(null)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 hover:underline cursor-pointer"
                    >
                      <X className="w-3 h-3" /> Hapus Foto
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-5 rounded-xl border-2 border-dashed border-[#c7bfb0] bg-white hover:border-ink/40 transition-colors cursor-pointer text-center space-y-1.5">
                  <Upload className="w-6 h-6 text-cinema-accent" />
                  <span className="text-xs font-semibold text-ink">
                    Klik untuk Unggah Foto / Gambar Karakter
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    PNG, JPG, WEBP · Tampak depan seluruh badan paling optimal
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => void handleUploadReference(e.target.files?.[0])}
                  />
                </label>
              )
            ) : (
              <div className="grid grid-cols-3 gap-2 max-h-52 overflow-y-auto p-1">
                {galleryModels.map((m) => {
                  const selected = m.id === selectedGalleryModel?.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setGalleryModelId(m.id)}
                      className={`p-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-ink ring-2 ring-ink/15 bg-white'
                          : 'border-paper-line bg-white hover:border-ink/40'
                      }`}
                    >
                      <img
                        src={m.previewImage}
                        alt={m.label}
                        className="w-full h-20 object-cover rounded"
                      />
                      <div className="mt-1 text-[11px] font-semibold text-ink truncate">
                        {m.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <Input
                label="ID Karakter (Untuk Arsip & Penamaan File)"
                placeholder="Contoh: rina_kafe atau ksatria_01"
                value={characterId}
                onChange={(e) => {
                  setCharacterId(e.target.value);
                  setCanon((prev) => ({
                    ...prev,
                    characterId: e.target.value || 'char_01',
                  }));
                }}
              />
              <Textarea
                label="Catatan Detail Karakter / Bagian Belakang (Opsional)"
                placeholder="Contoh: Bagian belakang jaket polos tanpa logo, pakai sepatu sneakers putih, tahi lalat kecil di pipi kanan..."
                rows={2}
                value={characterNotes}
                onChange={(e) => setCharacterNotes(e.target.value)}
              />
              <Button
                variant="secondary"
                size="sm"
                loading={isExtractingCanon}
                icon={<Wand2 className="w-3.5 h-3.5 text-cinema-accent" />}
                onClick={() => void handleExtractCanon()}
                className="w-full"
              >
                Langkah 1: Ekstrak Character Canon Otomatis AI ({canonCost} Kredit)
              </Button>
            </div>
          </div>

          {/* Editable Canon Inspector (Progressive Disclosure) */}
          <div className="rounded-xl bg-paper border border-paper-line overflow-hidden">
            <button
              type="button"
              onClick={() => setShowCanonFields((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 text-xs font-bold text-ink hover:bg-paper-subtle cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-cinema-accent" />
                <span>Character Canon &amp; Koreksi Tampak Belakang</span>
              </span>
              <span className="text-[11px] font-medium text-ink-secondary">
                {showCanonFields ? 'Tutup' : 'Buka / Edit'}
              </span>
            </button>
            {showCanonFields && (
              <div className="px-4 pb-4 space-y-2.5 border-t border-paper-line pt-3 text-xs">
                {canon.openQuestions && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-[11px] leading-snug">
                    <strong>Perlu Dikonfirmasi (Area Tidak Terlihat di Foto):</strong>
                    <p className="mt-1 whitespace-pre-line">{canon.openQuestions}</p>
                  </div>
                )}
                <Input
                  label="Outfit & Bahan"
                  value={canon.outfit}
                  onChange={(e) => setCanon((p) => ({ ...p, outfit: e.target.value }))}
                  placeholder="Contoh: Blazer linen olive (#5A614D), kemeja putih gading..."
                />
                <Input
                  label="Tampak Belakang (BACK-VIEW INFERENCE)"
                  value={canon.backViewInference}
                  onChange={(e) => setCanon((p) => ({ ...p, backViewInference: e.target.value }))}
                  placeholder="Contoh: Punggung blazer polos tanpa logo atau motif tambahan"
                />
                <Input
                  label="Detail Asimetris (Sisi Kiri/Kanan KARAKTER)"
                  value={canon.asymmetricMarks}
                  onChange={(e) => setCanon((p) => ({ ...p, asymmetricMarks: e.target.value }))}
                  placeholder="Contoh: Jam tangan kulit cokelat di pergelangan KIRI karakter"
                />
                <Input
                  label="Gaya Rambut & Warna"
                  value={canon.hair}
                  onChange={(e) => setCanon((p) => ({ ...p, hair: e.target.value }))}
                  placeholder="Contoh: Rambut bob sebahu hitam kecokelatan (#1E1A18)"
                />
                <Input
                  label="Palet Warna (Hex)"
                  value={canon.palette}
                  onChange={(e) => setCanon((p) => ({ ...p, palette: e.target.value }))}
                  placeholder="#5A614D, #F5F2EB, #1E1A18..."
                />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): Step 2 Generation & Canvas Studio */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
              2. Pilih Jalur &amp; Tujuan Turnaround
            </h3>

            {/* Track Switcher */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                {
                  id: 'track1_sheet' as const,
                  title: 'Jalur 1 · Sheet Utuh',
                  desc: 'Sekali jadi (5 / 3 / 6 View 16:9)',
                },
                {
                  id: 'track2_view' as const,
                  title: 'Jalur 2 · Per View (C0–C4)',
                  desc: 'Presisi maksimum, lalu Auto-Gabung',
                },
                {
                  id: 'companion' as const,
                  title: 'Lembar Pendamping (D1–D5)',
                  desc: '8 Ekspresi, Kepala, Tangan & Kostum',
                },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setGenerationMode(m.id)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    generationMode === m.id
                      ? 'bg-ink text-paper border-ink shadow-2xs'
                      : 'bg-white border-paper-line text-ink hover:border-ink/40'
                  }`}
                >
                  <div className="text-xs font-bold">{m.title}</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      generationMode === m.id ? 'text-paper/80' : 'text-ink-secondary'
                    }`}
                  >
                    {m.desc}
                  </div>
                </button>
              ))}
            </div>

            {generationMode === 'track1_sheet' && (
              <div className="space-y-3">
                <Select
                  label="Tujuan Penggunaan Sheet (Otomatis Atur Sudut & Kamera AI)"
                  value={purposeId}
                  onChange={(e) => setPurposeId(e.target.value as PurposeId)}
                  options={TURNAROUND_PURPOSES.map((p) => ({
                    value: p.id,
                    label: `${p.code} · ${p.labelId} — ${p.subtitleId}`,
                  }))}
                />

                {purposeId === 'modeling_3d' && (
                  <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useTpose}
                      onChange={(e) => setUseTpose(e.target.checked)}
                      className="rounded border-paper-line"
                    />
                    <span>Gunakan T-Pose 90° (Lengan Horizontal untuk Rigging 3D)</span>
                  </label>
                )}

                {purposeId === 'video_ai_ref' && (
                  <div className="flex items-center gap-2">
                    {[
                      { id: 'v1_6view' as const, label: 'Sheet V-1: 6 View Badan Penuh' },
                      { id: 'v2_expressions' as const, label: 'Sheet V-2: 3 Ekspresi Wajah Lip-Sync' },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setVideoSubMode(sub.id)}
                        className={`flex-1 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          videoSubMode === sub.id
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                            : 'bg-white border-paper-line text-ink-secondary'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {generationMode === 'track2_view' && (
              <div className="space-y-3">
                <Select
                  label="Pilih Sudut View untuk Dirender"
                  value={viewId}
                  onChange={(e) => setViewId(e.target.value as SingleViewId)}
                  options={TURNAROUND_SINGLE_VIEWS.map((v) => ({
                    value: v.id,
                    label: `${v.labelId}${track2ViewsMap[v.id] ? ' ✓ (Sudah Ada)' : ''}`,
                  }))}
                />
                <div className="p-2.5 rounded-lg bg-white border border-paper-line text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-ink-secondary">
                    {frontMasterImage
                      ? '✓ C0 Front Master aktif terkunci untuk menjaga konsistensi C1–C4.'
                      : 'Langkah Disarankan: Generate C0 Front Master dulu, lalu C1–C4 akan mengunci C0.'}
                  </span>
                  {Object.keys(track2ViewsMap).length >= 2 && (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Layers className="w-3.5 h-3.5 text-cinema-accent" />}
                      onClick={() => void handleComposeTrack2Sheet()}
                    >
                      Gabungkan ({Object.keys(track2ViewsMap).length} View · 0 Kr)
                    </Button>
                  )}
                </div>
              </div>
            )}

            {generationMode === 'companion' && (
              <div className="space-y-3">
                <Select
                  label="Pilih Lembar Pendamping (D1–D5)"
                  value={companionId}
                  onChange={(e) => setCompanionId(e.target.value as CompanionId)}
                  options={TURNAROUND_COMPANION_SHEETS.map((d) => ({
                    value: d.id,
                    label: `${d.labelId} — ${d.descId}`,
                  }))}
                />
                {companionId === 'D5_costume_variant' && (
                  <Textarea
                    label="Deskripsi Outfit Baru (Menjaga Wajah & Proporsi 100% Tetap Sama)"
                    placeholder="Contoh: Ganti ke hoodie oversized hitam (#18181A), celana cargo krem (#D6C7B2), dan boots kulit hitam..."
                    rows={2}
                    value={newOutfitSpec}
                    onChange={(e) => setNewOutfitSpec(e.target.value)}
                  />
                )}
              </div>
            )}

            {/* Resolution + Optional QA Fix Hint + Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <Select
                label="Kualitas Render"
                value={quality}
                onChange={(e) => setQuality(e.target.value as 'medium' | 'high')}
                options={[
                  { value: 'medium', label: `Standar HD (${TURNAROUND_CREDIT_COSTS.medium} Kredit)` },
                  { value: 'high', label: `Ultra Detail High (${TURNAROUND_CREDIT_COSTS.high} Kredit)` },
                ]}
              />
              <Input
                label="Instruksi Koreksi / Penekanan Tambahan (Opsional)"
                placeholder="Contoh: Pastikan rambut tidak menutupi anting kiri..."
                value={fixHint}
                onChange={(e) => setFixHint(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Button
                variant="ink"
                size="md"
                loading={isGenerating}
                icon={<Sparkles className="w-4 h-4 text-paper" />}
                onClick={() => void handleGenerateTurnaround()}
              >
                {generationMode === 'track2_view'
                  ? `Generate ${viewId} (${generateCost} Kredit)`
                  : `Generate Character Sheet (${generateCost} Kredit)`}
              </Button>
              <Button
                variant="secondary"
                size="md"
                icon={<Eye className="w-4 h-4 text-cinema-accent" />}
                onClick={() => setShowPromptPreview((v) => !v)}
              >
                {showPromptPreview ? 'Tutup Prompt v3' : 'Lihat Prompt Teks & JSON (0 Kredit)'}
              </Button>
            </div>
          </div>

          {/* Prompt Teks + Canon + JSON Pack Inspector */}
          {showPromptPreview && (
            <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {[
                    { id: 'text' as const, label: 'Prompt Utama v3' },
                    { id: 'canon' as const, label: 'File Canon (.txt)' },
                    { id: 'json' as const, label: 'JSON Otomasi (Sec 7)' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPromptFormatTab(tab.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer border ${
                        promptFormatTab === tab.id
                          ? 'bg-ink text-paper border-ink'
                          : 'bg-white border-paper-line text-ink-secondary'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={
                    copiedKey === `prompt_${promptFormatTab}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-cinema-accent" />
                    )
                  }
                  onClick={() => {
                    const text =
                      promptFormatTab === 'canon'
                        ? formatCanonText(canon)
                        : promptFormatTab === 'json'
                        ? JSON.stringify(liveJsonSpec, null, 2)
                        : liveCompiledPrompt.promptText;
                    copyWithFeedback(`prompt_${promptFormatTab}`, text, `Turnaround ${promptFormatTab}`);
                  }}
                >
                  {copiedKey === `prompt_${promptFormatTab}` ? 'Tersalin!' : 'Salin Gratis'}
                </Button>
              </div>
              <Textarea
                readOnly
                rows={9}
                className="text-[11px] font-mono"
                value={
                  promptFormatTab === 'canon'
                    ? formatCanonText(canon)
                    : promptFormatTab === 'json'
                    ? JSON.stringify(liveJsonSpec, null, 2)
                    : liveCompiledPrompt.promptText
                }
              />
            </div>
          )}

          {/* Rendered Turnaround Result + In-Browser Canvas Tools + Storyboard Bridge */}
          {rawResultUrl && (
            <div className="p-4 sm:p-5 rounded-xl bg-paper border border-emerald-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-700" />
                    <span>Hasil Character Turnaround ({resultSize})</span>
                  </h4>
                  <p className="text-[11px] text-ink-secondary">
                    Semua alat di bawah (Label Rapi, Potong Per-View, &amp; Palet Warna) diproses lokal <strong>0 Kredit</strong>.
                  </p>
                </div>
                <Button
                  variant="ink"
                  size="sm"
                  icon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => {
                    completeToolToStudio({
                      dataUrl: activeDisplayedImage,
                      fileName: `${characterId || 'character'}_turnaround_v01.png`,
                      categoryId: returnContext?.categoryId || 'microdrama',
                      targetSlot: 'model',
                      toolTitle: 'Character Turnaround Studio v3',
                    });
                    navigate('/studio');
                  }}
                >
                  Gunakan ke Storyboard (IMAGE_A)
                </Button>
              </div>

              <div
                onClick={() => setZoomedResult(true)}
                className="relative rounded-xl overflow-hidden bg-[#D9D9D9] border border-paper-line cursor-zoom-in group"
              >
                <img
                  src={activeDisplayedImage}
                  alt="Character Turnaround Result"
                  className="w-full max-h-96 object-contain mx-auto"
                />
                <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-ink/80 text-paper text-[11px] font-medium flex items-center gap-1">
                  <ZoomIn className="w-3.5 h-3.5" /> Perbesar
                </span>
              </div>

              {/* 0-Credit In-Browser Canvas Post-Processing Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ink"
                  size="sm"
                  icon={<Download className="w-3.5 h-3.5 text-paper" />}
                  onClick={() =>
                    downloadDataUrlFile(
                      activeDisplayedImage,
                      `${characterId || 'character'}_turnaround_${canon.canonVersion || 'v01'}.png`
                    )
                  }
                >
                  Unduh PNG {showLabeledVersion ? '(Berlabel)' : '(Bersih)'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Tag className="w-3.5 h-3.5 text-cinema-accent" />}
                  onClick={() => void handleToggleAutoLabel()}
                >
                  {showLabeledVersion ? 'Lihat Versi Polos' : 'Pasang Label Rapi (0 Kr)'}
                </Button>
                {resultViewCount > 1 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Scissors className="w-3.5 h-3.5 text-cinema-accent" />}
                    onClick={() => void handleCropViews()}
                  >
                    Potong {resultViewCount} View Satuan (0 Kr)
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Palette className="w-3.5 h-3.5 text-cinema-accent" />}
                  onClick={() => void handleExtractPalette()}
                >
                  Ekstrak Palet Warna (0 Kr)
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RefreshCw className="w-3.5 h-3.5 text-ink" />}
                  onClick={() => void handleGenerateTurnaround()}
                >
                  Render Ulang ({generateCost} Kr)
                </Button>
              </div>

              {/* Track 2 Front Master Quick Lock */}
              {generationMode === 'track2_view' && viewId === 'C0' && (
                <div className="p-2.5 rounded-lg bg-white border border-paper-line flex items-center justify-between gap-2 text-xs">
                  <span className="text-ink-secondary">
                    C0 selesai dirender dan otomatis terkunci sebagai Front Master. Lanjut pilih <strong>C1–C4</strong>!
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewId('C1')}
                    className="font-semibold text-cinema-accent hover:underline cursor-pointer shrink-0"
                  >
                    Lanjut ke C1 (3/4) →
                  </button>
                </div>
              )}

              {/* Dominant Color Palette Swatches */}
              {paletteResult && paletteResult.swatches.length > 0 && (
                <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">
                      Palet Warna Dominan (Tersinkron ke Canon)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        downloadDataUrlFile(
                          paletteResult.cardDataUrl,
                          `${characterId || 'character'}_palette_${canon.canonVersion || 'v01'}.png`
                        )
                      }
                      className="text-xs font-semibold text-cinema-accent hover:underline cursor-pointer"
                    >
                      Unduh Kartu Palet PNG
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {paletteResult.swatches.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => copyWithFeedback(`hex_${sw.hex}`, sw.hex, `Kode warna ${sw.hex}`)}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-paper-line bg-paper text-[11px] font-mono text-ink cursor-pointer hover:border-ink/40"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-xs border border-black/15"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span>{sw.hex}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Cropped Individual Views Grid */}
              {croppedViews.length > 0 && (
                <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
                  <span className="text-xs font-bold text-ink">
                    Potongan View Satuan (Klik untuk Unduh PNG)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {croppedViews.map((cv) => (
                      <button
                        key={cv.index}
                        type="button"
                        onClick={() =>
                          downloadDataUrlFile(
                            cv.dataUrl,
                            `${characterId || 'character'}_view_${cv.label.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.png`
                          )
                        }
                        className="group rounded-lg overflow-hidden border border-paper-line hover:border-ink bg-[#D9D9D9] text-left cursor-pointer"
                      >
                        <img src={cv.dataUrl} alt={cv.label} className="w-full h-28 object-contain" />
                        <div className="px-2 py-1 bg-paper flex items-center justify-between text-[10px] font-bold text-ink">
                          <span className="truncate">{cv.label}</span>
                          <Download className="w-3 h-3 shrink-0 text-cinema-accent" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 10 Interactive QA Checklist */}
              <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Checklist QA Karakter (Sebelum Dipakai Produksi)</span>
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    {Object.values(qaChecked).filter(Boolean).length}/{TURNAROUND_QA_CHECKLIST.length} lolos
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {TURNAROUND_QA_CHECKLIST.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-start gap-2 text-[11px] text-ink-secondary cursor-pointer hover:text-ink"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(qaChecked[item.id])}
                        onChange={(e) =>
                          setQaChecked((prev) => ({ ...prev, [item.id]: e.target.checked }))
                        }
                        className="mt-0.5 rounded border-paper-line"
                      />
                      <span>{item.labelId}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Modal Zoom */}
      {zoomedResult && activeDisplayedImage && (
        <div
          onClick={() => setZoomedResult(false)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <img
            src={activeDisplayedImage}
            alt="Zoomed Character Turnaround"
            className="max-w-full max-h-full rounded-xl bg-[#D9D9D9] object-contain"
          />
        </div>
      )}
    </BentoTile>
  );
};
