import React, { useState, useEffect, useCallback } from 'react';
import { KeyRound, ShieldCheck, Trash2, RefreshCw, History, AlertTriangle } from 'lucide-react';
import {
  useAdminStore,
  type PlatformLlmKeySlot,
  type PlatformLlmKeySlotStatus,
  type PlatformLlmAuditEntry,
  type PlatformLlmKeysStatusResponse,
} from '@/stores/admin-store';

function formatSourceLabel(source?: string): string {
  switch (source) {
    case 'admin_primary':
      return 'Panel Admin (OpenAI Utama)';
    case 'admin_image':
      return 'Panel Admin (OpenAI Gambar)';
    case 'admin_gemini':
      return 'Panel Admin (Gemini AI Studio)';
    case 'admin_resend':
      return 'Panel Admin (Resend Email)';
    case 'server_env':
      return 'Vercel';
    case 'server_gemini_env':
      return 'Vercel env GEMINI_API_KEY';
    case 'server_resend_env':
      return 'Vercel env RESEND_API_KEY';
    default:
      return 'Belum diatur';
  }
}

function formatDateId(iso?: string | null): string {
  if (!iso) return 'Belum pernah';
  try {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(iso);
  }
}

const SLOT_LABELS: Record<
  PlatformLlmKeySlot,
  { title: string; subtitle: string; fieldLabel: string; placeholder: string }
> = {
  gemini: {
    title: 'Kunci API Google Gemini / AI Studio (AQ. atau AIza...)',
    subtitle:
      'Aktif penuh untuk Generate Ide, Storyboard, AI Vision & Gambar saat Model Utama memilih Google Gemini.',
    fieldLabel: 'Google Gemini API Key (write-only)',
    placeholder: 'AQ. atau AIza...',
  },
  primary: {
    title: 'Kunci Utama OpenAI — Teks, Ide, Storyboard, Vision (sk-...)',
    subtitle:
      'Dipakai utama saat memilih model OpenAI (GPT-6.1 Terra / GPT-4o / o3) dan cadangan gambar bila slot Gambar kosong.',
    fieldLabel: 'OpenAI API Key (write-only)',
    placeholder: 'sk-proj-...',
  },
  image: {
    title: 'Kunci Khusus Generate Gambar (Universal · OpenAI / Gemini)',
    subtitle:
      'Universal untuk Render Storyboard, Outfit 3QV, Packshot, dan AI Image Tools. Mendukung OpenAI ("sk-...") atau Google Gemini ("AQ." / "AIza...").',
    fieldLabel: 'Image Generation API Key (write-only)',
    placeholder: 'sk-proj-..., AQ., atau AIza...',
  },
  resend: {
    title: 'Kunci API Email Resend — Notifikasi Persetujuan Aktivasi Manual (re_...)',
    subtitle:
      'Digunakan mengirim email resmi persetujuan paket saat Admin mengaktifkan langganan user secara manual.',
    fieldLabel: 'Resend API Key (write-only)',
    placeholder: 're_...',
  },
};

const actions = { save: 'Ganti API Key', test: 'Tes Koneksi', sync: 'Sinkronkan Ulang', delete: 'Hapus' };
const auditLabels = {
  ...actions,
  save: 'Simpan',
  rejected: 'Ditolak',
  pending: 'Tertunda',
  deployed: 'Redeploy dimulai',
};
const deployLabels: Record<string, string> = {
  ready: 'Selesai',
  building: 'Diproses',
  failed: 'Gagal',
  pending: 'Tertunda',
  unknown: 'Belum terverifikasi',
};

const providerReasons: Record<string, string> = {
  OPENAI_QUOTA_EXHAUSTED:
    'OpenAI menolak permintaan karena kuota. Saldo USD bisa tetap tersedia. Periksa batas penggunaan organisasi.',
  OPENAI_BILLING_LIMIT:
    'OpenAI melaporkan batas pengeluaran atau penggunaan. Periksa batas di halaman Limits.',
  OPENAI_BILLING_INACTIVE: 'OpenAI melaporkan penagihan belum aktif. Periksa status penagihan organisasi.',
  OPENAI_RATE_LIMITED: 'Batas laju permintaan atau token tercapai. Tunggu sebelum mencoba kembali.',
  OPENAI_429_UNKNOWN: 'OpenAI membatasi permintaan tanpa alasan yang dapat dikenali.',
};

