/**
 * Shared Promo Pricing (Harga Coret) & Voucher Calculation Engine.
 * Used identically by Vercel serverless APIs (api/duitku.js, api/admin-users.js),
 * React UI (PricingPage, LandingPage, Admin PromoVoucherManager), and unit tests.
 */

export const PROMO_PRODUCT_KEYS = Object.freeze([
  'pro_monthly',
  'pro_yearly',
  'studio_monthly',
  'studio_yearly',
  'topup_100',
  'topup_300',
]);

export const PROMO_PRODUCT_LABELS = Object.freeze({
  pro_monthly: 'Creator Pro (Bulanan)',
  pro_yearly: 'Creator Pro (Tahunan)',
  studio_monthly: 'Studio Business (Bulanan)',
  studio_yearly: 'Studio Business (Tahunan)',
  topup_100: 'Booster Mini (100 Kredit)',
  topup_300: 'Booster Pro (300 Kredit)',
});

export const DEFAULT_BASE_PRICES = Object.freeze({
  pro_monthly: 69000,
  pro_yearly: 599000,
  studio_monthly: 149000,
  studio_yearly: 1290000,
  topup_100: 25000,
  topup_300: 65000,
});

// Duitku minimum payable invoice amount (IDR) to avoid gateway rejection.
export const MIN_PAYABLE_AMOUNT_IDR = 10000;

export function resolveProductKey({ planTier = 'pro', billingCycle = 'monthly', topUpPackageId = '' } = {}) {
  if (topUpPackageId === 'topup_100' || planTier === 'topup_100') return 'topup_100';
  if (topUpPackageId === 'topup_300' || planTier === 'topup_300') return 'topup_300';
  if (planTier === 'studio') return billingCycle === 'yearly' ? 'studio_yearly' : 'studio_monthly';
  return billingCycle === 'yearly' ? 'pro_yearly' : 'pro_monthly';
}

export function normalizePromoCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function isWithinScheduleWindow(entry, nowMs = Date.now()) {
  if (!entry || typeof entry !== 'object') return false;
  const startsRaw = entry.startsAt ?? entry.starts_at;
  const expiresRaw = entry.expiresAt ?? entry.expires_at;
  if (startsRaw) {
    const startMs = Date.parse(String(startsRaw));
    if (Number.isFinite(startMs) && nowMs < startMs) return false;
  }
  if (expiresRaw) {
    const endMs = Date.parse(String(expiresRaw));
    if (Number.isFinite(endMs) && nowMs >= endMs) return false;
  }
  return true;
}

export function normalizePromoPricingMap(raw) {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const result = {};
  for (const key of PROMO_PRODUCT_KEYS) {
    const item = input[key];
    if (!item || typeof item !== 'object') continue;
    const originalPrice = Math.max(0, Math.round(Number(item.originalPrice) || 0));
    const salePrice = Math.max(0, Math.round(Number(item.salePrice) || 0));
    const label = typeof item.label === 'string' ? item.label.trim().slice(0, 60) : '';
    const startsAt = typeof item.startsAt === 'string' && item.startsAt.trim() ? item.startsAt.trim() : null;
    const expiresAt = typeof item.expiresAt === 'string' && item.expiresAt.trim() ? item.expiresAt.trim() : null;
    result[key] = {
      enabled: Boolean(item.enabled),
      originalPrice,
      salePrice,
      label,
      startsAt,
      expiresAt,
    };
  }
  return result;
}

/**
 * Resolves effective public pricing for one product, applying active Harga Coret override.
 */
