import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/stores/project-store';
import { useSubscriptionStore, isPaidTier } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';
import { useRegisterActiveRenderTask } from '@/stores/navigation-guard-store';
import { BentoTile, Button, Badge, Modal, Select } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { VISUAL_STYLES, getVisualStyleById } from '@/lib/visual-styles-catalog';
import { getCategoryById } from '@/context-engine';
import {
  applyDurationToProject,
  applyVoiceoverModeToVideoJson,
  applyVisualStyleToProject,
  exportProductionSheetMarkdown,
  generateStoryboardImageJson,
  generateStoryboardNaturalPrompt,
  generateStoryboardVideoJson,
  shouldIncludeVoiceoverInVideo,
  validateStoryboardPackage,
} from '@/lib/prompt-compiler';
import {
  buildPanelTimelineSpec,
  formatDurationPreset,
  parseDurationSeconds,
  synchronizeVideoJsonDuration,
} from '@/lib/flowstoryboard/video-duration.mjs';
import {
  developStoryFromIdea,
  renderStoryboardImageForProject,
} from '@/lib/ai-generator';
import { compressDataUrlForMaxDim } from '@/lib/image-compress';
import {
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Lock,
  Mic,
  RotateCcw,
  RotateCw,
  Sparkles,
  UserCheck,
  VolumeX,
  ZoomIn,
} from 'lucide-react';
import type {
  ContentIdea,
  DurationRange,
  StoryboardImagePromptJSON,
  StoryboardVideoPromptJSON,
  VisualStyle,
} from '@/types';

// Keep lossless PNG in session RAM ONLY for the single active project so downloads stay 100% crisp
const activeSessionLosslessPng = new Map<string, string>();

export function setSessionStoryboardLosslessPng(projectId: string, dataUrl: string) {
  activeSessionLosslessPng.clear();
  if (projectId && dataUrl) {
    activeSessionLosslessPng.set(projectId, dataUrl);
  }
}

export function clearSessionStoryboardLosslessPngExcept(keepProjectId?: string) {
  for (const key of Array.from(activeSessionLosslessPng.keys())) {
    if (key !== keepProjectId) {
      activeSessionLosslessPng.delete(key);
    }
  }
}

const QUICK_DURATION_OPTIONS: Array<{ value: DurationRange; label: string }> = [
  { value: '5s', label: '5 Detik' },
  { value: '10s', label: '10 Detik' },
  { value: '15s', label: '15 Detik' },
  { value: '30s', label: '30 Detik' },
  { value: '60s', label: '60 Detik' },
  { value: '90s', label: '90 Detik' },
  { value: '1-3min', label: '120 Detik' },
];

interface StoryboardResultPanelProps {
  isVisualBundleEnabled?: boolean;
  onStartNewTopic?: () => void;
}

