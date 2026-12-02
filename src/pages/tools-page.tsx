import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Shirt,
  Camera,
  UserCheck,
  Layers,
  Zap,
  Eye,
} from 'lucide-react';
import { BentoTile, Button, Badge, Textarea } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useSubscriptionStore, calculateActionCredits } from '@/stores/subscription-store';
import { useAdminStore } from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { supabase } from '@/lib/supabase';
import { compressImageToDataUrl } from '@/lib/image-compress';
import { AI_MODEL_GALLERY } from '@/lib/flowstoryboard/product-ad-models.mjs';
import {
  FASHION_3QV_CREDIT_COSTS,
  buildFashion3QuarterViewPrompt,
} from '@/lib/flowstoryboard/fashion-studio.mjs';

type ToolTabId = 'fashion_3qv' | 'packshot_soon' | 'character_soon';

export const ToolsPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { t } = useLanguageStore();
  const {
    subscription,
    hasSufficientCredits,
    syncCreditsBalance,
  } = useSubscriptionStore();
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 39900);
  const formattedMonthlyPrice = `Rp ${proPriceMonthly.toLocaleString('id-ID')}`;
  const isPro = subscription.tier === 'pro';

  const [activeTool, setActiveTool] = useState<ToolTabId>('fashion_3qv');
  const [faceMode, setFaceMode] = useState<'custom' | 'gallery'>('custom');
  const [galleryModelId, setGalleryModelId] = useState<string>(AI_MODEL_GALLERY[0]?.id || 'f_01');
  const [faceImage, setFaceImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [outfitImage, setOutfitImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [quality, setQuality] = useState<'medium' | 'high'>('medium');
  const [outfitNotes, setOutfitNotes] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [resultImageUrl, setResultImageUrl] = useState<string>('');
  const [resultPrompt, setResultPrompt] = useState<string>('');
  const [showPromptPreview, setShowPromptPreview] = useState<boolean>(false);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  const creditCalc = calculateActionCredits(
    quality === 'high' ? 'fashion_3qv_high' : 'fashion_3qv_medium',
    0
  );
  const creditCost = creditCalc.totalCost || FASHION_3QV_CREDIT_COSTS[quality];

  const livePromptText = buildFashion3QuarterViewPrompt({
    faceMode,
    galleryModelId,
    outfitNotes,
    hasFaceImage: faceMode === 'custom' ? Boolean(faceImage) : false,
  });

  // Creator Pro Exclusive Lock Screen
  if (!isPro) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center animate-fade-in p-4">
        <div className="max-w-md w-full text-center space-y-6 p-5 sm:p-8 rounded-3xl bg-[#0e0e13] border border-amber-500/20 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/5">
            <Lock className="w-8 h-8 text-amber-400" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-mono font-medium">
              <span>{t('KHUSUS CREATOR PRO', 'CREATOR PRO EXCLUSIVE')}</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              AI Creative Tools Studio
            </h2>
            <p className="text-sm font-semibold text-amber-400">
              {t(`Fitur ini eksklusif Creator Pro — ${formattedMonthlyPrice}/bln`, `Exclusive to Creator Pro — ${formattedMonthlyPrice}/mo`)}
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed pt-1">
              {t(
                'Gabungkan foto wajah model & foto outfit fashion menjadi 1 lembar studio landscape 3 sudut pandang (Kiri, Depan, Kanan) berlatar putih bersih #FFFFFF siap pakai untuk katalog dan iklan video AI.',
                'Combine a model face photo and fashion outfit photo into a clean 3-angle landscape studio sheet (Left, Front, Right) on pure solid white #FFFFFF background.'
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-black/40 border border-white/5 text-left space-y-2.5">
            {[
              'Fashion Studio — Outfit 3 Quarter View (Face + Dress Fusion)',
              'Pilihan 8 AI Model Gallery atau Upload Wajah Sendiri',
              'Resolusi Landscape 1536×1024 Siap Unduh (PNG)',
              'Salin Prompt Lengkap Gratis (0 Kredit)',
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs text-zinc-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <Button
            variant="primary"
            size="lg"
            icon={<ArrowRight className="w-4 h-4 text-black" />}
            onClick={() => navigate('/pricing')}
            className="w-full font-bold"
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
        title: 'Foto Outfit Wajib Diunggah',
        message: 'Silakan unggah foto baju / dress / outfit fashion (Image 2) terlebih dahulu.',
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
        message: `Dibutuhkan ${creditCost} Kredit untuk generate gambar kualitas ${quality === 'high' ? 'HD/High' : 'Medium'}.`,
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

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: 'fashion_outfit_3qv',
          payload: {
            faceImage: faceMode === 'custom' ? faceImage?.dataUrl : '',
            outfitImage: outfitImage.dataUrl,
            faceMode,
            galleryModelId: faceMode === 'gallery' ? galleryModelId : '',
            outfitNotes: outfitNotes.trim(),
            quality,
          },
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.imageDataUrl) {
        throw new Error(data.message || data.error || 'Gagal menggabungkan gambar fashion.');
      }

      setResultImageUrl(data.imageDataUrl);
      setResultPrompt(data.promptUsed || livePromptText);
      if (typeof data.newBalance === 'number') {
        syncCreditsBalance(data.newBalance, `fashion_outfit_3qv_${quality}`, data.creditsCost ?? creditCost);
      }

      showToast({
        type: 'success',
        title: 'Gambar Outfit 3-Quarter View Berhasil Dibuat!',
        message: `Hasil landscape 1536×1024 siap diunduh (-${data.creditsCost ?? creditCost} Kredit).`,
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#14141c] via-[#101015] to-[#14141c] border border-white/10 shadow-2xl">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>AI Creative Tools Hub — Creator Pro</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Kumpulan Studio Tools Spesialis Visual
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Gabungkan foto wajah model &amp; produk fashion menjadi gambar referensi studio presisi untuk katalog maupun bahan produksi video AI.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs font-mono text-amber-300 shrink-0">
          <Zap className="w-4 h-4 fill-amber-400 text-amber-400" />
          <span>Saldo: <strong>{subscription.creditsBalance ?? 350} Kredit</strong></span>
        </div>
      </div>

      {/* Tool Selector Grid (Modular Tools Hub) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setActiveTool('fashion_3qv')}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            activeTool === 'fashion_3qv'
              ? 'bg-amber-500/10 border-amber-500/50 shadow-lg shadow-amber-500/10'
              : 'bg-[#111115] border-white/10 hover:border-white/20'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300">
              <Shirt className="w-4 h-4" />
            </div>
            <Badge variant="emerald">Aktif</Badge>
          </div>
          <h3 className="text-sm font-bold text-white">Fashion Outfit 3-Quarter View</h3>
          <p className="text-xs text-zinc-400 mt-1">
            Gabungkan foto wajah (Image 1) + outfit/dress (Image 2) jadi 1 gambar landscape 3 sudut pandang (#FFFFFF).
          </p>
        </button>

        <div className="p-4 rounded-2xl border border-white/5 bg-[#0e0e13]/70 opacity-70">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400">
              <Camera className="w-4 h-4" />
            </div>
            <Badge variant="zinc">Segera Hadir</Badge>
          </div>
          <h3 className="text-sm font-semibold text-zinc-300">Product Packshot Studio</h3>
          <p className="text-xs text-zinc-500 mt-1">
            Ganti latar foto produk kemasan dengan pencahayaan studio komersial otomatis.
          </p>
        </div>

        <div className="p-4 rounded-2xl border border-white/5 bg-[#0e0e13]/70 opacity-70">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400">
              <Layers className="w-4 h-4" />
            </div>
            <Badge variant="zinc">Segera Hadir</Badge>
          </div>
          <h3 className="text-sm font-semibold text-zinc-300">Character Turnaround Sheet</h3>
          <p className="text-xs text-zinc-500 mt-1">
            Buat lembar konsistensi karakter multi-ekspresi untuk cerita drama &amp; animasi.
          </p>
        </div>
      </div>

      {/* Active Tool Workspace: Fashion Outfit 3-Quarter View */}
      <BentoTile className="p-5 sm:p-6 bg-[#111115] border-white/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Shirt className="w-5 h-5 text-amber-400" />
              <span>Fashion Studio — Outfit 3 Quarter View</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Output: 1 gambar landscape (Left Profile • Front-Facing • Right Profile), waist-up, background putih solid #FFFFFF.
            </p>
          </div>
          <Badge variant="amber">Landscape 1536×1024</Badge>
        </div>

        {/* Two Upload Slots */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Slot 1: Image 1 — Face Reference */}
          <div className="p-4 rounded-2xl bg-[#16161f] border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4" />
                <span>Image 1 — Referensi Wajah Model (FACE)</span>
              </span>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/40 border border-white/10">
                <button
                  type="button"
                  onClick={() => setFaceMode('custom')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    faceMode === 'custom' ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Upload Foto
                </button>
                <button
                  type="button"
                  onClick={() => setFaceMode('gallery')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    faceMode === 'gallery' ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  8 AI Gallery
                </button>
              </div>
            </div>

            {faceMode === 'custom' ? (
              faceImage ? (
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/30 border border-white/10">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={faceImage.dataUrl}
                      alt="Preview wajah model"
                      className="w-16 h-16 rounded-lg object-cover border border-white/10 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-100 truncate">{faceImage.name}</p>
                      <p className="text-[11px] text-sky-400">Image 1 (FACE Lock Siap)</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFaceImage(null)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300"
                    aria-label="Hapus foto wajah"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-white/15 hover:border-sky-400/60 bg-black/20 text-center cursor-pointer transition-colors">
                  <Upload className="w-6 h-6 text-sky-400" />
                  <span className="text-xs font-medium text-zinc-200">Klik untuk pilih Foto Wajah Model</span>
                  <span className="text-[11px] text-zinc-500">Close-up wajah jelas (PNG, JPG, WEBP)</span>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                {AI_MODEL_GALLERY.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setGalleryModelId(m.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      galleryModelId === m.id
                        ? 'bg-sky-500/15 border-sky-400/60 text-white'
                        : 'bg-black/25 border-white/10 text-zinc-400 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{m.label}</div>
                    <div className="text-[10px] text-zinc-400 truncate mt-0.5">{m.ethnicity} • {m.ageRange} th</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Slot 2: Image 2 — Outfit / Dress Reference */}
          <div className="p-4 rounded-2xl bg-[#16161f] border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <Shirt className="w-4 h-4" />
                <span>Image 2 — Referensi Outfit / Dress (Wajib)</span>
              </span>
              <Badge variant="emerald">Baju / Produk Fashion</Badge>
            </div>

            {outfitImage ? (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/30 border border-white/10">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={outfitImage.dataUrl}
                    alt="Preview outfit fashion"
                    className="w-16 h-16 rounded-lg object-cover border border-white/10 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-100 truncate">{outfitImage.name}</p>
                    <p className="text-[11px] text-emerald-400">Image 2 (Outfit Lock Siap)</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOutfitImage(null)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300"
                  aria-label="Hapus foto outfit"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-white/15 hover:border-emerald-400/60 bg-black/20 text-center cursor-pointer transition-colors">
                <Upload className="w-6 h-6 text-emerald-400" />
                <span className="text-xs font-medium text-zinc-200">Klik untuk pilih Foto Outfit / Baju / Dress</span>
                <span className="text-[11px] text-zinc-500">Foto produk pakaian jelas dari depan (PNG, JPG, WEBP)</span>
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

        {/* Quality Selection + Optional Styling Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-zinc-200 block">
              Kualitas Hasil Gambar Landscape (1536×1024)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setQuality('medium')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  quality === 'medium'
                    ? 'bg-amber-500/15 border-amber-500/60 text-white'
                    : 'bg-[#16161f] border-white/10 text-zinc-400 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">Standard (Medium)</span>
                  <Badge variant="amber">12 Kredit</Badge>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">Cepat &amp; hemat kredit untuk preview katalog</p>
              </button>

              <button
                type="button"
                onClick={() => setQuality('high')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  quality === 'high'
                    ? 'bg-amber-500/15 border-amber-500/60 text-white'
                    : 'bg-[#16161f] border-white/10 text-zinc-400 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">HD (High Detail)</span>
                  <Badge variant="amber">32 Kredit</Badge>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">Tekstur kain, jahitan &amp; kulit paling tajam</p>
              </button>
            </div>
          </div>

          <div>
            <Textarea
              label="Catatan Styling Fashion (Opsional)"
              rows={2}
              placeholder="Contoh: Pastikan hijab pashmina senada warna krem, detail kancing mutiara tetap terlihat, bahan satin jatuh natural..."
              value={outfitNotes}
              onChange={(e) => setOutfitNotes(e.target.value)}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-white/5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              icon={copiedPrompt ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              onClick={handleCopyPrompt}
            >
              {copiedPrompt ? 'Prompt Tersalin (Gratis)' : 'Salin Prompt Lengkap (Gratis / 0 Kredit)'}
            </Button>

            <button
              type="button"
              onClick={() => setShowPromptPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-zinc-400 hover:text-zinc-200 hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showPromptPreview ? 'Sembunyikan Prompt' : 'Lihat Prompt'}</span>
            </button>
          </div>

          <Button
            variant="primary"
            size="lg"
            loading={isGenerating}
            disabled={isGenerating}
            icon={<Wand2 className="w-4 h-4 text-black" />}
            onClick={handleGenerateImage}
            className="font-bold shadow-lg shadow-amber-500/20"
          >
            {isGenerating
              ? 'Menggabungkan Foto Studio...'
              : `Generate Gambar Langsung (${creditCost} Kredit)`}
          </Button>
        </div>

        {/* Optional Prompt Preview Drawer */}
        {showPromptPreview && (
          <div className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-300">System Prompt: OUTFIT 3 QUARTER VIEW</span>
              <span className="text-[11px] text-emerald-400">0 Kredit untuk salin prompt</span>
            </div>
            <pre className="text-[11px] text-zinc-300 font-mono whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
              {resultPrompt || livePromptText}
            </pre>
          </div>
        )}

        {/* Result Viewer */}
        {resultImageUrl && (
          <div className="p-5 rounded-2xl bg-[#0c0c10] border border-emerald-500/30 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>Hasil Studio — OUTFIT 3 QUARTER VIEW (Landscape 1536×1024)</span>
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Tiga sudut pandang (Kiri, Depan, Kanan) pada latar putih solid #FFFFFF.
                </p>
              </div>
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

            <div className="rounded-xl overflow-hidden border border-white/10 bg-white">
              <img
                src={resultImageUrl}
                alt="Hasil penggabungan Fashion Outfit 3 Quarter View"
                className="w-full h-auto object-contain max-h-[540px] mx-auto"
              />
            </div>
          </div>
        )}
      </BentoTile>
    </div>
  );
};
