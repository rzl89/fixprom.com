import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Image as ImageIcon, Loader2, RefreshCw } from 'lucide-react';
import type { PublicAiImageTool } from '@/lib/ai-image-tools-public';
import { getPublicToolsForCategory } from '@/lib/ai-image-tools-public';

interface DemoCategory {
  id: string;
  name: string;
  description?: string;
}

interface LandingHeroDemoProps {
  categories: DemoCategory[];
  tools: PublicAiImageTool[];
  visibilityStatus: 'loading' | 'ready' | 'error';
  lang: 'id' | 'en';
  onOpenTool: (tool: PublicAiImageTool) => void;
  onShowAll: (categoryId: string) => void;
  onRetryVisibility: () => void;
}

/**
 * New landing hero stage: a real, interactive category-to-tool matcher backed by the active
 * public catalog. It replaces the old static 3-stage illustration with real previews only.
 */
export const LandingHeroDemo: React.FC<LandingHeroDemoProps> = ({
  categories,
  tools,
  visibilityStatus,
  lang,
  onOpenTool,
  onShowAll,
  onRetryVisibility,
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const activeCategory = categories.find((category) => category.id === selectedCategoryId) || categories[0];

  const categoryTools = useMemo(() => {
    if (!activeCategory) return [];
    const mapped = getPublicToolsForCategory(tools, activeCategory.id);
    return [...mapped].sort((a, b) => Number(b.kind === 'flagship') - Number(a.kind === 'flagship'));
  }, [tools, activeCategory]);

  return (
    <div className="rounded-2xl bg-white border border-paper-line overflow-hidden shadow-[0_18px_45px_-30px_rgba(20,20,19,0.45)]">
      <div className="px-4 sm:px-5 py-3.5 bg-[#EFECE4] border-b border-paper-line flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-ink text-paper" aria-hidden="true">
            <ImageIcon className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="font-semibold text-ink">{lang === 'en' ? 'Live Tool Matcher' : 'Pencocok Tool Langsung'}</div>
            <div className="text-[11px] text-ink-secondary">{lang === 'en' ? 'Real categories, real tools from the active catalog.' : 'Kategori nyata, tool nyata dari katalog yang aktif.'}</div>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-md border border-paper-line bg-white px-2.5 py-1 text-[11px] font-mono text-ink-secondary tabular-nums">
          <span className="h-1.5 w-1.5 rounded-full bg-cinema-accent" aria-hidden="true" />
          {tools.length} {lang === 'en' ? 'active tools' : 'tool aktif'}
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {visibilityStatus !== 'ready' ? (
          visibilityStatus === 'loading' ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center" role="status" aria-live="polite">
              <Loader2 className="h-5 w-5 animate-spin text-cinema-accent" aria-hidden="true" />
              <p className="text-sm text-ink-secondary">{lang === 'en' ? 'Loading the active tool catalog...' : 'Memuat katalog tool aktif...'}</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center" role="alert">
              <AlertTriangle className="h-5 w-5 text-cinema-accent" aria-hidden="true" />
              <p className="max-w-md text-sm text-ink-secondary">
                {lang === 'en'
                  ? 'Tool availability could not be verified, so unverified tools are not shown.'
                  : 'Status tool belum dapat diverifikasi, jadi tool yang belum terverifikasi tidak ditampilkan.'}
              </p>
              <button
                type="button"
                onClick={onRetryVisibility}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-paper transition-colors hover:bg-[#292826] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                {lang === 'en' ? 'Try Again' : 'Coba Lagi'}
              </button>
            </div>
          )
        ) : !activeCategory ? (
          <p className="py-12 text-center text-sm text-ink-secondary">{lang === 'en' ? 'No categories are currently published.' : 'Belum ada kategori yang ditampilkan di web.'}</p>
        ) : (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-cinema-accent">{lang === 'en' ? 'Step 1 · Choose a category' : 'Langkah 1 · Pilih kategori'}</div>
                <h2 className="mt-1 font-display text-lg sm:text-xl font-bold text-ink leading-snug">
                  {lang === 'en' ? 'Pick a category, see the tools that actually fit.' : 'Pilih kategori, lihat tool yang benar-benar cocok.'}
                </h2>
              </div>
              <label className="shrink-0 sm:w-56">
                <span className="sr-only">{lang === 'en' ? 'Choose a content category' : 'Pilih kategori konten'}</span>
                <select
                  value={activeCategory.id}
                  onChange={(event) => setSelectedCategoryId(event.target.value)}
                  aria-label={lang === 'en' ? 'Choose a content category' : 'Pilih kategori konten'}
                  className="w-full min-h-11 cursor-pointer rounded-xl border border-paper-line bg-paper px-3 py-2 text-base sm:text-sm font-medium text-ink outline-none transition-colors focus:border-cinema-accent"
                >
                  {categories.map((category, index) => (
                    <option key={category.id} value={category.id}>{String(index + 1).padStart(2, '0')} · {category.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="rounded-xl border border-paper-line bg-[#FAF8F1] px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-ink">{activeCategory.name}</h3>
                <span className="rounded-md border border-[#E5DFD3] bg-white px-2 py-0.5 text-[11px] font-semibold text-cinema-accent tabular-nums">
                  {categoryTools.length} {lang === 'en' ? 'matched tools' : 'tool cocok'}
                </span>
              </div>
              {activeCategory.description && <p className="mt-1 text-xs leading-relaxed text-ink-secondary line-clamp-2">{activeCategory.description}</p>}
            </div>

            {categoryTools.length === 0 ? (
              <p className="rounded-xl border border-dashed border-paper-line p-8 text-center text-sm text-ink-secondary">
                {lang === 'en' ? 'No active tools are mapped to this category yet.' : 'Belum ada tool aktif yang dipetakan ke kategori ini.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {categoryTools.slice(0, 3).map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => onOpenTool(tool)}
                    aria-label={(lang === 'en' ? 'Open tool ' : 'Buka tool ') + tool.title}
                    className="group min-w-0 overflow-hidden rounded-xl border border-paper-line bg-white text-left transition-colors hover:border-cinema-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-paper-subtle">
                      <img
                        src={tool.previewUrl}
                        alt=""
                        width={320}
                        height={200}
                        loading="eager"
                        onError={(event) => {
                          if (event.currentTarget.dataset.fallbackApplied === 'true') return;
                          event.currentTarget.dataset.fallbackApplied = 'true';
                          event.currentTarget.src = tool.fallbackUrl;
                        }}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-2.5 space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-cinema-accent line-clamp-1">{tool.badge}</div>
                      <div className="font-display text-sm font-bold text-ink leading-snug line-clamp-2">{tool.title}</div>
                      <div className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-ink-secondary group-hover:text-cinema-accent">
                        {lang === 'en' ? 'Open tool' : 'Buka tool'} <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {visibilityStatus === 'ready' && activeCategory && (
        <div className="px-4 sm:px-5 py-3 bg-paper border-t border-paper-line flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-ink-secondary">
          <span>
            {lang === 'en'
              ? `Showing ${Math.min(3, categoryTools.length)} of ${categoryTools.length} tools mapped to ${activeCategory.name}.`
              : `Menampilkan ${Math.min(3, categoryTools.length)} dari ${categoryTools.length} tool yang dipetakan ke ${activeCategory.name}.`}
          </span>
          <button
            type="button"
            onClick={() => onShowAll(activeCategory.id)}
            className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 self-start sm:self-auto font-semibold text-ink hover:text-cinema-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent/50 rounded-md"
          >
            {lang === 'en' ? 'See all tools for this category' : 'Lihat semua tool kategori ini'} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
