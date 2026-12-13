import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  Palette,
  RefreshCw,
  Sparkles,
  Tag,
  Upload,
  UserCheck,
  X,
  ZoomIn,
  Eye,
  Copy,
  Check,
} from 'lucide-react';
import { Badge, BentoTile, Button, Select, Textarea } from '@/components/ui';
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
import { TURNAROUND_CREDIT_COSTS } from '@/lib/flowstoryboard/character-turnaround-studio.mjs';
import { buildAiImageToolExternalPrompt } from '@/lib/ai-image-tool-external-prompts';
import { copyAiImageToolPromptOnce } from '@/lib/ai-image-tool-prompt-copy';
import {
  extractDominantColorPalette,
  labelTurnaroundSheet,
  type PaletteSwatch,
} from '@/lib/turnaround-canvas';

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
  const [characterNotes, setCharacterNotes] = useState<string>('');
  const [quality, setQuality] = useState<'medium' | 'high'>('medium');

  // Output & 0-Credit In-Browser Canvas Tools
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [rawResultUrl, setRawResultUrl] = useState<string>('');
  const [labeledResultUrl, setLabeledResultUrl] = useState<string>('');
  const [showLabeledVersion, setShowLabeledVersion] = useState<boolean>(false);
  const [resultSize, setResultSize] = useState<string>('1536x1024');
  const [paletteResult, setPaletteResult] = useState<{
    swatches: PaletteSwatch[];
    cardDataUrl: string;
  } | null>(null);
  const [zoomedResult, setZoomedResult] = useState<boolean>(false);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [showPromptPreview, setShowPromptPreview] = useState<boolean>(false);

  useRegisterActiveRenderTask(
    'character-turnaround-render',
    isGenerating,
    'Sedang merender Character Turnaround Sheet Utuh...',
    'Rendering Complete Character Turnaround Sheet...'
  );

  const selectedGalleryModel =
    galleryModels.find((m) => m.id === galleryModelId) || galleryModels[0] || AI_MODEL_GALLERY[0];

  const generateCost = calculateActionCredits(
    quality === 'high' ? 'character_turnaround_high' : 'character_turnaround_medium',
    0
  ).totalCost;

  const activeDisplayedImage =
    showLabeledVersion && labeledResultUrl ? labeledResultUrl : rawResultUrl;

  const galleryDescription = sourceMode === 'gallery' && selectedGalleryModel
    ? `${selectedGalleryModel.label} (${selectedGalleryModel.gender}): ${selectedGalleryModel.appearanceAnchor}`
    : '';
  const characterPromptNotes = [galleryDescription, characterNotes.trim()].filter(Boolean).join('\n');
  const characterExternalPrompt = buildAiImageToolExternalPrompt('character-turnaround-studio-v3', {
    userBrief: characterPromptNotes,
    character: { fallbackDescription: characterPromptNotes, hasReferenceImage: true },
  });

  const handleCopyExternalPrompt = async () => {
    try {
      const copied = await copyAiImageToolPromptOnce(
        'character-turnaround-studio-v3',
        'Character Turnaround Studio v3',
        characterExternalPrompt
      );
      syncCreditsBalance(copied.balance, 'copy_ai_image_tool_prompt', copied.charged);
      setCopiedPrompt(true);
      showToast({
        type: 'success',
        title: 'Prompt Tersalin!',
        message: copied.charged > 0
          ? '1 kredit digunakan untuk copy pertama tool ini. Copy berikutnya gratis.'
          : 'Tool ini sudah pernah Anda copy. Tidak ada kredit yang dipotong.',
      });
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menyalin prompt.';
      showToast({ type: 'warning', title: 'Prompt belum disalin', message });
      if ((error as { code?: string })?.code === 'INSUFFICIENT_CREDITS') navigate('/pricing');
      if ((error as { code?: string })?.code === 'CLIPBOARD_UNAVAILABLE') setShowPromptPreview(true);
    }
  };

  const copyHexWithFeedback = (hex: string) => {
    navigator.clipboard.writeText(hex);
    showToast({
      type: 'success',
      title: `Kode ${hex} Tersalin!`,
      message: 'Warna hex siap ditempel ke brief atau desain Anda.',
    });
  };

  const resolveUploadableReferenceUrl = async (): Promise<string> => {
    if (sourceMode === 'upload' && uploadedRef?.dataUrl) {
      return compressDataUrlForMaxDim(uploadedRef.dataUrl, 1280, 0.9);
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
        title: 'Foto Karakter Terpasang',
        message: 'Klik Generate untuk langsung membuat 1 Sheet Utuh Lengkap.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Memuat Foto',
        message: err?.message || 'Gunakan gambar PNG, JPG, atau WEBP.',
      });
    }
  };

  const handleGenerateTurnaround = async () => {
    if (!hasSufficientCredits(generateCost)) {
      showToast({
        type: 'warning',
        title: 'Kredit Tidak Mencukupi',
        message: `Dibutuhkan ${generateCost} Kredit untuk merender 1 Sheet Utuh Lengkap.`,
      });
      navigate('/pricing');
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData?.session?.access_token;
    if (!accessToken) {
      showToast({
        type: 'warning',
        title: 'Sesi Login Diperlukan',
        message: 'Silakan masuk ke akun Anda terlebih dahulu.',
      });
      navigate('/login');
      return;
    }

    setIsGenerating(true);
    try {
      const refUrl = await resolveUploadableReferenceUrl();
      const fallbackDesc =
        characterNotes.trim() ||
        (sourceMode === 'gallery' && selectedGalleryModel
          ? `${selectedGalleryModel.label} (${selectedGalleryModel.gender}): ${selectedGalleryModel.appearanceAnchor}`
          : '');

      if (!refUrl && !fallbackDesc) {
        showToast({
          type: 'warning',
          title: 'Referensi Karakter Belum Ada',
          message: 'Unggah foto karakter atau pilih Galeri Model AI terlebih dahulu.',
        });
        return;
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          action: 'character_turnaround_generate',
          payload: {
            mode: 'track1_sheet',
            purposeId: 'complete_all_in_one',
            referenceImages: refUrl ? [refUrl] : [],
            fallbackDescription: fallbackDesc,
            quality,
          },
        }),
      });

      const json = await res.json();
      if (!res.ok || !json?.success || !json?.imageDataUrl) {
        throw new Error(json?.message || json?.error || 'Gagal membuat Character Turnaround Sheet.');
      }

      setRawResultUrl(json.imageDataUrl);
      setLabeledResultUrl('');
      setShowLabeledVersion(false);
      setPaletteResult(null);
      setResultSize(json.size || '1536x1024');

      syncCreditsBalance(
        json.newBalance,
        `character_turnaround_${quality}`,
        json.creditsCost ?? generateCost
      );
      showToast({
        type: 'success',
        title: '1 Sheet Utuh Lengkap Berhasil Dibuat!',
        message: 'Gunakan ke Storyboard atau unduh langsung dalam kualitas penuh.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Render Turnaround Gagal',
        message: err?.message || 'Coba ulangi atau tambahkan catatan singkat di sebelah kiri.',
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
      const stamped = await labelTurnaroundSheet(
        rawResultUrl,
        ['FRONT', '3/4 LEFT', 'LEFT', 'BACK', 'RIGHT'],
        { title: 'CHARACTER TURNAROUND SHEET · ALL-IN-ONE' }
      );
      setLabeledResultUrl(stamped);
      setShowLabeledVersion(true);
      showToast({
        type: 'success',
        title: 'Label Rapi Terpasang (0 Kredit)',
        message: 'Label sudut ditambahkan rapi di bagian bawah tanpa teks typo.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Memasang Label',
        message: err?.message || 'Canvas gagal memproses gambar.',
      });
    }
  };

  const handleExtractPalette = async () => {
    const targetImg = rawResultUrl || uploadedRef?.dataUrl || '';
    if (!targetImg) return;
    try {
      const res = await extractDominantColorPalette(targetImg, 7);
      setPaletteResult(res);
      showToast({
        type: 'success',
        title: `${res.swatches.length} Warna Dominan Diekstrak (0 Kredit)`,
        message: 'Klik salah satu kode hex untuk menyalin warna karakter.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Mengekstrak Palet',
        message: err?.message || 'Canvas tidak dapat membaca gambar.',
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
            <Badge variant="emerald">1 Sheet Utuh Lengkap</Badge>
          </h2>
          <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
            Unggah 1 foto karakter (atau pilih Galeri Model) dan dapatkan 1 lembar produksi lengkap dalam 1 klik — siap untuk Video AI (Veo/Flow/Kling), 3D, Animasi, dan Storyboard.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Badge variant="amber">{generateCost} Kredit / Sheet</Badge>
          <Button
            variant="secondary"
            size="sm"
            icon={showPromptPreview ? <Eye className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            onClick={() => setShowPromptPreview((value) => !value)}
          >
            {showPromptPreview ? 'Sembunyikan Prompt' : 'Lihat Prompt'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            onClick={() => void handleCopyExternalPrompt()}
          >
            {copiedPrompt ? 'Prompt Tersalin' : 'Copy Prompt · 1 Kr pertama kali'}
          </Button>
        </div>
      </div>

      {showPromptPreview && (
        <div className="rounded-xl border border-paper-line bg-paper p-4 space-y-2">
          <div className="text-xs font-semibold text-cinema-accent">
            Prompt Bahasa Inggris siap ditempel ke model AI lain
          </div>
          <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap text-xs font-mono leading-relaxed text-ink-secondary">
            {characterExternalPrompt}
          </pre>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (5 cols): Reference Photo + Optional Note */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                1. Pilih Foto Karakter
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
                      AI otomatis menjaga kemiripan wajah, rambut, dan kostum di seluruh sudut.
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
                    Klik untuk Unggah Foto Karakter
                  </span>
                  <span className="text-[11px] text-ink-muted">
                    PNG, JPG, WEBP · Foto tampak depan memberikan hasil terbaik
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
              <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto p-1">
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

            <Textarea
              label="2. Catatan Tambahan / Kustomisasi (Opsional)"
              placeholder="Kosongkan agar otomatis mengikuti foto referensi. Atau tulis: bagian belakang jaket polos, ubah ke gaya animasi 2D/3D, atau ganti outfit..."
              rows={3}
              value={characterNotes}
              onChange={(e) => setCharacterNotes(e.target.value)}
            />
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols): Unified 1-Sheet Generator & Result */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-4">
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                <span>Otomatis Dirangkai dalam 1 Sheet Utuh Lengkap (16:9)</span>
              </div>
              <p className="text-[11px] leading-relaxed text-emerald-900">
                Dalam 1 klik, AI menghasilkan 1 lembar lengkap berisi <strong>5 sudut badan penuh</strong> (Depan 0°, 3/4 Kiri, Profil Kiri 90°, Belakang 180°, Profil Kanan 90° sejajar di satu garis lantai) + <strong>4 ekspresi wajah</strong> + <strong>detail tangan 5 jari</strong> pada latar studio abu-abu bersih <code>#D9D9D9</code> tanpa teks typo.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1">
                <Select
                  label="Kualitas Render"
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as 'medium' | 'high')}
                  options={[
                    { value: 'medium', label: `Standar HD (${TURNAROUND_CREDIT_COSTS.medium} Kredit)` },
                    { value: 'high', label: `Ultra Detail High (${TURNAROUND_CREDIT_COSTS.high} Kredit)` },
                  ]}
                />
              </div>
              <Button
                variant="ink"
                size="md"
                loading={isGenerating}
                icon={<Sparkles className="w-4 h-4 text-paper" />}
                onClick={() => void handleGenerateTurnaround()}
              >
                Generate 1 Sheet Utuh ({generateCost} Kredit)
              </Button>
            </div>
          </div>

          {rawResultUrl && (
            <div className="p-4 sm:p-5 rounded-xl bg-paper border border-emerald-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-700" />
                    <span>Hasil 1 Sheet Utuh Lengkap ({resultSize})</span>
                  </h4>
                  <p className="text-[11px] text-ink-secondary">
                    Pasang label rapi &amp; ekstrak palet warna diproses di browser (<strong>0 Kredit</strong>).
                  </p>
                </div>
                <Button
                  variant="ink"
                  size="sm"
                  icon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => {
                    completeToolToStudio({
                      dataUrl: activeDisplayedImage,
                      fileName: `character_turnaround_sheet_${Date.now()}.png`,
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
                  alt="Character Turnaround Complete Sheet"
                  className="w-full max-h-96 object-contain mx-auto"
                />
                <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-ink/80 text-paper text-[11px] font-medium flex items-center gap-1">
                  <ZoomIn className="w-3.5 h-3.5" /> Perbesar
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="ink"
                  size="sm"
                  icon={<Download className="w-3.5 h-3.5 text-paper" />}
                  onClick={() =>
                    downloadDataUrlFile(
                      activeDisplayedImage,
                      `character_turnaround_complete_${Date.now()}.png`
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

              {paletteResult && paletteResult.swatches.length > 0 && (
                <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">
                      Palet Warna Dominan Karakter
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        downloadDataUrlFile(
                          paletteResult.cardDataUrl,
                          `character_palette_${Date.now()}.png`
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
                        onClick={() => copyHexWithFeedback(sw.hex)}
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
            </div>
          )}
        </div>
      </div>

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
