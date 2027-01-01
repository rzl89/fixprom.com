import { usePromptInspector, PromptInspector, MarkedJson } from '@/components/studio/PromptInspector';
import { BYOK_VIDEO_CONNECT_RELEASED } from '@/lib/connect-release.mjs';
import React, { useState, useEffect } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { useProjectStore } from '@/stores/project-store';
import { useSubscriptionStore, isPaidTier, canAccessVisualTools, defaultCreditsForTier } from '@/stores/subscription-store';
import { useAdminStore } from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { supportsByokScene } from '@/lib/byok-providers.mjs';
import { useByokStore } from '@/stores/byok-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import { getCategoryToolRecommendations } from '@/lib/category-tool-recommendations';
import {
  developStoryFromIdea,
  renderStoryboardImageForProject,
  preRenderModelExpressionWithAiTool,
} from '@/lib/ai-generator';
import {
  BentoTile,
  Button,
  Badge,
  Input,
  Select,
  Modal,
  GenerationProgressInfographic,
  ScoreInfographicCard,
  computePromptScoreMetrics,
} from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { MODEL_CAPABILITIES, getModelCapability } from '@/lib/model-catalog';
import { VISUAL_STYLES, getVisualStyleById } from '@/lib/visual-styles-catalog';
import { getCategoryById } from '@/context-engine';
import { runQualityControl } from '@/lib/qc-engine';
import {
  compileProjectPrompts,
  exportProductionSheetMarkdown,
  exportProjectJSON,
  generateStoryboardImageJson,
  generateStoryboardVideoJson,
  validateStoryboardPackage,
  shouldIncludeVoiceoverInVideo,
  applyVoiceoverModeToVideoJson,
  applyVisualStyleToProject,
  applyDurationToProject,
  applyReferenceSettingsToProject,
} from '@/lib/prompt-compiler';
import {
  parseDurationSeconds,
  formatDurationPreset,
  buildPanelTimelineSpec,
  synchronizeVideoJsonDuration,
  synchronizePlanSummaryDuration,
} from '@/lib/flowstoryboard/video-duration.mjs';
import {
  getCategoryMediaRule,
  getCategoryModelActingSpec,
  normalizeReferenceLockMode,
} from '@/lib/flowstoryboard/category-media-rules.mjs';
import { getTimeTravelLocationById } from '@/data/time-travel-locations.mjs';
import { compressImageToDataUrl, compressDataUrlForMaxDim } from '@/lib/image-compress';
import type {
  ContentIdea,
  DurationRange,
  ReferenceLockMode,
  Scene,
  VisualStyle,
  StoryboardImagePromptJSON,
  StoryboardVideoPromptJSON,
  StoryboardValidationReport,
} from '@/types';
import {
  Copy,
  Download,
  AlertTriangle,
  AlertCircle,
  Lock,
  Unlock,
  Plus,
  Trash2,
  Film,
  Camera,
  Sliders,
  RotateCw,
  Sparkles,
  Zap,
  Crown,
  CheckCircle2,
  Grid,
  Mic,
  Clock,
  Upload,
  X,
  UserCheck,
  Image as ImageIcon,
  VolumeX,
  MapPin,
  Lightbulb,
  Ban,
  ZoomIn,
  Wand2,
} from 'lucide-react';

const sessionLosslessStoryboardPng = new Map<string, string>();

const DURATION_OPTIONS: Array<{ value: DurationRange; label: string }> = [
  { value: '5s', label: '5 Detik (Micro Bump / Loop)' },
  { value: '10s', label: '10 Detik (Fast Ad / Hook)' },
  { value: '15s', label: '15 Detik (Shorts / Reels Fast)' },
  { value: '30s', label: '30 Detik (Story / Produk Optimal)' },
  { value: '60s', label: '60 Detik (1 Menit Penuh)' },
  { value: '90s', label: '90 Detik (Deep Narrative)' },
  { value: '1-3min', label: '1–3 Menit (120s Mini-Doc)' },
];

const FRAMING_OPTIONS = [
  { value: 'Extreme Close-Up', label: 'Extreme Close-Up (Detail Mata/Objek)' },
  { value: 'Close-Up', label: 'Close-Up (Wajah Penuh)' },
  { value: 'Medium Close-Up', label: 'Medium Close-Up (Dada ke Atas)' },
  { value: 'Medium Shot', label: 'Medium Shot (Pinggang ke Atas)' },
  { value: 'Cowboy Shot', label: 'Cowboy Shot (Lutut ke Atas)' },
  { value: 'Wide Shot', label: 'Wide Shot (Seluruh Badan & Latar)' },
  { value: 'Extreme Wide Shot', label: 'Extreme Wide Shot (Pemandangan Luas)' },
];

const ANGLE_OPTIONS = [
  { value: 'Eye-level', label: 'Eye-Level (Sejajar Mata / Realistis)' },
  { value: 'Low angle', label: 'Low Angle (Dari Bawah / Menegangkan)' },
  { value: 'High angle', label: 'High Angle (Dari Atas / Subjek Rentan)' },
  { value: 'Over-the-shoulder', label: 'Over-The-Shoulder (Dari Balik Bahu)' },
  { value: 'Dutch angle', label: 'Dutch Angle (Miring / Distorsi Dramatis)' },
  { value: "Bird's-eye view", label: "Bird's Eye (Tegak Lurus Langit / Peta)" },
  { value: "Worm's-eye view", label: "Worm's Eye (Menempel di Lantai)" },
];

const MOVEMENT_OPTIONS = [
  { value: 'Static tripod', label: 'Static (Tripod Tanpa Gerakan)' },
  { value: 'Slow push in', label: 'Slow Push In (Maju Perlahan ke Subjek)' },
  { value: 'Pull out', label: 'Pull Out / Zoom Out (Mundur Menjauh)' },
  { value: 'Tracking right', label: 'Tracking Right (Kamera Mengikuti ke Kanan)' },
  { value: 'Tracking left', label: 'Tracking Left (Kamera Mengikuti ke Kiri)' },
  { value: 'Pan left', label: 'Pan Left (Menoleh ke Sisi Kiri)' },
  { value: 'Pan right', label: 'Pan Right (Menoleh ke Sisi Kanan)' },
  { value: 'Tilt up', label: 'Tilt Up (Kamera Mendongak ke Atas)' },
  { value: 'Tilt down', label: 'Tilt Down (Kamera Menunduk ke Bawah)' },
  { value: 'Orbit around subject', label: 'Orbit 360 (Memutar Keliling Subjek)' },
  { value: 'Crane shot down', label: 'Crane / Drone Down (Turun Vertikal)' },
  { value: 'Handheld subtle shake', label: 'Handheld (Goyangan Alami Tangan)' },
];

const TIME_OF_DAY_OPTIONS = [
  { value: 'Golden hour', label: 'Golden Hour (Senja Keemasan Hangat)' },
  { value: 'Blue hour', label: 'Blue Hour (Pendar Dingin Senja/Fajar)' },
  { value: 'Bright midday sunlight', label: 'Siang Terik (Bright Midday)' },
  { value: 'Soft morning light', label: 'Pagi Hari (Soft Morning Light)' },
  { value: 'Overcast diffuse daylight', label: 'Mendung Halus (Overcast)' },
  { value: 'Twilight dusk', label: 'Twilight / Remang Senja' },
  { value: 'Malam hari', label: 'Malam Hari (Interior Lampu Hangat)' },
  { value: 'Midnight city ambient light', label: 'Tengah Malam (Lampu Jalan & Kota)' },
  { value: 'Moody neon lighting', label: 'Moody Neon (Cyberpunk / Lampu Toko)' },
];

const WEATHER_OPTIONS = [
  { value: 'Cerah & Jernih', label: 'Cerah & Jernih (Clear Atmosphere)' },
  { value: 'Hujan & Pantulan Aspal Basah', label: 'Hujan & Pantulan Aspal Basah' },
  { value: 'Berkabut & Volumetric Haze', label: 'Berkabut & Volumetric Haze' },
  { value: 'Mendung Berawan', label: 'Mendung Berawan (Cloudy Overcast)' },
  { value: 'Angin Berhembus Kencang', label: 'Angin Berhembus Kencang (Windy)' },
  { value: 'Suasana Temaram Hening', label: 'Suasana Temaram Hening & Gelap' },
];

function buildSelectOptions(presets: { value: string; label: string }[], currentVal?: string) {
  if (!currentVal) return presets;
  const exists = presets.some((p) => p.value.toLowerCase() === currentVal.trim().toLowerCase());
  if (exists) return presets;
  return [{ value: currentVal, label: `${currentVal} (Kustom / AI)` }, ...presets];
}

function formatQCFieldLabel(field: string): string {
  if (field.includes('continuityAnchors')) return 'Konsistensi Karakter';
  if (field.includes('dialogue')) return 'Panjang Dialog';
  if (field.includes('imagePrompt')) return 'Prompt Gambar';
  if (field.includes('videoPrompt')) return 'Prompt Video';
  if (field.includes('location')) return 'Detail Lokasi';
  if (field.includes('sceneCount')) return 'Jumlah Adegan';
  if (field.includes('duplicate')) return 'Nomor Adegan';
  if (field.includes('beatTitle')) return 'Judul Adegan';
  if (field.includes('summary')) return 'Ringkasan Cerita';
  if (field.includes('modelCapability')) return 'Kesesuaian Format AI';
  return 'Tips Kualitas';
}

