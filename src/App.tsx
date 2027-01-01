import { BYOK_VIDEO_CONNECT_RELEASED, FIXPROM_CONNECT_RELEASED } from '@/lib/connect-release.mjs';
import { readChoice, clearChoice } from '@/lib/creator-flow';
import React, { Component, Suspense, lazy, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { ToastProvider } from '@/components/ui/toast';
import { AppLayout } from '@/components/layout';
import { PromoPopupHost } from '@/components/layout/promo-popup-host';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { useAuthStore, HAD_OAUTH_CALLBACK_ON_BOOT } from '@/stores/auth-store';
import { useProjectStore } from '@/stores/project-store';
import { useAdminStore } from '@/stores/admin-store';

// Lightweight core public/auth pages (kept eager for instant first interaction)
import { LandingPage } from '@/pages/landing-page';
import { LoginPage } from '@/pages/login-page';
import { SignupPage } from '@/pages/signup-page';
import { EmailConfirmPage } from '@/pages/email-confirm-page';
import { NotFoundPage } from '@/pages/not-found-page';
import { DynamicSeoHead } from '@/components/seo/DynamicSeoHead';
import { PublicAnalyticsBoundary } from '@/components/seo/PublicAnalytics';

const ConnectPage = lazy(() => import('@/pages/connect-page'));
// Lazy-loaded feature, admin, and secondary public pages (keeps mobile initial JS minimal)
const PricingPage = lazy(() =>
  import('@/pages/pricing-page').then((m) => ({ default: m.PricingPage }))
);
const HelpPage = lazy(() =>
  import('@/pages/help-page').then((m) => ({ default: m.HelpPage }))
);
const PrivacyPage = lazy(() =>
  import('@/pages/privacy-page').then((m) => ({ default: m.PrivacyPage }))
);
const SeoGuidePage = lazy(() =>
  import('@/pages/seo-guide-page').then((m) => ({ default: m.SeoGuidePage }))
);
const PublicCategoriesCatalogPage = lazy(() =>
  import('@/pages/public-categories-catalog-page').then((m) => ({
    default: m.PublicCategoriesCatalogPage,
  }))
);
const ActivationConfirmPage = lazy(() =>
  import('@/pages/activation-confirm-page').then((m) => ({
    default: m.ActivationConfirmPage,
  }))
);
const IdeaStudioPage = lazy(() =>
  import('@/pages/idea-studio-page').then((m) => ({ default: m.IdeaStudioPage }))
);
const ByokPage = lazy(() =>
  import('@/pages/byok-page').then((m) => ({ default: m.ByokPage }))
);
const ProjectsPage = lazy(() =>
  import('@/pages/projects-page').then((m) => ({ default: m.ProjectsPage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/settings-page').then((m) => ({ default: m.SettingsPage }))
);
const ToolsPage = lazy(() =>
  import('@/pages/tools-page').then((m) => ({ default: m.ToolsPage }))
);
const ImageToPromptPage = lazy(() =>
  import('@/pages/image-to-prompt-page').then((m) => ({
    default: m.ImageToPromptPage,
  }))
);
const AdminPanelPage = lazy(() =>
  import('@/pages/admin-panel-page').then((m) => ({ default: m.AdminPanelPage }))
);
const PromptAssistantPage = lazy(() => import('@/pages/prompt-assistant-page'));
const DeveloperToolsPage = lazy(() =>
  import('@/pages/developer-tools-page').then((m) => ({
    default: m.DeveloperToolsPage,
  }))
);
function RouteLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#0c0c0f] text-zinc-200 flex items-center justify-center p-6">
      <div className="flex items-center gap-3 text-xs tracking-wide text-zinc-400">
        <span className="inline-block w-4 h-4 rounded-full border-2 border-zinc-700 border-t-amber-400 animate-spin" />
        <span>Memuat Fixprom...</span>
      </div>
    </div>
  );
}

interface RouteErrorBoundaryState {
  hasError: boolean;
}

class RouteErrorBoundary extends Component<
  { children: React.ReactNode },
  RouteErrorBoundaryState
> {
  state: RouteErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn('[RouteErrorBoundary] Recovered from UI render error:', error?.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0c0c0f] text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#141418] border border-white/10 p-6 text-center space-y-4">
            <h1 className="text-lg font-bold text-white">Tampilan Perlu Dimuat Ulang</h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Pembaruan aplikasi baru tersedia atau koneksi sempat terputus. Muat ulang halaman untuk melanjutkan dengan versi terbaru.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-amber-500 text-black text-xs font-bold hover:bg-amber-400 transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Secret admin path — not linked anywhere in the UI
const ADMIN_SECRET_PATH = 'mstr-ype9-91ek';
const SECTION_SCROLL_PATHS = new Set(['/demo', '/fitur']);

function RouteScrollReset() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!SECTION_SCROLL_PATHS.has(pathname)) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [pathname]);
  return null;
}

