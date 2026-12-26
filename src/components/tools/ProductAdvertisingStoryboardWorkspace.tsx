import {fetchWithOpenRouter,useOpenRouterEnabled} from '@/lib/openrouter-selection';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileText,
  Film,
  ImagePlus,
  Mic,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useSubscriptionStore, calculateActionCredits } from '@/stores/subscription-store';
import { useRegisterActiveRenderTask } from '@/stores/navigation-guard-store';
import { supabase } from '@/lib/supabase';
import { compressImageToDataUrl } from '@/lib/image-compress';

type ProductImage = { name: string; dataUrl: string };
type StoryboardPanel = {
  panel_number: number;
  title: string;
  visual_direction: string;
  video_prompt: string;
  voiceover_line: string;
  sound_design: string;
};
type ProductAdResult = {
  storyboard_title: string;
  concept_summary: string;
  imageDataUrl: string;
  panelImages: string[];
  aspectRatio: string;
  styleLabel: string;
  panels: StoryboardPanel[];
  master_video_prompt: string;
  voiceover_script: string;
};

const STYLE_PRESETS = [
  { value: 'premium-commercial', label: 'Premium Commercial' },
  { value: 'minimalist-studio', label: 'Minimalist Studio' },
  { value: 'fresh-lifestyle', label: 'Fresh Lifestyle' },
  { value: 'luxury-dark', label: 'Luxury Dark' },
  { value: 'cinematic-dynamic', label: 'Cinematic Dynamic' },
] as const;

const ASPECT_RATIOS = [
  { value: '3:4', label: '3:4 · Portrait' },
  { value: '9:16', label: '9:16 · Reels / TikTok' },
  { value: '16:9', label: '16:9 · Landscape' },
] as const;

function cropImageToAspectRatio(dataUrl: string, aspectRatio: string): Promise<string> {
  if (!dataUrl.startsWith('data:image/')) return Promise.resolve(dataUrl);
  const [ratioWidth, ratioHeight] = aspectRatio.split(':').map(Number);
  const targetRatio = ratioWidth / ratioHeight;
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const width = Math.max(1, image.naturalWidth);
      const height = Math.max(1, image.naturalHeight);
      const outputWidth = height * targetRatio >= width ? Math.round(height * targetRatio) : width;
      const outputHeight = Math.round(outputWidth / targetRatio);
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const context = canvas.getContext('2d');
      if (!context) {
        resolve(dataUrl);
        return;
      }

      // Extend the canvas ratio without cropping any of the six storyboard cells.
      // A soft full-bleed blur fills any added margins; the original grid stays intact above it.
      const coverScale = Math.max(outputWidth / width, outputHeight / height);
      const coverWidth = width * coverScale;
      const coverHeight = height * coverScale;
      context.save();
      context.filter = 'blur(30px) saturate(0.85)';
      context.globalAlpha = 0.9;
      context.drawImage(
        image,
        (outputWidth - coverWidth) / 2 - 18,
        (outputHeight - coverHeight) / 2 - 18,
        coverWidth + 36,
        coverHeight + 36
      );
      context.restore();

      const fitScale = Math.min(outputWidth / width, outputHeight / height);
      const fitWidth = width * fitScale;
      const fitHeight = height * fitScale;
      context.drawImage(
        image,
        (outputWidth - fitWidth) / 2,
        (outputHeight - fitHeight) / 2,
        fitWidth,
        fitHeight
      );
      resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
}


