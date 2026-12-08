import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './sidebar';
import { UserProfileMenu } from './user-profile-menu';
import { GuardedNavLink, NavigationGuardModal } from './navigation-guard-modal';
import { Menu, X, FolderOpen, Zap } from 'lucide-react';
import { useProjectStore } from '@/stores/project-store';
import { useSubscriptionStore, defaultCreditsForTier, isPaidTier } from '@/stores/subscription-store';
import { useLanguageStore } from '@/stores/language-store';
import { shouldShowHeaderProjectBadge } from '@/lib/studio-ux-guards';

export const AppLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const { language, setLanguage, t } = useLanguageStore();
  const currentProject = useProjectStore((s) => s.currentProject);
  const projects = useProjectStore((s) => s.projects);
  const subscription = useSubscriptionStore((s) => s.subscription);
  const isSyncingProfile = useSubscriptionStore((s) => s.isSyncingProfile);

  const rawProjectName = currentProject?.name?.trim() || '';
  const isDefaultUnnamed =
    !rawProjectName ||
    rawProjectName === 'Proyek Produksi Baru' ||
    rawProjectName === 'Untitled Production Project';
  const projectIndex = currentProject ? projects.findIndex((p) => p.id === currentProject.id) : -1;
  const displayProjectName = isDefaultUnnamed
    ? `Project ${projectIndex >= 0 ? projectIndex + 1 : projects.length + 1}`
    : rawProjectName;

  const showProjectBadge = shouldShowHeaderProjectBadge({
    pathname: location.pathname,
    currentProject,
  });

  return (
    <div className="min-h-screen flex bg-paper text-ink font-sans">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-xs animate-fade-in"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-70 max-w-[85vw] bg-[#efece3] h-full border-r border-paper-line animate-fade-in">
            <div className="absolute top-3 right-3 z-20">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-white/70 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <Sidebar onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Studio Bar */}
        <header className="h-14 sm:h-16 border-b border-paper-line bg-paper/92 backdrop-blur-md px-3.5 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg bg-white border border-paper-line text-ink-secondary hover:text-ink shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            {showProjectBadge && (
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs text-ink-muted hidden sm:inline shrink-0">
                  {t('Proyek Aktif:', 'Active Project:')}
                </span>
                <GuardedNavLink
                  to="/projects"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-paper-subtle border border-paper-line text-xs font-medium text-ink transition-colors min-w-0"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
                  <span className="max-w-27.5 sm:max-w-55 truncate">{displayProjectName}</span>
                </GuardedNavLink>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Credit Balance & Tier Pill */}
            <GuardedNavLink
              to="/pricing"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-paper-subtle border border-paper-line text-xs font-medium text-ink transition-colors tabular-nums"
              title={t('Saldo Kredit AI — Klik untuk Top Up atau Paket', 'AI Credits Balance — Click for Plans')}
            >
              {!isSyncingProfile && isPaidTier(subscription.tier) && (
                <span className="hidden md:inline-block px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold mr-0.5">
                  {subscription.tier === 'studio' ? 'Studio' : 'Pro'}
                </span>
              )}
              <Zap className="w-3.5 h-3.5 text-cinema-accent shrink-0" />
              <span className="font-semibold text-ink">
                {isSyncingProfile
                  ? '···'
                  : (subscription.creditsBalance ?? defaultCreditsForTier(subscription.tier))}
                <span className="hidden sm:inline font-normal text-ink-secondary">
                  {' '}
                  {t('Kredit', 'Credits')}
                </span>
              </span>
            </GuardedNavLink>

            {/* Language Switcher */}
            <div className="flex items-center p-0.5 rounded-lg bg-paper-subtle border border-paper-line text-xs">
              <button
                type="button"
                onClick={() => setLanguage('id')}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                  language === 'id'
                    ? 'bg-white text-ink shadow-2xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
                title="Bahasa Indonesia"
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                  language === 'en'
                    ? 'bg-white text-ink shadow-2xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
                title="English"
              >
                EN
              </button>
            </div>

            <UserProfileMenu />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Global Navigation Guard Modal (Active AI Render & Unsaved Settings Protection) */}
      <NavigationGuardModal />
    </div>
  );
};
