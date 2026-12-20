import { create } from 'zustand';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { SupportConfig, SupportFaqItem, ContactMessage, TrendRadarConfig, TrendRefreshSource } from '@/types';
import { CATEGORY_PROMPT_SETTINGS_KEY } from '@/lib/flowstoryboard/category-prompt-registry.mjs';
import type { CategoryPromptOverrides } from '@/types';
import {
  LLM_CONFIG_SETTINGS_KEY,
  DEFAULT_LLM_CONFIG,
  normalizeLlmConfig,
  type VisionReasoningEffort,
} from '@/lib/flowstoryboard/llm-config.mjs';
import {
  AI_MODEL_GALLERY_SETTINGS_KEY,
  normalizeGalleryOverrides,
  type GalleryModelOverrides,
} from '@/lib/flowstoryboard/product-ad-models.mjs';
import {
  TREND_RADAR_SETTINGS_KEY,
  normalizeTrendRadarConfig,
} from '@/lib/flowstoryboard/trend-radar-curator.mjs';
import {
  useTrendStore,
  VERIFIED_TREND_OBSERVATIONS,
  DEFAULT_TREND_RADAR_CONFIG,
} from '@/stores/trend-store';

export interface DynamicPaymentMethod {
  id: string;
  name: string;
  accountNumber: string;
  accountHolder: string;
  icon: string;
  category: 'bank' | 'qris' | 'ewallet' | 'other';
  isActive: boolean;
  instructions: string[];
  qrImageUrl?: string;
  nmid?: string;
}

export interface DuitkuConfig {
  isEnabled: boolean;
  environment: 'sandbox' | 'production';
  merchantCode: string;
  apiKey: string;
  sandboxMerchantCode: string;
  sandboxApiKey: string;
  prodMerchantCode: string;
  prodApiKey: string;
  expiryPeriod: number;
}

export const DEFAULT_DUITKU_CONFIG: DuitkuConfig = {
  isEnabled: true,
  environment: 'sandbox',
  merchantCode: '',
  apiKey: '',
  sandboxMerchantCode: '',
  sandboxApiKey: '',
  prodMerchantCode: '',
  prodApiKey: '',
  expiryPeriod: 1440,
};

export interface CategoryVisibilityTargets {
  studio: boolean;
  landing: boolean;
  mcp: boolean;
}

export interface CategoryDeleteTargets {
  web: boolean;
  mcp: boolean;
}

export interface CategoryHighlightItem {
  enabled: boolean;
  badgeText: string;
  pinToTop: boolean;
}

export const CATEGORY_ORDER_SETTINGS_KEY = 'category_order';

export type CategoryDeleteTargetOption = 'web' | 'mcp' | 'both';

export type PlatformLlmKeySlot = 'primary' | 'image' | 'gemini' | 'resend';

export interface ManualActivationInvitation {
  id: string;
  target_email: string;
  plan_tier: 'pro' | 'studio';
  duration_days: number;
  credits_to_assign: number;
  expires_at: string;
  notes: string | null;
  status: 'pending' | 'approved' | 'expired' | 'revoked';
  created_by: string | null;
  approved_user_id: string | null;
  approved_at: string | null;
  email_sent_at: string | null;
  email_provider: string | null;
  invite_expires_at: string;
  created_at: string;
}

export interface PlatformLlmKeySlotStatus {
  lastDiagnostic?: {
    code?: string;
    type?: string;
    requestId?: string;
    clientRequestId?: string;
    organization?: string;
    project?: string;
    model?: string;
    retrySeconds?: number;
  };
  sync?: {
    targets?: Record<string, 'ok' | 'failed' | 'pending'>;
    deployment?: string;
    reason?: string;
    live?: boolean;
    removed?: boolean;
    check?: { ok: boolean; message: string; organization?: string; project?: string };
    checkedAt?: string;
  };
  slot: PlatformLlmKeySlot;
  configured: boolean;
  maskedSuffix: string;
  fingerprint: string;
  updatedAt: string | null;
  lastUsedAt: string | null;
  lastStatus: string | null;
  decryptable: boolean;
}

export interface PlatformLlmAuditEntry {
  id: number;
  slot: PlatformLlmKeySlot;
  action: 'save' | 'delete' | 'test' | 'sync' | 'rejected' | 'pending' | 'deployed';
  actor_method: string | null;
  client_ip: string | null;
  user_agent: string | null;
  key_fingerprint: string | null;
  masked_suffix: string | null;
  created_at: string;
}

export interface PlatformLlmKeysStatusResponse {
  ok: boolean;
  error?: string;
  message?: string;
  masterKeyConfigured?: boolean;
  syncReady?: boolean;
  envFallbackConfigured?: boolean;
  envFallbackMasked?: string;
  geminiEnvConfigured?: boolean;
  geminiEnvMasked?: string;
  resendEnvConfigured?: boolean;
  resendEnvMasked?: string;
  activeSource?: {
    text: string;
    image: string;
    gemini?: string;
    resend?: string;
  };
  slots?: PlatformLlmKeySlotStatus[];
  audit?: PlatformLlmAuditEntry[];
}

export interface AdminSettings {
  // LLM Config
  defaultModel: string;
  geminiImageModel?: string;
  temperature: number;
  visionTemperature: number;
  visionReasoningEffort: VisionReasoningEffort;
  enablePromptCaching?: boolean;
  openAiApiKey: string;
  categoryPromptOverrides?: CategoryPromptOverrides;
  aiModelGalleryOverrides?: GalleryModelOverrides;

  // BYOK Security Config
  byokEnabled: boolean;
  byokEncryptionMode: 'client_aes_gcm' | 'kms_vault';
  allowedProviders: string[];

  // Payment & Subscription Config
  trialDurationHours: number;
  proPriceMonthly: number;
  proPriceYearly: number;
  studioPriceMonthly?: number;
  studioPriceYearly?: number;
  adminWhatsApp: string;
  bcaNumber: string;
  bcaHolder: string;
  mandiriNumber: string;
  mandiriHolder: string;
  qrisNmid: string;
  qrisHolder: string;
  danaNumber: string;
  danaHolder: string;
  customPaymentMethods?: DynamicPaymentMethod[];
  duitkuConfig?: DuitkuConfig;
  supportConfig?: SupportConfig;
  hiddenCategoryIds?: string[];
  categoryVisibility?: Record<string, CategoryVisibilityTargets>;
  deletedCategoryIds?: string[];
  categoryDeleteRules?: Record<string, CategoryDeleteTargets>;
  categoryHighlights?: Record<string, CategoryHighlightItem>;
  categoryOrder?: string[];
  trendRadarConfig?: TrendRadarConfig;
}

interface AdminState {
  isAuthenticated: boolean;
  sessionExpiresAt: number | null; // epoch ms
  failedAttempts: number;
  lockedUntil: number | null; // epoch ms
  settings: AdminSettings;

  // Actions
  login: (pin: string) => 'success' | 'wrong_pin' | 'locked';
  logout: () => void;
  checkSession: () => boolean; // returns true if still valid
  refreshSession: () => void;
  updateAdminPin: (currentPin: string, newPin: string) => boolean;
  updateSettings: (partial: Partial<AdminSettings>) => void;
  resetToDefaults: () => void;

  // Dynamic Payment Methods
  fetchPaymentMethods: () => Promise<DynamicPaymentMethod[]>;
  savePaymentMethods: (methods: DynamicPaymentMethod[]) => Promise<void>;
  addPaymentMethod: (method: Omit<DynamicPaymentMethod, 'id'> & { id?: string }) => Promise<void>;
  updatePaymentMethod: (id: string, updated: Partial<DynamicPaymentMethod>) => Promise<void>;
  deletePaymentMethod: (id: string) => Promise<void>;
  togglePaymentMethod: (id: string) => Promise<void>;
  resetPaymentMethodsToDefault: () => Promise<void>;

  // Duitku Gateway
  fetchDuitkuConfig: () => Promise<DuitkuConfig>;
  saveDuitkuConfig: (config: Partial<DuitkuConfig>) => Promise<void>;

  // Authoritative 24-category System Prompt cloud sync
  fetchCategoryPromptOverrides: () => Promise<CategoryPromptOverrides>;
  saveCategoryPromptOverrides: (overrides: CategoryPromptOverrides) => Promise<void>;
  resetCategoryPromptOverrides: () => Promise<void>;
  optimizeCategoryPromptWithAi: (params: {
    categoryId: string;
    categoryName: string;
    currentFields?: Record<string, string>;
  }) => Promise<{
    ok: boolean;
    error?: string;
    matchedTrendsCount?: number;
    optimizedCategory?: Record<string, string>;
    overrides?: CategoryPromptOverrides;
  }>;

  // Dynamic Pricing & Platform Config Cloud Sync
  fetchPricingConfig: () => Promise<{
    proPriceMonthly: number;
    proPriceYearly: number;
    studioPriceMonthly: number;
    studioPriceYearly: number;
    trialDurationHours: number;
    adminWhatsApp: string;
  }>;
  savePricingConfig: (pricing: {
    proPriceMonthly: number;
    proPriceYearly: number;
    studioPriceMonthly?: number;
    studioPriceYearly?: number;
    trialDurationHours?: number;
    adminWhatsApp?: string;
  }) => Promise<void>;

  // Global BYOK Availability Cloud Sync
  fetchByokConfig: () => Promise<{ byokEnabled: boolean }>;
  saveByokConfig: (config: { byokEnabled: boolean }) => Promise<void>;
  syncAllRemoteSettings: () => Promise<void>;

  // LLM Config Cloud Sync
  fetchLlmConfig: () => Promise<{
    defaultModel: string;
    geminiImageModel?: string;
    temperature: number;
    visionTemperature: number;
    visionReasoningEffort: VisionReasoningEffort;
    enablePromptCaching: boolean;
  }>;
  saveLlmConfig: (config: {
    defaultModel?: string;
    geminiImageModel?: string;
    temperature?: number;
    visionTemperature?: number;
    visionReasoningEffort?: VisionReasoningEffort;
    enablePromptCaching?: boolean;
  }) => Promise<void>;

  // Platform LLM API Key Vault (write-only AES-256-GCM; never persisted in client state/localStorage)
  fetchPlatformLlmKeys: () => Promise<PlatformLlmKeysStatusResponse>;
  managePlatformLlmKey: (
    operation: 'save' | 'delete' | 'test' | 'sync',
    slot: PlatformLlmKeySlot,
    reauthPin: string,
    apiKey?: string
  ) => Promise<{ ok: boolean; partial?: boolean; error?: string; message?: string }>;
  requestManualActivationEmail: (payload: {
    email: string;
    planTier: 'pro' | 'studio';
    durationMonths?: number | 'yearly';
    customDays?: number;
    notes?: string;
  }) => Promise<{
    ok: boolean;
    message?: string;
    error?: string;
    invitation?: ManualActivationInvitation;
  }>;
  listManualActivationInvites: () => Promise<{
    ok: boolean;
    invitations?: ManualActivationInvitation[];
    error?: string;
  }>;
  revokeManualActivationInvite: (inviteId: string) => Promise<{
    ok: boolean;
    message?: string;
    error?: string;
  }>;

