import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  ImagePlus,
  Search,
  Sparkles,
  WandSparkles,
  X,
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { useSubscriptionStore, calculateActionCredits } from '@/stores/subscription-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import { supabase } from '@/lib/supabase';
import { compressImageToDataUrl } from '@/lib/image-compress';
import { useLanguageStore } from '@/stores/language-store';
import {
  NANO_BANANA_CATEGORIES,
  NANO_BANANA_CATALOG_STATS,
  NANO_BANANA_TOOLS,
} from '@/data/nano-banana-tools.mjs';
import {
  AI_IMAGE_SLOT_TRANSLATIONS,
  getAiImageCategoryMeta,
  getAiImageToolDisplay,
  getAiImageToolPreview,
} from '@/data/ai-image-tools-meta';

type InputMode = 'all' | 'image_required' | 'text_only';
type Quality = 'medium' | 'high';
type AspectRatio = '1:1' | '16:9' | '4:5' | '9:16';
type ToolDefinition = {
  id: string;
  title: string;
  description: string;
  category: string;
  inputMode: 'image_required' | 'text_only';
  inputSlots: Array<{ id: string; label: string; hint: string; required: boolean }>;
  promptTemplate: string;
  source: {
    author: string;
    url: string;
    license: string;
    sourceDate: string | null;
    historicalLikes: number | null;
  };
};
type UploadedReference = { name: string; dataUrl: string };

const tools = NANO_BANANA_TOOLS as ToolDefinition[];

const creditCostFor = (quality: Quality) =>
  calculateActionCredits(quality === 'high' ? 'nano_banana_high' : 'nano_banana_medium', 0).totalCost;

