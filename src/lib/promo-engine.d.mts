export type PromoProductKey =
  | 'pro_monthly'
  | 'pro_yearly'
  | 'studio_monthly'
  | 'studio_yearly'
  | 'topup_100'
  | 'topup_300';

export const PROMO_PRODUCT_KEYS: readonly PromoProductKey[];
export const PROMO_PRODUCT_LABELS: Record<PromoProductKey, string>;
export const DEFAULT_BASE_PRICES: Record<PromoProductKey, number>;
export const MIN_PAYABLE_AMOUNT_IDR: number;

export interface PromoPriceOverride {
  enabled: boolean;
  originalPrice: number;
  salePrice: number;
  label: string;
  startsAt: string | null;
  expiresAt: string | null;
}

export type PromoPricingMap = Partial<Record<PromoProductKey, PromoPriceOverride>>;

export interface ResolvedProductPrice {
  productKey: PromoProductKey;
  basePrice: number;
  originalPrice: number;
  salePrice: number;
  hasStrikethrough: boolean;
  promoDiscountAmount: number;
  promoDiscountPct: number;
  promoLabel: string | null;
}

export interface PromoVoucher {
  id?: string;
  code: string;
  name: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  maxDiscountAmount: number | null;
  minOrderAmount: number;
  applicableProducts: Array<'all' | PromoProductKey>;
  allowStackingWithPromo: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  quotaTotal: number | null;
  quotaUsed: number;
  reservedCount?: number;
  oncePerUser: boolean;
  isActive: boolean;
  showBanner: boolean;
  popupPriority?: number;
  bannerText: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface PublicPromoBanner {
  code: string;
  name: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  maxDiscountAmount: number | null;
  bannerText: string | null;
  applicableProducts: Array<'all' | PromoProductKey>;
  expiresAt: string | null;
}

export interface VoucherEvaluationResult {
  ok: boolean;
  error?: string;
  message?: string;
  voucherCode?: string;
  voucherName?: string;
  discountType?: 'percent' | 'fixed';
  discountValue?: number;
  originalPrice?: number;
  salePrice?: number;
  promoDiscountAmount?: number;
  voucherDiscountAmount?: number;
  totalDiscountAmount?: number;
  finalAmount?: number;
}

export function resolveProductKey(params?: {
  planTier?: string;
  billingCycle?: string;
  topUpPackageId?: string;
}): PromoProductKey;

export function normalizePromoCode(raw: string): string;
export function isWithinScheduleWindow(entry: unknown, nowMs?: number): boolean;
export function normalizePromoPricingMap(raw: unknown): PromoPricingMap;
export function resolveProductPrice(params: {
  productKey: PromoProductKey;
  pricingConfig?: {
    proPriceMonthly?: number;
    proPriceYearly?: number;
    studioPriceMonthly?: number;
    studioPriceYearly?: number;
  } | null;
  promoPricing?: PromoPricingMap | null;
  nowMs?: number;
}): ResolvedProductPrice;
export function normalizeVoucherRow(row: unknown): PromoVoucher | null;
export function evaluateVoucher(params: {
  voucher: PromoVoucher | null;
  productPrice: ResolvedProductPrice;
  alreadyUsedByUser?: boolean;
  nowMs?: number;
}): VoucherEvaluationResult;
