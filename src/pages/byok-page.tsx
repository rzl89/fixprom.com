import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useByokStore } from '@/stores/byok-store';
import { useSubscriptionStore, isPaidTier } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';
import { useAdminStore } from '@/stores/admin-store';
import { BYOK_DYNAMIC_CAPABILITIES, BYOK_SERVICE_LABELS, CONNECTABLE_BYOK_PROVIDERS, getByokProviderSpec, type ByokProviderSpec } from '@/lib/byok-providers.mjs';
import {
  BentoTile,
  Button,
  Badge,
  Input,
  Modal,
} from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { OpenRouterSettings } from '@/components/byok/OpenRouterSettings';
import { RenderfulStudio } from '@/components/byok/RenderfulStudio';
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
      <div className="min-h-[65vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-4 p-6 rounded-xl bg-white border border-paper-line">
          <div className="w-14 h-14 rounded-xl bg-cinema-accent/10 border border-cinema-accent/25 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7 text-cinema-accent" />
          </div>
          <h2 className="font-display text-xl font-bold text-ink">Konektor BYOK Sedang Pemeliharaan</h2>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Layanan integrasi langsung BYOK sedang dinonaktifkan sementara oleh Administrator. Anda tetap dapat menyalin seluruh prompt video dari Content Idea Studio kapan saja.
          </p>
          <Button variant="secondary" size="sm" onClick={() => navigate('/studio?view=result')}>
            Kembali ke Content Idea Studio
          </Button>
        </div>
      </div>
    );
  }

  if (!isPro) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6 p-6 sm:p-8 rounded-xl bg-white border border-paper-line">
          <div className="w-14 h-14 rounded-xl bg-cinema-accent/10 border border-cinema-accent/25 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-cinema-accent" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-cinema-accent/10 border border-cinema-accent/25 text-cinema-accent text-xs font-mono font-semibold">
              <span>{t('KHUSUS CREATOR PRO', 'CREATOR PRO EXCLUSIVE')}</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-ink tracking-tight">
              BYOK Video Connectors
            </h2>
            <p className="text-sm font-semibold text-cinema-accent">
              {t(`Fitur ini eksklusif Creator Pro — ${formattedMonthlyPrice}/bln`, `Exclusive to Creator Pro — ${formattedMonthlyPrice}/mo`)}
            </p>
            <p className="text-xs text-ink-secondary leading-relaxed pt-1">
              {t(
                'Hubungkan API key pribadi ke penyedia kompatibel termasuk OpenRouter tanpa biaya kredit tambahan Fixprom. Model lama yang dihentikan tidak tersedia untuk render.',
                'Connect personal API keys to compatible providers including OpenRouter, without Fixprom credit surcharges.'
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-paper border border-paper-line text-left space-y-2.5 max-h-56 overflow-y-auto">
            {CONNECTABLE_BYOK_PROVIDERS.map((spec) => (
              <div key={spec.id} className="flex items-center justify-between text-xs gap-2">
                <span className="text-ink font-medium truncate">{spec.name}</span>
                <span className="text-xs font-mono text-ink-muted bg-white px-2 py-0.5 rounded border border-paper-line shrink-0">
                  {t('Terkunci', 'Locked')}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-2">
            <Button
              variant="ink"
              size="md"
              onClick={() => navigate('/pricing')}
              icon={<ArrowRight className="w-4 h-4 text-paper" />}
              className="w-full"
            >
              {t('Upgrade ke Creator Pro', 'Upgrade to Creator Pro')}
            </Button>
            <p className="text-xs text-ink-muted">
              {t('Aktivasi instan via QRIS / Bank Transfer', 'Instant activation via QRIS / Bank Transfer')}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const archived = credentials.filter(c =>
    c.status !== 'unconfigured' && c.providerId && !BYOK_DYNAMIC_CAPABILITIES[c.providerId]?.length
  );

  const handleOpenConnect = (providerIdOrName: string) => {
    const spec = getByokProviderSpec(providerIdOrName);
    if (!spec || !CONNECTABLE_BYOK_PROVIDERS.includes(spec)) return;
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
        type: result.verificationStatus === 'active' ? 'success' : 'warning',
        title: result.verificationStatus === 'active'
          ? t('Handshake & Enkripsi Vault Berhasil!', 'Vault Encrypted & Verified!')
          : 'API Key Tersimpan, Perlu Verifikasi',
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
    <div className="space-y-6 pb-16">
      {/* Top Banner */}
      <div className="p-5 sm:p-6 rounded-xl bg-white border border-paper-line space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25 shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                BYOK untuk teks, gambar, dan video
              </h2>
              <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
                Gunakan OpenRouter untuk teks dan analisis gambar di Web Studio. Untuk membuat gambar atau video, pilih penyedia sesuai layanan yang tersedia.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoadingVault ? 'animate-spin' : ''}`} />}
            onClick={() => void fetchVaultStatus()}
          >
            Muat Ulang Status
          </Button>
        </div>

        {/* Clean User Benefit Notice */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-2">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5 text-ink-secondary">
              <span className="font-semibold text-emerald-900 block">
                0 Kredit Fixprom untuk Gambar & Video BYOK
              </span>
              <p className="text-emerald-800/90 leading-relaxed text-xs">
                Biaya pembuatan video ditagihkan langsung oleh penyedia model ke akun API Anda sendiri tanpa markup dari Fixprom.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-paper border border-paper-line flex items-start gap-3">
            <Lock className="w-4 h-4 text-cinema-accent shrink-0 mt-0.5" />
            <div className="text-xs space-y-0.5 text-ink-secondary">
              <span className="font-semibold text-ink block">
                Penyimpanan Kredensial Terenkripsi
              </span>
              <p className="text-ink-secondary leading-relaxed text-xs">
                Kunci API Anda diverifikasi langsung ke layanan resmi penyedia dan dapat dicabut kapan saja dalam satu klik.
              </p>
            </div>
          </div>
        </div>
      </div>

      {!isKmsConfigured && !isLoadingVault && (
        <div className="p-4 rounded-xl border border-cinema-accent/35 bg-[#fbf7f2] flex items-center gap-3 text-xs text-ink">
          <ShieldAlert className="w-5 h-5 text-cinema-accent shrink-0" />
          <span>Layanan penyimpanan kunci sedang tidak aktif di lingkungan ini. Silakan coba beberapa saat lagi.</span>
        </div>
      )}

      <OpenRouterSettings />
      <RenderfulStudio />

      {/* Video Provider Connectors Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-ink">
            Katalog Konektor BYOK ({CONNECTABLE_BYOK_PROVIDERS.length} Penyedia)
          </h3>
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 className="w-3.5 h-3.5 text-red-600" />}
            onClick={async () => {
              if (!window.confirm('Hapus semua kunci dari Fixprom, termasuk kunci lama? Kunci di akun penyedia tetap berlaku.')) return;
              const result = await purgeAllServerCredentials();
              if (!result.ok) {
                showToast({ type: 'error', title: 'Gagal menghapus kunci', message: 'Muat ulang status dan coba lagi.' });
                return;
              }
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
          {CONNECTABLE_BYOK_PROVIDERS.map((spec) => {
            const cred = credentials.find(
              (c) => c.providerId === spec.id || c.id === spec.credId
            );
            const isConfigured = cred?.status === 'active';
            const hasCredential = Boolean(cred && cred.status !== 'unconfigured');
            const verificationLabel = cred?.status === 'failed'
              ? 'Verifikasi gagal'
              : cred?.status === 'unverified'
                ? 'Belum terverifikasi'
                : 'Siap dihubungkan';
            return (
              <BentoTile
                key={spec.id}
                className="p-5 hover:border-ink/35 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-display text-base font-bold text-ink">{spec.name}</h4>
                      <span className="text-xs text-ink-muted">{spec.vendor}</span>
                    </div>
                    <Badge variant={isConfigured ? 'emerald' : hasCredential ? 'amber' : 'zinc'}>
                      {isConfigured ? 'Connected' : hasCredential ? verificationLabel : 'Belum dikonfigurasi'}
                    </Badge>
                  </div>

                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {spec.id === 'openrouter' && 'Teks dan analisis gambar · '}
                    {BYOK_DYNAMIC_CAPABILITIES[spec.id].map(service => BYOK_SERVICE_LABELS[service]).join(' · ')}
                  </p>
                  <div className="p-3 rounded-lg bg-paper border border-paper-line space-y-1 text-xs">
                    <div className="flex items-center justify-between text-xs text-ink-muted">
                      <span>Kunci API:</span>
                      <a
                        href={spec.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-cinema-accent font-medium hover:underline"
                      >
                        <span>Panduan API</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="font-mono text-ink text-xs">
                      {hasCredential ? cred?.maskedKey : 'Belum terhubung'}
                    </div>
                    {hasCredential && !isConfigured && cred?.verificationMessage && (
                      <p className="text-[11px] leading-relaxed text-amber-800">{cred.verificationMessage}</p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-paper-line flex items-center justify-between">
                  {hasCredential ? (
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
                      variant="ink"
                      size="sm"
                      disabled={!isKmsConfigured}
                      icon={<KeyRound className="w-3.5 h-3.5 text-paper" />}
                      onClick={() => handleOpenConnect(spec.id)}
                    >
                      Hubungkan Kunci API
                    </Button>
                  )}

                  <span className="text-xs text-ink-muted">
                    {isConfigured ? 'Aktif' : hasCredential ? 'Perlu perbaikan' : 'Siap dihubungkan'}
                  </span>
                </div>
              </BentoTile>
            );
          })}
        </div>
      </div>

      {archived.length > 0 && (
        <section className="space-y-3 rounded-xl border border-paper-line bg-white p-5">
          <h3 className="font-display text-sm font-bold text-ink">Kunci lama</h3>
          <p className="text-xs text-ink-secondary">Konektor ini sudah tidak tersedia untuk render. Menghapus kunci dari Fixprom tidak mencabutnya di akun penyedia.</p>
          {archived.map(c => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>{c.provider} · {c.maskedKey}</span>
              <Button variant="danger" size="sm" onClick={() => void handleRevoke(c.providerId!, c.provider)}>Hapus dari Fixprom</Button>
            </div>
          ))}
        </section>
      )}

      {/* Video Generation Jobs Queue Section */}
      <div className="space-y-3 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-ink">
            Riwayat Antrean Render Video ({jobs.length})
          </h3>
          <span className="text-xs text-ink-muted">Pembaruan status otomatis</span>
        </div>

        <BentoTile className="p-4">
          {jobs.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <Clock className="w-8 h-8 text-ink-muted mx-auto" />
              <p className="text-xs font-medium text-ink">Belum ada antrean generasi video aktif.</p>
              <p className="text-xs text-ink-secondary">
                Susun storyboard di Content Idea Studio, lalu gunakan prompt JSON video pada engine yang sudah Connected.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="p-3 rounded-lg bg-paper border border-paper-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-semibold text-ink truncate">
                      Scene #{job.sceneNumber} — {job.modelId}
                    </div>
                    <div className="text-xs text-ink-muted font-mono truncate">
                      Task ID: {job.providerJobId || job.id} · {new Date(job.createdAt).toLocaleString('id-ID')}
                    </div>
                    {job.error && (
                      <div className="text-xs text-red-700">{job.error}</div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {job.outputUrl && (
                      <a
                        href={job.outputUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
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

            <div className="p-3 rounded-lg bg-paper border border-paper-line text-xs text-ink-secondary flex items-center justify-between gap-2">
              <span>
                Belum memiliki kunci API {activeSpec.vendor}?
              </span>
              <a
                href={activeSpec.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-cinema-accent hover:underline shrink-0"
              >
                <span>Buka Dokumentasi Resmi</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConnectModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                variant="ink"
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
