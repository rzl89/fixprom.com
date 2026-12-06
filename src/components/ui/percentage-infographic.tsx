import React, { useEffect, useState } from 'react';
import { Sparkles, TrendingUp, CheckCircle2 } from 'lucide-react';
import type { ContentIdea, StoryboardValidationReport } from '@/types';

export type GenerationMode = 'ideas' | 'enhance' | 'storyboard' | 'storyboard_image' | 'regenerate';

export interface PercentageMetric {
  label: string;
  value: number; // 0-100
  color?: 'amber' | 'emerald' | 'violet' | 'cyan';
}

interface GenerationProgressInfographicProps {
  isActive: boolean;
  mode: GenerationMode;
  title?: string;
  subtitle?: string;
  itemCount?: number;
}

interface ScoreInfographicCardProps {
  title?: string;
  overallPercent: number;
  metrics: PercentageMetric[];
  compact?: boolean;
}

const MODE_STAGES: Record<GenerationMode, Array<{ threshold: number; label: string }>> = {
  ideas: [
    { threshold: 20, label: 'Analisis Parameter & Kategori' },
    { threshold: 45, label: 'Riset Hook & Angle Viral' },
    { threshold: 75, label: 'Penyusunan Konsep & Story Beats' },
    { threshold: 95, label: 'Kalkulasi Skor & Finalisasi' },
  ],
  enhance: [
    { threshold: 25, label: 'Audit Ide Mentah' },
    { threshold: 55, label: 'Amplifikasi Hook & Twist' },
    { threshold: 85, label: 'Optimasi Potensi Viral' },
    { threshold: 96, label: 'Finalisasi Teks Ide' },
  ],
  storyboard: [
    { threshold: 22, label: 'Mengunci Referensi Model & Character Bible' },
    { threshold: 52, label: 'Menyusun Blueprint 8/9 Panel Cepat' },
    { threshold: 82, label: 'Kompilasi Deterministik CODE BLOCK 1 & 2' },
    { threshold: 96, label: 'Menyiapkan Render Gambar Storyboard' },
  ],
  storyboard_image: [
    { threshold: 25, label: 'Mengunci Identitas Model (IMAGE_A) & Gaya Visual' },
    { threshold: 58, label: 'Merangkai Tata Letak Contact Sheet Grid' },
    { threshold: 86, label: 'Merender Gambar Storyboard dgn gpt-6.1-terra' },
    { threshold: 96, label: 'Finalisasi Resolusi Tinggi' },
  ],
  regenerate: [
    { threshold: 25, label: 'Evaluasi Konteks Sebelumnya' },
    { threshold: 60, label: 'Merender Variasi Baru' },
    { threshold: 95, label: 'Sinkronisasi Prompt & Timeline' },
  ],
};

