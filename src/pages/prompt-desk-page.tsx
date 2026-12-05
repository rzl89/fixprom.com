import React, { useState, useEffect } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { useProjectStore } from '@/stores/project-store';
import { useSubscriptionStore, isPaidTier, defaultCreditsForTier } from '@/stores/subscription-store';
import { useAdminStore } from '@/stores/admin-store';
import { useLanguageStore } from '@/stores/language-store';
import { useByokStore } from '@/stores/byok-store';
import { useStudioBridgeStore } from '@/stores/studio-bridge-store';
import { getCategoryToolRecommendations } from '@/lib/category-tool-recommendations';
import { developStoryFromIdea } from '@/lib/ai-generator';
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
  normalizeReferenceLockMode,
} from '@/lib/flowstoryboard/category-media-rules.mjs';
import { compressImageToDataUrl } from '@/lib/image-compress';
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
} from 'lucide-react';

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
    hasSufficientCredits,
    deductCredits,
    incrementStoryboardCount,
  } = useSubscriptionStore();
  const { isSubmitting: isDispatchingByok, dispatchVideoSceneJob } = useByokStore();
  const { startToolFromStudio } = useStudioBridgeStore();
  const byokEnabled = useAdminStore((s) => s.settings.byokEnabled !== false);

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
    currentProject?.categoryId === 'product-story' ||
    currentProject?.selectedIdea?.storyboardType === 'ad';
  const deskMediaRule = getCategoryMediaRule(
    currentProject?.categoryId || 'time-travel',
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
  const regenerateStoryboardCost = hasVisionRefs ? 4 : 3;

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
      categoryId: currentProject?.categoryId || 'time-travel',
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
        currentProject.categoryId === 'product-story' ||
        idea.storyboardType === 'ad';
      const targetSceneCount = isAd ? 9 : 8;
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
      });

      incrementStoryboardCount();
      await deductCredits(regenerateStoryboardCost, 'regenerate_storyboard');

      const lockedCount = scenes.filter((s) => s.locked).length;
      showToast({
        type: 'success',
        title: 'Storyboard Berhasil Digenerate Ulang!',
        message:
          lockedCount > 0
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
        currentProject.categoryId === 'product-story' ||
        idea.storyboardType === 'ad';
      const targetSceneCount = isAd ? 9 : 8;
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
  const timelineSpec = buildPanelTimelineSpec(expectedDurationSec, panelCount);

  const masterImageJson: StoryboardImagePromptJSON =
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
        : generateStoryboardVideoJson(currentProject, masterImageJson))
    : ({} as any);

  const storedVideoSec = Number((rawMasterVideoJson as any)?.duration_seconds) || 0;
  const storedLastSlot = (rawMasterVideoJson as any)?.timeline?.[(rawMasterVideoJson as any)?.timeline?.length - 1]?.time || '';
  const needsDurationHeal =
    Boolean(currentProject) &&
    Array.isArray((rawMasterVideoJson as any)?.timeline) &&
    (storedVideoSec !== expectedDurationSec || !storedLastSlot.endsWith(`-${expectedDurationSec.toFixed(1)}s`));

  const masterVideoJson: StoryboardVideoPromptJSON =
    needsDurationHeal
      ? (synchronizeVideoJsonDuration(rawMasterVideoJson, expectedDurationSec, panelCount) as StoryboardVideoPromptJSON)
      : rawMasterVideoJson;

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

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Polite Account Quota Notice Banner for secondary / exhausted trial accounts */}
      {subscription.tier === 'free' && (subscription.status === 'expired' || (subscription.creditsBalance ?? 0) <= 0) && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 backdrop-blur-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-white">
                Pemberitahuan Kuota Free Trial
              </h4>
              <p className="text-xs text-zinc-300 leading-relaxed max-w-2xl">
                Halo! Kuota Free Trial untuk perangkat atau jaringan internet ini sebelumnya telah digunakan oleh akun pertama Anda. Agar dapat mulai mengeksplorasi dan menggunakan seluruh fitur studio kreatif tanpa batas, silakan upgrade akun Anda ke Creator Pro.
              </p>
            </div>
          </div>
          <NavLink
            to="/pricing"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E59A23] hover:bg-[#EEAA36] text-[#111110] text-xs font-semibold shrink-0 transition-colors"
          >
            <Crown className="w-3.5 h-3.5" />
            Upgrade ke Creator Pro
          </NavLink>
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-6 rounded-2xl bg-[#111115] border border-white/10 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Film className="w-5 h-5 text-amber-400" />
              <span>{activeCategory?.name || 'Prompt Production Desk'}</span>
            </h2>
            <Badge variant="amber">{scenes.length} Adegan</Badge>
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
          <p className="text-xs text-zinc-400">
            {activeCategory?.description ||
              'Poles dan kelola naskah video Anda per adegan. Prompt otomatis dirancang siap pakai untuk generator AI video pilihan Anda.'}
          </p>
        </div>

        {/* Global Toolbar Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Credit Balance Indicator */}
          <NavLink
            to="/pricing"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs font-semibold text-amber-300 transition-colors shadow-sm mr-1"
            title="Klik untuk melihat kuota kredit atau Top-Up"
          >
            <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>Saldo: {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)} Kredit</span>
          </NavLink>

          {/* Regenerate Storyboard Button */}
          <Button
            variant="secondary"
            size="sm"
            loading={isRegeneratingStoryboard}
            icon={<RotateCw className="w-3.5 h-3.5 text-amber-400" />}
            onClick={handleRegenerateStoryboard}
            title={`Generate ulang seluruh adegan dengan ide saat ini (-${regenerateStoryboardCost} Kredit AI)`}
            className="border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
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
            icon={<Sparkles className="w-3.5 h-3.5 text-amber-300" />}
            onClick={() => {
              const catId = currentProject?.categoryId || 'microdrama';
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
                ? `/tools?tab=${picked.studioTab}&tool=${encodeURIComponent(picked.toolId)}`
                : '/tools?tab=nano_banana_studio';
              navigate(targetUrl);
            }}
            title="Buat gambar cover, poster episode, atau aset visual sesuai kategori storyboard ini"
            className="border-[#E59A23]/35 bg-[#E59A23]/10 text-[#F2B249] hover:bg-[#E59A23]/20 font-medium"
          >
            Buat Cover / Visual AI
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Mic className="w-3.5 h-3.5 text-purple-300" />}
            onClick={() => setVoiceoverModalOpen(true)}
            title="Buka naskah narasi dan panduan dubbing TTS untuk CapCut / TikTok / ElevenLabs"
            className="border-purple-500/40 bg-purple-500/10 text-purple-200 hover:bg-purple-500/20 font-medium"
          >
            Naskah Voiceover TTS
          </Button>
          <Button
            variant="emerald"
            size="sm"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() => handleOpenExport('markdown')}
            title="Unduh dokumen naskah lengkap (Markdown/TXT)"
          >
            Unduh Naskah
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Sliders className="w-3.5 h-3.5" />}
            onClick={() => handleOpenExport('json')}
            title="Ekspor data teknis untuk backup atau pengembang"
            className="text-zinc-400 hover:text-zinc-200"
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
      <BentoTile className="p-4 bg-[#14141c] border-white/10 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-zinc-300 block">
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
            <span className="text-xs font-semibold text-zinc-300 block">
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
            <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
            <div className="flex items-center gap-2 text-emerald-300">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                Prompt langsung diperbarui ke <strong>{getVisualStyleById(activeVisualStyle).name}</strong> (0 Kredit). Ingin AI menulis ulang deskripsi tiap adegan secara mendalam?
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                loading={isRegeneratingStoryboard}
                icon={<RotateCw className="w-3.5 h-3.5 text-amber-400" />}
                onClick={handleRegenerateStoryboard}
                className="border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
              >
                Tulis Ulang Detail Adegan dgn AI ({regenerateStoryboardCost} Kredit)
              </Button>
              <button
                type="button"
                onClick={() => setHasPendingAiStyleRewrite(false)}
                className="px-2 py-1 rounded text-zinc-400 hover:text-zinc-200 hover:bg-white/5 transition-colors cursor-pointer"
                title="Tutup info"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </BentoTile>

      {/* Kartu Visual Anchor & Character Bible (31-Category Reference Lock) */}
      {currentProject && deskMediaRule.supportsUpload && (
        <BentoTile className="p-4 sm:p-5 bg-[#12131c] border-sky-500/25 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <UserCheck className="w-4 h-4 text-sky-400 shrink-0" />
                <h3 className="text-sm font-bold text-white">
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
              <p className="text-xs text-zinc-400">
                {deskMediaRule.helperText}
              </p>
            </div>

            {activeModelRefImg && deskMediaRule.supportsLockModeToggle && (
              <div className="inline-flex rounded-lg bg-black/50 p-1 border border-white/10 shrink-0 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => handleReferenceLockModeChange('face_and_outfit')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    activeReferenceLockMode === 'face_and_outfit'
                      ? 'bg-sky-500 text-black font-semibold'
                      : 'text-zinc-400 hover:text-white'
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
                      ? 'bg-[#E59A23] text-[#111110] font-semibold'
                      : 'text-zinc-400 hover:text-white'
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
                <div className={`p-3 rounded-xl bg-black/40 border border-white/10 flex flex-col justify-between gap-2.5 ${!deskMediaRule.supportsProductUpload ? 'sm:col-span-2' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-sky-300 truncate">
                      {deskMediaRule.modelSlotLabel}
                    </span>
                    {activeModelRefImg && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono text-[10px] shrink-0">
                        IMAGE_A
                      </span>
                    )}
                  </div>

                  {activeModelRefImg ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={activeModelRefImg}
                        alt="Referensi Model IMAGE_A"
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border-2 border-sky-400/50 shadow-md shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-xs font-medium text-zinc-100 truncate">
                          {currentProject.modelReferenceName || 'Foto Referensi Model Aktif'}
                        </p>
                        <p className="text-[10px] text-emerald-300">
                          ✓ Terhubung ke <code className="font-mono">REF_CHARACTER_01</code> di semua {panelCount} panel
                        </p>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <label className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-[11px] text-zinc-200 cursor-pointer transition-colors">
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
                            className="p-1 rounded-md bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 cursor-pointer"
                            title="Hapus foto model"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-xl border border-dashed border-sky-400/30 hover:border-sky-400/70 bg-sky-500/[0.03] text-xs text-zinc-300 cursor-pointer transition-colors text-center">
                      <Upload className="w-4 h-4 text-sky-400" />
                      <span className="font-medium text-sky-200">+ Upload Foto Model / Subjek (IMAGE_A)</span>
                      <span className="text-[10px] text-zinc-500">Kunci wajah/subjek langsung ke storyboard ini</span>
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
                <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex flex-col justify-between gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-emerald-300 truncate">
                      {deskMediaRule.productSlotLabel}
                    </span>
                    {activeProductRefImg && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] shrink-0">
                        IMAGE_B
                      </span>
                    )}
                  </div>

                  {activeProductRefImg ? (
                    <div className="flex items-center gap-3">
                      <img
                        src={activeProductRefImg}
                        alt="Referensi Produk/Objek IMAGE_B"
                        className="w-16 h-16 rounded-xl object-cover border-2 border-emerald-400/50 shadow-md shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-xs font-medium text-zinc-100 truncate">
                          {currentProject.productReferenceName || 'Foto Objek/Produk Aktif'}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <label className="px-2 py-1 rounded-md bg-white/10 hover:bg-white/15 text-[11px] text-zinc-200 cursor-pointer transition-colors">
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
                            className="p-1 rounded-md bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 cursor-pointer"
                            title="Hapus foto objek/produk"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl border border-dashed border-emerald-400/30 hover:border-emerald-400/70 bg-emerald-500/[0.03] text-xs text-zinc-300 cursor-pointer transition-colors text-center">
                      <Upload className="w-4 h-4 text-emerald-400" />
                      <span className="font-medium text-emerald-200 text-[11px]">+ Upload Foto Produk / Objek (IMAGE_B)</span>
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
            <div className="lg:col-span-7 p-3.5 rounded-xl bg-black/40 border border-white/10 flex flex-col justify-between gap-3">
              {currentProject.characters && currentProject.characters.length > 0 ? (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-bold text-[#F2B249] inline-flex items-center gap-1.5">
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
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-[11px] text-zinc-300 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Salin Anchor
                    </button>
                  </div>
                  <p className="text-zinc-300 leading-relaxed line-clamp-2">
                    <strong className="text-zinc-400">Penampilan:</strong> {currentProject.characters[0].appearance}
                  </p>
                  {currentProject.characters[0].clothing && (
                    <p className="text-zinc-300 leading-relaxed line-clamp-1">
                      <strong className="text-zinc-400">Busana / Kostum:</strong> {currentProject.characters[0].clothing}
                    </p>
                  )}
                  {currentProject.characters[0].consistencyAnchors?.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {currentProject.characters[0].consistencyAnchors.slice(0, 4).map((anc, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-200 text-[10px]"
                        >
                          {anc}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-zinc-400">
                  Deskripsi karakter kanonis disinkronkan otomatis ke <code className="font-mono">global_consistency.anchor_description</code>.
                </p>
              )}

              <div className="pt-2.5 border-t border-white/10 text-xs text-zinc-400 leading-relaxed">
                <strong className="text-sky-300">Panduan Menampilkan Wajah Foto Persis di Gambar/Video AI:</strong>{' '}
                Saat menempel <strong className="text-zinc-200">CODE BLOCK 1 / 2</strong> di Google Flow (Veo), Kling Elements, Seedance, atau Midjourney, lampirkan juga file foto <strong className="text-sky-300">IMAGE_A</strong> pada slot <em>Ingredients / Subject Reference / Character Reference</em> agar wajah dirender identik 100% piksel demi piksel.
              </div>
            </div>
          </div>

          {hasPendingVisionRewrite && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-sky-500/20 text-xs">
              <div className="flex items-center gap-2 text-sky-200">
                <ImageIcon className="w-4 h-4 text-sky-400 shrink-0" />
                <span>
                  Tag referensi foto sudah dikunci secara lokal (0 Kredit). Ingin <strong>AI Vision</strong> menganalisis ulang detail wajah &amp; kostum foto ini ke seluruh deskripsi adegan?
                </span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                loading={isRegeneratingStoryboard}
                icon={<Sparkles className="w-3.5 h-3.5 text-sky-400" />}
                onClick={handleRegenerateStoryboard}
                className="border-sky-500/40 text-sky-300 hover:bg-sky-500/10 shrink-0"
              >
                Analisis Ulang dgn AI Vision ({regenerateStoryboardCost} Kredit)
              </Button>
            </div>
          )}
        </BentoTile>
      )}

      {/* Pilot Viral Publishing Pack (Animasi Edukasi & Cerita Anak + Animasi Stickman) */}
      {currentProject?.publishingPack && (
        <BentoTile className="p-4 border-amber-500/25 bg-[#121218] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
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
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Judul Viral (CTR)
              </p>
              <p className="text-zinc-100 font-medium">{currentProject.publishingPack.viralTitle}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Teks Hook 3 Detik (Overlay Editor Video)
              </p>
              <p className="text-amber-300 font-semibold">{currentProject.publishingPack.hookOverlay3s}</p>
            </div>
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-1 md:col-span-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Caption &amp; Hashtags SEO
              </p>
              <p className="text-zinc-300">{currentProject.publishingPack.caption}</p>
              <p className="text-[11px] font-mono text-sky-400 pt-1">
                {(currentProject.publishingPack.hashtags || []).join(' ')}
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-500/20 space-y-1 md:col-span-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                Cue Seamless Loop (Tingkatkan Rewatch Rate)
              </p>
              <p className="text-zinc-300">{currentProject.publishingPack.loopCue}</p>
            </div>
          </div>
        </BentoTile>
      )}

      {/* QC Status Alert Box if issues exist */}
      {qc && qc.issues.length > 0 && (
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            qc.overallStatus === 'FAIL'
              ? 'bg-red-500/10 border-red-500/30 text-red-300'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}
        >
          {qc.overallStatus === 'FAIL' ? (
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 space-y-1.5 text-xs">
            <div className="font-semibold text-sm">
              Tips Pengoptimalan Naskah ({qc.issues.length} Saran)
            </div>
            <ul className="space-y-1.5 text-zinc-300">
              {qc.issues.map((issue, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-xs font-semibold shrink-0 mt-0.5">
                    {formatQCFieldLabel(issue.field)}
                  </span>
                  <div>
                    <span>{issue.message}</span>
                    {issue.suggestion && (
                      <span className="text-[#F2B249] block text-xs mt-0.5">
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
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#131316] border border-white/[0.08] overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setStudioTab('master_image')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap ${
            studioTab === 'master_image'
              ? 'bg-[#E59A23] text-[#111110]'
              : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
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
              ? 'bg-[#E59A23] text-[#111110]'
              : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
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
              ? 'bg-[#E59A23] text-[#111110]'
              : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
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
              ? 'bg-[#E59A23] text-[#111110]'
              : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Validasi & Panduan Flow</span>
        </button>
      </div>

      {/* Tab Content 1: Code Block 1 — Image Grid JSON */}
      {studioTab === 'master_image' && (
        <div className="space-y-6">
          <BentoTile className="p-4 sm:p-6 border-amber-500/30 bg-[#121218] space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="amber">CODE BLOCK 1</Badge>
                  <h3 className="text-base font-bold text-white">
                    {isPlaybookFormat ? '8-Panel Storyboard Contact Sheet (2×4 Grid)' : '9-Panel Storyboard Grid Image Prompt'}
                  </h3>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  {isPlaybookFormat
                    ? 'Storyboard contact sheet 2×4 grid (8 panel visual murni) untuk Midjourney, Flux, Imagen, atau Ideogram. Bersih tanpa banner header agar hasil video jernih dan panel berurutan rapi tanpa panel hilang.'
                    : 'Prompt gambar tunggal dengan tata letak 3x3 contact sheet bernomor 1–9 dan gutter putih bersih untuk Google Flow, Midjourney, Flux, atau Ideogram.'}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={copiedBlock === 'block1' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  onClick={() => handleCopyCodeBlock('block1', masterImageJson)}
                  className="font-medium"
                >
                  {copiedBlock === 'block1' ? 'JSON Tersalin!' : 'Salin CODE BLOCK 1 (JSON)'}
                </Button>
                <Button
                  variant="ghost"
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
              <div className="p-3 rounded-xl bg-sky-950/25 border border-sky-500/30 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {activeModelRefImg && (
                    <img
                      src={activeModelRefImg}
                      alt="REF_CHARACTER_01"
                      className="w-12 h-12 rounded-lg object-cover border border-sky-400/50 shrink-0"
                    />
                  )}
                  {activeProductRefImg && (
                    <img
                      src={activeProductRefImg}
                      alt="IMAGE_B"
                      className="w-12 h-12 rounded-lg object-cover border border-emerald-400/50 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-sky-300">
                        Ingredient Terlampir pada Storyboard Grid:
                      </span>
                      <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-200 font-mono text-[10px]">
                        REF_CHARACTER_01 (IMAGE_A)
                      </span>
                      {activeProductRefImg && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-mono text-[10px]">
                          IMAGE_B
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-300 line-clamp-1 mt-0.5">
                      {masterImageJson.global_consistency?.anchor_description}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Panel Preview — balanced 2x4 grid vs 3x3 grid */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-zinc-400 flex-wrap gap-2">
                <span className="font-semibold text-zinc-300">
                  {isPlaybookFormat ? 'Layout Infographic Poster (2×4 Grid, 8 Panel):' : 'Layout Contact Sheet (3×3 Adaptive Grid, 9 Panel):'}
                </span>
                <span className="font-mono text-amber-400">
                  Rasio {masterImageJson.aspect_ratio || (isPlaybookFormat ? '9:16' : '16:9')} • {panelCount} Panel {isPlaybookFormat ? 'Infographic (2 Kolom × 4 Baris)' : 'Terstruktur'}
                </span>
              </div>

              {/* Playbook: 2-col balanced grid (Row 1: P1&P2, Row 2: P3&P4, Row 3: P5&P6, Row 4: P7&P8); Commercial: 3-col grid */}
              <div className={`grid ${isPlaybookFormat ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'} gap-3 p-3 rounded-2xl bg-black/60 border border-white/5`}>
                {(masterImageJson.panels || []).map((p: any) => (
                  <div
                    key={p.panel}
                    className="p-3 rounded-xl bg-[#161620] border border-white/10 hover:border-amber-500/40 transition-colors flex flex-col justify-between min-h-[90px]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[11px] font-bold">
                          PANEL #{p.panel}
                        </span>
                        <span className="text-[10px] text-zinc-400 font-mono">{p.shot_type}</span>
                        {/* Playbook extra metadata chips */}
                        {isPlaybookFormat && p.emotion && (
                          <span className="px-1.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 text-[10px]">{p.emotion}</span>
                        )}
                        {isPlaybookFormat && p.time_hint && (
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-mono text-[10px]">{p.time_hint}</span>
                        )}
                      </div>
                      <h4 className="text-xs font-semibold text-zinc-200 mt-1 line-clamp-1">{p.beat}</h4>
                      <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                        {p.description}
                      </p>
                      {/* Playbook action/reaction/voiceover */}
                      {isPlaybookFormat && p.action && (
                        <div className="mt-1.5 flex flex-col gap-0.5">
                          <span className="text-[10px] text-sky-300"><span className="text-sky-500 font-semibold">ACT:</span> {p.action}</span>
                          {p.reaction && <span className="text-[10px] text-pink-300"><span className="text-pink-500 font-semibold">REACT:</span> {p.reaction}</span>}
                          {p.voiceover && (
                            <span className="text-xs text-[#F2B249] italic inline-flex items-center gap-1">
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
              <span className="text-xs font-semibold text-zinc-400">Payload JSON Siap Salin:</span>
              <pre className="p-4 rounded-xl bg-black/90 border border-white/10 font-mono text-xs text-amber-300/90 overflow-x-auto max-h-72 scrollbar-thin">
                {JSON.stringify(masterImageJson, null, 2)}
              </pre>
            </div>
          </BentoTile>
        </div>
      )}

      {/* Tab Content 2: Code Block 2 — 10s Video JSON */}
      {studioTab === 'master_video' && (
        <div className="space-y-6">
          <BentoTile className="p-4 sm:p-6 border-amber-500/30 bg-[#121218] space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="emerald">CODE BLOCK 2</Badge>
                <h3 className="text-base font-bold text-white">
                  {isPlaybookFormat
                    ? `${videoDuration}-Second AI Playbook Video JSON Prompt`
                    : `${videoDuration}-Second Continuous Video JSON Prompt`}
                </h3>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  {isPlaybookFormat
                    ? `Prompt Image-to-Video presisi ${videoDuration} detik dengan 8 timeline shots (${timelineSpec.sliceSummaryLabel}), transisi mulus, narasi VO proporsional, dan audio rule untuk ${(masterVideoJson as any)?.model_target || 'AI video generator'}.`
                    : `Prompt Image-to-Video presisi ${videoDuration} detik dengan timeline per panel (${timelineSpec.sliceSummaryLabel}), transisi mulus, dan audio/VO rule untuk Google Flow (Omni Flash).`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="emerald"
                  size="sm"
                  icon={copiedBlock === 'block2' ? <CheckCircle2 className="w-4 h-4 text-black" /> : <Copy className="w-4 h-4 text-black" />}
                  onClick={() => handleCopyCodeBlock('block2', masterVideoJson)}
                  className="font-bold shadow-lg shadow-emerald-500/20"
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
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-zinc-200 block">
                  Mode Voiceover pada Prompt Image-to-Video (CODE BLOCK 2)
                </span>
                <p className="text-[11px] text-zinc-400">
                  Pilih apakah baris narasi voiceover disertakan ke prompt generator video atau dikosongkan (khusus visual &amp; SFX).
                </p>
              </div>
              <div className="inline-flex rounded-lg bg-[#0c0c10] p-1 border border-white/10 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleVoiceoverInVideo(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    includeVoiceoverInVideo
                      ? 'bg-emerald-500 text-black font-semibold'
                      : 'text-zinc-400 hover:text-white'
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
                      ? 'bg-[#E59A23] text-[#111110] font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Kosongkan Voiceover</span>
                </button>
              </div>
            </div>

            {/* Video Timeline Sequencer Preview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-semibold text-zinc-300">
                  {`Timeline Sequencer (Total ${videoDuration}.0 Detik):`}
                </span>
                <span className="font-mono text-emerald-400">
                  {timelineSpec.sliceSummaryLabel}
                </span>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {(masterVideoJson.timeline || []).map((t: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#161620] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono font-bold shrink-0">
                        {t.time}
                      </span>
                      <div>
                        <div className="font-semibold text-zinc-200 capitalize">{t.frame_ref} • {t.camera_move}</div>
                        <p className="text-[11px] text-zinc-400 line-clamp-1">{t.action}</p>
                      </div>
                    </div>
                    <div className="text-[11px] text-zinc-500 font-mono shrink-0">
                      {t.audio}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Raw JSON Code Display */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-zinc-400">Payload JSON Siap Salin:</span>
              <pre className="p-4 rounded-xl bg-black/90 border border-white/10 font-mono text-xs text-emerald-300/90 overflow-x-auto max-h-72 scrollbar-thin">
                {JSON.stringify(masterVideoJson, null, 2)}
              </pre>
            </div>

            {/* Voiceover Quick Action Banner */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-purple-950/30 via-[#181226] to-purple-950/20 border border-purple-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-bold uppercase tracking-wider">
                    Audio & Dubbing
                  </span>
                  <h4 className="text-sm font-semibold text-white">Naskah Suara Voiceover (TTS)</h4>
                </div>
                <p className="text-xs text-zinc-300">
                  Model video AI hanya membuat visual gerak & efek lingkungan. Dubbing narasi suara manusia dilakukan terpisah dengan sekali klik.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Mic className="w-3.5 h-3.5" />}
                  onClick={() => setVoiceoverModalOpen(true)}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-medium border-0"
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
            <h3 className="text-sm font-semibold text-zinc-200">Alur Storyboard</h3>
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
            <div className="p-6 rounded-2xl bg-[#111115] border border-dashed border-white/10 text-center space-y-3">
              <Film className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-xs text-zinc-400">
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
            <div className="space-y-2 max-h-[650px] overflow-y-auto pr-1">
              {scenes.map((scene, idx) => {
                const isSelected = selectedSceneIndex === idx;
                return (
                  <div
                    key={scene.id}
                    onClick={() => setSelectedSceneIndex(idx)}
                    className={`p-3.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'bg-[#191920] border-[#E59A23]/65 ring-1 ring-[#E59A23]/30'
                        : 'bg-[#131316] border-white/[0.08] hover:border-white/[0.2] hover:bg-[#17171C]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-amber-400">
                        SCENE {scene.sceneNumber}
                      </span>
                      <div className="flex items-center gap-1">
                        {scene.locked ? (
                          <Lock className="w-3 h-3 text-amber-400" />
                        ) : (
                          <Unlock className="w-3 h-3 text-zinc-600" />
                        )}
                      </div>
                    </div>
                    <h4 className="text-xs font-semibold text-zinc-200 mt-1 line-clamp-1">
                      {scene.beatTitle}
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                      {scene.summary}
                    </p>
                    <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-zinc-400">
                      <span>{scene.camera.shot}</span>
                      <span className="truncate max-w-[120px]">{scene.location.timeOfDay}</span>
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
            <BentoTile className="p-4 sm:p-6 space-y-5 sm:space-y-6 bg-[#111115] border-white/10">
              {/* Scene Top Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-white/5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-xs sm:text-sm px-2 sm:px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 font-bold shrink-0">
                    Scene #{currentScene.sceneNumber}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-white truncate">{currentScene.beatTitle}</h3>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={isRegeneratingScene}
                    icon={<RotateCw className="w-3.5 h-3.5 text-amber-400" />}
                    onClick={handleRegenerateCurrentScene}
                    title="Generate variasi baru untuk adegan ini saja (-1 Kredit AI)"
                    className="border-amber-500/30 text-amber-300 hover:bg-amber-500/10 text-xs"
                  >
                    Regenerate Scene (1 Kredit)
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={currentScene.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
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
                <label className="text-xs font-medium text-zinc-300 tracking-wide block">
                  Ringkasan Adegan (Scene Summary)
                </label>
                <textarea
                  className="w-full rounded-xl bg-[#0c0c10] border border-white/10 p-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                  rows={2}
                  value={currentScene.summary}
                  onChange={(e) =>
                    updateScene(currentScene.sceneNumber, { summary: e.target.value })
                  }
                />
              </div>

              {/* Location & Camera Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-black/40 border border-white/5">
                {/* Location */}
                <div className="space-y-3">
                  <span className="text-xs font-semibold text-[#F2B249] uppercase tracking-wider inline-flex items-center gap-1.5">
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
                  <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider inline-flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5" />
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
              <div className="space-y-4 pt-4 border-t border-white/5">
                {/* Friendly Educational Guidance for Laypeople */}
                <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-xs text-sky-200/90 flex items-start gap-3">
                  <Lightbulb className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                  <div className="space-y-1 leading-relaxed">
                    <span className="font-semibold text-sky-300 block">Panduan Cepat Salin Prompt AI:</span>
                    <p className="text-xs text-zinc-300">
                      Teks prompt di bawah ini disusun otomatis dalam <strong>Bahasa Inggris teknis</strong> karena generator AI video & gambar (seperti Midjourney, Kling, Veo, Runway, Sora) menghasilkan visual terbaik dengan bahasa Inggris. Anda cukup klik tombol <strong>Copy</strong> lalu tempel pada aplikasi AI pilihan Anda.
                    </p>
                  </div>
                </div>

                {/* Image Prompt */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#F2B249] flex items-center gap-1.5">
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
                    className="w-full rounded-xl bg-[#0c0c10] border border-white/10 p-3 font-mono text-xs text-zinc-200 leading-relaxed focus:outline-none focus:border-amber-500"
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
                    <label className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                      <Film className="w-3.5 h-3.5" />
                      <span>Prompt Video (Salin ke {activeModel.displayName})</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      {byokEnabled && isPaidTier(subscription.tier) && activeModel.modelId !== 'universal-neutral' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={isDispatchingByok}
                          icon={<Zap className="w-3 h-3 text-amber-400" />}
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
                    className="w-full rounded-xl bg-[#0c0c10] border border-white/10 p-3 font-mono text-xs text-zinc-200 leading-relaxed focus:outline-none focus:border-emerald-500"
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
                    <label className="text-xs font-semibold text-red-400 tracking-wide flex items-center gap-1.5">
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
                    className="w-full rounded-xl bg-[#0c0c10] border border-white/10 px-3.5 py-2 font-mono text-xs text-zinc-400 focus:outline-none focus:border-red-500"
                    value={currentScene.negativePrompt}
                    onChange={(e) =>
                      updateScene(currentScene.sceneNumber, { negativePrompt: e.target.value })
                    }
                  />
                </div>
              </div>
            </BentoTile>
          ) : (
            <BentoTile className="p-12 text-center text-zinc-500 space-y-4">
              <Film className="w-12 h-12 text-zinc-600 mx-auto opacity-60" />
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-zinc-300">Belum Ada Adegan yang Dipilih</h4>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
                  Pilih salah satu nomor adegan dari panel kiri, atau klik tombol di bawah untuk membuat adegan baru langsung di storyboard.
                </p>
              </div>
              <Button
                variant="primary"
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
          {/* Plan Summary Card */}
          {planSummary && planSummary.length > 0 && (
            <BentoTile className="p-4 sm:p-6 border-amber-500/20 bg-[#121218] space-y-3">
              <div className="flex items-center gap-2 pb-3 border-b border-white/10">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">
                  {t('Ringkasan Strategi Produksi Storyboard', 'Production Plan Summary')}
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {planSummary.map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-black/40 border border-white/5 flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="text-zinc-200 leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
            </BentoTile>
          )}

          {/* Infografis Persentase Skor Kualitas & Kesiapan Prompt */}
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
            <BentoTile className="p-4 sm:p-6 border-emerald-500/30 bg-[#121218] space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-white/10">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Self-Validation Report</h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/5">
                  <span className="text-zinc-300">
                    {`Durasi total video tepat ${videoDuration}.0s (${timelineSpec.sliceSummaryLabel}):`}
                  </span>
                  {validationReport.timingTotal10s !== false ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                    </span>
                  ) : (
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> CHECK
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/5">
                  <span className="text-zinc-300">Anchor description identik di seluruh panel & consistency_lock:</span>
                  {validationReport.anchorConsistent !== false ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                    </span>
                  ) : (
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> CHECK
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/5">
                  <span className="text-zinc-300">Ingredient references (REF_ IDs) cocok & konsisten:</span>
                  {validationReport.ingredientRefsMatch !== false ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                    </span>
                  ) : (
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> CHECK
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/5">
                  <span className="text-zinc-300">Style & rasio aspek identik di kedua JSON:</span>
                  {validationReport.styleAspectIdentical !== false ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                    </span>
                  ) : (
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> CHECK
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/5">
                  <span className="text-zinc-300">
                    {isPlaybookFormat
                      ? 'Format visual murni 2×4 grid (bebas banner teks luar):'
                      : 'On-screen text minimal (≤ 3 penempatan, 3–6 kata):'}
                  </span>
                  {validationReport.onScreenTextRuleCompliant !== false ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                    </span>
                  ) : (
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> CHECK
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg bg-black/40 border border-white/5">
                  <span className="text-zinc-300">
                    {isPlaybookFormat
                      ? `Voiceover 8 baris (≤ ${timelineSpec.perPanelWordLimit} kata/panel, proporsional ${videoDuration}s):`
                      : `Voiceover light (~50% durasi ${videoDuration}s, ≤ ${timelineSpec.commercialMaxWords} kata total):`}
                  </span>
                  {validationReport.voiceoverRuleCompliant !== false ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> PASS
                    </span>
                  ) : (
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> CHECK
                    </span>
                  )}
                </div>
              </div>
            </BentoTile>

            {/* How to use in Google Flow / AI Video Guide Card */}
            <BentoTile className="p-4 sm:p-6 border-amber-500/30 bg-[#121218] space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-white/10">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">
                  {isPlaybookFormat
                    ? `Panduan Alur Produksi Video (${targetModelName})`
                    : 'Panduan Alur Google Flow (Omni Flash)'}
                </h3>
              </div>

              <div className="space-y-4 text-xs text-zinc-300 leading-relaxed">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold font-mono text-xs shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <strong className="text-white block">
                      {isPlaybookFormat ? 'Generate Gambar Storyboard Contact Sheet:' : 'Generate Gambar Storyboard:'}
                    </strong>
                    {isPlaybookFormat
                      ? 'Salin CODE BLOCK 1 (atau Prompt Midjourney/Flux teks). Tempelkan ke image generator favorit Anda (Midjourney, Flux, Ideogram, Imagen). Hasilnya adalah grid 2×4 berisi 8 panel visual bersih tanpa banner header atas yang mengganggu video.'
                      : 'Salin CODE BLOCK 1. Tempelkan ke image generator favorit Anda (Midjourney, Flux, Ideogram, Imagen). Pastikan hasil gambar menampilkan 9 panel contact sheet bersih bernomor 1–9.'}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold font-mono text-xs shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <strong className="text-white block">
                      {isPlaybookFormat ? `Import ke AI Video Tool (${targetModelName}):` : 'Import ke Google Flow:'}
                    </strong>
                    {isPlaybookFormat
                      ? `Buka AI Video Generator pilihan Anda (${targetModelName}). Import gambar contact sheet 8-panel hasil langkah 1 sebagai visual keyframe panduan kontinuitas.`
                      : 'Buka Google Flow, aktifkan mode OMNI FLASH. Import foto referensi (jika ada) dan gambar 9-panel storyboard hasil langkah 1.'}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold font-mono text-xs shrink-0 mt-0.5">
                    3
                  </span>
                  <div>
                    <strong className="text-white block">
                      Generate Video {videoDuration} Detik:
                    </strong>
                    {isPlaybookFormat
                      ? `Atur durasi video = ${videoDuration} detik. Salin dan tempelkan CODE BLOCK 2 ke prompt input video generator. Klik Generate untuk merangkai video ${videoDuration} detik naratif!`
                      : `Atur panjang video = ${videoDuration} detik. Salin dan tempelkan CODE BLOCK 2. Klik Generate dan saksikan video ${videoDuration} detik terangkai utuh!`}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-300 flex items-center justify-center font-bold font-mono text-xs shrink-0 mt-0.5">
                    4
                  </span>
                  <div>
                    <strong className="text-white block">
                      Dubbing Suara Naskah (Voiceover TTS):
                    </strong>
                    Model video AI (Kling, Runway, Hailuo, Veo) hanya menghasilkan video visual + efek suara foley. Untuk menambahkan suara narasi, klik tombol ungu <strong>Salin Voiceover TTS</strong> di toolbar atas, lalu tempelkan naskahnya ke ElevenLabs, CapCut TTS, atau TikTok Voice untuk dubbing audio yang sinkron.
                  </div>
                </div>
              </div>
            </BentoTile>
          </div>
        </div>
      )}      {/* Export Modal */}
      <Modal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        title={exportFormat === 'markdown' ? 'Export Production Sheet (Markdown/TXT)' : 'Export Project JSON'}
        subtitle="Data bersih tanpa kredensial atau token rahasia"
        maxWidth="2xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/5">
            <span className="text-xs text-zinc-400 font-mono">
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
                variant="emerald"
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
            className="w-full h-80 rounded-xl bg-[#0c0c10] border border-white/10 p-4 font-mono text-xs text-zinc-300 leading-relaxed focus:outline-none"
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
          {/* Why no voiceover in AI video generator */}
          <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/20 text-xs text-purple-200/90 leading-relaxed">
            <span className="font-semibold text-purple-200 block mb-1">
              Mengapa Generator Video AI (Kling / Runway / Hailuo / Veo) Memerlukan Dubbing Terpisah?
            </span>
            Generator video AI saat ini difokuskan memproses visual gerak dan efek suara ambient (SFX). Untuk suara narasi manusia berbahasa Indonesia yang jelas dan ekspresif, salin naskah di bawah dan masukkan ke <strong>CapCut TTS</strong> (gratis), <strong>TikTok Voice</strong>, atau <strong>ElevenLabs</strong>.
          </div>

          {/* Copy Mode Selector */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 p-1 rounded-lg bg-black/40 border border-white/10">
              <button
                type="button"
                onClick={() => setVoiceoverCopyMode('clean')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  voiceoverCopyMode === 'clean'
                    ? 'bg-purple-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Naskah Bersih (Siap TTS)
              </button>
              <button
                type="button"
                onClick={() => setVoiceoverCopyMode('detailed')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-150 cursor-pointer ${
                  voiceoverCopyMode === 'detailed'
                    ? 'bg-purple-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Per Adegan (Berlabel Panel)
              </button>
            </div>

            <Button
              variant="primary"
              size="sm"
              icon={<Copy className="w-3.5 h-3.5" />}
              onClick={() => handleCopyVoiceover(voiceoverCopyMode)}
              className="bg-purple-600 hover:bg-purple-500 text-white font-bold"
            >
              {voiceoverCopyMode === 'clean' ? 'Salin Naskah Bersih' : 'Salin Format Per Adegan'}
            </Button>
          </div>

          {/* Script Text Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Preview Naskah ({scenes.length} Adegan):</span>
              <span className="text-[11px] text-zinc-500 font-mono">
                {voiceoverCopyMode === 'clean'
                  ? 'Format tanpa tag label (langsung dibaca natural oleh TTS)'
                  : 'Format terstruktur dengan penanda adegan'}
              </span>
            </div>
            <textarea
              readOnly
              rows={7}
              className="w-full rounded-xl bg-[#0c0c10] border border-white/10 p-3.5 font-mono text-xs text-zinc-200 leading-relaxed focus:outline-none scrollbar-thin"
              value={voiceoverCopyMode === 'clean' ? getCleanVoiceoverText() : getDetailedVoiceoverText()}
            />
          </div>

          {/* 3 Step Tutorial CapCut */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5 space-y-2.5">
            <h5 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">
              3 Langkah Cepat Pasang Suara di CapCut (HP / PC):
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-zinc-300">
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="text-amber-400 font-bold block">1. Salin Naskah</span>
                <p className="text-[11px] text-zinc-400">
                  Klik tombol <strong>Salin Naskah Bersih</strong> di atas.
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="text-purple-400 font-bold block">2. Teks ke Suara (TTS)</span>
                <p className="text-[11px] text-zinc-400">
                  Di CapCut, klik <strong>Teks</strong> → <strong>Tambahkan Teks</strong> (Paste) → pilih <strong>Teks ke Suara</strong> (Pilih suara Bahasa Indonesia seperti &apos;Pemuda Ramah&apos; / &apos;Gadis Manis&apos;).
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 space-y-1">
                <span className="text-emerald-400 font-bold block">3. Tempelkan Video AI</span>
                <p className="text-[11px] text-zinc-400">
                  Masukkan video AI Anda, sesuaikan timeline suara dengan perpindahan adegan. Video selesai & siap diunggah!
                </p>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
