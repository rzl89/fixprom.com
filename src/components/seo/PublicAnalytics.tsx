import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguageStore } from '@/stores/language-store';
import { resolveRouteSeoMeta } from '@/data/seo-topic-clusters.mjs';

type AnalyticsConsent = 'granted' | 'denied';
interface AnalyticsController {
  eligible(): boolean;
  isLoaded(): boolean;
  getConsent(): AnalyticsConsent | null;
  setPublic(value: boolean): boolean;
  setConsent(value: AnalyticsConsent): void;
}
function analyticsController() {
  return (window as Window & { __fixpromAnalytics?: AnalyticsController }).__fixpromAnalytics;
}

/** A loaded third-party tag must not remain in the private Studio document. */
export function PublicAnalyticsBoundary({ children }: { children: ReactNode }) {
  const { pathname, search, hash } = useLocation();
  const { language } = useLanguageStore();
  const controller = typeof window !== 'undefined' ? analyticsController() : undefined;
  const publicPage = resolveRouteSeoMeta(pathname, 'id').isIndexable;
  const [showSettings, setShowSettings] = useState(false);
  const [eligibleState, setEligibleState] = useState(() => Boolean(controller?.eligible()));
  const [consent, setConsent] = useState<AnalyticsConsent | null>(() => controller?.getConsent() ?? null);
  const shouldLeaveTaggedDocument = Boolean(controller?.isLoaded() && (!publicPage || (search && !controller.eligible()) || (hash && !controller.eligible())));
  useLayoutEffect(() => {
    if (!controller) return;
    if (!controller.setPublic(publicPage)) { window.location.reload(); return; }
    setEligibleState(controller.eligible());
  }, [controller, publicPage, pathname, search, hash]);

  useEffect(() => {
    const openSettings = () => setShowSettings(true);
    window.addEventListener('fixprom:analytics-settings', openSettings);
    return () => window.removeEventListener('fixprom:analytics-settings', openSettings);
  }, []);

  if (shouldLeaveTaggedDocument) return null;
  const eligible = Boolean(publicPage && eligibleState);
  const choose = (value: AnalyticsConsent) => {
    controller?.setConsent(value);
    setConsent(value);
    setShowSettings(false);
  };
  return (
    <>
      {children}
      {eligible && (consent === null || showSettings) && (
        <section role="region" aria-label={language === 'en' ? 'Analytics preferences' : 'Preferensi analitik'}
          className="fixed bottom-4 inset-x-4 sm:left-auto sm:right-5 sm:max-w-md z-50 rounded-xl border border-paper-line bg-white text-ink shadow-lg p-4 text-sm">
          <p className="font-semibold">{language === 'en' ? 'Optional website analytics' : 'Analitik situs opsional'}</p>
          <p className="mt-1 text-ink-secondary text-xs leading-relaxed">{language === 'en'
            ? 'Allow optional measurement of public page visits? You can change your choice in Privacy. Advertising tracking stays off.'
            : 'Izinkan pengukuran kunjungan halaman publik? Pilihan dapat diubah di Kebijakan Privasi. Pelacakan iklan tetap nonaktif.'}</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => choose('denied')} className="rounded-lg border border-paper-line px-3 py-2 flex-1 hover:bg-paper-subtle">{language === 'en' ? 'Decline' : 'Tolak'}</button>
            <button type="button" onClick={() => choose('granted')} className="rounded-lg bg-ink text-white px-3 py-2 flex-1">{language === 'en' ? 'Allow analytics' : 'Izinkan analitik'}</button>
          </div>
        </section>
      )}
    </>
  );
}
