import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, ImagePlus, PenLine, Shuffle, X } from 'lucide-react';
import {
  dramas, fightStyles, findDrama,
  dramaStyles,
  runtimes,
  type DramaRole,
} from '@/lib/flowstoryboard/drama-catalog.mjs';
import { studioCategoryEpisodes } from '@/lib/flowstoryboard/studio-category-options.mjs';
import { castLabels as labels, premise, type DramaDraft } from '@/lib/drama-draft';
import { drawCard } from '@/lib/flowstoryboard/surprise.mjs';
import { compressImageToDataUrl } from '@/lib/image-compress';
import { Link } from 'react-router-dom';

type Props = {
  gallery: React.ReactNode;
  value: DramaDraft;
  change: (d: DramaDraft) => void;
  episodes: number;
  duration: string;
  style: string;
  format: (n: number, duration: string, style: string) => void;
  busy: boolean;
  allowed: boolean;
  cost: number;
  includeImage: boolean;
  imageCost: number;
  changeImage: (checked: boolean) => void;
  create: () => void;
};
const field = 'w-full rounded-lg border border-paper-line bg-white p-2.5 text-sm font-normal';
const chip = (active: boolean) =>
  'inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold border ' +
  (active ? 'bg-ink text-paper border-ink' : 'bg-white hover:border-ink border-paper-line');
