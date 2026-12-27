import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useProjectStore,
  resolveProjectSaveLimit,
} from '@/stores/project-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';
import { useAdminStore, getWebDeletedCategoryIds, sortCategoriesWithHighlights } from '@/stores/admin-store';
import { getCategoryById, CONTEXT_PRESETS, getLocalizedCategories } from '@/context-engine';
import { getVisualStyleById } from '@/lib/visual-styles-catalog';
import {
  BentoTile,
  Button,
  Badge,
  Input,
  Select,
  Modal,
} from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import {
  FolderKanban,
  Plus,
  Trash2,
  ExternalLink,
  Film,
  Calendar,
  Clock,
  CheckCircle2,
  HardDrive,
} from 'lucide-react';
import type { ContextProfilePreset, Project } from '@/types';

export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language, t } = useLanguageStore();
  const { projects, currentProject, createProject, openSavedProject, deleteProject, ownerId,
    archiveEnabled, isLoading, failedSaves, historyError, refreshHistory, retrySave } = useProjectStore();
  const [opening, setOpening] = useState<string | null>(null);
  useEffect(() => { if (ownerId) void refreshHistory(); }, [ownerId, refreshHistory]);
  const categoryVisibility = useAdminStore((s) => s.settings.categoryVisibility || {});
  const categoryHighlights = useAdminStore((s) => s.settings.categoryHighlights || {});
  const categoryOrder = useAdminStore((s) => s.settings.categoryOrder || []);
  const categoryDeleteRules = useAdminStore((s) => s.settings.categoryDeleteRules);
  const legacyDeletedIds = useAdminStore((s) => s.settings.deletedCategoryIds);
  const deletedCategoryIds = getWebDeletedCategoryIds(categoryDeleteRules, legacyDeletedIds);
  const availableCategories = sortCategoriesWithHighlights(
    getLocalizedCategories(language).filter(
      (c) => !deletedCategoryIds.includes(c.id) && !categoryVisibility[c.id]?.studio
    ),
    categoryHighlights,
    categoryOrder
  );

  const subscriptionTier = useSubscriptionStore((s) => s.subscription?.tier);
  const isAdminAuthenticated = useAdminStore((s) => Boolean(s.isAuthenticated));
  const maxSavedProjects = resolveProjectSaveLimit(subscriptionTier, ownerId ? archiveEnabled === true : isAdminAuthenticated);
  const maxSavedProjectsLabel = ownerId && archiveEnabled === null ? '…' : Number.isFinite(maxSavedProjects) ? String(maxSavedProjects) : '∞';
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('time-travel');
  const [newPreset, setNewPreset] = useState<ContextProfilePreset>('indonesia_natural');

  // Group projects cleanly by categoryId (ordered by most recently updated category first)
  const groupedByCategory = useMemo(() => {
    const map = new Map<string, Project[]>();
    const sorted = [...projects].sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    );
    for (const proj of sorted) {
      const catKey = proj.categoryId || 'uncategorized';
      const bucket = map.get(catKey) || [];
      bucket.push(proj);
      map.set(catKey, bucket);
    }
    return Array.from(map.entries()).map(([categoryId, items]) => {
      const catMeta = getCategoryById(categoryId, language) || getCategoryById(categoryId);
      return {
        categoryId,
        categoryName: catMeta?.name || categoryId,
        categoryGroup: catMeta?.group || 'Kategori',
        items,
      };
    });
  }, [projects, language]);

  const activeFilterId =
    selectedCategoryFilter === 'all' ||
    groupedByCategory.some((g) => g.categoryId === selectedCategoryFilter)
      ? selectedCategoryFilter
      : 'all';

  const visibleGroups =
    activeFilterId === 'all'
      ? groupedByCategory
      : groupedByCategory.filter((g) => g.categoryId === activeFilterId);

  const handleCreateProject = () => {
    if (!newProjectName.trim()) {
      showToast({ type: 'warning', title: 'Nama Wajib Diisi', message: 'Tuliskan nama proyek Anda.' });
      return;
    }

    const created = createProject(newProjectName, newCategoryId, newPreset);
    setCreateModalOpen(false);
    setNewProjectName('');

    showToast({
      type: 'success',
      title: 'Proyek Berhasil Dibuat',
      message: `Proyek "${created.name}" siap digunakan di Content Idea Studio.`,
    });

    navigate('/studio');
  };

  const handleOpenProject = async (proj: Project) => {
    if (opening) return;
    setOpening(proj.id);
    try {
      if (!await openSavedProject(proj)) return;
    } catch {
      showToast({ type: 'error', title: 'Proyek tidak dapat dimuat', message: 'Periksa koneksi lalu buka kembali proyek.' });
      return;
    } finally {
      setOpening(null);
    }
    showToast({
      type: 'info',
      title: 'Storyboard Dibuka di Studio',
      message: `Memuat proyek "${proj.name}".`,
    });
    navigate('/studio?view=result');
  };

  const handleDelete = (id: string, name: string) => {
    deleteProject(id);
    showToast({
      type: 'info',
      title: 'Riwayat Dihapus',
      message: `Proyek "${name}" telah dihapus dari daftar riwayat.`,
    });
  };

  const formatTimestamp = (iso: string) => {
    try {
      const d = new Date(iso);
      return `${d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })} · ${d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 sm:p-6 rounded-xl bg-white border border-paper-line">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
              <FolderKanban className="w-5 h-5 text-cinema-accent" />
              <span>
                {t('Proyek Produksi & Riwayat per Kategori', 'Production Projects & Category History')}
              </span>
            </h2>
            <Badge variant="editorial">
              {projects.length} / {maxSavedProjectsLabel} {t('Tersimpan', 'Saved')}
            </Badge>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed max-w-3xl">
            {t(
              `Setiap storyboard yang selesai dibuat otomatis tersimpan di sini sesuai batas paket Anda (Free: 1, Pro: 5, Studio: 15, Admin: tak terbatas). Jika penuh, proyek paling lama akan digantikan otomatis.`,
              `Every completed storyboard is saved automatically according to your plan limit (Free: 1, Pro: 5, Studio: 15, Admin: unlimited). When full, the oldest project is replaced automatically.`
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="ink"
            size="md"
            icon={<Plus className="w-4 h-4 text-paper" />}
            onClick={() => setCreateModalOpen(true)}
          >
            {t('Buat Proyek Baru', 'Create New Project')}
          </Button>
        </div>
      </div>

      {/* Category Filter Bar */}
      {groupedByCategory.length > 0 && (
        <div className="p-3.5 rounded-xl bg-white border border-paper-line flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCategoryFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeFilterId === 'all'
                  ? 'bg-ink text-paper'
                  : 'bg-paper hover:bg-paper-subtle text-ink-secondary border border-paper-line'
              }`}
            >
              {t('Semua Kategori', 'All Categories')} ({projects.length})
            </button>
            {groupedByCategory.map((group) => (
              <button
                key={group.categoryId}
                type="button"
                onClick={() => setSelectedCategoryFilter(group.categoryId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                  activeFilterId === group.categoryId
                    ? 'bg-cinema-accent text-white font-semibold'
                    : 'bg-paper hover:bg-paper-subtle text-ink border border-paper-line'
                }`}
              >
                {group.categoryName} ({group.items.length})
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-ink-muted">
            <HardDrive className="w-3.5 h-3.5 text-emerald-700" />
            <span>Mode Ringkasan Hemat Storage (Tanpa Gambar di History)</span>
          </span>
        </div>
      )}

      {isLoading && <p role="status">Memuat riwayat proyek…</p>}
      {historyError && <div role="alert" className="text-sm">
        Riwayat cloud belum dapat dimuat. <button className="underline" onClick={() => void refreshHistory()}>Coba lagi</button>
      </div>}
      {/* Projects Grouped per Category */}
      {projects.length === 0 && !isLoading && !historyError ? (
        <BentoTile className="p-12 text-center space-y-3">
          <FolderKanban className="w-10 h-10 text-ink-muted mx-auto" />
          <h3 className="font-display text-base font-bold text-ink">
            {t('Belum Ada Riwayat Storyboard', 'No Storyboard History Yet')}
          </h3>
          <p className="text-xs text-ink-secondary max-w-sm mx-auto">
            {t(
              'Mulai dari Idea Studio untuk merender storyboard pertama Anda atau buat proyek kosong langsung dari sini.',
              'Start from Idea Studio to generate your first storyboard or create a blank project directly.'
            )}
          </p>
          <Button
            variant="ink"
            size="sm"
            onClick={() => navigate('/studio')}
            className="mt-2"
          >
            {t('Buka Idea Studio', 'Open Idea Studio')}
          </Button>
        </BentoTile>
      ) : (
        <div className="space-y-8">
          {visibleGroups.map((group) => (
            <section key={group.categoryId} className="space-y-3">
              {/* Per-Category Section Header */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-paper-line">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-base font-bold text-ink">
                    {group.categoryName}
                  </h3>
                  <Badge variant="zinc">{group.categoryGroup}</Badge>
                </div>
                <span className="text-xs font-mono text-ink-muted tabular-nums">
                  {group.items.length} {t('riwayat tersimpan', 'saved items')}
                </span>
              </div>

              {/* Summary-Only Project Cards (Zero Images) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {group.items.map((proj) => {
                  const isCurrent = currentProject?.id === proj.id;
                  const sceneCount = proj.scenes?.length || 0;
                  const hasMasterJson = Boolean(proj.masterStoryboardImagePrompt);
                  const durationLabel = proj.selectedIdea?.estimatedDuration || '';
                  const rawStyle =
                    proj.selectedIdea?.visualStyle || proj.contextProfile?.visualStyle;
                  const styleName = rawStyle ? getVisualStyleById(rawStyle)?.name : '';
                  const summaryLines =
                    Array.isArray(proj.storyboardPlanSummary) &&
                    proj.storyboardPlanSummary.length > 0
                      ? proj.storyboardPlanSummary.slice(0, 4)
                      : [
                          proj.selectedIdea?.hook ? `Hook: ${proj.selectedIdea.hook}` : '',
                          proj.selectedIdea?.premise ? `Premis: ${proj.selectedIdea.premise}` : '',
                        ].filter(Boolean);

                  return (
                    <BentoTile
                      key={proj.id}
                      className={`p-5 flex flex-col justify-between space-y-4 ${
                        isCurrent
                          ? 'border-ink ring-2 ring-ink/12 bg-white'
                          : 'hover:border-ink/35'
                      }`}
                    >
                      <div className="space-y-3">
                        {failedSaves.includes(proj.id) && <div role="alert" className="text-xs text-red-700">
                          Belum tersimpan lengkap di cloud. <button className="underline" onClick={() => retrySave(proj.id)}>Simpan ulang</button>
                        </div>}
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            variant={
                              isCurrent
                                ? 'amber'
                                : proj.status === 'completed'
                                ? 'emerald'
                                : 'zinc'
                            }
                          >
                            {isCurrent
                              ? t('Aktif di Studio', 'Active in Studio')
                              : proj.status === 'completed'
                              ? t('Selesai Dirender', 'Completed')
                              : 'Draft'}
                          </Badge>
                          <span className="text-[11px] text-ink-muted font-mono flex items-center gap-1 tabular-nums">
                            <Calendar className="w-3 h-3" />
                            {formatTimestamp(proj.updatedAt || proj.createdAt)}
                          </span>
                        </div>

                        <h4 className="font-display text-base font-bold text-ink line-clamp-2 leading-snug">
                          {proj.name}
                        </h4>

                        <div className="flex items-center gap-1.5 flex-wrap text-xs">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-paper border border-paper-line text-ink font-mono text-[11px] tabular-nums">
                            <Film className="w-3 h-3 text-cinema-accent" />
                            {sceneCount} {t('Adegan', 'Scenes')}
                          </span>
                          {durationLabel && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-paper border border-paper-line text-ink font-mono text-[11px] tabular-nums">
                              <Clock className="w-3 h-3 text-cinema-accent" />
                              {durationLabel}
                            </span>
                          )}
                          {styleName && <Badge variant="blue">{styleName}</Badge>}
                          {hasMasterJson && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-800 font-medium">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>JSON 1 &amp; 2</span>
                            </span>
                          )}
                        </div>

                        {/* Ringkasan Proyek (Summary-Only — Zero Image Payload) */}
                        {summaryLines.length > 0 ? (
                          <div className="p-3 rounded-lg bg-paper border border-paper-line space-y-1 text-xs">
                            <span className="font-semibold text-ink block text-[11px] uppercase tracking-wider">
                              {t('Ringkasan Proyek:', 'Project Summary:')}
                            </span>
                            <ul className="space-y-1 text-ink-secondary leading-snug">
                              {summaryLines.map((line, idx) => (
                                <li key={idx} className="line-clamp-2">
                                  • {line}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : (
                          <div className="p-3 rounded-lg bg-paper border border-paper-line text-xs text-ink-muted italic">
                            {t(
                              'Proyek kosong — belum memiliki naskah storyboard.',
                              'Blank project — no storyboard script generated yet.'
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-paper-line flex items-center justify-between gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Trash2 className="w-3.5 h-3.5 text-red-600" />}
                          onClick={() => handleDelete(proj.id, proj.name)}
                        >
                          {t('Hapus', 'Delete')}
                        </Button>

                        <Button
                          variant={isCurrent ? 'ink' : 'secondary'}
                          size="sm"
                          icon={<ExternalLink className="w-3.5 h-3.5" />}
                          disabled={Boolean(opening) || Boolean(ownerId && archiveEnabled === null)}
                          loading={opening === proj.id}
                          onClick={() => void handleOpenProject(proj)}
                        >
                          {isCurrent
                            ? t('Lihat di Studio', 'View in Studio')
                            : t('Buka Proyek', 'Open Project')}
                        </Button>
                      </div>
                    </BentoTile>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title={t('Buat Proyek Storyboard Baru', 'Create New Storyboard Project')}
        subtitle={t('Siapkan ruang kerja naskah dan adegan video Anda', 'Set up your script and video scene workspace')}
      >
        <div className="space-y-4">
          <Input
            label={t('Nama Proyek', 'Project Name')}
            placeholder="Contoh: Seri Waktu Nusantara Ep 1"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
          />

          <Select
            label={t('Kategori Konten Utama', 'Primary Content Category')}
            value={newCategoryId}
            onChange={(e) => setNewCategoryId(e.target.value)}
            options={availableCategories.map((c) => ({
              value: c.id,
              label: `${c.name} (${c.group})`,
            }))}
          />

          <Select
            label={t('Gaya Bahasa & Latar Cerita', 'Narrative Context Style')}
            value={newPreset}
            onChange={(e) => setNewPreset(e.target.value as ContextProfilePreset)}
            options={Object.keys(CONTEXT_PRESETS).map((key) => ({
              value: key,
              label: CONTEXT_PRESETS[key as ContextProfilePreset].name,
            }))}
          />

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setCreateModalOpen(false)}>
              Batal
            </Button>
            <Button variant="ink" size="sm" onClick={handleCreateProject}>
              Buat &amp; Buka Ruang Kerja
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
