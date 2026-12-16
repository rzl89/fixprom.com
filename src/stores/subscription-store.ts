import { create } from 'zustand';
import type { PlanTier, BillingCycle, PaymentMethodType, SubscriptionOrder, UserSubscription, TopUpPackage } from '@/types';
import { useAdminStore, getAdminAuthHeaders } from './admin-store';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface ManualActivationRecord {
  id: string;
  emailOrUserId: string;
  planTier: PlanTier;
  status: 'active' | 'expired' | 'revoked';
  activatedAt: string;
  expiresAt: string;
  durationLabel: string;
  notes?: string;
}

export interface BankAccountInfo {
  id: PaymentMethodType;
  name: string;
  accountNumber: string;
  accountHolder: string;
  icon: string;
  instructions: string[];
  category?: 'bank' | 'qris' | 'ewallet' | 'other';
  isActive?: boolean;
  qrImageUrl?: string;
  nmid?: string;
}

export const PAYMENT_ACCOUNTS: BankAccountInfo[] = [
  {
    id: 'bca',
    name: 'BCA (Bank Central Asia)',
    accountNumber: (import.meta.env.VITE_PAYMENT_BCA_NO as string) || '8290-8812-9901',
    accountHolder: (import.meta.env.VITE_PAYMENT_BCA_HOLDER as string) || 'FIXPROM OFFICIAL',
    icon: '🏦',
    instructions: [
      'Buka BCA mobile atau myBCA.',
      'Pilih m-Transfer > Antar Rekening.',
      'Masukkan nomor rekening dan nominal transfer TEPAT beserta 3 digit kode unik.',
      'Simpan bukti transfer / struk untuk konfirmasi.',
    ],
  },
  {
    id: 'mandiri',
    name: 'Bank Mandiri',
    accountNumber: (import.meta.env.VITE_PAYMENT_MANDIRI_NO as string) || '1370-0199-8821-2',
    accountHolder: (import.meta.env.VITE_PAYMENT_MANDIRI_HOLDER as string) || 'FIXPROM OFFICIAL',
    icon: '🏦',
    instructions: [
      'Buka Livin\' by Mandiri.',
      'Pilih Transfer Rupiah > Rekening Mandiri.',
      'Masukkan nominal transfer TEPAT beserta 3 digit kode unik.',
      'Simpan screenshot resi transaksi.',
    ],
  },
  {
    id: 'qris',
    name: 'QRIS DANA Bisnis (Semua Bank & E-Wallet)',
    accountNumber: (import.meta.env.VITE_PAYMENT_QRIS_NMID as string) || 'NMID: ID1026641496116',
    accountHolder: (import.meta.env.VITE_PAYMENT_QRIS_HOLDER as string) || 'Fixprom, Service',
    icon: '📱',
    category: 'qris',
    isActive: true,
    qrImageUrl: '/qris-fixprom.jpg',
    nmid: 'ID1026641496116',
    instructions: [
      'Buka aplikasi e-wallet (DANA, GoPay, OVO, ShopeePay) atau mobile banking pilihan Anda.',
      'Pindai (Scan) QRIS di layar atau simpan gambar QRIS ke Galeri HP Anda.',
      'Pastikan nama merchant tertera: "Fixprom, Service" (NMID: ID1026641496116).',
      'Input nominal transfer TEPAT beserta 3 digit kode unik.',
      'Simpan bukti transfer / struk pembayaran untuk konfirmasi.',
    ],
  },
  {
    id: 'dana',
    name: 'DANA / GoPay E-Wallet',
    accountNumber: (import.meta.env.VITE_PAYMENT_DANA_NO as string) || '',
    accountHolder: (import.meta.env.VITE_PAYMENT_DANA_HOLDER as string) || 'FIXPROM OFFICIAL',
    icon: '💳',
    instructions: [
      'Buka aplikasi DANA atau GoPay.',
      'Kirim uang ke nomor HP di atas.',
      'Pastikan nama penerima sesuai sebelum konfirmasi PIN.',
      'Screenshot bukti transfer berhasil.',
    ],
  },
];

