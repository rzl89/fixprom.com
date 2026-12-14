import React, { useState, useRef, useEffect } from 'react';
import clsx from 'clsx';
import { useGuardedNavigate } from './navigation-guard-modal';
import {
  ShieldCheck,
  Zap,
  Calendar,
  KeyRound,
  Edit3,
  CreditCard,
  Settings,
  LogOut,
  ChevronDown,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Crown,
  HelpCircle,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useSubscriptionStore, isPaidTier, defaultCreditsForTier } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';

export const UserProfileMenu: React.FC = () => {
  const navigate = useGuardedNavigate();
  const { showToast } = useToast();
  const { t, language } = useLanguageStore();
  const { user, profile, signOut, updateDisplayName, updatePassword } = useAuthStore();
  const { subscription, getRemainingTrialHours } = useSubscriptionStore();

  const [isOpen, setIsOpen] = useState(false);
  const [isEditNameOpen, setIsEditNameOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const remainingHours = getRemainingTrialHours();
  const isPaid = isPaidTier(subscription.tier);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!user) return null;

  const displayName = profile?.display_name || user.user_metadata?.display_name || user.email?.split('@')[0] || 'Kreator';
  const initial = displayName.charAt(0).toUpperCase();
  const credits = subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier);

  const joinedDate = profile?.created_at || user.created_at;
  const formattedJoinedDate = joinedDate
    ? new Date(joinedDate).toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '-';

  const handleOpenEditName = () => {
    setNewName(displayName);
    setFormError(null);
    setIsOpen(false);
    setIsEditNameOpen(true);
  };

  const handleOpenChangePassword = () => {
    setNewPassword('');
    setConfirmPassword('');
    setFormError(null);
    setIsOpen(false);
    setIsChangePasswordOpen(true);
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setFormError(t('Nama tampilan tidak boleh kosong.', 'Display name cannot be empty.'));
      return;
    }
    setIsSubmitting(true);
    setFormError(null);

    const { error } = await updateDisplayName(newName.trim());
    setIsSubmitting(false);

    if (error) {
      setFormError(error.message || t('Gagal memperbarui nama tampilan.', 'Failed to update display name.'));
    } else {
      showToast({
        type: 'success',
        title: t('Profil Diperbarui', 'Profile Updated'),
        message: t('Nama tampilan berhasil disimpan.', 'Display name successfully saved.'),
      });
      setIsEditNameOpen(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setFormError(t('Kata sandi minimal 6 karakter.', 'Password must be at least 6 characters.'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError(t('Konfirmasi kata sandi tidak cocok.', 'Password confirmation does not match.'));
      return;
    }
    setIsSubmitting(true);
    setFormError(null);

    const { error } = await updatePassword(newPassword);
    setIsSubmitting(false);

    if (error) {
      setFormError(error.message || t('Gagal memperbarui kata sandi.', 'Failed to update password.'));
    } else {
      showToast({
        type: 'success',
        title: t('Kata Sandi Diperbarui', 'Password Updated'),
        message: t('Kata sandi baru berhasil disimpan.', 'New password successfully saved.'),
      });
      setIsChangePasswordOpen(false);
    }
  };

  const handleSignOut = async () => {
    setIsOpen(false);
    await signOut();
    navigate('/', { replace: true });
    showToast({
      type: 'info',
      title: t('Sesi Selesai', 'Session Ended'),
      message: t('Anda telah keluar dari akun.', 'You have been signed out.'),
    });
  };

  return (
    <div className="relative" ref={menuRef}>
      {/* Profile Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          'flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-xl transition-colors duration-150 group border cursor-pointer',
          isOpen
            ? 'bg-paper-subtle border-ink text-ink'
            : 'bg-white hover:bg-paper-subtle border-paper-line text-ink'
        )}
        aria-expanded={isOpen}
        aria-haspopup="true"
        title={t('Menu Profil & Akun', 'Profile & Account Menu')}
      >
        <div className="relative">
          <div
            className={clsx(
              'w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase border transition-colors duration-150',
              isPaid
                ? 'bg-ink text-paper border-ink'
                : 'bg-paper-subtle text-ink border-paper-line'
            )}
          >
            {initial}
          </div>
          {isPaid && (
            <span
              className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-cinema-accent text-white rounded-full flex items-center justify-center ring-2 ring-paper"
              title="Creator Pro"
            >
              <Crown className="w-2 h-2 fill-white" />
            </span>
          )}
        </div>

        <div className="hidden md:flex flex-col text-left leading-tight">
          <span className="text-xs font-semibold text-ink truncate max-w-30">
            {displayName}
          </span>
          <span className="text-xs text-ink-secondary font-mono">
            {subscription.tier === 'studio'
              ? 'Studio'
              : subscription.tier === 'pro'
                ? 'Pro'
                : remainingHours > 0
                  ? `${t('Trial', 'Trial')} ${remainingHours}j`
                  : t('Habis', 'Expired')}
          </span>
        </div>

        <ChevronDown
          className={clsx(
            'w-3.5 h-3.5 text-ink-secondary transition-transform duration-200 shrink-0',
            isOpen && 'rotate-180 text-cinema-accent'
          )}
        />
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div
          className="absolute right-0 top-full mt-2 w-72 sm:w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white border border-paper-line shadow-[0_18px_48px_-12px_rgba(20,20,19,0.18)] z-50 p-2 animate-fade-in"
          role="menu"
          aria-orientation="vertical"
        >
          {/* Header Card: User Info */}
          <div className="p-3.5 rounded-xl bg-paper border border-paper-line space-y-3">
            <div className="flex items-start gap-3">
              <div
                className={clsx(
                  'w-11 h-11 rounded-xl flex items-center justify-center font-bold text-base uppercase shrink-0 border',
                  isPaid
                    ? 'bg-ink text-paper border-ink'
                    : 'bg-white text-ink border-paper-line'
                )}
              >
                {initial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h4 className="font-display text-sm font-bold text-ink truncate">{displayName}</h4>
                  {isPaid && (
                    <Crown className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
                  )}
                </div>
                <p className="text-xs text-ink-secondary truncate mt-0.5">{user.email}</p>
                <div className="mt-2 flex items-center gap-1.5">
                  {isPaid ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <ShieldCheck className="w-3 h-3 text-emerald-700" />
                      {subscription.tier === 'studio' ? 'STUDIO BUSINESS' : 'CREATOR PRO'}
                    </span>
                  ) : remainingHours > 0 ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25">
                      <Zap className="w-3 h-3 text-cinema-accent" />
                      FREE TRIAL
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                      TRIAL HABIS
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Credit Summary */}
            <div className="pt-2.5 border-t border-paper-line flex items-center justify-between text-xs">
              <span className="text-ink-secondary flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-cinema-accent" />
                {t('Sisa Kredit AI:', 'Remaining Credits:')}
              </span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {credits} {t('Kredit', 'Credits')}
              </span>
            </div>

            {/* Joined Date */}
            <div className="flex items-center justify-between text-xs text-ink-secondary">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-ink-muted" />
                {t('Bergabung sejak:', 'Joined:')}
              </span>
              <span className="font-medium text-ink">{formattedJoinedDate}</span>
            </div>
          </div>

          {/* Action List */}
          <div className="py-2 space-y-1">
            <button
              type="button"
              onClick={handleOpenEditName}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-ink-secondary hover:text-ink hover:bg-paper-subtle transition-colors text-left cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
              <span>{t('Ubah Nama Tampilan', 'Edit Display Name')}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenChangePassword}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-ink-secondary hover:text-ink hover:bg-paper-subtle transition-colors text-left cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span>{t('Ganti Kata Sandi', 'Change Password')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/pricing');
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-ink-secondary hover:text-ink hover:bg-paper-subtle transition-colors text-left cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <CreditCard className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>{t('Langganan & Paket', 'Plans & Pricing')}</span>
              </span>
              {!isPaid && (
                <span className="text-xs font-semibold text-cinema-accent bg-cinema-accent/10 px-2 py-0.5 rounded-md border border-cinema-accent/25">
                  Upgrade
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/settings');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-ink-secondary hover:text-ink hover:bg-paper-subtle transition-colors text-left cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span>{t('Pengaturan Model AI', 'AI Model Settings')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/help');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-ink-secondary hover:text-ink hover:bg-paper-subtle transition-colors text-left cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-ink-muted shrink-0" />
              <span>{t('Pusat Bantuan & Kontak', 'Help & Support')}</span>
            </button>
          </div>

          {/* Logout Action */}
          <div className="pt-2 border-t border-paper-line">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-700 hover:bg-red-50 transition-colors text-left cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{t('Keluar dari Akun', 'Sign Out')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal: Ubah Nama Tampilan */}
      <Modal
        isOpen={isEditNameOpen}
        onClose={() => setIsEditNameOpen(false)}
        title={t('Ubah Nama Tampilan', 'Edit Display Name')}
        subtitle={t('Nama ini akan tampil di seluruh antarmuka studio Anda.', 'This name appears across your studio interface.')}
        maxWidth="md"
      >
        <form onSubmit={handleSaveName} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            label={t('Nama Tampilan Baru', 'New Display Name')}
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Contoh: Rizal Studio"
            maxLength={50}
            required
          />

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button type="button" variant="secondary" size="sm" onClick={() => setIsEditNameOpen(false)}>
              {t('Batal', 'Cancel')}
            </Button>
            <Button
              type="submit"
              variant="ink"
              size="sm"
              loading={isSubmitting}
              icon={<CheckCircle2 className="w-3.5 h-3.5" />}
            >
              {isSubmitting ? t('Menyimpan...', 'Saving...') : t('Simpan Perubahan', 'Save Changes')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Ganti Kata Sandi */}
      <Modal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
        title={t('Ganti Kata Sandi', 'Change Password')}
        subtitle={t('Gunakan kata sandi baru yang kuat minimal 6 karakter.', 'Use a strong password of at least 6 characters.')}
        maxWidth="md"
      >
        <form onSubmit={handleSavePassword} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            label={t('Kata Sandi Baru', 'New Password')}
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            minLength={6}
            required
          />

          <Input
            label={t('Konfirmasi Kata Sandi Baru', 'Confirm New Password')}
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi kata sandi baru"
            minLength={6}
            required
          />

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <Button type="button" variant="secondary" size="sm" onClick={() => setIsChangePasswordOpen(false)}>
              {t('Batal', 'Cancel')}
            </Button>
            <Button
              type="submit"
              variant="ink"
              size="sm"
              loading={isSubmitting}
              icon={<KeyRound className="w-3.5 h-3.5" />}
            >
              {isSubmitting ? t('Memperbarui...', 'Updating...') : t('Ubah Kata Sandi', 'Update Password')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
