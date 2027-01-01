export const PROMO_POPUP_KEY = 'promo_popup';
export const EMPTY_PROMO_POPUP = Object.freeze({
  campaignId: '', priority: 100, enabled: false, title: '', description: '', imageUrl: '',
  buttonText: 'Lihat promo', voucherId: '', startsAt: '', expiresAt: ''
});
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function isPromoUuid(value) { return typeof value === 'string' && uuid.test(value); }
export function safePromoImageUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && !url.username && !url.password && url.href.length <= 2048 ? url.href : '';
  } catch { return ''; }
}
export function normalizePromoPopup(raw) {
  const v = raw && typeof raw === 'object' ? raw : {};
  const str = (key, max) => typeof v[key] === 'string' ? v[key].trim().slice(0, max) : '';
  return {
    campaignId: isPromoUuid(v.campaignId) ? v.campaignId : '',
    priority: Number.isInteger(v.priority) ? Math.min(999, Math.max(0, v.priority)) : 100,
    enabled: v.enabled === true,
    title: str('title', 80), description: str('description', 300),
    imageUrl: safePromoImageUrl(str('imageUrl', 2048)),
    buttonText: str('buttonText', 32) || 'Lihat promo',
    voucherId: isPromoUuid(v.voucherId) ? v.voucherId : '',
    startsAt: str('startsAt', 40), expiresAt: str('expiresAt', 40)
  };
}
export function validatePromoPopup(raw) {
  const config = normalizePromoPopup(raw);
  if (raw?.imageUrl && !config.imageUrl) return { error: 'URL gambar harus HTTPS yang valid.' };
  if (raw?.voucherId && !config.voucherId) return { error: 'Voucher tidak valid.' };
  if (config.enabled && (!config.title || !config.description)) return { error: 'Judul dan teks promo wajib diisi.' };
  if (config.enabled || config.startsAt || config.expiresAt) {
    const start = Date.parse(config.startsAt), end = Date.parse(config.expiresAt);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start)
      return { error: 'Isi jadwal mulai dan berakhir; akhir harus setelah mulai.' };
  }
  return { config };
}
export function isPromoPopupActive(raw, now = Date.now()) {
  const c = normalizePromoPopup(raw);
  const valid = validatePromoPopup(c);
  return Boolean(c.campaignId && c.enabled && !valid.error &&
    Date.parse(c.startsAt) <= now && now < Date.parse(c.expiresAt));
}
export function publicPromoPopup(raw, voucherCode = '') {
  const c = normalizePromoPopup(raw);
  return { campaignId: c.campaignId, title: c.title, description: c.description,
    imageUrl: c.imageUrl, buttonText: c.buttonText, expiresAt: c.expiresAt,
    voucherCode: /^[A-Z0-9_-]{3,40}$/.test(voucherCode) ? voucherCode : '' };
}

