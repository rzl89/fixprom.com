import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useByokStore } from '@/stores/byok-store';
import { useSubscriptionStore, isPaidTier } from '@/stores/subscription-store';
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
  const isPro = isPaidTier(subscription.tier);
  const byokEnabled = useAdminStore((s) => s.settings.byokEnabled !== false);
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 69000);
  const formattedMonthlyPrice = `Rp ${proPriceMonthly.toLocaleString('id-ID')}`;

  const {
    isKmsConfigured,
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
    if (isPro && byokEnabled) {
      void fetchVaultStatus();
    }
  }, [isPro, byokEnabled, fetchVaultStatus]);

  if (!byokEnabled) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center animate-fade-in p-4">
        <div className="max-w-md w-full text-center space-y-4 p-6 rounded-3xl bg-[#0e0e13] border border-white/10 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7 text-amber-400" />
          </div>
          <h2 className="text-xl font-bold text-white">Konektor BYOK Sedang Pemeliharaan</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Layanan integrasi langsung BYOK sedang dinonaktifkan sementara oleh Administrator. Anda tetap dapat menyalin seluruh prompt video dari Prompt Production Desk kapan saja.
          </p>
          <Button variant="secondary" size="sm" onClick={() => navigate('/prompt-desk')}>
            Kembali ke Prompt Production Desk
          </Button>
        </div>
      </div>
    );
  }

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
                'Hubungkan kunci API pribadi Anda ke 11 model AI Video populer (Google Veo 3.1, Kling 3.0, Runway Gen-4.5, Seedance 2.5, Luma Ray 3.2, Wan 2.2, Hailuo 2.3, OpenAI Sora 2, Pika 2.2, PixVerse V4.5, dan Hunyuan Video) tanpa biaya kredit tambahan dari Fixprom.',
                'Connect your personal API keys to 11 leading AI video models with zero Fixprom credit surcharge.'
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
        title: t('Koneksi Diputus', 'Connection Removed'),
        message: `Kunci API ${displayName} telah dihapus.`,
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
                BYOK (Bring Your Own Key) Video Connectors
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Integrasikan akun API pribadi Anda ke 11 engine AI Video resmi untuk mengirim adegan storyboard langsung ke vendor pilihan Anda.
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoadingVault ? 'animate-spin' : ''}`} />}
            onClick={() => void fetchVaultStatus()}
          >
            Muat Ulang Status
          </Button>
        </div>

        {/* Clean User Benefit Notice */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-2">
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5 text-zinc-300">
              <span className="font-semibold text-emerald-300 block">
                0 Kredit Fixprom untuk Render Video
              </span>
              <p className="text-zinc-400 leading-relaxed text-[11px]">
                Biaya pembuatan video ditagihkan langsung oleh penyedia model ke akun API Anda sendiri tanpa markup dari Fixprom.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-start gap-3">
            <Lock className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5 text-zinc-300">
              <span className="font-semibold text-blue-300 block">
                Penyimpanan Kredensial Terenkripsi
              </span>
              <p className="text-zinc-400 leading-relaxed text-[11px]">
                Kunci API Anda diverifikasi langsung ke layanan resmi penyedia dan dapat dicabut kapan saja dalam satu klik.
              </p>
            </div>
          </div>
        </div>
      </div>

      {!isKmsConfigured && !isLoadingVault && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 flex items-center gap-3 text-xs text-amber-200">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
          <span>Layanan penyimpanan kunci sedang tidak aktif di lingkungan ini. Silakan coba beberapa saat lagi.</span>
        </div>
      )}

      {/* Video Provider Connectors Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-200">
            Katalog Konektor Video AI ({BYOK_PROVIDERS.length} Penyedia Resmi)
          </h3>
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5 text-red-400" />}
            onClick={async () => {
              await purgeAllServerCredentials();
              showToast({
                type: 'info',
                title: 'Seluruh Kunci Dihapus',
                message: 'Semua koneksi API video Anda telah diputus.',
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
                      <span>Kunci API:</span>
                      <a
                        href={spec.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300"
                      >
                        <span>Panduan API</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="font-mono text-zinc-200 text-xs">
                      {isConfigured ? cred?.maskedKey : 'Belum terhubung'}
                    </div>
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
                        Putuskan
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenConnect(spec.id)}
                      >
                        Ganti Kunci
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

                  <span className="text-[11px] text-zinc-500">
                    {isConfigured ? 'Aktif' : 'Siap dihubungkan'}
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
            Riwayat Antrean Render Video ({jobs.length})
          </h3>
          <span className="text-xs text-zinc-500">Pembaruan status otomatis</span>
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
        title={`Hubungkan ${activeSpec?.name || ''}`}
        subtitle="Masukkan kunci API resmi dari dashboard penyedia model Anda"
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
              />
            ))}

            <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-zinc-300 flex items-center justify-between gap-2">
              <span className="text-zinc-300">
                Belum memiliki kunci API {activeSpec.vendor}?
              </span>
              <a
                href={activeSpec.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 hover:underline shrink-0"
              >
                <span>Buka Dokumentasi Resmi</span>
                <ExternalLink className="w-3 h-3" />
              </a>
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
                Verifikasi & Simpan
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