function LegacyHashBridge() {
  const navigate = useNavigate();

  useEffect(() => {
    const syncLegacyHash = () => {
      if (typeof window === 'undefined' || !window.location.hash.startsWith('#/')) {
        return;
      }
      const rawHashRoute = window.location.hash.slice(1);
      const [hashPath, hashQuery] = rawHashRoute.split('?');
      const existingSearch = window.location.search.replace(/^\?/, '');
      const mergedQuery = [existingSearch, hashQuery].filter(Boolean).join('&');
      const cleanDestination = `${hashPath || '/'}${mergedQuery ? `?${mergedQuery}` : ''}`;
      window.history.replaceState(null, '', cleanDestination);
      navigate(cleanDestination, { replace: true });
    };

    syncLegacyHash();
    window.addEventListener('hashchange', syncLegacyHash);
    return () => window.removeEventListener('hashchange', syncLegacyHash);
  }, [navigate]);

  return null;
}

function StudioEntry() {
  const location = useLocation();
  const [choice] = React.useState(() => location.search || location.state?.categoryId ? null : readChoice());
  useEffect(() => { if (choice) clearChoice(); }, [choice]);
  if (choice?.toolsQuery) return <Navigate replace to={'/tools' + choice.toolsQuery} />;
  if (choice?.categoryId && !location.state?.categoryId)
    return <Navigate replace to="/studio" state={{categoryId:choice.categoryId}} />;
  return <IdeaStudioPage />;
}

export function App() {
  const { initialize, initialized, user } = useAuthStore();
  useEffect(() => {
    if (user?.id) void useProjectStore.getState().bindOwner(user.id);
  }, [user?.id]);

  // Initialize Supabase auth session & Admin realtime sync on app mount
  useEffect(() => {
    initialize();
    const cleanupRealtime = useAdminStore.getState().initRealtimeSync();
    return () => {
      cleanupRealtime?.();
    };
  }, [initialize]);

  if (HAD_OAUTH_CALLBACK_ON_BOOT && !initialized) {
    return (
      <div className="min-h-screen bg-paper flex flex-col items-center justify-center gap-3 text-ink">
        <div className="w-7 h-7 border-2 border-cinema-accent/25 border-t-cinema-accent rounded-full animate-spin" />
        <p className="text-xs font-medium text-ink-secondary">Menyelesaikan autentikasi Google...</p>
      </div>
    );
  }

  return (
    <ToastProvider>
      <Router>
        <LegacyHashBridge />
        <DynamicSeoHead />
        <PromoPopupHost adminPath={`/${ADMIN_SECRET_PATH}`} />
        <RouteScrollReset />
        <PublicAnalyticsBoundary>
        <RouteErrorBoundary>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
          {/* ── Public Canonical SEO Routes ────────────────────────────── */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/katalog-kategori" element={<PublicCategoriesCatalogPage />} />
          <Route path="/panduan/:slug" element={<SeoGuidePage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />

          {/* ── Public Alias Redirects (synced with 301 redirects in vercel.json) ── */}
          <Route path="/panduan" element={<Navigate to="/panduan/prompt-video-ai" replace />} />
          <Route path="/kategori" element={<Navigate to="/katalog-kategori" replace />} />
          <Route path="/harga" element={<Navigate to="/pricing" replace />} />
          <Route path="/fitur" element={<Navigate to="/" replace />} />
          <Route path="/demo" element={<Navigate to="/" replace />} />
          <Route path="/contact" element={<Navigate to="/help" replace />} />
          <Route path="/kontak" element={<Navigate to="/help" replace />} />
          <Route path="/bantuan" element={<Navigate to="/help" replace />} />
          <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
          <Route path="/kebijakan-privasi" element={<Navigate to="/privacy" replace />} />

          {/* ── Auth & Tool Utility Routes (noindex) ───────────────────── */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/auth/confirm" element={<EmailConfirmPage />} />
          <Route path="/aktivasi-langganan" element={<ActivationConfirmPage />} />

          {/* ── Secret Admin Route (outside AppLayout, no sidebar) ─────── */}
          <Route path={`/${ADMIN_SECRET_PATH}`} element={<AdminPanelPage />} />

          {/* ── Old /admin path → 404 (stealth) ───────────────────────── */}
          <Route path="/admin" element={<NotFoundPage />} />

          {/* ── Protected Studio Routes (login required, noindex) ──────── */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="studio" element={<StudioEntry />} />
            <Route path="tools" element={<ToolsPage />} />
            <Route path="tools/image-to-prompt" element={<ImageToPromptPage />} />
            <Route path="prompt-desk" element={<Navigate to="/studio?view=result" replace />} />
            <Route path="byok" element={BYOK_VIDEO_CONNECT_RELEASED ? <ByokPage /> : <NotFoundPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="connect" element={FIXPROM_CONNECT_RELEASED ? <ConnectPage /> : <NotFoundPage />} />
            <Route path="asisten-prompt" element={<PromptAssistantPage />} />
            <Route path="developer-tools" element={<DeveloperToolsPage />} />
            <Route path="index" element={<Navigate to="/studio" replace />} />
          </Route>

          {/* ── Catch-all 404 (noindex) ────────────────────────────────── */}
          <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </RouteErrorBoundary>
        </PublicAnalyticsBoundary>
      </Router>
    </ToastProvider>
  );
}

export default App;