  // 8 AI Model Gallery Overrides Cloud Sync
  fetchAiModelGalleryOverrides: () => Promise<GalleryModelOverrides>;
  saveAiModelGalleryOverrides: (overrides: GalleryModelOverrides) => Promise<{ ok: boolean; error?: string }>;
  resetAiModelGalleryOverrides: () => Promise<{ ok: boolean; error?: string }>;

  // Trend Radar Cloud Sync & Weekly AI Auto-Refresh
  fetchTrendRadarConfig: () => Promise<TrendRadarConfig>;
  saveTrendRadarConfig: (
    config: Partial<TrendRadarConfig> & { resetToDefault?: boolean }
  ) => Promise<{ ok: boolean; error?: string; config?: TrendRadarConfig }>;
  refreshTrendRadarNow: (
    currentConfig?: Partial<TrendRadarConfig>
  ) => Promise<{
    ok: boolean;
    error?: string;
    source?: TrendRefreshSource;
    addedOrUpdatedCount?: number;
    config?: TrendRadarConfig;
  }>;
  resetTrendRadarToDefault: () => Promise<{ ok: boolean; error?: string; config?: TrendRadarConfig }>;

  // Help & Support Config
  contactMessages: ContactMessage[];
  fetchSupportConfig: () => Promise<SupportConfig>;
  saveSupportConfig: (config: Partial<SupportConfig>) => Promise<void>;
  fetchContactMessages: (statusFilter?: string) => Promise<ContactMessage[]>;
  updateContactMessageStatus: (id: string, status: ContactMessage['status'], adminNotes?: string) => Promise<void>;
  deleteContactMessage: (id: string) => Promise<void>;

  // Category Visibility (Publish / Maintenance per target) Cloud Sync
  fetchHiddenCategoryIds: () => Promise<string[]>;
  saveHiddenCategoryIds: (ids: string[]) => Promise<void>;
  toggleCategoryVisibility: (categoryId: string) => Promise<void>;
  saveCategoryVisibility: (map: Record<string, CategoryVisibilityTargets>) => Promise<{ ok: boolean; error?: string }>;
  setCategoryTargetVisibility: (
    categoryId: string,
    target: 'studio' | 'landing' | 'mcp' | 'all',
    hidden: boolean
  ) => Promise<{ ok: boolean; error?: string }>;

  // Soft-delete categories (per target: web, mcp, or both)
  fetchDeletedCategoryIds: () => Promise<string[]>;
  softDeleteCategory: (
    categoryId: string,
    target?: CategoryDeleteTargetOption
  ) => Promise<{ ok: boolean; error?: string }>;
  restoreCategory: (
    categoryId: string,
    target?: CategoryDeleteTargetOption
  ) => Promise<{ ok: boolean; error?: string }>;

  // Viral / Booming Category Highlights
  fetchCategoryHighlights: () => Promise<Record<string, CategoryHighlightItem>>;
  saveCategoryHighlights: (
    map: Record<string, CategoryHighlightItem>
  ) => Promise<{ ok: boolean; error?: string }>;
  setCategoryHighlight: (
    categoryId: string,
    patch: Partial<CategoryHighlightItem>
  ) => Promise<{ ok: boolean; error?: string }>;

  // Admin-defined category order for the public Fixprom website
  fetchCategoryOrder: () => Promise<string[]>;
  saveCategoryOrder: (order: string[]) => Promise<{ ok: boolean; error?: string }>;

  // Real-time synchronization
  initRealtimeSync: () => () => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const SETTINGS_KEY = 'temporaforge_admin_settings_v1';
const PIN_HASH_KEY = 'temporaforge_admin_pin_hash_v2';
const ATTEMPT_KEY = 'temporaforge_admin_attempts_v1';
const SESSION_KEY = 'temporaforge_admin_session_v1'; // sessionStorage

const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 10 * 60 * 1000; // 10 min lockout after 5 wrong tries

function sanitizeSettingsForLocalStorage(settings: AdminSettings): AdminSettings {
  const safeDuitku: DuitkuConfig = {
    ...(settings.duitkuConfig || DEFAULT_DUITKU_CONFIG),
    prodMerchantCode: '',
    prodApiKey: '',
    sandboxMerchantCode: '',
    sandboxApiKey: '',
    merchantCode: '',
    apiKey: '',
  };
  return {
    ...settings,
    openAiApiKey: '',
    duitkuConfig: safeDuitku,
    categoryPromptOverrides: { categories: {} },
  };
}

// ─── Default Payment Accounts ────────────────────────────────────────────────
export const DEFAULT_PAYMENT_ACCOUNTS: DynamicPaymentMethod[] = [
  {
    id: 'bca',
    name: 'BCA (Bank Central Asia)',
    accountNumber: (import.meta.env.VITE_PAYMENT_BCA_NO as string) || '8290-8812-9901',
    accountHolder: (import.meta.env.VITE_PAYMENT_BCA_HOLDER as string) || 'FIXPROM OFFICIAL',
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
    accountNumber: (import.meta.env.VITE_PAYMENT_MANDIRI_NO as string) || '1370-0199-8821-2',
    accountHolder: (import.meta.env.VITE_PAYMENT_MANDIRI_HOLDER as string) || 'FIXPROM OFFICIAL',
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

// ─── Default Support FAQs & Helpdesk Config ──────────────────────────────────
export const DEFAULT_SUPPORT_FAQS: SupportFaqItem[] = [
  {
    id: 'faq-1',
    question: 'Apa itu Fixprom dan bagaimana cara kerjanya?',
    answer: 'Fixprom adalah platform kurasi ide dan compiler prompt video pendek AI. Anda memilih ide cerita atau formula hook, lalu Fixprom secara otomatis merancang naskah per adegan, kontinuitas karakter, dan paket prompt siap pakai (CODE BLOCK 1 untuk gambar storyboard & CODE BLOCK 2 untuk video multi-shot).',
    category: 'Umum',
    isActive: true,
    order: 1,
  },
  {
    id: 'faq-2',
    question: 'Bagaimana cara mengubah hasil prompt Fixprom menjadi video utuh?',
    answer: 'Pertama, salin CODE BLOCK 1 dan tempelkan ke Midjourney atau Flux untuk membuat contact sheet storyboard (2×4 grid). Kedua, masukkan gambar tersebut bersama CODE BLOCK 2 ke generator video AI (Kling, Hailuo, Runway, atau Veo). Ketiga, salin naskah audio via tombol "Salin Voiceover TTS" untuk didubbing di ElevenLabs atau CapCut.',
    category: 'Prompt Studio',
    isActive: true,
    order: 2,
  },
  {
    id: 'faq-3',
    question: 'Mengapa video yang dihasilkan AI tidak memiliki suara dialog/narasi?',
    answer: 'Model video AI generasi saat ini (Kling, Runway, Hailuo, Luma) hanya merender gerakan visual dan ambient SFX foley, bukan text-to-speech dialog. Anda cukup klik tombol ungu "Salin Voiceover TTS" di halaman Prompt Desk, lalu tempelkan naskahnya ke ElevenLabs, CapCut TTS, atau TikTok Voice.',
    category: 'Video AI',
    isActive: true,
    order: 3,
  },
  {
    id: 'faq-4',
    question: 'Berapa lama masa aktif Free Trial dan apa saja yang didapat?',
    answer: 'Free Trial aktif selama 24 jam sejak pendaftaran pertama dengan alokasi 25 Kredit AI untuk mencoba seluruh 24 kategori konten, AI Image Tools (77 Tools dalam 6 Kategori + 4 studio), Image-to-Prompt, render gambar storyboard, dan ekspor prompt JSON selama sisa kredit dan masa 24 jam masih berlaku. Untuk kuota bulanan penuh serta BYOK Video Connectors & MCP API, Anda dapat upgrade ke Creator Pro atau Studio Business.',
    category: 'Langganan & Kredit',
    isActive: true,
    order: 4,
  },
  {
    id: 'faq-5',
    question: 'Metode pembayaran apa saja yang diterima untuk Creator Pro, Studio Business & Top-Up?',
    answer: 'Anda dapat melakukan pembayaran otomatis instan melalui gateway Duitku (QRIS semua bank & e-wallet seperti GoPay, OVO, DANA, ShopeePay, serta Virtual Account bank nasional) maupun transfer manual BCA, Mandiri, dan QRIS resmi Fixprom. Setelah pembayaran terverifikasi, paket dan kredit langsung aktif otomatis di akun Anda.',
    category: 'Langganan & Kredit',
    isActive: true,
    order: 5,
  },
  {
    id: 'faq-6',
    question: 'Apa itu fitur BYOK (Bring Your Own Key) Video Connectors?',
    answer: 'BYOK memungkinkan Anda menghubungkan kunci API resmi milik Anda sendiri ke 11 penyedia AI Video (Google Veo 3.1, OpenAI Sora 2, Kling 3.0, Runway Gen-4.5, Seedance 2.5, Luma Ray 3.2, Wan 2.2, Hailuo 2.3, Pika 2.2, PixVerse V4.5, dan Hunyuan Video). Biaya render video ditagihkan langsung oleh penyedia ke akun API Anda tanpa pemotongan kredit Fixprom, dan kunci disimpan terenkripsi dengan aman serta dapat diputus kapan saja.',
    category: 'Teknis',
    isActive: true,
    order: 6,
  },
  {
    id: 'faq-7',
    question: 'Apa perbedaan paket Creator Pro dan Studio Business?',
    answer: 'Creator Pro (350 Kredit/bulan) dirancang untuk kreator konten harian dan sudah mencakup seluruh kategori konten, Outfit 3 Quarter View, Packshot Studio (1 Brand Style Profile), 80 AI Image Tools, MCP Plugin, dan BYOK Video. Studio Business (1.000 Kredit/bulan) dirancang untuk brand & agensi dengan harga per kredit ~25% lebih hemat, penyimpanan Multi-Brand Style Profile tanpa batas untuk konsistensi katalog banyak produk/klien, serta jalur dukungan prioritas di Pusat Bantuan.',
    category: 'Langganan & Kredit',
    isActive: true,
    order: 7,
  },
  {
    id: 'faq-8',
    question: 'Apakah sisa kuota Top-Up Booster bisa hangus & bagaimana cara menghubungi tim bantuan?',
    answer: 'Kredit Top-Up Booster tidak memiliki masa kedaluwarsa dan tetap tersimpan di akun Anda. Jika membutuhkan bantuan, kirimkan tiket melalui formulir di halaman Bantuan & Kontak atau email ke support@fixprom.com. Pelanggan Studio Business mendapatkan penanda tiket prioritas otomatis di antrean dukungan kami.',
    category: 'Umum',
    isActive: true,
    order: 8,
  },
];

export const DEFAULT_SUPPORT_CONFIG: SupportConfig = {
  email: 'support@fixprom.com',
  whatsapp: '',
  showWhatsapp: false,
  phone: '',
  hours: 'Senin – Minggu: 08:00 – 22:00 WIB',
  address: 'Jakarta, Indonesia',
  helpdeskNote: 'Layanan pelanggan dan tim teknis Fixprom siap membantu kebutuhan produksi video pendek Anda.',
  faqs: DEFAULT_SUPPORT_FAQS,
};

// ─── Default Settings ────────────────────────────────────────────────────────
export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  defaultModel: DEFAULT_LLM_CONFIG.defaultModel,
  geminiImageModel: DEFAULT_LLM_CONFIG.geminiImageModel,
  temperature: DEFAULT_LLM_CONFIG.temperature,
  visionTemperature: DEFAULT_LLM_CONFIG.visionTemperature,
  visionReasoningEffort: DEFAULT_LLM_CONFIG.visionReasoningEffort,
  enablePromptCaching: DEFAULT_LLM_CONFIG.enablePromptCaching,
  openAiApiKey: '',
  categoryPromptOverrides: { categories: {} },
  aiModelGalleryOverrides: {},

  byokEnabled: true,
  byokEncryptionMode: 'client_aes_gcm',
  allowedProviders: ['Google Veo', 'Kling 1.5 Pro', 'Runway Gen-3', 'Luma Dream Machine'],

  trialDurationHours: 24,
  proPriceMonthly: 69000,
  proPriceYearly: 599000,
  studioPriceMonthly: 149000,
  studioPriceYearly: 1290000,
  adminWhatsApp: (import.meta.env.VITE_ADMIN_WHATSAPP as string) || '',
  bcaNumber: (import.meta.env.VITE_PAYMENT_BCA_NO as string) || '8290-8812-9901',
  bcaHolder: (import.meta.env.VITE_PAYMENT_BCA_HOLDER as string) || 'FIXPROM OFFICIAL',
  mandiriNumber: (import.meta.env.VITE_PAYMENT_MANDIRI_NO as string) || '1370-0199-8821-2',
  mandiriHolder: (import.meta.env.VITE_PAYMENT_MANDIRI_HOLDER as string) || 'FIXPROM OFFICIAL',
  qrisNmid: (import.meta.env.VITE_PAYMENT_QRIS_NMID as string) || 'NMID: ID1026641496116',
  qrisHolder: (import.meta.env.VITE_PAYMENT_QRIS_HOLDER as string) || 'Fixprom, Service',
  danaNumber: (import.meta.env.VITE_PAYMENT_DANA_NO as string) || '',
  danaHolder: (import.meta.env.VITE_PAYMENT_DANA_HOLDER as string) || 'FIXPROM OFFICIAL',
  customPaymentMethods: DEFAULT_PAYMENT_ACCOUNTS,
  duitkuConfig: DEFAULT_DUITKU_CONFIG,
  supportConfig: DEFAULT_SUPPORT_CONFIG,
  hiddenCategoryIds: [],
  categoryVisibility: {},
  deletedCategoryIds: [],
  categoryDeleteRules: {},
  categoryHighlights: {},
  categoryOrder: [],
  trendRadarConfig: DEFAULT_TREND_RADAR_CONFIG,
};

export function parseCategoryHighlightsValue(raw: unknown): Record<string, CategoryHighlightItem> {
  const result: Record<string, CategoryHighlightItem> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  for (const [catId, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!catId || !val || typeof val !== 'object') continue;
    const item = val as Partial<CategoryHighlightItem>;
    const enabled = Boolean(item.enabled);
    if (!enabled) continue;
    const badgeText = String(item.badgeText || 'Lagi Viral').trim().slice(0, 28) || 'Lagi Viral';
    result[catId] = {
      enabled: true,
      badgeText,
      pinToTop: Boolean(item.pinToTop),
    };
  }
  return result;
}

export function sortCategoriesWithHighlights<T extends { id: string }>(
  categories: T[],
  highlights?: Record<string, CategoryHighlightItem>,
  categoryOrder?: string[]
): T[] {
  const explicitOrder = parseCategoryOrderValue(categoryOrder);
  if (explicitOrder.length > 0) {
    const rank = new Map(explicitOrder.map((id, index) => [id, index]));
    return categories
      .map((category, index) => ({ category, index }))
      .sort((a, b) => {
        const rankA = rank.get(a.category.id);
        const rankB = rank.get(b.category.id);
        if (rankA === undefined && rankB === undefined) return a.index - b.index;
        if (rankA === undefined) return 1;
        if (rankB === undefined) return -1;
        return rankA - rankB || a.index - b.index;
      })
      .map((entry) => entry.category);
  }
  if (!highlights || Object.keys(highlights).length === 0) return categories;
  const pinned: T[] = [];
  const rest: T[] = [];
  for (const cat of categories) {
    const h = highlights[cat.id];
    if (h?.enabled && h?.pinToTop) {
      pinned.push(cat);
    } else {
      rest.push(cat);
    }
  }
  return [...pinned, ...rest];
}

/**
 * Sanitizes an Admin category order. Accepts a plain ID array or `{ order: [...] }` for forward
 * compatibility. Unknown/duplicate IDs are removed while the stored relative order is preserved.
 */
export function parseCategoryOrderValue(raw: unknown): string[] {
  const candidate = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { order?: unknown }).order)
      ? (raw as { order: unknown[] }).order
      : [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of candidate) {
    if (typeof value !== 'string') continue;
    const id = value.trim();
    if (!id || id.length > 160 || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
    if (result.length >= 100) break;
  }
  return result;
}

/**
 * Builds the effective web order for a visible subset. When the Admin has saved an explicit
 * order it is authoritative. Before the first explicit save, legacy `pinToTop` highlights still
 * apply so existing behavior is preserved. Categories missing from the saved order go last in
 * their original relative order, which keeps newly added categories safe.
 */
export function getEffectiveCategoryOrder<T extends { id: string }>(
  categories: T[],
  highlights?: Record<string, CategoryHighlightItem>,
  categoryOrder?: string[]
): string[] {
  return sortCategoriesWithHighlights(categories, highlights, categoryOrder).map((category) => category.id);
}

/**
 * Moves one category by one position in the effective order and returns the full replacement
 * order, keeping categories not present in the visible list at the end.
 */
export function moveCategoryInOrder<T extends { id: string }>(
  visibleCategories: T[],
  highlights: Record<string, CategoryHighlightItem> | undefined,
  categoryOrder: string[] | undefined,
  categoryId: string,
  direction: -1 | 1,
  allCategoryIds: string[] = []
): string[] {
  const effective = getEffectiveCategoryOrder(visibleCategories, highlights, categoryOrder);
  const index = effective.indexOf(categoryId);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= effective.length) {
    return [...effective, ...allCategoryIds.filter((id) => !effective.includes(id))];
  }
  const next = [...effective];
  [next[index], next[target]] = [next[target], next[index]];
  return [...next, ...allCategoryIds.filter((id) => !next.includes(id))];
}

