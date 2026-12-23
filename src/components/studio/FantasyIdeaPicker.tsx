import { FANTASY_IDEA_GROUPS, FANTASY_MYTHOLOGY_IDEAS } from '@/data/fantasy-mythology-ideas.mjs';
import { useLanguageStore } from '@/stores/language-store';

type Props = {
  selectedId: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
};

export function FantasyIdeaPicker({ selectedId, onSelect, disabled }: Props) {
  const { t } = useLanguageStore();
  const chosen = FANTASY_MYTHOLOGY_IDEAS.find((item) => item.id === selectedId) || null;

  return (
    <div className="space-y-2.5">
      <label className="block text-xs font-semibold text-ink">
        {t('Pilihan ide cerita (fantasi, legenda & mitologi)', 'Story idea (fantasy, legend & mythology)')}
        <select
          className="mt-1.5 w-full min-w-0 rounded-xl border border-paper-line bg-white px-3 py-2.5 text-sm font-normal text-ink focus:border-cinema-accent disabled:opacity-50"
          value={selectedId}
          disabled={disabled}
          onChange={(e) => onSelect(e.target.value)}
        >
          <option value="">
            {t(
              'Otomatis (AI pilihkan tema fantasi, legenda, atau mitologi)',
              'Automatic (AI picks a fantasy, legend, or mythology idea)'
            )}
          </option>
          {FANTASY_IDEA_GROUPS.map((group) => {
            const items = FANTASY_MYTHOLOGY_IDEAS.filter((item) => item.group === group.id);
            if (!items.length) return null;
            return (
              <optgroup key={group.id} label={t(group.labelId, group.labelEn)}>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {t(item.titleId, item.titleEn)} · {item.eraBadge}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </label>

      {chosen && (
        <div className="rounded-xl border border-paper-line bg-paper-subtle px-3.5 py-2.5 text-xs space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-ink">{t(chosen.titleId, chosen.titleEn)}</strong>
            <span className="text-[11px] font-medium text-cinema-accent">{chosen.eraBadge}</span>
          </div>
          <p className="text-ink-secondary leading-relaxed">{chosen.storyIdeaId}</p>
        </div>
      )}
    </div>
  );
}