function ProviderReport({ item }: { item: PlatformLlmKeySlotStatus }) {
  const reason = providerReasons[item.lastStatus || ''];
  if (!reason) return null;
  const info = item.lastDiagnostic;
  const lines = [
    'POST /v1/chat/completions · HTTP 429',
    item.lastUsedAt && `UTC · ${item.lastUsedAt}`,
    info?.model && `Model · ${info.model}`,
    info?.code && `Code · ${info.code}`,
    info?.type && `Type · ${info.type}`,
    info?.organization && `Organisasi · …${info.organization}`,
    info?.project && `Proyek · …${info.project}`,
    info?.requestId && `X-Request-ID · ${info.requestId}`,
    info?.clientRequestId && `X-Client-Request-Id · ${info.clientRequestId}`,
  ]
    .filter(Boolean)
    .join('\n');
  return (
    <div className="min-w-0 space-y-2 rounded-lg border border-amber-400/25 bg-amber-400/5 p-3 text-xs text-amber-100">
      <p>
        {reason} {info?.retrySeconds ? `Coba lagi setelah ${info.retrySeconds} detik.` : ''}
      </p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 underline">
        <a
          href="https://platform.openai.com/settings/organization/limits"
          target="_blank"
          rel="noopener noreferrer"
        >
          Limits OpenAI
        </a>
        <a
          href="https://platform.openai.com/settings/organization/billing/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Billing OpenAI
        </a>
      </div>
      {info ? (
        <details>
          <summary className="cursor-pointer font-medium">Detail untuk dukungan OpenAI</summary>
          <pre className="my-2 select-all whitespace-pre-wrap break-all text-[11px] leading-5 text-zinc-200">
            {lines}
          </pre>
          <a className="underline" href="https://help.openai.com/" target="_blank" rel="noopener noreferrer">
            Hubungi dukungan OpenAI
          </a>
        </details>
      ) : (
        <p>ID permintaan belum tercatat untuk kejadian ini.</p>
      )}
    </div>
  );
}

function SyncDetails({ item }: { item: PlatformLlmKeySlotStatus }) {
  const sync = item.sync;
  return (
    <div className="space-y-1 text-[11px] text-zinc-300">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <span>Supabase · {item.configured ? 'Tersimpan' : sync?.removed ? 'Dihapus' : 'Kosong'}</span>
        {['Production', 'Preview', 'Development'].map((label) => {
          const value = sync?.targets?.[label.toLowerCase()];
          return (
            <span
              key={label}
              className={
                value === 'ok' ? 'text-emerald-300' : value === 'failed' ? 'text-red-300' : 'text-zinc-400'
              }
            >
              {label} ·{' '}
              {value === 'ok'
                ? sync?.removed
                  ? 'Dihapus'
                  : 'Diperbarui'
                : value === 'failed'
                  ? 'Gagal'
                  : sync?.deployment
                    ? 'Tertunda'
                    : 'Belum diperiksa'}
            </span>
          );
        })}
      </div>
      {sync?.check && (
        <p className={sync.check.ok ? 'text-zinc-300' : 'text-amber-300'}>
          {formatDateId(sync.checkedAt)} · {sync.check.message}
          {sync.check.organization && <span> · Organisasi …{sync.check.organization}</span>}
          {sync.check.project && <span> · Proyek …{sync.check.project}</span>}
        </p>
      )}
      {sync?.deployment && (
        <p>
          Redeploy · {deployLabels[sync.deployment]} ·{' '}
          {sync.live ? 'Produksi sesuai' : 'Produksi belum sesuai'}
        </p>
      )}
      {sync?.reason && <p className="text-amber-300">{sync.reason}</p>}
    </div>
  );
}

