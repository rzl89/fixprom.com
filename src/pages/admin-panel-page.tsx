import { useUsageAccess } from '@/lib/usage-access';
import { UsageReport } from '@/components/admin/UsageReport';
import { ChartColumn } from 'lucide-react';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  useAdminStore,
  getAdminAuthHeaders,
  DEFAULT_ADMIN_SETTINGS,
  DEFAULT_PAYMENT_ACCOUNTS,
  DEFAULT_DUITKU_CONFIG,
  DEFAULT_SUPPORT_CONFIG,
  DEFAULT_SUPPORT_FAQS,
  getWebDeletedCategoryIds,
  getMcpDeletedCategoryIds,
  type DynamicPaymentMethod,
  type DuitkuConfig,
  type CategoryDeleteTargetOption,
  type ManualActivationInvitation,
} from '@/stores/admin-store';
import { useProjectStore } from '@/stores/project-store';
import { useSubscriptionStore, type ManualActivationRecord } from '@/stores/subscription-store';
import { useByokStore } from '@/stores/byok-store';
import { useAuthStore } from '@/stores/auth-store';
import { supabase } from '@/lib/supabase';
import { CONTENT_CATEGORIES } from '@/context-engine';
import type { PlanTier, SupportConfig, SupportFaqItem, ContactMessage } from '@/types';
import {
  DEFAULT_LLM_CONFIG,
  LLM_PROVIDER_CATALOG,
  GEMINI_IMAGE_MODELS,
  OPENAI_IMAGE_MODELS,
  resolveLlmProviderFromModel,
  resolveImageEditFidelity,
  type VisionReasoningEffort,
} from '@/lib/flowstoryboard/llm-config.mjs';
import { AI_MODEL_GALLERY } from '@/lib/flowstoryboard/product-ad-models.mjs';
import {
  BentoTile,
  Button,
  Badge,
  Input,
  Select,
  Modal,
  FixpromLogo,
  SurfaceProvider,
} from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import {
  ShieldCheck,
  Lock,
  Unlock,
  KeyRound,
  Bot,
  CreditCard,
  Sliders,
  CheckCircle2,
  RefreshCw,
  LogOut,
  Zap,
  Flame,
  Pin,
  Radio,
  Layers,
  AlertTriangle,
  Eye,
  EyeOff,
  Clock,
  Shield,
  XCircle,
  ChevronRight,
  Users,
  Calendar,
  UserCheck,
  Plus,
  Edit3,
  Trash2,
  Copy,
  Power,
  Wallet,
  Headphones,
  Mail,
  HelpCircle,
  ExternalLink,
  MessageCircle,
  Sparkles,
  Image as ImageIcon,
  TrendingUp,
  Menu,
  X,
} from 'lucide-react';
import { CategoryPromptEditor } from '@/components/admin/CategoryPromptEditor';
import { AiModelGalleryEditor } from '@/components/admin/AiModelGalleryEditor';
import { TrendRadarAdminEditor } from '@/components/admin/TrendRadarAdminEditor';
import { PlatformLlmKeyManager } from '@/components/admin/PlatformLlmKeyManager';
import { AiImageToolsManager } from '@/components/admin/AiImageToolsManager';
import { CategoryOrderManager } from '@/components/admin/CategoryOrderManager';

const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