export const PromptDeskPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language, t } = useLanguageStore();
  const {
    projects,
    currentProject,
    createProject,
    setCurrentProject,
    updateScene,
    setScenes,
    setQCResult,
    setTargetModel,
  } = useProjectStore();
  const {
    subscription,
    isSyncingProfile,
    hasSufficientCredits,
    deductCredits,
    incrementStoryboardCount,
  } = useSubscriptionStore();
  const { isSubmitting: isDispatchingByok, dispatchVideoSceneJob } = useByokStore();
  const { startToolFromStudio } = useStudioBridgeStore();
  const byokEnabled = useAdminStore((s) => s.settings.byokEnabled !== false);
  const isPaid = isPaidTier(subscription.tier);
  const canRenderVisuals = canAccessVisualTools(subscription);

  const inspectProject = usePromptInspector();
  const [activeModelId, setActiveModelId] = useState<string>(
    currentProject?.targetModel || 'universal-neutral'
  );
  const [selectedSceneIndex, setSelectedSceneIndex] = useState<number>(0);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<'markdown' | 'json'>('markdown');
  const [exportContent, setExportContent] = useState('');
  const [voiceoverModalOpen, setVoiceoverModalOpen] = useState(false);
  const [voiceoverCopyMode, setVoiceoverCopyMode] = useState<'clean' | 'detailed'>('clean');
  const [isRegeneratingStoryboard, setIsRegeneratingStoryboard] = useState(false);
  const [isRegeneratingScene, setIsRegeneratingScene] = useState(false);
  const [isRenderingStoryboardImage, setIsRenderingStoryboardImage] = useState(false);
  const [storyboardRenderError, setStoryboardRenderError] = useState<string | null>(null);
  const [storyboardZoomOpen, setStoryboardZoomOpen] = useState(false);
  const [isPreRenderingDeskModel, setIsPreRenderingDeskModel] = useState(false);
  const autoRenderGuardRef = React.useRef<string | null>(null);
  const [hasPendingAiStyleRewrite, setHasPendingAiStyleRewrite] = useState(false);
  const [hasPendingVisionRewrite, setHasPendingVisionRewrite] = useState(false);
  const [studioTab, setStudioTab] = useState<'master_image' | 'master_video' | 'scenes' | 'validation'>('master_image');
  const [copiedBlock, setCopiedBlock] = useState<'block1' | 'block2' | null>(null);
  const activeCategory = currentProject?.categoryId
    ? getCategoryById(currentProject.categoryId, language) || getCategoryById(currentProject.categoryId)
    : null;

  // Sync activeModelId when currentProject changes
  useEffect(() => {
    if (currentProject?.targetModel) {
      setActiveModelId(currentProject.targetModel);
    }
  }, [currentProject?.id, currentProject?.targetModel]);

  // Auto-connect first project if no active project is currently selected
  useEffect(() => {
    if (!currentProject && projects.length > 0) {
      setCurrentProject(projects[0]);
    }
  }, [currentProject, projects, setCurrentProject]);

  const scenes = currentProject?.scenes || [];
  const currentScene = scenes[selectedSceneIndex] || null;
  const activeModel = getModelCapability(activeModelId);
  const activeVisualStyle = (
    currentProject?.selectedIdea?.visualStyle ||
    currentProject?.contextProfile?.visualStyle ||
    'cinematic_realistic'
  ) as VisualStyle;

  // Auto-run QC when scenes or model change
  const sceneCount = scenes.length;
  useEffect(() => {
    if (scenes.length > 0) {
      const qc = runQualityControl({
        scenes,
        targetModelId: activeModelId,
        categoryId: currentProject?.categoryId || currentProject?.selectedIdea?.categoryId || '',
      });
      setQCResult(qc);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneCount, activeModelId, setQCResult]);

  const handleModelChange = (modelId: string) => {
    setActiveModelId(modelId);
    setTargetModel(modelId);
    showToast({
      type: 'info',
      title: 'Target Model Diperbarui',
      message: `Prompt disesuaikan dengan kapabilitas ${getModelCapability(modelId).displayName}`,
    });
  };

  const handleVisualStyleChange = (nextStyle: VisualStyle) => {
    if (!currentProject) return;
    const patch = applyVisualStyleToProject(currentProject, nextStyle, activeModelId);
    useProjectStore.getState().updateCurrentProject(patch);
    if (patch.scenes && patch.scenes.length > 0) {
      setQCResult(
        runQualityControl({
          scenes: patch.scenes,
          targetModelId: activeModelId,
          categoryId: patch.categoryId || currentProject?.categoryId || '',
        })
      );
    }
    setHasPendingAiStyleRewrite(true);
    const styleInfo = getVisualStyleById(nextStyle);
    showToast({
      type: 'success',
      title: 'Gaya Visual Diperbarui (0 Kredit)',
      message: `Seluruh prompt & storyboard langsung disinkronkan ke "${styleInfo.name}".`,
    });
  };

  const handleDurationChange = (nextDuration: DurationRange) => {
    if (!currentProject) return;
    const patch = applyDurationToProject(currentProject, nextDuration);
    useProjectStore.getState().updateCurrentProject(patch);
    try {
      const raw = localStorage.getItem('fixprom_user_studio_prefs');
      const current = raw ? JSON.parse(raw) : {};
      localStorage.setItem('fixprom_user_studio_prefs', JSON.stringify({ ...current, defaultDuration: nextDuration }));
    } catch {}
    const totalSec = parseDurationSeconds(nextDuration, 15);
    showToast({
      type: 'success',
      title: `Durasi Video Diperbarui ke ${totalSec} Detik (0 Kredit)`,
      message: `Timeline CODE BLOCK 2, voiceover window, dan validasi otomatis disinkronkan ke ${totalSec}.0 detik.`,
    });
  };

  const isAdCategory =
    currentProject?.categoryId === 'affiliate-marketing' ||
    currentProject?.categoryId === 'product-story';
  const deskMediaRule = getCategoryMediaRule(
    currentProject?.categoryId || '',
    isAdCategory ? 'ad' : 'clip'
  );
  const activeModelRefImg =
    currentProject?.modelReferenceImage ||
    currentProject?.selectedIdea?.modelReferenceImage ||
    currentProject?.characters?.[0]?.photoReference ||
    undefined;
  const activeProductRefImg =
    currentProject?.productReferenceImage ||
    currentProject?.selectedIdea?.productReferenceImage ||
    undefined;
  const activeReferenceLockMode: ReferenceLockMode = normalizeReferenceLockMode(
    currentProject?.referenceLockMode || currentProject?.selectedIdea?.referenceLockMode,
    currentProject?.categoryId
  );
  const hasVisionRefs = Boolean(activeModelRefImg || activeProductRefImg);
  const regenerateStoryboardCost = canRenderVisuals ? 15 : hasVisionRefs ? 4 : 3;
  const deskActingSpec = getCategoryModelActingSpec(currentProject?.categoryId || '', {
    referenceLockMode: activeReferenceLockMode,
    cameraMode: currentProject?.cameraMode,
  });
  const activeDeskTimeTravelLocationId =
    currentProject?.categoryId === 'time-travel'
      ? currentProject?.timeTravelLocationId || currentProject?.selectedIdea?.timeTravelLocationId
      : undefined;
  const activeDeskTimeTravelPreset = activeDeskTimeTravelLocationId
    ? getTimeTravelLocationById(activeDeskTimeTravelLocationId)
    : null;

  const handleDeskPreRenderExpression = async () => {
    if (!currentProject || !activeModelRefImg) return;
    if (!canRenderVisuals) {
      showToast({
        type: 'warning',
        title: 'Kuota Trial / Kredit Diperlukan',
        message:
          'Pre-Render Lembar Ekspresi AI Image Tools memerlukan sisa kredit Free Trial 24 jam aktif atau paket Creator Pro.',
      });
      return;
    }
    if (!hasSufficientCredits(15)) {
      showToast({
        type: 'warning',
        title: 'Saldo Kredit Tidak Mencukupi',
        message: 'Pre-Render Lembar Ekspresi AI Image Tool membutuhkan 15 Kredit AI.',
      });
      navigate('/pricing');
      return;
    }
    setIsPreRenderingDeskModel(true);
    try {
      const res = await preRenderModelExpressionWithAiTool({
        modelImageDataUrl: activeModelRefImg,
        categoryId: currentProject.categoryId,
        referenceLockMode: activeReferenceLockMode,
        extraContextBrief: activeDeskTimeTravelPreset
          ? `Target Era & Location: ${activeDeskTimeTravelPreset.titleEn} (${activeDeskTimeTravelPreset.eraWardrobeHint}).`
          : undefined,
      });
      const compactSheet = await compressDataUrlForMaxDim(res.imageDataUrl, 896, 0.86);
      const patch = applyReferenceSettingsToProject(
        currentProject,
        { modelReferenceImage: compactSheet, modelReferenceName: `ekspresi-${res.toolId}.jpg` },
        activeModelId
      );
      useProjectStore.getState().updateCurrentProject(patch);
      setHasPendingVisionRewrite(true);
      await deductCredits(res.creditsCost || 15, 'nano_banana_medium');
      showToast({
        type: 'success',
        title: 'Lembar Ekspresi Model Siap!',
        message: `Diproses via "${res.toolTitle}". Klik "Render dgn Model Baru" untuk merender ulang gambar storyboard!`,
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Memproses AI Image Tool',
        message: err?.message || 'Terjadi gangguan saat memproses lembar ekspresi.',
      });
    } finally {
      setIsPreRenderingDeskModel(false);
    }
  };

  const handleDeskReferenceUpload = async (slot: 'model' | 'product', file: File) => {
    if (!currentProject) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const patch =
        slot === 'model'
          ? applyReferenceSettingsToProject(
              currentProject,
              { modelReferenceImage: dataUrl, modelReferenceName: file.name },
              activeModelId
            )
          : applyReferenceSettingsToProject(
              currentProject,
              { productReferenceImage: dataUrl, productReferenceName: file.name },
              activeModelId
            );
      useProjectStore.getState().updateCurrentProject(patch);
      setHasPendingVisionRewrite(true);
      showToast({
        type: 'success',
        title: slot === 'model' ? 'Foto Model/Subjek Terpasang!' : 'Foto Produk/Objek Terpasang!',
        message: 'Referensi langsung dikunci ke CODE BLOCK 1 & 2. Klik "Analisis AI Vision" jika ingin AI mendeskripsikan ulang detail fisik foto.',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Memuat Gambar',
        message: err?.message || 'Pastikan file gambar valid (JPG/PNG/WEBP).',
      });
    }
  };

  const handleDeskReferenceRemove = (slot: 'model' | 'product') => {
    if (!currentProject) return;
    const patch =
      slot === 'model'
        ? applyReferenceSettingsToProject(
            currentProject,
            { modelReferenceImage: null, modelReferenceName: null },
            activeModelId
          )
        : applyReferenceSettingsToProject(
            currentProject,
            { productReferenceImage: null, productReferenceName: null },
            activeModelId
          );
    useProjectStore.getState().updateCurrentProject(patch);
    setHasPendingVisionRewrite(false);
    showToast({
      type: 'info',
      title: 'Foto Referensi Dihapus',
      message: 'Anchor storyboard disinkronkan kembali tanpa lampiran foto tersebut.',
    });
  };

  const handleReferenceLockModeChange = (nextMode: ReferenceLockMode) => {
    if (!currentProject) return;
    const patch = applyReferenceSettingsToProject(
      currentProject,
      { referenceLockMode: nextMode },
      activeModelId
    );
    useProjectStore.getState().updateCurrentProject(patch);
    if (activeModelRefImg) {
      setHasPendingVisionRewrite(true);
    }
    showToast({
      type: 'success',
      title:
        nextMode === 'face_only_adaptive'
          ? 'Mode: Kunci Wajah Saja (Kostum Adaptif)'
          : 'Mode: Kunci Wajah + Pakaian Utuh',
      message:
        nextMode === 'face_only_adaptive'
          ? 'Identitas wajah dikunci 100%, kostum diizinkan beradaptasi sesuai era sejarah/cerita (0 Kredit).'
          : 'Wajah sekaligus pakaian dikunci penuh sesuai foto referensi di seluruh panel (0 Kredit).',
    });
  };

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast({
      type: 'success',
      title: 'Tersalin ke Clipboard!',
      message: `${label} siap ditempel di AI generator.`,
    });
  };

  const handleCopyAllImagePrompts = () => {
    if (!currentProject || scenes.length === 0) return;
    const compiled = compileProjectPrompts(currentProject, activeModelId);
    const text = compiled
      .map((s) => `// Scene ${s.sceneNumber}: ${s.beatTitle}\n${s.imagePrompt}`)
      .join('\n\n');
    handleCopyText(text, 'Semua Image Prompts');
  };

  const handleCopyAllVideoPrompts = () => {
    if (!currentProject || scenes.length === 0) return;
    const compiled = compileProjectPrompts(currentProject, activeModelId);
    const text = compiled
      .map((s) => {
        const sceneCode = `SCENE ${String(s.sceneNumber).padStart(2, '0')}`;
        const audio = s.audioInstruction ? `\nAudio/ASMR: ${s.audioInstruction}` : '';
        return `${sceneCode} — ${s.beatTitle}\n${s.videoPrompt}${audio}`;
      })
      .join('\n\n');
    handleCopyText(text, 'COPY ALL Video Clip Prompts');
  };

  const getCleanVoiceoverText = () => {
    return scenes
      .map((s) => {
        const vo = (s as any).voiceoverLine || s.dialogue || s.narration || '';
        return vo.trim();
      })
      .filter((l) => l.length > 0)
      .join(' ');
  };

  const getDetailedVoiceoverText = () => {
    return scenes
      .map((s, i) => {
        const vo = (s as any).voiceoverLine || s.dialogue || s.narration || '';
        return vo.trim() ? `[Panel ${i + 1} – ${s.beatTitle || `Adegan ${i + 1}`}]\n${vo.trim()}` : '';
      })
      .filter((l) => l.length > 0)
      .join('\n\n');
  };

  const handleCopyVoiceover = async (mode: 'clean' | 'detailed' = 'clean') => {
    if (!currentProject || scenes.length === 0) {
      showToast({ type: 'warning', title: 'Belum Ada Storyboard', message: 'Generate storyboard terlebih dahulu.' });
      return;
    }
    const text = mode === 'clean' ? getCleanVoiceoverText() : getDetailedVoiceoverText();
    if (!text) {
      showToast({ type: 'warning', title: 'Naskah Voiceover Kosong', message: 'Pastikan setiap adegan memiliki baris voiceover.' });
      return;
    }
    await navigator.clipboard.writeText(text);
    showToast({
      type: 'success',
      title: mode === 'clean' ? 'Naskah Bersih Tersalin!' : 'Naskah Berlabel Tersalin!',
      message: mode === 'clean'
        ? 'Teks murni siap dipaste langsung ke CapCut TTS / TikTok Voice tanpa label panel.'
        : 'Format per panel tersalin untuk referensi audio editing.',
    });
  };

  const handleOpenExport = (format: 'markdown' | 'json') => {
    if (!currentProject) {
      showToast({ type: 'warning', title: 'Belum Ada Proyek Aktif', message: 'Buat proyek terlebih dahulu.' });
      return;
    }
    setExportFormat(format);
    if (format === 'markdown') {
      setExportContent(exportProductionSheetMarkdown(currentProject));
    } else {
      setExportContent(exportProjectJSON(currentProject));
    }
    setExportModalOpen(true);
  };

  const handleDownloadFile = () => {
    const filename = `${currentProject?.name.toLowerCase().replace(/\s+/g, '_') || 'fixprom_project'}.${
      exportFormat === 'markdown' ? 'md' : 'json'
    }`;
    const blob = new Blob([exportContent], {
      type: exportFormat === 'markdown' ? 'text/markdown;charset=utf-8' : 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast({
      type: 'success',
      title: 'File Berhasil Diunduh',
      message: `Tersimpan sebagai ${filename}`,
    });
  };

  const handleAddScene = () => {
    try {
      let project = currentProject;
      if (!project) {
        if (projects.length > 0) {
          project = projects[0];
          setCurrentProject(project);
        } else {
          project = createProject('Proyek Video Baru', 'time-travel', 'indonesia_natural');
          setCurrentProject(project);
        }
      }

      const activeScenes = project.scenes || [];
      const nextNum = activeScenes.length + 1;
      const env = project.contextProfile?.environment || 'urban';

      const newScene: Scene = {
        id: `scene_${Date.now()}_${nextNum}`,
        projectId: project.id,
        sceneNumber: nextNum,
        beatTitle: `Scene ${nextNum}: New Beat`,
        purpose: 'Melanjutkan perkembangan cerita',
        summary: 'Deskripsi adegan baru...',
        location: {
          environmentType: env,
          description: 'Latar tempat adegan',
          timeOfDay: 'Daytime',
          weather: 'Clear',
        },
        characterActions: 'Karakter melakukan tindakan utama.',
        props: [],
        camera: {
          shot: 'Medium Shot',
          angle: 'Eye-level',
          movement: 'Slow tracking',
          framing: 'Rule of thirds',
        },
        lighting: 'Natural ambient lighting',
        continuityAnchors: [],
        imagePrompt: 'Cinematic wide shot of the environment with dramatic lighting and natural textures.',
        videoPrompt: 'Camera slowly tracks forward into the scene with natural cinematic motion.',
        negativePrompt: 'blurry, distorted, low quality',
        locked: false,
      };

      setScenes([...activeScenes, newScene]);
      setSelectedSceneIndex(activeScenes.length);
      showToast({
        type: 'success',
        title: 'Adegan Ditambahkan',
        message: `Scene ${nextNum} berhasil dibuat.`,
      });
    } catch (err: any) {
      console.error('Failed to add scene:', err);
      showToast({
        type: 'error',
        title: 'Gagal Menambah Adegan',
        message: err?.message || 'Terjadi gangguan saat membuat adegan.',
      });
    }
  };

  const handleDeleteScene = (sceneNum: number) => {
    if (scenes.length <= 1) {
      showToast({ type: 'warning', title: 'Minimal 1 Adegan', message: 'Tidak dapat menghapus adegan terakhir.' });
      return;
    }
    const filtered = scenes.filter((s) => s.sceneNumber !== sceneNum);
    // Renumber sequentially
    const renumbered = filtered.map((s, idx) => ({ ...s, sceneNumber: idx + 1 }));
    setScenes(renumbered);
    setSelectedSceneIndex(Math.max(0, selectedSceneIndex - 1));
    showToast({
      type: 'info',
      title: 'Adegan Dihapus',
      message: `Adegan telah dinomori ulang secara berurutan.`,
    });
  };

  const getIdeaContext = (): ContentIdea => {
    if (!currentProject?.categoryId || !getCategoryById(currentProject.categoryId) ||
        (currentProject.selectedIdea && currentProject.selectedIdea.categoryId !== currentProject.categoryId)) {
      throw new Error('Kategori ide dan proyek tidak cocok. Buka kembali proyek yang sesuai.');
    }
    if (currentProject?.selectedIdea) {
      return {
        ...currentProject.selectedIdea,
        platform: currentProject.platform || currentProject.selectedIdea.platform,
        targetModel: activeModelId || currentProject.targetModel,
        visualStyle: currentProject.contextProfile?.visualStyle || currentProject.selectedIdea.visualStyle,
      };
    }
    const isAd =
      currentProject?.categoryId === 'affiliate-marketing' ||
      currentProject?.categoryId === 'product-story';
    return {
      id: `idea_${currentProject?.id || 'proj'}_${Date.now()}`,
      categoryId: currentProject?.categoryId || '',
      title: currentProject?.name || 'Proyek Video Pendek',
      hook: currentProject?.scenes[0]?.summary || 'Hook pembuka visual dramatis 1-3 detik...',
      premise: currentProject?.name || 'Premis cerita video pendek',
      synopsis: currentProject?.scenes.map((s) => s.summary).join(' ') || 'Sinopsis alur video.',
      storyBeats: currentProject?.scenes.map((s) => s.beatTitle) || ['Beat 1', 'Beat 2', 'Beat 3', 'Beat 4'],
      conflict: 'Eskalasi ketegangan dan dilema utama dalam cerita.',
      ending: currentProject?.scenes[currentProject.scenes.length - 1]?.summary || 'Payoff akhir cerita.',
      estimatedDuration:
        currentProject?.selectedIdea?.estimatedDuration ||
        (typeof currentProject?.masterStoryboardVideoPrompt === 'object' &&
        currentProject.masterStoryboardVideoPrompt &&
        currentProject.masterStoryboardVideoPrompt.duration_seconds
          ? (formatDurationPreset(currentProject.masterStoryboardVideoPrompt.duration_seconds) as DurationRange)
          : isAd
          ? '10s'
          : '15s'),
      visualStyle: currentProject?.contextProfile?.visualStyle || 'cinematic_realistic',
      platform: currentProject?.platform,
      targetModel: activeModelId,
      storyboardType: isAd ? 'ad' : 'clip',
      suggestedLocation: currentProject?.scenes[0]?.location?.description || 'Latar sinematik',
      localizationNotes: 'Adaptasi kontekstual natural.',
      creativeRationale: 'Format visual dirancang untuk retensi audiens tinggi.',
      saved: true,
      creativeFramework: currentProject?.creativeFramework,
      hookStyle: currentProject?.hookStyle,
      globalGuidance: currentProject?.globalGuidance,
      createdAt: new Date().toISOString(),
    };
  };

  const handleRegenerateStoryboard = async () => {
    if (!currentProject) {
      showToast({
        type: 'warning',
        title: 'Belum Ada Proyek Aktif',
        message: 'Silakan buka atau buat proyek terlebih dahulu di Idea Studio.',
      });
      return;
    }

    if (!hasSufficientCredits(regenerateStoryboardCost)) {
      showToast({
        type: 'warning',
        title: 'Pemberitahuan Kuota Akun',
        message: 'Halo! Kuota Free Trial untuk perangkat atau jaringan internet ini sebelumnya telah digunakan. Silakan upgrade ke Creator Pro untuk menggunakan seluruh fitur studio kreatif tanpa batas.',
      });
      navigate('/pricing');
      return;
    }

    setIsRegeneratingStoryboard(true);
    try {
      const idea = getIdeaContext();
      const isAd =
        currentProject.categoryId === 'affiliate-marketing' ||
        currentProject.categoryId === 'product-story';
      const targetSceneCount = scenes.length || (isAd || currentProject.categoryId==='time-travel' ? 9 : 8);
      const developed = await developStoryFromIdea(
        idea,
        targetSceneCount,
        activeModelId,
        currentProject.contextProfile?.dialogLanguage || 'indonesian',
        {
          platform: currentProject.platform || idea.platform,
          visualStyle: currentProject.contextProfile?.visualStyle || idea.visualStyle,
          duration: idea.estimatedDuration,
          storyboardType: idea.storyboardType,
          productBrandName: idea.productBrandName,
          targetModel: activeModelId,
          creativeFramework: currentProject.creativeFramework || idea.creativeFramework,
          hookStyle: currentProject.hookStyle || idea.hookStyle,
          globalGuidance: currentProject.globalGuidance || idea.globalGuidance,
          modelImage: activeModelRefImg,
          productImage: activeProductRefImg,
          referenceLockMode: activeReferenceLockMode,
          cameraMode: currentProject.cameraMode || idea.cameraMode,
          timeTravelLocationId: activeDeskTimeTravelLocationId,
          bundleImageRender: canRenderVisuals,
        }
      );

      // If user locked certain scenes, preserve them!
      const mergedScenes = developed.scenes.map((newScene, idx) => {
        const existing = scenes[idx];
        if (existing && existing.locked) {
          return existing;
        }
        return newScene;
      });

      if (currentProject.id) {
        sessionLosslessStoryboardPng.delete(currentProject.id);
      }

      const shouldAutoRenderRegen = Boolean(canRenderVisuals && developed.includedImageRender !== false);

      useProjectStore.getState().updateCurrentProject({
        characters: developed.characters,
        worldBible: developed.worldBible,
        scenes: mergedScenes,
        masterStoryboardImagePrompt: developed.imagePromptJson,
        masterStoryboardVideoPrompt: developed.videoPromptJson,
        storyboardPlanSummary: developed.planSummary,
        storyboardValidationReport: developed.validationReport,
        publishingPack: developed.publishingPack,
        modelReferenceImage: activeModelRefImg,
        productReferenceImage: activeProductRefImg,
        referenceLockMode: activeReferenceLockMode,
        storyboardRenderedImage: undefined,
        storyboardRenderedAt: undefined,
        status: canRenderVisuals ? 'draft' : 'completed',
        pendingAutoStoryboardRender: shouldAutoRenderRegen,
        pendingStoryboardBundleToken: shouldAutoRenderRegen ? developed.bundleRenderToken : undefined,
      });

      incrementStoryboardCount();
      if (!canRenderVisuals) await deductCredits(regenerateStoryboardCost, 'regenerate_storyboard');

      const lockedCount = scenes.filter((s) => s.locked).length;
      showToast({
        type: 'success',
        title: canRenderVisuals ? 'Naskah siap' : 'Storyboard selesai dibuat ulang',
        message: canRenderVisuals
          ? shouldAutoRenderRegen && developed.bundleRenderToken
            ? 'Gambar sedang dibuat. Kredit dipotong setelah gambar berhasil dibuat.'
            : 'Sesi gambar tidak tersedia. Naskah disimpan sebagai draf.'
          : lockedCount > 0
            ? `Variasi alur baru diterapkan (${lockedCount} adegan terkunci tetap dipertahankan). (-${regenerateStoryboardCost} Kredit AI)`
            : `Variasi ${panelCount} adegan storyboard dan character bible telah dirancang ulang. (-${regenerateStoryboardCost} Kredit AI)`,
      });
      setSelectedSceneIndex(0);
      setHasPendingAiStyleRewrite(false);
      setHasPendingVisionRewrite(false);
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Regenerasi Storyboard',
        message: err.message || 'Terjadi gangguan saat memproses AI regenerasi.',
      });
    } finally {
      setIsRegeneratingStoryboard(false);
    }
  };

  const handleRegenerateCurrentScene = async () => {
    if (!currentScene || !currentProject) return;

    if (currentScene.locked) {
      showToast({
        type: 'warning',
        title: 'Adegan Sedang Terkunci',
        message: 'Klik tombol "Locked" untuk membuka kunci adegan ini sebelum melakukan regenerasi.',
      });
      return;
    }

    if (!hasSufficientCredits(1)) {
      showToast({
        type: 'warning',
        title: 'Pemberitahuan Kuota Akun',
        message: 'Halo! Kuota Free Trial untuk perangkat atau jaringan internet ini sebelumnya telah digunakan. Silakan upgrade ke Creator Pro untuk menggunakan seluruh fitur studio kreatif tanpa batas.',
      });
      navigate('/pricing');
      return;
    }

    setIsRegeneratingScene(true);
    try {
      const idea = getIdeaContext();
      const isAd =
        currentProject.categoryId === 'affiliate-marketing' ||
        currentProject.categoryId === 'product-story';
      const targetSceneCount = scenes.length || (isAd || currentProject.categoryId==='time-travel' ? 9 : 8);
      const developed = await developStoryFromIdea(
        idea,
        targetSceneCount,
        activeModelId,
        currentProject.contextProfile?.dialogLanguage || 'indonesian',
        {
          platform: currentProject.platform || idea.platform,
          visualStyle: currentProject.contextProfile?.visualStyle || idea.visualStyle,
          duration: idea.estimatedDuration,
          storyboardType: idea.storyboardType,
          productBrandName: idea.productBrandName,
          targetModel: activeModelId,
          creativeFramework: currentProject.creativeFramework || idea.creativeFramework,
          hookStyle: currentProject.hookStyle || idea.hookStyle,
          globalGuidance: currentProject.globalGuidance || idea.globalGuidance,
          modelImage: activeModelRefImg,
          productImage: activeProductRefImg,
          referenceLockMode: activeReferenceLockMode,
          cameraMode: currentProject.cameraMode || idea.cameraMode,
          timeTravelLocationId: activeDeskTimeTravelLocationId,
          singleSceneOnly: true,
          bundleImageRender: false,
        }
      );

      const candidate = developed.scenes[selectedSceneIndex] || developed.scenes[0];

      updateScene(currentScene.sceneNumber, {
        beatTitle: candidate.beatTitle,
        purpose: candidate.purpose,
        summary: candidate.summary,
        location: candidate.location,
        characterActions: candidate.characterActions,
        camera: candidate.camera,
        lighting: candidate.lighting,
        dialogue: candidate.dialogue,
        narration: candidate.narration,
        imagePrompt: candidate.imagePrompt,
        videoPrompt: candidate.videoPrompt,
      });

      await deductCredits(1, 'regenerate_single_scene');

      showToast({
        type: 'success',
        title: `Scene #${currentScene.sceneNumber} Berhasil Diregenerasi!`,
        message: 'Prompt visual, sinematografi, dan alur adegan diperbarui. (-1 Kredit AI)',
      });
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Gagal Regenerasi Adegan',
        message: err.message || 'Terjadi gangguan saat memproses AI.',
      });
    } finally {
      setIsRegeneratingScene(false);
    }
  };

  const rawMasterImageJson: StoryboardImagePromptJSON = currentProject
    ? (typeof currentProject.masterStoryboardImagePrompt === 'object' &&
       currentProject.masterStoryboardImagePrompt &&
       (currentProject.masterStoryboardImagePrompt as any).panels?.length
        ? (currentProject.masterStoryboardImagePrompt as StoryboardImagePromptJSON)
        : generateStoryboardImageJson(currentProject))
    : ({} as any);

  // Detect format: Playbook (8-panel infographic) vs Commercial (9-panel grid)
  const panelCount: number = (rawMasterImageJson as any)?.grid_layout?.total_panels ?? (rawMasterImageJson as any)?.panels?.length ?? 9;
  const isPlaybookFormat = panelCount === 8 || !!(rawMasterImageJson as any)?.header;
  const expectedDurationSec: number = currentProject?.selectedIdea?.estimatedDuration
    ? parseDurationSeconds(currentProject.selectedIdea.estimatedDuration, isPlaybookFormat ? 15 : 10)
    : Number((currentProject?.masterStoryboardVideoPrompt as any)?.duration_seconds) || (isPlaybookFormat ? 15 : 10);
  const activeDurationPreset = (formatDurationPreset(expectedDurationSec) || (isPlaybookFormat ? '15s' : '10s')) as DurationRange;
  const timelineSpec = buildPanelTimelineSpec(expectedDurationSec, panelCount, currentProject?.categoryId || '');

  const baseImageJson: StoryboardImagePromptJSON =
    currentProject && isPlaybookFormat && Array.isArray(rawMasterImageJson.panels)
      ? {
          ...rawMasterImageJson,
          panels: rawMasterImageJson.panels.map((p: any, idx: number) => ({
            ...p,
            time_hint: `${(timelineSpec.panelSeconds[idx] ?? expectedDurationSec / 8).toFixed(1)}s`,
          })),
        }
      : rawMasterImageJson;

  const rawMasterVideoJson: StoryboardVideoPromptJSON = currentProject
    ? (typeof currentProject.masterStoryboardVideoPrompt === 'object' &&
       currentProject.masterStoryboardVideoPrompt &&
       (currentProject.masterStoryboardVideoPrompt as any).timeline?.length
        ? (currentProject.masterStoryboardVideoPrompt as StoryboardVideoPromptJSON)
        : generateStoryboardVideoJson(currentProject, baseImageJson))
    : ({} as any);

  const storedVideoSec = Number((rawMasterVideoJson as any)?.duration_seconds) || 0;
  const storedLastSlot = (rawMasterVideoJson as any)?.timeline?.[(rawMasterVideoJson as any)?.timeline?.length - 1]?.time || '';
  const needsDurationHeal =
    Boolean(currentProject) &&
    Array.isArray((rawMasterVideoJson as any)?.timeline) &&
    (storedVideoSec !== expectedDurationSec || !storedLastSlot.endsWith(`-${expectedDurationSec.toFixed(1)}s`));

  const baseVideoJson: StoryboardVideoPromptJSON =
    needsDurationHeal
      ? (synchronizeVideoJsonDuration(rawMasterVideoJson, expectedDurationSec, panelCount) as StoryboardVideoPromptJSON)
      : rawMasterVideoJson;

  const review = inspectProject(currentProject?.id,baseImageJson,baseVideoJson);
  const masterImageJson: StoryboardImagePromptJSON = review.image;
  const masterVideoJson: StoryboardVideoPromptJSON = review.video;

  // Auto-persist healed duration to project store so previously saved 30s projects stuck at 10s are permanently repaired
  useEffect(() => {
    if (currentProject && needsDurationHeal) {
      const patch = applyDurationToProject(currentProject, activeDurationPreset);
      useProjectStore.getState().updateCurrentProject(patch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProject?.id, expectedDurationSec, needsDurationHeal]);

  const validationReport: StoryboardValidationReport =
    currentProject && !needsDurationHeal && currentProject.storyboardValidationReport
      ? currentProject.storyboardValidationReport
      : currentProject
      ? validateStoryboardPackage(masterImageJson, masterVideoJson)
      : ({} as any);

  const videoDuration: number = Number((masterVideoJson as any)?.duration_seconds) || expectedDurationSec;
  const targetModelName: string = (masterVideoJson as any)?.model_target || (isPlaybookFormat ? 'Omni Flesh' : 'Google Flow (Omni Flash)');
  const includeVoiceoverInVideo = currentProject ? shouldIncludeVoiceoverInVideo(currentProject) : false;

  const handleToggleVoiceoverInVideo = (nextIncludeVo: boolean) => {
    if (!currentProject) return;
    const updatedProject = {
      ...currentProject,
      includeVoiceoverInVideo: nextIncludeVo,
    };
    const nextVideoJson = applyVoiceoverModeToVideoJson(
      masterVideoJson,
      updatedProject,
      nextIncludeVo
    );
    const nextImageJson = generateStoryboardImageJson(updatedProject);
    useProjectStore.getState().updateCurrentProject({
      includeVoiceoverInVideo: nextIncludeVo,
      masterStoryboardVideoPrompt: nextVideoJson,
      masterStoryboardImagePrompt:
        typeof currentProject.masterStoryboardImagePrompt === 'object' &&
        currentProject.masterStoryboardImagePrompt
          ? currentProject.masterStoryboardImagePrompt
          : nextImageJson,
    });
    showToast({
      type: 'info',
      title: nextIncludeVo ? 'Voiceover Disertakan di Prompt Video' : 'Voiceover Dikosongkan dari Prompt Video',
      message: nextIncludeVo
        ? 'CODE BLOCK 2 kini menyertakan baris voiceover bersih sesuai alur cerita.'
        : 'CODE BLOCK 2 kini murni visual & SFX tanpa teks/instruksi voiceover.',
    });
  };

  const rawPlanSummary = currentProject?.storyboardPlanSummary
    ? synchronizePlanSummaryDuration(currentProject.storyboardPlanSummary, videoDuration)
    : null;
  const planSummary = rawPlanSummary || [
    `Style: ${masterImageJson.style || 'Cinematic'} | Aspect Ratio: ${masterImageJson.aspect_ratio || '16:9'}`,
    isPlaybookFormat
      ? `Narrative arc: 8-panel infographic storyboard poster (AI Playbook vertical sequence)`
      : 'Narrative arc: 9-panel sequential grid layout (Panel 1 Hook to Panel 9 End-Card)',
    isPlaybookFormat
      ? 'Header metadata: VIDEO TITLE • TOTAL TIME • Keywords • Legend Icons per panel'
      : 'On-screen typography: Minimal premium rule (max 3 placements, <= 6 words each)',
    isPlaybookFormat
      ? `Timeline & Audio: ${videoDuration}.0s total runtime, 8 VO lines (${timelineSpec.playbookWordBudgetLabel})`
      : `Timeline & Audio: Exactly ${videoDuration}.0s total runtime, ~50% VO coverage (max ${timelineSpec.commercialMaxWords} words)`,
  ];

  const handleCopyCodeBlock = async (block: 'block1' | 'block2', jsonContent: any) => {
    try {
      const text = JSON.stringify(jsonContent, null, 2);
      await navigator.clipboard.writeText(text);
      setCopiedBlock(block);
      showToast({
        type: 'success',
        title: block === 'block1' ? 'CODE BLOCK 1 Tersalin!' : 'CODE BLOCK 2 Tersalin!',
        message: block === 'block1'
          ? isPlaybookFormat
            ? '8-panel infographic storyboard JSON siap ditempel ke AI image generator.'
            : '9-panel storyboard image grid JSON siap ditempel ke AI image generator.'
          : isPlaybookFormat
            ? `${videoDuration}-second Playbook video JSON siap digunakan di ${(masterVideoJson as any)?.model_target || 'AI video generator'}.`
            : `${videoDuration}-second video JSON siap digunakan di Google Flow (Omni Flash) atau video AI.`,
      });
      setTimeout(() => setCopiedBlock(null), 2500);
    } catch {
      // fallback
    }
  };

  const qc = currentProject?.qcResult;
  // Keep in-memory PNG cache strictly limited to the single currently active project,
  // and ONLY read it when the active project actually has a rendered image timestamp (`storyboardRenderedAt`)!
  useEffect(() => {
    const activeId = currentProject?.id;
    for (const cachedKey of Array.from(sessionLosslessStoryboardPng.keys())) {
      if (cachedKey !== activeId) {
        sessionLosslessStoryboardPng.delete(cachedKey);
      }
    }
    if (activeId && !currentProject?.storyboardRenderedAt && !currentProject?.storyboardRenderedImage) {
      sessionLosslessStoryboardPng.delete(activeId);
    }
  }, [currentProject?.id, currentProject?.storyboardRenderedAt, currentProject?.storyboardRenderedImage]);

  const activeStoryboardImage =
    currentProject?.id && (currentProject.storyboardRenderedAt || currentProject.storyboardRenderedImage)
      ? sessionLosslessStoryboardPng.get(currentProject.id) || currentProject.storyboardRenderedImage
      : undefined;
  const pendingRender = currentProject?.pendingStoryboardBundleToken;
  const storyboardRenderCost = 15;

  const handleRenderStoryboardImage = async (
    isAutoTrigger = false,
    bundleToken?: string
  ) => {
    if (!currentProject || !masterImageJson?.panels?.length) {
      if (!isAutoTrigger) {
        showToast({
          type: 'warning',
          title: 'Belum Ada Blueprint Storyboard',
          message: 'Silakan susun storyboard terlebih dahulu di Idea Studio.',
        });
      }
      return;
    }

    if (!canRenderVisuals) {
      if (!isAutoTrigger) {
        showToast({
          type: 'warning',
          title: 'Kuota Trial / Paket Diperlukan',
          message:
            'Render Gambar Storyboard Langsung tersedia selama Free Trial 24 jam memiliki kredit atau di paket Creator Pro & Studio Business. Naskah & CODE BLOCK 1/2 JSON Anda tetap gratis disalin!',
        });
        navigate('/pricing');
      }
      return;
    }

    if (isAutoTrigger && !bundleToken) {
      setStoryboardRenderError('Sesi render paket belum tersedia. Render berbayar tidak dijalankan.');
      return;
    }
    bundleToken = bundleToken || pendingRender;
    const isPrePaidBundle = Boolean(bundleToken);

    if (!isPrePaidBundle && !hasSufficientCredits(storyboardRenderCost)) {
      if (!isAutoTrigger) {
        showToast({
          type: 'warning',
          title: 'Saldo Kredit Tidak Mencukupi',
          message: `Merender ulang gambar storyboard final dgn gpt-6.1-terra membutuhkan ${storyboardRenderCost} Kredit AI.`,
        });
        navigate('/pricing');
      } else {
        setStoryboardRenderError(
          `Saldo kredit tersisa belum cukup untuk render gambar (${storyboardRenderCost} Kredit). Silakan Top-Up atau Upgrade.`
        );
      }
      return;
    }

    setIsRenderingStoryboardImage(true);
    setStoryboardRenderError(null);
    try {
      const rendered = await renderStoryboardImageForProject({
        imagePromptJson: masterImageJson,
        scenes,
        categoryId: currentProject.categoryId,
        aspectRatio: masterImageJson.aspect_ratio,
        quality: 'medium',
        modelImage: activeModelRefImg,
        productImage: activeProductRefImg,
        referenceLockMode: activeReferenceLockMode,
        productBrandName: currentProject.selectedIdea?.productBrandName || '',
        timeTravelLocationId: activeDeskTimeTravelLocationId,
        ...(bundleToken ? { bundleRenderToken: bundleToken } : {}),
      });

      sessionLosslessStoryboardPng.set(currentProject.id, rendered.imageDataUrl);
      const compactStorageImg = await compressDataUrlForMaxDim(rendered.imageDataUrl, 1408, 0.88).catch(() => rendered.imageDataUrl);

      useProjectStore.getState().updateCurrentProject({
        ...(isAutoTrigger ? { status: 'completed' as const } : {}),
        storyboardRenderedImage: compactStorageImg,
        storyboardRenderedAt: new Date().toISOString(),
        storyboardRenderedModel: rendered.modelUsed,
        storyboardRenderedSize: rendered.size,
        pendingAutoStoryboardRender: false,
        pendingStoryboardBundleToken: undefined,
      });

      if (!isPrePaidBundle && !rendered.bundledFromStoryboard) {
        await deductCredits(storyboardRenderCost, 'storyboard_render_medium');
      }

      showToast({
        type: 'success',
        title: 'Gambar Storyboard Final Berhasil Dirender!',
        message: `${rendered.panelCount}-Panel Storyboard dirender langsung dgn ${rendered.modelUsed}${rendered.usedModelReference ? ' (Wajah/Model IMAGE_A terkunci)' : ''}. (${isPrePaidBundle || rendered.bundledFromStoryboard ? 'Termasuk Bundel 15 Kredit' : `-${storyboardRenderCost} Kredit AI`})`,
      });
    } catch (err: any) {
      if (err?.code === 'STORYBOARD_BUNDLE_UNAVAILABLE' || err?.code === 'STORYBOARD_IMAGE_MODEL_UNAVAILABLE') {
        useProjectStore.getState().updateCurrentProject({
          pendingStoryboardBundleToken: err.code === 'STORYBOARD_IMAGE_MODEL_UNAVAILABLE' && !bundleToken?.includes('.r2-') ? bundleToken : undefined,
        });
      }
      const msg = err?.message || 'Gagal merender gambar storyboard final.';
      setStoryboardRenderError(msg);
      if (!isAutoTrigger) {
        showToast({
          type: 'error',
          title: 'Gagal Merender Gambar Storyboard',
          message: msg,
        });
      }
    } finally {
      setIsRenderingStoryboardImage(false);
    }
  };

  const handleDownloadStoryboardImage = () => {
    if (!activeStoryboardImage) return;
    const slug = (currentProject?.name || 'fixprom_storyboard')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const isPng = activeStoryboardImage.startsWith('data:image/png');
    const a = document.createElement('a');
    a.href = activeStoryboardImage;
    a.download = `${slug || 'storyboard'}_${panelCount}panel.${isPng ? 'png' : 'jpg'}`;
    a.click();
    showToast({
      type: 'success',
      title: 'Gambar Storyboard Diunduh!',
      message: `Contact sheet ${panelCount} panel berhasil disimpan ke perangkat Anda.`,
    });
  };

  // Auto-render final storyboard image via gpt-6.1-terra immediately after 15-credit storyboard bundle creation
  useEffect(() => {
    if (!currentProject?.id || !currentProject.pendingAutoStoryboardRender) return;
    if (!canRenderVisuals) {
      useProjectStore.getState().updateCurrentProject({
        pendingAutoStoryboardRender: false,
        pendingStoryboardBundleToken: undefined,
      });
      return;
    }
    if (isRenderingStoryboardImage || !masterImageJson?.panels?.length) return;

    const guardKey = currentProject.pendingStoryboardBundleToken || currentProject.id;
    if (autoRenderGuardRef.current === guardKey) return;
    autoRenderGuardRef.current = guardKey;

    const tokenToRedeem = currentProject.pendingStoryboardBundleToken;
    useProjectStore.getState().updateCurrentProject({
      pendingAutoStoryboardRender: false,
      pendingStoryboardBundleToken: undefined,
    });
    void handleRenderStoryboardImage(true, tokenToRedeem);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentProject?.id, currentProject?.pendingAutoStoryboardRender, masterImageJson?.panels?.length, canRenderVisuals]);

  return (
    <div className="space-y-6 pb-16">
      {/* Polite Account Quota Notice Banner for secondary / exhausted trial accounts */}
      {!isSyncingProfile &&
        subscription.tier === 'free' &&
        (subscription.status === 'expired' || (subscription.creditsBalance ?? 0) <= 0) && (
        <div className="p-4 rounded-xl border border-cinema-accent/35 bg-[#fbf7f2] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-cinema-accent/12 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4 text-cinema-accent" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-ink">
                Pemberitahuan Kuota Free Trial
              </h4>
              <p className="text-xs text-ink-secondary leading-relaxed max-w-2xl">
                Halo! Kuota Free Trial untuk perangkat atau jaringan internet ini sebelumnya telah digunakan oleh akun pertama Anda. Agar dapat mulai mengeksplorasi dan menggunakan seluruh fitur studio kreatif tanpa batas, silakan upgrade akun Anda ke Creator Pro.
              </p>
            </div>
          </div>
          <NavLink
            to="/pricing"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ink hover:bg-[#292826] text-paper text-xs font-semibold shrink-0 transition-colors"
          >
            <Crown className="w-3.5 h-3.5 text-paper" />
            Upgrade ke Creator Pro
          </NavLink>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 sm:p-6 rounded-xl bg-white border border-paper-line">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
              <Film className="w-5 h-5 text-cinema-accent" />
              <span>{activeCategory?.name || 'Prompt Production Desk'}</span>
            </h2>
            <Badge variant="amber">{scenes.length} Adegan</Badge>
            <Badge variant="editorial">Penjelasan: ID · Eksekusi AI: EN</Badge>
            {qc && (
              <Badge
                variant={
                  qc.overallStatus === 'PASS'
                    ? 'emerald'
                    : qc.overallStatus === 'REVIEW'
                    ? 'amber'
                    : 'red'
                }
              >
                {qc.overallStatus === 'PASS'
                  ? 'Naskah Siap'
                  : qc.overallStatus === 'REVIEW'
                  ? 'Ada Saran Naskah'
                  : 'Perlu Perbaikan'}
              </Badge>
            )}
          </div>
          <p className="text-xs text-ink-secondary">
            {activeCategory?.description ||
              'Poles dan kelola naskah video Anda per adegan. Prompt otomatis dirancang siap pakai untuk generator AI video pilihan Anda.'}
          </p>
        </div>

        {/* Global Toolbar Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <NavLink
            to="/pricing"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-paper hover:bg-paper-subtle border border-paper-line text-xs font-semibold text-ink transition-colors mr-1 tabular-nums"
            title="Klik untuk melihat kuota kredit atau Top-Up"
          >
            <Zap className="w-3.5 h-3.5 text-cinema-accent" />
            <span>Saldo: {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)} Kredit</span>
          </NavLink>

          <Button
            variant="secondary"
            size="sm"
            loading={isRegeneratingStoryboard}
            icon={<RotateCw className="w-3.5 h-3.5 text-cinema-accent" />}
            onClick={handleRegenerateStoryboard}
            title={`Generate ulang seluruh adegan dengan ide saat ini (-${regenerateStoryboardCost} Kredit AI)`}
          >
            Buat Ulang Storyboard ({regenerateStoryboardCost} Kredit)
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={<Copy className="w-3.5 h-3.5" />}
            onClick={handleCopyAllImagePrompts}
            title="Salin seluruh teks prompt gambar ke clipboard"
          >
            Salin Semua Gambar
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Copy className="w-3.5 h-3.5" />}
            onClick={handleCopyAllVideoPrompts}
            title="Salin seluruh teks prompt video ke clipboard"
          >
            Salin Semua Video
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Sparkles className="w-3.5 h-3.5 text-cinema-accent" />}
            onClick={() => {
              const catId = currentProject?.categoryId;
              if (!catId) return;
              const catName = getCategoryById(catId)?.name || 'Storyboard';
              const bundle = getCategoryToolRecommendations(catId, 'id');
              const picked =
                bundle.tools.find((item) => item.targetSlot === 'cover') || bundle.tools[0];
              const briefSummary = [
                currentProject?.name,
                currentProject?.selectedIdea?.hook,
                currentProject?.selectedIdea?.premise,
              ]
                .filter(Boolean)
                .join(' — ')
                .slice(0, 600);
              startToolFromStudio({
                source: 'prompt-desk',
                categoryId: catId,
                categoryName: catName,
                targetSlot: picked?.targetSlot || 'cover',
                brief: briefSummary,
                productBrandName: currentProject?.selectedIdea?.productBrandName || '',
              });
              const targetUrl = picked?.toolId
                ? `/tools?tool=${encodeURIComponent(picked.toolId)}`
                : picked?.studioTab === 'fashion_3qv' || picked?.studioTab === 'packshot_studio'
                ? `/tools?tab=${picked.studioTab}`
                : '/tools';
              navigate(targetUrl);
            }}
            title="Buat gambar cover, poster episode, atau aset visual sesuai kategori storyboard ini"
          >
            Buat Cover / Visual AI
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Mic className="w-3.5 h-3.5 text-cinema-accent" />}
            onClick={() => setVoiceoverModalOpen(true)}
            title="Buka naskah narasi dan panduan dubbing TTS untuk CapCut / TikTok / ElevenLabs"
          >
            Naskah Voiceover TTS
          </Button>
          <Button
            variant="ink"
            size="sm"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() => handleOpenExport('markdown')}
            title="Unduh dokumen naskah lengkap (Markdown/TXT)"
          >
            Unduh Naskah
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Sliders className="w-3.5 h-3.5" />}
            onClick={() => handleOpenExport('json')}
            title="Ekspor data teknis untuk backup atau pengembang"
          >
            Ekspor JSON
          </Button>
        </div>
      </div>

      {/* Live Percentage Progress Infographic when regenerating storyboard or scene */}
      {(isRegeneratingStoryboard || isRegeneratingScene) && (
        <GenerationProgressInfographic
          isActive={isRegeneratingStoryboard || isRegeneratingScene}
          mode="regenerate"
          title={
            isRegeneratingStoryboard
              ? 'Fixprom AI Sedang Menyusun Ulang Storyboard & Master Prompt'
              : 'Fixprom AI Sedang Memperbarui Prompt Adegan'
          }
          subtitle="Menjaga konsistensi karakter, angle kamera, durasi, dan aturan prompt."
        />
      )}

      {/* Model & Visual Style Selector Bar */}
      <BentoTile className="p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-ink block">
              Target Generator AI Video:
            </span>
            <Select
              value={activeModelId}
              onChange={(e) => handleModelChange(e.target.value)}
              options={MODEL_CAPABILITIES.map((m) => ({
                value: m.modelId,
                label: m.displayName,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-ink block">
              Gaya Visual (0 Kredit):
            </span>
            <Select
              value={activeVisualStyle}
              onChange={(e) => handleVisualStyleChange(e.target.value as VisualStyle)}
              options={VISUAL_STYLES.map((v) => ({
                value: v.id,
                label: v.name,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cinema-accent" />
              Durasi Video CODE BLOCK 2 (0 Kredit):
            </span>
            <Select
              value={activeDurationPreset}
              onChange={(e) => handleDurationChange(e.target.value as DurationRange)}
              options={DURATION_OPTIONS}
            />
          </div>
        </div>

        {hasPendingAiStyleRewrite && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-paper-line text-xs">
            <div className="flex items-center gap-2 text-emerald-800">
              <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>
                Prompt langsung diperbarui ke <strong>{getVisualStyleById(activeVisualStyle).name}</strong> (0 Kredit). Ingin AI menulis ulang deskripsi tiap adegan secara mendalam?
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                loading={isRegeneratingStoryboard}
                icon={<RotateCw className="w-3.5 h-3.5 text-cinema-accent" />}
                onClick={handleRegenerateStoryboard}
              >
                Tulis Ulang Detail Adegan dgn AI ({regenerateStoryboardCost} Kredit)
              </Button>
              <button
                type="button"
                onClick={() => setHasPendingAiStyleRewrite(false)}
                className="px-2 py-1 rounded text-ink-secondary hover:text-ink hover:bg-paper-subtle transition-colors cursor-pointer"
                title="Tutup info"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </BentoTile>

      {/* HERO OUTPUT: Final Rendered Storyboard Image (gpt-6.1-terra) + Active Uploaded Model */}
      {currentProject && scenes.length > 0 && (
        <BentoTile className="p-4 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-paper-line">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="amber">OUTPUT FINAL STORYBOARD</Badge>
                <h3 className="font-display text-base sm:text-lg font-bold text-ink">
                  Gambar Storyboard Contact Sheet ({panelCount} Panel · {isPlaybookFormat ? '2×4 Grid' : '3×3 Grid'})
                </h3>
                <Badge variant="editorial">Engine: gpt-6.1-terra</Badge>
                {activeModelRefImg && (
                  <Badge variant="emerald">✓ Model Upload (IMAGE_A) · Ekspresi Dialog Natural</Badge>
                )}
                {activeDeskTimeTravelPreset && (
                  <Badge variant="amber">Lokasi: {activeDeskTimeTravelPreset.eraBadge}</Badge>
                )}
                {activeProductRefImg && (
                  <Badge variant="emerald">✓ Produk (IMAGE_B) Aktif</Badge>
                )}
              </div>
              <p className="text-xs text-ink-secondary">
                Gambar storyboard utuh dirender langsung di Fixprom menggunakan <strong className="text-ink">gpt-6.1-terra</strong>
                {activeModelRefImg
                  ? ' dengan mengunci foto model yang Anda unggah (IMAGE_A) secara langsung ke dalam setiap panel.'
                  : '. Anda juga dapat mengunggah foto model di samping kanan agar wajah & pakaian tampil persis di storyboard.'}
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              {!canRenderVisuals && (
                <Badge variant="amber">Khusus Creator Pro &amp; Trial Aktif</Badge>
              )}

              <Button
                variant="ink"
                size="sm"
                loading={isRenderingStoryboardImage}
                icon={canRenderVisuals ? <Sparkles className="w-3.5 h-3.5 text-paper" /> : <Lock className="w-3.5 h-3.5 text-paper" />}
                onClick={() => void handleRenderStoryboardImage(false)}
              >
                {!canRenderVisuals
                  ? 'Upgrade ke Creator Pro untuk Render Gambar'
                  : pendingRender ? 'Coba lagi dengan paket'
                  : activeStoryboardImage
                  ? `Render Ulang Gambar (${storyboardRenderCost} Kredit)`
                  : `Render Gambar Storyboard (${storyboardRenderCost} Kredit)`}
              </Button>

              {activeStoryboardImage && !isRenderingStoryboardImage && (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<ZoomIn className="w-3.5 h-3.5 text-cinema-accent" />}
                    onClick={() => setStoryboardZoomOpen(true)}
                  >
                    Perbesar
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Download className="w-3.5 h-3.5" />}
                    onClick={handleDownloadStoryboardImage}
                  >
                    Unduh Storyboard PNG
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left / Main Rendered Storyboard Contact Sheet Canvas */}
            <div className="lg:col-span-8">
              {isRenderingStoryboardImage ? (
                <div className="space-y-3">
                  <GenerationProgressInfographic
                    isActive={isRenderingStoryboardImage}
                    mode="storyboard_image"
                    title="Merender Gambar Storyboard Final dgn gpt-6.1-terra"
                    subtitle={
                      activeModelRefImg
                        ? `Menyuntikkan foto model Anda (IMAGE_A) langsung ke dalam ${panelCount} panel storyboard dengan presisi wajah & pakaian tinggi...`
                        : `Merender contact sheet ${panelCount} panel beresolusi tinggi sesuai gaya visual "${getVisualStyleById(activeVisualStyle).name}"...`
                    }
                  />
                  {activeModelRefImg && (
                    <div className="p-3 rounded-xl bg-paper border border-paper-line flex items-center gap-3 text-xs">
                      <img
                        src={activeModelRefImg}
                        alt="Model IMAGE_A sedang dirender"
                        className="w-12 h-12 rounded-lg object-cover border border-paper-line shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="font-semibold text-ink block">
                          Referensi Model IMAGE_A Sedang Dikunci ke Canvas gpt-6.1-terra
                        </span>
                        <span className="text-ink-secondary">
                          Mode: {activeReferenceLockMode === 'face_only_adaptive' ? 'Wajah Terkunci · Kostum Adaptif Cerita' : 'Wajah + Pakaian Utuh 100%'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ) : activeStoryboardImage ? (
                <div className="p-3 sm:p-4 rounded-xl bg-paper border border-paper-line space-y-3">
                  <div
                    onClick={() => setStoryboardZoomOpen(true)}
                    className="relative rounded-xl overflow-hidden bg-white border border-paper-line flex items-center justify-center cursor-zoom-in group"
                  >
                    <img
                      src={activeStoryboardImage}
                      alt={`Final ${panelCount}-Panel Storyboard Contact Sheet`}
                      className="max-h-170 w-auto object-contain mx-auto"
                    />
                    <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-ink/85 text-paper text-xs font-medium flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Klik untuk Perbesar Layar Penuh</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary px-1">
                    <span>
                      Dirender langsung di Fixprom · Model:{' '}
                      <strong className="text-ink font-mono">
                        {currentProject.storyboardRenderedModel || 'gpt-6.1-terra'}
                      </strong>
                      {currentProject.storyboardRenderedSize ? ` (${currentProject.storyboardRenderedSize})` : ''}
                    </span>
                    <span className="text-emerald-800 font-medium">
                      ✓ Siap diunduh atau dijadikan referensi Image-to-Video (CODE BLOCK 2)
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-6 sm:p-8 rounded-xl bg-paper border border-dashed border-[#c7bfb0] flex flex-col items-center justify-center text-center min-h-65 space-y-3">
                  <div className="w-12 h-12 rounded-xl bg-white border border-paper-line flex items-center justify-center">
                    <ImageIcon className="w-6 h-6 text-cinema-accent" />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <h4 className="font-display text-sm font-bold text-ink">
                      {canRenderVisuals
                        ? `Siap Merender Gambar Storyboard Final (${panelCount} Panel)`
                        : `Render Gambar Storyboard Langsung (${panelCount} Panel · Creator Pro & Studio)`}
                    </h4>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {canRenderVisuals ? (
                        <>
                          Klik tombol di bawah untuk merender contact sheet storyboard visual utuh langsung menggunakan{' '}
                          <strong className="text-ink">gpt-6.1-terra</strong>
                          {activeModelRefImg ? ' dengan wajah & penampilan foto model Anda (IMAGE_A).' : '.'}
                        </>
                      ) : (
                        <>
                          Naskah &amp; prompt JSON (CODE BLOCK 1 &amp; 2) di bawah sudah siap Anda salin. Tingkatkan ke{' '}
                          <strong className="text-ink">Creator Pro</strong> atau{' '}
                          <strong className="text-ink">Studio Business</strong> untuk merender gambar storyboard 8/9 panel secara otomatis di Fixprom!
                        </>
                      )}
                    </p>
                  </div>
                  {storyboardRenderError && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 max-w-md">
                      {storyboardRenderError}
                    </div>
                  )}
                  <Button
                    variant="ink"
                    size="md"
                    icon={canRenderVisuals ? <Sparkles className="w-4 h-4 text-paper" /> : <Lock className="w-4 h-4 text-paper" />}
                    onClick={() => void handleRenderStoryboardImage(false)}
                  >
                    {canRenderVisuals
                      ? pendingRender ? 'Coba lagi dengan paket' : `Render Gambar Storyboard Sekarang (${storyboardRenderCost} Kredit)`
                      : 'Upgrade ke Creator Pro untuk Render Gambar'}
                  </Button>
                </div>
              )}
            </div>

            {/* Right: Direct Uploaded Model & Product Showcase Card */}
            <div className="lg:col-span-4 space-y-3">
              <div className="p-4 rounded-xl bg-paper border border-paper-line space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-cinema-accent shrink-0" />
                    <span>Model di Storyboard (IMAGE_A)</span>
                  </span>
                  <Badge variant={activeModelRefImg ? 'emerald' : 'zinc'}>
                    {activeModelRefImg ? 'Terkunci Aktif' : 'Belum Diupload'}
                  </Badge>
                </div>

                {activeModelRefImg ? (
                  <div className="space-y-3">
                    <div className="relative rounded-xl overflow-hidden bg-white border border-paper-line">
                      <img
                        src={activeModelRefImg}
                        alt="Model Referensi Aktif IMAGE_A"
                        className="w-full h-48 object-cover"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-ink/85 text-paper font-mono text-[10px] font-semibold">
                        IMAGE_A · REF_CHARACTER_01
                      </span>
                    </div>
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-ink truncate">
                        {currentProject.modelReferenceName || 'Foto Model Pengguna'}
                      </p>
                      <p className="text-ink-secondary leading-snug">
                        <strong className="text-ink">Peran Kategori:</strong> {deskActingSpec.roleSummaryId}
                      </p>
                      <p className="text-emerald-800 leading-snug">
                        ✓ Struktur wajah dikunci, sedangkan senyum kaku foto asli otomatis dilepas menjadi ekspresi berdialog &amp; tatapan natural per panel.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <label className="px-3 py-1.5 rounded-lg bg-white hover:bg-paper-subtle border border-paper-line text-xs font-semibold text-ink cursor-pointer transition-colors">
                        Ganti Foto Model
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) void handleDeskReferenceUpload('model', f);
                          }}
                        />
                      </label>
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={isPreRenderingDeskModel}
                        icon={<Wand2 className="w-3.5 h-3.5 text-cinema-accent" />}
                        onClick={() => void handleDeskPreRenderExpression()}
                        title="Opsional: buat lembar multi-ekspresi natural dari foto model Anda menggunakan AI Image Tools"
                      >
                        Pre-Render Ekspresi (AI Tool · 15 Kredit)
                      </Button>
                      {canRenderVisuals && hasPendingVisionRewrite && (
                        <Button
                          variant="ink"
                          size="sm"
                          loading={isRenderingStoryboardImage}
                          icon={<Sparkles className="w-3.5 h-3.5 text-paper" />}
                          onClick={() => {
                            setHasPendingVisionRewrite(false);
                            void handleRenderStoryboardImage(false);
                          }}
                        >
                          {pendingRender ? 'Coba lagi dengan paket' : `Render dgn Model Baru (${storyboardRenderCost} Kredit)`}
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-[#c7bfb0] hover:border-cinema-accent bg-white text-center cursor-pointer transition-colors">
                    <Upload className="w-5 h-5 text-cinema-accent" />
                    <span className="text-xs font-semibold text-ink">
                      + Upload Foto Model / Karakter Anda
                    </span>
                    <span className="text-xs text-ink-secondary leading-snug">
                      Wajah &amp; pakaian dari foto Anda akan langsung tampil di panel storyboard dan dirender oleh gpt-6.1-terra.
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) void handleDeskReferenceUpload('model', f);
                      }}
                    />
                  </label>
                )}

                {activeProductRefImg && (
                  <div className="pt-3 border-t border-paper-line flex items-center gap-3">
                    <img
                      src={activeProductRefImg}
                      alt="Produk Referensi IMAGE_B"
                      className="w-14 h-14 rounded-lg object-cover border border-paper-line shrink-0"
                    />
                    <div className="min-w-0 text-xs">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[10px] font-semibold">
                        IMAGE_B · Produk Aktif
                      </span>
                      <p className="text-ink font-semibold truncate mt-1">
                        {currentProject.productReferenceName || 'Foto Produk Referensi'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </BentoTile>
      )}

      {/* Kartu Visual Anchor & Character Bible (24-Category Reference Lock) */}
      {currentProject && deskMediaRule.supportsUpload && (
        <BentoTile className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-paper-line">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <UserCheck className="w-4 h-4 text-cinema-accent shrink-0" />
                <h3 className="font-display text-sm font-bold text-ink">
                  Visual Anchor &amp; Character Bible
                </h3>
                <Badge variant={hasVisionRefs ? 'emerald' : 'zinc'}>
                  {hasVisionRefs ? 'REF_CHARACTER_01 Terkunci (AI Vision)' : 'Karakter Teks (Tanpa Foto Upload)'}
                </Badge>
                {activeModelRefImg && deskMediaRule.supportsLockModeToggle && (
                  <Badge variant={activeReferenceLockMode === 'face_only_adaptive' ? 'amber' : 'blue'}>
                    {activeReferenceLockMode === 'face_only_adaptive'
                      ? 'Wajah Terkunci · Kostum Adaptif'
                      : 'Wajah + Pakaian Utuh 100%'}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-ink-secondary">
                {deskMediaRule.helperText}
              </p>
            </div>

            {activeModelRefImg && deskMediaRule.supportsLockModeToggle && (
              <div className="inline-flex rounded-lg bg-paper-subtle p-1 border border-paper-line shrink-0 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => handleReferenceLockModeChange('face_and_outfit')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    activeReferenceLockMode === 'face_and_outfit'
                      ? 'bg-ink text-paper font-semibold'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <Lock className="w-3 h-3" />
                  <span>Wajah + Pakaian</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleReferenceLockModeChange('face_only_adaptive')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    activeReferenceLockMode === 'face_only_adaptive'
                      ? 'bg-cinema-accent text-white font-semibold'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <UserCheck className="w-3 h-3" />
                  <span>Wajah Saja (Adaptif)</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left: Uploaded Photo Reference Slot(s) */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {deskMediaRule.supportsModelUpload && (
                <div className={`p-3 rounded-xl bg-paper border border-paper-line flex flex-col justify-between gap-2.5 ${!deskMediaRule.supportsProductUpload ? 'sm:col-span-2' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink truncate">
                      {deskMediaRule.modelSlotLabel}
                    </span>
                    {activeModelRefImg && (
                      <span className="px-1.5 py-0.5 rounded bg-ink text-paper font-mono text-[10px] shrink-0">
                        IMAGE_A
                      </span>
                    )}
                  </div>

                  {activeModelRefImg ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={activeModelRefImg}
                        alt="Referensi Model IMAGE_A"
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border border-paper-line shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-xs font-semibold text-ink truncate">
                          {currentProject.modelReferenceName || 'Foto Referensi Model Aktif'}
                        </p>
                        <p className="text-xs text-emerald-800">
                          ✓ Terhubung ke <code className="font-mono">REF_CHARACTER_01</code> di semua {panelCount} panel
                        </p>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <label className="px-2.5 py-1 rounded-md bg-white hover:bg-paper-subtle border border-paper-line text-xs text-ink font-medium cursor-pointer transition-colors">
                            Ganti Foto
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (f) void handleDeskReferenceUpload('model', f);
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleDeskReferenceRemove('model')}
                            className="p-1 rounded-md bg-white hover:bg-red-50 border border-paper-line text-ink-muted hover:text-red-700 cursor-pointer"
                            title="Hapus foto model"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-xl border border-dashed border-[#c7bfb0] hover:border-cinema-accent bg-white text-xs text-ink-secondary cursor-pointer transition-colors text-center">
                      <Upload className="w-4 h-4 text-cinema-accent" />
                      <span className="font-semibold text-ink">+ Upload Foto Model / Subjek (IMAGE_A)</span>
                      <span className="text-xs text-ink-muted">Kunci wajah/subjek langsung ke storyboard ini</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) void handleDeskReferenceUpload('model', f);
                        }}
                      />
                    </label>
                  )}
                </div>
              )}

              {deskMediaRule.supportsProductUpload && (
                <div className="p-3 rounded-xl bg-paper border border-paper-line flex flex-col justify-between gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink truncate">
                      {deskMediaRule.productSlotLabel}
                    </span>
                    {activeProductRefImg && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[10px] shrink-0">
                        IMAGE_B
                      </span>
                    )}
                  </div>

                  {activeProductRefImg ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={activeProductRefImg}
                        alt="Referensi Produk/Objek IMAGE_B"
                        className="w-16 h-16 rounded-xl object-cover border border-paper-line shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-xs font-semibold text-ink truncate">
                          {currentProject.productReferenceName || 'Foto Objek/Produk Aktif'}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <label className="px-2 py-1 rounded-md bg-white hover:bg-paper-subtle border border-paper-line text-xs text-ink font-medium cursor-pointer transition-colors">
                            Ganti
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                e.target.value = '';
                                if (f) void handleDeskReferenceUpload('product', f);
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleDeskReferenceRemove('product')}
                            className="p-1 rounded-md bg-white hover:bg-red-50 border border-paper-line text-ink-muted hover:text-red-700 cursor-pointer"
                            title="Hapus foto objek/produk"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border border-dashed border-[#c7bfb0] hover:border-cinema-accent bg-white text-xs text-ink-secondary cursor-pointer transition-colors text-center">
                      <Upload className="w-4 h-4 text-cinema-accent" />
                      <span className="font-semibold text-ink text-xs">+ Upload Foto Produk / Objek (IMAGE_B)</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) void handleDeskReferenceUpload('product', f);
                        }}
                      />
                    </label>
                  )}
                </div>
              )}
            </div>

            {/* Right: Character Bible Summary & AI Generator Attachment Guide */}
            <div className="lg:col-span-7 p-3.5 rounded-xl bg-paper border border-paper-line flex flex-col justify-between gap-3">
              {currentProject.characters && currentProject.characters.length > 0 ? (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-cinema-accent inline-flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {currentProject.characters[0].name} ({currentProject.characters[0].role})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          masterImageJson.global_consistency?.anchor_description || '',
                          'Deskripsi Anchor Karakter'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white hover:bg-paper-subtle border border-paper-line text-xs text-ink cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Salin Anchor
                    </button>
                  </div>
                  <p className="text-ink-secondary leading-relaxed line-clamp-2">
                    <strong className="text-ink">Penampilan:</strong> {currentProject.characters[0].appearance}
                  </p>
                  {currentProject.characters[0].clothing && (
                    <p className="text-ink-secondary leading-relaxed line-clamp-1">
                      <strong className="text-ink">Busana / Kostum:</strong> {currentProject.characters[0].clothing}
                    </p>
                  )}
                  {currentProject.characters[0].consistencyAnchors?.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {currentProject.characters[0].consistencyAnchors.slice(0, 4).map((anc, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-white border border-paper-line text-ink text-xs"
                        >
                          {anc}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">
                  Deskripsi karakter kanonis disinkronkan otomatis ke <code className="font-mono">global_consistency.anchor_description</code>.
                </p>
              )}

              <div className="pt-2.5 border-t border-paper-line text-xs text-ink-secondary leading-relaxed">
                <strong className="text-ink">Panduan Menampilkan Wajah Foto Persis di Gambar/Video AI:</strong>{' '}
                Saat menempel <strong className="text-ink">CODE BLOCK 1 / 2</strong> di Google Flow (Veo), Kling Elements, Seedance, atau Midjourney, lampirkan juga file foto <strong className="text-cinema-accent">IMAGE_A</strong> pada slot <em>Ingredients / Subject Reference / Character Reference</em> agar wajah dirender identik 100% piksel demi piksel.
              </div>
            </div>
          </div>

          {hasPendingVisionRewrite && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-paper-line text-xs">
              <div className="flex items-center gap-2 text-ink-secondary">
                <ImageIcon className="w-4 h-4 text-cinema-accent shrink-0" />
                <span>
                  Tag referensi foto sudah dikunci secara lokal (0 Kredit). Ingin <strong className="text-ink">AI Vision</strong> menganalisis ulang detail wajah &amp; kostum foto ini ke seluruh deskripsi adegan?
                </span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                loading={isRegeneratingStoryboard}
                icon={<Sparkles className="w-3.5 h-3.5 text-cinema-accent" />}
                onClick={handleRegenerateStoryboard}
                className="shrink-0"
              >
                Analisis Ulang dgn AI Vision ({regenerateStoryboardCost} Kredit)
              </Button>
            </div>
          )}
        </BentoTile>
      )}

      {/* Pilot Viral Publishing Pack */}
      {currentProject?.publishingPack && (
        <BentoTile className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cinema-accent" />
              <span className="text-xs font-bold text-cinema-accent uppercase tracking-wider">
                Publishing Pack — Siap Upload YouTube Shorts &amp; TikTok
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<Copy className="w-3.5 h-3.5" />}
              onClick={() =>
                handleCopyText(
                  `Judul: ${currentProject.publishingPack?.viralTitle}\n` +
                    `Hook 3 Detik (Teks Layar): ${currentProject.publishingPack?.hookOverlay3s}\n\n` +
                    `Caption:\n${currentProject.publishingPack?.caption}\n\n` +
                    `${(currentProject.publishingPack?.hashtags || []).join(' ')}`,
                  'Publishing Pack'
                )
              }
            >
              Salin Paket Upload
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded-lg bg-paper border border-paper-line space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Judul Viral (CTR)
              </p>
              <p className="text-ink font-semibold">{currentProject.publishingPack.viralTitle}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-paper border border-paper-line space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Teks Hook 3 Detik (Overlay Editor Video)
              </p>
              <p className="text-cinema-accent font-semibold">{currentProject.publishingPack.hookOverlay3s}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-paper border border-paper-line space-y-1 md:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Caption &amp; Hashtags SEO
              </p>
              <p className="text-ink-secondary">{currentProject.publishingPack.caption}</p>
              <p className="text-xs font-mono text-cinema-accent pt-1">
                {(currentProject.publishingPack.hashtags || []).join(' ')}
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1 md:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                Cue Seamless Loop (Tingkatkan Rewatch Rate)
              </p>
              <p className="text-emerald-900">{currentProject.publishingPack.loopCue}</p>
            </div>
          </div>
        </BentoTile>
      )}

      {/* QC Status Alert Box if issues exist */}
      {qc && qc.issues.length > 0 && (
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            qc.overallStatus === 'FAIL'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-[#fbf7f2] border-cinema-accent/30 text-ink'
          }`}
        >
          {qc.overallStatus === 'FAIL' ? (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-cinema-accent shrink-0 mt-0.5" />
          )}
          <div className="flex-1 space-y-1.5 text-xs">
            <div className="font-semibold text-sm text-ink">
              Tips Pengoptimalan Naskah ({qc.issues.length} Saran)
            </div>
            <ul className="space-y-1.5 text-ink-secondary">
              {qc.issues.map((issue, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25 text-xs font-semibold shrink-0 mt-0.5">
                    {formatQCFieldLabel(issue.field)}
                  </span>
                  <div>
                    <span>{issue.message}</span>
                    {issue.suggestion && (
                      <span className="text-cinema-accent font-medium block text-xs mt-0.5">
                        Saran: {issue.suggestion}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Storyboard Studio Navigation Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-paper-subtle border border-paper-line overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setStudioTab('master_image')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            studioTab === 'master_image'
              ? 'bg-ink text-paper'
              : 'text-ink-secondary hover:text-ink hover:bg-white/70'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>CODE BLOCK 1: Image Grid ({panelCount} Panel{isPlaybookFormat ? ' Infographic' : ''})</span>
        </button>

        <button
          type="button"
          onClick={() => setStudioTab('master_video')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap tabular-nums ${
            studioTab === 'master_video'
              ? 'bg-ink text-paper'
              : 'text-ink-secondary hover:text-ink hover:bg-white/70'
          }`}
        >
          <Film className="w-4 h-4" />
          <span>CODE BLOCK 2: {videoDuration}s Video JSON{isPlaybookFormat ? ' (Playbook)' : ''}</span>
        </button>

        <button
          type="button"
          onClick={() => setStudioTab('scenes')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap tabular-nums ${
            studioTab === 'scenes'
              ? 'bg-ink text-paper'
              : 'text-ink-secondary hover:text-ink hover:bg-white/70'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Editor Per Adegan ({scenes.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setStudioTab('validation')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            studioTab === 'validation'
              ? 'bg-ink text-paper'
              : 'text-ink-secondary hover:text-ink hover:bg-white/70'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Validasi & Panduan Flow</span>
        </button>
      </div>

      {currentProject && (studioTab === 'master_image' || studioTab === 'master_video') && <PromptInspector review={review}/>}
      {/* Tab Content 1: Code Block 1 — Image Grid JSON */}
      {studioTab === 'master_image' && (
        <div className="space-y-6">
          <BentoTile className="p-4 sm:p-6 space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-paper-line">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="amber">CODE BLOCK 1</Badge>
                  <h3 className="font-display text-base font-bold text-ink">
                    {isPlaybookFormat ? '8-Panel Storyboard Contact Sheet (2×4 Grid)' : '9-Panel Storyboard Grid Image Prompt'}
                  </h3>
                </div>
                <p className="text-xs text-ink-secondary mt-1">
                  {isPlaybookFormat
                    ? 'Storyboard contact sheet 2×4 grid (8 panel visual murni) untuk Midjourney, Flux, Imagen, atau Ideogram. Bersih tanpa banner header agar hasil video jernih dan panel berurutan rapi tanpa panel hilang.'
                    : 'Prompt gambar tunggal dengan tata letak 3x3 contact sheet bernomor 1–9 dan gutter putih bersih untuk Google Flow, Midjourney, Flux, atau Ideogram.'}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="ink"
                  size="sm"
                  icon={copiedBlock === 'block1' ? <CheckCircle2 className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                  onClick={() => handleCopyCodeBlock('block1', masterImageJson)}
                >
                  {copiedBlock === 'block1' ? 'JSON Tersalin!' : 'Salin CODE BLOCK 1 (JSON)'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Download className="w-3.5 h-3.5" />}
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(masterImageJson, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${currentProject?.name.toLowerCase().replace(/\s+/g, '_') || 'storyboard'}_image_prompt.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  title="Unduh file JSON"
                >
                  Unduh JSON
                </Button>
              </div>
            </div>

            {/* Attached Visual Reference Strip inside CODE BLOCK 1 */}
            {hasVisionRefs && (
              <div className="p-3 rounded-xl bg-paper border border-paper-line flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {activeModelRefImg && (
                    <img
                      src={activeModelRefImg}
                      alt="REF_CHARACTER_01"
                      className="w-12 h-12 rounded-lg object-cover border border-paper-line shrink-0"
                    />
                  )}
                  {activeProductRefImg && (
                    <img
                      src={activeProductRefImg}
                      alt="IMAGE_B"
                      className="w-12 h-12 rounded-lg object-cover border border-paper-line shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-ink">
                        Ingredient Terlampir pada Storyboard Grid:
                      </span>
                      <span className="px-2 py-0.5 rounded bg-ink text-paper font-mono text-[10px]">
                        REF_CHARACTER_01 (IMAGE_A)
                      </span>
                      {activeProductRefImg && (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[10px]">
                          IMAGE_B
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-secondary line-clamp-1 mt-0.5">
                      {masterImageJson.global_consistency?.anchor_description}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Panel Preview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-ink-secondary flex-wrap gap-2">
                <span className="font-semibold text-ink">
                  {isPlaybookFormat ? 'Layout Infographic Poster (2×4 Grid, 8 Panel):' : 'Layout Contact Sheet (3×3 Adaptive Grid, 9 Panel):'}
                </span>
                <span className="font-mono text-cinema-accent font-semibold">
                  Rasio {masterImageJson.aspect_ratio || (isPlaybookFormat ? '9:16' : '16:9')} · {panelCount} Panel {isPlaybookFormat ? 'Infographic (2 Kolom × 4 Baris)' : 'Terstruktur'}
                </span>
              </div>

              <div className={`grid ${isPlaybookFormat ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'} gap-3 p-3 rounded-xl bg-paper border border-paper-line`}>
                {(masterImageJson.panels || []).map((p: any) => (
                  <div
                    key={p.panel}
                    className="p-3 rounded-xl bg-white border border-paper-line hover:border-ink/35 transition-colors flex flex-col justify-between min-h-22.5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25 font-mono text-xs font-bold">
                            PANEL #{p.panel}
                          </span>
                          {activeModelRefImg && (
                            <span className="inline-flex items-center gap-1 pr-1.5 py-0.5 rounded-full bg-paper border border-paper-line text-[10px] font-semibold text-ink">
                              <img
                                src={activeModelRefImg}
                                alt="IMAGE_A"
                                className="w-4 h-4 rounded-full object-cover"
                              />
                              <span>IMAGE_A</span>
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-ink-muted font-mono">{p.shot_type}</span>
                        {isPlaybookFormat && p.emotion && (
                          <span className="px-1.5 py-0.5 rounded bg-paper-subtle text-ink-secondary border border-paper-line text-[10px]">{p.emotion}</span>
                        )}
                        {isPlaybookFormat && p.time_hint && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[10px]">{p.time_hint}</span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-ink mt-1.5 line-clamp-1">{p.beat}</h4>
                      <p className="text-xs text-ink-secondary mt-1 line-clamp-2 leading-relaxed">
                        {p.description}
                      </p>
                      {isPlaybookFormat && p.action && (
                        <div className="mt-1.5 flex flex-col gap-0.5 text-xs">
                          <span className="text-ink-secondary"><span className="text-ink font-semibold">ACT:</span> {p.action}</span>
                          {p.reaction && <span className="text-ink-secondary"><span className="text-cinema-accent font-semibold">REACT:</span> {p.reaction}</span>}
                          {p.voiceover && (
                            <span className="text-xs text-cinema-accent italic inline-flex items-center gap-1 pt-0.5">
                              <Mic className="w-3 h-3 shrink-0" />
                              <span>{p.voiceover}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Raw JSON Code Display */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-ink">Payload JSON Siap Salin:</span>
              <pre className="p-4 rounded-xl bg-ink text-paper border border-ink font-mono text-xs overflow-x-auto max-h-72 leading-relaxed">
                <MarkedJson review={review} kind="image"/>
              </pre>
            </div>
          </BentoTile>
        </div>
      )}

      {/* Tab Content 2: Code Block 2 — Video JSON */}
      {studioTab === 'master_video' && (
        <div className="space-y-6">
          <BentoTile className="p-4 sm:p-6 space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-paper-line">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="emerald">CODE BLOCK 2</Badge>
                  <h3 className="font-display text-base font-bold text-ink">
                    {isPlaybookFormat
                      ? `${videoDuration}-Second AI Playbook Video JSON Prompt`
                      : `${videoDuration}-Second Continuous Video JSON Prompt`}
                  </h3>
                </div>
                <p className="text-xs text-ink-secondary mt-1">
                  {isPlaybookFormat
                    ? `Prompt Image-to-Video presisi ${videoDuration} detik dengan 8 timeline shots (${timelineSpec.sliceSummaryLabel}), transisi mulus, narasi VO proporsional, dan audio rule untuk ${(masterVideoJson as any)?.model_target || 'AI video generator'}.`
                    : `Prompt Image-to-Video presisi ${videoDuration} detik dengan timeline per panel (${timelineSpec.sliceSummaryLabel}), transisi mulus, dan audio/VO rule untuk Google Flow (Omni Flash).`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ink"
                  size="sm"
                  icon={copiedBlock === 'block2' ? <CheckCircle2 className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                  onClick={() => handleCopyCodeBlock('block2', masterVideoJson)}
                >
                  {copiedBlock === 'block2' ? 'Tersalin ke Clipboard!' : 'Salin CODE BLOCK 2 (Video JSON)'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Download className="w-3.5 h-3.5" />}
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(masterVideoJson, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${currentProject?.name.toLowerCase().replace(/\s+/g, '_') || 'storyboard'}_video_prompt.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  title="Unduh file JSON"
                >
                  Unduh JSON
                </Button>
              </div>
            </div>

            {/* Voiceover in Video Prompt Toggle */}
            <div className="p-3.5 rounded-xl bg-paper border border-paper-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-ink block">
                  Mode Voiceover pada Prompt Image-to-Video (CODE BLOCK 2)
                </span>
                <p className="text-xs text-ink-secondary">
                  Pilih apakah baris narasi voiceover disertakan ke prompt generator video atau dikosongkan (khusus visual &amp; SFX).
                </p>
              </div>
              <div className="inline-flex rounded-lg bg-paper-subtle p-1 border border-paper-line shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleVoiceoverInVideo(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    includeVoiceoverInVideo
                      ? 'bg-ink text-paper font-semibold'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Sertakan Voiceover</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleVoiceoverInVideo(false)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    !includeVoiceoverInVideo
                      ? 'bg-cinema-accent text-white font-semibold'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Kosongkan Voiceover</span>
                </button>
              </div>
            </div>

            {/* Video Timeline Sequencer Preview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-ink-secondary">
                <span className="font-semibold text-ink">
                  {`Timeline Sequencer (Total ${videoDuration}.0 Detik):`}
                </span>
                <span className="font-mono text-emerald-800 font-semibold">
                  {timelineSpec.sliceSummaryLabel}
                </span>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {(masterVideoJson.timeline || []).map((t: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-paper border border-paper-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-paper-line text-cinema-accent font-mono font-bold shrink-0 tabular-nums">
                        {t.time}
                      </span>
                      <div>
                        <div className="font-semibold text-ink capitalize">{t.frame_ref} · {t.camera_move}</div>
                        <p className="text-xs text-ink-secondary line-clamp-1">{t.action}</p>
                      </div>
                    </div>
                    <div className="text-xs text-ink-muted font-mono shrink-0">
                      {t.audio}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Raw JSON Code Display */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-ink">Payload JSON Siap Salin:</span>
              <pre className="p-4 rounded-xl bg-ink text-paper border border-ink font-mono text-xs overflow-x-auto max-h-72 leading-relaxed">
                <MarkedJson review={review} kind="video"/>
              </pre>
            </div>

            {/* Voiceover Quick Action Banner */}
            <div className="p-4 rounded-xl bg-[#fbf7f2] border border-cinema-accent/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25 text-[10px] font-bold uppercase tracking-wider">
                    Audio & Dubbing
                  </span>
                  <h4 className="font-display text-sm font-bold text-ink">Naskah Suara Voiceover (TTS)</h4>
                </div>
                <p className="text-xs text-ink-secondary">
                  Model video AI hanya membuat visual gerak & efek lingkungan. Dubbing narasi suara manusia dilakukan terpisah dengan sekali klik.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="ink"
                  size="sm"
                  icon={<Mic className="w-3.5 h-3.5" />}
                  onClick={() => setVoiceoverModalOpen(true)}
                >
                  Buka Naskah & Panduan TTS
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Copy className="w-3.5 h-3.5" />}
                  onClick={() => handleCopyVoiceover('clean')}
                  title="Salin teks naskah bersih langsung tanpa label panel"
                >
                  Salin Teks Bersih
                </Button>
              </div>
            </div>
          </BentoTile>
        </div>
      )}

      {/* Tab Content 3: Granular Scene Editor */}
      {studioTab === 'scenes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Scene Thumbnails / Deck Selector */}
          <div className="lg:col-span-4 space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <h3 className="font-display text-sm font-bold text-ink">Alur Storyboard</h3>
              <Button
                variant="secondary"
                size="sm"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={handleAddScene}
              >
                Tambah Adegan
              </Button>
            </div>

            {scenes.length === 0 ? (
              <div className="p-6 rounded-xl bg-white border border-dashed border-[#c7bfb0] text-center space-y-3">
                <Film className="w-8 h-8 text-ink-muted mx-auto" />
                <p className="text-xs text-ink-secondary">
                  Belum ada adegan. Klik tombol di atas untuk menambah adegan baru, atau rancang ide lengkap di Idea Studio.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  onClick={handleAddScene}
                  className="w-full justify-center"
                >
                  Buat Adegan Pertama
                </Button>
              </div>
            ) : (
              <div className="space-y-2 max-h-162.5 overflow-y-auto pr-1">
                {scenes.map((scene, idx) => {
                  const isSelected = selectedSceneIndex === idx;
                  return (
                    <div
                      key={scene.id}
                      onClick={() => setSelectedSceneIndex(idx)}
                      className={`p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                        isSelected
                          ? 'bg-white border-ink ring-2 ring-ink/12'
                          : 'bg-white border-paper-line hover:border-ink/35 hover:bg-[#fdfcfa]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-cinema-accent">
                            SCENE {scene.sceneNumber}
                          </span>
                          {activeModelRefImg && (
                            <img
                              src={activeModelRefImg}
                              alt="Model IMAGE_A"
                              title="Model Referensi IMAGE_A aktif di adegan ini"
                              className="w-4 h-4 rounded-full object-cover border border-paper-line"
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {scene.locked ? (
                            <Lock className="w-3 h-3 text-cinema-accent" />
                          ) : (
                            <Unlock className="w-3 h-3 text-ink-muted" />
                          )}
                        </div>
                      </div>
                      <h4 className="text-xs font-bold text-ink mt-1 line-clamp-1">
                        {scene.beatTitle}
                      </h4>
                      <p className="text-xs text-ink-secondary mt-1 line-clamp-2 leading-relaxed">
                        {scene.summary}
                      </p>
                      <div className="mt-2 pt-2 border-t border-paper-line flex items-center justify-between text-[11px] text-ink-muted font-mono">
                        <span>{scene.camera.shot}</span>
                        <span className="truncate max-w-30">{scene.location.timeOfDay}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Detailed Structured Scene Editor */}
          <div className="lg:col-span-8 min-w-0">
            {currentScene ? (
              <BentoTile className="p-4 sm:p-6 space-y-5 sm:space-y-6">
                {/* Scene Top Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-paper-line">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs px-2.5 py-1 rounded bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25 font-bold shrink-0">
                      Scene #{currentScene.sceneNumber}
                    </span>
                    <h3 className="font-display text-sm sm:text-base font-bold text-ink truncate">{currentScene.beatTitle}</h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={isRegeneratingScene}
                      icon={<RotateCw className="w-3.5 h-3.5 text-cinema-accent" />}
                      onClick={handleRegenerateCurrentScene}
                      title="Generate variasi baru untuk adegan ini saja (-1 Kredit AI)"
                    >
                      Regenerate Scene (1 Kredit)
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={currentScene.locked ? <Lock className="w-3.5 h-3.5 text-cinema-accent" /> : <Unlock className="w-3.5 h-3.5" />}
                      onClick={() =>
                        updateScene(currentScene.sceneNumber, { locked: !currentScene.locked })
                      }
                    >
                      {currentScene.locked ? 'Locked' : 'Unlocked'}
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      onClick={() => handleDeleteScene(currentScene.sceneNumber)}
                    >
                      Hapus
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-ink block">
                    Ringkasan Adegan (Scene Summary)
                  </label>
                  <textarea
                    className="w-full rounded-xl bg-white border border-paper-line p-3 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
                    rows={2}
                    value={currentScene.summary}
                    onChange={(e) =>
                      updateScene(currentScene.sceneNumber, { summary: e.target.value })
                    }
                  />
                </div>

                {/* Location & Camera Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-paper border border-paper-line">
                  {/* Location */}
                  <div className="space-y-3">
                    <span className="text-xs font-bold text-cinema-accent uppercase tracking-wider inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Lokasi & Lingkungan</span>
                    </span>
                    <Input
                      label="Deskripsi Tempat"
                      value={currentScene.location.description}
                      onChange={(e) =>
                        updateScene(currentScene.sceneNumber, {
                          location: { ...currentScene.location, description: e.target.value },
                        })
                      }
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Select
                        label="Waktu Pencahayaan"
                        value={currentScene.location.timeOfDay}
                        options={buildSelectOptions(TIME_OF_DAY_OPTIONS, currentScene.location.timeOfDay)}
                        onChange={(e) =>
                          updateScene(currentScene.sceneNumber, {
                            location: { ...currentScene.location, timeOfDay: e.target.value },
                          })
                        }
                      />
                      <Select
                        label="Cuaca & Suasana"
                        value={currentScene.location.weather}
                        options={buildSelectOptions(WEATHER_OPTIONS, currentScene.location.weather)}
                        onChange={(e) =>
                          updateScene(currentScene.sceneNumber, {
                            location: { ...currentScene.location, weather: e.target.value },
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Camera */}
                  <div className="space-y-3">
                    <span className="text-xs font-bold text-ink uppercase tracking-wider inline-flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5 text-cinema-accent" />
                      <span>Sinematografi & Kamera</span>
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Select
                        label="Framing Shot"
                        value={currentScene.camera.shot}
                        options={buildSelectOptions(FRAMING_OPTIONS, currentScene.camera.shot)}
                        onChange={(e) =>
                          updateScene(currentScene.sceneNumber, {
                            camera: { ...currentScene.camera, shot: e.target.value },
                          })
                        }
                      />
                      <Select
                        label="Sudut Kamera"
                        value={currentScene.camera.angle}
                        options={buildSelectOptions(ANGLE_OPTIONS, currentScene.camera.angle)}
                        onChange={(e) =>
                          updateScene(currentScene.sceneNumber, {
                            camera: { ...currentScene.camera, angle: e.target.value },
                          })
                        }
                      />
                    </div>
                    <Select
                      label="Gerakan Kamera (Movement)"
                      value={currentScene.camera.movement}
                      options={buildSelectOptions(MOVEMENT_OPTIONS, currentScene.camera.movement)}
                      onChange={(e) =>
                        updateScene(currentScene.sceneNumber, {
                          camera: { ...currentScene.camera, movement: e.target.value },
                        })
                      }
                    />
                  </div>
                </div>

                {/* Final Compiled Prompts (English Technical) */}
                <div className="space-y-4 pt-4 border-t border-paper-line">
                  <div className="p-3.5 rounded-xl bg-paper border border-paper-line text-xs text-ink-secondary flex items-start gap-3">
                    <Lightbulb className="w-4 h-4 text-cinema-accent shrink-0 mt-0.5" />
                    <div className="space-y-1 leading-relaxed">
                      <span className="font-semibold text-ink block">Panduan Cepat Salin Prompt AI:</span>
                      <p>
                        Teks prompt di bawah ini disusun otomatis dalam <strong className="text-ink">Bahasa Inggris teknis</strong> karena generator AI video & gambar (seperti Midjourney, Kling, Veo, Runway, Sora) menghasilkan visual terbaik dengan bahasa Inggris. Anda cukup klik tombol <strong className="text-ink">Copy</strong> lalu tempel pada aplikasi AI pilihan Anda.
                      </p>
                    </div>
                  </div>

                  {/* Image Prompt */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-cinema-accent flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5" />
                        <span>Prompt Gambar (Salin ke Midjourney / Flux / Leonardo)</span>
                      </label>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Copy className="w-3 h-3" />}
                        onClick={() => handleCopyText(currentScene.imagePrompt, `Prompt Gambar Adegan ${currentScene.sceneNumber}`)}
                      >
                        Copy
                      </Button>
                    </div>
                    <textarea
                      className="w-full rounded-xl bg-paper border border-paper-line p-3 font-mono text-xs text-ink leading-relaxed focus:outline-none focus:border-ink"
                      rows={3}
                      value={currentScene.imagePrompt}
                      onChange={(e) =>
                        updateScene(currentScene.sceneNumber, { imagePrompt: e.target.value })
                      }
                    />
                  </div>

                  {/* Video Prompt */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                        <Film className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Prompt Video (Salin ke {activeModel.displayName})</span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        {BYOK_VIDEO_CONNECT_RELEASED && byokEnabled && isPaidTier(subscription.tier) && supportsByokScene(activeModel.modelId) && (
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={isDispatchingByok}
                            icon={<Zap className="w-3 h-3 text-cinema-accent" />}
                            onClick={async () => {
                              const res = await dispatchVideoSceneJob({
                                projectId: currentProject?.id || '',
                                sceneNumber: currentScene.sceneNumber,
                                modelId: activeModel.modelId,
                                prompt: currentScene.videoPrompt,
                                aspectRatio: '9:16',
                              });
                              if (res.ok) {
                                showToast({
                                  type: 'success',
                                  title: 'Job Video Terkirim via BYOK!',
                                  message: `Adegan #${currentScene.sceneNumber} dikirim ke ${activeModel.displayName}. Pantau statusnya di halaman BYOK Video Connect.`,
                                });
                              } else {
                                showToast({
                                  type: 'warning',
                                  title: 'BYOK Belum Terhubung / Gagal',
                                  message: res.message || 'Hubungkan kunci API di menu BYOK Video Connect terlebih dahulu.',
                                });
                              }
                            }}
                          >
                            Dispatch BYOK
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Copy className="w-3 h-3" />}
                          onClick={() => handleCopyText(currentScene.videoPrompt, `Prompt Video Adegan ${currentScene.sceneNumber}`)}
                        >
                          Copy
                        </Button>
                      </div>
                    </div>
                    <textarea
                      className="w-full rounded-xl bg-paper border border-paper-line p-3 font-mono text-xs text-ink leading-relaxed focus:outline-none focus:border-ink"
                      rows={3}
                      value={currentScene.videoPrompt}
                      onChange={(e) =>
                        updateScene(currentScene.sceneNumber, { videoPrompt: e.target.value })
                      }
                    />
                  </div>

                  {/* Negative Prompt */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
                        <Ban className="w-3.5 h-3.5" />
                        <span>Negative Prompt (Pembersih Cacat & Distorsi Visual)</span>
                      </label>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Copy className="w-3 h-3" />}
                        onClick={() =>
                          handleCopyText(
                            currentScene.negativePrompt,
                            `Negative Prompt Adegan ${currentScene.sceneNumber}`
                          )
                        }
                      >
                        Copy
                      </Button>
                    </div>
                    <input
                      className="w-full rounded-xl bg-paper border border-paper-line px-3.5 py-2 font-mono text-xs text-ink-secondary focus:outline-none focus:border-red-500"
                      value={currentScene.negativePrompt}
                      onChange={(e) =>
                        updateScene(currentScene.sceneNumber, { negativePrompt: e.target.value })
                      }
                    />
                  </div>
                </div>
              </BentoTile>
            ) : (
              <BentoTile className="p-12 text-center text-ink-secondary space-y-4">
                <Film className="w-12 h-12 text-ink-muted mx-auto opacity-60" />
                <div className="space-y-1">
                  <h4 className="font-display text-sm font-bold text-ink">Belum Ada Adegan yang Dipilih</h4>
                  <p className="text-xs text-ink-secondary max-w-sm mx-auto leading-relaxed">
                    Pilih salah satu nomor adegan dari panel kiri, atau klik tombol di bawah untuk membuat adegan baru langsung di storyboard.
                  </p>
                </div>
                <Button
                  variant="ink"
                  size="sm"
                  icon={<Plus className="w-3.5 h-3.5" />}
                  onClick={handleAddScene}
                >
                  Tambah Adegan Baru
                </Button>
              </BentoTile>
            )}
          </div>
        </div>
      )}

      {/* Tab Content 4: Plan Summary, Validation & Google Flow Guide */}
      {studioTab === 'validation' && (
        <div className="space-y-6">
          {planSummary && planSummary.length > 0 && (
            <BentoTile className="p-4 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 pb-3 border-b border-paper-line">
                <Sparkles className="w-5 h-5 text-cinema-accent" />
                <h3 className="font-display text-base font-bold text-ink">
                  {t('Ringkasan Strategi Produksi Storyboard', 'Production Plan Summary')}
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {planSummary.map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-paper border border-paper-line flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-cinema-accent/12 text-cinema-accent flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="text-ink leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
            </BentoTile>
          )}

          <ScoreInfographicCard
            title="Infografis Skor Kualitas & Kesiapan Prompt"
            {...computePromptScoreMetrics(
              validationReport,
              scenes.length,
              Boolean(masterImageJson && Object.keys(masterImageJson).length > 0),
              Boolean(masterVideoJson && Object.keys(masterVideoJson).length > 0)
            )}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Self-Validation Report Card */}
            <BentoTile className="p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-paper-line">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <h3 className="font-display text-base font-bold text-ink">Self-Validation Report</h3>
              </div>

              <div className="space-y-2.5 text-xs">
                {[
                  {
                    label: `Durasi total video tepat ${videoDuration}.0s (${timelineSpec.sliceSummaryLabel}):`,
                    ok: validationReport.timingTotal10s !== false,
                  },
                  {
                    label: 'Anchor description identik di seluruh panel & consistency_lock:',
                    ok: validationReport.anchorConsistent !== false,
                  },
                  {
                    label: 'Ingredient references (REF_ IDs) cocok & konsisten:',
                    ok: validationReport.ingredientRefsMatch !== false,
                  },
                  {
                    label: 'Style & rasio aspek identik di kedua JSON:',
                    ok: validationReport.styleAspectIdentical !== false,
                  },
                  {
                    label: isPlaybookFormat
                      ? 'Format visual murni 2×4 grid (bebas banner teks luar):'
                      : 'On-screen text minimal (≤ 3 penempatan, 3–6 kata):',
                    ok: validationReport.onScreenTextRuleCompliant !== false,
                  },
                  {
                    label: isPlaybookFormat
                      ? `Voiceover 8 baris (≤ ${timelineSpec.perPanelWordLimit} kata/panel, proporsional ${videoDuration}s):`
                      : `Voiceover light (~50% durasi ${videoDuration}s, ≤ ${timelineSpec.commercialMaxWords} kata total):`,
                    ok: validationReport.voiceoverRuleCompliant !== false,
                  },
                ].map((row, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-paper border border-paper-line">
                    <span className="text-ink-secondary">{row.label}</span>
                    {row.ok ? (
                      <span className="text-emerald-800 font-bold flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> PASS
                      </span>
                    ) : (
                      <span className="text-cinema-accent font-bold flex items-center gap-1 shrink-0">
                        <AlertTriangle className="w-3.5 h-3.5" /> CHECK
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </BentoTile>

            {/* How to use in Google Flow / AI Video Guide Card */}
            <BentoTile className="p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-paper-line">
                <Sparkles className="w-5 h-5 text-cinema-accent" />
                <h3 className="font-display text-base font-bold text-ink">
                  {isPlaybookFormat
                    ? `Panduan Alur Produksi Video (${targetModelName})`
                    : 'Panduan Alur Google Flow (Omni Flash)'}
                </h3>
              </div>

              <div className="space-y-4 text-xs text-ink-secondary leading-relaxed">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-ink text-paper flex items-center justify-center font-bold font-mono text-xs shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <strong className="text-ink block">
                      {isPlaybookFormat ? 'Generate Gambar Storyboard Contact Sheet:' : 'Generate Gambar Storyboard:'}
                    </strong>
                    {isPlaybookFormat
                      ? 'Salin CODE BLOCK 1 (atau Prompt Midjourney/Flux teks). Tempelkan ke image generator favorit Anda (Midjourney, Flux, Ideogram, Imagen). Hasilnya adalah grid 2×4 berisi 8 panel visual bersih tanpa banner header atas yang mengganggu video.'
                      : 'Salin CODE BLOCK 1. Tempelkan ke image generator favorit Anda (Midjourney, Flux, Ideogram, Imagen). Pastikan hasil gambar menampilkan 9 panel contact sheet bersih bernomor 1–9.'}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-ink text-paper flex items-center justify-center font-bold font-mono text-xs shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <strong className="text-ink block">
                      {isPlaybookFormat ? `Import ke AI Video Tool (${targetModelName}):` : 'Import ke Google Flow:'}
                    </strong>
                    {isPlaybookFormat
                      ? `Buka AI Video Generator pilihan Anda (${targetModelName}). Import gambar contact sheet 8-panel hasil langkah 1 sebagai visual keyframe panduan kontinuitas.`
                      : 'Buka Google Flow, aktifkan mode OMNI FLASH. Import foto referensi (jika ada) dan gambar 9-panel storyboard hasil langkah 1.'}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-ink text-paper flex items-center justify-center font-bold font-mono text-xs shrink-0 mt-0.5">
                    3
                  </span>
                  <div>
                    <strong className="text-ink block">
                      Generate Video {videoDuration} Detik:
                    </strong>
                    {isPlaybookFormat
                      ? `Atur durasi video = ${videoDuration} detik. Salin dan tempelkan CODE BLOCK 2 ke prompt input video generator. Klik Generate untuk merangkai video ${videoDuration} detik naratif!`
                      : `Atur panjang video = ${videoDuration} detik. Salin dan tempelkan CODE BLOCK 2. Klik Generate dan saksikan video ${videoDuration} detik terangkai utuh!`}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-cinema-accent text-white flex items-center justify-center font-bold font-mono text-xs shrink-0 mt-0.5">
                    4
                  </span>
                  <div>
                    <strong className="text-ink block">
                      Dubbing Suara Naskah (Voiceover TTS):
                    </strong>
                    Model video AI (Kling, Runway, Hailuo, Veo) hanya menghasilkan video visual + efek suara foley. Untuk menambahkan suara narasi, klik tombol <strong className="text-ink">Naskah Voiceover TTS</strong> di toolbar atas, lalu tempelkan naskahnya ke ElevenLabs, CapCut TTS, atau TikTok Voice untuk dubbing audio yang sinkron.
                  </div>
                </div>
              </div>
            </BentoTile>
          </div>
        </div>
      )}

      {/* Export Modal */}
      <Modal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title={exportFormat === 'markdown' ? 'Export Production Sheet (Markdown/TXT)' : 'Export Project JSON'}
        subtitle="Data bersih tanpa kredensial atau token rahasia"
        maxWidth="2xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-paper-line">
            <span className="text-xs text-ink-secondary font-mono">
              Ukuran teks: {exportContent.length} karakter
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<Copy className="w-3.5 h-3.5" />}
                onClick={() => handleCopyText(exportContent, 'Data Ekspor')}
              >
                Salin Semua
              </Button>
              <Button
                variant="ink"
                size="sm"
                icon={<Download className="w-3.5 h-3.5" />}
                onClick={handleDownloadFile}
              >
                Unduh File
              </Button>
            </div>
          </div>

          <textarea
            readOnly
            className="w-full h-80 rounded-xl bg-white border border-paper-line p-4 font-mono text-xs text-ink leading-relaxed focus:outline-none"
            value={exportContent}
          />
        </div>
      </Modal>

      {/* Voiceover Dubbing & TTS Guide Modal */}
      <Modal
        isOpen={voiceoverModalOpen}
        onClose={() => setVoiceoverModalOpen(false)}
        title="Naskah Voiceover & Panduan Dubbing Audio"
        subtitle="Solusi narasi suara profesional untuk video AI Anda"
        maxWidth="2xl"
      >
        <div className="space-y-5">
          <div className="p-3.5 rounded-xl bg-[#fbf7f2] border border-cinema-accent/30 text-xs text-ink-secondary leading-relaxed">
            <span className="font-semibold text-ink block mb-1">
              Mengapa Generator Video AI (Kling / Runway / Hailuo / Veo) Memerlukan Dubbing Terpisah?
            </span>
            Generator video AI saat ini difokuskan memproses visual gerak dan efek suara ambient (SFX). Untuk suara narasi manusia berbahasa Indonesia yang jelas dan ekspresif, salin naskah di bawah dan masukkan ke <strong className="text-ink">CapCut TTS</strong> (gratis), <strong className="text-ink">TikTok Voice</strong>, atau <strong className="text-ink">ElevenLabs</strong>.
          </div>

          {/* Copy Mode Selector */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 p-1 rounded-lg bg-paper-subtle border border-paper-line">
              <button
                type="button"
                onClick={() => setVoiceoverCopyMode('clean')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  voiceoverCopyMode === 'clean'
                    ? 'bg-ink text-paper font-semibold'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Naskah Bersih (Siap TTS)
              </button>
              <button
                type="button"
                onClick={() => setVoiceoverCopyMode('detailed')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  voiceoverCopyMode === 'detailed'
                    ? 'bg-ink text-paper font-semibold'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Per Adegan (Berlabel Panel)
              </button>
            </div>

            <Button
              variant="ink"
              size="sm"
              icon={<Copy className="w-3.5 h-3.5" />}
              onClick={() => handleCopyVoiceover(voiceoverCopyMode)}
            >
              {voiceoverCopyMode === 'clean' ? 'Salin Naskah Bersih' : 'Salin Format Per Adegan'}
            </Button>
          </div>

          {/* Script Text Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span className="font-medium text-ink">Preview Naskah ({scenes.length} Adegan):</span>
              <span className="text-xs text-ink-muted font-mono">
                {voiceoverCopyMode === 'clean'
                  ? 'Format tanpa tag label (langsung dibaca natural oleh TTS)'
                  : 'Format terstruktur dengan penanda adegan'}
              </span>
            </div>
            <textarea
              readOnly
              rows={7}
              className="w-full rounded-xl bg-white border border-paper-line p-3.5 font-mono text-xs text-ink leading-relaxed focus:outline-none"
              value={voiceoverCopyMode === 'clean' ? getCleanVoiceoverText() : getDetailedVoiceoverText()}
            />
          </div>

          {/* 3 Step Tutorial CapCut */}
          <div className="p-4 rounded-xl bg-white border border-paper-line space-y-2.5">
            <h5 className="text-xs font-bold text-ink uppercase tracking-wider">
              3 Langkah Cepat Pasang Suara di CapCut (HP / PC):
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-ink-secondary">
              <div className="p-2.5 rounded-lg bg-paper border border-paper-line space-y-1">
                <span className="text-cinema-accent font-bold block">1. Salin Naskah</span>
                <p>
                  Klik tombol <strong className="text-ink">Salin Naskah Bersih</strong> di atas.
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-paper border border-paper-line space-y-1">
                <span className="text-ink font-bold block">2. Teks ke Suara (TTS)</span>
                <p>
                  Di CapCut, klik <strong className="text-ink">Teks</strong> → <strong className="text-ink">Tambahkan Teks</strong> (Paste) → pilih <strong className="text-ink">Teks ke Suara</strong> (Pilih suara Bahasa Indonesia).
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-paper border border-paper-line space-y-1">
                <span className="text-emerald-800 font-bold block">3. Tempelkan Video AI</span>
                <p>
                  Masukkan video AI Anda, sesuaikan timeline suara dengan perpindahan adegan. Video selesai & siap diunggah!
                </p>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Fullscreen Zoom Modal for Final Rendered Storyboard Image */}
      <Modal
        isOpen={storyboardZoomOpen && Boolean(activeStoryboardImage)}
        onClose={() => setStoryboardZoomOpen(false)}
        title={`Gambar Storyboard Final (${panelCount} Panel · ${currentProject?.storyboardRenderedModel || 'gpt-6.1-terra'})`}
        subtitle="Pratinjau resolusi penuh contact sheet storyboard dengan kontinuitas model & gaya visual terkunci."
        maxWidth="4xl"
      >
        {activeStoryboardImage && (
          <div className="space-y-4">
            <div className="rounded-xl bg-paper border border-paper-line p-2 sm:p-4 flex items-center justify-center max-h-[76vh] overflow-auto">
              <img
                src={activeStoryboardImage}
                alt="Full Resolution Storyboard Contact Sheet"
                className="max-w-full h-auto rounded-lg border border-paper-line"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-paper-line">
              <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
                {activeModelRefImg && (
                  <img
                    src={activeModelRefImg}
                    alt="IMAGE_A"
                    className="w-9 h-9 rounded-lg object-cover border border-paper-line shrink-0"
                  />
                )}
                <span>
                  {activeModelRefImg
                    ? 'Referensi Model IMAGE_A terkunci langsung pada panel storyboard ini.'
                    : `Contact sheet ${panelCount} panel siap digunakan untuk produksi video AI.`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setStoryboardZoomOpen(false)}
                >
                  Tutup
                </Button>
                <Button
                  variant="ink"
                  size="sm"
                  icon={<Download className="w-3.5 h-3.5" />}
                  onClick={handleDownloadStoryboardImage}
                >
                  Unduh Storyboard PNG
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
