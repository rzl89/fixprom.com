import React, { useEffect, useRef, useState } from 'react';
import {
  Braces,
  Check,
  Clapperboard,
  Clock,
  FileText,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useLanguageStore } from '@/stores/language-store';

export type StudioProcessingKind = 'ideas' | 'enhance' | 'time_travel' | 'storyboard';
export type StudioStoryboardStage = 'writing' | 'rendering' | 'finalizing';

interface StudioProcessingOverlayProps {
  kind: StudioProcessingKind;
  completed: boolean;
  storyboardStage?: StudioStoryboardStage;
  renderExpected?: boolean;
  ideaCount?: number;
}

interface ProcessingStep {
  id: string;
  label: string;
  detail: string;
  Icon: React.ComponentType<{ className?: string }>;
}

function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Motion infographic for real Studio processing.
 * Progress is driven by actual stage transitions (not a fake percentage or fixed timer).
 * The elapsed counter measures real wall-clock time since the operation started.
 */
export const StudioProcessingOverlay: React.FC<StudioProcessingOverlayProps> = ({
  kind,
  completed,
  storyboardStage = 'writing',
  renderExpected = false,
  ideaCount = 2,
}) => {
  const { t } = useLanguageStore();
  const startedAtRef = useRef<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (completed) return;
    if (startedAtRef.current === null) startedAtRef.current = Date.now();
    const timer = window.setInterval(() => {
      const startedAt = startedAtRef.current;
      if (startedAt !== null) setElapsedMs(Date.now() - startedAt);
    }, 250);
    return () => window.clearInterval(timer);
  }, [completed]);

  const brief: ProcessingStep = {
    id: 'brief',
    label: t('Brief', 'Brief'),
    detail: t(
      'Input dan pengaturan proyek sudah diterima.',
      'Your input and project settings are received.'
    ),
    Icon: FileText,
  };
  const done: ProcessingStep = {
    id: 'done',
    label: t('Selesai', 'Done'),
    detail:
      kind === 'ideas'
        ? t('Ide siap dipilih.', 'Your ideas are ready to pick.')
        : kind === 'enhance'
        ? t('Ide yang dipertajam siap dipakai.', 'Your refined idea is ready.')
        : kind === 'time_travel'
        ? t('Daftar lokasi siap dipilih.', 'The locations are ready to pick.')
        : t('Hasil siap. Panel terbuka otomatis.', 'Your result is ready. The panel opens automatically.'),
    Icon: Check,
  };

  let steps: ProcessingStep[];
  if (kind === 'ideas') {
    steps = [
      brief,
      {
        id: 'ideas',
        label: t(`AI menulis ${ideaCount} ide`, `AI is writing ${ideaCount} ideas`),
        detail: t(
          `Menyusun ${ideaCount} ide sesuai kategori dan brief Anda.`,
          `Writing ${ideaCount} ideas for your category and brief.`
        ),
        Icon: Sparkles,
      },
      done,
    ];
  } else if (kind === 'enhance') {
    steps = [
      brief,
      {
        id: 'enhance',
        label: t('Mempertajam ide', 'Refining idea'),
        detail: t(
          'Merapikan hook, pesan utama, dan alur konten.',
          'Refining the hook, core message, and content flow.'
        ),
        Icon: Wand2,
      },
      done,
    ];
  } else if (kind === 'time_travel') {
    steps = [
      brief,
      {
        id: 'locations',
        label: t('Meriset lokasi', 'Researching locations'),
        detail: t(
          'Menyusun destinasi sejarah, cerita rakyat, dan masa depan.',
          'Crafting historical, folklore, and future destinations.'
        ),
        Icon: MapPin,
      },
      done,
    ];
  } else {
    steps = [
      brief,
      {
        id: 'story',
        label: t('Konsep & Adegan', 'Concept & Scenes'),
        detail: t(
          'Menyusun alur visual, adegan, dan naskah sesuai kategori Anda.',
          'Drafting the visual flow, scenes, and script for your category.'
        ),
        Icon: Clapperboard,
      },
      {
        id: 'json',
        label: t('Prompt JSON', 'JSON Prompts'),
        detail: t(
          'Menyusun prompt gambar, video, dan audio untuk setiap adegan.',
          'Building image, video, and audio prompts for each scene.'
        ),
        Icon: Braces,
      },
      ...(renderExpected
        ? [
            {
              id: 'render',
              label: t('Render Gambar', 'Render Image'),
              detail: t(
                'Membuat visual pratinjau storyboard.',
                'Generating the storyboard preview image.'
              ),
              Icon: ImageIcon,
            },
          ]
        : []),
      done,
    ];
  }

  let activeIndex = 1;
  if (completed) {
    activeIndex = steps.length;
  } else if (kind === 'storyboard') {
    if (storyboardStage === 'rendering' && renderExpected) {
      activeIndex = steps.findIndex((step) => step.id === 'render');
    } else if (storyboardStage === 'finalizing') {
      activeIndex = steps.length - 1;
    } else {
      activeIndex = 1;
    }
  }

  const selectedStep =
    steps.find((step) => step.id === selectedId) ||
    steps[Math.min(activeIndex, steps.length - 1)] ||
    steps[steps.length - 1];

  const headline = completed
    ? t('Selesai!', 'Done!')
    : kind === 'ideas'
    ? t(`Menulis ${ideaCount} ide...`, `Writing ${ideaCount} ideas...`)
    : kind === 'enhance'
    ? t('Mempertajam ide...', 'Refining your idea...')
    : kind === 'time_travel'
    ? t('Meriset lokasi...', 'Researching locations...')
    : storyboardStage === 'rendering'
    ? t('Merender gambar...', 'Rendering image...')
    : storyboardStage === 'finalizing'
    ? t('Menyimpan hasil...', 'Saving result...')
    : t('Menyusun konsep & adegan...', 'Building concept & scenes...');

  const activeStep = completed
    ? null
    : steps[Math.min(activeIndex, steps.length - 1)] || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-live="polite"
      aria-label={headline}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white border border-paper-line shadow-xl p-5 sm:p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-cinema-accent/10 border border-cinema-accent/25 flex items-center justify-center shrink-0">
              {completed ? (
                <Check className="w-5 h-5 text-emerald-700" />
              ) : (
                <Loader2 className="w-5 h-5 text-cinema-accent motion-safe:animate-spin" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-ink leading-snug">
                {headline}
              </h3>
              <p className="text-xs text-ink-secondary leading-snug">
                {completed
                  ? t('Membuka panel hasil...', 'Opening the result panel...')
                  : t('Progres mengikuti tahap yang sedang berjalan.', 'Progress follows the stage that is actually running.')}
              </p>
            </div>
          </div>
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-paper border border-paper-line text-[11px] font-mono font-semibold text-ink tabular-nums shrink-0"
            aria-label={t('Waktu berjalan', 'Elapsed time')}
          >
            <Clock className="w-3.5 h-3.5 text-ink-muted" />
            {formatElapsed(elapsedMs)}
          </span>
        </div>

        <ol className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-0">
          {steps.map((step, idx) => {
            const isActive = !completed && idx === activeIndex;
            const isDone = completed || idx < activeIndex;
            const Icon = step.Icon;
            const connectorLit = isDone && idx < steps.length - 1;
            const isSelected = selectedStep?.id === step.id;
            return (
              <li
                key={step.id}
                className="relative flex sm:flex-1 flex-row sm:flex-col items-start sm:items-center gap-3 sm:gap-1.5 min-w-0"
              >
                {idx < steps.length - 1 && (
                  <>
                    <span
                      aria-hidden="true"
                      className="sm:hidden absolute left-[17px] top-9 h-[calc(100%+12px)] w-0.5 bg-paper-line"
                    >
                      <span
                        className={`block w-full h-full origin-top transition-transform duration-300 ${
                          connectorLit ? 'scale-y-100 bg-emerald-500' : 'scale-y-0'
                        }`}
                      />
                    </span>
                    <span
                      aria-hidden="true"
                      className="hidden sm:block absolute top-[18px] left-1/2 w-full h-0.5 bg-paper-line"
                    >
                      <span
                        className={`block h-full w-full origin-left transition-transform duration-300 ${
                          connectorLit ? 'scale-x-100 bg-emerald-500' : 'scale-x-0'
                        }`}
                      />
                    </span>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedId((current) => (current === step.id ? null : step.id))}
                  aria-pressed={isSelected}
                  title={t('Klik untuk melihat detail tahap', 'Click to view stage detail')}
                  className="relative z-10 flex flex-row sm:flex-col items-center sm:text-center gap-3 sm:gap-1.5 flex-1 min-w-0 rounded-lg p-1 -m-1 hover:bg-paper/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/60"
                >
                  <span
                    className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-200 ${
                      isDone
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                        : isActive
                        ? 'bg-cinema-accent/10 border-cinema-accent text-cinema-accent'
                        : 'bg-paper border-paper-line text-ink-muted'
                    }`}
                  >
                    {isDone ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </span>
                  <span
                    className={`text-[11px] font-semibold leading-tight ${
                      isDone ? 'text-emerald-800' : isActive ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {step.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div
          className="rounded-xl bg-paper px-3.5 py-2.5 flex items-start gap-2.5"
          aria-live="polite"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="text-xs font-semibold text-ink flex items-center gap-2 flex-wrap">
              <span>{selectedStep.label}</span>
              {completed || steps.indexOf(selectedStep) < activeIndex ? (
                <span className="text-[11px] font-medium text-emerald-700">
                  {t('selesai', 'done')}
                </span>
              ) : activeStep?.id === selectedStep.id ? (
                <span className="text-[11px] font-medium text-cinema-accent">
                  {t('sedang berjalan', 'in progress')}
                </span>
              ) : (
                <span className="text-[11px] font-normal text-ink-muted">
                  {t('menunggu', 'up next')}
                </span>
              )}
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">{selectedStep.detail}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