// ─── Storage helpers ─────────────────────────────────────────────────────────
export function parseCategoryVisibilityValue(raw: unknown): {
  rules: Record<string, CategoryVisibilityTargets>;
  hiddenIds: string[];
} {
  const rules: Record<string, CategoryVisibilityTargets> = {};
  if (Array.isArray(raw)) {
    for (const id of raw) {
      if (typeof id === 'string' && id.trim()) {
        rules[id] = { studio: true, landing: true, mcp: true };
      }
    }
  } else if (raw && typeof raw === 'object') {
    const obj = raw as { rules?: Record<string, Partial<CategoryVisibilityTargets>>; hiddenIds?: unknown };
    if (obj.rules && typeof obj.rules === 'object') {
      for (const [id, r] of Object.entries(obj.rules)) {
        const studio = Boolean(r?.studio);
        const landing = Boolean(r?.landing);
        const mcp = Boolean(r?.mcp);
        if (studio || landing || mcp) {
          rules[id] = { studio, landing, mcp };
        }
      }
    } else if (Array.isArray(obj.hiddenIds)) {
      for (const id of obj.hiddenIds) {
        if (typeof id === 'string' && id.trim()) {
          rules[id] = { studio: true, landing: true, mcp: true };
        }
      }
    }
  }
  return { rules, hiddenIds: Object.keys(rules) };
}

export function parseCategoryDeleteValue(raw: unknown): {
  rules: Record<string, CategoryDeleteTargets>;
  webDeletedIds: string[];
  mcpDeletedIds: string[];
} {
  const rules: Record<string, CategoryDeleteTargets> = {};
  if (Array.isArray(raw)) {
    for (const id of raw) {
      if (typeof id === 'string' && id.trim()) {
        rules[id] = { web: true, mcp: true };
      }
    }
  } else if (raw && typeof raw === 'object') {
    const obj = raw as {
      rules?: Record<string, Partial<CategoryDeleteTargets>>;
      deletedIds?: unknown;
    };
    if (obj.rules && typeof obj.rules === 'object') {
      for (const [id, r] of Object.entries(obj.rules)) {
        const web = Boolean(r?.web);
        const mcp = Boolean(r?.mcp);
        if (web || mcp) {
          rules[id] = { web, mcp };
        }
      }
    } else if (Array.isArray(obj.deletedIds)) {
      for (const id of obj.deletedIds) {
        if (typeof id === 'string' && id.trim()) {
          rules[id] = { web: true, mcp: true };
        }
      }
    }
  }
  const webDeletedIds = Object.entries(rules)
    .filter(([, r]) => r.web)
    .map(([id]) => id);
  const mcpDeletedIds = Object.entries(rules)
    .filter(([, r]) => r.mcp)
    .map(([id]) => id);
  return { rules, webDeletedIds, mcpDeletedIds };
}

export function getWebDeletedCategoryIds(
  rules?: Record<string, CategoryDeleteTargets>,
  legacyDeletedIds?: string[]
): string[] {
  if (rules && typeof rules === 'object') {
    return Object.entries(rules)
      .filter(([, r]) => Boolean(r?.web))
      .map(([id]) => id);
  }
  return Array.isArray(legacyDeletedIds) ? legacyDeletedIds : [];
}

export function getMcpDeletedCategoryIds(
  rules?: Record<string, CategoryDeleteTargets>,
  legacyDeletedIds?: string[]
): string[] {
  if (rules && typeof rules === 'object') {
    return Object.entries(rules)
      .filter(([, r]) => Boolean(r?.mcp))
      .map(([id]) => id);
  }
  return Array.isArray(legacyDeletedIds) ? legacyDeletedIds : [];
}

