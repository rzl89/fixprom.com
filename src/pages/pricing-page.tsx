import { publicCategories, mappedActiveTools, usePublicCatalog } from '@/hooks/usePublicCatalog';
import { getActivePublicAiImageTools } from '@/lib/ai-image-tools-public';
import { FREE_TRIAL_DEFAULT_CREDITS, calculateActionCredits } from '@/stores/subscription-store';
import { pricingSelection } from '@/lib/creator-flow';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Check,
  Zap,
  Clock,
  Copy,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Shield,
  ShieldCheck,
  CreditCard,
  MessageCircle,
  RefreshCw,
  Download,
  QrCode,
  Mail,
  ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FixpromLogo } from '@/components/ui/fixprom-logo';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { useLanguageStore } from '@/stores/language-store';
import { useAdminStore } from '@/stores/admin-store';
import { useAuthStore } from '@/stores/auth-store';
import { useAiImageToolsVisibility } from '@/hooks/useAiImageToolsVisibility';
import { useConnectAvailability } from '@/hooks/useConnectAvailability';
import { supabase } from '@/lib/supabase';
import {
  useSubscriptionStore,
  PRICING_PLANS,
  TOPUP_PACKAGES,
  getPaymentAccounts,
  isPaidTier,
  defaultCreditsForTier,
} from '@/stores/subscription-store';
import type { BillingCycle, PlanTier, PaymentMethodType, SubscriptionOrder, TopUpPackage } from '@/types';

