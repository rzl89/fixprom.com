import { evaluateVoucher, normalizePromoPricingMap, normalizeVoucherRow,
  PROMO_PRODUCT_KEYS, PROMO_PRODUCT_LABELS, resolveProductPrice } from './promo-engine.mjs';
import { normalizePromoPopup, isPromoPopupActive, publicPromoPopup } from './promo-popup.mjs';

const rupiah = n => 'Rp' + n.toLocaleString('id-ID');
const subscriptions = PROMO_PRODUCT_KEYS.filter(k => !k.startsWith('topup_'));

function popupCandidates({ rows, settings, manualSeen, nowMs = Date.now() }) {
  const manual = normalizePromoPopup(settings.promo_popup);
  const active = !manualSeen && isPromoPopupActive(manual, nowMs);
  const promoPricing = normalizePromoPricingMap(settings.promo_pricing);
  const prices = subscriptions.map(productKey => resolveProductPrice({
    productKey, pricingConfig: settings.pricing_config, promoPricing, nowMs,
  }));
  const candidates = [];
  if (active && !manual.voucherId) {
    candidates.push({ priority: manual.priority, manual: true, popup: publicPromoPopup(manual) });
  }
  for (const row of rows) {
    const v = normalizeVoucherRow(row);
    if (!v?.id || !v.showBanner || !/^[A-Z0-9_-]{3,40}$/.test(v.code)) continue;
    if (v.quotaTotal !== null && v.quotaUsed + v.reservedCount >= v.quotaTotal) continue;
    const offers = prices.map(productPrice => ({
      key: productPrice.productKey, quote: evaluateVoucher({ voucher: v, productPrice, nowMs })
    })).filter(o => o.quote.ok);
    if (!offers.length) continue;
    const products = offers.map(o => o.key);
    const maxSaving = Math.max(...offers.map(o => o.quote.voucherDiscountAmount));
    const percent = v.discountType === 'percent';
    const linked = active && v.id === manual.voucherId;
    const expiresAt = linked && (!v.expiresAt || Date.parse(manual.expiresAt) < Date.parse(v.expiresAt))
      ? manual.expiresAt : v.expiresAt || '';
    const terms = [
      products.length === subscriptions.length ? 'Semua paket langganan' : products.map(k => PROMO_PRODUCT_LABELS[k]).join(' · '),
      v.minOrderAmount && 'Minimal transaksi ' + rupiah(v.minOrderAmount),
      v.oncePerUser && 'Satu kali per akun',
      !v.allowStackingWithPromo && 'Tidak berlaku pada harga promo',
      v.quotaTotal && 'Selama kuota tersedia',
    ].filter(Boolean);
    const auto = {
      campaignId: v.id, variant: v.discountType, imageUrl: '', voucherCode: v.code,
      title: percent ? 'Diskon ' + v.discountValue + '%' : 'Hemat hingga ' + rupiah(maxSaving),
      description: percent ? 'Potongan hingga ' + rupiah(maxSaving) : v.name,
      buttonText: 'Pilih paket',
    };
    if (linked) terms.unshift(auto.title + (percent ? ' · ' + auto.description : ''));
    candidates.push({
      priority: linked ? manual.priority : v.popupPriority,
      manual: linked, voucherId: v.id,
      popup: { ...(linked ? publicPromoPopup(manual, v.code) : auto), expiresAt, terms, products },
    });
  }
  // SQL orders equal-priority vouchers by earliest expiry, then stable ID.
  return candidates.sort((a,b) => b.priority - a.priority || Number(b.manual) - Number(a.manual));
}

export function selectPopup(input) {
  return popupCandidates(input)[0] || null;
}

// Public catalog never includes account campaigns, database IDs or reservation counts.
export function publicSubscriptionOffers(rows, settings, nowMs = Date.now()) {
  return popupCandidates({ rows, settings, nowMs, manualSeen: true })
    .slice(0, 5)
    .map(({ popup }) => ({ ...popup, campaignId: popup.voucherCode }));
}
