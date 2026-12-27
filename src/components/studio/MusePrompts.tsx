import { useState } from 'react';
import { useLanguageStore } from '@/stores/language-store';
import { refineAction, type LocalModel, type buildMusePrompts, type MuseMode } from '@/lib/muse-prompts';

const button = 'rounded-lg border border-paper-line bg-white px-3 py-2 text-xs font-semibold text-ink hover:bg-paper-subtle disabled:opacity-50 cursor-pointer';
const selected = 'rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-paper cursor-pointer';

export function MusePrompts({ pack, mode, onMode, copy, copied }: {
  pack: ReturnType<typeof buildMusePrompts>;
  mode: MuseMode;
  onMode: (mode: MuseMode) => void;
  copy: (key: string, value: string, label: string) => void;
  copied: string | null;
}) {
  const { t } = useLanguageStore();
  const [edits, setEdits] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState<{index: number; text: string} | null>(null);
  const full = pack.full(edits);
  const model = (globalThis as typeof globalThis & { LanguageModel?: LocalModel }).LanguageModel;

  async function refine(index: number) {
    setBusy(index);
    setMessage('');
    setPreview(null);
    try {
      const text = await refineAction(pack.clips[index].action, model);
      if (text) setPreview({ index, text });
      else setMessage(t('AI lokal belum tersedia di perangkat ini.', 'Local AI is unavailable on this device.'));
    } catch {
      setMessage(t('AI lokal gagal menyunting aksi. Teks asli tetap tersedia.', 'Local editing failed. Your original text is still available.'));
    } finally {
      setBusy(null);
    }
  }

  return <section className="space-y-3 text-sm text-ink">
    <div className="flex gap-2 flex-wrap items-center">
      {(['text', 'image'] as const).map(option =>
        <button type="button" key={option} aria-pressed={mode === option}
          className={mode === option ? selected : button} onClick={() => onMode(option)}>
          {option === 'text' ? 'Text-to-Video' : 'Image-to-Video'}
        </button>)}
      <button type="button" className={selected + ' sm:ml-auto'}
        onClick={() => copy('muse-all-' + mode, full, 'Muse.ai')}>
        {copied === 'muse-all-' + mode ? t('Tersalin', 'Copied') : t('Salin seluruh storyboard', 'Copy full storyboard')}
      </button>
    </div>
    {mode === 'image' && <p>{t('Gunakan potongan gambar yang sesuai untuk setiap adegan.', 'Use the matching cropped image for each scene.')}</p>}
    <details className="rounded-xl bg-paper p-3 border border-paper-line">
      <summary className="cursor-pointer font-semibold">{t('Lihat prompt lengkap', 'Preview full prompt')}</summary>
      <p className="whitespace-pre-wrap break-words leading-relaxed mt-3">{full}</p>
    </details>
    <p role="status" className="text-xs text-ink-secondary">{message || (model
      ? t('Penyempurnaan aksi memakai AI lokal di perangkat ini.', 'Action edits use on-device AI.')
      : t('Penyempurnaan aksi tersedia di browser dengan AI lokal aktif.', 'Action editing requires a browser with local AI enabled.'))}</p>
    {pack.clips.map((clip, i) => {
      const key = 'muse-' + mode + i;
      return <article key={i} className="rounded-xl bg-white border border-paper-line p-4 space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <h4 className="font-semibold mr-auto">{t('Adegan', 'Scene')} {i+1} · {clip.time}</h4>
          {edits[i] ? <button type="button" className={button}
            onClick={() => setEdits({ ...edits, [i]: '' })}>{t('Pulihkan aksi', 'Restore action')}</button>
            : model && clip.action && <button type="button" disabled={busy !== null} className={button}
              onClick={() => refine(i)}>{busy === i ? t('Menyunting…', 'Editing…') : t('Sempurnakan aksi dengan AI', 'Refine action with AI')}</button>}
          <button type="button" className={button} onClick={() => copy(key, clip.prompt(edits[i]), 'Muse.ai ' + (i+1))}>
            {copied === key ? t('Tersalin', 'Copied') : t('Salin untuk Muse.ai', 'Copy for Muse.ai')}
          </button>
        </div>
        <p className="break-words leading-relaxed">{clip.prompt(edits[i])}</p>
        {preview?.index === i && <div className="bg-paper rounded-lg p-3 space-y-2">
          <strong>{t('Usulan perubahan aksi', 'Suggested action')}</strong>
          <p>{preview.text}</p>
          <button type="button" className={selected} onClick={() => {
            setEdits({ ...edits, [i]: preview.text });
            setPreview(null);
          }}>{t('Gunakan', 'Apply')}</button>
          <button type="button" className={button} onClick={() => setPreview(null)}>{t('Batal', 'Cancel')}</button>
        </div>}
      </article>;
    })}
  </section>;
}
