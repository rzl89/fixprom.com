import { useState, useEffect, useMemo } from 'react';
import { ChevronRight, Download, RefreshCw, Search } from 'lucide-react';
import { adminRequest } from '@/lib/usage-access';
import {
  type Row,
  type Data,
  type Rate,
  day,
  time,
  fmt,
  featureName,
  keyName,
  models,
  statuses,
  missing,
  buildRows,
  filtered,
  emptyFilter,
  metrics,
  groups,
  sum,
  balanceIssue,
  movement,
  dollars,
  rupiah,
} from '@/lib/usage-report';
import './usage-report.css';

async function load(signal: AbortSignal) {
  const data: Data = { calls: [], credits: [], rates: [], users: [] };
  let suffix = '';
  for (let page = 0; ; page++) {
    const r = await adminRequest('usage_report&page=' + page + suffix, signal);
    data.calls.push(...r.calls);
    data.credits.push(...r.credits);
    data.users.push(...r.users);
    data.rates.push(...r.rates);
    if (!r.more) return data;
    suffix = '&until=' + encodeURIComponent(r.until);
  }
}
const choices = ['Semua waktu', 'Hari ini', '7 hari', '30 hari', 'Bulan ini', 'Tanggal khusus'];
function period(i: number) {
  const to = day(Date.now());
  const from = i === 4 ? to.slice(0, 8) + '01' : day(Date.now() - ([0, 0, 6, 29][i] || 0) * 86400000);
  return i === 0 ? { from: '', to: '' } : { from, to };
}
function Rates({ rates, names, refresh }: { rates: Rate[]; names: string[]; refresh: () => void }) {
  const [today] = useState(() => day(Date.now()));
  const [saving, setSaving] = useState(false),
    [error, setError] = useState('');
  return (
    <details className="ur-box">
      <summary>
        Tarif dan kurs <span>· {rates.length} tersimpan</span>
      </summary>
      <p>
        Masukkan tarif OpenAI dalam USD per sejuta token dan kurs rupiah per dolar. Tarif berlaku mulai
        tanggal WIB yang dipilih. Model dan tanggal yang sama akan diperbarui. Kosongkan biaya gambar jika
        belum diketahui. Isi 0 jika sudah termasuk tarif token.
      </p>
      <form
        className="ur-fields"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setSaving(true);
          try {
            await adminRequest('usage_rate', undefined, {
              model: String(form.get('model')).trim(),
              effective: String(form.get('effective')),
              input_usd: Number(form.get('input')),
              cached_usd: Number(form.get('cache')),
              output_usd: Number(form.get('output')),
              image_usd: form.get('image') ? Number(form.get('image')) : null,
              idr: Number(form.get('idr')),
            });
            refresh();
          } catch {
            setError('Tarif belum tersimpan. Periksa isian dan sesi Master Admin.');
          } finally {
            setSaving(false);
          }
        }}
      >
        <label>
          Model aktual
          <input list="ur-models" name="model" placeholder="ID model" required maxLength={120} />
        </label>
        <datalist id="ur-models">
          {names.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </datalist>
        <label>
          Berlaku mulai
          <input type="date" name="effective" defaultValue={today} required />
        </label>
        {[
          ['input', 'Input USD'],
          ['cache', 'Cache USD'],
          ['output', 'Output USD'],
          ['image', 'Tambahan USD/gambar'],
          ['idr', 'Kurs IDR/USD'],
        ].map(([name, title]) => (
          <label key={name}>
            {title}
            <input
              type="number"
              name={name}
              min={name === 'idr' ? 1 : 0}
              step="any"
              required={name !== 'image'}
            />
          </label>
        ))}
        <button disabled={saving}>Simpan tarif</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {rates.map((r) => (
        <p key={r.model + r.effective}>
          <b>
            {r.model} · {r.effective}
          </b>{' '}
          · Input {dollars(r.input_usd)} · Cache {dollars(r.cached_usd)} · Output {dollars(r.output_usd)} ·
          Tambahan/gambar {dollars(r.image_usd)} · Kurs {rupiah(r.idr)}
        </p>
      ))}
    </details>
  );
}

