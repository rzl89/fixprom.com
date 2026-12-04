import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Sidebar } from './sidebar';
import { UserProfileMenu } from './user-profile-menu';
import { Menu, X, Sparkles, Zap } from 'lucide-react';
import { useProjectStore } from '@/stores/project-store';
import { useSubscriptionStore, defaultCreditsForTier, isPaidTier } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';

export const AppLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { language, setLanguage, t } = useLanguageStore();
  const currentProject = useProjectStore((s) => s.currentProject);
  const projects = useProjectStore((s) => s.projects);
  const subscription = useSubscriptionStore((s) => s.subscription);

  const rawProjectName = currentProject?.name?.trim() || '';
  const isDefaultUnnamed =
    !rawProjectName ||
    rawProjectName === 'Proyek Produksi Baru' ||
    rawProjectName === 'Untitled Production Project';
  const projectIndex = currentProject
    ? projects.findIndex((p) => p.id === currentProject.id)
    : -1;
  const displayProjectName = isDefaultUnnamed
    ? `Project ${projectIndex >= 0 ? projectIndex + 1 : projects.length + 1}`
    : rawProjectName;

  return (
    <div className="min-h-screen flex bg-[#09090b] text-zinc-100 font-sans">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-[280px] max-w-[85vw] bg-[#0b0b0e] h-full shadow-2xl">
            <div className="absolute top-3.5 right-3.5 z-20">
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <Sidebar onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-14 sm:h-16 border-b border-white/5 bg-[#0b0b0e]/80 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg bg-zinc-800 text-zinc-300 hover:text-white shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs text-zinc-400 hidden sm:inline shrink-0">
                {t('Proyek Aktif:', 'Active Project:')}
              </span>
              <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-medium text-amber-300 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="max-w-[96px] sm:max-w-[200px] truncate">
                  {displayProjectName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Credit Balance & Tier Badge */}
            <NavLink
              to="/pricing"
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-xs font-semibold text-amber-300 transition-colors shadow-sm"
              title={t('Sisa Kredit AI Anda — Klik untuk Isi Ulang atau Lihat Paket', 'Your AI Credits Balance — Click to Top Up or View Plans')}
            >
              {isPaidTier(subscription.tier) && (
                <span className="hidden md:inline-block px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wide mr-0.5">
                  {subscription.tier === 'studio' ? 'Studio' : 'Pro'}
                </span>
              )}
              <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
              <span>
                {subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier)}
                <span className="hidden sm:inline"> {t('Kredit', 'Credits')}</span>
              </span>
            </NavLink>

            {/* Language Switcher (ID / EN) */}
            <div className="flex items-center p-0.5 rounded-xl bg-zinc-900 border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  language === 'id'
                    ? 'bg-amber-500 text-black shadow-md'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                }`}
                title="Bahasa Indonesia"
              >
                <span>ID</span>
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  language === 'en'
                    ? 'bg-amber-500 text-black shadow-md'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
                }`}
                title="English"
              >
                <span>EN</span>
              </button>
            </div>

            {/* User Profile Menu */}
            <UserProfileMenu />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-3.5 sm:p-6 md:p-8 max-w-7xl mx-auto w-full min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