export function getPaymentAccounts(): BankAccountInfo[] {
  try {
    const admin = useAdminStore.getState().settings;
    if (admin.customPaymentMethods && Array.isArray(admin.customPaymentMethods) && admin.customPaymentMethods.length > 0) {
      return admin.customPaymentMethods;
    }
    return [
      {
        id: 'bca',
        name: 'BCA (Bank Central Asia)',
        accountNumber: admin.bcaNumber || '8290-8812-9901',
        accountHolder: admin.bcaHolder || 'FIXPROM OFFICIAL',
        icon: '🏦',
        category: 'bank',
        isActive: true,
        instructions: [
          'Buka BCA mobile atau myBCA.',
          'Pilih m-Transfer > Antar Rekening.',
          'Masukkan nomor rekening dan nominal transfer TEPAT beserta 3 digit kode unik.',
          'Simpan bukti transfer / struk untuk konfirmasi.',
        ],
      },
      {
        id: 'mandiri',
        name: 'Bank Mandiri',
        accountNumber: admin.mandiriNumber || '1370-0199-8821-2',
        accountHolder: admin.mandiriHolder || 'FIXPROM OFFICIAL',
        icon: '🏦',
        category: 'bank',
        isActive: true,
        instructions: [
          'Buka Livin\' by Mandiri.',
          'Pilih Transfer Rupiah > Rekening Mandiri.',
          'Masukkan nominal transfer TEPAT beserta 3 digit kode unik.',
          'Simpan screenshot resi transaksi.',
        ],
      },
      {
        id: 'qris',
        name: 'QRIS DANA Bisnis (Semua Bank & E-Wallet)',
        accountNumber: admin.qrisNmid || 'NMID: ID1026641496116',
        accountHolder: admin.qrisHolder || 'Fixprom, Service',
        icon: '📱',
        category: 'qris',
        isActive: true,
        qrImageUrl: '/qris-fixprom.jpg',
        nmid: 'ID1026641496116',
        instructions: [
          'Buka aplikasi e-wallet (DANA, GoPay, OVO, ShopeePay) atau mobile banking pilihan Anda.',
          'Pindai (Scan) QRIS di layar atau simpan gambar QRIS ke Galeri HP Anda.',
          'Pastikan nama merchant tertera: "Fixprom, Service" (NMID: ID1026641496116).',
          'Input nominal transfer TEPAT beserta 3 digit kode unik.',
          'Simpan bukti transfer / struk pembayaran untuk konfirmasi.',
        ],
      },
      {
        id: 'dana',
        name: 'DANA / GoPay E-Wallet',
        accountNumber: admin.danaNumber || '',
        accountHolder: admin.danaHolder || 'FIXPROM OFFICIAL',
        icon: '💳',
        category: 'ewallet',
        isActive: true,
        instructions: [
          'Buka aplikasi DANA atau GoPay.',
          'Kirim uang ke nomor HP di atas.',
          'Pastikan nama penerima sesuai sebelum konfirmasi PIN.',
          'Screenshot bukti transfer berhasil.',
        ],
      },
    ];
  } catch {
    return PAYMENT_ACCOUNTS;
  }
}

export const FREE_TRIAL_DEFAULT_CREDITS = 25;

export const FREE_TRIAL_ALLOWED_CATEGORY_IDS = [
  'time-travel',
  'stickman',
  'relatable-animated',
] as const;

export const FREE_TRIAL_MAX_STORYBOARD_GENERATIONS = 3;

export function isPaidTier(tier?: string | null): boolean {
  return tier === 'pro' || tier === 'studio';
}

export function isActiveFreeTrial(
  subscription?: Pick<UserSubscription, 'tier' | 'status' | 'trialEndsAt' | 'creditsBalance'> | null
): boolean {
  if (!subscription || isPaidTier(subscription.tier)) return false;
  if (subscription.status === 'expired') return false;
  const trialEndsMs = subscription.trialEndsAt ? new Date(subscription.trialEndsAt).getTime() : 0;
  return trialEndsMs > Date.now() && (subscription.creditsBalance ?? 0) > 0;
}

export function canAccessVisualTools(
  subscription?: Pick<UserSubscription, 'tier' | 'status' | 'trialEndsAt' | 'creditsBalance'> | null
): boolean {
  return isPaidTier(subscription?.tier) || isActiveFreeTrial(subscription);
}

export function defaultCreditsForTier(tier?: string | null): number {
  if (tier === 'studio') return 1000;
  if (tier === 'pro') return 350;
  return FREE_TRIAL_DEFAULT_CREDITS;
}

export const PRICING_PLANS = {
  trial: {
    name: 'Free Trial (24 Jam)',
    monthlyPrice: 0,
    yearlyPrice: 0,
    description: 'Akses uji coba 24 jam penuh dengan 25 Kredit AI untuk mencoba semua kategori, storyboard, dan tools gambar.',
    features: [
      'Alokasi 25 Kredit AI berlaku 24 jam sejak pendaftaran',
      'Semua Kategori Konten Terbuka Penuh (24 Kategori)',
      'Akses AI Image Tools, Image-to-Prompt & Render Gambar Storyboard selama kredit tersedia',
      'Generator ide hook 1–3 detik & story beats',
      'Akses Content Idea Studio & Generator JSON Terpadu',
      'Ekspor Storyboard JSON & Markdown',
      'Masa aktif 24 jam sejak pendaftaran',
    ],
  },
  pro: {
    name: 'Creator Pro',
    monthlyPrice: 69000,
    yearlyPrice: 599000,
    popular: true,
    description: 'Pilihan utama kreator harian untuk produksi konten TikTok, Reels & YouTube Shorts.',
    features: [
      '350 Kredit AI / bulan (hingga ~23 paket Storyboard + Gambar Visual otomatis atau foto studio)',
      'Semua Kategori Konten Terbuka Penuh',
      'AI Image Tools (77 Tools dalam 6 Kategori — termasuk Product Advertising Storyboard, Character Turnaround, Outfit 3QV & Packshot)',
      '1 Brand Style Profile Tersimpan di Packshot Studio',
      'Integrasi Plugin MCP ke ChatGPT, Claude & Gemini + API Key',
      'Konektor BYOK 11 Engine Video AI & Ekspor JSON/Markdown',
      'Trend Radar Studio & opsi Top-Up Kredit kapan saja',
    ],
  },
  studio: {
    name: 'Studio Business',
    monthlyPrice: 149000,
    yearlyPrice: 1290000,
    popular: false,
    description: 'Dirancang untuk brand UMKM, katalog toko online, dan tim agensi berkapasitas tinggi.',
    features: [
      '1.000 Kredit AI / bulan (hingga ~66 paket Storyboard + Gambar Visual otomatis atau foto studio)',
      'Seluruh fitur Creator Pro + lebih hemat ~25% per kredit',
      'Multi-Brand Style Profile tanpa batas untuk katalog multi-produk & klien',
      'Akses penuh Katalog Fashion 3QV, Packshot + Vision QA & 80 AI Image Tools',
      'Akses penuh API Key & MCP Server (ChatGPT, Claude, Gemini & REST API)',
      'Jalur Dukungan Prioritas Studio Business di Pusat Bantuan',
    ],
  },
};

