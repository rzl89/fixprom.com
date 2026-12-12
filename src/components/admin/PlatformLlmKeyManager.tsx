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
      return 'Vercel env OPENAI_API_KEY';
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
  { title: string; subtitle: string; fieldLabel: string; placeholder: string; hint: string }
> = {
  gemini: {
    title: 'Kunci API Google Gemini Free / AI Studio (AIza...)',
    subtitle: 'Aktif untuk Teks, Ide, Storyboard JSON & AI Vision saat Model Utama memilih Google Gemini (Generate Gambar tetap terkunci ke OpenAI gpt-6.1-terra).',
    fieldLabel: 'Google Gemini API Key (write-only)',
    placeholder: 'AIzaSy...',
    hint: 'Format API key Google Gemini harus diawali "AIza", tanpa spasi, dan minimal 25 karakter.',
  },
  primary: {
    title: 'Kunci Utama OpenAI — Teks, Ide, Storyboard, Vision (sk-...)',
    subtitle: 'Dipakai utama saat memilih model OpenAI (GPT-6.1 Terra / GPT-4o / o3) dan cadangan gambar gpt-6.1-terra bila slot Gambar kosong.',
    fieldLabel: 'OpenAI API Key (write-only)',
    placeholder: 'sk-proj-...',
    hint: 'Format API key OpenAI harus diawali "sk-", tanpa spasi, dan minimal 23 karakter.',
  },
  image: {
    title: 'Kunci Khusus Generate Gambar OpenAI — Terkunci gpt-6.1-terra (opsional · sk-...)',
    subtitle: 'Wajib/opsional khusus Render Storyboard, Outfit 3QV, Packshot, dan AI Image Tools (terkunci mutlak ke model gpt-6.1-terra meski Teks memakai Gemini).',
    fieldLabel: 'OpenAI Image API Key (write-only)',
    placeholder: 'sk-proj-...',
    hint: 'Format API key OpenAI harus diawali "sk-", tanpa spasi, dan minimal 23 karakter.',
  },
  resend: {
    title: 'Kunci API Email Resend — Notifikasi Persetujuan Aktivasi Manual (re_...)',
    subtitle: 'Digunakan mengirim email resmi persetujuan paket saat Admin mengaktifkan langganan user secara manual.',
    fieldLabel: 'Resend API Key (write-only)',
    placeholder: 're_...',
    hint: 'Format API key Resend harus diawali "re_", tanpa spasi, dan minimal 20 karakter.',
  },
};

