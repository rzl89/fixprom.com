import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Film,
  ImagePlus,
  Layers,
  Lock,
  Palette,
  RotateCcw,
  ScanEye,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Video,
  Wand2,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useLanguageStore } from '@/stores/language-store';
import {
  useSubscriptionStore,
  isPaidTier,
  defaultCreditsForTier,
} from '@/stores/subscription-store';
import { useAdminStore } from '@/stores/admin-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import { supabase } from '@/lib/supabase';
import {
  preprocessImageForDecoder,
  extractImageFileFromClipboard,
  type StandardCinemaAspectRatio,
} from '@/lib/image-to-prompt/imagePreprocessor';
import {
  type AnalysisDepth,
  type DecodedVisualLayers,
} from '@/lib/image-to-prompt/decodedVisualSchema';
import {
  compileDecodedPrompt,
  DEFAULT_REMIX_OVERRIDES,
  LENS_OVERRIDE_SPECS,
  LIGHTING_OVERRIDE_SPECS,
  CAMERA_MOTION_OVERRIDE_SPECS,
  type AspectRatioOverride,
  type CameraMotionOverride,
  type DecodedOutputFormat,
  type DecoderRemixOverrides,
  type LensOverride,
  type LightingOverride,
} from '@/lib/image-to-prompt/compileDecodedPrompt';
import {
  IMAGE_TO_PROMPT_SAMPLES,
  type ImageToPromptSamplePreset,
} from '@/data/image-to-prompt-samples';

interface RecentDecodeEntry {
  id: string;
  imageHash: string;
  analysisDepth: AnalysisDepth;
  aspectRatio: string;
  dominantColors: string[];
  decodedLayers: DecodedVisualLayers;
  previewUrl?: string;
  fileName?: string;
  createdAt: string;
  hitCount?: number;
}

const LOCAL_RECENT_DECODES_KEY = 'fixprom_recent_visual_decodes_v1';

function readLocalRecentDecodes(): RecentDecodeEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_RECENT_DECODES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

