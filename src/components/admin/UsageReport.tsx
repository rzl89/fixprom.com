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
  modelProvider,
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
  allocationNote,
  reportView,
  type ReportView,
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
function Rates({
  rates,
  names,
  unpricedModels,
  refresh,
}: {
  rates: Rate[];
  names: string[];
  unpricedModels: string[];
  refresh: () => void;
}) {
  const [today] = useState(() => day(Date.now()));
  const [modelInput, setModelInput] = useState('');
  const [saving, setSaving] = useState(false),
    [error, setError] = useState(''),
    [savedMsg, setSavedMsg] = useState('');
  return (
    <details className="ur-box">
      <summary>
        Tarif dan kurs model AI <span>· {rates.length} tersimpan</span>
        {unpricedModels.length > 0 && (
          <span className="ur-warn-tag"> · {unpricedModels.length} model belum bertarif</span>
        )}
      </summary>
      <p>
        Masukkan tarif model AI (OpenAI, Gemini, atau provider lain) dalam USD per 1 juta token dan kurs
        rupiah per dolar. Tarif berlaku mulai tanggal WIB yang dipilih. Kosongkan biaya gambar jika belum
        diketahui; isi 0 jika sudah termasuk tarif token.
      </p>
      {unpricedModels.length > 0 && (
        <div className="ur-unpriced">
          <span>Model dipakai tanpa tarif (klik untuk mengisi):</span>
          <div className="ur-controls">
            {unpricedModels.map((m) => (
              <button
                type="button"
                key={m}
                className="ur-chip-warn"
                onClick={() => {
                  setModelInput(m);
                  setSavedMsg('');
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      )}
      <form
        className="ur-fields"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setSaving(true);
          setError('');
          setSavedMsg('');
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
            setSavedMsg('Tarif berhasil disimpan.');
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
          <input
            list="ur-models"
            name="model"
            placeholder="ID model (mis. gemini-helium, gpt-6.1-terra)"
            value={modelInput}
            onChange={(e) => setModelInput(e.target.value)}
            required
            maxLength={120}
          />
        </label>
        <datalist id="ur-models">
          {names.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </datalist>
        <label>
          Berlaku mulai (WIB)
          <input type="date" name="effective" defaultValue={today} required />
        </label>
        {[
          ['input', 'Input USD / 1 jt'],
          ['cache', 'Cache USD / 1 jt'],
          ['output', 'Output USD / 1 jt'],
          ['image', 'Tambahan USD / gambar'],
          ['idr', 'Kurs IDR / USD'],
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
        <button type="submit" disabled={saving}>
          {saving ? 'Menyimpan…' : 'Simpan tarif'}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {savedMsg && <p className="ur-green">{savedMsg}</p>}
      {rates.length > 0 ? (
        <div className="ur-scroll ur-rate-table">
          <table>
            <thead>
              <tr>
                <th>Model</th>
                <th>Berlaku (WIB)</th>
                <th>Input / 1 jt</th>
                <th>Cache / 1 jt</th>
                <th>Output / 1 jt</th>
                <th>Tambahan / gambar</th>
                <th>Kurs</th>
              </tr>
            </thead>
            <tbody>
              {rates.map((r) => (
                <tr key={r.model + r.effective}>
                  <td>{r.model}</td>
                  <td>{r.effective}</td>
                  <td>{dollars(r.input_usd)}</td>
                  <td>{dollars(r.cached_usd)}</td>
                  <td>{dollars(r.output_usd)}</td>
                  <td>{dollars(r.image_usd)}</td>
                  <td>{rupiah(r.idr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Belum ada tarif tersimpan.</p>
      )}
    </details>
  );
}

function Chart({ rows, view }: { rows: Row[]; view: ReportView }) {
  const [mode, setMode] = useState(view === 'api' ? 'Panggilan' : 'Kredit');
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
          {(view === 'credits' ? ['Kredit'] : ['Token', 'Panggilan']).map((x) => (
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
  const [tab, setTab] = useState<'model' | 'feature' | 'user'>('model');
  const calls = rows.flatMap((r) => r.calls);
  const byModel = groups(calls, (c) => c.actual_model || c.requested_model || missing)
    .map(([name, list]) => ({
      name,
      provider: modelProvider(name, list[0]?.source),
      count: list.length,
      tokens: sum(list, (c) => c.total_tokens),
      images: sum(list, (c) => c.images),
      usd: sum(list, (c) => c.usd),
    }))
    .sort((a, b) => (b.tokens || 0) - (a.tokens || 0));
  const byFeature = groups(rows, (r) => r.feature)
    .map(([id, list]) => ({ id, name: featureName(id), ...metrics(list) }))
    .sort((a, b) => b.used - a.used || (b.tokens || 0) - (a.tokens || 0));
  const byUser = groups(rows, (r) => r.userId)
    .map(([id, list]) => ({ id, name: list[0].user?.email || id, ...metrics(list) }))
    .sort((a, b) => b.used - a.used || (b.tokens || 0) - (a.tokens || 0));

  return (
    <section className="ur-box">
      <div className="ur-line">
        <h3>Ringkasan pemakaian</h3>
        <div className="ur-controls">
          {(
            [
              ['model', 'Model AI'],
              ['feature', 'Fitur'],
              ['user', 'Pengguna'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="ur-scroll">
        {tab === 'model' && (
          <>
            <table>
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Provider</th>
                  <th>API</th>
                  <th>Token</th>
                  <th>Gambar</th>
                  <th>Estimasi</th>
                </tr>
              </thead>
              <tbody>
                {byModel.map((m) => (
                  <tr key={m.name}>
                    <td>{m.name}</td>
                    <td>
                      <span className="ur-provider">{m.provider}</span>
                    </td>
                    <td>{m.count}</td>
                    <td>{fmt(m.tokens)}</td>
                    <td>{fmt(m.images)}</td>
                    <td>{dollars(m.usd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!calls.length && <p>{missing}</p>}
          </>
        )}
        {tab !== 'model' && (
          <table>
            <thead>
              <tr>
                <th>{tab === 'user' ? 'Pengguna' : 'Fitur'}</th>
                <th>Kredit</th>
                <th>Panggilan</th>
                <th>Token</th>
                <th>Estimasi</th>
              </tr>
            </thead>
            <tbody>
              {(tab === 'user' ? byUser : byFeature).map((m) => (
                <tr key={m.id}>
                  <td>
                    {tab === 'user' ? (
                      <button className="ur-link" onClick={() => choose(m.id)}>
                        {m.name}
                      </button>
                    ) : (
                      m.name
                    )}
                  </td>
                  <td>{fmt(m.used)}</td>
                  <td>{fmt(m.calls.length)}</td>
                  <td>{fmt(m.tokens)}</td>
                  <td>{dollars(m.usd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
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
          <b>{row.user?.email || (row.userId==='system' ? 'Sistem / Admin' : row.userId)}</b>
          <span>
            {calls.length
              ? [...new Set(calls.map((c) => modelProvider(c.actual_model || c.requested_model, c.source)))].join(', ') +
                ' · ' +
                calls.length +
                ' panggilan · ' +
                [...new Set(calls.map((c) => statuses[c.status]))].join(', ')
              : 'API · ' + missing}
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
            {allocationNote(t) && <p>{allocationNote(t)}</p>}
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
                Provider: modelProvider(c.actual_model || c.requested_model, c.source),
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
                'ID permintaan / korelasi': c.request_id,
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
  const [view, setView] = useState<ReportView>(initialUser ? 'credits' : 'api');
  const [filters, set] = useState({ ...emptyFilter, query: initialUser }),
    [range, setRange] = useState(0),
    [limit, setLimit] = useState(25);
  const [exportError, setExportError] = useState('');
  function update(patch: Partial<typeof filters>) {
    set(current => ({ ...current, ...patch }));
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
  const rows = useMemo(() => reportView(filtered(all, filters), view), [all, filters, view]);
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
  const distinctProviders = unique(data.calls.map(c=>modelProvider(c.actual_model || c.requested_model,c.source)));
  const ratedModels = new Set(data.rates.map((r) => r.model));
  const unpricedModels = unique(
    data.calls
      .map((c) => c.actual_model || c.requested_model)
      .filter((model): model is string => Boolean(model && !ratedModels.has(model)))
  );
  const hasAdvancedFilter = Boolean(filters.provider || filters.model || filters.source || filters.status);
  const hasActiveFilter =
    range !== 0 || Boolean(filters.from || filters.to || filters.query || filters.feature || hasAdvancedFilter);
  const recordedTokenCalls = m.calls.filter((c) => c.total_tokens != null).length;
  const resetAllFilters = () => {
    setRange(0);
    update(emptyFilter);
  };
  const advancedSelects: [keyof typeof filters, string, string[], (s: string) => string][] = [
    ['provider', 'Provider', distinctProviders, (v) => v],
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
          <p>
            Pemakaian model AI dengan kunci admin/server dan mutasi kredit Fixprom dipisah. BYOK dan MCP host-only tidak menggunakan kuota admin. Semua waktu WIB.
          </p>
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
      <div className="ur-controls ur-view" aria-label="Jenis laporan">
        {([['api','API Admin'], ['credits','Kredit Fixprom']] as const).map(([id,label]) => (
          <button key={id} aria-pressed={view===id} onClick={()=>{
            setView(id);
            update({provider:'',model:'',source:'',status:'',feature:''});
          }}>{label}</button>
        ))}
      </div>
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
          {hasActiveFilter && (
            <button className="ur-link" onClick={resetAllFilters}>
              Hapus filter
            </button>
          )}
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
          <label>
            Fitur
            <select value={filters.feature} onChange={(e) => update({ feature: e.target.value })}>
              <option value="">Semua</option>
              {unique(all.map((r) => r.feature)).map((o) => (
                <option key={o} value={o}>
                  {featureName(o)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {view === 'api' && <details className="ur-advanced" open={hasAdvancedFilter}>
          <summary>Filter lanjutan (Provider, Model, Sumber kunci, Status)</summary>
          <div className="ur-fields">
            {advancedSelects.map(([k, title, options, name]) => (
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
        </details>}
        {hasAdvancedFilter && (
          <p>
            Hanya panggilan yang sesuai filter ditampilkan. Kredit mengikuti transaksi tindakan terkait dan
            dihitung sekali.
          </p>
        )}
      </section>
      <div className="ur-stats ur-stats-4">
        {(view === 'api' ? [
          ['Upaya panggilan AI', fmt(m.calls.length), fmt(m.successes) + ' berhasil · ' + fmt(m.failed) + ' gagal' + (m.pending ? ' · '+fmt(m.pending)+' belum konfirmasi' : '')],
          ['Token tercatat', m.calls.length ? fmt(m.tokens) : '0', fmt(recordedTokenCalls) + ' dari ' + fmt(m.calls.length) + ' panggilan'],
          ['Gambar tercatat', m.calls.length ? fmt(m.images) : '0', 'Hanya jumlah yang dilaporkan provider'],
          ['Estimasi biaya', m.priced ? dollars(m.usd) : 'Belum tersedia', m.priced ? rupiah(m.idr) + ' · ' + m.priced + '/' + m.calls.length + ' terhitung' : 'Tarif atau data pemakaian belum lengkap'],
        ] : [
          ['Kredit dipakai', fmt(m.used), 'Total debit pemakaian'],
          ['Kredit masuk bersih', fmt(m.incoming), 'Tidak menghitung ulang alokasi paket'],
          ['Pengembalian', fmt(m.refunds), 'Refund kredit'],
          ['Transaksi', fmt(m.tx.length), m.issues ? fmt(m.issues)+' selisih perlu diperiksa' : 'Tidak ada selisih terdeteksi'],
        ]).map(([k,v,t]) => (
          <article className="ur-box" key={k}>
            <span>{k}</span><strong>{v}</strong><span>{t}</span>
          </article>
        ))}
      </div>
      {view === 'api' ? <section className="ur-box ur-coverage">
        <h3>Status pencatatan</h3>
        <p>{data.calls.length ? 'Data API tersedia sejak ' + day(data.calls.reduce((min,c)=>Math.min(min,Date.parse(c.created_at)),Infinity)) + ' WIB. ' : 'Belum ada panggilan pada filter ini. '}
          {m.unknownUsage > 0 && fmt(m.unknownUsage)+' panggilan tanpa token yang dilaporkan provider. '}
          {m.missingSuccessfulUsage>0 && fmt(m.missingSuccessfulUsage)+' panggilan berhasil belum memiliki token. '}
          {m.pending>0 && fmt(m.pending)+' panggilan belum terkonfirmasi; periksa catatan provider. '}
          {m.blocked>0 && fmt(m.blocked)+' panggilan diblokir sebelum AI. '}
          {m.priced < m.calls.length && 'Biaya belum lengkap; nilai tercatat bukan total tagihan provider. '}
          Biaya tool tambahan dan pajak tidak dihitung otomatis.
        </p>
      </section> : <>
        {m.allocations > 0 && <p>{m.allocations} alokasi ulang paket historis; nilai alokasi bukan penambahan saldo.</p>}
        {m.issues > 0 && <strong className="ur-gold">Selisih saldo pada {m.issues} transaksi. Buka rincian yang bertanda ⚠.</strong>}
      </>}
      {rows.length > 0 && (
        <details className="ur-box ur-insights" key={view}>
          <summary>Grafik dan ringkasan detail</summary>
          <Chart rows={rows} view={view} />
          <Rankings rows={rows} choose={(query) => update({ query })} />
        </details>
      )}
      <section className="ur-box">
        <h3>Riwayat · {fmt(rows.length)} tindakan</h3>
        <p>
          Buka baris untuk melihat rincian transaksi kredit dan panggilan model AI. Cache sudah termasuk
          dalam token input.
        </p>
        {rows.length > 0 ? (
          <>
            <div className="ur-history-head" aria-hidden="true">
              <span />
              <span>Aksi &amp; Waktu</span>
              <span>Pengguna &amp; Status</span>
              <span>Token</span>
              <span>Estimasi</span>
              <span>Kredit</span>
            </div>
            {rows.slice(0, limit).map((r) => (
              <Action key={r.key} row={r} />
            ))}
            {limit < rows.length && (
              <button className="ur-more" onClick={() => setLimit(limit + 25)}>
                Tampilkan lebih banyak ({fmt(rows.length - limit)} tersisa)
              </button>
            )}
          </>
        ) : (
          <div className="ur-empty">
            <p>
              {hasActiveFilter
                ? 'Tidak ada data pemakaian yang cocok dengan filter atau periode yang dipilih.'
                : 'Belum ada transaksi kredit atau panggilan model AI yang tercatat.'}
            </p>
            {hasActiveFilter && (
              <button type="button" onClick={resetAllFilters}>
                Lihat semua waktu
              </button>
            )}
          </div>
        )}
      </section>
      {view === 'api' && <Rates
        rates={data.rates}
        names={distinctModels}
        unpricedModels={unpricedModels}
        refresh={refresh}
      />}
    </div>
  );
}