export const GenerationProgressInfographic: React.FC<GenerationProgressInfographicProps> = ({
  isActive,
  mode,
  title,
  subtitle,
  itemCount,
}) => {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (!isActive) {
      setPercent(0);
      return;
    }

    setPercent(8);
    const timer = setInterval(() => {
      setPercent((prev) => {
        if (prev >= 95) return 95;
        const step = prev < 40 ? 7 : prev < 75 ? 4 : 2;
        return Math.min(95, prev + step);
      });
    }, 380);

    return () => clearInterval(timer);
  }, [isActive, mode]);

  if (!isActive) return null;

  const stages = MODE_STAGES[mode];
  const currentStage =
    stages.find((s) => percent <= s.threshold) || stages[stages.length - 1];

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  const defaultTitles: Record<GenerationMode, string> = {
    ideas: `Fixprom AI Sedang Merancang ${itemCount || 1} Ide Konten`,
    enhance: 'Fixprom AI Sedang Menganalisis & Mengoptimalkan Ide',
    storyboard: 'Fixprom AI Sedang Menyusun Blueprint Storyboard Cepat (gpt-6.1-terra)',
    storyboard_image: 'Fixprom AI Sedang Merender Gambar Storyboard Final (gpt-6.1-terra)',
    regenerate: 'Fixprom AI Sedang Memperbarui Prompt',
  };

  return (
    <div className="p-6 rounded-xl border border-paper-line bg-white space-y-5">
      <div className="flex flex-col sm:flex-row items-center gap-5">
        {/* Circular Percentage Ring */}
        <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke="#ece8de"
              strokeWidth="6"
            />
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke="#b85d14"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-300 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-base font-bold text-cinema-accent tabular-nums">
              {percent}%
            </span>
          </div>
        </div>

        {/* Title, Active Stage & Horizontal Bar */}
        <div className="flex-1 w-full space-y-2.5 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h4 className="font-display text-sm font-bold text-ink flex items-center justify-center sm:justify-start gap-2">
              <Sparkles className="w-4 h-4 text-cinema-accent animate-pulse shrink-0" />
              <span>{title || defaultTitles[mode]}</span>
            </h4>
            <span className="font-mono text-xs font-semibold text-cinema-accent bg-cinema-accent/10 border border-cinema-accent/25 px-2.5 py-0.5 rounded-md self-center sm:self-auto">
              {currentStage.label}
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-paper-subtle border border-paper-line overflow-hidden">
            <div
              className="h-full rounded-full bg-cinema-accent transition-[width] duration-300 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>

          {subtitle && (
            <p className="text-xs text-ink-secondary">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Stage Milestones */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-paper-line">
        {stages.map((stage, i) => {
          const isDone = percent > stage.threshold;
          const isCurrent = !isDone && stage.label === currentStage.label;
          return (
            <div
              key={stage.label}
              className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition-colors ${
                isDone
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : isCurrent
                  ? 'bg-cinema-accent/10 border-cinema-accent/30 text-cinema-accent font-semibold'
                  : 'bg-paper border-paper-line text-ink-muted'
              }`}
            >
              <CheckCircle2
                className={`w-3.5 h-3.5 shrink-0 ${
                  isDone
                    ? 'text-emerald-700'
                    : isCurrent
                    ? 'text-cinema-accent animate-pulse'
                    : 'text-ink-muted'
                }`}
              />
              <span className="truncate tabular-nums">
                {Math.round(((i + 1) / stages.length) * 100)}% · {stage.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const BAR_COLORS: Record<NonNullable<PercentageMetric['color']>, string> = {
  amber: 'bg-cinema-accent',
  emerald: 'bg-emerald-700',
  violet: 'bg-ink',
  cyan: 'bg-ink-secondary',
};

const TEXT_COLORS: Record<NonNullable<PercentageMetric['color']>, string> = {
  amber: 'text-cinema-accent',
  emerald: 'text-emerald-800',
  violet: 'text-ink',
  cyan: 'text-ink-secondary',
};

export const ScoreInfographicCard: React.FC<ScoreInfographicCardProps> = ({
  title = 'Infografis Skor & Probabilitas',
  overallPercent,
  metrics,
  compact = false,
}) => {
  const clampedOverall = Math.max(0, Math.min(100, Math.round(overallPercent)));
  const radius = compact ? 22 : 28;
  const size = compact ? 56 : 70;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedOverall / 100) * circumference;

  const ringStroke =
    clampedOverall >= 85
      ? '#047857'
      : clampedOverall >= 70
      ? '#b85d14'
      : '#141413';

  return (
    <div
      className={`rounded-xl bg-paper border border-paper-line ${
        compact ? 'p-3' : 'p-4'
      } space-y-3`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ink flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-cinema-accent" />
          {title}
        </span>
        <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold tabular-nums">
          Overall {clampedOverall}%
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        {/* Radial Overall Gauge */}
        <div
          className="relative shrink-0 flex items-center justify-center"
          style={{ width: size, height: size }}
        >
          <svg
            width={size}
            height={size}
            className="-rotate-90"
            viewBox={`0 0 ${size} ${size}`}
          >
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="#ddd6c9"
              strokeWidth={compact ? 5 : 6}
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={ringStroke}
              strokeWidth={compact ? 5 : 6}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`font-mono font-bold text-ink tabular-nums ${
                compact ? 'text-xs' : 'text-sm'
              }`}
            >
              {clampedOverall}%
            </span>
          </div>
        </div>

        {/* Horizontal Metric Bars */}
        <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
          {metrics.map((metric) => {
            const val = Math.max(0, Math.min(100, Math.round(metric.value)));
            const color = metric.color || 'amber';
            return (
              <div key={metric.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-secondary truncate">{metric.label}</span>
                  <span className={`font-mono font-bold tabular-nums ${TEXT_COLORS[color]}`}>
                    {val}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-paper-subtle border border-paper-line/60 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${BAR_COLORS[color]} transition-[width] duration-500 ease-out`}
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export function computeIdeaScoreMetrics(idea: ContentIdea): {
  overallPercent: number;
  metrics: PercentageMetric[];
} {
  if (idea.viralMetrics) {
    const { viralScore, hookScore, retentionScore, visualFitScore } = idea.viralMetrics;
    const overall = Math.round(
      (viralScore + hookScore + retentionScore + visualFitScore) / 4
    );
    return {
      overallPercent: overall,
      metrics: [
        { label: 'Potensi Viral', value: viralScore, color: 'emerald' },
        { label: 'Kekuatan Hook', value: hookScore, color: 'amber' },
        { label: 'Retensi Penonton', value: retentionScore, color: 'violet' },
        { label: 'Kesesuaian Visual', value: visualFitScore, color: 'cyan' },
      ],
    };
  }

  const hashSeed = (idea.title.length * 7 + idea.hook.length * 3) % 9;
  const hookScore = Math.min(
    96,
    78 + (idea.hook.trim().length > 25 ? 10 : 5) + (hashSeed % 7)
  );
  const retentionScore = Math.min(
    95,
    76 + Math.min(12, idea.storyBeats.length * 2) + ((hashSeed + 2) % 6)
  );
  const visualFitScore = Math.min(
    97,
    80 + (idea.suggestedLocation ? 8 : 3) + ((hashSeed + 4) % 7)
  );
  const viralScore = Math.min(
    96,
    Math.round(
      (hookScore * 0.35 + retentionScore * 0.35 + visualFitScore * 0.3) +
        (idea.trendEvidence ? 3 : 0)
    )
  );
  const overallPercent = Math.round(
    (viralScore + hookScore + retentionScore + visualFitScore) / 4
  );

  return {
    overallPercent,
    metrics: [
      { label: 'Potensi Viral', value: viralScore, color: 'emerald' },
      { label: 'Kekuatan Hook', value: hookScore, color: 'amber' },
      { label: 'Retensi Penonton', value: retentionScore, color: 'violet' },
      { label: 'Kesesuaian Visual', value: visualFitScore, color: 'cyan' },
    ],
  };
}

export function computePromptScoreMetrics(
  report: StoryboardValidationReport,
  scenesCount: number,
  hasImagePrompt: boolean,
  hasVideoPrompt: boolean
): {
  overallPercent: number;
  metrics: PercentageMetric[];
} {
  const checks = [
    report.timingTotal10s !== false,
    report.anchorConsistent !== false,
    report.ingredientRefsMatch !== false,
    report.styleAspectIdentical !== false,
    report.onScreenTextRuleCompliant !== false,
    report.voiceoverRuleCompliant !== false,
  ];
  const passedCount = checks.filter(Boolean).length;
  const compliancePct = Math.round((passedCount / checks.length) * 100);

  const consistencyPct =
    report.anchorConsistent !== false && report.ingredientRefsMatch !== false
      ? 96
      : 78;
  const visualClarityPct =
    (hasImagePrompt ? 48 : 30) +
    (report.styleAspectIdentical !== false ? 46 : 30);
  const promptReadinessPct =
    (hasVideoPrompt ? 50 : 30) + (scenesCount >= 8 ? 45 : Math.min(40, scenesCount * 5));

  const overallPercent = Math.round(
    (compliancePct + consistencyPct + visualClarityPct + promptReadinessPct) / 4
  );

  return {
    overallPercent,
    metrics: [
      { label: 'Kepatuhan Aturan Prompt', value: compliancePct, color: 'emerald' },
      { label: 'Konsistensi Karakter & Aset', value: consistencyPct, color: 'amber' },
      { label: 'Kejelasan Visual & Style', value: visualClarityPct, color: 'cyan' },
      { label: 'Kesiapan Produksi Video', value: promptReadinessPct, color: 'violet' },
    ],
  };
}
