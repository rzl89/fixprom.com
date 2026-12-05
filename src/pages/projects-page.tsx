import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '@/stores/project-store';
import { useLanguageStore } from '@/stores/language-store';
import { useAdminStore, getWebDeletedCategoryIds } from '@/stores/admin-store';
import { getCategoryById, CONTEXT_PRESETS, getLocalizedCategories } from '@/context-engine';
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
} from 'lucide-react';
import type { ContextProfilePreset } from '@/types';

export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { language, t } = useLanguageStore();
  const { projects, currentProject, createProject, setCurrentProject, deleteProject } =
    useProjectStore();
  const categoryVisibility = useAdminStore((s) => s.settings.categoryVisibility || {});
  const categoryDeleteRules = useAdminStore((s) => s.settings.categoryDeleteRules);
  const legacyDeletedIds = useAdminStore((s) => s.settings.deletedCategoryIds);
  const deletedCategoryIds = getWebDeletedCategoryIds(categoryDeleteRules, legacyDeletedIds);
  const availableCategories = getLocalizedCategories(language).filter(
    (c) => !deletedCategoryIds.includes(c.id) && !categoryVisibility[c.id]?.studio
  );

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('time-travel');
  const [newPreset, setNewPreset] = useState<ContextProfilePreset>('indonesia_natural');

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
      message: `Proyek "${created.name}" siap digunakan.`,
    });

    navigate('/prompt-desk');
  };

  const handleOpenProject = (proj: any) => {
    setCurrentProject(proj);
    showToast({
      type: 'info',
      title: 'Proyek Diaktifkan',
      message: `Beralih ke "${proj.name}".`,
    });
    navigate('/prompt-desk');
  };

  const handleDelete = (id: string, name: string) => {
    deleteProject(id);
    showToast({
      type: 'info',
      title: 'Proyek Dihapus',
      message: `Proyek "${name}" telah dihapus dari ruang kerja.`,
    });
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-xl bg-white border border-paper-line">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-cinema-accent" />
            <span>{t('Proyek Produksi Saya', 'My Production Projects')}</span>
          </h2>
          <p className="text-xs text-ink-secondary">
            {t(
              'Daftar seluruh proyek produksi konten dan naskah storyboard tersimpan.',
              'Manage all your video content ideas and compiled production storyboards.'
            )}
          </p>
        </div>

        <Button
          variant="ink"
          size="md"
          icon={<Plus className="w-4 h-4 text-paper" />}
          onClick={() => setCreateModalOpen(true)}
        >
          {t('Buat Proyek Baru', 'Create New Project')}
        </Button>
      </div>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <BentoTile className="p-12 text-center space-y-3">
          <FolderKanban className="w-10 h-10 text-ink-muted mx-auto" />
          <h3 className="font-display text-base font-bold text-ink">
            {t('Belum Ada Proyek', 'No Projects Yet')}
          </h3>
          <p className="text-xs text-ink-secondary max-w-sm mx-auto">
            {t(
              'Mulai dari Idea Studio untuk mencari konsep atau buat proyek kosong langsung dari sini.',
              'Start from Idea Studio to explore concepts or create a blank project directly.'
            )}
          </p>
          <Button
            variant="ink"
            size="sm"
            onClick={() => setCreateModalOpen(true)}
            className="mt-2"
          >
            {t('Buat Proyek Pertama', 'Create First Project')}
          </Button>
        </BentoTile>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((proj) => {
            const isCurrent = currentProject?.id === proj.id;
            return (
              <BentoTile
                key={proj.id}
                className={`p-5 flex flex-col justify-between space-y-4 ${
                  isCurrent
                    ? 'border-ink ring-2 ring-ink/12 bg-white'
                    : 'hover:border-ink/35'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Badge variant={isCurrent ? 'amber' : 'zinc'}>
                      {isCurrent ? 'Active Project' : 'Project'}
                    </Badge>
                    <span className="text-xs text-ink-muted font-mono flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3 h-3" />
                      {new Date(proj.createdAt).toLocaleDateString('id-ID')}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-ink line-clamp-1">{proj.name}</h3>

                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <Badge variant="blue">
                      {getCategoryById(proj.categoryId)?.name || proj.categoryId}
                    </Badge>
                    <Badge variant="emerald">
                      {CONTEXT_PRESETS[proj.contextProfile.preset]?.name || proj.contextProfile.preset}
                    </Badge>
                    <span className="text-ink-secondary text-xs flex items-center gap-1 font-mono tabular-nums">
                      <Film className="w-3 h-3 text-cinema-accent" />
                      {proj.scenes?.length || 0} {t('adegan', 'scenes')}
                    </span>
                  </div>

                  {proj.selectedIdea && (
                    <div className="p-2.5 rounded-lg bg-paper border border-paper-line text-xs text-ink-secondary">
                      <span className="font-semibold text-cinema-accent block mb-0.5">
                        Konsep Terpilih:
                      </span>
                      <p className="line-clamp-2">{proj.selectedIdea.premise}</p>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-paper-line flex items-center justify-between">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 className="w-3.5 h-3.5 text-red-600" />}
                    onClick={() => handleDelete(proj.id, proj.name)}
                  >
                    Hapus
                  </Button>

                  <Button
                    variant={isCurrent ? 'ink' : 'secondary'}
                    size="sm"
                    icon={<ExternalLink className="w-3.5 h-3.5" />}
                    onClick={() => handleOpenProject(proj)}
                  >
                    Buka Editor
                  </Button>
                </div>
              </BentoTile>
            );
          })}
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
              Buat & Buka Ruang Kerja
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