export const TOPUP_PACKAGES: TopUpPackage[] = [
  {
    id: 'topup_100',
    name: 'Booster Mini (100 Kredit)',
    credits: 100,
    price: 25000,
    description: 'Cukup untuk hingga ~6 paket Storyboard + Gambar Visual otomatis atau foto studio.',
  },
  {
    id: 'topup_300',
    name: 'Booster Pro (300 Kredit)',
    credits: 300,
    price: 65000,
    popular: true,
    description: 'Lebih hemat untuk tambahan produksi hingga ~20 paket Storyboard + Gambar Visual otomatis.',
  },
];

export interface TokenAuditLog {
  id: string;
  timestamp: string;
  actionName: string;
  creditsDeducted: number;
  balanceAfter: number;
  wordCount?: number;
  isExtended?: boolean;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export function calculateActionCredits(
  action:
    | 'generate_ideas'
    | 'enhance_idea'
    | 'generate_time_travel_locations'
    | 'generate_storyboard'
    | 'generate_storyboard_bundle'
    | 'regenerate_storyboard'
    | 'regenerate_storyboard_bundle'
    | 'regenerate_single_scene'
    | 'vision_analyze'
    | 'fashion_3qv_medium'
    | 'fashion_3qv_high'
    | 'packshot_medium'
    | 'packshot_high'
    | 'packshot_qa'
    | 'character_turnaround_canon'
    | 'character_turnaround_medium'
    | 'character_turnaround_high'
    | 'nano_banana_medium'
    | 'nano_banana_high'
    | 'image_to_prompt_standard'
    | 'image_to_prompt_cinema_pro'
    | 'storyboard_render_medium',
  inputWordCount = 0,
  options?: { hasVisionImages?: boolean }
): {
  baseCost: number;
  extraCredits: number;
  visionCredits: number;
  totalCost: number;
  isExtended: boolean;
  wordCount: number;
} {
  const baseCosts: Record<string, number> = {
    generate_ideas: 1,
    enhance_idea: 1,
    generate_time_travel_locations: 1,
    generate_storyboard: 3,
    generate_storyboard_bundle: 15,
    regenerate_storyboard: 3,
    regenerate_storyboard_bundle: 15,
    regenerate_single_scene: 1,
    vision_analyze: 1,
    fashion_3qv_medium: 15,
    fashion_3qv_high: 40,
    packshot_medium: 15,
    packshot_high: 40,
    packshot_qa: 4,
    character_turnaround_canon: 1,
    character_turnaround_medium: 15,
    character_turnaround_high: 40,
    nano_banana_medium: 15,
    nano_banana_high: 40,
    image_to_prompt_standard: 1,
    image_to_prompt_cinema_pro: 2,
    storyboard_render_medium: 15,
  };

  const baseCost = baseCosts[action] ?? 1;
  const isExtended = inputWordCount > 1000;
  // Setiap 500 kata di atas 1000 kata dikenakan +1 kredit tambahan
  const extraCredits = isExtended ? Math.ceil((inputWordCount - 1000) / 500) : 0;
  // Bundel 15 Kredit (Pro/Studio) sudah all-inclusive untuk kunci foto model/produk; +1 Vision hanya pada aksi teks terpisah
  const isAllInclusiveBundle =
    action === 'generate_storyboard_bundle' ||
    action === 'regenerate_storyboard_bundle' ||
    action === 'storyboard_render_medium' ||
    action === 'vision_analyze';
  const visionCredits = options?.hasVisionImages && !isAllInclusiveBundle ? 1 : 0;
  const totalCost = baseCost + extraCredits + visionCredits;

  return {
    baseCost,
    extraCredits,
    visionCredits,
    totalCost,
    isExtended,
    wordCount: inputWordCount,
  };
}

interface SubscriptionState {
  subscription: UserSubscription;
  isSyncingProfile: boolean;
  syncedUserId: string | null;
  orders: SubscriptionOrder[];
  activeOrder: SubscriptionOrder | null;
  adminWhatsApp: string;
  storyboardGenerationsCount: number;
  manualActivations: ManualActivationRecord[];
  auditLogs: TokenAuditLog[];

