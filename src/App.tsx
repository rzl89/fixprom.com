import React, { useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastProvider } from '@/components/ui/toast';
import { AppLayout } from '@/components/layout';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { useAuthStore } from '@/stores/auth-store';
import { useAdminStore } from '@/stores/admin-store';

// Public pages
import { LandingPage } from '@/pages/landing-page';
import { LoginPage } from '@/pages/login-page';
import { SignupPage } from '@/pages/signup-page';
import { EmailConfirmPage } from '@/pages/email-confirm-page';
import { NotFoundPage } from '@/pages/not-found-page';
import { PricingPage } from '@/pages/pricing-page';
import { HelpPage } from '@/pages/help-page';
import { PrivacyPage } from '@/pages/privacy-page';
import { SeoGuidePage } from '@/pages/seo-guide-page';
import { PublicCategoriesCatalogPage } from '@/pages/public-categories-catalog-page';
import { DynamicSeoHead } from '@/components/seo/DynamicSeoHead';

// Protected studio pages
import { IdeaStudioPage } from '@/pages/idea-studio-page';
import { TrendRadarPage } from '@/pages/trend-radar-page';
import { ByokPage } from '@/pages/byok-page';
import { ProjectsPage } from '@/pages/projects-page';
import { SettingsPage } from '@/pages/settings-page';
import { ToolsPage } from '@/pages/tools-page';
import { ImageToPromptPage } from '@/pages/image-to-prompt-page';

// Admin
import { AdminPanelPage } from '@/pages/admin-panel-page';

// Developer Tools & Bridge Runner
import { DeveloperToolsPage } from '@/pages/developer-tools-page';
import { GeminiRunnerPage } from '@/pages/gemini-runner-page';

// Secret admin path — not linked anywhere in the UI
const ADMIN_SECRET_PATH = 'mstr-ype9-91ek';
const SECTION_SCROLL_PATHS = new Set(['/demo', '/fitur', '/kategori', '/harga']);

function RouteScrollReset() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!SECTION_SCROLL_PATHS.has(pathname)) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [pathname]);
  return null;
}

export function App() {
  const { initialize, initialized } = useAuthStore();
  const isOAuthCallback =
    typeof window !== 'undefined' && window.location.search.includes('code=');

  // Initialize Supabase auth session & Admin realtime sync on app mount
  useEffect(() => {
    // Direct clean-URL SEO bridge into HashRouter when landing on /tools/image-to-prompt
    if (
      typeof window !== 'undefined' &&
      !window.location.hash &&
      window.location.pathname &&
      window.location.pathname !== '/' &&
      !window.location.search.includes('code=')
    ) {
      const targetPath = window.location.pathname + window.location.search;
      window.history.replaceState(null, '', `/#${targetPath}`);
    }
    initialize();
    const cleanupRealtime = useAdminStore.getState().initRealtimeSync();
    return () => {
      cleanupRealtime?.();
    };
  }, [initialize]);

  if (isOAuthCallback && !initialized) {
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
        <DynamicSeoHead />
        <RouteScrollReset />
        <Routes>
          {/* ── Public Routes ──────────────────────────────────────────── */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/demo" element={<LandingPage scrollToSection="demo" />} />
          <Route path="/fitur" element={<LandingPage scrollToSection="fitur" />} />
          <Route path="/kategori" element={<LandingPage scrollToSection="kategori" />} />
          <Route path="/harga" element={<LandingPage scrollToSection="harga" />} />
          <Route path="/katalog-kategori" element={<PublicCategoriesCatalogPage />} />
          <Route path="/panduan" element={<SeoGuidePage />} />
          <Route path="/panduan/:slug" element={<SeoGuidePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/auth/confirm" element={<EmailConfirmPage />} />

          {/* Public pricing page (viewable without login) */}
          <Route path="/pricing" element={<PricingPage />} />

          {/* Public Help & Contact Page */}
          <Route path="/help" element={<HelpPage />} />
          <Route path="/contact" element={<HelpPage />} />
          <Route path="/kontak" element={<HelpPage />} />
          <Route path="/bantuan" element={<HelpPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/privacy-policy" element={<PrivacyPage />} />
          <Route path="/kebijakan-privasi" element={<PrivacyPage />} />
          <Route path="/gemini-runner" element={<GeminiRunnerPage />} />
          <Route path="/runner" element={<GeminiRunnerPage />} />

          {/* ── Secret Admin Route (outside AppLayout, no sidebar) ─────── */}
          <Route path={`/${ADMIN_SECRET_PATH}`} element={<AdminPanelPage />} />

          {/* ── Old /admin path → 404 (stealth) ───────────────────────── */}
          <Route path="/admin" element={<NotFoundPage />} />

          {/* ── Protected Studio Routes (login required) ───────────────── */}
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="studio" element={<IdeaStudioPage />} />
            <Route path="tools" element={<ToolsPage />} />
            <Route path="tools/image-to-prompt" element={<ImageToPromptPage />} />
            {/* Redirect legacy /prompt-desk cleanly into unified Content Idea Studio result view */}
            <Route path="prompt-desk" element={<Navigate to="/studio?view=result" replace />} />
            <Route path="trends" element={<TrendRadarPage />} />
            <Route path="byok" element={<ByokPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="developer-tools" element={<DeveloperToolsPage />} />
            {/* Redirect legacy /index → /studio */}
            <Route path="index" element={<Navigate to="/studio" replace />} />
          </Route>

          {/* ── Catch-all 404 ──────────────────────────────────────────── */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Router>
    </ToastProvider>
  );
}

export default App;
