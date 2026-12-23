import { episodeOptions } from '@/lib/creative-brief.mjs';

export type Draft = {
  mode: 'auto' | 'guided' | 'own';
  values: Record<string, string>;
  locks: string[];
  vary: boolean;
};
export const newDraft = (): Draft => ({ mode: 'auto', values: {}, locks: [], vary: false });
const input =
  'w-full min-w-0 rounded-xl border border-paper-line bg-white px-3 py-2.5 text-sm focus:border-cinema-accent';
type Props = {
  id: string;
  draft: Draft;
  change: (value: Draft) => void;
  topics: { id: string; name: string }[];
  topic: string;
  select: (topic: string) => void;
  text: string;
  episodes: number;
  setEpisodes: (n: number) => void;
};
export function CreativeBrief({
  id,
  draft,
  change,
  episodes,
  setEpisodes,
}: Props) {
  const activeMode: 'auto' | 'own' = draft.mode === 'own' ? 'own' : 'auto';
  const update = (patch: Partial<Draft>) => change({ ...draft, ...patch });
  const micro = id === 'microdrama';
  return (
    <div className="space-y-4">
      <div className="grid gap-1 rounded-xl bg-paper-subtle p-1 grid-cols-2">
        {(['auto', 'own'] as const).map((m, i) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === activeMode}
            className="rounded-lg px-2 py-3 text-xs sm:text-sm font-semibold aria-pressed:bg-ink aria-pressed:text-white hover:underline"
            onClick={() => update({ mode: m })}
          >
            {['Tema otomatis', 'Tulis sendiri'][i]}
          </button>
        ))}
      </div>
      {activeMode === 'auto' ? (
        <p className="text-sm text-ink-secondary">
          AI memilih tema dari kategori ini secara otomatis.
        </p>
      ) : (
        <>
          <p className="text-xs text-ink-secondary">
            Tulis naskah atau ide Anda di bawah.
          </p>
          {micro && (
            <label className="block text-sm font-semibold">
              Format cerita
              <select
                className={input + ' mt-1'}
                value={episodes}
                onChange={(e) => setEpisodes(Number(e.target.value))}
              >
                {episodeOptions.map((n) => (
                  <option value={n} key={n}>
                    {n === 1 ? 'Cerita tunggal' : 'Miniseri · ' + n + ' episode'}
                  </option>
                ))}
              </select>
            </label>
          )}
        </>
      )}
    </div>
  );
}