// ─── Admin Panel — Completely separate from main AppLayout ────────────────────
export const AdminPanelPage: React.FC = () => {
  const { showToast } = useToast();
  const {
    isAuthenticated,
    logout,
    checkSession,
    refreshSession,
    updateSettings,
    resetToDefaults,
    settings,
    failedAttempts,
    lockedUntil,
    sessionExpiresAt,
    fetchPaymentMethods,
    addPaymentMethod,
    updatePaymentMethod,
    deletePaymentMethod,
    togglePaymentMethod,
    resetPaymentMethodsToDefault,
    fetchDuitkuConfig,
    saveDuitkuConfig,
    fetchCategoryPromptOverrides,
    fetchPricingConfig,
    savePricingConfig,
    fetchByokConfig,
    saveByokConfig,
    fetchLlmConfig,
    saveLlmConfig,
    fetchAiModelGalleryOverrides,
    fetchSupportConfig,
    saveSupportConfig,
    contactMessages,
    fetchContactMessages,
    updateContactMessageStatus,
    deleteContactMessage,
    requestManualActivationEmail,
    listManualActivationInvites,
    revokeManualActivationInvite,
  } = useAdminStore();

  const { projects } = useProjectStore();
  const { user: authUser } = useAuthStore();
  const {
    subscription,
    getRemainingTrialHours,
    manualActivations,
    activateUserSubscription,
    deactivateUserSubscription,
    listUserProfilesFromSupabase,
  } = useSubscriptionStore();
  const { credentials, purgeAllCredentials } = useByokStore();
  const remainingHours = getRemainingTrialHours();

  // ── Auth state ──────────────────────────────────────────────────────────────
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const usageAccess = useUsageAccess(isAuthenticated, authUser?.id);
  const [usageUser, setUsageUser] = useState('');
  const [activeTab, setActiveTab] = useState<'users' | 'usage' | 'subscriptions' | 'llm' | 'models' | 'aiImageTools' | 'prompts' | 'trends' | 'categories' | 'payment' | 'support' | 'byok' | 'system'>('users');
  const [availableImageModels, setAvailableImageModels] = useState<
    Array<{ id: string; label: string; provider: string }>
  >([]);
  const [imageModelsProvider, setImageModelsProvider] = useState<string>('');
  const [imageModelsFallback, setImageModelsFallback] = useState<boolean>(false);
  const [isLoadingImageModels, setIsLoadingImageModels] = useState<boolean>(false);

  const loadAvailableImageModels = useCallback(async () => {
    setIsLoadingImageModels(true);
    try {
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: await getAdminAuthHeaders(),
        body: JSON.stringify({ action: 'list_image_models' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && Array.isArray(data.models)) {
        setAvailableImageModels(data.models);
        setImageModelsProvider(String(data.provider || ''));
        setImageModelsFallback(Boolean(data.fallback));
      }
    } catch {
      // Fallback to static catalog silently
    } finally {
      setIsLoadingImageModels(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && activeTab === 'llm') {
      void loadAvailableImageModels();
    }
  }, [isAuthenticated, activeTab, loadAvailableImageModels]);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [categoryFilterQuery, setCategoryFilterQuery] = useState('');

  // ── Support & Help State ────────────────────────────────────────────────────
  const [supportSubTab, setSupportSubTab] = useState<'channels' | 'faqs' | 'inbox'>('channels');
  const [supportForm, setSupportForm] = useState<SupportConfig>(() => settings.supportConfig || DEFAULT_SUPPORT_CONFIG);
  const [isSavingSupport, setIsSavingSupport] = useState(false);

  // FAQ Modal & Form
  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqForm, setFaqForm] = useState<SupportFaqItem>({
    id: '',
    question: '',
    answer: '',
    category: 'Umum',
    isActive: true,
    order: 1,
  });

  // Inbox & Tickets State
  const [inboxStatusFilter, setInboxStatusFilter] = useState<string>('all');
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);
  const [messageModalOpen, setMessageModalOpen] = useState(false);
  const [adminNotesInput, setAdminNotesInput] = useState('');
  const [isUpdatingMessage, setIsUpdatingMessage] = useState(false);

  // ── Dynamic Payment Methods Modal state ──────────────────────────────────────
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [paymentForm, setPaymentForm] = useState<{
    id: string;
    name: string;
    accountNumber: string;
    accountHolder: string;
    icon: string;
    category: 'bank' | 'qris' | 'ewallet' | 'other';
    isActive: boolean;
    instructionsText: string;
  }>({
    id: '',
    name: '',
    accountNumber: '',
    accountHolder: '',
    icon: '🏦',
    category: 'bank',
    isActive: true,
    instructionsText: '',
  });

  // ── Duitku Gateway form state ───────────────────────────────────────────────
  const [duitkuForm, setDuitkuForm] = useState<DuitkuConfig>(() => settings.duitkuConfig || DEFAULT_DUITKU_CONFIG);
  const [isSavingDuitku, setIsSavingDuitku] = useState(false);
  const [isTogglingDuitku, setIsTogglingDuitku] = useState(false);
  const [showSandboxMerchant, setShowSandboxMerchant] = useState(false);
  const [showSandboxKey, setShowSandboxKey] = useState(false);
  const [showProdMerchant, setShowProdMerchant] = useState(false);
  const [showProdKey, setShowProdKey] = useState(false);

  // ── Manual Subscription Activation form state ───────────────────────────────
  const [targetUser, setTargetUser] = useState('');
  const [targetTier, setTargetTier] = useState<PlanTier>('pro');
  const [durationPreset, setDurationPreset] = useState<'1m' | '3m' | '6m' | '1y' | 'lifetime' | 'custom'>('1m');
  const [customExpiresAt, setCustomExpiresAt] = useState(() => {
    const d = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [activationNotes, setActivationNotes] = useState('');
  const [bypassEmailApproval, setBypassEmailApproval] = useState(false);
  const [manualInvites, setManualInvites] = useState<ManualActivationInvitation[]>([]);
  const [isLoadingInvites, setIsLoadingInvites] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [activationSearch, setActivationSearch] = useState('');

  // ── Cloud Users & Credits state ─────────────────────────────────────────────
  const [cloudUsers, setCloudUsers] = useState<Array<{
    id: string;
    email: string;
    plan_tier: string;
    subscription_status: string;
    credits_balance: number;
    subscription_expires_at: string | null;
    created_at: string;
  }>>([]);
  const [isLoadingCloudUsers, setIsLoadingCloudUsers] = useState(false);
  const [cloudSearchQuery, setCloudSearchQuery] = useState('');
  const [userFilterTier, setUserFilterTier] = useState<'all' | 'pro' | 'free'>('all');
  const [selectedUserForPro, setSelectedUserForPro] = useState<{ id: string; email: string } | null>(null);
  const [proActivationTier, setProActivationTier] = useState<'pro' | 'studio'>('pro');
  const [proActivationDuration, setProActivationDuration] = useState<'1m' | '1y'>('1m');
  const [isActivatingPro, setIsActivatingPro] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualEmailInput, setManualEmailInput] = useState('');
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<{ id: string; name: string } | null>(null);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  // ── Settings form state ──────────────────────────────────────────────────────
  const [localSettings, setLocalSettings] = useState(settings);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [currentPinForChange, setCurrentPinForChange] = useState('');

  // ── Session timer ───────────────────────────────────────────────────────────
  const [sessionLeft, setSessionLeft] = useState<number>(0);
  const [currentTimestamp, setCurrentTimestamp] = useState(() => Date.now());
  const activityRef = useRef<number>(0);

  // Track activity to refresh session
  const handleActivity = useCallback(() => {
    if (isAuthenticated) {
      const now = Date.now();
      if (now - activityRef.current > 60_000) { // throttle: refresh max every 1 min
        activityRef.current = now;
        refreshSession();
      }
    }
  }, [isAuthenticated, refreshSession]);

  // Session countdown & check
  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = setInterval(() => {
      const now = Date.now();
      setCurrentTimestamp(now);
      const valid = checkSession();
      if (!valid) {
        showToast({ type: 'warning', title: 'Sesi Berakhir', message: 'Anda telah logout otomatis karena tidak aktif.' });
        return;
      }
      if (sessionExpiresAt) {
        setSessionLeft(Math.max(0, Math.floor((sessionExpiresAt - now) / 1000)));
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [isAuthenticated, checkSession, sessionExpiresAt, showToast]);

  // Activity listeners
  useEffect(() => {
    if (!isAuthenticated) return;
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
    };
  }, [isAuthenticated, handleActivity]);

  // ── Lockout timer ──
  const [lockLeft, setLockLeft] = useState<number>(0);
  useEffect(() => {
    if (!lockedUntil) return;
    const update = () => {
      const left = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setLockLeft(left);
      if (left <= 0) clearInterval(interval);
    };
    const interval = setInterval(update, 1000);
    const timeout = setTimeout(update, 0);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [lockedUntil]);

  // ── Login handler ─────────────────────────────────────────────────────────
  const handleLogin = async () => {
    const cleanPin = pinInput.trim();
    if (!cleanPin && !authUser) {
      setLoginError('Masukkan PIN Admin Anda.');
      return;
    }
    if (lockedUntil && Date.now() < lockedUntil) {
      const currentLeft = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setLoginError(`Akun dikunci. Coba lagi dalam ${currentLeft} detik.`);
      return;
    }

    setLoginLoading(true);
    setLoginError('');

    try {
      const headers = await getAdminAuthHeaders();
      if (cleanPin) {
        headers['x-admin-pin'] = cleanPin;
      }
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'verify_admin_session',
          ...(cleanPin ? { pin: cleanPin } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        message?: string;
        remainingAttempts?: number;
        retryAfterSec?: number;
      };

      if (res.ok && data?.ok) {
        const expiresAt = Date.now() + SESSION_TIMEOUT_MS;
        try { sessionStorage.setItem('temporaforge_admin_session_v1', JSON.stringify({ expiresAt })); } catch { /* noop */ }
        if (cleanPin) {
          try { sessionStorage.setItem('fixprom_admin_raw_pin', cleanPin); } catch { /* noop */ }
        }
        try { localStorage.setItem('temporaforge_admin_attempts_v1', JSON.stringify({ failedAttempts: 0, lockedUntil: null })); } catch { /* noop */ }
        useAdminStore.setState({ isAuthenticated: true, sessionExpiresAt: expiresAt, failedAttempts: 0, lockedUntil: null });
        setSessionLeft(Math.floor(SESSION_TIMEOUT_MS / 1000));
        setPinInput('');
      } else if (res.status === 503 && data?.error === 'ADMIN_PIN_NOT_CONFIGURED') {
        setLoginError(
          data.message ||
            'ADMIN_PIN_HASH belum dikonfigurasi pada environment server. Set ADMIN_PIN_HASH di Vercel atau login dengan akun Supabase Admin.'
        );
      } else {
        const newAttempts = failedAttempts + 1;
        const lockSec = res.status === 429 ? Number(data?.retryAfterSec) || 600 : newAttempts >= 5 ? 600 : 0;
        const newLocked = lockSec > 0 ? Date.now() + lockSec * 1000 : null;
        try { localStorage.setItem('temporaforge_admin_attempts_v1', JSON.stringify({ failedAttempts: newAttempts, lockedUntil: newLocked })); } catch { /* noop */ }
        useAdminStore.setState({ failedAttempts: newAttempts, lockedUntil: newLocked });
        if (newLocked) {
          setLockLeft(lockSec);
          setLoginError(data?.message || `PIN salah ${newAttempts}x. Akun dikunci 10 menit.`);
        } else {
          const left =
            typeof data?.remainingAttempts === 'number'
              ? data.remainingAttempts
              : Math.max(0, 5 - newAttempts);
          setLoginError(data?.message || `PIN salah. Sisa percobaan: ${left}x`);
        }
        setPinInput('');
      }
    } catch {
      setLoginError('Gagal menghubungi server verifikasi Admin. Periksa koneksi Anda.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    setPinInput('');
    setLoginError('');
    showToast({ type: 'info', title: 'Logged Out', message: 'Sesi admin telah diakhiri.' });
  };

  const handleSaveSettings = async () => {
    const rawWA = localSettings.adminWhatsApp?.trim().replace(/\D/g, '') || '';
    const cleanSettings = {
      ...localSettings,
      adminWhatsApp: rawWA ? rawWA.replace(/^0/, '62') : '',
    };
    updateSettings(cleanSettings);
    setLocalSettings(cleanSettings);

    // Persist LLM & Vision temperature config to Supabase cloud sync
    try {
      await saveLlmConfig({
        defaultModel: cleanSettings.defaultModel,
        geminiImageModel: cleanSettings.geminiImageModel || DEFAULT_LLM_CONFIG.geminiImageModel,
        temperature: cleanSettings.temperature,
        visionTemperature: cleanSettings.visionTemperature ?? DEFAULT_LLM_CONFIG.visionTemperature,
        visionReasoningEffort: cleanSettings.visionReasoningEffort || DEFAULT_LLM_CONFIG.visionReasoningEffort,
        enablePromptCaching: cleanSettings.enablePromptCaching ?? DEFAULT_LLM_CONFIG.enablePromptCaching,
      });
    } catch (e) {
      console.warn('Failed cloud sync for llm_config', e);
    }

    // Persist dynamic pricing, trial hours, WhatsApp contact & global BYOK toggle to Supabase cloud sync
    try {
      await savePricingConfig({
        proPriceMonthly: Number(cleanSettings.proPriceMonthly) || 69000,
        proPriceYearly: Number(cleanSettings.proPriceYearly) || 599000,
        studioPriceMonthly: Number(cleanSettings.studioPriceMonthly) || 149000,
        studioPriceYearly: Number(cleanSettings.studioPriceYearly) || 1290000,
        trialDurationHours: Math.max(1, Number(cleanSettings.trialDurationHours) || 24),
        adminWhatsApp: (cleanSettings.adminWhatsApp || '').trim(),
      });
      await saveByokConfig({
        byokEnabled: cleanSettings.byokEnabled !== false,
      });
    } catch (e) {
      console.warn('Failed cloud sync for pricing/byok config', e);
    }

    showToast({ type: 'success', title: 'Pengaturan Disimpan ke Cloud', message: 'Semua perubahan Model LLM, Harga Pro/Studio, Durasi Trial & Status BYOK telah tersinkronisasi realtime ke seluruh web.' });
  };

  // Sync payment methods, Duitku config & 24-category System Prompt from Supabase on mount
  useEffect(() => {
    if (isAuthenticated) {
      void fetchPaymentMethods();
      void fetchPricingConfig();
      void fetchByokConfig();
      void fetchCategoryPromptOverrides();
      void fetchLlmConfig();
      void fetchAiModelGalleryOverrides();
      void fetchDuitkuConfig().then((cfg) => {
        if (cfg) setDuitkuForm(cfg);
      });
      void fetchSupportConfig().then((cfg) => {
        if (cfg) setSupportForm(cfg);
      });
      void fetchContactMessages();
    }
  }, [isAuthenticated, fetchPaymentMethods, fetchPricingConfig, fetchByokConfig, fetchCategoryPromptOverrides, fetchLlmConfig, fetchAiModelGalleryOverrides, fetchDuitkuConfig, fetchSupportConfig, fetchContactMessages]);

  // Keep localSettings in sync with store
  const prevSettingsRef = useRef(settings);
  useEffect(() => {
    if (prevSettingsRef.current !== settings) {
      prevSettingsRef.current = settings;
      queueMicrotask(() => {
        setLocalSettings(settings);
        if (settings.duitkuConfig) {
          setDuitkuForm(settings.duitkuConfig);
        }
        if (settings.supportConfig) {
          setSupportForm(settings.supportConfig);
        }
      });
    }
  }, [settings]);

  // Instant Auto-Save Toggle for Duitku Gateway Checkout Status
  const handleToggleDuitkuActive = async () => {
    const nextState = !duitkuForm.isEnabled;
    const updated = { ...duitkuForm, isEnabled: nextState };
    setDuitkuForm(updated);
    setIsTogglingDuitku(true);
    try {
      await saveDuitkuConfig(updated);
      showToast({
        type: 'success',
        title: nextState ? 'Duitku Diaktifkan di Checkout' : 'Duitku Dinonaktifkan di Checkout',
        message: nextState
          ? 'Metode pembayaran otomatis Duitku kini aktif dan langsung muncul di halaman checkout publik.'
          : 'Metode Duitku disembunyikan dari halaman checkout publik.',
      });
    } catch {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan Status Duitku',
        message: 'Terjadi kendala saat menyinkronkan status Duitku ke cloud.',
      });
      // Revert state on failure
      setDuitkuForm({ ...duitkuForm, isEnabled: !nextState });
    } finally {
      setIsTogglingDuitku(false);
    }
  };

  // Save Duitku Config Handler
  const handleSaveDuitku = async () => {
    setIsSavingDuitku(true);
    try {
      await saveDuitkuConfig(duitkuForm);
      showToast({
        type: 'success',
        title: 'Konfigurasi Duitku Disimpan',
        message: `Gateway Duitku (${duitkuForm.environment.toUpperCase()}) berhasil disinkronkan ke cloud.`,
      });
    } catch {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan Duitku',
        message: 'Terjadi kendala saat menyimpan konfigurasi ke Supabase.',
      });
    } finally {
      setIsSavingDuitku(false);
    }
  };

  // ── Support & FAQ Handlers ──────────────────────────────────────────────────
  const handleSaveSupport = async () => {
    setIsSavingSupport(true);
    try {
      await saveSupportConfig(supportForm);
      showToast({
        type: 'success',
        title: 'Konfigurasi Bantuan Disimpan',
        message: 'Info kontak dan saluran dukungan berhasil diperbarui.',
      });
    } catch {
      showToast({ type: 'error', title: 'Gagal Menyimpan', message: 'Terjadi kesalahan saat menyimpan ke cloud.' });
    } finally {
      setIsSavingSupport(false);
    }
  };

  const handleOpenAddFaq = () => {
    setEditingFaqId(null);
    setFaqForm({
      id: `faq-${Date.now()}`,
      question: '',
      answer: '',
      category: 'Umum',
      isActive: true,
      order: (supportForm.faqs?.length || 0) + 1,
    });
    setFaqModalOpen(true);
  };

  const handleOpenEditFaq = (faq: SupportFaqItem) => {
    setEditingFaqId(faq.id);
    setFaqForm({ ...faq });
    setFaqModalOpen(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqForm.question.trim() || !faqForm.answer.trim()) {
      showToast({ type: 'warning', title: 'Data Belum Lengkap', message: 'Pertanyaan dan jawaban wajib diisi.' });
      return;
    }

    const currentFaqs = supportForm.faqs || [];
    let updatedFaqs: SupportFaqItem[];

    if (editingFaqId) {
      updatedFaqs = currentFaqs.map((f) => (f.id === editingFaqId ? { ...faqForm } : f));
    } else {
      updatedFaqs = [...currentFaqs, { ...faqForm, id: `faq-${Date.now()}` }];
    }

    const nextConfig = { ...supportForm, faqs: updatedFaqs };
    setSupportForm(nextConfig);
    setFaqModalOpen(false);
    await saveSupportConfig(nextConfig);
    showToast({
      type: 'success',
      title: editingFaqId ? 'FAQ Diperbarui' : 'FAQ Baru Ditambahkan',
      message: 'Perubahan langsung tampil di halaman Pusat Bantuan publik.',
    });
  };

  const handleDeleteFaq = async (id: string, question: string) => {
    if (window.confirm(`Hapus pertanyaan "${question}" dari FAQ?`)) {
      const nextFaqs = (supportForm.faqs || []).filter((f) => f.id !== id);
      const nextConfig = { ...supportForm, faqs: nextFaqs };
      setSupportForm(nextConfig);
      await saveSupportConfig(nextConfig);
      showToast({ type: 'info', title: 'FAQ Dihapus', message: 'Pertanyaan telah dihapus dari daftar.' });
    }
  };

  const handleToggleFaq = async (id: string, currentActive: boolean) => {
    const nextFaqs = (supportForm.faqs || []).map((f) => (f.id === id ? { ...f, isActive: !currentActive } : f));
    const nextConfig = { ...supportForm, faqs: nextFaqs };
    setSupportForm(nextConfig);
    await saveSupportConfig(nextConfig);
    showToast({
      type: 'success',
      title: currentActive ? 'FAQ Dinonaktifkan' : 'FAQ Diaktifkan',
      message: 'Status tayang FAQ berhasil diperbarui.',
    });
  };

  const handleResetFaqs = async () => {
    if (window.confirm('Reset seluruh daftar FAQ ke daftar bawaan standar Fixprom?')) {
      const nextConfig = { ...supportForm, faqs: DEFAULT_SUPPORT_FAQS };
      setSupportForm(nextConfig);
      await saveSupportConfig(nextConfig);
      showToast({ type: 'success', title: 'FAQ Direset', message: 'Daftar FAQ dikembalikan ke standar awal.' });
    }
  };

  // ── Inbox / Contact Tickets Handlers ─────────────────────────────────────────
  const handleOpenMessageModal = (msg: ContactMessage) => {
    setSelectedMessage(msg);
    setAdminNotesInput(msg.admin_notes || '');
    setMessageModalOpen(true);
  };

  const handleUpdateMessageStatus = async (id: string, status: ContactMessage['status']) => {
    setIsUpdatingMessage(true);
    await updateContactMessageStatus(id, status, adminNotesInput);
    if (selectedMessage && selectedMessage.id === id) {
      setSelectedMessage({ ...selectedMessage, status, admin_notes: adminNotesInput });
    }
    setIsUpdatingMessage(false);
    showToast({
      type: 'success',
      title: 'Status Pesan Diperbarui',
      message: `Pesan kini berstatus: ${status.toUpperCase()}`,
    });
  };

  const handleDeleteMessage = async (id: string, name: string) => {
    if (window.confirm(`Hapus pesan dari "${name}"? Tindakan ini tidak dapat dibatalkan.`)) {
      await deleteContactMessage(id);
      if (selectedMessage?.id === id) {
        setMessageModalOpen(false);
      }
      showToast({ type: 'info', title: 'Pesan Dihapus', message: 'Pesan telah dihapus dari inbox.' });
    }
  };

  // Dynamic Payment Handlers
  const handleOpenAddPayment = () => {
    setEditingPaymentId(null);
    setPaymentForm({
      id: '',
      name: '',
      accountNumber: '',
      accountHolder: '',
      icon: '🏦',
      category: 'bank',
      isActive: true,
      instructionsText: [
        'Buka aplikasi m-Banking atau E-Wallet.',
        'Masukkan nomor rekening/NMID dan nominal transfer tepat sesuai invoice.',
        'Simpan bukti transfer berhasil untuk konfirmasi WhatsApp.',
      ].join('\n'),
    });
    setPaymentModalOpen(true);
  };

  const handleOpenEditPayment = (method: DynamicPaymentMethod) => {
    setEditingPaymentId(method.id);
    setPaymentForm({
      id: method.id,
      name: method.name,
      accountNumber: method.accountNumber,
      accountHolder: method.accountHolder,
      icon: method.icon || '🏦',
      category: method.category || 'bank',
      isActive: method.isActive !== false,
      instructionsText: (method.instructions || []).join('\n'),
    });
    setPaymentModalOpen(true);
  };

  const handleSavePaymentForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentForm.name.trim() || !paymentForm.accountNumber.trim()) {
      showToast({
        type: 'warning',
        title: 'Form Belum Lengkap',
        message: 'Nama metode dan nomor rekening/NMID wajib diisi.',
      });
      return;
    }

    const instructions = paymentForm.instructionsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (editingPaymentId) {
      await updatePaymentMethod(editingPaymentId, {
        name: paymentForm.name.trim(),
        accountNumber: paymentForm.accountNumber.trim(),
        accountHolder: paymentForm.accountHolder.trim(),
        icon: paymentForm.icon,
        category: paymentForm.category,
        isActive: paymentForm.isActive,
        instructions:
          instructions.length > 0
            ? instructions
            : ['Lakukan pembayaran sesuai invoice.', 'Simpan bukti transaksi untuk konfirmasi.'],
      });
      showToast({
        type: 'success',
        title: 'Metode Pembayaran Disimpan',
        message: `${paymentForm.name} berhasil diperbarui.`,
      });
    } else {
      await addPaymentMethod({
        id: paymentForm.id.trim() || undefined,
        name: paymentForm.name.trim(),
        accountNumber: paymentForm.accountNumber.trim(),
        accountHolder: paymentForm.accountHolder.trim(),
        icon: paymentForm.icon,
        category: paymentForm.category,
        isActive: paymentForm.isActive,
        instructions:
          instructions.length > 0
            ? instructions
            : ['Lakukan pembayaran sesuai invoice.', 'Simpan bukti transaksi untuk konfirmasi.'],
      });
      showToast({
        type: 'success',
        title: 'Metode Pembayaran Ditambahkan',
        message: `${paymentForm.name} berhasil ditambahkan dan siap digunakan.`,
      });
    }
    setPaymentModalOpen(false);
  };

  const handleDeletePayment = async (id: string, name: string) => {
    if (window.confirm(`Hapus metode pembayaran "${name}"? Metode ini tidak akan tampil lagi di halaman checkout pengguna.`)) {
      await deletePaymentMethod(id);
      showToast({
        type: 'info',
        title: 'Metode Dihapus',
        message: `${name} telah dihapus dari daftar pembayaran.`,
      });
    }
  };

  const handleTogglePayment = async (id: string, currentStatus: boolean, name: string) => {
    await togglePaymentMethod(id);
    showToast({
      type: 'success',
      title: currentStatus ? 'Metode Dinonaktifkan' : 'Metode Diaktifkan',
      message: `${name} sekarang ${currentStatus ? 'tidak aktif' : 'aktif'}.`,
    });
  };

  const handleResetPayments = async () => {
    if (window.confirm('Kembalikan semua metode pembayaran ke 4 rekening default (BCA, Mandiri, QRIS, DANA)?')) {
      await resetPaymentMethodsToDefault();
      showToast({
        type: 'info',
        title: 'Metode Direset',
        message: 'Daftar pembayaran dikembalikan ke setelan awal.',
      });
    }
  };

  const handleChangePin = async () => {
    if (!newPin || !confirmPin || (!currentPinForChange && !authUser)) {
      showToast({ type: 'error', title: 'Error', message: 'Semua field PIN harus diisi.' });
      return;
    }
    if (newPin !== confirmPin) {
      showToast({ type: 'error', title: 'PIN Tidak Cocok', message: 'PIN baru dan konfirmasi berbeda.' });
      return;
    }
    if (newPin.trim().length < 6) {
      showToast({ type: 'error', title: 'PIN Terlalu Pendek', message: 'PIN minimal 6 karakter.' });
      return;
    }

    try {
      const headers = await getAdminAuthHeaders();
      if (currentPinForChange.trim()) {
        headers['x-admin-pin'] = currentPinForChange.trim();
      }
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'rotate_admin_pin',
          ...(currentPinForChange.trim() ? { pin: currentPinForChange.trim() } : {}),
          payload: { newPin: newPin.trim() },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data?.ok) {
        showToast({
          type: 'error',
          title: 'Gagal Mengubah PIN',
          message: data?.message || data?.error || 'PIN saat ini tidak cocok atau terlalu lemah.',
        });
        return;
      }

      try { sessionStorage.setItem('fixprom_admin_raw_pin', newPin.trim()); } catch { /* noop */ }
      try { localStorage.removeItem('temporaforge_admin_pin_hash_v2'); } catch { /* noop */ }

      setCurrentPinForChange('');
      setNewPin('');
      setConfirmPin('');
      showToast({
        type: 'success',
        title: 'PIN Diperbarui di Server',
        message: data.message || 'PIN Admin berhasil diperbarui dan disimpan di server.',
      });
    } catch {
      showToast({
        type: 'error',
        title: 'Kesalahan Jaringan',
        message: 'Tidak dapat menghubungi server untuk memperbarui PIN.',
      });
    }
  };

  // ── Manual Subscription Activation Handlers ──────────────────────────────
  const getComputedExpiresAt = useCallback((): { iso: string; label: string } => {
    const now = currentTimestamp;
    if (durationPreset === '1m') {
      const d = new Date(now + 30 * 24 * 60 * 60 * 1000);
      return { iso: d.toISOString(), label: '1 Bulan (30 Hari)' };
    }
    if (durationPreset === '3m') {
      const d = new Date(now + 90 * 24 * 60 * 60 * 1000);
      return { iso: d.toISOString(), label: '3 Bulan (90 Hari)' };
    }
    if (durationPreset === '6m') {
      const d = new Date(now + 180 * 24 * 60 * 60 * 1000);
      return { iso: d.toISOString(), label: '6 Bulan (180 Hari)' };
    }
    if (durationPreset === '1y') {
      const d = new Date(now + 365 * 24 * 60 * 60 * 1000);
      return { iso: d.toISOString(), label: '1 Tahun (365 Hari)' };
    }
    if (durationPreset === 'lifetime') {
      const d = new Date(now + 3650 * 24 * 60 * 60 * 1000);
      return { iso: d.toISOString(), label: 'Lifetime (10 Tahun)' };
    }
    // Custom datetime
    const parsed = new Date(customExpiresAt);
    return {
      iso: isNaN(parsed.getTime()) ? new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString() : parsed.toISOString(),
      label: 'Kustom (Pilihan Admin)',
    };
  }, [currentTimestamp, durationPreset, customExpiresAt]);

  const loadManualInvites = useCallback(async () => {
    setIsLoadingInvites(true);
    try {
      const res = await listManualActivationInvites();
      if (res?.ok && Array.isArray(res.invitations)) {
        setManualInvites(res.invitations);
      }
    } finally {
      setIsLoadingInvites(false);
    }
  }, [listManualActivationInvites]);

  const handleActivateSubscription = async () => {
    const target = (targetUser.trim() || (bypassEmailApproval ? authUser?.email || 'current' : '')).trim();
    if (!target) {
      showToast({
        type: 'warning',
        title: 'Email Pengguna Diperlukan',
        message: 'Masukkan alamat email penerima aktivasi paket.',
      });
      return;
    }

    setIsActivating(true);
    try {
      if (bypassEmailApproval) {
        const { iso, label } = getComputedExpiresAt();
        const res = await activateUserSubscription(target, targetTier, iso, label, activationNotes);
        if (res.success) {
          showToast({
            type: 'success',
            title: 'Langganan Langsung Diaktifkan!',
            message: res.message,
          });
          setTargetUser('');
          setActivationNotes('');
        } else {
          showToast({
            type: 'error',
            title: 'Gagal Aktivasi',
            message: res.message,
          });
        }
        return;
      }

      const resolvedTier: 'pro' | 'studio' = targetTier === 'studio' ? 'studio' : 'pro';
      let durationMonths: number | 'yearly' | undefined;
      let customDays: number | undefined;
      if (durationPreset === '1m') durationMonths = 1;
      else if (durationPreset === '3m') durationMonths = 3;
      else if (durationPreset === '6m') durationMonths = 6;
      else if (durationPreset === '1y') durationMonths = 'yearly';
      else if (durationPreset === 'lifetime') customDays = 3650;
      else {
        const parsedMs = new Date(customExpiresAt).getTime();
        customDays = Math.max(1, Math.round((parsedMs - Date.now()) / (24 * 60 * 60 * 1000)));
      }

      const res = await requestManualActivationEmail({
        email: target,
        planTier: resolvedTier,
        durationMonths,
        customDays,
        notes: activationNotes,
      });

      if (res?.ok) {
        showToast({
          type: 'success',
          title: 'Email Persetujuan Terkirim!',
          message:
            res.message ||
            `Notifikasi persetujuan telah dikirim ke ${target}. Paket aktif otomatis setelah penerima klik setuju.`,
        });
        setTargetUser('');
        setActivationNotes('');
        void loadManualInvites();
      } else {
        showToast({
          type: 'error',
          title: 'Gagal Mengirim Email Persetujuan',
          message: res?.message || res?.error || 'Periksa kunci API Resend di tab Konfigurasi LLM.',
        });
      }
    } catch (e: any) {
      showToast({ type: 'error', title: 'Error', message: e.message || 'Terjadi kesalahan sistem.' });
    } finally {
      setIsActivating(false);
    }
  };

  const handleRevokeInvite = async (inviteId: string, email: string) => {
    const res = await revokeManualActivationInvite(inviteId);
    if (res?.ok) {
      showToast({
        type: 'info',
        title: 'Undangan Dibatalkan',
        message: `Undangan aktivasi untuk ${email} telah dibatalkan.`,
      });
      void loadManualInvites();
    } else {
      showToast({
        type: 'error',
        title: 'Gagal Membatalkan',
        message: res?.message || res?.error || 'Terjadi kesalahan.',
      });
    }
  };

  const handleExtendSubscription = async (record: ManualActivationRecord) => {
    try {
      const currentExp = new Date(record.expiresAt).getTime();
      const baseTime = currentExp > Date.now() ? currentExp : Date.now();
      const newExp = new Date(baseTime + 30 * 24 * 60 * 60 * 1000).toISOString();
      const res = await activateUserSubscription(
        record.emailOrUserId,
        record.planTier,
        newExp,
        'Perpanjangan +30 Hari',
        record.notes ? `${record.notes} (+30h)` : 'Diperpanjang +30 Hari'
      );
      showToast({ type: 'success', title: 'Berhasil Diperpanjang', message: res.message });
    } catch (e: any) {
      showToast({ type: 'error', title: 'Gagal Perpanjang', message: e.message });
    }
  };

  const handleDeactivate = async (record: ManualActivationRecord) => {
    if (window.confirm(`Yakin nonaktifkan langganan untuk ${record.emailOrUserId}?`)) {
      const res = await deactivateUserSubscription(record.id);
      showToast({ type: 'info', title: 'Langganan Dinonaktifkan', message: res.message });
      loadCloudUsers(cloudSearchQuery);
    }
  };

  const loadCloudUsers = useCallback(async (query = '') => {
    setIsLoadingCloudUsers(true);
    try {
      const data = await listUserProfilesFromSupabase(query);
      setCloudUsers(data);
    } finally {
      setIsLoadingCloudUsers(false);
    }
  }, [listUserProfilesFromSupabase]);

  useEffect(() => {
    if (isAuthenticated && (activeTab === 'users' || activeTab === 'subscriptions')) {
      loadCloudUsers(cloudSearchQuery);
    }
    if (isAuthenticated && activeTab === 'subscriptions') {
      void loadManualInvites();
    }
  }, [isAuthenticated, activeTab, loadCloudUsers, cloudSearchQuery, loadManualInvites]);

  const handleCopyId = (id: string) => {
    try {
      navigator.clipboard.writeText(id);
      showToast({ type: 'info', title: 'Tersalin', message: 'User ID disalin ke clipboard.' });
    } catch {
      // fallback
    }
  };

  const handleQuickActivatePro = async (
    email: string,
    duration: '1m' | '1y',
    tier: 'pro' | 'studio' = 'pro'
  ) => {
    setIsActivatingPro(true);
    try {
      const days = duration === '1y' ? 365 : 30;
      const tierLabel = tier === 'studio' ? 'Studio Business' : 'Creator Pro';

      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: await getAdminAuthHeaders(),
        body: JSON.stringify({
          action: 'activate_pro',
          email,
          planTier: tier,
          customDays: days,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          type: 'error',
          title: `Gagal Aktivasi ${tierLabel}`,
          message: json.message || json.error || 'Terjadi kendala saat aktivasi.',
        });
        return;
      }

      showToast({
        type: 'success',
        title: `Paket ${tierLabel} Berhasil Aktif`,
        message: json.message || `Paket ${tierLabel} berhasil diaktifkan untuk ${email}.`,
      });

      setSelectedUserForPro(null);
      setManualModalOpen(false);
      setManualEmailInput('');
      await loadCloudUsers(cloudSearchQuery);
    } catch (err: any) {
      showToast({ type: 'error', title: 'Error', message: err.message });
    } finally {
      setIsActivatingPro(false);
    }
  };

  const handleDeactivatePro = async (email: string) => {
    if (!window.confirm(`Yakin ingin menonaktifkan paket Pro untuk ${email}? User akan kembali ke tier Free.`)) {
      return;
    }
    try {
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: await getAdminAuthHeaders(),
        body: JSON.stringify({
          action: 'deactivate',
          email,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast({
          type: 'success',
          title: 'Status Diperbarui',
          message: `User ${email} telah dikembalikan ke status Free.`,
        });
        await loadCloudUsers(cloudSearchQuery);
      } else {
        showToast({ type: 'error', title: 'Gagal Nonaktifkan', message: json.error || 'Terjadi kesalahan' });
      }
    } catch (err: any) {
      showToast({ type: 'error', title: 'Error', message: err.message });
    }
  };

  const handleDeleteUser = async (userId: string, email: string) => {
    const confirmText = window.prompt(
      `PERINGATAN: Penghapusan akun bersifat PERMANEN dan tidak dapat dibatalkan!\n\nSeluruh data akun ${email} (proyek, kredit, riwayat, dan profil) akan dihapus langsung dari database Supabase.\n\nKetik "${email}" untuk konfirmasi penghapusan:`
    );
    if (!confirmText || confirmText.trim().toLowerCase() !== email.toLowerCase().trim()) {
      if (confirmText !== null) {
        showToast({
          type: 'error',
          title: 'Konfirmasi Batal',
          message: 'Konfirmasi email tidak sesuai. Akun batal dihapus.',
        });
      }
      return;
    }

    try {
      const res = await fetch('/api/admin-users', {
        method: 'POST',
        headers: await getAdminAuthHeaders(),
        body: JSON.stringify({
          action: 'delete_user',
          userId,
          email,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        showToast({
          type: 'success',
          title: 'Akun Berhasil Dihapus',
          message: json.message || `Akun ${email} telah dihapus permanen dari Supabase.`,
        });
        await loadCloudUsers(cloudSearchQuery);
      } else {
        showToast({
          type: 'error',
          title: 'Gagal Hapus Akun',
          message: json.error || 'Terjadi kesalahan saat menghapus akun dari database.',
        });
      }
    } catch (err: any) {
      showToast({ type: 'error', title: 'Error', message: err.message });
    }
  };

  const handleGrantCredits = async (userId: string, amount: number, userEmail: string) => {
    try {
      let success = false;
      let balance = 0;

      // Try serverless API first
      try {
        const res = await fetch('/api/admin-users', {
          method: 'POST',
          headers: await getAdminAuthHeaders(),
          body: JSON.stringify({
            action: 'grant_credits',
            userId,
            credits: amount,
            reason: `Top-up admin manual (+${amount} kredit)`,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success) {
            success = true;
            balance = json.data?.balance || json.data?.credits_balance;
          }
        }
      } catch (errApi) {
        console.warn('API grant credits fallback to RPC:', errApi);
      }

      // Fallback to RPC if API wasn't reached
      if (!success) {
        const { data, error } = await supabase.rpc('grant_user_credits', {
          target_user_id: userId,
          grant_amount: amount,
          reason: `Top-up admin manual (+${amount} kredit)`,
        });
        if (error || !data?.success) {
          showToast({ type: 'error', title: 'Gagal Tambah Kredit', message: error?.message || data?.error });
          return;
        }
        balance = data.balance;
      }

      showToast({
        type: 'success',
        title: 'Kredit Berhasil Ditambahkan',
        message: `+${amount} Kredit berhasil ditambahkan ke ${userEmail}.${balance ? ` Saldo: ${balance} kredit.` : ''}`,
      });
      loadCloudUsers(cloudSearchQuery);
    } catch (e: any) {
      showToast({ type: 'error', title: 'Error', message: e.message });
    }
  };

  const handleCustomGrant = (userId: string, userEmail: string) => {
    const input = window.prompt(`Masukkan jumlah kredit AI yang ingin ditambahkan untuk ${userEmail}:`, '100');
    if (!input) return;
    const amount = parseInt(input.trim(), 10);
    if (isNaN(amount) || amount <= 0) {
      showToast({ type: 'error', title: 'Input Tidak Valid', message: 'Jumlah kredit harus berupa angka bulat positif.' });
      return;
    }
    void handleGrantCredits(userId, amount, userEmail);
  };

  const filteredUsers = cloudUsers.filter((u) => {
    const q = cloudSearchQuery.trim().toLowerCase();
    const matchQuery = !q || u.email.toLowerCase().includes(q) || u.id.toLowerCase().includes(q);
    const isPaidUser = u.plan_tier === 'pro' || u.plan_tier === 'studio';
    const matchTier =
      userFilterTier === 'all'
        ? true
        : userFilterTier === 'pro'
        ? isPaidUser
        : !isPaidUser;
    return matchQuery && matchTier;
  });

  // ── Format session time ───────────────────────────────────────────────────
  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // isLocked derived from lockLeft state (already updated via interval) — no Date.now() at render
  const isLocked = lockLeft > 0;

  // ═══════════════════════════════════════════════════════════════════════════
  // LOGIN SCREEN
  // ═══════════════════════════════════════════════════════════════════════════
  if (!isAuthenticated) {
    return (
      <SurfaceProvider value="dark">
      <div className="min-h-screen bg-[#06060a] flex items-center justify-center p-4">
        <div className="w-full max-w-sm space-y-6">
          {/* Logo */}
          <div className="text-center space-y-3">
            <FixpromLogo className="w-16 h-16 rounded-2xl mx-auto shadow-xl" />
            <div>
              <h1 className="text-xl font-bold text-white">Admin Panel</h1>
              <p className="text-xs text-zinc-500 mt-0.5">Fixprom — Secure Access Only</p>
            </div>
          </div>

          {/* Login Card */}
          <div className="bg-[#111115] border border-white/10 rounded-2xl p-6 space-y-5 shadow-2xl">
            {isLocked ? (
              <div className="space-y-3 text-center">
                <div className="p-4 rounded-xl bg-red-950/30 border border-red-500/20 space-y-2">
                  <XCircle className="w-8 h-8 text-red-400 mx-auto" />
                  <p className="text-sm font-semibold text-red-300">Akun Dikunci Sementara</p>
                  <p className="text-xs text-zinc-400">
                    Terlalu banyak percobaan gagal. Coba lagi dalam:
                  </p>
                  <div className="text-2xl font-mono font-bold text-red-400">{formatTime(lockLeft)}</div>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                    PIN Admin
                  </label>
                  <div className="relative">
                    <input
                      type={showPin ? 'text' : 'password'}
                      value={pinInput}
                      onChange={(e) => {
                        setPinInput(e.target.value);
                        setLoginError('');
                      }}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleLogin(); }}
                      placeholder="••••••"
                      maxLength={64}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white text-center text-xl font-mono tracking-widest placeholder-zinc-600 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(!showPin)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {loginError && (
                    <p className="text-xs text-red-400 flex items-center gap-1 mt-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      {loginError}
                    </p>
                  )}
                </div>

                {failedAttempts > 0 && failedAttempts < 5 && (
                  <div className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Percobaan: {failedAttempts}/5. Setelah 5x, akun dikunci 10 menit.
                  </div>
                )}

                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleLogin}
                  disabled={loginLoading || (!pinInput.trim() && !authUser)}
                  className="w-full"
                  icon={loginLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
                >
                  {loginLoading
                    ? 'Memverifikasi...'
                    : !pinInput.trim() && authUser
                      ? 'Masuk dengan Sesi Akun Superadmin'
                      : 'Masuk Admin Panel'}
                </Button>
              </>
            )}

            <p className="text-[11px] text-zinc-600 text-center">
              Akses terbatas. Aktivitas dimonitor.
            </p>
          </div>
        </div>
      </div>
      </SurfaceProvider>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // ADMIN PANEL (authenticated)
  // ═══════════════════════════════════════════════════════════════════════════
  const unreadTicketsCount = (contactMessages || []).filter((m) => m.status === 'new').length;

  type AdminTabId =
    | 'usage'
    | 'users'
    | 'subscriptions'
    | 'llm'
    | 'models'
    | 'aiImageTools'
    | 'prompts'
    | 'trends'
    | 'categories'
    | 'payment'
    | 'support'
    | 'byok'
    | 'system';

  const sidebarGroups: Array<{
    section: string;
    items: Array<{
      id: AdminTabId;
      label: string;
      icon: React.ReactNode;
      badge?: string;
    }>;
  }> = [
    {
      section: 'PENGGUNA & AKSES',
      items: [
        {
          id: 'users' as const,
          label: 'Daftar Pengguna',
          icon: <Users className="w-4 h-4 shrink-0" />,
          badge: cloudUsers.length > 0 ? `${cloudUsers.length} User` : undefined,
        },
        ...(usageAccess ? [{
          id: 'usage' as const,
          label: 'Laporan Pemakaian',
          icon: <ChartColumn className="w-4 h-4 shrink-0" />,
        }] : []),
        {
          id: 'subscriptions' as const,
          label: 'Kelola Langganan',
          icon: <UserCheck className="w-4 h-4 shrink-0" />,
        },
      ],
    },
    {
      section: 'KONFIGURASI AI & KONTEN',
      items: [
        {
          id: 'llm' as const,
          label: 'AI & Model LLM',
          icon: <Bot className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'models' as const,
          label: `${AI_MODEL_GALLERY.length} AI Model Gallery`,
          icon: <ImageIcon className="w-4 h-4 shrink-0" />,
          badge:
            Object.keys(settings.aiModelGalleryOverrides || {}).length > 0
              ? `${Object.keys(settings.aiModelGalleryOverrides || {}).length} Custom`
              : undefined,
        },
        {
          id: 'aiImageTools' as const,
          label: 'Kelola AI Image Tools',
          icon: <ImageIcon className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'prompts' as const,
          label: 'System Prompt 24 Kategori',
          icon: <Sparkles className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'trends' as const,
          label: 'Trend Radar',
          icon: <TrendingUp className="w-4 h-4 shrink-0" />,
          badge: settings.trendRadarConfig?.autoRefreshEnabled !== false ? 'Mingguan' : 'Manual',
        },
        {
          id: 'categories' as const,
          label: 'Manajemen Kategori',
          icon: <Eye className="w-4 h-4 shrink-0" />,
          badge:
            (settings.hiddenCategoryIds?.length || 0) > 0
              ? `${settings.hiddenCategoryIds?.length} Hidden`
              : undefined,
        },
      ],
    },
    {
      section: 'BISNIS & SISTEM',
      items: [
        {
          id: 'payment' as const,
          label: 'Pembayaran',
          icon: <CreditCard className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'support' as const,
          label: 'Kontak & Bantuan',
          icon: <Headphones className="w-4 h-4 shrink-0" />,
          badge: unreadTicketsCount > 0 ? `${unreadTicketsCount} Baru` : undefined,
        },
        {
          id: 'byok' as const,
          label: 'BYOK Security',
          icon: <KeyRound className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'system' as const,
          label: 'Sistem',
          icon: <Layers className="w-4 h-4 shrink-0" />,
        },
      ],
    },
  ];

  const allTabs = sidebarGroups.flatMap((g) => g.items);
  const activeTabMeta = allTabs.find((t) => t.id === activeTab) || allTabs[0];

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-white/5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <FixpromLogo className="w-9 h-9 rounded-xl shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white truncate">Admin Panel</h1>
              <Badge variant="amber">MASTER</Badge>
            </div>
            <p className="text-[11px] text-zinc-500 truncate">Fixprom Master Control</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5"
          aria-label="Tutup menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grouped Navigation Items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {sidebarGroups.map((group) => (
          <div key={group.section} className="space-y-1">
            <p className="px-3 text-[10px] font-bold tracking-wider text-zinc-500 uppercase">
              {group.section}
            </p>
            {group.items.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id === 'usage') setUsageUser('');
                    setActiveTab(tab.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/4 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={isActive ? 'text-amber-400' : 'text-zinc-500'}>
                      {tab.icon}
                    </span>
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {tab.badge && (
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                        isActive
                          ? 'bg-amber-500 text-black'
                          : 'bg-white/10 text-zinc-200 border border-white/10'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Sidebar Footer: Cloud Status, Session Timer & Logout */}
      <div className="p-3.5 border-t border-white/5 space-y-2.5 bg-[#09090d]">
        <div className="px-2.5 py-2 rounded-lg bg-black/40 border border-white/5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Cloud Sync Aktif
            </span>
            <span className="inline-flex items-center gap-1 text-zinc-400 font-mono">
              <Clock className="w-3 h-3" />
              <span className={sessionLeft < 300 ? 'text-red-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                {formatTime(sessionLeft)}
              </span>
            </span>
          </div>
          {authUser?.email && (
            <p className="text-[10px] text-zinc-500 font-mono truncate">{authUser.email}</p>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 text-xs font-medium px-3 py-2 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 transition-colors border border-white/5 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout Admin</span>
        </button>
      </div>
    </div>
  );

  return (
    <SurfaceProvider value="dark">
    <div className="min-h-screen bg-[#06060a] text-zinc-100 flex" onClick={handleActivity}>
      {/* ── Desktop Sticky Left Sidebar ──────────────────────────────────── */}
      <aside className="hidden lg:flex lg:w-64 xl:w-72 shrink-0 flex-col bg-[#0b0b0e] border-r border-white/5 sticky top-0 h-screen">
        {renderSidebarNav()}
      </aside>

      {/* ── Mobile Slide-Over Sidebar Drawer ─────────────────────────────── */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#0b0b0e] border-r border-white/10 h-full shadow-2xl">
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      {/* ── Right Workspace Area ─────────────────────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Contextual Top Bar (No Horizontal Menu Tabs) */}
        <header className="sticky top-0 z-30 bg-[#0b0b0e]/95 backdrop-blur border-b border-white/5 px-4 sm:px-8 py-3.5">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/10"
                aria-label="Buka menu navigasi Admin"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 text-xs text-zinc-500 min-w-0">
                <span className="hidden sm:inline">Master Control</span>
                <ChevronRight className="w-3.5 h-3.5 hidden sm:inline text-zinc-600" />
                <span className="text-sm font-bold text-white truncate flex items-center gap-2">
                  <span className="text-amber-400">{activeTabMeta.icon}</span>
                  <span>{activeTabMeta.label}</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 transition-colors"
              >
                <span>Lihat Web</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </header>

        {/* ── Content ──────────────────────────────────────────────────────── */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">

        {/* ══ TAB: Daftar Pengguna & Aktivasi Pro ══════════════════════════ */}
        {activeTab === 'usage' && usageAccess && (
          <UsageReport key={usageUser} initialUser={usageUser} />
        )}
        {activeTab === 'users' && (
          <div className="space-y-6">
            {/* Stat Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border border-white/5 bg-[#111115] space-y-1 shadow-lg">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-xs">Total Pengguna</span>
                  <Users className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-2xl font-mono font-bold text-white">
                  {cloudUsers.length}
                </div>
                <p className="text-[11px] text-zinc-500">Terdaftar di Fixprom</p>
              </div>

              <div className="p-4 rounded-xl border border-white/5 bg-[#111115] space-y-1 shadow-lg">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-xs">Pro &amp; Studio</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-mono font-bold text-emerald-400">
                  {cloudUsers.filter((u) => u.plan_tier === 'pro' || u.plan_tier === 'studio').length}
                </div>
                <p className="text-[11px] text-zinc-500">Langganan aktif</p>
              </div>

              <div className="p-4 rounded-xl border border-white/5 bg-[#111115] space-y-1 shadow-lg">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-xs">Free / Trial</span>
                  <Clock className="w-4 h-4 text-zinc-400" />
                </div>
                <div className="text-2xl font-mono font-bold text-zinc-300">
                  {cloudUsers.filter((u) => u.plan_tier !== 'pro' && u.plan_tier !== 'studio').length}
                </div>
                <p className="text-[11px] text-zinc-500">Trial / expired</p>
              </div>

              <div className="p-4 rounded-xl border border-white/5 bg-[#111115] space-y-1 shadow-lg">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-xs">Total Saldo Kredit</span>
                  <Zap className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-2xl font-mono font-bold text-amber-400">
                  {cloudUsers.reduce((sum, u) => sum + (u.credits_balance || 0), 0).toLocaleString('id-ID')}
                </div>
                <p className="text-[11px] text-zinc-500">Kredit AI aktif</p>
              </div>
            </div>

            {/* Main Users Card */}
            <BentoTile className="p-6 space-y-5 bg-[#111115] border-white/10">
              <div className="flex items-center justify-between pb-3 border-b border-white/5 flex-wrap gap-3">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-400" />
                    Manajemen Pengguna & Aktivasi Pro
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Cek semua pengguna terdaftar dan aktifkan paket Pro manual tanpa menunggu transaksi Duitku.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setManualEmailInput('');
                      setManualModalOpen(true);
                    }}
                    className="text-xs text-black font-semibold shadow-md shadow-amber-500/20"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Aktivasi Pro (Input Email)
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => loadCloudUsers(cloudSearchQuery)}
                    loading={isLoadingCloudUsers}
                    className="text-xs text-zinc-300 hover:text-white"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1" />
                    Refresh
                  </Button>
                </div>
              </div>

              {/* Search & Filter Controls */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="flex-1 max-w-md">
                  <Input
                    label=""
                    placeholder="Cari user berdasarkan email atau ID..."
                    value={cloudSearchQuery}
                    onChange={(e) => setCloudSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-xl border border-white/5">
                  <button
                    onClick={() => setUserFilterTier('all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      userFilterTier === 'all'
                        ? 'bg-amber-500/20 text-amber-300 font-semibold'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Semua ({cloudUsers.length})
                  </button>
                  <button
                    onClick={() => setUserFilterTier('pro')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      userFilterTier === 'pro'
                        ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Pro/Studio ({cloudUsers.filter((u) => u.plan_tier === 'pro' || u.plan_tier === 'studio').length})
                  </button>
                  <button
                    onClick={() => setUserFilterTier('free')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      userFilterTier === 'free'
                        ? 'bg-zinc-800 text-zinc-200 font-semibold'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Free ({cloudUsers.filter((u) => u.plan_tier !== 'pro' && u.plan_tier !== 'studio').length})
                  </button>
                </div>
              </div>

              {/* User List Rows */}
              {isLoadingCloudUsers ? (
                <div className="text-center py-12 text-xs text-zinc-500 animate-pulse space-y-2">
                  <RefreshCw className="w-5 h-5 mx-auto animate-spin text-amber-500" />
                  <p>Memuat data pengguna dari database Supabase...</p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-10 text-xs text-zinc-500 space-y-2">
                  <Users className="w-8 h-8 mx-auto text-zinc-600" />
                  <p>Tidak ada pengguna yang cocok dengan kriteria pencarian.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredUsers.map((u) => {
                    const isStudio = u.plan_tier === 'studio';
                    const isPro = u.plan_tier === 'pro' || isStudio;
                    const initial = (u.email || 'U')[0].toUpperCase();
                    return (
                      <div
                        key={u.id}
                        className={`p-4 rounded-xl border transition-all ${
                          isPro
                            ? 'bg-[#121815]/80 border-emerald-500/25 hover:border-emerald-500/40'
                            : 'bg-black/40 border-white/5 hover:border-white/15'
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          {/* User Details */}
                          <div className="flex items-start gap-3">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                                isPro
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-zinc-800 text-zinc-300 border border-white/5'
                              }`}
                            >
                              {initial}
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-zinc-100 font-mono text-sm">
                                  {u.email}
                                </span>
                                <Badge variant={isStudio ? 'amber' : isPro ? 'emerald' : 'zinc'}>
                                  {isStudio ? (
                                    <span className="flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3" /> STUDIO BUSINESS
                                    </span>
                                  ) : isPro ? (
                                    <span className="flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3" /> CREATOR PRO
                                    </span>
                                  ) : (
                                    'FREE / TRIAL'
                                  )}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-3 text-[11px] text-zinc-400 flex-wrap">
                                <button
                                  onClick={() => handleCopyId(u.id)}
                                  className="font-mono text-zinc-500 hover:text-zinc-300 flex items-center gap-1"
                                  title="Salin ID User"
                                >
                                  ID: {u.id.substring(0, 8)}...
                                  <Copy className="w-2.5 h-2.5" />
                                </button>
                                <span>•</span>
                                <span>
                                  Daftar: {new Date(u.created_at).toLocaleDateString('id-ID', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })}
                                </span>
                                {u.subscription_expires_at && (
                                  <>
                                    <span>•</span>
                                    <span className={isPro ? 'text-emerald-400 font-medium' : 'text-zinc-500'}>
                                      Berlaku s/d:{' '}
                                      {new Date(u.subscription_expires_at).toLocaleDateString('id-ID', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric',
                                      })}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Credits & Action Buttons */}
                          <div className="flex items-center gap-2 flex-wrap justify-end">
                            <span className="font-mono text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-1.5 shrink-0">
                              <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              {u.credits_balance} Kredit
                            </span>

                            {usageAccess && (
                              <Button size="sm" variant="secondary" className="text-xs"
                                onClick={() => { setUsageUser(u.id); setActiveTab('usage'); window.scrollTo(0, 0); }}>
                                Riwayat
                              </Button>
                            )}
                            {/* Credit quick buttons */}
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleGrantCredits(u.id, 100, u.email)}
                              title="Tambah 100 Kredit"
                              className="text-xs"
                            >
                              +100
                            </Button>

                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleGrantCredits(u.id, 350, u.email)}
                              title="Tambah 350 Kredit"
                              className="text-xs"
                            >
                              +350
                            </Button>

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleCustomGrant(u.id, u.email)}
                              title="Input nominal kredit kustom"
                              className="text-xs text-zinc-400 hover:text-white"
                            >
                              +Custom...
                            </Button>

                            {/* Pro / Studio Action Buttons */}
                            {!isPro ? (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => {
                                  setSelectedUserForPro({ id: u.id, email: u.email });
                                  setProActivationTier('pro');
                                  setProActivationDuration('1m');
                                }}
                                className="text-xs text-black font-semibold shadow-md shadow-amber-500/20"
                              >
                                <Zap className="w-3.5 h-3.5 mr-1 fill-black" />
                                Aktifkan Paket
                              </Button>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => {
                                    setSelectedUserForPro({ id: u.id, email: u.email });
                                    setProActivationTier(isStudio ? 'studio' : 'pro');
                                    setProActivationDuration('1m');
                                  }}
                                  className="text-xs text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/10"
                                >
                                  Ubah / Perpanjang
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleDeactivatePro(u.email)}
                                  title="Kembalikan user ke status Free"
                                  className="text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                >
                                  Nonaktifkan
                                </Button>
                              </>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteUser(u.id, u.email)}
                              title={`Hapus permanen akun ${u.email} dari database Supabase`}
                              className="text-xs text-zinc-500 hover:text-red-400 hover:bg-red-500/10 border border-white/5"
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-1" />
                              Hapus
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </BentoTile>
          </div>
        )}

        {/* ══ TAB: LLM Config ══════════════════════════════════════════════ */}
        {activeTab === 'llm' && (
          <div className="space-y-6">
            <BentoTile className="p-6 space-y-6 bg-[#111115] border-white/10">
              <div className="flex items-center justify-between pb-3 border-b border-white/5 flex-wrap gap-2">
                <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                  <Bot className="w-4 h-4 text-amber-400" />
                  Konfigurasi Model AI / LLM &amp; Provider
                </h3>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      resolveLlmProviderFromModel(localSettings.defaultModel) === 'gemini'
                        ? 'emerald'
                        : 'amber'
                    }
                  >
                    Provider:{' '}
                    {resolveLlmProviderFromModel(localSettings.defaultModel) === 'gemini'
                      ? 'Google Gemini API'
                      : 'OpenAI API'}
                  </Badge>
                  <Badge variant="zinc">{localSettings.defaultModel}</Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <Select
                    label="Pilih Provider &amp; Model LLM Utama (Dropdown)"
                    value={localSettings.defaultModel}
                    onChange={(e) => setLocalSettings({ ...localSettings, defaultModel: e.target.value })}
                    options={[
                      ...LLM_PROVIDER_CATALOG.map((item) => ({
                        value: item.id,
                        label: item.label,
                      })),
                      ...(LLM_PROVIDER_CATALOG.some((item) => item.id === localSettings.defaultModel)
                        ? []
                        : [
                            {
                              value: localSettings.defaultModel,
                              label: `Kustom: ${localSettings.defaultModel}`,
                            },
                          ]),
                    ]}
                    helperText={
                      resolveLlmProviderFromModel(localSettings.defaultModel) === 'gemini'
                        ? 'Mode Full Gemini API aktif: Teks, Ide, Storyboard, Vision & Gambar diarahkan ke Google Gemini (AQ. atau AIza...).'
                        : 'Mode OpenAI aktif dengan Prompt Caching & Responses API (sk-...).'
                    }
                  />

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-zinc-300">
                        Model Generate Gambar ({imageModelsProvider === 'gemini' ? 'Gemini' : imageModelsProvider === 'openai' ? 'OpenAI' : 'Universal'})
                      </label>
                      <button
                        type="button"
                        onClick={() => void loadAvailableImageModels()}
                        disabled={isLoadingImageModels}
                        className="text-[11px] text-amber-400 hover:text-amber-300 disabled:opacity-50"
                      >
                        {isLoadingImageModels ? 'Memuat...' : 'Muat ulang daftar model'}
                      </button>
                    </div>
                    <Select
                      value={localSettings.geminiImageModel || DEFAULT_LLM_CONFIG.geminiImageModel}
                      onChange={(e) =>
                        setLocalSettings({ ...localSettings, geminiImageModel: e.target.value })
                      }
                      options={(() => {
                        const fallbackList = (
                          resolveLlmProviderFromModel(localSettings.defaultModel) === 'gemini'
                            ? GEMINI_IMAGE_MODELS
                            : OPENAI_IMAGE_MODELS
                        ).map((m) => ({ value: m.id, label: m.label }));
                        const baseOptions =
                          availableImageModels.length > 0
                            ? availableImageModels.map((m) => ({
                                value: m.id,
                                label: m.label,
                              }))
                            : fallbackList;
                        const current = localSettings.geminiImageModel || DEFAULT_LLM_CONFIG.geminiImageModel;
                        if (current && !baseOptions.some((o) => o.value === current)) {
                          return [{ value: current, label: `Tersimpan: ${current}` }, ...baseOptions];
                        }
                        return baseOptions;
                      })()}
                      helperText={
                        imageModelsFallback || availableImageModels.length === 0
                          ? 'Menampilkan daftar default (fallback). Pastikan kunci API Generate Gambar sudah disimpan lalu klik "Muat ulang daftar model".'
                          : `Daftar diambil langsung dari kunci API Generate Gambar aktif (${imageModelsProvider === 'gemini' ? 'Google Gemini' : 'OpenAI'}) · ${availableImageModels.length} model tersedia.`
                      }
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-400">Temperature</label>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.05"
                    value={localSettings.temperature}
                    onChange={(e) => setLocalSettings({ ...localSettings, temperature: parseFloat(e.target.value) })}
                    className="w-full accent-amber-500"
                  />
                  <div className="flex justify-between text-[11px] text-zinc-500">
                    <span>Presisi (0)</span>
                    <span className="text-amber-400 font-mono font-bold">{localSettings.temperature.toFixed(2)}</span>
                    <span>Kreatif (2)</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                      Temperature Upload Gambar / Vision (Anti-Halusinasi)
                    </h4>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      Dipakai khusus saat user mengunggah foto referensi produk/wajah di Studio &amp; Fashion Tools (/tools) agar model setia pada detail visual asli.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 font-mono">
                      input_fidelity: {resolveImageEditFidelity(localSettings.visionTemperature ?? DEFAULT_LLM_CONFIG.visionTemperature)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-zinc-400">Vision Temperature</label>
                      <span className="text-cyan-400 font-mono text-xs font-bold">
                        {(localSettings.visionTemperature ?? DEFAULT_LLM_CONFIG.visionTemperature).toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={localSettings.visionTemperature ?? DEFAULT_LLM_CONFIG.visionTemperature}
                      onChange={(e) => setLocalSettings({ ...localSettings, visionTemperature: parseFloat(e.target.value) })}
                      className="w-full accent-cyan-400"
                    />
                    <div className="flex justify-between text-[11px] text-zinc-500">
                      <span>0.00 (Maks. Ketat)</span>
                      <span>0.35 (Batas High Fidelity)</span>
                      <span>1.00</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {[
                        { value: 0.1, label: '0.10 Ketat' },
                        { value: 0.2, label: '0.20 Disarankan' },
                        { value: 0.4, label: '0.40 Seimbang' },
                      ].map((preset) => {
                        const active = Math.abs((localSettings.visionTemperature ?? DEFAULT_LLM_CONFIG.visionTemperature) - preset.value) < 0.001;
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            onClick={() => setLocalSettings({ ...localSettings, visionTemperature: preset.value })}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                              active
                                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                                : 'bg-zinc-900/70 border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-medium text-zinc-400">Vision Reasoning Mode (gpt-6.1-terra)</label>
                    <div className="grid grid-cols-3 gap-2">
                      {([
                        { id: 'none', label: 'None (Presisi Temp)', desc: 'Wajib agar Vision Temp aktif' },
                        { id: 'low', label: 'Low Reasoning', desc: 'Analisis ringan' },
                        { id: 'medium', label: 'Medium Reasoning', desc: 'Analisis mendalam' },
                      ] as Array<{ id: VisionReasoningEffort; label: string; desc: string }>).map((mode) => {
                        const currentMode = localSettings.visionReasoningEffort || DEFAULT_LLM_CONFIG.visionReasoningEffort;
                        const active = currentMode === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setLocalSettings({ ...localSettings, visionReasoningEffort: mode.id })}
                            className={`p-2 rounded-xl border text-left transition-all ${
                              active
                                ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-200'
                                : 'bg-zinc-900/60 border-white/5 text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                            }`}
                          >
                            <div className="text-[11px] font-semibold leading-tight">{mode.label}</div>
                            <div className="text-[10px] opacity-70 mt-0.5 leading-tight">{mode.desc}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* OpenAI Prompt Caching (gpt-6.1-terra Static-First KV Cache) */}
              <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold text-cyan-200">
                      OpenAI Prompt Caching (gpt-6.1-terra Static-First KV Prefix Cache)
                    </p>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      0% Penurunan Kualitas · Hemat Input Token 50–90%
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">
                    Mengaktifkan routing <code className="text-cyan-300">prompt_cache_key</code> (terisolasi per kunci BYOK) dan prefix statis &ge; 1.400–2.500 token pada Generate Ide, Storyboard (termasuk multi-episode Microdrama), AI Vision, dan MCP beserta auto-fallback otomatis.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={localSettings.enablePromptCaching !== false}
                  onClick={() =>
                    setLocalSettings({
                      ...localSettings,
                      enablePromptCaching: localSettings.enablePromptCaching === false,
                    })
                  }
                  className={`shrink-0 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                    localSettings.enablePromptCaching !== false
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/25'
                      : 'bg-zinc-900/80 border-white/10 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {localSettings.enablePromptCaching !== false ? 'Aktif (Direkomendasikan)' : 'Nonaktif'}
                </button>
              </div>

              <PlatformLlmKeyManager />

              <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 text-xs text-amber-300 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  Default Model (gpt-6.1-terra) dipakai di seluruh generator teks, AI Vision, Fashion Studio (/tools), dan MCP tanpa fallback otomatis ke model lain. Pada gpt-6.1-terra, reasoning_effort default=&quot;none&quot; sehingga slider Temperature &amp; Vision Temperature aktif penuh; Vision Temperature &le; 0.35 otomatis mengaktifkan input_fidelity=&quot;high&quot;. Model reasoning murni (gpt-6-luna, o1, o3) mengabaikan temperature.
                </span>
              </div>

              <div className="flex justify-end">
                <Button variant="primary" size="md" icon={<CheckCircle2 className="w-4 h-4 text-black" />} onClick={handleSaveSettings}>
                  Simpan Konfigurasi LLM
                </Button>
              </div>
            </BentoTile>

            {/* Model presets */}
            <BentoTile className="p-6 space-y-4 bg-[#111115] border-white/10">
              <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                Model Presets Cepat
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { name: 'gemini-helium', label: 'Gemini Helium', badge: 'Gemini Free', desc: 'Free Tier · cepat & default' },
                  { name: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', badge: 'Gemini Free', desc: 'Free Tier · hemat kuota' },
                  { name: 'gemini-4-neon', label: 'Gemini 4 Neon', badge: 'Paid Only', desc: 'Perlu billing AI Studio' },
                  { name: 'gemini-4-carbon', label: 'Gemini 4 Carbon', badge: 'Paid Only', desc: 'Perlu billing · deep reasoning' },
                  { name: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', badge: 'OpenAI Default', desc: 'Resmi OpenAI + cache token' },
                  { name: 'gpt-6-luna', label: 'GPT-6 Luna', badge: 'OpenAI', desc: 'Reasoning mendalam OpenAI' },
                  { name: 'gpt-4o', label: 'GPT-4o', badge: 'OpenAI Stabil', desc: 'Cepat & andal' },
                  { name: 'gpt-4o-mini', label: 'GPT-4o Mini', badge: 'OpenAI Hemat', desc: 'Fallback ringan OpenAI' },
                ].map((m) => (
                  <button
                    key={m.name}
                    onClick={() => { setLocalSettings({ ...localSettings, defaultModel: m.name }); }}
                    className={`p-3 rounded-xl border text-left transition-all ${localSettings.defaultModel === m.name
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                        : 'bg-black/30 border-white/5 text-zinc-400 hover:border-white/15 hover:text-zinc-200'
                      }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold">{m.label}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-zinc-800 text-zinc-400 border border-white/5">{m.badge}</span>
                    </div>
                    <p className="text-[11px] opacity-70">{m.desc}</p>
                  </button>
                ))}
              </div>
            </BentoTile>
          </div>
        )}

        {/* ══ TAB: 8 AI Model Gallery (Custom Face Upload & Metadata) ═══════ */}
        {activeTab === 'models' && <AiModelGalleryEditor />}
        {activeTab === 'aiImageTools' && <AiImageToolsManager />}

        {/* ══ TAB: 24 System Prompt Kategori ════════════════ */}
        {activeTab === 'prompts' && <CategoryPromptEditor />}

        {/* ══ TAB: Trend Radar & Auto-Update Mingguan ════════════════════════ */}
        {activeTab === 'trends' && <TrendRadarAdminEditor />}

        {/* ══ TAB: Manajemen Kategori (Hide / Maintenance per Target) ═════ */}
        {activeTab === 'categories' && (() => {
          const visibilityMap = settings.categoryVisibility || {};
          const highlightMap = settings.categoryHighlights || {};
          const deleteRules = settings.categoryDeleteRules || {};
          const webDeletedIds = getWebDeletedCategoryIds(deleteRules, settings.deletedCategoryIds);
          const mcpDeletedIds = getMcpDeletedCategoryIds(deleteRules, settings.deletedCategoryIds);
          const fullyDeletedIds = CONTENT_CATEGORIES
            .filter((c) => webDeletedIds.includes(c.id) && mcpDeletedIds.includes(c.id))
            .map((c) => c.id);
          const anyDeletedIds = CONTENT_CATEGORIES
            .filter((c) => webDeletedIds.includes(c.id) || mcpDeletedIds.includes(c.id))
            .map((c) => c.id);

          // Partially deleted categories stay in main grid with a target-deleted badge;
          // fully deleted categories (Web & MCP) move exclusively to "Kategori Dihapus".
          const activeCategories = CONTENT_CATEGORIES.filter((c) => !fullyDeletedIds.includes(c.id));
          const deletedCategories = CONTENT_CATEGORIES.filter((c) => anyDeletedIds.includes(c.id));

          const webActiveCount = CONTENT_CATEGORIES.length - webDeletedIds.length;
          const mcpActiveCount = CONTENT_CATEGORIES.length - mcpDeletedIds.length;
          const maintenanceCount = activeCategories.filter((c) => {
            const r = visibilityMap[c.id];
            return Boolean(r?.studio || r?.landing || r?.mcp);
          }).length;
          const highlightCount = activeCategories.filter((c) => Boolean(highlightMap[c.id]?.enabled)).length;
          const filteredAdminCategories = activeCategories.filter((cat) => {
            const q = categoryFilterQuery.trim().toLowerCase();
            if (!q) return true;
            return (
              cat.name.toLowerCase().includes(q) ||
              cat.id.toLowerCase().includes(q) ||
              (cat.group || '').toLowerCase().includes(q)
            );
          });

          const handleSaveResult = (res: { ok: boolean; error?: string }, successTitle: string, successMsg: string) => {
            if (!res.ok) {
              showToast({
                type: 'error',
                title: 'Gagal Menyimpan ke Cloud',
                message: res.error || 'Pastikan akun admin sudah login untuk menyimpan ke Supabase.',
              });
              return;
            }
            showToast({ type: 'success', title: successTitle, message: successMsg });
          };

          return (
            <div className="space-y-5">
              <CategoryOrderManager />
              <BentoTile className="p-6 bg-[#111115] border-white/10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5">
                  <div>
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Eye className="w-4 h-4 text-amber-400" />
                      Manajemen Kategori & Mode Maintenance (Studio, Landing & MCP)
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Atur status per kategori secara menyeluruh atau spesifik per target (<strong className="text-zinc-200">Idea Studio</strong>, <strong className="text-zinc-200">Landing Page</strong>, <strong className="text-zinc-200">MCP API</strong>). Kategori yang dinonaktifkan di Web akan terkunci dengan keterangan <span className="text-rose-400 font-medium">Sedang Maintenance</span>.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                    <Badge variant="emerald">{webActiveCount} Web Aktif</Badge>
                    <Badge variant="amber">{mcpActiveCount} MCP Aktif</Badge>
                    {highlightCount > 0 && (
                      <Badge variant="amber">🔥 {highlightCount} Highlight</Badge>
                    )}
                    <Badge variant="red">{maintenanceCount} Maintenance</Badge>
                    {deletedCategories.length > 0 && (
                      <Badge variant="zinc">{deletedCategories.length} Dihapus</Badge>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="flex-1 max-w-sm">
                    <Input
                      placeholder="Cari nama, ID, atau grup kategori..."
                      value={categoryFilterQuery}
                      onChange={(e) => setCategoryFilterQuery(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        const res = await useAdminStore.getState().saveCategoryVisibility({});
                        handleSaveResult(res, 'Semua Kategori Dipublish', `${activeCategories.length} kategori kini aktif di Idea Studio, Landing, dan MCP.`);
                      }}
                    >
                      Publish Semua
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await Promise.all([
                          useAdminStore.getState().fetchHiddenCategoryIds(),
                          useAdminStore.getState().fetchDeletedCategoryIds(),
                          useAdminStore.getState().fetchCategoryHighlights(),
                        ]);
                        showToast({ type: 'info', title: 'Sinkronisasi Selesai', message: 'Status kategori dimuat ulang dari Supabase.' });
                      }}
                    >
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                      Sinkronkan
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                  {filteredAdminCategories.map((cat) => {
                    const rule = visibilityMap[cat.id] || { studio: false, landing: false, mcp: false };
                    const delRule = deleteRules[cat.id] || {
                      web: webDeletedIds.includes(cat.id),
                      mcp: mcpDeletedIds.includes(cat.id),
                    };
                    const isDeletedWebOnly = delRule.web && !delRule.mcp;
                    const isDeletedMcpOnly = delRule.mcp && !delRule.web;
                    const anyHidden = rule.studio || rule.landing || rule.mcp;
                    const allHidden = rule.studio && rule.landing && rule.mcp;
                    const statusLabel = allHidden ? 'Maintenance (Semua)' : anyHidden ? 'Maintenance (Sebagian)' : 'Published';
                    const highlightRule = highlightMap[cat.id];
                    const isHighlighted = Boolean(highlightRule?.enabled);
                    const highlightBadge = highlightRule?.badgeText || 'Lagi Viral';
                    const isPinnedHighlight = Boolean(highlightRule?.pinToTop);

                    return (
                      <div
                        key={cat.id}
                        className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                          anyHidden || isDeletedWebOnly || isDeletedMcpOnly
                            ? 'bg-zinc-900/50 border-rose-500/25'
                            : isHighlighted
                              ? 'bg-amber-950/20 border-amber-500/50 hover:border-amber-400/80'
                              : 'bg-[#16161c] border-white/10 hover:border-amber-500/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-semibold text-white truncate max-w-41.25">{cat.name}</span>
                              <span
                                className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                                  allHidden
                                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                                    : anyHidden
                                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                }`}
                              >
                                {statusLabel}
                              </span>
                              {isDeletedWebOnly && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border bg-rose-500/15 text-rose-300 border-rose-500/40">
                                  Dihapus di Web
                                </span>
                              )}
                              {isDeletedMcpOnly && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border bg-amber-500/15 text-amber-300 border-amber-500/40">
                                  Dihapus di MCP
                                </span>
                              )}
                              {isHighlighted && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded border bg-amber-500/20 text-amber-300 border-amber-400/50 inline-flex items-center gap-1">
                                  <Flame className="w-2.5 h-2.5 text-amber-300" />
                                  {highlightBadge}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-zinc-500 font-mono truncate">
                              {cat.id} • {cat.group}
                            </div>
                          </div>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={!anyHidden}
                            title={anyHidden ? 'Publish ke semua target' : 'Set Maintenance di semua target'}
                            aria-label={`Toggle semua target untuk ${cat.name}`}
                            onClick={async () => {
                              const nextHidden = !anyHidden;
                              const res = await useAdminStore.getState().setCategoryTargetVisibility(cat.id, 'all', nextHidden);
                              handleSaveResult(
                                res,
                                nextHidden ? 'Mode Maintenance Aktif' : 'Kategori Dipublish',
                                `"${cat.name}" ${nextHidden ? 'dikunci (Maintenance) di Studio, Landing & MCP' : 'aktif kembali di semua target'}.`
                              );
                            }}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                              anyHidden ? 'bg-rose-600/80' : 'bg-emerald-500'
                            }`}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                anyHidden ? 'translate-x-0' : 'translate-x-5'
                              }`}
                            />
                          </button>
                        </div>

                        {/* Highlight Viral / Booming Controls */}
                        <div className="pt-2 border-t border-white/5 space-y-2">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await useAdminStore.getState().setCategoryHighlight(cat.id, {
                                  enabled: !isHighlighted,
                                  badgeText: highlightBadge,
                                  pinToTop: isHighlighted ? false : isPinnedHighlight,
                                });
                                handleSaveResult(
                                  res,
                                  !isHighlighted ? 'Highlight Viral Diaktifkan' : 'Highlight Dimatikan',
                                  `"${cat.name}" ${!isHighlighted ? `kini ditandai "${highlightBadge}".` : 'tidak lagi di-highlight.'}`
                                );
                              }}
                              className={`text-[10px] font-semibold px-2 py-1 rounded-md border transition-colors inline-flex items-center gap-1 cursor-pointer ${
                                isHighlighted
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/50 hover:bg-amber-500/30'
                                  : 'bg-zinc-800/70 text-zinc-400 border-zinc-700/60 hover:text-amber-300 hover:border-amber-500/40'
                              }`}
                            >
                              <Flame className="w-3 h-3" />
                              {isHighlighted ? 'Highlight Aktif' : 'Tandai Viral'}
                            </button>

                            {isHighlighted && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const nextPin = !isPinnedHighlight;
                                  const res = await useAdminStore.getState().setCategoryHighlight(cat.id, {
                                    enabled: true,
                                    badgeText: highlightBadge,
                                    pinToTop: nextPin,
                                  });
                                  handleSaveResult(
                                    res,
                                    nextPin ? 'Kategori Dipin ke Atas' : 'Pin Dilepas',
                                    `"${cat.name}" ${nextPin ? 'sekarang tampil paling atas di Studio & Katalog.' : 'kembali ke urutan normal.'}`
                                  );
                                }}
                                className={`text-[10px] font-medium px-2 py-1 rounded-md border transition-colors inline-flex items-center gap-1 cursor-pointer ${
                                  isPinnedHighlight
                                    ? 'bg-orange-500/20 text-orange-200 border-orange-400/50'
                                    : 'bg-zinc-800/70 text-zinc-400 border-zinc-700/60 hover:text-orange-200'
                                }`}
                              >
                                <Pin className="w-3 h-3" />
                                {isPinnedHighlight ? 'Dipin Atas' : 'Pin ke Atas'}
                              </button>
                            )}
                          </div>

                          {isHighlighted && (
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-1 flex-wrap">
                                {['Lagi Viral', 'Trending', 'Booming', 'Hot'].map((preset) => (
                                  <button
                                    key={preset}
                                    type="button"
                                    onClick={async () => {
                                      const res = await useAdminStore.getState().setCategoryHighlight(cat.id, {
                                        enabled: true,
                                        badgeText: preset,
                                        pinToTop: isPinnedHighlight,
                                      });
                                      handleSaveResult(res, 'Badge Diperbarui', `Label "${cat.name}" diubah ke "${preset}".`);
                                    }}
                                    className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                                      highlightBadge === preset
                                        ? 'bg-amber-500 text-zinc-950 font-semibold border-amber-400'
                                        : 'bg-zinc-900 text-zinc-400 border-zinc-700/70 hover:text-zinc-200'
                                    }`}
                                  >
                                    {preset}
                                  </button>
                                ))}
                              </div>
                              <input
                                key={`${cat.id}-${highlightBadge}`}
                                type="text"
                                maxLength={28}
                                defaultValue={highlightBadge}
                                placeholder="Label custom (maks 28 karakter)..."
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    (e.currentTarget as HTMLInputElement).blur();
                                  }
                                }}
                                onBlur={async (e) => {
                                  const nextText = e.currentTarget.value.trim().slice(0, 28) || 'Lagi Viral';
                                  if (nextText === highlightBadge) return;
                                  const res = await useAdminStore.getState().setCategoryHighlight(cat.id, {
                                    enabled: true,
                                    badgeText: nextText,
                                    pinToTop: isPinnedHighlight,
                                  });
                                  handleSaveResult(res, 'Badge Custom Disimpan', `Label "${cat.name}" kini "${nextText}".`);
                                }}
                                className="w-full px-2 py-1 rounded-md bg-zinc-900/90 border border-white/10 text-[11px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/60"
                              />
                            </div>
                          )}
                        </div>

                        {/* Per-Target Toggles: Idea Studio, Landing Page, MCP API */}
                        <div className="pt-2 border-t border-white/5 flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] text-zinc-500 mr-0.5">Target:</span>
                          {(
                            [
                              { key: 'studio', label: 'Idea Studio' },
                              { key: 'landing', label: 'Landing Page' },
                              { key: 'mcp', label: 'MCP API' },
                            ] as const
                          ).map((t) => {
                            const isTargetHidden = rule[t.key];
                            return (
                              <button
                                key={t.key}
                                type="button"
                                onClick={async () => {
                                  const res = await useAdminStore
                                    .getState()
                                    .setCategoryTargetVisibility(cat.id, t.key, !isTargetHidden);
                                  handleSaveResult(
                                    res,
                                    !isTargetHidden ? `${t.label}: Maintenance` : `${t.label}: Published`,
                                    `"${cat.name}" di ${t.label} sekarang ${!isTargetHidden ? 'dikunci (Maintenance)' : 'Published'}.`
                                  );
                                }}
                                className={`text-[10px] font-medium px-2 py-0.5 rounded-md border transition-colors ${
                                  isTargetHidden
                                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/40 hover:bg-rose-500/25'
                                    : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                                }`}
                              >
                                {isTargetHidden ? `🔒 ${t.label}` : `✓ ${t.label}`}
                              </button>
                            );
                          })}
                          {/* Delete button — opens target choice modal (Web / MCP / Both) */}
                          <button
                            type="button"
                            title={`Hapus kategori "${cat.name}" (pilih target Web Fixprom, MCP, atau Keduanya)`}
                            onClick={() => setDeleteCategoryTarget({ id: cat.id, name: cat.name })}
                            className="ml-auto text-[10px] font-medium px-2 py-0.5 rounded-md border border-zinc-700/50 text-zinc-500 hover:border-rose-500/50 hover:text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            Hapus
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* ── Deleted Categories Section ── */}
                {deletedCategories.length > 0 && (
                  <div className="pt-5 border-t border-white/5 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h4 className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                        Kategori Dihapus ({deletedCategories.length})
                      </h4>
                      <span className="text-[10px] text-zinc-500">Klik "Pulihkan" untuk mengembalikan kategori per target atau sekaligus</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {deletedCategories.map((cat) => {
                        const delRule = deleteRules[cat.id] || {
                          web: webDeletedIds.includes(cat.id),
                          mcp: mcpDeletedIds.includes(cat.id),
                        };
                        const deletedBoth = delRule.web && delRule.mcp;
                        const targetBadge = deletedBoth
                          ? 'Web & MCP'
                          : delRule.web
                            ? 'Web Fixprom'
                            : 'MCP Connection';

                        return (
                          <div key={cat.id} className="p-3 rounded-xl border border-rose-500/20 bg-rose-950/20 flex flex-col justify-between gap-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-zinc-200 truncate">{cat.name}</div>
                                <div className="text-[10px] text-zinc-500 font-mono truncate">{cat.id}</div>
                              </div>
                              <span
                                className={`shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                                  deletedBoth
                                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                                    : delRule.web
                                      ? 'bg-orange-500/15 text-orange-300 border-orange-500/40'
                                      : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                }`}
                              >
                                {targetBadge}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-white/5">
                              {delRule.web && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await useAdminStore.getState().restoreCategory(cat.id, 'web');
                                    handleSaveResult(res, 'Dipulihkan di Web', `"${cat.name}" aktif kembali di Web Fixprom.`);
                                  }}
                                  className="text-[10px] font-medium px-2 py-0.5 rounded-md border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/15 transition-colors"
                                >
                                  ♻ Pulihkan Web
                                </button>
                              )}
                              {delRule.mcp && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await useAdminStore.getState().restoreCategory(cat.id, 'mcp');
                                    handleSaveResult(res, 'Dipulihkan di MCP', `"${cat.name}" aktif kembali di MCP Connection.`);
                                  }}
                                  className="text-[10px] font-medium px-2 py-0.5 rounded-md border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/15 transition-colors"
                                >
                                  ♻ Pulihkan MCP
                                </button>
                              )}
                              {deletedBoth && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await useAdminStore.getState().restoreCategory(cat.id, 'both');
                                    handleSaveResult(res, 'Kategori Dipulihkan', `"${cat.name}" aktif kembali di Web & MCP.`);
                                  }}
                                  className="ml-auto text-[10px] font-medium px-2 py-0.5 rounded-md border border-emerald-400/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 transition-colors"
                                >
                                  ♻ Pulihkan Semua
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </BentoTile>
            </div>
          );
        })()}

        {/* ══ TAB: Kelola Langganan ═══════════════════════════════════════ */}
        {activeTab === 'subscriptions' && (
          <div className="space-y-6">
            {/* Panel 1: Activate New Subscription */}
            <BentoTile className="p-6 space-y-6 bg-[#111115] border-white/10">
              <div className="flex items-center gap-2 pb-3 border-b border-white/5">
                <UserCheck className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-zinc-200">Aktivasi Langganan Manual</h3>
              </div>

              {/* Row 1: Email/UserID + Tier */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Email atau User ID Pengguna"
                  placeholder="user@email.com atau UUID (kosong = akun saya sendiri)"
                  value={targetUser}
                  onChange={(e) => setTargetUser(e.target.value)}
                />
                <Select
                  label="Paket Langganan"
                  value={targetTier}
                  onChange={(e) => setTargetTier(e.target.value as PlanTier)}
                  options={[
                    { value: 'pro', label: 'Creator Pro (350 Kredit / bulan)' },
                    { value: 'studio', label: 'Studio Business (1.000 Kredit / bulan)' },
                  ]}
                />
              </div>

              {/* Row 2: Duration preset */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-zinc-400">Durasi Aktif</label>
                <div className="flex gap-2 flex-wrap">
                  {[
                    { id: '1m', label: '1 Bulan' },
                    { id: '3m', label: '3 Bulan' },
                    { id: '6m', label: '6 Bulan' },
                    { id: '1y', label: '1 Tahun' },
                    { id: 'lifetime', label: 'Lifetime' },
                    { id: 'custom', label: 'Kustom' },
                  ].map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setDurationPreset(d.id as typeof durationPreset)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${durationPreset === d.id
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                          : 'bg-black/30 border-white/5 text-zinc-400 hover:text-zinc-200'
                        }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
                {durationPreset === 'custom' && (
                  <input
                    type="datetime-local"
                    value={customExpiresAt}
                    onChange={(e) => setCustomExpiresAt(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-zinc-200 mt-2"
                  />
                )}
                <p className="text-[11px] text-zinc-500">
                  Aktif hingga:{' '}
                  <span className="text-amber-300 font-mono">
                    {new Date(getComputedExpiresAt().iso).toLocaleDateString('id-ID', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>{' '}
                  ({getComputedExpiresAt().label})
                </p>
              </div>

              {/* Notes */}
              <Input
                label="Catatan Admin (Opsional — ikut ditampilkan di email persetujuan)"
                placeholder="Nomor invoice, referensi pembayaran, keterangan..."
                value={activationNotes}
                onChange={(e) => setActivationNotes(e.target.value)}
              />

              <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 text-xs">
                  <p className="font-semibold text-emerald-200 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-emerald-400" />
                    {bypassEmailApproval
                      ? 'Mode Bypass Aktif (Langsung Aktifkan Tanpa Email)'
                      : 'Verifikasi Persetujuan Email Aktif (Direkomendasikan)'}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    {bypassEmailApproval
                      ? 'Langganan langsung diaktifkan ke akun terdaftar tanpa mengirim email persetujuan.'
                      : 'Penerima mendapat email resmi untuk klik Setujui & Aktifkan. Jika email belum terdaftar, halaman konfirmasi akan membuatkan akun & mengaktifkan paket otomatis.'}
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-[11px] text-zinc-300 shrink-0 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={bypassEmailApproval}
                    onChange={(e) => setBypassEmailApproval(e.target.checked)}
                    className="rounded border-white/20 bg-zinc-900 accent-amber-500"
                  />
                  <span>Bypass Email</span>
                </label>
              </div>

              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="md"
                  loading={isActivating}
                  icon={bypassEmailApproval ? <Plus className="w-4 h-4 text-black" /> : <Mail className="w-4 h-4 text-black" />}
                  onClick={handleActivateSubscription}
                >
                  {bypassEmailApproval ? 'Aktifkan Langganan Sekarang' : 'Kirim Email Persetujuan Aktivasi'}
                </Button>
              </div>
            </BentoTile>

            {/* Panel 1B: Email Approval Invitations Status */}
            <BentoTile className="p-6 space-y-4 bg-[#111115] border-white/10">
              <div className="flex items-center justify-between pb-3 border-b border-white/5">
                <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-emerald-400" />
                  Status Undangan Persetujuan Email
                </h3>
                <button
                  type="button"
                  onClick={() => void loadManualInvites()}
                  disabled={isLoadingInvites}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10 text-[11px] text-zinc-300 hover:border-white/20 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${isLoadingInvites ? 'animate-spin' : ''}`} />
                  Muat Ulang
                </button>
              </div>

              {manualInvites.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-4">
                  Belum ada undangan aktivasi email yang dikirim. Pastikan kunci API Resend (re_...) sudah disimpan di Brankas Kunci API pada tab Konfigurasi LLM.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {manualInvites.map((inv) => {
                    const statusBadge =
                      inv.status === 'approved'
                        ? { label: 'Disetujui & Aktif', variant: 'emerald' as const }
                        : inv.status === 'pending'
                          ? { label: 'Menunggu Persetujuan Email', variant: 'amber' as const }
                          : inv.status === 'revoked'
                            ? { label: 'Dibatalkan', variant: 'zinc' as const }
                            : { label: 'Kedaluwarsa', variant: 'zinc' as const };
                    return (
                      <div
                        key={inv.id}
                        className="p-3.5 rounded-xl bg-black/30 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-mono font-semibold text-zinc-100">{inv.target_email}</p>
                          <p className="text-[11px] text-zinc-400">
                            Paket:{' '}
                            <span className="text-amber-300 font-semibold">
                              {inv.plan_tier === 'studio' ? 'STUDIO' : 'PRO'}
                            </span>
                            {' · '}
                            {inv.duration_days} hari · {inv.credits_to_assign.toLocaleString('id-ID')} kredit
                            {' · '}
                            Dikirim: {new Date(inv.created_at).toLocaleString('id-ID')}
                          </p>
                          {inv.notes && <p className="text-[11px] text-zinc-500 italic">{inv.notes}</p>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                          {inv.status === 'pending' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-400 hover:text-red-300"
                              onClick={() => void handleRevokeInvite(inv.id, inv.target_email)}
                            >
                              Batalkan
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </BentoTile>

            {/* Panel 2: Activation History */}
            <BentoTile className="p-6 space-y-4 bg-[#111115] border-white/10">
              <div className="flex items-center justify-between pb-3 border-b border-white/5">
                <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-amber-400" />
                  Riwayat Aktivasi Manual
                </h3>
                <span className="text-xs text-zinc-500 font-mono">{manualActivations.length} Aktivasi</span>
              </div>

              {/* Search filter */}
              <Input
                label=""
                placeholder="Cari email, User ID, atau catatan..."
                value={activationSearch}
                onChange={(e) => setActivationSearch(e.target.value)}
              />

              {manualActivations.length === 0 ? (
                <p className="text-xs text-zinc-600 text-center py-6">
                  Belum ada aktivasi manual. Gunakan form di atas untuk mengaktifkan langganan pengguna.
                </p>
              ) : (
                <div className="space-y-3">
                  {manualActivations
                    .filter(
                      (a) =>
                        activationSearch === '' ||
                        a.emailOrUserId.toLowerCase().includes(activationSearch.toLowerCase()) ||
                        (a.notes || '').toLowerCase().includes(activationSearch.toLowerCase())
                    )
                    .map((record) => {
                      const isExpired = new Date(record.expiresAt).getTime() < currentTimestamp;
                      const isRevoked = record.status === 'revoked';
                      return (
                        <div
                          key={record.id}
                          className={`p-4 rounded-xl border space-y-2 text-xs ${isRevoked || isExpired
                              ? 'bg-red-950/10 border-red-500/10 opacity-60'
                              : 'bg-black/30 border-white/5'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="space-y-0.5">
                              <p className="font-mono font-semibold text-zinc-200">{record.emailOrUserId}</p>
                              <p className="text-zinc-500">
                                Paket:{' '}
                                <span className="text-amber-300">{record.planTier.toUpperCase()}</span>
                                {' • '}
                                Aktif:{' '}
                                <span className="font-mono">
                                  {new Date(record.activatedAt).toLocaleDateString('id-ID')}
                                </span>
                                {' → '}
                                Exp:{' '}
                                <span
                                  className={`font-mono ${isExpired ? 'text-red-400' : 'text-emerald-400'}`}
                                >
                                  {new Date(record.expiresAt).toLocaleDateString('id-ID')}
                                </span>
                              </p>
                              {record.notes && (
                                <p className="text-zinc-600 italic">{record.notes}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant={isRevoked || isExpired ? 'zinc' : 'emerald'}>
                                {isRevoked ? 'Dicabut' : isExpired ? 'Expired' : 'Aktif'}
                              </Badge>
                              {!isRevoked && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => handleExtendSubscription(record)}
                                  >
                                    +30 Hari
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleDeactivate(record)}
                                    className="text-red-400 hover:text-red-300"
                                  >
                                    Cabut
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </BentoTile>

            {/* Panel 3: Cloud Supabase Users & Credit Management */}
            <BentoTile className="p-6 space-y-4 bg-[#111115] border-white/10">
              <div className="flex items-center justify-between pb-3 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-semibold text-zinc-200">
                    Pengguna Cloud Supabase & Manajemen Kredit
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => loadCloudUsers(cloudSearchQuery)}
                    loading={isLoadingCloudUsers}
                    className="text-xs"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1" />
                    Muat Ulang
                  </Button>
                </div>
              </div>

              {/* Search User Input */}
              <div className="flex gap-2">
                <Input
                  label=""
                  placeholder="Cari user di database berdasarkan email..."
                  value={cloudSearchQuery}
                  onChange={(e) => setCloudSearchQuery(e.target.value)}
                />
              </div>

              {isLoadingCloudUsers ? (
                <div className="text-center py-8 text-xs text-zinc-500 animate-pulse">
                  Memuat data pengguna dari Supabase Cloud...
                </div>
              ) : cloudUsers.length === 0 ? (
                <p className="text-xs text-zinc-600 text-center py-6">
                  Tidak ada pengguna yang cocok dengan pencarian di database Supabase.
                </p>
              ) : (
                <div className="space-y-3">
                  {cloudUsers.map((u) => {
                    const isStudio = u.plan_tier === 'studio';
                    const isPro = u.plan_tier === 'pro' || isStudio;
                    return (
                      <div
                        key={u.id}
                        className="p-4 rounded-xl border border-white/5 bg-black/40 space-y-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-zinc-200 font-mono">{u.email}</p>
                              <Badge variant={isStudio ? 'amber' : isPro ? 'emerald' : 'zinc'}>
                                {isStudio ? 'STUDIO BUSINESS' : isPro ? 'CREATOR PRO' : 'FREE / TRIAL'}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-zinc-500 font-mono">ID: {u.id}</p>
                            {u.subscription_expires_at && (
                              <p className="text-[11px] text-zinc-400">
                                Berakhir:{' '}
                                <span className="font-mono text-zinc-300">
                                  {new Date(u.subscription_expires_at).toLocaleDateString('id-ID', {
                                    day: '2-digit',
                                    month: 'long',
                                    year: 'numeric',
                                  })}
                                </span>
                              </p>
                            )}
                          </div>

                          {/* Credits Pill & Quick Actions */}
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-1.5">
                              <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              {u.credits_balance} Kredit
                            </span>

                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleGrantCredits(u.id, 100, u.email)}
                              title="Tambah 100 Kredit (Booster Mini Rp 20rb)"
                              className="text-xs"
                            >
                              +100 Kredit
                            </Button>

                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleGrantCredits(u.id, 300, u.email)}
                              title="Tambah 300 Kredit (Booster Pro Rp 50rb)"
                              className="text-xs text-amber-300 border-amber-500/30"
                            >
                              +300 Kredit
                            </Button>

                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleGrantCredits(u.id, 350, u.email)}
                              title="Tambah 350 Kredit (Alokasi Bulanan Pro)"
                              className="text-xs"
                            >
                              +350 Kredit
                            </Button>

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleCustomGrant(u.id, u.email)}
                              title="Input nominal kredit kustom"
                              className="text-xs text-zinc-400 hover:text-white"
                            >
                              +Custom...
                            </Button>

                            {!isPro && (
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => {
                                  setTargetUser(u.email);
                                  setTargetTier('pro');
                                  setDurationPreset('1m');
                                  window.scrollTo({ top: 300, behavior: 'smooth' });
                                }}
                                className="text-xs text-black"
                              >
                                Jadikan Pro
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </BentoTile>
          </div>
        )}

        {/* ══ TAB: BYOK Security ══════════════════════════════════════════ */}
        {activeTab === 'byok' && (
          <div className="space-y-6">
            <BentoTile className="p-6 space-y-6 bg-[#111115] border-white/10">
              <div className="flex items-center justify-between pb-3 border-b border-white/5">
                <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  BYOK — Bring Your Own Key
                </h3>
                <Badge variant={localSettings.byokEnabled ? 'emerald' : 'zinc'}>
                  {localSettings.byokEnabled ? 'Aktif' : 'Nonaktif'}
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-zinc-400">Status BYOK</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setLocalSettings({ ...localSettings, byokEnabled: true })}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-xs font-semibold transition-all ${localSettings.byokEnabled ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-black/30 border-white/5 text-zinc-500 hover:text-zinc-300'}`}
                    >
                      <Unlock className="w-3.5 h-3.5" /> Aktif
                    </button>
                    <button
                      onClick={() => setLocalSettings({ ...localSettings, byokEnabled: false })}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-xs font-semibold transition-all ${!localSettings.byokEnabled ? 'bg-red-500/10 border-red-500/40 text-red-300' : 'bg-black/30 border-white/5 text-zinc-500 hover:text-zinc-300'}`}
                    >
                      <Lock className="w-3.5 h-3.5" /> Nonaktif
                    </button>
                  </div>
                </div>

                <Select
                  label="Mode Enkripsi"
                  value={localSettings.byokEncryptionMode}
                  onChange={(e) => setLocalSettings({ ...localSettings, byokEncryptionMode: e.target.value as 'client_aes_gcm' | 'kms_vault' })}
                  options={[
                    { value: 'client_aes_gcm', label: 'Client-side AES-256-GCM (Default)' },
                    { value: 'kms_vault', label: 'KMS Vault (Enterprise)' },
                  ]}
                />
              </div>

              {/* Security info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />, title: 'AES-256-GCM Envelope', desc: 'Enkripsi Data Key unik per record di server' },
                  { icon: <Radio className="w-4 h-4 text-blue-400" />, title: 'Zero Browser Storage', desc: 'Kunci tidak pernah disimpan di browser user' },
                  { icon: <Clock className="w-4 h-4 text-amber-400" />, title: 'Global Toggle Realtime', desc: 'Aktif/nonaktif langsung ke halaman BYOK user' },
                ].map((item, i) => (
                  <div key={i} className="p-3 rounded-xl bg-black/30 border border-white/5 flex items-start gap-2.5">
                    {item.icon}
                    <div>
                      <p className="text-xs font-semibold text-zinc-200">{item.title}</p>
                      <p className="text-[11px] text-zinc-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Active credentials summary */}
              <div className="p-4 rounded-xl bg-black/30 border border-white/5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-300">Credentials Aktif</span>
                  <span className="font-mono text-amber-400">{credentials.length} provider</span>
                </div>
                {credentials.length > 0 ? (
                  <div className="space-y-1">
                    {credentials.map((cred) => (
                      <div key={cred.provider} className="flex items-center justify-between text-[11px] py-1 border-b border-white/5 last:border-0">
                        <span className="text-zinc-400">{cred.provider}</span>
                        <span className="text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Tersimpan (Terenkripsi)
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-600">Belum ada credentials tersimpan.</p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<AlertTriangle className="w-3.5 h-3.5 text-red-400" />}
                  onClick={() => {
                    if (window.confirm('Yakin hapus SEMUA credentials BYOK? Tindakan ini tidak bisa dibatalkan.')) {
                      purgeAllCredentials();
                      showToast({ type: 'success', title: 'Credentials Dihapus', message: 'Semua BYOK credentials telah dipurge.' });
                    }
                  }}
                  className="text-red-400 hover:text-red-300"
                >
                  Purge Semua Credentials
                </Button>
                <Button variant="primary" size="md" icon={<CheckCircle2 className="w-4 h-4 text-black" />} onClick={handleSaveSettings}>
                  Simpan Konfigurasi BYOK
                </Button>
              </div>
            </BentoTile>
          </div>
        )}

        {/* ══ TAB: Payment ════════════════════════════════════════════════ */}
        {activeTab === 'payment' && (
          <div className="space-y-6">
            {/* 1. General Pricing & WhatsApp Contact */}
            <BentoTile className="p-6 space-y-6 bg-[#111115] border-white/10">
              <div className="flex items-center gap-2 pb-3 border-b border-white/5">
                <CreditCard className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-zinc-200">Konfigurasi Harga & Kontak WhatsApp Admin</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <Input
                  label="Creator Pro Bulanan (Rp)"
                  type="number"
                  value={String(localSettings.proPriceMonthly)}
                  onChange={(e) =>
                    setLocalSettings({ ...localSettings, proPriceMonthly: parseInt(e.target.value) || 0 })
                  }
                />
                <Input
                  label="Creator Pro Tahunan (Rp)"
                  type="number"
                  value={String(localSettings.proPriceYearly)}
                  onChange={(e) =>
                    setLocalSettings({ ...localSettings, proPriceYearly: parseInt(e.target.value) || 0 })
                  }
                />
                <Input
                  label="Studio Business Bulanan (Rp)"
                  type="number"
                  value={String(localSettings.studioPriceMonthly ?? 149000)}
                  onChange={(e) =>
                    setLocalSettings({ ...localSettings, studioPriceMonthly: parseInt(e.target.value) || 0 })
                  }
                />
                <Input
                  label="Studio Business Tahunan (Rp)"
                  type="number"
                  value={String(localSettings.studioPriceYearly ?? 1290000)}
                  onChange={(e) =>
                    setLocalSettings({ ...localSettings, studioPriceYearly: parseInt(e.target.value) || 0 })
                  }
                />
                <Input
                  label="Durasi Free Trial (jam)"
                  type="number"
                  value={String(localSettings.trialDurationHours)}
                  onChange={(e) =>
                    setLocalSettings({ ...localSettings, trialDurationHours: parseInt(e.target.value) || 24 })
                  }
                />
              </div>

              <div>
                <Input
                  label="WhatsApp Admin Konfirmasi (format internasional: 628xxx)"
                  value={localSettings.adminWhatsApp}
                  onChange={(e) => setLocalSettings({ ...localSettings, adminWhatsApp: e.target.value })}
                  placeholder="Contoh: 6281234567890 (kosongkan jika tidak aktif)"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  variant="primary"
                  size="md"
                  icon={<CheckCircle2 className="w-4 h-4 text-black" />}
                  onClick={handleSaveSettings}
                >
                  Simpan Harga & Kontak
                </Button>
              </div>
            </BentoTile>

            {/* 2. Duitku Automatic Payment Gateway (POP / Hosted Checkout) */}
            <BentoTile className="p-6 space-y-6 bg-[#111115] border-white/10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <CreditCard className="w-5 h-5 text-amber-400" />
                    <h3 className="text-base font-bold text-white">Gateway Pembayaran Otomatis Duitku</h3>
                    <Badge variant={duitkuForm.isEnabled ? 'emerald' : 'zinc'}>
                      {duitkuForm.isEnabled ? 'Gateway Aktif' : 'Gateway Nonaktif'}
                    </Badge>
                    <Badge variant={duitkuForm.environment === 'production' ? 'blue' : 'amber'}>
                      {duitkuForm.environment === 'production' ? 'Mode Production' : 'Mode Sandbox'}
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Duitku POP / Hosted Checkout: Pelanggan dapat membayar via Virtual Account (BCA, Mandiri, BRI, BNI), QRIS, dan E-Wallet dengan konfirmasi otomatis (instant webhook).
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isTogglingDuitku}
                    onClick={handleToggleDuitkuActive}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${duitkuForm.isEnabled
                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                        : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700'
                      } ${isTogglingDuitku ? 'opacity-60 cursor-wait' : ''}`}
                    title={duitkuForm.isEnabled ? 'Klik untuk menonaktifkan Duitku di checkout' : 'Klik untuk mengaktifkan Duitku di checkout'}
                  >
                    <Power className={`w-3.5 h-3.5 ${isTogglingDuitku ? 'animate-pulse' : ''}`} />
                    <span>{duitkuForm.isEnabled ? 'Aktif di Checkout' : 'Nonaktif di Checkout'}</span>
                  </button>
                </div>
              </div>

              {/* Environment Switcher */}
              <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-3">
                <label className="text-xs font-semibold text-zinc-300">Pilih Lingkungan (Environment)</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDuitkuForm({ ...duitkuForm, environment: 'sandbox' })}
                    className={`p-3.5 rounded-xl border text-left transition-all ${duitkuForm.environment === 'sandbox'
                        ? 'bg-amber-500/10 border-amber-500/50 text-white shadow-sm shadow-amber-500/10'
                        : 'bg-zinc-900/50 border-white/5 text-zinc-400 hover:text-white'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Mode Sandbox (Uji Coba)</span>
                      <Badge variant="amber" className="text-[10px]">Testing</Badge>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1.5 leading-relaxed">
                      Simulasi pembayaran tanpa uang asli. Gunakan kredensial dari <strong>sandbox.duitku.com</strong>.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDuitkuForm({ ...duitkuForm, environment: 'production' })}
                    className={`p-3.5 rounded-xl border text-left transition-all ${duitkuForm.environment === 'production'
                        ? 'bg-blue-500/10 border-blue-500/50 text-white shadow-sm shadow-blue-500/10'
                        : 'bg-zinc-900/50 border-white/5 text-zinc-400 hover:text-white'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Mode Production (Live)</span>
                      <Badge variant="blue" className="text-[10px]">Live</Badge>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1.5 leading-relaxed">
                      Memproses pembayaran riil rupiah setelah akun Duitku Anda disetujui di <strong>passport.duitku.com</strong>.
                    </p>
                  </button>
                </div>
              </div>

              {/* API Keys Configuration according to mode */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                    Kredensial API {duitkuForm.environment === 'production' ? 'Production' : 'Sandbox'}
                  </h4>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    Endpoint: {duitkuForm.environment === 'production' ? 'api-prod.duitku.com' : 'api-sandbox.duitku.com'}
                  </span>
                </div>

                {duitkuForm.environment === 'sandbox' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Sandbox Merchant Code"
                      placeholder="Contoh: DXXXX atau D12345"
                      type={showSandboxMerchant ? 'text' : 'password'}
                      value={duitkuForm.sandboxMerchantCode || duitkuForm.merchantCode || ''}
                      onChange={(e) =>
                        setDuitkuForm({
                          ...duitkuForm,
                          sandboxMerchantCode: e.target.value,
                          merchantCode: e.target.value,
                        })
                      }
                      helperText="Diperoleh dari dashboard Sandbox Duitku > Proyek."
                      rightAction={
                        <button
                          type="button"
                          onClick={() => setShowSandboxMerchant(!showSandboxMerchant)}
                          className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
                          title={showSandboxMerchant ? 'Sembunyikan Merchant Code' : 'Tampilkan Merchant Code'}
                        >
                          {showSandboxMerchant ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      }
                    />
                    <Input
                      label="Sandbox API Key"
                      placeholder="Contoh: 732B39FC61796845775D2C4FB05332AF"
                      type={showSandboxKey ? 'text' : 'password'}
                      value={duitkuForm.sandboxApiKey || duitkuForm.apiKey || ''}
                      onChange={(e) =>
                        setDuitkuForm({
                          ...duitkuForm,
                          sandboxApiKey: e.target.value,
                          apiKey: e.target.value,
                        })
                      }
                      helperText="API Key rahasia untuk tanda tangan HMAC-SHA256."
                      rightAction={
                        <button
                          type="button"
                          onClick={() => setShowSandboxKey(!showSandboxKey)}
                          className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
                          title={showSandboxKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                        >
                          {showSandboxKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      }
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Production Merchant Code"
                      placeholder="Contoh: DXXXX atau D98765"
                      type={showProdMerchant ? 'text' : 'password'}
                      value={duitkuForm.prodMerchantCode || duitkuForm.merchantCode || ''}
                      onChange={(e) =>
                        setDuitkuForm({
                          ...duitkuForm,
                          prodMerchantCode: e.target.value,
                          merchantCode: e.target.value,
                        })
                      }
                      helperText="Diperoleh dari dashboard Production Duitku > Proyek."
                      rightAction={
                        <button
                          type="button"
                          onClick={() => setShowProdMerchant(!showProdMerchant)}
                          className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
                          title={showProdMerchant ? 'Sembunyikan Merchant Code' : 'Tampilkan Merchant Code'}
                        >
                          {showProdMerchant ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      }
                    />
                    <Input
                      label="Production API Key"
                      placeholder="API Key resmi dari dashboard Duitku Production"
                      type={showProdKey ? 'text' : 'password'}
                      value={duitkuForm.prodApiKey || duitkuForm.apiKey || ''}
                      onChange={(e) =>
                        setDuitkuForm({
                          ...duitkuForm,
                          prodApiKey: e.target.value,
                          apiKey: e.target.value,
                        })
                      }
                      helperText="Kunci rahasia transaksi live."
                      rightAction={
                        <button
                          type="button"
                          onClick={() => setShowProdKey(!showProdKey)}
                          className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
                          title={showProdKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                        >
                          {showProdKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      }
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Masa Berlaku Invoice / VA (Menit)"
                    type="number"
                    value={String(duitkuForm.expiryPeriod || 1440)}
                    onChange={(e) =>
                      setDuitkuForm({ ...duitkuForm, expiryPeriod: parseInt(e.target.value) || 1440 })
                    }
                    helperText="Standar 1440 menit (24 jam)."
                  />
                </div>
              </div>

              {/* Duitku Dashboard Webhook Instructions */}
              <div className="p-4 rounded-xl bg-black/30 border border-white/5 space-y-2 text-xs">
                <p className="font-semibold text-zinc-300">
                  Salin URL ini ke Dashboard Merchant Duitku (Menu Proyek &gt; Integrasi):
                </p>
                <div className="grid grid-cols-1 gap-2 font-mono text-[11px]">
                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-white/5 flex items-center justify-between gap-2">
                    <div className="min-w-0 truncate">
                      <span className="text-zinc-500 font-sans font-semibold">Callback / Webhook URL: </span>
                      <span className="text-amber-300">https://www.fixprom.com/api/duitku-callback</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText('https://www.fixprom.com/api/duitku-callback');
                        showToast({ type: 'success', title: 'Disalin!', message: 'Callback URL telah disalin.' });
                      }}
                      className="text-zinc-400 hover:text-white p-1"
                      title="Salin Callback URL"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-2.5 rounded-lg bg-zinc-900 border border-white/5 flex items-center justify-between gap-2">
                    <div className="min-w-0 truncate">
                      <span className="text-zinc-500 font-sans font-semibold">Return URL (Redirect): </span>
                      <span className="text-amber-300">https://www.fixprom.com/#/pricing</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText('https://www.fixprom.com/#/pricing');
                        showToast({ type: 'success', title: 'Disalin!', message: 'Return URL telah disalin.' });
                      }}
                      className="text-zinc-400 hover:text-white p-1"
                      title="Salin Return URL"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  variant="primary"
                  size="md"
                  loading={isSavingDuitku}
                  icon={<CheckCircle2 className="w-4 h-4 text-black" />}
                  onClick={handleSaveDuitku}
                >
                  Simpan Konfigurasi Duitku
                </Button>
              </div>
            </BentoTile>

            {/* 3. Dynamic Payment Methods Manager (Transfer Manual) */}
            <BentoTile className="p-6 space-y-6 bg-[#111115] border-white/10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5">
                <div>
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-amber-400" />
                    <h3 className="text-base font-bold text-white">Metode Pembayaran Dinamis</h3>
                    <Badge variant="amber" className="text-[10px]">
                      {(settings.customPaymentMethods || DEFAULT_PAYMENT_ACCOUNTS).filter((m) => m.isActive !== false).length}{' '}
                      Aktif
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Kelola rekening bank, QRIS, dan e-wallet. Semua perubahan tersinkronisasi ke cloud dan langsung tampil di halaman /pricing.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleResetPayments}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    Reset Bawaan
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Plus className="w-3.5 h-3.5 text-black" />}
                    onClick={handleOpenAddPayment}
                  >
                    + Tambah Rekening
                  </Button>
                </div>
              </div>

              {/* Payment Methods Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(settings.customPaymentMethods || DEFAULT_PAYMENT_ACCOUNTS).map((method) => {
                  const isActive = method.isActive !== false;
                  return (
                    <div
                      key={method.id}
                      className={`p-4 rounded-xl border transition-all space-y-3 ${isActive
                          ? 'bg-[#16161d] border-white/10 hover:border-amber-500/40'
                          : 'bg-zinc-900/40 border-white/5 opacity-60'
                        }`}
                    >
                      {/* Top Header of Card */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-2xl p-1.5 rounded-lg bg-black/40 border border-white/5 shrink-0">
                            {method.icon || '🏦'}
                          </span>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-white truncate">{method.name}</h4>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] uppercase font-mono px-1.5 py-0.2 rounded bg-white/5 text-zinc-400 border border-white/5">
                                {method.category || 'bank'}
                              </span>
                              <span className="text-[10px] text-zinc-500 font-mono">id: {method.id}</span>
                            </div>
                          </div>
                        </div>

                        {/* Toggle Active Button */}
                        <button
                          type="button"
                          onClick={() => handleTogglePayment(method.id, isActive, method.name)}
                          title={isActive ? 'Klik untuk nonaktifkan' : 'Klik untuk aktifkan'}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border ${isActive
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                              : 'bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700 hover:text-zinc-200'
                            }`}
                        >
                          <Power className="w-3 h-3" />
                          <span>{isActive ? 'Aktif' : 'Nonaktif'}</span>
                        </button>
                      </div>

                      {/* Number & Holder Details */}
                      <div className="p-3 rounded-lg bg-black/40 border border-white/5 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">
                            Nomor Rekening / NMID / HP:
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(method.accountNumber);
                              showToast({
                                type: 'success',
                                title: 'Disalin!',
                                message: `${method.accountNumber} disalin ke clipboard.`,
                              });
                            }}
                            className="text-zinc-500 hover:text-amber-400 transition-colors p-0.5"
                            title="Salin Nomor"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                        <p className="font-mono text-base font-bold text-amber-300 tracking-wide select-all">
                          {method.accountNumber}
                        </p>
                        <p className="text-xs text-zinc-300">
                          <span className="text-zinc-500">a.n. </span>
                          <span className="font-medium text-white">{method.accountHolder}</span>
                        </p>
                      </div>

                      {/* Instructions Preview */}
                      {method.instructions && method.instructions.length > 0 && (
                        <div className="text-[11px] text-zinc-400 space-y-1 pt-1 border-t border-white/5">
                          <span className="text-[10px] text-zinc-500 font-semibold uppercase">Petunjuk:</span>
                          <ul className="list-decimal list-inside space-y-0.5 text-zinc-400 line-clamp-2">
                            {method.instructions.slice(0, 2).map((ins, idx) => (
                              <li key={idx} className="truncate">
                                {ins}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Card Action Footer */}
                      <div className="pt-2 flex items-center justify-end gap-2 border-t border-white/5">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Edit3 className="w-3 h-3" />}
                          onClick={() => handleOpenEditPayment(method)}
                          className="text-xs text-amber-400 hover:text-amber-300"
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Trash2 className="w-3 h-3 text-red-400" />}
                          onClick={() => handleDeletePayment(method.id, method.name)}
                          className="text-xs text-red-400 hover:text-red-300"
                        >
                          Hapus
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </BentoTile>

            {/* Modal: Tambah / Edit Metode Pembayaran Dinamis */}
            <Modal
              isOpen={paymentModalOpen}
              onClose={() => setPaymentModalOpen(false)}
              title={editingPaymentId ? 'Edit Metode Pembayaran' : 'Tambah Metode Pembayaran Baru'}
              subtitle="Data rekening akan langsung tersinkronisasi dan tampil di modal checkout halaman /pricing."
              maxWidth="lg"
            >
              <form onSubmit={handleSavePaymentForm} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Nama Metode */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-300">
                      Nama Metode <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={paymentForm.name}
                      onChange={(e) => setPaymentForm({ ...paymentForm, name: e.target.value })}
                      placeholder="Contoh: Bank Syariah Indonesia (BSI)"
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {/* ID / Kode Slug */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-300">
                      Kode / ID Slug <span className="text-zinc-500 font-normal">(opsional)</span>
                    </label>
                    <input
                      type="text"
                      value={paymentForm.id}
                      onChange={(e) => setPaymentForm({ ...paymentForm, id: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') })}
                      placeholder="Contoh: bsi atau qris_gopay"
                      disabled={!!editingPaymentId}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-amber-500 disabled:opacity-50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Kategori */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-300">Kategori</label>
                    <select
                      value={paymentForm.category}
                      onChange={(e) =>
                        setPaymentForm({
                          ...paymentForm,
                          category: e.target.value as 'bank' | 'qris' | 'ewallet' | 'other',
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-amber-500"
                    >
                      <option value="bank">Bank Transfer (BCA, Mandiri, BSI, dll)</option>
                      <option value="qris">QRIS (GoPay, OVO, Shopee, BCA QRIS)</option>
                      <option value="ewallet">E-Wallet (DANA, OVO, GoPay, LinkAja)</option>
                      <option value="other">Metode Lainnya / Manual</option>
                    </select>
                  </div>

                  {/* Pilihan Ikon */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-300">Ikon / Simbol</label>
                    <select
                      value={paymentForm.icon}
                      onChange={(e) => setPaymentForm({ ...paymentForm, icon: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-amber-500"
                    >
                      <option value="🏦">🏦 Bank Transfer</option>
                      <option value="📱">📱 QRIS / E-Money</option>
                      <option value="💳">💳 Kartu / E-Wallet</option>
                      <option value="🪙">🪙 Koin / Saldo</option>
                      <option value="⚡">⚡ Instan</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Nomor Rekening / NMID */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-300">
                      Nomor Rekening / NMID / No. HP <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={paymentForm.accountNumber}
                      onChange={(e) => setPaymentForm({ ...paymentForm, accountNumber: e.target.value })}
                      placeholder="Contoh: 7123-4567-8901 atau NMID: ID10..."
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {/* Nama Pemilik */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-zinc-300">
                      Nama Pemilik / Atas Nama <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={paymentForm.accountHolder}
                      onChange={(e) => setPaymentForm({ ...paymentForm, accountHolder: e.target.value })}
                      placeholder="Contoh: PT NAMA PERUSAHAAN / OFFICIAL"
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Petunjuk Transfer */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300">
                    Petunjuk Pembayaran <span className="text-zinc-500 font-normal">(1 baris = 1 langkah)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={paymentForm.instructionsText}
                    onChange={(e) => setPaymentForm({ ...paymentForm, instructionsText: e.target.value })}
                    placeholder="Buka aplikasi perbankan Anda.&#10;Pilih menu Transfer.&#10;Masukkan nomor rekening dan nominal tepat."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-white/10 text-white text-xs focus:outline-none focus:border-amber-500 leading-relaxed font-mono"
                  />
                </div>

                {/* Status Aktif Toggle */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="isActiveToggle"
                    checked={paymentForm.isActive}
                    onChange={(e) => setPaymentForm({ ...paymentForm, isActive: e.target.checked })}
                    className="rounded bg-zinc-900 border-white/20 text-amber-500 focus:ring-amber-500/20"
                  />
                  <label htmlFor="isActiveToggle" className="text-xs text-zinc-300 cursor-pointer">
                    Aktifkan metode pembayaran ini (langsung terlihat oleh pengguna saat checkout)
                  </label>
                </div>

                {/* Modal Footer Buttons */}
                <div className="pt-3 flex items-center justify-end gap-3 border-t border-white/5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPaymentModalOpen(false)}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    icon={<CheckCircle2 className="w-4 h-4 text-black" />}
                  >
                    {editingPaymentId ? 'Simpan Perubahan' : 'Tambahkan Metode'}
                  </Button>
                </div>
              </form>
            </Modal>
          </div>
        )}

        {/* ══ TAB: Support & Help Center ═══════════════════════════════════ */}
        {activeTab === 'support' && (
          <div className="space-y-6">
            {/* Sub-tab Navigation */}
            <div className="flex items-center justify-between pb-2 border-b border-white/5 flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSupportSubTab('channels')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    supportSubTab === 'channels'
                      ? 'bg-amber-500 text-black shadow-md'
                      : 'bg-[#15151e] text-zinc-400 hover:text-white'
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>Info Kontak & Saluran Bantuan</span>
                </button>
                <button
                  onClick={() => setSupportSubTab('faqs')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    supportSubTab === 'faqs'
                      ? 'bg-amber-500 text-black shadow-md'
                      : 'bg-[#15151e] text-zinc-400 hover:text-white'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Kelola FAQ (Pusat Bantuan)</span>
                  <span className="bg-black/40 text-[10px] px-1.5 py-0.2 rounded-full text-zinc-300">
                    {supportForm.faqs?.length || 0}
                  </span>
                </button>
                <button
                  onClick={() => setSupportSubTab('inbox')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    supportSubTab === 'inbox'
                      ? 'bg-amber-500 text-black shadow-md'
                      : 'bg-[#15151e] text-zinc-400 hover:text-white'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Inbox Pesan Masuk (Tiket Bantuan)</span>
                  {unreadTicketsCount > 0 ? (
                    <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full animate-pulse">
                      {unreadTicketsCount}
                    </span>
                  ) : (
                    <span className="bg-black/40 text-[10px] px-1.5 py-0.2 rounded-full text-zinc-400">
                      {contactMessages.length}
                    </span>
                  )}
                </button>
              </div>

              <a
                href="/help"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                <span>Lihat Tampilan Publik (/help)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Sub-tab 1: Channels */}
            {supportSubTab === 'channels' && (
              <div className="space-y-6">
                <BentoTile className="p-6 space-y-6 bg-[#111115] border-white/10">
                  <div className="flex items-center justify-between pb-3 border-b border-white/5">
                    <div>
                      <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                        <Headphones className="w-4 h-4 text-amber-400" />
                        Pengaturan Saluran Kontak & Dukungan Pengguna
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1">
                        Informasi ini ditampilkan di halaman Pusat Bantuan publik (/help) dan formulir kontak.
                      </p>
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      loading={isSavingSupport}
                      icon={<CheckCircle2 className="w-3.5 h-3.5 text-black" />}
                      onClick={handleSaveSupport}
                    >
                      Simpan Perubahan
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Alamat Email Dukungan Resmi *"
                      placeholder="support@fixprom.com"
                      value={supportForm.email || ''}
                      onChange={(e) => setSupportForm({ ...supportForm, email: e.target.value })}
                      helperText="Email utama untuk kontak dan penerimaan tiket."
                    />
                    <Input
                      label="Nomor WhatsApp Dukungan (Format: 628xxxx)"
                      placeholder="Contoh: 6281234567890"
                      value={supportForm.whatsapp || ''}
                      onChange={(e) => setSupportForm({ ...supportForm, whatsapp: e.target.value })}
                      helperText="Nomor WhatsApp bisnis (opsional, hanya muncul jika toggle di bawah aktif)."
                    />
                  </div>

                  {/* WhatsApp Support Toggle for Privacy Control */}
                  <div className="p-4 rounded-xl bg-[#161622] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-white block">
                        Tampilkan Saluran WhatsApp di Halaman Publik (/help)
                      </span>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Aktifkan hanya jika Anda ingin menampilkan nomor WhatsApp dan tombol chat ke publik. Jika dinonaktifkan (default), nomor pribadi Anda terlindungi dan bantuan difokuskan ke email resmi support@fixprom.com.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={Boolean(supportForm.showWhatsapp)}
                        onChange={(e) => setSupportForm({ ...supportForm, showWhatsapp: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Nomor Telepon Hotline (Opsional)"
                      placeholder="+62 852-1797-5733"
                      value={supportForm.phone || ''}
                      onChange={(e) => setSupportForm({ ...supportForm, phone: e.target.value })}
                    />
                    <Input
                      label="Jam Operasional Layanan"
                      placeholder="Senin – Minggu: 08:00 – 22:00 WIB"
                      value={supportForm.hours || ''}
                      onChange={(e) => setSupportForm({ ...supportForm, hours: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Alamat / Domisili Kantor"
                      placeholder="Jakarta, Indonesia"
                      value={supportForm.address || ''}
                      onChange={(e) => setSupportForm({ ...supportForm, address: e.target.value })}
                    />
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                        Catatan Helpdesk / Pernyataan Layanan
                      </label>
                      <textarea
                        rows={2}
                        value={supportForm.helpdeskNote || ''}
                        onChange={(e) => setSupportForm({ ...supportForm, helpdeskNote: e.target.value })}
                        placeholder="Contoh: Tim Fixprom membalas setiap pesan dalam kurun waktu kurang dari 24 jam."
                        className="w-full bg-[#181822] border border-white/10 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-amber-500 transition-colors"
                      />
                    </div>
                  </div>
                </BentoTile>
              </div>
            )}

            {/* Sub-tab 2: FAQs */}
            {supportSubTab === 'faqs' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-white/5">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-200">Daftar Pertanyaan Umum (FAQ)</h3>
                    <p className="text-xs text-zinc-400">
                      FAQ ini tampil interaktif di halaman /help dengan fitur pencarian dan accordion.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleResetFaqs}
                      className="text-xs text-zinc-400"
                    >
                      Reset Bawaan
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={<Plus className="w-3.5 h-3.5 text-black" />}
                      onClick={handleOpenAddFaq}
                    >
                      Tambah FAQ
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  {(supportForm.faqs || []).map((faq, idx) => (
                    <div
                      key={faq.id}
                      className="p-4 rounded-xl bg-[#111116] border border-white/5 hover:border-white/15 transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs text-amber-400 font-bold">#{idx + 1}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">
                            {faq.category}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              faq.isActive
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-red-500/10 text-red-400 border border-red-500/20'
                            }`}
                          >
                            {faq.isActive ? 'Tayang' : 'Disembunyikan'}
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold text-white">{faq.question}</h4>
                        <p className="text-xs text-zinc-400 line-clamp-2">{faq.answer}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleToggleFaq(faq.id, faq.isActive)}
                          className="px-2.5 py-1 text-xs rounded-lg border border-white/10 hover:bg-white/5 text-zinc-300 transition-colors"
                        >
                          {faq.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<Edit3 className="w-3.5 h-3.5" />}
                          onClick={() => handleOpenEditFaq(faq)}
                        >
                          Edit
                        </Button>
                        <button
                          onClick={() => handleDeleteFaq(faq.id, faq.question)}
                          className="p-1.5 rounded-lg border border-white/10 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition-colors"
                          title="Hapus FAQ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sub-tab 3: Inbox Pesan Masuk */}
            {supportSubTab === 'inbox' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/5">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-200">Inbox Pesan & Tiket Masuk</h3>
                    <p className="text-xs text-zinc-400">
                      Pesan yang dikirimkan oleh pengunjung melalui formulir kontak web.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<RefreshCw className="w-3.5 h-3.5" />}
                      onClick={() => fetchContactMessages(inboxStatusFilter)}
                    >
                      Segarkan
                    </Button>
                  </div>
                </div>

                {/* Filter Status Pills */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'all', label: 'Semua Pesan' },
                    { id: 'new', label: 'Baru' },
                    { id: 'in_progress', label: 'Sedang Diproses' },
                    { id: 'resolved', label: 'Selesai' },
                    { id: 'closed', label: 'Ditutup' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => {
                        setInboxStatusFilter(f.id);
                        void fetchContactMessages(f.id);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                        inboxStatusFilter === f.id
                          ? 'bg-amber-500 text-black font-semibold'
                          : 'bg-[#15151e] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Messages List */}
                <div className="space-y-3">
                  {contactMessages.length === 0 ? (
                    <div className="p-8 text-center bg-[#111116] rounded-2xl border border-white/5 space-y-2">
                      <Mail className="w-8 h-8 text-zinc-500 mx-auto" />
                      <h4 className="text-sm font-semibold text-zinc-300">Tidak ada pesan masuk</h4>
                      <p className="text-xs text-zinc-500">
                        {inboxStatusFilter !== 'all'
                          ? `Tidak ada pesan dengan filter "${inboxStatusFilter}".`
                          : 'Belum ada pesan yang dikirimkan lewat formulir kontak web.'}
                      </p>
                    </div>
                  ) : (
                    [...contactMessages]
                      .sort((a, b) => {
                        const aPrio = a.subject?.includes('[PRIORITAS STUDIO BUSINESS]') ? 1 : 0;
                        const bPrio = b.subject?.includes('[PRIORITAS STUDIO BUSINESS]') ? 1 : 0;
                        if (a.status === 'new' && b.status === 'new' && aPrio !== bPrio) {
                          return bPrio - aPrio;
                        }
                        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                      })
                      .map((msg) => {
                        const isPriority = Boolean(msg.subject?.includes('[PRIORITAS STUDIO BUSINESS]'));
                        return (
                      <div
                        key={msg.id}
                        className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                          isPriority && msg.status === 'new'
                            ? 'bg-emerald-950/25 border-emerald-500/50 shadow-md shadow-emerald-500/5'
                            : msg.status === 'new'
                            ? 'bg-[#141420] border-amber-500/40 shadow-sm'
                            : 'bg-[#101016] border-white/5'
                        }`}
                      >
                        <div className="space-y-1.5 flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            {isPriority && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                ⚡ Prioritas Studio Business
                              </span>
                            )}
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                                msg.status === 'new'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : msg.status === 'in_progress'
                                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                  : msg.status === 'resolved'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-zinc-800 text-zinc-400'
                              }`}
                            >
                              {msg.status === 'new'
                                ? 'Baru'
                                : msg.status === 'in_progress'
                                ? 'Diproses'
                                : msg.status === 'resolved'
                                ? 'Selesai'
                                : 'Ditutup'}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono">
                              {msg.category}
                            </span>
                            <span className="text-[11px] text-zinc-500">
                              {new Date(msg.created_at).toLocaleString('id-ID')}
                            </span>
                          </div>

                          <h4 className="text-sm font-bold text-white truncate">{msg.subject}</h4>
                          <p className="text-xs text-zinc-400 line-clamp-2">{msg.message}</p>

                          <div className="flex items-center gap-4 text-xs text-zinc-400 pt-1">
                            <span>Pengirim: <strong className="text-zinc-200">{msg.name}</strong></span>
                            <span>Email: <strong className="text-amber-300 font-mono">{msg.email}</strong></span>
                            {msg.phone && (
                              <span>WA: <strong className="text-emerald-300 font-mono">{msg.phone}</strong></span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleOpenMessageModal(msg)}
                          >
                            Lihat & Balas
                          </Button>
                          <button
                            onClick={() => handleDeleteMessage(msg.id, msg.name)}
                            className="p-1.5 rounded-lg border border-white/10 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition-colors"
                            title="Hapus Pesan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                        );
                      })
                  )}
                </div>
              </div>
            )}

            {/* Modal Tambah / Edit FAQ */}
            <Modal
              isOpen={faqModalOpen}
              onClose={() => setFaqModalOpen(false)}
              title={editingFaqId ? 'Edit Pertanyaan FAQ' : 'Tambah Pertanyaan FAQ Baru'}
              subtitle="Pertanyaan ini akan langsung muncul di halaman /help publik"
              maxWidth="lg"
            >
              <form onSubmit={handleSaveFaq} className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Kategori FAQ *
                  </label>
                  <select
                    value={faqForm.category}
                    onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })}
                    className="w-full bg-[#181824] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="Umum">Umum & Cara Kerja</option>
                    <option value="Prompt Studio">Prompt Studio & Storyboard</option>
                    <option value="Video AI">Generator Video AI & Audio</option>
                    <option value="Langganan & Kredit">Langganan, Pembayaran & Kredit</option>
                    <option value="Teknis">BYOK & Teknis</option>
                  </select>
                </div>

                <Input
                  label="Pertanyaan *"
                  placeholder="Contoh: Mengapa video AI saya tidak ada suara narasi?"
                  value={faqForm.question}
                  onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
                  required
                />

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Jawaban Lengkap *
                  </label>
                  <textarea
                    rows={5}
                    value={faqForm.answer}
                    onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
                    placeholder="Tuliskan penjelasan yang jelas, solutif, dan mudah dipahami pengguna..."
                    className="w-full bg-[#181824] border border-white/10 rounded-xl p-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500"
                    required
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="faqActive"
                    checked={faqForm.isActive}
                    onChange={(e) => setFaqForm({ ...faqForm, isActive: e.target.checked })}
                    className="rounded border-white/20 bg-black/40 text-amber-500 focus:ring-0"
                  />
                  <label htmlFor="faqActive" className="text-xs text-zinc-300 cursor-pointer">
                    Tampilkan di Halaman Pusat Bantuan (Status Aktif)
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setFaqModalOpen(false)}
                  >
                    Batal
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    icon={<CheckCircle2 className="w-3.5 h-3.5 text-black" />}
                  >
                    {editingFaqId ? 'Simpan Perubahan' : 'Tambahkan FAQ'}
                  </Button>
                </div>
              </form>
            </Modal>

            {/* Modal Detail Pesan & Balas Tiket */}
            {selectedMessage && (
              <Modal
                isOpen={messageModalOpen}
                onClose={() => setMessageModalOpen(false)}
                title={`Tiket Pesan: ${selectedMessage.subject}`}
                subtitle={`Pengirim: ${selectedMessage.name} (${selectedMessage.email})`}
                maxWidth="lg"
              >
                <div className="space-y-4 pt-2 text-xs">
                  <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Kategori:</span>
                      <span className="font-semibold text-amber-300 font-mono">{selectedMessage.category}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Waktu Masuk:</span>
                      <span className="text-zinc-300 font-mono">
                        {new Date(selectedMessage.created_at).toLocaleString('id-ID')}
                      </span>
                    </div>
                    {selectedMessage.phone && (
                      <div className="flex justify-between">
                        <span className="text-zinc-400">No. WhatsApp / HP:</span>
                        <span className="text-emerald-400 font-mono font-semibold">+{selectedMessage.phone}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-zinc-400 font-semibold mb-1">Isi Pesan:</label>
                    <div className="p-3.5 rounded-xl bg-[#14141c] border border-white/10 text-white leading-relaxed whitespace-pre-line text-xs">
                      {selectedMessage.message}
                    </div>
                  </div>

                  <div>
                    <label className="block text-zinc-400 font-semibold mb-1">Catatan Internal Admin:</label>
                    <textarea
                      rows={2}
                      value={adminNotesInput}
                      onChange={(e) => setAdminNotesInput(e.target.value)}
                      placeholder="Tuliskan catatan proses penanganan pesan ini..."
                      className="w-full bg-[#181822] border border-white/10 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <span className="font-semibold text-zinc-300 block">Tindakan Respon Cepat:</span>
                    <div className="flex items-center gap-2 flex-wrap">
                      {selectedMessage.phone && (
                        <a
                          href={`https://wa.me/${selectedMessage.phone.replace(/\D/g, '').replace(/^0/, '62')}?text=${encodeURIComponent(
                            `Halo Kak ${selectedMessage.name}, terima kasih telah menghubungi Fixprom Support mengenai: "${selectedMessage.subject}". `
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center gap-1.5 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Balas via WhatsApp</span>
                        </a>
                      )}
                      <a
                        href={`mailto:${selectedMessage.email}?subject=Re:%20${encodeURIComponent(selectedMessage.subject)}`}
                        className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-1.5 transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Balas via Email</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                    <div className="flex items-center gap-1.5">
                      <span className="text-zinc-400">Ubah Status:</span>
                      <select
                        value={selectedMessage.status}
                        onChange={(e) => handleUpdateMessageStatus(selectedMessage.id, e.target.value as any)}
                        disabled={isUpdatingMessage}
                        className="bg-zinc-800 border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                      >
                        <option value="new">Baru</option>
                        <option value="in_progress">Sedang Diproses</option>
                        <option value="resolved">Selesai</option>
                        <option value="closed">Ditutup</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setMessageModalOpen(false)}
                      >
                        Tutup
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        loading={isUpdatingMessage}
                        onClick={() => handleUpdateMessageStatus(selectedMessage.id, selectedMessage.status)}
                      >
                        Simpan Catatan
                      </Button>
                    </div>
                  </div>
                </div>
              </Modal>
            )}
          </div>
        )}

        {/* ══ TAB: System ═════════════════════════════════════════════════ */}
        {activeTab === 'system' && (
          <div className="space-y-6">
            {/* System Status */}
            <BentoTile className="p-6 space-y-4 bg-[#111115] border-white/10">
              <div className="flex items-center gap-2 pb-3 border-b border-white/5">
                <Radio className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-zinc-200">Status Sistem</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {[
                  { label: 'Model Aktif', value: settings.defaultModel, color: 'text-amber-400' },
                  { label: 'Status Langganan', value: subscription.tier === 'studio' ? 'Studio Business' : subscription.tier === 'pro' ? 'Creator Pro' : remainingHours > 0 ? `Trial (${remainingHours}j)` : 'Expired', color: subscription.tier === 'studio' || subscription.tier === 'pro' ? 'text-emerald-400' : 'text-amber-400' },
                  { label: 'Total Proyek', value: `${projects.length} proyek`, color: 'text-zinc-200' },
                  { label: 'BYOK Status', value: settings.byokEnabled ? 'Aktif' : 'Nonaktif', color: settings.byokEnabled ? 'text-emerald-400' : 'text-red-400' },
                  { label: 'Enkripsi Mode', value: settings.byokEncryptionMode, color: 'text-blue-400' },
                  { label: 'BYOK Credentials', value: `${credentials.length} provider`, color: 'text-zinc-200' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5">
                    <span className="text-zinc-400">{item.label}</span>
                    <span className={`font-semibold font-mono ${item.color}`}>{item.value}</span>
                  </div>
                ))}
              </div>
            </BentoTile>

            {/* Change PIN */}
            <BentoTile className="p-6 space-y-4 bg-[#111115] border-white/10">
              <div className="flex items-center gap-2 pb-3 border-b border-white/5">
                <Lock className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-zinc-200">Ubah PIN Admin</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input
                  label={authUser ? 'PIN Saat Ini (Opsional via Superadmin)' : 'PIN Saat Ini'}
                  type="password"
                  value={currentPinForChange}
                  onChange={(e) => setCurrentPinForChange(e.target.value)}
                  placeholder="••••••"
                />
                <Input
                  label="PIN / Password Baru (min. 6 karakter)"
                  type="password"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="••••••"
                />
                <Input
                  label="Konfirmasi PIN Baru"
                  type="password"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="••••••"
                />
              </div>
              <div className="flex justify-end">
                <Button variant="primary" size="md" icon={<ShieldCheck className="w-4 h-4 text-black" />} onClick={handleChangePin}>
                  Update PIN Admin
                </Button>
              </div>
            </BentoTile>

            {/* Danger Zone */}
            <BentoTile className="p-6 space-y-4 bg-[#111115] border-red-500/10">
              <div className="flex items-center gap-2 pb-3 border-b border-red-500/10">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <h3 className="text-sm font-semibold text-red-300">Danger Zone</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-red-950/20 border border-red-500/20 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-red-300">Reset Pengaturan Admin</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Kembalikan semua pengaturan ke nilai default pabrik. PIN tidak berubah.</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<RefreshCw className="w-3.5 h-3.5 text-red-400" />}
                    onClick={() => {
                      if (window.confirm('Reset semua pengaturan admin ke default? Tindakan ini tidak bisa dibatalkan.')) {
                        resetToDefaults();
                        setLocalSettings(DEFAULT_ADMIN_SETTINGS);
                        showToast({ type: 'info', title: 'Reset Berhasil', message: 'Pengaturan dikembalikan ke default.' });
                      }
                    }}
                    className="text-red-400 hover:text-red-300"
                  >
                    Reset ke Default
                  </Button>
                </div>
                <div className="p-4 rounded-xl bg-red-950/20 border border-red-500/20 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-red-300">Logout Paksa</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Akhiri sesi admin dan hapus session storage.</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<LogOut className="w-3.5 h-3.5 text-red-400" />}
                    onClick={handleLogout}
                    className="text-red-400 hover:text-red-300"
                  >
                    Logout Sekarang
                  </Button>
                </div>
              </div>
            </BentoTile>

            {/* Quick actions */}
            <BentoTile className="p-6 space-y-4 bg-[#111115] border-white/10">
              <div className="flex items-center gap-2 pb-3 border-b border-white/5">
                <Sliders className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-zinc-200">Navigasi Cepat</h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Ke Dashboard', href: '#/' },
                  { label: 'Settings', href: '#/settings' },
                  { label: 'BYOK', href: '#/byok' },
                  { label: 'Pricing', href: '#/pricing' },
                ].map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-black/30 border border-white/5 text-xs text-zinc-400 hover:text-zinc-200 hover:border-white/15 transition-all"
                  >
                    {link.label}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </BentoTile>
          </div>
        )}

        {/* Modal: Aktivasi Paket untuk Pengguna Terpilih */}
        <Modal
          isOpen={!!selectedUserForPro}
          onClose={() => setSelectedUserForPro(null)}
          title="Aktivasi Paket Langganan"
          subtitle={`Target Akun: ${selectedUserForPro?.email || ''}`}
          maxWidth="md"
        >
          <div className="space-y-5 text-xs text-zinc-300">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-300">Pilih Tier Paket</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setProActivationTier('pro')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    proActivationTier === 'pro'
                      ? 'bg-amber-500/15 border-amber-500/50 text-white ring-1 ring-amber-500/30'
                      : 'bg-black/40 border-white/5 text-zinc-400 hover:border-white/20'
                  }`}
                >
                  <p className="font-semibold text-xs text-zinc-100">Creator Pro</p>
                  <p className="text-[11px] text-amber-400 font-mono mt-0.5">350 Kredit / bln</p>
                </button>
                <button
                  type="button"
                  onClick={() => setProActivationTier('studio')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    proActivationTier === 'studio'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-white ring-1 ring-emerald-500/30'
                      : 'bg-black/40 border-white/5 text-zinc-400 hover:border-white/20'
                  }`}
                >
                  <p className="font-semibold text-xs text-zinc-100">Studio Business</p>
                  <p className="text-[11px] text-emerald-400 font-mono mt-0.5">1.000 Kredit / bln</p>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-300">Pilih Durasi Paket</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setProActivationDuration('1m')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    proActivationDuration === '1m'
                      ? 'bg-amber-500/15 border-amber-500/50 text-white ring-1 ring-amber-500/30'
                      : 'bg-black/40 border-white/5 text-zinc-400 hover:border-white/20'
                  }`}
                >
                  <p className="font-semibold text-xs text-zinc-100">1 Bulan (30 Hari)</p>
                  <p className="text-[11px] text-amber-400 font-mono mt-0.5">
                    +{proActivationTier === 'studio' ? '1.000' : '350'} Kredit AI
                  </p>
                  <p className="text-[10px] text-zinc-500 mt-1">Paket Bulanan</p>
                </button>

                <button
                  type="button"
                  onClick={() => setProActivationDuration('1y')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    proActivationDuration === '1y'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-white ring-1 ring-emerald-500/30'
                      : 'bg-black/40 border-white/5 text-zinc-400 hover:border-white/20'
                  }`}
                >
                  <p className="font-semibold text-xs text-zinc-100">1 Tahun (365 Hari)</p>
                  <p className="text-[11px] text-emerald-400 font-mono mt-0.5">
                    +{proActivationTier === 'studio' ? '12.000' : '4.200'} Kredit AI
                  </p>
                  <p className="text-[10px] text-zinc-500 mt-1">Paket Tahunan</p>
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedUserForPro(null)}
                disabled={isActivatingPro}
              >
                Batal
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  if (selectedUserForPro?.email) {
                    void handleQuickActivatePro(
                      selectedUserForPro.email,
                      proActivationDuration,
                      proActivationTier
                    );
                  }
                }}
                loading={isActivatingPro}
                className="text-black font-semibold"
              >
                Konfirmasi & Aktifkan {proActivationTier === 'studio' ? 'Studio Business' : 'Creator Pro'}
              </Button>
            </div>
          </div>
        </Modal>

        {/* Modal: Aktivasi Manual Bebas Input Email */}
        <Modal
          isOpen={manualModalOpen}
          onClose={() => setManualModalOpen(false)}
          title="Aktivasi Paket Manual (Input Email)"
          subtitle="Masukkan email pengguna terdaftar untuk mengaktifkan Creator Pro atau Studio Business."
          maxWidth="md"
        >
          <div className="space-y-4 text-xs text-zinc-300">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-200">Email Pengguna Fixprom</label>
              <input
                type="email"
                placeholder="nama@gmail.com"
                value={manualEmailInput}
                onChange={(e) => setManualEmailInput(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500/50 font-mono text-xs"
              />
              <p className="text-[11px] text-zinc-500">
                Pastikan user sudah pernah mendaftar/sign-up di Fixprom.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-200">Pilih Tier Paket</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setProActivationTier('pro')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    proActivationTier === 'pro'
                      ? 'bg-amber-500/15 border-amber-500/50 text-white ring-1 ring-amber-500/30'
                      : 'bg-black/40 border-white/5 text-zinc-400 hover:border-white/20'
                  }`}
                >
                  <p className="font-semibold text-xs text-zinc-100">Creator Pro</p>
                  <p className="text-[11px] text-amber-400 font-mono mt-0.5">350 Kredit / bln</p>
                </button>
                <button
                  type="button"
                  onClick={() => setProActivationTier('studio')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    proActivationTier === 'studio'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-white ring-1 ring-emerald-500/30'
                      : 'bg-black/40 border-white/5 text-zinc-400 hover:border-white/20'
                  }`}
                >
                  <p className="font-semibold text-xs text-zinc-100">Studio Business</p>
                  <p className="text-[11px] text-emerald-400 font-mono mt-0.5">1.000 Kredit / bln</p>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-200">Durasi Paket</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setProActivationDuration('1m')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    proActivationDuration === '1m'
                      ? 'bg-amber-500/15 border-amber-500/50 text-white ring-1 ring-amber-500/30'
                      : 'bg-black/40 border-white/5 text-zinc-400 hover:border-white/20'
                  }`}
                >
                  <p className="font-semibold text-xs text-zinc-100">1 Bulan (30 Hari)</p>
                  <p className="text-[11px] text-amber-400 font-mono mt-0.5">
                    +{proActivationTier === 'studio' ? '1.000' : '350'} Kredit
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setProActivationDuration('1y')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    proActivationDuration === '1y'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-white ring-1 ring-emerald-500/30'
                      : 'bg-black/40 border-white/5 text-zinc-400 hover:border-white/20'
                  }`}
                >
                  <p className="font-semibold text-xs text-zinc-100">1 Tahun (365 Hari)</p>
                  <p className="text-[11px] text-emerald-400 font-mono mt-0.5">
                    +{proActivationTier === 'studio' ? '12.000' : '4.200'} Kredit
                  </p>
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setManualModalOpen(false)}
                disabled={isActivatingPro}
              >
                Batal
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  if (!manualEmailInput.trim()) {
                    showToast({ type: 'warning', title: 'Input Email Kosong', message: 'Ketik alamat email user terlebih dahulu.' });
                    return;
                  }
                  void handleQuickActivatePro(manualEmailInput.trim(), proActivationDuration, proActivationTier);
                }}
                loading={isActivatingPro}
                disabled={!manualEmailInput.trim()}
                className="text-black font-semibold"
              >
                Aktifkan Sekarang
              </Button>
            </div>
          </div>
        </Modal>

        {/* Modal: Pilih Target Hapus Kategori (Web Fixprom, MCP Connection, atau Keduanya) */}
        <Modal
          isOpen={Boolean(deleteCategoryTarget)}
          onClose={() => !isDeletingCategory && setDeleteCategoryTarget(null)}
          title="Pilih Target Hapus Kategori"
          subtitle={deleteCategoryTarget ? `Kategori: ${deleteCategoryTarget.name} (${deleteCategoryTarget.id})` : ''}
          maxWidth="md"
        >
          {deleteCategoryTarget && (() => {
            const currentRule = settings.categoryDeleteRules?.[deleteCategoryTarget.id] || { web: false, mcp: false };
            const executeDelete = async (target: CategoryDeleteTargetOption) => {
              setIsDeletingCategory(true);
              const res = await useAdminStore.getState().softDeleteCategory(deleteCategoryTarget.id, target);
              setIsDeletingCategory(false);
              if (!res.ok) {
                showToast({
                  type: 'error',
                  title: 'Gagal Menghapus Kategori',
                  message: res.error || 'Terjadi kesalahan saat menyimpan ke cloud.',
                });
                return;
              }
              const targetText =
                target === 'web'
                  ? 'Web Fixprom saja (MCP Connection tetap aktif)'
                  : target === 'mcp'
                    ? 'MCP Connection saja (Web Fixprom tetap aktif)'
                    : 'Web Fixprom & MCP Connection';
              showToast({
                type: 'success',
                title: 'Kategori Dihapus',
                message: `"${deleteCategoryTarget.name}" dihapus dari ${targetText}.`,
              });
              setDeleteCategoryTarget(null);
            };

            return (
              <div className="space-y-3 text-xs text-zinc-300">
                <p className="text-zinc-400 leading-relaxed">
                  Tentukan di mana kategori <strong className="text-white">{deleteCategoryTarget.name}</strong> akan dihapus beserta pengurangan jumlah total kategori. Anda tetap bisa memulihkannya dari bagian <em>Kategori Dihapus</em>.
                </p>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={isDeletingCategory || currentRule.web}
                    onClick={() => void executeDelete('web')}
                    className="w-full p-3.5 rounded-xl border border-white/10 bg-[#14141a] hover:border-orange-500/50 hover:bg-orange-500/10 disabled:opacity-45 disabled:cursor-not-allowed text-left transition-all flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-white">Hapus di Web Fixprom saja</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Hilang dari Idea Studio, Landing Page, & hitungan Web ({CONTENT_CATEGORIES.length - getWebDeletedCategoryIds(settings.categoryDeleteRules, settings.deletedCategoryIds).length - (currentRule.web ? 0 : 1)} kategori). MCP API tetap aktif.
                      </p>
                    </div>
                    {currentRule.web && (
                      <Badge variant="amber">Sudah Dihapus</Badge>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isDeletingCategory || currentRule.mcp}
                    onClick={() => void executeDelete('mcp')}
                    className="w-full p-3.5 rounded-xl border border-white/10 bg-[#14141a] hover:border-amber-500/50 hover:bg-amber-500/10 disabled:opacity-45 disabled:cursor-not-allowed text-left transition-all flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-white">Hapus di MCP Connection saja</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Hilang dari endpoint MCP / API & total MCP ({CONTENT_CATEGORIES.length - getMcpDeletedCategoryIds(settings.categoryDeleteRules, settings.deletedCategoryIds).length - (currentRule.mcp ? 0 : 1)} kategori). Web Fixprom tetap aktif.
                      </p>
                    </div>
                    {currentRule.mcp && (
                      <Badge variant="amber">Sudah Dihapus</Badge>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isDeletingCategory}
                    onClick={() => void executeDelete('both')}
                    className="w-full p-3.5 rounded-xl border border-rose-500/35 bg-rose-950/20 hover:border-rose-500/60 hover:bg-rose-500/15 disabled:opacity-45 text-left transition-all"
                  >
                    <p className="font-semibold text-rose-300">Hapus di Keduanya (Web & MCP)</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Hilang dari seluruh halaman Web Fixprom maupun MCP Connection.
                    </p>
                  </button>
                </div>

                <div className="flex justify-end pt-2 border-t border-white/5">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteCategoryTarget(null)}
                    disabled={isDeletingCategory}
                  >
                    Batal
                  </Button>
                </div>
              </div>
            );
          })()}
        </Modal>
        </main>
      </div>
    </div>
    </SurfaceProvider>
  );
};
