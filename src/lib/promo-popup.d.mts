export interface PromoPopupConfig {
  campaignId: string; priority: number; enabled: boolean; title: string; description: string;
  imageUrl: string; buttonText: string; voucherId: string; startsAt: string; expiresAt: string;
}
export interface PublicPromoPopup {
  variant?: "fixed" | "percent"; terms?: string[]; products?: string[];
  campaignId: string; title: string; description: string; imageUrl: string; buttonText: string; voucherCode: string; expiresAt: string;
}
export const PROMO_POPUP_KEY: string;
export const EMPTY_PROMO_POPUP: Readonly<PromoPopupConfig>;
export function isPromoUuid(value: unknown): boolean;
export function safePromoImageUrl(value: unknown): string;
export function normalizePromoPopup(raw: unknown): PromoPopupConfig;
export function validatePromoPopup(raw: unknown): { config?: PromoPopupConfig; error?: string };
export function isPromoPopupActive(raw: unknown, now?: number): boolean;
export function publicPromoPopup(raw: unknown, voucherCode?: string): PublicPromoPopup;