function Chart({ rows }: { rows: Row[] }) {
  const [mode, setMode] = useState('Kredit');
  const { tx, calls } = metrics(rows);
  const totals = new Map<string, number>();
  function add(t: string, n: number | null) {
    if (n != null) totals.set(day(t), (totals.get(day(t)) || 0) + n);
  }
  if (mode === 'Kredit') tx.forEach((t) => add(t.created_at, Math.max(-t.amount, 0)));
  else calls.forEach((c) => add(c.created_at, mode === 'Token' ? c.total_tokens : 1));
  const dates = [...totals.keys()].sort();
  const max = Math.max(1, ...totals.values());
  return (
    <section className="ur-box">
      <div className="ur-line">
        <h3>Pemakaian harian</h3>
        <div className="ur-controls">
          {['Kredit', 'Token', 'Panggilan'].map((x) => (
            <button key={x} aria-pressed={x === mode} onClick={() => setMode(x)}>
              {x}
            </button>
          ))}
        </div>
      </div>
      {dates.length ? (
        <>
          <div className="ur-chart">
            {dates.map((d) => (
              <div key={d} title={d + ' · ' + fmt(totals.get(d)) + ' ' + mode.toLowerCase()}>
                <small>{fmt(totals.get(d))}</small>
                <i style={{ height: (totals.get(d)! / max) * 90 + 2 }} />
                <small>
                  {d.slice(8)}/{d.slice(5, 7)}
                </small>
              </div>
            ))}
          </div>
          <p>
            Hari dengan catatan, dari {dates[0]} sampai {dates.at(-1)} · WIB
          </p>
        </>
      ) : (
        <p>{missing}</p>
      )}
    </section>
  );
}