export const NanoBananaPromptStudio: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const { language: lang, t } = useLanguageStore();
  const { hasSufficientCredits, syncCreditsBalance } = useSubscriptionStore();
  const { returnContext, completeToolToStudio } = useStudioBridgeStore();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [inputMode, setInputMode] = useState<InputMode>('all');
  const [selectedToolId, setSelectedToolId] = useState<string | null>(() => {
    const params = new URLSearchParams(location.search);
    const wanted = params.get('tool');
    if (wanted && tools.some((item) => item.id === wanted)) {
      return wanted;
    }
    return null;
  });
  const [userBrief, setUserBrief] = useState(() => returnContext?.brief || '');
  const [uploaded, setUploaded] = useState<Record<string, UploadedReference>>({});
  const [quality, setQuality] = useState<Quality>('medium');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultImage, setResultImage] = useState('');
  const [resultPrompt, setResultPrompt] = useState('');
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const wanted = params.get('tool');
    if (wanted && tools.some((item) => item.id === wanted)) {
      setSelectedToolId(wanted);
    }
  }, [location.search]);

  useEffect(() => {
    if (returnContext?.brief && !userBrief) {
      setUserBrief(returnContext.brief);
    }
  }, [returnContext, userBrief]);

  const selectedTool = tools.find((tool) => tool.id === selectedToolId) || null;
  const creditCost = creditCostFor(quality);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of NANO_BANANA_CATEGORIES as string[]) {
      counts[cat] = tools.filter((item) => item.category === cat).length;
    }
    return counts;
  }, []);

  const filteredTools = useMemo(() => {
    const search = query.trim().toLowerCase();
    return tools.filter((tool) => {
      const matchesCategory = category === 'All' || tool.category === category;
      const matchesMode = inputMode === 'all' || tool.inputMode === inputMode;
      if (!matchesCategory || !matchesMode) return false;
      if (!search) return true;

      const displayId = getAiImageToolDisplay(tool, 'id');
      const displayEn = getAiImageToolDisplay(tool, 'en');
      const catMeta = getAiImageCategoryMeta(tool.category);
      const haystack = [
        tool.id,
        tool.title,
        tool.description,
        tool.category,
        displayId.title,
        displayId.description,
        displayId.functionBadge,
        displayEn.title,
        displayEn.description,
        displayEn.functionBadge,
        catMeta.labelId,
        catMeta.labelEn,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(search);
    });
  }, [query, category, inputMode]);

  const selectTool = (tool: ToolDefinition) => {
    setSelectedToolId(tool.id);
    setUserBrief('');
    setUploaded({});
    setResultImage('');
    setResultPrompt('');
    setShowPrompt(false);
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
    if (!hasSufficientCredits(creditCost)) {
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

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session.access_token,
        },
        body: JSON.stringify({
          action: 'nano_banana_generate',
          payload: {
            toolId: selectedTool.id,
            userBrief: userBrief.trim(),
            referenceImages,
            quality,
            aspectRatio,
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
      if (typeof data.newBalance === 'number') {
        syncCreditsBalance(data.newBalance, 'nano_banana_' + quality, data.creditsCost ?? creditCost);
      }
      const usedCredits = data.creditsCost ?? creditCost;
      showToast({
        type: 'success',
        title: t('Gambar AI Berhasil Dibuat!', 'Image generated!'),
        message: t(
          `${selectedDisplay.title} siap diunduh (-${usedCredits} Kredit).`,
          `Your ${selectedDisplay.title} image is ready (-${usedCredits} credits).`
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

  const handleCopyPrompt = async () => {
    if (!resultPrompt) return;
    try {
      await navigator.clipboard.writeText(resultPrompt);
      showToast({
        type: 'success',
        title: t('Prompt Tersalin', 'Prompt copied'),
        message: t(
          'System prompt Bahasa Inggris presisi berhasil disalin.',
          'The precision English prompt has been copied.'
        ),
      });
    } catch {
      showToast({
        type: 'error',
        title: t('Gagal Menyalin', 'Copy failed'),
        message: t(
          'Salin manual dari kotak preview prompt di bawah.',
          'Select and copy the prompt from the preview below.'
        ),
      });
      setShowPrompt(true);
    }
  };

  return (
    <section className="space-y-5">
      {!selectedTool ? (
        <>
          {/* Hero Header */}
          <div className="rounded-2xl border border-amber-500/20 bg-linear-to-br from-[#1b1711] via-card to-card p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-semibold tracking-wide uppercase">
                  <WandSparkles className="w-4 h-4" /> FIXPROM · AI IMAGE TOOLS
                </div>
                <h2 className="mt-2 text-xl sm:text-2xl font-bold text-white">AI Image Tools</h2>
                <p className="mt-2 text-sm text-zinc-400">
                  {t(
                    '80 tools spesialis gambar AI berdasarkan kategori & fungsi — fotografi potret, karakter 3D, iklan produk, kuliner, poster, hingga UI & grafis.',
                    '80 specialized AI image tools organized by category & function — portrait photography, 3D characters, product ads, culinary visuals, posters, and UI/graphics.'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center">
                  <strong className="block text-xl text-white">{NANO_BANANA_CATALOG_STATS.total}</strong>
                  <span className="text-[10px] text-zinc-500">{t('TOTAL TOOLS', 'TOOLS')}</span>
                </span>
                <span className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center">
                  <strong className="block text-xl text-sky-300">{NANO_BANANA_CATALOG_STATS.imageRequired}</strong>
                  <span className="text-[10px] text-zinc-500">{t('REFERENSI FOTO', 'IMAGE INPUT')}</span>
                </span>
                <span className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center">
                  <strong className="block text-xl text-emerald-300">{NANO_BANANA_CATALOG_STATS.textOnly}</strong>
                  <span className="text-[10px] text-zinc-500">{t('TEKS KE GAMBAR', 'TEXT INPUT')}</span>
                </span>
              </div>
            </div>
          </div>

          {/* 6 Category Visual Preview Cards */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                {t('Pilih Kategori & Lihat Preview Gaya Visual', 'Browse Categories & Visual Style Previews')}
              </h3>
              {category !== 'All' && (
                <button
                  type="button"
                  onClick={() => setCategory('All')}
                  className="text-xs font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  {t('Tampilkan Semua (80 Tools)', 'Show All (80 Tools)')}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {(NANO_BANANA_CATEGORIES as string[]).map((catKey) => {
                const meta = getAiImageCategoryMeta(catKey);
                const isSelected = category === catKey;
                const count = categoryCounts[catKey] || 0;
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setCategory(isSelected ? 'All' : catKey)}
                    className={`group relative overflow-hidden rounded-2xl border text-left transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'border-amber-400/70 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                        : 'border-white/10 bg-card hover:border-amber-500/40 hover:bg-[#15151c]'
                    }`}
                  >
                    <div className="relative h-36 w-full overflow-hidden bg-zinc-900">
                      <img
                        src={meta.previewImage}
                        alt={lang === 'id' ? meta.labelId : meta.labelEn}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-card via-black/35 to-transparent" />
                      <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-2.5 py-1 text-[10px] font-semibold text-amber-300 backdrop-blur-sm">
                        <span>{meta.symbol}</span>
                        <span>{lang === 'id' ? meta.badgeId : meta.badgeEn}</span>
                      </div>
                      <div className="absolute top-2.5 right-2.5 rounded-full border border-white/15 bg-black/75 px-2.5 py-1 text-[10px] font-mono text-zinc-200 backdrop-blur-sm">
                        {count} Tools
                      </div>
                    </div>

                    <div className="p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-white group-hover:text-amber-200">
                          {lang === 'id' ? meta.labelId : meta.labelEn}
                        </h4>
                        <span className="text-[11px] font-medium text-amber-300">
                          {isSelected ? t('Aktif ✓', 'Active ✓') : t('Filter →', 'Filter →')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                        {lang === 'id' ? meta.summaryId : meta.summaryEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Mode Filter */}
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t(
                  'Cari berdasarkan fungsi, kategori, atau nama dari 80 AI Image Tools...',
                  'Search by function, category, or name across 80 AI Image Tools...'
                )}
                className="w-full rounded-xl border border-white/10 bg-card py-3 pl-10 pr-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-amber-500/50"
              />
            </div>
            <select
              value={inputMode}
              onChange={(event) => setInputMode(event.target.value as InputMode)}
              className="rounded-xl border border-white/10 bg-card px-3 py-3 text-sm text-zinc-200 outline-none focus:border-amber-500/50 cursor-pointer"
            >
              <option value="all">{t('Semua Jenis Input (80)', 'All input types (80)')}</option>
              <option value="image_required">
                {t('Wajib Foto Referensi · 30 Tools', 'Image required · 30 Tools')}
              </option>
              <option value="text_only">
                {t('Teks ke Gambar · 50 Tools', 'Text only · 50 Tools')}
              </option>
            </select>
          </div>

          {/* Quick Category Pills */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategory('All')}
              className={
                'whitespace-nowrap rounded-full border px-3 py-2 text-xs transition-colors cursor-pointer ' +
                (category === 'All'
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                  : 'border-white/10 bg-card text-zinc-400 hover:border-white/20 hover:text-white')
              }
            >
              {t('Semua Kategori (80)', 'All Categories (80)')}
            </button>
            {(NANO_BANANA_CATEGORIES as string[]).map((item) => {
              const meta = getAiImageCategoryMeta(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={
                    'whitespace-nowrap rounded-full border px-3 py-2 text-xs transition-colors cursor-pointer ' +
                    (category === item
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                      : 'border-white/10 bg-card text-zinc-400 hover:border-white/20 hover:text-white')
                  }
                >
                  {meta.symbol} {lang === 'id' ? meta.labelId : meta.labelEn} ({categoryCounts[item] || 0})
                </button>
              );
            })}
          </div>

          {/* Tool Catalog Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTools.map((tool) => {
              const catMeta = getAiImageCategoryMeta(tool.category);
              const display = getAiImageToolDisplay(tool, lang);
              const preview = getAiImageToolPreview(tool.id, tool.category);
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => selectTool(tool)}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-card text-left transition-colors duration-150 hover:border-[#E59A23]/45 hover:bg-[#17171d] cursor-pointer"
                >
                  <div>
                    <div className="relative aspect-video w-full overflow-hidden border-b border-white/5 bg-zinc-900">
                      <img
                        src={preview.url}
                        alt={display.title}
                        loading="lazy"
                        onError={(e) => {
                          if (e.currentTarget.src !== window.location.origin + preview.fallbackUrl) {
                            e.currentTarget.src = preview.fallbackUrl;
                          }
                        }}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-card via-black/25 to-transparent" />
                      <span
                        className={
                          'absolute top-2.5 right-2.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium backdrop-blur-sm ' +
                          (tool.inputMode === 'image_required'
                            ? 'border-sky-400/40 bg-black/75 text-sky-300'
                            : 'border-emerald-400/40 bg-black/75 text-emerald-300')
                        }
                      >
                        {tool.inputMode === 'image_required'
                          ? t('Foto Referensi', 'Image Input')
                          : t('Teks Saja', 'Text Only')}
                      </span>
                      <div className="absolute bottom-2 left-3 right-3 flex items-center gap-1.5">
                        <span className="truncate rounded-md border border-white/10 bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-sm">
                          {display.functionBadge}
                        </span>
                      </div>
                    </div>

                    <div className="p-4">
                      <h3 className="text-sm font-bold text-white group-hover:text-amber-200">
                        {display.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                        {display.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-white/5 px-4 py-2.5">
                    <span className="text-[10px] text-zinc-500">
                      {lang === 'id' ? catMeta.labelId : catMeta.labelEn}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300">
                      {t('Gunakan Tool', 'Open tool')} <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {filteredTools.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-zinc-500">
              {t(
                'Tidak ada tool yang cocok dengan pencarian ini. Coba kata kunci atau kategori lain.',
                'No tools match this search. Try another keyword or category.'
              )}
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
                onClick={() => setSelectedToolId(null)}
                className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />{' '}
                {t('Kembali ke 80 AI Image Tools', 'Back to all 80 AI Image Tools')}
              </button>

              <div className="rounded-2xl border border-white/10 bg-card p-4 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/5 pb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <img
                      src={preview.url}
                      alt={display.title}
                      onError={(e) => {
                        if (e.currentTarget.src !== window.location.origin + preview.fallbackUrl) {
                          e.currentTarget.src = preview.fallbackUrl;
                        }
                      }}
                      className="aspect-video w-full sm:w-40 shrink-0 rounded-xl border border-amber-500/30 object-cover"
                    />
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                        {display.functionBadge}
                      </div>
                      <h2 className="mt-1 text-lg sm:text-xl font-bold text-white">
                        {display.title}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-400">{display.description}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span
                      className={
                        'w-fit rounded-full border px-2.5 py-1 text-[10px] font-semibold ' +
                        (selectedTool.inputMode === 'image_required'
                          ? 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300')
                      }
                    >
                      {selectedTool.inputMode === 'image_required'
                        ? t('Image-to-Image (Wajib Foto)', 'Image-to-Image')
                        : t('Text-to-Image (Dari Teks)', 'Text-to-Image')}
                    </span>
                  </div>
                </div>

                {selectedTool.inputSlots.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                          className="rounded-xl border border-white/10 bg-[#17171e] p-3 space-y-3"
                        >
                          <div>
                            <div className="text-xs font-semibold text-zinc-100">
                              {slotLabel} <span className="text-rose-300">*</span>
                            </div>
                            <p className="mt-1 text-[11px] text-zinc-500">{slotHint}</p>
                          </div>
                          {image ? (
                            <div className="flex items-center gap-3">
                              <img
                                src={image.dataUrl}
                                alt={slotLabel}
                                className="h-16 w-16 rounded-lg border border-white/10 object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-xs text-zinc-200">{image.name}</div>
                                <div className="text-[10px] text-emerald-300">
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
                                className="rounded-lg p-2 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
                                aria-label={t('Hapus gambar referensi', 'Remove reference image')}
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/15 bg-black/20 p-5 text-center transition-colors hover:border-sky-400/50">
                              <ImagePlus className="h-6 w-6 text-sky-300" />
                              <span className="mt-2 text-xs font-medium text-zinc-200">
                                {t('Unggah Gambar Referensi', 'Upload reference image')}
                              </span>
                              <span className="mt-1 text-[10px] text-zinc-500">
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

                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                    <label className="text-xs font-semibold text-zinc-200">
                      {selectedTool.inputMode === 'text_only'
                        ? t(
                            'Deskripsikan visual yang ingin dibuat *',
                            'Describe what you want to create *'
                          )
                        : t('Instruksi kustomisasi tambahan (opsional)', 'Additional instructions (optional)')}
                    </label>
                    <span className="text-[10px] text-zinc-500">
                      {t(
                        'Dapat ditulis dalam Bahasa Indonesia maupun Inggris.',
                        'Write in Indonesian or English.'
                      )}
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    maxLength={4000}
                    value={userBrief}
                    onChange={(event) => setUserBrief(event.target.value)}
                    placeholder={
                      selectedTool.inputMode === 'text_only'
                        ? t(
                            'Jelaskan subjek utama, nama brand/objek, warna dominan, mood pencahayaan, atau teks spesifik yang ingin ditampilkan...',
                            'Describe the subject, brand or object, key visual details, mood, colors, and any exact text...'
                          )
                        : t(
                            'Tambahkan detail seperti nama brand, palet warna, suasana latar, komposisi, atau teks headline bila diperlukan...',
                            'Add details such as brand name, colors, background, composition, copy, or styling preferences...'
                          )
                    }
                    className="w-full resize-y rounded-xl border border-white/10 bg-[#17171e] p-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-amber-500/50"
                  />
                  <div className="text-right text-[10px] text-zinc-600">{userBrief.length}/4000</div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1.5">
                    <span className="block text-xs font-semibold text-zinc-300">
                      {t('Rasio Output', 'Output ratio')}
                    </span>
                    <select
                      value={aspectRatio}
                      onChange={(event) => setAspectRatio(event.target.value as AspectRatio)}
                      className="w-full rounded-xl border border-white/10 bg-[#17171e] px-3 py-2.5 text-sm text-white outline-none cursor-pointer"
                    >
                      <option value="1:1">1:1 Square (Feed)</option>
                      <option value="16:9">16:9 Landscape (Wide)</option>
                      <option value="4:5">4:5 Portrait (Catalog/IG)</option>
                      <option value="9:16">9:16 Vertical (Reels/TikTok)</option>
                    </select>
                  </label>
                  <label className="space-y-1.5">
                    <span className="block text-xs font-semibold text-zinc-300">
                      {t('Kualitas Render', 'Generation quality')}
                    </span>
                    <select
                      value={quality}
                      onChange={(event) => setQuality(event.target.value as Quality)}
                      className="w-full rounded-xl border border-white/10 bg-[#17171e] px-3 py-2.5 text-sm text-white outline-none cursor-pointer"
                    >
                      <option value="medium">
                        {t(
                          `Standard · ${creditCostFor('medium')} Kredit`,
                          `Standard · ${creditCostFor('medium')} credits`
                        )}
                      </option>
                      <option value="high">
                        {t(
                          `Ultra HD · ${creditCostFor('high')} Kredit`,
                          `Ultra HD · ${creditCostFor('high')} credits`
                        )}
                      </option>
                    </select>
                  </label>
                  <div className="flex flex-col justify-end rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                    <span className="text-[10px] uppercase tracking-wide text-zinc-500">
                      {t('Biaya per Gambar', 'Cost per image')}
                    </span>
                    <strong className="mt-1 text-lg text-amber-300">
                      {creditCost} {t('Kredit', 'credits')}
                    </strong>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/5 pt-4">
                  <div className="text-[11px] text-zinc-500">
                    {selectedTool.inputMode === 'image_required'
                      ? t(
                          'Foto referensi diproses secara privat hanya untuk sesi pembuatan gambar ini.',
                          'Reference images are processed privately for this generation only.'
                        )
                      : t(
                          'Siap merender visual sesuai rasio & kualitas pilihan Anda.',
                          'Ready to render in your selected ratio and quality.'
                        )}
                  </div>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => void handleGenerate()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-black transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                  >
                    {isGenerating ? (
                      <span className="animate-pulse">
                        {t('Sedang Merender Gambar AI...', 'Generating image...')}
                      </span>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />{' '}
                        {t(
                          `Generate Gambar · ${creditCost} Kredit`,
                          `Generate image · ${creditCost} credits`
                        )}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {resultImage && (
                <div className="rounded-2xl border border-emerald-500/25 bg-card p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                        <Check className="h-4 w-4" />{' '}
                        {t('Gambar AI berhasil dibuat', 'Image generated successfully')}
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {display.title} · {aspectRatio} · PNG
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const inferredSlot =
                            returnContext?.targetSlot ||
                            (selectedTool.category === 'Product & Brand' ? 'product' : 'model');
                          completeToolToStudio({
                            dataUrl: resultImage,
                            fileName: `${selectedTool.id}-${Date.now()}.png`,
                            categoryId:
                              returnContext?.categoryId ||
                              (selectedTool.category === 'Product & Brand'
                                ? 'product-story'
                                : selectedTool.category === 'Food & Drink'
                                  ? 'howto-cooking'
                                  : 'microdrama'),
                            targetSlot: inferredSlot,
                            toolTitle: display.title,
                            isFashion3qv: false,
                            promptUsed: resultPrompt,
                          });
                          navigate('/studio');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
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
                        onClick={() => void handleCopyPrompt()}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300 hover:bg-white/5 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" /> {t('Salin English Prompt', 'Copy English prompt')}
                      </button>
                      <button
                        type="button"
                        onClick={handleDownload}
                        className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-black hover:bg-emerald-300 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" /> {t('Unduh PNG', 'Download PNG')}
                      </button>
                    </div>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-black/30">
                    <img
                      src={resultImage}
                      alt={'Generated ' + display.title}
                      className="mx-auto max-h-180 w-full object-contain"
                    />
                  </div>
                  <div className="rounded-xl border border-white/5 bg-black/20">
                    <button
                      type="button"
                      onClick={() => setShowPrompt((value) => !value)}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-xs text-zinc-300 cursor-pointer"
                    >
                      <span>{t('System Prompt Bahasa Inggris yang Digunakan', 'Compiled English System Prompt')}</span>
                      <span>{showPrompt ? t('Sembunyikan', 'Hide') : t('Lihat', 'Show')}</span>
                    </button>
                    {showPrompt && (
                      <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap border-t border-white/5 p-3 text-[11px] leading-relaxed text-zinc-400">
                        {resultPrompt}
                      </pre>
                    )}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-white/5 bg-field p-3 text-[10px] leading-relaxed text-zinc-500">
                {t('Inspirasi template:', 'Template credit:')}{' '}
                <a
                  href={selectedTool.source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-300 hover:underline"
                >
                  {selectedTool.source.author}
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
