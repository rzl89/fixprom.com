import React, { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { adminApiPost, notifyAdminSync } from '@/stores/admin-store';
import { EMPTY_PROMO_POPUP, PROMO_POPUP_KEY, normalizePromoPopup, validatePromoPopup, type PromoPopupConfig } from '@/lib/promo-popup.mjs';
import type { PromoVoucher } from '@/lib/promo-engine.mjs';

function toWibInput(iso: string) {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? new Date(t + 7 * 3600000).toISOString().slice(0, 16) : '';
}
function fromWibInput(value: string) {
  if (!value) return '';
  const t = Date.parse(value + ':00+07:00');
  return Number.isFinite(t) ? new Date(t).toISOString() : '';
}

export function PromoPopupManager({ vouchers }: { vouchers: PromoVoucher[] }) {
  const { showToast } = useToast();
  const [form, setForm] = useState<PromoPopupConfig>({ ...EMPTY_PROMO_POPUP });
  const [newCampaign, setNewCampaign] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    void adminApiPost('get_admin_settings', { keys: [PROMO_POPUP_KEY] }).then(res => {
      if (!live) return;
      if (res.ok) setForm(normalizePromoPopup(res.settings?.[PROMO_POPUP_KEY]));
      else setError('Gagal memuat pengaturan popup. Muat ulang halaman sebelum menyimpan.');
      setLoading(false);
    });
    return () => { live = false; };
  }, []);
  const patch = (v: Partial<PromoPopupConfig>) => setForm(prev => ({ ...prev, ...v }));
  const save = async () => {
    const validation = validatePromoPopup(form);
    if (validation.error) { setError(validation.error); return; }
    setSaving(true); setError('');
    const res = await adminApiPost('save_promo_popup', { ...form, newCampaign });
    setSaving(false);
    if (!res.ok) { setError(res.message || res.error || 'Gagal menyimpan popup.'); return; }
    setForm(normalizePromoPopup(res.popup)); setNewCampaign(false);
    notifyAdminSync(PROMO_POPUP_KEY);
    showToast({ type: 'success', title: 'Popup promo tersimpan', message: 'Jadwal berlaku sesuai pengaturan.' });
  };
  if (loading) return <p className="text-sm text-zinc-400">Memuat pengaturan popup...</p>;
  return <div className="grid gap-5 lg:grid-cols-2">
    <PopupStats />
    <section className="rounded-2xl border border-white/10 bg-[#111115] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="font-bold text-white">Kampanye manual</h3>
          <p className="text-xs text-zinc-400 mt-1">Voucher publik yang memenuhi syarat tampil otomatis. Kampanye manual opsional. Prioritas manual menang jika nilainya sama.</p></div>
        <button type="button" className="rounded-lg border border-white/20 px-3 py-2 text-xs text-white"
          onClick={() => { setForm({ ...EMPTY_PROMO_POPUP }); setNewCampaign(true); setError(''); }}>
          Buat promo baru
        </button>
      </div>
      {newCampaign && <p className="text-xs text-amber-300">Menyimpan promo baru akan menggantikan popup lama tanpa mengulang voucher yang sudah dilihat.</p>}
      <label className="flex items-center gap-2 text-sm text-white">
        <input type="checkbox" className="accent-amber-400" checked={form.enabled} onChange={e => patch({ enabled: e.target.checked })} />
        Aktifkan sesuai jadwal
      </label>
      <Input label="Prioritas manual (0–999)" type="number" min={0} max={999} value={form.priority}
        onChange={e => patch({ priority: Math.min(999, Math.max(0, Math.trunc(Number(e.target.value)))) })} />
      <Input label="Judul (maks. 80 karakter)" value={form.title} maxLength={80} onChange={e => patch({ title: e.target.value })} />
      <label className="block text-xs text-zinc-300">Teks promo
        <textarea className="mt-1 w-full rounded-xl bg-[#1b1b20] border border-white/15 p-3 text-sm text-white" rows={4} maxLength={300}
          value={form.description} onChange={e => patch({ description: e.target.value })} />
      </label>
      <Input label="URL gambar HTTPS (opsional)" value={form.imageUrl} placeholder="https://..." onChange={e => patch({ imageUrl: e.target.value })} />
      <Input label="Teks tombol" value={form.buttonText} maxLength={32} onChange={e => patch({ buttonText: e.target.value })} />
      <label className="block text-xs text-zinc-300">Voucher publik (opsional)
        <select className="mt-1 w-full rounded-xl bg-[#1b1b20] border border-white/15 p-3 text-sm text-white"
          value={form.voucherId} onChange={e => patch({ voucherId: e.target.value })}>
          <option value="">Tanpa voucher, buka halaman harga</option>
          {vouchers.filter(v => v.id && v.showBanner).map(v => <option key={v.id} value={v.id}>{v.code} · {v.name}</option>)}
        </select>
        <span className="block mt-1 text-zinc-400">Kampanye terhubung menggantikan desain otomatis selama jadwal aktif. Setiap voucher tampil paling banyak satu kali per akun.</span>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Mulai (WIB)" type="datetime-local" value={toWibInput(form.startsAt)} onChange={e => patch({ startsAt: fromWibInput(e.target.value) })} />
        <Input label="Berakhir (WIB)" type="datetime-local" value={toWibInput(form.expiresAt)} onChange={e => patch({ expiresAt: fromWibInput(e.target.value) })} />
      </div>
      {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
      <Button variant="primary" loading={saving} onClick={save} disabled={Boolean(error && error.startsWith('Gagal memuat'))}>Simpan pengaturan popup</Button>
    </section>
    <section className="rounded-2xl border border-white/10 bg-[#19191e] p-5">
      <h3 className="text-sm font-bold text-white mb-4">Pratinjau konten manual</h3>
      <div className="overflow-hidden rounded-2xl bg-paper text-ink border border-paper-line">
        {normalizePromoPopup(form).imageUrl && <img src={normalizePromoPopup(form).imageUrl} alt="" referrerPolicy="no-referrer"
          className="w-full max-h-48 object-cover" />}
        <div className="p-5 space-y-3">
          <Megaphone className="w-5 h-5 text-cinema-accent" />
          <h4 className="font-bold text-lg">{form.title || 'Judul promo'}</h4>
          <p className="text-sm text-ink-secondary whitespace-pre-wrap">{form.description || 'Teks promo akan muncul di sini.'}</p>
          <span className="inline-block rounded-lg bg-ink px-4 py-2 text-xs font-bold text-white">{form.buttonText || 'Lihat promo'}</span>
        </div>
      </div>
      <p className="mt-3 text-xs text-zinc-400">Syarat dan batas waktu akan ditambahkan otomatis saat tayang.</p>
    </section>
  </div>;
}

