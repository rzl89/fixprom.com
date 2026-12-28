import { describe, it, expect, beforeEach, vi } from 'vitest';

// No Supabase network calls: this unit test exercises local trial credit arithmetic.
vi.mock('@/lib/supabase', async importOriginal => ({...(await importOriginal<object>()),isSupabaseConfigured:()=>false}));
import {
  useSubscriptionStore,
  PRICING_PLANS,
  TOPUP_PACKAGES,
  FREE_TRIAL_DEFAULT_CREDITS,
  calculateActionCredits,
  defaultCreditsForTier,
  isPaidTier,
  isActiveFreeTrial,
  canAccessVisualTools,
} from '@/stores/subscription-store';
import { useAdminStore } from '@/stores/admin-store';

describe('Fixprom â€” Subscription & Monetization System', () => {
  beforeEach(() => {
    // Reset store state
    useSubscriptionStore.setState({
      subscription: {
        tier: 'free',
        status: 'trial',
        trialStartedAt: new Date().toISOString(),
        trialEndsAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      },
      orders: [],
      activeOrder: null,
    });
  });

  it('initializes 1-day free trial correctly with ~24 hours remaining and 25 AI credits', () => {
    const store = useSubscriptionStore.getState();
    const remaining = store.getRemainingTrialHours();
    expect(remaining).toBeGreaterThanOrEqual(23);
    expect(remaining).toBeLessThanOrEqual(24);
    expect(store.subscription.tier).toBe('free');
    expect(FREE_TRIAL_DEFAULT_CREDITS).toBe(25);
    expect(defaultCreditsForTier('free')).toBe(25);
  });

  it('creates order with valid invoice number, unique verification code, and exact total amount', () => {
    const store = useSubscriptionStore.getState();
    const order = store.createOrder('pro', 'monthly', 'bca');

    expect(order.invoiceNumber).toMatch(/^TF-INV-\d{8}-[A-Z0-9]{4}$/);
    expect(order.amount).toBe(PRICING_PLANS.pro.monthlyPrice);
    expect(order.amount).toBe(69000);
    expect(order.uniqueCode).toBeGreaterThanOrEqual(100);
    expect(order.uniqueCode).toBeLessThanOrEqual(999);
    expect(order.totalAmount).toBe(order.amount + order.uniqueCode);
    expect(order.paymentMethod).toBe('bca');
    expect(order.status).toBe('pending');

    const yearlyOrder = store.createOrder('pro', 'yearly', 'qris');
    expect(yearlyOrder.amount).toBe(PRICING_PLANS.pro.yearlyPrice);
    expect(yearlyOrder.amount).toBe(599000);

    const studioMonthly = store.createOrder('studio', 'monthly', 'qris');
    expect(studioMonthly.amount).toBe(PRICING_PLANS.studio.monthlyPrice);
    expect(studioMonthly.amount).toBe(149000);

    const studioYearly = store.createOrder('studio', 'yearly', 'bca');
    expect(studioYearly.amount).toBe(PRICING_PLANS.studio.yearlyPrice);
    expect(studioYearly.amount).toBe(1290000);

    expect(TOPUP_PACKAGES.find((p) => p.id === 'topup_100')?.price).toBe(25000);
    expect(TOPUP_PACKAGES.find((p) => p.id === 'topup_300')?.price).toBe(65000);
  });

  it('generates a pre-formatted WhatsApp confirmation link with invoice and transfer details', () => {
    const store = useSubscriptionStore.getState();
    const order = store.createOrder('pro', 'monthly', 'qris');
    const waLink = store.generateWhatsAppLink(order);

    expect(waLink).toContain('https://wa.me/');
    expect(waLink).toContain(order.invoiceNumber);
    expect(waLink).toContain(order.totalAmount.toLocaleString('id-ID'));
    expect(waLink).toContain(String(order.uniqueCode));
    expect(waLink).toContain('Creator%20Pro');
  });

  it('handles feature access control based on subscription tier (24h trial unlocks all categories & image tools while credits remain)', () => {
    const store = useSubscriptionStore.getState();

    // Active 24h Trial unlocks basic categories + visual tools while credits > 0, while locking BYOK
    useSubscriptionStore.setState({
      subscription: {
        ...useSubscriptionStore.getState().subscription,
        creditsBalance: 25,
      },
    });
    expect(store.isFeatureAccessible('basic')).toBe(true);
    expect(store.isFeatureAccessible('byok')).toBe(false);
    expect(store.isByokAccessible()).toBe(false);
    expect(store.isCategoryAccessible('time-travel')).toBe(true);
    expect(store.isCategoryAccessible('stickman')).toBe(true);
    expect(store.isCategoryAccessible('time-travel')).toBe(true);
    expect(store.isCategoryAccessible('microdrama')).toBe(true);
    expect(store.isCategoryAccessible('affiliate-marketing')).toBe(true);
    expect(isActiveFreeTrial(useSubscriptionStore.getState().subscription)).toBe(true);
    expect(canAccessVisualTools(useSubscriptionStore.getState().subscription)).toBe(true);

    // Storyboard quota check in Free Trial follows active 25 AI Credits (no artificial 3-storyboard cap)
    expect(store.canGenerateStoryboard()).toBe(true);
    store.incrementStoryboardCount(); // 1
    store.incrementStoryboardCount(); // 2
    store.incrementStoryboardCount(); // 3
    store.incrementStoryboardCount(); // 4 — still allowed while credits >= 3
    expect(store.canGenerateStoryboard()).toBe(true);

    // Exhausted trial credits (< 3 credits) blocks storyboard generation; 0 credits locks visual tools
    useSubscriptionStore.setState({
      subscription: {
        ...useSubscriptionStore.getState().subscription,
        creditsBalance: 2,
      },
    });
    expect(store.canGenerateStoryboard()).toBe(false);
    expect(canAccessVisualTools(useSubscriptionStore.getState().subscription)).toBe(true);

    useSubscriptionStore.setState({
      subscription: {
        ...useSubscriptionStore.getState().subscription,
        creditsBalance: 0,
      },
    });
    expect(isActiveFreeTrial(useSubscriptionStore.getState().subscription)).toBe(false);
    expect(canAccessVisualTools(useSubscriptionStore.getState().subscription)).toBe(false);

    // Upgraded to Pro gives full access to all categories, unlimited storyboards, and BYOK
    store.manualUpgradeTier('pro');
    expect(isPaidTier('pro')).toBe(true);
    expect(store.isFeatureAccessible('basic')).toBe(true);
    expect(store.isFeatureAccessible('pro')).toBe(true);
    expect(store.isFeatureAccessible('byok')).toBe(true);
    expect(store.isByokAccessible()).toBe(true);
    expect(store.isCategoryAccessible('microdrama')).toBe(true);
    expect(store.canGenerateStoryboard()).toBe(true);

    // Admin global BYOK toggle immediately controls BYOK accessibility across the app
    useAdminStore.getState().updateSettings({ byokEnabled: false });
    expect(store.isByokAccessible()).toBe(false);
    expect(store.isFeatureAccessible('byok')).toBe(false);
    useAdminStore.getState().updateSettings({ byokEnabled: true });
    expect(store.isByokAccessible()).toBe(true);

    // Studio Business tier also unlocks full Pro + Studio capabilities with 1000 default credits
    store.manualUpgradeTier('studio');
    expect(isPaidTier('studio')).toBe(true);
    expect(useSubscriptionStore.getState().subscription.creditsBalance).toBe(1000);
    expect(store.isFeatureAccessible('pro')).toBe(true);
    expect(store.isFeatureAccessible('byok')).toBe(true);
    expect(store.isCategoryAccessible('microdrama')).toBe(true);

    // Expired trial without active subscription restricts access (including categories & visual tools)
    useSubscriptionStore.setState({
      subscription: {
        tier: 'free',
        status: 'expired',
        creditsBalance: 25,
        trialStartedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        trialEndsAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      },
    });
    expect(store.isFeatureAccessible('pro')).toBe(false);
    expect(store.isCategoryAccessible('microdrama')).toBe(false);
    expect(canAccessVisualTools(useSubscriptionStore.getState().subscription)).toBe(false);
  });

  it('manages AI credits correctly (deduction, sufficiency check, and top-up)', async () => {
    const store = useSubscriptionStore.getState();
    // Default trial has 25 credits
    useSubscriptionStore.setState({
      subscription: {
        tier: 'free',
        status: 'trial',
        trialStartedAt: new Date().toISOString(),
        trialEndsAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        creditsBalance: 25,
      },
    });

    expect(store.hasSufficientCredits(1)).toBe(true);
    expect(store.hasSufficientCredits(3)).toBe(true);
    expect(store.hasSufficientCredits(25)).toBe(true);
    expect(store.hasSufficientCredits(26)).toBe(false);

    // Deduct 1 credit for idea generation with metadata
    const res1 = await store.deductCredits(1, 'generate_ideas', { wordCount: 50 });
    expect(res1.success).toBe(true);
    expect(res1.balance).toBe(24);
    expect(useSubscriptionStore.getState().subscription.creditsBalance).toBe(24);

    // Deduct 3 credits for storyboard generation
    const res2 = await store.deductCredits(3, 'generate_storyboard', { wordCount: 150 });
    expect(res2.success).toBe(true);
    expect(res2.balance).toBe(21);

    // Verify audit logs exist
    const logs = useSubscriptionStore.getState().auditLogs;
    expect(logs.length).toBeGreaterThanOrEqual(2);
    expect(logs[0].actionName).toBe('generate_storyboard');

    // Try to deduct more than remaining balance
    const resFail = await store.deductCredits(50, 'test_overflow');
    expect(resFail.success).toBe(false);
    expect(resFail.error).toBe('INSUFFICIENT_CREDITS');
    expect(useSubscriptionStore.getState().subscription.creditsBalance).toBe(21);
  });

  it('calculates hybrid credits correctly based on word count', () => {
    // Normal input (< 1000 words) -> base cost
    const normalIdeas = calculateActionCredits('generate_ideas', 50);
    expect(normalIdeas.totalCost).toBe(1);
    expect(normalIdeas.isExtended).toBe(false);

    const enhanceIdea = calculateActionCredits('enhance_idea', 50);
    expect(enhanceIdea.totalCost).toBe(1);
    expect(enhanceIdea.isExtended).toBe(false);

    const normalStoryboard = calculateActionCredits('generate_storyboard', 200);
    expect(normalStoryboard.totalCost).toBe(3);
    expect(normalStoryboard.isExtended).toBe(false);

    // Extended input (1300 words: +1 credit extra)
    const extStoryboard = calculateActionCredits('generate_storyboard', 1300);
    expect(extStoryboard.baseCost).toBe(3);
    expect(extStoryboard.extraCredits).toBe(1);
    expect(extStoryboard.totalCost).toBe(4);
    expect(extStoryboard.isExtended).toBe(true);

    // Very large input (2100 words: (2100 - 1000)/500 = 1100/500 = 2.2 -> ceil 3 extra)
    const hugeStoryboard = calculateActionCredits('generate_storyboard', 2100);
    expect(hugeStoryboard.baseCost).toBe(3);
    expect(hugeStoryboard.extraCredits).toBe(3);
    expect(hugeStoryboard.totalCost).toBe(6);
    expect(hugeStoryboard.isExtended).toBe(true);
  });
});
