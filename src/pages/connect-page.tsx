import { useState, useEffect } from 'react';
import { ShieldCheck, Monitor, ArrowUpRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth-store';
import { useConnectAvailability } from '@/hooks/useConnectAvailability';

const extensionId = 'gbemmbcgokclkkhookacboepdopbhkkf';
type Reply = { linked: boolean; active: boolean; controlled: boolean; nonce?: string; error?: string };
async function message(action: string, grant?: string): Promise<Reply> {
  const runtime = (
    window as Window & {
      chrome?: { runtime?: { sendMessage: (id: string, m: unknown) => Promise<Reply> } };
    }
  ).chrome?.runtime;
  const result = await runtime?.sendMessage(extensionId, { action, grant });
  if (!result || result.error) throw Error(result?.error || 'Ekstensi belum terdeteksi.');
  return result;
}
class ConnectAccessError extends Error {
  constructor(public readonly reason: string, message: string) {
    super(message);
  }
}
async function check(nonce?: string) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Error('Silakan masuk lagi.');
  const response = await fetch('/api/connect', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ nonce }),
  });
  if (response.status === 403) {
    const body = await response.json().catch(() => ({}));
    if (body.error === 'CONNECT_PAID_REQUIRED')
      throw new ConnectAccessError(
        'paid',
        'Fixprom Connect tersedia untuk paket Creator Pro dan Studio Business yang aktif.',
      );
    throw new ConnectAccessError('internal', 'Fixprom Connect masih dalam tahap pengujian internal.');
  }
  if (!response.ok)
    throw Error('Verifikasi gagal. Periksa koneksi atau hubungi admin.');
  return response.json();
}
export default function ConnectPage() {
  const uid = useAuthStore((s) => s.user?.id);
  return <ConnectPanel key={uid} />;
}
function ConnectPanel() {
  const paidEnabled = useConnectAvailability();
  const [allowed, setAllowed] = useState(false);
  const [state, setState] = useState<Reply>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [upgradeRequired, setUpgradeRequired] = useState(false);
  useEffect(() => {
    let disposed = false;
    let sequence = 0;
    const refresh = async () => {
      const current = ++sequence;
      try {
        await check();
        if (disposed || current !== sequence) return;
        setAllowed(true);
        setUpgradeRequired(false);
        setError('');
        const next = await message('status').catch(() => undefined);
        if (!disposed && current === sequence) setState(next);
      } catch (e) {
        if (disposed || current !== sequence) return;
        setAllowed(false);
        setState(undefined);
        setError((e as Error).message);
        setUpgradeRequired(e instanceof ConnectAccessError && e.reason === 'paid');
        if (e instanceof ConnectAccessError) void message('logout').catch(() => {});
      }
    };
    void refresh();
    window.addEventListener('focus', refresh);
    return () => {
      disposed = true;
      window.removeEventListener('focus', refresh);
    };
  }, []);
  async function act(action: string) {
    setBusy(true);
    setError('');
    try {
      if (action === 'link') {
        const { nonce } = await message('challenge');
        if (!nonce) throw Error('Verifikasi gagal.');
        await message('link', (await check(nonce)).grant);
      } else await message(action);
      setState(await message('status'));
    } catch (e) {
      setError((e as Error).message);
      if (e instanceof ConnectAccessError) {
        setAllowed(false);
        setState(undefined);
        setUpgradeRequired(e.reason === 'paid');
        void message('logout').catch(() => {});
      }
    } finally {
      setBusy(false);
    }
  }
  const primary = 'rounded-xl bg-[#e59a23] text-[#141413] px-5 py-3 font-semibold disabled:opacity-60';
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div className="flex items-center gap-3">
        <img width="40" height="40" alt="" src="/favicon-2026.svg" />
        <h1 className="font-bold text-3xl tracking-tight">Fixprom Connect</h1>
      </div>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {upgradeRequired && (
        <a className={primary + ' inline-block'} href="/pricing">Lihat paket berlangganan</a>
      )}
      {!allowed && !error && <p>Memeriksa akses…</p>}
      {(paidEnabled || allowed) && (
        <section className="rounded-2xl border border-paper-line bg-white p-5 space-y-3">
          <h2 className="font-semibold">Unduh Fixprom Connect untuk Chrome</h2>
          <p className="text-sm text-stone-700">Instalasi manual melalui ZIP. {paidEnabled ? 'Pengguna paket Free dapat mengunduh, tetapi aktivasi memerlukan paket berbayar aktif.' : 'Aktivasi masih terbatas untuk pengujian internal.'}</p>
          <a className={primary + ' inline-block'} href="/downloads/fixprom-connect.zip" download>Unduh ZIP</a>
        </section>
      )}
      {allowed && (
        <>
          <section className="rounded-3xl bg-[#141413] text-white p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2 text-[#efaf46] text-sm">
              <Monitor size={18} />
              Chrome desktop
            </div>
            <h2 className="text-2xl font-semibold">
              {!state
                ? 'Pasang ekstensi'
                : state.active
                  ? 'Proxy Muse.ai aktif'
                  : state.controlled
                    ? 'Periksa koneksi'
                    : state.linked
                      ? 'Akun terhubung'
                      : 'Verifikasi akun ini'}
            </h2>
            {!state ? (
              <ol className="list-decimal pl-5 text-sm space-y-2">
                <li>Ekstrak ZIP Fixprom Connect yang sudah diunduh.</li>
                <li>Buka chrome://extensions dan aktifkan Mode pengembang.</li>
                <li>Klik Muat yang belum dipaketkan dan pilih folder berisi manifest.json.</li>
              </ol>
            ) : (
              <p className="text-stone-300">
                Masukkan proxy pribadi di ekstensi. Buka Muse.ai dari sana untuk login dan mengunduh
                video langsung ke perangkat. Proxy dan layanan pihak ketiga ditanggung pengguna;
                koneksi ini tidak memakai kredit AI Fixprom.
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              {!state ? (
                <button className={primary} onClick={() => location.reload()}>
                  Cek ekstensi
                </button>
              ) : (
                <button
                  disabled={busy}
                  className={primary}
                  onClick={() => act(state.linked ? 'manage' : 'link')}
                >
                  {state.linked ? 'Kelola proxy' : 'Hubungkan akun'}{' '}
                  <ArrowUpRight size={16} className="inline" />
                </button>
              )}
              {state?.controlled && (
                <button
                  disabled={busy}
                  className="px-4 py-2 border border-white/40 rounded-xl"
                  onClick={() => act('disconnect')}
                >
                  Putuskan proxy
                </button>
              )}
            </div>
          </section>
          <section className="rounded-2xl p-6 border border-paper-line bg-white text-[#141413] space-y-3">
            <h2 className="flex gap-2 font-semibold">
              <ShieldCheck size={20} />
              Privasi dan batas penggunaan
            </h2>
            <p>
              Aturan berlaku untuk muse.ai dan subdomainnya di seluruh tab profil Chrome biasa. Situs
              login dan penyimpanan eksternal dapat memakai koneksi biasa.
            </p>
            <p>
              Gunakan profil Chrome khusus tanpa VPN atau proxy lain. Tutup tab Muse.ai sebelum
              memutuskan koneksi. Akses berlaku maksimal 8 jam, hingga langganan berakhir, atau sampai Chrome ditutup. Pilih Hapus data di
              ekstensi setelah memakai perangkat bersama.
            </p>
          </section>
        </>
      )}
    </main>
  );
}
