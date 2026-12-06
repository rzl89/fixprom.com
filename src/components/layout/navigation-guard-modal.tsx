import React, { useEffect } from 'react';
import { NavLink, type NavLinkProps, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Loader2, Save, XCircle } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { useLanguageStore } from '@/stores/language-store';
import { useNavigationGuardStore } from '@/stores/navigation-guard-store';

/**
 * Drop-in replacement for React Router's `<NavLink>` that respects Fixprom's global navigation guard
 * (warns if an AI render is actively consuming credits or if Settings has unsaved changes).
 */
export const GuardedNavLink: React.FC<NavLinkProps> = ({ to, onClick, ...rest }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const attemptNavigation = useNavigationGuardStore((s) => s.attemptNavigation);

  const targetHref =
    typeof to === 'string'
      ? to
      : `${to.pathname || ''}${to.search || ''}${to.hash || ''}`;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Allow modified clicks (new tab / middle click) through normally
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      onClick?.(e);
      return;
    }

    const activeTasksCount = Object.keys(useNavigationGuardStore.getState().activeTasks).length;
    const hasUnsaved = useNavigationGuardStore.getState().unsavedSettings.isDirty;

    if (activeTasksCount === 0 && !hasUnsaved) {
      onClick?.(e);
      return;
    }

    e.preventDefault();
    attemptNavigation({
      targetPath: targetHref,
      currentPath: location.pathname,
      onProceed: () => {
        onClick?.(e);
        navigate(to);
      },
    });
  };

  return <NavLink to={to} onClick={handleClick} {...rest} />;
};

/**
 * Helper hook for imperative `navigate('/path')` calls in menus (e.g. UserProfileMenu)
 * that should respect active AI render & unsaved settings guards.
 */
export function useGuardedNavigate() {
  const location = useLocation();
  const navigate = useNavigate();
  const attemptNavigation = useNavigationGuardStore((s) => s.attemptNavigation);

  return (targetPath: string, options?: { replace?: boolean }) => {
    attemptNavigation({
      targetPath,
      currentPath: location.pathname,
      onProceed: () => {
        navigate(targetPath, options);
      },
    });
  };
}

/**
 * Global modal & browser `beforeunload` listener rendered once inside `<AppLayout />`.
 */
export const NavigationGuardModal: React.FC = () => {
  const { language, t } = useLanguageStore();
  const activeTasks = useNavigationGuardStore((s) => s.activeTasks);
  const unsavedSettings = useNavigationGuardStore((s) => s.unsavedSettings);
  const pendingNavigation = useNavigationGuardStore((s) => s.pendingNavigation);
  const cancelPendingNavigation = useNavigationGuardStore((s) => s.cancelPendingNavigation);
  const confirmLeaveAnyway = useNavigationGuardStore((s) => s.confirmLeaveAnyway);
  const confirmSaveAndLeave = useNavigationGuardStore((s) => s.confirmSaveAndLeave);

  const runningTaskList = Object.values(activeTasks);
  const shouldWarnBrowserUnload = runningTaskList.length > 0 || unsavedSettings.isDirty;

  useEffect(() => {
    if (!shouldWarnBrowserUnload || typeof window === 'undefined') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [shouldWarnBrowserUnload]);

  if (!pendingNavigation) return null;

  if (pendingNavigation.reason === 'active_render') {
    const primaryTask = runningTaskList[0];
    const activeLabel = primaryTask
      ? language === 'en'
        ? primaryTask.labelEn
        : primaryTask.labelId
      : t('Proses AI sedang berjalan.', 'AI generation is running.');

    return (
      <Modal
        isOpen
        onClose={cancelPendingNavigation}
        title={t('Proses AI Sedang Berjalan', 'AI Generation Running')}
        maxWidth="sm"
        surface="light"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-ink-secondary leading-relaxed">
            <Loader2 className="w-4 h-4 text-cinema-accent animate-spin shrink-0 mt-0.5" />
            <span>
              {activeLabel}{' '}
              {t('Tunggu hingga selesai atau tetap keluar?', 'Wait until finished or leave anyway?')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-paper-line">
            <Button
              variant="ghost"
              size="sm"
              icon={<XCircle className="w-3.5 h-3.5 text-red-700" />}
              onClick={confirmLeaveAnyway}
              className="w-full whitespace-normal text-center text-red-700 hover:bg-red-50 border border-red-200"
            >
              {t('Keluar', 'Leave')}
            </Button>
            <Button
              variant="ink"
              size="sm"
              icon={<CheckCircle2 className="w-3.5 h-3.5 text-paper" />}
              onClick={cancelPendingNavigation}
              className="w-full whitespace-normal text-center"
            >
              {t('Tunggu', 'Stay')}
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen
      onClose={cancelPendingNavigation}
      title={t('Simpan Pengaturan?', 'Save Settings?')}
      maxWidth="sm"
      surface="light"
    >
      <div className="space-y-4">
        <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
          {t(
            'Ada perubahan pengaturan yang belum disimpan sebelum Anda berpindah menu.',
            'You have unsaved settings changes before switching menus.'
          )}
        </p>

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-paper-line">
          <Button variant="ghost" size="sm" onClick={cancelPendingNavigation}>
            {t('Batal', 'Cancel')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={confirmLeaveAnyway}
            className="text-red-700 hover:bg-red-50 border-red-200"
          >
            {t('Buang', 'Discard')}
          </Button>
          <Button
            variant="ink"
            size="sm"
            icon={<Save className="w-3.5 h-3.5 text-paper" />}
            onClick={confirmSaveAndLeave}
          >
            {t('Simpan & Pindah', 'Save & Switch')}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