type PerformanceRow = {
  campaign_id: string; voucher_code: string | null; title: string;
  views: number; clicks: number; buyers: number; orders: number; discounts: number; revenue: number;
};

function PopupStats() {
  const [rows, setRows] = useState<PerformanceRow[]>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    void adminApiPost('popup_performance', {}).then(result => {
      if (!live) return;
      if (result.ok && Array.isArray(result.stats)) setRows(result.stats);
      else setFailed(true);
    });
    return () => { live = false; };
  }, []);
  return <section className="lg:col-span-2 min-w-0 rounded-2xl border border-white/10 bg-[#111115] p-5 space-y-3">
    <h3 className="font-bold text-white">Performa pop-up langganan</h3>
    <p className="text-xs text-zinc-400">Tayangan dan klik hanya mencakup pengguna yang sudah masuk. Konversi dihitung dari pembeli unik dibagi jumlah klik. Pesanan langganan lunas dikaitkan dengan klik terakhir yang sesuai dalam 24 jam sebelum pemesanan. Pendapatan setelah seluruh diskon, sebelum biaya pembayaran.</p>
    {rows?.length ? <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-sm text-right tabular-nums text-zinc-200">
        <thead><tr>{['Kampanye', 'Tayang', 'Klik', 'Konversi', 'Transaksi', 'Total diskon', 'Pendapatan'].map((label) =>
          <th className="first:text-left py-2 pr-5 text-xs text-zinc-400" key={label}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.campaign_id + row.voucher_code} className="border-t border-white/10">
          <th className="text-left pr-5 py-3">{row.voucher_code || row.title}</th>
          <td className="pr-5">{row.views}</td><td className="pr-5">{row.clicks}</td>
          <td className="pr-5">{row.clicks ? (row.buyers / row.clicks).toLocaleString('id-ID', { style: 'percent', maximumFractionDigits: 1 }) : '—'}</td>
          <td className="pr-5">{row.orders}</td>
          <td className="pr-5">Rp{Number(row.discounts).toLocaleString('id-ID')}</td>
          <td className="pr-5">Rp{Number(row.revenue).toLocaleString('id-ID')}</td>
        </tr>)}</tbody>
      </table>
    </div> : <p className="text-sm text-zinc-300">{failed ? 'Gagal memuat laporan.' : rows ? 'Belum ada tayangan.' : 'Memuat laporan…'}</p>}
  </section>;
}
