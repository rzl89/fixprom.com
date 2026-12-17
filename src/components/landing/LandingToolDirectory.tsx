import React, { useMemo } from 'react';
import { AlertTriangle, ArrowRight, ChevronDown, Loader2, RefreshCw } from 'lucide-react';
import type { PublicAiImageTool } from '@/lib/ai-image-tools-public';
import { getPublicToolsForCategory } from '@/lib/ai-image-tools-public';
import { getAiImageCategoryMeta } from '@/data/ai-image-tools-meta';

interface DirectoryCategory {
  id: string;
  name: string;
  description?: string;
}

interface LandingToolDirectoryProps {
  id?: string;
  categories: DirectoryCategory[];
  tools: PublicAiImageTool[];
  visibilityStatus: 'loading' | 'ready' | 'error';
  lang: 'id' | 'en';
  activeCategoryId: string | null;
  onSelectCategory: (categoryId: string) => void;
  onOpenTool: (tool: PublicAiImageTool) => void;
  onRetryVisibility: () => void;
}

/**
 * Complete active AI Image Tools directory, grouped by the same content categories used on the
 * landing page. A tool can belong to one primary category and several related categories, which
 * is why related mappings may appear in more than one group. The unique total stays exact.
 */
export const LandingToolDirectory: React.FC<LandingToolDirectoryProps> = ({
  id = 'galeri-visual',
  categories,
  tools,
  visibilityStatus,
  lang,
  activeCategoryId,
  onSelectCategory,
  onOpenTool,
  onRetryVisibility,
}) => {
  const firstCategoryWithTools = useMemo(
    () => categories.find((category) => getPublicToolsForCategory(tools, category.id).length > 0)?.id || categories[0]?.id || null,
    [categories, tools]
  );
  const activeId = activeCategoryId && categories.some((category) => category.id === activeCategoryId)
    ? activeCategoryId
    : firstCategoryWithTools;

  return (
    <section id={id} className="px-4 sm:px-6 py-14 sm:py-20 bg-[#EFECE4] border-b border-paper-line">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="text-xs font-bold uppercase tracking-wider text-cinema-accent">
              {lang === 'en' ? 'Active Tool Directory · Grouped by Category' : 'Direktori Tool Aktif · Dikelompokkan per Kategori'}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {visibilityStatus === 'ready'
                ? lang === 'en'
                  ? `${tools.length} Active AI Image Tools Across ${categories.length} Categories`
                  : `${tools.length} AI Image Tools Aktif dalam ${categories.length} Kategori`
                : lang === 'en' ? 'AI Image Tools by Category' : 'AI Image Tools sesuai Kategori'}
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {lang === 'en'
                ? 'Open a category to see only the tools mapped to it. Tools can appear in their primary category and related categories, while the total above counts each active tool once.'
                : 'Buka kategori untuk melihat tool yang benar-benar dipetakan ke sana. Satu tool dapat tampil di kategori utama dan kategori terkait, sedangkan total di atas menghitung setiap tool aktif satu kali.'}
            </p>
          </div>
        </div>

        {visibilityStatus === 'loading' ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-paper-line bg-white p-12 text-center" role="status" aria-live="polite">
            <Loader2 className="h-5 w-5 animate-spin text-cinema-accent" aria-hidden="true" />
            <p className="text-sm text-ink-secondary">{lang === 'en' ? 'Loading active tools...' : 'Memuat tool aktif...'}</p>
          </div>
        ) : visibilityStatus === 'error' ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-paper-line bg-white p-10 text-center" role="alert">
            <AlertTriangle className="h-5 w-5 text-cinema-accent" aria-hidden="true" />
            <p className="max-w-lg text-sm text-ink-secondary">
              {lang === 'en'
                ? 'Tool availability could not be verified. Deleted or inactive tools stay hidden until the status check succeeds.'
                : 'Status ketersediaan tool belum dapat diverifikasi. Tool yang dihapus atau nonaktif tetap disembunyikan sampai pemeriksaan berhasil.'}
            </p>
            <button type="button" onClick={onRetryVisibility} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-paper transition-colors hover:bg-[#292826] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> {lang === 'en' ? 'Try Again' : 'Coba Lagi'}
            </button>
          </div>
        ) : tools.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-paper-line bg-white p-10 text-center text-sm text-ink-secondary">
            {lang === 'en' ? 'No active AI Image Tools are published yet.' : 'Belum ada AI Image Tools aktif yang dipublikasikan.'}
          </p>
        ) : (
          <div className="space-y-3">
            {categories.map((category, index) => {
              const mappedTools = getPublicToolsForCategory(tools, category.id);
              const isOpen = activeId === category.id;
              const panelId = `landing-tools-category-${category.id}`;
              return (
                <div key={category.id} className={'overflow-hidden rounded-2xl border bg-white transition-colors ' + (isOpen ? 'border-ink/35 shadow-[0_14px_35px_-28px_rgba(20,20,19,0.4)]' : 'border-paper-line')}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category.id)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    data-directory-category={category.id}
                    disabled={mappedTools.length === 0}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-4 sm:px-5 py-4 text-left transition-colors hover:bg-[#FAF8F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cinema-accent/50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className={'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border font-mono text-[11px] font-bold tabular-nums ' + (isOpen ? 'border-ink bg-ink text-paper' : 'border-paper-line bg-paper text-ink-secondary')}>
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-display text-sm sm:text-base font-bold text-ink leading-snug">{category.name}</span>
                        {category.description && <span className="mt-0.5 hidden sm:block truncate text-xs text-ink-secondary max-w-2xl">{category.description}</span>}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2.5">
                      <span className={'rounded-md border px-2 py-1 text-[11px] font-semibold tabular-nums ' + (isOpen ? 'border-cinema-accent/30 bg-[#fbf7f2] text-cinema-accent' : 'border-paper-line bg-paper text-ink-secondary')}>
                        {mappedTools.length} {lang === 'en' ? 'tools' : 'tool'}
                      </span>
                      <ChevronDown className={'h-4 w-4 text-ink-secondary transition-transform duration-200 ' + (isOpen ? 'rotate-180' : '')} aria-hidden="true" />
                    </span>
                  </button>

                  {isOpen && (
                    <div id={panelId} className="border-t border-paper-line bg-[#FAF8F1] p-4 sm:p-5">
                      {mappedTools.length === 0 ? (
                        <p className="py-4 text-center text-sm text-ink-secondary">{lang === 'en' ? 'No active tools are mapped to this category.' : 'Belum ada tool aktif yang dipetakan ke kategori ini.'}</p>
                      ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                          {mappedTools.map((tool) => {
                            const catMeta = getAiImageCategoryMeta(tool.visualCategory);
                            return (
                              <button
                                key={tool.id}
                                type="button"
                                onClick={() => onOpenTool(tool)}
                                data-tool-id={tool.id}
                                aria-label={(lang === 'en' ? 'Open tool ' : 'Buka tool ') + tool.title}
                                className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-paper-line bg-white text-left transition-colors hover:border-cinema-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50"
                              >
                                <div className="aspect-[16/10] w-full overflow-hidden border-b border-paper-line bg-paper-subtle">
                                  <img
                                    src={tool.previewUrl}
                                    alt=""
                                    width={320}
                                    height={200}
                                    loading="lazy"
                                    onError={(event) => {
                                      if (event.currentTarget.dataset.fallbackApplied === 'true') return;
                                      event.currentTarget.dataset.fallbackApplied = 'true';
                                      event.currentTarget.src = tool.fallbackUrl;
                                    }}
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                  />
                                </div>
                                <div className="flex flex-1 flex-col gap-1.5 p-3">
                                  <span className="text-[10px] font-semibold uppercase tracking-wide text-cinema-accent line-clamp-1">{tool.badge}</span>
                                  <span className="font-display text-sm font-bold leading-snug text-ink line-clamp-2">{tool.title}</span>
                                  <span className="text-xs leading-relaxed text-ink-secondary line-clamp-2">{tool.description}</span>
                                  <span className="mt-auto flex items-center justify-between gap-2 pt-2 text-[10px] text-ink-muted">
                                    <span className="truncate">{lang === 'en' ? catMeta.labelEn : catMeta.labelId}</span>
                                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-ink group-hover:text-cinema-accent">
                                      {lang === 'en' ? 'Open' : 'Buka'} <ArrowRight className="h-3 w-3" aria-hidden="true" />
                                    </span>
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