function saveLocalRecentDecode(entry: RecentDecodeEntry): RecentDecodeEntry[] {
  const existing = readLocalRecentDecodes().filter(
    (item) => !(item.imageHash === entry.imageHash && item.analysisDepth === entry.analysisDepth)
  );
  const updated = [entry, ...existing].slice(0, 12);
  try {
    localStorage.setItem(LOCAL_RECENT_DECODES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota overflow
  }
  return updated;
}

/**
 * Render compiled prompt text with subtle warm highlights on clauses modified by Quick-Remix Pills.
 */
function renderHighlightedPrompt(text: string, clauses: string[]): React.ReactNode {
  const validClauses = clauses
    .map((c) => c.trim())
    .filter((c) => c.length >= 4)
    .sort((a, b) => b.length - a.length);

  if (validClauses.length === 0) return text;

  const escaped = validClauses.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`(${escaped.join('|')})`, 'g');
  const parts = text.split(pattern);

  return parts.map((part, idx) => {
    if (validClauses.includes(part)) {
      return (
        <mark
          key={`${idx}-${part.slice(0, 12)}`}
          className="rounded-sm bg-cinema-accent/15 px-1 py-0.5 text-cinema-accent font-semibold"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

async function ensureTransferableDataUrl(imageUrlOrDataUrl: string): Promise<string> {
  if (!imageUrlOrDataUrl) return '';
  if (imageUrlOrDataUrl.startsWith('data:image/')) return imageUrlOrDataUrl;
  try {
    const res = await fetch(imageUrlOrDataUrl);
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

export const ImageToPromptPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language: lang, t } = useLanguageStore();
  const { subscription, hasSufficientCredits, syncCreditsBalance } = useSubscriptionStore();
  const { completeToolToStudio, startToolFromStudio } = useStudioBridgeStore();
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 69000);
  const formattedMonthlyPrice = `Rp ${proPriceMonthly.toLocaleString('id-ID')}`;
  const isPro = isPaidTier(subscription.tier);
  const tierLabel = subscription.tier === 'studio' ? 'Studio Business' : 'Creator Pro';

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sessionDecodeCache, setSessionDecodeCache] = useState<
    Record<
      string,
      {
        decodedLayers: DecodedVisualLayers;
        dominantColors: [string, string, string, string, string];
        aspectRatio: StandardCinemaAspectRatio;
        hitCount: number;
      }
    >
  >({});

  const initialSample = IMAGE_TO_PROMPT_SAMPLES[0];
  const [activeSampleId, setActiveSampleId] = useState<string | null>(initialSample.id);
  const [previewUrl, setPreviewUrl] = useState<string>(initialSample.previewUrl);
  const [fileName, setFileName] = useState<string>('luxury-serum-packshot.jpg');
  const [imageHash, setImageHash] = useState<string>(initialSample.imageHash);
  const [aspectRatio, setAspectRatio] = useState<StandardCinemaAspectRatio>(
    initialSample.aspectRatio
  );
  const [originalDims, setOriginalDims] = useState<{ w: number; h: number }>({
    w: initialSample.originalWidth,
    h: initialSample.originalHeight,
  });
  const [savingsPercent, setSavingsPercent] = useState<number | null>(null);
  const [dominantColors, setDominantColors] = useState<[string, string, string, string, string]>(
    initialSample.dominantColors
  );
  const [analysisDepth, setAnalysisDepth] = useState<AnalysisDepth>('standard');
  const [decodedLayers, setDecodedLayers] = useState<DecodedVisualLayers>(
    initialSample.decodedLayers
  );
  const [hasDecodedCurrentImage, setHasDecodedCurrentImage] = useState<boolean>(true);
  const [lastDecodeMeta, setLastDecodeMeta] = useState<{
    cacheHit: boolean;
    source: string;
    creditsCharged: number;
    hitCount: number;
  }>({
    cacheHit: true,
    source: 'sample_preset',
    creditsCharged: 0,
    hitCount: 1,
  });

  const [isPreprocessing, setIsPreprocessing] = useState<boolean>(false);
  const [isDecoding, setIsDecoding] = useState<boolean>(false);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<DecodedOutputFormat>('narrative');
  const [overrides, setOverrides] = useState<DecoderRemixOverrides>({
    ...DEFAULT_REMIX_OVERRIDES,
  });
  const [expandedLayers, setExpandedLayers] = useState<Record<string, boolean>>({
    scene_summary: true,
    subject_and_styling: true,
    camera_and_optics: true,
    lighting_and_atmosphere: false,
    color_and_film_stock: false,
    composition_and_environment: false,
    motion_i2v_blueprint: false,
    negative_constraints: false,
  });

  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [showRecentDrawer, setShowRecentDrawer] = useState<boolean>(false);
  const [recentDecodes, setRecentDecodes] = useState<RecentDecodeEntry[]>(() =>
    readLocalRecentDecodes()
  );

  // Dynamic SEO Metadata, OpenGraph & WebApplication JSON-LD Schema
  useEffect(() => {
    const prevTitle = document.title;
    const pageTitle =
      'Image-to-Prompt Visual Decoder — Bedah 6 Layer Sinema & 4 Format Prompt | Fixprom';
    const pageDesc =
      'Reverse-engineer foto referensi, frame film, atau foto produk menjadi 6 layer sinematik terstruktur dan kompilasi instan ke Narrative, JSON, 10s Image-to-Video, & Flux/Midjourney.';
    document.title = pageTitle;

    const setMeta = (selector: string, attrName: 'name' | 'property', attrVal: string, content: string) => {
      let tag = document.head.querySelector<HTMLMetaElement>(selector);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attrName, attrVal);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', 'name', 'description', pageDesc);
    setMeta('meta[property="og:title"]', 'property', 'og:title', pageTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', pageDesc);
    setMeta(
      'meta[property="og:url"]',
      'property',
      'og:url',
      'https://www.fixprom.com/tools/image-to-prompt'
    );

    const scriptId = 'jsonld-fixprom-visual-decoder';
    let ldScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = scriptId;
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Fixprom Image-to-Prompt Visual Decoder',
      url: 'https://www.fixprom.com/tools/image-to-prompt',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Any',
      description: pageDesc,
      featureList: [
        '6-Layer Cinematic Visual Anatomy Reverse-Engineering',
        'Deterministic 5-Color HEX Palette Extraction',
        '4 Instant Output Formats (Narrative, JSON, 10s Image-to-Video, Flux/MJ Flags)',
        'Zero-Token Quick-Remix Optics, Lighting & Camera Motion Overrides',
      ],
      offers: {
        '@type': 'Offer',
        price: String(proPriceMonthly),
        priceCurrency: 'IDR',
      },
    });

    return () => {
      document.title = prevTitle;
      ldScript?.remove();
    };
  }, [proPriceMonthly]);

  // Sync server-side Recent Decodes on mount for Creator Pro users
  useEffect(() => {
    if (!isPro) return;
    let cancelled = false;
    (async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session?.access_token) return;
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ action: 'image_to_prompt_history' }),
        });
        const data = await res.json().catch(() => ({}));
        if (!cancelled && res.ok && Array.isArray(data.items) && data.items.length > 0) {
          setRecentDecodes((local) => {
            const mergedMap = new Map<string, RecentDecodeEntry>();
            for (const item of local) {
              mergedMap.set(`${item.imageHash}:${item.analysisDepth}`, item);
            }
            for (const srv of data.items as RecentDecodeEntry[]) {
              const key = `${srv.imageHash}:${srv.analysisDepth}`;
              const existing = mergedMap.get(key);
              mergedMap.set(key, {
                ...srv,
                previewUrl: existing?.previewUrl,
                fileName: existing?.fileName,
              });
            }
            return Array.from(mergedMap.values()).slice(0, 12);
          });
        }
      } catch {
        // Non-fatal
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isPro]);

  const handleIngestFile = useCallback(
    async (file: File) => {
      setIsPreprocessing(true);
      try {
        const result = await preprocessImageForDecoder(file);
        setActiveSampleId(null);
        setPreviewUrl(result.webpDataUrl);
        setFileName(result.fileName);
        setImageHash(result.sha256Hash);
        setAspectRatio(result.aspectRatio);
        setOriginalDims({ w: result.originalWidth, h: result.originalHeight });
        setSavingsPercent(result.savingsPercent);
        setDominantColors(result.dominantColors);
        setOverrides({ ...DEFAULT_REMIX_OVERRIDES });

        const localCached = sessionDecodeCache[`${result.sha256Hash}:${analysisDepth}`];
        if (localCached) {
          setDecodedLayers(localCached.decodedLayers);
          setHasDecodedCurrentImage(true);
          setLastDecodeMeta({
            cacheHit: true,
            source: 'session_cache',
            creditsCharged: 0,
            hitCount: localCached.hitCount + 1,
          });
          showToast({
            type: 'success',
            title: t('Cache SHA-256 Ditemukan (0 Kredit)', 'SHA-256 Cache Hit (0 Credits)'),
            message: t(
              'Gambar identik sudah pernah didekode pada sesi ini — dimuat instan tanpa biaya API.',
              'Identical image already decoded in this session — loaded instantly with 0 API calls.'
            ),
          });
        } else {
          setHasDecodedCurrentImage(false);
          showToast({
            type: 'info',
            title: t('Gambar Siap Didekode', 'Image Preprocessed & Ready'),
            message: t(
              `WebP maks 1024px siap (hemat ${result.savingsPercent}% ukuran file) · 5 palet HEX diekstrak di browser.`,
              `Normalized 1024px WebP ready (${result.savingsPercent}% smaller) · 5 HEX swatches extracted locally.`
            ),
          });
        }
      } catch (err) {
        showToast({
          type: 'error',
          title: t('Gagal Memproses Gambar', 'Could not preprocess image'),
          message:
            err instanceof Error
              ? err.message
              : t('Pastikan file berupa PNG, JPG, WEBP, atau AVIF maks 15 MB.', 'Use a valid PNG, JPG, WEBP, or AVIF up to 15 MB.'),
        });
      } finally {
        setIsPreprocessing(false);
      }
    },
    [analysisDepth, sessionDecodeCache, showToast, t]
  );

  // Global Clipboard Paste listener (Ctrl+V / Cmd+V anywhere on the workspace)
  useEffect(() => {
    if (!isPro) return;
    const onPaste = (event: ClipboardEvent) => {
      const file = extractImageFileFromClipboard(event);
      if (!file) return;
      event.preventDefault();
      void handleIngestFile(file);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [isPro, handleIngestFile]);

  const handleSelectSample = (sample: ImageToPromptSamplePreset) => {
    setActiveSampleId(sample.id);
    setPreviewUrl(sample.previewUrl);
    setFileName(`${sample.id}.jpg`);
    setImageHash(sample.imageHash);
    setAspectRatio(sample.aspectRatio);
    setOriginalDims({ w: sample.originalWidth, h: sample.originalHeight });
    setSavingsPercent(null);
    setDominantColors(sample.dominantColors);
    setDecodedLayers({
      ...sample.decodedLayers,
      motion_i2v_blueprint: { ...sample.decodedLayers.motion_i2v_blueprint },
    });
    setOverrides({ ...DEFAULT_REMIX_OVERRIDES });
    setHasDecodedCurrentImage(true);
    setLastDecodeMeta({
      cacheHit: true,
      source: 'sample_preset',
      creditsCharged: 0,
      hitCount: 1,
    });
  };

  const handleRunDecode = async () => {
    const requiredCredits = analysisDepth === 'cinema_pro' ? 2 : 1;

    // Instant sample preset resolution (0 network wait, 0 credits)
    if (activeSampleId) {
      const sample = IMAGE_TO_PROMPT_SAMPLES.find((s) => s.id === activeSampleId);
      if (sample) {
        handleSelectSample(sample);
        showToast({
          type: 'success',
          title: t('Sampel Pre-Cached Aktif (0 Kredit)', 'Pre-Cached Sample Loaded (0 Credits)'),
          message: t(
            'Preset sampel dimuat langsung dari cache tanpa pemotongan kredit.',
            'Sample preset served from pre-seeded cache with zero credit deduction.'
          ),
        });
        return;
      }
    }

    // Check in-tab SHA-256 session cache before hitting network
    const memKey = `${imageHash}:${analysisDepth}`;
    const memHit = sessionDecodeCache[memKey];
    if (memHit) {
      const nextCount = memHit.hitCount + 1;
      setSessionDecodeCache((prev) => ({
        ...prev,
        [memKey]: { ...memHit, hitCount: nextCount },
      }));
      setDecodedLayers(memHit.decodedLayers);
      setHasDecodedCurrentImage(true);
      setLastDecodeMeta({
        cacheHit: true,
        source: 'session_cache',
        creditsCharged: 0,
        hitCount: nextCount,
      });
      showToast({
        type: 'success',
        title: t('Cache SHA-256 Ditemukan (0 Kredit)', 'SHA-256 Cache Hit (0 Credits)'),
        message: t(
          'Hasil decode dimuat instan dari cache SHA-256 tanpa memanggil Vision API ulang.',
          'Served from SHA-256 cache with 0 Vision API calls and 0 credits.'
        ),
      });
      return;
    }

    setIsDecoding(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        throw new Error(
          t(
            'Sesi login Anda telah berakhir. Silakan login kembali.',
            'Your session has expired. Please sign in again.'
          )
        );
      }

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: 'image_to_prompt_decode',
          payload: {
            imageDataUrl: previewUrl,
            imageHash,
            analysisDepth,
            aspectRatio,
            dominantColors,
          },
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success || !data.decodedLayers) {
        if (response.status === 402 || data.error === 'INSUFFICIENT_CREDITS') {
          showToast({
            type: 'warning',
            title: t('Saldo Kredit Tidak Mencukupi', 'Insufficient Credits'),
            message:
              data.message ||
              t(
                `Dibutuhkan ${requiredCredits} Kredit untuk mendekode gambar baru.`,
                `${requiredCredits} credits required to decode a new image.`
              ),
          });
          navigate('/pricing');
          return;
        }
        throw new Error(
          data.message ||
            data.error ||
            t('Gagal mendekode gambar melalui Vision AI.', 'Vision decode failed.')
        );
      }

      const nextLayers = data.decodedLayers as DecodedVisualLayers;
      setDecodedLayers(nextLayers);
      setHasDecodedCurrentImage(true);

      const wasCacheHit = Boolean(data.cacheHit);
      const usedCredits = Number(data.creditsCost ?? (wasCacheHit ? 0 : requiredCredits));
      if (!wasCacheHit && typeof data.newBalance === 'number') {
        syncCreditsBalance(
          data.newBalance,
          analysisDepth === 'cinema_pro'
            ? 'image_to_prompt_cinema_pro'
            : 'image_to_prompt_standard',
          usedCredits
        );
      }

      setLastDecodeMeta({
        cacheHit: wasCacheHit,
        source: String(data.cacheSource || (wasCacheHit ? 'supabase_cache' : 'live_vision')),
        creditsCharged: usedCredits,
        hitCount: Number(data.hitCount || 1),
      });

      setSessionDecodeCache((prev) => ({
        ...prev,
        [memKey]: {
          decodedLayers: nextLayers,
          dominantColors,
          aspectRatio,
          hitCount: Number(data.hitCount || 1),
        },
      }));

      const savedHistory = saveLocalRecentDecode({
        id: `${imageHash.slice(0, 12)}-${analysisDepth}`,
        imageHash,
        analysisDepth,
        aspectRatio,
        dominantColors,
        decodedLayers: nextLayers,
        previewUrl: previewUrl.length < 320_000 ? previewUrl : undefined,
        fileName,
        createdAt: new Date().toISOString(),
        hitCount: Number(data.hitCount || 1),
      });
      setRecentDecodes(savedHistory);

      showToast({
        type: 'success',
        title: wasCacheHit
          ? t('Cache SHA-256 Hit · 0 Kredit!', 'SHA-256 Cache Hit · 0 Credits!')
          : t('6-Layer Visual Berhasil Didekode!', '6-Layer Visual Decoded!'),
        message: wasCacheHit
          ? t(
              'Gambar ini sudah ada di cache database — hasil dikembalikan instan (0 Kredit).',
              'Matched existing SHA-256 hash in cache — 0 Vision calls & 0 credits charged.'
            )
          : t(
              `Seluruh 4 format prompt telah dikompilasi (-${usedCredits} Kredit).`,
              `All 4 prompt formats compiled (-${usedCredits} credits).`
            ),
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: t('Gagal Mendekode Visual', 'Visual Decode Failed'),
        message:
          err instanceof Error
            ? err.message
            : t('Terjadi kesalahan tak terduga.', 'An unexpected error occurred.'),
      });
    } finally {
      setIsDecoding(false);
    }
  };

  const compiled = useMemo(
    () =>
      compileDecodedPrompt({
        layers: decodedLayers,
        detectedAspectRatio: aspectRatio,
        dominantColors,
        overrides,
      }),
    [decodedLayers, aspectRatio, dominantColors, overrides]
  );

  const activePromptText = useMemo(() => {
    switch (activeTab) {
      case 'narrative':
        return compiled.narrative;
      case 'json':
        return compiled.json;
      case 'i2v_10s':
        return compiled.i2v_10s;
      case 'compact_params':
        return compiled.compact_params;
    }
  }, [activeTab, compiled]);

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex((curr) => (curr === hex ? null : curr)), 1600);
      showToast({
        type: 'success',
        title: t('Kode Warna HEX Tersalin', 'HEX Swatch Copied'),
        message: `${hex} ${t('siap ditempel ke desain atau prompt Anda.', 'copied to clipboard.')}`,
      });
    } catch {
      // Ignore clipboard permission denial
    }
  };

  const handleCopyActivePrompt = async () => {
    try {
      await navigator.clipboard.writeText(activePromptText);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
      showToast({
        type: 'success',
        title: t('Prompt Berhasil Disalin!', 'Prompt Copied!'),
        message: t(
          'Prompt Bahasa Inggris siap ditempel ke engine gambar/video AI pilihan Anda.',
          'Production-ready English prompt copied to clipboard.'
        ),
      });
    } catch {
      showToast({
        type: 'error',
        title: t('Gagal Menyalin Otomatis', 'Copy Failed'),
        message: t('Silakan blok teks prompt dan tekan Ctrl+C.', 'Select the prompt text and press Ctrl+C.'),
      });
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([compiled.json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `fixprom-visual-decode-${imageHash.slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleOpenInIdeaStudio = async () => {
    const transferableDataUrl = await ensureTransferableDataUrl(previewUrl);
    const isProductLike =
      /bottle|packaging|product|serum|jar|box|sneaker|packshot/i.test(
        decodedLayers.subject_and_styling
      );
    completeToolToStudio({
      dataUrl: transferableDataUrl,
      fileName: fileName || 'decoded-reference.webp',
      categoryId: isProductLike ? 'product-story' : 'microdrama',
      targetSlot: isProductLike ? 'product' : 'model',
      toolTitle: 'Image-to-Prompt Visual Decoder',
      isFashion3qv: false,
      promptUsed: activeTab === 'json' ? compiled.narrative : activePromptText,
      prefillBrief: true,
    });
    navigate('/studio');
  };

  const handleSendToAiImageTools = async () => {
    const transferableDataUrl = await ensureTransferableDataUrl(previewUrl);
    startToolFromStudio({
      source: 'image-decoder',
      categoryId: 'microdrama',
      categoryName: 'Visual Decoder',
      targetSlot: 'model',
      brief: activeTab === 'json' ? compiled.narrative : activePromptText,
      referenceImageDataUrl: transferableDataUrl || undefined,
      referenceFileName: fileName || 'decoded-reference.webp',
    });
    navigate('/tools');
  };

  // Creator Pro & Studio Business Exclusive Lock Screen
  if (!isPro) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center animate-fade-in p-4">
        <div className="max-w-lg w-full text-center space-y-6 p-6 sm:p-8 rounded-xl bg-white border border-paper-line">
          <div className="w-14 h-14 rounded-xl bg-cinema-accent/10 border border-cinema-accent/25 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-cinema-accent" />
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-cinema-accent/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-cinema-accent">
              <ScanEye className="w-3.5 h-3.5" />
              Creator Pro & Studio Business
            </span>
            <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
              Image-to-Prompt Visual Decoder
            </h1>
            <p className="text-sm font-semibold text-cinema-accent">
              {t(
                `Eksklusif pelanggan Creator Pro — mulai ${formattedMonthlyPrice}/bln`,
                `Exclusive to Creator Pro — starting at ${formattedMonthlyPrice}/mo`
              )}
            </p>
            <p className="text-xs text-ink-secondary leading-relaxed pt-1">
              {t(
                'Bedah foto referensi, frame film, atau foto produk komersial menjadi 6 layer sinematik terstruktur dan kompilasi instan ke 4 format prompt (Narrative, JSON, 10s Image-to-Video, & Flux/Midjourney).',
                'Reverse-engineer any reference photo, film still, or product shot into 6 structured cinematic layers and compile into 4 ready-to-use prompt formats.'
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-paper border border-paper-line text-left space-y-2.5">
            {[
              t(
                'Bedah 6 Layer Sinema: Subjek, Lensa Optik, Lighting, Color Stock & Komposisi',
                '6-Layer Cinema Anatomy: Subject, Optics, Lighting, Film Stock & Composition'
              ),
              t(
                'Ekstraktor Deterministik 5 Palet Warna HEX + Kompresi WebP Otomatis',
                'Deterministic 5-Swatch HEX Extractor + Smart WebP Preprocessing'
              ),
              t(
                '4 Output Instan + Quick-Remix Lensa/Lighting/Motion (0 Token Tambahan)',
                '4 Instant Output Tabs + Zero-Token Quick-Remix Override Bar'
              ),
              t(
                'Hanya 1–2 Kredit/Decode Baru · SHA-256 Cache Hit & Sample = 0 Kredit',
                'Only 1–2 Credits/Decode · SHA-256 Cache Hits & Samples = 0 Credits'
              ),
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs text-ink-secondary">
                <Sparkles className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/studio')}
              className="sm:w-1/3"
            >
              {t('Kembali', 'Back')}
            </Button>
            <Button
              variant="ink"
              size="lg"
              icon={<ArrowRight className="w-4 h-4 text-paper" />}
              onClick={() => navigate('/pricing')}
              className="sm:w-2/3 font-semibold"
            >
              {t('Upgrade ke Creator Pro', 'Upgrade to Creator Pro')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const decodeCost = analysisDepth === 'cinema_pro' ? 2 : 1;
  const isCachedReady =
    Boolean(activeSampleId) || Boolean(sessionDecodeCache[`${imageHash}:${analysisDepth}`]);

  const editableLayerConfigs: Array<{
    key: Exclude<keyof DecodedVisualLayers, 'motion_i2v_blueprint'>;
    labelId: string;
    labelEn: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'scene_summary',
      labelId: '1. Ringkasan Konsep Adegan (Scene Summary)',
      labelEn: '1. Scene Summary',
      icon: <Sparkles className="w-3.5 h-3.5 text-cinema-accent" />,
    },
    {
      key: 'subject_and_styling',
      labelId: '2. Subjek, Styling & Material (Subject & Styling)',
      labelEn: '2. Subject, Wardrobe & Surface Styling',
      icon: <Layers className="w-3.5 h-3.5 text-cinema-accent" />,
    },
    {
      key: 'camera_and_optics',
      labelId: '3. Kamera, Framing & Lensa Optik (Camera & Optics)',
      labelEn: '3. Camera Framing & Lens Optics',
      icon: <Camera className="w-3.5 h-3.5 text-cinema-accent" />,
    },
    {
      key: 'lighting_and_atmosphere',
      labelId: '4. Pencahayaan & Atmosfer (Lighting & Atmosphere)',
      labelEn: '4. Lighting Setup & Atmosphere',
      icon: <Sun className="w-3.5 h-3.5 text-cinema-accent" />,
    },
    {
      key: 'color_and_film_stock',
      labelId: '5. Gradasi Warna & Emulsi Film (Color & Film Stock)',
      labelEn: '5. Color Grading & Film Stock',
      icon: <Film className="w-3.5 h-3.5 text-cinema-accent" />,
    },
    {
      key: 'composition_and_environment',
      labelId: '6. Komposisi Ruang & Lingkungan (Composition & Environment)',
      labelEn: '6. Spatial Composition & Environment',
      icon: <SlidersHorizontal className="w-3.5 h-3.5 text-cinema-accent" />,
    },
    {
      key: 'negative_constraints',
      labelId: '8. Batasan Anti-Artefak (Negative Constraints)',
      labelEn: '8. Negative Artifact Constraints',
      icon: <Wand2 className="w-3.5 h-3.5 text-cinema-accent" />,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Top Breadcrumb & Recent Decodes Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/tools')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-ink-secondary hover:text-ink cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('Kembali ke AI Image Tools', 'Back to AI Image Tools')}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowRecentDrawer((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-paper-line bg-white hover:bg-paper px-3 py-1.5 text-xs font-semibold text-ink transition-colors cursor-pointer"
        >
          <Clock className="w-3.5 h-3.5 text-cinema-accent" />
          <span>
            {t('Riwayat Decode', 'Recent Decodes')} ({recentDecodes.length})
          </span>
        </button>
      </div>

      {/* Studio Header Card */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 sm:p-6 rounded-xl bg-white border border-paper-line">
        <div className="space-y-1.5 max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cinema-accent">
            <ScanEye className="w-3.5 h-3.5" />
            <span>{t('Fixprom · Reverse-Engineering Visual Studio', 'Fixprom · Visual Reverse-Engineering Studio')}</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink">
            Image-to-Prompt Visual Decoder
          </h1>
          <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
            {t(
              'Unggah atau tempel (Ctrl+V) foto apa pun untuk membedah 6 layer sinematik, mengekstrak 5 warna HEX deterministik di browser, dan mengompilasi 4 format prompt siap pakai secara instan.',
              'Drop or paste (Ctrl+V) any reference frame to dissect 6 cinematic layers, extract 5 deterministic HEX swatches locally, and compile into 4 production prompt formats.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-paper border border-paper-line text-xs font-semibold text-ink tabular-nums">
            <Zap className="w-3.5 h-3.5 text-cinema-accent" />
            <span>
              {tierLabel} · {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)}{' '}
              {t('Kredit', 'Credits')}
            </span>
          </div>
        </div>
      </div>

      {/* Collapsible Recent Decodes Strip */}
      {showRecentDrawer && (
        <div className="rounded-xl border border-paper-line bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              {t('Riwayat Decode Terbaru Anda (Klik untuk Memuat Instan · 0 Kredit)', 'Your Recent Decodes (Click to Restore Instantly · 0 Credits)')}
            </h2>
            <button
              type="button"
              onClick={() => setShowRecentDrawer(false)}
              className="text-xs font-semibold text-ink-secondary hover:text-ink cursor-pointer"
            >
              {t('Tutup', 'Close')}
            </button>
          </div>
          {recentDecodes.length === 0 ? (
            <p className="text-xs text-ink-muted py-2">
              {t(
                'Belum ada riwayat decode gambar kustom pada akun ini. Unggah atau tempel gambar di bawah untuk memulai.',
                'No custom image decodes saved yet. Upload or paste an image below to begin.'
              )}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentDecodes.map((entry) => (
                <button
                  key={`${entry.imageHash}-${entry.analysisDepth}`}
                  type="button"
                  onClick={() => {
                    setActiveSampleId(null);
                    if (entry.previewUrl) setPreviewUrl(entry.previewUrl);
                    if (entry.fileName) setFileName(entry.fileName);
                    setImageHash(entry.imageHash);
                    setAnalysisDepth(entry.analysisDepth);
                    setAspectRatio((entry.aspectRatio as StandardCinemaAspectRatio) || '16:9');
                    if (entry.dominantColors?.length === 5) {
                      setDominantColors(
                        entry.dominantColors as [string, string, string, string, string]
                      );
                    }
                    setDecodedLayers(entry.decodedLayers);
                    setOverrides({ ...DEFAULT_REMIX_OVERRIDES });
                    setHasDecodedCurrentImage(true);
                    setLastDecodeMeta({
                      cacheHit: true,
                      source: 'recent_history',
                      creditsCharged: 0,
                      hitCount: entry.hitCount || 1,
                    });
                    setShowRecentDrawer(false);
                  }}
                  className="flex items-start gap-3 rounded-xl border border-paper-line bg-paper hover:border-cinema-accent p-3 text-left transition-colors cursor-pointer"
                >
                  <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                    {(entry.dominantColors || []).slice(0, 3).map((hex, i) => (
                      <span
                        key={`${hex}-${i}`}
                        className="w-4 h-4 rounded-sm border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-cinema-accent">
                      <span>{entry.aspectRatio}</span>
                      <span>·</span>
                      <span>{entry.analysisDepth === 'cinema_pro' ? 'Cinema Pro' : 'Standard'}</span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-ink line-clamp-2">
                      {entry.decodedLayers.scene_summary}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Two-Column Studio Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* ── LEFT PANEL: Viewport, Dropzone/Paste, HEX Swatches & 3 Sample Presets (5 cols) ── */}
        <div className="xl:col-span-5 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOver(true);
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingOver(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) void handleIngestFile(dropped);
            }}
            className={`rounded-xl border bg-white p-4 sm:p-5 space-y-4 transition-colors ${
              isDraggingOver ? 'border-2 border-cinema-accent bg-paper' : 'border-paper-line'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                {t('Viewport & Inspektor Referensi', 'Reference Viewport & Inspector')}
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-paper-line bg-paper hover:bg-paper-subtle px-2.5 py-1 text-xs font-semibold text-ink transition-colors cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5 text-cinema-accent" />
                <span>{t('Ganti / Unggah Foto', 'Upload Image')}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/avif"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handleIngestFile(file);
                }}
              />
            </div>

            {/* Preview Frame */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="group relative overflow-hidden rounded-xl border border-paper-line bg-paper-subtle cursor-pointer"
            >
              <img
                src={previewUrl}
                alt={fileName}
                className="w-full max-h-88 object-contain mx-auto transition-transform duration-300 group-hover:scale-[1.01]"
              />
              <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-ink/85 px-2 py-0.5 text-[11px] font-mono font-semibold text-paper backdrop-blur-xs">
                  {originalDims.w}×{originalDims.h} · {aspectRatio}
                </span>
                {savingsPercent !== null && (
                  <span className="rounded-md bg-emerald-800/90 px-2 py-0.5 text-[11px] font-mono font-semibold text-white backdrop-blur-xs">
                    WebP −{savingsPercent}%
                  </span>
                )}
              </div>
              <div className="absolute bottom-2.5 right-2.5 rounded-md bg-ink/80 px-2 py-0.5 text-[10px] font-mono text-paper backdrop-blur-xs">
                sha256:{imageHash.slice(0, 10)}
              </div>
            </div>

            {/* Drag / Paste Helper Caption */}
            <div className="rounded-lg border border-dashed border-paper-line bg-paper px-3 py-2 text-center text-[11px] text-ink-secondary">
              {isPreprocessing ? (
                <span className="font-semibold text-cinema-accent animate-pulse">
                  {t(
                    'Memvalidasi magic-bytes, kompresi WebP 1024px & ekstraksi warna HEX...',
                    'Validating magic bytes, encoding 1024px WebP & sampling HEX palette...'
                  )}
                </span>
              ) : (
                <span>
                  {t(
                    'Tarik & lepas file ke sini, klik gambar, atau tekan ',
                    'Drag & drop an image, click above, or press '
                  )}
                  <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink border border-paper-line">
                    Ctrl+V
                  </kbd>
                  {t(
                    ' di mana saja (PNG, JPG, WEBP, AVIF · maks 15 MB).',
                    ' anywhere on this page (PNG, JPG, WEBP, AVIF · max 15 MB).'
                  )}
                </span>
              )}
            </div>

            {/* 5-Color Deterministic HEX Swatch Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                  <Palette className="w-3.5 h-3.5 text-cinema-accent" />
                  {t('5 Palet Warna Dominan (0 Token · Klik Salin HEX)', '5 Dominant HEX Swatches (0 Tokens · Click to Copy)')}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {dominantColors.map((hex, idx) => {
                  const isCopied = copiedHex === hex;
                  return (
                    <button
                      key={`${hex}-${idx}`}
                      type="button"
                      onClick={() => void handleCopyHex(hex)}
                      title={t(`Salin ${hex}`, `Copy ${hex}`)}
                      className="group flex flex-col items-center rounded-lg border border-paper-line bg-paper p-1.5 hover:border-cinema-accent transition-colors cursor-pointer"
                    >
                      <span
                        className="w-full h-8 rounded-md border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="mt-1 font-mono text-[10px] font-semibold text-ink group-hover:text-cinema-accent">
                        {isCopied ? '✓ COPIED' : hex}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Analysis Depth Selector + Decode CTA */}
            <div className="space-y-3 pt-2 border-t border-paper-line">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAnalysisDepth('standard')}
                  className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                    analysisDepth === 'standard'
                      ? 'border-ink bg-ink text-paper'
                      : 'border-paper-line bg-paper text-ink hover:border-ink/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Standard Studio</span>
                    <span className="font-mono text-[11px] opacity-85">1 {t('Kredit', 'Cr')}</span>
                  </div>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      analysisDepth === 'standard' ? 'text-paper/80' : 'text-ink-secondary'
                    }`}
                  >
                    {t('Cepat & presisi untuk foto harian', 'Fast & crisp everyday decode')}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setAnalysisDepth('cinema_pro')}
                  className={`rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                    analysisDepth === 'cinema_pro'
                      ? 'border-cinema-accent bg-cinema-accent text-white'
                      : 'border-paper-line bg-paper text-ink hover:border-cinema-accent/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>Cinema Pro Optik</span>
                    <span className="font-mono text-[11px] opacity-90">2 {t('Kredit', 'Cr')}</span>
                  </div>
                  <p
                    className={`mt-0.5 text-[11px] ${
                      analysisDepth === 'cinema_pro' ? 'text-white/85' : 'text-ink-secondary'
                    }`}
                  >
                    {t('Detail T-stop, film stock & mikro-tekstur', 'Deep lens T-stop & film emulsion')}
                  </p>
                </button>
              </div>

              <button
                type="button"
                disabled={isDecoding || isPreprocessing}
                onClick={() => void handleRunDecode()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-ink hover:bg-ink/90 disabled:opacity-60 px-4 py-3 text-sm font-semibold text-paper transition-colors cursor-pointer"
              >
                {isDecoding ? (
                  <span className="animate-pulse">
                    {t('Membedah 6 Layer Sinema via Vision AI...', 'Dissecting 6 Cinema Layers via Vision AI...')}
                  </span>
                ) : (
                  <>
                    <ScanEye className="w-4 h-4 text-cinema-accent" />
                    <span>
                      {isCachedReady
                        ? t('Muat Hasil Decode (Cache · 0 Kredit)', 'Load Decoded Layers (Cached · 0 Credits)')
                        : t(
                            `Decode Visual Sekarang · ${decodeCost} Kredit`,
                            `Decode Visual Layers · ${decodeCost} Credits`
                          )}
                    </span>
                  </>
                )}
              </button>

              {hasDecodedCurrentImage && (
                <div className="flex items-center justify-between text-[11px] text-ink-secondary px-1">
                  <span>
                    {lastDecodeMeta.cacheHit
                      ? t(
                          `✓ Terlayani dari cache (${lastDecodeMeta.source}) · 0 Kredit terpakai`,
                          `✓ Served from ${lastDecodeMeta.source} · 0 credits charged`
                        )
                      : t(
                          `✓ Dianalisis segar via Vision AI (-${lastDecodeMeta.creditsCharged} Kredit)`,
                          `✓ Freshly analyzed via Vision AI (-${lastDecodeMeta.creditsCharged} credits)`
                        )}
                  </span>
                  {!hasSufficientCredits(decodeCost) && !isCachedReady && (
                    <span className="text-cinema-accent font-semibold">
                      {t('Saldo rendah', 'Low credits')}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 3 Built-In Pre-Cached Sample Reference Presets (0 API Cost, 0.05s) */}
          <div className="rounded-xl border border-paper-line bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                {t('Coba 3 Sampel Referensi Instan (0 Kredit)', 'Try Sample Reference (0.1s · 0 Credits)')}
              </span>
              <span className="text-[11px] font-mono text-emerald-800 font-semibold">
                Pre-Seeded Cache
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {IMAGE_TO_PROMPT_SAMPLES.map((sample) => {
                const isSelected = activeSampleId === sample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleSelectSample(sample)}
                    className={`group overflow-hidden rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-cinema-accent ring-2 ring-cinema-accent/20 bg-paper'
                        : 'border-paper-line bg-paper hover:border-ink/35'
                    }`}
                  >
                    <div className="aspect-4/3 w-full overflow-hidden bg-paper-subtle border-b border-paper-line">
                      <img
                        src={sample.previewUrl}
                        alt={lang === 'id' ? sample.labelId : sample.labelEn}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-2">
                      <div className="text-[11px] font-bold text-ink line-clamp-1">
                        {lang === 'id' ? sample.labelId : sample.labelEn}
                      </div>
                      <div className="text-[10px] text-ink-muted line-clamp-1">
                        {lang === 'id' ? sample.subtitleId : sample.subtitleEn}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL: Quick-Remix Bar + 4 Output Tabs + 6-Layer Editable Anatomy (7 cols) ── */}
        <div className="xl:col-span-7 space-y-4">
          {!hasDecodedCurrentImage && (
            <div className="rounded-xl border border-cinema-accent/40 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-ink-secondary">
                <strong className="text-ink block text-sm font-display">
                  {t('Gambar baru siap dibedah!', 'New reference image ready to decode!')}
                </strong>
                {t(
                  `Klik "Decode Visual Sekarang" di panel kiri untuk mengekstrak 6 layer sinema dari foto ${fileName} (menampilkan hasil sebelumnya di bawah).`,
                  `Click "Decode Visual Layers" on the left to analyze ${fileName} (showing previous layers below until decoded).`
                )}
              </div>
              <button
                type="button"
                disabled={isDecoding}
                onClick={() => void handleRunDecode()}
                className="shrink-0 rounded-xl bg-cinema-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-cinema-accent/90 cursor-pointer"
              >
                {t(`Decode Sekarang (${decodeCost} Kredit)`, `Decode Now (${decodeCost} Cr)`)}
              </button>
            </div>
          )}

          {/* Zero-Token Quick-Remix Override Bar */}
          <div className="rounded-xl border border-paper-line bg-white p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-cinema-accent" />
                <h2 className="font-display text-sm font-bold text-ink">
                  {t('Quick-Remix Optik & Gerak Kamera', 'Zero-Token Quick-Remix Bar')}
                </h2>
                <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-mono font-semibold text-emerald-800">
                  0 Token · Live Recompile
                </span>
              </div>
              {compiled.activeOverrideCount > 0 && (
                <button
                  type="button"
                  onClick={() => setOverrides({ ...DEFAULT_REMIX_OVERRIDES })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cinema-accent hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>
                    {t(
                      `Reset Remix (${compiled.activeOverrideCount})`,
                      `Reset Overrides (${compiled.activeOverrideCount})`
                    )}
                  </span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {/* 1. Aspect Ratio Override */}
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-ink-secondary">
                  {t('Rasio Aspek', 'Aspect Ratio')}
                </span>
                <select
                  value={overrides.aspectRatio}
                  onChange={(e) =>
                    setOverrides((prev) => ({
                      ...prev,
                      aspectRatio: e.target.value as AspectRatioOverride,
                    }))
                  }
                  className="w-full rounded-lg border border-paper-line bg-paper px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-cinema-accent cursor-pointer"
                >
                  <option value="keep">
                    {t(`Asli (${aspectRatio})`, `Keep Original (${aspectRatio})`)}
                  </option>
                  <option value="9:16">9:16 Vertical Ad</option>
                  <option value="16:9">16:9 Cinema</option>
                  <option value="1:1">1:1 Square</option>
                  <option value="4:5">4:5 Editorial</option>
                  <option value="2.39:1">2.39:1 Scope</option>
                </select>
              </label>

              {/* 2. Lens Override */}
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-ink-secondary">
                  {t('Override Lensa', 'Lens Override')}
                </span>
                <select
                  value={overrides.lens}
                  onChange={(e) =>
                    setOverrides((prev) => ({
                      ...prev,
                      lens: e.target.value as LensOverride,
                    }))
                  }
                  className="w-full rounded-lg border border-paper-line bg-paper px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-cinema-accent cursor-pointer"
                >
                  <option value="keep">{t('Sesuai Deteksi', 'Keep Detected')}</option>
                  {(Object.keys(LENS_OVERRIDE_SPECS) as Array<Exclude<LensOverride, 'keep'>>).map(
                    (k) => (
                      <option key={k} value={k}>
                        {lang === 'id'
                          ? LENS_OVERRIDE_SPECS[k].labelId
                          : LENS_OVERRIDE_SPECS[k].labelEn}
                      </option>
                    )
                  )}
                </select>
              </label>

              {/* 3. Lighting Override */}
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-ink-secondary">
                  {t('Override Pencahayaan', 'Lighting Override')}
                </span>
                <select
                  value={overrides.lighting}
                  onChange={(e) =>
                    setOverrides((prev) => ({
                      ...prev,
                      lighting: e.target.value as LightingOverride,
                    }))
                  }
                  className="w-full rounded-lg border border-paper-line bg-paper px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-cinema-accent cursor-pointer"
                >
                  <option value="keep">{t('Sesuai Deteksi', 'Keep Detected')}</option>
                  {(
                    Object.keys(LIGHTING_OVERRIDE_SPECS) as Array<Exclude<LightingOverride, 'keep'>>
                  ).map((k) => (
                    <option key={k} value={k}>
                      {lang === 'id'
                        ? LIGHTING_OVERRIDE_SPECS[k].labelId
                        : LIGHTING_OVERRIDE_SPECS[k].labelEn}
                    </option>
                  ))}
                </select>
              </label>

              {/* 4. Camera Motion Override */}
              <label className="space-y-1">
                <span className="block text-[11px] font-semibold text-ink-secondary">
                  {t('Gerak Kamera (I2V)', 'Camera Motion')}
                </span>
                <select
                  value={overrides.cameraMotion}
                  onChange={(e) =>
                    setOverrides((prev) => ({
                      ...prev,
                      cameraMotion: e.target.value as CameraMotionOverride,
                    }))
                  }
                  className="w-full rounded-lg border border-paper-line bg-paper px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-cinema-accent cursor-pointer"
                >
                  <option value="keep">{t('Sesuai Deteksi', 'Keep Detected')}</option>
                  {(
                    Object.keys(CAMERA_MOTION_OVERRIDE_SPECS) as Array<
                      Exclude<CameraMotionOverride, 'keep'>
                    >
                  ).map((k) => (
                    <option key={k} value={k}>
                      {lang === 'id'
                        ? CAMERA_MOTION_OVERRIDE_SPECS[k].labelId
                        : CAMERA_MOTION_OVERRIDE_SPECS[k].labelEn}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* 4 Compiled Output Format Tabs */}
          <div className="rounded-xl border border-paper-line bg-white p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper-line pb-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'narrative', labelId: 'Cinema Narrative', labelEn: 'Cinema Narrative' },
                    { id: 'json', labelId: 'Structured JSON', labelEn: 'Structured JSON' },
                    {
                      id: 'i2v_10s',
                      labelId: '10s Image-to-Video',
                      labelEn: '10s Image-to-Video',
                    },
                    {
                      id: 'compact_params',
                      labelId: 'Flux / MJ Params',
                      labelEn: 'Flux / MJ Params',
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-ink text-paper'
                        : 'bg-paper text-ink-secondary hover:text-ink border border-paper-line'
                    }`}
                  >
                    {lang === 'id' ? tab.labelId : tab.labelEn}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyActivePrompt()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-paper hover:bg-paper-subtle border border-paper-line px-3 py-1.5 text-xs font-semibold text-ink transition-colors cursor-pointer"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{t('Tersalin!', 'Copied!')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-cinema-accent" />
                      <span>{t('Salin Prompt', 'Copy Prompt')}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-paper hover:bg-paper-subtle border border-paper-line px-3 py-1.5 text-xs font-semibold text-ink transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-ink-secondary" />
                  <span>.json</span>
                </button>
              </div>
            </div>

            {/* Compiled Prompt Viewer with Live Override Clause Highlighting */}
            <pre className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-xl border border-paper-line bg-paper p-4 font-mono text-xs leading-relaxed text-ink">
              {renderHighlightedPrompt(activePromptText, compiled.highlightedClauses)}
            </pre>

            {/* Studio Deep-Link Handoff Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => void handleSendToAiImageTools()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-paper-line bg-paper hover:bg-paper-subtle px-3.5 py-2.5 text-xs font-semibold text-ink transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-cinema-accent" />
                <span>{t('Kirim ke AI Image Tools', 'Send to AI Image Tools')}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleOpenInIdeaStudio()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cinema-accent hover:bg-cinema-accent/90 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <span>
                  {t(
                    'Buka di Fixprom Studio (Storyboard + Gambar) →',
                    'Open in Fixprom Studio →'
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* Editable 6-Layer Visual Anatomy + 10s Motion Blueprint */}
          <div className="rounded-xl border border-paper-line bg-white p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-bold text-ink">
                  {t(
                    'Anatomi Visual 6-Layer + 10s Motion Blueprint (Bisa Diedit Langsung)',
                    'Editable 6-Layer Visual Anatomy + 10s Motion Blueprint'
                  )}
                </h2>
                <p className="text-[11px] text-ink-secondary">
                  {t(
                    'Ubah kalimat pada layer mana pun di bawah — ke-4 tab output di atas akan terkompilasi ulang secara real-time.',
                    'Edit any layer text inline below and watch all 4 compiled output tabs update live.'
                  )}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {editableLayerConfigs.slice(0, 6).map((cfg) => {
                const isOpen = Boolean(expandedLayers[cfg.key]);
                const val = decodedLayers[cfg.key];
                return (
                  <div
                    key={cfg.key}
                    className="rounded-xl border border-paper-line bg-paper overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedLayers((prev) => ({ ...prev, [cfg.key]: !prev[cfg.key] }))
                      }
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer hover:bg-paper-subtle/60"
                    >
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                        {cfg.icon}
                        {lang === 'id' ? cfg.labelId : cfg.labelEn}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
                      )}
                    </button>
                    {isOpen ? (
                      <div className="px-3.5 pb-3.5 pt-1 border-t border-paper-line bg-white">
                        <textarea
                          rows={cfg.key === 'scene_summary' ? 2 : 3}
                          value={val}
                          onChange={(e) =>
                            setDecodedLayers((prev) => ({
                              ...prev,
                              [cfg.key]: e.target.value,
                            }))
                          }
                          className="w-full resize-y rounded-lg border border-paper-line bg-paper p-2.5 text-xs leading-relaxed text-ink outline-none focus:border-cinema-accent focus:bg-white"
                        />
                      </div>
                    ) : (
                      <p className="px-3.5 pb-2.5 text-[11px] text-ink-secondary line-clamp-1">
                        {val}
                      </p>
                    )}
                  </div>
                );
              })}

              {/* Layer 7: 10s Motion I2V Blueprint (3 Timecode Beats) */}
              <div className="rounded-xl border border-paper-line bg-paper overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedLayers((prev) => ({
                      ...prev,
                      motion_i2v_blueprint: !prev.motion_i2v_blueprint,
                    }))
                  }
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer hover:bg-paper-subtle/60"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                    <Video className="w-3.5 h-3.5 text-cinema-accent" />
                    {t(
                      '7. Blueprint Gerak 10s Image-to-Video (3 Timecode Beats)',
                      '7. 10s Image-to-Video Motion Blueprint (3 Timecode Beats)'
                    )}
                  </span>
                  {expandedLayers.motion_i2v_blueprint ? (
                    <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
                  )}
                </button>
                {expandedLayers.motion_i2v_blueprint ? (
                  <div className="p-3.5 border-t border-paper-line bg-white space-y-2.5">
                    {(
                      [
                        { key: 'beat_00_03', label: '00:00 – 00:03 (Opening Frame Lock & Move)' },
                        { key: 'beat_03_07', label: '00:03 – 00:07 (Mid-Shot Progression)' },
                        { key: 'beat_07_10', label: '00:07 – 00:10 (Hero Settle & Hold)' },
                      ] as const
                    ).map((beat) => (
                      <div key={beat.key} className="space-y-1">
                        <label className="block font-mono text-[11px] font-semibold text-cinema-accent">
                          {beat.label}
                        </label>
                        <textarea
                          rows={2}
                          value={decodedLayers.motion_i2v_blueprint[beat.key]}
                          onChange={(e) =>
                            setDecodedLayers((prev) => ({
                              ...prev,
                              motion_i2v_blueprint: {
                                ...prev.motion_i2v_blueprint,
                                [beat.key]: e.target.value,
                              },
                            }))
                          }
                          className="w-full resize-y rounded-lg border border-paper-line bg-paper p-2 text-xs leading-relaxed text-ink outline-none focus:border-cinema-accent focus:bg-white"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="px-3.5 pb-2.5 text-[11px] text-ink-secondary line-clamp-1">
                    00:00-00:03: {decodedLayers.motion_i2v_blueprint.beat_00_03}
                  </p>
                )}
              </div>

              {/* Layer 8: Negative Constraints */}
              {editableLayerConfigs.slice(6).map((cfg) => {
                const isOpen = Boolean(expandedLayers[cfg.key]);
                const val = decodedLayers[cfg.key];
                return (
                  <div
                    key={cfg.key}
                    className="rounded-xl border border-paper-line bg-paper overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedLayers((prev) => ({ ...prev, [cfg.key]: !prev[cfg.key] }))
                      }
                      className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer hover:bg-paper-subtle/60"
                    >
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                        {cfg.icon}
                        {lang === 'id' ? cfg.labelId : cfg.labelEn}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
                      )}
                    </button>
                    {isOpen ? (
                      <div className="px-3.5 pb-3.5 pt-1 border-t border-paper-line bg-white">
                        <textarea
                          rows={2}
                          value={val}
                          onChange={(e) =>
                            setDecodedLayers((prev) => ({
                              ...prev,
                              [cfg.key]: e.target.value,
                            }))
                          }
                          className="w-full resize-y rounded-lg border border-paper-line bg-paper p-2.5 text-xs leading-relaxed text-ink outline-none focus:border-cinema-accent focus:bg-white"
                        />
                      </div>
                    ) : (
                      <p className="px-3.5 pb-2.5 text-[11px] text-ink-secondary line-clamp-1">
                        {val}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
