import React, { useCallback, useEffect, useState } from 'react';
import { PromoPopupManager } from './PromoPopupManager';
import {
  Tag,
  TicketPercent,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  CheckCircle2,
  History,
  Sparkles,
  Copy,
  RefreshCw,
} from 'lucide-react';
import { BentoTile, Button, Badge, Input, Modal } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { adminApiPost, notifyAdminSync, useAdminStore } from '@/stores/admin-store';
import {
  PROMO_PRODUCT_KEYS,
  PROMO_PRODUCT_LABELS,
  DEFAULT_BASE_PRICES,
  normalizePromoCode,
  resolveProductPrice,
  isWithinScheduleWindow,
  type PromoProductKey,
  type PromoPricingMap,
  type PromoPriceOverride,
  type PromoVoucher,
} from '@/lib/promo-engine.mjs';

type PromoSubTab = 'strikethrough' | 'vouchers' | 'history' | 'popup';

interface RedemptionRow {
  id: string;
  voucher_code: string;
  invoice_number: string;
  user_email: string;
  product_key: string;
  original_amount: number;
  discount_amount: number;
  final_amount: number;
  redeemed_at: string;
}

const EMPTY_OVERRIDE: PromoPriceOverride = {
  enabled: false,
  originalPrice: 0,
  salePrice: 0,
  label: '',
  startsAt: null,
  expiresAt: null,
};

const EMPTY_VOUCHER: PromoVoucher = {
  code: '',
  name: '',
  description: '',
  discountType: 'percent',
  discountValue: 15,
  maxDiscountAmount: 50000,
  minOrderAmount: 0,
  applicableProducts: ['all'],
  allowStackingWithPromo: true,
  startsAt: null,
  expiresAt: null,
  quotaTotal: 100,
  quotaUsed: 0,
  oncePerUser: true,
  isActive: true,
  showBanner: false,
  bannerText: '',
};

function toLocalDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalDateTimeInput(val: string): string | null {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function formatRupiah(amount: number): string {
  return `Rp ${Math.max(0, Math.round(amount || 0)).toLocaleString('id-ID')}`;
}

function generateRandomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `FXP${suffix}`;
}

function getVoucherStatus(v: PromoVoucher): { label: string; variant: 'emerald' | 'amber' | 'zinc' | 'red' } {
  if (!v.isActive) return { label: 'Nonaktif', variant: 'zinc' };
  const now = Date.now();
  if (v.startsAt && Date.parse(v.startsAt) > now) return { label: 'Terjadwal', variant: 'amber' };
  if (v.expiresAt && Date.parse(v.expiresAt) <= now) return { label: 'Kedaluwarsa', variant: 'red' };
  if (v.quotaTotal !== null && v.quotaUsed >= v.quotaTotal) return { label: 'Habis', variant: 'red' };
  if (v.quotaTotal !== null && v.quotaUsed + (v.reservedCount || 0) >= v.quotaTotal) return { label: 'Dipesan', variant: 'amber' };
  if (!isWithinScheduleWindow(v, now)) return { label: 'Tidak Aktif', variant: 'zinc' };
  return { label: 'Aktif', variant: 'emerald' };
}

