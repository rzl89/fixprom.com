import React, { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp,
  Sparkles,
  Plus,
  Edit3,
  Trash2,
  Pin,
  RotateCcw,
  Globe2,
  ExternalLink,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  Calendar,
} from 'lucide-react';
import { BentoTile, Button, Badge, Input, Select, Textarea, Modal } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useAdminStore } from '@/stores/admin-store';
import { useTrendStore } from '@/stores/trend-store';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { computeWeekLabels, normalizeTrendItem } from '@/lib/flowstoryboard/trend-radar-curator.mjs';
import type { TrendObservation, Platform } from '@/types';

const EMPTY_TREND_DRAFT: TrendObservation = {
  id: '',
  title: '',
  titleEn: '',
  description: '',
  descriptionEn: '',
  platform: 'tiktok',
  region: 'Indonesia & Asia Tenggara',
  regionEn: 'Indonesia & Southeast Asia',
  observedAt: new Date().toISOString(),
  sourceUrl: 'https://ads.tiktok.com/business/creativecenter/trends',
  format: 'Vertical 9:16, 15-30 detik',
  formatEn: 'Vertical 9:16, 15-30 seconds',
  evidence: '',
  evidenceEn: '',
  status: 'verified_trend',
  categoryRelevance: ['pov-experience'],
  pinned: true,
  isManual: true,
};

