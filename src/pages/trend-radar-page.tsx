import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTrendStore } from '@/stores/trend-store';
import { useProjectStore } from '@/stores/project-store';
import { useLanguageStore } from '@/stores/language-store';
import { getCategoryById } from '@/context-engine';
import { computeWeekLabels } from '@/lib/flowstoryboard/trend-radar-curator.mjs';
import {
  BentoTile,
  Button,
  Badge,
  Input,
  Select,
} from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import {
  TrendingUp,
  Search,
  ExternalLink,
  Sparkles,
  Globe2,
  Calendar,
  FileText,
  RefreshCw,
} from 'lucide-react';
import type { Platform, TrendObservation } from '@/types';

function formatDynamicTrendFreshness(item: TrendObservation, language: 'id' | 'en'): string {
  if (item.status === 'evergreen') {
    return language === 'en' ? 'Evergreen Format' : 'Format Abadi';
  }
  const parsedMs = Date.parse(item.observedAt);
  if (Number.isNaN(parsedMs)) {
    return language === 'en' ? 'Updated This Week' : 'Minggu Ini';
  }
  const diffDays = Math.max(0, Math.floor((Date.now() - parsedMs) / 86_400_000));
  if (diffDays === 0) {
    return language === 'en' ? 'Observed Today' : 'Hari Ini';
  }
  if (diffDays <= 2) {
    return language === 'en' ? `${diffDays}d ago` : `${diffDays} hari lalu`;
  }
  if (diffDays <= 7) {
    return language === 'en' ? 'This Week' : 'Minggu Ini';
  }
  return language === 'en' ? 'Active Weekly Pick' : 'Kurasi Aktif';
}

