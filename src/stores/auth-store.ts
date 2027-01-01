import { promoPath } from '@/lib/guest-promo';
import { create } from 'zustand';
import type { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { useSubscriptionStore } from './subscription-store';
import { useLanguageStore } from './language-store';
import { hydrateStudioPreferencesFromCloudUser } from '@/lib/studio-preferences';
import { validateEmailAddress } from '@/lib/disposable-email-validator';
import { claimWelcomeCreditsForAuthenticatedUser } from '@/lib/device-fingerprint';

export interface UserProfile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  plan_tier: string | null;
  subscription_status: string | null;
  credits_balance: number | null;
  created_at: string | null;
  updated_at?: string | null;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  initialized: boolean;

  // Actions
  initialize: () => Promise<void>;
  signUp: (email: string, password: string, metadata?: Record<string, any>) => Promise<{ error: AuthError | null; session?: Session | null; user?: User | null }>;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signInWithGoogle: (redirectTarget?: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  resendConfirmation: (email: string) => Promise<{ error: AuthError | null }>;
  setSession: (session: Session | null) => void;
  fetchProfile: () => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<{ error: Error | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>;
}

let profileSubscriptionChannel: ReturnType<typeof supabase.channel> | null = null;

function setupProfileRealtime(userId: string) {
  if (profileSubscriptionChannel) {
    void supabase.removeChannel(profileSubscriptionChannel);
    profileSubscriptionChannel = null;
  }
  profileSubscriptionChannel = supabase
    .channel(`profile_realtime_${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'profiles',
        filter: `id=eq.${userId}`,
      },
      (payload) => {
        const updated = payload?.new as UserProfile | undefined;
        if (updated && updated.id === userId) {
          useAuthStore.setState({ profile: updated });
          void useSubscriptionStore.getState().syncSubscriptionWithProfile(userId);
        }
      }
    )
    .subscribe();
}

function cleanupProfileRealtime() {
  if (profileSubscriptionChannel) {
    void supabase.removeChannel(profileSubscriptionChannel);
    profileSubscriptionChannel = null;
  }
}

let profileSyncListenersAttached = false;
let interactiveAuthInFlightCount = 0;
let initializeInFlight: Promise<void> | null = null;
let authStateSubscription: { unsubscribe: () => void } | null = null;
const PROFILE_HYDRATION_TIMEOUT_MS = 2500;
const POST_OAUTH_REDIRECT_KEY = 'fixprom_post_oauth_redirect';

async function withHydrationTimeout<T>(promise: Promise<T>, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), PROFILE_HYDRATION_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function fetchProfileForUser(userId: string): Promise<UserProfile | null> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url, plan_tier, subscription_status, credits_balance, created_at, updated_at')
      .eq('id', userId)
      .single();
    if (!error && data) {
      return data as UserProfile;
    }
  } catch (err) {
    console.warn('Failed to fetch profile', err);
  }
  return null;
}

async function hydrateAuthenticatedUser(user: User): Promise<UserProfile | null> {
  // A new account is created with zero credits by the database trigger.
  // This verified, server-side claim is the only path that can grant its 25 welcome credits.
  await claimWelcomeCreditsForAuthenticatedUser(user.id);

  const subStore = useSubscriptionStore.getState();
  const isInitialUserHydration = subStore.syncedUserId !== user.id;
  if (isInitialUserHydration) {
    subStore.setProfileSyncing(true);
  }
  try {
    hydrateStudioPreferencesFromCloudUser(user);
    const cloudLang = user.user_metadata?.ui_language;
    if (cloudLang === 'id' || cloudLang === 'en') {
      useLanguageStore.getState().setLanguage(cloudLang);
    }
    const [, fetchedProfile] = await withHydrationTimeout(
      Promise.all([
        useSubscriptionStore.getState().syncSubscriptionWithProfile(user.id, user.email),
        fetchProfileForUser(user.id),
      ]),
      [undefined, null] as [void, UserProfile | null]
    );
    return fetchedProfile;
  } finally {
    if (isInitialUserHydration) {
      useSubscriptionStore.getState().setProfileSyncing(false);
    }
  }
}
export const HAD_OAUTH_CALLBACK_ON_BOOT =
  typeof window !== 'undefined' &&
  (window.location.search.includes('code=') || window.location.href.includes('access_token='));
let oauthBootRedirectHandled = false;

/**
 * Synchronously checks (<1ms) whether localStorage already holds a persisted Supabase auth session token,
 * allowing public entry routes (/, /login, /signup) to show a calm studio loader instead of flashing
 * marketing/login UI while `initialize()` hydrates the profile from Supabase.
 */
export function hasPersistedAuthSessionHint(): boolean {
  if (typeof window === 'undefined') return false;
  if (HAD_OAUTH_CALLBACK_ON_BOOT) return true;
  try {
    if (typeof localStorage === 'undefined' || !localStorage || typeof localStorage.key !== 'function') {
      return false;
    }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('sb-') && k.includes('-auth-token') && !k.includes('code-verifier')) {
        const val = localStorage.getItem(k);
        if (val && val.includes('access_token')) {
          return true;
        }
      }
    }
  } catch {
    // ignore storage access restrictions
  }
  return false;
}

function consumePostOAuthRedirectTarget(): string | null {
  if (typeof window === 'undefined') return null;
  let storedTarget: string | null = null;
  try {
    storedTarget = sessionStorage.getItem(POST_OAUTH_REDIRECT_KEY);
    if (storedTarget) {
      sessionStorage.removeItem(POST_OAUTH_REDIRECT_KEY);
    }
  } catch {
    // ignore sessionStorage restrictions
  }
  if (storedTarget) return storedTarget;
  if (HAD_OAUTH_CALLBACK_ON_BOOT && !oauthBootRedirectHandled) {
    oauthBootRedirectHandled = true;
    return '/studio';
  }
  return null;
}

function redirectHashToStudioTarget(targetRoute = '/studio') {
  if (typeof window === 'undefined') return;
  oauthBootRedirectHandled = true;
  if (targetRoute === '/studio') targetRoute = promoPath('/pricing', window.location.search) || targetRoute;
  const normalized = targetRoute.startsWith('/') ? targetRoute : `/${targetRoute}`;
  if (window.location.pathname + window.location.search !== normalized || window.location.hash) {
    window.history.replaceState(null, '', normalized);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
}

/**
 * Upsert Google profile on first OAuth sign-in.
 * Uses ignoreDuplicates=true so existing users are NOT overwritten.
 */
async function upsertGoogleProfile(user: User): Promise<void> {
  try {
    const meta = user.user_metadata || {};
    const displayName =
      (meta.full_name as string | undefined) ||
      (meta.name as string | undefined) ||
      (user.email?.split('@')[0] ?? '');
    const avatarUrl = (meta.avatar_url as string | undefined) || null;

    const { error } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        display_name: displayName,
        avatar_url: avatarUrl,
        plan_tier: 'free',
        subscription_status: 'expired',
        credits_balance: 0,
        monthly_credits_allowance: 0,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id', ignoreDuplicates: true }
    );
    if (error) {
      console.warn('[Auth] upsertGoogleProfile error:', error.message);
    }
  } catch (err) {
    console.warn('[Auth] upsertGoogleProfile exception:', err);
  }
}

/**
 * Device fingerprint check + profile upsert for Google OAuth sign-in.
 * Called only on SIGNED_IN event for google provider users.
 */
async function handleGoogleSignInSecurity(user: User): Promise<void> {
  try {
    // Check if this is a new account (no profile yet)
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url')
      .eq('id', user.id)
      .maybeSingle();

    // New OAuth profiles are created without credits. The common authenticated
    // hydration path performs the authoritative IP + device claim afterwards.
    if (!existingProfile) {
      await upsertGoogleProfile(user);
    } else {
      // Sync Google display_name / avatar_url if not yet populated
      const meta = user.user_metadata || {};
      const googleName = (meta.full_name as string | undefined) || (meta.name as string | undefined);
      const googleAvatar = (meta.avatar_url as string | undefined) || null;
      const updates: Record<string, string | null> = {};
      if (!existingProfile.display_name && googleName) {
        updates.display_name = googleName;
      }
      if (!existingProfile.avatar_url && googleAvatar) {
        updates.avatar_url = googleAvatar;
      }
      if (Object.keys(updates).length > 0) {
        updates.updated_at = new Date().toISOString();
        await supabase.from('profiles').update(updates).eq('id', user.id);
      }
    }
  } catch (err) {
    console.warn('[Auth] handleGoogleSignInSecurity exception:', err);
  }
}

function syncActiveUserProfile() {
  const state = useAuthStore.getState();
  const user = state.user;
  if (!user?.id) return;
  void useSubscriptionStore.getState().syncSubscriptionWithProfile(user.id, user.email);
  void state.fetchProfile();
}

function handleWindowFocusOrVisible() {
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  syncActiveUserProfile();
}

function ensureProfileSyncListeners() {
  if (profileSyncListenersAttached || typeof window === 'undefined') return;
  window.addEventListener('focus', handleWindowFocusOrVisible);
  document.addEventListener('visibilitychange', handleWindowFocusOrVisible);
  profileSyncListenersAttached = true;
}

function cleanupProfileSyncListeners() {
  if (!profileSyncListenersAttached || typeof window === 'undefined') return;
  window.removeEventListener('focus', handleWindowFocusOrVisible);
  document.removeEventListener('visibilitychange', handleWindowFocusOrVisible);
  profileSyncListenersAttached = false;
}

const USER_LOCAL_CACHE_KEYS = [
  'temporaforge_projects_v1',
  'fixprom_recent_visual_decodes_v2',
  'fixprom_recent_ideas_v1',
  'fixprom_packshot_style_profiles_v1',
  'temporaforge_byok_credentials_v1',
];

function clearUserBrowserCachesOnSignOut() {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    for (const k of USER_LOCAL_CACHE_KEYS) {
      try {
        localStorage.removeItem(k);
      } catch {
        // ignore storage restrictions
      }
    }
  }
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new CustomEvent('fixprom:auth-signout'));
    } catch {
      // ignore event dispatch errors in restricted environments
    }
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  profile: null,
  loading: false,
  initialized: false,

  initialize: async () => {
    if (initializeInFlight) {
      return initializeInFlight;
    }

    const ensureAuthStateListener = () => {
      if (authStateSubscription) return;
      const { data: listenerData } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT' || (session?.user && get().user && session.user.id !== get().user?.id)) {
          if (typeof window !== 'undefined') {
            const runtime = (window as Window & { chrome?: { runtime?: { sendMessage: (id: string, message: unknown) => Promise<unknown> } } }).chrome?.runtime;
            // The browser may throw synchronously if the extension has been removed.
            try {
              void Promise.resolve(runtime?.sendMessage('gbemmbcgokclkkhookacboepdopbhkkf', { action: 'logout' })).catch(() => {});
            } catch { /* Extension availability must never block logout. */ }
          }
        }
        // When signIn() or signUp() is actively awaiting profile/subscription hydration,
        // let that action commit { session, user, profile } atomically so UI never flashes stale state.
        if (
          interactiveAuthInFlightCount > 0 &&
          (event === 'SIGNED_IN' || event === 'INITIAL_SESSION')
        ) {
          return;
        }

        const email = session?.user?.email;
        if (email && validateEmailAddress(email).isDisposable) {
          cleanupProfileRealtime();
          cleanupProfileSyncListeners();
          void supabase.auth.signOut();
          useSubscriptionStore.getState().resetSubscriptionOnSignOut();
          clearUserBrowserCachesOnSignOut();
          set({ session: null, user: null, profile: null });
          return;
        }

        if (session?.user) {
          const nextUser = session.user;
          const prevUserId = get().user?.id;
          if (prevUserId && prevUserId !== nextUser.id) {
            clearUserBrowserCachesOnSignOut();
          }
          const isSameHydratedUser =
            get().user?.id === nextUser.id &&
            useSubscriptionStore.getState().syncedUserId === nextUser.id;

          setupProfileRealtime(nextUser.id);
          ensureProfileSyncListeners();

          if (isSameHydratedUser) {
            set({ session, user: nextUser });
            void useSubscriptionStore.getState().syncSubscriptionWithProfile(nextUser.id, nextUser.email);
            void get().fetchProfile();
            return;
          }

          void (async () => {
            if (event === 'SIGNED_IN' && nextUser.app_metadata?.provider === 'google') {
              await withHydrationTimeout(handleGoogleSignInSecurity(nextUser), undefined);
            }
            const fetchedProfile = await hydrateAuthenticatedUser(nextUser);
            set({
              session,
              user: nextUser,
              profile: fetchedProfile ?? get().profile,
            });
            if (event === 'SIGNED_IN' && nextUser.app_metadata?.provider === 'google') {
              const oauthTarget = consumePostOAuthRedirectTarget();
              if (oauthTarget || (typeof window !== 'undefined' && window.location.search.includes('code='))) {
                redirectHashToStudioTarget(oauthTarget || '/studio');
              }
            }
          })();
        } else {
          cleanupProfileRealtime();
          cleanupProfileSyncListeners();
          useSubscriptionStore.getState().resetSubscriptionOnSignOut();
          clearUserBrowserCachesOnSignOut();
          set({ session: null, user: null, profile: null });
        }
      });
      authStateSubscription = listenerData?.subscription ?? null;
    };

    initializeInFlight = (async () => {
      try {
        // ── 1. Email confirmation deep-link: access_token + refresh_token in URL hash ──
        // This handles Supabase "magic link" / email confirmation callbacks.
        // Guard: only do this if URL does NOT contain ?code= (which is the PKCE OAuth callback).
        try {
          const fullUrl = typeof window !== 'undefined' ? window.location.href : '';
          const hasPkceCode = fullUrl.includes('?code=') || fullUrl.includes('&code=');
          if (!hasPkceCode && fullUrl.includes('access_token=') && fullUrl.includes('refresh_token=')) {
            const tokenMatch = fullUrl.match(/access_token=([^&]+)/);
            const refreshMatch = fullUrl.match(/refresh_token=([^&]+)/);
            if (tokenMatch && refreshMatch) {
              const { data, error } = await supabase.auth.setSession({
                access_token: tokenMatch[1],
                refresh_token: refreshMatch[1],
              });
              if (!error && data.session?.user) {
                const user = data.session.user;
                setupProfileRealtime(user.id);
                ensureProfileSyncListeners();
                const fetchedProfile = await hydrateAuthenticatedUser(user);
                if (typeof window !== 'undefined' && window.location.hash.includes('access_token')) {
                  redirectHashToStudioTarget('/studio');
                }
                set({
                  session: data.session,
                  user,
                  profile: fetchedProfile,
                  initialized: true,
                });
                ensureAuthStateListener();
                return;
              }
            }
          }
        } catch (e) {
          console.warn('Token recovery error', e);
        }

        // ── 2. PKCE OAuth callback or existing persisted session ──
        const { data } = await supabase.auth.getSession();
        const sessionEmail = data.session?.user?.email;
        if (sessionEmail && validateEmailAddress(sessionEmail).isDisposable) {
          await supabase.auth.signOut();
          useSubscriptionStore.getState().resetSubscriptionOnSignOut();
          set({ session: null, user: null, profile: null, initialized: true });
          ensureAuthStateListener();
          return;
        }

        if (data.session?.user) {
          const user = data.session.user;
          const isGoogleProvider = user.app_metadata?.provider === 'google';
          let hasPendingOAuthRedirect = HAD_OAUTH_CALLBACK_ON_BOOT;
          try {
            hasPendingOAuthRedirect =
              hasPendingOAuthRedirect ||
              Boolean(typeof window !== 'undefined' && sessionStorage.getItem(POST_OAUTH_REDIRECT_KEY));
          } catch {
            // ignore sessionStorage restrictions
          }

          setupProfileRealtime(user.id);
          ensureProfileSyncListeners();

          // On fresh Google OAuth callback, ensure profile row exists before reading subscription/credits
          if (isGoogleProvider && hasPendingOAuthRedirect) {
            await withHydrationTimeout(handleGoogleSignInSecurity(user), undefined);
          } else if (isGoogleProvider) {
            void handleGoogleSignInSecurity(user);
          }

          const fetchedProfile = await hydrateAuthenticatedUser(user);

          const oauthTarget = consumePostOAuthRedirectTarget();
          if (oauthTarget || (typeof window !== 'undefined' && window.location.search.includes('code='))) {
            redirectHashToStudioTarget(oauthTarget || '/studio');
          }

          set({
            session: data.session,
            user,
            profile: fetchedProfile,
            initialized: true,
          });
        } else {
          set({
            session: null,
            user: null,
            profile: null,
            initialized: true,
          });
        }

        // ── 3. Listen for future auth state changes (login, logout, token refresh) ──
        ensureAuthStateListener();
      } finally {
        initializeInFlight = null;
      }
    })();

    return initializeInFlight;
  },

  signUp: async (email: string, password: string, metadata?: Record<string, any>) => {
    set({ loading: true });
    interactiveAuthInFlightCount += 1;
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: metadata || {},
          emailRedirectTo: window.location.origin + (promoPath('/pricing', window.location.search) || '/studio'),
        },
      });
      if (!error && data?.session?.user) {
        setupProfileRealtime(data.session.user.id);
        ensureProfileSyncListeners();
        const fetchedProfile = await hydrateAuthenticatedUser(data.session.user);
        set({
          session: data.session,
          user: data.session.user,
          profile: fetchedProfile,
          loading: false,
        });
        return { error, session: data.session, user: data.session.user };
      }
      set({ loading: false });
      return { error, session: data?.session ?? null, user: data?.user ?? null };
    } finally {
      interactiveAuthInFlightCount = Math.max(0, interactiveAuthInFlightCount - 1);
    }
  },

  signIn: async (email: string, password: string) => {
    set({ loading: true });

    // Reject disposable emails immediately
    const check = validateEmailAddress(email);
    if (check.isDisposable) {
      set({ loading: false });
      return {
        error: {
          name: 'AuthError',
          message:
            'Akun dengan penyedia email sementara (disposable/temp email) dinonaktifkan. Silakan gunakan akun dengan email resmi.',
        } as AuthError,
      };
    }

    interactiveAuthInFlightCount += 1;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (!error && data.session?.user) {
        setupProfileRealtime(data.session.user.id);
        ensureProfileSyncListeners();
        const fetchedProfile = await hydrateAuthenticatedUser(data.session.user);
        set({
          session: data.session,
          user: data.session.user,
          profile: fetchedProfile,
          loading: false,
        });
        return { error: null };
      }
      set({ loading: false });
      return { error };
    } finally {
      interactiveAuthInFlightCount = Math.max(0, interactiveAuthInFlightCount - 1);
    }
  },

  signInWithGoogle: async (redirectTarget = '/studio') => {
    set({ loading: true });
    try {
      try {
        sessionStorage.setItem(POST_OAUTH_REDIRECT_KEY, redirectTarget || '/studio');
      } catch {
        // ignore storage restrictions
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          // Redirect to root (not hash route) so PKCE ?code= doesn't collide with HashRouter #/
          redirectTo: `${window.location.origin}/`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (error) {
        set({ loading: false });
        return { error };
      }
      // Browser will redirect to Google; keep loading=true until navigation happens
      return { error: null };
    } catch (err: any) {
      set({ loading: false });
      return {
        error: {
          name: 'AuthError',
          message: err?.message || 'Gagal memulai login dengan Google.',
        } as AuthError,
      };
    }
  },

  signOut: async () => {
    cleanupProfileRealtime();
    cleanupProfileSyncListeners();
    set({ loading: true });
    await supabase.auth.signOut();
    useSubscriptionStore.getState().resetSubscriptionOnSignOut();
    clearUserBrowserCachesOnSignOut();
    set({ user: null, session: null, profile: null, loading: false });
  },

  resendConfirmation: async (email: string) => {
    set({ loading: true });
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: window.location.origin + (promoPath('/pricing', window.location.search) || '/studio'),
      },
    });
    set({ loading: false });
    return { error };
  },

  setSession: (session) => {
    set({ session, user: session?.user ?? null });
    if (session?.user) {
      hydrateStudioPreferencesFromCloudUser(session.user);
      const cloudLang = session.user.user_metadata?.ui_language;
      if (cloudLang === 'id' || cloudLang === 'en') {
        useLanguageStore.getState().setLanguage(cloudLang);
      }
      void useSubscriptionStore.getState().syncSubscriptionWithProfile(session.user.id, session.user.email);
      void get().fetchProfile();
    } else {
      useSubscriptionStore.getState().resetSubscriptionOnSignOut();
      clearUserBrowserCachesOnSignOut();
      set({ profile: null });
    }
  },

  fetchProfile: async () => {
    const user = get().user;
    if (!user) {
      set({ profile: null });
      return;
    }
    const fetched = await fetchProfileForUser(user.id);
    if (fetched) {
      set({ profile: fetched });
    }
  },

  updateDisplayName: async (displayName: string) => {
    const user = get().user;
    if (!user) return { error: new Error('User tidak terautentikasi') };
    const cleanName = displayName.trim();
    if (!cleanName) return { error: new Error('Nama tampilan tidak boleh kosong') };

    try {
      // 1. Update Supabase Auth metadata
      const { data: authData, error: authErr } = await supabase.auth.updateUser({
        data: { display_name: cleanName },
      });
      if (authErr) return { error: authErr };

      // 2. Update profiles table
      const { error: dbErr } = await supabase
        .from('profiles')
        .update({
          display_name: cleanName,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);
      if (dbErr) return { error: dbErr };

      // 3. Update local store state
      set((state) => ({
        user: authData.user ?? state.user,
        profile: state.profile ? { ...state.profile, display_name: cleanName } : null,
      }));
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  },

  updatePassword: async (newPassword: string) => {
    if (!newPassword || newPassword.length < 6) {
      return { error: new Error('Kata sandi minimal 6 karakter.') };
    }
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      return { error };
    } catch (err: any) {
      return { error: err };
    }
  },
}));
