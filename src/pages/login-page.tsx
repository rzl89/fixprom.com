import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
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
import { useAuthStore } from '@/stores/auth-store';
import { Button } from '@/components/ui/button';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';
import { validateEmailAddress, validateEmailOnline } from '@/lib/disposable-email-validator';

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
  const [googleLoading, setGoogleLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const destination = (location.state as any)?.from?.pathname || '/studio';

  useEffect(() => {
    if (initialized && user) {
      navigate(destination, { replace: true });
    }
  }, [initialized, user, navigate, destination]);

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

    const onlineValidation = await validateEmailOnline(email);
    if (!onlineValidation.isValid && onlineValidation.isDisposable) {
      setError(
        'Akun dengan penyedia email sementara (disposable/temp email) dinonaktifkan. Silakan gunakan akun dengan email resmi.'
      );
      return;
    }

    const { error: authError } = await signIn(email.trim().toLowerCase(), password);

    if (authError) {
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
      navigate(destination, { replace: true });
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
    const { error: googleErr } = await signInWithGoogle();
    if (googleErr) {
      setGoogleLoading(false);
      setError(googleErr.message || 'Gagal masuk dengan Google. Silakan coba lagi.');
    }
  };

  return (
    <div className="min-h-screen theme-editorial bg-[#F6F4EE] text-[#141413] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-sm space-y-7">
        {/* Editorial Brand Header */}
        <div className="text-center space-y-3">
          <NavLink to="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#CFC7B8] bg-white transition-transform duration-150 ease-[var(--ease-out)] group-hover:scale-[1.03] shrink-0">
              <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
            </div>
            <div className="text-left">
              <span className="font-display text-base font-bold tracking-tight text-[#141413] block leading-none">
                Fixprom
              </span>
              <span className="text-xs text-[#57534E] block mt-0.5">Storyboard & Prompt Studio</span>
            </div>
          </NavLink>
          <div className="pt-2">
            <h1 className="font-display text-2xl font-bold text-[#141413] tracking-tight">
              Masuk ke Studio
            </h1>
            <p className="text-xs text-[#57534E] mt-1">
              Belum punya akun?{' '}
              <NavLink
                to="/signup"
                className="text-[#B85D14] hover:text-[#96490D] font-semibold transition-colors"
              >
                Daftar gratis
              </NavLink>
            </p>
          </div>
        </div>

        {/* Form Sheet */}
        <div className="bg-white border border-[#DDD6C9] rounded-xl p-6 sm:p-7 space-y-5">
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
                  className="w-full py-2 px-3 rounded-lg bg-[#FDF5ED] hover:bg-[#FAEBDD] text-[#B85D14] text-xs font-semibold border border-[#EBCBA8] flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
            disabled={loading}
            surface="light"
            onClick={handleGoogleLogin}
          />

          <div className="relative flex items-center py-1">
            <div className="grow border-t border-[#E5DFD3]" />
            <span className="shrink-0 mx-3 text-xs uppercase tracking-wider text-[#57534E] font-medium">
              atau
            </span>
            <div className="grow border-t border-[#E5DFD3]" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="text-xs font-medium text-[#141413] block">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  disabled={loading}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="nama@email.com"
                  autoComplete="email"
                  className={`w-full bg-white border rounded-lg pl-10 pr-4 py-2.5 text-base sm:text-sm text-[#141413] placeholder:text-[#78716C] outline-none transition-[border-color,box-shadow] duration-150 ${
                    fieldErrors.email
                      ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                      : 'border-[#CFC7B8] focus:border-[#B85D14] focus:ring-2 focus:ring-[#B85D14]/15'
                  }`}
                />
              </div>
              {fieldErrors.email && <p className="text-xs text-[#B91C1C]">{fieldErrors.email}</p>}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label htmlFor="login-password" className="text-xs font-medium text-[#141413] block">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  disabled={loading}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password)
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  placeholder="Minimal 6 karakter"
                  autoComplete="current-password"
                  className={`w-full bg-white border rounded-lg pl-10 pr-10 py-2.5 text-base sm:text-sm text-[#141413] placeholder:text-[#78716C] outline-none transition-[border-color,box-shadow] duration-150 ${
                    fieldErrors.password
                      ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                      : 'border-[#CFC7B8] focus:border-[#B85D14] focus:ring-2 focus:ring-[#B85D14]/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#141413] transition-colors cursor-pointer"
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
              loading={loading}
              icon={<LogIn className="w-4 h-4" />}
              className="w-full"
            >
              Masuk ke Studio
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-[#57534E]">
          Dengan masuk, Anda menyetujui{' '}
          <NavLink to="/privacy" className="underline hover:text-[#141413]">
            Kebijakan Privasi
          </NavLink>{' '}
          Fixprom.
        </p>
      </div>
    </div>
  );
};