function splitStoryboardPanels(dataUrl: string): Promise<string[]> {
  if (!dataUrl.startsWith('data:image/')) return Promise.resolve([]);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const width = Math.max(1, image.naturalWidth);
      const height = Math.max(1, image.naturalHeight);
      // The image prompt reserves an outer safe margin and uses a strict 2 × 3 grid.
      const outerX = width * 0.08;
      const outerY = height * 0.08;
      const gridWidth = width * 0.84;
      const gridHeight = height * 0.84;
      const gutterX = Math.max(2, width * 0.012);
      const gutterY = Math.max(2, height * 0.012);
      const cellWidth = gridWidth / 2;
      const cellHeight = gridHeight / 3;
      const panels: string[] = [];

      for (let index = 0; index < 6; index += 1) {
        const column = index % 2;
        const row = Math.floor(index / 2);
        const sourceX = outerX + column * cellWidth + gutterX / 2;
        const sourceY = outerY + row * cellHeight + gutterY / 2;
        const sourceWidth = Math.max(1, cellWidth - gutterX);
        const sourceHeight = Math.max(1, cellHeight - gutterY);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(sourceWidth);
        canvas.height = Math.round(sourceHeight);
        const context = canvas.getContext('2d');
        if (!context) {
          resolve([]);
          return;
        }
        context.drawImage(
          image,
          sourceX,
          sourceY,
          sourceWidth,
          sourceHeight,
          0,
          0,
          canvas.width,
          canvas.height
        );
        panels.push(canvas.toDataURL('image/png'));
      }
      resolve(panels);
    };
    image.onerror = () => resolve([]);
    image.src = dataUrl;
  });
}

async function prepareUpload(file: File): Promise<ProductImage> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('Gunakan file PNG, JPG, atau WEBP.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Ukuran file maksimal 10 MB.');
  }
  const dataUrl = await compressImageToDataUrl(file, 768, 0.78);
  if (!dataUrl.startsWith('data:image/') || dataUrl.length > 1_800_000) {
    throw new Error('Ukuran foto setelah kompresi masih terlalu besar. Pilih foto dengan resolusi lebih kecil.');
  }
  return { name: file.name, dataUrl };
}

export const ProductAdvertisingStoryboardWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const openRouterActive=useOpenRouterEnabled();
  const { hasSufficientCredits, syncCreditsBalance } = useSubscriptionStore();
  const [productA, setProductA] = useState<ProductImage | null>(null);
  const [productB, setProductB] = useState<ProductImage | null>(null);
  const [stylePreset, setStylePreset] = useState<string>('premium-commercial');
  const [aspectRatio, setAspectRatio] = useState<string>('3:4');
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<ProductAdResult | null>(null);

  const baseCreditCost = useMemo(
    () => calculateActionCredits('storyboard_render_medium', 0).totalCost,
    []
  );
  const creditCost=openRouterActive?0:baseCreditCost;

  useRegisterActiveRenderTask(
    'product-ad-storyboard-render',
    isGenerating,
    'Sedang menyusun iklan dan merender storyboard 6 panel...',
    'Building the ad concept and rendering the 6-panel storyboard...'
  );

  const handleUpload = async (slot: 'productA' | 'productB', file?: File) => {
    if (!file) return;
    try {
      const image = await prepareUpload(file);
      if (slot === 'productA') setProductA(image);
      else setProductB(image);
      setResult(null);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Foto produk belum bisa digunakan',
        message: error instanceof Error ? error.message : 'Gagal memproses foto produk.',
      });
    }
  };

  const handleGenerate = async () => {
    if (!productA) {
      showToast({
        type: 'warning',
        title: 'Foto produk wajib diunggah',
        message: 'Unggah minimal satu foto produk. Foto produk kedua bersifat opsional untuk kampanye dua produk.',
      });
      return;
    }
    if (!openRouterActive && !hasSufficientCredits(creditCost)) {
      showToast({
        type: 'warning',
        title: 'Saldo kredit tidak cukup',
        message: `Dibutuhkan ${creditCost} kredit untuk membuat satu storyboard iklan.`,
      });
      navigate('/pricing');
      return;
    }

    setIsGenerating(true);
    setResult(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error('Sesi login tidak ditemukan. Silakan login ulang.');
      }
      const response = await fetchWithOpenRouter('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: 'product_ad_storyboard_generate',
          payload: {
            productAImage: productA.dataUrl,
            productBImage: productB?.dataUrl || '',
            stylePreset,
            aspectRatio,
          },
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success || !data.imageDataUrl) {
        throw new Error(data.message || data.error || 'Gagal membuat storyboard iklan.');
      }

      const [croppedImage, panelImages] = await Promise.all([
        cropImageToAspectRatio(data.imageDataUrl, aspectRatio),
        splitStoryboardPanels(data.imageDataUrl),
      ]);
      setResult({
        storyboard_title: data.storyboardTitle || 'Product Advertising Storyboard',
        concept_summary: data.conceptSummary || '',
        imageDataUrl: croppedImage,
        panelImages,
        aspectRatio: data.aspectRatio || aspectRatio,
        styleLabel: data.styleLabel || STYLE_PRESETS.find((preset) => preset.value === stylePreset)?.label || 'Premium Commercial',
        panels: Array.isArray(data.panels) ? data.panels : [],
        master_video_prompt: data.masterVideoPrompt || '',
        voiceover_script: data.voiceoverScript || '',
      });
      if (typeof data.newBalance === 'number') {
        syncCreditsBalance(data.newBalance, 'storyboard_render_medium', data.creditsCost ?? creditCost);
      }
      showToast({
        type: 'success',
        title: 'Storyboard iklan berhasil dibuat',
        message: `6 panel ${aspectRatio} · ${STYLE_PRESETS.find((preset) => preset.value === stylePreset)?.label || 'Universal'} selesai. ${data.creditsCost ?? creditCost} kredit digunakan.`,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal membuat storyboard',
        message: error instanceof Error ? error.message : 'Terjadi kesalahan saat memproses storyboard.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const copyText = async (text: string, label: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast({ type: 'success', title: `${label} disalin`, message: 'Teks siap ditempel ke aplikasi pilihan Anda.' });
    } catch {
      showToast({ type: 'error', title: 'Tidak bisa menyalin', message: 'Izin clipboard browser tidak tersedia.' });
    }
  };

  const downloadStoryboard = () => {
    if (!result?.imageDataUrl) return;
    const link = document.createElement('a');
    link.href = result.imageDataUrl;
    link.download = `fixprom-product-ad-storyboard-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadPanel = (panelIndex: number) => {
    const panelImage = result?.panelImages[panelIndex];
    if (!panelImage) return;
    const link = document.createElement('a');
    link.href = panelImage;
    link.download = `fixprom-product-ad-panel-${panelIndex + 1}-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const videoPromptBundle = result
    ? [
        result.master_video_prompt,
        ...result.panels.map((panel) => `PANEL ${panel.panel_number} — ${panel.title}\n${panel.video_prompt}`),
      ].filter(Boolean).join('\n\n')
    : '';

  const uploadCard = (
    slot: 'productA' | 'productB',
    label: string,
    hint: string,
    image: ProductImage | null,
    setter: (value: ProductImage | null) => void
  ) => (
    <div className="rounded-xl border border-paper-line bg-paper p-3.5 space-y-3">
      <div>
        <div className="text-sm font-semibold text-ink">{label} {slot === 'productA' && <span className="text-red-600">*</span>}</div>
        <p className="mt-1 text-xs text-ink-secondary">{hint}</p>
      </div>
      {image ? (
        <div className="flex items-center gap-3 rounded-lg border border-paper-line bg-white p-2.5">
          <img src={image.dataUrl} alt={label} className="h-24 w-20 rounded-md border border-paper-line object-contain bg-paper" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-ink">{image.name}</div>
            <p className="mt-1 text-xs text-emerald-800">Foto referensi siap digunakan</p>
          </div>
          <button type="button" onClick={() => { setter(null); setResult(null); }} aria-label={`Hapus ${label}`} className="rounded-lg p-2 text-ink-muted hover:bg-red-50 hover:text-red-700">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#c7bfb0] bg-white p-5 text-center transition-colors hover:border-cinema-accent">
          <ImagePlus className="h-7 w-7 text-cinema-accent" />
          <span className="mt-2 text-sm font-semibold text-ink">Unggah foto produk</span>
          <span className="mt-1 text-xs text-ink-muted">PNG, JPG, WEBP · Maksimal 10 MB</span>
          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; void handleUpload(slot, file); }} />
        </label>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      <button type="button" onClick={() => navigate('/tools?allCategories=1')} className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Kembali ke AI Image Tools
      </button>

      <section className="rounded-xl border border-paper-line bg-white p-4 sm:p-6">
        <div className="flex flex-col gap-3 border-b border-paper-line pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-cinema-accent">AI Image Tools · Product &amp; Brand</div>
            <h2 className="mt-1 font-display text-xl font-bold text-ink sm:text-2xl">Product Advertising Storyboard</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-secondary">
              Unggah satu foto produk (atau tambahkan foto kedua), pilih gaya visual, lalu buat storyboard iklan 6 panel lengkap dengan gambar tiap panel, prompt image-to-video, dan naskah voiceover.
            </p>
          </div>
          <div className="shrink-0 rounded-lg border border-cinema-accent/25 bg-[#fbf7f2] px-3 py-2 text-xs font-semibold text-ink">
            6 Panel · 2 × 3 Grid
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {uploadCard(
            'productA',
            'Produk utama — Wajib',
            'Unggah satu foto produk. Bentuk, logo, tulisan, label, warna, dan material asli akan dijadikan acuan untuk seluruh panel.',
            productA,
            setProductA
          )}
          {uploadCard(
            'productB',
            'Produk kedua — Opsional',
            'Tambahkan foto produk kedua bila ingin membuat kampanye dua produk. Identitas dan label keduanya dijaga secara terpisah.',
            productB,
            setProductB
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">Gaya visual iklan</span>
            <select value={stylePreset} onChange={(event) => { setStylePreset(event.target.value); setResult(null); }} className="w-full rounded-xl border border-paper-line bg-white px-3 py-3 text-sm text-ink outline-none focus:border-ink">
              {STYLE_PRESETS.map((style) => <option key={style.value} value={style.value}>{style.label}</option>)}
            </select>
            <span className="text-[11px] text-ink-muted">Satu preset prompt universal; pilihan ini mengubah suasana visual saja.</span>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">Rasio gambar storyboard</span>
            <select value={aspectRatio} onChange={(event) => { setAspectRatio(event.target.value); setResult(null); }} className="w-full rounded-xl border border-paper-line bg-white px-3 py-3 text-sm text-ink outline-none focus:border-ink">
              {ASPECT_RATIOS.map((ratio) => <option key={ratio.value} value={ratio.value}>{ratio.label}</option>)}
            </select>
          </label>
          <div className="rounded-xl border border-paper-line bg-paper px-4 py-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">Biaya per storyboard</div>
            <div className="mt-1 font-display text-lg font-bold text-cinema-accent">{creditCost} Kredit</div>
            <div className="text-[11px] text-ink-muted">Tarif generate gambar standar</div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-paper-line bg-paper p-3.5 text-xs leading-relaxed text-ink-secondary">
          <div className="flex items-center gap-2 font-semibold text-ink"><Check className="h-4 w-4 text-emerald-700" /> Penguncian identitas produk</div>
          <p className="mt-1">Bentuk kemasan, logo, label, tulisan, warna, dan material mengikuti foto referensi. Tidak menambahkan klaim, harga, diskon, slogan, atau tulisan promosi baru pada gambar.</p>
          <p className="mt-1">Satu preset universal menyesuaikan latar, pencahayaan, properti, dan suasana dengan satu atau dua produk yang diunggah. Gaya visual hanya mengubah lingkungan, bukan identitas produk.</p>
        </div>

        <Button variant="ink" size="lg" icon={<Sparkles className="h-4 w-4" />} onClick={() => void handleGenerate()} disabled={isGenerating} className="mt-5 w-full">
          {isGenerating ? 'Menyusun konsep dan merender 6 panel...' : `Generate Storyboard · ${creditCost} Kredit`}
        </Button>
        <p className="mt-2 text-center text-xs text-ink-muted">Kredit dipotong setelah rencana, gambar storyboard, dan naskah berhasil dibuat.</p>
      </section>

      {result && (
        <section className="space-y-4 rounded-xl border border-emerald-200 bg-white p-4 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900"><Check className="h-4 w-4" /> Storyboard iklan selesai</div>
              <h3 className="mt-1 font-display text-lg font-bold text-ink">{result.storyboard_title}</h3>
              {result.concept_summary && <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{result.concept_summary}</p>}
              <p className="mt-1 text-xs text-ink-muted">6 panel · rasio {result.aspectRatio} · {result.styleLabel} · PNG</p>
            </div>
            <Button variant="secondary" size="sm" icon={<Download className="h-4 w-4" />} onClick={downloadStoryboard}>Unduh Storyboard</Button>
          </div>

          <div className="overflow-hidden rounded-xl border border-paper-line bg-paper">
            <img src={result.imageDataUrl} alt="Storyboard iklan enam panel berdasarkan foto produk" className="mx-auto max-h-[900px] w-full object-contain" />
          </div>

          {result.panelImages.length === 6 && (
            <div className="space-y-3 rounded-xl border border-paper-line p-4">
              <div>
                <h3 className="text-sm font-bold text-ink">Enam gambar panel terpisah</h3>
                <p className="mt-1 text-xs text-ink-secondary">Setiap gambar sudah dipotong dari grid storyboard dan siap digunakan sebagai sumber image-to-video tersendiri.</p>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {result.panelImages.map((panelImage, index) => (
                  <div key={index} className="overflow-hidden rounded-lg border border-paper-line bg-paper">
                    <img src={panelImage} alt={`Gambar panel ${index + 1}`} className="aspect-[4/5] w-full object-contain bg-white" />
                    <div className="flex items-center justify-between gap-2 p-2">
                      <span className="text-xs font-semibold text-ink">Panel {index + 1}</span>
                      <button type="button" onClick={() => downloadPanel(index)} className="inline-flex items-center gap-1 rounded-md border border-paper-line bg-white px-2 py-1.5 text-xs font-semibold text-ink hover:border-cinema-accent">
                        <Download className="h-3.5 w-3.5" /> Unduh
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-paper-line p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-ink"><Film className="h-4 w-4 text-cinema-accent" /> Prompt Image-to-Video</div>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">Prompt utama dan gerakan untuk setiap panel. Potong setiap cell storyboard menjadi gambar terpisah sebelum menjalankan image-to-video; jangan gunakan seluruh grid sebagai satu frame video.</p>
              <Button variant="secondary" size="md" icon={<Copy className="h-4 w-4" />} onClick={() => void copyText(videoPromptBundle, 'Prompt video')} className="mt-3 w-full">Copy semua prompt video</Button>
            </div>
            <div className="rounded-xl border border-paper-line p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-ink"><Mic className="h-4 w-4 text-cinema-accent" /> Naskah Voiceover TTS</div>
              <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-ink-secondary">{result.voiceover_script}</p>
              <Button variant="secondary" size="md" icon={<Copy className="h-4 w-4" />} onClick={() => void copyText(result.voiceover_script, 'Naskah voiceover')} className="mt-3 w-full">Copy naskah voiceover</Button>
              <p className="mt-2 text-[11px] text-ink-muted">Termasuk satu naskah voiceover utuh dan arahan VO tiap panel, siap ditempel ke CapCut TTS atau ElevenLabs. Generator ini menghasilkan teks TTS, bukan file audio.</p>
            </div>
          </div>

          <div className="rounded-xl border border-paper-line p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-ink"><FileText className="h-4 w-4 text-cinema-accent" /> Detail 6 panel</div>
            <div className="mt-3 space-y-3">
              {result.panels.map((panel) => (
                <details key={panel.panel_number} className="rounded-lg border border-paper-line bg-paper p-3">
                  <summary className="cursor-pointer text-sm font-semibold text-ink">Panel {panel.panel_number} — {panel.title}</summary>
                  <div className="mt-3 space-y-2 text-xs leading-relaxed text-ink-secondary">
                    <p><strong className="text-ink">Arahan visual:</strong> {panel.visual_direction}</p>
                    <p><strong className="text-ink">Gerakan video:</strong> {panel.video_prompt}</p>
                    {panel.voiceover_line && <p><strong className="text-ink">Voiceover:</strong> {panel.voiceover_line}</p>}
                    {panel.sound_design && <p><strong className="text-ink">Audio/SFX:</strong> {panel.sound_design}</p>}
                    <button type="button" onClick={() => void copyText(panel.video_prompt, `Prompt video panel ${panel.panel_number}`)} className="inline-flex items-center gap-1.5 rounded-lg border border-paper-line bg-white px-3 py-2 text-xs font-semibold text-ink hover:border-cinema-accent">
                      <Copy className="h-3.5 w-3.5" /> Copy prompt panel ini
                    </button>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