export const PlatformLlmKeyManager: React.FC = () => {
  const fetchPlatformLlmKeys = useAdminStore((s) => s.fetchPlatformLlmKeys);
  const savePlatformLlmKey = useAdminStore((s) => s.savePlatformLlmKey);
  const deletePlatformLlmKey = useAdminStore((s) => s.deletePlatformLlmKey);

  const [status, setStatus] = useState<PlatformLlmKeysStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [editingSlot, setEditingSlot] = useState<PlatformLlmKeySlot | null>(null);
  const [deletingSlot, setDeletingSlot] = useState<PlatformLlmKeySlot | null>(null);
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
    void loadStatus();
  }, [loadStatus]);

  const openSaveForm = (slot: PlatformLlmKeySlot) => {
    setDeletingSlot(null);
    setEditingSlot(slot);
    setApiKeyInput('');
    setReauthPinInput('');
    setFeedback(null);
  };

  const openDeleteForm = (slot: PlatformLlmKeySlot) => {
    setEditingSlot(null);
    setDeletingSlot(slot);
    setApiKeyInput('');
    setReauthPinInput('');
    setFeedback(null);
  };

  const closeForms = () => {
    setEditingSlot(null);
    setDeletingSlot(null);
    setApiKeyInput('');
    setReauthPinInput('');
  };

  const handleSaveSubmit = async (e: React.FormEvent, slot: PlatformLlmKeySlot) => {
    e.preventDefault();
    const cleanKey = apiKeyInput.trim();
    const cleanPin = reauthPinInput.trim();
    const slotMeta = SLOT_LABELS[slot];

    const isValidKey =
      slot === 'gemini'
        ? /^AIza[A-Za-z0-9_-]{20,}$/.test(cleanKey)
        : slot === 'resend'
          ? /^re_[A-Za-z0-9_]{16,}$/.test(cleanKey)
          : /^sk-/.test(cleanKey) && !/\s/.test(cleanKey) && cleanKey.length >= 23;

    if (!isValidKey || /\s/.test(cleanKey)) {
      setFeedback({
        type: 'error',
        text: slotMeta.hint,
      });
      return;
    }
    if (!cleanPin) {
      setFeedback({ type: 'error', text: 'Masukkan ulang PIN Admin untuk menyimpan kunci.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await savePlatformLlmKey(slot, cleanKey, cleanPin);
      if (res?.ok) {
        const slotNameMap: Record<PlatformLlmKeySlot, string> = {
          gemini: 'Google Gemini',
          primary: 'OpenAI Utama',
          image: 'OpenAI Gambar',
          resend: 'Resend Email',
        };
        setFeedback({
          type: 'success',
          text: `Kunci slot ${slotNameMap[slot]} (${res.maskedSuffix || ''}) berhasil dienkripsi & disimpan.`,
        });
        setEditingSlot(null);
      } else {
        setFeedback({
          type: 'error',
          text: res?.message || res?.error || 'Gagal menyimpan kunci API LLM.',
        });
      }
    } finally {
      setApiKeyInput('');
      setReauthPinInput('');
      setSubmitting(false);
      await loadStatus();
    }
  };

  const handleDeleteSubmit = async (e: React.FormEvent, slot: PlatformLlmKeySlot) => {
    e.preventDefault();
    const cleanPin = reauthPinInput.trim();
    if (!cleanPin) {
      setFeedback({ type: 'error', text: 'Masukkan ulang PIN Admin untuk menghapus kunci.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await deletePlatformLlmKey(slot, cleanPin);
      if (res?.ok) {
        const slotNameMap: Record<PlatformLlmKeySlot, string> = {
          gemini: 'Google Gemini',
          primary: 'OpenAI Utama',
          image: 'OpenAI Gambar',
          resend: 'Resend Email',
        };
        setFeedback({
          type: 'success',
          text: `Kunci slot ${slotNameMap[slot]} telah dihapus. Sistem otomatis memakai fallback yang tersedia.`,
        });
        setDeletingSlot(null);
      } else {
        setFeedback({
          type: 'error',
          text: res?.message || res?.error || 'Gagal menghapus kunci API.',
        });
      }
    } finally {
      setApiKeyInput('');
      setReauthPinInput('');
      setSubmitting(false);
      await loadStatus();
    }
  };

  const rawSlots: PlatformLlmKeySlotStatus[] = status?.slots || [
    { slot: 'gemini', configured: false, maskedSuffix: '', fingerprint: '', updatedAt: null, lastUsedAt: null, lastStatus: null, decryptable: false },
    { slot: 'primary', configured: false, maskedSuffix: '', fingerprint: '', updatedAt: null, lastUsedAt: null, lastStatus: null, decryptable: false },
    { slot: 'image', configured: false, maskedSuffix: '', fingerprint: '', updatedAt: null, lastUsedAt: null, lastStatus: null, decryptable: false },
    { slot: 'resend', configured: false, maskedSuffix: '', fingerprint: '', updatedAt: null, lastUsedAt: null, lastStatus: null, decryptable: false },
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
      }
  );
  const auditList: PlatformLlmAuditEntry[] = status?.audit || [];

  return (
    <div className="p-4 rounded-xl bg-zinc-950/70 border border-white/10 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <KeyRound className="w-4 h-4 text-cyan-400 shrink-0" />
            <h4 className="text-sm font-semibold text-zinc-100">Brankas Kunci API LLM &amp; Email (OpenAI, Gemini Free, Resend)</h4>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              AES-256-GCM Envelope · Write-only · Re-auth PIN
            </span>
          </div>
          <p className="text-[11px] text-zinc-400">
            Cadangan Vercel env:{' '}
            OpenAI{' '}
            {status?.envFallbackConfigured ? (
              <span className="text-emerald-300 font-medium">({status.envFallbackMasked})</span>
            ) : (
              <span className="text-zinc-500">(kosong)</span>
            )}
            {' · '}Gemini{' '}
            {status?.geminiEnvConfigured ? (
              <span className="text-emerald-300 font-medium">({status.geminiEnvMasked})</span>
            ) : (
              <span className="text-zinc-500">(kosong)</span>
            )}
            {' · '}Resend{' '}
            {status?.resendEnvConfigured ? (
              <span className="text-emerald-300 font-medium">({status.resendEnvMasked})</span>
            ) : (
              <span className="text-zinc-500">(kosong)</span>
            )}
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
            <code className="font-mono text-red-100">PLATFORM_LLM_MASTER_KEY</code> belum diatur di Vercel. Penyimpanan kunci dinonaktifkan; sistem memakai env <code className="font-mono text-red-100">OPENAI_API_KEY</code>.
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
          const isEditing = editingSlot === slotInfo.slot;
          const isDeleting = deletingSlot === slotInfo.slot;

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
                      {slotInfo.lastStatus && (
                        <span>
                          Status terakhir: <code className="font-mono">{slotInfo.lastStatus}</code>
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-zinc-400 pt-0.5">
                      Belum diatur — memakai Kunci Utama/env
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={status?.masterKeyConfigured === false}
                    onClick={() => (isEditing ? closeForms() : openSaveForm(slotInfo.slot))}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {isEditing ? 'Batal' : 'Simpan / Ganti Kunci'}
                  </button>
                  {slotInfo.configured && (
                    <button
                      type="button"
                      onClick={() => (isDeleting ? closeForms() : openDeleteForm(slotInfo.slot))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-xs font-medium transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  )}
                </div>
              </div>

              {isEditing && (
                <form
                  onSubmit={(e) => void handleSaveSubmit(e, slotInfo.slot)}
                  autoComplete="off"
                  className="pt-3 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-3"
                >
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-zinc-400">
                      {meta.fieldLabel}
                    </label>
                    <input
                      type="password"
                      autoComplete="off"
                      spellCheck={false}
                      name={`fixprom-llm-key-${slotInfo.slot}`}
                      placeholder={meta.placeholder}
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/10 text-xs text-zinc-100 font-mono focus:outline-none focus:border-cyan-500/50"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-zinc-400">
                      PIN Admin (verifikasi ulang)
                    </label>
                    <input
                      type="password"
                      autoComplete="current-password"
                      placeholder="Ketik ulang PIN Admin"
                      value={reauthPinInput}
                      onChange={(e) => setReauthPinInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-cyan-500/50"
                    />
                  </div>
                  <div className="md:col-span-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={closeForms}
                      className="px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10 text-xs text-zinc-400 hover:text-zinc-200"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-semibold disabled:opacity-50"
                    >
                      {submitting ? 'Mengenkripsi...' : 'Enkripsi & Simpan Kunci'}
                    </button>
                  </div>
                </form>
              )}

              {isDeleting && (
                <form
                  onSubmit={(e) => void handleDeleteSubmit(e, slotInfo.slot)}
                  autoComplete="off"
                  className="pt-3 border-t border-red-500/20 flex flex-col sm:flex-row sm:items-end gap-3"
                >
                  <div className="flex-1 space-y-1">
                    <label className="text-[11px] font-medium text-red-300">
                      PIN Admin (verifikasi ulang untuk menghapus slot {slotInfo.slot})
                    </label>
                    <input
                      type="password"
                      autoComplete="current-password"
                      placeholder="Ketik ulang PIN Admin"
                      value={reauthPinInput}
                      onChange={(e) => setReauthPinInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-red-500/30 text-xs text-zinc-100 focus:outline-none focus:border-red-400"
                    />
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={closeForms}
                      className="px-3 py-2 rounded-lg bg-zinc-900 border border-white/10 text-xs text-zinc-400 hover:text-zinc-200"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-3.5 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 text-xs font-semibold disabled:opacity-50"
                    >
                      {submitting ? 'Menghapus...' : 'Konfirmasi Hapus'}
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
                          row.action === 'save' ? 'text-emerald-300 font-medium' : 'text-red-300 font-medium'
                        }
                      >
                        {row.action === 'save' ? 'Simpan' : 'Hapus'}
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