function Rankings({ rows, choose }: { rows: Row[]; choose: (key: string) => void }) {
  const calls = rows.flatMap((r) => r.calls);
  const byModel = groups(calls, (c) => c.actual_model || missing)
    .map(([name, list]) => ({
      name,
      count: list.length,
      tokens: sum(list, (c) => c.total_tokens),
      images: sum(list, (c) => c.images),
    }))
    .sort((a, b) => (b.tokens || 0) - (a.tokens || 0));
  return (
    <div className="ur-ranks">
      <section className="ur-box">
        <h3>Model aktual</h3>
        <div className="ur-scroll">
          <table>
            <thead>
              <tr>
                <th>Model</th>
                <th>API</th>
                <th>Token</th>
                <th>Gambar</th>
              </tr>
            </thead>
            <tbody>
              {byModel.map((m) => (
                <tr key={m.name}>
                  <td>{m.name}</td>
                  <td>{m.count}</td>
                  <td>{fmt(m.tokens)}</td>
                  <td>{fmt(m.images)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!calls.length && <p>{missing}</p>}
        </div>
      </section>
      {[true, false].map((users) => (
        <section key={String(users)} className="ur-box">
          <h3>{users ? 'Pengguna teratas' : 'Pemakaian per fitur'}</h3>
          <div className="ur-scroll">
            <table>
              <thead>
                <tr>
                  <th>{users ? 'Pengguna' : 'Fitur'}</th>
                  <th>Kredit</th>
                  <th>Token</th>
                </tr>
              </thead>
              <tbody>
                {groups(rows, (r) => (users ? r.userId : r.feature))
                  .map(([id, list]) => ({
                    id,
                    name: users ? list[0].user?.email || id : featureName(id),
                    ...metrics(list),
                  }))
                  .sort((a, b) => b.used - a.used || (b.tokens || 0) - (a.tokens || 0))
                  .map((m) => (
                    <tr key={m.id}>
                      <td>
                        {users ? (
                          <button className="ur-link" onClick={() => choose(m.id)}>
                            {m.name}
                          </button>
                        ) : (
                          m.name
                        )}
                      </td>
                      <td>{fmt(m.used)}</td>
                      <td>{fmt(m.tokens)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
const phases: Record<string, string> = {
  text: 'Teks',
  image: 'Render',
  review: 'Pemeriksaan',
  vision: 'Analisis foto',
  outline: 'Kerangka cerita',
};
function Action({ row }: { row: Row }) {
  const { calls, tx, tokens, usd } = metrics([row]);
  return (
    <details className="ur-action">
      <summary>
        <ChevronRight size={15} />
        <div>
          <b>{featureName(row.feature)}</b>
          <span>{time(row.created)} WIB</span>
        </div>
        <div>
          <b>{row.user?.email || row.userId}</b>
          <span>
            {calls.length
              ? calls.length + ' panggilan · ' + [...new Set(calls.map((c) => statuses[c.status]))].join(', ')
              : 'OpenAI · ' + missing}
          </span>
        </div>
        <div>
          {fmt(tokens)}
          <span>Token</span>
        </div>
        <div>
          {dollars(usd)}
          <span>Estimasi</span>
        </div>
        <div>
          {tx.length
            ? tx.map((t) => (
                <b className={t.amount < 0 ? 'ur-gold' : 'ur-green'} key={t.id}>
                  {t.amount > 0 ? '+' : ''}
                  {fmt(t.amount)}{' '}
                </b>
              ))
            : missing}
          <span>{tx.some(balanceIssue) ? '⚠ Selisih saldo' : 'Kredit'}</span>
        </div>
      </summary>
      <div className="ur-detail">
        <p>
          ID pengguna · {row.userId} · Saldo saat ini {fmt(row.user?.credits_balance)}
        </p>
        {tx.map((t) => (
          <div key={t.id} className="ur-entry">
            <b>
              {movement(t)} · {fmt(t.amount)} kredit · Saldo sesudah {fmt(t.balance_after)}
            </b>
            <p>
              {time(t.created_at)} WIB · {t.action_type || missing} · {t.id}
              {t.category_id && ' · ' + t.category_id}
              {t.model && ' · Model transaksi ' + t.model}
            </p>
            {balanceIssue(t) && <strong className="ur-gold">{balanceIssue(t)}</strong>}
          </div>
        ))}
        {!tx.length && <p>Transaksi kredit · {missing}</p>}
        {calls.map((c, i) => (
          <div className="ur-entry" key={c.id}>
            <b>
              #{i + 1} · {phases[c.phase] || c.phase} · {featureName(c.feature)} · {time(c.created_at)} WIB
            </b>
            <dl>
              {Object.entries({
                'Status API': statuses[c.status] + (c.http_status ? ' · HTTP ' + c.http_status : ''),
                Kategori: c.category_id,
                'Sumber kunci': keyName(c),
                Durasi: fmt(c.duration_ms) + ' ms',
                'Model diminta': c.requested_model,
                'Model aktual': c.actual_model,
                'Model gambar diminta': c.requested_image_model,
                'Model gambar aktual': c.image_model,
                Gambar: fmt(c.images),
                Input: fmt(c.input_tokens),
                'Cache dalam input': fmt(c.cached_tokens),
                Output: fmt(c.output_tokens),
                'Total token': fmt(c.total_tokens),
                'Estimasi USD': dollars(c.usd),
                'Estimasi rupiah': rupiah(c.idr),
                'Tarif berlaku': c.rate?.effective,
                'ID permintaan': c.request_id,
              }).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v || missing}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </details>
  );
}
const unique = (values: string[]) => [...new Set(values)].sort();
export function UsageReport({ initialUser = '' }: { initialUser?: string }) {
  const [data, setData] = useState<Data>(),
    [error, setError] = useState(''),
    [revision, reload] = useState(0);
  const [filters, set] = useState({ ...emptyFilter, query: initialUser }),
    [range, setRange] = useState(0),
    [limit, setLimit] = useState(25);
  const [exportError, setExportError] = useState('');
  function update(patch: Partial<typeof filters>) {
    set({ ...filters, ...patch });
    setLimit(25);
  }
  function refresh() {
    setError('');
    setData(undefined);
    reload((i) => i + 1);
  }
  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal)
      .then((d) => {
        if (!ctrl.signal.aborted) setData(d);
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) setError(err.message);
      });
    return () => ctrl.abort();
  }, [revision]);
  const all = useMemo(() => (data ? buildRows(data) : []), [data]);
  const rows = useMemo(() => filtered(all, filters), [all, filters]);
  if (!data)
    return (
      <div className="ur">
        <section className="ur-box">
          {error ? (
            <>
              <p role="alert">{error}</p>
              <button onClick={refresh}>Muat ulang</button>
            </>
          ) : (
            'Memuat laporan…'
          )}
        </section>
      </div>
    );
  const m = metrics(rows);
  const distinctModels = unique(data.calls.flatMap(models));
  const selects: [keyof typeof filters, string, string[], (s: string) => string][] = [
    ['feature', 'Fitur', unique(all.map((r) => r.feature)), featureName],
    ['model', 'Model', distinctModels, (v) => v],
    ['source', 'Sumber kunci', unique(data.calls.map(keyName)), (v) => v],
    ['status', 'Status API', Object.keys(statuses), (v) => statuses[v]],
  ];
  async function save(format: 'csv' | 'xlsx') {
    try {
      setExportError('');
      await adminRequest('usage_access');
      const { download } = await import('@/lib/usage-export');
      download(rows, format);
    } catch {
      setExportError('Ekspor gagal. Periksa sesi Master Admin dan coba lagi.');
    }
  }
  return (
    <div className="ur">
      <header className="ur-line">
        <div>
          <h2>Laporan Pemakaian</h2>
          <p>Kredit Fixprom dan OpenAI admin · Waktu Indonesia Barat</p>
        </div>
        <div className="ur-controls">
          <button onClick={refresh} aria-label="Muat ulang">
            <RefreshCw size={15} />
          </button>
          <button disabled={!rows.length} onClick={() => save('csv')}>
            <Download size={15} /> CSV
          </button>
          <button className="ur-primary" disabled={!rows.length} onClick={() => save('xlsx')}>
            <Download size={15} /> Excel
          </button>
        </div>
      </header>
      {exportError && <p role="alert">{exportError}</p>}
      <section className="ur-box">
        <div className="ur-line">
          <div className="ur-controls">
            {choices.map((v, i) => (
              <button
                key={v}
                aria-pressed={i === range}
                onClick={() => {
                  setRange(i);
                  if (i !== 5) update(period(i));
                }}
              >
                {v}
              </button>
            ))}
          </div>
          <button
            className="ur-link"
            onClick={() => {
              setRange(0);
              update(emptyFilter);
            }}
          >
            Hapus filter
          </button>
        </div>
        {range === 5 && (
          <div className="ur-fields">
            {(['from', 'to'] as const).map((k) => (
              <label key={k}>
                {k === 'from' ? 'Mulai' : 'Sampai'}
                <input type="date" value={filters[k]} onChange={(e) => update({ [k]: e.target.value })} />
              </label>
            ))}
          </div>
        )}
        {filters.from > filters.to && filters.to && (
          <p role="alert">Tanggal akhir mendahului tanggal awal.</p>
        )}
        <div className="ur-fields">
          <label className="ur-search">
            <span>
              <Search size={12} /> Email atau ID pengguna
            </span>
            <input
              type="search"
              placeholder="Semua pengguna"
              value={filters.query}
              onChange={(e) => update({ query: e.target.value })}
            />
          </label>
          {selects.map(([k, title, options, name]) => (
            <label key={k}>
              {title}
              <select value={filters[k]} onChange={(e) => update({ [k]: e.target.value })}>
                <option value="">Semua</option>
                {options.map((o) => (
                  <option key={o} value={o}>
                    {name(o)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        {(filters.model || filters.source || filters.status) && (
          <p>
            Hanya panggilan yang sesuai filter ditampilkan. Kredit mengikuti transaksi tindakan terkait dan
            dihitung sekali.
          </p>
        )}
      </section>
      <div className="ur-stats">
        {[
          ['Kredit terpakai', fmt(m.used), fmt(m.tx.length) + ' transaksi'],
          ['Kredit masuk', fmt(m.incoming), 'Termasuk ' + fmt(m.refunds) + ' pengembalian'],
          [
            'Token OpenAI',
            fmt(m.tokens),
            m.calls.filter((c) => c.total_tokens != null).length +
              ' dari ' +
              m.calls.length +
              ' panggilan tercatat',
          ],
          ['Panggilan API', fmt(m.calls.length), fmt(m.images) + ' gambar'],
          [
            'Estimasi biaya',
            dollars(m.usd),
            rupiah(m.idr) + ' · ' + m.priced + '/' + m.calls.length + ' panggilan',
          ],
        ].map(([k, v, t]) => (
          <article className="ur-box" key={k}>
            <span>{k}</span>
            <strong>{v}</strong>
            <span>{t}</span>
          </article>
        ))}
      </div>
      {m.issues > 0 && (
        <strong className="ur-gold">
          Selisih saldo pada {m.issues} transaksi. Buka rincian yang bertanda ⚠.
        </strong>
      )}
      <Rates rates={data.rates} names={distinctModels} refresh={refresh} />
      {rows.length ? (
        <>
          <Chart rows={rows} />
          <Rankings rows={rows} choose={(query) => update({ query })} />
        </>
      ) : (
        <section className="ur-box">Tidak ada tindakan yang cocok dengan filter ini.</section>
      )}
      <section className="ur-box">
        <h3>Riwayat · {fmt(rows.length)} tindakan</h3>
        <p>
          Buka baris untuk melihat transaksi dan panggilan API. Data OpenAI yang tidak tercatat tidak masuk
          dalam total. Cache sudah termasuk token input.
        </p>
        {rows.slice(0, limit).map((r) => (
          <Action key={r.key} row={r} />
        ))}
        {limit < rows.length && <button onClick={() => setLimit(limit + 25)}>Tampilkan lebih banyak</button>}
      </section>
    </div>
  );
}
