import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/stores/project-store';
import { useSubscriptionStore, canAccessVisualTools } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';
import { useRegisterActiveRenderTask } from '@/stores/navigation-guard-store';
import { BentoTile, Button, Badge, Modal, Select } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { VISUAL_STYLES, getVisualStyleById } from '@/lib/visual-styles-catalog';
import { MODEL_CAPABILITIES } from '@/lib/model-catalog';
import { getCategoryById } from '@/context-engine';
import {
  buildFinalPromptUsageTutorial,
  normalizeTutorialModelId,
} from '@/lib/flowstoryboard/video-generator-tutorials.mjs';
import {
  applyDurationToProject,
  applyVoiceoverModeToVideoJson,
  applyVisualStyleToProject,
  exportProductionSheetMarkdown,
  generateStoryboardImageJson,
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
import { formatTtsExportLine } from '@/lib/flowstoryboard/category-defaults.mjs';
import {
  developStoryFromIdea,
  renderStoryboardImageForProject,
} from '@/lib/ai-generator';
import {
  buildCharacterTurnaroundSheetPrompts,
  buildContinuousClipSegmentsPack,
  buildEpisodeStoryboardSnapshot,
  buildIndividualSceneVideoPromptsBatch,
  buildPreviousEpisodeBridgeContext,
  isEpisodicCategorySupported,
  isPrimaryMicrodramaCategory,
  normalizeMicrodramaCulturalStylePreset,
  normalizeSeriesBible,
  resolveEpisodeNarrativeRole,
} from '@/lib/flowstoryboard/microdrama-series-engine.mjs';
import {
  KEYFRAME_MORPH_MAX_SECONDS,
  buildKeyframeInterpolationSpec,
} from '@/lib/flowstoryboard/adaptive-panel-engine.mjs';
import { buildMicrodramaShootingScript } from '@/lib/flowstoryboard/microdrama-studio-rules.mjs';
import {
  downloadDataUrl,
  splitKeyframeSheetImage,
  splitStoryboardGridPanels,
} from '@/lib/keyframe-splitter';
import { compressDataUrlForMaxDim } from '@/lib/image-compress';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Lock,
  Mic,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
  UserCheck,
  VolumeX,
  ZoomIn,
} from 'lucide-react';
import type {
  ContentIdea,
  DurationRange,
  EpisodeStoryboardSnapshot,
  StoryboardImagePromptJSON,
  StoryboardVideoPromptJSON,
  VisualStyle,
} from '@/types';

// Keep lossless PNG in session RAM ONLY for the single active project so downloads stay 100% crisp
const activeSessionLosslessPng = new Map<string, string>();

export function setSessionStoryboardLosslessPng(
  projectId: string,
  dataUrl: string,
  episodeNumber?: number
) {
  if (!episodeNumber || episodeNumber <= 1) {
    activeSessionLosslessPng.clear();
  }
  if (projectId && dataUrl) {
    const key = episodeNumber && episodeNumber > 0 ? `${projectId}__ep_${episodeNumber}` : projectId;
    activeSessionLosslessPng.set(key, dataUrl);
    if (!episodeNumber || episodeNumber === 1) {
      activeSessionLosslessPng.set(projectId, dataUrl);
    }
  }
}

export function clearSessionStoryboardLosslessPngExcept(keepProjectId?: string) {
  for (const key of Array.from(activeSessionLosslessPng.keys())) {
    if (!keepProjectId || (key !== keepProjectId && !key.startsWith(`${keepProjectId}__ep_`))) {
      activeSessionLosslessPng.delete(key);
    }
  }
}

