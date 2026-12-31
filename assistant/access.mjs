export const FREE_ASSISTANT_CATEGORY_IDS = Object.freeze([
  'microdrama',
  'educational-facts',
  'affiliate-marketing',
]);

const FREE_DURATION_MS = 24 * 60 * 60 * 1000;

export function getPromptAssistantAccess(profile, now = Date.now()) {
  if (!profile) return null;
  if (profile.plan_tier === 'free' && ['trial', 'active'].includes(profile.subscription_status)) {
    const started = Date.parse(profile.trial_started_at);
    const explicitEnd = profile.subscription_expires_at == null
      ? Infinity
      : Date.parse(profile.subscription_expires_at);
    const expiresAt = Math.min(started + FREE_DURATION_MS, explicitEnd);
    if (started <= now && expiresAt > now) return { kind: 'free', expiresAt };
  }
  if (['pro', 'studio'].includes(profile.plan_tier) && profile.subscription_status === 'active') {
    const expiresAt = Date.parse(profile.subscription_expires_at);
    if (expiresAt > now) return { kind: 'full', expiresAt };
  }
  return null;
}
