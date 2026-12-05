import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import {
  Lightbulb,
  FolderKanban,
  TrendingUp,
  Wand2,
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
} from 'lucide-react';
import { useSubscriptionStore, isPaidTier, defaultCreditsForTier } from '@/stores/subscription-store';
import { useAuthStore } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';
import { useAdminStore, getWebDeletedCategoryIds } from '@/stores/admin-store';
import { CONTENT_CATEGORIES } from '@/context-engine';

interface SidebarProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

interface SidebarNavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  badge?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ collapsed = false, onNavigate }) => {
  const navigate = useNavigate();
  const { subscription, getRemainingTrialHours } = useSubscriptionStore();
  const { user, profile, signOut } = useAuthStore();
  const { t } = useLanguageStore();
  const remainingHours = getRemainingTrialHours();
  const proPriceMonthly = useAdminStore((s) => s.settings.proPriceMonthly || 69000);
  const categoryDeleteRules = useAdminStore((s) => s.settings.categoryDeleteRules);
  const legacyDeletedIds = useAdminStore((s) => s.settings.deletedCategoryIds);
  const deletedCategoryIds = getWebDeletedCategoryIds(categoryDeleteRules, legacyDeletedIds);
  const activeCategoryCount = CONTENT_CATEGORIES.length - deletedCategoryIds.length;
  const formattedMonthlyPrice = `Rp ${proPriceMonthly.toLocaleString('id-ID')}`;

  const displayName =
    profile?.display_name || user?.user_metadata?.display_name || user?.email?.split('@')[0] || '';

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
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
          to: '/prompt-desk',
          label: t('Prompt Production Desk', 'Prompt Production Desk'),
          icon: <Wand2 className="w-4 h-4" />,
        },
        {
          to: '/tools',
          label: t('AI Creative Tools', 'AI Creative Tools'),
          icon: <Sparkles className="w-4 h-4" />,
          badge: isPaidTier(subscription.tier) ? '82' : 'PRO',
        },
        {
          to: '/trends',
          label: t('Trend Radar', 'Trend Radar'),
          icon: <TrendingUp className="w-4 h-4" />,
          badge: 'Live',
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
        {
          to: '/byok',
          label: t('BYOK Video Connect', 'BYOK Video Connect'),
          icon: <KeyRound className="w-4 h-4" />,
          badge: isPaidTier(subscription.tier) ? '11' : 'PRO',
        },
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
          badge:
            subscription.tier === 'studio'
              ? 'Business'
              : subscription.tier === 'pro'
                ? 'Pro'
                : remainingHours > 0
                  ? `${remainingHours}j`
                  : t('Habis', 'End'),
        },
        {
          to: '/settings',
          label: t('Pengaturan Model AI', 'AI Model Settings'),
          icon: <Settings className="w-4 h-4" />,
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
        'h-screen sticky top-0 flex flex-col bg-[#0E0E11] border-r border-white/[0.08] transition-[width] duration-200 ease-[var(--ease-out)] z-30',
        collapsed ? 'w-20' : 'w-full lg:w-60 xl:w-64'
      )}
    >
      {/* Brand Header */}
      <div className="h-14 sm:h-16 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0 group hover:opacity-90 transition-opacity"
        >
          <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-white/[0.12] bg-[#16161A] group-hover:scale-[1.03] transition-transform duration-150 ease-[var(--ease-out)]">
            <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="font-display text-base font-bold tracking-tight text-zinc-100 block leading-none">
                Fixprom
              </span>
              <p className="text-xs text-zinc-400 truncate mt-0.5 leading-none">Creator Darkroom</p>
            </div>
          )}
        </NavLink>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 py-3.5 px-3 space-y-5 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-xs font-medium text-zinc-500">
                {group.title}
              </div>
            )}
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors duration-150 group',
                    isActive
                      ? 'bg-[#18181D] text-zinc-100 border border-white/[0.12] font-semibold'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] border border-transparent'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={clsx(
                        'transition-colors shrink-0',
                        isActive ? 'text-[#E59A23]' : 'text-zinc-500 group-hover:text-zinc-300'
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
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                            : item.badge === 'Pro' || item.badge === 'PRO' || item.badge === 'Business'
                              ? 'bg-[#E59A23]/12 text-[#F2B249] border-[#E59A23]/25 font-semibold'
                              : item.badge === 'Habis' || item.badge === 'End'
                                ? 'bg-red-500/12 text-red-300 border-red-500/25'
                                : 'bg-white/[0.05] text-zinc-400 border-white/[0.08]'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Account Row */}
      {!collapsed && user && (
        <div className="px-3.5 py-2.5 border-t border-white/[0.08]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md bg-[#18181D] border border-white/[0.12] flex items-center justify-center shrink-0 font-semibold text-xs text-[#E59A23] uppercase">
                {displayName ? (
                  displayName.charAt(0).toUpperCase()
                ) : (
                  <UserCircle2 className="w-4 h-4 text-[#E59A23]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-zinc-200 truncate leading-tight">
                  {displayName || user.email}
                </p>
                <p className="text-xs text-zinc-500 truncate leading-tight">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title={t('Keluar', 'Sign Out')}
              aria-label={t('Keluar dari akun', 'Sign Out')}
              className="p-1.5 rounded-md text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Compact Subscription Status Footer */}
      {!collapsed && (
        <div className="p-3.5 border-t border-white/[0.08]">
          {isPaidTier(subscription.tier) ? (
            <div className="p-3 rounded-lg bg-[#131316] border border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{subscription.tier === 'studio' ? 'STUDIO' : 'PRO'}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-200 tabular-nums">
                  <Zap className="w-3 h-3 text-[#E59A23]" />
                  {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)}
                </span>
              </div>
              <NavLink
                to="/pricing"
                onClick={onNavigate}
                className="block text-center text-xs font-medium py-1.5 px-2.5 rounded-md bg-white/[0.05] hover:bg-white/[0.09] text-zinc-200 transition-colors border border-white/[0.08]"
              >
                {t('Top-Up Kredit AI', 'Top-Up Credits')}
              </NavLink>
            </div>
          ) : remainingHours > 0 ? (
            <div className="p-3 rounded-lg bg-[#131316] border border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#F2B249]">
                <span>Free Trial</span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-200 tabular-nums">
                  <Zap className="w-3 h-3 text-[#E59A23]" />
                  {subscription.creditsBalance ?? 20}
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-snug tabular-nums">
                {t(
                  `Upgrade Pro ${formattedMonthlyPrice}/bln untuk 350 kredit & ${activeCategoryCount} kategori.`,
                  `Upgrade Pro (${formattedMonthlyPrice}/mo) for 350 credits & ${activeCategoryCount} categories.`
                )}
              </p>
              <NavLink
                to="/pricing"
                onClick={onNavigate}
                className="block text-center text-xs font-semibold py-1.5 px-3 rounded-md bg-[#E59A23] hover:bg-[#EEAA36] text-[#111110] transition-colors"
              >
                {t('Aktifkan Creator Pro', 'Upgrade to Pro')}
              </NavLink>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-[#181214] border border-red-500/25 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-red-300">
                <span>{t('Masa Trial Habis', 'Trial Ended')}</span>
              </div>
              <NavLink
                to="/pricing"
                onClick={onNavigate}
                className="block text-center text-xs font-semibold py-1.5 px-3 rounded-md bg-[#E59A23] hover:bg-[#EEAA36] text-[#111110] transition-colors"
              >
                {t('Pilih Paket Pro', 'Choose Pro Plan')}
              </NavLink>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