export function DramaPicker({
  gallery,
  value: d,
  change,
  episodes,
  duration,
  style,
  format,
  busy,
  allowed,
  cost,
  includeImage,
  imageCost,
  changeImage,
  create,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [upload, setUpload] = useState(false);
  const [error, setError] = useState('');
  const bags = useRef<Record<string, string[]>>({});
  const patch = (data: Partial<DramaDraft>) => change({ ...d, ...data });
  const role = (i: number, data: Partial<DramaRole>) =>
    patch({ cast: d.cast.map((p, n) => (i === n ? { ...p, ...data } : p)) });
  const complexity = (premise(d) + ' ' + d.notes).trim().split(/\s+/).length + 12*d.cast.filter(c=>c.name).length;
  const recommended = complexity>150?'180s':complexity>100?'1-3min':complexity>60?'90s':complexity>20?'60s':complexity>10?'45s':'30s';
  const pool = dramas.filter((c) => d.genre === 'Semua' || c.genre === d.genre);
  const chosen = findDrama(d.id);
  const more = expanded || pool.length <= 4;
  const names = d.cast.map((p) => p.name.trim().toLowerCase()).filter(Boolean);
  const duplicate = new Set(names).size !== names.length;
  const invalid = duplicate || (d.genre === 'Lainnya' && !d.customGenre.trim());
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  async function photo(i: number, file: File) {
    setUpload(true);
    setError('');
    try {
      if (!/^image\/(jpeg|webp|png)$/.test(file.type) || file.size > 10 * 1024 * 1024) throw Error();
      const image = await compressImageToDataUrl(file, 640, 0.82);
      const check = new Image();
      check.src = image;
      await check.decode();
      if (image.length > 600000) throw Error();
      if (mounted.current) role(i, { photo: image });
    } catch {
      setError('Foto tidak dapat dibaca. Pilih JPG, PNG, atau WebP hingga 10 MB.');
    } finally {
      setUpload(false);
    }
  }
  return (
    <fieldset disabled={busy || upload} className="space-y-5 min-w-0 disabled:opacity-75">
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <h2 className="text-lg font-bold">Pilih cerita</h2>
        <div className="flex gap-2 flex-wrap">
          {pool.length > 1 && (
            <button
              type="button"
              className={chip(false)}
              onClick={() => {
                const next = drawCard(pool, d.id, bags.current[d.genre]);
                if (!next) return;
                bags.current[d.genre] = next.seen;
                patch({ id: next.card.id, fightStyle: '' });
                setExpanded(pool.indexOf(next.card) >= 4);
              }}
            >
              <Shuffle size={16} />
              Kejutkan Saya
            </button>
          )}
          <button
            type="button"
            className={chip(d.id === 'own')}
            aria-pressed={d.id === 'own'}
            onClick={() => patch({ id: 'own' })}
          >
            <PenLine size={15} />
            Tulis Sendiri
          </button>
        </div>
      </div>
      <div className="flex gap-2 flex-wrap" aria-label="Genre">
        {['Semua', ...new Set(dramas.map((c) => c.genre)), 'Lainnya'].map((g) => (
          <button
            key={g}
            type="button"
            className={chip(g === d.genre)}
            aria-pressed={g === d.genre}
            onClick={() => {
              if (d.genre === g) return;
              setExpanded(false);
              patch({ genre: g, fightStyle: '', id: g === 'Lainnya' || d.id === 'own' ? 'own' : '' });
            }}
          >
            {g}
          </button>
        ))}
      </div>
      {d.genre === 'Lainnya' && (
        <input
          aria-label="Genre sendiri"
          value={d.customGenre}
          onChange={(e) => patch({ customGenre: e.target.value })}
          maxLength={70}
          className={field}
          placeholder="Misalnya drama olahraga"
        />
      )}
      {d.id === 'own' ? (
        <div className="space-y-2">
          <label className="font-semibold text-sm">
            Ide atau naskah
            <textarea
              className={field + ' mt-2'}
              rows={4}
              maxLength={18000}
              placeholder="Siapa tokohnya, apa yang ia inginkan, dan apa yang menghalanginya?"
              value={d.custom}
              onChange={(e) => patch({ custom: e.target.value })}
            />
          </label>
          {!!pool.length && (
            <button className="text-sm underline" type="button" onClick={() => patch({ id: '' })}>
              Kembali ke pilihan cerita
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {(more ? pool : pool.slice(0, 4)).map((c) => (
              <button
                type="button"
                key={c.id}
                aria-pressed={c.id === d.id}
                onClick={() => patch({ id: c.id, fightStyle: '' })}
                className={
                  'group text-left rounded-2xl border overflow-hidden bg-white flex flex-col ' +
                  (c.id === d.id ? 'ring-2 ring-ink border-ink' : 'border-paper-line hover:border-ink')
                }
              >
                <span className="relative w-full block overflow-hidden bg-ink aspect-[2/3]">
                  <img
                    src={c.poster}
                    alt={c.title}
                    loading="lazy"
                    style={{
                      objectPosition: c.x + '% center',
                      transformOrigin: '50% 18%',
                      transform: c.id === 'warisan' ? 'scale(1.48)' : undefined,
                    }}
                    className="absolute inset-0 w-full h-full object-cover motion-safe:transition-transform group-hover:scale-105"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />
                  <span className="absolute top-2 left-2 text-white bg-black/70 text-[11px] font-semibold px-2 py-1 rounded-lg">
                    {c.genre}
                  </span>
                  {d.id === c.id && (
                    <span className="absolute right-2 top-2 bg-white p-1 rounded-full">
                      <Check size={16} />
                    </span>
                  )}
                  <strong className="absolute bottom-3 left-3 right-2 font-serif text-white leading-tight text-xl sm:text-2xl">
                    {c.title}
                  </strong>
                </span>
                <span className="p-3 space-y-2 text-xs sm:text-sm leading-snug">
                  <span className="block font-semibold text-ink-secondary">{c.theme}</span>
                  <span className="block">{c.conflict}</span>
                  <em className="block font-semibold">{c.hook}</em>
                </span>
              </button>
            ))}
          </div>
          {pool.length > 4 && (
            <button
              type="button"
              className="inline-flex gap-1 text-sm font-semibold items-center"
              onClick={() => setExpanded(!expanded)}
            >
              {more ? 'Ringkas' : `Lihat ${pool.length - 4} cerita lainnya`} <ChevronDown size={16} />
            </button>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-3 items-center justify-between rounded-xl bg-paper-subtle p-3">
        <p className="text-sm font-semibold" role="status">
          {chosen ? chosen.title : d.id === 'own' ? 'Cerita sendiri' : 'Belum ada cerita yang dipilih'}
        </p>
      </div>
      {(chosen?.genre || d.genre) === 'Action & Fight' && (
        <label className="block text-sm font-semibold">Koreografi
          <select className={field + ' mt-2'} value={d.fightStyle || ''} onChange={e=>patch({fightStyle:e.target.value})}>
            <option value="">Ikuti cerita</option>
            {fightStyles.map(name=><option key={name}>{name}</option>)}
          </select>
        </label>
      )}
      <div className="flex flex-wrap gap-5 justify-between border-t border-paper-line pt-4">
        {[
          {
            title: 'Jumlah episode',
            values: studioCategoryEpisodes('microdrama').map((n) => [String(n), String(n)]),
            value: String(episodes),
            set: (v: string) => format(+v, duration, style),
          },
          {
            title: 'Durasi per episode',
            values: runtimes.map((t) => [t, (t === '1-3min' ? '120 detik' : t.replace('s', ' detik')) + (t===recommended?' · Disarankan':'')]),
            value: duration,
            set: (v: string) => format(episodes, v, style),
          },
          {
            title: 'Gaya produksi',
            values: Object.entries(dramaStyles),
            value: style,
            set: (v: string) => format(episodes, duration, v),
          },
        ].map((row) => (
          <div key={row.title}>
            <p className="text-sm font-semibold mb-2">{row.title}</p>
            <div className="flex flex-wrap gap-2">
              {row.values.map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={v === row.value}
                  className={chip(v === row.value)}
                  onClick={() => row.set(v)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div>
        <h3 className="font-semibold text-sm mb-2">
          Pemeran <span className="font-normal">(opsional)</span>
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {d.cast.map((p, i) => (
            <div key={i} className="min-w-0 space-y-2 border border-paper-line p-2.5 rounded-xl">
              <div className="font-semibold text-sm">{labels[i]}</div>
              {allowed &&
                (p.photo ? (
                  <div className="relative">
                    <img
                      src={p.photo}
                      alt={labels[i]}
                      className="w-full h-24 rounded-lg object-contain bg-paper-subtle"
                    />
                    <button
                      type="button"
                      className="absolute top-1 right-1 p-1 bg-white rounded-full"
                      aria-label={'Hapus foto ' + labels[i]}
                      onClick={() => role(i, { photo: undefined })}
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <label className="flex gap-1 flex-col items-center justify-center h-24 text-xs font-semibold cursor-pointer bg-paper-subtle border border-dashed rounded-lg border-paper-line focus-within:ring-2">
                    <ImagePlus size={22} />
                    Unggah foto
                    <input
                      className="sr-only"
                      type="file"
                      aria-label={'Foto ' + labels[i]}
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) void photo(i, f);
                      }}
                    />
                  </label>
                ))}
              {(['name', 'role', 'relationship'] as const).map((key, k) => {
                const label = ['Nama', 'Peran', 'Hubungan'][k];
                return (
                  <input
                    key={key}
                    className={field}
                    maxLength={k === 0 ? 42 : 100}
                    aria-label={label + ' ' + labels[i]}
                    placeholder={label}
                    value={p[key]}
                    onChange={(e) => role(i, { [key]: e.target.value })}
                  />
                );
              })}
            </div>
          ))}
        </div>
        {(duplicate || error) && (
          <p role="alert" className="text-red-700 text-sm mt-2">
            {duplicate ? 'Gunakan nama berbeda untuk tiap pemeran.' : error}
          </p>
        )}
      </div>
      <details className="border border-paper-line rounded-xl p-3 text-sm">
        <summary className="font-semibold cursor-pointer">Pengaturan lanjutan</summary>
        <label className="block mt-3">
          Arahan kamera, cahaya, gerak pemeran, suara, atau alur
          <textarea
            className={field + ' mt-1'}
            rows={3}
            maxLength={800}
            value={d.notes}
            placeholder="Kosongkan untuk pengaturan otomatis"
            onChange={(e) => patch({ notes: e.target.value })}
          />
        </label>
      </details>
      {gallery}
      {allowed && (
        <label className="inline-flex gap-2 items-center text-sm font-semibold cursor-pointer">
          <input type="checkbox" checked={includeImage} disabled={busy}
            onChange={e => changeImage(e.target.checked)} />
          Sertakan gambar storyboard (total {imageCost} kredit{episodes > 1 ? ' per episode' : ''})
        </label>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <strong>
            {episodes === 1 ? 'Cerita tunggal' : episodes === 4 ? 'Microdrama' : 'Miniseri'} · {episodes} ×{' '}
            {duration === '1-3min' ? '120' : duration.replace('s', '')} detik
          </strong>
          <p>
            {episodes > 1
              ? 'Garis besar serial dan storyboard episode 1. Episode berikutnya dibuat setelah ditinjau.'
              : 'Storyboard untuk satu cerita utuh.'}
          </p>
        </div>
        <button
            type="button"
            className={chip(true) + ' !px-5 !py-3 disabled:opacity-50'}
            disabled={busy || !premise(d) || invalid}
            onClick={create}
          >
            Buat Storyboard{episodes > 1 ? ' Episode 1' : ''}{includeImage ? ' + Gambar' : ''} ({cost} kredit)
          </button>
        {!allowed && <Link to="/pricing" className="underline text-sm">Lihat paket dengan render gambar</Link>}
      </div>
    </fieldset>
  );
}
