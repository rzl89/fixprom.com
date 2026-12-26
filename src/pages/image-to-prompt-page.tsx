import {fetchWithOpenRouter} from '@/lib/openrouter-selection';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  ImagePlus,
  Lock,
  Palette,
  RotateCcw,
  ScanEye,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useLanguageStore } from '@/stores/language-store';
import {
  useSubscriptionStore,
  canAccessVisualTools,
  defaultCreditsForTier,
} from '@/stores/subscription-store';
import { useAdminStore } from '@/stores/admin-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import { useRegisterActiveRenderTask } from '@/stores/navigation-guard-store';
import { supabase } from '@/lib/supabase';
import {
  preprocessImageForDecoder,
  extractImageFileFromClipboard,
  type StandardCinemaAspectRatio,
} from '@/lib/image-to-prompt/imagePreprocessor';
import { type DecodedVisualLayers } from '@/lib/image-to-prompt/decodedVisualSchema';
import {
  compileDecodedPrompt,
  DEFAULT_REMIX_OVERRIDES,
  type AspectRatioOverride,
  type CameraMotionOverride,
  type DecoderRemixOverrides,
} from '@/lib/image-to-prompt/compileDecodedPrompt';

type SimplifiedOutputTab = 'image_prompt' | 'clip_tags' | 'video_prompt' | 'json';

interface RecentDecodeEntry {
  id: string;
  imageHash: string;
  aspectRatio: string;
  dominantColors: string[];
  decodedLayers: DecodedVisualLayers;
  previewUrl?: string;
  fileName?: string;
  createdAt: string;
  hitCount?: number;
}

const LOCAL_RECENT_DECODES_KEY = 'fixprom_recent_visual_decodes_v2';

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
  const existing = readLocalRecentDecodes().filter((item) => item.imageHash !== entry.imageHash);
  const updated = [entry, ...existing].slice(0, 12);
  try {
    localStorage.setItem(LOCAL_RECENT_DECODES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota overflow
  }
  return updated;
}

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

