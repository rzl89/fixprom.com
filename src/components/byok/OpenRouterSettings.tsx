import { useState } from 'react';
import { useByokStore } from '@/stores/byok-store';
import { readOpenRouterSelection, saveOpenRouterSelection, type OpenRouterSelection } from '@/lib/openrouter-selection';

type Model = { id: string; name?: string };
const fields = [
  ['textModel', 'Model teks dan vision', 'text'],
  ['imageModel', 'Model gambar', 'image-to-image'],
] as const;

export function OpenRouterSettings({ uid, ready }: { uid: string; ready: boolean }) {
  const invoke = useByokStore(s => s.renderfulInvoke);
  const [saved, setSaved] = useState(() => readOpenRouterSelection(uid));
  const [draft, setDraft] = useState(saved);
  const [catalog, setCatalog] = useState<Record<'textModel' | 'imageModel', Model[]>>({ textModel: [], imageModel: [] });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const valid = ready && !loading && fields.every(([key]) => catalog[key].some(m => m.id === draft[key]));

  async function load() {
    setLoading(true);
    setMessage('');
    try {
      const [textModel, imageModel] = await Promise.all(fields.map(async ([,, service]) => {
        const result = await invoke({ byokAction: 'openrouter_catalog', service });
        const items = result.data?.models;
        if (!result.ok || !Array.isArray(items) || !items.length) throw new Error();
        return items as Model[];
      }));
      setCatalog({ textModel, imageModel });
      setDraft(prev => ({
        ...prev,
        textModel: textModel.some(m => m.id === prev.textModel) ? prev.textModel : '',
        imageModel: imageModel.some(m => m.id === prev.imageModel) ? prev.imageModel : '',
      }));
    } catch {
      setCatalog({ textModel: [], imageModel: [] });
      setMessage('Katalog belum tersedia. Periksa kunci OpenRouter dan coba lagi. Pengaturan aktif tetap sama.');
    } finally {
      setLoading(false);
    }
  }

  function save(enabled: boolean) {
    if (!uid || (enabled && !valid)) return;
    const next: OpenRouterSelection = { ...(enabled ? draft : saved), enabled };
    try {
      saveOpenRouterSelection(uid, next);
      setSaved(next);
      setMessage(enabled ? 'Pengaturan Web Studio disimpan untuk akun ini di browser ini.' : 'Web Studio kembali memakai kredit Fixprom sesuai fitur.');
    } catch {
      setMessage('Pengaturan belum berubah. Izinkan penyimpanan di browser lalu coba lagi.');
    }
  }

  if (!ready && !saved.enabled) return null;
  return (
    <div className="space-y-4 border-t border-paper-line pt-4 text-sm text-ink">
      <p className="break-words font-semibold">
        {saved.enabled ? `Web Studio memakai OpenRouter · ${saved.textModel} · ${saved.imageModel}` : 'Web Studio memakai kredit Fixprom'}
      </p>
      {ready ? <>
        <p className="text-ink-secondary">Pilih model teks dengan dukungan JSON dan vision untuk ide, naskah, serta prompt storyboard. Model gambar harus menerima gambar referensi.</p>
        <button type="button" className="min-h-11 rounded-xl border border-paper-line px-4 font-semibold disabled:opacity-50" disabled={loading} onClick={load}>
          {loading ? 'Memuat…' : 'Muat katalog resmi'}
        </button>
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map(([key, label]) => (
            <label key={key} className="min-w-0 text-xs font-semibold">{label}
              <select aria-label={label + ' OpenRouter'} className="mt-1 block min-h-11 w-full rounded-xl border border-paper-line bg-paper px-3 text-base font-normal sm:text-sm"
                value={draft[key]} disabled={loading || !catalog[key].length}
                onChange={e => { setDraft({ ...draft, [key]: e.target.value }); setMessage(''); }}>
                <option value="">Pilih model</option>
                {catalog[key].map(m => <option key={m.id} value={m.id}>{m.name || m.id}</option>)}
              </select>
            </label>
          ))}
        </div>
        <p className="text-xs text-ink-secondary">Panggilan BYOK melalui OpenRouter memakai saldo OpenRouter dan 0 kredit Fixprom. Akses dan tarif mengikuti akun OpenRouter Anda.</p>
      </> : <p role="alert">Kunci OpenRouter tidak aktif. Hubungkan ulang atau pilih Fixprom untuk melanjutkan.</p>}
      <div className="flex flex-wrap gap-2">
        {ready && <button type="button" className="min-h-11 rounded-xl bg-ink px-4 font-semibold text-paper disabled:opacity-50" disabled={!valid || (saved.enabled && draft.textModel === saved.textModel && draft.imageModel === saved.imageModel)} onClick={() => save(true)}>
          {saved.enabled ? 'Simpan pilihan model' : 'Aktifkan untuk Web Studio'}
        </button>}
        {saved.enabled && <button type="button" className="min-h-11 rounded-xl border border-paper-line px-4" onClick={() => save(false)}>Kembali ke AI Fixprom</button>}
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