export const PromoVoucherManager: React.FC = () => {
  const { showToast } = useToast();
  const settings = useAdminStore((s) => s.settings);
  const pricingConfig = {
    proPriceMonthly: settings.proPriceMonthly || DEFAULT_BASE_PRICES.pro_monthly,
    proPriceYearly: settings.proPriceYearly || DEFAULT_BASE_PRICES.pro_yearly,
    studioPriceMonthly: settings.studioPriceMonthly || DEFAULT_BASE_PRICES.studio_monthly,
    studioPriceYearly: settings.studioPriceYearly || DEFAULT_BASE_PRICES.studio_yearly,
  };

  const [subTab, setSubTab] = useState<PromoSubTab>('strikethrough');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingPricing, setSavingPricing] = useState(false);

  const [promoPricing, setPromoPricing] = useState<PromoPricingMap>({});
  const [vouchers, setVouchers] = useState<PromoVoucher[]>([]);
  const [redemptions, setRedemptions] = useState<RedemptionRow[]>([]);

  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [editingVoucherId, setEditingVoucherId] = useState<string | null>(null);
  const [voucherForm, setVoucherForm] = useState<PromoVoucher>(EMPTY_VOUCHER);
  const [savingVoucher, setSavingVoucher] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const res = await adminApiPost('list_promos', {});
    if (res.ok) {
      setPromoPricing(res.promoPricing || {});
      setVouchers(Array.isArray(res.vouchers) ? res.vouchers : []);
      setRedemptions(Array.isArray(res.redemptions) ? res.redemptions : []);
    } else {
      setLoadError(res.message || res.error || 'Gagal memuat data promo dan voucher.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const updateOverride = (key: PromoProductKey, patch: Partial<PromoPriceOverride>) => {
    setPromoPricing((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] || EMPTY_OVERRIDE),
        ...patch,
      },
    }));
  };

  const handleResetOverride = (key: PromoProductKey) => {
    setPromoPricing((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSavePromoPricing = async () => {
    setSavingPricing(true);
    const res = await adminApiPost('save_promo_pricing', { promoPricing });
    setSavingPricing(false);
    if (!res.ok) {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan Harga Coret',
        message: res.message || res.error || 'Terjadi kesalahan saat menyimpan ke server.',
      });
      return;
    }
    notifyAdminSync('promo_pricing');
    showToast({
      type: 'success',
      title: 'Harga Coret Tersimpan & Real-Time',
      message: 'Perubahan harga coret langsung diterapkan di halaman Pricing, Landing Page, dan Checkout.',
    });
  };

  const openCreateVoucher = () => {
    setEditingVoucherId(null);
    setVoucherForm({ ...EMPTY_VOUCHER, code: '' });
    setVoucherModalOpen(true);
  };

  const openEditVoucher = (v: PromoVoucher) => {
    setEditingVoucherId(v.id || null);
    setVoucherForm({
      ...v,
      bannerText: v.bannerText || '',
      maxDiscountAmount: v.maxDiscountAmount ?? null,
      quotaTotal: v.quotaTotal ?? null,
    });
    setVoucherModalOpen(true);
  };

  const toggleProductScope = (key: 'all' | PromoProductKey) => {
    setVoucherForm((prev) => {
      if (key === 'all') return { ...prev, applicableProducts: ['all'] };
      const current = prev.applicableProducts.filter((p) => p !== 'all');
      const exists = current.includes(key);
      const next = exists ? current.filter((p) => p !== key) : [...current, key];
      return { ...prev, applicableProducts: next.length > 0 ? next : ['all'] };
    });
  };

  const handleSaveVoucher = async () => {
    const cleanCode = normalizePromoCode(voucherForm.code);
    if (!cleanCode) {
      showToast({ type: 'error', title: 'Kode Wajib Diisi', message: 'Masukkan kode voucher (min. 3 karakter).' });
      return;
    }
    setSavingVoucher(true);
    const action = editingVoucherId ? 'update_voucher' : 'create_voucher';
    const res = await adminApiPost(action, {
      ...voucherForm,
      id: editingVoucherId || undefined,
      code: cleanCode,
    });
    setSavingVoucher(false);
    if (!res.ok) {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan Voucher',
        message: res.message || res.error || 'Periksa kembali isian voucher.',
      });
      return;
    }
    notifyAdminSync('promo_vouchers');
    setVoucherModalOpen(false);
    showToast({
      type: 'success',
      title: editingVoucherId ? 'Voucher Diperbarui' : 'Voucher Dibuat',
      message: `Voucher ${cleanCode} aktif secara real-time di sistem checkout.`,
    });
    void fetchAll();
  };

  const handleToggleVoucher = async (v: PromoVoucher) => {
    if (!v.id) return;
    const res = await adminApiPost('toggle_voucher', { id: v.id, isActive: !v.isActive });
    if (!res.ok) {
      showToast({ type: 'error', title: 'Gagal Mengubah Status', message: res.message || res.error || '' });
      return;
    }
    notifyAdminSync('promo_vouchers');
    setVouchers((prev) => prev.map((row) => (row.id === v.id ? { ...row, isActive: !v.isActive } : row)));
  };

  const handleDeleteVoucher = async (v: PromoVoucher) => {
    if (!v.id) return;
    const ok = window.confirm(`Hapus voucher "${v.code}" secara permanen?`);
    if (!ok) return;
    const res = await adminApiPost('delete_voucher', { id: v.id });
    if (!res.ok) {
      showToast({ type: 'error', title: 'Gagal Menghapus', message: res.message || res.error || '' });
      return;
    }
    notifyAdminSync('promo_vouchers');
    setVouchers((prev) => prev.filter((row) => row.id !== v.id));
    showToast({ type: 'success', title: 'Voucher Dihapus', message: `Voucher ${v.code} telah dihapus.` });
  };

  const activeStrikethroughCount = PROMO_PRODUCT_KEYS.filter((k) => {
    const resolved = resolveProductPrice({ productKey: k, pricingConfig, promoPricing });
    return resolved.hasStrikethrough;
  }).length;
  const activeVoucherCount = vouchers.filter((v) => getVoucherStatus(v).label === 'Aktif').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setSubTab('strikethrough')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors border ${
              subTab === 'strikethrough'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-[#111115] text-zinc-400 hover:text-white border-white/10'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            Harga Coret ({activeStrikethroughCount}/{PROMO_PRODUCT_KEYS.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('vouchers')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors border ${
              subTab === 'vouchers'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-[#111115] text-zinc-400 hover:text-white border-white/10'
            }`}
          >
            <TicketPercent className="w-3.5 h-3.5" />
            Kode Voucher ({activeVoucherCount} Aktif)
          </button>
          <button type="button" onClick={() => setSubTab('popup')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer border ${subTab === 'popup' ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'bg-[#111115] text-zinc-400 hover:text-white border-white/10'}`}>
            <Sparkles className="w-3.5 h-3.5" /> Banner Popup
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors border ${
              subTab === 'history'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                : 'bg-[#111115] text-zinc-400 hover:text-white border-white/10'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Reservasi & Penukaran ({redemptions.length})
          </button>
        </div>

        <Button variant="secondary" size="sm" onClick={fetchAll} icon={<RefreshCw className="w-3.5 h-3.5" />}>
          Muat Ulang
        </Button>
      </div>

      {loadError && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-200">
          {loadError}
        </div>
      )}

      {loading ? (
        <BentoTile className="p-8 bg-[#111115] border-white/10 text-center text-xs text-zinc-400">
          Memuat konfigurasi promo &amp; voucher...
        </BentoTile>
      ) : subTab === 'popup' ? (
        <PromoPopupManager vouchers={vouchers} />
      ) : subTab === 'strikethrough' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {PROMO_PRODUCT_KEYS.map((key) => {
              const entry = promoPricing[key] || EMPTY_OVERRIDE;
              const preview = resolveProductPrice({ productKey: key, pricingConfig, promoPricing });
              return (
                <BentoTile key={key} className="p-5 space-y-4 bg-[#111115] border-white/10">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-white">{PROMO_PRODUCT_LABELS[key]}</h4>
                        {preview.hasStrikethrough ? (
                          <Badge variant="emerald">Aktif −{preview.promoDiscountPct}%</Badge>
                        ) : (
                          <Badge variant="zinc">Normal</Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                        Harga dasar sistem: {formatRupiah(preview.basePrice)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(entry.enabled)}
                          onChange={(e) => updateOverride(key, { enabled: e.target.checked })}
                          className="accent-amber-400"
                        />
                        Aktif
                      </label>
                      <button
                        type="button"
                        onClick={() => handleResetOverride(key)}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                        title="Hapus / Reset promo"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Harga Coret / Normal (Rp)"
                      type="number"
                      value={entry.originalPrice ? String(entry.originalPrice) : ''}
                      placeholder={`Contoh: ${Math.round(preview.basePrice * 1.4)}`}
                      onChange={(e) =>
                        updateOverride(key, { originalPrice: parseInt(e.target.value, 10) || 0 })
                      }
                    />
                    <Input
                      label="Harga Jual Promo (Rp, opsional)"
                      type="number"
                      value={entry.salePrice ? String(entry.salePrice) : ''}
                      placeholder={`Default: ${preview.basePrice}`}
                      onChange={(e) =>
                        updateOverride(key, { salePrice: parseInt(e.target.value, 10) || 0 })
                      }
                    />
                  </div>

                  <Input
                    label="Label Badge Promo (opsional)"
                    value={entry.label || ''}
                    placeholder="Contoh: Promo Tahun Baru, Hemat 30%"
                    onChange={(e) => updateOverride(key, { label: e.target.value })}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Mulai (opsional)"
                      type="datetime-local"
                      value={toLocalDateTimeInput(entry.startsAt)}
                      onChange={(e) => updateOverride(key, { startsAt: fromLocalDateTimeInput(e.target.value) })}
                    />
                    <Input
                      label="Berakhir (opsional)"
                      type="datetime-local"
                      value={toLocalDateTimeInput(entry.expiresAt)}
                      onChange={(e) => updateOverride(key, { expiresAt: fromLocalDateTimeInput(e.target.value) })}
                    />
                  </div>

                  <div className="rounded-xl bg-black/30 border border-white/5 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="text-zinc-400">Preview Tampilan:</span>
                    <div className="flex items-center gap-2">
                      {preview.promoLabel && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold text-[10px]">
                          {preview.promoLabel}
                        </span>
                      )}
                      {preview.hasStrikethrough && (
                        <span className="line-through text-zinc-500">{formatRupiah(preview.originalPrice)}</span>
                      )}
                      <span className="font-bold text-white">{formatRupiah(preview.salePrice)}</span>
                    </div>
                  </div>
                </BentoTile>
              );
            })}
          </div>

          <div className="flex justify-end">
            <Button
              variant="primary"
              size="md"
              loading={savingPricing}
              icon={<CheckCircle2 className="w-4 h-4 text-black" />}
              onClick={handleSavePromoPricing}
            >
              Simpan Semua Harga Coret
            </Button>
          </div>
        </div>
      ) : subTab === 'vouchers' ? (
        <BentoTile className="p-5 sm:p-6 space-y-5 bg-[#111115] border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white">Kelola Kode Voucher</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Voucher divalidasi 100% di server saat checkout Duitku &amp; dipotong kuotanya atomik saat lunas.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-4 h-4 text-black" />}
              onClick={openCreateVoucher}
            >
              Tambah Voucher
            </Button>
          </div>

          {vouchers.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-400 border border-dashed border-white/10 rounded-xl">
              Belum ada kode voucher. Klik <strong>Tambah Voucher</strong> untuk membuat promo pertama.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-400 uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 pr-3">Kode</th>
                    <th className="py-2.5 pr-3">Diskon</th>
                    <th className="py-2.5 pr-3">Paket</th>
                    <th className="py-2.5 pr-3">Kuota</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {vouchers.map((v) => {
                    const st = getVoucherStatus(v);
                    return (
                      <tr key={v.id || v.code} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-3 align-top">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-amber-300">{v.code}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(v.code);
                                showToast({ type: 'success', title: 'Disalin', message: v.code });
                              }}
                              className="text-zinc-500 hover:text-white cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            {v.showBanner && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px]">
                                <Sparkles className="w-2.5 h-2.5" /> Banner · {v.popupPriority ?? 0}
                              </span>
                            )}
                          </div>
                          <p className="text-zinc-400 mt-0.5">{v.name}</p>
                        </td>
                        <td className="py-3 pr-3 align-top tabular-nums text-white font-semibold">
                          {v.discountType === 'percent' ? `${v.discountValue}%` : formatRupiah(v.discountValue)}
                          {v.maxDiscountAmount ? (
                            <div className="text-[10px] text-zinc-400 font-normal">
                              Maks. {formatRupiah(v.maxDiscountAmount)}
                            </div>
                          ) : null}
                          {v.minOrderAmount > 0 ? (
                            <div className="text-[10px] text-zinc-400 font-normal">
                              Min. {formatRupiah(v.minOrderAmount)}
                            </div>
                          ) : null}
                        </td>
                        <td className="py-3 pr-3 align-top text-zinc-300">
                          {v.applicableProducts.includes('all')
                            ? 'Semua Paket'
                            : v.applicableProducts.map((k) => (k === 'all' ? 'Semua Paket' : PROMO_PRODUCT_LABELS[k] || k)).join(', ')}
                          <div className="text-[10px] text-zinc-500 mt-0.5">
                            {v.allowStackingWithPromo ? 'Boleh gabung harga coret' : 'Tidak gabung harga coret'}
                            {v.oncePerUser ? ' · 1x/user' : ''}
                          </div>
                        </td>
                        <td className="py-3 pr-3 align-top tabular-nums text-zinc-200">
                          {v.quotaUsed} / {v.quotaTotal ?? '∞'}
                          <div className="text-[11px] text-zinc-400">{v.reservedCount || 0} dipesan</div>
                        </td>
                        <td className="py-3 pr-3 align-top">
                          <Badge variant={st.variant}>{st.label}</Badge>
                        </td>
                        <td className="py-3 text-right align-top">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleVoucher(v)}
                              className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 text-[11px] cursor-pointer"
                            >
                              {v.isActive ? 'Matikan' : 'Aktifkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditVoucher(v)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteVoucher(v)}
                              className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </BentoTile>
      ) : (
        <BentoTile className="p-5 sm:p-6 space-y-4 bg-[#111115] border-white/10">
          <VoucherReservations refresh={fetchAll} />
          <h3 className="text-sm font-bold text-white">Riwayat Penukaran Voucher Terbaru</h3>
          {redemptions.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">Belum ada penukaran voucher yang tercatat.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left tabular-nums">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-400 uppercase tracking-wider text-[10px]">
                    <th className="py-2 pr-3">Waktu</th>
                    <th className="py-2 pr-3">Kode</th>
                    <th className="py-2 pr-3">Invoice</th>
                    <th className="py-2 pr-3">Email</th>
                    <th className="py-2 pr-3">Diskon</th>
                    <th className="py-2 text-right">Total Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {redemptions.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3 text-zinc-400 whitespace-nowrap">
                        {new Date(r.redeemed_at).toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-amber-300">{r.voucher_code}</td>
                      <td className="py-2.5 pr-3 font-mono text-zinc-300">{r.invoice_number}</td>
                      <td className="py-2.5 pr-3 text-zinc-300">{r.user_email}</td>
                      <td className="py-2.5 pr-3 text-emerald-300">−{formatRupiah(r.discount_amount)}</td>
                      <td className="py-2.5 text-right font-semibold text-white">{formatRupiah(r.final_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </BentoTile>
      )}

      <Modal
        isOpen={voucherModalOpen}
        onClose={() => setVoucherModalOpen(false)}
        title={editingVoucherId ? `Edit Voucher ${voucherForm.code}` : 'Tambah Kode Voucher Baru'}
        subtitle="Perubahan langsung aktif di sistem checkout Duitku dan halaman Pricing."
        maxWidth="2xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <Input
                label="Kode Voucher *"
                value={voucherForm.code}
                placeholder="HEMAT20"
                onChange={(e) => setVoucherForm({ ...voucherForm, code: normalizePromoCode(e.target.value) })}
              />
            </div>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setVoucherForm({ ...voucherForm, code: generateRandomCode() })}
            >
              Buat Acak
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Nama Promo"
              value={voucherForm.name}
              placeholder="Diskon Peluncuran Tahun Baru"
              onChange={(e) => setVoucherForm({ ...voucherForm, name: e.target.value })}
            />
            <Input
              label="Deskripsi (opsional)"
              value={voucherForm.description}
              placeholder="Potongan 20% untuk semua paket"
              onChange={(e) => setVoucherForm({ ...voucherForm, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-medium text-zinc-300 block mb-1.5">Tipe Diskon</label>
              <select
                value={voucherForm.discountType}
                onChange={(e) =>
                  setVoucherForm({ ...voucherForm, discountType: e.target.value as 'percent' | 'fixed' })
                }
                className="w-full h-10 px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white"
              >
                <option value="percent" className="bg-zinc-900">Persen (%)</option>
                <option value="fixed" className="bg-zinc-900">Nominal (Rp)</option>
              </select>
            </div>
            <Input
              label={voucherForm.discountType === 'percent' ? 'Nilai (%)' : 'Nilai (Rp)'}
              type="number"
              value={String(voucherForm.discountValue || '')}
              onChange={(e) =>
                setVoucherForm({ ...voucherForm, discountValue: parseInt(e.target.value, 10) || 0 })
              }
            />
            <Input
              label="Maks. Potongan (Rp)"
              type="number"
              value={voucherForm.maxDiscountAmount ? String(voucherForm.maxDiscountAmount) : ''}
              placeholder="Tanpa batas"
              onChange={(e) =>
                setVoucherForm({
                  ...voucherForm,
                  maxDiscountAmount: parseInt(e.target.value, 10) || null,
                })
              }
            />
            <Input
              label="Min. Transaksi (Rp)"
              type="number"
              value={voucherForm.minOrderAmount ? String(voucherForm.minOrderAmount) : ''}
              placeholder="0"
              onChange={(e) =>
                setVoucherForm({
                  ...voucherForm,
                  minOrderAmount: parseInt(e.target.value, 10) || 0,
                })
              }
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-zinc-300 block">Target Paket yang Berlaku</label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => toggleProductScope('all')}
                className={`px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                  voucherForm.applicableProducts.includes('all')
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-200 font-semibold'
                    : 'bg-white/5 border-white/10 text-zinc-400'
                }`}
              >
                Semua Paket
              </button>
              {PROMO_PRODUCT_KEYS.map((pk) => {
                const selected =
                  !voucherForm.applicableProducts.includes('all') &&
                  voucherForm.applicableProducts.includes(pk);
                return (
                  <button
                    key={pk}
                    type="button"
                    onClick={() => toggleProductScope(pk)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                      selected
                        ? 'bg-amber-500/20 border-amber-500/40 text-amber-200 font-semibold'
                        : 'bg-white/5 border-white/10 text-zinc-400'
                    }`}
                  >
                    {PROMO_PRODUCT_LABELS[pk]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Kuota Total (kosong = ∞)"
              type="number"
              value={voucherForm.quotaTotal ? String(voucherForm.quotaTotal) : ''}
              placeholder="Tanpa batas"
              onChange={(e) =>
                setVoucherForm({ ...voucherForm, quotaTotal: parseInt(e.target.value, 10) || null })
              }
            />
            <Input
              label="Mulai Berlaku (opsional)"
              type="datetime-local"
              value={toLocalDateTimeInput(voucherForm.startsAt)}
              onChange={(e) =>
                setVoucherForm({ ...voucherForm, startsAt: fromLocalDateTimeInput(e.target.value) })
              }
            />
            <Input
              label="Berakhir (opsional)"
              type="datetime-local"
              value={toLocalDateTimeInput(voucherForm.expiresAt)}
              onChange={(e) =>
                setVoucherForm({ ...voucherForm, expiresAt: fromLocalDateTimeInput(e.target.value) })
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-zinc-200 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={voucherForm.allowStackingWithPromo}
                onChange={(e) =>
                  setVoucherForm({ ...voucherForm, allowStackingWithPromo: e.target.checked })
                }
                className="accent-amber-400"
              />
              Boleh digabung dengan promo harga coret
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={voucherForm.oncePerUser}
                onChange={(e) => setVoucherForm({ ...voucherForm, oncePerUser: e.target.checked })}
                className="accent-amber-400"
              />
              Maksimal 1x pakai per user / email
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={voucherForm.isActive}
                onChange={(e) => setVoucherForm({ ...voucherForm, isActive: e.target.checked })}
                className="accent-amber-400"
              />
              Voucher Aktif
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={voucherForm.showBanner}
                onChange={(e) => setVoucherForm({ ...voucherForm, showBanner: e.target.checked })}
                className="accent-amber-400"
              />
              Tampilkan banner di halaman harga dan pop-up langganan
            </label>
          </div>

          {voucherForm.showBanner && <>
            <Input label="Prioritas pop-up (0–999)" type="number" min={0} max={999}
              value={voucherForm.popupPriority ?? 0}
              onChange={e => setVoucherForm({ ...voucherForm, popupPriority: Math.min(999, Math.max(0, Math.trunc(Number(e.target.value)))) })} />
            <p className="text-xs text-zinc-400">Angka tertinggi tampil lebih dulu. Jika sama, voucher yang berakhir lebih awal didahulukan. Voucher khusus top-up tidak memicu pop-up.</p>
          </>}
          {voucherForm.showBanner && (
            <Input
              label="Teks Banner Publik"
              value={voucherForm.bannerText || ''}
              placeholder="Contoh: Gunakan kode HEMAT20 untuk diskon 20% semua paket!"
              onChange={(e) => setVoucherForm({ ...voucherForm, bannerText: e.target.value })}
            />
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-white/10">
            <Button variant="secondary" size="sm" onClick={() => setVoucherModalOpen(false)}>
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={savingVoucher}
              onClick={handleSaveVoucher}
            >
              {editingVoucherId ? 'Simpan Perubahan' : 'Simpan Voucher'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

interface HeldOrder {
  invoice_number: string; user_email: string; product_key: string; voucher_code: string;
  total_amount: number; voucher_channel: string; voucher_state: string; voucher_deadline: string;
}

function VoucherReservations({ refresh }: { refresh: () => Promise<void> }) {
  const [orders, setOrders] = useState<HeldOrder[]>([]);
  const [filter, setFilter] = useState('');
  const [status, setStatus] = useState('');
  const { showToast } = useToast();
  const load = useCallback(async (invoice: string) => {
    setStatus('Memuat…');
    const result = await adminApiPost('voucher_reservations', { invoice });
    setOrders(result.orders || []);
    setStatus(result.ok ? '' : 'Gagal memuat reservasi.');
  }, []);
  useEffect(() => { void load(''); }, [load]);
  const verify = async (order: HeldOrder) => {
    const amount = window.prompt('Pastikan dana sudah masuk. Ketik nominal sesuai mutasi bank tanpa pemisah untuk ' + order.invoice_number +
      '. Ini hanya mencatat pembayaran dan voucher. Aktivasi paket atau kredit tetap dilakukan terpisah.');
    if (!amount) return;
    if (!/^\d+$/.test(amount) || Number(amount) !== order.total_amount) {
      setStatus('Nominal tidak cocok. Pembayaran belum dicatat.');
      return;
    }
    const result = await adminApiPost('verify_voucher_transfer', { invoice: order.invoice_number, amount: Number(amount) });
    if (!result.ok) { setStatus(result.message || 'Gagal memverifikasi transfer.'); return; }
    showToast({ type: 'success', title: 'Transfer tercatat', message: 'Periksa status aktivasi sebelum memberikan paket atau kredit.' });
    await refresh();
  };
  return <section className="space-y-3 border-b border-white/10 pb-5">
    <h3 className="text-sm font-bold text-white">Reservasi voucher dan pembayaran terlambat</h3>
    <p className="text-xs text-zinc-400">Cocokkan bukti dengan mutasi bank dan nomor tagihan. Konfirmasi hanya mencatat transfer dan pemakaian voucher. Aktivasi manual tetap terpisah. Maksimal 100 tagihan terbaru.</p>
    <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); void load(filter.trim()); }}>
      <input aria-label="Nomor tagihan" placeholder="Nomor tagihan lengkap" className="rounded-lg border border-white/20 bg-transparent px-3 text-sm text-white"
        value={filter} onChange={e => setFilter(e.target.value)} />
      <Button type="submit" variant="secondary" size="sm">Cari</Button>
    </form>
    {status && <p role="status" className="text-xs text-amber-300">{status}</p>}
    <div className="max-h-96 overflow-auto divide-y divide-white/10">
      {orders.map(row => <div key={row.invoice_number} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs text-zinc-300">
        <div className="break-all">
          <strong className="text-white">{row.invoice_number} · {formatRupiah(row.total_amount)}</strong>
          <p>{row.user_email} · {row.product_key} · {row.voucher_code} · {row.voucher_channel}</p>
          <p className="text-amber-300">{row.voucher_state === 'review' ? 'Lunas di luar alokasi kuota. Periksa biaya diskon.' :
            'Batas pembayaran ' + new Date(row.voucher_deadline).toLocaleString('id-ID', { timeZone:'Asia/Jakarta' }) + ' WIB'}</p>
        </div>
        {row.voucher_channel === 'manual' && row.voucher_state === 'held' &&
          <Button size="sm" variant="secondary" onClick={() => verify(row)}>Konfirmasi transfer</Button>}
      </div>)}
    </div>
  </section>;
}