function loadSettings(): AdminSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_ADMIN_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_ADMIN_SETTINGS,
      ...parsed,
      openAiApiKey: '',
      customPaymentMethods:
        parsed.customPaymentMethods && Array.isArray(parsed.customPaymentMethods) && parsed.customPaymentMethods.length > 0
          ? parsed.customPaymentMethods
          : DEFAULT_ADMIN_SETTINGS.customPaymentMethods,
      duitkuConfig: {
        ...DEFAULT_DUITKU_CONFIG,
        isEnabled:
          typeof parsed.duitkuConfig?.isEnabled === 'boolean'
            ? parsed.duitkuConfig.isEnabled
            : DEFAULT_DUITKU_CONFIG.isEnabled,
        environment:
          parsed.duitkuConfig?.environment === 'production' ? 'production' : 'sandbox',
        expiryPeriod: Number(parsed.duitkuConfig?.expiryPeriod) || DEFAULT_DUITKU_CONFIG.expiryPeriod,
      },
      supportConfig: {
        ...DEFAULT_SUPPORT_CONFIG,
        ...(parsed.supportConfig || {}),
        faqs:
          parsed.supportConfig?.faqs && Array.isArray(parsed.supportConfig.faqs) && parsed.supportConfig.faqs.length > 0
            ? parsed.supportConfig.faqs
            : DEFAULT_SUPPORT_CONFIG.faqs,
      },
      ...(() => {
        const parsedDelete = parsed.categoryDeleteRules
          ? parseCategoryDeleteValue({ rules: parsed.categoryDeleteRules })
          : parseCategoryDeleteValue({ deletedIds: parsed.deletedCategoryIds || [] });
        return {
          categoryDeleteRules: parsedDelete.rules,
          deletedCategoryIds: parsedDelete.webDeletedIds,
          categoryHighlights: parseCategoryHighlightsValue(parsed.categoryHighlights),
          categoryOrder: parseCategoryOrderValue(parsed.categoryOrder),
        };
      })(),
    };
  } catch {
    return DEFAULT_ADMIN_SETTINGS;
  }
}

function purgeLegacyPinHashFromStorage(): void {
  try {
    localStorage.removeItem(PIN_HASH_KEY);
  } catch { /* noop */ }
}
purgeLegacyPinHashFromStorage();

function loadAttemptState(): { failedAttempts: number; lockedUntil: number | null } {
  try {
    const raw = localStorage.getItem(ATTEMPT_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntil: null };
    return JSON.parse(raw);
  } catch {
    return { failedAttempts: 0, lockedUntil: null };
  }
}

function saveAttemptState(failedAttempts: number, lockedUntil: number | null): void {
  try {
    localStorage.setItem(ATTEMPT_KEY, JSON.stringify({ failedAttempts, lockedUntil }));
  } catch { /* noop */ }
}

function loadSession(): { expiresAt: number | null; isAuthenticated: boolean } {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return { expiresAt: null, isAuthenticated: false };
    const parsed = JSON.parse(raw);
    if (parsed.expiresAt && Date.now() < parsed.expiresAt) {
      return { expiresAt: parsed.expiresAt, isAuthenticated: true };
    }
    sessionStorage.removeItem(SESSION_KEY);
    return { expiresAt: null, isAuthenticated: false };
  } catch {
    return { expiresAt: null, isAuthenticated: false };
  }
}

function saveSession(expiresAt: number): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ expiresAt }));
  } catch { /* noop */ }
}

function clearSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch { /* noop */ }
}

// ─── Multi-tab & Real-time Sync Broadcast ──────────────────────────────────────
let adminSyncChannel: BroadcastChannel | null = null;
function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!adminSyncChannel) {
    try {
      adminSyncChannel = new BroadcastChannel('fixprom_admin_sync');
    } catch (e) {
      console.warn('BroadcastChannel error', e);
    }
  }
  return adminSyncChannel;
}

function notifyAdminSync(key: string) {
  try {
    getBroadcastChannel()?.postMessage({
      type: 'ADMIN_SETTINGS_CHANGED',
      key,
      timestamp: Date.now(),
    });
  } catch (e) {
    console.warn('Failed to postMessage to BroadcastChannel', e);
  }
}

export async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const rawPin = sessionStorage.getItem('fixprom_admin_raw_pin') || '';
    if (rawPin) headers['x-admin-pin'] = rawPin;
  } catch {
    // ignore sessionStorage error
  }
  try {
    if (isSupabaseConfigured()) {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }
    }
  } catch {
    // ignore session error
  }
  return headers;
}

// ─── Backend admin-settings API (bypasses RLS with Service Role Key) ──────────
async function adminApiPost(
  action: string,
  payload: unknown
): Promise<{ ok: boolean; error?: string;[key: string]: any }> {
  const rawPin = (() => {
    try { return sessionStorage.getItem('fixprom_admin_raw_pin') || ''; } catch { return ''; }
  })();

  try {
    const headers = await getAdminAuthHeaders();
    const res = await fetch('/api/admin-users', {
      method: 'POST',
      headers,
      body: JSON.stringify({ action, pin: rawPin, payload }),
    });
    const json = await res.json() as { ok: boolean; error?: string;[key: string]: any };
    return json;
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Network error calling admin API' };
  }
}

// ─── Store ───────────────────────────────────────────────────────────────────
const initialSession = loadSession();
const initialAttempts = loadAttemptState();

