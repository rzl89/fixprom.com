import { useMemo } from 'react';
import {
  getTemplateIdeasForCategory,
  type CategoryTemplateItem,
} from '@/lib/category-template-ideas';
import { useLanguageStore } from '@/stores/language-store';

type Props = {
  categoryId: string;
  selectedId: string;
  onSelect: (id: string, item: CategoryTemplateItem | null) => void;
  disabled?: boolean;
};

export function CategoryTemplatePicker({ categoryId, selectedId, onSelect, disabled }: Props) {
  const { language, t } = useLanguageStore();
  const lang = language === 'en' ? 'en' : 'id';

  const groups = useMemo(
    () => getTemplateIdeasForCategory(categoryId, lang),
    [categoryId, lang],
  );

  const chosen = useMemo(() => {
    if (!selectedId) return null;
    for (const g of groups) {
      const hit = g.items.find((item) => item.id === selectedId);
      if (hit) return hit;
    }
    return null;
  }, [groups, selectedId]);

  if (groups.length === 0) {
    return (
      <p className="text-sm text-ink-secondary">
        {t(
          'AI memilih tema dari kategori ini secara otomatis.',
          'AI chooses a theme from this category automatically.',
        )}
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-semibold text-ink">
        {t('Pilihan ide template (sesuai kategori ini)', 'Idea template (for this category)')}
        <select
          className="mt-1.5 w-full min-w-0 rounded-xl border border-paper-line bg-white px-3 py-2.5 text-sm font-normal text-ink focus:border-cinema-accent disabled:opacity-50"
          value={chosen ? selectedId : ''}
          disabled={disabled}
          onChange={(e) => {
            const nextId = e.target.value;
            let found: CategoryTemplateItem | null = null;
            for (const g of groups) {
              const hit = g.items.find((item) => item.id === nextId);
              if (hit) {
                found = hit;
                break;
              }
            }
            onSelect(nextId, found);
          }}
        >
          <option value="">
            {t(
              'Otomatis (AI pilihkan tema unik dari kategori ini)',
              'Automatic (AI picks a unique theme from this category)',
            )}
          </option>
          {groups.map((group) => (
            <optgroup key={group.id} label={group.label}>
              {group.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.badge ? `${item.label} · ${item.badge}` : item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      {chosen && (
        <div className="rounded-xl border border-paper-line bg-paper-subtle px-3.5 py-2.5 text-xs space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-ink">{chosen.label}</strong>
            {chosen.badge && (
              <span className="text-[11px] font-medium text-cinema-accent">{chosen.badge}</span>
            )}
          </div>
          {chosen.description && chosen.description !== chosen.label && (
            <p className="text-ink-secondary leading-relaxed">{chosen.description}</p>
          )}
          <p className="text-[11px] text-ink-muted">
            {t(
              'Setiap kali Anda klik Susun Storyboard, hasil tetap mengikuti konteks template ini tetapi dengan sudut pandang dan detail yang berbeda.',
              'Each time you generate, the result stays within this template context with fresh variations.',
            )}
          </p>
        </div>
      )}
    </div>
  );
}
