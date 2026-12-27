import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useOpenRouterEnabled } from '@/lib/openrouter-selection';

export function RenderfulSettings({ ready }: { ready: boolean }) {
  const routerActive = useOpenRouterEnabled();
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem('fixprom_image_engine_global_v1') === 'renderful'; }
    catch { return false; }
  });
  const [error, setError] = useState(false);
  if (!ready && !enabled) return null;

  function toggle() {
    try {
      localStorage.setItem('fixprom_image_engine_global_v1', enabled ? 'platform' : 'renderful');
      setEnabled(!enabled);
      setError(false);
    } catch { setError(true); }
  }

  const standard = routerActive ? 'OpenRouter' : 'Fixprom';
  return (
    <div className="space-y-3 border-t border-paper-line pt-4 text-sm text-ink">
      <p role="status" className="font-semibold">Mesin utama AI Image Tools · {enabled ? 'Renderful' : standard}</p>
      {!ready && <p role="alert">Kunci Renderful tidak aktif. Hubungkan ulang atau ganti mesin gambar.</p>}
      <p className="text-ink-secondary">Renderful memakai saldo API Anda dan 0 kredit Fixprom. Pengaturan ini berlaku di browser ini. Pilihan khusus tiap alat tetap berlaku. Pilih model saat membuka alat gambar.</p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="min-h-11 rounded-xl bg-ink px-4 font-semibold text-paper" onClick={toggle}>
          {enabled ? `Kembali ke ${standard}` : 'Aktifkan untuk AI Image Tools'}
        </button>
        <Link className="py-3 underline" to="/tools?allCategories=1">Buka AI Image Tools</Link>
      </div>
      {error && <p role="alert">Browser tidak dapat menyimpan perubahan.</p>}
    </div>
  );
}