  // Actions
  setProfileSyncing: (syncing: boolean) => void;
  resetSubscriptionOnSignOut: () => void;
  initializeTrial: () => void;
  createOrder: (planTier: PlanTier, billingCycle: BillingCycle, paymentMethod: PaymentMethodType) => SubscriptionOrder;
  generateWhatsAppLink: (order: SubscriptionOrder) => string;
  cancelActiveOrder: () => void;
  manualUpgradeTier: (tier: PlanTier, expiresAt?: string) => void;
  getRemainingTrialHours: () => number;
  isFeatureAccessible: (feature: 'basic' | 'pro' | 'byok') => boolean;
  incrementStoryboardCount: () => void;
  canGenerateStoryboard: () => boolean;
  isCategoryAccessible: (categoryId: string) => boolean;
  isByokAccessible: () => boolean;
  deductCredits: (
    amount: number,
    actionName: string,
    metadata?: {
      wordCount?: number;
      promptTokens?: number;
      completionTokens?: number;
      totalTokens?: number;
      isExtended?: boolean;
    }
  ) => Promise<{ success: boolean; balance: number; error?: string }>;
  syncCreditsBalance: (newBalance: number, actionName?: string, creditsDeducted?: number) => void;
  hasSufficientCredits: (required: number) => boolean;
  activateUserSubscription: (
    emailOrUserId: string,
    planTier: PlanTier,
    expiresAt: string,
    durationLabel: string,
    notes?: string
  ) => Promise<{ success: boolean; message: string }>;
  deactivateUserSubscription: (idOrEmail: string) => Promise<{ success: boolean; message: string }>;
  syncSubscriptionWithProfile: (userId?: string, userEmail?: string) => Promise<void>;
  listUserProfilesFromSupabase: (searchQuery?: string) => Promise<Array<{
    id: string;
    email: string;
    plan_tier: string;
    subscription_status: string;
    credits_balance: number;
    subscription_expires_at: string | null;
    created_at: string;
  }>>;
}

const STORAGE_KEY = 'fixprom_subscription_store';

function loadInitialState(): {
  subscription: UserSubscription;
  orders: SubscriptionOrder[];
  storyboardGenerationsCount: number;
  manualActivations: ManualActivationRecord[];
  auditLogs: TokenAuditLog[];
} {
  // Check if device previously claimed trial via persistent cookie
  const isTrialUsedOnDevice =
    typeof document !== 'undefined' &&
    document.cookie.includes('__fixprom_trial_claimed=1');

  const defaultSub: UserSubscription = {
    tier: 'free',
    status: isTrialUsedOnDevice ? 'expired' : 'trial',
    trialStartedAt: new Date().toISOString(),
    trialEndsAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    creditsBalance: isTrialUsedOnDevice ? 0 : FREE_TRIAL_DEFAULT_CREDITS,
  };

  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return { subscription: defaultSub, orders: [], storyboardGenerationsCount: 0, manualActivations: [], auditLogs: [] };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { subscription: defaultSub, orders: [], storyboardGenerationsCount: 0, manualActivations: [], auditLogs: [] };
    const parsed = JSON.parse(raw);
    const loadedSub = parsed.subscription || defaultSub;

    // If device is flagged as trial used and sub is still unverified free trial, enforce 0 credits
    if (isTrialUsedOnDevice && loadedSub.tier === 'free' && loadedSub.status === 'trial') {
      loadedSub.creditsBalance = 0;
      loadedSub.status = 'expired';
    }

    return {
      subscription: loadedSub,
      orders: parsed.orders || [],
      storyboardGenerationsCount: Number(parsed.storyboardGenerationsCount) || 0,
      manualActivations: parsed.manualActivations || [],
      auditLogs: parsed.auditLogs || [],
    };
  } catch {
    return { subscription: defaultSub, orders: [], storyboardGenerationsCount: 0, manualActivations: [], auditLogs: [] };
  }
}

function saveState(state: {
  subscription: UserSubscription;
  orders: SubscriptionOrder[];
  storyboardGenerationsCount?: number;
  manualActivations?: ManualActivationRecord[];
  auditLogs?: TokenAuditLog[];
}) {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Failed to save subscription state', e);
    }
  }
}

const initial = loadInitialState();

let lastServerSyncedAction: { actionName: string; timestamp: number; balance: number } | null = null;

