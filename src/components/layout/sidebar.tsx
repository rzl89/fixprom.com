import { BYOK_VIDEO_CONNECT_RELEASED } from '@/lib/connect-release.mjs';
import React from 'react';
import clsx from 'clsx';
import { GuardedNavLink, useGuardedNavigate } from './navigation-guard-modal';
import { useNavigationGuardStore } from '@/stores/navigation-guard-store';
import {
  Lightbulb,
  ClipboardList,
  FolderKanban,
  KeyRound,
  Settings,
  ShieldCheck,
  CreditCard,
  Zap,
  LogOut,
  UserCircle2,
  HelpCircle,
  Terminal,
  Sparkles,
  ScanEye,
} from 'lucide-react';
import { useSubscriptionStore, isPaidTier, canAccessVisualTools, defaultCreditsForTier } from '@/stores/subscription-store';
import { useAuthStore } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';
import { useAdminStore, getWebDeletedCategoryIds } from '@/stores/admin-store';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { FixpromLogo } from '@/components/ui/fixprom-logo';
import { useAiImageToolsVisibility } from '@/hooks/useAiImageToolsVisibility';
import { useConnectAvailability } from '@/hooks/useConnectAvailability';

interface SidebarProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

interface SidebarNavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  badge?: string;
  end?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed = false, onNavigate }) => {
  const guardedNavigate = useGuardedNavigate();
  const connectEnabled = useConnectAvailability();
  const hasUnsavedSettings = useNavigationGuardStore((s) => s.unsavedSettings.isDirty);
  const { subscription, isSyncingProfile, getRemainingTrialHours } = useSubscriptionStore();
  const { user, profile, signOut } = useAuthStore();
  const { t } = useLanguageStore();
  const remainingHours = getRemainingTrialHours();
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 69000);
  const categoryDeleteRules = useAdminStore((s) => s.settings.categoryDeleteRules);
  const legacyDeletedIds = useAdminStore((s) => s.settings.deletedCategoryIds);
  const deletedCategoryIds = getWebDeletedCategoryIds(categoryDeleteRules, legacyDeletedIds);
  const activeCategoryCount = CONTENT_CATEGORIES.length - deletedCategoryIds.length;
  const { visibleToolCount, status: aiToolsVisibilityStatus } = useAiImageToolsVisibility();
  const visibleToolBadge = visibleToolCount !== null ? String(visibleToolCount) : aiToolsVisibilityStatus === 'loading' ? '…' : '—';
  const formattedMonthlyPrice = `Rp ${proPriceMonthly.toLocaleString('id-ID')}`;

  const displayName =
    profile?.display_name || user?.user_metadata?.display_name || user?.email?.split('@')[0] || '';

  const handleSignOut = async () => {
    guardedNavigate('/', { replace: true });
    if (
      Object.keys(useNavigationGuardStore.getState().activeTasks).length === 0 &&
      !useNavigationGuardStore.getState().unsavedSettings.isDirty
    ) {
      await signOut();
    }
  };

  const navGroups: Array<{ title: string; items: SidebarNavItem[] }> = [
    {
      title: t('Produksi Kreatif', 'Creative Studio'),
      items: [
        {
          to: '/studio',
          label: t('Content Idea Studio', 'Content Idea Studio'),
          icon: <Lightbulb className="w-4 h-4" />,
          badge: `${activeCategoryCount}`,
        },
        {
          to: '/asisten-prompt',
          label: t('Asisten Prompt AI', 'AI Prompt Assistant'),
          icon: <ClipboardList className="w-4 h-4" />,
          badge: t('0 kredit', '0 credits'),
        },
        {
          to: '/tools',
          label: t('AI Image Tools', 'AI Image Tools'),
          icon: <Sparkles className="w-4 h-4" />,
          badge: canAccessVisualTools(subscription) ? visibleToolBadge : 'PRO',
          end: true,
        },
        {
          to: '/tools/image-to-prompt',
          label: t('Image-to-Prompt', 'Image-to-Prompt'),
          icon: <ScanEye className="w-4 h-4" />,
          badge: canAccessVisualTools(subscription) ? t('Baru', 'New') : 'PRO',
        },
      ],
    },
    {
      title: t('Pustaka & Koneksi', 'Library & Connect'),
      items: [
        {
          to: '/projects',
          label: t('Proyek Saya', 'My Projects'),
          icon: <FolderKanban className="w-4 h-4" />,
        },
        ...(BYOK_VIDEO_CONNECT_RELEASED ? [{
          to: '/byok',
          label: t('BYOK Video Connect', 'BYOK Video Connect'),
          icon: <KeyRound className="w-4 h-4" />,
          badge: isPaidTier(subscription.tier) ? 'BYOK' : 'PRO',
        }] : []),
        ...(connectEnabled ? [{
          to: '/connect',
          label: 'Fixprom Connect',
          icon: <ShieldCheck className="w-4 h-4" />,
          badge: 'PRO',
        }] : []),
        {
          to: '/developer-tools',
          label: t('Developer Tools', 'Developer Tools'),
          icon: <Terminal className="w-4 h-4" />,
          badge: isPaidTier(subscription.tier) ? 'MCP' : 'PRO',
        },
      ],
    },
    {
      title: t('Akun & Panduan', 'Account & Support'),
      items: [
        {
          to: '/pricing',
          label: t('Langganan & Paket', 'Plans & Pricing'),
          icon: <CreditCard className="w-4 h-4" />,
          badge: isSyncingProfile
            ? undefined
            : subscription.tier === 'studio'
              ? 'Business'
              : subscription.tier === 'pro'
                ? 'Pro'
                : remainingHours > 0
                  ? `${remainingHours}j`
                  : t('Habis', 'End'),
        },
        {
          to: '/settings',
          label: t('Pengaturan & Akun', 'Settings & Account'),
          icon: <Settings className="w-4 h-4" />,
          badge: hasUnsavedSettings ? t('Ubah*', 'Edit*') : undefined,
        },
        {
          to: '/help',
          label: t('Bantuan & Kontak', 'Help & Contact'),
          icon: <HelpCircle className="w-4 h-4" />,
        },
      ],
    },
  ];

  return (
    <aside
      className={clsx(
        'h-screen sticky top-0 flex flex-col bg-[#efece3] border-r border-paper-line transition-[width] duration-200 ease-out z-30',
        collapsed ? 'w-20' : 'w-full lg:w-60 xl:w-64'
      )}
    >
      {/* Brand Header */}
      <div className="h-14 sm:h-16 px-4 border-b border-paper-line flex items-center justify-between shrink-0">
        <GuardedNavLink
          to="/?home=1"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0 group hover:opacity-90 transition-opacity"
        >
          <FixpromLogo className="w-8 h-8 group-hover:scale-[1.03] transition-transform duration-150 ease-out" />
          {!collapsed && (
            <div className="min-w-0">
              <span className="font-display text-base font-bold tracking-tight text-ink block leading-none">
                Fixprom
              </span>
              <p className="text-xs text-ink-secondary truncate mt-0.5 leading-none">Editorial Studio</p>
            </div>
          )}
        </GuardedNavLink>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 py-3.5 px-3 space-y-5 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-xs font-semibold text-ink-muted">
                {group.title}
              </div>
            )}
            {group.items.map((item) => (
              <GuardedNavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors duration-150 group',
                    isActive
                      ? 'bg-white text-ink border border-paper-line font-semibold shadow-2xs'
                      : 'text-ink-secondary hover:text-ink hover:bg-white/60 border border-transparent'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={clsx(
                        'transition-colors shrink-0',
                        isActive ? 'text-cinema-accent' : 'text-ink-muted group-hover:text-ink'
                      )}
                    >
                      {item.icon}
                    </span>
                    {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                    {!collapsed && item.badge && (
                      <span
                        className={clsx(
                          'text-xs px-1.5 py-0.5 rounded font-mono tabular-nums border leading-none',
                          item.badge === 'Live'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 font-semibold'
                            : item.badge === 'Pro' ||
                                item.badge === 'PRO' ||
                                item.badge === 'Business' ||
                                item.badge === 'Baru' ||
                                item.badge === 'New' ||
                                item.badge === 'Ubah*' ||
                                item.badge === 'Edit*'
                              ? 'bg-cinema-accent/10 text-cinema-accent border-cinema-accent/25 font-semibold'
                              : item.badge === 'Habis' || item.badge === 'End'
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : 'bg-white/80 text-ink-secondary border-paper-line'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </GuardedNavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Clickable Account Profile Row -> /settings */}
      {!collapsed && user && (
        <div className="px-3 py-2.5 border-t border-paper-line bg-paper/60">
          <div className="flex items-center justify-between gap-1.5">
            <GuardedNavLink
              to="/settings"
              onClick={onNavigate}
              title={t('Buka Pengaturan & Akun', 'Open Settings & Account')}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-2.5 min-w-0 flex-1 px-2 py-1.5 rounded-lg transition-colors group',
                  isActive
                    ? 'bg-white border border-paper-line shadow-2xs'
                    : 'hover:bg-white/70 border border-transparent'
                )
              }
            >
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName || 'Avatar'}
                  className="w-7 h-7 rounded-md object-cover shrink-0 border border-paper-line"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-7 h-7 rounded-md bg-ink text-paper flex items-center justify-center shrink-0 font-semibold text-xs uppercase">
                  {displayName ? (
                    displayName.charAt(0).toUpperCase()
                  ) : (
                    <UserCircle2 className="w-4 h-4 text-paper" />
                  )}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-ink group-hover:text-cinema-accent transition-colors truncate leading-tight">
                  {displayName || user.email}
                </p>
                <p className="text-[11px] text-ink-muted truncate leading-tight">{user.email}</p>
              </div>
            </GuardedNavLink>
            <button
              type="button"
              onClick={handleSignOut}
              title={t('Keluar', 'Sign Out')}
              aria-label={t('Keluar dari akun', 'Sign Out')}
              className="p-1.5 rounded-md text-ink-muted hover:text-red-700 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Compact Subscription Status Footer */}
      {!collapsed && (
        <div className="p-3.5 border-t border-paper-line">
          {isSyncingProfile ? (
            <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2 animate-pulse">
              <div className="flex items-center justify-between text-xs font-medium text-ink-secondary">
                <span>{t('Menyinkronkan paket...', 'Syncing plan...')}</span>
                <span className="font-mono text-xs text-ink-muted">···</span>
              </div>
              <div className="h-7 rounded-md bg-paper-subtle border border-paper-line" />
            </div>
          ) : isPaidTier(subscription.tier) ? (
            <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
                  <span>{subscription.tier === 'studio' ? 'STUDIO' : 'PRO'}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-ink tabular-nums">
                  <Zap className="w-3 h-3 text-cinema-accent" />
                  {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)}
                </span>
              </div>
              <GuardedNavLink
                to="/pricing"
                onClick={onNavigate}
                className="block text-center text-xs font-semibold py-1.5 px-2.5 rounded-md bg-paper hover:bg-paper-subtle text-ink transition-colors border border-paper-line"
              >
                {t('Top-Up Kredit AI', 'Top-Up Credits')}
              </GuardedNavLink>
            </div>
          ) : remainingHours > 0 ? (
            <div className="p-3 rounded-lg bg-white border border-paper-line space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-cinema-accent">
                <span>Free Trial</span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-ink tabular-nums">
                  <Zap className="w-3 h-3 text-cinema-accent" />
                  {subscription.creditsBalance ?? 20}
                </span>
              </div>
              <p className="text-xs text-ink-secondary leading-snug tabular-nums">
                {t(
                  `Upgrade Pro ${formattedMonthlyPrice}/bln untuk 350 kredit & ${activeCategoryCount} kategori.`,
                  `Upgrade Pro (${formattedMonthlyPrice}/mo) for 350 credits & ${activeCategoryCount} categories.`
                )}
              </p>
              <GuardedNavLink
                to="/pricing"
                onClick={onNavigate}
                className="block text-center text-xs font-semibold py-1.5 px-3 rounded-md bg-ink hover:bg-[#292826] text-paper transition-colors"
              >
                {t('Aktifkan Creator Pro', 'Upgrade to Pro')}
              </GuardedNavLink>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-red-700">
                <span>{t('Masa Trial Habis', 'Trial Ended')}</span>
              </div>
              <GuardedNavLink
                to="/pricing"
                onClick={onNavigate}
                className="block text-center text-xs font-semibold py-1.5 px-3 rounded-md bg-ink hover:bg-[#292826] text-paper transition-colors"
              >
                {t('Beli Paket Sekarang', 'Choose a Plan')}
              </GuardedNavLink>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