export const ImageToPromptPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language: lang, t } = useLanguageStore();
  const { subscription, syncCreditsBalance } = useSubscriptionStore();
  const { completeToolToStudio, startToolFromStudio } = useStudioBridgeStore();
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 69000);
  const formattedMonthlyPrice = `Rp ${proPriceMonthly.toLocaleString('id-ID')}`;
  const isPro = canAccessVisualTools(subscription);
  const tierLabel = subscription.tier === 'studio' ? 'Studio Business' : subscription.tier === 'pro' ? 'Creator Pro' : 'Free Trial (25 Kredit)';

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

  // Clean empty initial state — no pre-loaded sample placeholder
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [imageHash, setImageHash] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<StandardCinemaAspectRatio>('16:9');
  const [originalDims, setOriginalDims] = useState<{ w: number; h: number } | null>(null);
  const [savingsPercent, setSavingsPercent] = useState<number | null>(null);
  const [dominantColors, setDominantColors] = useState<
    [string, string, string, string, string] | null
  >(null);
  const [decodedLayers, setDecodedLayers] = useState<DecodedVisualLayers | null>(null);
  const [lastDecodeMeta, setLastDecodeMeta] = useState<{
    cacheHit: boolean;
    creditsCharged: number;
    hybridStatus?: string;
  } | null>(null);

  const [isPreprocessing, setIsPreprocessing] = useState<boolean>(false);
  const [isDecoding, setIsDecoding] = useState<boolean>(false);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);

  useRegisterActiveRenderTask(
    'image-to-prompt-decode',
    isDecoding,
    'Sedang mendekode lapisan visual gambar ke prompt 1:1...',
    'Decoding image visual layers into 1:1 prompt...'
  );

  const [activeTab, setActiveTab] = useState<SimplifiedOutputTab>('image_prompt');
  const [overrides, setOverrides] = useState<DecoderRemixOverrides>({
    ...DEFAULT_REMIX_OVERRIDES,
  });
  const [showLayerDetails, setShowLayerDetails] = useState<boolean>(false);

  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [showRecentDrawer, setShowRecentDrawer] = useState<boolean>(false);
  const [recentDecodes, setRecentDecodes] = useState<RecentDecodeEntry[]>(() =>
    readLocalRecentDecodes()
  );

  useEffect(() => {
    const handleAuthSignOut = () => {
      setSessionDecodeCache({});
      setRecentDecodes([]);
      setDecodedLayers(null);
      setPreviewUrl('');
    };
    window.addEventListener('fixprom:auth-signout', handleAuthSignOut);
    return () => window.removeEventListener('fixprom:auth-signout', handleAuthSignOut);
  }, []);

  // Dynamic SEO Metadata, OpenGraph & WebApplication JSON-LD Schema
  useEffect(() => {
    const prevTitle = document.title;
    const pageTitle = 'Image-to-Prompt — Analisis Gambar ke Prompt Presisi 1:1 | Fixprom';
    const pageDesc =
      'Ubah foto referensi apa pun menjadi prompt gambar 1:1 akurat, prompt video 10 detik, dan format JSON terstruktur di Fixprom.';
    document.title = pageTitle;

    const setMeta = (
      selector: string,
      attrName: 'name' | 'property',
      attrVal: string,
      content: string
    ) => {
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
      name: 'Fixprom Image-to-Prompt Decoder',
      url: 'https://www.fixprom.com/tools/image-to-prompt',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Any',
      description: pageDesc,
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
        const res = await fetchWithOpenRouter('/api/generate', {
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
              mergedMap.set(item.imageHash, item);
            }
            for (const srv of data.items as RecentDecodeEntry[]) {
              const existing = mergedMap.get(srv.imageHash);
              mergedMap.set(srv.imageHash, {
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
        setPreviewUrl(result.webpDataUrl);
        setFileName(result.fileName);
        setImageHash(result.sha256Hash);
        setAspectRatio(result.aspectRatio);
        setOriginalDims({ w: result.originalWidth, h: result.originalHeight });
        setSavingsPercent(result.savingsPercent);
        setDominantColors(result.dominantColors);
        setOverrides({ ...DEFAULT_REMIX_OVERRIDES });

        const localCached = sessionDecodeCache[result.sha256Hash];
        if (localCached) {
          setDecodedLayers(localCached.decodedLayers);
          setLastDecodeMeta({
            cacheHit: true,
            creditsCharged: 0,
            hybridStatus: localCached.decodedLayers.clip_interrogator
              ? 'hybrid_active'
              : undefined,
          });
          showToast({
            type: 'success',
            title: t('Dimuat Instan dari Cache (0 Kredit)', 'Loaded from Cache (0 Credits)'),
            message: t(
              'Gambar ini sudah pernah dianalisis pada sesi ini — hasil langsung tampil.',
              'Identical image already decoded in this session.'
            ),
          });
        } else {
          setDecodedLayers(null);
          setLastDecodeMeta(null);
        }
      } catch (err) {
        showToast({
          type: 'error',
          title: t('Gagal Memproses Gambar', 'Could not process image'),
          message:
            err instanceof Error
              ? err.message
              : t(
                  'Pastikan file berupa PNG, JPG, WEBP, atau AVIF maks 15 MB.',
                  'Use a valid PNG, JPG, WEBP, or AVIF up to 15 MB.'
                ),
        });
      } finally {
        setIsPreprocessing(false);
      }
    },
    [sessionDecodeCache, showToast, t]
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

  const handleClearImage = () => {
    setPreviewUrl('');
    setFileName('');
    setImageHash('');
    setOriginalDims(null);
    setSavingsPercent(null);
    setDominantColors(null);
    setDecodedLayers(null);
    setLastDecodeMeta(null);
    setOverrides({ ...DEFAULT_REMIX_OVERRIDES });
    setShowLayerDetails(false);
  };

  const handleRunDecode = async () => {
    if (!previewUrl || !imageHash || !dominantColors) return;

    const memHit = sessionDecodeCache[imageHash];
    if (memHit) {
      const nextCount = memHit.hitCount + 1;
      setSessionDecodeCache((prev) => ({
        ...prev,
        [imageHash]: { ...memHit, hitCount: nextCount },
      }));
      setDecodedLayers(memHit.decodedLayers);
      setLastDecodeMeta({
        cacheHit: true,
        creditsCharged: 0,
        hybridStatus: memHit.decodedLayers.clip_interrogator ? 'hybrid_active' : undefined,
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

      const response = await fetchWithOpenRouter('/api/generate', {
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
            analysisDepth: 'standard',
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
                'Dibutuhkan 1 Kredit untuk menganalisis gambar baru.',
                '1 credit required to decode a new image.'
              ),
          });
          navigate('/pricing');
          return;
        }
        throw new Error(
          data.message ||
            data.error ||
            t('Gagal menganalisis gambar melalui Vision AI.', 'Vision decode failed.')
        );
      }

      const nextLayers = data.decodedLayers as DecodedVisualLayers;
      setDecodedLayers(nextLayers);

      const wasCacheHit = Boolean(data.cacheHit);
      const usedCredits = Number(data.creditsCost ?? (wasCacheHit ? 0 : 1));
      if (!wasCacheHit && typeof data.newBalance === 'number') {
        syncCreditsBalance(data.newBalance, 'image_to_prompt_standard', usedCredits);
      }

      setLastDecodeMeta({
        cacheHit: wasCacheHit,
        creditsCharged: usedCredits,
        hybridStatus: String(
          data.hybridStatus ||
            (nextLayers.clip_interrogator ? 'hybrid_active' : 'vision_only')
        ),
      });

      setSessionDecodeCache((prev) => ({
        ...prev,
        [imageHash]: {
          decodedLayers: nextLayers,
          dominantColors,
          aspectRatio,
          hitCount: Number(data.hitCount || 1),
        },
      }));

      const savedHistory = saveLocalRecentDecode({
        id: imageHash.slice(0, 12),
        imageHash,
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
          ? t('Dimuat dari Cache · 0 Kredit!', 'Cache Hit · 0 Credits!')
          : t('Prompt Presisi 1:1 Berhasil Dibuat!', '1:1 Precision Prompt Ready!'),
        message: wasCacheHit
          ? t(
              'Gambar ini sudah ada di cache — hasil dikembalikan instan tanpa potong kredit.',
              'Matched cached image — 0 credits deducted.'
            )
          : t(
              `Detail gambar selesai dianalisis (-${usedCredits} Kredit).`,
              `Visual analysis complete (-${usedCredits} credit).`
            ),
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: t('Gagal Menganalisis Gambar', 'Image Decode Failed'),
        message:
          err instanceof Error
            ? err.message
            : t('Terjadi kesalahan tak terduga.', 'An unexpected error occurred.'),
      });
    } finally {
      setIsDecoding(false);
    }
  };

  const compiled = useMemo(() => {
    if (!decodedLayers) return null;
    return compileDecodedPrompt({
      layers: decodedLayers,
      detectedAspectRatio: aspectRatio,
      dominantColors: dominantColors || [],
      overrides,
    });
  }, [decodedLayers, aspectRatio, dominantColors, overrides]);

  const activePromptText = useMemo(() => {
    if (!compiled) return '';
    switch (activeTab) {
      case 'image_prompt':
        return compiled.narrative;
      case 'clip_tags':
        return compiled.clip_tags;
      case 'video_prompt':
        return compiled.i2v_10s;
      case 'json':
        return compiled.json;
    }
  }, [activeTab, compiled]);

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex((curr) => (curr === hex ? null : curr)), 1600);
      showToast({
        type: 'success',
        title: t('Kode Warna Tersalin', 'HEX Copied'),
        message: `${hex} ${t('tersalin ke clipboard.', 'copied to clipboard.')}`,
      });
    } catch {
      // Ignore clipboard permission denial
    }
  };

  const handleCopyActivePrompt = async () => {
    if (!activePromptText) return;
    try {
      await navigator.clipboard.writeText(activePromptText);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
      showToast({
        type: 'success',
        title: t('Prompt Berhasil Disalin!', 'Prompt Copied!'),
        message: t(
          'Siap ditempel langsung ke Gemini, ChatGPT, Midjourney, Veo, atau Flow.',
          'Ready to paste into Gemini, ChatGPT, Midjourney, Veo, or Flow.'
        ),
      });
    } catch {
      showToast({
        type: 'error',
        title: t('Gagal Menyalin Otomatis', 'Copy Failed'),
        message: t(
          'Silakan blok teks prompt dan tekan Ctrl+C.',
          'Select the prompt text and press Ctrl+C.'
        ),
      });
    }
  };

  const handleDownloadJson = () => {
    if (!compiled) return;
    const blob = new Blob([compiled.json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `fixprom-image-to-prompt-${imageHash.slice(0, 8) || 'export'}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleOpenInIdeaStudio = () => {
    if (!compiled || !decodedLayers) return;
    const isProductLike =
      /bottle|packaging|product|serum|jar|box|sneaker|packshot/i.test(
        decodedLayers.subject_and_styling
      );
    completeToolToStudio({
      dataUrl: previewUrl.startsWith('data:image/') ? previewUrl : '',
      fileName: fileName || 'decoded-reference.webp',
      categoryId: isProductLike ? 'product-story' : 'microdrama',
      targetSlot: isProductLike ? 'product' : 'model',
      toolTitle: 'Image-to-Prompt',
      isFashion3qv: false,
      promptUsed: activeTab === 'json' ? compiled.narrative : activePromptText,
      prefillBrief: true,
    });
    navigate('/studio');
  };

  const handleSendToAiImageTools = () => {
    if (!compiled) return;
    startToolFromStudio({
      source: 'image-decoder',
      categoryId: 'microdrama',
      categoryName: 'Image-to-Prompt',
      targetSlot: 'model',
      brief: activeTab === 'json' ? compiled.narrative : activePromptText,
      referenceImageDataUrl: previewUrl.startsWith('data:image/') ? previewUrl : undefined,
      referenceFileName: fileName || 'decoded-reference.webp',
    });
    navigate('/tools');
  };

  // Creator Pro & Studio Business Exclusive Lock Screen
  if (!isPro) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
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
              Image-to-Prompt
            </h1>
            <p className="text-sm font-semibold text-cinema-accent">
              {t(
                `Eksklusif pelanggan Creator Pro — mulai ${formattedMonthlyPrice}/bln`,
                `Exclusive to Creator Pro — starting at ${formattedMonthlyPrice}/mo`
              )}
            </p>
            <p className="text-xs text-ink-secondary leading-relaxed pt-1">
              {t(
                'Ubah foto referensi apa pun menjadi prompt gambar presisi 1:1, prompt gerakan video 10 detik, dan format JSON siap pakai.',
                'Turn any reference photo into an accurate 1:1 image prompt, 10-second video motion prompt, and structured JSON.'
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-paper border border-paper-line text-left space-y-2.5">
            {[
              t(
                'Analisis Presisi 1:1 (Pose, Posisi Objek, Pakaian, Teks Label & Pencahayaan Asli)',
                'Forensic 1:1 Analysis (Exact Pose, Spatial Layout, Wardrobe, OCR Text & Lighting)'
              ),
              t(
                'Ekstraktor Otomatis 5 Kode Warna HEX Asli dari Piksel Foto',
                'Automatic 5-Color HEX Palette Extracted Directly from Image Pixels'
              ),
              t(
                '3 Output Praktis: Prompt Gambar, Prompt Video 10 Detik, & JSON (1 Kredit / Gambar Baru)',
                '3 Practical Outputs: Image Prompt, 10s Video Prompt, & JSON (1 Credit / New Image)'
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

  const isCachedReady = Boolean(imageHash && sessionDecodeCache[imageHash]);

  return (
    <div className="space-y-6 pb-12">
      {/* Studio Header Card */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 sm:p-6 rounded-xl bg-white border border-paper-line">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cinema-accent">
            <ScanEye className="w-3.5 h-3.5" />
            <span>
              {t(
                'Fixprom · Hybrid Vision 1:1 + CLIP Interrogator',
                'Fixprom · Hybrid Vision 1:1 + CLIP Interrogator'
              )}
            </span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink">
            Image-to-Prompt
          </h1>
          <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
            {t(
              'Unggah atau tempel (Ctrl+V) gambar apa pun untuk menghasilkan prompt presisi sesuai isi foto asli — siap disalin untuk gambar maupun video AI.',
              'Upload or paste (Ctrl+V) any image to generate an accurate 1:1 reconstruction prompt for AI image and video generators.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {recentDecodes.length > 0 && (
            <button
              type="button"
              onClick={() => setShowRecentDrawer((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-paper-line bg-paper hover:bg-paper-subtle px-3 py-2 text-xs font-semibold text-ink transition-colors cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-cinema-accent" />
              <span>
                {t('Riwayat', 'Recent')} ({recentDecodes.length})
              </span>
            </button>
          )}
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
      {showRecentDrawer && recentDecodes.length > 0 && (
        <div className="rounded-xl border border-paper-line bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              {t(
                'Riwayat Gambar yang Pernah Dianalisis (Klik untuk Buka Lagi · 0 Kredit)',
                'Recently Decoded Images (Click to Restore · 0 Credits)'
              )}
            </h2>
            <button
              type="button"
              onClick={() => setShowRecentDrawer(false)}
              className="text-xs font-semibold text-ink-secondary hover:text-ink cursor-pointer"
            >
              {t('Tutup', 'Close')}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentDecodes.map((entry) => (
              <button
                key={entry.imageHash}
                type="button"
                onClick={() => {
                  if (entry.previewUrl) setPreviewUrl(entry.previewUrl);
                  setFileName(entry.fileName || 'riwayat-gambar.webp');
                  setImageHash(entry.imageHash);
                  setAspectRatio((entry.aspectRatio as StandardCinemaAspectRatio) || '16:9');
                  if (entry.dominantColors?.length === 5) {
                    setDominantColors(
                      entry.dominantColors as [string, string, string, string, string]
                    );
                  }
                  setDecodedLayers(entry.decodedLayers);
                  setOverrides({ ...DEFAULT_REMIX_OVERRIDES });
                  setLastDecodeMeta({ cacheHit: true, creditsCharged: 0 });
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
                  <div className="text-[11px] font-mono text-cinema-accent">
                    {entry.aspectRatio}
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-ink line-clamp-2">
                    {entry.decodedLayers.scene_summary}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Two-Column Studio Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* ── LEFT PANEL: Clean Upload / Paste Dropzone + HEX Swatches + 1-Click Action (5 cols) ── */}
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
                {t('1. Gambar Referensi', '1. Reference Image')}
              </span>
              {previewUrl && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-paper-line bg-paper hover:bg-paper-subtle px-2.5 py-1 text-xs font-semibold text-ink transition-colors cursor-pointer"
                  >
                    {t('Ganti Foto', 'Change')}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    aria-label={t('Hapus gambar', 'Remove image')}
                    className="rounded-lg border border-paper-line bg-paper hover:bg-red-50 hover:text-red-700 p-1.5 text-ink-secondary transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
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

            {!previewUrl ? (
              /* Clean Empty Upload / Paste Dropzone (No Sample Placeholder) */
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-paper-line hover:border-cinema-accent bg-paper py-12 px-6 text-center transition-colors cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-white border border-paper-line flex items-center justify-center text-cinema-accent mb-3">
                  <ImagePlus className="w-6 h-6" />
                </div>
                <span className="font-display text-sm sm:text-base font-bold text-ink">
                  {isPreprocessing
                    ? t('Memproses gambar...', 'Processing image...')
                    : t('Klik untuk Unggah atau Tarik Gambar ke Sini', 'Click to Upload or Drag an Image Here')}
                </span>
                <span className="mt-1.5 text-xs text-ink-secondary max-w-xs leading-relaxed">
                  {t('Atau langsung tekan ', 'Or press ')}
                  <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink border border-paper-line">
                    Ctrl+V
                  </kbd>
                  {t(
                    ' untuk menempel screenshot/gambar dari clipboard (PNG, JPG, WEBP, AVIF · maks 15 MB).',
                    ' to paste an image directly from your clipboard (PNG, JPG, WEBP, AVIF · max 15 MB).'
                  )}
                </span>
              </button>
            ) : (
              <>
                {/* Uploaded Image Preview */}
                <div className="relative overflow-hidden rounded-xl border border-paper-line bg-paper-subtle">
                  <img
                    src={previewUrl}
                    alt={fileName}
                    className="w-full max-h-88 object-contain mx-auto"
                  />
                  {originalDims && (
                    <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-ink/85 px-2 py-0.5 text-[11px] font-mono font-semibold text-paper backdrop-blur-xs">
                        {originalDims.w}×{originalDims.h} · {aspectRatio}
                      </span>
                      {savingsPercent !== null && savingsPercent > 0 && (
                        <span className="rounded-md bg-emerald-800/90 px-2 py-0.5 text-[11px] font-mono font-semibold text-white backdrop-blur-xs">
                          WebP −{savingsPercent}%
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* 5 Dominant HEX Colors */}
                {dominantColors && (
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Palette className="w-3.5 h-3.5 text-cinema-accent" />
                      {t('5 Warna Dominan Foto (Klik untuk Salin HEX)', '5 Dominant Colors (Click to Copy HEX)')}
                    </span>
                    <div className="grid grid-cols-5 gap-2">
                      {dominantColors.map((hex, idx) => {
                        const isCopied = copiedHex === hex;
                        return (
                          <button
                            key={`${hex}-${idx}`}
                            type="button"
                            onClick={() => void handleCopyHex(hex)}
                            className="group flex flex-col items-center rounded-lg border border-paper-line bg-paper p-1.5 hover:border-cinema-accent transition-colors cursor-pointer"
                          >
                            <span
                              className="w-full h-7 rounded-md border border-black/10"
                              style={{ backgroundColor: hex }}
                            />
                            <span className="mt-1 font-mono text-[10px] font-semibold text-ink group-hover:text-cinema-accent">
                              {isCopied ? '✓ OK' : hex}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Single Clear Analyze CTA */}
                <button
                  type="button"
                  disabled={isDecoding || isPreprocessing}
                  onClick={() => void handleRunDecode()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-ink hover:bg-ink/90 disabled:opacity-60 px-4 py-3 text-sm font-semibold text-paper transition-colors cursor-pointer"
                >
                  {isDecoding ? (
                    <span className="animate-pulse">
                      {t(
                        'Menganalisis Detail Gambar Secara Presisi...',
                        'Analyzing Image Details...'
                      )}
                    </span>
                  ) : (
                    <>
                      <ScanEye className="w-4 h-4 text-cinema-accent" />
                      <span>
                        {isCachedReady
                          ? t('Tampilkan Ulang Prompt (Cache · 0 Kredit)', 'Reload Prompt (Cached · 0 Credits)')
                          : t('Buat Prompt dari Gambar Ini · 1 Kredit', 'Generate Prompt from Image · 1 Credit')}
                      </span>
                    </>
                  )}
                </button>

                {lastDecodeMeta && (
                  <div className="space-y-1 text-center">
                    <p className="text-[11px] text-ink-secondary">
                      {lastDecodeMeta.cacheHit
                        ? t(
                            '✓ Dimuat dari cache (0 Kredit terpakai)',
                            '✓ Loaded from cache (0 credits charged)'
                          )
                        : t(
                            `✓ Dianalisis selesai (-${lastDecodeMeta.creditsCharged} Kredit)`,
                            `✓ Analysis complete (-${lastDecodeMeta.creditsCharged} credit)`
                          )}
                    </p>
                    {decodedLayers?.clip_interrogator ? (
                      <p className="text-[11px] font-semibold text-emerald-800">
                        {t(
                          '✓ Mode Hybrid Aktif: Vision 1:1 + CLIP Interrogator',
                          '✓ Hybrid Active: Vision 1:1 + CLIP Interrogator'
                        )}
                      </p>
                    ) : (
                      lastDecodeMeta.hybridStatus === 'vision_only_missing_replicate_token' && (
                        <p className="text-[11px] text-ink-muted">
                          {t(
                            'Vision 1:1 Aktif · Tambahkan REPLICATE_API_TOKEN di Vercel untuk mengaktifkan CLIP Interrogator',
                            'Vision 1:1 Active · Set REPLICATE_API_TOKEN in Vercel to enable CLIP Interrogator'
                          )}
                        </p>
                      )
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* ── RIGHT PANEL: Clean Empty State OR Simplified Prompt Output (7 cols) ── */}
        <div className="xl:col-span-7 space-y-4">
          {!compiled || !decodedLayers ? (
            <div className="rounded-xl border border-paper-line bg-white p-8 sm:p-12 text-center space-y-3">
              <div className="w-11 h-11 rounded-xl bg-paper border border-paper-line flex items-center justify-center text-ink-muted mx-auto">
                <Sparkles className="w-5 h-5 text-cinema-accent" />
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-ink">
                {previewUrl
                  ? t(
                      'Gambar Siap Dianalisis',
                      'Image Ready to Analyze'
                    )
                  : t(
                      'Hasil Prompt Akan Muncul di Sini',
                      'Your Generated Prompt Will Appear Here'
                    )}
              </h2>
              <p className="text-xs sm:text-sm text-ink-secondary max-w-md mx-auto leading-relaxed">
                {previewUrl
                  ? t(
                      'Klik tombol "Buat Prompt dari Gambar Ini · 1 Kredit" di sebelah kiri untuk membaca pose, posisi objek, pakaian/produk, teks, warna, dan pencahayaan asli secara presisi.',
                      'Click "Generate Prompt from Image · 1 Credit" on the left to extract an accurate 1:1 prompt.'
                    )
                  : t(
                      'Unggah foto produk, potret wajah, ilustrasi, atau screenshot di kolom kiri terlebih dahulu untuk mendapatkan Prompt Gambar, Prompt Video 10 Detik, dan JSON.',
                      'Upload a product photo, portrait, illustration, or screenshot on the left first.'
                    )}
              </p>
            </div>
          ) : (
            <>
              {/* Output Format Tabs + Simple Intuitive Parameters */}
              <div className="rounded-xl border border-paper-line bg-white p-4 sm:p-5 space-y-4">
                {/* 3 Simple Format Tabs + Copy/Download */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper-line pb-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        {
                          id: 'image_prompt',
                          labelId: 'Prompt Gambar (Hybrid 1:1)',
                          labelEn: 'Image Prompt (Hybrid 1:1)',
                        },
                        {
                          id: 'clip_tags',
                          labelId: 'CLIP Interrogator',
                          labelEn: 'CLIP Interrogator',
                        },
                        {
                          id: 'video_prompt',
                          labelId: 'Prompt Video (10 Detik)',
                          labelEn: 'Video Prompt (10s)',
                        },
                        {
                          id: 'json',
                          labelId: 'Format JSON',
                          labelEn: 'JSON Format',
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
                      className="inline-flex items-center gap-1.5 rounded-lg bg-ink hover:bg-ink/90 px-3.5 py-1.5 text-xs font-semibold text-paper transition-colors cursor-pointer"
                    >
                      {copiedPrompt ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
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
                      title={t('Unduh file JSON', 'Download JSON')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-paper hover:bg-paper-subtle border border-paper-line px-2.5 py-1.5 text-xs font-semibold text-ink transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-ink-secondary" />
                      <span>.json</span>
                    </button>
                  </div>
                </div>

                {/* Simplified Optional Parameters (Only Aspect Ratio + Video Camera Motion when on Video Tab) */}
                <div className="flex flex-wrap items-end gap-3 rounded-xl bg-paper border border-paper-line p-3">
                  <label className="space-y-1 flex-1 min-w-44">
                    <span className="block text-[11px] font-semibold text-ink-secondary">
                      {t('Rasio Output', 'Output Aspect Ratio')}
                    </span>
                    <select
                      value={overrides.aspectRatio}
                      onChange={(e) =>
                        setOverrides((prev) => ({
                          ...prev,
                          aspectRatio: e.target.value as AspectRatioOverride,
                        }))
                      }
                      className="w-full rounded-lg border border-paper-line bg-white px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-cinema-accent cursor-pointer"
                    >
                      <option value="keep">
                        {t(
                          `Sesuai Gambar Asli (${aspectRatio})`,
                          `Match Original (${aspectRatio})`
                        )}
                      </option>
                      <option value="9:16">9:16 Vertikal (TikTok / Reels / Shorts)</option>
                      <option value="16:9">16:9 Lanskap (YouTube / Layar Lebar)</option>
                      <option value="1:1">1:1 Persegi (Feed / Katalog)</option>
                      <option value="4:5">4:5 Potret (Instagram Feed)</option>
                    </select>
                  </label>

                  {activeTab === 'video_prompt' && (
                    <label className="space-y-1 flex-1 min-w-48">
                      <span className="block text-[11px] font-semibold text-ink-secondary">
                        {t('Gerakan Kamera Video', 'Video Camera Motion')}
                      </span>
                      <select
                        value={overrides.cameraMotion}
                        onChange={(e) =>
                          setOverrides((prev) => ({
                            ...prev,
                            cameraMotion: e.target.value as CameraMotionOverride,
                          }))
                        }
                        className="w-full rounded-lg border border-paper-line bg-white px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-cinema-accent cursor-pointer"
                      >
                        <option value="keep">
                          {t('Otomatis Natural Sesuai Gambar', 'Auto Natural Motion')}
                        </option>
                        <option value="static_tripod">
                          {t('Diam Stabil (Tripod)', 'Static Tripod')}
                        </option>
                        <option value="slow_push_in">
                          {t('Maju Perlahan (Zoom Halus)', 'Slow Push-In')}
                        </option>
                        <option value="pan_horizontal">
                          {t('Geser Samping Halus (Panning)', 'Smooth Lateral Pan')}
                        </option>
                        <option value="handheld_doc">
                          {t('Rekaman Tangan Natural (Vlog/POV)', 'Natural Handheld')}
                        </option>
                      </select>
                    </label>
                  )}

                  {compiled.activeOverrideCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setOverrides({ ...DEFAULT_REMIX_OVERRIDES })}
                      className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-cinema-accent hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('Reset ke Asli', 'Reset')}</span>
                    </button>
                  )}
                </div>

                {/* Compiled Prompt Text Box */}
                <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl border border-paper-line bg-paper p-4 font-mono text-xs leading-relaxed text-ink">
                  {renderHighlightedPrompt(activePromptText, compiled.highlightedClauses)}
                </pre>

                {/* Note for 95-99% Identical Regeneration */}
                <p className="text-[11px] text-ink-secondary leading-relaxed">
                  {t(
                    'Tips akurasi maksimal: Agar wajah atau produk tetap identik 1:1 saat di-generate ulang, gunakan tombol di bawah (otomatis melampirkan foto asli + prompt ini sekaligus).',
                    'Pro tip: For 1:1 subject/product identity preservation, use the buttons below to attach both your original reference image and this prompt together.'
                  )}
                </p>

                {/* Handoff Buttons */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 border-t border-paper-line">
                  <button
                    type="button"
                    onClick={handleSendToAiImageTools}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-paper-line bg-paper hover:bg-paper-subtle px-3.5 py-2.5 text-xs font-semibold text-ink transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-cinema-accent" />
                    <span>{t('Gunakan di AI Image Tools', 'Use in AI Image Tools')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenInIdeaStudio}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cinema-accent hover:bg-cinema-accent/90 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
                  >
                    <span>
                      {t(
                        'Buka di Storyboard Studio (+ Lampirkan Foto) →',
                        'Open in Storyboard Studio (+ Photo) →'
                      )}
                    </span>
                  </button>
                </div>
              </div>

              {/* Single Optional Collapsible Panel to View/Edit Decoded Details */}
              <div className="rounded-xl border border-paper-line bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowLayerDetails((v) => !v)}
                  className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-paper/60 transition-colors cursor-pointer"
                >
                  <div>
                    <span className="font-display text-xs sm:text-sm font-bold text-ink block">
                      {t(
                        'Lihat / Edit Rincian Hasil Baca Gambar (Opsional)',
                        'View / Edit Extracted Visual Details (Optional)'
                      )}
                    </span>
                    <span className="text-[11px] text-ink-secondary">
                      {t(
                        'Sesuaikan detail subjek, warna, sudut kamera, atau latar secara manual bila diperlukan.',
                        'Manually refine subject, colors, camera angle, or background details if needed.'
                      )}
                    </span>
                  </div>
                  {showLayerDetails ? (
                    <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
                  )}
                </button>

                {showLayerDetails && (
                  <div className="p-4 sm:p-5 border-t border-paper-line bg-paper space-y-3">
                    {(
                      [
                        {
                          key: 'scene_summary',
                          labelId: 'Ringkasan Gambar & Jenis Visual',
                          labelEn: 'Overview & Medium',
                          rows: 2,
                        },
                        {
                          key: 'subject_and_styling',
                          labelId: 'Subjek, Pose, Pakaian / Produk & Teks Terbaca',
                          labelEn: 'Subject, Pose, Styling & Visible Text',
                          rows: 3,
                        },
                        {
                          key: 'composition_and_environment',
                          labelId: 'Tata Letak Posisi & Latar Belakang',
                          labelEn: 'Spatial Layout & Background',
                          rows: 2,
                        },
                        {
                          key: 'camera_and_optics',
                          labelId: 'Sudut Kamera & Jarak Pengambilan',
                          labelEn: 'Camera Angle & Framing',
                          rows: 2,
                        },
                        {
                          key: 'lighting_and_atmosphere',
                          labelId: 'Pencahayaan & Bayangan',
                          labelEn: 'Lighting & Shadows',
                          rows: 2,
                        },
                        {
                          key: 'color_and_film_stock',
                          labelId: 'Warna & Karakter Visual',
                          labelEn: 'Colors & Visual Finish',
                          rows: 2,
                        },
                      ] as const
                    ).map((field) => (
                      <label key={field.key} className="block space-y-1">
                        <span className="text-xs font-semibold text-ink">
                          {lang === 'id' ? field.labelId : field.labelEn}
                        </span>
                        <textarea
                          rows={field.rows}
                          value={decodedLayers[field.key]}
                          onChange={(e) =>
                            setDecodedLayers((prev) =>
                              prev ? { ...prev, [field.key]: e.target.value } : prev
                            )
                          }
                          className="w-full resize-y rounded-lg border border-paper-line bg-white p-2.5 text-xs leading-relaxed text-ink outline-none focus:border-cinema-accent"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
