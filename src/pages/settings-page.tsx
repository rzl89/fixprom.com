import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProjectStore } from '@/stores/project-store';
import { useLanguageStore, type Language } from '@/stores/language-store';
import { useNavigationGuardStore } from '@/stores/navigation-guard-store';
import { useAuthStore } from '@/stores/auth-store';
import {
  useSubscriptionStore,
  isPaidTier,
  defaultCreditsForTier,
} from '@/stores/subscription-store';
import { useGuardedNavigate } from '@/components/layout/navigation-guard-modal';
import { MODEL_CAPABILITIES, getModelCapability } from '@/lib/model-catalog';
import { VISUAL_STYLES } from '@/lib/visual-styles-catalog';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  readLocalStudioPreferences,
  hydrateStudioPreferencesFromCloudUser,
  saveStudioPreferencesToCloud,
  formatCreditActionLabel,
  DEFAULT_STUDIO_PREFERENCES,
  type StudioPreferences,
  type DefaultVisualStylePref,
  type CreditHistoryItem,
} from '@/lib/studio-preferences';
import {
  BentoTile,
  Button,
  Badge,
  Select,
  Input,
  Tabs,
} from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import {
  Cpu,
  ExternalLink,
  CheckCircle2,
  Sliders,
  Sparkles,
  Film,
  Info,
  AlertTriangle,
  RotateCcw,
  UserCircle2,
  Lock,
  Zap,
  Globe,
  KeyRound,
  Terminal,
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  Cloud,
  ArrowUpRight,
  LogOut,
  History,
  CreditCard,
} from 'lucide-react';
import type {
  Platform,
  DurationRange,
  DialogLanguage,
  DialogueMode,
  CameraPerspectiveMode,
} from '@/types';

type SettingsTabId = 'profile' | 'studio' | 'credits';

