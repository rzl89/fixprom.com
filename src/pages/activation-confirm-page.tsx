import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  Lock,
  Loader2,
  ArrowRight,
  Clock,
  MailCheck,
  XCircle,
} from 'lucide-react';
import { Button, FixpromLogo } from '@/components/ui';
import { DynamicSeoHead } from '@/components/seo/DynamicSeoHead';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth-store';
import { useSubscriptionStore } from '@/stores/subscription-store';

interface ManualInvitationPublic {
  id: string;
  target_email: string;
  plan_tier: 'pro' | 'studio';
  duration_days: number;
  credits_to_assign: number;
  expires_at: string;
  notes: string | null;
  status: 'pending' | 'approved' | 'expired' | 'revoked';
  invite_expires_at: string;
  created_at: string;
  approved_at: string | null;
  emailExists: boolean;
}

export const ActivationConfirmPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = (searchParams.get('token') || '').trim();

  const authUser = useAuthStore((s) => s.user);
  const fetchProfile = useAuthStore((s) => s.fetchProfile);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const syncSubscriptionWithProfile = useSubscriptionStore((s) => s.syncSubscriptionWithProfile);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [invitation, setInvitation] = useState<ManualInvitationPublic | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activatedMessage, setActivatedMessage] = useState<string | null>(null);

  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(false);
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const loadInvite = useCallback(async () => {
    if (!token) {
      setLoadError('Tautan aktivasi tidak memiliki token yang valid.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(
        `/api/admin-users?action=get_manual_activation_status&token=${encodeURIComponent(token)}`,
        { cache: 'no-store' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data?.invitation) {
        setLoadError(data?.message || data?.error || 'Tautan aktivasi tidak ditemukan atau sudah kedaluwarsa.');
        setInvitation(null);
      } else {
        setInvitation(data.invitation);
        setNeedsPasswordSetup(!data.invitation.emailExists);
      }
    } catch {
      setLoadError('Gagal terhubung ke server Fixprom. Coba muat ulang halaman.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadInvite();
  }, [loadInvite]);

  const handleConfirm = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!invitation || !token) return;

    setSubmitError(null);

    if (needsPasswordSetup) {
      if (password.trim().length < 6) {
        setSubmitError('Kata sandi minimal harus 6 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setSubmitError('Konfirmasi kata sandi tidak cocok.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'confirm_manual_activation',
          payload: {
            token,
            ...(needsPasswordSetup ? { password: password.trim(), fullName: fullName.trim() } : {}),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (data?.requiresAccountSetup) {
        setNeedsPasswordSetup(true);
        setSubmitError(data.message || 'Silakan buat kata sandi untuk menyelesaikan aktivasi.');
        return;
      }

      if (!res.ok || !data?.ok) {
        setSubmitError(data?.message || data?.error || 'Gagal mengaktifkan paket.');
        return;
      }

      // Auto sign-in newly created user so they enter Studio immediately
      if (data?.requiresSignInWithPassword && password.trim()) {
        await supabase.auth.signInWithPassword({
          email: invitation.target_email,
          password: password.trim(),
        });
      }

      await Promise.allSettled([fetchProfile(), syncSubscriptionWithProfile()]);

      setActivatedMessage(
        data.message ||
          `Paket ${invitation.plan_tier === 'studio' ? 'Studio Business' : 'Creator Pro'} resmi aktif untuk ${invitation.target_email}!`
      );
      setInvitation((prev) => (prev ? { ...prev, status: 'approved', emailExists: true } : prev));
    } catch {
      setSubmitError('Terjadi gangguan jaringan saat memproses persetujuan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleContinue = async () => {
    setSubmitError(null);
    const redirectTarget = `/aktivasi-langganan?token=${encodeURIComponent(token)}`;
    const { error } = await signInWithGoogle(redirectTarget);
    if (error) {
      setSubmitError(error.message || 'Gagal membuka login Google.');
    }
  };

  const planLabel = invitation?.plan_tier === 'studio' ? 'Studio Business' : 'Creator Pro';

  return (
    <div className="min-h-screen bg-[#0b0b0f] text-zinc-100 flex flex-col justify-between p-4 sm:p-6">
      <DynamicSeoHead />

      <div className="max-w-lg w-full mx-auto my-auto space-y-6">
        <div className="flex items-center justify-center">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <FixpromLogo className="h-8 w-8" />
            <span className="text-lg font-bold tracking-tight text-white">Fixprom</span>
          </Link>
        </div>

        <div className="rounded-2xl bg-[#131318] border border-white/10 p-6 sm:p-8 shadow-2xl space-y-6">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
              <p className="text-sm font-medium text-zinc-200">Memverifikasi undangan aktivasi paket...</p>
              <p className="text-xs text-zinc-500">Mohon tunggu sebentar</p>
            </div>
          ) : loadError || !invitation ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-500/30 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-lg font-bold text-white">Tautan Aktivasi Tidak Valid</h1>
                <p className="text-sm text-zinc-400">{loadError}</p>
              </div>
              <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
                <Button variant="primary" onClick={() => navigate('/')}>
                  Kembali ke Beranda
                </Button>
                <Button variant="secondary" onClick={() => navigate('/help')}>
                  Hubungi Bantuan
                </Button>
              </div>
            </div>
          ) : activatedMessage || invitation.status === 'approved' ? (
            <div className="py-4 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7 text-emerald-400" />
              </div>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <Sparkles className="w-3.5 h-3.5" />
                  Paket {planLabel} Aktif Otomatis
                </span>
                <h1 className="text-xl font-bold text-white">Aktivasi Langganan Disetujui!</h1>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {activatedMessage ||
                    `Akun ${invitation.target_email} telah aktif menggunakan paket ${planLabel} dengan kuota ${invitation.credits_to_assign.toLocaleString('id-ID')} kredit.`}
                </p>
              </div>

              <div className="rounded-xl bg-black/35 border border-white/10 p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Email Akun</span>
                  <span className="font-mono text-zinc-100">{invitation.target_email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Paket Layanan</span>
                  <span className="font-semibold text-emerald-300">{planLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Kuota Kredit</span>
                  <span className="font-semibold text-white">
                    {invitation.credits_to_assign.toLocaleString('id-ID')} Kredit
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Durasi Paket</span>
                  <span className="font-semibold text-white">{invitation.duration_days} Hari</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                {authUser ? (
                  <Button
                    variant="primary"
                    className="w-full"
                    icon={<ArrowRight className="w-4 h-4 text-black" />}
                    onClick={() => navigate('/studio')}
                  >
                    Masuk ke Fixprom Studio
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    className="w-full"
                    icon={<ArrowRight className="w-4 h-4 text-black" />}
                    onClick={() => navigate('/login')}
                  >
                    Masuk ke Akun Anda
                  </Button>
                )}
              </div>
            </div>
          ) : invitation.status === 'revoked' || invitation.status === 'expired' ? (
            <div className="py-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center mx-auto">
                {invitation.status === 'revoked' ? (
                  <XCircle className="w-6 h-6 text-red-400" />
                ) : (
                  <Clock className="w-6 h-6 text-amber-400" />
                )}
              </div>
              <div className="space-y-1.5">
                <h1 className="text-lg font-bold text-white">
                  {invitation.status === 'revoked'
                    ? 'Undangan Aktivasi Dibatalkan'
                    : 'Tautan Aktivasi Kedaluwarsa'}
                </h1>
                <p className="text-sm text-zinc-400">
                  {invitation.status === 'revoked'
                    ? 'Administrator telah membatalkan undangan aktivasi paket ini.'
                    : 'Batas waktu persetujuan (14 hari) telah berakhir. Silakan hubungi Administrator Fixprom untuk meminta kiriman ulang.'}
                </p>
              </div>
              <Button variant="secondary" onClick={() => navigate('/help')}>
                Hubungi Admin Fixprom
              </Button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <MailCheck className="w-3.5 h-3.5" />
                  Persetujuan Aktivasi Paket Fixprom
                </div>
                <h1 className="text-xl font-bold text-white">
                  Setujui Aktivasi Paket {planLabel}
                </h1>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Administrator Fixprom telah menyiapkan aktivasi paket untuk email{' '}
                  <strong className="text-zinc-100">{invitation.target_email}</strong>. Klik
                  persetujuan di bawah agar paket dan kuota kredit Anda langsung aktif otomatis.
                </p>
              </div>

              <div className="rounded-xl bg-black/35 border border-white/10 p-4 text-xs space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">Email Penerima</span>
                  <span className="font-mono font-semibold text-white">{invitation.target_email}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">Paket Layanan</span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-500/30">
                    {planLabel}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">Durasi Aktif</span>
                  <span className="font-semibold text-zinc-100">{invitation.duration_days} Hari</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-zinc-400">Alokasi Kredit</span>
                  <span className="font-semibold text-amber-300">
                    {invitation.credits_to_assign.toLocaleString('id-ID')} Kredit
                  </span>
                </div>
                {invitation.notes && (
                  <div className="pt-2 border-t border-white/10 text-zinc-400">
                    Catatan Admin: <span className="text-zinc-200">{invitation.notes}</span>
                  </div>
                )}
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-red-950/35 border border-red-500/35 text-xs text-red-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              {needsPasswordSetup ? (
                <form onSubmit={(e) => void handleConfirm(e)} className="space-y-4">
                  <div className="p-3 rounded-xl bg-cyan-950/25 border border-cyan-500/30 text-xs text-cyan-200">
                    Email <strong>{invitation.target_email}</strong> belum terdaftar di Fixprom. Buat
                    kata sandi singkat agar akun langsung dibuat &amp; paket {planLabel} aktif
                    otomatis.
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Nama Lengkap (Opsional)</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nama kreator Anda"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900/90 border border-white/10 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">
                      Buat Kata Sandi Akun (Min. 6 Karakter)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-zinc-900/90 border border-white/10 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300">Konfirmasi Kata Sandi</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ketik ulang kata sandi"
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-zinc-900/90 border border-white/10 text-sm text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={submitting}
                    className="w-full"
                    icon={<ShieldCheck className="w-4 h-4 text-black" />}
                  >
                    Buat Akun, Setujui &amp; Aktifkan {planLabel}
                  </Button>

                  <div className="relative py-1 flex items-center justify-center">
                    <div className="border-t border-white/10 w-full" />
                    <span className="bg-[#131318] px-3 text-[11px] text-zinc-500 uppercase tracking-wider shrink-0">
                      Atau
                    </span>
                    <div className="border-t border-white/10 w-full" />
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    className="w-full"
                    onClick={() => void handleGoogleContinue()}
                  >
                    Daftar / Masuk lewat Google ({invitation.target_email})
                  </Button>
                </form>
              ) : (
                <div className="space-y-3">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    loading={submitting}
                    className="w-full"
                    icon={<CheckCircle2 className="w-4 h-4 text-black" />}
                    onClick={() => void handleConfirm()}
                  >
                    Setujui &amp; Aktifkan Paket Sekarang
                  </Button>
                  <p className="text-[11px] text-center text-zinc-500 flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    Paket {planLabel} langsung aktif ke akun {invitation.target_email} segera setelah Anda klik setujui.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <p className="text-center text-[11px] text-zinc-600">
          Fixprom Security · Persetujuan aktivasi manual berbasis token sekali pakai terenkripsi.
        </p>
      </div>
    </div>
  );
};
