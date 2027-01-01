import type { PublicPromoPopup } from './promo-popup.mjs';
export function selectPopup(input: {
  rows: unknown[];
  settings: Record<string, unknown>;
  manualSeen: boolean;
  nowMs?: number;
}): { priority: number; manual: boolean; voucherId?: string; popup: PublicPromoPopup } | null;
export function publicSubscriptionOffers(rows: unknown[], settings: Record<string, unknown>, nowMs?: number): PublicPromoPopup[];