export const StoryboardResultPanel: React.FC<StoryboardResultPanelProps> = ({
  isVisualBundleEnabled,
  onStartNewTopic,
}) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language, t } = useLanguageStore();
  const currentProject = useProjectStore((s) => s.currentProject);
  const { subscription, hasSufficientCredits, deductCredits, incrementStoryboardCount } =
    useSubscriptionStore();
  const isPaid = isPaidTier(subscription.tier);

  const [activeTab, setActiveTab] = useState<'image_json' | 'video_json' | 'panels_id'>('image_json');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [isReRenderingImage, setIsReRenderingImage] = useState(false);
  const [isRegeneratingBundle, setIsRegeneratingBundle] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  useRegisterActiveRenderTask(
    'storyboard-result-panel-render',
    isReRenderingImage || isRegeneratingBundle,
    isRegeneratingBundle
      ? 'Menyusun ulang storyboard & gambar bundel...'
      : 'Merender ulang gambar visual storyboard...',
    isRegeneratingBundle
      ? 'Regenerating storyboard & image bundle...'
      : 'Re-rendering storyboard image...'
  );

  // Purge stale cached PNGs whenever active project changes
  useEffect(() => {
    const activeId = currentProject?.id;
    clearSessionStoryboardLosslessPngExcept(activeId);
    if (
      activeId &&
      !currentProject?.storyboardRenderedAt &&
      !currentProject?.storyboardRenderedImage
    ) {
      activeSessionLosslessPng.delete(activeId);
    }
    setRenderError(null);
  }, [
    currentProject?.id,
    currentProject?.storyboardRenderedAt,
    currentProject?.storyboardRenderedImage,
  ]);

  if (!currentProject || !currentProject.scenes || currentProject.scenes.length === 0) {
    return null;
  }

  const scenes = currentProject.scenes;
  const activeCategory =
    getCategoryById(currentProject.categoryId, language) ||
    getCategoryById(currentProject.categoryId);

  const rawImageJson: StoryboardImagePromptJSON =
    typeof currentProject.masterStoryboardImagePrompt === 'object' &&
    currentProject.masterStoryboardImagePrompt &&
    Array.isArray(currentProject.masterStoryboardImagePrompt.panels) &&
    currentProject.masterStoryboardImagePrompt.panels.length > 0
      ? currentProject.masterStoryboardImagePrompt
      : generateStoryboardImageJson(currentProject);

  const panelCount = rawImageJson.grid_layout?.total_panels || scenes.length || 8;
  const isPlaybook = panelCount === 8;
  const expectedDurationSec = parseDurationSeconds(
    currentProject.selectedIdea?.estimatedDuration ||
      (typeof currentProject.masterStoryboardVideoPrompt === 'object'
        ? currentProject.masterStoryboardVideoPrompt?.duration_seconds
        : undefined),
    isPlaybook ? 15 : 10
  );
  const activeDurationPreset = (formatDurationPreset(expectedDurationSec) || '15s') as DurationRange;
  const timelineSpec = buildPanelTimelineSpec(expectedDurationSec, panelCount);

  const masterImageJson: StoryboardImagePromptJSON = isPlaybook
    ? {
        ...rawImageJson,
        panels: rawImageJson.panels.map((p, idx) => ({
          ...p,
          time_hint: `${(timelineSpec.panelSeconds[idx] ?? expectedDurationSec / 8).toFixed(1)}s`,
        })),
      }
    : rawImageJson;

  const rawVideoJson: StoryboardVideoPromptJSON =
    typeof currentProject.masterStoryboardVideoPrompt === 'object' &&
    currentProject.masterStoryboardVideoPrompt &&
    Array.isArray(currentProject.masterStoryboardVideoPrompt.timeline) &&
    currentProject.masterStoryboardVideoPrompt.timeline.length > 0
      ? currentProject.masterStoryboardVideoPrompt
      : generateStoryboardVideoJson(currentProject, masterImageJson);

  const masterVideoJson: StoryboardVideoPromptJSON = synchronizeVideoJsonDuration(
    rawVideoJson,
    expectedDurationSec,
    panelCount
  );

  const naturalImagePrompt = generateStoryboardNaturalPrompt(currentProject);
  const activeVisualStyle = (currentProject.selectedIdea?.visualStyle ||
    currentProject.contextProfile?.visualStyle ||
    'cinematic_realistic') as VisualStyle;
  const includeVo = shouldIncludeVoiceoverInVideo(currentProject);

  const activeStoryboardImage =
    currentProject.id &&
    (currentProject.storyboardRenderedAt || currentProject.storyboardRenderedImage)
      ? activeSessionLosslessPng.get(currentProject.id) || currentProject.storyboardRenderedImage
      : undefined;

  const activeModelRefImg =
    currentProject.modelReferenceImage ||
    currentProject.selectedIdea?.modelReferenceImage ||
    currentProject.characters?.[0]?.photoReference ||
    undefined;
  const activeProductRefImg =
    currentProject.productReferenceImage ||
    currentProject.selectedIdea?.productReferenceImage ||
    undefined;

  const effectiveBundleMode =
    isPaid &&
    (typeof isVisualBundleEnabled === 'boolean'
      ? isVisualBundleEnabled
      : Boolean(activeStoryboardImage || activeModelRefImg || activeProductRefImg));
  const regenerateCost = effectiveBundleMode ? 15 : 3;

  const copyWithFeedback = (key: string, text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast({
      type: 'success',
      title: 'Tersalin ke Clipboard!',
      message: `${label} siap di-paste langsung ke generator AI pilihan Anda.`,
    });
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2200);
  };

  const handleQuickStyleChange = (nextStyle: VisualStyle) => {
    const patch = applyVisualStyleToProject(
      currentProject,
      nextStyle,
      currentProject.targetModel || 'universal-neutral'
    );
    useProjectStore.getState().updateCurrentProject(patch);
    showToast({
      type: 'success',
      title: 'Gaya Visual Prompt Diperbarui (0 Kredit)',
      message: `Prompt JSON disesuaikan ke "${getVisualStyleById(nextStyle).name}".`,
    });
  };

  const handleQuickDurationChange = (nextDuration: DurationRange) => {
    const patch = applyDurationToProject(currentProject, nextDuration);
    useProjectStore.getState().updateCurrentProject(patch);
    const sec = parseDurationSeconds(nextDuration, 15);
    showToast({
      type: 'success',
      title: `Durasi Video Diperbarui ke ${sec} Detik (0 Kredit)`,
      message: `Timeline CODE BLOCK 2 & batas kata voiceover otomatis disinkronkan ke ${sec}.0 detik.`,
    });
  };

  const handleToggleVoiceover = () => {
    const nextVo = !includeVo;
    const updatedProject = { ...currentProject, includeVoiceoverInVideo: nextVo };
    const nextImageJson = generateStoryboardImageJson(updatedProject);
    const nextVideoJson = applyVoiceoverModeToVideoJson(masterVideoJson, updatedProject, nextVo);
    const nextReport = validateStoryboardPackage(nextImageJson, nextVideoJson);
    useProjectStore.getState().updateCurrentProject({
      includeVoiceoverInVideo: nextVo,
      masterStoryboardImagePrompt: nextImageJson,
      masterStoryboardVideoPrompt: nextVideoJson,
      storyboardValidationReport: nextReport,
    });
    showToast({
      type: 'info',
      title: nextVo ? 'Voiceover Diaktifkan (0 Kredit)' : 'Mode Tanpa Voiceover / ASMR (0 Kredit)',
      message: nextVo
        ? 'Kalimat voiceover natural disertakan kembali ke CODE BLOCK 2.'
        : 'Seluruh narasi suara dihapus; video fokus pada gerak visual & SFX lingkungan.',
    });
  };

  const handleDownloadImage = () => {
    if (!activeStoryboardImage) return;
    const slug = (currentProject.name || 'fixprom_storyboard')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const isPng = activeStoryboardImage.startsWith('data:image/png');
    const a = document.createElement('a');
    a.href = activeStoryboardImage;
    a.download = `${slug || 'storyboard'}_${panelCount}panel.${isPng ? 'png' : 'jpg'}`;
    a.click();
  };

  const handleDownloadMarkdown = () => {
    const md = exportProductionSheetMarkdown(currentProject);
    const slug = (currentProject.name || 'fixprom_storyboard')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'storyboard'}_naskah.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReRenderImageOnly = async () => {
    if (!isPaid) {
      showToast({
        type: 'warning',
        title: 'Khusus Creator Pro & Studio',
        message:
          'Render Gambar Storyboard Langsung tersedia di Creator Pro & Studio Business. Prompt JSON di sebelah kanan tetap bebas Anda salin!',
      });
      navigate('/pricing');
      return;
    }

    if (!hasSufficientCredits(15)) {
      showToast({
        type: 'warning',
        title: 'Saldo Kredit Tidak Mencukupi',
        message: 'Render ulang gambar storyboard membutuhkan 15 Kredit AI.',
      });
      navigate('/pricing');
      return;
    }

    setIsReRenderingImage(true);
    setRenderError(null);
    try {
      const rendered = await renderStoryboardImageForProject({
        imagePromptJson: masterImageJson,
        scenes,
        categoryId: currentProject.categoryId,
        aspectRatio: masterImageJson.aspect_ratio,
        quality: 'medium',
        modelImage: activeModelRefImg,
        productImage: activeProductRefImg,
        referenceLockMode: currentProject.referenceLockMode,
        productBrandName: currentProject.selectedIdea?.productBrandName || '',
        cameraMode: currentProject.cameraMode || currentProject.selectedIdea?.cameraMode || 'auto',
        timeTravelLocationId:
          currentProject.categoryId === 'time-travel'
            ? currentProject.timeTravelLocationId || currentProject.selectedIdea?.timeTravelLocationId
            : undefined,
      });

      setSessionStoryboardLosslessPng(currentProject.id, rendered.imageDataUrl);
      const compactImg = await compressDataUrlForMaxDim(rendered.imageDataUrl, 1408, 0.88);
      useProjectStore.getState().updateCurrentProject({
        storyboardRenderedImage: compactImg,
        storyboardRenderedAt: new Date().toISOString(),
        storyboardRenderedModel: rendered.modelUsed,
        storyboardRenderedSize: rendered.size,
      });

      await deductCredits(15, 'storyboard_render_medium');
      showToast({
        type: 'success',
        title: 'Gambar Storyboard Berhasil Dirender!',
        message: `${rendered.panelCount}-Panel Storyboard selesai dirender. (-15 Kredit AI)`,
      });
    } catch (err: any) {
      const msg = err?.message || 'Gagal merender gambar storyboard.';
      setRenderError(msg);
      showToast({ type: 'error', title: 'Gagal Render Gambar', message: msg });
    } finally {
      setIsReRenderingImage(false);
    }
  };

  const handleRegenerateFullBundle = async () => {
    if (!hasSufficientCredits(regenerateCost)) {
      showToast({
        type: 'warning',
        title: 'Saldo Kredit Tidak Mencukupi',
        message: `Dibutuhkan ${regenerateCost} Kredit AI untuk membuat ulang storyboard.`,
      });
      navigate('/pricing');
      return;
    }

    const fallbackIdea: ContentIdea = currentProject.selectedIdea || {
      id: `idea_${Date.now()}`,
      title: currentProject.name,
      hook: scenes[0]?.summary || currentProject.name,
      premise: currentProject.worldBible?.description || currentProject.name,
      synopsis: scenes.map((s) => s.summary).join(' '),
      storyBeats: scenes.map((s) => s.summary),
      conflict: 'Dinamika utama cerita',
      ending: scenes[scenes.length - 1]?.summary || 'Penutup cerita',
      estimatedDuration: activeDurationPreset,
      visualStyle: activeVisualStyle,
      suggestedLocation: currentProject.worldBible?.name || 'Lokasi cerita',
      localizationNotes: 'Bahasa Indonesia natural',
      creativeRationale: 'High retention',
      categoryId: currentProject.categoryId,
      saved: false,
      createdAt: new Date().toISOString(),
    };

    setIsRegeneratingBundle(true);
    setRenderError(null);
    try {
      const activeDialogLang =
        currentProject.contextProfile?.dialogLanguage ||
        (currentProject.includeVoiceoverInVideo === false ? 'none' : 'indonesian');
      const activeIncludeVo = shouldIncludeVoiceoverInVideo(currentProject);
      const activeDialogueMode =
        currentProject.dialogueMode || fallbackIdea.dialogueMode || 'auto';

      const developed = await developStoryFromIdea(
        fallbackIdea,
        panelCount,
        currentProject.targetModel || fallbackIdea.targetModel || 'universal-neutral',
        activeDialogLang,
        {
          platform: currentProject.platform || fallbackIdea.platform,
          visualStyle: activeVisualStyle,
          duration: activeDurationPreset,
          storyboardType: fallbackIdea.storyboardType,
          productBrandName: fallbackIdea.productBrandName,
          targetModel: currentProject.targetModel || fallbackIdea.targetModel || 'universal-neutral',
          creativeFramework: currentProject.creativeFramework || fallbackIdea.creativeFramework,
          hookStyle: currentProject.hookStyle || fallbackIdea.hookStyle,
          globalGuidance: currentProject.globalGuidance || fallbackIdea.globalGuidance,
          includeVoiceoverInVideo: activeIncludeVo,
          dialogueMode: activeDialogueMode,
          modelImage: effectiveBundleMode ? activeModelRefImg : undefined,
          productImage: effectiveBundleMode ? activeProductRefImg : undefined,
          referenceLockMode: currentProject.referenceLockMode,
          cameraMode: currentProject.cameraMode || fallbackIdea.cameraMode,
          timeTravelLocationId:
            currentProject.categoryId === 'time-travel'
              ? currentProject.timeTravelLocationId || fallbackIdea.timeTravelLocationId
              : undefined,
          bundleImageRender: effectiveBundleMode,
        }
      );

      let compactRenderedImg: string | undefined;
      let renderedAtIso: string | undefined;
      let renderedModelName: string | undefined;
      let renderedCanvasSize: string | undefined;

      if (effectiveBundleMode && developed.includedImageRender !== false) {
        try {
          const rendered = await renderStoryboardImageForProject({
            imagePromptJson: developed.imagePromptJson,
            scenes: developed.scenes,
            categoryId: currentProject.categoryId,
            aspectRatio: developed.imagePromptJson.aspect_ratio,
            quality: 'medium',
            modelImage: activeModelRefImg,
            productImage: activeProductRefImg,
            referenceLockMode: currentProject.referenceLockMode,
            productBrandName: fallbackIdea.productBrandName || '',
            cameraMode: currentProject.cameraMode || fallbackIdea.cameraMode || 'auto',
            timeTravelLocationId:
              currentProject.categoryId === 'time-travel'
                ? currentProject.timeTravelLocationId || fallbackIdea.timeTravelLocationId
                : undefined,
            bundleRenderToken: developed.bundleRenderToken,
          });
          setSessionStoryboardLosslessPng(currentProject.id, rendered.imageDataUrl);
          compactRenderedImg = await compressDataUrlForMaxDim(rendered.imageDataUrl, 1408, 0.88);
          renderedAtIso = new Date().toISOString();
          renderedModelName = rendered.modelUsed;
          renderedCanvasSize = rendered.size;
        } catch (imgErr: any) {
          setRenderError(
            imgErr?.message ||
              'Naskah & JSON berhasil diperbarui, namun render gambar gagal sementara. Silakan klik Render Ulang Gambar.'
          );
        }
      }

      useProjectStore.getState().updateCurrentProject({
        status: 'completed',
        characters: developed.characters,
        worldBible: developed.worldBible,
        scenes: developed.scenes,
        masterStoryboardImagePrompt: developed.imagePromptJson,
        masterStoryboardVideoPrompt: developed.videoPromptJson,
        storyboardPlanSummary: developed.planSummary,
        storyboardValidationReport: developed.validationReport,
        publishingPack: developed.publishingPack,
        storyboardRenderedImage: compactRenderedImg,
        storyboardRenderedAt: renderedAtIso,
        storyboardRenderedModel: renderedModelName,
        storyboardRenderedSize: renderedCanvasSize,
        pendingAutoStoryboardRender: false,
        pendingStoryboardBundleToken: undefined,
      });

      incrementStoryboardCount();
      await deductCredits(
        regenerateCost,
        effectiveBundleMode ? 'regenerate_storyboard_bundle' : 'regenerate_storyboard'
      );

      showToast({
        type: 'success',
        title: effectiveBundleMode
          ? 'Gambar Storyboard & Prompt JSON Diperbarui!'
          : 'Naskah & Prompt JSON Diperbarui!',
        message: `${panelCount} panel selesai dibuat ulang. (-${regenerateCost} Kredit AI)`,
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Membuat Ulang Storyboard',
        message: err?.message || 'Terjadi gangguan jaringan.',
      });
    } finally {
      setIsRegeneratingBundle(false);
    }
  };

  const voScriptCleanText =
    (masterVideoJson.audio_design?.voiceover?.lines || [])
      .map((ln, idx) => `${idx + 1}. [${ln.time}] "${ln.line}"`)
      .join('\n') || 'Mode Tanpa Voiceover (Murni Visual & SFX)';

  return (
    <section className="space-y-4 pt-2 animate-fade-in">
      <BentoTile className="p-4 sm:p-6 space-y-5 border-ink/25 bg-white">
        {/* Top Result Header & Quick 0-Credit Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-paper-line">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-ink text-paper font-mono text-[11px] font-bold uppercase tracking-wider">
                Hasil Storyboard Siap Pakai
              </span>
              <h3 className="font-display text-lg font-bold text-ink">{currentProject.name}</h3>
              <Badge variant="amber">
                {panelCount} Panel ({isPlaybook ? 'Grid 2×4' : 'Grid 3×3'})
              </Badge>
              <Badge variant="blue">{masterImageJson.aspect_ratio}</Badge>
              {activeCategory && <Badge variant="zinc">{activeCategory.name}</Badge>}
            </div>
            <p className="text-xs text-ink-secondary">
              {t(
                'Gambar storyboard visual dan kode Prompt JSON (Gambar & Video) siap diunduh atau langsung di-copy paste ke generator AI lain.',
                'Your rendered storyboard image and copy-paste JSON prompts (Image & Video) are ready below.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onStartNewTopic && (
              <Button
                variant="ink"
                size="sm"
                icon={<RotateCcw className="w-3.5 h-3.5 text-paper" />}
                onClick={onStartNewTopic}
              >
                {t('Topik Baru / Reset', 'New Topic / Reset')}
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              loading={isRegeneratingBundle}
              icon={<RotateCw className="w-3.5 h-3.5 text-cinema-accent" />}
              onClick={() => void handleRegenerateFullBundle()}
            >
              {effectiveBundleMode
                ? `Buat Ulang Storyboard + Gambar (${regenerateCost} Kredit)`
                : `Buat Ulang Storyboard JSON (${regenerateCost} Kredit)`}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={handleDownloadMarkdown}
            >
              Unduh Naskah (.md)
            </Button>
          </div>
        </div>

        {/* Instant 0-Credit Sync Bar (Visual Style, Duration, Voiceover) */}
        <div className="p-3 rounded-xl bg-paper border border-paper-line flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
            <Select
              label="Ubah Gaya Visual Prompt JSON (0 Kredit)"
              value={activeVisualStyle}
              onChange={(e) => handleQuickStyleChange(e.target.value as VisualStyle)}
              options={VISUAL_STYLES.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.category})`,
              }))}
            />
            <Select
              label="Durasi Video & Pacing Voiceover (0 Kredit)"
              value={activeDurationPreset}
              onChange={(e) => handleQuickDurationChange(e.target.value as DurationRange)}
              options={QUICK_DURATION_OPTIONS}
            />
          </div>

          <div className="flex items-center gap-2 self-start lg:self-end">
            <button
              type="button"
              onClick={handleToggleVoiceover}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                includeVo
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-white border-paper-line text-ink-secondary hover:text-ink'
              }`}
              title="Aktifkan atau matikan voiceover pada Prompt Video JSON (0 Kredit)"
            >
              {includeVo ? (
                <>
                  <Mic className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Voiceover Aktif (0 Kredit)</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Tanpa Voiceover / ASMR (0 Kredit)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Side-by-Side Output: LEFT = Storyboard Image | RIGHT = Copy-Paste JSON Prompts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT (5 cols): Rendered Storyboard Contact Sheet Image */}
          <div className="lg:col-span-5 space-y-3">
            <div className="p-3.5 rounded-xl bg-paper border border-paper-line space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-cinema-accent shrink-0" />
                  <span>Gambar Storyboard ({panelCount} Panel)</span>
                </span>
                {activeModelRefImg && (
                  <Badge variant="emerald">
                    <UserCheck className="w-3 h-3 mr-1 inline" />
                    Wajah IMAGE_A Terkunci
                  </Badge>
                )}
              </div>

              {activeStoryboardImage ? (
                <div className="space-y-3">
                  <div
                    onClick={() => setZoomOpen(true)}
                    className="relative rounded-xl overflow-hidden bg-white border border-paper-line flex items-center justify-center cursor-zoom-in group"
                  >
                    <img
                      src={activeStoryboardImage}
                      alt={`Storyboard ${currentProject.name}`}
                      className="max-h-140 w-auto object-contain mx-auto"
                    />
                    <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-ink/85 text-paper text-xs font-medium flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Perbesar</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      variant="ink"
                      size="sm"
                      icon={<Download className="w-3.5 h-3.5 text-paper" />}
                      onClick={handleDownloadImage}
                    >
                      Unduh Gambar PNG
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<ZoomIn className="w-3.5 h-3.5 text-cinema-accent" />}
                      onClick={() => setZoomOpen(true)}
                    >
                      Layar Penuh
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={isReRenderingImage}
                      icon={<Sparkles className="w-3.5 h-3.5 text-cinema-accent" />}
                      onClick={() => void handleReRenderImageOnly()}
                    >
                      Render Ulang (15 Kredit)
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-xl bg-white border border-dashed border-[#c7bfb0] flex flex-col items-center justify-center text-center min-h-64 space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-paper border border-paper-line flex items-center justify-center">
                    <ImageIcon className="w-5 h-5 text-cinema-accent" />
                  </div>
                  <div className="space-y-1 max-w-xs">
                    <h4 className="font-display text-sm font-bold text-ink">
                      {isPaid
                        ? 'Gambar Storyboard Belum Tersimpan di Sesi Ini'
                        : 'Render Gambar Langsung (Creator Pro & Studio)'}
                    </h4>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {isPaid
                        ? 'Riwayat menyimpan ringkasan & JSON tanpa beban file gambar. Anda dapat langsung menyalin Prompt JSON di sebelah kanan (0 Kredit) atau klik Render Gambar di bawah.'
                        : 'Salin Prompt Gambar & Video JSON di sebelah kanan secara gratis ke generator AI lain, atau upgrade ke Creator Pro untuk merender gambar otomatis di sini.'}
                    </p>
                  </div>
                  {renderError && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                      {renderError}
                    </div>
                  )}
                  <Button
                    variant="ink"
                    size="sm"
                    loading={isReRenderingImage}
                    icon={
                      isPaid ? (
                        <Sparkles className="w-3.5 h-3.5 text-paper" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-paper" />
                      )
                    }
                    onClick={() => void handleReRenderImageOnly()}
                  >
                    {isPaid
                      ? 'Render Gambar Storyboard (15 Kredit)'
                      : 'Buka Render Gambar di Creator Pro'}
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT (7 cols): Ready-to-Copy-Paste JSON Prompts (Image + Video + Panel Summary) */}
          <div className="lg:col-span-7 space-y-3">
            {/* Clean 3-Tab Bar */}
            <div className="flex items-center gap-1.5 flex-wrap p-1 rounded-xl bg-paper border border-paper-line">
              <button
                type="button"
                onClick={() => setActiveTab('image_json')}
                className={`flex-1 min-w-38 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'image_json'
                    ? 'bg-ink text-paper shadow-2xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                1. Prompt Gambar JSON (CODE BLOCK 1)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('video_json')}
                className={`flex-1 min-w-38 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'video_json'
                    ? 'bg-ink text-paper shadow-2xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                2. Prompt Video + VO JSON (CODE BLOCK 2)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('panels_id')}
                className={`flex-1 min-w-32 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'panels_id'
                    ? 'bg-ink text-paper shadow-2xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                3. Ringkasan {panelCount} Panel (ID)
              </button>
            </div>

            {activeTab === 'image_json' && (
              <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-ink">
                      Prompt Gambar Storyboard {panelCount}-Panel (Siap Copy-Paste)
                    </h4>
                    <p className="text-[11px] text-ink-secondary">
                      Tempel langsung ke Gemini, ChatGPT, Google Flow, Flux, atau Midjourney.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <Button
                      variant="ink"
                      size="sm"
                      icon={
                        copiedKey === 'img_json' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-paper" />
                        )
                      }
                      onClick={() =>
                        copyWithFeedback(
                          'img_json',
                          JSON.stringify(masterImageJson, null, 2),
                          'Prompt Gambar JSON (CODE BLOCK 1)'
                        )
                      }
                    >
                      {copiedKey === 'img_json' ? 'JSON Gambar Tersalin!' : 'Salin JSON Gambar'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={
                        copiedKey === 'img_nat' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )
                      }
                      onClick={() =>
                        copyWithFeedback(
                          'img_nat',
                          naturalImagePrompt,
                          'Prompt Gambar Teks Natural (Midjourney/Flux)'
                        )
                      }
                    >
                      {copiedKey === 'img_nat' ? 'Teks Tersalin!' : 'Salin Teks (Midjourney/Flux)'}
                    </Button>
                  </div>
                </div>

                <pre className="p-3.5 rounded-xl bg-[#161513] text-[#f3efe6] font-mono text-[11px] leading-relaxed overflow-x-auto max-h-120 overflow-y-auto border border-ink/20">
                  {JSON.stringify(masterImageJson, null, 2)}
                </pre>
              </div>
            )}

            {activeTab === 'video_json' && (
              <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-ink">
                      Prompt Image-to-Video &amp; Voiceover ({expectedDurationSec}.0 Detik)
                    </h4>
                    <p className="text-[11px] text-ink-secondary">
                      Gunakan bersama Gambar Storyboard di samping untuk merender video utuh di Veo / Flow / Kling / Seedance.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <Button
                      variant="ink"
                      size="sm"
                      icon={
                        copiedKey === 'vid_json' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-paper" />
                        )
                      }
                      onClick={() =>
                        copyWithFeedback(
                          'vid_json',
                          JSON.stringify(masterVideoJson, null, 2),
                          'Prompt Video JSON (CODE BLOCK 2)'
                        )
                      }
                    >
                      {copiedKey === 'vid_json' ? 'JSON Video Tersalin!' : 'Salin JSON Video'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={
                        copiedKey === 'vo_only' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Mic className="w-3.5 h-3.5 text-cinema-accent" />
                        )
                      }
                      onClick={() =>
                        copyWithFeedback('vo_only', voScriptCleanText, 'Naskah Voiceover TTS')
                      }
                    >
                      {copiedKey === 'vo_only' ? 'VO Tersalin!' : 'Salin Naskah Voiceover'}
                    </Button>
                  </div>
                </div>

                <pre className="p-3.5 rounded-xl bg-[#161513] text-[#f3efe6] font-mono text-[11px] leading-relaxed overflow-x-auto max-h-120 overflow-y-auto border border-ink/20">
                  {JSON.stringify(masterVideoJson, null, 2)}
                </pre>
              </div>
            )}

            {activeTab === 'panels_id' && (
              <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-2.5 max-h-135 overflow-y-auto">
                {scenes.map((scene, idx) => {
                  const slotTime = timelineSpec.slots[idx] || scene.timeHint || '';
                  const voLine =
                    masterVideoJson.audio_design?.voiceover?.lines?.find(
                      (l) => l.time === slotTime
                    )?.line || '';
                  return (
                    <div
                      key={scene.id || idx}
                      className="p-3 rounded-lg bg-white border border-paper-line space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-paper border border-paper-line font-mono text-[11px] font-bold text-cinema-accent">
                            Panel {idx + 1}
                          </span>
                          <span className="font-bold text-ink">{scene.beatTitle}</span>
                          {slotTime && (
                            <span className="font-mono text-[11px] text-ink-muted">{slotTime}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              copyWithFeedback(
                                `sc_img_${idx}`,
                                scene.imagePrompt,
                                `Prompt Gambar Panel ${idx + 1}`
                              )
                            }
                            className="px-2 py-1 rounded bg-paper hover:bg-paper-subtle border border-paper-line text-[11px] font-medium text-ink cursor-pointer"
                          >
                            {copiedKey === `sc_img_${idx}` ? '✓ Gambar' : 'Copy Gambar'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              copyWithFeedback(
                                `sc_vid_${idx}`,
                                scene.videoPrompt,
                                `Prompt Video Panel ${idx + 1}`
                              )
                            }
                            className="px-2 py-1 rounded bg-paper hover:bg-paper-subtle border border-paper-line text-[11px] font-medium text-ink cursor-pointer"
                          >
                            {copiedKey === `sc_vid_${idx}` ? '✓ Video' : 'Copy Video'}
                          </button>
                        </div>
                      </div>
                      <p className="text-ink-secondary leading-relaxed">{scene.summary}</p>
                      {includeVo && voLine && (
                        <p className="text-emerald-900 bg-emerald-50/70 border border-emerald-200/80 px-2.5 py-1 rounded-md font-medium">
                          <Film className="w-3 h-3 inline mr-1.5 text-emerald-700" />
                          VO: &ldquo;{voLine}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </BentoTile>

      {/* Lightbox Modal Perbesar Gambar Storyboard */}
      <Modal
        isOpen={zoomOpen && Boolean(activeStoryboardImage)}
        onClose={() => setZoomOpen(false)}
        title={`Storyboard ${panelCount}-Panel — ${currentProject.name}`}
        subtitle={`Dirender langsung di Fixprom (${currentProject.storyboardRenderedSize || masterImageJson.aspect_ratio})`}
        maxWidth="4xl"
      >
        {activeStoryboardImage && (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden bg-paper border border-paper-line flex items-center justify-center p-2">
              <img
                src={activeStoryboardImage}
                alt={`Full Storyboard ${currentProject.name}`}
                className="max-h-[78vh] w-auto object-contain mx-auto rounded-lg"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setZoomOpen(false)}>
                Tutup
              </Button>
              <Button
                variant="ink"
                size="sm"
                icon={<Download className="w-3.5 h-3.5 text-paper" />}
                onClick={handleDownloadImage}
              >
                Unduh Gambar PNG
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
};
