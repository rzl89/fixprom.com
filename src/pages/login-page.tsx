import { promoPath } from '@/lib/guest-promo';
import React, { useState, useEffect } from 'react';
import { NavLink, Navigate, useNavigate, useLocation } from 'react-router-dom';
import {
  Mail,
  Lock,
  LogIn,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useAuthStore, hasPersistedAuthSessionHint } from '@/stores/auth-store';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { Button } from '@/components/ui/button';
import { FixpromLogo } from '@/components/ui/fixprom-logo';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';
import { validateEmailAddress, validateEmailOnline } from '@/lib/disposable-email-validator';
import { resolvePostLoginDestination } from '@/lib/studio-ux-guards';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signInWithGoogle, resendConfirmation, loading, user, initialized } = useAuthStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    try {
      const fullHash = typeof window !== 'undefined' ? window.location.hash : '';
      const fullSearch = typeof window !== 'undefined' ? window.location.search : '';
      const raw = `${fullSearch}&${fullHash}`;
      if (raw.includes('error=')) {
        const match = raw.match(/error_description=([^&]+)/);
        if (match && match[1]) {
          return `Tautan tidak valid atau login dibatalkan: ${decodeURIComponent(match[1].replace(/\+/g, ' '))}`;
        }
      }
    } catch {
      // ignore
    }
    return null;
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(
    () => (location.state as any)?.message || null
  );
  const [isEmailUnconfirmed, setIsEmailUnconfirmed] = useState(false);
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const isBusy = loading || submitting || Boolean(user);

  const promoDestination = promoPath('/pricing', location.search);
  const destination = promoDestination || resolvePostLoginDestination((location.state as any)?.from?.pathname);

  // Warm above-the-fold /studio category thumbnails in idle background while user types credentials
  useEffect(() => {
    const timer = setTimeout(() => {
      for (const cat of CONTENT_CATEGORIES.slice(0, 8)) {
        if (cat.thumbnailUrl) {
          const img = new Image();
          img.src = cat.thumbnailUrl;
        }
      }
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  const validate = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) errors.email = 'Email wajib diisi';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Format email tidak valid';
    if (!password) errors.password = 'Password wajib diisi';
    else if (password.length < 6) errors.password = 'Password minimal 6 karakter';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsEmailUnconfirmed(false);

    if (!validate()) return;

    const localValidation = validateEmailAddress(email);
    if (!localValidation.isValid && localValidation.isDisposable) {
      setError(
        'Akun dengan penyedia email sementara (disposable/temp email) dinonaktifkan. Silakan gunakan akun dengan email resmi.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const onlineValidation = await validateEmailOnline(email);
      if (!onlineValidation.isValid && onlineValidation.isDisposable) {
        setError(
          'Akun dengan penyedia email sementara (disposable/temp email) dinonaktifkan. Silakan gunakan akun dengan email resmi.'
        );
        setSubmitting(false);
        return;
      }

      const { error: authError } = await signIn(email.trim().toLowerCase(), password);

      if (authError) {
        setSubmitting(false);
        const msg = authError.message || '';
        if (
          msg.includes('Invalid login credentials') ||
          msg.includes('invalid_grant') ||
          msg.includes('Invalid email or password')
        ) {
          setError('Email atau password salah. Periksa kembali dan coba lagi.');
        } else if (msg.includes('Email not confirmed') || msg.includes('email_not_confirmed')) {
          setError('Email belum dikonfirmasi. Silakan periksa inbox atau spam email Anda.');
          setIsEmailUnconfirmed(true);
        } else if (msg.includes('rate limit') || msg.includes('over_email_send_rate_limit')) {
          setError('Terlalu banyak percobaan. Silakan tunggu beberapa saat sebelum mencoba lagi.');
        } else {
          setError(msg || 'Terjadi kesalahan saat masuk. Coba lagi.');
        }
      } else {
        // Keep submitting=true through navigation so spinner never snaps off for 1 frame before /studio paints
        navigate(destination, { replace: true });
      }
    } catch (err: any) {
      setSubmitting(false);
      setError(err?.message || 'Terjadi kesalahan saat masuk. Coba lagi.');
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) {
      setFieldErrors({ email: 'Masukkan email terlebih dahulu' });
      return;
    }
    setResending(true);
    try {
      const { error: resendErr } = await resendConfirmation(email.trim().toLowerCase());
      if (resendErr) {
        setError(resendErr.message);
      } else {
        setSuccessMessage('Email konfirmasi baru telah dikirim! Cek inbox atau folder spam Anda.');
        setIsEmailUnconfirmed(false);
      }
    } catch (e: any) {
      setError(e.message || 'Gagal mengirim ulang email');
    } finally {
      setResending(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setSuccessMessage(null);
    setGoogleLoading(true);
    const { error: googleErr } = await signInWithGoogle(destination);
    if (googleErr) {
      setGoogleLoading(false);
      setError(googleErr.message || 'Gagal masuk dengan Google. Silakan coba lagi.');
    }
  };

  if (initialized && user && !submitting) {
    return (
      <>
        <div className="min-h-screen bg-paper flex items-center justify-center">
          <div className="text-center space-y-3">
            <FixpromLogo className="w-10 h-10 mx-auto" />
            <div className="w-6 h-6 border-2 border-cinema-accent/25 border-t-cinema-accent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-ink-secondary">{promoDestination ? 'Memuat pilihan paket…' : 'Memuat ruang kerja studio...'}</p>
          </div>
        </div>
        <Navigate to={destination} replace />
      </>
    );
  }

  if (!initialized && hasPersistedAuthSessionHint()) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="text-center space-y-3">
          <FixpromLogo className="w-10 h-10 mx-auto" />
          <div className="w-6 h-6 border-2 border-cinema-accent/25 border-t-cinema-accent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-ink-secondary">{promoDestination ? 'Memuat pilihan paket…' : 'Memuat ruang kerja studio...'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-editorial bg-paper text-ink flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-sm space-y-7">
        {/* Editorial Brand Header */}
        <div className="text-center space-y-3">
          <NavLink to="/" className="inline-flex items-center gap-2.5 group">
            <FixpromLogo className="w-10 h-10 transition-transform duration-150 ease-out group-hover:scale-[1.03]" />
            <div className="text-left">
              <span className="font-display text-base font-bold tracking-tight text-ink block leading-none">
                Fixprom
              </span>
              <span className="text-xs text-ink-secondary block mt-0.5">Storyboard & Prompt Studio</span>
            </div>
          </NavLink>
          <div className="pt-2">
            <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
              {promoDestination ? 'Masuk untuk menggunakan voucher' : 'Masuk ke Studio'}
            </h1>
            <p className="text-xs text-ink-secondary mt-1">
              Belum punya akun?{' '}
              <NavLink
                to={promoPath('/signup', location.search) || '/signup'}
                className="text-cinema-accent hover:text-[#96490D] font-semibold transition-colors"
              >
                Daftar gratis
              </NavLink>
            </p>
          </div>
        </div>

        {/* Form Sheet */}
        <div className="bg-white border border-paper-line rounded-xl p-6 sm:p-7 space-y-5">
          {successMessage && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#EBF5F0] border border-[#C6E4D4] text-xs text-[#1F6F4A]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {error && (
            <div className="space-y-2">
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#B91C1C]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>

              {isEmailUnconfirmed && (
                <button
                  type="button"
                  onClick={handleResendConfirmation}
                  disabled={resending}
                  className="w-full py-2 px-3 rounded-lg bg-[#FDF5ED] hover:bg-[#FAEBDD] text-cinema-accent text-xs font-semibold border border-[#EBCBA8] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  <span>{resending ? 'Mengirim ulang...' : 'Kirim Ulang Email Konfirmasi'}</span>
                </button>
              )}
            </div>
          )}

          <GoogleAuthButton
            label="Lanjutkan dengan Google"
            loading={googleLoading}
            disabled={isBusy}
            surface="light"
            onClick={handleGoogleLogin}
          />

          <div className="relative flex items-center py-1">
            <div className="grow border-t border-[#E5DFD3]" />
            <span className="shrink-0 mx-3 text-xs uppercase tracking-wider text-ink-secondary font-medium">
              atau
            </span>
            <div className="grow border-t border-[#E5DFD3]" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-xs font-medium text-ink block">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  disabled={isBusy}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="nama@email.com"
                  autoComplete="email"
                  className={`w-full bg-white border rounded-lg pl-10 pr-4 py-2.5 text-base sm:text-sm text-ink placeholder:text-ink-muted outline-none transition-[border-color,box-shadow] duration-150 ${fieldErrors.email
                    ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                    : 'border-[#CFC7B8] focus:border-cinema-accent focus:ring-2 focus:ring-[#B85D14]/15'
                    }`}
                />
              </div>
              {fieldErrors.email && <p className="text-xs text-[#B91C1C]">{fieldErrors.email}</p>}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label htmlFor="login-password" className="text-xs font-medium text-ink block">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  disabled={isBusy}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password)
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="Minimal 6 karakter"
                  autoComplete="current-password"
                  className={`w-full bg-white border rounded-lg pl-10 pr-10 py-2.5 text-base sm:text-sm text-ink placeholder:text-ink-muted outline-none transition-[border-color,box-shadow] duration-150 ${fieldErrors.password
                    ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                    : 'border-[#CFC7B8] focus:border-cinema-accent focus:ring-2 focus:ring-[#B85D14]/15'
                    }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-[#B91C1C]">{fieldErrors.password}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="ink"
              size="md"
              loading={isBusy}
              icon={<LogIn className="w-4 h-4" />}
              className="w-full"
            >
              {promoDestination ? 'Masuk untuk menggunakan voucher' : 'Masuk ke Studio'}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-ink-secondary">
          Dengan masuk, Anda menyetujui{' '}
          <NavLink to="/privacy" className="underline hover:text-ink">
            Kebijakan Privasi
          </NavLink>{' '}
          Fixprom.
        </p>
      </div>
    </div>
  );
};
