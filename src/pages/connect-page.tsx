import { useState, useEffect } from 'react';
import { ShieldCheck, Monitor, ArrowUpRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth-store';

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
  if (!response.ok)
    throw Error(
      response.status === 403
        ? 'Akses terbatas untuk admin dan akun uji terdaftar.'
        : 'Verifikasi gagal. Periksa koneksi atau hubungi admin.',
    );
  return response.json();
}
export default function ConnectPage() {
  const uid = useAuthStore((s) => s.user?.id);
  return <ConnectPanel key={uid} />;
}
function ConnectPanel() {
  const [allowed, setAllowed] = useState(false);
  const [state, setState] = useState<Reply>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let disposed = false;
    const refresh = () =>
      message('status')
        .then((s) => {
          if (!disposed) setState(s);
        })
        .catch(() => {
          if (!disposed) setState(undefined);
        });
    check()
      .then(() => {
        if (!disposed) {
          setAllowed(true);
          void refresh();
        }
      })
      .catch((e) => {
        if (!disposed) setError(e.message);
      });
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
      {!allowed && !error && <p>Memeriksa akses…</p>}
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
                <li>Ekstrak ZIP Fixprom Connect dari admin.</li>
                <li>Buka chrome://extensions dan aktifkan Mode pengembang.</li>
                <li>Klik Muat yang belum dipaketkan dan pilih folder berisi manifest.json.</li>
              </ol>
            ) : (
              <p className="text-stone-300">
                Masukkan proxy pribadi di ekstensi. Buka Muse.ai dari sana untuk login dan mengunduh
                video langsung ke perangkat.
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
              memutuskan koneksi. Akses berlaku 8 jam atau sampai Chrome ditutup. Pilih Hapus data di
              ekstensi setelah memakai perangkat bersama.
            </p>
          </section>
        </>
      )}
    </main>
  );
}