export const useSubscriptionStore = create<SubscriptionState>((set, get) => ({
  subscription: initial.subscription,
  isSyncingProfile: false,
  syncedUserId: null,
  orders: initial.orders,
  activeOrder: null,
  adminWhatsApp: (import.meta.env.VITE_ADMIN_WHATSAPP as string) || '', // Nomor WhatsApp konfirmasi admin
  storyboardGenerationsCount: initial.storyboardGenerationsCount,
  manualActivations: initial.manualActivations,
  auditLogs: initial.auditLogs || [],

  setProfileSyncing: (syncing: boolean) => {
    set({ isSyncingProfile: syncing });
  },

  resetSubscriptionOnSignOut: () => {
    lastServerSyncedAction = null;
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore storage restrictions
      }
    }
    const fresh = loadInitialState();
    set({
      subscription: fresh.subscription,
      isSyncingProfile: false,
      syncedUserId: null,
      orders: [],
      activeOrder: null,
      storyboardGenerationsCount: 0,
      manualActivations: [],
      auditLogs: [],
    });
  },

  initializeTrial: () => {
    const current = get().subscription;
    if (!current.trialStartedAt) {
      const now = Date.now();
      let trialHours = 24;
      try {
        trialHours = Math.max(1, Number(useAdminStore.getState().settings.trialDurationHours) || 24);
      } catch {
        // fallback to 24h
      }
      const newSub: UserSubscription = {
        tier: 'free',
        status: 'trial',
        trialStartedAt: new Date(now).toISOString(),
        trialEndsAt: new Date(now + trialHours * 60 * 60 * 1000).toISOString(),
        creditsBalance: FREE_TRIAL_DEFAULT_CREDITS,
      };
      set({ subscription: newSub });
      saveState({
        subscription: newSub,
        orders: get().orders,
        storyboardGenerationsCount: get().storyboardGenerationsCount,
      });
    }
  },

  createOrder: (planTier, billingCycle, paymentMethod) => {
    const isStudio = planTier === 'studio';
    let basePrice = isStudio
      ? billingCycle === 'yearly'
        ? PRICING_PLANS.studio.yearlyPrice
        : PRICING_PLANS.studio.monthlyPrice
      : billingCycle === 'yearly'
        ? PRICING_PLANS.pro.yearlyPrice
        : PRICING_PLANS.pro.monthlyPrice;

    try {
      const admin = useAdminStore.getState().settings;
      if (admin) {
        if (isStudio) {
          basePrice =
            billingCycle === 'yearly'
              ? admin.studioPriceYearly || PRICING_PLANS.studio.yearlyPrice
              : admin.studioPriceMonthly || PRICING_PLANS.studio.monthlyPrice;
        } else {
          basePrice = billingCycle === 'yearly' ? admin.proPriceYearly : admin.proPriceMonthly;
        }
      }
    } catch {
      // fallback to static pricing
    }

    // Generate 3 digit unique code (e.g. 100 - 999) for easy transfer verification
    const uniqueCode = Math.floor(Math.random() * 899) + 100;
    const totalAmount = basePrice + uniqueCode;

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomId = Math.random().toString(36).substring(2, 6).toUpperCase();
    const invoiceNumber = `TF-INV-${dateStr}-${randomId}`;

    const newOrder: SubscriptionOrder = {
      invoiceNumber,
      planTier,
      billingCycle,
      amount: basePrice,
      uniqueCode,
      totalAmount,
      paymentMethod,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    const newOrders = [newOrder, ...get().orders];
    set({
      orders: newOrders,
      activeOrder: newOrder,
    });
    saveState({
      subscription: get().subscription,
      orders: newOrders,
      storyboardGenerationsCount: get().storyboardGenerationsCount,
    });

    return newOrder;
  },

  generateWhatsAppLink: (order) => {
    let adminWA = get().adminWhatsApp || '';
    try {
      const admin = useAdminStore.getState().settings;
      if (admin?.adminWhatsApp) {
        adminWA = admin.adminWhatsApp;
      }
    } catch {
      // fallback
    }

    let cleanWA = adminWA.replace(/\D/g, '');
    if (cleanWA.startsWith('0')) {
      cleanWA = '62' + cleanWA.slice(1);
    } else if (!cleanWA.startsWith('62')) {
      cleanWA = '62' + cleanWA;
    }

    const planName = order.planTier === 'studio' ? PRICING_PLANS.studio.name : PRICING_PLANS.pro.name;
    const cycle = order.billingCycle === 'yearly' ? 'Tahunan (1 Tahun)' : 'Bulanan (1 Bulan)';
    const accounts = getPaymentAccounts();
    const bank = accounts.find((a) => a.id === order.paymentMethod)?.name || order.paymentMethod.toUpperCase();

    const rawMessage = `Halo Admin Fixprom, saya ingin konfirmasi pembayaran langganan:

🧾 *Nomor Invoice:* ${order.invoiceNumber}
📦 *Paket:* ${planName} (${cycle})
💳 *Metode:* ${bank}
💰 *Total Transfer:* Rp ${order.totalAmount.toLocaleString('id-ID')} (Termasuk kode unik: ${order.uniqueCode})
â° *Waktu:* ${new Date(order.createdAt).toLocaleString('id-ID')}

Saya lampirkan bukti transfer di chat ini. Mohon segera diaktivasi akun saya. Terima kasih! 🙏`;

    return `https://wa.me/${adminWA}?text=${encodeURIComponent(rawMessage)}`;
  },

  cancelActiveOrder: () => {
    set({ activeOrder: null });
  },

  manualUpgradeTier: (tier, expiresAt) => {
    const updatedSub: UserSubscription = {
      tier,
      status: 'active',
      trialStartedAt: get().subscription.trialStartedAt,
      trialEndsAt: get().subscription.trialEndsAt,
      expiresAt: expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      creditsBalance: defaultCreditsForTier(tier),
    };
    set({
      subscription: updatedSub,
      activeOrder: null,
    });
    saveState({
      subscription: updatedSub,
      orders: get().orders,
      storyboardGenerationsCount: get().storyboardGenerationsCount,
    });
  },

  getRemainingTrialHours: () => {
    const { trialEndsAt, tier } = get().subscription;
    if (isPaidTier(tier)) return 9999;
    const remainingMs = new Date(trialEndsAt).getTime() - Date.now();
    if (remainingMs <= 0) return 0;
    return Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60)));
  },

  isFeatureAccessible: (feature) => {
    const { tier, trialEndsAt } = get().subscription;
    if (feature === 'byok') {
      const byokEnabled = useAdminStore.getState().settings.byokEnabled !== false;
      return byokEnabled && isPaidTier(tier);
    }
    if (isPaidTier(tier)) return true;
    const isTrialActive = new Date(trialEndsAt).getTime() > Date.now();
    return isTrialActive;
  },

  incrementStoryboardCount: () => {
    const newCount = get().storyboardGenerationsCount + 1;
    set({ storyboardGenerationsCount: newCount });
    saveState({
      subscription: get().subscription,
      orders: get().orders,
      storyboardGenerationsCount: newCount,
    });
  },

  canGenerateStoryboard: () => {
    const { tier, status, trialEndsAt } = get().subscription;
    if (isPaidTier(tier)) return true;
    if (status === 'expired') return false;
    const isTrialActive = new Date(trialEndsAt).getTime() > Date.now();
    return isTrialActive && get().hasSufficientCredits(3);
  },

  isCategoryAccessible: (_categoryId: string) => {
    const { tier, status, trialEndsAt } = get().subscription;
    if (isPaidTier(tier)) return true;
    if (status === 'expired') return false;
    return new Date(trialEndsAt).getTime() > Date.now();
  },

  isByokAccessible: () => {
    const byokEnabled = useAdminStore.getState().settings.byokEnabled !== false;
    return byokEnabled && isPaidTier(get().subscription.tier);
  },

  deductCredits: async (
    amount: number,
    actionName: string,
    metadata?: {
      wordCount?: number;
      promptTokens?: number;
      completionTokens?: number;
      totalTokens?: number;
      isExtended?: boolean;
    }
  ) => {
    // Prevent double-deduction when the backend (/api/generate) already deducted & synced credits for this action
    if (
      lastServerSyncedAction &&
      Date.now() - lastServerSyncedAction.timestamp < 8000 &&
      (lastServerSyncedAction.actionName === actionName ||
        (lastServerSyncedAction.actionName === 'develop_story' &&
          (actionName === 'generate_storyboard' ||
            actionName === 'generate_storyboard_bundle' ||
            actionName === 'regenerate_storyboard' ||
            actionName === 'regenerate_storyboard_bundle' ||
            actionName === 'regenerate_single_scene')))
    ) {
      const syncedBal = lastServerSyncedAction.balance;
      lastServerSyncedAction = null;
      return { success: true, balance: syncedBal };
    }

    const currentBal = get().subscription.creditsBalance ?? defaultCreditsForTier(get().subscription.tier);
    if (currentBal < amount) {
      return { success: false, balance: currentBal, error: 'INSUFFICIENT_CREDITS' };
    }

    const logEntry: TokenAuditLog = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      actionName,
      creditsDeducted: amount,
      balanceAfter: currentBal - amount,
      wordCount: metadata?.wordCount,
      isExtended: metadata?.isExtended,
      promptTokens: metadata?.promptTokens,
      completionTokens: metadata?.completionTokens,
      totalTokens: metadata?.totalTokens,
    };

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('deduct_user_credits', {
          deduct_amount: amount,
          action_name: actionName,
        });

        if (!error && data && data.success) {
          const newBal = data.balance;
          logEntry.balanceAfter = newBal;
          const updatedLogs = [logEntry, ...(get().auditLogs || [])].slice(0, 100);
          set((state) => ({
            subscription: { ...state.subscription, creditsBalance: newBal },
            auditLogs: updatedLogs,
          }));
          saveState({
            subscription: get().subscription,
            orders: get().orders,
            storyboardGenerationsCount: get().storyboardGenerationsCount,
            manualActivations: get().manualActivations,
            auditLogs: updatedLogs,
          });
          return { success: true, balance: newBal };
        }
      } catch (err) {
        console.warn('Supabase credit deduction warning:', err);
      }
    }

    // Local fallback for guest or offline mode
    const newBal = Math.max(0, currentBal - amount);
    logEntry.balanceAfter = newBal;
    const updatedLogs = [logEntry, ...(get().auditLogs || [])].slice(0, 100);
    set((state) => ({
      subscription: { ...state.subscription, creditsBalance: newBal },
      auditLogs: updatedLogs,
    }));
    saveState({
      subscription: get().subscription,
      orders: get().orders,
      storyboardGenerationsCount: get().storyboardGenerationsCount,
      manualActivations: get().manualActivations,
      auditLogs: updatedLogs,
    });
    return { success: true, balance: newBal };
  },

  syncCreditsBalance: (newBalance: number, actionName?: string, creditsDeducted = 0) => {
    if (!Number.isFinite(newBalance)) return;
    const safeBal = Math.max(0, Math.round(newBalance));
    if (actionName) {
      lastServerSyncedAction = { actionName, timestamp: Date.now(), balance: safeBal };
    }
    const logEntry: TokenAuditLog | null = actionName
      ? {
          id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `log_${Date.now()}`,
          timestamp: new Date().toISOString(),
          actionName,
          creditsDeducted,
          balanceAfter: safeBal,
        }
      : null;
    const updatedLogs = logEntry ? [logEntry, ...(get().auditLogs || [])].slice(0, 100) : get().auditLogs;
    set((state) => ({
      subscription: { ...state.subscription, creditsBalance: safeBal },
      auditLogs: updatedLogs,
    }));
    saveState({
      subscription: get().subscription,
      orders: get().orders,
      storyboardGenerationsCount: get().storyboardGenerationsCount,
      manualActivations: get().manualActivations,
      auditLogs: updatedLogs,
    });
  },

  hasSufficientCredits: (required: number) => {
    const bal = get().subscription.creditsBalance ?? defaultCreditsForTier(get().subscription.tier);
    return bal >= required;
  },

  activateUserSubscription: async (emailOrUserId, planTier, expiresAt, durationLabel, notes) => {
    const trimmedTarget = emailOrUserId.trim();
    if (!trimmedTarget) {
      return { success: false, message: 'Email atau User ID wajib diisi.' };
    }

    const newRecord: ManualActivationRecord = {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      emailOrUserId: trimmedTarget,
      planTier,
      status: 'active',
      activatedAt: new Date().toISOString(),
      expiresAt,
      durationLabel,
      notes: notes?.trim() || undefined,
    };

    // 1. Update local activations registry
    const updatedActivations = [
      newRecord,
      ...get().manualActivations.filter(
        (a) => a.emailOrUserId.toLowerCase() !== trimmedTarget.toLowerCase()
      ),
    ];

    set({ manualActivations: updatedActivations });

    // 2. Check if target is current session or current user
    let isCurrentSession =
      trimmedTarget.toLowerCase() === 'current' ||
      trimmedTarget.toLowerCase() === 'me' ||
      trimmedTarget === '';

    try {
      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData?.user;
      if (
        currentUser &&
        (currentUser.email?.toLowerCase() === trimmedTarget.toLowerCase() ||
          currentUser.id === trimmedTarget)
      ) {
        isCurrentSession = true;
      }
    } catch {
      // ignore
    }

    if (isCurrentSession) {
      const updatedSub: UserSubscription = {
        tier: planTier,
        status: 'active',
        trialStartedAt: get().subscription.trialStartedAt,
        trialEndsAt: get().subscription.trialEndsAt,
        expiresAt,
        creditsBalance: defaultCreditsForTier(planTier),
      };
      set({ subscription: updatedSub, activeOrder: null });
      saveState({
        subscription: updatedSub,
        orders: get().orders,
        storyboardGenerationsCount: get().storyboardGenerationsCount,
        manualActivations: updatedActivations,
      });
    } else {
      saveState({
        subscription: get().subscription,
        orders: get().orders,
        storyboardGenerationsCount: get().storyboardGenerationsCount,
        manualActivations: updatedActivations,
      });
    }

    // 3. Sync to Supabase via serverless admin API (service role) or direct RPC
    let syncedToCloud = false;
    try {
      const apiRes = await fetch('/api/admin-users', {
        method: 'POST',
        headers: await getAdminAuthHeaders(),
        body: JSON.stringify({
          action: 'activate_pro',
          email: trimmedTarget,
          planTier,
          customDays: Math.max(1, Math.round((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))),
        }),
      });
      if (apiRes.ok) {
        const apiData = await apiRes.json();
        if (apiData.success) {
          syncedToCloud = true;
        }
      }
    } catch {
      // ignore and fallback
    }

    if (!syncedToCloud && isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.rpc('admin_activate_subscription_by_email', {
          target_email: trimmedTarget,
          new_tier: planTier,
          expires_at: expiresAt,
        });

        if (error) {
          console.warn('Supabase admin RPC warning:', error.message);
          return {
            success: true,
            message: `Aktivasi lokal berhasil untuk ${trimmedTarget}. (Catatan Cloud: ${error.message})`,
          };
        }

        if (data && !data.success) {
          return {
            success: true,
            message: `Aktivasi lokal berhasil. Cloud: ${data.message || 'Disimpan secara lokal'}`,
          };
        }
      } catch (err: any) {
        console.warn('Failed cloud activation RPC:', err);
      }
    }

    const tierName =
      planTier === 'studio' ? 'Studio Business' : planTier === 'pro' ? 'Creator Pro' : planTier.toUpperCase();
    return {
      success: true,
      message: `Paket ${tierName} berhasil diaktifkan untuk ${trimmedTarget} hingga ${new Date(expiresAt).toLocaleDateString('id-ID')}.`,
    };
  },

  deactivateUserSubscription: async (idOrEmail) => {
    const target = idOrEmail.toLowerCase();
    const updated = get().manualActivations.map((a) =>
      a.id === idOrEmail || a.emailOrUserId.toLowerCase() === target
        ? { ...a, status: 'revoked' as const }
        : a
    );
    set({ manualActivations: updated });

    // Check if current user is affected
    let affectsCurrent = false;
    try {
      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData?.user;
      if (
        currentUser &&
        (currentUser.email?.toLowerCase() === target || currentUser.id === idOrEmail)
      ) {
        affectsCurrent = true;
      }
    } catch {
      // ignore
    }

    if (affectsCurrent || isPaidTier(get().subscription.tier)) {
      const reverted: UserSubscription = {
        tier: 'free',
        status: 'expired',
        trialStartedAt: get().subscription.trialStartedAt,
        trialEndsAt: get().subscription.trialEndsAt,
      };
      set({ subscription: reverted });
    }

    saveState({
      subscription: get().subscription,
      orders: get().orders,
      storyboardGenerationsCount: get().storyboardGenerationsCount,
      manualActivations: updated,
    });

    if (isSupabaseConfigured()) {
      try {
        await supabase.rpc('admin_activate_subscription_by_email', {
          target_email: idOrEmail,
          new_tier: 'free',
          expires_at: new Date(Date.now() - 1000).toISOString(),
        });
      } catch {
        // ignore
      }
    }

    return { success: true, message: `Langganan untuk ${idOrEmail} telah dinonaktifkan.` };
  },

  syncSubscriptionWithProfile: async (userId?: string, userEmail?: string) => {
    if (!isSupabaseConfigured()) {
      set({ isSyncingProfile: false });
      return;
    }

    const shouldMarkInitialSync = !userId || get().syncedUserId !== userId;
    if (shouldMarkInitialSync && !get().isSyncingProfile) {
      set({ isSyncingProfile: true });
    }

    try {
      let uid = userId;
      let email: string | undefined = userEmail;
      if (!uid) {
        const { data: authData } = await supabase.auth.getUser();
        uid = authData.user?.id;
        email = email || authData.user?.email;
      }
      if (!uid) return;

      // ── 1. Supabase DB is the source of truth ────────────────────────────
      // Always read from DB first so admin activations take effect immediately.
      // Check Supabase profile
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('plan_tier, subscription_status, subscription_expires_at, credits_balance')
        .eq('id', uid)
        .single();

      if (!error && profile) {
        if (
          isPaidTier(profile.plan_tier) &&
          profile.subscription_status === 'active' &&
          profile.subscription_expires_at &&
          new Date(profile.subscription_expires_at).getTime() > Date.now()
        ) {
          const resolvedTier = profile.plan_tier === 'studio' ? 'studio' : 'pro';
          const activeSub: UserSubscription = {
            tier: resolvedTier,
            status: 'active',
            expiresAt: profile.subscription_expires_at,
            creditsBalance: profile.credits_balance ?? defaultCreditsForTier(resolvedTier),
            trialStartedAt: get().subscription.trialStartedAt || new Date().toISOString(),
            trialEndsAt: get().subscription.trialEndsAt || new Date().toISOString(),
          };
          set({ subscription: activeSub, syncedUserId: uid, isSyncingProfile: false });
          saveState({
            subscription: activeSub,
            orders: get().orders,
            storyboardGenerationsCount: get().storyboardGenerationsCount,
            manualActivations: get().manualActivations,
          });
          return;
        } else if (
          profile.subscription_expires_at &&
          new Date(profile.subscription_expires_at).getTime() <= Date.now()
        ) {
          const expiredSub: UserSubscription = {
            tier: 'free',
            status: 'expired',
            expiresAt: profile.subscription_expires_at,
            creditsBalance: profile.credits_balance ?? 0,
            trialStartedAt: get().subscription.trialStartedAt || new Date().toISOString(),
            trialEndsAt: get().subscription.trialEndsAt || new Date().toISOString(),
          };
          set({ subscription: expiredSub, syncedUserId: uid, isSyncingProfile: false });
          saveState({
            subscription: expiredSub,
            orders: get().orders,
            storyboardGenerationsCount: get().storyboardGenerationsCount,
            manualActivations: get().manualActivations,
          });
          return;
        } else {
          // Free tier or trial account — sync credits and status from DB
          const isExpired = profile.subscription_status === 'expired' || (profile.credits_balance ?? 0) <= 0;
          const currentTrialEndMs = new Date(get().subscription.trialEndsAt || 0).getTime();
          const resolvedTrialEndsAt = isExpired
            ? new Date(Date.now() - 1000).toISOString()
            : currentTrialEndMs > Date.now()
              ? get().subscription.trialEndsAt
              : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
          const updatedSub: UserSubscription = {
            ...get().subscription,
            tier: 'free',
            status: isExpired ? 'expired' : 'trial',
            trialEndsAt: resolvedTrialEndsAt,
            creditsBalance: profile.credits_balance ?? (isExpired ? 0 : FREE_TRIAL_DEFAULT_CREDITS),
          };
          set({ subscription: updatedSub, syncedUserId: uid, isSyncingProfile: false });
          saveState({
            subscription: updatedSub,
            orders: get().orders,
            storyboardGenerationsCount: get().storyboardGenerationsCount,
            manualActivations: get().manualActivations,
          });
        }
      }

      // ── 2. Fallback to local manualActivations if offline or DB record empty ──
      if (email) {
        const manual = get().manualActivations.find(
          (m) =>
            m.emailOrUserId.toLowerCase() === email?.toLowerCase() &&
            m.status === 'active' &&
            new Date(m.expiresAt).getTime() > Date.now()
        );
        if (manual) {
          const activeSub: UserSubscription = {
            tier: manual.planTier,
            status: 'active',
            expiresAt: manual.expiresAt,
            trialStartedAt: get().subscription.trialStartedAt || new Date().toISOString(),
            trialEndsAt: get().subscription.trialEndsAt || new Date().toISOString(),
          };
          set({ subscription: activeSub, syncedUserId: uid, isSyncingProfile: false });
          saveState({
            subscription: activeSub,
            orders: get().orders,
            storyboardGenerationsCount: get().storyboardGenerationsCount,
            manualActivations: get().manualActivations,
          });
        }
      }

      if (get().syncedUserId !== uid) {
        set({ syncedUserId: uid });
      }
    } catch (e) {
      console.warn('Failed to sync subscription with profile:', e);
    } finally {
      if (get().isSyncingProfile) {
        set({ isSyncingProfile: false });
      }
    }
  },

  listUserProfilesFromSupabase: async (searchQuery = '') => {
    // 1. Try serverless admin API first (uses SUPABASE_SERVICE_ROLE_KEY)
    try {
      const res = await fetch(`/api/admin-users?search=${encodeURIComponent(searchQuery)}&limit=100`, {
        headers: await getAdminAuthHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.users)) {
          return json.users;
        }
      }
    } catch (apiErr) {
      console.warn('admin-users API fallback to RPC:', apiErr);
    }

    // 2. Direct Supabase RPC fallback
    if (!isSupabaseConfigured()) return [];
    try {
      const { data, error } = await supabase.rpc('admin_list_user_profiles', {
        search_query: searchQuery,
        limit_count: 50,
      });

      if (error || !data) return [];
      return data;
    } catch {
      return [];
    }
  },
}));