export const TrendRadarPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language, t } = useLanguageStore();
  const {
    config,
    selectedPlatform,
    selectedStatus,
    searchQuery,
    setPlatform,
    setStatus,
    setSearchQuery,
    getFilteredTrends,
    triggerBackgroundAutoRefreshIfDue,
  } = useTrendStore();

  const { createProject } = useProjectStore();
  const trends = getFilteredTrends();

  useEffect(() => {
    void triggerBackgroundAutoRefreshIfDue();
  }, [triggerBackgroundAutoRefreshIfDue]);

  const activePeriodLabel = useMemo(() => {
    const liveLabels = computeWeekLabels(new Date());
    if (config.lastRefreshSource === 'admin_manual') {
      return language === 'en'
        ? config.weekLabelEn || liveLabels.weekLabelEn
        : config.weekLabelId || liveLabels.weekLabelId;
    }
    return language === 'en' ? liveLabels.weekLabelEn : liveLabels.weekLabelId;
  }, [config.lastRefreshSource, config.weekLabelEn, config.weekLabelId, language]);

  const handleCreateFromTrend = (trend: TrendObservation) => {
    const targetCat = trend.categoryRelevance[0] || 'pov-experience';
    const trendTitle = language === 'en' ? (trend.titleEn || trend.title) : trend.title;
    createProject(`Trend: ${trendTitle}`, targetCat, 'indonesia_natural');

    showToast({
      type: 'success',
      title: t('Proyek Baru Dibuat dari Tren', 'New Project Created from Trend'),
      message: t(
        `Mengarahkan ke Idea Studio untuk mengeksplorasi format "${trendTitle}"`,
        `Redirecting to Idea Studio to explore format "${trendTitle}"`
      ),
    });

    navigate('/studio', {
      state: {
        categoryId: targetCat,
        topic: trendTitle,
      },
    });
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 rounded-xl bg-white border border-paper-line">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-ink">
                {t('Trend Radar Studio', 'Trend Radar Studio')}
              </h1>
              <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
                {t(
                  'Inspirasi format konten terkurasi dari TikTok, Instagram Reels, dan YouTube Shorts siap dikembangkan menjadi ide cerita.',
                  'Curated short-form content formats from TikTok, Instagram Reels, and YouTube Shorts ready to turn into storyboards.'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <RefreshCw className="w-3.5 h-3.5 text-emerald-700" />
              <span>
                {config.autoRefreshEnabled
                  ? t(
                      `Update Mingguan Aktif · ${activePeriodLabel}`,
                      `Weekly Auto-Update · ${activePeriodLabel}`
                    )
                  : t(
                      `Kurasi Studio · ${activePeriodLabel}`,
                      `Studio Curated · ${activePeriodLabel}`
                    )}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl bg-white border border-paper-line">
        <div className="flex items-center gap-3 flex-wrap flex-1">
          <div className="w-full md:w-64">
            <Input
              placeholder={t('Cari tren, format, atau kategori...', 'Search trends, formats, or categories...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={<Search className="w-3.5 h-3.5" />}
            />
          </div>

          <div className="w-40">
            <Select
              value={selectedPlatform}
              onChange={(e) => setPlatform(e.target.value as Platform | 'all')}
              options={[
                { value: 'all', label: t('Semua Platform', 'All Platforms') },
                { value: 'tiktok', label: 'TikTok' },
                { value: 'youtube_shorts', label: 'YouTube Shorts' },
                { value: 'instagram_reels', label: 'Instagram Reels' },
                { value: 'multi_platform', label: t('Multi-Platform', 'Multi-Platform') },
              ]}
            />
          </div>

          <div className="w-44">
            <Select
              value={selectedStatus}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { value: 'all', label: t('Semua Status', 'All Statuses') },
                { value: 'verified_trend', label: t('Tren Terverifikasi', 'Verified Trend') },
                { value: 'trend_inspired', label: t('Terinspirasi Tren', 'Trend-Inspired') },
                { value: 'evergreen', label: t('Format Evergreen', 'Evergreen Format') },
              ]}
            />
          </div>
        </div>

        <span className="text-xs text-ink-muted font-mono tabular-nums">
          {trends.length} {t('observasi ditemukan', 'observations found')}
        </span>
      </div>

      {/* Trend Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {trends.map((item) => {
          const displayTitle = language === 'en' ? (item.titleEn || item.title) : item.title;
          const displayDesc = language === 'en' ? (item.descriptionEn || item.description) : item.description;
          const displayEvidence = language === 'en' ? (item.evidenceEn || item.evidence) : item.evidence;
          const displayFormat = language === 'en' ? (item.formatEn || item.format) : item.format;
          const displayRegion = language === 'en' ? (item.regionEn || item.region) : item.region;
          const freshnessLabel = formatDynamicTrendFreshness(item, language);

          return (
            <BentoTile
              key={item.id}
              className="p-5 hover:border-ink/35 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant={
                        item.status === 'verified_trend'
                          ? 'emerald'
                          : item.status === 'trend_inspired'
                          ? 'amber'
                          : 'blue'
                      }
                    >
                      {item.status === 'verified_trend'
                        ? t('TREN TERVERIFIKASI', 'VERIFIED TREND')
                        : item.status === 'trend_inspired'
                        ? t('TERINSPIRASI TREN', 'TREND INSPIRED')
                        : t('EVERGREEN', 'EVERGREEN')}
                    </Badge>

                    <span className="text-xs px-2 py-0.5 rounded font-mono bg-paper-subtle text-ink border border-paper-line font-medium">
                      {item.platform === 'tiktok'
                        ? 'TikTok'
                        : item.platform === 'youtube_shorts'
                        ? 'YouTube Shorts'
                        : item.platform === 'instagram_reels'
                        ? 'Instagram Reels'
                        : 'Multi-Platform'}
                    </span>

                    {item.pinned && (
                      <span className="text-xs px-2 py-0.5 rounded bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25 font-semibold">
                        {t('Pilihan Editor', "Editor's Pick")}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-ink-muted font-mono">
                    <Globe2 className="w-3.5 h-3.5 text-ink-muted" />
                    <span>{displayRegion}</span>
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-base font-bold text-ink">{displayTitle}</h3>
                  <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                    {displayDesc}
                  </p>
                </div>

                {/* Verified Evidence Box */}
                <div className="p-3 rounded-lg bg-paper border border-paper-line space-y-1 text-xs">
                  <div className="flex items-center justify-between text-ink-muted text-xs">
                    <span className="font-semibold text-cinema-accent flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      {t('Bukti & Pola Retensi', 'Retention Pattern & Evidence')}
                    </span>
                    <span className="flex items-center gap-1 text-emerald-800 font-semibold">
                      <Calendar className="w-3 h-3 text-emerald-700" />
                      {freshnessLabel}
                    </span>
                  </div>
                  <p className="text-ink-secondary text-xs leading-relaxed">
                    {displayEvidence}
                  </p>
                  <div className="pt-1">
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-cinema-accent hover:underline"
                    >
                      <span>{t('Buka Referensi Platform', 'Open Platform Reference')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* Category tags */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-xs text-ink-muted">
                    {t('Relevan dengan:', 'Relevant categories:')}
                  </span>
                  {item.categoryRelevance.map((catId) => (
                    <span
                      key={catId}
                      className="text-xs px-2 py-0.5 rounded bg-paper-subtle text-ink-secondary font-medium border border-paper-line"
                    >
                      {getCategoryById(catId, language)?.name || catId}
                    </span>
                  ))}
                </div>
              </div>

              {/* Bottom Action */}
              <div className="pt-3 border-t border-paper-line flex items-center justify-between gap-2">
                <span className="text-xs text-ink-muted font-mono">{displayFormat}</span>
                <Button
                  variant="ink"
                  size="sm"
                  icon={<Sparkles className="w-3.5 h-3.5 text-paper" />}
                  onClick={() => handleCreateFromTrend(item)}
                >
                  {t('Buat Ide dari Tren Ini', 'Create Idea from Trend')}
                </Button>
              </div>
            </BentoTile>
          );
        })}
      </div>
    </div>
  );
};
