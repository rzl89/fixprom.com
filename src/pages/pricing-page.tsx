import { BYOK_VIDEO_CONNECT_RELEASED } from '@/lib/connect-release.mjs';
import { PaidPlanBenefits, PlanUsageNote } from '@/components/landing/PaidPlanBenefits';
import { publicCategories, mappedActiveTools, usePublicCatalog } from '@/hooks/usePublicCatalog';
import { PROMO_PRODUCT_LABELS, resolveProductPrice, normalizePromoCode, type PromoProductKey } from '@/lib/promo-engine.mjs';
import { getActivePublicAiImageTools } from '@/lib/ai-image-tools-public';
import { FREE_TRIAL_DEFAULT_CREDITS, calculateActionCredits } from '@/stores/subscription-store';
import { promoPath } from '@/lib/guest-promo';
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

interface PendingVoucherOrder {
  user_id: string; invoice_number: string; plan_tier: PlanTier; billing_cycle: BillingCycle;
  amount: number; total_amount: number; unique_code: number; product_key: PromoProductKey;
  original_amount: number; voucher_code: string; voucher_deadline: string; voucher_channel: string; payment_url: string | null;
}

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
  const { user, profile, session, initialized } = useAuthStore();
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
    trialDurationHours = 24,
  } = catalog?.pricing || {};
  const promoPricing = catalog?.promoPricing || {};
  const promoBanners = catalog?.promoBanners || [];
  const proMonthlyResolved = resolveProductPrice({ productKey: 'pro_monthly', pricingConfig: catalog?.pricing, promoPricing });
  const proYearlyResolved = resolveProductPrice({ productKey: 'pro_yearly', pricingConfig: catalog?.pricing, promoPricing });
  const studioMonthlyResolved = resolveProductPrice({ productKey: 'studio_monthly', pricingConfig: catalog?.pricing, promoPricing });
  const studioYearlyResolved = resolveProductPrice({ productKey: 'studio_yearly', pricingConfig: catalog?.pricing, promoPricing });
  const topup100Resolved = resolveProductPrice({ productKey: 'topup_100', pricingConfig: catalog?.pricing, promoPricing });
  const topup300Resolved = resolveProductPrice({ productKey: 'topup_300', pricingConfig: catalog?.pricing, promoPricing });
  const getTopUpResolved = (id: string) => (id === 'topup_300' ? topup300Resolved : topup100Resolved);
  const customPaymentMethods = useAdminStore((s) => s.settings.customPaymentMethods);

  const yearlySavings = proMonthlyResolved.salePrice * 12 - proYearlyResolved.salePrice;
  const discountPct = Math.max(
    0,
    ...[
      [proMonthlyResolved.salePrice, proYearlyResolved.salePrice],
      [studioMonthlyResolved.salePrice, studioYearlyResolved.salePrice],
    ].map(([month, year]) => (month > 0 ? Math.round(100 * (1 - year / (12 * month))) : 0))
  );
  const studioYearlySavings = studioMonthlyResolved.salePrice * 12 - studioYearlyResolved.salePrice;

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
  const [pendingOrders, setPendingOrders] = useState<PendingVoucherOrder[]>([]);
  useEffect(() => {
    if (!user?.id || isCheckoutOpen || user.is_anonymous) return;
    let live = true;
    void supabase.from('subscription_orders')
      .select('user_id,invoice_number,plan_tier,billing_cycle,amount,total_amount,unique_code,product_key,original_amount,voucher_code,voucher_deadline,voucher_channel,payment_url')
      .eq('user_id', user.id).eq('status', 'pending').eq('voucher_state', 'held')
      .gt('voucher_deadline', new Date().toISOString()).order('created_at', { ascending: false }).limit(10)
      .then(({ data }) => { if (live) setPendingOrders(data || []); });
    return () => { live = false; };
  }, [user?.id, user?.is_anonymous, isCheckoutOpen]);
  const [manualDeadline, setManualDeadline] = useState('');
  const [transferExpired, setTransferExpired] = useState(false);
  useEffect(() => {
    if (!manualDeadline) return;
    const timeout = window.setTimeout(() => setTransferExpired(true), Math.max(0, Date.parse(manualDeadline) - Date.now()));
    return () => clearTimeout(timeout);
  }, [manualDeadline]);
  const [duitkuError, setDuitkuError] = useState<string | null>(null);
  const [voucherInput, setVoucherInput] = useState(() => {
    const code = normalizePromoCode(new URLSearchParams(location.search).get('voucher') || '');
    return /^[A-Z0-9_-]{3,40}$/.test(code) ? code : '';
  });
  const quoteId = React.useRef(0);
  const publicPath = promoPath('/pricing', location.search);
  const catalogPath = promoPath('/pricing', location.search, '');
  const requestedCode = publicPath && new URLSearchParams(location.search).get('voucher');
  const publicOffer = catalog?.subscriptionOffers.find(o => o.voucherCode === requestedCode);
  const accountOffer = location.state?.promo;
  const offer = publicPath
    ? publicOffer && { ...publicOffer, code: publicOffer.voucherCode }
    : user?.id && accountOffer?.userId === user.id ? accountOffer : null;
  const needsLogin = !user || user.is_anonymous || !session?.access_token;
  const loginPath = promoPath('/login', location.search) || '/login';
  const [skipOffer, setSkipOffer] = useState(false);
  const [expired, setExpired] = useState(() => Boolean(offer?.expiresAt && Date.parse(offer.expiresAt) <= Date.now()));
  useEffect(() => {
    if (!offer?.expiresAt) return;
    let timer: number;
    const checkExpiry = () => {
      const remaining = Date.parse(offer.expiresAt) - Date.now();
      if (remaining > 0) timer = window.setTimeout(checkExpiry, Math.min(remaining, 2147483647));
      else setExpired(true);
    };
    checkExpiry();
    return () => clearTimeout(timer);
  }, [offer?.expiresAt]);
  const offerCode = offer && !skipOffer &&
    /^[A-Z0-9_-]{3,40}$/.test(offer.code) && Array.isArray(offer.products) && !expired ? offer.code as string : '';
  const eligible = (tier: string) => Boolean(offerCode && offer.products.includes(tier + '_' + billingCycle));
  const [autoFailed, setAutoFailed] = useState(false);
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    name: string;
    automatic: boolean;
    accountId?: string;
    voucherDiscountAmount: number;
    promoDiscountAmount: number;
    originalPrice: number;
    salePrice: number;
    finalAmount: number;
  } | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [isCheckingVoucher, setIsCheckingVoucher] = useState(false);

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
    navigate({search: query.toString()}, {replace:true, state: location.state});
  };

  const resumeVoucher = async (row: PendingVoucherOrder) => {
    if (row.user_id !== user?.id) return;
    const { data } = await supabase.from('subscription_orders').select('payment_url,voucher_deadline')
      .eq('invoice_number', row.invoice_number).eq('user_id', user.id).eq('status','pending')
      .eq('voucher_state','held').maybeSingle();
    if (!data || !(Date.parse(data.voucher_deadline) > Date.now())) {
      showToast({ type:'error', title:'Tagihan tidak tersedia', message:'Periksa status pembayaran sebelum melanjutkan.' });
      return;
    }
    if (row.voucher_channel === 'duitku') {
      if (/^https:\/\//i.test(data.payment_url || '')) window.location.assign(data.payment_url);
      else showToast({ type:'info', title:'Tautan pembayaran belum tersedia', message:'Periksa kembali nanti atau hubungi admin dengan nomor tagihan.' });
      return;
    }
    setSelectedTopUp(TOPUP_PACKAGES.find(pkg => pkg.id === row.product_key) || null);
    setCurrentOrder({ invoiceNumber: row.invoice_number, planTier: row.plan_tier,
      billingCycle: row.billing_cycle, paymentMethod: effectivePayment, status:'pending',
      amount:row.amount, totalAmount:row.total_amount, uniqueCode:row.unique_code, createdAt:new Date().toISOString() });
    setAppliedVoucher({ code:row.voucher_code, name:row.voucher_code, accountId:row.user_id, automatic:false,
      originalPrice:row.original_amount, salePrice:row.original_amount, finalAmount:row.amount,
      voucherDiscountAmount:row.original_amount - row.amount, promoDiscountAmount:0 });
    setManualDeadline(data.voucher_deadline);
    setTransferExpired(false);
    setAutoFailed(false);
    setCheckoutMode('manual');
    setIsCheckoutOpen(true);
  };

  const handleSelectPlan = (tier: PlanTier) => {
    if (publicOffer && eligible(tier) && needsLogin) {
      navigate(promoPath('/login', location.search, tier) || '/login');
      return;
    }
    setSelectedTopUp(null);
    const resolved = tier === 'studio'
      ? billingCycle === 'yearly' ? studioYearlyResolved : studioMonthlyResolved
      : billingCycle === 'yearly' ? proYearlyResolved : proMonthlyResolved;
    const baseOrder = createOrder(tier, billingCycle, effectivePayment);
    const order = {
      ...baseOrder,
      amount: resolved.salePrice,
      totalAmount: resolved.salePrice + baseOrder.uniqueCode,
    };
    setCurrentOrder(order);
    setManualDeadline('');
    setTransferExpired(false);
    setAutoFailed(false);
    if (offer?.code) setVoucherInput(eligible(tier) ? offerCode : '');
    setAppliedVoucher(null);
    setVoucherError(null);
    setDuitkuError(null);
    if (isDuitkuEnabled) {
      setCheckoutMode('duitku');
    }
    setIsCheckoutOpen(true);
    if (eligible(tier)) void handleApplyVoucher(offerCode, order);
  };

  const handleSelectTopUp = (pkg: TopUpPackage) => {
    setManualDeadline('');
    setTransferExpired(false);
    setAutoFailed(false);
    if (offer?.code) setVoucherInput('');
    setSelectedTopUp(pkg);
    const resolved = getTopUpResolved(pkg.id);
    const uniqueCode = Math.floor(Math.random() * 899) + 100;
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomId = Math.random().toString(36).substring(2, 6).toUpperCase();
    setCurrentOrder({
      invoiceNumber: `TF-TOPUP-${dateStr}-${randomId}`,
      planTier: subscription.tier === 'studio' ? 'studio' : 'pro',
      billingCycle: 'monthly',
      amount: resolved.salePrice,
      uniqueCode,
      totalAmount: resolved.salePrice + uniqueCode,
      paymentMethod: effectivePayment,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    setAppliedVoucher(null);
    setVoucherError(null);
    setDuitkuError(null);
    if (isDuitkuEnabled) {
      setCheckoutMode('duitku');
    }
    setIsCheckoutOpen(true);
  };

  const activeResolvedPrice = selectedTopUp
    ? getTopUpResolved(selectedTopUp.id)
    : currentOrder?.planTier === 'studio'
      ? billingCycle === 'yearly' ? studioYearlyResolved : studioMonthlyResolved
      : billingCycle === 'yearly' ? proYearlyResolved : proMonthlyResolved;

  const activeFinalPayableAmount = appliedVoucher
    ? appliedVoucher.finalAmount
    : activeResolvedPrice.salePrice;

  const handleApplyVoucher = async (explicitCode?: string, newOrder?: SubscriptionOrder) => {
    const order = newOrder || currentOrder;
    const automatic = Boolean(newOrder);
    const requestId = ++quoteId.current;
    const cleanCode = normalizePromoCode(explicitCode ?? voucherInput);
    if (!session || !user || user.is_anonymous) {
      setAutoFailed(automatic);
      setVoucherError(t('Masuk ke akun Anda untuk menggunakan voucher.', 'Sign in to use this voucher.'));
      return;
    }
    if (!cleanCode) {
      setVoucherError(t('Masukkan kode voucher terlebih dahulu.', 'Enter a voucher code first.'));
      return;
    }
    setIsCheckingVoucher(true);
    setVoucherError(null);
    try {
      const activeTier = order?.planTier === 'studio' ? 'studio' : 'pro';
      const res = await fetch('/api/duitku?scope=promo-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(session ? { Authorization: 'Bearer ' + session.access_token } : {}) },
        body: JSON.stringify({
          planTier: activeTier,
          billingCycle,
          topUpPackageId: newOrder ? '' : selectedTopUp?.id || '',
          popupVoucher: automatic,
          voucherCode: cleanCode,
          userEmail: customerEmail.trim().toLowerCase(),
          userId: user?.id || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (requestId !== quoteId.current) return;
      if (!res.ok || !data.ok || !data.voucherApplied) {
        setAutoFailed(automatic);
        setAppliedVoucher(null);
        setVoucherError(data.message || t('Kode voucher tidak valid.', 'Invalid voucher code.'));
        return;
      }
      setVoucherInput(data.voucherCode || cleanCode);
      setAutoFailed(false);
      setAppliedVoucher({
        automatic,
        accountId: user?.id,
        code: data.voucherCode || cleanCode,
        name: data.voucherName || cleanCode,
        voucherDiscountAmount: Number(data.voucherDiscountAmount) || 0,
        promoDiscountAmount: Number(data.promoDiscountAmount) || 0,
        originalPrice: Number(data.originalPrice) || activeResolvedPrice.originalPrice,
        salePrice: Number(data.salePrice) || activeResolvedPrice.salePrice,
        finalAmount: Number(data.finalAmount) || activeResolvedPrice.salePrice,
      });
      if (order) {
        setCurrentOrder({
          ...order,
          amount: Number(data.finalAmount) || activeResolvedPrice.salePrice,
          totalAmount: (Number(data.finalAmount) || activeResolvedPrice.salePrice) + order.uniqueCode,
        });
      }
      showToast({
        type: 'success',
        title: t('Voucher Diterapkan!', 'Voucher Applied!'),
        message: t(
          `Kode ${data.voucherCode} memotong Rp ${Number(data.voucherDiscountAmount).toLocaleString('id-ID')}.`,
          `Code ${data.voucherCode} saved Rp ${Number(data.voucherDiscountAmount).toLocaleString('id-ID')}.`
        ),
      });
    } catch {
      if (requestId !== quoteId.current) return;
      setAutoFailed(automatic);
      setVoucherError(t('Gagal memeriksa voucher. Coba lagi.', 'Could not verify voucher. Please retry.'));
    } finally {
      if (requestId === quoteId.current) setIsCheckingVoucher(false);
    }
  };

  // After authentication, request a fresh quote only. Payment still requires confirmation.
  const resumed = React.useRef('');
  const resumePlan = React.useEffectEvent((tier: PlanTier) => handleSelectPlan(tier));
  const canResume = Boolean(initialized && !needsLogin && publicOffer && catalog?.pricing &&
    plan && eligible(plan) && cycle === billingCycle && !isCheckoutOpen);
  useEffect(() => {
    if (!canResume || (plan !== 'pro' && plan !== 'studio') || !publicPath || resumed.current === publicPath) return;
    resumed.current = publicPath;
    resumePlan(plan);
    navigate(catalogPath || '/pricing', { replace: true });
  }, [canResume, plan, publicPath, catalogPath, navigate]);

  const handleRemoveVoucher = () => {
    setAutoFailed(false);
    setSkipOffer(true);
    setAppliedVoucher(null);
    setVoucherError(null);
    setVoucherInput('');
    if (currentOrder) {
      setCurrentOrder({
        ...currentOrder,
        amount: activeResolvedPrice.salePrice,
        totalAmount: activeResolvedPrice.salePrice + currentOrder.uniqueCode,
      });
    }
  };

  const handleCopyAccount = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast({
      type: 'success',
      title: t('Disalin ke Clipboard!', 'Copied to Clipboard!'),
      message: t(`${label} berhasil disalin.`, `${label} successfully copied.`),
    });
  };

  const requestPayment = async (manualVoucher = false) => {
    if (isProcessingDuitku || (manualVoucher && !appliedVoucher)) return;
    const requestId = ++quoteId.current;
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
    const price = activeFinalPayableAmount;
    setIsProcessingDuitku(true);

    try {
      const popupVoucher = Boolean(appliedVoucher?.automatic);
      const res = await fetch('/api/duitku-create-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(appliedVoucher && session ? { Authorization: 'Bearer ' + session.access_token } : {}) },
        body: JSON.stringify({
          manualVoucher,
          popupVoucher,
          planTier: activeTier,
          billingCycle,
          topUpPackageId: selectedTopUp?.id || '',
          voucherCode: appliedVoucher?.code || '',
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

      if (requestId !== quoteId.current) return;
      if (manualVoucher && res.ok && data.success && currentOrder && data.merchantOrderId &&
          Number.isInteger(data.uniqueCode) && data.finalAmount === price && Date.parse(data.deadline) > Date.now()) {
        setCurrentOrder({ ...currentOrder, invoiceNumber: data.merchantOrderId,
          amount: price, uniqueCode: data.uniqueCode, totalAmount: price + data.uniqueCode });
        setManualDeadline(data.deadline);
        setTransferExpired(false);
        setIsProcessingDuitku(false);
        return;
      }
      if (manualVoucher || !res.ok || !data.success || !data.paymentUrl) {
        const errMsg =
          data.message || 'Terjadi kendala saat menghubungkan ke Duitku. Silakan coba metode manual.';
        setDuitkuError(errMsg);
        showToast({
          type: 'error',
          title: 'Tagihan belum tersedia',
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
      if (requestId !== quoteId.current) return;
      const errMsg = 'Gagal membuat tagihan. Coba lagi dengan paket dan metode yang sama.';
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
              onClick={() => navigate(user ? '/studio' : loginPath)}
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

        {pendingOrders.filter(row => row.user_id === user?.id).map(row => (
          <div key={row.invoice_number} className="rounded-xl border border-paper-line bg-white p-4 text-sm space-y-2">
            <p className="font-bold">{PROMO_PRODUCT_LABELS[row.product_key]} · Rp{row.total_amount.toLocaleString('id-ID')}</p>
            <p className="break-all">{row.invoice_number} · {row.voucher_code} · {row.voucher_channel}</p>
            <p>{t('Batas pembayaran', 'Payment deadline')} {new Date(row.voucher_deadline).toLocaleString('id-ID', {timeZone:'Asia/Jakarta'})} WIB</p>
            <Button variant="ink" size="sm" onClick={() => resumeVoucher(row)}>{t('Lanjutkan tagihan voucher', 'Resume voucher payment')}</Button>
          </div>
        ))}

        {/* Active Public Promo Banner (controlled real-time from Admin Panel) */}
        {(expired || (publicPath && !publicOffer)) ? (
          <p role="status" className="rounded-xl border border-paper-line p-4 text-sm">{t('Promo tidak tersedia lagi. Periksa harga paket terbaru.', 'This offer has ended. Review current prices.')}</p>
        ) : offerCode ? (
          <div className="rounded-xl border border-[#a1c8b4] bg-[#ebf5f0] p-4 text-sm text-[#164838]">
            <strong>{offerCode} · {needsLogin
              ? t('Pilih paket yang sesuai, lalu masuk untuk memeriksa voucher.', 'Select an eligible plan, then sign in to verify the voucher.')
              : t('Voucher otomatis saat memilih paket', 'Automatically applied at checkout')}</strong>
            <p className="mt-1">{offer.products.map((k: PromoProductKey) => PROMO_PRODUCT_LABELS[k]).join(' · ')}</p>
          </div>
        ) : promoBanners.length > 0 && (
          <div className="rounded-xl bg-[#FDF5ED] border border-[#EBCBA8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-ink">
                {promoBanners[0].bannerText || promoBanners[0].name}
              </p>
              <p className="text-xs text-ink-secondary">
                {promoBanners[0].discountType === 'percent'
                  ? t(`Diskon ${promoBanners[0].discountValue}%`, `${promoBanners[0].discountValue}% off`)
                  : t(
                      `Potongan Rp ${promoBanners[0].discountValue.toLocaleString('id-ID')}`,
                      `Save Rp ${promoBanners[0].discountValue.toLocaleString('id-ID')}`
                    )}
                {promoBanners[0].maxDiscountAmount
                  ? ` · ${t('Maks.', 'Up to')} Rp ${promoBanners[0].maxDiscountAmount.toLocaleString('id-ID')}`
                  : ''}
                {promoBanners[0].expiresAt
                  ? ` · ${t('s/d', 'until')} ${new Date(promoBanners[0].expiresAt).toLocaleDateString('id-ID')}`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setVoucherInput(promoBanners[0].code);
                navigator.clipboard?.writeText(promoBanners[0].code).catch(() => {});
                showToast({
                  type: 'success',
                  title: t('Kode Voucher Disalin!', 'Voucher Code Copied!'),
                  message: t(
                    `Kode ${promoBanners[0].code} siap dipakai saat checkout.`,
                    `Code ${promoBanners[0].code} is ready at checkout.`
                  ),
                });
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-ink text-paper text-xs font-mono font-bold hover:bg-[#292826] cursor-pointer shrink-0"
            >
              <span>{promoBanners[0].code}</span>
              <Copy className="w-3.5 h-3.5" />
            </button>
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
                <span className="font-sans text-sm uppercase font-semibold text-ink-secondary tracking-wider">
                  {t('Tahap Coba', 'Free Exploration')}
                </span>
                <Badge variant="editorial">
                  {t(`${trialDurationHours} Jam`, `${trialDurationHours} Hours`)}
                </Badge>
              </div>
              <h2 className="font-sans text-xl font-bold text-ink mb-1.5">
                {t(`Free Trial (${trialDurationHours} Jam)`, `Free Trial (${trialDurationHours} Hours)`)}
              </h2>
              <p className="text-base text-ink-secondary mb-5 leading-relaxed">
                {t(
                  'Coba susun ide dan storyboard dengan kredit uji coba.',
                  'Trial access to explore script ideas and multi-scene storyboards.'
                )}
              </p>
              <div className="mb-6 tabular-nums">
                <span className="font-sans text-3xl font-bold text-ink">Rp 0</span>
                <span className="text-ink-secondary text-sm ml-1">
                  {t(`/ ${trialDurationHours} jam`, `/ ${trialDurationHours} hours`)}
                </span>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[#E5DFD3]">
                <p className="font-sans text-base font-bold text-ink-secondary">
                  {t('Termasuk:', 'Included:')}
                </p>
                {[
                  t(`${FREE_TRIAL_DEFAULT_CREDITS} kredit selama ${trialDurationHours} jam sejak uji coba aktif untuk akun yang memenuhi syarat`, `${FREE_TRIAL_DEFAULT_CREDITS} credits for ${trialDurationHours} hours from trial activation for eligible accounts`),
                  t('Asisten Prompt AI: 3 kategori, 24 jam, tanpa kredit Fixprom', 'AI Prompt Assistant: 3 categories for 24 hours, no Fixprom credits used'),
                  t('Akses katalog aktif sesuai saldo kredit','Access the active catalog with your credits'),
                  t('Ide pembuka dan alur naskah', 'Opening ideas and story beats'),
                  t('Akses Content Idea Studio & Generator JSON Terpadu', 'Access to Unified Content Idea & JSON Studio'),
                  t('Ekspor Storyboard JSON & Markdown', 'Storyboard JSON & Markdown export'),
                ].map((feat, i) => (
                  <div key={i} className="flex items-start gap-2 text-base font-medium leading-6 text-ink">
                    <Check className="w-4 h-4 text-[#1F6F4A] mt-0.5 shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <Button
              variant={isTrialActive ? 'ink' : 'editorial-secondary'}
              disabled={isPaidActive || (!isTrialActive && Boolean(user))}
              onClick={() => navigate(user ? '/studio' : promoPath('/signup', location.search) || '/signup')}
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
          <div id="plan-pro" tabIndex={-1} data-selected={offerCode ? eligible("pro") : plan === "pro"} className="scroll-mt-24 data-[selected=true]:ring-2 data-[selected=true]:ring-cinema-accent focus:outline-none rounded-xl bg-white border-2 border-ink p-6 sm:p-7 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-sans text-sm uppercase font-semibold text-cinema-accent tracking-wider">
                  {t('Kreator Aktif', 'Daily Creators')}
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-ink text-paper text-sm font-medium">
                  {t('Paling Populer', 'Most Popular')}
                </span>
              </div>
              <h2 className="font-sans text-2xl font-bold text-ink mb-1.5">Creator Pro</h2>
              {eligible("pro") && <p className="text-sm font-semibold text-[#164838] mb-2">{t("Voucher otomatis", "Automatic voucher")} · {offerCode}</p>}
              <p className="text-base text-ink-secondary mb-5 leading-relaxed">
                {t(
                  PRICING_PLANS.pro.description,
                  'Ideal for daily short-form creators producing on TikTok, Reels & Shorts.'
                )}
              </p>

              <div className="mb-6 tabular-nums">
                {billingCycle === 'monthly' ? (
                  <div>
                    {proMonthlyResolved.hasStrikethrough && (
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="text-sm text-ink-secondary line-through">
                          Rp {proMonthlyResolved.originalPrice.toLocaleString('id-ID')}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#FDF5ED] text-cinema-accent border border-[#EBCBA8] text-xs font-semibold">
                          {proMonthlyResolved.promoLabel || `-${proMonthlyResolved.promoDiscountPct}%`}
                        </span>
                      </div>
                    )}
                    <span className="font-sans text-3xl sm:text-4xl font-bold text-ink">
                      Rp {proMonthlyResolved.salePrice.toLocaleString('id-ID')}
                    </span>
                    <span className="text-ink-secondary text-sm ml-1">{t('/ bulan', '/ month')}</span>
                  </div>
                ) : (
                  <div>
                    {proYearlyResolved.hasStrikethrough && (
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="text-sm text-ink-secondary line-through">
                          Rp {proYearlyResolved.originalPrice.toLocaleString('id-ID')}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#FDF5ED] text-cinema-accent border border-[#EBCBA8] text-xs font-semibold">
                          {proYearlyResolved.promoLabel || `-${proYearlyResolved.promoDiscountPct}%`}
                        </span>
                      </div>
                    )}
                    <span className="font-sans text-3xl sm:text-4xl font-bold text-ink">
                      Rp {proYearlyResolved.salePrice.toLocaleString('id-ID')}
                    </span>
                    <span className="text-ink-secondary text-sm ml-1">{t('/ tahun', '/ year')}</span>
                    <p className="text-sm text-[#1F6F4A] mt-1 font-medium">
                      {yearlySavings > 0
                        ? t(
                            `~Rp ${Math.round(proYearlyResolved.salePrice / 12).toLocaleString('id-ID')}/bln (Hemat Rp ${yearlySavings.toLocaleString('id-ID')})`,
                            `~Rp ${Math.round(proYearlyResolved.salePrice / 12).toLocaleString('id-ID')}/mo (Save Rp ${yearlySavings.toLocaleString('id-ID')})`
                          )
                        : `~Rp ${Math.round(proYearlyResolved.salePrice / 12).toLocaleString('id-ID')}/bln`}
                    </p>
                  </div>
                )}
              </div>

              <PaidPlanBenefits />
              <div className="space-y-2.5 pt-4 border-t border-[#E5DFD3]">
                <p className="font-sans text-base font-bold text-ink">
                  {t('Semua Fitur Kreator:', 'Creator Features:')}
                </p>
                {[
                  t(`${proCredits} kredit per bulan · hingga ${Math.floor(proCredits / bundleCost)} paket storyboard bergambar`, `${proCredits} monthly credits · up to ${Math.floor(proCredits / bundleCost)} storyboard bundles`),
                  t(
                    `Akses ke seluruh ${activeCategoryCount} kategori konten`,
                    `All ${activeCategoryCount} Content Categories Unlocked`
                  ),
                  ...(displayAiToolCount ? [t(`${displayAiToolCount} alat gambar aktif`,`${displayAiToolCount} active image tools`)] : []),
                  ...(tools.some(tool=>tool.id==='product-packshot-studio-v3') ? [t('Simpan profil merek di Packshot Studio','Save a brand profile in Packshot Studio')] : []),
                  t('Developer API langsung dengan API Key (aturan kredit tetap berlaku)', 'Direct Developer API with API key (standard credit rates apply)'),
                  ...(connectEnabled ? [t('Fixprom Connect (ZIP): proxy pribadi, tanpa potong kredit AI', 'Fixprom Connect (ZIP): personal proxy, no AI credit deduction')] : []),
                  ...(BYOK_VIDEO_CONNECT_RELEASED && catalog?.byok ? [t('Hubungkan layanan video dengan kunci API sendiri', 'Connect video services with your own API key')] : []),
                ].map((feat, i) => (
                  <div key={i} className="flex items-start gap-2 text-base font-medium leading-6 text-ink">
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
              className="w-full tabular-nums whitespace-normal"
            >
              {billingCycle === 'yearly'
                ? t(
                    `Pilih Creator Pro (Rp ${Math.round(proYearlyResolved.salePrice / 1000)}rb/thn)`,
                    `Select Creator Pro (Rp ${Math.round(proYearlyResolved.salePrice / 1000)}k/yr)`
                  )
                : t(
                    `Pilih Creator Pro (Rp ${Math.round(proMonthlyResolved.salePrice / 1000)}rb/bln)`,
                    `Select Creator Pro (Rp ${Math.round(proMonthlyResolved.salePrice / 1000)}k/mo)`
                  )}
            </Button>
          </div>

          {/* Tier 3: Studio Business */}
          <div id="plan-studio" tabIndex={-1} data-selected={offerCode ? eligible("studio") : plan === "studio"} className="scroll-mt-24 data-[selected=true]:ring-2 data-[selected=true]:ring-cinema-accent focus:outline-none rounded-xl bg-white border border-paper-line p-6 sm:p-7 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-sans text-sm uppercase font-semibold text-[#1F6F4A] tracking-wider">
                  {t('Brand & Agensi', 'Brands & Agencies')}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#EBF5F0] text-[#1F6F4A] border border-[#C6E4D4] text-sm font-sans font-semibold tabular-nums">
                  {studioCredits.toLocaleString("id-ID")} Kredit
                </span>
              </div>
              <h2 className="font-sans text-2xl font-bold text-ink mb-1.5">Studio Business</h2>
              {eligible("studio") && <p className="text-sm font-semibold text-[#164838] mb-2">{t("Voucher otomatis", "Automatic voucher")} · {offerCode}</p>}
              <p className="text-base text-ink-secondary mb-5 leading-relaxed">
                {t(
                  PRICING_PLANS.studio.description,
                  'Built for e-commerce brands, product catalogs, and high-volume creative teams.'
                )}
              </p>

              <div className="mb-6 tabular-nums">
                {billingCycle === 'monthly' ? (
                  <div>
                    {studioMonthlyResolved.hasStrikethrough && (
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="text-sm text-ink-secondary line-through">
                          Rp {studioMonthlyResolved.originalPrice.toLocaleString('id-ID')}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#EBF5F0] text-[#1F6F4A] border border-[#C6E4D4] text-xs font-semibold">
                          {studioMonthlyResolved.promoLabel || `-${studioMonthlyResolved.promoDiscountPct}%`}
                        </span>
                      </div>
                    )}
                    <span className="font-sans text-3xl sm:text-4xl font-bold text-ink">
                      Rp {studioMonthlyResolved.salePrice.toLocaleString('id-ID')}
                    </span>
                    <span className="text-ink-secondary text-sm ml-1">{t('/ bulan', '/ month')}</span>
                  </div>
                ) : (
                  <div>
                    {studioYearlyResolved.hasStrikethrough && (
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="text-sm text-ink-secondary line-through">
                          Rp {studioYearlyResolved.originalPrice.toLocaleString('id-ID')}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#EBF5F0] text-[#1F6F4A] border border-[#C6E4D4] text-xs font-semibold">
                          {studioYearlyResolved.promoLabel || `-${studioYearlyResolved.promoDiscountPct}%`}
                        </span>
                      </div>
                    )}
                    <span className="font-sans text-3xl sm:text-4xl font-bold text-ink">
                      Rp {studioYearlyResolved.salePrice.toLocaleString('id-ID')}
                    </span>
                    <span className="text-ink-secondary text-sm ml-1">{t('/ tahun', '/ year')}</span>
                    <p className="text-sm text-[#1F6F4A] mt-1 font-medium">
                      {studioYearlySavings > 0
                        ? t(
                            `~Rp ${Math.round(studioYearlyResolved.salePrice / 12).toLocaleString('id-ID')}/bln (Hemat Rp ${studioYearlySavings.toLocaleString('id-ID')})`,
                            `~Rp ${Math.round(studioYearlyResolved.salePrice / 12).toLocaleString('id-ID')}/mo (Save Rp ${studioYearlySavings.toLocaleString('id-ID')})`
                          )
                        : `~Rp ${Math.round(studioYearlyResolved.salePrice / 12).toLocaleString('id-ID')}/bln`}
                    </p>
                  </div>
                )}
              </div>

              <PaidPlanBenefits />
              <div className="space-y-2.5 pt-4 border-t border-[#E5DFD3]">
                <p className="font-sans text-base font-bold text-[#1F6F4A]">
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
                  t('Developer API langsung dengan API Key (aturan kredit tetap berlaku)', 'Direct Developer API with API key (standard credit rates apply)'),
                  ...(connectEnabled ? [t('Fixprom Connect (ZIP): proxy pribadi, tanpa potong kredit AI', 'Fixprom Connect (ZIP): personal proxy, no AI credit deduction')] : []),
                  t(
                    'Jalur Dukungan Prioritas Studio Business di Pusat Bantuan',
                    'Dedicated Studio Business Priority Support Queue'
                  ),
                ].map((feat, i) => (
                  <div key={i} className="flex items-start gap-2 text-base font-medium leading-6 text-ink">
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
              className="w-full tabular-nums whitespace-normal"
            >
              {billingCycle === 'yearly'
                ? t(
                    `Pilih Studio Business (Rp ${(studioYearlyResolved.salePrice / 1000000).toFixed(2)}jt/thn)`,
                    'Select Studio Business'
                  )
                : t(
                    `Pilih Studio Business (Rp ${Math.round(studioMonthlyResolved.salePrice / 1000)}rb/bln)`,
                    'Select Studio Business'
                  )}
            </Button>
          </div>
        </div>

        <PlanUsageNote />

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
            {TOPUP_PACKAGES.map((pkg) => {
              const topupResolved = getTopUpResolved(pkg.id);
              return (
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
                  <div className="tabular-nums">
                    {topupResolved.hasStrikethrough && (
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <span className="text-xs text-ink-secondary line-through">
                          Rp {topupResolved.originalPrice.toLocaleString('id-ID')}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#FDF5ED] text-cinema-accent border border-[#EBCBA8] text-[11px] font-semibold">
                          {topupResolved.promoLabel || `-${topupResolved.promoDiscountPct}%`}
                        </span>
                      </div>
                    )}
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-2xl font-bold text-ink">
                        Rp {topupResolved.salePrice.toLocaleString('id-ID')}
                      </span>
                      <span className="text-xs text-ink-secondary">{t('/ sekali beli', '/ one-time')}</span>
                    </div>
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
                  className="w-full tabular-nums whitespace-normal"
                >
                  {t(
                    `Checkout ${pkg.name} (Rp ${Math.round(topupResolved.salePrice / 1000)}rb)`,
                    `Checkout ${pkg.credits} Credits (Rp ${Math.round(topupResolved.salePrice / 1000)}k)`
                  )}
                </Button>
              </div>
              );
            })}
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
            quoteId.current++;
            setIsProcessingDuitku(false);
            setIsCheckingVoucher(false);
            setIsCheckoutOpen(false);
            cancelActiveOrder();
          }}
          title={t('Metode Pembayaran & Checkout', 'Payment Method & Checkout')}
          surface="light"
        >
          <div className="space-y-5 text-sm">
            {isDuitkuEnabled && !manualDeadline && !isProcessingDuitku && (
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

            {isProcessingDuitku ? (
              <p role="status">{t('Menyiapkan tagihan…', 'Preparing invoice…')}</p>
            ) : isCheckingVoucher ? (
              <p role="status">{t('Memeriksa voucher dan total pembayaran…', 'Checking voucher and payment total…')}</p>
            ) : manualDeadline && (transferExpired || appliedVoucher?.accountId !== user?.id) ? (
              <p role="alert">{t('Tagihan sudah berakhir atau akun berubah. Jangan transfer. Jika sudah membayar, hubungi admin dengan nomor tagihan ', 'This invoice expired or your account changed. Do not transfer. If paid, contact support with invoice ')}{currentOrder.invoiceNumber}</p>
            ) : appliedVoucher && !manualDeadline && ((appliedVoucher.automatic && expired) || appliedVoucher.accountId !== user?.id) ? (
              <div className="space-y-3">
                <p role="alert">{t('Promo sudah berakhir atau akun berubah.', 'The offer ended or your account changed.')}</p>
                <Button variant="editorial-secondary" onClick={handleRemoveVoucher}>{t('Lihat harga tanpa voucher', 'Review price without voucher')}</Button>
              </div>
            ) : autoFailed ? (
              <div className="space-y-3">
                <p role="alert">{voucherError}</p>
                <Button variant="ink" onClick={() => handleApplyVoucher(voucherInput, currentOrder)}>{t('Coba lagi', 'Try again')}</Button>
                <Button variant="editorial-secondary" onClick={handleRemoveVoucher}>{t('Lihat harga tanpa voucher', 'Review price without voucher')}</Button>
              </div>
            ) : checkoutMode === 'duitku' && isDuitkuEnabled ? (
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

                  {activeResolvedPrice.hasStrikethrough && (
                    <div className="flex justify-between items-center text-xs text-ink-secondary">
                      <span>{t('Harga Normal:', 'Original Price:')}</span>
                      <span className="line-through">
                        Rp {activeResolvedPrice.originalPrice.toLocaleString('id-ID')}
                      </span>
                    </div>
                  )}

                  {activeResolvedPrice.promoDiscountAmount > 0 && (
                    <div className="flex justify-between items-center text-xs text-[#1F6F4A]">
                      <span>{activeResolvedPrice.promoLabel || t('Diskon Promo:', 'Promo Discount:')}</span>
                      <span className="font-semibold">
                        −Rp {activeResolvedPrice.promoDiscountAmount.toLocaleString('id-ID')}
                      </span>
                    </div>
                  )}

                  {appliedVoucher && appliedVoucher.voucherDiscountAmount > 0 && (
                    <div className="flex justify-between items-center text-xs text-[#1F6F4A]">
                      <span>
                        {t('Voucher', 'Voucher')} <span className="font-mono font-bold">{appliedVoucher.code}</span>:
                      </span>
                      <span className="font-semibold">
                        −Rp {appliedVoucher.voucherDiscountAmount.toLocaleString('id-ID')}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-sm pt-1 font-bold">
                    <span className="text-ink">{t('Total Pembayaran:', 'Total Amount:')}</span>
                    <span className="text-cinema-accent text-lg font-mono">
                      Rp {activeFinalPayableAmount.toLocaleString('id-ID')}
                    </span>
                  </div>

                  {/* Voucher Input */}
                  <div className="pt-2.5 border-t border-[#E5DFD3] space-y-1.5">
                    <label className="text-xs font-semibold text-ink block">
                      {t('Kode Voucher Promo (opsional)', 'Promo Voucher Code (optional)')}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={voucherInput}
                        onChange={(e) => setVoucherInput(normalizePromoCode(e.target.value))}
                        placeholder="HEMAT20"
                        disabled={isCheckingVoucher || Boolean(appliedVoucher)}
                        className="flex-1 h-9 px-3 rounded-lg bg-white border border-paper-line text-xs font-mono uppercase text-ink placeholder:text-ink-secondary/60 focus:outline-none focus:border-ink"
                      />
                      {appliedVoucher ? (
                        <Button variant="editorial-secondary" size="sm" onClick={handleRemoveVoucher}>
                          {t('Hapus', 'Remove')}
                        </Button>
                      ) : (
                        <Button
                          variant="ink"
                          size="sm"
                          loading={isCheckingVoucher}
                          onClick={() => handleApplyVoucher()}
                        >
                          {t('Terapkan', 'Apply')}
                        </Button>
                      )}
                    </div>
                    {(!user || user.is_anonymous) && <NavLink className="underline text-xs" to={loginPath}>Masuk untuk memakai voucher</NavLink>}
                    {voucherError && (
                      <p className="text-[11px] text-[#B91C1C] font-medium">{voucherError}</p>
                    )}
                    {promoBanners.length > 0 && !appliedVoucher && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {promoBanners.slice(0, 2).map((b) => (
                          <button
                            key={b.code}
                            type="button"
                            onClick={() => handleApplyVoucher(b.code)}
                            className="text-[11px] px-2 py-0.5 rounded bg-[#FDF5ED] text-cinema-accent border border-[#EBCBA8] font-mono font-semibold hover:bg-[#fae8d4] cursor-pointer"
                          >
                            {t('Pakai', 'Use')} {b.code}
                          </button>
                        ))}
                      </div>
                    )}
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
                    disabled={Boolean(appliedVoucher)}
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
                  {appliedVoucher && <p>{t('Kuota dipesan saat tagihan dibuat. Untuk melanjutkan, gunakan akun, paket, voucher, dan metode yang sama.', 'Your voucher is reserved when invoiced. Use the same account, plan, voucher and method to resume.')}</p>}
                  <Button
                    variant="ink"
                    size="lg"
                    className="w-full"
                    loading={isProcessingDuitku}
                    onClick={() => requestPayment()}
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
            ) : appliedVoucher && !manualDeadline ? (
              <div className="space-y-4">
                <p className="font-semibold">{appliedVoucher.code} · Rp{activeFinalPayableAmount.toLocaleString('id-ID')} {t('+ kode unik', '+ transfer code')}</p>
                <p>{t('Pesan kuota untuk transfer manual selama 24 jam. Setelah dipesan, gunakan metode dan paket yang sama. Total transfer dan nomor tagihan akan muncul setelah reservasi berhasil.', 'Reserve this voucher for manual transfer for 24 hours. Use the same method and plan to resume. The final amount and invoice will appear after reservation.')}</p>
                {duitkuError && <p role="alert" className="text-red-800">{duitkuError}</p>}
                <Button variant="ink" className="w-full" onClick={() => requestPayment(true)}>{t('Pesan kuota dan lihat instruksi transfer', 'Reserve and view transfer instructions')}</Button>
                <Button variant="editorial-secondary" onClick={handleRemoveVoucher}>{t('Hapus voucher', 'Remove voucher')}</Button>
              </div>
            ) : (
              <div className="space-y-5">
                {manualDeadline && <p role="status" className="rounded-lg p-3 bg-emerald-50 text-emerald-900">
                  {t('Kuota dipesan. Transfer dan kirim bukti sebelum ', 'Reserved. Transfer and send proof by ')}
                  {new Date(manualDeadline).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB.
                </p>}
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
                    <span className="text-ink">Rp {(appliedVoucher?.salePrice ?? currentOrder.amount).toLocaleString('id-ID')}</span>
                  </div>
                  {appliedVoucher && (
                    <div className="flex justify-between items-center text-xs text-[#1F6F4A]">
                      <span>
                        {t('Total diskon termasuk voucher', 'Total savings including voucher')}{' '}
                        <span className="font-mono font-bold">{appliedVoucher.code}</span>
                      </span>
                      <span className="font-semibold">
                        −Rp {appliedVoucher.voucherDiscountAmount.toLocaleString('id-ID')}
                      </span>
                    </div>
                  )}
                  {!manualDeadline && <div className="pt-2 border-t border-[#E5DFD3] space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={voucherInput}
                        onChange={(e) => setVoucherInput(normalizePromoCode(e.target.value))}
                        placeholder="KODE VOUCHER"
                        disabled={isCheckingVoucher || Boolean(appliedVoucher)}
                        className="flex-1 h-8 px-2.5 rounded-lg bg-white border border-paper-line text-xs font-mono uppercase text-ink placeholder:text-ink-secondary/60 focus:outline-none focus:border-ink"
                      />
                      {appliedVoucher ? (
                        <Button variant="editorial-secondary" size="sm" onClick={handleRemoveVoucher}>
                          {t('Hapus', 'Remove')}
                        </Button>
                      ) : (
                        <Button
                          variant="ink"
                          size="sm"
                          loading={isCheckingVoucher}
                          onClick={() => handleApplyVoucher()}
                        >
                          {t('Pakai', 'Apply')}
                        </Button>
                      )}
                    </div>
                    {(!user || user.is_anonymous) && <NavLink className="underline text-xs" to={loginPath}>Masuk untuk memakai voucher</NavLink>}
                    {voucherError && (
                      <p className="text-[11px] text-[#B91C1C] font-medium">{voucherError}</p>
                    )}
                  </div>}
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
                      href={`${generateWhatsAppLink(currentOrder)}${
                        appliedVoucher
                          ? encodeURIComponent(
                              `\nKode Voucher: ${appliedVoucher.code} (Hemat Rp ${appliedVoucher.voucherDiscountAmount.toLocaleString('id-ID')})`
                            )
                          : ''
                      }`}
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
                        `Halo Admin Fixprom,\n\nSaya telah melakukan transfer pembayaran:\n- Nomor Invoice: ${currentOrder.invoiceNumber}\n- Paket: ${currentOrder.planTier.toUpperCase()}\n${appliedVoucher ? `- Voucher: ${appliedVoucher.code} (Diskon Rp ${appliedVoucher.voucherDiscountAmount.toLocaleString('id-ID')})\n` : ''}- Total Tagihan: Rp ${currentOrder.totalAmount.toLocaleString('id-ID')}\n- Metode: ${currentOrder.paymentMethod.toUpperCase()}\n\nBerikut bukti transfer saya lampirkan. Mohon bantuannya untuk mengaktifkan akun. Terima kasih!`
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
