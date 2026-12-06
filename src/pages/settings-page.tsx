import React, { useCallback, useEffect, useState } from 'react';
import { useProjectStore } from '@/stores/project-store';
import { useLanguageStore } from '@/stores/language-store';
import { useNavigationGuardStore } from '@/stores/navigation-guard-store';
import { MODEL_CAPABILITIES, getModelCapability } from '@/lib/model-catalog';
import { VISUAL_STYLES } from '@/lib/visual-styles-catalog';
import {
  BentoTile,
  Button,
  Badge,
  Select,
} from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import {
  Cpu,
  ExternalLink,
  CheckCircle2,
  Sliders,
  Sparkles,
  Film,
  Info,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import type { VisualStyle, Platform, DurationRange, DialogLanguage } from '@/types';

const STUDIO_PREFS_KEY = 'fixprom_user_studio_prefs';

export const SettingsPage: React.FC = () => {
  const { showToast } = useToast();
  const { t } = useLanguageStore();
  const { currentProject, setTargetModel, updateCurrentProject } = useProjectStore();

  // Load saved preferences or fallbacks
  const savedPrefs = (() => {
    try {
      const raw = localStorage.getItem(STUDIO_PREFS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const initialPrefs = {
    defaultModelId: (currentProject?.targetModel || savedPrefs?.defaultModelId || 'universal-neutral') as string,
    defaultVisualStyle: (savedPrefs?.defaultVisualStyle || 'cinematic_realistic') as VisualStyle,
    defaultPlatform: (savedPrefs?.defaultPlatform || 'tiktok') as Platform,
    defaultDuration: (savedPrefs?.defaultDuration || '10s') as DurationRange,
    defaultDialogLanguage: (savedPrefs?.defaultDialogLanguage || 'indonesian') as DialogLanguage,
  };

  const [savedSnapshot, setSavedSnapshot] = useState(initialPrefs);
  const [activeModelId, setActiveModelId] = useState<string>(initialPrefs.defaultModelId);
  const [defaultVisualStyle, setDefaultVisualStyle] = useState<VisualStyle>(initialPrefs.defaultVisualStyle);
  const [defaultPlatform, setDefaultPlatform] = useState<Platform>(initialPrefs.defaultPlatform);
  const [defaultDuration, setDefaultDuration] = useState<DurationRange>(initialPrefs.defaultDuration);
  const [defaultDialogLanguage, setDefaultDialogLanguage] = useState<DialogLanguage>(
    initialPrefs.defaultDialogLanguage
  );

  const hasUnsavedChanges =
    activeModelId !== savedSnapshot.defaultModelId ||
    defaultVisualStyle !== savedSnapshot.defaultVisualStyle ||
    defaultPlatform !== savedSnapshot.defaultPlatform ||
    defaultDuration !== savedSnapshot.defaultDuration ||
    defaultDialogLanguage !== savedSnapshot.defaultDialogLanguage;

  const selectedModel = getModelCapability(activeModelId);
  const setUnsavedSettingsGuard = useNavigationGuardStore((s) => s.setUnsavedSettingsGuard);
  const clearUnsavedSettingsGuard = useNavigationGuardStore((s) => s.clearUnsavedSettingsGuard);

  const handleSaveSettings = useCallback(() => {
    const prefs = {
      defaultModelId: activeModelId,
      defaultVisualStyle,
      defaultPlatform,
      defaultDuration,
      defaultDialogLanguage,
    };

    try {
      localStorage.setItem(STUDIO_PREFS_KEY, JSON.stringify(prefs));
      window.dispatchEvent(new CustomEvent('fixprom:studio-prefs-updated', { detail: prefs }));
    } catch (e) {
      console.warn('Could not save studio prefs to localStorage', e);
    }

    setSavedSnapshot(prefs);

    // Apply to active project if present
    setTargetModel(activeModelId);
    if (currentProject) {
      updateCurrentProject({
        targetModel: activeModelId,
      });
    }

    showToast({
      type: 'success',
      title: t('Pengaturan Model AI Disimpan!', 'AI Model Settings Saved!'),
      message: t(
        `Target model bawaan disetel ke "${selectedModel.displayName}". Format prompt akan otomatis diselaraskan.`,
        `Default target model set to "${selectedModel.displayName}". Prompt format will be synchronized.`
      ),
    });
  }, [
    activeModelId,
    defaultVisualStyle,
    defaultPlatform,
    defaultDuration,
    defaultDialogLanguage,
    setTargetModel,
    currentProject,
    updateCurrentProject,
    showToast,
    t,
    selectedModel.displayName,
  ]);

  const handleDiscardChanges = useCallback(() => {
    setActiveModelId(savedSnapshot.defaultModelId);
    setDefaultVisualStyle(savedSnapshot.defaultVisualStyle);
    setDefaultPlatform(savedSnapshot.defaultPlatform);
    setDefaultDuration(savedSnapshot.defaultDuration);
    setDefaultDialogLanguage(savedSnapshot.defaultDialogLanguage);
  }, [savedSnapshot]);

  useEffect(() => {
    setUnsavedSettingsGuard({
      isDirty: hasUnsavedChanges,
      onSave: handleSaveSettings,
      onDiscard: handleDiscardChanges,
    });
    return () => {
      clearUnsavedSettingsGuard();
    };
  }, [
    hasUnsavedChanges,
    handleSaveSettings,
    handleDiscardChanges,
    setUnsavedSettingsGuard,
    clearUnsavedSettingsGuard,
  ]);

  return (
    <div className="space-y-6 animate-fade-in pb-16 max-w-4xl mx-auto">
      {/* Header */}
      <div className="p-5 sm:p-6 rounded-xl bg-white border border-paper-line space-y-1">
        <h2 className="font-display text-xl font-bold tracking-tight text-ink flex items-center gap-2">
          <Cpu className="w-5 h-5 text-cinema-accent" />
          <span>{t('Pengaturan Model AI (AI Video Generator)', 'AI Model Settings')}</span>
        </h2>
        <p className="text-xs sm:text-sm text-ink-secondary">
          {t(
            'Sesuaikan target model AI video pilihan Anda agar seluruh output prompt, sintaks kamera, dan rasio aspek otomatis terformat sesuai dokumentasi teknis vendor.',
            'Customize your target AI video model so all prompt outputs, camera syntax, and aspect ratios match vendor documentation.'
          )}
        </p>
      </div>

      {/* Concise Note */}
      <div className="px-4 py-3 rounded-xl bg-[#fbf7f2] border border-cinema-accent/30 flex items-center gap-2.5 text-xs text-ink-secondary">
        <Info className="w-4 h-4 text-cinema-accent shrink-0" />
        <span>
          {t(
            'Pengaturan di bawah menyesuaikan format prompt naskah & kamera otomatis sesuai platform video AI yang Anda gunakan.',
            'Settings below tailor camera syntax, aspect ratios, and storyboard prompts to your preferred AI video platform.'
          )}
        </span>
      </div>

      {/* Target Model Selector & Capability Inspector */}
      <BentoTile className="p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-paper-line">
          <div className="space-y-1">
            <h3 className="font-display text-sm font-bold text-ink flex items-center gap-2">
              <Film className="w-4 h-4 text-cinema-accent" />
              <span>Target Vendor AI Video Generator Utama</span>
            </h3>
            <p className="text-xs text-ink-secondary">
              Pilih model AI yang rutin Anda gunakan untuk memproduksi video.
            </p>
          </div>
          <Badge variant="amber">{selectedModel.provider}</Badge>
        </div>

        {/* Model Dropdown */}
        <div>
          <Select
            label="Pilih Target Model AI Video"
            value={activeModelId}
            onChange={(e) => setActiveModelId(e.target.value)}
            options={MODEL_CAPABILITIES.map((m) => ({
              value: m.modelId,
              label: m.displayName,
            }))}
          />
        </div>

        {/* Dynamic Model Capability Inspector Card */}
        <div className="p-5 rounded-xl bg-paper border border-paper-line space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-paper-line">
            <div>
              <span className="text-xs font-bold text-ink block">
                {selectedModel.displayName}
              </span>
              <span className="text-xs text-ink-muted font-mono">
                Provider: {selectedModel.provider}
              </span>
            </div>
            {selectedModel.documentationUrl && (
              <a
                href={selectedModel.documentationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-cinema-accent hover:underline font-semibold transition-colors"
              >
                <span>Dokumentasi Vendor</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-white border border-paper-line space-y-1">
              <span className="text-ink-muted text-xs block">Durasi yang Didukung:</span>
              <span className="text-ink font-semibold font-mono">
                {selectedModel.supportedDurations.join(', ')}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-white border border-paper-line space-y-1">
              <span className="text-ink-muted text-xs block">Rasio Aspek & Resolusi:</span>
              <span className="text-ink font-semibold font-mono">
                {selectedModel.resolutions.join(', ')} · {selectedModel.aspectRatios.join(', ')}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-white border border-paper-line space-y-1">
              <span className="text-ink-muted text-xs block">Dukungan Audio / Lip-Sync:</span>
              <span
                className={`font-semibold ${
                  selectedModel.dialogueLipSync === true
                    ? 'text-emerald-800'
                    : selectedModel.dialogueLipSync === false
                    ? 'text-cinema-accent'
                    : 'text-ink'
                }`}
              >
                {selectedModel.dialogueLipSync === true
                  ? 'Native Lip-Sync'
                  : selectedModel.dialogueLipSync === false
                  ? 'External Audio Pipeline'
                  : 'Universal Format'}
              </span>
            </div>
          </div>

          {/* Syntax Note */}
          <div className="p-3 rounded-lg bg-[#fbf7f2] border border-cinema-accent/25 text-xs space-y-1">
            <span className="font-semibold text-cinema-accent flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Format Prompt Otomatis Fixprom untuk Model Ini:</span>
            </span>
            <p className="text-ink-secondary text-xs leading-relaxed">
              {(activeModelId === 'kling-3-0' || activeModelId === 'kling-1-5' || activeModelId === 'kling-2-1') &&
                'Prompt video dioptimalkan untuk Kling 3.0 Omni dengan tag pergerakan kamera [Camera: <movement>], referensi elemen multi-sudut, dan lip-sync multi-speaker.'}
              {(activeModelId === 'google-veo-3-1' || activeModelId === 'google-veo-2' || activeModelId === 'google-veo-3') &&
                'Prompt visual dioptimalkan untuk Google Veo 3.1 (:predictLongRunning) dengan tekstur optik 4K, contact sheet 9-panel bergaris putih bersih, dan sinkronisasi dialog/SFX native.'}
              {(activeModelId === 'runway-gen4-5' || activeModelId === 'runway-gen3-alpha' || activeModelId === 'runway-gen4-turbo') &&
                'Prompt video diformat sesuai Runway Gen-4.5 (X-Runway-Version: 2024-11-06) untuk fluid camera paths, multi-reference consistency, dan transisi sinematik mulus.'}
              {activeModelId === 'seedance-2-5' &&
                'Prompt video dioptimalkan untuk ByteDance Seedance 2.5 (BytePlus ModelArk) dengan kontinuitas multi-scene, multi-reference stack hingga 6 aset, dan audio karakter selaras.'}
              {(activeModelId === 'luma-ray3-2' || activeModelId === 'luma-dream-machine' || activeModelId === 'luma-ray2-flash') &&
                'Prompt video diformat untuk Luma Ray 3.2 (Dream Machine API) dengan kontrol gerak kamera presisi, keyframe anchoring, dan pencahayaan volumetrik koheren.'}
              {(activeModelId === 'minimax-hailuo-2-3' || activeModelId === 'minimax-hailuo' || activeModelId === 'minimax-video-01-live') &&
                'Prompt visual difokuskan untuk MiniMax Hailuo 2.3 (api.minimax.io) dengan detail ekspresi mikro wajah manusia, konsistensi subjek, dan pergerakan natural.'}
              {(activeModelId === 'openai-sora-2' || activeModelId === 'openai-sora' || activeModelId === 'openai-sora-turbo') &&
                'Prompt video disesuaikan dengan OpenAI Sora 2 (/v1/videos: 4s/8s/12s) mencakup fisika spasial 3D dunia nyata, input_reference frame pertama, dan layer suara Foley.'}
              {(activeModelId === 'pika-2-2' || activeModelId === 'pika-2-0') &&
                'Prompt video dioptimalkan untuk Pika 2.2 dengan timing dinamis, kontrol kamera terfokus, Pikaffects, dan sinkronisasi suara.'}
              {(activeModelId === 'pixverse-v4' || activeModelId === 'pixverse-v3') &&
                'Prompt visual disesuaikan untuk PixVerse V4.5 Pro (OpenAPI v2) dengan character-lock multi-scene, resolusi hingga 4K, dan referensi gaya.'}
              {(activeModelId === 'hunyuan-turbo' || activeModelId === 'tencent-hunyuan') &&
                'Prompt video disusun secara deskriptif mendalam untuk Tencent Hunyuan Video Turbo dengan narasi visual kaya detail temporal.'}
              {(activeModelId === 'wan-2-2' || activeModelId === 'wan-2-1') &&
                'Prompt video dioptimalkan untuk Alibaba Wan 2.2 (DashScope Async Studio) dengan sinematografi master dan sinkronisasi text-to-audio native.'}
              {activeModelId === 'universal-neutral' &&
                'Prompt disusun dengan bahasa sinematografi universal berstandar studio (Shot, Angle, Movement, Lighting, Color Palette) yang dapat digunakan pada generator AI video manapun.'}
            </p>
          </div>
        </div>

        {/* Studio Default Preferences (Auto-Fill for Idea Studio) */}
        <div className="space-y-4 pt-4 border-t border-paper-line">
          <div className="space-y-1">
            <h4 className="font-display text-sm font-bold text-ink flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cinema-accent" />
              <span>Preferensi Default Studio (Auto-Fill)</span>
            </h4>
            <p className="text-xs text-ink-secondary">
              Nilai-nilai ini akan otomatis terpilih di formulir pembuatan naskah untuk mempercepat pekerjaan Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Default Gaya Visual"
              value={defaultVisualStyle}
              onChange={(e) => setDefaultVisualStyle(e.target.value as VisualStyle)}
              options={VISUAL_STYLES.map((v) => ({
                value: v.id,
                label: v.name,
              }))}
            />

            <Select
              label="Default Target Platform & Aspek Rasio"
              value={defaultPlatform}
              onChange={(e) => setDefaultPlatform(e.target.value as Platform)}
              options={[
                { value: 'tiktok', label: 'TikTok (9:16 Vertical)' },
                { value: 'instagram_reels', label: 'Instagram Reels (9:16)' },
                { value: 'youtube_shorts', label: 'YouTube Shorts (9:16)' },
                { value: 'multi_platform', label: 'YouTube / Widescreen (16:9 Landscape)' },
                { value: 'facebook_reels', label: 'Facebook / Feed Square (1:1)' },
              ]}
            />

            <Select
              label="Default Durasi Video (Detik)"
              value={defaultDuration}
              onChange={(e) => setDefaultDuration(e.target.value as DurationRange)}
              options={[
                { value: '10s', label: '10 Detik (Google Flow & Storyboard Master)' },
                { value: '5s', label: '5 Detik (Ultra Micro Hook)' },
                { value: '15s', label: '15 Detik (TikTok & Reels Standar Viral)' },
                { value: '30s', label: '30 Detik (Story Hook & Eskalasi)' },
                { value: '60s', label: '60 Detik (Alur Cerita Mendalam)' },
                { value: '90s', label: '90 Detik (Mini Movie / Drama)' },
                { value: '1-3min', label: '1–3 Menit (Story Series Panjang)' },
              ]}
            />

            <Select
              label="Default Bahasa Dialog & Narasi"
              value={defaultDialogLanguage}
              onChange={(e) => setDefaultDialogLanguage(e.target.value as DialogLanguage)}
              options={[
                { value: 'indonesian', label: 'Bahasa Indonesia (Natural Santai)' },
                { value: 'english', label: 'English' },
                { value: 'javanese', label: 'Bahasa Jawa' },
                { value: 'sundanese', label: 'Bahasa Sunda' },
                { value: 'mixed', label: 'Campuran / Code-switching' },
                { value: 'none', label: 'Tanpa Dialog (Ambient SFX / Musik)' },
              ]}
            />
          </div>
        </div>

        {/* Action Button & Unsaved Changes Status */}
        <div className="pt-4 border-t border-paper-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs">
            {hasUnsavedChanges ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#fbf7f2] border border-cinema-accent/35 text-cinema-accent font-semibold">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {t('Perubahan belum disimpan', 'Unsaved changes')}
              </span>
            ) : (
              <span className="text-ink-muted">
                {t(
                  'Seluruh preferensi tersimpan & sinkron dengan Content Idea Studio.',
                  'All preferences are saved and synced with Content Idea Studio.'
                )}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            {hasUnsavedChanges && (
              <Button
                variant="secondary"
                size="md"
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={handleDiscardChanges}
              >
                {t('Kembalikan Semula', 'Reset')}
              </Button>
            )}
            <Button
              variant="ink"
              size="md"
              disabled={!hasUnsavedChanges}
              icon={<CheckCircle2 className="w-4 h-4 text-paper" />}
              onClick={handleSaveSettings}
            >
              {hasUnsavedChanges
                ? t('Simpan Konfigurasi Model AI', 'Save AI Model Settings')
                : t('Konfigurasi Tersimpan', 'Settings Saved')}
            </Button>
          </div>
        </div>
      </BentoTile>
    </div>
  );
};
