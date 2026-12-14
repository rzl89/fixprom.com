import React, { useState } from 'react';
import { NavLink, Navigate, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  UserPlus,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { useAuthStore, hasPersistedAuthSessionHint } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';
import { Button } from '@/components/ui/button';
import { FixpromLogo } from '@/components/ui/fixprom-logo';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';
import { TurnstileWidget } from '@/components/ui/turnstile-widget';
import { validateEmailAddress, validateEmailOnline } from '@/lib/disposable-email-validator';
import { checkTrialDeviceEligibility, markDeviceTrialClaimed } from '@/lib/device-fingerprint';
import { isTurnstileEnabled, verifyTurnstileToken } from '@/lib/turnstile';

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { signUp, signInWithGoogle, loading, user, initialized } = useAuthStore();
  const { language, t } = useLanguageStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirm?: string;
  }>({});
  const [submitted, setSubmitted] = useState(false);
  const [isTrialExhaustedAccount, setIsTrialExhaustedAccount] = useState(false);
  const [deviceWarning, setDeviceWarning] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const turnstileEnabled = isTurnstileEnabled();

  const passwordStrength = (p: string): { score: number; label: string; color: string } => {
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    const labels = [
      '',
      t('Lemah', 'Weak'),
      t('Cukup', 'Fair'),
      t('Baik', 'Good'),
      t('Kuat', 'Strong'),
    ];
    const colors = ['', 'text-[#B91C1C]', 'text-[#B85D14]', 'text-[#9A6B12]', 'text-[#1F6F4A]'];
    return { score, label: labels[score] || '', color: colors[score] || '' };
  };

  const strength = password ? passwordStrength(password) : { score: 0, label: '', color: '' };

  const validate = (): boolean => {
    const errors: { fullName?: string; email?: string; password?: string; confirm?: string } = {};

    if (fullName.trim() && fullName.trim().length < 2) {
      errors.fullName = t('Nama minimal 2 karakter', 'Name must be at least 2 characters');
    }

    const emailValidation = validateEmailAddress(email);
    if (!emailValidation.isValid) {
      errors.email = language === 'en' ? emailValidation.errorMessageEn : emailValidation.errorMessage;
    }

    if (!password) {
      errors.password = t('Password wajib diisi', 'Password is required');
    } else if (password.length < 6) {
      errors.password = t('Password minimal 6 karakter', 'Password must be at least 6 characters');
    }

    if (!confirmPassword) {
      errors.confirm = t('Konfirmasi password wajib diisi', 'Password confirmation is required');
    } else if (password !== confirmPassword) {
      errors.confirm = t('Password tidak cocok', 'Passwords do not match');
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDeviceWarning(null);
    if (!validate()) return;

    const cleanEmail = email.trim().toLowerCase();
    const onlineValidation = await validateEmailOnline(cleanEmail);
    if (!onlineValidation.isValid) {
      const errorMsg = language === 'en' ? onlineValidation.errorMessageEn : onlineValidation.errorMessage;
      setFieldErrors((prev) => ({ ...prev, email: errorMsg }));
      return;
    }

    let verifiedTurnstileProof: string | undefined;
    if (turnstileEnabled) {
      if (!turnstileToken) {
        setError(
          t(
            'Silakan selesaikan verifikasi keamanan anti-bot terlebih dahulu.',
            'Please complete the anti-bot security verification first.'
          )
        );
        return;
      }
      const cfVerify = await verifyTurnstileToken(turnstileToken, 'signup');
      if (!cfVerify.success) {
        setTurnstileToken('');
        setError(cfVerify.message);
        return;
      }
      verifiedTurnstileProof = cfVerify.turnstileProof;
    }

    const eligibility = await checkTrialDeviceEligibility(cleanEmail);
    if (!eligibility.eligible && eligibility.reason === 'VERIFICATION_UNAVAILABLE') {
      setError(language === 'en' ? eligibility.messageEn : eligibility.messageId);
      return;
    }
    if (!eligibility.eligible && eligibility.reason === 'EMAIL_ALREADY_USED_TRIAL') {
      setError(language === 'en' ? eligibility.messageEn : eligibility.messageId);
      return;
    }

    const isExhausted = !eligibility.eligible;
    if (isExhausted) {
      setDeviceWarning(language === 'en' ? eligibility.messageEn : eligibility.messageId);
    }
    setIsTrialExhaustedAccount(isExhausted);

    const chosenDisplayName = fullName.trim() || cleanEmail.split('@')[0];
    const { error: authError, session, user: registeredUser } = await signUp(cleanEmail, password, {
      display_name: chosenDisplayName,
      is_trial_exhausted: isExhausted,
    });

    if (authError) {
      if (
        authError.message.includes('already registered') ||
        authError.message.includes('User already registered')
      ) {
        setError(
          t(
            'Email ini sudah terdaftar. Silakan login atau gunakan email lain.',
            'This email is already registered. Please sign in or use another email.'
          )
        );
      } else {
        setError(authError.message);
      }
    } else if (session) {
      if (!isExhausted) {
        await markDeviceTrialClaimed(cleanEmail, registeredUser?.id, verifiedTurnstileProof);
      }
      navigate('/studio', { replace: true });
    } else {
      if (!isExhausted) {
        await markDeviceTrialClaimed(cleanEmail, registeredUser?.id, verifiedTurnstileProof);
      }
      setSubmitted(true);
    }
  };

  const handleGoogleSignup = async () => {
    setError(null);
    setDeviceWarning(null);
    setGoogleLoading(true);
    const { error: googleErr } = await signInWithGoogle('/studio');
    if (googleErr) {
      setGoogleLoading(false);
      setError(
        googleErr.message ||
        t(
          'Gagal mendaftar dengan Google. Silakan coba lagi.',
          'Failed to sign up with Google. Please try again.'
        )
      );
    }
  };

  if (initialized && user) {
    return (
      <>
        <div className="min-h-screen bg-paper flex items-center justify-center">
          <div className="text-center space-y-3">
            <FixpromLogo className="w-10 h-10 mx-auto" />
            <div className="w-6 h-6 border-2 border-cinema-accent/25 border-t-cinema-accent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-ink-secondary">Memuat ruang kerja studio...</p>
          </div>
        </div>
        <Navigate to="/studio" replace />
      </>
    );
  }

  if (!initialized && hasPersistedAuthSessionHint()) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="text-center space-y-3">
          <FixpromLogo className="w-10 h-10 mx-auto" />
          <div className="w-6 h-6 border-2 border-cinema-accent/25 border-t-cinema-accent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-ink-secondary">Memuat ruang kerja studio...</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen theme-editorial bg-paper text-ink flex items-center justify-center px-4 py-14">
        <div className="w-full max-w-sm text-center space-y-6">
          <div className="w-14 h-14 rounded-xl bg-[#EBF5F0] border border-[#C6E4D4] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7 text-[#1F6F4A]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-ink">
              {t('Cek Email Anda', 'Check Your Email')}
            </h1>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {t('Tautan konfirmasi telah dikirim ke', 'Confirmation link sent to')}{' '}
              <span className="text-ink font-semibold">{email}</span>.{' '}
              {t(
                'Klik tautan di email untuk mengaktifkan akun, lalu masuk.',
                'Click the link in the email to activate your account, then sign in.'
              )}
            </p>
          </div>

          {isTrialExhaustedAccount && (
            <div className="p-4 bg-[#FDF5ED] border border-[#EBCBA8] rounded-xl text-xs text-[#96490D] text-left space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <Info className="w-4 h-4 text-cinema-accent shrink-0" />
                <span>{t('Pemberitahuan Kuota Akun', 'Account Quota Notice')}</span>
              </div>
              <p className="leading-relaxed text-ink-secondary">
                {t(
                  'Akun Anda berhasil didaftarkan. Karena perangkat atau jaringan ini sebelumnya telah mengklaim kuota Free Trial, akun ini memerlukan upgrade ke paket Creator Pro untuk mulai menggunakan studio.',
                  'Your account has been registered. Because this device or network previously claimed a Free Trial, an upgrade to Creator Pro is required to use studio features.'
                )}
              </p>
            </div>
          )}

          <div className="p-4 bg-white border border-paper-line rounded-xl text-xs text-ink-secondary text-left space-y-2">
            <div className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cinema-accent mt-1.5 shrink-0" />
              <span>
                {t('Periksa folder', 'Check')} <strong className="text-ink">Spam</strong>{' '}
                {t('jika belum muncul di kotak masuk', 'if not in your inbox')}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cinema-accent mt-1.5 shrink-0" />
              <span>
                {t('Tautan berlaku selama', 'Link valid for')}{' '}
                <strong className="text-ink">{t('24 jam', '24 hours')}</strong>
              </span>
            </div>
          </div>

          <NavLink
            to="/login"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-ink hover:bg-[#292724] text-paper text-sm font-medium transition-colors"
          >
            {t('Ke Halaman Login', 'Go to Sign In Page')}
          </NavLink>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-editorial bg-paper text-ink flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-sm space-y-7">
        {/* Brand Header */}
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
              {t('Buat Akun Gratis', 'Create Free Account')}
            </h1>
            <p className="text-xs text-ink-secondary mt-1">
              {t('Sudah punya akun?', 'Already have an account?')}{' '}
              <NavLink
                to="/login"
                className="text-cinema-accent hover:text-[#96490D] font-semibold transition-colors"
              >
                {t('Masuk di sini', 'Sign in here')}
              </NavLink>
            </p>
          </div>
        </div>

        {/* Form Sheet */}
        <div className="bg-white border border-paper-line rounded-xl p-6 sm:p-7 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#B91C1C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {deviceWarning && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FDF5ED] border border-[#EBCBA8] text-xs text-[#96490D]">
              <AlertCircle className="w-4 h-4 text-cinema-accent shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span>{deviceWarning}</span>
                <div>
                  <NavLink to="/pricing" className="text-cinema-accent underline font-semibold">
                    {t('Lihat Paket Creator Pro', 'View Creator Pro Plans')} →
                  </NavLink>
                </div>
              </div>
            </div>
          )}

          <GoogleAuthButton
            label={t('Lanjutkan dengan Google', 'Continue with Google')}
            loading={googleLoading}
            disabled={loading}
            surface="light"
            onClick={handleGoogleSignup}
          />

          <div className="relative flex items-center py-1">
            <div className="grow border-t border-[#E5DFD3]" />
            <span className="shrink-0 mx-3 text-xs uppercase tracking-wider text-ink-secondary font-medium">
              {t('atau', 'or')}
            </span>
            <div className="grow border-t border-[#E5DFD3]" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Display Name */}
            <div className="space-y-1.5">
              <label htmlFor="signup-name" className="text-xs font-medium text-ink block">
                {t('Nama Tampilan / Studio', 'Display Name / Studio')}
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted pointer-events-none" />
                <input
                  id="signup-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                  }}
                  placeholder={t('Contoh: Rizal Studio', 'e.g. Rizal Studio')}
                  maxLength={50}
                  autoComplete="name"
                  className={`w-full bg-white border rounded-lg pl-10 pr-4 py-2.5 text-base sm:text-sm text-ink placeholder:text-ink-muted outline-none transition-[border-color,box-shadow] duration-150 ${fieldErrors.fullName
                    ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                    : 'border-[#CFC7B8] focus:border-cinema-accent focus:ring-2 focus:ring-[#B85D14]/15'
                    }`}
                />
              </div>
              {fieldErrors.fullName && (
                <p className="text-xs text-[#B91C1C]">{fieldErrors.fullName}</p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="signup-email" className="text-xs font-medium text-ink block">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted pointer-events-none" />
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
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
              <label htmlFor="signup-password" className="text-xs font-medium text-ink block">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted pointer-events-none" />
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                  }}
                  placeholder={t('Minimal 6 karakter', 'At least 6 characters')}
                  autoComplete="new-password"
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
              {password && (
                <div className="flex items-center gap-2 pt-0.5">
                  <div className="flex gap-1 flex-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-colors duration-150 ${i <= strength.score
                          ? strength.score <= 1
                            ? 'bg-[#B91C1C]'
                            : strength.score === 2
                              ? 'bg-cinema-accent'
                              : strength.score === 3
                                ? 'bg-[#C4841D]'
                                : 'bg-[#1F6F4A]'
                          : 'bg-[#E5DFD3]'
                          }`}
                      />
                    ))}
                  </div>
                  <span className={`text-xs font-medium ${strength.color}`}>{strength.label}</span>
                </div>
              )}
              {fieldErrors.password && (
                <p className="text-xs text-[#B91C1C]">{fieldErrors.password}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label htmlFor="signup-confirm" className="text-xs font-medium text-ink block">
                {t('Konfirmasi Password', 'Confirm Password')}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted pointer-events-none" />
                <input
                  id="signup-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirm) setFieldErrors((p) => ({ ...p, confirm: undefined }));
                  }}
                  placeholder={t('Ulangi password', 'Repeat password')}
                  autoComplete="new-password"
                  className={`w-full bg-white border rounded-lg pl-10 pr-10 py-2.5 text-base sm:text-sm text-ink placeholder:text-ink-muted outline-none transition-[border-color,box-shadow] duration-150 ${fieldErrors.confirm
                    ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                    : confirmPassword && confirmPassword === password
                      ? 'border-[#1F6F4A] focus:border-[#1F6F4A]'
                      : 'border-[#CFC7B8] focus:border-cinema-accent focus:ring-2 focus:ring-[#B85D14]/15'
                    }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                  aria-label={showConfirm ? 'Sembunyikan konfirmasi' : 'Tampilkan konfirmasi'}
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword && confirmPassword === password && !fieldErrors.confirm && (
                <p className="text-xs text-[#1F6F4A] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {t('Password cocok', 'Passwords match')}
                </p>
              )}
              {fieldErrors.confirm && (
                <p className="text-xs text-[#B91C1C]">{fieldErrors.confirm}</p>
              )}
            </div>

            {turnstileEnabled && (
              <TurnstileWidget
                action="signup"
                onVerify={(tok) => setTurnstileToken(tok)}
                onExpire={() => setTurnstileToken('')}
                onError={() => setTurnstileToken('')}
              />
            )}

            <Button
              type="submit"
              variant="ink"
              size="md"
              loading={loading}
              icon={<UserPlus className="w-4 h-4" />}
              className="w-full"
            >
              {t('Daftar & Aktifkan Akun', 'Sign Up & Activate')}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-ink-secondary">
          {t(
            'Trial 24 jam gratis (25 Kredit AI · semua fitur terbuka) setelah email dikonfirmasi. Tanpa kartu kredit.',
            '24-hour free trial (25 AI Credits · all features unlocked) after email confirmation. No credit card required.'
          )}
        </p>
      </div>
    </div>
  );
};