export const PricingPage: React.FC = () => {
  const navigate = useNavigate();
  const connectEnabled = useConnectAvailability();
  const location = useLocation();
  const { showToast } = useToast();
  const { t } = useLanguageStore();
  const { fetchPaymentMethods, fetchDuitkuConfig, fetchPricingConfig } = useAdminStore();
  const { activeToolIds, hiddenToolIds, retry: refreshTools } = useAiImageToolsVisibility();
  const {catalog, retry, error} = usePublicCatalog(refreshTools);
  const categories = publicCategories('id',catalog);
  const activeCategoryCount = categories.length;
  const tools = mappedActiveTools(getActivePublicAiImageTools('id',hiddenToolIds),activeToolIds,categories);
  const displayAiToolCount = tools.length;
  const bundleCost = calculateActionCredits('generate_storyboard_bundle').totalCost;
  const proCredits = defaultCreditsForTier('pro');
  const studioCredits = defaultCreditsForTier('studio');
  const { user, profile } = useAuthStore();
  const {
    subscription,
    activeOrder,
    createOrder,
    generateWhatsAppLink,
    cancelActiveOrder,
    getRemainingTrialHours,
    syncSubscriptionWithProfile,
  } = useSubscriptionStore();

  const {
    proPriceMonthly = 69000,
    proPriceYearly = 599000,
    studioPriceMonthly = 149000,
    studioPriceYearly = 1290000,
    trialDurationHours = 24,
  } = catalog?.pricing || {};
  const customPaymentMethods = useAdminStore((s) => s.settings.customPaymentMethods);

  const monthlyEquivalent = Math.round(proPriceYearly / 12);
  const yearlySavings = proPriceMonthly * 12 - proPriceYearly;
  const discountPct = Math.max(0, ...[[proPriceMonthly,proPriceYearly],[studioPriceMonthly,studioPriceYearly]].map(([month,year]) => month > 0 ? Math.round(100 * (1 - year / (12 * month))) : 0));
  const studioMonthlyEquivalent = Math.round(studioPriceYearly / 12);
  const studioYearlySavings = studioPriceMonthly * 12 - studioPriceYearly;

  const supportConfig = useAdminStore((s) => s.settings.supportConfig);
  const settingsWA = useAdminStore((s) => s.settings.adminWhatsApp);
  const adminWAFromSub = useSubscriptionStore((s) => s.adminWhatsApp);
  const isWhatsAppEnabled = Boolean(supportConfig?.showWhatsapp && supportConfig?.whatsapp?.trim());
  const rawAdminWA = isWhatsAppEnabled ? supportConfig?.whatsapp || settingsWA || adminWAFromSub || '' : '';
  const cleanAdminWA = rawAdminWA.replace(/\D/g, '').replace(/^0/, '62');

  const duitkuConfig = useAdminStore((s) => s.settings.duitkuConfig);
  const DUITKU_PENDING_VERIFICATION = false;
  const isDuitkuEnabled = !DUITKU_PENDING_VERIFICATION && Boolean(duitkuConfig?.isEnabled);

  const { plan, cycle } = pricingSelection(location.search);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(cycle);
  useEffect(() => {
    setBillingCycle(cycle);
  }, [cycle]);
  useEffect(() => {
    if (plan) document.getElementById('plan-' + plan)?.focus();
  }, [plan, Boolean(catalog?.pricing)]);
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethodType>('qris');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<SubscriptionOrder | null>(activeOrder);
  const [selectedTopUp, setSelectedTopUp] = useState<TopUpPackage | null>(null);

  const [checkoutMode, setCheckoutMode] = useState<'duitku' | 'manual'>(isDuitkuEnabled ? 'duitku' : 'manual');
  const [customEmail, setCustomEmail] = useState<string | null>(null);
  const [customName, setCustomName] = useState<string | null>(null);
  const customerEmail = customEmail !== null ? customEmail : user?.email || '';
  const customerName = customName !== null ? customName : profile?.display_name || '';
  const [customerPhone, setCustomerPhone] = useState('');
  const [isProcessingDuitku, setIsProcessingDuitku] = useState(false);
  const [duitkuError, setDuitkuError] = useState<string | null>(null);

  const [returnStatus, setReturnStatus] = useState<{
    type: 'success' | 'pending' | 'failed' | null;
    orderId: string | null;
    message: string;
  }>({ type: null, orderId: null, message: '' });
  const [isCheckingReturnStatus, setIsCheckingReturnStatus] = useState(false);

  useEffect(() => {
    void fetchPaymentMethods();
    void fetchDuitkuConfig();
    void fetchPricingConfig();
  }, [fetchPaymentMethods, fetchDuitkuConfig, fetchPricingConfig]);

  const checkDuitkuStatus = useCallback(
    async (orderId: string) => {
      setIsCheckingReturnStatus(true);
      try {
        const { data, error } = await supabase.rpc('check_duitku_order_status', {
          p_invoice_number: orderId,
        });

        if (!error && data && data.found) {
          if (data.status === 'paid' || data.status === 'verified') {
            setReturnStatus({
              type: 'success',
              orderId,
              message:
                'Pembayaran terverifikasi. Kamu akan kembali ke Studio dalam 2 detik.',
            });
            await syncSubscriptionWithProfile(user?.id);
            showToast({
              type: 'success',
              title: 'Pembayaran diterima',
              message: 'Pembayaran berhasil diverifikasi. Mengalihkan ke studio...',
              duration: 3000,
            });
            setTimeout(() => {
              navigate('/studio', { replace: true });
            }, 2000);
          } else {
            setReturnStatus({
              type: 'pending',
              orderId,
              message: 'Transaksi tercatat dan sedang menunggu pelunasan dari Duitku.',
            });
          }
        } else {
          setReturnStatus({
            type: 'pending',
            orderId,
            message: 'Memeriksa pembayaran Duitku...',
          });
        }
      } catch {
        setReturnStatus({type: 'pending', orderId, message: 'Status pembayaran belum tersedia. Coba periksa lagi.'});
      } finally {
        setIsCheckingReturnStatus(false);
      }
    },
    [syncSubscriptionWithProfile, user?.id, navigate, showToast]
  );

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const statusParam = params.get('status');
    const orderIdParam = params.get('orderId') || params.get('merchantOrderId');
    if (statusParam === 'duitku_return' && orderIdParam) {
      const timer = setTimeout(() => { void checkDuitkuStatus(orderIdParam); }, 0);
      return () => clearTimeout(timer);
    }
  }, [location.search, checkDuitkuStatus]);

  useEffect(() => {
    if (returnStatus.type !== 'pending' || !returnStatus.orderId) return;

    const targetOrderId = returnStatus.orderId;
    let attempts = 0;
    const maxAttempts = 24;

    const interval = setInterval(() => {
      attempts += 1;
      if (attempts > maxAttempts) {
        clearInterval(interval);
        return;
      }
      void checkDuitkuStatus(targetOrderId);
    }, 5000);

    return () => clearInterval(interval);
  }, [returnStatus.type, returnStatus.orderId, checkDuitkuStatus]);

  const remainingHours = getRemainingTrialHours();
  const isTrialActive = subscription.status === 'trial' && remainingHours > 0;
  const isPaidActive = subscription.status === 'active' && isPaidTier(subscription.tier);

  const paymentAccounts = useMemo(() => {
    return customPaymentMethods && customPaymentMethods.length > 0
      ? customPaymentMethods
      : getPaymentAccounts();
  }, [customPaymentMethods]);

  const activeAccounts = useMemo(() => {
    return paymentAccounts.filter((a) => a.isActive !== false);
  }, [paymentAccounts]);

  const effectivePayment = (activeAccounts.find((a) => a.id === selectedPayment)?.id ||
    activeAccounts[0]?.id ||
    'qris') as PaymentMethodType;

  const selectedAccountInfo =
    activeAccounts.find((a) => a.id === effectivePayment) || activeAccounts[0] || paymentAccounts[0];

  const changeCycle = (next: BillingCycle) => {
    setBillingCycle(next);
    const query = new URLSearchParams(location.search);
    query.set('billing', next);
    navigate({search: query.toString()}, {replace:true});
  };

  const handleSelectPlan = (tier: PlanTier) => {
    setSelectedTopUp(null);
    const order = createOrder(tier, billingCycle, effectivePayment);
    setCurrentOrder(order);
    setDuitkuError(null);
    if (isDuitkuEnabled) {
      setCheckoutMode('duitku');
    }
    setIsCheckoutOpen(true);
  };

  const handleSelectTopUp = (pkg: TopUpPackage) => {
    setSelectedTopUp(pkg);
    const uniqueCode = Math.floor(Math.random() * 899) + 100;
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomId = Math.random().toString(36).substring(2, 6).toUpperCase();
    setCurrentOrder({
      invoiceNumber: `TF-TOPUP-${dateStr}-${randomId}`,
      planTier: subscription.tier === 'studio' ? 'studio' : 'pro',
      billingCycle: 'monthly',
      amount: pkg.price,
      uniqueCode,
      totalAmount: pkg.price + uniqueCode,
      paymentMethod: effectivePayment,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    setDuitkuError(null);
    if (isDuitkuEnabled) {
      setCheckoutMode('duitku');
    }
    setIsCheckoutOpen(true);
  };

  const handleCopyAccount = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast({
      type: 'success',
      title: t('Disalin ke Clipboard!', 'Copied to Clipboard!'),
      message: t(`${label} berhasil disalin.`, `${label} successfully copied.`),
    });
  };

  const handlePayWithDuitku = async () => {
    setDuitkuError(null);
    if (!customerEmail || !customerEmail.includes('@')) {
      const msg = 'Masukkan alamat email yang valid untuk konfirmasi invoice dan aktivasi akun.';
      setDuitkuError(msg);
      showToast({
        type: 'error',
        title: 'Email Diperlukan',
        message: msg,
      });
      return;
    }

    const activeTier = currentOrder?.planTier === 'studio' ? 'studio' : 'pro';
    const price = selectedTopUp
      ? selectedTopUp.price
      : activeTier === 'studio'
        ? billingCycle === 'yearly'
          ? studioPriceYearly
          : studioPriceMonthly
        : billingCycle === 'yearly'
          ? proPriceYearly
          : proPriceMonthly;
    setIsProcessingDuitku(true);

    try {
      const res = await fetch('/api/duitku-create-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planTier: activeTier,
          billingCycle,
          topUpPackageId: selectedTopUp?.id || '',
          amount: price,
          userEmail: customerEmail.trim().toLowerCase(),
          userName: customerName.trim() || 'Pelanggan Fixprom',
          userId: user?.id || null,
          phoneNumber: customerPhone.trim() || '081234567890',
        }),
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch {
        throw new Error('Gagal mengurai respon dari server Duitku.');
      }

      if (!res.ok || !data.success || !data.paymentUrl) {
        const errMsg =
          data.message || 'Terjadi kendala saat menghubungkan ke Duitku. Silakan coba metode manual.';
        setDuitkuError(errMsg);
        showToast({
          type: 'error',
          title: 'Gagal Membuat Tagihan Duitku',
          message: errMsg,
        });
        setIsProcessingDuitku(false);
        return;
      }

      showToast({
        type: 'success',
        title: 'Mengarahkan ke Duitku...',
        message: 'Membuka halaman pembayaran aman Duitku.',
      });

      window.location.href = data.paymentUrl;
    } catch (err: any) {
      const errMsg =
        err.message || 'Gagal memanggil endpoint Duitku. Silakan coba lagi atau gunakan opsi manual.';
      setDuitkuError(errMsg);
      showToast({
        type: 'error',
        title: 'Koneksi Terputus',
        message: errMsg,
      });
      setIsProcessingDuitku(false);
    }
  };

  if (!catalog?.pricing && !returnStatus.type && !location.search.includes('duitku_return')) return (
    <div className="p-8 text-center">{error || catalog ? <button onClick={retry}>{t('Muat ulang harga','Retry pricing')}</button> : t('Memuat harga…','Loading pricing…')}</div>
  );

  return (
    <div className="min-h-screen theme-editorial bg-paper text-ink">
      {/* Editorial Top Bar */}
      <header className="sticky top-0 z-50 bg-paper/92 backdrop-blur-md border-b border-paper-line px-4 sm:px-6 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <NavLink to="/" className="flex items-center gap-2.5 group">
            <FixpromLogo className="w-8 h-8 sm:w-9 sm:h-9 transition-transform duration-150 ease-out group-hover:scale-[1.03]" />
            <div>
              <span className="font-display text-base font-bold tracking-tight text-ink block leading-none">
                Fixprom
              </span>
              <span className="text-xs text-ink-secondary leading-tight block mt-0.5">
                {t('Paket & Langganan Studio', 'Studio Plans & Billing')}
              </span>
            </div>
          </NavLink>

          <div className="flex items-center gap-2.5">
            <NavLink
              to="/help"
              className="hidden sm:inline-flex text-xs font-medium text-ink-secondary hover:text-ink px-2.5 py-2 transition-colors"
            >
              {t('Pusat Bantuan', 'Support')}
            </NavLink>
            <Button
              variant="ink"
              size="sm"
              onClick={() => navigate(user ? '/studio' : '/login')}
              icon={user ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            >
              {user ? t('Kembali ke Studio', 'Back to Studio') : t('Masuk ke Studio', 'Sign In')}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        {/* Duitku Return Status Banner */}
        {returnStatus.type && (
          <div
            className={`max-w-3xl mx-auto p-4 rounded-xl border ${
              returnStatus.type === 'success'
                ? 'bg-[#EBF5F0] border-[#C6E4D4] text-[#1F6F4A]'
                : 'bg-[#FDF5ED] border-[#EBCBA8] text-[#96490D]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {returnStatus.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                ) : (
                  <Clock className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                <div>
                  <h4 className="text-sm font-bold text-ink">
                    {returnStatus.type === 'success'
                      ? t('Pembayaran Berhasil Diverifikasi', 'Payment Verified')
                      : t('Menunggu Konfirmasi Duitku', 'Awaiting Duitku Confirmation')}
                  </h4>
                  <p className="text-xs text-ink-secondary mt-0.5">{returnStatus.message}</p>
                  {returnStatus.orderId && (
                    <p className="text-xs font-mono text-ink-secondary mt-1 tabular-nums">
                      Invoice: <span className="font-semibold text-ink">{returnStatus.orderId}</span>
                    </p>
                  )}
                </div>
              </div>

              {returnStatus.type === 'pending' && returnStatus.orderId && (
                <Button
                  size="sm"
                  variant="editorial-secondary"
                  loading={isCheckingReturnStatus}
                  onClick={() => returnStatus.orderId && checkDuitkuStatus(returnStatus.orderId)}
                  className="shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {t('Cek Lagi', 'Refresh')}
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Editorial Page Header (Zero Eyebrow Kicker Pill) */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-paper-line pb-8">
          <div className="space-y-3 max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {t('Pilih paket sesuai kebutuhanmu', 'Plans Built for Your Production Cadence')}
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              {t(
                'Mulai dengan uji coba untuk akun yang memenuhi syarat, lanjutkan dengan Creator Pro untuk produksi konten harian, atau Studio Business untuk katalog brand & agensi. Pembayaran via QRIS, Virtual Account, & E-Wallet.',
                'Start with a free trial if eligible, upgrade to Creator Pro for daily content, or choose Studio Business for brand catalogs & agencies.'
              )}
            </p>

            {/* Current Account Status Strip */}
            {user && (
              <div className="pt-1">
                {isPaidActive ? (
                  <div className="inline-flex items-center gap-2 bg-[#EBF5F0] border border-[#C6E4D4] text-[#1F6F4A] px-3.5 py-1.5 rounded-lg text-xs font-medium tabular-nums">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {t('Paket Aktif:', 'Active Plan:')}{' '}
                      <strong>{subscription.tier === 'studio' ? 'STUDIO BUSINESS' : 'CREATOR PRO'}</strong> ·{' '}
                      {t('Saldo:', 'Balance:')}{' '}
                      <strong>
                        {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)}{' '}
                        {t('Kredit AI', 'AI Credits')}
                      </strong>
                    </span>
                  </div>
                ) : isTrialActive ? (
                  <div className="inline-flex items-center gap-2 bg-[#FDF5ED] border border-[#EBCBA8] text-[#96490D] px-3.5 py-1.5 rounded-lg text-xs font-medium tabular-nums">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>
                      {t('Free Trial: Sisa', 'Free Trial Remaining:')}{' '}
                      <strong>
                        ~{remainingHours} {t('Jam', 'Hours')}
                      </strong>{' '}
                      · {t('Saldo:', 'Balance:')}{' '}
                      <strong>
                        {subscription.creditsBalance ?? 20} {t('Kredit AI', 'AI Credits')}
                      </strong>
                    </span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 text-[#B91C1C] px-3.5 py-1.5 rounded-lg text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {t(
                        'Masa Trial telah berakhir. Upgrade untuk melanjutkan produksi di Studio.',
                        'Your Free Trial has ended. Upgrade to continue producing in Studio.'
                      )}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Billing Cycle Segmented Control */}
          <div className="inline-flex p-1 rounded-lg bg-paper-subtle border border-paper-line self-start">
            <button
              type="button"
              onClick={() => changeCycle('monthly')}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors duration-150 cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-white text-ink'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {t('Bayar Bulanan', 'Monthly')}
            </button>
            <button
              type="button"
              onClick={() => changeCycle('yearly')}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors duration-150 flex items-center gap-1.5 cursor-pointer tabular-nums ${
                billingCycle === 'yearly'
                  ? 'bg-white text-ink'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <span>{t('Bayar Tahunan', 'Yearly')}</span>
              <span hidden={!discountPct} className="bg-[#1F6F4A] text-white text-xs font-semibold px-1.5 py-0.5 rounded">
                {t(`Hemat hingga ${discountPct}%`, `Save up to ${discountPct}%`)}
              </span>
            </button>
          </div>
        </div>

        {/* 3-Tier Editorial Sheet Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Tier 1: Free Trial */}
          <div className="rounded-xl bg-white border border-paper-line p-6 sm:p-7 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xs uppercase font-semibold text-ink-secondary tracking-wider">
                  {t('Tahap Coba', 'Free Exploration')}
                </span>
                <Badge variant="editorial">
                  {t(`${trialDurationHours} Jam`, `${trialDurationHours} Hours`)}
                </Badge>
              </div>
              <h2 className="font-display text-xl font-bold text-ink mb-1.5">
                {t(`Free Trial (${trialDurationHours} Jam)`, `Free Trial (${trialDurationHours} Hours)`)}
              </h2>
              <p className="text-xs text-ink-secondary mb-5 leading-relaxed">
                {t(
                  'Coba susun ide dan storyboard dengan kredit uji coba.',
                  'Trial access to explore script ideas and multi-scene storyboards.'
                )}
              </p>
              <div className="mb-6 tabular-nums">
                <span className="font-display text-3xl font-bold text-ink">Rp 0</span>
                <span className="text-ink-secondary text-xs ml-1">
                  {t(`/ ${trialDurationHours} jam`, `/ ${trialDurationHours} hours`)}
                </span>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#E5DFD3]">
                <p className="font-mono text-xs font-semibold text-ink-secondary uppercase tracking-wider">
                  {t('Termasuk:', 'Included:')}
                </p>
                {[
                  t(`${FREE_TRIAL_DEFAULT_CREDITS} kredit selama ${trialDurationHours} jam sejak uji coba aktif untuk akun yang memenuhi syarat`, `${FREE_TRIAL_DEFAULT_CREDITS} credits for ${trialDurationHours} hours from trial activation for eligible accounts`),
                  t('Akses katalog aktif sesuai saldo kredit','Access the active catalog with your credits'),
                  t('Ide pembuka dan alur naskah', 'Opening ideas and story beats'),
                  t('Akses Content Idea Studio & Generator JSON Terpadu', 'Access to Unified Content Idea & JSON Studio'),
                  t('Ekspor Storyboard JSON & Markdown', 'Storyboard JSON & Markdown export'),
                ].map((feat, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-ink-secondary">
                    <Check className="w-4 h-4 text-[#1F6F4A] mt-0.5 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant={isTrialActive ? 'ink' : 'editorial-secondary'}
              disabled={isPaidActive || (!isTrialActive && Boolean(user))}
              onClick={() => navigate(user ? '/studio' : '/signup')}
              className="w-full"
            >
              {isPaidActive
                ? t('Paket Berbayar Aktif', 'Paid Plan Active')
                : !user
                  ? t('Daftar Trial Gratis', 'Start Free Trial')
                  : isTrialActive
                    ? t('Buka Studio (Trial Aktif)', 'Open Studio (Trial Active)')
                    : t('Trial Berakhir', 'Trial Ended')}
            </Button>
          </div>

          {/* Tier 2: Creator Pro */}
          <div id="plan-pro" tabIndex={-1} data-selected={plan === "pro"} className="scroll-mt-24 data-[selected=true]:ring-2 data-[selected=true]:ring-cinema-accent focus:outline-none rounded-xl bg-white border-2 border-ink p-6 sm:p-7 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xs uppercase font-semibold text-cinema-accent tracking-wider">
                  {t('Kreator Aktif', 'Daily Creators')}
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-ink text-paper text-xs font-medium">
                  {t('Paling Populer', 'Most Popular')}
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-ink mb-1.5">Creator Pro</h2>
              <p className="text-xs text-ink-secondary mb-5 leading-relaxed">
                {t(
                  PRICING_PLANS.pro.description,
                  'Ideal for daily short-form creators producing on TikTok, Reels & Shorts.'
                )}
              </p>

              <div className="mb-6 tabular-nums">
                {billingCycle === 'monthly' ? (
                  <div>
                    <span className="font-display text-3xl sm:text-4xl font-bold text-ink">
                      Rp {proPriceMonthly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-ink-secondary text-xs ml-1">{t('/ bulan', '/ month')}</span>
                  </div>
                ) : (
                  <div>
                    <span className="font-display text-3xl sm:text-4xl font-bold text-ink">
                      Rp {proPriceYearly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-ink-secondary text-xs ml-1">{t('/ tahun', '/ year')}</span>
                    <p className="text-xs text-[#1F6F4A] mt-1 font-medium">
                      {yearlySavings > 0
                        ? t(
                            `~Rp ${monthlyEquivalent.toLocaleString('id-ID')}/bln (Hemat Rp ${yearlySavings.toLocaleString('id-ID')})`,
                            `~Rp ${monthlyEquivalent.toLocaleString('id-ID')}/mo (Save Rp ${yearlySavings.toLocaleString('id-ID')})`
                          )
                        : `~Rp ${monthlyEquivalent.toLocaleString('id-ID')}/bln`}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#E5DFD3]">
                <p className="font-mono text-xs font-semibold text-ink uppercase tracking-wider">
                  {t('Semua Fitur Kreator:', 'Creator Features:')}
                </p>
                {[
                  t(`${proCredits} kredit per bulan · hingga ${Math.floor(proCredits / bundleCost)} paket storyboard bergambar`, `${proCredits} monthly credits · up to ${Math.floor(proCredits / bundleCost)} storyboard bundles`),
                  t(
                    `Semua ${activeCategoryCount} Kategori Konten Terbuka Penuh`,
                    `All ${activeCategoryCount} Content Categories Unlocked`
                  ),
                  ...(displayAiToolCount ? [t(`${displayAiToolCount} alat gambar aktif`,`${displayAiToolCount} active image tools`)] : []),
                  ...(tools.some(tool=>tool.id==='product-packshot-studio-v3') ? [t('Simpan profil merek di Packshot Studio','Save a brand profile in Packshot Studio')] : []),
                  t(
                    'MCP pakai AI di aplikasi chat: 0 kredit Fixprom',
                    'MCP uses the chat app AI: 0 Fixprom credits'
                  ),
                  t('Developer API langsung dengan API Key (aturan kredit tetap berlaku)', 'Direct Developer API with API key (standard credit rates apply)'),
                  ...(connectEnabled ? [t('Fixprom Connect (ZIP): proxy pribadi, tanpa potong kredit AI', 'Fixprom Connect (ZIP): personal proxy, no AI credit deduction')] : []),
                  ...(catalog?.byok ? [t('Hubungkan layanan video dengan kunci API sendiri', 'Connect video services with your own API key')] : []),
                ].map((feat, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-ink">
                    <Check className="w-4 h-4 text-cinema-accent mt-0.5 shrink-0" />
                    <span className="font-medium">{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant="ink"
              size="lg"
              onClick={() => handleSelectPlan('pro')}
              icon={<ArrowRight className="w-4 h-4" />}
              className="w-full tabular-nums"
            >
              {billingCycle === 'yearly'
                ? t(
                    `Pilih Creator Pro (Rp ${Math.round(proPriceYearly / 1000)}rb/thn)`,
                    `Select Creator Pro (Rp ${Math.round(proPriceYearly / 1000)}k/yr)`
                  )
                : t(
                    `Pilih Creator Pro (Rp ${Math.round(proPriceMonthly / 1000)}rb/bln)`,
                    `Select Creator Pro (Rp ${Math.round(proPriceMonthly / 1000)}k/mo)`
                  )}
            </Button>
          </div>

          {/* Tier 3: Studio Business */}
          <div id="plan-studio" tabIndex={-1} data-selected={plan === "studio"} className="scroll-mt-24 data-[selected=true]:ring-2 data-[selected=true]:ring-cinema-accent focus:outline-none rounded-xl bg-white border border-paper-line p-6 sm:p-7 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xs uppercase font-semibold text-[#1F6F4A] tracking-wider">
                  {t('Brand & Agensi', 'Brands & Agencies')}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#EBF5F0] text-[#1F6F4A] border border-[#C6E4D4] text-xs font-mono font-semibold tabular-nums">
                  {studioCredits.toLocaleString("id-ID")} Kredit
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-ink mb-1.5">Studio Business</h2>
              <p className="text-xs text-ink-secondary mb-5 leading-relaxed">
                {t(
                  PRICING_PLANS.studio.description,
                  'Built for e-commerce brands, product catalogs, and high-volume creative teams.'
                )}
              </p>

              <div className="mb-6 tabular-nums">
                {billingCycle === 'monthly' ? (
                  <div>
                    <span className="font-display text-3xl sm:text-4xl font-bold text-ink">
                      Rp {studioPriceMonthly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-ink-secondary text-xs ml-1">{t('/ bulan', '/ month')}</span>
                  </div>
                ) : (
                  <div>
                    <span className="font-display text-3xl sm:text-4xl font-bold text-ink">
                      Rp {studioPriceYearly.toLocaleString('id-ID')}
                    </span>
                    <span className="text-ink-secondary text-xs ml-1">{t('/ tahun', '/ year')}</span>
                    <p className="text-xs text-[#1F6F4A] mt-1 font-medium">
                      {studioYearlySavings > 0
                        ? t(
                            `~Rp ${studioMonthlyEquivalent.toLocaleString('id-ID')}/bln (Hemat Rp ${studioYearlySavings.toLocaleString('id-ID')})`,
                            `~Rp ${studioMonthlyEquivalent.toLocaleString('id-ID')}/mo (Save Rp ${studioYearlySavings.toLocaleString('id-ID')})`
                          )
                        : `~Rp ${studioMonthlyEquivalent.toLocaleString('id-ID')}/bln`}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#E5DFD3]">
                <p className="font-mono text-xs font-semibold text-[#1F6F4A] uppercase tracking-wider">
                  {t('Kapasitas Skala Bisnis:', 'Business Scale:')}
                </p>
                {[
                  t(`${studioCredits} kredit per bulan · hingga ${Math.floor(studioCredits / bundleCost)} paket storyboard bergambar`, `${studioCredits} monthly credits · up to ${Math.floor(studioCredits / bundleCost)} storyboard bundles`),
                  t(
                    'Seluruh fitur Creator Pro dengan kuota lebih besar',
                    'All Creator Pro features with more credits'
                  ),
                  t(
                    'Kelola produksi konten untuk beberapa merek',
                    'Manage multi-brand productions'
                  ),
                  t(
                    'MCP pakai AI di aplikasi chat: 0 kredit Fixprom',
                    'MCP uses the chat app AI: 0 Fixprom credits'
                  ),
                  t('Developer API langsung dengan API Key (aturan kredit tetap berlaku)', 'Direct Developer API with API key (standard credit rates apply)'),
                  ...(connectEnabled ? [t('Fixprom Connect (ZIP): proxy pribadi, tanpa potong kredit AI', 'Fixprom Connect (ZIP): personal proxy, no AI credit deduction')] : []),
                  t(
                    'Jalur Dukungan Prioritas Studio Business di Pusat Bantuan',
                    'Dedicated Studio Business Priority Support Queue'
                  ),
                ].map((feat, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-ink-secondary">
                    <Check className="w-4 h-4 text-[#1F6F4A] mt-0.5 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant="editorial-secondary"
              size="lg"
              onClick={() => handleSelectPlan('studio')}
              icon={<ArrowRight className="w-4 h-4" />}
              className="w-full tabular-nums"
            >
              {billingCycle === 'yearly'
                ? t(
                    `Pilih Studio Business (Rp ${(studioPriceYearly / 1000000).toFixed(2)}jt/thn)`,
                    'Select Studio Business'
                  )
                : t(
                    `Pilih Studio Business (Rp ${Math.round(studioPriceMonthly / 1000)}rb/bln)`,
                    'Select Studio Business'
                  )}
            </Button>
          </div>
        </div>

        <p className="mt-4 px-4 text-center text-xs text-ink-secondary">
            {t('Pakai AI bawaan aplikasi chat lewat MCP tanpa potong kredit Fixprom. Render cadangan Fixprom (15 kredit) memerlukan persetujuan dan tidak berlaku jika kuota gambar habis atau gambar ditolak demi keamanan. Tarif Web Studio dan Developer API tetap.', 'Use the chat app’s built-in AI through MCP without spending Fixprom credits. Optional Fixprom rendering costs 15 credits with your approval and is not offered when image quota is exhausted or a safety rule blocks rendering. Web Studio and Developer API rates are unchanged.')}
        </p>

        {/* Top-Up Credit Boosters */}
        <section className="max-w-4xl mx-auto space-y-5 pt-4">
          <div className="space-y-1">
            <h3 className="font-display text-xl font-bold text-ink">
              {t('Paket Top-Up Booster Kredit AI (Tanpa Masa Kedaluwarsa)', 'Non-Expiring AI Credit Boosters')}
            </h3>
            <p className="text-xs sm:text-sm text-ink-secondary">
              {t(
                'Tambahkan kuota kredit kapan saja saat volume produksi meningkat. Saldo booster tidak pernah hangus.',
                'Add extra credits anytime volume spikes. Booster credits never expire.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {TOPUP_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className={`p-5 rounded-xl bg-white border flex flex-col justify-between space-y-4 ${
                  pkg.popular ? 'border-ink' : 'border-paper-line'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-bold text-ink">
                      {t(
                        pkg.name,
                        pkg.id === 'topup_100' ? 'Booster Mini (100 Credits)' : 'Booster Pro (300 Credits)'
                      )}
                    </span>
                    {pkg.popular && (
                      <span className="px-2 py-0.5 rounded-md bg-[#FDF5ED] text-cinema-accent border border-[#EBCBA8] text-xs font-semibold">
                        {t('Populer', 'Popular')}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="font-display text-2xl font-bold text-ink">
                      Rp {pkg.price.toLocaleString('id-ID')}
                    </span>
                    <span className="text-xs text-ink-secondary">{t('/ sekali beli', '/ one-time')}</span>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {t(
                      pkg.description,
                      pkg.id === 'topup_100'
                        ? 'Enough for ~33 complete video storyboards or 100 script ideas.'
                        : 'Best value for high-volume creators. Enough for ~100 complete video storyboards.'
                    )}
                  </p>
                  <div className="pt-2.5 border-t border-[#E5DFD3] space-y-1 text-xs text-ink-secondary">
                    <div className="flex items-center gap-1.5 font-medium text-ink tabular-nums">
                      <Zap className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
                      <span>
                        {t(
                          `${pkg.credits} Kredit AI langsung masuk saldo`,
                          `${pkg.credits} AI Credits added directly to balance`
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#1F6F4A] shrink-0" />
                      <span>{t('Berlaku selamanya tanpa hangus', 'Valid forever, never expires')}</span>
                    </div>
                  </div>
                </div>

                <Button
                  variant={pkg.popular ? 'ink' : 'editorial-secondary'}
                  size="md"
                  onClick={() => handleSelectTopUp(pkg)}
                  className="w-full tabular-nums"
                >
                  {t(
                    `Checkout ${pkg.name} (Rp ${Math.round(pkg.price / 1000)}rb)`,
                    `Checkout ${pkg.credits} Credits (Rp ${Math.round(pkg.price / 1000)}k)`
                  )}
                </Button>
              </div>
            ))}
          </div>
        </section>

        {/* Payment Guarantees Ledger */}
        <div className="max-w-4xl mx-auto rounded-xl bg-[#EFECE4] border border-paper-line grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-paper-line">
          <div className="p-4 sm:p-5 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#1F6F4A] shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-ink">
                {t('Transaksi Terverifikasi', 'Verified Checkout')}
              </h4>
              <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">
                {t(
                  'Terhubung ke gateway pembayaran resmi dengan aktivasi kuota otomatis.',
                  'Official payment gateway with automated credit & plan activation.'
                )}
              </p>
            </div>
          </div>
          <div className="p-4 sm:p-5 flex items-start gap-3">
            <CreditCard className="w-5 h-5 text-cinema-accent shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-ink">
                {t('QRIS & Bank Nasional', 'Instant QRIS & Bank')}
              </h4>
              <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">
                {t(
                  'BCA, Mandiri, BRI, BNI, GoPay, OVO, DANA, & ShopeePay tanpa kartu kredit.',
                  'All Indonesian national banks, QRIS, and major e-wallets.'
                )}
              </p>
            </div>
          </div>
          <div className="p-4 sm:p-5 flex items-start gap-3">
            <Mail className="w-5 h-5 text-ink shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold text-ink">
                {t('Aktivasi Cepat 5–15 Menit', 'Swift Activation')}
              </h4>
              <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">
                {t(
                  'Dukungan konfirmasi cepat via tim resmi support@fixprom.com.',
                  'Direct confirmation support via support@fixprom.com.'
                )}
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Checkout Modal (Editorial Light Surface) */}
      {isCheckoutOpen && currentOrder && (
        <Modal
          isOpen={isCheckoutOpen}
          onClose={() => {
            setIsCheckoutOpen(false);
            cancelActiveOrder();
          }}
          title={t('Metode Pembayaran & Checkout', 'Payment Method & Checkout')}
          surface="light"
        >
          <div className="space-y-5 text-sm">
            {isDuitkuEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1 bg-paper-subtle rounded-lg border border-paper-line">
                <button
                  type="button"
                  onClick={() => setCheckoutMode('duitku')}
                  className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-1.5 cursor-pointer ${
                    checkoutMode === 'duitku'
                      ? 'bg-white text-ink'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5 text-cinema-accent" />
                  <span>{t('Otomatis (Duitku)', 'Automatic (Duitku)')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCheckoutMode('manual')}
                  className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-1.5 cursor-pointer ${
                    checkoutMode === 'manual'
                      ? 'bg-white text-ink'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{t('Transfer Manual / QRIS', 'Manual Transfer / QRIS')}</span>
                </button>
              </div>
            )}

            {checkoutMode === 'duitku' && isDuitkuEnabled ? (
              <div className="space-y-4">
                {duitkuConfig?.environment === 'sandbox' && (
                  <div className="flex items-center gap-2.5 p-3 rounded-lg bg-[#FDF5ED] border border-[#EBCBA8] text-[#96490D]">
                    <Shield className="w-4 h-4 shrink-0 text-cinema-accent" />
                    <div className="text-xs">
                      <p className="font-semibold text-ink">
                        {t('Mode Sandbox (Uji Coba Pembayaran)', 'Sandbox Testing Mode')}
                      </p>
                      <p className="text-xs text-ink-secondary mt-0.5">
                        {t(
                          'Terhubung ke gateway Duitku Sandbox untuk uji alur checkout.',
                          'Connected to Duitku Sandbox for safe checkout testing.'
                        )}
                      </p>
                    </div>
                  </div>
                )}

                <div className="bg-paper border border-paper-line rounded-xl p-4 space-y-2.5 tabular-nums">
                  <div className="flex justify-between items-center text-xs text-ink-secondary pb-2 border-b border-[#E5DFD3]">
                    <span>
                      {selectedTopUp
                        ? t('Paket Top-Up:', 'Top-Up Pack:')
                        : t('Paket Langganan:', 'Subscription Plan:')}
                    </span>
                    <span className="font-semibold text-ink">
                      {selectedTopUp
                        ? selectedTopUp.name
                        : `${
                            currentOrder.planTier === 'studio'
                              ? PRICING_PLANS.studio.name
                              : PRICING_PLANS.pro.name
                          } (${billingCycle === 'yearly' ? t('1 Tahun', '1 Year') : t('1 Bulan', '1 Month')})`}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-sm pt-1 font-bold">
                    <span className="text-ink">{t('Total Pembayaran:', 'Total Amount:')}</span>
                    <span className="text-cinema-accent text-lg font-mono">
                      Rp{' '}
                      {(selectedTopUp
                        ? selectedTopUp.price
                        : currentOrder.planTier === 'studio'
                          ? billingCycle === 'yearly'
                            ? studioPriceYearly
                            : studioPriceMonthly
                          : billingCycle === 'yearly'
                            ? proPriceYearly
                            : proPriceMonthly
                      ).toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-[#E5DFD3] flex items-center gap-1.5 text-xs text-[#1F6F4A]">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {t(
                        'Aktivasi otomatis seketika setelah pembayaran terverifikasi',
                        'Instant automatic activation upon payment verification'
                      )}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <Input
                    surface="light"
                    label={t('Email Akun (Konfirmasi & Aktivasi)*', 'Account Email (Confirmation & Activation)*')}
                    type="email"
                    placeholder="email@anda.com"
                    value={customerEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    helperText={t(
                      'Pastikan sesuai dengan email akun kamu.',
                      'Make sure it matches your logged-in account email.'
                    )}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      surface="light"
                      label={t('Nama Pemesan', 'Customer Name')}
                      placeholder="Nama Lengkap"
                      value={customerName}
                      onChange={(e) => setCustomName(e.target.value)}
                    />
                    <Input
                      surface="light"
                      label={t('Nomor HP / WhatsApp', 'Phone Number')}
                      placeholder="081234567890"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                    />
                  </div>
                </div>

                {duitkuError && (
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-[#B91C1C] text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold">{t('Kendala Pemrosesan Pembayaran', 'Payment Notice')}</p>
                      <p className="text-xs mt-0.5 leading-relaxed">{duitkuError}</p>
                    </div>
                  </div>
                )}

                <div className="pt-2 space-y-2">
                  <Button
                    variant="ink"
                    size="lg"
                    className="w-full"
                    loading={isProcessingDuitku}
                    onClick={handlePayWithDuitku}
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    {t('Lanjut ke Pembayaran Duitku', 'Proceed to Duitku Payment')}
                  </Button>
                  <p className="text-xs text-ink-secondary text-center">
                    {t(
                      'Kamu akan diarahkan ke laman pembayaran resmi Duitku.',
                      'You will be redirected to the official Duitku checkout portal.'
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="bg-paper border border-paper-line rounded-xl p-4 space-y-2 tabular-nums">
                  <div className="flex justify-between items-center text-xs text-ink-secondary pb-2 border-b border-[#E5DFD3]">
                    <span>{t('Nomor Invoice:', 'Invoice Number:')}</span>
                    <span className="font-mono text-ink font-semibold">
                      {currentOrder.invoiceNumber}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-ink-secondary">{t('Item Dipilih:', 'Selected Item:')}</span>
                    <span className="text-ink font-semibold">
                      {selectedTopUp
                        ? selectedTopUp.name
                        : `${
                            currentOrder.planTier === 'studio'
                              ? PRICING_PLANS.studio.name
                              : PRICING_PLANS.pro.name
                          } (${currentOrder.billingCycle === 'yearly' ? t('1 Tahun', '1 Year') : t('1 Bulan', '1 Month')})`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-ink-secondary">{t('Harga Paket:', 'Plan Price:')}</span>
                    <span className="text-ink">Rp {currentOrder.amount.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-cinema-accent font-medium">
                      {t('Kode Unik Verifikasi:', 'Unique Verification Code:')}
                    </span>
                    <span className="font-mono text-cinema-accent font-bold">+{currentOrder.uniqueCode}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm pt-2 border-t border-[#E5DFD3] font-bold">
                    <span className="text-ink">{t('Total Transfer Tepat:', 'Exact Transfer Amount:')}</span>
                    <span className="text-[#1F6F4A] text-base font-mono">
                      Rp {currentOrder.totalAmount.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-ink block">
                    {t('Pilih Rekening / Metode Pembayaran:', 'Select Payment Method / Account:')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeAccounts.map((account) => {
                      const isQris = account.category === 'qris' || account.id === 'qris';
                      return (
                        <button
                          key={account.id}
                          type="button"
                          onClick={() => {
                            setSelectedPayment(account.id);
                            if (currentOrder) {
                              setCurrentOrder({ ...currentOrder, paymentMethod: account.id });
                            }
                          }}
                          className={`p-2.5 rounded-lg border text-left text-xs transition-colors duration-150 flex items-center gap-2 cursor-pointer ${
                            effectivePayment === account.id
                              ? 'border-ink bg-paper text-ink font-semibold'
                              : 'border-paper-line bg-white text-ink-secondary hover:text-ink'
                          }`}
                        >
                          {isQris ? (
                            <QrCode className="w-4 h-4 text-[#1F6F4A] shrink-0" />
                          ) : (
                            <CreditCard className="w-4 h-4 text-cinema-accent shrink-0" />
                          )}
                          <span className="truncate">{account.name.split(' (')[0] || account.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedAccountInfo.category === 'qris' || selectedAccountInfo.id === 'qris' ? (
                  <div className="bg-paper border border-paper-line rounded-xl p-4 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E5DFD3]">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#EBF5F0] border border-[#C6E4D4] flex items-center justify-center text-[#1F6F4A] shrink-0">
                          <QrCode className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-bold text-xs text-ink">QRIS DANA Bisnis · ASPI / GPN</p>
                          <p className="text-xs text-ink-secondary">
                            {t('BCA, Mandiri, BRI, BNI, GoPay, OVO, DANA & ShopeePay', 'All National Banks & E-Wallets')}
                          </p>
                        </div>
                      </div>
                      <a
                        href={selectedAccountInfo.qrImageUrl || '/qris-fixprom.jpg'}
                        download="qris-fixprom.jpg"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-ink bg-white hover:bg-paper-subtle px-2.5 py-1.5 rounded-lg border border-[#CFC7B8] transition-colors shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{t('Unduh QR', 'Download QR')}</span>
                      </a>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-3.5 rounded-xl border border-[#E5DFD3]">
                      <div className="bg-white p-2 rounded-lg border border-[#E5DFD3] shrink-0 max-w-41.25 w-full text-center">
                        <img
                          src={selectedAccountInfo.qrImageUrl || '/qris-fixprom.jpg'}
                          alt="QRIS Fixprom, Service"
                          className="w-full h-auto rounded object-contain mx-auto"
                        />
                        <p className="text-xs text-ink-secondary font-mono font-semibold mt-1.5 pt-1 border-t border-[#E5DFD3]">
                          ID1026641496116
                        </p>
                      </div>

                      <div className="space-y-2.5 text-xs flex-1 w-full">
                        <div>
                          <p className="font-mono uppercase font-semibold text-ink-secondary">
                            {t('Merchant Resmi', 'Official Merchant')}
                          </p>
                          <p className="text-sm font-bold text-ink flex items-center gap-1.5 mt-0.5">
                            <ShieldCheck className="w-4 h-4 text-[#1F6F4A] shrink-0" />
                            Fixprom, Service
                          </p>
                        </div>

                        <div>
                          <p className="font-mono uppercase font-semibold text-ink-secondary">NMID</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-xs font-semibold text-ink bg-paper px-2 py-0.5 rounded border border-paper-line">
                              ID1026641496116
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyAccount('ID1026641496116', 'NMID QRIS')}
                              className="text-xs text-cinema-accent hover:text-[#96490D] flex items-center gap-1 font-medium cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>{t('Salin', 'Copy')}</span>
                            </button>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-lg bg-[#EBF5F0] border border-[#C6E4D4] text-xs text-[#1F6F4A]">
                          {t(
                            'Pastikan nama penerima di aplikasi kamu tertulis "Fixprom, Service" sebelum konfirmasi PIN.',
                            'Verify that recipient name reads "Fixprom, Service" before entering your PIN.'
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-ink-secondary">
                      <p className="font-semibold text-ink">
                        {t('Cara Membayar via QRIS:', 'How to Pay via QRIS:')}
                      </p>
                      {selectedAccountInfo.instructions.map((step, idx) => (
                        <p key={idx} className="flex items-start gap-1.5">
                          <span className="text-cinema-accent font-semibold tabular-nums">{idx + 1}.</span>
                          <span>{step}</span>
                        </p>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="bg-paper border border-paper-line rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs text-ink-secondary">{selectedAccountInfo.name}</p>
                        <p className="font-mono text-base font-bold text-ink tracking-wide mt-0.5 tabular-nums">
                          {selectedAccountInfo.accountNumber}
                        </p>
                        <p className="text-xs text-ink-secondary mt-0.5">a.n. {selectedAccountInfo.accountHolder}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="editorial-secondary"
                        onClick={() =>
                          handleCopyAccount(selectedAccountInfo.accountNumber, selectedAccountInfo.name)
                        }
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {t('Salin', 'Copy')}
                      </Button>
                    </div>

                    <div className="space-y-1.5 pt-3 border-t border-[#E5DFD3] text-xs text-ink-secondary">
                      <p className="font-semibold text-ink">
                        {t('Petunjuk Transfer:', 'Transfer Steps:')}
                      </p>
                      {selectedAccountInfo.instructions.map((step, idx) => (
                        <p key={idx} className="flex items-start gap-1.5">
                          <span className="text-cinema-accent font-semibold tabular-nums">{idx + 1}.</span>
                          <span>{step}</span>
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  {isWhatsAppEnabled && cleanAdminWA ? (
                    <a
                      href={generateWhatsAppLink(currentOrder)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#1F6F4A] hover:bg-[#18583B] text-white font-semibold rounded-lg transition-colors text-sm"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {t('Konfirmasi Pembayaran via WhatsApp', 'Confirm Payment via WhatsApp')}
                    </a>
                  ) : (
                    <a
                      href={`mailto:support@fixprom.com?subject=Konfirmasi%20Pembayaran%20${currentOrder.invoiceNumber}&body=${encodeURIComponent(
                        `Halo Admin Fixprom,\n\nSaya telah melakukan transfer pembayaran:\n- Nomor Invoice: ${currentOrder.invoiceNumber}\n- Paket: ${currentOrder.planTier.toUpperCase()}\n- Total Tagihan: Rp ${currentOrder.totalAmount.toLocaleString('id-ID')}\n- Metode: ${currentOrder.paymentMethod.toUpperCase()}\n\nBerikut bukti transfer saya lampirkan. Mohon bantuannya untuk mengaktifkan akun. Terima kasih!`
                      )}`}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-ink hover:bg-[#292724] text-paper font-semibold rounded-lg transition-colors text-sm"
                    >
                      <Mail className="w-4 h-4" />
                      {t('Konfirmasi Pembayaran via Email', 'Confirm Payment via Email')}
                    </a>
                  )}
                  <p className="text-xs text-center text-ink-secondary">
                    {t(
                      'Setelah transfer, klik tombol di atas untuk melampirkan bukti bayar agar akun segera diaktifkan.',
                      'After transferring, click above to attach payment proof for swift activation.'
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
