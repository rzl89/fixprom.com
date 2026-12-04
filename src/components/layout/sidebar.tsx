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

  const displayName = profile?.display_name || user?.user_metadata?.display_name || user?.email?.split('@')[0] || '';

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const navItems = [
    {
      to: '/trends',
      label: t('Trend Radar', 'Trend Radar'),
      icon: <TrendingUp className="w-4 h-4" />,
      badge: 'Live',
    },
    {
      to: '/studio',
      label: t('Content Idea Studio', 'Content Idea Studio'),
      icon: <Lightbulb className="w-4 h-4" />,
      badge: t(activeCategoryCount + ' Kategori', activeCategoryCount + ' Categories'),
    },
    {
      to: '/prompt-desk',
      label: t('Prompt Production Desk', 'Prompt Production Desk'),
      icon: <Wand2 className="w-4 h-4" />,
    },
    {
      to: '/projects',
      label: t('Proyek Saya', 'My Projects'),
      icon: <FolderKanban className="w-4 h-4" />,
    },
    {
      to: '/tools',
      label: t('AI Creative Tools', 'AI Creative Tools'),
      icon: <Sparkles className="w-4 h-4" />,
      badge: isPaidTier(subscription.tier) ? 'Studio' : 'PRO',
    },
    {
      to: '/byok',
      label: t('BYOK Video Connect', 'BYOK Video Connect'),
      icon: <KeyRound className="w-4 h-4" />,
      badge: isPaidTier(subscription.tier) ? 'Connect' : 'PRO',
    },
    {
      to: '/developer-tools',
      label: t('Developer Tools', 'Developer Tools'),
      icon: <Terminal className="w-4 h-4" />,
      badge: isPaidTier(subscription.tier) ? 'API' : 'PRO',
    },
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
              ? `${t('Trial', 'Trial')} ${remainingHours}j`
              : t('Habis', 'Expired'),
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
  ];

  return (
    <aside
      className={clsx(
        'h-screen sticky top-0 flex flex-col bg-[#0b0b0e] border-r border-white/5 transition-all duration-200 z-30',
        collapsed ? 'w-20' : 'w-full lg:w-60 xl:w-64'
      )}
    >
      {/* Brand Header */}
      <div className="p-4 sm:p-5 border-b border-white/5 flex items-center justify-between">
        <NavLink to="/" onClick={onNavigate} className="flex items-center gap-3 min-w-0 group hover:opacity-90 transition-opacity">
          <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 border border-amber-500/30 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
            <img src="/fixprom-icon.png" alt="Fixprom" className="w-full h-full object-cover" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1.5">
                <span>Fixprom</span>
              </h1>
              <p className="text-[11px] text-zinc-400 truncate">Idea & Prompt Studio</p>
            </div>
          )}
        </NavLink>
      </div>

      {/* Nav Menu */}
      <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
          {!collapsed ? t('Menu Studio', 'Studio Menu') : '•••'}
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-3 py-3 lg:py-2.5 rounded-xl text-xs font-medium transition-all duration-150 group',
                isActive
                  ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30 font-semibold shadow-[0_0_15px_-3px_rgba(245,158,11,0.15)]'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={clsx(
                    'transition-colors shrink-0',
                    isActive ? 'text-amber-400' : 'text-zinc-500 group-hover:text-zinc-300'
                  )}
                >
                  {item.icon}
                </span>
                {!collapsed && (
                  <span className="truncate flex-1">{item.label}</span>
                )}
                {!collapsed && item.badge && (
                  <span
                    className={clsx(
                      'text-[10px] px-1.5 py-0.5 rounded-md font-mono border',
                      item.badge === 'Live'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : item.badge === 'Secure'
                          ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                          : item.badge === 'Pro' || item.badge === 'PRO' || item.badge === 'Master'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold'
                            : item.badge === 'Habis'
                              ? 'bg-red-500/20 text-red-300 border-red-500/40'
                              : String(item.badge).startsWith('Trial')
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : 'bg-zinc-800 text-zinc-300 border-white/5'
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

      {/* User Info + Logout */}
      {!collapsed && user && (
        <div className="px-4 pb-3 border-t border-white/5 pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0 font-bold text-xs text-amber-300 uppercase">
                {displayName ? displayName.charAt(0).toUpperCase() : <UserCircle2 className="w-4 h-4 text-amber-400" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-zinc-200 truncate leading-tight">
                  {displayName || user.email}
                </p>
                <p className="text-[10px] text-zinc-400 truncate leading-tight">
                  {user.email}
                </p>
              </div>
            </div>
            <button
              onClick={handleSignOut}
              title={t('Keluar', 'Sign Out')}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Footer Info Box */}
      {!collapsed && (
        <div className="p-4 border-t border-white/5 space-y-2">
          {isPaidTier(subscription.tier) ? (
            <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{subscription.tier === 'studio' ? 'STUDIO BUSINESS' : 'CREATOR PRO'}</span>
                </span>
                <span className="text-[10px] font-mono bg-emerald-500/20 px-2 py-0.5 rounded-full text-emerald-300 font-bold">
                  ⚡ {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)} {t('Kredit', 'Credits')}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                {t('Akses seluruh ' + activeCategoryCount + ' studio kategori & prompt compiler.', 'Full access to all ' + activeCategoryCount + ' category studios & prompt compiler.')}
              </p>
              <NavLink
                to="/pricing"
                className="block text-center text-[11px] font-medium py-1 px-2.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 transition-colors border border-emerald-500/20"
              >
                {t('+ Top-Up Kredit', '+ Top-Up Credits')}
              </NavLink>
            </div>
          ) : remainingHours > 0 ? (
            <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/20 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-amber-400">
                <span className="flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 fill-amber-400" />
                  Free Trial
                </span>
                <span className="text-[10px] font-mono bg-amber-500/20 px-2 py-0.5 rounded-full text-amber-300 font-bold">
                  ⚡ {subscription.creditsBalance ?? 20} {t('Kredit', 'Credits')}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                {t(
                  `Upgrade ke Pro hanya ${formattedMonthlyPrice}/bln (350 Kredit + Semua Fitur).`,
                  `Upgrade to Pro for just ${formattedMonthlyPrice}/mo (350 Credits + All Features).`
                )}
              </p>
              <NavLink
                to="/pricing"
                className="block text-center text-xs font-semibold py-1.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-black transition-colors shadow"
              >
                {t('Langganan Sekarang', 'Subscribe Now')}
              </NavLink>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-red-950/20 border border-red-500/20 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-red-400">
                <span>{t('Masa Trial Habis', 'Trial Expired')}</span>
                <span className="text-[10px] font-mono bg-red-500/20 px-1.5 py-0.5 rounded text-red-300">
                  Expired
                </span>
              </div>
              <p className="text-[11px] text-zinc-400">
                {t(
                  `Aktifkan akun Pro hanya ${formattedMonthlyPrice}/bln untuk lanjut.`,
                  `Activate Pro account for just ${formattedMonthlyPrice}/mo to continue.`
                )}
              </p>
              <NavLink
                to="/pricing"
                className="block text-center text-xs font-semibold py-1.5 px-3 rounded-lg bg-red-600 hover:bg-red-500 text-white transition-colors shadow"
              >
                {t('Beli Paket Pro', 'Get Pro Plan')}
              </NavLink>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
