import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Flame, ListOrdered, Loader2, RotateCcw } from 'lucide-react';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { useToast } from '@/components/ui/toast';
import {
  useAdminStore,
  getWebDeletedCategoryIds,
  sortCategoriesWithHighlights,
  moveCategoryInOrder,
  parseCategoryOrderValue,
} from '@/stores/admin-store';

const EMPTY_IDS: string[] = [];
const ALL_CATEGORY_IDS = CONTENT_CATEGORIES.map((category) => category.id);

/**
 * Lets the Admin define the exact category sequence shown on the public Fixprom website.
 * Each move is persisted to system_settings.category_order and broadcast to open web tabs.
 */
export const CategoryOrderManager: React.FC = () => {
  const { showToast } = useToast();
  const categoryOrder = useAdminStore((s) => s.settings.categoryOrder || EMPTY_IDS);
  const categoryHighlights = useAdminStore((s) => s.settings.categoryHighlights || {});
  const categoryDeleteRules = useAdminStore((s) => s.settings.categoryDeleteRules);
  const legacyDeletedIds = useAdminStore((s) => s.settings.deletedCategoryIds || EMPTY_IDS);
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleCategories = useMemo(() => {
    const webDeletedIds = getWebDeletedCategoryIds(categoryDeleteRules, legacyDeletedIds);
    return CONTENT_CATEGORIES.filter((category) => !webDeletedIds.includes(category.id));
  }, [categoryDeleteRules, legacyDeletedIds]);

  const orderedCategories = useMemo(
    () => sortCategoriesWithHighlights(visibleCategories, categoryHighlights, categoryOrder),
    [visibleCategories, categoryHighlights, categoryOrder]
  );

  const hasCustomOrder = parseCategoryOrderValue(categoryOrder).length > 0;
  const pinnedCount = orderedCategories.filter((category) => categoryHighlights[category.id]?.enabled && categoryHighlights[category.id]?.pinToTop).length;

  const moveCategory = async (categoryId: string, direction: -1 | 1) => {
    if (busyId) return;
    const name = CONTENT_CATEGORIES.find((category) => category.id === categoryId)?.name || categoryId;
    const currentIndex = orderedCategories.findIndex((category) => category.id === categoryId);
    const targetIndex = currentIndex + direction;
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= orderedCategories.length) return;
    setBusyId(categoryId);
    try {
      const nextOrder = moveCategoryInOrder(
        visibleCategories,
        categoryHighlights,
        categoryOrder,
        categoryId,
        direction,
        ALL_CATEGORY_IDS
      );
      const result = await useAdminStore.getState().saveCategoryOrder(nextOrder);
      if (!result.ok) {
        showToast({ type: 'error', title: 'Gagal Menyimpan Urutan', message: result.error || 'Urutan kategori tidak tersimpan.' });
        return;
      }
      showToast({
        type: 'success',
        title: 'Urutan Web Diperbarui',
        message: `"${name}" sekarang di posisi #${targetIndex + 1} dari ${orderedCategories.length}.`,
      });
    } finally {
      setBusyId(null);
    }
  };

  const resetOrder = async () => {
    if (busyId || !hasCustomOrder) return;
    setBusyId('__reset__');
    try {
      const result = await useAdminStore.getState().saveCategoryOrder([]);
      if (!result.ok) {
        showToast({ type: 'error', title: 'Gagal Reset Urutan', message: result.error || 'Urutan default tidak tersimpan.' });
        return;
      }
      showToast({ type: 'success', title: 'Urutan Default Dipulihkan', message: 'Urutan bawaan kategori kembali dipakai di Web Fixprom.' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-xl border border-amber-500/20 bg-gradient-to-br from-amber-950/20 via-[#141418] to-[#111115] p-4 sm:p-5 space-y-4" aria-labelledby="category-order-heading">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/25 bg-amber-400/10 text-amber-300">
            <ListOrdered className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h4 id="category-order-heading" className="text-sm font-semibold text-white">Urutan Tampil Kategori di Web Fixprom</h4>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-zinc-400">
              Geser posisi dengan tombol naik atau turun. Urutan ini langsung dipakai pada Landing Page, direktori kategori publik, dan Content Idea Studio.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className={'inline-flex items-center rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold ' + (hasCustomOrder ? 'border-amber-400/30 bg-amber-400/10 text-amber-200' : 'border-white/10 bg-white/5 text-zinc-400')}>
            {hasCustomOrder ? 'Urutan Custom Aktif' : 'Urutan Default'}
            {pinnedCount > 0 && <span className="ml-1 text-amber-300">· {pinnedCount} dipin</span>}
          </span>
          <button
            type="button"
            onClick={() => void resetOrder()}
            disabled={!hasCustomOrder || busyId !== null}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] font-medium text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busyId === '__reset__' ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-3 w-3" aria-hidden="true" />}
            Reset ke Default
          </button>
        </div>
      </div>

      <ol className="grid grid-cols-1 gap-2 md:grid-cols-2" aria-label="Urutan kategori pada web">
        {orderedCategories.map((category, index) => {
          const highlight = categoryHighlights[category.id];
          const isBusy = busyId === category.id;
          const isFirst = index === 0;
          const isLast = index === orderedCategories.length - 1;
          return (
            <li
              key={category.id}
              data-category-id={category.id}
              data-position={index + 1}
              className="flex min-w-0 items-center gap-2.5 rounded-lg border border-white/10 bg-black/30 px-2.5 py-2 transition-colors hover:border-amber-400/25"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-amber-400/20 bg-amber-400/10 font-mono text-[10px] font-bold tabular-nums text-amber-200" aria-label={`Posisi ${index + 1}`}>
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-medium text-zinc-100">{category.name}</span>
                  {highlight?.enabled && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-amber-400/25 bg-amber-400/10 px-1 py-0.5 text-[9px] font-semibold text-amber-300" title={`Highlight: ${highlight.badgeText}`}>
                      <Flame className="h-2.5 w-2.5" aria-hidden="true" /> {highlight.badgeText}
                    </span>
                  )}
                </div>
                <span className="block truncate font-mono text-[9.5px] text-zinc-500">{category.id}</span>
              </div>
              {isBusy && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-300" aria-hidden="true" />}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => void moveCategory(category.id, -1)}
                  disabled={isFirst || busyId !== null}
                  aria-label={`Naikkan ${category.name}`}
                  title={isFirst ? 'Sudah di posisi teratas' : 'Naikkan satu posisi'}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-zinc-300 transition-colors hover:border-amber-400/35 hover:bg-amber-400/10 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 disabled:cursor-not-allowed disabled:opacity-25"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => void moveCategory(category.id, 1)}
                  disabled={isLast || busyId !== null}
                  aria-label={`Turunkan ${category.name}`}
                  title={isLast ? 'Sudah di posisi terbawah' : 'Turunkan satu posisi'}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/5 text-zinc-300 transition-colors hover:border-amber-400/35 hover:bg-amber-400/10 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 disabled:cursor-not-allowed disabled:opacity-25"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      <p className="text-[10px] leading-relaxed text-zinc-500">
        Setiap pergeseran langsung tersimpan ke cloud dan disiarkan ke tab web yang sedang terbuka. Kategori yang sudah dihapus dari Web Fixprom tidak ditampilkan di daftar ini.
      </p>
    </section>
  );
};
