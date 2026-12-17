import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Play, RefreshCw, Upload, Video } from 'lucide-react';
import { useByokStore } from '@/stores/byok-store';
import { useToast } from '@/components/ui/toast';

type StudioMode = 'image' | 'video';
type RemoteModel = { id: string; name?: string; provider?: string };
const IMAGE_FALLBACK: RemoteModel[] = [{ id: 'flux-schnell', name: 'Flux Schnell' }, { id: 'flux-dev', name: 'Flux Dev' }];
const EDIT_FALLBACK: RemoteModel[] = [{ id: 'flux-kontext-pro-i2i', name: 'Flux Kontext Pro (Edit)' }, { id: 'flux-2-pro-i2i', name: 'Flux 2 Pro (Edit)' }];
const VIDEO_FALLBACK: RemoteModel[] = [{ id: 'kling-v2-6-i2v', name: 'Kling v2.6 Image-to-Video' }, { id: 'wan-2.6-i2v', name: 'WAN 2.6 Image-to-Video' }];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Renderful BYOK studio: uses the user's own encrypted Renderful key for image generation
 * (text-to-image or image-to-image) and image-to-video. No Fixprom credits are deducted.
 */
export const RenderfulStudio: React.FC = () => {
  const { showToast } = useToast();
  const renderfulInvoke = useByokStore((s) => s.renderfulInvoke);
  const connected = useByokStore((s) => s.credentials.some((c) => c.providerId === 'renderful' && c.status === 'active'));
  const [mode, setMode] = useState<StudioMode>('image');
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState('flux-schnell');
  const [models, setModels] = useState<RemoteModel[]>(IMAGE_FALLBACK);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [imageOutputs, setImageOutputs] = useState<string[]>([]);
  const [videoOutput, setVideoOutput] = useState('');
  const [error, setError] = useState('');
  const cancelledRef = useRef(false);
  useEffect(() => () => { cancelledRef.current = true; }, []);

  const loadModels = useCallback(async () => {
    if (!connected) return;
    setModelsLoading(true);
    try {
      const types = mode === 'image' ? ['text-to-image', 'image-to-image'] : ['image-to-video'];
      const loaded: RemoteModel[] = [];
      for (const type of types) {
        const result = await renderfulInvoke({ byokAction: 'renderful_models', type });
        if (result.ok && Array.isArray(result.data?.models)) {
          for (const item of result.data.models as RemoteModel[]) if (item?.id && !loaded.some((existing) => existing.id === item.id)) loaded.push(item);
        }
      }
      const fallback = mode === 'image' ? [...IMAGE_FALLBACK, ...EDIT_FALLBACK] : VIDEO_FALLBACK;
      const merged = loaded.length ? loaded : fallback;
      setModels(merged);
      setModel((current) => merged.some((item) => item.id === current) ? current : mode === 'image' ? (referenceFile ? 'flux-kontext-pro-i2i' : 'flux-schnell') : 'kling-v2-6-i2v');
    } finally { setModelsLoading(false); }
  }, [connected, mode, referenceFile, renderfulInvoke]);

  useEffect(() => {
    queueMicrotask(() => { void loadModels(); });
  }, [loadModels]);

  const selectMode = (next: StudioMode) => {
    setMode(next); setError(''); setStatusText(''); setPrompt('');
    setModel(next === 'video' ? 'kling-v2-6-i2v' : 'flux-schnell');
  };

  const waitForTask = async (taskId: string): Promise<{ status: string; outputs: string[]; error?: string }> => {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      if (cancelledRef.current) throw new Error('Proses dibatalkan.');
      await sleep(attempt === 0 ? 1500 : 2500);
      const polled = await renderfulInvoke({ byokAction: 'renderful_task', taskId });
      if (!polled.ok) throw new Error(polled.message || 'Gagal memeriksa status Renderful.');
      const task = polled.data?.task;
      if (task?.status === 'completed') return { status: 'completed', outputs: Array.isArray(task.outputs) ? task.outputs : [] };
      if (task?.status === 'failed') throw new Error(task.error || 'Renderful gagal memproses tugas.');
      setStatusText(task?.status === 'processing' ? 'Renderful sedang memproses...' : 'Menunggu antrean Renderful...');
    }
    throw new Error('Tugas Renderful melewati batas waktu. Periksa dashboard Renderful untuk hasilnya.');
  };

  const uploadReference = async (file: File): Promise<string> => {
    const dataUrl = await readFileAsDataUrl(file);
    const uploaded = await renderfulInvoke({ byokAction: 'renderful_upload_input', dataUrl });
    const url = String(uploaded.data?.url || '');
    if (!uploaded.ok || !/^https:\/\//i.test(url)) throw new Error(uploaded.message || 'Gagal menyiapkan URL publik gambar referensi.');
    return url;
  };

  const run = async () => {
    if (!connected || busy) return;
    if (!prompt.trim()) { showToast({ type: 'warning', title: 'Prompt Kosong', message: 'Tulis prompt terlebih dahulu.' }); return; }
    if (mode === 'video' && !referenceFile) { showToast({ type: 'warning', title: 'Foto Sumber Wajib', message: 'Pilih gambar sumber untuk diubah menjadi video.' }); return; }
    setBusy(true); setError(''); setStatusText('Menyiapkan tugas Renderful...'); setImageOutputs([]); setVideoOutput('');
    try {
      const imageUrl = referenceFile ? await uploadReference(referenceFile) : '';
      const submitted = await renderfulInvoke(mode === 'image'
        ? { byokAction: 'renderful_generate_image', model, prompt: prompt.trim(), ...(imageUrl ? { imageUrl } : {}) }
        : { byokAction: 'submit_job', providerId: 'renderful', modelId: model, projectId: '', prompt: prompt.trim(), imageUrl, aspectRatio: '16:9', durationSec: 5 });
      if (!submitted.ok) throw new Error(submitted.message || 'Renderful menolak permintaan.');
      const taskId = mode === 'image' ? submitted.data?.task?.id : submitted.data?.job?.providerJobId;
      if (!taskId) throw new Error('ID tugas Renderful tidak ditemukan.');
      setStatusText('Tugas dikirim. Menunggu Renderful...');
      const result = await waitForTask(String(taskId));
      if (!result.outputs.length) throw new Error('Renderful selesai tetapi tidak mengembalikan URL hasil.');
      if (mode === 'image') setImageOutputs(result.outputs);
      else setVideoOutput(result.outputs.find((url) => /\.(mp4|webm|mov)(\?|$)/i.test(url)) || result.outputs[0]);
      setStatusText('Selesai.');
      showToast({ type: 'success', title: 'Renderful Selesai', message: 'Hasil dibuat memakai kuota API key Renderful Anda.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Permintaan Renderful gagal.';
      setError(message); setStatusText('');
      showToast({ type: 'error', title: 'Renderful Gagal', message });
    } finally { setBusy(false); }
  };

  const showEditModels = Boolean(referenceFile);
  const visibleModels = mode === 'image' ? models.filter((item) => {
    const isEdit = /i2i|kontext|edit/i.test(item.id);
    return showEditModels ? isEdit : !isEdit;
  }) : models;

  return (
    <section className="rounded-2xl border border-paper-line bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-cinema-accent">Renderful BYOK Studio</div>
          <h2 className="mt-1 font-display text-xl font-bold text-ink">Generate Gambar &amp; Image-to-Video dengan API Key Anda</h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-secondary">Permintaan dikirim langsung ke Renderful memakai key terenkripsi Anda. Tidak ada potongan kredit Fixprom dan tidak ada fallback diam-diam ke key platform.</p>
        </div>
        <span className={'inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ' + (connected ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-amber-300 bg-amber-50 text-amber-800')}>
          <span className={'h-1.5 w-1.5 rounded-full ' + (connected ? 'bg-emerald-600' : 'bg-amber-600')} />{connected ? 'Renderful terhubung' : 'Renderful belum terhubung'}
        </span>
      </div>

      {!connected ? (
        <p className="rounded-xl border border-dashed border-paper-line bg-paper p-4 text-xs leading-relaxed text-ink-secondary">Hubungkan API key Renderful terlebih dahulu melalui kartu <strong className="text-ink">Renderful — Gambar &amp; Video Multi-Model (BYOK)</strong> di daftar konektor di atas. Key tidak pernah dikirim balik ke browser.</p>
      ) : (
        <>
          <div className="flex gap-2 rounded-xl border border-paper-line bg-paper p-1">
            <button type="button" onClick={() => selectMode('image')} className={'inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ' + (mode === 'image' ? 'bg-white text-ink shadow-xs border border-paper-line' : 'text-ink-secondary hover:text-ink')}><ImageIcon className="h-3.5 w-3.5" />Gambar</button>
            <button type="button" onClick={() => selectMode('video')} className={'inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ' + (mode === 'video' ? 'bg-white text-ink shadow-xs border border-paper-line' : 'text-ink-secondary hover:text-ink')}><Video className="h-3.5 w-3.5" />Image-to-Video</button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-ink">{mode === 'video' ? 'Foto sumber (wajib)' : 'Foto referensi (opsional untuk edit gambar)'}</span>
                <span className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-paper-line bg-paper px-3 py-2 text-xs text-ink-secondary hover:border-cinema-accent">
                  <Upload className="h-3.5 w-3.5 shrink-0 text-cinema-accent" /><span className="truncate">{referenceFile ? referenceFile.name : 'Pilih PNG, JPG, atau WEBP (maks. 8 MB)'}</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={(event) => { const file = event.target.files?.[0] || null; setReferenceFile(file); setModel(mode === 'image' ? (file ? 'flux-kontext-pro-i2i' : 'flux-schnell') : model); }} />
                </span>
              </label>
              {mode === 'image' && referenceFile && (
                <p className="text-[11px] text-ink-muted">Gambar referensi membutuhkan model image-to-image. Foto diunggah ke URL sementara lalu dikirim ke Renderful.</p>
              )}
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-ink">Model Renderful</span>
                <div className="flex gap-2">
                  <select value={model} onChange={(event) => setModel(event.target.value)} disabled={busy || modelsLoading} className="min-h-11 w-full cursor-pointer rounded-xl border border-paper-line bg-paper px-3 py-2 text-base text-ink outline-none focus:border-cinema-accent sm:text-sm">{(visibleModels.length ? visibleModels : models).map((item) => <option key={item.id} value={item.id}>{item.name || item.id} ({item.id})</option>)}</select>
                  <button type="button" onClick={() => void loadModels()} disabled={busy || modelsLoading} aria-label="Muat ulang katalog model Renderful" className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-paper-line bg-paper text-ink-secondary hover:text-ink disabled:opacity-50"><RefreshCw className={'h-3.5 w-3.5 ' + (modelsLoading ? 'animate-spin' : '')} /></button>
                </div>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-ink">Prompt {mode === 'video' ? 'gerakan video' : 'gambar'}</span>
                <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={4} maxLength={mode === 'video' ? 2000 : 8000} disabled={busy} placeholder={mode === 'video' ? 'Contoh: Kamera perlahan mendekat, rambut tertiup angin, sinematik hangat...' : 'Contoh: Foto produk skincare di atas batu basah, cahaya pagi lembut, sinematik...'} className="w-full resize-y rounded-xl border border-paper-line bg-paper px-3 py-2.5 text-base text-ink outline-none placeholder:text-ink-muted focus:border-cinema-accent sm:text-sm" />
              </label>
              <button type="button" onClick={() => void run()} disabled={busy || !prompt.trim() || modelsLoading} className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-xs font-semibold text-paper transition-colors hover:bg-[#292826] disabled:cursor-not-allowed disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}{busy ? (statusText || 'Memproses...') : mode === 'image' ? 'Generate Gambar dengan Key Renderful' : 'Ubah Foto Menjadi Video'}</button>
            </div>

            <div className="rounded-xl border border-paper-line bg-paper p-4 min-h-52 flex flex-col items-center justify-center gap-3">
              {busy && <><Loader2 className="h-6 w-6 animate-spin text-cinema-accent" /><p className="text-center text-xs text-ink-secondary">{statusText || 'Renderful sedang memproses...'}</p></>}
              {!busy && error && <div className="text-center space-y-2"><p className="text-sm font-semibold text-red-700">Permintaan gagal tanpa fallback ke key admin</p><p className="text-xs leading-relaxed text-ink-secondary break-words max-w-md">{error}</p></div>}
              {!busy && !error && imageOutputs.length === 0 && !videoOutput && <><ImageIcon className="h-7 w-7 text-ink-muted" /><p className="max-w-xs text-center text-xs leading-relaxed text-ink-secondary">Hasil gambar atau video akan tampil di sini. Biaya pemakaian ditagihkan langsung oleh Renderful ke akun API key Anda.</p></>}
              {!busy && imageOutputs.map((url) => <div key={url} className="w-full space-y-2"><img src={url} alt="Hasil generate Renderful" className="max-h-96 w-full rounded-lg border border-paper-line object-contain bg-white" /><a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center rounded-lg border border-paper-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-cinema-accent">Buka / unduh hasil</a></div>)}
              {!busy && videoOutput && <div className="w-full space-y-2"><video src={videoOutput} controls playsInline className="w-full rounded-lg border border-paper-line bg-black max-h-96" /><a href={videoOutput} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center rounded-lg border border-paper-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-cinema-accent">Buka / unduh video</a></div>}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
