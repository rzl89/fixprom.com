import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useByokStore } from '@/stores/byok-store';
import { useSubscriptionStore } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';
import { useAdminStore } from '@/stores/admin-store';
import { BYOK_PROVIDERS, getByokProviderSpec, type ByokProviderSpec } from '@/lib/byok-providers.mjs';
import {
  BentoTile,
  Button,
  Badge,
  Input,
  Modal,
} from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import {
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Trash2,
  Clock,
  ArrowRight,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';

export const ByokPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { subscription } = useSubscriptionStore();
  const { t } = useLanguageStore();
  const isPro = subscription.tier === 'pro';
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 59000);
  const formattedMonthlyPrice = `Rp ${proPriceMonthly.toLocaleString('id-ID')}`;

  const {
    isKmsConfigured,
    kmsMode,
    isLoadingVault,
    credentials,
    jobs,
    fetchVaultStatus,
    saveServerCredential,
    removeServerCredential,
    purgeAllServerCredentials,
    pollVideoJob,
  } = useByokStore();

  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [activeSpec, setActiveSpec] = useState<ByokProviderSpec | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [isTesting, setIsTesting] = useState(false);
  const [pollingJobId, setPollingJobId] = useState<string | null>(null);

  useEffect(() => {
    if (isPro) {
      void fetchVaultStatus();
    }
  }, [isPro, fetchVaultStatus]);

  if (!isPro) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center animate-fade-in p-4">
        <div className="max-w-md w-full text-center space-y-6 p-5 sm:p-8 rounded-3xl bg-[#0e0e13] border border-amber-500/20 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/5">
            <Lock className="w-8 h-8 text-amber-400" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-mono font-medium">
              <span>{t('KHUSUS CREATOR PRO', 'CREATOR PRO EXCLUSIVE')}</span>
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              BYOK Video Connectors
            </h2>
            <p className="text-sm font-semibold text-amber-400">
              {t(`Fitur ini eksklusif Creator Pro — ${formattedMonthlyPrice}/bln`, `Exclusive to Creator Pro — ${formattedMonthlyPrice}/mo`)}
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed pt-1">
              {t(
                'Hubungkan kredensial API Anda sendiri ke 11 engine AI Video resmi sesuai spesifikasi dokumentasi Desember 2026 (Google Veo 3.1, Kling 3.0 Omni JWT, Runway Gen-4.5, ByteDance Seedance 2.5, Luma Ray 3.2, Alibaba Wan 2.2 DashScope, MiniMax Hailuo 2.3, OpenAI Sora 2, Pika 2.2, PixVerse V4.5, Tencent Hunyuan TC3). Terenkripsi server-side dengan AES-256-GCM Envelope Vault.',
                'Connect your personal API keys to 11 verified Dec 2026 AI video engines with server-side AES-256-GCM Envelope Encryption.'
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-black/40 border border-white/5 text-left space-y-2.5 max-h-56 overflow-y-auto">
            {BYOK_PROVIDERS.map((spec) => (
              <div key={spec.id} className="flex items-center justify-between text-xs gap-2">
                <span className="text-zinc-300 truncate">{spec.name}</span>
                <span className="text-[10px] font-mono text-zinc-500 bg-white/5 px-2 py-0.5 rounded border border-white/5 shrink-0">
                  {t('Terkunci', 'Locked')}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-2">
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('/pricing')}
              icon={<ArrowRight className="w-4 h-4 text-black" />}
              className="w-full"
            >
              {t('Upgrade ke Creator Pro', 'Upgrade to Creator Pro')}
            </Button>
            <p className="text-[11px] text-zinc-500">
              {t('Aktivasi instan via QRIS / Bank Transfer', 'Instant activation via QRIS / Bank Transfer')}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleOpenConnect = (providerIdOrName: string) => {
    const spec = getByokProviderSpec(providerIdOrName);
    if (!spec) return;
    setActiveSpec(spec);
    setFieldValues({});
    setConnectModalOpen(true);
  };

  const handleSaveCredential = async () => {
    if (!activeSpec) return;
    for (const field of activeSpec.fields) {
      if (!field.optional && !String(fieldValues[field.key] || '').trim()) {
        showToast({
          type: 'warning',
          title: t('Kolom Wajib Kosong', 'Required Field Missing'),
          message: `${field.label} wajib diisi.`,
        });
        return;
      }
    }

    if (!isKmsConfigured) {
      showToast({
        type: 'warning',
        title: 'Backend Vault Belum Aktif',
        message: 'Master Key KMS belum terdeteksi di server backend.',
      });
      return;
    }

    setIsTesting(true);
    try {
      const result = await saveServerCredential(activeSpec.id, fieldValues);
      if (!result.ok) {
        showToast({
          type: 'error',
          title: t('Verifikasi Handshake Gagal', 'Handshake Verification Failed'),
          message: result.message,
        });
        return;
      }

      showToast({
        type: 'success',
        title: t('Handshake & Enkripsi Vault Berhasil!', 'Vault Encrypted & Verified!'),
        message: result.message,
      });

      setConnectModalOpen(false);
      setFieldValues({});
    } catch (e: any) {
      showToast({ type: 'error', title: 'Koneksi Gagal', message: e?.message || 'Terjadi kesalahan.' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleRevoke = async (providerIdOrName: string, displayName: string) => {
    const res = await removeServerCredential(providerIdOrName);
    if (res.ok) {
      showToast({
        type: 'info',
        title: t('Kredensial Dicabut', 'Credential Revoked'),
        message: `${displayName} telah dihapus permanen dari tabel Vault server.`,
      });
    } else {
      showToast({
        type: 'error',
        title: 'Gagal Mencabut Kunci',
        message: res.message || 'Silakan coba lagi.',
      });
    }
  };

  const handlePollJob = async (jobId: string) => {
    const target = jobs.find((j) => j.id === jobId);
    if (!target) return;
    setPollingJobId(jobId);
    try {
      const res = await pollVideoJob(target);
      if (res.status === 'succeeded') {
        showToast({
          type: 'success',
          title: 'Video Selesai Dirender!',
          message: 'Tautan hasil video dari vendor telah siap dibuka.',
        });
      } else if (res.status === 'failed') {
        showToast({
          type: 'error',
          title: 'Generasi Video Gagal',
          message: res.error || 'Vendor melaporkan kegagalan render.',
        });
      } else {
        showToast({
          type: 'info',
          title: 'Masih Diproses Vendor',
          message: `Status saat ini: ${res.status.toUpperCase()}.`,
        });
      }
    } finally {
      setPollingJobId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16">
      {/* Top Banner */}
      <div className="p-4 sm:p-6 rounded-2xl bg-linear-to-r from-[#14141c] via-[#101015] to-[#14141c] border border-white/10 shadow-xl space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                BYOK (Bring Your Own Key) Video Connectors — Standar Des 2026
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Integrasi langsung ke 11 engine AI Video resmi (Google Veo 3.1, Kling 3.0 Omni JWT, Runway Gen-4.5, Seedance 2.5 ModelArk, Luma Ray 3.2, Wan 2.2 DashScope, MiniMax Hailuo 2.3, OpenAI Sora 2, Pika 2.2, PixVerse V4.5, Tencent Hunyuan TC3) menggunakan kredensial API milik Anda sendiri.
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoadingVault ? 'animate-spin' : ''}`} />}
            onClick={() => void fetchVaultStatus()}
          >
            Sinkronkan Vault
          </Button>
        </div>

        {/* Security & Commercial Policy Notice */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-2">
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5 text-zinc-300">
              <span className="font-semibold text-emerald-300 block">
                Nol Biaya Kredit Video Fixprom
              </span>
              <p className="text-zinc-400 leading-relaxed text-[11px]">
                Biaya render video ditagihkan langsung oleh vendor resmi ke akun API Anda sendiri (0 pemotongan kredit Fixprom). Setiap koneksi divalidasi lewat *live handshake* resmi vendor.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-start gap-3">
            <Lock className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5 text-zinc-300">
              <span className="font-semibold text-blue-300 block">
                Server-Side Envelope Encryption (AES-256-GCM + Supabase RLS Deny)
              </span>
              <p className="text-zinc-400 leading-relaxed text-[11px]">
                Kredensial tidak pernah disimpan di `localStorage` atau `sessionStorage` browser. Kunci dienkripsi di backend dengan Data Key 256-bit unik per record di tabel `provider_credentials` yang dikunci kebijakan RLS `USING (false)`.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Real Server KMS Security Status Indicator */}
      <div
        className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
          isKmsConfigured
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : 'bg-zinc-900/90 border-white/10 text-zinc-300'
        }`}
      >
        <div className="flex items-center gap-3">
          {isKmsConfigured ? (
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
          )}
          <div className="text-xs">
            <div className="font-semibold text-zinc-100">
              Status Vault KMS Backend:{' '}
              <span
                className={isKmsConfigured ? 'text-emerald-400 font-mono' : 'text-amber-400 font-mono'}
              >
                {isLoadingVault
                  ? 'MEMERIKSA VAULT SERVER...'
                  : isKmsConfigured
                    ? `ACTIVE (${kmsMode === 'kms_master_key' ? 'DEDICATED KMS_MASTER_KEY' : 'MANAGED SERVER ENVELOPE KEY'})`
                    : 'BELUM TERKONFIGURASI / OFFLINE'}
              </span>
            </div>
            <p className="text-zinc-400 text-[11px] mt-0.5">
              {isKmsConfigured
                ? 'Backend Envelope Vault terhubung ke Supabase (`provider_credentials`) dengan proteksi SSRF allowlist resmi Desember 2026.'
                : 'Pastikan server API berjalan dan variabel secret backend (`KMS_MASTER_KEY` / `SUPABASE_SERVICE_ROLE_KEY`) aktif.'}
            </p>
          </div>
        </div>

        <Badge variant={isKmsConfigured ? 'emerald' : 'zinc'}>
          {isKmsConfigured ? 'Vault Verified' : 'Standby'}
        </Badge>
      </div>

      {/* Video Provider Connectors Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-200">
            Katalog Konektor Video AI Resmi ({BYOK_PROVIDERS.length} Vendor Terverifikasi Des 2026)
          </h3>
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5 text-red-400" />}
            onClick={async () => {
              await purgeAllServerCredentials();
              showToast({
                type: 'info',
                title: 'Seluruh Kunci Dicabut',
                message: 'Semua kredensial BYOK Anda telah dihapus permanen dari Vault server.',
              });
            }}
          >
            Hapus Semua Kunci
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BYOK_PROVIDERS.map((spec) => {
            const cred = credentials.find(
              (c) => c.providerId === spec.id || c.id === spec.credId
            );
            const isConfigured = cred?.status === 'active';
            return (
              <BentoTile
                key={spec.id}
                className="p-5 border-white/10 hover:border-blue-500/30 flex flex-col justify-between space-y-4 bg-card"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-base font-bold text-white">{spec.name}</h4>
                      <span className="text-[11px] text-zinc-500">{spec.vendor}</span>
                    </div>
                    <Badge variant={isConfigured ? 'emerald' : 'zinc'}>
                      {isConfigured ? 'Connected' : 'Belum dikonfigurasi'}
                    </Badge>
                  </div>

                  <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-1 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span>Masked Vault Credential:</span>
                      <a
                        href={spec.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
                      >
                        <span>Docs Resmi</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="font-mono text-zinc-200 text-xs">
                      {isConfigured ? cred?.maskedKey : 'Belum dikonfigurasi'}
                    </div>
                  </div>

                  <div className="space-y-1 text-[11px] text-zinc-400">
                    <div className="font-mono text-[10px] text-amber-300/90 truncate">
                      Protokol: {spec.headerSummary}
                    </div>
                    <p className="leading-relaxed text-zinc-500 truncate">
                      Allowlist: {spec.allowedOrigins[0]}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                  {isConfigured ? (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="danger"
                        size="sm"
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        onClick={() => void handleRevoke(spec.id, spec.name)}
                      >
                        Putus / Revoke
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenConnect(spec.id)}
                      >
                        Rotasi Key
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={!isKmsConfigured}
                      icon={<KeyRound className="w-3.5 h-3.5 text-black" />}
                      onClick={() => handleOpenConnect(spec.id)}
                    >
                      Hubungkan Kunci API
                    </Button>
                  )}

                  <span className="text-[10px] text-zinc-500 font-mono">
                    AES-256-GCM
                  </span>
                </div>
              </BentoTile>
            );
          })}
        </div>
      </div>

      {/* Video Generation Jobs Queue Section */}
      <div className="space-y-3 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-200">
            Video Generation Job Queue ({jobs.length} Jobs)
          </h3>
          <span className="text-xs text-zinc-500 font-mono">Asynchronous LRO / Task Polling</span>
        </div>

        <BentoTile className="p-4 bg-card border-white/10">
          {jobs.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <Clock className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-xs text-zinc-400">Belum ada antrean generasi video aktif.</p>
              <p className="text-[11px] text-zinc-500">
                Buka Prompt Production Desk → Tab Adegan, pilih target model yang sudah Connected, lalu klik tombol &ldquo;Dispatch ke Model Video (BYOK)&rdquo;.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="p-3 rounded-lg bg-black/40 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-semibold text-zinc-200 truncate">
                      Scene #{job.sceneNumber} — {job.modelId}
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono truncate">
                      Task ID: {job.providerJobId || job.id} • {new Date(job.createdAt).toLocaleString('id-ID')}
                    </div>
                    {job.error && (
                      <div className="text-[11px] text-red-400">{job.error}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {job.outputUrl && (
                      <a
                        href={job.outputUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold hover:bg-emerald-500/25"
                      >
                        <span>Buka Video</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {(job.status === 'submitted' || job.status === 'processing' || job.status === 'queued') && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={pollingJobId === job.id}
                        icon={<RefreshCw className="w-3 h-3" />}
                        onClick={() => void handlePollJob(job.id)}
                      >
                        Cek Status
                      </Button>
                    )}
                    <Badge
                      variant={
                        job.status === 'succeeded'
                          ? 'emerald'
                          : job.status === 'failed'
                            ? 'red'
                            : job.status === 'processing'
                              ? 'blue'
                              : 'amber'
                      }
                    >
                      {job.status.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </BentoTile>
      </div>

      {/* Dynamic Multi-Field Connect Key Modal */}
      <Modal
        isOpen={connectModalOpen}
        onClose={() => setConnectModalOpen(false)}
        title={`Hubungkan: ${activeSpec?.name || ''}`}
        subtitle="Verifikasi handshake resmi Desember 2026 + Enkripsi Server AES-256-GCM"
      >
        {activeSpec && (
          <div className="space-y-4">
            {activeSpec.fields.map((field) => (
              <Input
                key={field.key}
                type={field.secret ? 'password' : 'text'}
                label={`${field.label}${field.optional ? '' : ' *'}`}
                placeholder={field.placeholder}
                value={fieldValues[field.key] || ''}
                onChange={(e) =>
                  setFieldValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                helperText={
                  field.secret
                    ? 'Dikirim via TLS langsung ke Vault server — tidak pernah disimpan di browser.'
                    : undefined
                }
              />
            ))}

            <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-zinc-300 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-blue-300">
                  Spesifikasi Handshake Resmi
                </span>
                <a
                  href={activeSpec.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-amber-300 hover:underline"
                >
                  <span>Buka Dokumentasi</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-[11px] text-zinc-400 font-mono">{activeSpec.headerSummary}</p>
              <p className="text-[11px] text-zinc-400">
                Server akan memvalidasi kredensial ke <code className="text-zinc-200">{activeSpec.allowedOrigins[0]}</code> sebelum menyimpan ciphertext ke Vault.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConnectModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={isTesting}
                onClick={() => void handleSaveCredential()}
              >
                Verifikasi & Enkripsi ke Vault
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