const QUICK_DURATION_OPTIONS: Array<{ value: DurationRange; label: string }> = [
  { value: '5s', label: '5 Detik' },
  { value: '8s', label: '8 Detik (Google Flow)' },
  { value: '10s', label: '10 Detik' },
  { value: '15s', label: '15 Detik' },
  { value: '30s', label: '30 Detik (4 Klip Sambung)' },
  { value: '60s', label: '60 Detik (8 Klip Sambung)' },
  { value: '90s', label: '90 Detik (12 Klip Sambung)' },
  { value: '1-3min', label: '120 Detik (15 Klip Sambung)' },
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
  const canRenderVisuals = canAccessVisualTools(subscription);

  const [activeTab, setActiveTab] = useState<
    'image_json' | 'video_json' | 'panels_id' | 'char_sheets_clips'
  >('image_json');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [isReRenderingImage, setIsReRenderingImage] = useState(false);
  const [isRegeneratingBundle, setIsRegeneratingBundle] = useState(false);
  const [generatingEpisodeNumber, setGeneratingEpisodeNumber] = useState<number | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [splittingKeyframe, setSplittingKeyframe] = useState<'start' | 'end' | null>(null);
  const [splittingGridPanel, setSplittingGridPanel] = useState<'panel1' | 'all' | null>(null);
  const [croppedGridPanels, setCroppedGridPanels] = useState<
    Array<{ panelNumber: number; dataUrl: string }>
  >([]);
  const [showMorphGuide, setShowMorphGuide] = useState(false);
  const [tutorialModelOverride, setTutorialModelOverride] = useState<string>('');

  useRegisterActiveRenderTask(
    'storyboard-result-panel-render',
    isReRenderingImage || isRegeneratingBundle || generatingEpisodeNumber !== null,
    generatingEpisodeNumber !== null
      ? `Menyusun Storyboard Episode ${generatingEpisodeNumber}...`
      : isRegeneratingBundle
      ? 'Menyusun ulang storyboard & gambar bundel...'
      : 'Merender ulang gambar visual storyboard...',
    generatingEpisodeNumber !== null
      ? `Generating Episode ${generatingEpisodeNumber} storyboard...`
      : isRegeneratingBundle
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
    setCroppedGridPanels([]);
    if (currentProject?.categoryId === 'affiliate-marketing') {
      setActiveTab('video_json');
    }
  }, [
    currentProject?.id,
    currentProject?.categoryId,
    currentProject?.storyboardRenderedAt,
    currentProject?.storyboardRenderedImage,
  ]);

  if (!currentProject || !currentProject.scenes || currentProject.scenes.length === 0) {
    return null;
  }

  const scenes = currentProject.scenes;
  const isAffiliateCategory = currentProject.categoryId === 'affiliate-marketing';
  const effectiveResultTab = isAffiliateCategory ? 'video_json' : activeTab;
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
  const isPlaybook = panelCount !== 9;
  const expectedDurationSec = parseDurationSeconds(
    currentProject.selectedIdea?.estimatedDuration ||
      (typeof currentProject.masterStoryboardVideoPrompt === 'object'
        ? currentProject.masterStoryboardVideoPrompt?.duration_seconds
        : undefined),
    isPlaybook ? 15 : 10
  );
  const activeDurationPreset = (formatDurationPreset(expectedDurationSec) || '15s') as DurationRange;
  const timelineSpec = buildPanelTimelineSpec(expectedDurationSec, panelCount, currentProject.categoryId);

  const masterImageJson: StoryboardImagePromptJSON = isPlaybook
    ? {
        ...rawImageJson,
        panels: rawImageJson.panels.map((p, idx) => ({
          ...p,
          time_hint: `${(timelineSpec.panelSeconds[idx] ?? expectedDurationSec / panelCount).toFixed(1)}s`,
        })),
      }
    : rawImageJson;

  const hasActiveMicrodramaScenes =
    currentProject.categoryId === 'microdrama' &&
    Array.isArray(currentProject.scenes) &&
    currentProject.scenes.length > 0;

  // Microdrama Codeblock 2 must be rebuilt from the active scene dialogue.
  // A saved timeline can have valid timestamps while containing audio from another story.
  const rawVideoJson: StoryboardVideoPromptJSON =
    hasActiveMicrodramaScenes
      ? generateStoryboardVideoJson(currentProject, masterImageJson)
      : typeof currentProject.masterStoryboardVideoPrompt === 'object' &&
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

  const activeVisualStyle = (currentProject.selectedIdea?.visualStyle ||
    currentProject.contextProfile?.visualStyle ||
    'cinematic_realistic') as VisualStyle;
  const includeVo = shouldIncludeVoiceoverInVideo(currentProject);

  const activeEpisodeNumber = Math.max(
    1,
    Number(currentProject.activeEpisodeNumber || currentProject.episodicConfig?.episodeNumber || 1)
  );
  const totalSeriesEpisodes = isEpisodicCategorySupported(currentProject.categoryId)
    ? Math.max(
        1,
        Number(
          currentProject.seriesBible?.totalEpisodes ||
            currentProject.episodicConfig?.totalEpisodes ||
            currentProject.selectedIdea?.seriesBible?.totalEpisodes ||
            1
        )
      )
    : 1;
  const isMultiEpisodeSeries = totalSeriesEpisodes > 1;
  const activeSeriesBible = isMultiEpisodeSeries
    ? normalizeSeriesBible(
        currentProject.seriesBible ||
          currentProject.selectedIdea?.seriesBible ||
          currentProject.episodicConfig?.seriesBible,
        {
          title: currentProject.selectedIdea?.title || currentProject.name,
          hook: currentProject.selectedIdea?.hook,
          premise: currentProject.selectedIdea?.premise,
          conflict: currentProject.selectedIdea?.conflict,
          ending: currentProject.selectedIdea?.ending,
          suggestedLocation: currentProject.selectedIdea?.suggestedLocation,
          totalEpisodes: totalSeriesEpisodes,
          tropeArchetype: currentProject.episodicConfig?.tropeArchetype || 'auto',
        }
      )
    : null;
  const activeEpisodeRole = resolveEpisodeNarrativeRole(activeEpisodeNumber, totalSeriesEpisodes);
  const microdramaShootingScript = hasActiveMicrodramaScenes
    ? buildMicrodramaShootingScript({
        title: currentProject.selectedIdea?.title || currentProject.name || '',
        seriesTitle: activeSeriesBible?.seriesTitle || '',
        episodeTitle:
          activeSeriesBible?.episodesOutline?.[activeEpisodeNumber - 1]?.title ||
          currentProject.selectedIdea?.title ||
          '',
        episodeNumber: activeEpisodeNumber,
        totalEpisodes: totalSeriesEpisodes,
        durationSeconds: expectedDurationSec,
        styleLabel: getVisualStyleById(activeVisualStyle).name,
        characters: currentProject.characters || [],
        scenes: currentProject.scenes || [],
        worldBible: currentProject.worldBible,
        culturalStylePreset: currentProject.episodicConfig?.culturalStylePreset || 'indonesia_modern',
        visualStyleId: activeVisualStyle,
        dialogLanguage: currentProject.contextProfile?.dialogLanguage || 'indonesian',
      })
    : null;

  const activeLosslessKey =
    currentProject.id && isMultiEpisodeSeries
      ? `${currentProject.id}__ep_${activeEpisodeNumber}`
      : currentProject.id;
  const activeStoryboardImage =
    currentProject.id &&
    (currentProject.storyboardRenderedAt || currentProject.storyboardRenderedImage)
      ? activeSessionLosslessPng.get(activeLosslessKey) ||
        (!isMultiEpisodeSeries ? activeSessionLosslessPng.get(currentProject.id) : undefined) ||
        currentProject.storyboardRenderedImage
      : undefined;

  const activeModelRefImg =
    currentProject.modelReferenceImage ||
    currentProject.selectedIdea?.modelReferenceImage ||
    currentProject.characters?.[0]?.photoReference ||
    undefined;
  const activeCoStarRefImg =
    currentProject.coStarReferenceImage ||
    currentProject.selectedIdea?.coStarReferenceImage ||
    currentProject.characters?.[1]?.photoReference ||
    undefined;
  const activeProductRefImg =
    currentProject.productReferenceImage ||
    currentProject.selectedIdea?.productReferenceImage ||
    undefined;

  const effectiveBundleMode =
    canRenderVisuals &&
    (typeof isVisualBundleEnabled === 'boolean'
      ? isVisualBundleEnabled
      : Boolean(activeStoryboardImage || activeModelRefImg || activeCoStarRefImg || activeProductRefImg));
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
      message: isAffiliateCategory
        ? `Timeline Prompt Image-to-Video & batas kata voiceover otomatis disinkronkan ke ${sec}.0 detik.`
        : `Timeline CODE BLOCK 2 & batas kata voiceover otomatis disinkronkan ke ${sec}.0 detik.`,
    });
  };

  const handleToggleVoiceover = () => {
    if (currentProject.categoryId === 'microdrama' && includeVo) {
      showToast({
        type: 'warning',
        title: 'Dialog Microdrama Wajib Aktif',
        message: 'Microdrama selalu menggunakan percakapan antarkarakter. Jeda hening tetap dapat dibuat pada panel tertentu, tetapi dialog tidak dapat dimatikan sepenuhnya.',
      });
      return;
    }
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
        ? isAffiliateCategory
          ? 'Kalimat voiceover natural disertakan kembali ke Prompt Image-to-Video.'
          : 'Kalimat voiceover natural disertakan kembali ke CODE BLOCK 2.'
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

  const handleDownloadKeyframe = async (which: 'start' | 'end') => {
    if (!activeStoryboardImage) {
      showToast({
        type: 'warning',
        title: 'Gambar Storyboard Belum Dirender',
        message:
          'Render gambar 2-Keyframe terlebih dahulu (tombol Render Gambar di panel ini), lalu unduh Start Frame & End Frame.',
      });
      return;
    }
    setSplittingKeyframe(which);
    try {
      const result = await splitKeyframeSheetImage(
        activeStoryboardImage,
        masterImageJson.aspect_ratio || '9:16'
      );
      const slug =
        (currentProject.name || 'fixprom_keyframe')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '') || 'keyframe';
      downloadDataUrl(
        which === 'start' ? result.startFrame : result.endFrame,
        `${slug}_${which === 'start' ? '1_start_frame' : '2_end_frame'}.png`
      );
      showToast({
        type: 'success',
        title: which === 'start' ? 'Start Frame Terunduh (0 Kredit)' : 'End Frame Terunduh (0 Kredit)',
        message: result.dividerDetected
          ? 'Garis pembatas & margin putih sudah dipotong otomatis. Unggah ke slot frame yang sesuai di engine video.'
          : 'Gambar dipotong tepat di tengah. Periksa tepi gambar sebelum diunggah ke engine video.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Memotong Gambar',
        message: err?.message || 'Silakan unduh gambar utuh dan potong secara manual.',
      });
    } finally {
      setSplittingKeyframe(null);
    }
  };

  const handleCropGridPanels = async (mode: 'panel1' | 'all') => {
    if (!activeStoryboardImage) {
      showToast({
        type: 'warning',
        title: 'Gambar Storyboard Belum Dirender',
        message: 'Render gambar storyboard terlebih dahulu untuk memotong panel tunggal.',
      });
      return;
    }

    setSplittingGridPanel(mode);
    try {
      const panels = await splitStoryboardGridPanels(activeStoryboardImage, panelCount);
      setCroppedGridPanels(panels);

      const slug =
        (currentProject.name || 'fixprom_panel')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '') || 'storyboard';

      if (mode === 'panel1' && panels[0]) {
        downloadDataUrl(panels[0].dataUrl, `${slug}_panel_01_frame_awal.png`);
        showToast({
          type: 'success',
          title: 'Panel 1 Full-Frame Terunduh (0 Kredit)',
          message:
            'Garis putih & tepi grid sudah dipotong bersih. Unggah Panel 1 ini sebagai Start Frame di Google Flow / Veo / Kling (jangan unggah gambar grid utuh!).',
        });
      } else {
        showToast({
          type: 'success',
          title: `${panels.length} Panel Tunggal Siap Diunduh (0 Kredit)`,
          message:
            'Klik salah satu panel di bawah untuk mengunduh frame full-screen bebas garis grid.',
        });
      }
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Memotong Grid Panel',
        message: err?.message || 'Silakan unduh gambar utuh lalu crop per panel.',
      });
    } finally {
      setSplittingGridPanel(null);
    }
  };

  const handleDownloadSegmentFrames = async (
    startPanelNumber: number,
    endPanelNumber: number,
    segmentNumber: number
  ) => {
    if (!activeStoryboardImage) {
      showToast({
        type: 'warning',
        title: 'Gambar Storyboard Belum Dirender',
        message: 'Render gambar storyboard terlebih dahulu di kolom kiri untuk mengunduh frame segmen.',
      });
      return;
    }

    try {
      const panels =
        croppedGridPanels.length >= panelCount
          ? croppedGridPanels
          : await splitStoryboardGridPanels(activeStoryboardImage, panelCount);
      if (croppedGridPanels.length < panelCount) {
        setCroppedGridPanels(panels);
      }

      const slug =
        (currentProject.name || 'fixprom_segmen')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '') || 'storyboard';

      const startFrame = panels[Math.max(0, startPanelNumber - 1)];
      const endFrame =
        endPanelNumber !== startPanelNumber ? panels[Math.max(0, endPanelNumber - 1)] : undefined;

      if (startFrame) {
        downloadDataUrl(
          startFrame.dataUrl,
          `${slug}_seg${segmentNumber}_start_panel_${String(startPanelNumber).padStart(2, '0')}.png`
        );
      }
      if (endFrame) {
        setTimeout(() => {
          downloadDataUrl(
            endFrame.dataUrl,
            `${slug}_seg${segmentNumber}_end_panel_${String(endPanelNumber).padStart(2, '0')}.png`
          );
        }, 180);
      }

      showToast({
        type: 'success',
        title: `Frame Segmen ${segmentNumber} Terunduh (0 Kredit)`,
        message: endFrame
          ? `Panel ${startPanelNumber} (Start Frame) & Panel ${endPanelNumber} (End Frame) siap diunggah ke Google Flow / engine video.`
          : `Panel ${startPanelNumber} (Start Frame) siap diunggah ke Google Flow / engine video.`,
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Memotong Frame Segmen',
        message: err?.message || 'Silakan gunakan tombol potong panel di kolom gambar.',
      });
    }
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
    if (!canRenderVisuals) {
      showToast({
        type: 'warning',
        title: 'Kuota Trial / Paket Diperlukan',
        message:
          'Render Gambar Storyboard Langsung tersedia selama Free Trial 24 jam memiliki kredit atau di paket Creator Pro & Studio Business. Prompt JSON di sebelah kanan tetap bebas Anda salin!',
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
        coStarImage: activeCoStarRefImg,
        productImage: activeProductRefImg,
        referenceLockMode: currentProject.referenceLockMode,
        productBrandName: currentProject.selectedIdea?.productBrandName || '',
        cameraMode: currentProject.cameraMode || currentProject.selectedIdea?.cameraMode || 'auto',
        timeTravelLocationId:
          currentProject.categoryId === 'time-travel'
            ? currentProject.timeTravelLocationId || currentProject.selectedIdea?.timeTravelLocationId
            : undefined,
        customTimeTravelLocation:
          currentProject.categoryId === 'time-travel'
            ? currentProject.customTimeTravelLocation || currentProject.selectedIdea?.customTimeTravelLocation
            : undefined,
      });

      setSessionStoryboardLosslessPng(currentProject.id, rendered.imageDataUrl, activeEpisodeNumber);
      const compactImg = await compressDataUrlForMaxDim(rendered.imageDataUrl, 1408, 0.88);
      const renderedNow = new Date().toISOString();
      const existingCompleted = currentProject.completedEpisodes || {};
      const updatedActiveSnap = existingCompleted[activeEpisodeNumber]
        ? {
            ...existingCompleted[activeEpisodeNumber],
            storyboardRenderedImage: compactImg,
            storyboardRenderedAt: renderedNow,
            storyboardRenderedModel: rendered.modelUsed,
            storyboardRenderedSize: rendered.size,
          }
        : undefined;
      useProjectStore.getState().updateCurrentProject({
        storyboardRenderedImage: compactImg,
        storyboardRenderedAt: renderedNow,
        storyboardRenderedModel: rendered.modelUsed,
        storyboardRenderedSize: rendered.size,
        ...(updatedActiveSnap
          ? {
              completedEpisodes: {
                ...existingCompleted,
                [activeEpisodeNumber]: updatedActiveSnap,
              },
            }
          : {}),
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
        currentProject.categoryId === 'microdrama'
          ? currentProject.contextProfile?.dialogLanguage && currentProject.contextProfile.dialogLanguage !== 'none'
            ? currentProject.contextProfile.dialogLanguage
            : 'indonesian'
          : currentProject.contextProfile?.dialogLanguage ||
            (currentProject.includeVoiceoverInVideo === false ? 'none' : 'indonesian');
      const activeIncludeVo =
        currentProject.categoryId === 'microdrama' ? true : shouldIncludeVoiceoverInVideo(currentProject);
      const activeDialogueMode =
        currentProject.categoryId === 'microdrama'
          ? 'character_dialogue'
          : currentProject.dialogueMode || fallbackIdea.dialogueMode || 'auto';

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
          customTopic: (currentProject.userBrief || fallbackIdea.userBrief || '').trim() || undefined,
          creativeFramework: currentProject.creativeFramework || fallbackIdea.creativeFramework,
          hookStyle: currentProject.hookStyle || fallbackIdea.hookStyle,
          globalGuidance: currentProject.globalGuidance || fallbackIdea.globalGuidance,
          includeVoiceoverInVideo: activeIncludeVo,
          dialogueMode: activeDialogueMode,
          modelImage: effectiveBundleMode ? activeModelRefImg : undefined,
          coStarImage: effectiveBundleMode ? activeCoStarRefImg : undefined,
          productImage: effectiveBundleMode ? activeProductRefImg : undefined,
          referenceLockMode: currentProject.referenceLockMode,
          cameraMode: currentProject.cameraMode || fallbackIdea.cameraMode,
          ...(currentProject.episodicConfig?.tropeArchetype || fallbackIdea.tropeArchetype
            ? {
                tropeArchetype:
                  currentProject.episodicConfig?.tropeArchetype || fallbackIdea.tropeArchetype,
              }
            : {}),
          ...(currentProject.episodicConfig?.cliffhangerStyle || fallbackIdea.cliffhangerStyle
            ? {
                cliffhangerStyle:
                  currentProject.episodicConfig?.cliffhangerStyle || fallbackIdea.cliffhangerStyle,
              }
            : {}),
          ...(isMultiEpisodeSeries && activeSeriesBible
            ? {
                episodicConfig: {
                  enabled: true,
                  totalEpisodes: activeSeriesBible.totalEpisodes,
                  episodeNumber: activeEpisodeNumber,
                  tropeArchetype: currentProject.episodicConfig?.tropeArchetype || activeSeriesBible.tropeArchetype,
                  cliffhangerStyle: currentProject.episodicConfig?.cliffhangerStyle || 'auto',
                  ...(isPrimaryMicrodramaCategory(currentProject.categoryId)
                    ? {
                        culturalStylePreset: normalizeMicrodramaCulturalStylePreset(
                          currentProject.episodicConfig?.culturalStylePreset,
                          currentProject.categoryId
                        ),
                      }
                    : {}),
                  seriesBible: activeSeriesBible,
                  previousEpisodeContext:
                    activeEpisodeNumber >= 2
                      ? buildPreviousEpisodeBridgeContext(
                          currentProject.completedEpisodes?.[activeEpisodeNumber - 1] || null
                        )
                      : null,
                },
              }
            : {}),
          timeTravelLocationId:
            currentProject.categoryId === 'time-travel'
              ? currentProject.timeTravelLocationId || fallbackIdea.timeTravelLocationId
              : undefined,
          customTimeTravelLocation:
            currentProject.categoryId === 'time-travel'
              ? currentProject.customTimeTravelLocation || fallbackIdea.customTimeTravelLocation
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
            coStarImage: activeCoStarRefImg,
            productImage: activeProductRefImg,
            referenceLockMode: currentProject.referenceLockMode,
            productBrandName: fallbackIdea.productBrandName || '',
            cameraMode: currentProject.cameraMode || fallbackIdea.cameraMode || 'auto',
            timeTravelLocationId:
              currentProject.categoryId === 'time-travel'
                ? currentProject.timeTravelLocationId || fallbackIdea.timeTravelLocationId
                : undefined,
            customTimeTravelLocation:
              currentProject.categoryId === 'time-travel'
                ? currentProject.customTimeTravelLocation || fallbackIdea.customTimeTravelLocation
                : undefined,
            bundleRenderToken: developed.bundleRenderToken,
          });
          setSessionStoryboardLosslessPng(
            currentProject.id,
            rendered.imageDataUrl,
            activeEpisodeNumber
          );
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

      const refreshedSnap =
        isMultiEpisodeSeries && activeSeriesBible
          ? buildEpisodeStoryboardSnapshot({
              episodeNumber: activeEpisodeNumber,
              totalEpisodes: activeSeriesBible.totalEpisodes,
              episodeTitle:
                activeSeriesBible.episodesOutline[activeEpisodeNumber - 1]?.title ||
                `Episode ${activeEpisodeNumber}`,
              scenes: developed.scenes,
              characters: developed.characters,
              worldBible: developed.worldBible,
              imagePromptJson: developed.imagePromptJson,
              videoPromptJson: developed.videoPromptJson,
              planSummary: developed.planSummary,
              validationReport: developed.validationReport,
              publishingPack: developed.publishingPack,
              storyboardRenderedImage: compactRenderedImg,
              storyboardRenderedAt: renderedAtIso,
              storyboardRenderedModel: renderedModelName,
              storyboardRenderedSize: renderedCanvasSize,
              seriesBible: activeSeriesBible,
            })
          : undefined;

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
        ...(refreshedSnap
          ? {
              completedEpisodes: {
                ...(currentProject.completedEpisodes || {}),
                [activeEpisodeNumber]: refreshedSnap,
              },
            }
          : {}),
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

  /**
   * 0-Credit instant tab switch between already-generated episodes (`Ep 1`, `Ep 2`, ..., `Ep N`).
   * Preserves any 0-credit style/duration/voiceover edits on the current episode before loading the target episode.
   */
  const handleSwitchCompletedEpisode = (targetEpNum: number) => {
    if (!isMultiEpisodeSeries || !activeSeriesBible || targetEpNum === activeEpisodeNumber) return;
    const targetSnap = currentProject.completedEpisodes?.[targetEpNum];
    if (!targetSnap) return;

    const currentSnapSynced: EpisodeStoryboardSnapshot = buildEpisodeStoryboardSnapshot({
      episodeNumber: activeEpisodeNumber,
      totalEpisodes: activeSeriesBible.totalEpisodes,
      episodeTitle:
        currentProject.completedEpisodes?.[activeEpisodeNumber]?.episodeTitle ||
        activeSeriesBible.episodesOutline[activeEpisodeNumber - 1]?.title ||
        `Episode ${activeEpisodeNumber}`,
      scenes: currentProject.scenes,
      characters: currentProject.characters,
      worldBible: currentProject.worldBible,
      imagePromptJson: masterImageJson,
      videoPromptJson: masterVideoJson,
      planSummary: currentProject.storyboardPlanSummary,
      validationReport: currentProject.storyboardValidationReport,
      publishingPack: currentProject.publishingPack,
      storyboardRenderedImage: currentProject.storyboardRenderedImage,
      storyboardRenderedAt: currentProject.storyboardRenderedAt,
      storyboardRenderedModel: currentProject.storyboardRenderedModel,
      storyboardRenderedSize: currentProject.storyboardRenderedSize,
      seriesBible: activeSeriesBible,
    });

    useProjectStore.getState().updateCurrentProject({
      activeEpisodeNumber: targetEpNum,
      episodicConfig: {
        ...(currentProject.episodicConfig || {
          totalEpisodes: activeSeriesBible.totalEpisodes,
          episodeNumber: targetEpNum,
        }),
        enabled: true,
        totalEpisodes: activeSeriesBible.totalEpisodes,
        episodeNumber: targetEpNum,
        seriesBible: activeSeriesBible,
      },
      characters: targetSnap.characters,
      worldBible: targetSnap.worldBible,
      scenes: targetSnap.scenes,
      masterStoryboardImagePrompt: targetSnap.masterStoryboardImagePrompt,
      masterStoryboardVideoPrompt: targetSnap.masterStoryboardVideoPrompt,
      storyboardPlanSummary: targetSnap.storyboardPlanSummary,
      storyboardValidationReport: targetSnap.storyboardValidationReport,
      publishingPack: targetSnap.publishingPack,
      storyboardRenderedImage: targetSnap.storyboardRenderedImage,
      storyboardRenderedAt: targetSnap.storyboardRenderedAt,
      storyboardRenderedModel: targetSnap.storyboardRenderedModel,
      storyboardRenderedSize: targetSnap.storyboardRenderedSize,
      completedEpisodes: {
        ...(currentProject.completedEpisodes || {}),
        [activeEpisodeNumber]: currentSnapSynced,
        [targetEpNum]: targetSnap,
      },
    });

    showToast({
      type: 'info',
      title: `Berpindah ke Episode ${targetEpNum}/${activeSeriesBible.totalEpisodes} (0 Kredit)`,
      message: `${targetSnap.episodeTitle} dimuat lengkap beserta Prompt JSON & Character Bible.`,
    });
  };

  /**
   * Generates the next (or chosen ungenerated) episode in the locked multi-episode Series Bible,
   * automatically locking Episode 1's Character Bible + uploaded faces (`REF_CHARACTER_01` + `REF_CHARACTER_02`)
   * and bridging the previous episode's Panel 8 cliffhanger 1 second into Panel 1 Cold Open!
   */
  const handleGenerateSeriesEpisode = async (targetEpNum: number) => {
    if (!isMultiEpisodeSeries || !activeSeriesBible) return;
    if (!hasSufficientCredits(regenerateCost)) {
      showToast({
        type: 'warning',
        title: 'Saldo Kredit Tidak Mencukupi',
        message: `Dibutuhkan ${regenerateCost} Kredit AI untuk menyusun Storyboard Episode ${targetEpNum}.`,
      });
      navigate('/pricing');
      return;
    }

    // Ensure current episode snapshot is saved before advancing
    const currentSnap: EpisodeStoryboardSnapshot = buildEpisodeStoryboardSnapshot({
      episodeNumber: activeEpisodeNumber,
      totalEpisodes: activeSeriesBible.totalEpisodes,
      episodeTitle:
        currentProject.completedEpisodes?.[activeEpisodeNumber]?.episodeTitle ||
        activeSeriesBible.episodesOutline[activeEpisodeNumber - 1]?.title ||
        `Episode ${activeEpisodeNumber}`,
      scenes: currentProject.scenes,
      characters: currentProject.characters,
      worldBible: currentProject.worldBible,
      imagePromptJson: masterImageJson,
      videoPromptJson: masterVideoJson,
      planSummary: currentProject.storyboardPlanSummary,
      validationReport: currentProject.storyboardValidationReport,
      publishingPack: currentProject.publishingPack,
      storyboardRenderedImage: currentProject.storyboardRenderedImage,
      storyboardRenderedAt: currentProject.storyboardRenderedAt,
      storyboardRenderedModel: currentProject.storyboardRenderedModel,
      storyboardRenderedSize: currentProject.storyboardRenderedSize,
      seriesBible: activeSeriesBible,
    });

    const mergedCompleted: Record<number, EpisodeStoryboardSnapshot> = {
      ...(currentProject.completedEpisodes || {}),
      [activeEpisodeNumber]: currentSnap,
    };

    const prevSnap =
      mergedCompleted[targetEpNum - 1] ||
      mergedCompleted[1] ||
      currentSnap;
    const ep1AnchorSnap = mergedCompleted[1] || currentSnap;
    const prevBridge = buildPreviousEpisodeBridgeContext({
      ...prevSnap,
      // Always lock canonical character anchors from Episode 1 so faces/wardrobe never drift by Episode 5-8!
      characters: ep1AnchorSnap.characters?.length ? ep1AnchorSnap.characters : prevSnap.characters,
    });

    const targetOutline =
      activeSeriesBible.episodesOutline[targetEpNum - 1] ||
      activeSeriesBible.episodesOutline[0];

    const baseIdea = currentProject.selectedIdea;
    const episodeIdea: ContentIdea = {
      ...(baseIdea || {
        id: `idea_ep_${Date.now()}_${targetEpNum}`,
        estimatedDuration: activeDurationPreset,
        visualStyle: activeVisualStyle,
        suggestedLocation: activeSeriesBible.locationLock,
        localizationNotes: 'Bahasa Indonesia natural',
        creativeRationale: `Episode ${targetEpNum}/${activeSeriesBible.totalEpisodes} — ${activeSeriesBible.seriesTitle}`,
        categoryId: currentProject.categoryId,
        saved: false,
        createdAt: new Date().toISOString(),
      }),
      title: `${activeSeriesBible.seriesTitle} — ${targetOutline.title}`,
      hook: targetOutline.hook0to3s,
      premise: `${activeSeriesBible.logline} | Fokus Episode ${targetEpNum}/${activeSeriesBible.totalEpisodes}: ${targetOutline.coreConflict}`,
      synopsis: `Cold Open: ${targetOutline.hook0to3s}. Konflik: ${targetOutline.coreConflict}. Objek Bukti: ${targetOutline.keyVisualProp}. Mid-Twist: ${targetOutline.midTwist}. Penutup Episode ${targetEpNum}: ${targetOutline.endingCliffhanger}`,
      storyBeats: [
        `Panel 1 [Cold Open 0-3d]: ${targetOutline.hook0to3s}`,
        `Panel 2 [Tekanan Awal]: ${targetOutline.coreConflict}`,
        `Panel 3 [Konfrontasi]: Ketegangan meningkat di ${activeSeriesBible.locationLock}`,
        `Panel 4 [Objek Kunci]: Fokus pada ${targetOutline.keyVisualProp}`,
        `Panel 5 [Mid-Episode Twist]: ${targetOutline.midTwist}`,
        `Panel 6 [Eskalasi Puncak]: Reaksi tajam antar tokoh utama yang terkunci`,
        `Panel 7 [Klimaks Episode ${targetEpNum}]: Keputusan krusial sebelum penutup`,
        `Panel 8 [${targetEpNum < activeSeriesBible.totalEpisodes ? 'Hard Cliffhanger' : 'Finale Payoff'}]: ${targetOutline.endingCliffhanger}`,
      ],
      conflict: targetOutline.coreConflict,
      ending: targetOutline.endingCliffhanger,
      suggestedLocation: activeSeriesBible.locationLock || baseIdea?.suggestedLocation || 'Lokasi utama seri',
      seriesBible: activeSeriesBible,
    };

    setGeneratingEpisodeNumber(targetEpNum);
    setRenderError(null);
    try {
      const activeDialogLang =
        currentProject.categoryId === 'microdrama'
          ? currentProject.contextProfile?.dialogLanguage && currentProject.contextProfile.dialogLanguage !== 'none'
            ? currentProject.contextProfile.dialogLanguage
            : 'indonesian'
          : currentProject.contextProfile?.dialogLanguage ||
            (currentProject.includeVoiceoverInVideo === false ? 'none' : 'indonesian');
      const activeIncludeVo =
        currentProject.categoryId === 'microdrama' ? true : shouldIncludeVoiceoverInVideo(currentProject);
      const activeDialogueMode =
        currentProject.categoryId === 'microdrama'
          ? 'character_dialogue'
          : currentProject.dialogueMode || baseIdea?.dialogueMode || 'auto';

      const developed = await developStoryFromIdea(
        episodeIdea,
        panelCount,
        currentProject.targetModel || baseIdea?.targetModel || 'universal-neutral',
        activeDialogLang,
        {
          platform: currentProject.platform || baseIdea?.platform,
          visualStyle: activeVisualStyle,
          duration: activeDurationPreset,
          storyboardType: baseIdea?.storyboardType,
          productBrandName: baseIdea?.productBrandName,
          targetModel: currentProject.targetModel || baseIdea?.targetModel || 'universal-neutral',
          customTopic: (currentProject.userBrief || baseIdea?.userBrief || '').trim() || undefined,
          creativeFramework: currentProject.creativeFramework || baseIdea?.creativeFramework,
          hookStyle: currentProject.hookStyle || baseIdea?.hookStyle,
          globalGuidance: currentProject.globalGuidance || baseIdea?.globalGuidance,
          includeVoiceoverInVideo: activeIncludeVo,
          dialogueMode: activeDialogueMode,
          modelImage: effectiveBundleMode ? activeModelRefImg : undefined,
          coStarImage: effectiveBundleMode ? activeCoStarRefImg : undefined,
          productImage: effectiveBundleMode ? activeProductRefImg : undefined,
          referenceLockMode: currentProject.referenceLockMode,
          cameraMode: currentProject.cameraMode || baseIdea?.cameraMode,
          ...(currentProject.episodicConfig?.tropeArchetype || activeSeriesBible.tropeArchetype
            ? {
                tropeArchetype:
                  currentProject.episodicConfig?.tropeArchetype || activeSeriesBible.tropeArchetype,
              }
            : {}),
          ...(currentProject.episodicConfig?.cliffhangerStyle || baseIdea?.cliffhangerStyle
            ? {
                cliffhangerStyle:
                  currentProject.episodicConfig?.cliffhangerStyle || baseIdea?.cliffhangerStyle,
              }
            : {}),
          episodicConfig: {
            enabled: true,
            totalEpisodes: activeSeriesBible.totalEpisodes,
            episodeNumber: targetEpNum,
            tropeArchetype:
              currentProject.episodicConfig?.tropeArchetype || activeSeriesBible.tropeArchetype,
            cliffhangerStyle: currentProject.episodicConfig?.cliffhangerStyle || 'auto',
            ...(isPrimaryMicrodramaCategory(currentProject.categoryId)
              ? {
                  culturalStylePreset: normalizeMicrodramaCulturalStylePreset(
                    currentProject.episodicConfig?.culturalStylePreset,
                    currentProject.categoryId
                  ),
                }
              : {}),
            seriesBible: activeSeriesBible,
            previousEpisodeContext: prevBridge,
          },
          timeTravelLocationId:
            currentProject.categoryId === 'time-travel'
              ? currentProject.timeTravelLocationId || baseIdea?.timeTravelLocationId
              : undefined,
          customTimeTravelLocation:
            currentProject.categoryId === 'time-travel'
              ? currentProject.customTimeTravelLocation || baseIdea?.customTimeTravelLocation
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
            coStarImage: activeCoStarRefImg,
            productImage: activeProductRefImg,
            referenceLockMode: currentProject.referenceLockMode,
            productBrandName: baseIdea?.productBrandName || '',
            cameraMode: currentProject.cameraMode || baseIdea?.cameraMode || 'auto',
            timeTravelLocationId:
              currentProject.categoryId === 'time-travel'
                ? currentProject.timeTravelLocationId || baseIdea?.timeTravelLocationId
                : undefined,
            customTimeTravelLocation:
              currentProject.categoryId === 'time-travel'
                ? currentProject.customTimeTravelLocation || baseIdea?.customTimeTravelLocation
                : undefined,
            bundleRenderToken: developed.bundleRenderToken,
          });
          setSessionStoryboardLosslessPng(currentProject.id, rendered.imageDataUrl, targetEpNum);
          compactRenderedImg = await compressDataUrlForMaxDim(rendered.imageDataUrl, 1408, 0.88);
          renderedAtIso = new Date().toISOString();
          renderedModelName = rendered.modelUsed;
          renderedCanvasSize = rendered.size;
        } catch (imgErr: any) {
          setRenderError(
            imgErr?.message ||
              `Naskah & JSON Episode ${targetEpNum} siap, namun render gambar gagal sementara. Silakan klik Render Ulang Gambar.`
          );
        }
      }

      const newEpSnapshot = buildEpisodeStoryboardSnapshot({
        episodeNumber: targetEpNum,
        totalEpisodes: activeSeriesBible.totalEpisodes,
        episodeTitle: targetOutline.title,
        scenes: developed.scenes,
        characters: developed.characters,
        worldBible: developed.worldBible,
        imagePromptJson: developed.imagePromptJson,
        videoPromptJson: developed.videoPromptJson,
        planSummary: developed.planSummary,
        validationReport: developed.validationReport,
        publishingPack: developed.publishingPack,
        storyboardRenderedImage: compactRenderedImg,
        storyboardRenderedAt: renderedAtIso,
        storyboardRenderedModel: renderedModelName,
        storyboardRenderedSize: renderedCanvasSize,
        seriesBible: activeSeriesBible,
      });

      useProjectStore.getState().updateCurrentProject({
        status: 'completed',
        activeEpisodeNumber: targetEpNum,
        seriesBible: activeSeriesBible,
        episodicConfig: {
          ...(currentProject.episodicConfig || {}),
          enabled: true,
          totalEpisodes: activeSeriesBible.totalEpisodes,
          episodeNumber: targetEpNum,
          seriesBible: activeSeriesBible,
          previousEpisodeContext: prevBridge,
        },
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
        completedEpisodes: {
          ...mergedCompleted,
          [targetEpNum]: newEpSnapshot,
        },
      });

      incrementStoryboardCount();
      await deductCredits(
        regenerateCost,
        effectiveBundleMode ? 'develop_story_with_render_bundle' : 'develop_story'
      );

      showToast({
        type: 'success',
        title: `Episode ${targetEpNum}/${activeSeriesBible.totalEpisodes} Berhasil Disusun!`,
        message: `${targetOutline.title} siap digunakan dengan kontinuitas karakter terkunci. (-${regenerateCost} Kredit AI)`,
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: `Gagal Menyusun Episode ${targetEpNum}`,
        message: err?.message || 'Terjadi gangguan saat menyusun episode berikutnya.',
      });
    } finally {
      setGeneratingEpisodeNumber(null);
    }
  };

  const voScriptCleanText =
    (masterVideoJson.audio_design?.voiceover?.lines || [])
      .map((ln, idx) => {
        const matchedVoiceTag =
          ln.voice_tag ||
          scenes.find(
            (s) =>
              Boolean(s.voiceTag) &&
              (s.voiceoverLine === ln.line || s.dialogue === ln.line || s.narration === ln.line)
          )?.voiceTag ||
          '';
        return formatTtsExportLine({
          index: idx + 1,
          timeSlot: ln.time,
          voiceTag: matchedVoiceTag,
          line: ln.speaker ? String(ln.speaker) + ': ' + ln.line : ln.line,
        });
      })
      .join('\n') || 'Mode Tanpa Voiceover (Murni Visual & SFX)';

  const activeCulturalPreset = normalizeMicrodramaCulturalStylePreset(
    currentProject.episodicConfig?.culturalStylePreset ||
      currentProject.selectedIdea?.episodicConfig?.culturalStylePreset,
    currentProject.categoryId
  );
  const activeStyleMeta = getVisualStyleById(activeVisualStyle);
  const characterSheetPack = isPlaybook
    ? buildCharacterTurnaroundSheetPrompts({
        characters: currentProject.characters || [],
        categoryId: currentProject.categoryId,
        culturalStylePreset: activeCulturalPreset,
        visualStyleLabel: activeStyleMeta.name,
        hasModelImg: Boolean(activeModelRefImg),
        hasCoStarImg: Boolean(activeCoStarRefImg),
      })
    : { items: [], copyAllText: '' };
  const individualClipsPack = isPlaybook
    ? buildIndividualSceneVideoPromptsBatch({
        scenes,
        characters: currentProject.characters || [],
        worldBible: currentProject.worldBible || null,
        aspectRatio: masterImageJson.aspect_ratio || '9:16',
        totalSeconds: expectedDurationSec,
        categoryId: currentProject.categoryId,
        culturalStylePreset: activeCulturalPreset,
        visualStyleKeywords: activeStyleMeta.promptKeywords,
        targetModel: currentProject.targetModel || 'universal-neutral',
        includeVoiceover: includeVo,
      })
    : { clipDurationSeconds: 6, items: [], copyAllBatchText: '' };

  const continuousClipsPack = buildContinuousClipSegmentsPack({
    scenes,
    characters: currentProject.characters || [],
    worldBible: currentProject.worldBible || null,
    aspectRatio: masterImageJson.aspect_ratio || '9:16',
    totalSeconds: expectedDurationSec,
    categoryId: currentProject.categoryId,
    culturalStylePreset: activeCulturalPreset,
    visualStyleKeywords: activeStyleMeta.promptKeywords,
    targetModel: currentProject.targetModel || 'universal-neutral',
    includeVoiceover: includeVo,
    dialogueMode: currentProject.dialogueMode || currentProject.selectedIdea?.dialogueMode || 'auto',
    hasModelImg: Boolean(activeModelRefImg),
    hasCoStarImg: Boolean(activeCoStarRefImg),
    hasProductImg: Boolean(activeProductRefImg),
    productBrandName: currentProject.selectedIdea?.productBrandName || '',
    panelCount,
  });

  const activeTutorialModelId = normalizeTutorialModelId(
    tutorialModelOverride ||
      masterVideoJson.model_target ||
      currentProject.targetModel ||
      'universal-neutral'
  );
  const finalUsageTutorial = buildFinalPromptUsageTutorial({
    targetModel: activeTutorialModelId,
    totalSeconds: expectedDurationSec,
    panelCount,
    isAffiliateCategory,
    isKeyframeMorph: Boolean(masterVideoJson.keyframe_interpolation_spec),
    isSingleContinuous: Boolean(masterVideoJson.continuous_shot_spec),
    includeVo,
    hasSegmentPack: Boolean(continuousClipsPack.shouldSegment),
    segmentCount: continuousClipsPack.segmentCount,
    avgClipSeconds: continuousClipsPack.avgClipSeconds,
    aspectRatio: masterImageJson.aspect_ratio || '9:16',
  });

  return (
    <section className="space-y-4 pt-2 animate-fade-in">
      <BentoTile className="p-4 sm:p-6 space-y-5 border-ink/25 bg-white">
        {/* Top Result Header & Quick 0-Credit Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-paper-line">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-ink text-paper font-mono text-[11px] font-bold uppercase tracking-wider">
                {isMultiEpisodeSeries
                  ? `Episode ${activeEpisodeNumber} dari ${totalSeriesEpisodes}`
                  : 'Hasil Storyboard Siap Pakai'}
              </span>
              <h3 className="font-display text-lg font-bold text-ink">
                {isMultiEpisodeSeries && activeSeriesBible
                  ? `${activeSeriesBible.seriesTitle} · ${
                      activeSeriesBible.episodesOutline[activeEpisodeNumber - 1]?.title ||
                      `Ep ${activeEpisodeNumber}`
                    }`
                  : currentProject.name}
              </h3>
              <Badge variant="amber">
                {panelCount === 1
                  ? '1-Shot Master / Loop (1×1)'
                  : panelCount === 2
                  ? `2-Keyframe (${masterImageJson.grid_layout?.rows === 2 ? '2×1' : '1×2'})`
                  : panelCount === 4
                  ? '4 Panel (Grid 2×2)'
                  : panelCount === 6
                  ? '6 Panel (Grid 2×3)'
                  : panelCount === 8
                  ? '8 Panel (Grid 2×4)'
                  : '9 Panel (Grid 3×3)'}
              </Badge>
              {isMultiEpisodeSeries && (
                <Badge variant="emerald">{activeEpisodeRole.roleCode.replace(/_/g, ' ')}</Badge>
              )}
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

        {/* Multi-Episode Series Navigator & 1-Click Next Episode Continuity Bar */}
        {isMultiEpisodeSeries && activeSeriesBible && (
          <div className="p-4 rounded-xl bg-[#fbf7f2] border border-cinema-accent/35 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Layers className="w-4 h-4 text-cinema-accent shrink-0" />
                  <span className="text-xs font-bold text-ink">
                    Navigator Mini-Seri ({Object.keys(currentProject.completedEpisodes || {}).length || 1}/
                    {activeSeriesBible.totalEpisodes} Episode Tersusun)
                  </span>
                  <Badge variant="amber">{activeEpisodeRole.roleLabelId}</Badge>
                </div>
                <p className="text-xs text-ink-secondary">
                  Klik episode yang sudah tersusun untuk berpindah instan (<strong>0 Kredit</strong>), atau lanjut susun episode berikutnya dengan <strong>Character Bible &amp; Cliffhanger</strong> terkunci otomatis.
                </p>
              </div>

              {activeEpisodeNumber < activeSeriesBible.totalEpisodes && (
                <Button
                  variant="ink"
                  size="sm"
                  loading={generatingEpisodeNumber === activeEpisodeNumber + 1}
                  disabled={generatingEpisodeNumber !== null || isRegeneratingBundle || isReRenderingImage}
                  icon={<ArrowRight className="w-4 h-4 text-paper" />}
                  onClick={() => {
                    if (currentProject.completedEpisodes?.[activeEpisodeNumber + 1]) {
                      handleSwitchCompletedEpisode(activeEpisodeNumber + 1);
                    } else {
                      void handleGenerateSeriesEpisode(activeEpisodeNumber + 1);
                    }
                  }}
                >
                  {currentProject.completedEpisodes?.[activeEpisodeNumber + 1]
                    ? `Buka Episode ${activeEpisodeNumber + 1}/${activeSeriesBible.totalEpisodes} (0 Kredit)`
                    : `Lanjut Susun Episode ${activeEpisodeNumber + 1}/${activeSeriesBible.totalEpisodes} (${regenerateCost} Kredit)`}
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {activeSeriesBible.episodesOutline.map((epItem) => {
                const epNum = epItem.episodeNumber;
                const isCurrent = epNum === activeEpisodeNumber;
                const isDone = Boolean(currentProject.completedEpisodes?.[epNum]) || isCurrent;
                const isNextToGenerate =
                  !isDone &&
                  (Boolean(currentProject.completedEpisodes?.[epNum - 1]) || epNum - 1 === activeEpisodeNumber);
                return (
                  <button
                    key={epNum}
                    type="button"
                    disabled={
                      generatingEpisodeNumber !== null ||
                      (!isDone && !isNextToGenerate)
                    }
                    onClick={() => {
                      if (isCurrent) return;
                      if (currentProject.completedEpisodes?.[epNum]) {
                        handleSwitchCompletedEpisode(epNum);
                      } else if (isNextToGenerate) {
                        void handleGenerateSeriesEpisode(epNum);
                      }
                    }}
                    className={`p-2.5 rounded-lg border text-left transition-colors flex flex-col justify-between gap-1.5 ${
                      isCurrent
                        ? 'bg-ink text-paper border-ink shadow-xs cursor-default'
                        : isDone
                        ? 'bg-white text-ink border-emerald-300 hover:border-emerald-600 cursor-pointer'
                        : isNextToGenerate
                        ? 'bg-white text-ink border-cinema-accent/60 hover:border-cinema-accent cursor-pointer'
                        : 'bg-paper/70 text-ink-muted border-paper-line opacity-70 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-mono text-[11px] font-bold">
                        EP {epNum}/{activeSeriesBible.totalEpisodes}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                          isCurrent
                            ? 'bg-cinema-accent text-white'
                            : isDone
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : isNextToGenerate
                            ? 'bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25'
                            : 'bg-paper text-ink-muted'
                        }`}
                      >
                        {isCurrent
                          ? 'Aktif'
                          : isDone
                          ? 'Siap (0 Kr)'
                          : isNextToGenerate
                          ? `+ Susun (${regenerateCost} Kr)`
                          : 'Menunggu'}
                      </span>
                    </div>
                    <div className="text-xs font-semibold line-clamp-1">{epItem.title}</div>
                    <p
                      className={`text-[11px] line-clamp-2 leading-snug ${
                        isCurrent ? 'text-paper/80' : 'text-ink-secondary'
                      }`}
                    >
                      {epItem.endingCliffhanger}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeEpisodeNumber < activeSeriesBible.totalEpisodes &&
              activeSeriesBible.episodesOutline[activeEpisodeNumber] && (
                <div className="p-2.5 rounded-lg bg-white border border-paper-line text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-ink-secondary leading-relaxed">
                    <strong className="text-cinema-accent">
                      Jembatan Match-Cut ke Episode {activeEpisodeNumber + 1}:
                    </strong>{' '}
                    Panel 8 berakhir pada{' '}
                    <span className="italic text-ink">
                      &ldquo;{activeSeriesBible.episodesOutline[activeEpisodeNumber - 1]?.endingCliffhanger}&rdquo;
                    </span>{' '}
                    → lanjut 1 detik tanpa rekap ke Cold Open Ep {activeEpisodeNumber + 1}:{' '}
                    <span className="font-medium text-ink">
                      {activeSeriesBible.episodesOutline[activeEpisodeNumber]?.hook0to3s}
                    </span>
                  </div>
                </div>
              )}
          </div>
        )}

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
                <div className="flex items-center gap-1.5 flex-wrap">
                  {activeModelRefImg && (
                    <Badge variant="emerald">
                      <UserCheck className="w-3 h-3 mr-1 inline" />
                      Wajah IMAGE_A Terkunci
                    </Badge>
                  )}
                  {activeCoStarRefImg && (
                    <Badge variant="emerald">
                      <UserCheck className="w-3 h-3 mr-1 inline" />
                      Lawan Main CHARACTER_2 Terkunci
                    </Badge>
                  )}
                </div>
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

                  {panelCount >= 4 && !isAffiliateCategory && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2.5 text-xs">
                      <div className="space-y-1">
                        <p className="font-semibold text-amber-950 flex items-center gap-1.5">
                          <Scissors className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>Potong Panel Tunggal untuk Image-to-Video (0 Kredit)</span>
                        </p>
                        <p className="text-[11px] text-amber-900/90 leading-relaxed">
                          Agar Veo / Kling / Runway tidak meng-animate kotak kolase {panelCount}-panel atau angka sudut, potong panelnya di sini lalu unggah <strong>1 frame penuh</strong> ke generator video:
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="ink"
                          size="sm"
                          loading={splittingGridPanel === 'panel1'}
                          icon={<Download className="w-3.5 h-3.5 text-paper" />}
                          onClick={() => void handleCropGridPanels('panel1')}
                        >
                          Unduh Panel 1 (Frame Awal I2V)
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={splittingGridPanel === 'all'}
                          icon={<Scissors className="w-3.5 h-3.5 text-cinema-accent" />}
                          onClick={() =>
                            croppedGridPanels.length > 0
                              ? setCroppedGridPanels([])
                              : void handleCropGridPanels('all')
                          }
                        >
                          {croppedGridPanels.length > 0
                            ? 'Tutup Potongan Panel'
                            : `Lihat & Unduh Semua (${panelCount} Panel)`}
                        </Button>
                      </div>

                      {croppedGridPanels.length > 0 && (
                        <div className="pt-2 border-t border-amber-500/20 space-y-2">
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {croppedGridPanels.map((item) => {
                              const slug =
                                (currentProject.name || 'fixprom_panel')
                                  .toLowerCase()
                                  .replace(/[^a-z0-9]+/g, '_')
                                  .replace(/^_+|_+$/g, '') || 'storyboard';
                              return (
                                <button
                                  key={item.panelNumber}
                                  type="button"
                                  onClick={() =>
                                    downloadDataUrl(
                                      item.dataUrl,
                                      `${slug}_panel_${String(item.panelNumber).padStart(2, '0')}.png`
                                    )
                                  }
                                  className="group rounded-lg overflow-hidden bg-white border border-amber-500/30 hover:border-ink transition-all text-left cursor-pointer"
                                  title={`Unduh Panel ${item.panelNumber} PNG`}
                                >
                                  <img
                                    src={item.dataUrl}
                                    alt={`Panel ${item.panelNumber}`}
                                    className="w-full h-24 object-cover"
                                  />
                                  <div className="px-2 py-1 flex items-center justify-between text-[10px] font-semibold text-ink bg-paper">
                                    <span>Panel {item.panelNumber}</span>
                                    <Download className="w-3 h-3 text-cinema-accent group-hover:text-ink" />
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {panelCount >= 4 && isAffiliateCategory && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs leading-relaxed">
                      <p className="font-semibold text-emerald-950 mb-1">Satu Gambar Grid = Sumber Seluruh Adegan</p>
                      <p className="text-emerald-900">
                        Gunakan satu gambar grid storyboard utuh sebagai referensi visual untuk prompt Image-to-Video. AI harus membaca panel secara berurutan dan membangun ulang setiap panel menjadi adegan layar penuh. Grid hanya panduan adegan — bukan frame pembuka dan tidak boleh terlihat di video.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-6 rounded-xl bg-white border border-dashed border-[#c7bfb0] flex flex-col items-center justify-center text-center min-h-64 space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-paper border border-paper-line flex items-center justify-center">
                    <ImageIcon className="w-5 h-5 text-cinema-accent" />
                  </div>
                  <div className="space-y-1 max-w-xs">
                    <h4 className="font-display text-sm font-bold text-ink">
                      {canRenderVisuals
                        ? 'Gambar Storyboard Belum Tersimpan di Sesi Ini'
                        : 'Render Gambar Langsung (Creator Pro & Studio)'}
                    </h4>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {canRenderVisuals
                        ? isAffiliateCategory
                          ? 'Anda dapat langsung menyalin Prompt Image-to-Video & Voiceover di sebelah kanan (0 Kredit) atau klik Render Gambar di bawah.'
                          : 'Riwayat menyimpan ringkasan & JSON tanpa beban file gambar. Anda dapat langsung menyalin Prompt JSON di sebelah kanan (0 Kredit) atau klik Render Gambar di bawah.'
                        : isAffiliateCategory
                        ? 'Salin Prompt Image-to-Video & Voiceover di sebelah kanan secara gratis ke generator AI lain, atau upgrade ke Creator Pro untuk merender gambar referensi di sini.'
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
                      canRenderVisuals ? (
                        <Sparkles className="w-3.5 h-3.5 text-paper" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-paper" />
                      )
                    }
                    onClick={() => void handleReRenderImageOnly()}
                  >
                    {canRenderVisuals
                      ? 'Render Gambar Storyboard (15 Kredit)'
                      : 'Buka Render Gambar di Creator Pro'}
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT (7 cols): Ready-to-Copy-Paste JSON Prompts */}
          <div className="lg:col-span-7 space-y-3">
            {/* Tab Bar: Affiliate displays ONLY 1 output tab ("Prompt Image-to-Video & Voiceover") without CODE BLOCK 1/2 labels */}
            {isAffiliateCategory ? (
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-paper border border-paper-line">
                <button
                  type="button"
                  onClick={() => setActiveTab('video_json')}
                  className="w-full px-3 py-2 rounded-lg text-xs font-semibold bg-ink text-paper shadow-2xs cursor-pointer"
                >
                  Prompt Image-to-Video &amp; Voiceover
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 flex-wrap p-1 rounded-xl bg-paper border border-paper-line">
                <button
                  type="button"
                  onClick={() => setActiveTab('image_json')}
                  className={`flex-1 min-w-38 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    effectiveResultTab === 'image_json'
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
                    effectiveResultTab === 'video_json'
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
                    effectiveResultTab === 'panels_id'
                      ? 'bg-ink text-paper shadow-2xs'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  3. Ringkasan {panelCount} Panel (ID)
                </button>
                {isPlaybook && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('char_sheets_clips')}
                    className={`flex-1 min-w-38 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      effectiveResultTab === 'char_sheets_clips'
                        ? 'bg-cinema-accent text-white shadow-2xs'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    4. Character Sheets &amp; Klip
                  </button>
                )}
              </div>
            )}

            {hasActiveMicrodramaScenes && microdramaShootingScript && (
              <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-ink">
                      Naskah Siap Unggah — Format Short Drama Studio
                    </h4>
                    <p className="text-[11px] text-ink-secondary">
                      Naskah polos satu blok, diturunkan dari scene storyboard yang sama: judul, EPISODE {activeEpisodeNumber}, CHARACTERS, lalu SCENE dan DIALOGUE. Tanpa narator dan tanpa teks di layar.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <Button
                      variant="ink"
                      size="sm"
                      icon={
                        copiedKey === 'micro_script' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-paper" />
                        )
                      }
                      onClick={() =>
                        copyWithFeedback(
                          'micro_script',
                          microdramaShootingScript.text,
                          'Naskah Siap Unggah'
                        )
                      }
                    >
                      {copiedKey === 'micro_script' ? 'Naskah Tersalin!' : 'Salin Naskah'}
                    </Button>
                  </div>
                </div>
                <p
                  className={`text-[11px] leading-relaxed ${
                    microdramaShootingScript.withinTolerance ? 'text-emerald-800' : 'text-amber-800'
                  }`}
                >
                  {microdramaShootingScript.checkLine}
                  {microdramaShootingScript.withinTolerance
                    ? ' Panjang sudah dalam toleransi 10%.'
                    : ' Panjang di luar toleransi 10% — perpendek dialog lebih dulu, lalu aksi, sebelum diunggah.'}
                </p>
                <pre className="p-3.5 rounded-xl bg-[#161513] text-[#f3efe6] font-mono text-[11px] leading-relaxed overflow-x-auto max-h-120 overflow-y-auto border border-ink/20 whitespace-pre-wrap">
                  {microdramaShootingScript.text}
                </pre>
              </div>
            )}

            {!isAffiliateCategory && effectiveResultTab === 'image_json' && (
              <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-ink">
                      Prompt Gambar Storyboard {panelCount}-Panel (Siap Copy-Paste)
                    </h4>
                    <p className="text-[11px] text-ink-secondary">
                      Tempel langsung ke Gemini, ChatGPT, atau Google Flow.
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
                  </div>
                </div>

                <pre className="p-3.5 rounded-xl bg-[#161513] text-[#f3efe6] font-mono text-[11px] leading-relaxed overflow-x-auto max-h-120 overflow-y-auto border border-ink/20">
                  {JSON.stringify(masterImageJson, null, 2)}
                </pre>
              </div>
            )}

            {effectiveResultTab === 'video_json' && (
              <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-ink">
                      Prompt Image-to-Video &amp; Voiceover ({expectedDurationSec}.0 Detik)
                    </h4>
                    <p className="text-[11px] text-ink-secondary">
                      {isAffiliateCategory
                        ? 'Gunakan bersama foto produk atau gambar referensi di samping untuk langsung merender video Affiliate di Veo / Flow / Kling / Seedance.'
                        : 'Gunakan bersama Gambar Storyboard di samping untuk merender video utuh di Veo / Flow / Kling / Seedance.'}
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
                          isAffiliateCategory
                            ? 'Prompt Image-to-Video & Voiceover'
                            : 'Prompt Video JSON (CODE BLOCK 2)'
                        )
                      }
                    >
                      {isAffiliateCategory
                        ? copiedKey === 'vid_json'
                          ? 'Prompt I2V Tersalin!'
                          : 'Salin Prompt Image-to-Video'
                        : copiedKey === 'vid_json'
                        ? 'JSON Video Tersalin!'
                        : 'Salin JSON Video'}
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

                {masterVideoJson.continuous_shot_spec && (
                  <div className="p-3.5 rounded-xl bg-[#fbf7f2] border border-cinema-accent/35 space-y-2 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Film className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
                        <span className="font-bold text-ink">
                          {masterVideoJson.continuous_shot_spec.is_seamless_loop
                            ? 'Mode 1-Shot Seamless Ambient Loop (Veo 3 / Sora 2 / Kling / Luma)'
                            : 'Mode 1-Shot Single Continuous Take (Veo 3 / Sora 2 / Kling)'}
                        </span>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={
                          copiedKey === 'single_i2v' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-cinema-accent" />
                          )
                        }
                        onClick={() =>
                          copyWithFeedback(
                            'single_i2v',
                            masterVideoJson.continuous_shot_spec!.ready_to_paste_i2v_prompt,
                            'Prompt I2V Single-Shot / Seamless Loop'
                          )
                        }
                      >
                        {copiedKey === 'single_i2v'
                          ? 'Prompt I2V Tersalin!'
                          : 'Salin Prompt I2V Langsung'}
                      </Button>
                    </div>
                    <p className="text-[11px] text-ink-secondary leading-relaxed">
                      {masterVideoJson.continuous_shot_spec.loop_bridge_instruction}
                    </p>
                  </div>
                )}

                {masterVideoJson.keyframe_interpolation_spec && (() => {
                  const liveMorphSpec = buildKeyframeInterpolationSpec({
                    categoryId: currentProject.categoryId,
                    subcategoryId: currentProject.selectedIdea?.subcategoryId || '',
                    totalSec: expectedDurationSec,
                    aspectRatio: masterImageJson.aspect_ratio || '9:16',
                    targetModel: masterVideoJson.model_target || currentProject.targetModel || 'universal-neutral',
                    scenes,
                    anchor: masterVideoJson.consistency_lock || '',
                    styleLabel: masterVideoJson.style || '',
                    voLines: includeVo ? masterVideoJson.audio_design?.voiceover?.lines || [] : [],
                  });
                  const isStacked = (masterImageJson.aspect_ratio || '9:16') === '16:9';
                  const exceedsLimit = expectedDurationSec > KEYFRAME_MORPH_MAX_SECONDS;
                  const voForEditing = liveMorphSpec.voiceover_for_editing;
                  return (
                    <div className="p-3.5 rounded-xl bg-[#fbf7f2] border border-cinema-accent/35 space-y-3 text-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Layers className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
                          <span className="font-bold text-ink">
                            Mode 2-Keyframe Start-Frame → End-Frame (Kling 3.0 / Runway / Luma / Veo)
                          </span>
                          <Badge variant="zinc">Klip {liveMorphSpec.clip_duration_seconds} detik · Visual &amp; SFX</Badge>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={
                            copiedKey === 'morph_i2v' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-cinema-accent" />
                            )
                          }
                          onClick={() =>
                            copyWithFeedback(
                              'morph_i2v',
                              liveMorphSpec.morph_transition_prompt,
                              'Prompt Transisi Start-to-End Keyframe'
                            )
                          }
                        >
                          {copiedKey === 'morph_i2v'
                            ? 'Prompt Morph Tersalin!'
                            : 'Salin Prompt Morphing'}
                        </Button>
                      </div>

                      {exceedsLimit && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              Durasi storyboard ini {expectedDurationSec} detik, melebihi batas {KEYFRAME_MORPH_MAX_SECONDS} detik untuk 1 klip Start → End Frame. Prompt morphing otomatis disesuaikan ke {KEYFRAME_MORPH_MAX_SECONDS} detik. Untuk video lebih panjang, susun ulang dengan format 4 atau 6 Panel.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleQuickDurationChange('10s')}
                            className="shrink-0 px-2.5 py-1 rounded-md bg-white border border-amber-300 font-semibold hover:bg-amber-100 cursor-pointer"
                          >
                            Ubah ke 10 Detik (0 Kredit)
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        {[
                          {
                            key: 'start' as const,
                            title: `Start Frame (${isStacked ? 'bagian atas' : 'bagian kiri'} gambar)`,
                            summary: liveMorphSpec.first_frame_keyframe.state_summary,
                            buttonLabel: 'Unduh Start Frame',
                          },
                          {
                            key: 'end' as const,
                            title: `End Frame (${isStacked ? 'bagian bawah' : 'bagian kanan'} gambar)`,
                            summary: liveMorphSpec.last_frame_keyframe.state_summary,
                            buttonLabel: 'Unduh End Frame',
                          },
                        ].map((frame) => (
                          <div
                            key={frame.key}
                            className="p-2.5 rounded-lg bg-white border border-paper-line flex flex-col justify-between gap-2"
                          >
                            <div>
                              <strong className="text-ink block">{frame.title}:</strong>
                              <span className="text-ink-secondary">{frame.summary}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDownloadKeyframe(frame.key)}
                              disabled={splittingKeyframe !== null}
                              title={
                                activeStoryboardImage
                                  ? 'Potong otomatis dari gambar 2-Keyframe (0 kredit)'
                                  : 'Render gambar storyboard terlebih dahulu'
                              }
                              className={`self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                                activeStoryboardImage
                                  ? 'bg-paper border-paper-line text-ink hover:border-cinema-accent/60 cursor-pointer'
                                  : 'bg-paper border-paper-line text-ink-muted cursor-not-allowed'
                              }`}
                            >
                              <Download className="w-3 h-3 text-cinema-accent" />
                              <span>
                                {splittingKeyframe === frame.key ? 'Memotong gambar...' : frame.buttonLabel}
                              </span>
                            </button>
                          </div>
                        ))}
                      </div>

                      {voForEditing.length > 0 && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-white border border-paper-line">
                          <span className="text-ink-secondary">
                            <strong className="text-ink">Dialog / voiceover dipisahkan dari prompt morphing</strong> agar wajah tidak rusak saat transisi. Rekam atau generate suaranya terpisah, lalu tempel saat editing.
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyWithFeedback(
                                'morph_vo',
                                voForEditing.join('\n'),
                                'Naskah Dialog / Voiceover untuk Editing'
                              )
                            }
                            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-paper border border-paper-line font-semibold text-ink hover:border-cinema-accent/60 cursor-pointer"
                          >
                            {copiedKey === 'morph_vo' ? (
                              <Check className="w-3 h-3 text-emerald-700" />
                            ) : (
                              <Mic className="w-3 h-3 text-cinema-accent" />
                            )}
                            <span>{copiedKey === 'morph_vo' ? 'Tersalin!' : 'Salin Dialog untuk Editing'}</span>
                          </button>
                        </div>
                      )}

                      <div className="rounded-lg bg-white border border-paper-line">
                        <button
                          type="button"
                          onClick={() => setShowMorphGuide((v) => !v)}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 font-semibold text-ink cursor-pointer"
                        >
                          <span>Cara Pakai Mode 2-Keyframe (4 Langkah)</span>
                          {showMorphGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                        {showMorphGuide && (
                          <ol className="list-decimal pl-7 pr-3 pb-3 space-y-1.5 text-ink-secondary leading-relaxed">
                            <li>
                              Pastikan gambar storyboard 2-Keyframe sudah dirender, lalu klik <strong className="text-ink">Unduh Start Frame</strong> dan <strong className="text-ink">Unduh End Frame</strong> (dipotong otomatis, 0 kredit).
                            </li>
                            <li>
                              Buka engine video yang mendukung First &amp; Last Frame (Kling 3.0, Runway, Luma, Veo, atau Wan), lalu unggah Start Frame ke slot <em>Start / First Frame</em> dan End Frame ke slot <em>End / Last Frame</em>.
                            </li>
                            <li>
                              Klik <strong className="text-ink">Salin Prompt Morphing</strong>, tempel ke kolom prompt, atur durasi klip {liveMorphSpec.clip_duration_seconds} detik dengan rasio {masterImageJson.aspect_ratio || '9:16'}, lalu generate.
                            </li>
                            <li>
                              {voForEditing.length > 0
                                ? 'Tambahkan dialog/voiceover hasil "Salin Dialog untuk Editing" beserta musik di aplikasi editing (CapCut, VN, dsb.).'
                                : 'Tambahkan musik atau efek suara di aplikasi editing (CapCut, VN, dsb.) jika diperlukan.'}
                            </li>
                          </ol>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {continuousClipsPack.shouldSegment && (
                  <div className="p-3.5 rounded-xl bg-emerald-50/75 border border-emerald-200 space-y-3 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Film className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span className="font-bold text-ink">
                            Paket Klip Sambung Otomatis ({continuousClipsPack.segmentCount} Segmen × ~{continuousClipsPack.avgClipSeconds}d · Maks 8d/Klip)
                          </span>
                          {continuousClipsPack.isGoogleFlow && (
                            <Badge variant="emerald">Hybrid Google Flow</Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-ink-secondary leading-relaxed">
                          Durasi {continuousClipsPack.totalSeconds} detik dibagi otomatis menjadi{' '}
                          <strong className="text-ink">{continuousClipsPack.segmentCount} klip berkelanjutan</strong>{' '}
                          agar gambar tetap konsisten (Hybrid Frame + Referensi) dan voiceover selesai rapi di jeda napas tanpa terpotong.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                        <Button
                          variant="ink"
                          size="sm"
                          icon={
                            copiedKey === 'continuous_all_segments' ? (
                              <Check className="w-3.5 h-3.5 text-emerald-300" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-paper" />
                            )
                          }
                          onClick={() =>
                            copyWithFeedback(
                              'continuous_all_segments',
                              continuousClipsPack.copyAllSegmentsPromptText,
                              `Semua ${continuousClipsPack.segmentCount} Prompt Segmen Sambung`
                            )
                          }
                        >
                          {copiedKey === 'continuous_all_segments'
                            ? 'Semua Segmen Tersalin!'
                            : `Salin Semua (${continuousClipsPack.segmentCount} Segmen)`}
                        </Button>
                        {includeVo && continuousClipsPack.fullContinuousVoiceoverScript && (
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={
                              copiedKey === 'continuous_full_vo' ? (
                                <Check className="w-3.5 h-3.5 text-emerald-700" />
                              ) : (
                                <Mic className="w-3.5 h-3.5 text-cinema-accent" />
                              )
                            }
                            onClick={() =>
                              copyWithFeedback(
                                'continuous_full_vo',
                                continuousClipsPack.fullContinuousVoiceoverScript,
                                hasActiveMicrodramaScenes
                                  ? 'Naskah Dialog Utuh (Tanpa Label Pembicara · 1 File TTS)'
                                  : 'Naskah Voiceover Utuh (Natural 1-File)'
                              )
                            }
                          >
                            {copiedKey === 'continuous_full_vo'
                              ? 'Naskah Utuh Tersalin!'
                              : hasActiveMicrodramaScenes
                                ? 'Salin Naskah Dialog (1 File)'
                                : 'Salin Naskah VO Utuh (1 File)'}
                          </Button>
                        )}
                      </div>
                    </div>

                    {includeVo && continuousClipsPack.fullContinuousVoiceoverScript && (
                      <div className="p-2.5 rounded-lg bg-white border border-emerald-200 space-y-1">
                        <div className="text-[11px] font-bold text-emerald-950">
                          {hasActiveMicrodramaScenes
                            ? 'Naskah Dialog Utuh (Tanpa Label Pembicara · 1 File TTS Natural):'
                            : 'Naskah Voiceover Utuh (Siap Baca / 1 File TTS Natural):'}
                        </div>
                        <p className="text-xs text-ink leading-relaxed">
                          &ldquo;{continuousClipsPack.fullContinuousVoiceoverScript}&rdquo;
                        </p>
                      </div>
                    )}

                    <div className="space-y-2.5 max-h-112 overflow-y-auto pr-1">
                      {continuousClipsPack.items.map((seg) => (
                        <div
                          key={`cont_seg_${seg.segmentNumber}`}
                          className="p-3 rounded-lg bg-white border border-paper-line space-y-2"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded bg-ink text-paper font-mono text-[11px] font-bold">
                                {seg.headerLabel}
                              </span>
                              <span className="font-semibold text-ink">{seg.beatTitle}</span>
                              <Badge variant="zinc">
                                {seg.startPanelNumber !== seg.endPanelNumber
                                  ? `Panel ${seg.startPanelNumber} → Panel ${seg.endPanelNumber}`
                                  : `Panel ${seg.startPanelNumber}`}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {panelCount >= 4 && activeStoryboardImage && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleDownloadSegmentFrames(
                                      seg.startPanelNumber,
                                      seg.endPanelNumber,
                                      seg.segmentNumber
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-semibold text-emerald-900 cursor-pointer"
                                >
                                  <Download className="w-3 h-3" />
                                  <span>
                                    {seg.startPanelNumber !== seg.endPanelNumber
                                      ? `Unduh Frame P${seg.startPanelNumber} & P${seg.endPanelNumber}`
                                      : `Unduh Frame P${seg.startPanelNumber}`}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  copyWithFeedback(
                                    `cont_seg_prompt_${seg.segmentNumber}`,
                                    seg.promptText,
                                    seg.headerLabel
                                  )
                                }
                                className="px-2.5 py-1 rounded bg-paper hover:bg-paper-subtle border border-paper-line text-[11px] font-semibold text-ink cursor-pointer"
                              >
                                {copiedKey === `cont_seg_prompt_${seg.segmentNumber}`
                                  ? '✓ Tersalin'
                                  : `Salin Segmen ${seg.segmentNumber}`}
                              </button>
                            </div>
                          </div>

                          <p className="text-[11px] text-ink-secondary">
                            {seg.flowUploadGuideId}
                          </p>

                          {includeVo && seg.voiceoverText && (
                            <div className="p-2 rounded-md bg-[#fbf7f2] border border-cinema-accent/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="text-[11px] text-ink leading-snug">
                                <strong className="text-cinema-accent">VO Segmen {seg.segmentNumber}: </strong>
                                &ldquo;{seg.voiceoverText}&rdquo;
                              </div>
                              <span className="shrink-0 text-[10px] font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                ~{seg.estimatedSpeechSeconds}d bicara · jeda napas {seg.breathingBufferSeconds}d
                              </span>
                            </div>
                          )}

                          <pre className="p-2.5 rounded-lg bg-[#161513] text-[#f3efe6] font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words">
                            {seg.promptText}
                          </pre>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <pre className="p-3.5 rounded-xl bg-[#161513] text-[#f3efe6] font-mono text-[11px] leading-relaxed overflow-x-auto max-h-120 overflow-y-auto border border-ink/20">
                  {JSON.stringify(masterVideoJson, null, 2)}
                </pre>
              </div>
            )}

            {!isAffiliateCategory && effectiveResultTab === 'panels_id' && (
              <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-2.5 max-h-135 overflow-y-auto">
                {scenes.map((scene, idx) => {
                  const slotTime = timelineSpec.slots[idx] || scene.timeHint || '';
                  const voEntry =
                    masterVideoJson.audio_design?.voiceover?.lines?.find(
                      (l) => l.time === slotTime
                    );
                  const voLine = voEntry?.line || '';
                  const voSpeaker = voEntry?.speaker || '';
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
                          {currentProject.categoryId === 'microdrama' ? `Dialog ${voSpeaker ? `— ${voSpeaker}: ` : ''}` : 'VO: '} &ldquo;{voLine}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {!isAffiliateCategory && isPlaybook && effectiveResultTab === 'char_sheets_clips' && (
              <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-4 max-h-140 overflow-y-auto">
                {/* Part A: Character Turnaround & Multi-Expression Design Sheet Prompts */}
                <div className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-ink">
                        A. Character Design Sheet Prompts (Turnaround + 4 Ekspresi · 0 Kredit)
                      </h4>
                      <p className="text-[11px] text-ink-secondary">
                        Tempel ke Gemini / ChatGPT / Flux / Midjourney untuk membuat gambar referensi tokoh (Depan, Belakang, Kiri, Kanan + 4 Ekspresi) sebelum masuk ke Kling Elements / Veo Ingredients.
                      </p>
                    </div>
                    {characterSheetPack.items.length > 0 && (
                      <Button
                        variant="ink"
                        size="sm"
                        icon={
                          copiedKey === 'char_sheets_all' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-paper" />
                          )
                        }
                        onClick={() =>
                          copyWithFeedback(
                            'char_sheets_all',
                            characterSheetPack.copyAllText,
                            'Semua Prompt Character Design Sheet'
                          )
                        }
                      >
                        {copiedKey === 'char_sheets_all'
                          ? 'Semua Sheet Tersalin!'
                          : `Salin Semua (${characterSheetPack.items.length} Tokoh)`}
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {characterSheetPack.items.map((sheet) => (
                      <div
                        key={`char_sheet_${sheet.index}`}
                        className="p-3 rounded-lg bg-white border border-paper-line space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded bg-[#fbf7f2] border border-cinema-accent/30 font-mono text-[11px] font-bold text-cinema-accent">
                              {sheet.slotLabel}
                            </span>
                            <span className="font-bold text-ink">{sheet.characterName}</span>
                            <span className="text-[11px] text-ink-secondary">({sheet.role})</span>
                            {sheet.hasPhotoLock && (
                              <Badge variant="emerald">Wajah Upload Terkunci</Badge>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              copyWithFeedback(
                                `char_sheet_${sheet.index}`,
                                sheet.promptText,
                                `Character Sheet — ${sheet.characterName}`
                              )
                            }
                            className="px-2.5 py-1 rounded bg-paper hover:bg-paper-subtle border border-paper-line text-[11px] font-semibold text-ink cursor-pointer"
                          >
                            {copiedKey === `char_sheet_${sheet.index}`
                              ? '✓ Sheet Tersalin'
                              : 'Salin Character Sheet'}
                          </button>
                        </div>
                        <pre className="p-2.5 rounded-lg bg-[#161513] text-[#f3efe6] font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words">
                          {sheet.promptText}
                        </pre>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Part B: Individual Per-Scene 6-8s Video Prompts with Speaker → Listener & Anti-Wrong-LipSync */}
                <div className="space-y-2.5 pt-3 border-t border-paper-line">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-ink">
                        B. Prompt Video Individual Per-Scene (~{individualClipsPack.clipDurationSeconds}d/Klip · Pembicara → Lawan Bicara)
                      </h4>
                      <p className="text-[11px] text-ink-secondary">
                        Setiap scene berdiri sendiri, hanya memuat karakter yang terlihat di frame, dan mengunci lip-sync hanya pada pembicara aktif agar lawan bicara tidak ikut komat-kamit.
                      </p>
                    </div>
                    <Button
                      variant="ink"
                      size="sm"
                      icon={
                        copiedKey === 'clips_batch_all' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-paper" />
                        )
                      }
                      onClick={() =>
                        copyWithFeedback(
                          'clips_batch_all',
                          individualClipsPack.copyAllBatchText,
                          `Batch ${individualClipsPack.items.length} Scene Video Prompts`
                        )
                      }
                    >
                      {copiedKey === 'clips_batch_all'
                        ? 'Batch Klip Tersalin!'
                        : `Salin Semua ${individualClipsPack.items.length} Klip`}
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {individualClipsPack.items.map((clip) => (
                      <div
                        key={`clip_prompt_${clip.sceneNumber}`}
                        className="p-3 rounded-lg bg-white border border-paper-line space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded bg-ink text-paper font-mono text-[11px] font-bold">
                              {clip.headerLabel}
                            </span>
                            <span className="font-semibold text-ink">{clip.beatTitle}</span>
                            <span className="font-mono text-[11px] text-ink-muted">
                              ~{clip.durationHintSeconds}s · Visible: {clip.visibleCharacters.join(', ') || 'Lead'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              copyWithFeedback(
                                `clip_prompt_${clip.sceneNumber}`,
                                clip.promptText,
                                clip.headerLabel
                              )
                            }
                            className="px-2.5 py-1 rounded bg-paper hover:bg-paper-subtle border border-paper-line text-[11px] font-semibold text-ink cursor-pointer"
                          >
                            {copiedKey === `clip_prompt_${clip.sceneNumber}`
                              ? '✓ Klip Tersalin'
                              : `Copy Scene ${clip.sceneNumber}`}
                          </button>
                        </div>
                        {clip.speakerAttribution && (
                          <div className="px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 font-medium text-[11px]">
                            Dialog &amp; Lip-Sync Aktif: {clip.speakerAttribution}
                          </div>
                        )}
                        <pre className="p-2.5 rounded-lg bg-[#161513] text-[#f3efe6] font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words">
                          {clip.promptText}
                        </pre>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Complete Step-by-Step Final Prompt Usage Tutorial (Updated Per 11 Dec 2026) */}
        <div className="pt-4 border-t border-paper-line space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <BookOpen className="w-4 h-4 text-cinema-accent shrink-0" />
                <h4 className="font-display text-sm font-bold text-ink">
                  Tutorial Lengkap &amp; Tata Cara Pakai Prompt Final
                </h4>
                <Badge variant="emerald">{finalUsageTutorial.updatedLabel}</Badge>
              </div>
              <p className="text-xs text-ink-secondary">
                Panduan praktis resmi menyesuaikan struktur hasil di atas (<strong className="text-ink">{panelCount} Panel · {expectedDurationSec} Detik</strong>) serta aturan terbaru masing-masing AI Video Generator — bebas aturan lawas.
              </p>
            </div>

            <div className="w-full lg:w-72 shrink-0">
              <Select
                label="Pilih AI Video Generator Tujuan"
                value={activeTutorialModelId}
                onChange={(e) => setTutorialModelOverride(e.target.value)}
                options={MODEL_CAPABILITIES.map((m) => ({
                  value: m.modelId,
                  label:
                    m.modelId === 'google-veo-3-1'
                      ? 'Google Flow — Animate (Omni Flash 1.2 / Veo 3.1 Lite)'
                      : m.displayName,
                }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
            <div className="p-2.5 rounded-lg bg-paper border border-paper-line">
              <span className="font-bold text-ink block mb-0.5">Batas Klip Resmi Engine:</span>
              <span className="text-ink-secondary">{finalUsageTutorial.maxSingleClipSpec}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-paper border border-paper-line">
              <span className="font-bold text-ink block mb-0.5">Slot Upload Gambar / Referensi:</span>
              <span className="text-ink-secondary">{finalUsageTutorial.referenceSlotsSpec}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-paper border border-paper-line">
              <span className="font-bold text-ink block mb-0.5">Mode Audio &amp; Voiceover:</span>
              <span className="text-ink-secondary">{finalUsageTutorial.audioSpec}</span>
            </div>
          </div>

          {finalUsageTutorial.recommendations && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-2 text-[11px]">
              <div className="font-bold text-ink">
                Rekomendasi Durasi & Parameter Google Flow
              </div>
              <p className="text-ink-secondary leading-relaxed">
                {finalUsageTutorial.recommendations.summary}
              </p>
              {finalUsageTutorial.recommendations.durationNotice && (
                <p className="font-semibold text-ink leading-relaxed">
                  {finalUsageTutorial.recommendations.durationNotice}
                </p>
              )}
              <ul className="list-disc pl-5 space-y-1 text-ink-secondary leading-relaxed">
                {finalUsageTutorial.recommendations.parameters.map((item, index) => (
                  <li key={`flow_recommendation_${index}`}>{item}</li>
                ))}
              </ul>
              <p className="text-ink-secondary leading-relaxed">
                {finalUsageTutorial.recommendations.promptIntegrityNote}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {finalUsageTutorial.steps.map((st) => (
              <div
                key={`final_tut_step_${st.stepNumber}`}
                className="p-3.5 rounded-xl bg-paper border border-paper-line space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-ink text-paper text-[11px] font-bold flex items-center justify-center shrink-0">
                    {st.stepNumber}
                  </span>
                  <h5 className="text-xs font-bold text-ink leading-snug">{st.title}</h5>
                </div>
                <p className="text-[11px] text-ink-secondary leading-relaxed pl-7">{st.detail}</p>
              </div>
            ))}
          </div>

          {finalUsageTutorial.avoidLegacyRules.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-300/80 space-y-1.5 text-[11px]">
              <div className="font-bold text-amber-950 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>Yang Wajib Dihindari di {finalUsageTutorial.generatorName} (Jangan Pakai Aturan Lama):</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-amber-950/90 leading-relaxed">
                {finalUsageTutorial.avoidLegacyRules.map((rule, rIdx) => (
                  <li key={`legacy_avoid_${rIdx}`}>{rule}</li>
                ))}
              </ul>
            </div>
          )}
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
