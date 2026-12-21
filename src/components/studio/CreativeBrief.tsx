import { LockKeyhole, LockKeyholeOpen } from 'lucide-react';
import { fieldsFor, choices, suggestFields, episodeOptions } from '@/lib/creative-brief.mjs';

export type Draft = {
  mode: 'auto' | 'guided' | 'own';
  values: Record<string, string>;
  locks: string[];
  vary: boolean;
};
export const newDraft = (): Draft => ({ mode: 'guided', values: {}, locks: [], vary: false });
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
  topics,
  topic,
  select,
  text,
  episodes,
  setEpisodes,
}: Props) {
  const fields: string[] = fieldsFor(id);
  const { mode, values, locks } = draft;
  const update = (patch: Partial<Draft>) => change({ ...draft, ...patch });
  const micro = id === 'microdrama';
  const count = micro ? Number(text.match(/\b(1|3|4|5|7|8|12)\s*episode/i)?.[1]) : 0;
  const suggestions = Object.entries(suggestFields(id, text)).filter(([key]) => !values[key]);
  const field = (key: string) => {
    const locked = locks.includes(key);
    const commercial = id === 'product-story' || id === 'affiliate-marketing';
    const options: string[] = (choices[key] || []).filter((value: string) =>
      commercial || !['Meningkatkan penjualan', 'Tertarik membeli'].includes(value)
    );
    return (
      <div className="min-w-0" key={key}>
        <label className="text-xs font-semibold" htmlFor={'brief-' + fields.indexOf(key)}>
          {key}
        </label>
        <div className="flex gap-1 items-center mt-1">
          <input
            className={input}
            id={'brief-' + fields.indexOf(key)}
            list={'options-' + fields.indexOf(key)}
            placeholder={options.length ? 'Pilih atau tulis sendiri' : 'Otomatis'}
            maxLength={300}
            value={values[key] || ''}
            readOnly={locked}
            onChange={(e) => update({ values: { ...values, [key]: e.target.value } })}
          />
          <datalist id={'options-' + fields.indexOf(key)}>
            {options.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
          <button
            type="button"
            disabled={!values[key]?.trim()}
            aria-pressed={locked}
            aria-label={(locked ? 'Buka kunci ' : 'Kunci ') + key}
            className="p-2.5 rounded-lg disabled:opacity-25 aria-pressed:bg-orange-100"
            onClick={() => update({ locks: locked ? locks.filter((k) => k !== key) : [...locks, key] })}
          >
            {locked ? <LockKeyhole size={16} /> : <LockKeyholeOpen size={16} />}
          </button>
        </div>
      </div>
    );
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-1 rounded-xl bg-paper-subtle p-1 grid-cols-3">
        {(['auto', 'guided', 'own'] as const).map((m, i) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === mode}
            className="rounded-lg px-1 py-3 text-xs sm:text-sm font-semibold aria-pressed:bg-ink aria-pressed:text-white hover:underline"
            onClick={() => update({ mode: m })}
          >
            {['Tema otomatis', 'Pilih detail', 'Tulis sendiri'][i]}
          </button>
        ))}
      </div>
      {mode === 'auto' ? (
        <p className="text-sm">
          AI memilih tema dari kategori ini. Isian kreatif disimpan sementara dan tidak digunakan dalam mode
          ini.
        </p>
      ) : (
        <>
          <p className="text-xs text-ink-secondary">
            {mode === 'guided'
              ? 'Kosongkan untuk pilihan otomatis. Kunci detail yang harus tetap sama saat membuat variasi.'
              : 'Tulis naskah di bawah. Tambahkan arahan bila perlu.'}
          </p>
          {mode === 'guided' && (
            <div className="grid sm:grid-cols-3 gap-3">{fields.slice(0, 3).map(field)}</div>
          )}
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
          {id === 'affiliate-marketing' &&
            values['Gaya promosi'] === 'Perbandingan' &&
            field('Produk pembanding')}
          <details className="rounded-xl border border-paper-line p-3">
            <summary className="text-sm font-semibold cursor-pointer">
              Tema, audiens dan arahan tambahan
            </summary>
            <div className="grid gap-3 sm:grid-cols-2 mt-3">
              <label className="text-xs font-semibold">
                Subkategori
                <select aria-label="Subkategori" className={input + ' mt-1'} value={topic} onChange={(e) => select(e.target.value)}>
                  <option value="">Otomatis mengikuti ide</option>
                  {topics.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              {fields.slice(-5).map(field)}
              {fields
                .slice(mode === 'guided' ? 3 : 0, -5)
                .filter(
                  (key) =>
                    key !== 'Produk pembanding' ||
                    id !== 'affiliate-marketing' ||
                    values['Gaya promosi'] !== 'Perbandingan',
                )
                .map(field)}
            </div>
          </details>
          {!!(suggestions.length || (count && count !== episodes)) && (
            <div className="bg-orange-50 rounded-xl p-3 text-sm">
              <strong>Saran dari teks</strong>
              <p>
                {[
                  ...suggestions.map(([k, v]) => k + ' · ' + v),
                  count && count !== episodes ? count + ' episode' : '',
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              <button
                type="button"
                className="underline font-semibold py-2"
                onClick={() => {
                  update({ values: { ...values, ...Object.fromEntries(suggestions) } });
                  if (count) setEpisodes(count);
                }}
              >
                Terapkan saran
              </button>
            </div>
          )}
          <label className="flex gap-2 text-sm items-start">
            <input
              type="checkbox"
              checked={draft.vary}
              className="mt-1"
              onChange={(e) => update({ vary: e.target.checked })}
            />
            Variasikan isian yang tidak dikunci. Naskah, subkategori, fakta produk dan batasan tetap
            digunakan.
          </label>
        </>
      )}
    </div>
  );
}