export function resolveProductPrice({
  productKey,
  pricingConfig,
  promoPricing,
  nowMs = Date.now(),
}) {
  const baseMap = {
    pro_monthly: Number(pricingConfig?.proPriceMonthly) || DEFAULT_BASE_PRICES.pro_monthly,
    pro_yearly: Number(pricingConfig?.proPriceYearly) || DEFAULT_BASE_PRICES.pro_yearly,
    studio_monthly: Number(pricingConfig?.studioPriceMonthly) || DEFAULT_BASE_PRICES.studio_monthly,
    studio_yearly: Number(pricingConfig?.studioPriceYearly) || DEFAULT_BASE_PRICES.studio_yearly,
    topup_100: DEFAULT_BASE_PRICES.topup_100,
    topup_300: DEFAULT_BASE_PRICES.topup_300,
  };

  const basePrice = Math.max(0, Math.round(baseMap[productKey] || DEFAULT_BASE_PRICES.pro_monthly));
  const override = promoPricing?.[productKey];
  const isOverrideActive =
    Boolean(override?.enabled) && isWithinScheduleWindow(override, nowMs);

  const salePrice =
    isOverrideActive && Number(override.salePrice) >= MIN_PAYABLE_AMOUNT_IDR
      ? Math.round(Number(override.salePrice))
      : basePrice;

  const candidateOriginal =
    isOverrideActive && Number(override.originalPrice) > 0
      ? Math.round(Number(override.originalPrice))
      : 0;

  const hasStrikethrough = isOverrideActive && candidateOriginal > salePrice;
  const originalPrice = hasStrikethrough ? candidateOriginal : salePrice;
  const promoDiscountAmount = hasStrikethrough ? candidateOriginal - salePrice : 0;
  const promoDiscountPct = hasStrikethrough
    ? Math.round((promoDiscountAmount / candidateOriginal) * 100)
    : 0;

  return {
    productKey,
    basePrice,
    originalPrice,
    salePrice,
    hasStrikethrough,
    promoDiscountAmount,
    promoDiscountPct,
    promoLabel: isOverrideActive && override.label ? override.label : null,
  };
}

export function normalizeVoucherRow(row) {
  if (!row || typeof row !== 'object') return null;
  const code = normalizePromoCode(row.code);
  const discountType = row.discount_type === 'fixed' || row.discountType === 'fixed' ? 'fixed' : 'percent';
  const discountValue = Math.round(Number(row.discount_value ?? row.discountValue ?? 0));
  const rawMax = row.max_discount_amount ?? row.maxDiscountAmount;
  const maxDiscountAmount = rawMax !== null && rawMax !== undefined && rawMax !== '' && Number(rawMax) > 0
    ? Math.round(Number(rawMax))
    : null;
  const minOrderAmount = Math.max(0, Math.round(Number(row.min_order_amount ?? row.minOrderAmount ?? 0)));
  const rawProducts = row.applicable_products ?? row.applicableProducts;
  const applicableProducts = Array.isArray(rawProducts) && rawProducts.length > 0
    ? rawProducts.filter((k) => k === 'all' || PROMO_PRODUCT_KEYS.includes(k))
    : ['all'];
  const rawQuota = row.quota_total ?? row.quotaTotal;
  const quotaTotal = rawQuota !== null && rawQuota !== undefined && rawQuota !== '' && Number(rawQuota) > 0
    ? Math.round(Number(rawQuota))
    : null;
  const quotaUsed = Math.max(0, Math.round(Number(row.quota_used ?? row.quotaUsed ?? 0)));

  return {
    id: row.id || undefined,
    code,
    name: String(row.name || code).trim().slice(0, 120),
    description: row.description ? String(row.description).trim().slice(0, 300) : '',
    discountType,
    discountValue,
    maxDiscountAmount,
    minOrderAmount,
    applicableProducts: applicableProducts.length > 0 ? applicableProducts : ['all'],
    allowStackingWithPromo:
      row.allow_stacking_with_promo !== undefined
        ? Boolean(row.allow_stacking_with_promo)
        : row.allowStackingWithPromo !== undefined
          ? Boolean(row.allowStackingWithPromo)
          : true,
    startsAt: row.starts_at ?? row.startsAt ?? null,
    expiresAt: row.expires_at ?? row.expiresAt ?? null,
    quotaTotal,
    quotaUsed,
    reservedCount: Number(row.reserved_count ?? row.reservedCount) || 0,
    oncePerUser:
      row.once_per_user !== undefined
        ? Boolean(row.once_per_user)
        : row.oncePerUser !== undefined
          ? Boolean(row.oncePerUser)
          : true,
    isActive:
      row.is_active !== undefined
        ? Boolean(row.is_active)
        : row.isActive !== undefined
          ? Boolean(row.isActive)
          : true,
    showBanner:
      row.show_banner !== undefined
        ? Boolean(row.show_banner)
        : row.showBanner !== undefined
          ? Boolean(row.showBanner)
          : false,
    popupPriority: Math.max(0, Math.min(999, Math.trunc(Number(row.popup_priority ?? row.popupPriority) || 0))),
    bannerText: row.banner_text ?? row.bannerText ?? null,
    createdAt: row.created_at ?? row.createdAt ?? null,
    updatedAt: row.updated_at ?? row.updatedAt ?? null,
  };
}

