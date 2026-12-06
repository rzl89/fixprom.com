import React, { useEffect } from 'react';
import { NavLink, type NavLinkProps, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Loader2, Save, XCircle } from 'lucide-react';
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
      : t('Proses AI sedang berjalan', 'AI generation in progress');

    return (
      <Modal
        isOpen
        onClose={cancelPendingNavigation}
        title={t('Proses Render AI Sedang Berjalan', 'AI Generation Is Still Running')}
        subtitle={t(
          'Berpindah menu sekarang dapat memutus tampilan hasil render yang sedang diproses.',
          'Leaving this menu right now may interrupt the live output of your active render.'
        )}
        maxWidth="lg"
        surface="light"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#fbf7f2] border border-cinema-accent/30 flex items-start gap-3 text-xs">
            <Loader2 className="w-4 h-4 text-cinema-accent animate-spin shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-ink">{activeLabel}</p>
              <p className="text-ink-secondary leading-relaxed">
                {t(
                  'Kredit untuk proses ini sedang dieksekusi di server. Kami menyarankan tetap berada di halaman ini beberapa detik hingga hasil tampil penuh.',
                  'Credits for this action are being processed. We recommend staying on this page for a few seconds until the result finishes loading.'
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-paper-line">
            <Button
              variant="ghost"
              size="md"
              icon={<XCircle className="w-4 h-4 text-red-700" />}
              onClick={confirmLeaveAnyway}
              className="w-full whitespace-normal text-center text-red-700 hover:bg-red-50 border border-red-200"
            >
              {t('Tetap Keluar Halaman', 'Leave Anyway')}
            </Button>
            <Button
              variant="ink"
              size="md"
              icon={<CheckCircle2 className="w-4 h-4 text-paper" />}
              onClick={cancelPendingNavigation}
              className="w-full whitespace-normal text-center"
            >
              {t('Tunggu Proses Selesai', 'Stay & Wait for Result')}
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
      title={t('Perubahan Pengaturan Belum Disimpan', 'Unsaved AI Model Settings')}
      subtitle={t(
        'Anda telah mengubah preferensi di halaman Pengaturan Model AI namun belum menyimpannya.',
        'You modified preferences on AI Model Settings without saving them yet.'
      )}
      maxWidth="lg"
      surface="light"
    >
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-[#fbf7f2] border border-cinema-accent/30 flex items-start gap-3 text-xs">
          <AlertTriangle className="w-4 h-4 text-cinema-accent shrink-0 mt-0.5" />
          <p className="text-ink-secondary leading-relaxed">
            {t(
              'Pilih "Simpan & Pindah" agar konfigurasi model AI, durasi, bahasa dialog, dan gaya visual pilihan Anda langsung diterapkan, atau buang perubahan.',
              'Choose "Save & Switch" to apply your updated AI model, duration, dialogue language, and visual style preferences before leaving.'
            )}
          </p>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:justify-end gap-2 pt-3 border-t border-paper-line">
          <Button variant="ghost" size="sm" onClick={cancelPendingNavigation}>
            {t('Batal', 'Stay Here')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={confirmLeaveAnyway}
            className="text-red-700 hover:bg-red-50 border-red-200"
          >
            {t('Buang Perubahan', 'Discard & Leave')}
          </Button>
          <Button
            variant="ink"
            size="sm"
            icon={<Save className="w-4 h-4 text-paper" />}
            onClick={confirmSaveAndLeave}
          >
            {t('Simpan & Pindah', 'Save & Switch')}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