export const TrendRadarAdminEditor: React.FC = () => {
  const { showToast } = useToast();
  const {
    fetchTrendRadarConfig,
    saveTrendRadarConfig,
    refreshTrendRadarNow,
    resetTrendRadarToDefault,
  } = useAdminStore();
  const { config } = useTrendStore();

  const [isRefreshingAi, setIsRefreshingAi] = useState(false);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<Platform | 'all'>('all');
  const [weekLabelIdDraft, setWeekLabelIdDraft] = useState(config.weekLabelId);
  const [weekLabelEnDraft, setWeekLabelEnDraft] = useState(config.weekLabelEn);

  // Modal state for Add / Edit trend card
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOriginalId, setEditingOriginalId] = useState<string | null>(null);
  const [formDraft, setFormDraft] = useState<TrendObservation>(EMPTY_TREND_DRAFT);

  useEffect(() => {
    void fetchTrendRadarConfig();
  }, [fetchTrendRadarConfig]);

  useEffect(() => {
    setWeekLabelIdDraft(config.weekLabelId);
    setWeekLabelEnDraft(config.weekLabelEn);
  }, [config.weekLabelId, config.weekLabelEn]);

  const filteredItems = useMemo(() => {
    return config.items.filter((item) => {
      const matchPlatform = platformFilter === 'all' || item.platform === platformFilter;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchPlatform;
      return (
        matchPlatform &&
        (item.title.toLowerCase().includes(q) ||
          (item.titleEn || '').toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.categoryRelevance.some((c) => c.toLowerCase().includes(q)))
      );
    });
  }, [config.items, platformFilter, searchQuery]);

  const pinnedCount = useMemo(() => config.items.filter((i) => i.pinned).length, [config.items]);
  const evergreenCount = useMemo(
    () => config.items.filter((i) => i.status === 'evergreen').length,
    [config.items]
  );

  const nextScheduledLabel = useMemo(() => {
    if (!config.autoRefreshEnabled) return 'Nonaktif (Mode Manual)';
    if (!config.lastAutoRefreshedAt) return 'Siap dijalankan otomatis (Siklus Mingguan)';
    const nextMs =
      Date.parse(config.lastAutoRefreshedAt) +
      (config.refreshIntervalDays || 7) * 24 * 60 * 60 * 1000;
    if (Number.isNaN(nextMs)) return 'Setiap Senin 08:00 WIB';
    return new Date(nextMs).toLocaleString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [config.autoRefreshEnabled, config.lastAutoRefreshedAt, config.refreshIntervalDays]);

  const handleToggleAutoRefresh = async () => {
    const nextEnabled = !config.autoRefreshEnabled;
    setIsSavingConfig(true);
    const res = await saveTrendRadarConfig({
      ...config,
      autoRefreshEnabled: nextEnabled,
    });
    setIsSavingConfig(false);

    if (res.ok) {
      showToast({
        type: 'success',
        title: nextEnabled ? 'Auto-Update Mingguan Aktif' : 'Auto-Update Mingguan Dinonaktifkan',
        message: nextEnabled
          ? 'Trend Radar akan diperbarui otomatis setiap minggu dan menjaga item yang di-pin tetap aman.'
          : 'Trend Radar kini hanya diperbarui secara manual melalui Panel Admin.',
      });
    } else {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan Pengaturan',
        message: res.error || 'Terjadi kesalahan jaringan.',
      });
    }
  };

  const handleChangeIntervalDays = async (days: number) => {
    setIsSavingConfig(true);
    const res = await saveTrendRadarConfig({
      ...config,
      refreshIntervalDays: days,
    });
    setIsSavingConfig(false);

    if (res.ok) {
      showToast({
        type: 'success',
        title: 'Siklus Pembaruan Disimpan',
        message: `Interval auto-refresh diatur ke setiap ${days} hari.`,
      });
    }
  };

  const handleSavePeriodLabels = async () => {
    const fallback = computeWeekLabels(new Date());
    setIsSavingConfig(true);
    const res = await saveTrendRadarConfig({
      ...config,
      weekLabelId: weekLabelIdDraft.trim() || fallback.weekLabelId,
      weekLabelEn: weekLabelEnDraft.trim() || fallback.weekLabelEn,
    });
    setIsSavingConfig(false);

    if (res.ok) {
      showToast({
        type: 'success',
        title: 'Label Periode Diperbarui',
        message: 'Perubahan langsung tayang secara Realtime di halaman Trend Radar.',
      });
    } else {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan Label',
        message: res.error || 'Terjadi kendala saat menyimpan ke cloud.',
      });
    }
  };

  const handleRefreshViaAiNow = async () => {
    setIsRefreshingAi(true);
    const res = await refreshTrendRadarNow(config);
    setIsRefreshingAi(false);

    if (res.ok) {
      showToast({
        type: 'success',
        title: 'Trend Radar Berhasil Diperbarui AI',
        message: `${res.addedOrUpdatedCount || 9} tren minggu ini dikurasi (${
          res.source === 'ai_web_search' ? 'Live Web Search' : 'AI Curator'
        }). Item Pin & Evergreen tetap dipertahankan.`,
      });
    } else {
      showToast({
        type: 'error',
        title: 'Gagal Riset Tren AI',
        message: res.error || 'Pastikan OPENAI_API_KEY aktif di server.',
      });
    }
  };

  const handleTogglePinItem = async (itemId: string) => {
    const nextItems = config.items.map((it) =>
      it.id === itemId ? { ...it, pinned: !it.pinned } : it
    );
    const target = nextItems.find((it) => it.id === itemId);
    const res = await saveTrendRadarConfig({
      ...config,
      items: nextItems,
    });

    if (res.ok) {
      showToast({
        type: 'info',
        title: target?.pinned ? 'Tren Dipin (Dikunci)' : 'Pin Tren Dilepas',
        message: target?.pinned
          ? 'Kartu tren ini tidak akan terganti saat auto-update mingguan berjalan.'
          : 'Kartu tren ini kini mengikuti rotasi pembaruan mingguan.',
      });
    }
  };

  const handleDeleteItem = async (itemId: string, title: string) => {
    if (config.items.length <= 1) {
      showToast({
        type: 'warning',
        title: 'Minimal 1 Kartu Tren',
        message: 'Sisakan setidaknya satu kartu tren aktif pada Trend Radar.',
      });
      return;
    }
    const nextItems = config.items.filter((it) => it.id !== itemId);
    const res = await saveTrendRadarConfig({
      ...config,
      items: nextItems,
    });

    if (res.ok) {
      showToast({
        type: 'success',
        title: 'Tren Dihapus',
        message: `"${title}" telah dihapus dari Trend Radar secara Realtime.`,
      });
    }
  };

  const handleOpenCreateModal = () => {
    setEditingOriginalId(null);
    setFormDraft({
      ...EMPTY_TREND_DRAFT,
      id: `trend-custom-${Date.now().toString(36)}`,
      observedAt: new Date().toISOString(),
      pinned: true,
      isManual: true,
    });
    setModalOpen(true);
  };

  const handleOpenEditModal = (item: TrendObservation) => {
    setEditingOriginalId(item.id);
    setFormDraft({
      ...item,
      titleEn: item.titleEn || item.title,
      descriptionEn: item.descriptionEn || item.description,
      regionEn: item.regionEn || item.region,
      formatEn: item.formatEn || item.format,
      evidenceEn: item.evidenceEn || item.evidence,
    });
    setModalOpen(true);
  };

  const handleToggleCategoryInForm = (catId: string) => {
    setFormDraft((prev) => {
      const exists = prev.categoryRelevance.includes(catId);
      if (exists) {
        if (prev.categoryRelevance.length <= 1) return prev;
        return {
          ...prev,
          categoryRelevance: prev.categoryRelevance.filter((c) => c !== catId),
        };
      }
      if (prev.categoryRelevance.length >= 4) {
        showToast({
          type: 'info',
          title: 'Maksimal 4 Kategori Relevan',
          message: 'Pilih hingga 4 kategori paling relevan agar fokus cerita tetap tajam.',
        });
        return prev;
      }
      return {
        ...prev,
        categoryRelevance: [...prev.categoryRelevance, catId],
      };
    });
  };

  const handleSaveModalForm = async () => {
    if (!formDraft.title.trim() || !formDraft.description.trim()) {
      showToast({
        type: 'warning',
        title: 'Judul & Deskripsi Wajib Diisi',
        message: 'Lengkapi minimal judul dan deskripsi tren dalam Bahasa Indonesia.',
      });
      return;
    }

    const normalizedEntry = normalizeTrendItem(
      {
        ...formDraft,
        observedAt: new Date().toISOString(),
        isManual: true,
      },
      0
    );

    const nextItems = editingOriginalId
      ? config.items.map((it) => (it.id === editingOriginalId ? normalizedEntry : it))
      : [normalizedEntry, ...config.items];

    setIsSavingConfig(true);
    const res = await saveTrendRadarConfig({
      ...config,
      items: nextItems,
    });
    setIsSavingConfig(false);

    if (res.ok) {
      setModalOpen(false);
      showToast({
        type: 'success',
        title: editingOriginalId ? 'Kartu Tren Diperbarui' : 'Kartu Tren Baru Ditambahkan',
        message: 'Perubahan langsung tampil di halaman Trend Radar secara Realtime.',
      });
    } else {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan Kartu Tren',
        message: res.error || 'Terjadi kendala saat menghubungi server.',
      });
    }
  };

  const handleResetDefault = async () => {
    setIsSavingConfig(true);
    const res = await resetTrendRadarToDefault();
    setIsSavingConfig(false);
    if (res.ok) {
      showToast({
        type: 'info',
        title: 'Trend Radar Direset ke Default',
        message: 'Dataset kurasi awal berhasil dipulihkan dan disinkronkan ke seluruh web.',
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* ── Top Control Banner: Auto-Update Mingguan & AI Live Web Search ── */}
      <BentoTile className="p-5 sm:p-6 bg-[#0d0d12] border-white/10 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400">
                <TrendingUp className="w-4 h-4" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Manajemen Trend Radar & Auto-Update Mingguan
              </h2>
              <Badge variant={config.autoRefreshEnabled ? 'emerald' : 'zinc'}>
                {config.autoRefreshEnabled ? 'AUTO-UPDATE AKTIF (1x SEMINGGU)' : 'MODE MANUAL'}
              </Badge>
            </div>
            <p className="text-xs text-zinc-400 max-w-3xl leading-relaxed">
              Kelola daftar tren konten secara langsung (sinkron Realtime ke seluruh web Fixprom) atau biarkan AI
              Live Web Search memperbarui slot tren mingguan secara otomatis setiap 7 hari tanpa menimpa item
              berstatus <strong className="text-zinc-200">Dipin</strong> maupun{' '}
              <strong className="text-zinc-200">Evergreen</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              variant="primary"
              size="sm"
              loading={isRefreshingAi}
              icon={<Sparkles className="w-3.5 h-3.5 text-black" />}
              onClick={handleRefreshViaAiNow}
            >
              {isRefreshingAi ? 'Meriset Tren Minggu Ini...' : 'Update via AI Web Search Sekarang'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={handleOpenCreateModal}
            >
              Tambah Tren Manual
            </Button>
            <Button
              variant="ghost"
              size="sm"
              loading={isSavingConfig}
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={handleResetDefault}
            >
              Reset Default
            </Button>
          </div>
        </div>

        {/* Status Metrics & Schedule Controls */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-white/5">
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-zinc-400 font-medium">Jadwal Otomatis</span>
              <button
                type="button"
                onClick={handleToggleAutoRefresh}
                disabled={isSavingConfig}
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition ${
                  config.autoRefreshEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-zinc-800 text-zinc-400 border border-white/10'
                }`}
              >
                {config.autoRefreshEnabled ? 'AKTIF' : 'NONAKTIF'}
              </button>
            </div>
            <Select
              value={String(config.refreshIntervalDays || 7)}
              onChange={(e) => handleChangeIntervalDays(Number(e.target.value) || 7)}
              options={[
                { value: '7', label: 'Setiap 7 Hari (1 Minggu)' },
                { value: '3', label: 'Setiap 3 Hari' },
                { value: '14', label: 'Setiap 14 Hari (2 Minggu)' },
              ]}
            />
          </div>

          <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              <span>Terakhir Diperbarui AI</span>
            </div>
            <p className="text-xs font-semibold text-white">
              {config.lastAutoRefreshedAt
                ? new Date(config.lastAutoRefreshedAt).toLocaleString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Seed Desember 2026 Aktif'}
            </p>
            <p className="text-[10px] text-zinc-500 font-mono">
              Sumber:{' '}
              {config.lastRefreshSource === 'ai_web_search'
                ? 'OpenAI Live Web Search'
                : config.lastRefreshSource === 'ai_llm_fallback'
                ? 'AI Weekly Curator'
                : config.lastRefreshSource === 'admin_manual'
                ? 'Kurasi Manual Admin'
                : 'Default Terverifikasi'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Jadwal Auto-Refresh Berikutnya</span>
            </div>
            <p className="text-xs font-semibold text-white">{nextScheduledLabel}</p>
            <p className="text-[10px] text-zinc-500">
              Vercel Cron Senin 08:00 WIB + Auto-Check 7 Hari
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-sky-400" />
              <span>Komposisi Smart Merge</span>
            </div>
            <p className="text-xs font-semibold text-white">
              {config.items.length} Kartu Tren Aktif
            </p>
            <p className="text-[10px] text-zinc-500">
              {pinnedCount} Dipin Admin • {evergreenCount} Format Evergreen
            </p>
          </div>
        </div>

        {/* Editable Period Header Badge */}
        <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col md:flex-row md:items-end gap-3">
          <div className="flex-1">
            <label className="block text-[11px] text-zinc-400 mb-1">
              Label Periode Publik (Bahasa Indonesia)
            </label>
            <Input
              value={weekLabelIdDraft}
              onChange={(e) => setWeekLabelIdDraft(e.target.value)}
              placeholder="Contoh: Minggu ke-1 Desember 2026"
            />
          </div>
          <div className="flex-1">
            <label className="block text-[11px] text-zinc-400 mb-1">
              Public Period Label (English)
            </label>
            <Input
              value={weekLabelEnDraft}
              onChange={(e) => setWeekLabelEnDraft(e.target.value)}
              placeholder="e.g. Week 1, December 2026"
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            loading={isSavingConfig}
            icon={<Calendar className="w-3.5 h-3.5" />}
            onClick={handleSavePeriodLabels}
          >
            Simpan Label Periode
          </Button>
        </div>
      </BentoTile>

      {/* ── Filter Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0d0d12] border border-white/10">
        <div className="flex items-center gap-2.5 flex-wrap flex-1">
          <div className="w-full sm:w-64">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul atau kategori tren..."
              icon={<Search className="w-3.5 h-3.5" />}
            />
          </div>
          <div className="w-44">
            <Select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value as Platform | 'all')}
              options={[
                { value: 'all', label: 'Semua Platform' },
                { value: 'tiktok', label: 'TikTok' },
                { value: 'youtube_shorts', label: 'YouTube Shorts' },
                { value: 'instagram_reels', label: 'Instagram Reels' },
                { value: 'multi_platform', label: 'Multi-Platform' },
              ]}
            />
          </div>
        </div>
        <span className="text-xs text-zinc-500 font-mono">
          Menampilkan {filteredItems.length} dari {config.items.length} kartu tren
        </span>
      </div>

      {/* ── Trend Cards List ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredItems.map((item) => (
          <BentoTile
            key={item.id}
            className={`p-4 bg-[#0d0d12] flex flex-col justify-between space-y-3 transition ${
              item.pinned ? 'border-amber-500/35' : 'border-white/10'
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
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
                      ? 'TREN TERVERIFIKASI'
                      : item.status === 'trend_inspired'
                      ? 'TERINSPIRASI TREN'
                      : 'EVERGREEN'}
                  </Badge>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-white/5 text-zinc-300 border border-white/10 font-mono">
                    {item.platform === 'tiktok'
                      ? 'TikTok'
                      : item.platform === 'youtube_shorts'
                      ? 'YouTube Shorts'
                      : item.platform === 'instagram_reels'
                      ? 'Instagram Reels'
                      : 'Multi-Platform'}
                  </span>
                  {item.pinned && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold inline-flex items-center gap-1">
                      <Pin className="w-2.5 h-2.5" />
                      Dipin
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 text-[11px] text-zinc-500 font-mono">
                  <Globe2 className="w-3 h-3" />
                  <span>{item.region}</span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-white">{item.title}</h3>
                <p className="text-xs text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-black/40 border border-white/5 text-[11px] text-zinc-300 space-y-1">
                <p className="line-clamp-2">{item.evidence}</p>
                <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-1">
                  <span>{item.format}</span>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 underline"
                  >
                    <span>Sumber</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {item.categoryRelevance.map((catId) => {
                  const catMeta = CONTENT_CATEGORIES.find((c) => c.id === catId);
                  return (
                    <span
                      key={catId}
                      className="text-[10px] px-2 py-0.5 rounded bg-zinc-800/90 text-zinc-300 border border-white/5"
                    >
                      {catMeta?.name || catId}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="pt-2.5 border-t border-white/5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleTogglePinItem(item.id)}
                className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border transition ${
                  item.pinned
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    : 'bg-white/5 text-zinc-400 border-white/10 hover:text-white'
                }`}
              >
                <Pin className="w-3 h-3" />
                <span>{item.pinned ? 'Lepas Pin' : 'Pin Kartu'}</span>
              </button>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Edit3 className="w-3 h-3" />}
                  onClick={() => handleOpenEditModal(item)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 className="w-3 h-3 text-rose-400" />}
                  onClick={() => handleDeleteItem(item.id, item.title)}
                >
                  Hapus
                </Button>
              </div>
            </div>
          </BentoTile>
        ))}
      </div>

      {/* ── Add / Edit Modal ── */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingOriginalId ? 'Edit Kartu Trend Radar' : 'Tambah Kartu Trend Radar Baru'}
        maxWidth="2xl"
      >
        <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Platform</label>
              <Select
                value={formDraft.platform}
                onChange={(e) =>
                  setFormDraft((prev) => ({ ...prev, platform: e.target.value as Platform }))
                }
                options={[
                  { value: 'tiktok', label: 'TikTok' },
                  { value: 'youtube_shorts', label: 'YouTube Shorts' },
                  { value: 'instagram_reels', label: 'Instagram Reels' },
                  { value: 'multi_platform', label: 'Multi-Platform' },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Status Kurasi</label>
              <Select
                value={formDraft.status}
                onChange={(e) =>
                  setFormDraft((prev) => ({
                    ...prev,
                    status: e.target.value as TrendObservation['status'],
                  }))
                }
                options={[
                  { value: 'verified_trend', label: 'Tren Terverifikasi' },
                  { value: 'trend_inspired', label: 'Terinspirasi Tren' },
                  { value: 'evergreen', label: 'Format Evergreen' },
                ]}
              />
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 p-2.5 rounded-lg bg-white/5 border border-white/10 cursor-pointer text-xs text-zinc-200">
                <input
                  type="checkbox"
                  checked={Boolean(formDraft.pinned)}
                  onChange={(e) =>
                    setFormDraft((prev) => ({ ...prev, pinned: e.target.checked }))
                  }
                  className="rounded accent-amber-500"
                />
                <span>Pin kartu (aman saat auto-update mingguan)</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Judul Tren (ID) *</label>
              <Input
                value={formDraft.title}
                onChange={(e) => setFormDraft((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Contoh: Micro-POV Storytelling Dilema Kerja"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Judul Tren (EN - Opsional)</label>
              <Input
                value={formDraft.titleEn || ''}
                onChange={(e) => setFormDraft((prev) => ({ ...prev, titleEn: e.target.value }))}
                placeholder="English title (otomatis mengikuti ID bila kosong)"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Deskripsi Format & Hook (ID) *</label>
              <Textarea
                rows={3}
                value={formDraft.description}
                onChange={(e) =>
                  setFormDraft((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder="Jelaskan mekanisme visual, pembukaan 3 detik pertama, dan ritme cerita..."
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Description (EN - Opsional)</label>
              <Textarea
                rows={3}
                value={formDraft.descriptionEn || ''}
                onChange={(e) =>
                  setFormDraft((prev) => ({ ...prev, descriptionEn: e.target.value }))
                }
                placeholder="English description..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Bukti & Pola Retensi (ID)</label>
              <Textarea
                rows={2}
                value={formDraft.evidence}
                onChange={(e) => setFormDraft((prev) => ({ ...prev, evidence: e.target.value }))}
                placeholder="Ringkasan performa retensi/interaksi format ini..."
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Evidence (EN - Opsional)</label>
              <Textarea
                rows={2}
                value={formDraft.evidenceEn || ''}
                onChange={(e) =>
                  setFormDraft((prev) => ({ ...prev, evidenceEn: e.target.value }))
                }
                placeholder="English observation evidence..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Wilayah (Region)</label>
              <Input
                value={formDraft.region}
                onChange={(e) =>
                  setFormDraft((prev) => ({
                    ...prev,
                    region: e.target.value,
                    regionEn: prev.regionEn || e.target.value,
                  }))
                }
                placeholder="Indonesia & Global"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Spesifikasi Format & Durasi</label>
              <Input
                value={formDraft.format}
                onChange={(e) => setFormDraft((prev) => ({ ...prev, format: e.target.value }))}
                placeholder="Vertical 9:16, 15-30 detik"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">URL Sumber Referensi (HTTPS)</label>
              <Input
                value={formDraft.sourceUrl}
                onChange={(e) => setFormDraft((prev) => ({ ...prev, sourceUrl: e.target.value }))}
                placeholder="https://ads.tiktok.com/business/creativecenter"
              />
            </div>
          </div>

          {/* 31-Category Relevance Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-zinc-300 font-medium">
                Kategori Fixprom yang Relevan (Pilih 1–4 dari 31 Kategori)
              </label>
              <span className="text-[11px] text-amber-400 font-mono">
                {formDraft.categoryRelevance.length}/4 dipilih
              </span>
            </div>
            <div className="p-3 rounded-xl bg-black/50 border border-white/10 flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {CONTENT_CATEGORIES.map((cat) => {
                const selected = formDraft.categoryRelevance.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleToggleCategoryInForm(cat.id)}
                    className={`text-[11px] px-2.5 py-1 rounded-lg border transition ${
                      selected
                        ? 'bg-amber-500/20 text-amber-200 border-amber-500/50 font-semibold'
                        : 'bg-zinc-900 text-zinc-400 border-white/5 hover:text-zinc-200'
                    }`}
                  >
                    {cat.icon} {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={isSavingConfig}
              onClick={handleSaveModalForm}
            >
              {editingOriginalId ? 'Simpan Perubahan' : 'Tambahkan ke Trend Radar'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
