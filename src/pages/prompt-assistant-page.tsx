import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth-store';
import { supabase } from '@/lib/supabase';
import { CONTENT_CATEGORIES } from '@/context-engine/categories';
import { useAdminStore, getWebDeletedCategoryIds, sortCategoriesWithHighlights } from '@/stores/admin-store';

type View = 'loading' | 'upgrade' | 'error' | { html: string; expiresAt: number | null };

function Assistant() {
  const [view, setView] = useState<View>('loading');
  const [attempt, setAttempt] = useState(0);
  const settings = useAdminStore(state => state.settings);
  const deleted = getWebDeletedCategoryIds(settings.categoryDeleteRules, settings.deletedCategoryIds);
  const activeIds = sortCategoriesWithHighlights(
    CONTENT_CATEGORIES.filter(c => !deleted.includes(c.id) && !settings.categoryVisibility?.[c.id]?.studio),
    settings.categoryHighlights,
    settings.categoryOrder,
  ).map(c => c.id);
  useEffect(() => {
    const controller = new AbortController();
    async function load(): Promise<View> {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return 'error';
      const requestedAt = performance.now();
      const response = await fetch('/api/manage-apikey?action=prompt_assistant', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + session.access_token },
        signal: controller.signal,
        cache: 'no-store',
      });
      if (response.status === 403) return 'upgrade';
      if (!response.ok) return 'error';
      const { html, remainingMs } = await response.json();
      if (typeof html !== 'string' || !html ||
          (remainingMs !== null && !Number.isFinite(remainingMs))) return 'error';
      const expiresAt = remainingMs === null ? null : requestedAt + remainingMs;
      return expiresAt !== null && expiresAt <= performance.now() ? 'upgrade' : { html, expiresAt };
    }
    load().catch(() => 'error' as const).then(result => {
      if (!controller.signal.aborted) setView(result);
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (typeof view !== 'object' || view.expiresAt === null) return;
    const expiresAt = view.expiresAt;
    const checkExpiry = () => {
      if (performance.now() >= expiresAt) setView('upgrade');
    };
    const timer = window.setTimeout(() => {
      if (performance.now() >= expiresAt) checkExpiry();
      else {
        setView('loading');
        setAttempt(previous => previous + 1);
      }
    }, Math.min(Math.max(expiresAt - performance.now(), 0), 2_147_483_647));
    document.addEventListener('visibilitychange', checkExpiry);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', checkExpiry);
    };
  }, [view]);

  if (typeof view === 'object') {
    return (
      <div className="-m-4 sm:-m-6 md:-m-8">
        <iframe
          className="block w-full h-[calc(100dvh-4rem)] border-0"
          title="Asisten Prompt AI"
          sandbox="allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          srcDoc={view.html.replace('/*ACTIVE_CATEGORY_IDS*/null', () => JSON.stringify(activeIds).replaceAll('<', '\\u003c'))}
        />
      </div>
    );
  }
  return (
    <section className="mx-auto mt-12 max-w-lg space-y-4 rounded-xl border border-paper-line bg-white p-6 text-ink" aria-live="polite">
      <h1 className="text-2xl font-bold">Asisten Prompt AI</h1>
      {view === 'loading' && <p>Memeriksa akses akun…</p>}
      {view === 'upgrade' && <>
        <p>Susun prompt untuk ChatGPT, Claude, atau Gemini. Pilih dari 10 ide di chat dan tentukan format hasil yang Anda perlukan.</p>
        <p>Selama paket Free aktif, gunakan tiga kategori pilihan selama 24 jam tanpa memakai kredit Fixprom. Setelah masa aktif berakhir, pilih paket untuk melanjutkan. Batas pemakaian aplikasi AI yang Anda gunakan tetap berlaku.</p>
        <Link className="inline-block rounded-lg bg-ink px-5 py-3 text-white" to="/pricing">Lihat paket</Link>
        <Link className="block underline" to="/developer-tools">Sudah punya akses MCP? Buka Developer Tools</Link>
      </>}
      {view === 'error' && <>
        <p>Asisten belum dapat dimuat. Periksa koneksi dan sesi login Anda.</p>
        <button className="underline" onClick={() => { setView('loading'); setAttempt(n => n + 1); }}>Coba lagi</button>
      </>}
    </section>
  );
}

export default function PromptAssistantPage() {
  const id = useAuthStore(state => state.user?.id);
  return id ? <Assistant key={id} /> : null;
}