export const useAdminStore = create<AdminState>((set, get) => ({
  isAuthenticated: initialSession.isAuthenticated,
  sessionExpiresAt: initialSession.expiresAt,
  failedAttempts: initialAttempts.failedAttempts,
  lockedUntil: initialAttempts.lockedUntil,
  settings: loadSettings(),

  login: (pin: string) => {
    const now = Date.now();
    const { lockedUntil, failedAttempts } = get();

    if (lockedUntil && now < lockedUntil) return 'locked';

    if (lockedUntil && now >= lockedUntil) {
      set({ lockedUntil: null, failedAttempts: 0 });
      saveAttemptState(0, null);
    }

    const cleanPin = String(pin || '').trim();
    if (!cleanPin) return 'wrong_pin';

    // Always verify PIN server-side via /api/admin-users (zero client-bundle PIN hash)
    void (async () => {
      try {
        const headers = await getAdminAuthHeaders();
        headers['x-admin-pin'] = cleanPin;
        const res = await fetch('/api/admin-users', {
          method: 'POST',
          headers,
          body: JSON.stringify({ action: 'verify_admin_session', pin: cleanPin }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          retryAfterSec?: number;
        };
        if (res.ok && data?.ok) {
          const expiresAt = Date.now() + SESSION_TIMEOUT_MS;
          saveSession(expiresAt);
          saveAttemptState(0, null);
          try { sessionStorage.setItem('fixprom_admin_raw_pin', cleanPin); } catch { /* noop */ }
          set({ isAuthenticated: true, sessionExpiresAt: expiresAt, failedAttempts: 0, lockedUntil: null });
        } else {
          const newAttempts = failedAttempts + 1;
          const serverLockMs =
            res.status === 429 && data?.retryAfterSec ? data.retryAfterSec * 1000 : 0;
          const newLocked =
            serverLockMs > 0
              ? Date.now() + serverLockMs
              : newAttempts >= MAX_ATTEMPTS
              ? Date.now() + LOCKOUT_MS
              : null;
          saveAttemptState(newAttempts, newLocked);
          set({ failedAttempts: newAttempts, lockedUntil: newLocked });
        }
      } catch {
        // Network failure — remain unauthenticated (fail closed)
      }
    })();

    return 'success';
  },

  logout: () => {
    clearSession();
    try { sessionStorage.removeItem('fixprom_admin_raw_pin'); } catch { /* noop */ }
    try { localStorage.removeItem(SETTINGS_KEY); } catch { /* noop */ }
    try { localStorage.removeItem(PIN_HASH_KEY); } catch { /* noop */ }
    set((state) => ({
      isAuthenticated: false,
      sessionExpiresAt: null,
      contactMessages: [],
      settings: sanitizeSettingsForLocalStorage(state.settings),
    }));
  },

  checkSession: () => {
    const { sessionExpiresAt } = get();
    if (!sessionExpiresAt || Date.now() >= sessionExpiresAt) {
      clearSession();
      try { sessionStorage.removeItem('fixprom_admin_raw_pin'); } catch { /* noop */ }
      set((state) => ({
        isAuthenticated: false,
        sessionExpiresAt: null,
        contactMessages: [],
        settings: sanitizeSettingsForLocalStorage(state.settings),
      }));
      return false;
    }
    return true;
  },

  refreshSession: () => {
    const expiresAt = Date.now() + SESSION_TIMEOUT_MS;
    saveSession(expiresAt);
    set({ sessionExpiresAt: expiresAt });
  },

  updateAdminPin: (_currentPin: string, newPin: string) => {
    void adminApiPost('rotate_admin_pin', { newPin: String(newPin || '').trim() });
    return true;
  },

  updateSettings: (partial) => {
    const next = { ...get().settings, ...partial };
    try {
      // Never write raw merchant API keys or proprietary prompt overrides to persistent localStorage
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettingsForLocalStorage(next)));
    } catch { /* noop */ }
    set({ settings: next });
  },

  resetToDefaults: () => {
    try {
      localStorage.removeItem(SETTINGS_KEY);
    } catch { /* noop */ }
    set({ settings: DEFAULT_ADMIN_SETTINGS });
  },

  fetchPaymentMethods: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'payment_accounts')
        .single();
      if (!error && data?.value && Array.isArray(data.value) && data.value.length > 0) {
        const methods = data.value as DynamicPaymentMethod[];
        get().updateSettings({ customPaymentMethods: methods });
        return methods;
      }
    } catch (e) {
      console.warn('Failed to fetch remote payment accounts', e);
    }
    const current = get().settings.customPaymentMethods || DEFAULT_PAYMENT_ACCOUNTS;
    return current;
  },

  savePaymentMethods: async (methods: DynamicPaymentMethod[]) => {
    // Also keep legacy fields in sync if bca, mandiri, qris, or dana are present
    const legacyUpdates: Partial<AdminSettings> = { customPaymentMethods: methods };
    const bca = methods.find((m) => m.id === 'bca');
    if (bca) {
      legacyUpdates.bcaNumber = bca.accountNumber;
      legacyUpdates.bcaHolder = bca.accountHolder;
    }
    const mandiri = methods.find((m) => m.id === 'mandiri');
    if (mandiri) {
      legacyUpdates.mandiriNumber = mandiri.accountNumber;
      legacyUpdates.mandiriHolder = mandiri.accountHolder;
    }
    const qris = methods.find((m) => m.id === 'qris');
    if (qris) {
      legacyUpdates.qrisNmid = qris.accountNumber;
      legacyUpdates.qrisHolder = qris.accountHolder;
    }
    const dana = methods.find((m) => m.id === 'dana');
    if (dana) {
      legacyUpdates.danaNumber = dana.accountNumber;
      legacyUpdates.danaHolder = dana.accountHolder;
    }

    get().updateSettings(legacyUpdates);

    // Persist to Supabase via admin-settings API (bypasses RLS)
    const payResult = await adminApiPost('save_payment_methods', methods);
    if (!payResult.ok) {
      console.warn('Failed to persist payment accounts:', payResult.error);
    }

    // Broadcast change across tabs
    notifyAdminSync('payment_accounts');
  },

  addPaymentMethod: async (method) => {
    const current = get().settings.customPaymentMethods || [...DEFAULT_PAYMENT_ACCOUNTS];
    const slug = (
      method.id ||
      method.name.toLowerCase().replace(/[^a-z0-9]/g, '') ||
      `pay_${Date.now()}`
    ).trim();

    const newEntry: DynamicPaymentMethod = {
      id: slug,
      name: method.name.trim(),
      accountNumber: method.accountNumber.trim(),
      accountHolder: method.accountHolder.trim(),
      icon: method.icon || '🏦',
      category: method.category || 'bank',
      isActive: method.isActive !== undefined ? method.isActive : true,
      instructions:
        method.instructions && method.instructions.length > 0
          ? method.instructions
          : [
            `Lakukan pembayaran ke ${method.name} sesuai nominal invoice.`,
            'Simpan bukti transfer/pembayaran berhasil untuk konfirmasi WhatsApp.',
          ],
    };

    const updated = [...current.filter((m) => m.id !== slug), newEntry];
    await get().savePaymentMethods(updated);
  },

  updatePaymentMethod: async (id, updated) => {
    const current = get().settings.customPaymentMethods || [...DEFAULT_PAYMENT_ACCOUNTS];
    const next = current.map((m) => (m.id === id ? { ...m, ...updated } : m));
    await get().savePaymentMethods(next);
  },

  deletePaymentMethod: async (id) => {
    const current = get().settings.customPaymentMethods || [...DEFAULT_PAYMENT_ACCOUNTS];
    const next = current.filter((m) => m.id !== id);
    await get().savePaymentMethods(next);
  },

  togglePaymentMethod: async (id) => {
    const current = get().settings.customPaymentMethods || [...DEFAULT_PAYMENT_ACCOUNTS];
    const next = current.map((m) => (m.id === id ? { ...m, isActive: !m.isActive } : m));
    await get().savePaymentMethods(next);
  },

  resetPaymentMethodsToDefault: async () => {
    await get().savePaymentMethods([...DEFAULT_PAYMENT_ACCOUNTS]);
  },

  fetchDuitkuConfig: async () => {
    if (!get().isAuthenticated) {
      if (typeof window !== 'undefined' && typeof fetch === 'function') {
        try {
          const pubRes = await fetch(`/api/admin-users?action=get_public_settings&_t=${Date.now()}`, {
            cache: 'no-store',
          });
          if (pubRes.ok) {
            const pubJson = (await pubRes.json()) as {
              ok?: boolean;
              settings?: { duitku_public?: Partial<DuitkuConfig> };
            };
            if (pubJson?.ok && pubJson.settings?.duitku_public) {
              const mergedPub: DuitkuConfig = {
                ...(get().settings.duitkuConfig || DEFAULT_DUITKU_CONFIG),
                ...pubJson.settings.duitku_public,
              };
              get().updateSettings({ duitkuConfig: mergedPub });
              return mergedPub;
            }
          }
        } catch {
          // Use cached public state when offline
        }
      }
      return get().settings.duitkuConfig || DEFAULT_DUITKU_CONFIG;
    }
    try {
      const res = await adminApiPost('get_admin_settings', { keys: ['duitku_config'] });
      const remote = res.settings?.duitku_config as DuitkuConfig | undefined;
      if (res.ok && remote && typeof remote === 'object') {
        const merged: DuitkuConfig = { ...DEFAULT_DUITKU_CONFIG, ...remote };
        get().updateSettings({ duitkuConfig: merged });
        return merged;
      }
    } catch (e) {
      console.warn('Failed to fetch duitku_config from Admin API', e);
    }
    return get().settings.duitkuConfig || DEFAULT_DUITKU_CONFIG;
  },

  saveDuitkuConfig: async (configUpdate) => {
    const current = get().settings.duitkuConfig || DEFAULT_DUITKU_CONFIG;
    const merged: DuitkuConfig = { ...current, ...configUpdate };

    get().updateSettings({ duitkuConfig: merged });

    const duitkuResult = await adminApiPost('save_duitku_config', merged);
    if (!duitkuResult.ok) {
      console.warn('Failed to persist duitku_config:', duitkuResult.error);
    }

    // Broadcast change across tabs
    notifyAdminSync('duitku_config');
  },

  fetchCategoryPromptOverrides: async () => {
    if (!get().isAuthenticated) {
      return get().settings.categoryPromptOverrides || { categories: {} };
    }
    try {
      const res = await adminApiPost('get_admin_settings', { keys: [CATEGORY_PROMPT_SETTINGS_KEY] });
      const remote = res.settings?.[CATEGORY_PROMPT_SETTINGS_KEY] as Partial<CategoryPromptOverrides> | undefined;
      const normalized: CategoryPromptOverrides = {
        categories: remote?.categories && typeof remote.categories === 'object'
          ? remote.categories
          : {},
      };
      if (res.ok) {
        get().updateSettings({ categoryPromptOverrides: normalized });
        return normalized;
      }
    } catch (e) {
      console.warn('Failed to fetch category_prompt_overrides from Admin API', e);
    }
    return get().settings.categoryPromptOverrides || { categories: {} };
  },

  saveCategoryPromptOverrides: async (overrides: CategoryPromptOverrides) => {
    const normalized: CategoryPromptOverrides = {
      categories: overrides?.categories || {},
    };
    get().updateSettings({ categoryPromptOverrides: normalized });
    const result = await adminApiPost('save_category_prompt_overrides', normalized);
    if (!result.ok) {
      console.warn('Failed to persist category_prompt_overrides:', result.error);
      throw new Error(result.error || 'Gagal menyimpan System Prompt kategori ke Supabase');
    }
    notifyAdminSync(CATEGORY_PROMPT_SETTINGS_KEY);
  },

  resetCategoryPromptOverrides: async () => {
    await get().saveCategoryPromptOverrides({ categories: {} });
  },

  optimizeCategoryPromptWithAi: async ({ categoryId, categoryName, currentFields }) => {
    const res = await adminApiPost('optimize_category_prompt_ai', {
      categoryId,
      categoryName,
      currentFields,
    });
    if (!res.ok) {
      return {
        ok: false,
        error: res.error || 'Gagal mengoptimasi prompt kategori dengan AI.',
      };
    }
    const nextOverrides: CategoryPromptOverrides = {
      categories: res.overrides?.categories || get().settings.categoryPromptOverrides?.categories || {},
    };
    get().updateSettings({ categoryPromptOverrides: nextOverrides });
    notifyAdminSync(CATEGORY_PROMPT_SETTINGS_KEY);
    return {
      ok: true,
      matchedTrendsCount: Number(res.matchedTrendsCount) || 0,
      optimizedCategory: res.optimizedCategory,
      overrides: nextOverrides,
    };
  },

  fetchPricingConfig: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'pricing_config')
        .maybeSingle();

      if (!error && data && data.value) {
        const val = data.value as {
          proPriceMonthly?: number;
          proPriceYearly?: number;
          studioPriceMonthly?: number;
          studioPriceYearly?: number;
          trialDurationHours?: number;
          adminWhatsApp?: string;
        };
        const proPriceMonthly = Number(val.proPriceMonthly) || 69000;
        const proPriceYearly = Number(val.proPriceYearly) || 599000;
        const studioPriceMonthly = Number(val.studioPriceMonthly) || 149000;
        const studioPriceYearly = Number(val.studioPriceYearly) || 1290000;
        const trialDurationHours = Math.max(1, Number(val.trialDurationHours) || 24);
        const adminWhatsApp =
          typeof val.adminWhatsApp === 'string'
            ? val.adminWhatsApp
            : get().settings.adminWhatsApp || '';
        get().updateSettings({
          proPriceMonthly,
          proPriceYearly,
          studioPriceMonthly,
          studioPriceYearly,
          trialDurationHours,
          adminWhatsApp,
        });
        return {
          proPriceMonthly,
          proPriceYearly,
          studioPriceMonthly,
          studioPriceYearly,
          trialDurationHours,
          adminWhatsApp,
        };
      }
    } catch (e) {
      console.warn('Failed to fetch pricing_config from Supabase', e);
    }
    return {
      proPriceMonthly: get().settings.proPriceMonthly || 69000,
      proPriceYearly: get().settings.proPriceYearly || 599000,
      studioPriceMonthly: get().settings.studioPriceMonthly || 149000,
      studioPriceYearly: get().settings.studioPriceYearly || 1290000,
      trialDurationHours: get().settings.trialDurationHours || 24,
      adminWhatsApp: get().settings.adminWhatsApp || '',
    };
  },

  savePricingConfig: async (pricing) => {
    const proPriceMonthly = Number(pricing.proPriceMonthly) || 69000;
    const proPriceYearly = Number(pricing.proPriceYearly) || 599000;
    const studioPriceMonthly = Number(pricing.studioPriceMonthly) || get().settings.studioPriceMonthly || 149000;
    const studioPriceYearly = Number(pricing.studioPriceYearly) || get().settings.studioPriceYearly || 1290000;
    const trialDurationHours = Math.max(
      1,
      Number(pricing.trialDurationHours ?? get().settings.trialDurationHours) || 24
    );
    const adminWhatsApp =
      pricing.adminWhatsApp !== undefined
        ? pricing.adminWhatsApp.trim()
        : (get().settings.adminWhatsApp || '').trim();

    get().updateSettings({
      proPriceMonthly,
      proPriceYearly,
      studioPriceMonthly,
      studioPriceYearly,
      trialDurationHours,
      adminWhatsApp,
    });

    const pricingResult = await adminApiPost('save_pricing_config', {
      proPriceMonthly,
      proPriceYearly,
      studioPriceMonthly,
      studioPriceYearly,
      trialDurationHours,
      adminWhatsApp,
    });
    if (!pricingResult.ok) {
      console.warn('Failed to persist pricing_config:', pricingResult.error);
    }

    notifyAdminSync('pricing_config');
  },

  fetchByokConfig: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'byok_config')
        .maybeSingle();

      if (!error && data?.value && typeof data.value === 'object') {
        const byokEnabled = (data.value as { byokEnabled?: boolean }).byokEnabled !== false;
        get().updateSettings({ byokEnabled });
        return { byokEnabled };
      }
    } catch (e) {
      console.warn('Failed to fetch byok_config from Supabase', e);
    }
    return { byokEnabled: get().settings.byokEnabled !== false };
  },

  saveByokConfig: async ({ byokEnabled }) => {
    const cleanEnabled = Boolean(byokEnabled);
    get().updateSettings({ byokEnabled: cleanEnabled });

    const res = await adminApiPost('save_byok_config', { byokEnabled: cleanEnabled });
    if (!res.ok) {
      console.warn('Failed to persist byok_config:', res.error);
    }

    notifyAdminSync('byok_config');
  },

  syncAllRemoteSettings: async () => {
    // Fast single-roundtrip public settings sync via serverless endpoint (uses Service Role Key on backend)
    if (typeof window !== 'undefined' && typeof fetch === 'function') {
      try {
        const res = await fetch(`/api/admin-users?action=get_public_settings&_t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const json = (await res.json()) as { ok?: boolean; settings?: Record<string, any> };
          if (json?.ok && json.settings && typeof json.settings === 'object') {
            const map = json.settings;
            const partial: Partial<AdminSettings> = {};

            if (Array.isArray(map.payment_accounts) && map.payment_accounts.length > 0) {
              partial.customPaymentMethods = map.payment_accounts as DynamicPaymentMethod[];
            }
            if (map.duitku_public && typeof map.duitku_public === 'object') {
              partial.duitkuConfig = {
                ...(get().settings.duitkuConfig || DEFAULT_DUITKU_CONFIG),
                ...map.duitku_public,
              };
            }
            if (map[CATEGORY_PROMPT_SETTINGS_KEY] && typeof map[CATEGORY_PROMPT_SETTINGS_KEY] === 'object') {
              partial.categoryPromptOverrides = {
                categories: map[CATEGORY_PROMPT_SETTINGS_KEY].categories || {},
              };
            }
            if (map.pricing_config && typeof map.pricing_config === 'object') {
              const p = map.pricing_config;
              partial.proPriceMonthly = Number(p.proPriceMonthly) || 69000;
              partial.proPriceYearly = Number(p.proPriceYearly) || 599000;
              partial.studioPriceMonthly = Number(p.studioPriceMonthly) || 149000;
              partial.studioPriceYearly = Number(p.studioPriceYearly) || 1290000;
              partial.trialDurationHours = Math.max(1, Number(p.trialDurationHours) || 24);
              if (typeof p.adminWhatsApp === 'string') {
                partial.adminWhatsApp = p.adminWhatsApp;
              }
            }
            if (map.byok_config && typeof map.byok_config === 'object') {
              partial.byokEnabled = map.byok_config.byokEnabled !== false;
            }
            if (map[LLM_CONFIG_SETTINGS_KEY] && typeof map[LLM_CONFIG_SETTINGS_KEY] === 'object') {
              Object.assign(partial, normalizeLlmConfig(map[LLM_CONFIG_SETTINGS_KEY]));
            }
            if (map[AI_MODEL_GALLERY_SETTINGS_KEY] && typeof map[AI_MODEL_GALLERY_SETTINGS_KEY] === 'object') {
              partial.aiModelGalleryOverrides = normalizeGalleryOverrides(
                map[AI_MODEL_GALLERY_SETTINGS_KEY] as Record<string, unknown>
              );
            }
            if (map.support_config && typeof map.support_config === 'object') {
              partial.supportConfig = {
                ...DEFAULT_SUPPORT_CONFIG,
                ...map.support_config,
                faqs:
                  Array.isArray(map.support_config.faqs) && map.support_config.faqs.length > 0
                    ? map.support_config.faqs
                    : DEFAULT_SUPPORT_CONFIG.faqs,
              };
            }
            if (map.hidden_categories !== undefined) {
              const { rules, hiddenIds } = parseCategoryVisibilityValue(map.hidden_categories);
              partial.categoryVisibility = rules;
              partial.hiddenCategoryIds = hiddenIds;
            }
            if (map.deleted_categories !== undefined) {
              const { rules, webDeletedIds } = parseCategoryDeleteValue(map.deleted_categories);
              partial.categoryDeleteRules = rules;
              partial.deletedCategoryIds = webDeletedIds;
            }
            if (map.category_highlights !== undefined) {
              partial.categoryHighlights = parseCategoryHighlightsValue(map.category_highlights);
            }
            if (map[CATEGORY_ORDER_SETTINGS_KEY] !== undefined) {
              partial.categoryOrder = parseCategoryOrderValue(map[CATEGORY_ORDER_SETTINGS_KEY]);
            }
            if (map[TREND_RADAR_SETTINGS_KEY] && typeof map[TREND_RADAR_SETTINGS_KEY] === 'object') {
              const syncedTrends = useTrendStore
                .getState()
                .applyTrendRadarConfig(map[TREND_RADAR_SETTINGS_KEY] as Partial<TrendRadarConfig>);
              partial.trendRadarConfig = syncedTrends;
            }

            if (Object.keys(partial).length > 0) {
              get().updateSettings(partial);
            }
            void useTrendStore.getState().triggerBackgroundAutoRefreshIfDue();
            return;
          }
        }
      } catch {
        // Fallback to direct Supabase reads below (e.g. local Vite-only or unit tests)
      }
    }

    await Promise.allSettled([
      get().fetchPaymentMethods(),
      get().fetchPricingConfig(),
      get().fetchByokConfig(),
      get().fetchLlmConfig(),
      get().fetchAiModelGalleryOverrides(),
      get().fetchTrendRadarConfig(),
      get().fetchSupportConfig(),
      get().fetchHiddenCategoryIds(),
      get().fetchDeletedCategoryIds(),
      get().fetchCategoryHighlights(),
      get().fetchCategoryOrder(),
    ]);
  },

  fetchLlmConfig: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', LLM_CONFIG_SETTINGS_KEY)
        .maybeSingle();

      if (!error && data && data.value && typeof data.value === 'object') {
        const normalized = normalizeLlmConfig(data.value);
        get().updateSettings(normalized);
        return normalized;
      }
    } catch (e) {
      console.warn('Failed to fetch llm_config from Supabase', e);
    }
    const current = get().settings;
    return normalizeLlmConfig({
      defaultModel: current.defaultModel,
      geminiImageModel: current.geminiImageModel,
      temperature: current.temperature,
      visionTemperature: current.visionTemperature,
      visionReasoningEffort: current.visionReasoningEffort,
      enablePromptCaching: current.enablePromptCaching,
    });
  },

  saveLlmConfig: async (config) => {
    const current = get().settings;
    const normalized = normalizeLlmConfig({
      defaultModel: config.defaultModel ?? current.defaultModel,
      geminiImageModel: config.geminiImageModel ?? current.geminiImageModel,
      temperature: config.temperature ?? current.temperature,
      visionTemperature: config.visionTemperature ?? current.visionTemperature,
      visionReasoningEffort: config.visionReasoningEffort ?? current.visionReasoningEffort,
      enablePromptCaching: config.enablePromptCaching ?? current.enablePromptCaching,
    });

    get().updateSettings(normalized);

    const llmResult = await adminApiPost('save_llm_config', normalized);
    if (!llmResult.ok) {
      console.warn('Failed to persist llm_config:', llmResult.error);
    }

    notifyAdminSync(LLM_CONFIG_SETTINGS_KEY);
  },

  fetchPlatformLlmKeys: async () => {
    return (await adminApiPost('get_platform_llm_keys', {})) as PlatformLlmKeysStatusResponse;
  },

  managePlatformLlmKey: async (operation, slot, reauthPin, apiKey) => {
    return adminApiPost(`${operation}_platform_llm_key`, {
      slot, reauthPin,
      ...(operation === 'save' ? { apiKey } : {}),
      ...(operation === 'delete' ? { confirmDelete: slot } : {}),
    });
  },

  requestManualActivationEmail: async (payload) => {
    return await adminApiPost('request_manual_activation_email', {
      email: payload.email,
      planTier: payload.planTier,
      durationMonths: payload.durationMonths,
      customDays: payload.customDays,
      reason: payload.notes,
      payload,
    });
  },

  listManualActivationInvites: async () => {
    return await adminApiPost('list_manual_activation_invites', {});
  },

  revokeManualActivationInvite: async (inviteId) => {
    return await adminApiPost('revoke_manual_activation_invite', { inviteId });
  },

  fetchAiModelGalleryOverrides: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', AI_MODEL_GALLERY_SETTINGS_KEY)
        .maybeSingle();

      if (!error && data && data.value && typeof data.value === 'object') {
        const normalized = normalizeGalleryOverrides(data.value as Record<string, unknown>);
        get().updateSettings({ aiModelGalleryOverrides: normalized });
        return normalized;
      }
    } catch (e) {
      console.warn('Failed to fetch ai_model_gallery_overrides from Supabase', e);
    }
    return get().settings.aiModelGalleryOverrides || {};
  },

  saveAiModelGalleryOverrides: async (overrides) => {
    const normalized = normalizeGalleryOverrides(overrides as Record<string, unknown>);
    get().updateSettings({ aiModelGalleryOverrides: normalized });

    const res = await adminApiPost('save_ai_model_gallery_overrides', normalized);
    if (!res.ok) {
      console.warn('Failed to persist ai_model_gallery_overrides:', res.error);
      return { ok: false, error: res.error || 'Gagal menyimpan AI Model Gallery ke Supabase' };
    }

    notifyAdminSync(AI_MODEL_GALLERY_SETTINGS_KEY);
    return { ok: true };
  },

  resetAiModelGalleryOverrides: async () => {
    return get().saveAiModelGalleryOverrides({});
  },

  fetchTrendRadarConfig: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', TREND_RADAR_SETTINGS_KEY)
        .maybeSingle();

      if (!error && data?.value && typeof data.value === 'object') {
        const synced = useTrendStore
          .getState()
          .applyTrendRadarConfig(data.value as Partial<TrendRadarConfig>);
        get().updateSettings({ trendRadarConfig: synced });
        void useTrendStore.getState().triggerBackgroundAutoRefreshIfDue();
        return synced;
      }
    } catch (e) {
      console.warn('Failed to fetch trend_radar_config from Supabase', e);
    }
    return useTrendStore.getState().config;
  },

  saveTrendRadarConfig: async (config) => {
    const current = useTrendStore.getState().config;
    const isReset = Boolean(config.resetToDefault);
    const mergedRaw: Partial<TrendRadarConfig> = isReset
      ? {
        autoRefreshEnabled: config.autoRefreshEnabled ?? true,
        refreshIntervalDays: config.refreshIntervalDays ?? 7,
        lastAutoRefreshedAt: null,
        lastManualSavedAt: null,
        lastRefreshSource: 'default',
        items: VERIFIED_TREND_OBSERVATIONS,
      }
      : {
        ...current,
        ...config,
        lastManualSavedAt: new Date().toISOString(),
        lastRefreshSource: config.lastRefreshSource || 'admin_manual',
      };

    const normalized = useTrendStore.getState().applyTrendRadarConfig(mergedRaw);
    get().updateSettings({ trendRadarConfig: normalized });

    const res = await adminApiPost('save_trend_radar_config', {
      ...normalized,
      resetToDefault: isReset,
    });
    if (!res.ok) {
      console.warn('Failed to persist trend_radar_config:', res.error);
      return { ok: false, error: res.error || 'Gagal menyimpan Trend Radar ke Supabase' };
    }

    const authoritative = res.config
      ? useTrendStore.getState().applyTrendRadarConfig(res.config as Partial<TrendRadarConfig>)
      : normalized;
    get().updateSettings({ trendRadarConfig: authoritative });
    notifyAdminSync(TREND_RADAR_SETTINGS_KEY);
    return { ok: true, config: authoritative };
  },

  refreshTrendRadarNow: async (currentConfig) => {
    const activeConfig = currentConfig
      ? normalizeTrendRadarConfig(
        { ...useTrendStore.getState().config, ...currentConfig },
        VERIFIED_TREND_OBSERVATIONS
      )
      : useTrendStore.getState().config;

    const res = await adminApiPost('refresh_trend_radar_now', activeConfig);
    if (!res.ok) {
      return {
        ok: false,
        error: res.error || 'Gagal memperbarui Trend Radar via AI Web Search.',
      };
    }

    const updated = useTrendStore
      .getState()
      .applyTrendRadarConfig((res.config || activeConfig) as Partial<TrendRadarConfig>);
    get().updateSettings({ trendRadarConfig: updated });
    notifyAdminSync(TREND_RADAR_SETTINGS_KEY);

    return {
      ok: true,
      source: res.source as TrendRefreshSource | undefined,
      addedOrUpdatedCount: Number(res.addedOrUpdatedCount) || 0,
      config: updated,
    };
  },

  resetTrendRadarToDefault: async () => {
    return get().saveTrendRadarConfig({
      resetToDefault: true,
      autoRefreshEnabled: true,
      refreshIntervalDays: 7,
      items: VERIFIED_TREND_OBSERVATIONS,
    });
  },

  // ─── Help & Support Config ───────────────────────────────────────────────────
  contactMessages: [],

  fetchSupportConfig: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'support_config')
        .maybeSingle();

      if (!error && data?.value) {
        const val = data.value as SupportConfig;
        const merged: SupportConfig = {
          ...DEFAULT_SUPPORT_CONFIG,
          ...val,
          faqs: Array.isArray(val.faqs) && val.faqs.length > 0 ? val.faqs : DEFAULT_SUPPORT_CONFIG.faqs,
        };
        get().updateSettings({ supportConfig: merged });
        return merged;
      }
    } catch (e) {
      console.warn('Failed to fetch support_config from Supabase', e);
    }
    return get().settings.supportConfig || DEFAULT_SUPPORT_CONFIG;
  },

  saveSupportConfig: async (config) => {
    const current = get().settings.supportConfig || DEFAULT_SUPPORT_CONFIG;
    const updated: SupportConfig = {
      ...current,
      ...config,
      faqs: config.faqs || current.faqs,
    };
    get().updateSettings({ supportConfig: updated });

    const supportResult = await adminApiPost('save_support_config', updated);
    if (!supportResult.ok) {
      console.warn('Failed to persist support_config:', supportResult.error);
    }

    notifyAdminSync('support_config');
  },

  fetchHiddenCategoryIds: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'hidden_categories')
        .maybeSingle();

      if (!error && data?.value) {
        const { rules, hiddenIds } = parseCategoryVisibilityValue(data.value);
        get().updateSettings({ categoryVisibility: rules, hiddenCategoryIds: hiddenIds });
        return hiddenIds;
      }
    } catch (e) {
      console.warn('Failed to fetch hidden_categories from Supabase', e);
    }
    return get().settings.hiddenCategoryIds || [];
  },

  saveCategoryVisibility: async (map) => {
    const cleaned: Record<string, CategoryVisibilityTargets> = {};
    const hiddenIds: string[] = [];
    for (const [catId, rule] of Object.entries(map || {})) {
      const studio = Boolean(rule?.studio);
      const landing = Boolean(rule?.landing);
      const mcp = Boolean(rule?.mcp);
      if (studio || landing || mcp) {
        cleaned[catId] = { studio, landing, mcp };
        hiddenIds.push(catId);
      }
    }

    get().updateSettings({ categoryVisibility: cleaned, hiddenCategoryIds: hiddenIds });

    const catResult = await adminApiPost('save_category_visibility', { rules: cleaned, hiddenIds });
    if (!catResult.ok) {
      console.warn('Failed to persist hidden_categories:', catResult.error);
      return { ok: false, error: catResult.error || 'Gagal menyimpan ke Supabase.' };
    }

    notifyAdminSync('hidden_categories');
    return { ok: true };
  },

  setCategoryTargetVisibility: async (categoryId, target, hidden) => {
    const current = { ...(get().settings.categoryVisibility || {}) };
    const existing = current[categoryId] || { studio: false, landing: false, mcp: false };
    const nextRule: CategoryVisibilityTargets =
      target === 'all'
        ? { studio: hidden, landing: hidden, mcp: hidden }
        : { ...existing, [target]: hidden };

    if (!nextRule.studio && !nextRule.landing && !nextRule.mcp) {
      delete current[categoryId];
    } else {
      current[categoryId] = nextRule;
    }

    return await get().saveCategoryVisibility(current);
  },

  saveHiddenCategoryIds: async (ids) => {
    const map: Record<string, CategoryVisibilityTargets> = {};
    for (const id of ids) {
      if (typeof id === 'string' && id.trim().length > 0) {
        map[id] = { studio: true, landing: true, mcp: true };
      }
    }
    await get().saveCategoryVisibility(map);
  },

  toggleCategoryVisibility: async (categoryId) => {
    const current = get().settings.categoryVisibility?.[categoryId];
    const isAnyHidden = Boolean(current?.studio || current?.landing || current?.mcp);
    await get().setCategoryTargetVisibility(categoryId, 'all', !isAnyHidden);
  },

  fetchCategoryHighlights: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'category_highlights')
        .maybeSingle();
      if (!error && data?.value) {
        const parsed = parseCategoryHighlightsValue(data.value);
        get().updateSettings({ categoryHighlights: parsed });
        return parsed;
      }
    } catch (e) {
      console.warn('Failed to fetch category_highlights from Supabase', e);
    }
    return get().settings.categoryHighlights || {};
  },

  saveCategoryHighlights: async (map) => {
    const cleaned = parseCategoryHighlightsValue(map);
    get().updateSettings({ categoryHighlights: cleaned });

    const res = await adminApiPost('save_category_highlights', { highlights: cleaned });
    if (!res.ok) {
      console.warn('Failed to persist category_highlights:', res.error);
      return { ok: false, error: res.error || 'Gagal menyimpan highlight ke Supabase.' };
    }
    notifyAdminSync('category_highlights');
    return { ok: true };
  },

  setCategoryHighlight: async (categoryId, patch) => {
    const current = { ...(get().settings.categoryHighlights || {}) };
    const existing = current[categoryId] || { enabled: false, badgeText: 'Lagi Viral', pinToTop: true };
    const nextEnabled = typeof patch.enabled === 'boolean' ? patch.enabled : existing.enabled;
    const nextBadge =
      typeof patch.badgeText === 'string'
        ? patch.badgeText.trim().slice(0, 28) || 'Lagi Viral'
        : existing.badgeText || 'Lagi Viral';
    const nextPin = typeof patch.pinToTop === 'boolean' ? patch.pinToTop : existing.pinToTop;

    if (!nextEnabled) {
      delete current[categoryId];
    } else {
      current[categoryId] = {
        enabled: true,
        badgeText: nextBadge,
        pinToTop: nextPin,
      };
    }
    const saved = await get().saveCategoryHighlights(current);
    if (saved.ok && nextEnabled && nextPin) {
      const currentOrder = parseCategoryOrderValue(get().settings.categoryOrder);
      if (currentOrder.length > 0 && currentOrder[0] !== categoryId) {
        await get().saveCategoryOrder([categoryId, ...currentOrder.filter((id) => id !== categoryId)]);
      }
    }
    return saved;
  },

  fetchCategoryOrder: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', CATEGORY_ORDER_SETTINGS_KEY)
        .maybeSingle();
      if (!error && data?.value !== undefined && data?.value !== null) {
        const parsed = parseCategoryOrderValue(data.value);
        get().updateSettings({ categoryOrder: parsed });
        return parsed;
      }
    } catch (e) {
      console.warn('Failed to fetch category_order from Supabase', e);
    }
    return get().settings.categoryOrder || [];
  },

  saveCategoryOrder: async (order) => {
    const cleaned = parseCategoryOrderValue(order);
    const previous = parseCategoryOrderValue(get().settings.categoryOrder);
    get().updateSettings({ categoryOrder: cleaned });
    try {
      const res = await adminApiPost('save_category_order', { order: cleaned });
      if (!res.ok) {
        get().updateSettings({ categoryOrder: previous });
        console.warn('Failed to persist category_order:', res.error);
        return { ok: false, error: res.error || 'Gagal menyimpan urutan kategori ke Supabase.' };
      }
      notifyAdminSync(CATEGORY_ORDER_SETTINGS_KEY);
      return { ok: true };
    } catch (error) {
      get().updateSettings({ categoryOrder: previous });
      return { ok: false, error: error instanceof Error ? error.message : 'Gagal menyimpan urutan kategori ke Supabase.' };
    }
  },

  // ── Soft-delete categories (per target: web, mcp, or both) ────────────────
  fetchDeletedCategoryIds: async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'deleted_categories')
        .maybeSingle();
      if (!error && data?.value) {
        const { rules, webDeletedIds } = parseCategoryDeleteValue(data.value);
        get().updateSettings({ categoryDeleteRules: rules, deletedCategoryIds: webDeletedIds });
        return webDeletedIds;
      }
    } catch (e) {
      console.warn('Failed to fetch deleted_categories from Supabase', e);
    }
    return getWebDeletedCategoryIds(
      get().settings.categoryDeleteRules,
      get().settings.deletedCategoryIds
    );
  },

  softDeleteCategory: async (categoryId: string, target: CategoryDeleteTargetOption = 'both') => {
    const currentRules = { ...(get().settings.categoryDeleteRules || {}) };
    const existing = currentRules[categoryId] || { web: false, mcp: false };
    const nextRule: CategoryDeleteTargets = {
      web: existing.web || target === 'web' || target === 'both',
      mcp: existing.mcp || target === 'mcp' || target === 'both',
    };
    currentRules[categoryId] = nextRule;

    const webDeletedIds = Object.entries(currentRules)
      .filter(([, r]) => r.web)
      .map(([id]) => id);
    const bothDeletedIds = Object.entries(currentRules)
      .filter(([, r]) => r.web && r.mcp)
      .map(([id]) => id);

    // Clean up visibility rules if deleted on both targets
    const visMap = { ...(get().settings.categoryVisibility || {}) };
    if (nextRule.web && nextRule.mcp) {
      delete visMap[categoryId];
    }

    get().updateSettings({
      categoryDeleteRules: currentRules,
      deletedCategoryIds: webDeletedIds,
      categoryVisibility: visMap,
    });

    const result = await adminApiPost('save_deleted_categories', {
      rules: currentRules,
      deletedIds: bothDeletedIds,
    });
    if (result.ok) {
      notifyAdminSync('deleted_categories');
    } else {
      console.warn('Failed to soft-delete category:', result.error);
    }
    return result;
  },

  restoreCategory: async (categoryId: string, target: CategoryDeleteTargetOption = 'both') => {
    const currentRules = { ...(get().settings.categoryDeleteRules || {}) };
    const existing = currentRules[categoryId];
    if (!existing) return { ok: true };

    if (target === 'both') {
      delete currentRules[categoryId];
    } else {
      const nextRule: CategoryDeleteTargets = {
        web: target === 'web' ? false : existing.web,
        mcp: target === 'mcp' ? false : existing.mcp,
      };
      if (!nextRule.web && !nextRule.mcp) {
        delete currentRules[categoryId];
      } else {
        currentRules[categoryId] = nextRule;
      }
    }

    const webDeletedIds = Object.entries(currentRules)
      .filter(([, r]) => r.web)
      .map(([id]) => id);
    const bothDeletedIds = Object.entries(currentRules)
      .filter(([, r]) => r.web && r.mcp)
      .map(([id]) => id);

    get().updateSettings({
      categoryDeleteRules: currentRules,
      deletedCategoryIds: webDeletedIds,
    });

    const result = await adminApiPost('save_deleted_categories', {
      rules: currentRules,
      deletedIds: bothDeletedIds,
    });
    if (result.ok) {
      notifyAdminSync('deleted_categories');
    } else {
      console.warn('Failed to restore category:', result.error);
    }
    return result;
  },

  fetchContactMessages: async (statusFilter?: string) => {
    if (!get().isAuthenticated) {
      return [];
    }
    try {
      const res = await adminApiPost('list_contact_messages', { limit: 200 });
      if (res.ok && Array.isArray(res.messages)) {
        const allMsgs = res.messages as ContactMessage[];
        const filtered =
          statusFilter && statusFilter !== 'all'
            ? allMsgs.filter((m) => m.status === statusFilter)
            : allMsgs;
        set({ contactMessages: filtered });
        return filtered;
      }
    } catch (e) {
      console.warn('Failed to fetch contact messages via Admin API', e);
    }
    return get().contactMessages;
  },

  updateContactMessageStatus: async (id, status, adminNotes) => {
    if (!get().isAuthenticated) return;
    try {
      const res = await adminApiPost('update_contact_message', {
        id,
        status,
        ...(adminNotes !== undefined ? { admin_notes: adminNotes } : {}),
      });
      if (!res.ok) {
        console.warn('Failed to update contact message status:', res.error);
        return;
      }

      set((state) => ({
        contactMessages: state.contactMessages.map((m) =>
          m.id === id ? { ...m, status, admin_notes: adminNotes !== undefined ? adminNotes : m.admin_notes } : m
        ),
      }));
      notifyAdminSync('contact_messages');
    } catch (e) {
      console.warn('Failed to update contact message status', e);
    }
  },

  deleteContactMessage: async (id) => {
    if (!get().isAuthenticated) return;
    try {
      const res = await adminApiPost('delete_contact_message', { id });
      if (!res.ok) {
        console.warn('Failed to delete contact message:', res.error);
        return;
      }

      set((state) => ({
        contactMessages: state.contactMessages.filter((m) => m.id !== id),
      }));
      notifyAdminSync('contact_messages');
    } catch (e) {
      console.warn('Failed to delete contact message', e);
    }
  },

  initRealtimeSync: () => {
    // 1. Initial sync from public settings API (never fetches contact_messages or secrets on public boot)
    void get().syncAllRemoteSettings();

    // 2. Auto-resync on tab focus / visibilitychange (throttled every 5 seconds)
    let lastFocusSyncAt = Date.now();
    const handleFocusOrVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastFocusSyncAt < 5_000) return;
      lastFocusSyncAt = now;
      void get().syncAllRemoteSettings();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleFocusOrVisibility);
      document.addEventListener('visibilitychange', handleFocusOrVisibility);
    }

    // 3. Multi-tab BroadcastChannel listener
    const bc = getBroadcastChannel();
    const handleBroadcast = (event: MessageEvent) => {
      const data = event.data;
      if (data?.type === 'ADMIN_SETTINGS_CHANGED') {
        if (data.key === 'payment_accounts') {
          void get().fetchPaymentMethods();
        } else if (data.key === 'duitku_config') {
          void get().fetchDuitkuConfig();
        } else if (data.key === CATEGORY_PROMPT_SETTINGS_KEY) {
          void get().fetchCategoryPromptOverrides();
        } else if (data.key === 'pricing_config') {
          void get().fetchPricingConfig();
        } else if (data.key === 'byok_config') {
          void get().fetchByokConfig();
        } else if (data.key === LLM_CONFIG_SETTINGS_KEY) {
          void get().fetchLlmConfig();
        } else if (data.key === AI_MODEL_GALLERY_SETTINGS_KEY) {
          void get().fetchAiModelGalleryOverrides();
        } else if (data.key === TREND_RADAR_SETTINGS_KEY) {
          void get().fetchTrendRadarConfig();
        } else if (data.key === 'support_config') {
          void get().fetchSupportConfig();
        } else if (data.key === 'contact_messages') {
          void get().fetchContactMessages();
        } else if (data.key === 'hidden_categories') {
          void get().fetchHiddenCategoryIds();
        } else if (data.key === 'deleted_categories') {
          void get().fetchDeletedCategoryIds();
        } else if (data.key === CATEGORY_ORDER_SETTINGS_KEY) {
          void get().fetchCategoryOrder();
        } else {
          void get().syncAllRemoteSettings();
        }
      }
    };
    if (bc) {
      bc.addEventListener('message', handleBroadcast);
    }

    // 4. Supabase Realtime postgres_changes subscription (system_settings)
    const channel = supabase
      .channel('system_settings_realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'system_settings',
        },
        (payload: any) => {
          const rec = payload?.new as { key?: string; value?: any } | undefined;
          if (rec?.key === 'payment_accounts') {
            if (rec.value && Array.isArray(rec.value)) {
              get().updateSettings({ customPaymentMethods: rec.value });
            } else {
              void get().fetchPaymentMethods();
            }
          } else if (
            rec?.key === 'duitku_config' ||
            rec?.key === 'notification_config' ||
            rec?.key === 'admin_auth_config' ||
            rec?.key === CATEGORY_PROMPT_SETTINGS_KEY
          ) {
            if (get().isAuthenticated) {
              if (rec?.key === 'duitku_config') void get().fetchDuitkuConfig();
              if (rec?.key === CATEGORY_PROMPT_SETTINGS_KEY) void get().fetchCategoryPromptOverrides();
            }
            void get().syncAllRemoteSettings();
          } else if (rec?.key === 'pricing_config') {
            if (rec.value) {
              const val = rec.value as {
                proPriceMonthly?: number;
                proPriceYearly?: number;
                studioPriceMonthly?: number;
                studioPriceYearly?: number;
                trialDurationHours?: number;
                adminWhatsApp?: string;
              };
              get().updateSettings({
                proPriceMonthly: Number(val.proPriceMonthly) || 69000,
                proPriceYearly: Number(val.proPriceYearly) || 599000,
                studioPriceMonthly: Number(val.studioPriceMonthly) || 149000,
                studioPriceYearly: Number(val.studioPriceYearly) || 1290000,
                trialDurationHours: Math.max(1, Number(val.trialDurationHours) || 24),
                adminWhatsApp:
                  typeof val.adminWhatsApp === 'string'
                    ? val.adminWhatsApp
                    : get().settings.adminWhatsApp || '',
              });
            } else {
              void get().fetchPricingConfig();
            }
          } else if (rec?.key === 'byok_config') {
            if (rec.value && typeof rec.value === 'object') {
              get().updateSettings({ byokEnabled: rec.value.byokEnabled !== false });
            } else {
              void get().fetchByokConfig();
            }
          } else if (rec?.key === LLM_CONFIG_SETTINGS_KEY) {
            if (rec.value && typeof rec.value === 'object') {
              get().updateSettings(normalizeLlmConfig(rec.value));
            } else {
              void get().fetchLlmConfig();
            }
          } else if (rec?.key === AI_MODEL_GALLERY_SETTINGS_KEY) {
            if (rec.value && typeof rec.value === 'object') {
              get().updateSettings({
                aiModelGalleryOverrides: normalizeGalleryOverrides(rec.value as Record<string, unknown>),
              });
            } else {
              void get().fetchAiModelGalleryOverrides();
            }
          } else if (rec?.key === TREND_RADAR_SETTINGS_KEY) {
            if (rec.value && typeof rec.value === 'object') {
              const synced = useTrendStore
                .getState()
                .applyTrendRadarConfig(rec.value as Partial<TrendRadarConfig>);
              get().updateSettings({ trendRadarConfig: synced });
            } else {
              void get().fetchTrendRadarConfig();
            }
          } else if (rec?.key === 'support_config') {
            if (rec.value) {
              get().updateSettings({ supportConfig: rec.value });
            } else {
              void get().fetchSupportConfig();
            }
          } else if (rec?.key === 'hidden_categories') {
            if (rec.value) {
              const { rules, hiddenIds } = parseCategoryVisibilityValue(rec.value);
              get().updateSettings({ categoryVisibility: rules, hiddenCategoryIds: hiddenIds });
            } else {
              void get().fetchHiddenCategoryIds();
            }
          } else if (rec?.key === 'deleted_categories') {
            if (rec.value) {
              const { rules, webDeletedIds } = parseCategoryDeleteValue(rec.value);
              get().updateSettings({ categoryDeleteRules: rules, deletedCategoryIds: webDeletedIds });
            } else {
              void get().fetchDeletedCategoryIds();
            }
          } else if (rec?.key === 'category_highlights') {
            if (rec.value) {
              get().updateSettings({ categoryHighlights: parseCategoryHighlightsValue(rec.value) });
            } else {
              void get().fetchCategoryHighlights();
            }
          } else if (rec?.key === CATEGORY_ORDER_SETTINGS_KEY) {
            if (rec.value !== undefined && rec.value !== null) {
              get().updateSettings({ categoryOrder: parseCategoryOrderValue(rec.value) });
            } else {
              void get().fetchCategoryOrder();
            }
          } else {
            void get().syncAllRemoteSettings();
          }
        }
      )
      .subscribe();

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleFocusOrVisibility);
        document.removeEventListener('visibilitychange', handleFocusOrVisibility);
      }
      if (bc) {
        bc.removeEventListener('message', handleBroadcast);
      }
      void supabase.removeChannel(channel);
    };
  },
}));

// ─── Helpers for other stores ─────────────────────────────────────────────────
export function getPaymentAccounts() {
  const { settings } = useAdminStore.getState();
  return {
    bca: { number: settings.bcaNumber, holder: settings.bcaHolder },
    mandiri: { number: settings.mandiriNumber, holder: settings.mandiriHolder },
    qris: { nmid: settings.qrisNmid, holder: settings.qrisHolder },
    dana: { number: settings.danaNumber, holder: settings.danaHolder },
    adminWhatsApp: settings.adminWhatsApp,
    proPriceMonthly: settings.proPriceMonthly,
    proPriceYearly: settings.proPriceYearly,
    list: settings.customPaymentMethods || DEFAULT_PAYMENT_ACCOUNTS,
  };
}
