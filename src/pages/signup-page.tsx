import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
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
import { useAuthStore } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';
import { Button } from '@/components/ui/button';
import { GoogleAuthButton } from '@/components/auth/google-auth-button';
import { validateEmailAddress, validateEmailOnline } from '@/lib/disposable-email-validator';
import { checkTrialDeviceEligibility, markDeviceTrialClaimed } from '@/lib/device-fingerprint';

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

  useEffect(() => {
    if (initialized && user) {
      navigate('/studio', { replace: true });
    }
  }, [initialized, user, navigate]);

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

    const onlineValidation = await validateEmailOnline(email);
    if (!onlineValidation.isValid) {
      const errorMsg = language === 'en' ? onlineValidation.errorMessageEn : onlineValidation.errorMessage;
      setFieldErrors((prev) => ({ ...prev, email: errorMsg }));
      return;
    }

    const eligibility = await checkTrialDeviceEligibility(email.trim().toLowerCase());
    const isExhausted = !eligibility.eligible;
    setIsTrialExhaustedAccount(isExhausted);

    const chosenDisplayName = fullName.trim() || email.trim().toLowerCase().split('@')[0];
    const { error: authError, session } = await signUp(email.trim().toLowerCase(), password, {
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
      await markDeviceTrialClaimed(email.trim().toLowerCase());
      navigate('/studio', { replace: true });
    } else {
      await markDeviceTrialClaimed(email.trim().toLowerCase());
      setSubmitted(true);
    }
  };

  const handleGoogleSignup = async () => {
    setError(null);
    setDeviceWarning(null);
    setGoogleLoading(true);
    const { error: googleErr } = await signInWithGoogle();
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

  if (submitted) {
    return (
      <div className="min-h-screen theme-editorial bg-[#F6F4EE] text-[#141413] flex items-center justify-center px-4 py-14">
        <div className="w-full max-w-sm text-center space-y-6">
          <div className="w-14 h-14 rounded-xl bg-[#EBF5F0] border border-[#C6E4D4] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7 text-[#1F6F4A]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#141413]">
              {t('Cek Email Anda', 'Check Your Email')}
            </h1>
            <p className="text-sm text-[#57534E] leading-relaxed">
              {t('Tautan konfirmasi telah dikirim ke', 'Confirmation link sent to')}{' '}
              <span className="text-[#141413] font-semibold">{email}</span>.{' '}
              {t(
                'Klik tautan di email untuk mengaktifkan akun, lalu masuk.',
                'Click the link in the email to activate your account, then sign in.'
              )}
            </p>
          </div>

          {isTrialExhaustedAccount && (
            <div className="p-4 bg-[#FDF5ED] border border-[#EBCBA8] rounded-xl text-xs text-[#96490D] text-left space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[#141413]">
                <Info className="w-4 h-4 text-[#B85D14] shrink-0" />
                <span>{t('Pemberitahuan Kuota Akun', 'Account Quota Notice')}</span>
              </div>
              <p className="leading-relaxed text-[#57534E]">
                {t(
                  'Akun Anda berhasil didaftarkan. Karena perangkat atau jaringan ini sebelumnya telah mengklaim kuota Free Trial, akun ini memerlukan upgrade ke paket Creator Pro untuk mulai menggunakan studio.',
                  'Your account has been registered. Because this device or network previously claimed a Free Trial, an upgrade to Creator Pro is required to use studio features.'
                )}
              </p>
            </div>
          )}

          <div className="p-4 bg-white border border-[#DDD6C9] rounded-xl text-xs text-[#57534E] text-left space-y-2">
            <div className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B85D14] mt-1.5 shrink-0" />
              <span>
                {t('Periksa folder', 'Check')} <strong className="text-[#141413]">Spam</strong>{' '}
                {t('jika belum muncul di kotak masuk', 'if not in your inbox')}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B85D14] mt-1.5 shrink-0" />
              <span>
                {t('Tautan berlaku selama', 'Link valid for')}{' '}
                <strong className="text-[#141413]">{t('24 jam', '24 hours')}</strong>
              </span>
            </div>
          </div>

          <NavLink
            to="/login"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-[#141413] hover:bg-[#292724] text-[#F6F4EE] text-sm font-medium transition-colors"
          >
            {t('Ke Halaman Login', 'Go to Sign In Page')}
          </NavLink>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-editorial bg-[#F6F4EE] text-[#141413] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-sm space-y-7">
        {/* Brand Header */}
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
              {t('Buat Akun Gratis', 'Create Free Account')}
            </h1>
            <p className="text-xs text-[#57534E] mt-1">
              {t('Sudah punya akun?', 'Already have an account?')}{' '}
              <NavLink
                to="/login"
                className="text-[#B85D14] hover:text-[#96490D] font-semibold transition-colors"
              >
                {t('Masuk di sini', 'Sign in here')}
              </NavLink>
            </p>
          </div>
        </div>

        {/* Form Sheet */}
        <div className="bg-white border border-[#DDD6C9] rounded-xl p-6 sm:p-7 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#B91C1C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {deviceWarning && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#FDF5ED] border border-[#EBCBA8] text-xs text-[#96490D]">
              <AlertCircle className="w-4 h-4 text-[#B85D14] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span>{deviceWarning}</span>
                <div>
                  <NavLink to="/pricing" className="text-[#B85D14] underline font-semibold">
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
            <span className="shrink-0 mx-3 text-xs uppercase tracking-wider text-[#57534E] font-medium">
              {t('atau', 'or')}
            </span>
            <div className="grow border-t border-[#E5DFD3]" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Display Name */}
            <div className="space-y-1.5">
              <label htmlFor="signup-name" className="text-xs font-medium text-[#141413] block">
                {t('Nama Tampilan / Studio', 'Display Name / Studio')}
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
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
                  className={`w-full bg-white border rounded-lg pl-10 pr-4 py-2.5 text-base sm:text-sm text-[#141413] placeholder:text-[#78716C] outline-none transition-[border-color,box-shadow] duration-150 ${
                    fieldErrors.fullName
                      ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                      : 'border-[#CFC7B8] focus:border-[#B85D14] focus:ring-2 focus:ring-[#B85D14]/15'
                  }`}
                />
              </div>
              {fieldErrors.fullName && (
                <p className="text-xs text-[#B91C1C]">{fieldErrors.fullName}</p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="signup-email" className="text-xs font-medium text-[#141413] block">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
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
              <label htmlFor="signup-password" className="text-xs font-medium text-[#141413] block">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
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
              {password && (
                <div className="flex items-center gap-2 pt-0.5">
                  <div className="flex gap-1 flex-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className={`h-1 flex-1 rounded-full transition-colors duration-150 ${
                          i <= strength.score
                            ? strength.score <= 1
                              ? 'bg-[#B91C1C]'
                              : strength.score === 2
                              ? 'bg-[#B85D14]'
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
              <label htmlFor="signup-confirm" className="text-xs font-medium text-[#141413] block">
                {t('Konfirmasi Password', 'Confirm Password')}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#78716C] pointer-events-none" />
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
                  className={`w-full bg-white border rounded-lg pl-10 pr-10 py-2.5 text-base sm:text-sm text-[#141413] placeholder:text-[#78716C] outline-none transition-[border-color,box-shadow] duration-150 ${
                    fieldErrors.confirm
                      ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                      : confirmPassword && confirmPassword === password
                      ? 'border-[#1F6F4A] focus:border-[#1F6F4A]'
                      : 'border-[#CFC7B8] focus:border-[#B85D14] focus:ring-2 focus:ring-[#B85D14]/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#141413] transition-colors cursor-pointer"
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

        <p className="text-center text-xs text-[#57534E]">
          {t(
            'Trial 24 jam gratis setelah email dikonfirmasi. Tanpa kartu kredit.',
            '24-hour free trial after email confirmation. No credit card required.'
          )}
        </p>
      </div>
    </div>
  );
};
