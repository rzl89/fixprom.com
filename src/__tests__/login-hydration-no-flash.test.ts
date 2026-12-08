import { describe, it, expect, beforeEach, vi } from 'vitest';

const authChangeListeners: Array<(event: string, session: any) => void> = [];
let mockProfileDelayMs = 120;
let mockProfileRow: Record<string, any> | null = null;
let mockPersistedSession: any = null;

vi.mock('@/lib/supabase', () => {
  const channelObj = {
    on: () => channelObj,
    subscribe: () => channelObj,
  };
  return {
    isSupabaseConfigured: () => true,
    supabase: {
      channel: () => channelObj,
      removeChannel: vi.fn().mockResolvedValue(undefined),
      auth: {
        onAuthStateChange: vi.fn((cb: (event: string, session: any) => void) => {
          authChangeListeners.push(cb);
          return {
            data: {
              subscription: {
                unsubscribe: vi.fn(),
              },
            },
          };
        }),
        getSession: vi.fn(async () => ({
          data: { session: mockPersistedSession },
          error: null,
        })),
        signInWithPassword: vi.fn(async ({ email }: { email: string; password: string }) => {
          const fakeSession = {
            access_token: 'tok_test',
            refresh_token: 'ref_test',
            user: {
              id: 'user_pro_123',
              email,
              app_metadata: { provider: 'email' },
              user_metadata: { display_name: 'Rina Creator' },
            },
          };
          // Reproduce real @supabase/supabase-js behavior: SIGNED_IN fires BEFORE signInWithPassword resolves!
          for (const listener of authChangeListeners) {
            listener('SIGNED_IN', fakeSession);
          }
          return { data: { session: fakeSession, user: fakeSession.user }, error: null };
        }),
        signOut: vi.fn(async () => {
          for (const listener of authChangeListeners) {
            listener('SIGNED_OUT', null);
          }
          return { error: null };
        }),
        getUser: vi.fn(async () => ({ data: { user: null }, error: null })),
      },
      from: vi.fn((table: string) => {
        if (table === 'profiles') {
          return {
            select: () => ({
              eq: () => ({
                single: async () => {
                  await new Promise((r) => setTimeout(r, mockProfileDelayMs));
                  return { data: mockProfileRow, error: mockProfileRow ? null : { message: 'Not found' } };
                },
                maybeSingle: async () => {
                  await new Promise((r) => setTimeout(r, mockProfileDelayMs));
                  return { data: mockProfileRow, error: null };
                },
              }),
            }),
          };
        }
        return {
          select: () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }),
        };
      }),
    },
  };
});

import { useAuthStore } from '@/stores/auth-store';
import { useSubscriptionStore } from '@/stores/subscription-store';

describe('Zero-Flash Login & Profile Hydration Regression', () => {
  beforeEach(() => {
    mockProfileDelayMs = 80;
    mockPersistedSession = null;
    mockProfileRow = {
      id: 'user_pro_123',
      display_name: 'Rina Creator Pro',
      avatar_url: 'https://example.com/avatar.png',
      plan_tier: 'pro',
      subscription_status: 'active',
      subscription_expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      credits_balance: 350,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Simulate worst-case pre-login device state (__fixprom_trial_claimed=1 / expired local trial with 0 credits)
    useSubscriptionStore.setState({
      subscription: {
        tier: 'free',
        status: 'expired',
        trialStartedAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        trialEndsAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        creditsBalance: 0,
      },
      isSyncingProfile: false,
      syncedUserId: null,
    });

    useAuthStore.setState({
      user: null,
      session: null,
      profile: null,
      loading: false,
      initialized: false,
    });
  });

  it('never exposes authenticated user before subscription & profile finish hydrating during signIn (zero <1s expired flash)', async () => {
    await useAuthStore.getState().initialize();
    expect(useAuthStore.getState().initialized).toBe(true);
    expect(useAuthStore.getState().user).toBeNull();

    // Observe every AuthStore state transition during signIn:
    // Whenever `user` becomes non-null, `useSubscriptionStore` MUST already hold the hydrated Pro subscription!
    const observedSnapshotsWhenUserTruthy: Array<{
      tier: string;
      status: string;
      credits: number | undefined;
      isSyncingProfile: boolean;
      profileName: string | null | undefined;
    }> = [];

    const unsub = useAuthStore.subscribe((authState) => {
      if (authState.user) {
        const subState = useSubscriptionStore.getState();
        observedSnapshotsWhenUserTruthy.push({
          tier: subState.subscription.tier,
          status: subState.subscription.status,
          credits: subState.subscription.creditsBalance,
          isSyncingProfile: subState.isSyncingProfile,
          profileName: authState.profile?.display_name,
        });
      }
    });

    const signInPromise = useAuthStore.getState().signIn('rina@gmail.com', 'password123');

    // Mid-flight check (20ms into an 80ms DB fetch): user must NOT be prematurely exposed by onAuthStateChange!
    await new Promise((r) => setTimeout(r, 20));
    expect(useAuthStore.getState().loading).toBe(true);
    expect(useAuthStore.getState().user).toBeNull();

    const res = await signInPromise;
    unsub();

    expect(res.error).toBeNull();
    expect(observedSnapshotsWhenUserTruthy.length).toBeGreaterThanOrEqual(1);

    // Every single frame where `user` was truthy ALREADY had tier='pro', status='active', credits=350, and display_name!
    for (const snap of observedSnapshotsWhenUserTruthy) {
      expect(snap.tier).toBe('pro');
      expect(snap.status).toBe('active');
      expect(snap.credits).toBe(350);
      expect(snap.isSyncingProfile).toBe(false);
      expect(snap.profileName).toBe('Rina Creator Pro');
    }
  });

  it('hydrates subscription before marking initialized=true on persisted session boot / OAuth callback', async () => {
    mockPersistedSession = {
      access_token: 'tok_persisted',
      refresh_token: 'ref_persisted',
      user: {
        id: 'user_pro_123',
        email: 'rina@gmail.com',
        app_metadata: { provider: 'email' },
        user_metadata: {},
      },
    };

    const initPromise = useAuthStore.getState().initialize();

    await new Promise((r) => setTimeout(r, 20));
    expect(useAuthStore.getState().initialized).toBe(false);

    await initPromise;

    expect(useAuthStore.getState().initialized).toBe(true);
    expect(useAuthStore.getState().user?.id).toBe('user_pro_123');
    expect(useSubscriptionStore.getState().subscription.tier).toBe('pro');
    expect(useSubscriptionStore.getState().subscription.status).toBe('active');
    expect(useSubscriptionStore.getState().subscription.creditsBalance).toBe(350);
    expect(useSubscriptionStore.getState().isSyncingProfile).toBe(false);
  });

  it('resets subscription state cleanly on signOut so one account never leaks into the next login', async () => {
    await useAuthStore.getState().initialize();
    await useAuthStore.getState().signIn('rina@gmail.com', 'password123');
    expect(useSubscriptionStore.getState().subscription.tier).toBe('pro');
    expect(useSubscriptionStore.getState().syncedUserId).toBe('user_pro_123');

    await useAuthStore.getState().signOut();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useSubscriptionStore.getState().subscription.tier).toBe('free');
    expect(useSubscriptionStore.getState().syncedUserId).toBeNull();
    expect(useSubscriptionStore.getState().isSyncingProfile).toBe(false);
  });
});