/**
 * Evaluates a normalized voucher against a resolved product price and user usage state.
 * Pure function — returns exact integer IDR amounts and deterministic error codes.
 */
export function evaluateVoucher({
  voucher,
  productPrice,
  alreadyUsedByUser = false,
  nowMs = Date.now(),
}) {
  if (!voucher) {
    return { ok: false, error: 'VOUCHER_NOT_FOUND', message: 'Kode voucher tidak ditemukan.' };
  }
  if (!voucher.isActive) {
    return { ok: false, error: 'VOUCHER_INACTIVE', message: 'Kode voucher sedang tidak aktif.' };
  }
  if (voucher.startsAt) {
    const startMs = Date.parse(String(voucher.startsAt));
    if (Number.isFinite(startMs) && nowMs < startMs) {
      return { ok: false, error: 'VOUCHER_NOT_STARTED', message: 'Kode voucher belum mulai berlaku.' };
    }
  }
  if (voucher.expiresAt) {
    const endMs = Date.parse(String(voucher.expiresAt));
    if (Number.isFinite(endMs) && nowMs >= endMs) {
      return { ok: false, error: 'VOUCHER_EXPIRED', message: 'Kode voucher sudah kedaluwarsa.' };
    }
  }
  if (voucher.quotaTotal !== null && voucher.quotaUsed >= voucher.quotaTotal) {
    return { ok: false, error: 'VOUCHER_QUOTA_EXHAUSTED', message: 'Kuota penggunaan voucher sudah habis.' };
  }
  if (voucher.oncePerUser && alreadyUsedByUser) {
    return { ok: false, error: 'VOUCHER_ALREADY_USED', message: 'Akun/email ini sudah pernah menggunakan voucher tersebut.' };
  }
  if (
    !voucher.applicableProducts.includes('all') &&
    !voucher.applicableProducts.includes(productPrice.productKey)
  ) {
    return {
      ok: false,
      error: 'VOUCHER_PRODUCT_MISMATCH',
      message: `Voucher ${voucher.code} tidak berlaku untuk paket ${PROMO_PRODUCT_LABELS[productPrice.productKey] || productPrice.productKey}.`,
    };
  }
  if (!voucher.allowStackingWithPromo && productPrice.hasStrikethrough) {
    return {
      ok: false,
      error: 'VOUCHER_NOT_STACKABLE',
      message: `Voucher ${voucher.code} tidak dapat digabung dengan promo harga coret yang sedang aktif.`,
    };
  }
  if (productPrice.salePrice < voucher.minOrderAmount) {
    return {
      ok: false,
      error: 'VOUCHER_MIN_ORDER_NOT_MET',
      message: `Minimal transaksi untuk voucher ${voucher.code} adalah Rp ${voucher.minOrderAmount.toLocaleString('id-ID')}.`,
    };
  }

  let rawDiscount = 0;
  if (voucher.discountType === 'percent') {
    rawDiscount = Math.floor((productPrice.salePrice * voucher.discountValue) / 100);
    if (voucher.maxDiscountAmount !== null && rawDiscount > voucher.maxDiscountAmount) {
      rawDiscount = voucher.maxDiscountAmount;
    }
  } else {
    rawDiscount = voucher.discountValue;
  }

  // Clamp discount so payable amount never drops below Duitku's minimum amount.
  const maxAllowedDiscount = Math.max(0, productPrice.salePrice - MIN_PAYABLE_AMOUNT_IDR);
  const voucherDiscountAmount = Math.max(0, Math.min(rawDiscount, maxAllowedDiscount));
  const finalAmount = productPrice.salePrice - voucherDiscountAmount;

  if (voucherDiscountAmount <= 0) {
    return {
      ok: false,
      error: 'VOUCHER_NO_DISCOUNT',
      message: `Voucher ${voucher.code} tidak memberikan potongan tambahan pada harga paket ini.`,
    };
  }

  return {
    ok: true,
    voucherCode: voucher.code,
    voucherName: voucher.name,
    discountType: voucher.discountType,
    discountValue: voucher.discountValue,
    originalPrice: productPrice.originalPrice,
    salePrice: productPrice.salePrice,
    promoDiscountAmount: productPrice.promoDiscountAmount,
    voucherDiscountAmount,
    totalDiscountAmount: productPrice.promoDiscountAmount + voucherDiscountAmount,
    finalAmount,
  };
}
