import { useEffect, useState } from 'react';
import { getLocalizedCategories } from '@/context-engine';
import { parseCategoryVisibilityValue, parseCategoryDeleteValue, parseCategoryHighlightsValue, parseCategoryOrderValue } from '@/stores/admin-store';
import type { PublicPromoPopup } from '@/lib/promo-popup.mjs';
import type { PublicAiImageTool } from '@/lib/ai-image-tools-public';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { normalizePromoPricingMap, type PromoPricingMap, type PublicPromoBanner } from '@/lib/promo-engine.mjs';

export function parseCatalog(data: any) {
  const settings = data?.settings;
  if (data?.ok !== true || !settings || typeof settings !== 'object') throw new Error('settings');
  const { hidden_categories: hidden, deleted_categories: deleted, pricing_config: p } = settings;
  const valid = (raw: any, field: string) => Array.isArray(raw) || Array.isArray(raw?.[field]) ||
    (raw?.rules && typeof raw.rules === 'object' && !Array.isArray(raw.rules));
  if (!valid(hidden, 'hiddenIds') || !valid(deleted, 'deletedIds')) throw new Error('visibility');
  const { rules } = parseCategoryVisibilityValue(hidden);
  const { webDeletedIds } = parseCategoryDeleteValue(deleted);
  const excluded = new Set([...webDeletedIds, ...Object.keys(rules).filter(id => rules[id].landing || rules[id].studio)]);
  const pricing = p && [p.proPriceMonthly,p.proPriceYearly,p.studioPriceMonthly,p.studioPriceYearly,p.trialDurationHours]
    .every(n => Number.isSafeInteger(n) && n > 0) ? {
      proPriceMonthly: Number(p.proPriceMonthly), proPriceYearly: Number(p.proPriceYearly),
      studioPriceMonthly: Number(p.studioPriceMonthly), studioPriceYearly: Number(p.studioPriceYearly),
      trialDurationHours: Number(p.trialDurationHours),
    } : null;
  const promoPricing: PromoPricingMap = normalizePromoPricingMap(settings.promo_pricing);
  const promoBanners: PublicPromoBanner[] = Array.isArray(settings.promo_banners)
    ? settings.promo_banners.filter((b: any) => b && typeof b.code === 'string' && b.code.trim())
    : [];
  const subscriptionOffers: PublicPromoPopup[] = Array.isArray(settings.subscription_offers)
    ? settings.subscription_offers.filter((o: PublicPromoPopup) =>
      o?.campaignId && /^[A-Z0-9_-]{3,40}$/.test(o.voucherCode) && Array.isArray(o.products) && o.products.length)
    : [];
  return { excluded, pricing, promoPricing, promoBanners, subscriptionOffers, byok: settings.byok_config?.byokEnabled === true, categoryHighlights: parseCategoryHighlightsValue(settings.category_highlights),
    categoryOrder: parseCategoryOrderValue(settings.category_order) };
}

export function publicCategories(lang: 'id' | 'en', catalog: ReturnType<typeof parseCatalog> | null) {
  return catalog ? getLocalizedCategories(lang).filter(c => !catalog.excluded.has(c.id)) : [];
}

export function mappedActiveTools(tools: PublicAiImageTool[], active: ReadonlySet<string> | null, categories: {id:string}[]) {
  const allowed = new Set(categories.map(c => c.id));
  return tools.filter(tool => active?.has(tool.id) && tool.contentCategoryIds.some(id => allowed.has(id)));
}

export function usePublicCatalog(refreshTools?: () => void) {
  const [catalog, setCatalog] = useState<ReturnType<typeof parseCatalog> | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let live = true;
    fetch('/api/admin-users?action=get_public_settings', {cache:'no-store', signal:controller.signal})
      .then(async r => { if (!r.ok) throw new Error(); return parseCatalog(await r.json()); })
      .then(next => { if (live) { setCatalog(next); setError(false); } })
      .catch(() => { if (live) { setCatalog(null); setError(true); } })
      .finally(() => clearTimeout(timeout));
    return () => { live = false; clearTimeout(timeout); controller.abort(); };
  }, [attempt]);
  useEffect(() => {
    const update = () => { if (!document.hidden) { setAttempt(v=>v+1); refreshTools?.(); } };
    const timer = setInterval(update, 60000);
    document.addEventListener('visibilitychange', update);

    // Same-browser instant sync from Admin Panel BroadcastChannel.
    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('fixprom_admin_sync');
        bc.onmessage = (event) => {
          const key = event?.data?.key;
          if (['pricing_config', 'promo_pricing', 'promo_vouchers'].includes(key)) {
            setAttempt((v) => v + 1);
          }
        };
      }
    } catch {
      bc = null;
    }

    // Cross-device real-time sync via Supabase Realtime when configured.
    let channel: ReturnType<typeof supabase.channel> | null = null;
    try {
      if (isSupabaseConfigured()) {
        channel = supabase
          .channel('public-promo-catalog-sync')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'system_settings', filter: 'key=in.(pricing_config,promo_pricing)' },
            () => setAttempt((v) => v + 1)
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'promo_vouchers' },
            () => setAttempt((v) => v + 1)
          )
          .subscribe();
      }
    } catch {
      channel = null;
    }

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
      try { bc?.close(); } catch { /* ignore */ }
      try { if (channel) void supabase.removeChannel(channel); } catch { /* ignore */ }
    };
  }, [refreshTools]);
  return { catalog, error, retry: () => { setAttempt(v=>v+1); refreshTools?.(); } };
}

export function chooseExample<T extends {id:string}>(ordered: T[], tools: PublicAiImageTool[]) {
  const drama = ordered.find(c => c.id === 'microdrama');
  if (drama) return {category: drama, image: '/previews/microdrama-ceo.webp'};
  const campaign = tools.find(tool => tool.id === 'product-9-panel-campaign-storyboard');
  const product = ordered.find(c => ['affiliate-marketing','product-story'].includes(c.id) && campaign?.contentCategoryIds.includes(c.id));
  return product && campaign ? {category:product, image:'/previews/ai-image-tools/tools/9-panel-product-campaign-generator.jpg'} : null;
}