export const SettingsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const guardedNavigate = useGuardedNavigate();
  const { showToast } = useToast();
  const { language, setLanguage, t } = useLanguageStore();
  const { user, profile, updateDisplayName, updatePassword, signOut } = useAuthStore();
  const { subscription, auditLogs, getRemainingTrialHours, syncSubscriptionWithProfile } =
    useSubscriptionStore();
  const { currentProject, setTargetModel, updateCurrentProject } = useProjectStore();

  const rawTab = searchParams.get('tab');
  const activeTab: SettingsTabId =
    rawTab === 'studio' || rawTab === 'credits' || rawTab === 'profile' ? rawTab : 'profile';

  const handleTabChange = (nextId: string) => {
    const valid: SettingsTabId =
      nextId === 'studio' || nextId === 'credits' ? nextId : 'profile';
    setSearchParams({ tab: valid }, { replace: true });
  };

  // ── 1. Profile & Security State ───────────────────────────────────────────
  const currentDisplayName =
    profile?.display_name ||
    (user?.user_metadata?.display_name as string | undefined) ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    '';

  const [displayNameDraft, setDisplayNameDraft] = useState<string | null>(null);
  const effectiveDisplayNameInput = displayNameDraft ?? currentDisplayName;
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [copiedUserId, setCopiedUserId] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const authProvider = useMemo(() => {
    const provider =
      (user?.app_metadata?.provider as string | undefined) ||
      user?.identities?.[0]?.provider ||
      'email';
    return provider === 'google' ? 'Google OAuth' : 'Email & Password';
  }, [user]);

  const memberSinceLabel = useMemo(() => {
    const rawDate = profile?.created_at || user?.created_at;
    if (!rawDate) return '—';
    try {
      return new Date(rawDate).toLocaleDateString(language === 'en' ? 'en-US' : 'id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '—';
    }
  }, [profile?.created_at, user?.created_at, language]);

  const handleSaveProfileName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = effectiveDisplayNameInput.trim();
    if (!trimmed) {
      showToast({
        type: 'error',
        title: t('Nama Kosong', 'Empty Name'),
        message: t('Nama tampilan tidak boleh kosong.', 'Display name cannot be empty.'),
      });
      return;
    }
    setIsSavingProfile(true);
    const { error } = await updateDisplayName(trimmed);
    setIsSavingProfile(false);
    if (error) {
      showToast({
        type: 'error',
        title: t('Gagal Menyimpan Profil', 'Failed to Save Profile'),
        message: error.message,
      });
      return;
    }
    setDisplayNameDraft(null);
    showToast({
      type: 'success',
      title: t('Profil Diperbarui', 'Profile Updated'),
      message: t(
        'Nama tampilan Anda berhasil disimpan dan disinkronkan.',
        'Your display name has been saved and synced.'
      ),
    });
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast({
        type: 'error',
        title: t('Kata Sandi Terlalu Pendek', 'Password Too Short'),
        message: t(
          'Gunakan minimal 8 karakter demi keamanan akun Anda.',
          'Please use at least 8 characters for account security.'
        ),
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast({
        type: 'error',
        title: t('Konfirmasi Tidak Cocok', 'Passwords Do Not Match'),
        message: t(
          'Kata sandi baru dan konfirmasi kata sandi harus sama persis.',
          'New password and confirmation must match.'
        ),
      });
      return;
    }
    setIsSavingPassword(true);
    const { error } = await updatePassword(newPassword);
    setIsSavingPassword(false);
    if (error) {
      showToast({
        type: 'error',
        title: t('Gagal Mengubah Kata Sandi', 'Password Update Failed'),
        message: error.message,
      });
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    showToast({
      type: 'success',
      title: t('Kata Sandi Diperbarui', 'Password Updated'),
      message: t(
        'Kata sandi akun Anda berhasil diperbarui.',
        'Your account password has been updated.'
      ),
    });
  };

  const handleCopyUserId = async () => {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedUserId(true);
      setTimeout(() => setCopiedUserId(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSignOutClick = async () => {
    guardedNavigate('/', { replace: true });
    if (
      Object.keys(useNavigationGuardStore.getState().activeTasks).length === 0 &&
      !useNavigationGuardStore.getState().unsavedSettings.isDirty
    ) {
      await signOut();
    }
  };

  // ── 2. Studio Default Preferences & Cloud Sync State ──────────────────────
  const initialLoadedPrefs = useMemo<StudioPreferences>(() => {
    const cloudHydrated = hydrateStudioPreferencesFromCloudUser(user);
    const base = cloudHydrated || readLocalStudioPreferences();
    return {
      ...base,
      defaultModelId: currentProject?.targetModel || base.defaultModelId || 'universal-neutral',
    };
  }, [user, currentProject?.targetModel]);

  const [savedSnapshot, setSavedSnapshot] = useState<StudioPreferences>(initialLoadedPrefs);
  const [draftPrefs, setDraftPrefs] = useState<StudioPreferences>(initialLoadedPrefs);
  const [isSavingStudioPrefs, setIsSavingStudioPrefs] = useState(false);
  const [isCloudSynced, setIsCloudSynced] = useState<boolean>(() =>
    Boolean(user?.user_metadata?.studio_prefs)
  );

  const hasUnsavedChanges =
    draftPrefs.defaultModelId !== savedSnapshot.defaultModelId ||
    draftPrefs.defaultVisualStyle !== savedSnapshot.defaultVisualStyle ||
    draftPrefs.defaultCameraMode !== savedSnapshot.defaultCameraMode ||
    draftPrefs.defaultPlatform !== savedSnapshot.defaultPlatform ||
    draftPrefs.defaultDuration !== savedSnapshot.defaultDuration ||
    draftPrefs.defaultDialogLanguage !== savedSnapshot.defaultDialogLanguage ||
    draftPrefs.defaultDialogueMode !== savedSnapshot.defaultDialogueMode ||
    draftPrefs.defaultIdeaCount !== savedSnapshot.defaultIdeaCount;

  const selectedModel = getModelCapability(draftPrefs.defaultModelId);
  const setUnsavedSettingsGuard = useNavigationGuardStore((s) => s.setUnsavedSettingsGuard);
  const clearUnsavedSettingsGuard = useNavigationGuardStore((s) => s.clearUnsavedSettingsGuard);

  const handleSaveSettings = useCallback(async () => {
    setIsSavingStudioPrefs(true);
    const result = await saveStudioPreferencesToCloud(draftPrefs, language);
    setIsSavingStudioPrefs(false);

    setSavedSnapshot(result.prefs);
    setDraftPrefs(result.prefs);
    if (result.cloudSynced) {
      setIsCloudSynced(true);
    }

    setTargetModel(result.prefs.defaultModelId);
    if (currentProject) {
      updateCurrentProject({
        targetModel: result.prefs.defaultModelId,
      });
    }

    showToast({
      type: 'success',
      title: t('Preferensi Studio Disimpan!', 'Studio Preferences Saved!'),
      message: result.cloudSynced
        ? t(
            `Tersimpan & tersinkron ke akun Cloud untuk model "${selectedModel.displayName}".`,
            `Saved and synced to Cloud account for "${selectedModel.displayName}".`
          )
        : t(
            `Preferensi disimpan di perangkat ini untuk model "${selectedModel.displayName}".`,
            `Preferences saved on this device for "${selectedModel.displayName}".`
          ),
    });
  }, [
    draftPrefs,
    language,
    setTargetModel,
    currentProject,
    updateCurrentProject,
    showToast,
    t,
    selectedModel.displayName,
  ]);

  const handleDiscardChanges = useCallback(() => {
    setDraftPrefs(savedSnapshot);
  }, [savedSnapshot]);

  const handleRestoreRecommendedDefaults = () => {
    setDraftPrefs({ ...DEFAULT_STUDIO_PREFERENCES });
  };

  useEffect(() => {
    setUnsavedSettingsGuard({
      isDirty: hasUnsavedChanges,
      onSave: () => {
        void handleSaveSettings();
      },
      onDiscard: handleDiscardChanges,
    });
    return () => {
      clearUnsavedSettingsGuard();
    };
  }, [
    hasUnsavedChanges,
    handleSaveSettings,
    handleDiscardChanges,
    setUnsavedSettingsGuard,
    clearUnsavedSettingsGuard,
  ]);

  // ── 3. Credit Usage History & UI Language Sync ────────────────────────────
  const [cloudTransactions, setCloudTransactions] = useState<CreditHistoryItem[]>([]);
  const [isLoadingCredits, setIsLoadingCredits] = useState(false);

  const fetchCreditHistory = useCallback(async () => {
    if (!user?.id || !isSupabaseConfigured()) return;
    setIsLoadingCredits(true);
    try {
      void syncSubscriptionWithProfile(user.id);
      const { data, error } = await supabase
        .from('credit_transactions')
        .select('id, amount, balance_after, action_type, description, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(15);

      if (!error && Array.isArray(data)) {
        const mapped: CreditHistoryItem[] = data.map((row: any) => ({
          id: String(row.id),
          timestamp: String(row.created_at || ''),
          amount: Number(row.amount || 0),
          balanceAfter: Number(row.balance_after ?? 0),
          actionType: String(row.action_type || ''),
          label: formatCreditActionLabel(
            String(row.action_type || ''),
            row.description,
            language
          ),
          source: 'cloud',
        }));
        setCloudTransactions(mapped);
      }
    } catch (err) {
      console.warn('[Settings] Could not fetch credit_transactions:', err);
    } finally {
      setIsLoadingCredits(false);
    }
  }, [user?.id, language, syncSubscriptionWithProfile]);

  useEffect(() => {
    if (activeTab === 'credits') {
      void fetchCreditHistory();
    }
  }, [activeTab, fetchCreditHistory]);

  const combinedCreditHistory = useMemo<CreditHistoryItem[]>(() => {
    if (cloudTransactions.length > 0) return cloudTransactions;
    return (auditLogs || []).slice(0, 15).map((log) => ({
      id: log.id,
      timestamp: log.timestamp,
      amount: -Math.abs(Number(log.creditsDeducted || 0)),
      balanceAfter: Number(log.balanceAfter ?? 0),
      actionType: log.actionName,
      label: formatCreditActionLabel(log.actionName, null, language),
      source: 'local',
    }));
  }, [cloudTransactions, auditLogs, language]);

  const handleLanguageSelect = async (nextLang: Language) => {
    setLanguage(nextLang);
    if (user && isSupabaseConfigured()) {
      try {
        await supabase.auth.updateUser({ data: { ui_language: nextLang } });
      } catch {
        // non-blocking cloud sync
      }
    }
    showToast({
      type: 'success',
      title: nextLang === 'en' ? 'Language Changed to English' : 'Bahasa Diubah ke Indonesia',
      message:
        nextLang === 'en'
          ? 'Workspace interface is now displayed in English.'
          : 'Antarmuka ruang kerja kini ditampilkan dalam Bahasa Indonesia.',
    });
  };

  const remainingTrialHours = getRemainingTrialHours();
  const activeCreditsBalance =
    subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier);
  const planDisplayLabel =
    subscription.tier === 'studio'
      ? 'Studio Business'
      : subscription.tier === 'pro'
      ? 'Creator Pro'
      : remainingTrialHours > 0
      ? `Free Trial (${remainingTrialHours}j)`
      : t('Trial Berakhir', 'Trial Ended');

  const tabs = [
    {
      id: 'profile',
      label: t('Profil & Keamanan Akun', 'Profile & Security'),
      icon: <UserCircle2 className="w-3.5 h-3.5" />,
    },
    {
      id: 'studio',
      label: t('Default Studio & Model AI', 'Studio Defaults & AI Model'),
      icon: <Sliders className="w-3.5 h-3.5" />,
      badge: hasUnsavedChanges ? t('Ubah*', 'Edit*') : undefined,
    },
    {
      id: 'credits',
      label: t('Kredit, Bahasa & Integrasi', 'Credits, Language & API'),
      icon: <Zap className="w-3.5 h-3.5" />,
      badge: activeCreditsBalance,
    },
  ];

  return (
    <div className="space-y-5 pb-16 max-w-4xl mx-auto">
      {/* Header */}
      <div className="p-5 sm:p-6 rounded-xl bg-white border border-paper-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold tracking-tight text-ink flex items-center gap-2">
            <Cpu className="w-5 h-5 text-cinema-accent" />
            <span>{t('Pengaturan & Akun', 'Settings & Account')}</span>
          </h2>
          <p className="text-xs sm:text-sm text-ink-secondary">
            {t(
              'Kelola identitas akun, preferensi auto-fill Content Idea Studio (tersinkron ke Cloud), bahasa aplikasi, serta riwayat pemakaian kredit AI.',
              'Manage your account profile, Cloud-synced Content Idea Studio defaults, workspace language, and AI credit usage history.'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={isPaidTier(subscription.tier) ? 'emerald' : 'amber'}>
            {planDisplayLabel}
          </Badge>
          {isCloudSynced && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <Cloud className="w-3.5 h-3.5" />
              <span>Cloud Sync</span>
            </span>
          )}
        </div>
      </div>

      {/* 3 Unified Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={handleTabChange} />

      {/* ── TAB 1: PROFIL & KEAMANAN AKUN ─────────────────────────────────── */}
      {activeTab === 'profile' && (
        <div className="space-y-5">
          {/* Account Identity Card */}
          <BentoTile className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-paper-line">
              <div className="flex items-center gap-3.5 min-w-0">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={currentDisplayName || 'Avatar'}
                    className="w-12 h-12 rounded-xl object-cover border border-paper-line shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-ink text-paper flex items-center justify-center font-display text-lg font-bold uppercase shrink-0">
                    {currentDisplayName ? currentDisplayName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-ink truncate">
                    {currentDisplayName || user?.email || t('Kreator Fixprom', 'Fixprom Creator')}
                  </h3>
                  <p className="text-xs text-ink-secondary truncate">{user?.email || '—'}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-paper border border-paper-line text-[11px] font-medium text-ink-secondary">
                      {t('Login:', 'Sign-in:')} {authProvider}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-paper border border-paper-line text-[11px] font-medium text-ink-secondary">
                      {t('Terdaftar:', 'Joined:')} {memberSinceLabel}
                    </span>
                  </div>
                </div>
              </div>

              {user?.id && (
                <button
                  type="button"
                  onClick={handleCopyUserId}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-paper hover:bg-paper-subtle border border-paper-line text-xs font-mono text-ink-secondary transition-colors self-start sm:self-center cursor-pointer"
                  title={user.id}
                >
                  {copiedUserId ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span className="text-emerald-800 font-semibold">
                        {t('ID Disalin', 'ID Copied')}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>ID: {user.id.slice(0, 8)}…</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Edit Display Name Form */}
            <form onSubmit={handleSaveProfileName} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={t('Nama Tampilan Kreator', 'Creator Display Name')}
                  value={effectiveDisplayNameInput}
                  onChange={(e) => setDisplayNameDraft(e.target.value)}
                  placeholder={t('Contoh: Raka Studio', 'e.g. Raka Studio')}
                  helperText={t(
                    'Ditampilkan pada profil sidebar dan ruang kerja Anda.',
                    'Displayed on your sidebar profile and workspace.'
                  )}
                />
                <Input
                  label={t('Alamat Email Akun', 'Account Email Address')}
                  value={user?.email || ''}
                  disabled
                  helperText={t(
                    'Email terikat dengan autentikasi akun dan langganan Anda.',
                    'Email is linked to your account authentication and subscription.'
                  )}
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="ink"
                  size="md"
                  loading={isSavingProfile}
                  disabled={
                    isSavingProfile ||
                    !effectiveDisplayNameInput.trim() ||
                    effectiveDisplayNameInput.trim() === currentDisplayName.trim()
                  }
                  icon={<CheckCircle2 className="w-4 h-4 text-paper" />}
                >
                  {t('Simpan Nama Tampilan', 'Save Display Name')}
                </Button>
              </div>
            </form>
          </BentoTile>

          {/* Security & Password Card */}
          <BentoTile className="p-5 sm:p-6 space-y-4">
            <div className="space-y-1 pb-3 border-b border-paper-line">
              <h3 className="font-display text-sm font-bold text-ink flex items-center gap-2">
                <Lock className="w-4 h-4 text-cinema-accent" />
                <span>{t('Keamanan & Kata Sandi', 'Security & Password')}</span>
              </h3>
              <p className="text-xs text-ink-secondary">
                {authProvider === 'Google OAuth'
                  ? t(
                      'Anda masuk menggunakan Google OAuth. Menyetel kata sandi di bawah bersifat opsional jika Anda ingin bisa login menggunakan email & kata sandi.',
                      'You signed in with Google OAuth. Setting a password below is optional if you also want direct email & password sign-in.'
                    )
                  : t(
                      'Perbarui kata sandi akun Anda secara berkala (minimal 8 karakter).',
                      'Update your account password periodically (minimum 8 characters).'
                    )}
              </p>
            </div>

            <form onSubmit={handleSavePassword} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label={t('Kata Sandi Baru', 'New Password')}
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t('Minimal 8 karakter', 'At least 8 characters')}
                  autoComplete="new-password"
                  rightAction={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="text-ink-muted hover:text-ink cursor-pointer"
                      aria-label={t('Tampilkan kata sandi', 'Toggle password visibility')}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  }
                />
                <Input
                  label={t('Konfirmasi Kata Sandi Baru', 'Confirm New Password')}
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('Ketik ulang kata sandi baru', 'Re-enter new password')}
                  autoComplete="new-password"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSignOutClick}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:text-red-800 hover:underline self-start sm:self-center cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t('Keluar dari Sesi Akun Ini', 'Sign Out of This Session')}</span>
                </button>

                <Button
                  type="submit"
                  variant="secondary"
                  size="md"
                  loading={isSavingPassword}
                  disabled={isSavingPassword || !newPassword || !confirmPassword}
                  icon={<Lock className="w-3.5 h-3.5" />}
                >
                  {t('Perbarui Kata Sandi', 'Update Password')}
                </Button>
              </div>
            </form>
          </BentoTile>
        </div>
      )}

      {/* ── TAB 2: DEFAULT STUDIO & MODEL AI VIDEO ────────────────────────── */}
      {activeTab === 'studio' && (
        <div className="space-y-5">
          <div className="px-4 py-3 rounded-xl bg-[#fbf7f2] border border-cinema-accent/30 flex items-center gap-2.5 text-xs text-ink-secondary">
            <Info className="w-4 h-4 text-cinema-accent shrink-0" />
            <span>
              {t(
                'Seluruh preferensi di tab ini tersinkron dua arah dengan Content Idea Studio dan disimpan ke akun Cloud Anda agar tetap sama di semua perangkat.',
                'All preferences here sync two-way with Content Idea Studio and are saved to your Cloud account across devices.'
              )}
            </span>
          </div>

          <BentoTile className="p-5 sm:p-7 space-y-6">
            {/* Target Model Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-paper-line">
              <div className="space-y-1">
                <h3 className="font-display text-sm font-bold text-ink flex items-center gap-2">
                  <Film className="w-4 h-4 text-cinema-accent" />
                  <span>
                    {t(
                      'Target Vendor AI Video Generator Utama (12 Engine)',
                      'Primary Target AI Video Generator (12 Engines)'
                    )}
                  </span>
                </h3>
                <p className="text-xs text-ink-secondary">
                  {t(
                    'Menyesuaikan sintaks pergerakan kamera, struktur klip, dan rasio aspek otomatis sesuai dokumentasi vendor.',
                    'Tailors camera movement syntax, clip structure, and aspect ratios to your chosen video engine.'
                  )}
                </p>
              </div>
              <Badge variant="amber">{selectedModel.provider}</Badge>
            </div>

            <Select
              label={t('Pilih Target Model AI Video', 'Select Target AI Video Model')}
              value={draftPrefs.defaultModelId}
              onChange={(e) =>
                setDraftPrefs((prev) => ({ ...prev, defaultModelId: e.target.value }))
              }
              options={MODEL_CAPABILITIES.map((m) => ({
                value: m.modelId,
                label: m.displayName,
              }))}
            />

            {/* Dynamic Model Capability Inspector */}
            <div className="p-4 sm:p-5 rounded-xl bg-paper border border-paper-line space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-paper-line">
                <div>
                  <span className="text-xs font-bold text-ink block">
                    {selectedModel.displayName}
                  </span>
                  <span className="text-xs text-ink-muted font-mono">
                    Provider: {selectedModel.provider}
                  </span>
                </div>
                {selectedModel.documentationUrl && (
                  <a
                    href={selectedModel.documentationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-cinema-accent hover:underline font-semibold transition-colors"
                  >
                    <span>{t('Dokumentasi Vendor', 'Vendor Docs')}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-white border border-paper-line space-y-1">
                  <span className="text-ink-muted block">
                    {t('Durasi Klip Native:', 'Native Clip Durations:')}
                  </span>
                  <span className="text-ink font-semibold font-mono">
                    {selectedModel.supportedDurations.join(', ')}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-white border border-paper-line space-y-1">
                  <span className="text-ink-muted block">
                    {t('Rasio & Resolusi:', 'Ratios & Resolution:')}
                  </span>
                  <span className="text-ink font-semibold font-mono">
                    {selectedModel.resolutions.join(', ')} · {selectedModel.aspectRatios.join(', ')}
                  </span>
                </div>

                <div className="p-3 rounded-lg bg-white border border-paper-line space-y-1">
                  <span className="text-ink-muted block">
                    {t('Dukungan Audio / Lip-Sync:', 'Audio / Lip-Sync Support:')}
                  </span>
                  <span
                    className={`font-semibold ${
                      selectedModel.dialogueLipSync === true
                        ? 'text-emerald-800'
                        : selectedModel.dialogueLipSync === false
                        ? 'text-cinema-accent'
                        : 'text-ink'
                    }`}
                  >
                    {selectedModel.dialogueLipSync === true
                      ? 'Native Lip-Sync'
                      : selectedModel.dialogueLipSync === false
                      ? 'External Audio Pipeline'
                      : 'Universal Format'}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#fbf7f2] border border-cinema-accent/25 text-xs space-y-1">
                <span className="font-semibold text-cinema-accent flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {t(
                      'Format Prompt Otomatis Fixprom untuk Engine Ini:',
                      'Fixprom Auto-Prompt Syntax for This Engine:'
                    )}
                  </span>
                </span>
                <p className="text-ink-secondary leading-relaxed">
                  {(draftPrefs.defaultModelId === 'kling-3-0' ||
                    draftPrefs.defaultModelId === 'kling-1-5' ||
                    draftPrefs.defaultModelId === 'kling-2-1') &&
                    'Dioptimalkan untuk Kling 3.0 Omni dengan tag [Camera: <movement>], referensi elemen multi-sudut, dan lip-sync multi-speaker.'}
                  {(draftPrefs.defaultModelId === 'google-veo-3-1' ||
                    draftPrefs.defaultModelId === 'google-veo-2' ||
                    draftPrefs.defaultModelId === 'google-veo-3') &&
                    'Dioptimalkan untuk Google Veo 3.1 (:predictLongRunning) dengan tekstur optik 4K, grid contact sheet bersih, dan sinkronisasi dialog/SFX native.'}
                  {(draftPrefs.defaultModelId === 'runway-gen4-5' ||
                    draftPrefs.defaultModelId === 'runway-gen3-alpha' ||
                    draftPrefs.defaultModelId === 'runway-gen4-turbo') &&
                    'Diformat sesuai Runway Gen-4.5 untuk fluid camera paths, multi-reference consistency, dan transisi sinematik mulus.'}
                  {draftPrefs.defaultModelId === 'seedance-2-5' &&
                    'Dioptimalkan untuk ByteDance Seedance 2.5 (BytePlus ModelArk) dengan kontinuitas multi-scene, multi-reference stack hingga 6 aset, dan audio karakter selaras.'}
                  {(draftPrefs.defaultModelId === 'luma-ray3-2' ||
                    draftPrefs.defaultModelId === 'luma-dream-machine' ||
                    draftPrefs.defaultModelId === 'luma-ray2-flash') &&
                    'Diformat untuk Luma Ray 3.2 (Dream Machine API) dengan kontrol gerak kamera presisi, keyframe anchoring, dan pencahayaan volumetrik koheren.'}
                  {(draftPrefs.defaultModelId === 'minimax-hailuo-2-3' ||
                    draftPrefs.defaultModelId === 'minimax-hailuo' ||
                    draftPrefs.defaultModelId === 'minimax-video-01-live') &&
                    'Difokuskan untuk MiniMax Hailuo 2.3 dengan detail ekspresi mikro wajah manusia, konsistensi subjek, dan pergerakan natural.'}
                  {(draftPrefs.defaultModelId === 'openai-sora-2' ||
                    draftPrefs.defaultModelId === 'openai-sora' ||
                    draftPrefs.defaultModelId === 'openai-sora-turbo') &&
                    'Disesuaikan dengan OpenAI Sora 2 (/v1/videos) mencakup fisika spasial 3D dunia nyata, input_reference frame pertama, dan layer suara Foley.'}
                  {(draftPrefs.defaultModelId === 'pika-2-2' ||
                    draftPrefs.defaultModelId === 'pika-2-0') &&
                    'Dioptimalkan untuk Pika 2.2 dengan timing dinamis, kontrol kamera terfokus, Pikaffects, dan sinkronisasi suara.'}
                  {(draftPrefs.defaultModelId === 'pixverse-v4' ||
                    draftPrefs.defaultModelId === 'pixverse-v3') &&
                    'Disesuaikan untuk PixVerse V4.5 Pro dengan character-lock multi-scene, resolusi hingga 4K, dan referensi gaya.'}
                  {(draftPrefs.defaultModelId === 'hunyuan-turbo' ||
                    draftPrefs.defaultModelId === 'tencent-hunyuan') &&
                    'Disusun secara deskriptif mendalam untuk Tencent Hunyuan Video Turbo dengan narasi visual kaya detail temporal.'}
                  {(draftPrefs.defaultModelId === 'wan-2-2' ||
                    draftPrefs.defaultModelId === 'wan-2-1') &&
                    'Dioptimalkan untuk Alibaba Wan 2.2 (DashScope Async Studio) dengan sinematografi master dan sinkronisasi text-to-audio native.'}
                  {draftPrefs.defaultModelId === 'universal-neutral' &&
                    'Bahasa sinematografi universal berstandar studio (Shot, Angle, Movement, Lighting, Color Palette) yang kompatibel di seluruh generator video AI.'}
                </p>
              </div>
            </div>

            {/* Synchronized Studio Auto-Fill Parameters */}
            <div className="space-y-4 pt-4 border-t border-paper-line">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h4 className="font-display text-sm font-bold text-ink flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-cinema-accent" />
                    <span>
                      {t(
                        'Preferensi Default Studio (Auto-Fill Semua Kategori)',
                        'Studio Default Preferences (Auto-Fill)'
                      )}
                    </span>
                  </h4>
                  <p className="text-xs text-ink-secondary">
                    {t(
                      'Nilai bawaan saat membuka kategori baru di Content Idea Studio (tanpa menimpa rekomendasi kategori kecuali Anda menguncinya).',
                      'Default values applied when opening a category in Content Idea Studio.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRestoreRecommendedDefaults}
                  className="text-xs font-semibold text-cinema-accent hover:underline self-start sm:self-center cursor-pointer"
                >
                  {t('Gunakan Rekomendasi Standar', 'Restore Recommended Defaults')}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label={t('Default Gaya Visual', 'Default Visual Style')}
                  value={draftPrefs.defaultVisualStyle}
                  onChange={(e) =>
                    setDraftPrefs((prev) => ({
                      ...prev,
                      defaultVisualStyle: e.target.value as DefaultVisualStylePref,
                    }))
                  }
                  options={[
                    {
                      value: 'auto_category',
                      label: t(
                        '✨ Otomatis Sesuai Kategori (Direkomendasikan)',
                        '✨ Auto-Recommended per Category (Recommended)'
                      ),
                    },
                    ...VISUAL_STYLES.map((v) => ({
                      value: v.id,
                      label: v.name,
                    })),
                  ]}
                />

                <Select
                  label={t('Default Mode Kamera & Interaksi', 'Default Camera & Interaction Mode')}
                  value={draftPrefs.defaultCameraMode}
                  onChange={(e) =>
                    setDraftPrefs((prev) => ({
                      ...prev,
                      defaultCameraMode: e.target.value as CameraPerspectiveMode,
                    }))
                  }
                  options={[
                    {
                      value: 'auto',
                      label: t(
                        'Otomatis Variatif (Viral TikTok/Shorts)',
                        'Auto Varied (Viral TikTok/Shorts)'
                      ),
                    },
                    {
                      value: 'vlog_host',
                      label: t(
                        'VLOG Interaktif (Host Pegang Kamera / Selfie)',
                        'Interactive VLOG (Host Holding Camera)'
                      ),
                    },
                    {
                      value: 'first_person_pov',
                      label: t(
                        'First-Person POV (Sudut Pandang Mata Kamera)',
                        'First-Person POV (Eye-Level Camera)'
                      ),
                    },
                    {
                      value: 'cinematic_third_person',
                      label: t(
                        'Sinematik Multi-Angle (Kamera Pihak Ketiga)',
                        'Cinematic Multi-Angle (Third-Person)'
                      ),
                    },
                  ]}
                />

                <Select
                  label={t('Default Target Platform & Rasio', 'Default Platform & Aspect Ratio')}
                  value={draftPrefs.defaultPlatform}
                  onChange={(e) =>
                    setDraftPrefs((prev) => ({
                      ...prev,
                      defaultPlatform: e.target.value as Platform,
                    }))
                  }
                  options={[
                    { value: 'tiktok', label: 'TikTok (9:16 Vertical)' },
                    { value: 'instagram_reels', label: 'Instagram Reels (9:16)' },
                    { value: 'youtube_shorts', label: 'YouTube Shorts (9:16)' },
                    { value: 'multi_platform', label: 'YouTube / Widescreen (16:9 Landscape)' },
                    { value: 'facebook_reels', label: 'Facebook / Feed Square (1:1)' },
                  ]}
                />

                <Select
                  label={t('Default Durasi Video (Detik)', 'Default Video Duration')}
                  value={draftPrefs.defaultDuration}
                  onChange={(e) =>
                    setDraftPrefs((prev) => ({
                      ...prev,
                      defaultDuration: e.target.value as DurationRange,
                    }))
                  }
                  options={[
                    { value: '5s', label: t('5 Detik (Ultra Micro Hook)', '5 Seconds (Ultra Micro Hook)') },
                    { value: '10s', label: t('10 Detik (Optimized for Omni Flash)', '10 Seconds (Omni Flash Standard)') },
                    { value: '15s', label: t('15 Detik (TikTok & Reels Standar Viral)', '15 Seconds (TikTok & Reels Standard)') },
                    { value: '30s', label: t('30 Detik (Story Hook & Eskalasi)', '30 Seconds (Story Hook & Escalation)') },
                    { value: '60s', label: t('60 Detik (Multi-Klip Narasi Utuh)', '60 Seconds (Full Multi-Clip Story)') },
                  ]}
                />

                <Select
                  label={t('Default Bahasa Dialog & Narasi', 'Default Dialogue & Narration Language')}
                  value={draftPrefs.defaultDialogLanguage}
                  onChange={(e) =>
                    setDraftPrefs((prev) => ({
                      ...prev,
                      defaultDialogLanguage: e.target.value as DialogLanguage,
                    }))
                  }
                  options={[
                    { value: 'indonesian', label: t('Bahasa Indonesia (Natural Santai)', 'Bahasa Indonesia (Conversational)') },
                    { value: 'english', label: 'English' },
                    { value: 'javanese', label: 'Bahasa Jawa' },
                    { value: 'sundanese', label: 'Bahasa Sunda' },
                    { value: 'mixed', label: t('Campuran (ID + EN)', 'Mixed (ID + EN)') },
                    { value: 'none', label: t('Tanpa Voiceover / Dialog (Visual & SFX)', 'No Voiceover / Dialogue (Visual & SFX)') },
                  ]}
                />

                <Select
                  label={t('Default Format Dialog & Suara', 'Default Dialogue & Voice Format')}
                  value={draftPrefs.defaultDialogueMode}
                  onChange={(e) =>
                    setDraftPrefs((prev) => ({
                      ...prev,
                      defaultDialogueMode: e.target.value as DialogueMode,
                    }))
                  }
                  options={[
                    { value: 'auto', label: t('Otomatis (Sesuai Kategori)', 'Auto (Match Category)') },
                    { value: 'none', label: t('Tanpa Dialog & Tanpa Suara (Visual & Ekspresi)', 'No Dialogue & No Voiceover (Visual & Expression)') },
                    { value: 'character_dialogue', label: t('Dialog Antar Karakter (Lip-Sync)', 'Character Dialogue (Lip-Sync)') },
                    { value: 'narration', label: t('Narasi Pencerita / Voiceover', 'Storyteller Narration / Voiceover') },
                  ]}
                />

                <Select
                  label={t('Default Jumlah Ide AI (1 Ide = 1 Kredit)', 'Default AI Idea Count (1 Idea = 1 Credit)')}
                  value={String(draftPrefs.defaultIdeaCount)}
                  onChange={(e) =>
                    setDraftPrefs((prev) => ({
                      ...prev,
                      defaultIdeaCount: Number(e.target.value) || 3,
                    }))
                  }
                  options={[
                    { value: '1', label: t('1 Ide AI (1 Kredit)', '1 AI Idea (1 Credit)') },
                    { value: '2', label: t('2 Ide AI (2 Kredit)', '2 AI Ideas (2 Credits)') },
                    { value: '3', label: t('3 Ide AI (3 Kredit — Direkomendasikan)', '3 AI Ideas (3 Credits — Recommended)') },
                    { value: '5', label: t('5 Ide AI (5 Kredit)', '5 AI Ideas (5 Credits)') },
                  ]}
                />
              </div>
            </div>

            {/* Save Bar */}
            <div className="pt-4 border-t border-paper-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs">
                {hasUnsavedChanges ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#fbf7f2] border border-cinema-accent/35 text-cinema-accent font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    {t('Perubahan belum disimpan', 'Unsaved changes')}
                  </span>
                ) : (
                  <span className="text-ink-muted">
                    {t(
                      'Seluruh preferensi tersimpan & sinkron otomatis dengan Content Idea Studio.',
                      'All preferences are saved and synced with Content Idea Studio.'
                    )}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5 self-end sm:self-auto">
                {hasUnsavedChanges && (
                  <Button
                    variant="secondary"
                    size="md"
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                    onClick={handleDiscardChanges}
                  >
                    {t('Batalkan Perubahan', 'Discard')}
                  </Button>
                )}
                <Button
                  variant="ink"
                  size="md"
                  loading={isSavingStudioPrefs}
                  disabled={!hasUnsavedChanges || isSavingStudioPrefs}
                  icon={<CheckCircle2 className="w-4 h-4 text-paper" />}
                  onClick={() => void handleSaveSettings()}
                >
                  {hasUnsavedChanges
                    ? t('Simpan & Sinkronkan Preferensi', 'Save & Sync Preferences')
                    : t('Preferensi Tersimpan', 'Preferences Saved')}
                </Button>
              </div>
            </div>
          </BentoTile>
        </div>
      )}

      {/* ── TAB 3: KREDIT, BAHASA UI & PINTASAN API/BYOK ──────────────────── */}
      {activeTab === 'credits' && (
        <div className="space-y-5">
          {/* Workspace Language Card */}
          <BentoTile className="p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-sm font-bold text-ink flex items-center gap-2">
                <Globe className="w-4 h-4 text-cinema-accent" />
                <span>{t('Bahasa Antarmuka Ruang Kerja', 'Workspace Interface Language')}</span>
              </h3>
              <p className="text-xs text-ink-secondary">
                {t(
                  'Mengatur bahasa menu, tombol, dan deskripsi kategori di aplikasi (tidak mengubah bahasa dialog video yang diatur di Preferensi Studio).',
                  'Controls menus, buttons, and category descriptions across the app (independent from your video dialogue language).'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => void handleLanguageSelect('id')}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between ${
                  language === 'id'
                    ? 'bg-[#fbf7f2] border-cinema-accent text-ink font-semibold'
                    : 'bg-white border-paper-line text-ink-secondary hover:bg-paper'
                }`}
              >
                <div>
                  <span className="text-xs font-bold text-ink block">🇮🇩 Bahasa Indonesia</span>
                  <span className="text-[11px] text-ink-muted">
                    Antarmuka lengkap dalam Bahasa Indonesia
                  </span>
                </div>
                {language === 'id' && <CheckCircle2 className="w-4 h-4 text-cinema-accent shrink-0" />}
              </button>

              <button
                type="button"
                onClick={() => void handleLanguageSelect('en')}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between ${
                  language === 'en'
                    ? 'bg-[#fbf7f2] border-cinema-accent text-ink font-semibold'
                    : 'bg-white border-paper-line text-ink-secondary hover:bg-paper'
                }`}
              >
                <div>
                  <span className="text-xs font-bold text-ink block">🌐 English</span>
                  <span className="text-[11px] text-ink-muted">
                    Full workspace navigation & guides in English
                  </span>
                </div>
                {language === 'en' && <CheckCircle2 className="w-4 h-4 text-cinema-accent shrink-0" />}
              </button>
            </div>
          </BentoTile>

          {/* Credit Balance, Tariff Reference & Top-Up */}
          <BentoTile className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-paper-line">
              <div className="space-y-1">
                <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider">
                  {t('Saldo Kredit AI Aktif', 'Active AI Credit Balance')}
                </span>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-3xl font-bold text-ink font-mono tabular-nums">
                    {activeCreditsBalance}
                  </span>
                  <span className="text-xs font-semibold text-ink-secondary">
                    {t('Kredit Tersedia', 'Credits Available')} · {planDisplayLabel}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Button
                  variant="ink"
                  size="md"
                  icon={<CreditCard className="w-4 h-4 text-paper" />}
                  onClick={() => guardedNavigate('/pricing')}
                >
                  {isPaidTier(subscription.tier)
                    ? t('Top-Up / Kelola Paket', 'Top-Up / Manage Plan')
                    : t('Upgrade Creator Pro', 'Upgrade to Creator Pro')}
                </Button>
              </div>
            </div>

            {/* Transparent Credit Rate Guide */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-paper border border-paper-line space-y-0.5">
                <span className="font-mono font-bold text-ink block">1 Kredit</span>
                <span className="text-[11px] text-ink-secondary block">
                  {t('Per 1 Ide Konten AI / Riset', 'Per 1 AI Content Idea')}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-paper border border-paper-line space-y-0.5">
                <span className="font-mono font-bold text-ink block">3 Kredit</span>
                <span className="text-[11px] text-ink-secondary block">
                  {t('Storyboard JSON (Semua Kategori)', 'Storyboard JSON (All Categories)')}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-paper border border-paper-line space-y-0.5">
                <span className="font-mono font-bold text-cinema-accent block">15 Kredit</span>
                <span className="text-[11px] text-ink-secondary block">
                  {t('Foto Referensi+Model + Render Visual', 'Ref+Model Photo + Visual Render')}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-paper border border-paper-line space-y-0.5">
                <span className="font-mono font-bold text-ink block">1–2 Kredit</span>
                <span className="text-[11px] text-ink-secondary block">
                  {t('Image-to-Prompt Standar / Pro', 'Image-to-Prompt Standard / Pro')}
                </span>
              </div>
            </div>

            {/* Recent Credit History List */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-bold text-ink flex items-center gap-2">
                  <History className="w-4 h-4 text-cinema-accent" />
                  <span>
                    {t('Riwayat Pemakaian & Mutasi Kredit Terbaru', 'Recent Credit Usage & Activity')}
                  </span>
                </h4>
                <button
                  type="button"
                  onClick={() => void fetchCreditHistory()}
                  disabled={isLoadingCredits}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingCredits ? 'animate-spin' : ''}`} />
                  <span>{t('Segarkan', 'Refresh')}</span>
                </button>
              </div>

              {combinedCreditHistory.length === 0 ? (
                <div className="p-6 rounded-xl bg-paper border border-paper-line text-center text-xs text-ink-muted">
                  {isLoadingCredits
                    ? t('Memuat riwayat transaksi kredit...', 'Loading credit transaction history...')
                    : t(
                        'Belum ada riwayat pemakaian kredit tercatat pada akun ini.',
                        'No credit usage transactions recorded on this account yet.'
                      )}
                </div>
              ) : (
                <div className="divide-y divide-paper-line rounded-xl border border-paper-line bg-white overflow-hidden">
                  {combinedCreditHistory.map((item) => {
                    const isPositive = item.amount > 0;
                    const formattedDate = (() => {
                      try {
                        return new Date(item.timestamp).toLocaleString(
                          language === 'en' ? 'en-US' : 'id-ID',
                          {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          }
                        );
                      } catch {
                        return '';
                      }
                    })();

                    return (
                      <div
                        key={item.id}
                        className="px-4 py-3 flex items-center justify-between gap-3 text-xs hover:bg-paper/40 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-ink truncate">{item.label}</p>
                          <p className="text-[11px] text-ink-muted">{formattedDate}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`font-mono font-bold tabular-nums block ${
                              isPositive ? 'text-emerald-700' : 'text-ink'
                            }`}
                          >
                            {isPositive ? `+${item.amount}` : item.amount}{' '}
                            {t('Kredit', 'Cr')}
                          </span>
                          <span className="text-[11px] text-ink-muted font-mono tabular-nums">
                            {t('Sisa:', 'Bal:')} {item.balanceAfter}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </BentoTile>

          {/* Quick Shortcuts to BYOK, MCP/API Key & Gemini Runner */}
          <BentoTile className="p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-sm font-bold text-ink">
                {t('Pintasan Koneksi API, MCP Server & BYOK', 'API, MCP Server & BYOK Shortcuts')}
              </h3>
              <p className="text-xs text-ink-secondary">
                {t(
                  'Akses cepat untuk mengelola API Key konektor ChatGPT/Claude/Gemini dan kunci vendor video AI pribadi.',
                  'Quick shortcuts to manage your ChatGPT/Claude/Gemini MCP API Key and personal AI video keys.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => guardedNavigate('/developer-tools')}
                className="p-3.5 rounded-xl bg-paper hover:bg-paper-subtle border border-paper-line text-left transition-colors group cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <Terminal className="w-4 h-4 text-cinema-accent" />
                  <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-ink" />
                </div>
                <span className="text-xs font-bold text-ink block">
                  {t('API Key & MCP Server', 'API Key & MCP Server')}
                </span>
                <span className="text-[11px] text-ink-secondary block">
                  {t('Koneksi ChatGPT, Claude & OAuth 2.1', 'ChatGPT, Claude & OAuth 2.1 Connector')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => guardedNavigate('/byok')}
                className="p-3.5 rounded-xl bg-paper hover:bg-paper-subtle border border-paper-line text-left transition-colors group cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <KeyRound className="w-4 h-4 text-cinema-accent" />
                  <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-ink" />
                </div>
                <span className="text-xs font-bold text-ink block">BYOK Video Vault</span>
                <span className="text-[11px] text-ink-secondary block">
                  {t('Brankas kunci Veo, Kling, Runway, Sora', 'Encrypted Veo, Kling, Runway, Sora keys')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => guardedNavigate('/gemini-runner')}
                className="p-3.5 rounded-xl bg-paper hover:bg-paper-subtle border border-paper-line text-left transition-colors group cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <Sparkles className="w-4 h-4 text-cinema-accent" />
                  <ArrowUpRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-ink" />
                </div>
                <span className="text-xs font-bold text-ink block">Gemini Bridge Runner</span>
                <span className="text-[11px] text-ink-secondary block">
                  {t('Pemilih parameter 1-klik untuk Gemini', '1-click parameter builder for Gemini')}
                </span>
              </button>
            </div>
          </BentoTile>
        </div>
      )}
    </div>
  );
};