export const PlatformLlmKeyManager: React.FC = () => {
  const fetchPlatformLlmKeys = useAdminStore((s) => s.fetchPlatformLlmKeys);
  const manageKey = useAdminStore((s) => s.managePlatformLlmKey);
  const [status, setStatus] = useState<PlatformLlmKeysStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<{ slot: PlatformLlmKeySlot; action: keyof typeof actions } | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [reauthPinInput, setReauthPinInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchPlatformLlmKeys();
      if (res?.ok) {
        setStatus(res);
      } else if (res?.message || res?.error) {
        setFeedback({ type: 'error', text: res.message || res.error || 'Gagal memuat status kunci API.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Gagal memuat status kunci API dari server.' });
    } finally {
      setLoading(false);
    }
  }, [fetchPlatformLlmKeys]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadStatus(), 0);
    return () => window.clearTimeout(timer);
  }, [loadStatus]);

  const openForm = (next: typeof form) => {
    setForm(next);
    setApiKeyInput('');
    setReauthPinInput('');
    setFeedback(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const result = await manageKey(form.action, form.slot, reauthPinInput.trim(), apiKeyInput.trim());
      setFeedback({
        type: result.ok && !result.partial ? 'success' : 'error',
        text: result.message || result.error || 'Periksa kembali status kunci.',
      });
      if (result.ok) setForm(null);
    } finally {
      setApiKeyInput('');
      setReauthPinInput('');
      await loadStatus();
      setSubmitting(false);
    }
  };

  const rawSlots: PlatformLlmKeySlotStatus[] = status?.slots || [
    {
      slot: 'gemini',
      configured: false,
      maskedSuffix: '',
      fingerprint: '',
      updatedAt: null,
      lastUsedAt: null,
      lastStatus: null,
      decryptable: false,
    },
    {
      slot: 'primary',
      configured: false,
      maskedSuffix: '',
      fingerprint: '',
      updatedAt: null,
      lastUsedAt: null,
      lastStatus: null,
      decryptable: false,
    },
    {
      slot: 'image',
      configured: false,
      maskedSuffix: '',
      fingerprint: '',
      updatedAt: null,
      lastUsedAt: null,
      lastStatus: null,
      decryptable: false,
    },
    {
      slot: 'resend',
      configured: false,
      maskedSuffix: '',
      fingerprint: '',
      updatedAt: null,
      lastUsedAt: null,
      lastStatus: null,
      decryptable: false,
    },
  ];
  const slotOrder: PlatformLlmKeySlot[] = ['gemini', 'primary', 'image', 'resend'];
  const slotsList: PlatformLlmKeySlotStatus[] = slotOrder.map(
    (s) =>
      rawSlots.find((item) => item.slot === s) || {
        slot: s,
        configured: false,
        maskedSuffix: '',
        fingerprint: '',
        updatedAt: null,
        lastUsedAt: null,
        lastStatus: null,
        decryptable: false,
      },
  );
  const auditList: PlatformLlmAuditEntry[] = status?.audit || [];

  return (
    <div className="p-4 rounded-xl bg-zinc-950/70 border border-white/10 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <KeyRound className="w-4 h-4 text-cyan-400 shrink-0" />
            <h4 className="text-sm font-semibold text-zinc-100">
              Brankas Kunci API LLM &amp; Email (OpenAI, Gemini Free, Resend)
            </h4>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              AES-256-GCM Envelope · Write-only · Re-auth PIN
            </span>
          </div>
          <p className="text-xs text-zinc-300">
            {status &&
              (status.syncReady
                ? 'Sinkronisasi Vercel dikonfigurasi.'
                : 'Sinkronisasi tertunda. Atur FIXPROM_VERCEL_TOKEN di Production lalu redeploy.')}
          </p>
          <p className="text-[11px] text-zinc-400">
            Perubahan berlaku di Supabase dan tiga lingkungan Vercel. Hanya Production yang otomatis dibangun
            ulang. Anggota tim dengan akses Development dapat membaca kunci. Tes koneksi memeriksa akses,
            tanpa membuat konten atau mengirim email. Daftar model tidak menjamin saldo API tersedia.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadStatus()}
          disabled={loading}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 hover:border-white/20 text-xs text-zinc-300 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Muat Ulang Status
        </button>
      </div>

      {status && status.masterKeyConfigured === false && (
        <div className="p-3 rounded-xl bg-red-950/35 border border-red-500/40 text-xs text-red-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>
            <code className="font-mono text-red-100">PLATFORM_LLM_MASTER_KEY</code> belum diatur di Vercel.
            Penyimpanan kunci dinonaktifkan; sistem memakai env{' '}
            <code className="font-mono text-red-100">OPENAI_API_KEY</code>.
          </span>
        </div>
      )}

      {status?.activeSource && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-lg bg-zinc-900/90 border border-white/10 text-zinc-300">
            OpenAI Teks:{' '}
            <strong className="text-cyan-300">{formatSourceLabel(status.activeSource.text)}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-zinc-900/90 border border-white/10 text-zinc-300">
            OpenAI Gambar:{' '}
            <strong className="text-emerald-300">{formatSourceLabel(status.activeSource.image)}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-zinc-900/90 border border-white/10 text-zinc-300">
            Gemini API:{' '}
            <strong className="text-amber-300">{formatSourceLabel(status.activeSource.gemini)}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-zinc-900/90 border border-white/10 text-zinc-300">
            Email Resend:{' '}
            <strong className="text-purple-300">{formatSourceLabel(status.activeSource.resend)}</strong>
          </span>
        </div>
      )}

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-950/30 border-emerald-500/35 text-emerald-200'
              : 'bg-red-950/30 border-red-500/35 text-red-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="space-y-3">
        {slotsList.map((slotInfo) => {
          const meta = SLOT_LABELS[slotInfo.slot];
          const action = form?.slot === slotInfo.slot ? form.action : null;
          const linked =
            slotInfo.slot === 'primary' &&
            slotInfo.configured &&
            rawSlots.some((s) => s.slot === 'image' && s.fingerprint === slotInfo.fingerprint);

          return (
            <div
              key={slotInfo.slot}
              className="p-3.5 rounded-xl bg-[#111115] border border-white/10 space-y-3"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold text-zinc-100">{meta.title}</p>
                    {slotInfo.configured && !slotInfo.decryptable && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        Gagal Dekripsi — Periksa Master Key
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500">{meta.subtitle}</p>
                  {slotInfo.configured ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-300 pt-0.5">
                      <span className="text-emerald-300 font-medium">
                        Terkonfigurasi: <code className="font-mono">{slotInfo.maskedSuffix}</code>
                      </span>
                      <span>
                        Fingerprint: <code className="font-mono text-cyan-300">{slotInfo.fingerprint}</code>
                      </span>
                      <span>Diperbarui: {formatDateId(slotInfo.updatedAt)}</span>
                      <span>Terakhir dipakai: {formatDateId(slotInfo.lastUsedAt)}</span>
                      {slotInfo.lastStatus && !providerReasons[slotInfo.lastStatus] && (
                        <span>Status terakhir · {slotInfo.lastStatus}</span>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-400 pt-0.5">
                      {slotInfo.slot === 'image'
                        ? 'Tanpa kunci khusus, gambar menggunakan kunci utama.'
                        : 'Belum ada kunci tersimpan.'}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(Object.keys(actions) as (keyof typeof actions)[]).map((key) => {
                    if (key !== 'save' && !slotInfo.configured && !(key === 'sync' && slotInfo.sync?.removed))
                      return null;
                    return (
                      <button
                        type="button"
                        key={key}
                        disabled={submitting || loading || status?.masterKeyConfigured === false}
                        onClick={() => openForm(action === key ? null : { slot: slotInfo.slot, action: key })}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 ${key === 'delete' ? 'border-red-500/30 text-red-300 hover:bg-red-500/10' : 'border-cyan-500/30 text-cyan-200 hover:bg-cyan-500/10'}`}
                      >
                        {key === 'delete' && <Trash2 className="h-3.5 w-3.5" />}
                        {action === key
                          ? 'Batal'
                          : key === 'save' && !slotInfo.configured
                            ? 'Simpan API Key'
                            : actions[key]}
                      </button>
                    );
                  })}
                </div>
              </div>
              <ProviderReport item={slotInfo} />
              <SyncDetails item={slotInfo} />
              {action && (
                <form
                  key={action}
                  onSubmit={submit}
                  autoComplete="off"
                  className="space-y-3 border-t border-white/10 pt-3 text-xs text-zinc-300"
                >
                  {linked && action !== 'test' && (
                    <p>Kunci gambar sama dengan kunci utama. Perubahan ini berlaku untuk keduanya.</p>
                  )}
                  {(action === 'delete' || (action === 'sync' && slotInfo.sync?.removed)) && (
                    <label className="flex items-start gap-2 text-red-200">
                      <input type="checkbox" required className="mt-0.5" />
                      Saya mengonfirmasi penghapusan kunci dari Supabase, Production, Preview, dan
                      Development. Kunci di penyedia tetap berlaku.
                    </label>
                  )}
                  <div className="flex flex-wrap items-end gap-3">
                    {action === 'save' && (
                      <label className="min-w-0 flex-1 basis-60">
                        {meta.fieldLabel}
                        <input
                          type="password"
                          required
                          autoComplete="new-password"
                          spellCheck={false}
                          placeholder={meta.placeholder}
                          value={apiKeyInput}
                          onChange={(e) => setApiKeyInput(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 font-mono text-zinc-100"
                        />
                      </label>
                    )}
                    <label className="min-w-0 flex-1 basis-44">
                      Verifikasi PIN Admin
                      <input
                        type="password"
                        required
                        autoComplete="off"
                        placeholder="Masukkan PIN"
                        value={reauthPinInput}
                        onChange={(e) => setReauthPinInput(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-zinc-100"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={
                        submitting || !reauthPinInput.trim() || (action === 'save' && !apiKeyInput.trim())
                      }
                      className={`rounded-lg px-3 py-2 font-semibold disabled:opacity-50 ${action === 'delete' ? 'bg-red-300 text-zinc-950' : 'bg-cyan-300 text-zinc-950'}`}
                    >
                      {submitting
                        ? 'Memproses…'
                        : action === 'delete'
                          ? 'Konfirmasi Hapus'
                          : action === 'save'
                            ? 'Periksa dan Simpan'
                            : actions[action]}
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>

      {/* Audit Trail */}
      <div className="pt-2 border-t border-white/10 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
          <History className="w-3.5 h-3.5 text-zinc-400" />
          Riwayat Audit (20 terakhir)
        </div>
        {auditList.length === 0 ? (
          <p className="text-[11px] text-zinc-500">Belum ada catatan perubahan kunci API.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-white/10">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-zinc-900/90 text-zinc-400">
                <tr>
                  <th className="px-2.5 py-1.5 font-medium">Waktu</th>
                  <th className="px-2.5 py-1.5 font-medium">Slot</th>
                  <th className="px-2.5 py-1.5 font-medium">Aksi</th>
                  <th className="px-2.5 py-1.5 font-medium">Metode</th>
                  <th className="px-2.5 py-1.5 font-medium">IP</th>
                  <th className="px-2.5 py-1.5 font-medium">Fingerprint / Mask</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-300">
                {auditList.map((row) => (
                  <tr key={row.id} className="bg-[#111115]/80">
                    <td className="px-2.5 py-1.5 whitespace-nowrap">{formatDateId(row.created_at)}</td>
                    <td className="px-2.5 py-1.5 font-mono">{row.slot}</td>
                    <td className="px-2.5 py-1.5">
                      <span
                        className={
                          ['delete', 'rejected', 'pending'].includes(row.action)
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                        }
                      >
                        {auditLabels[row.action]}
                      </span>
                    </td>
                    <td className="px-2.5 py-1.5">{row.actor_method || '-'}</td>
                    <td className="px-2.5 py-1.5 font-mono">{row.client_ip || '-'}</td>
                    <td className="px-2.5 py-1.5 font-mono">
                      {row.key_fingerprint || '-'} {row.masked_suffix ? `(${row.masked_suffix})` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
