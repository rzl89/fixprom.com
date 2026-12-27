import { useAuthStore } from '@/stores/auth-store';
import { OpenRouterSettings } from './OpenRouterSettings';
import { RenderfulSettings } from './RenderfulSettings';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Image as ImageIcon, Loader2, Play, RefreshCw, Upload } from 'lucide-react';
import { useByokStore } from '@/stores/byok-store';
import { useToast } from '@/components/ui/toast';
import { BYOK_DYNAMIC_CAPABILITIES, BYOK_SERVICE_LABELS } from '@/lib/byok-providers.mjs';

type RemoteModel = { id: string; name?: string; provider?: string; type?: string; durations?: number[] | null; ratios?: string[] | null; resolutions?: string[] | null };
const MEDIA_SERVICES = new Set(['image-to-image', 'image-to-video', 'upscale']);
const PROMPT_REQUIRED_SERVICES = new Set(['text-to-image', 'text-to-video', 'image-to-video']);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_PIXVERSE_IMAGE_BYTES = 3 * 1024 * 1024;
const TARGET_SAFE_UPLOAD_BYTES = 2 * 1024 * 1024;

async function compressImageIfNeeded(file: File, maxBytes = TARGET_SAFE_UPLOAD_BYTES): Promise<string> {
  const originalDataUrl = await readFileAsDataUrl(file);
  if (!/^image\/(png|jpeg|webp)$/i.test(file.type) || file.size <= maxBytes) {
    return originalDataUrl;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1600;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round((img.width || 1) * scale));
        const height = Math.max(1, Math.round((img.height || 1) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(originalDataUrl);
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        resolve(compressed.length < originalDataUrl.length ? compressed : originalDataUrl);
      } catch {
        resolve(originalDataUrl);
      }
    };
    img.onerror = () => resolve(originalDataUrl);
    img.src = originalDataUrl;
  });
}
const MAX_VIDEO_BYTES = 40 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file sumber.'));
    reader.readAsDataURL(file);
  });
}
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Unified BYOK studio. Stored provider credentials are shown with their verification status;
 * only verified credentials can be selected. Services are filtered by provider capability and
 * models come from the provider API or a provider-specific compatibility catalog.
 */
export const UnifiedByokStudio: React.FC = () => {
  const uid = useAuthStore(s => s.user?.id);
  return <StudioControls key={uid} uid={uid || ''} />;
};

function StudioControls({ uid }: { uid: string }) {
  const [mode, setMode] = useState<'web' | 'manual'>('manual');
  const { showToast } = useToast();
  const credentials = useByokStore((s) => s.credentials);
  const renderfulInvoke = useByokStore((s) => s.renderfulInvoke);
  const availableProviders = useMemo(
    () => credentials.filter((credential) => {
      const providerId = String(credential.providerId || '');
      return credential.status !== 'unconfigured' && (BYOK_DYNAMIC_CAPABILITIES[providerId]?.length || 0) > 0;
    }),
    [credentials]
  );
  const readyProviders = useMemo(
    () => availableProviders.filter((credential) => credential.status === 'active'),
    [availableProviders]
  );
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [models, setModels] = useState<RemoteModel[]>([]);
  const [duration,setDuration]=useState('');
  const [ratio,setRatio]=useState('');
  const [resolution,setResolution]=useState('');
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState('');
  const [prompt, setPrompt] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [outputs, setOutputs] = useState<string[]>([]);
  const [error, setError] = useState('');
  const cancelledRef = useRef(false);
  const catalogRequest = useRef(0);
  useEffect(() => {
    cancelledRef.current = false;
    return () => { cancelledRef.current = true; };
  }, []);

  const effectiveProviderId = readyProviders.some((item) => item.providerId === selectedProviderId)
    ? selectedProviderId
    : '';
  const providerName = readyProviders.find(c => c.providerId === effectiveProviderId)?.provider.split(' — ')[0];
  const canIntegrate = effectiveProviderId === 'openrouter' || effectiveProviderId === 'renderful';
  const webMode = canIntegrate && mode === 'web';
  const routerReady = readyProviders.some(c => c.providerId === 'openrouter');
  const renderfulReady = readyProviders.some(c => c.providerId === 'renderful');
  const capabilities = useMemo(() => [...(BYOK_DYNAMIC_CAPABILITIES[effectiveProviderId] || [])], [effectiveProviderId]);
  const effectiveService = capabilities.includes(selectedService) ? selectedService : '';
  const effectiveModel = models.some((item) => item.id === selectedModel) ? selectedModel : '';
  const needsMedia = MEDIA_SERVICES.has(effectiveService);
  const needsPrompt = PROMPT_REQUIRED_SERVICES.has(effectiveService) || (effectiveProviderId==='openrouter'&&effectiveService==='image-to-image');
  const routerVideo=effectiveProviderId==='openrouter'&&effectiveService.endsWith('-video');
  const currentModel=models.find(m=>m.id===effectiveModel);
  const validVideo=!routerVideo||Boolean(currentModel?.durations?.includes(Number(duration))&&currentModel?.ratios?.includes(ratio)&&currentModel?.resolutions?.includes(resolution));
  const acceptsVideo = effectiveService === 'upscale';
  const maxImageBytes = effectiveProviderId === 'pixverse' ? MAX_PIXVERSE_IMAGE_BYTES : MAX_IMAGE_BYTES;

  const loadModels = useCallback(async () => {
    const request = ++catalogRequest.current;
    if (!effectiveProviderId || !effectiveService) { setModelsLoading(false); setModels([]); setModelsError(''); return; }
    setModelsLoading(true); setModelsError(''); setSelectedModel('');
    try {
      const result = await renderfulInvoke({ byokAction: 'dynamic_models', providerId: effectiveProviderId, service: effectiveService });
      if (cancelledRef.current || request !== catalogRequest.current) return;
      if (!result.ok) { setModels([]); setModelsError(result.message || 'Katalog model provider gagal dimuat.'); return; }
      const loaded = Array.isArray(result.data?.models) ? result.data.models as RemoteModel[] : [];
      setModels(loaded);
      if (loaded.length === 0) setModelsError('Provider tidak mengembalikan model yang tersedia untuk layanan ini.');
    } catch (err) {
      if (cancelledRef.current || request !== catalogRequest.current) return;
      setModels([]); setModelsError(err instanceof Error ? err.message : 'Katalog model provider gagal dimuat.');
    } finally { if (!cancelledRef.current && request === catalogRequest.current) setModelsLoading(false); }
  }, [effectiveProviderId, effectiveService, renderfulInvoke]);

  useEffect(() => {
    queueMicrotask(() => { void loadModels(); });
  }, [loadModels]);

  const changeProvider = (providerId: string) => {
    setMode(providerId === 'openrouter' ? 'web' : 'manual');
    setMediaFile(null); setPrompt(''); setDuration(''); setRatio(''); setResolution('');
    setSelectedProviderId(providerId); setSelectedService(''); setSelectedModel(''); setModels([]); setModelsError(''); setOutputs([]); setError('');
  };
  const changeService = (service: string) => {
    setDuration(''); setRatio(''); setResolution('');
    setSelectedService(service); setSelectedModel(''); setModels([]); setModelsError(''); setMediaFile(null); setOutputs([]); setError('');
  };

  const waitForTask = async (taskId: string, providerId: string): Promise<{ status: string; outputs: string[] }> => {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      if (cancelledRef.current) throw new Error('Proses dibatalkan.');
      await sleep(providerId==='openrouter'?10000:attempt === 0 ? 1500 : 2500);
      const polled = await renderfulInvoke({ byokAction: 'dynamic_task', providerId, taskId });
      if (!polled.ok) throw new Error(polled.message || 'Gagal memeriksa status tugas provider.');
      const task = polled.data?.task;
      if (task?.status === 'completed') return { status: 'completed', outputs: Array.isArray(task.outputs) ? task.outputs : [] };
      if (task?.status === 'failed') throw new Error(task.error || 'Provider gagal memproses tugas.');
      setStatusText(task?.status === 'processing' ? 'Provider sedang memproses...' : 'Menunggu antrean provider...');
    }
    throw new Error('Tugas melewati batas waktu. Periksa dashboard provider untuk hasilnya.');
  };

  const run = async () => {
    if (webMode || busy || !effectiveProviderId || !effectiveService || !effectiveModel || !validVideo) {
      if (!busy) showToast({ type: 'warning', title: 'Pilihan Belum Lengkap', message: 'Pilih penyedia, layanan, dan model yang tersedia.' });
      return;
    }
    if (needsPrompt && !prompt.trim()) { showToast({ type: 'warning', title: 'Prompt Kosong', message: 'Tulis prompt terlebih dahulu.' }); return; }
    if (needsMedia && !mediaFile) { showToast({ type: 'warning', title: 'Media Sumber Wajib', message: 'Pilih gambar atau video sumber terlebih dahulu.' }); return; }
    setBusy(true); setError(''); setOutputs([]); setStatusText('Menyiapkan tugas...');
    try {
      let mediaUrl = ''; let mediaId = ''; let mediaKind = '';
      if (mediaFile) {
        const dataUrl = /^image\//i.test(mediaFile.type)
          ? await compressImageIfNeeded(mediaFile, TARGET_SAFE_UPLOAD_BYTES)
          : await readFileAsDataUrl(mediaFile);
        setStatusText('Mengunggah media sumber ke provider...');
        const uploaded = await renderfulInvoke({ byokAction: 'dynamic_upload_input', providerId: effectiveProviderId, dataUrl });
        mediaUrl = String(uploaded.data?.url || '');
        mediaId = String(uploaded.data?.imgId || '');
        mediaKind = String(uploaded.data?.mediaKind || '');
        if (!uploaded.ok || (!/^https:\/\//i.test(mediaUrl) && !mediaId)) {
          throw new Error(`[Upload media] ${uploaded.message || 'Gagal mengunggah media sumber ke provider.'}`);
        }
      }
      const submitted = await renderfulInvoke({
        byokAction: 'dynamic_submit',
        providerId: effectiveProviderId,
        service: effectiveService,
        model: effectiveModel,
        prompt: prompt.trim(),
        ...(routerVideo?{durationSec:Number(duration),aspectRatio:ratio,resolution}:{}),
        ...(mediaUrl ? { mediaUrl, mediaKind } : {}),
        ...(mediaId ? { mediaId, mediaKind } : {}),
      });
      if (!submitted.ok) throw new Error(`[Submit] ${submitted.message || 'Provider menolak permintaan.'}`);
      const taskId = String(submitted.data?.task?.id || '');
      if (!taskId) throw new Error('ID tugas provider tidak ditemukan.');
      setStatusText('Tugas dikirim. Menunggu provider...');
      const result = submitted.data?.task?.status==='completed'?{status:'completed',outputs:submitted.data.task.outputs||[]}:await waitForTask(taskId, effectiveProviderId);
      if (!result.outputs.length) throw new Error('Provider selesai tetapi tidak mengembalikan URL hasil.');
      setOutputs(result.outputs); setStatusText('Selesai.');
      showToast({ type: 'success', title: 'Proses Selesai', message: 'Hasil dibuat memakai kuota API key provider pilihan Anda.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Permintaan provider gagal.';
      setError(message); setStatusText('');
      showToast({ type: 'error', title: 'Proses Gagal', message });
    } finally { setBusy(false); }
  };

  const canRun = Boolean(validVideo && effectiveProviderId && effectiveService && effectiveModel && !modelsLoading && !modelsError && (!needsPrompt || prompt.trim()) && (!needsMedia || mediaFile));

  return (
    <section className="rounded-2xl border border-paper-line bg-white p-5 sm:p-6 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">BYOK Studio Dinamis</h2>
          <p className="mt-1 text-sm text-ink-secondary">Atur integrasi Web Studio atau buat gambar dan video langsung dengan kunci Anda.</p>
        </div>
        <span className={'inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ' + (readyProviders.length ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-amber-300 bg-amber-50 text-amber-800')}>
          <span className={'h-1.5 w-1.5 rounded-full ' + (readyProviders.length ? 'bg-emerald-600' : 'bg-amber-600')} />{readyProviders.length ? `${readyProviders.length} provider siap` : availableProviders.length ? 'Provider perlu verifikasi' : 'Belum ada provider dinamis'}
        </span>
      </div>

      {!routerReady && uid && <OpenRouterSettings uid={uid} ready={false} />}
      {!renderfulReady && <RenderfulSettings ready={false} />}
      {!availableProviders.length ? (
        <a className="inline-block rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-paper" href="#byok-connectors">Hubungkan penyedia</a>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block min-w-0">
              <span className="mb-1 block text-xs font-semibold text-ink">Penyedia AI</span>
              <select value={effectiveProviderId} onChange={(event) => changeProvider(event.target.value)} disabled={busy} aria-label="Pilih penyedia BYOK" className="min-h-11 min-w-0 w-full cursor-pointer rounded-xl border border-paper-line bg-paper px-3 py-2 text-base text-ink outline-none focus:border-cinema-accent sm:text-sm">
                <option value="">Pilih penyedia...</option>
                {availableProviders.map((credential) => (
                  <option key={credential.providerId} value={credential.providerId} disabled={credential.status !== 'active'}>
                    {credential.provider.split(' — ')[0]} · {credential.status === 'active' ? 'Siap' : credential.status === 'failed' ? 'Verifikasi gagal' : 'Belum terverifikasi'}
                  </option>
                ))}
              </select>
            </label>
            {canIntegrate && (
              <div>
                <span className="mb-1 block text-xs font-semibold text-ink">Mode penggunaan</span>
                <div role="group" aria-label="Mode penggunaan" className="grid grid-cols-2 gap-1 rounded-xl border border-paper-line bg-paper p-1">
                  {(['web', 'manual'] as const).map(value => (
                    <button key={value} type="button" disabled={busy} aria-pressed={mode === value}
                      className="min-h-11 rounded-lg px-2 text-xs font-semibold text-ink-secondary aria-pressed:bg-ink aria-pressed:text-paper disabled:opacity-60 sm:text-sm"
                      onClick={() => setMode(value)}>
                      {value === 'web' ? 'Integrasi Web Studio' : 'Generate Mandiri'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {effectiveProviderId === 'openrouter' && uid && (
            <div hidden={!webMode}><OpenRouterSettings uid={uid} ready /></div>
          )}
          {effectiveProviderId === 'renderful' && (
            <div hidden={!webMode}><RenderfulSettings ready /></div>
          )}
          {effectiveProviderId && !webMode && (
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-ink-secondary">Generate Mandiri memakai saldo {providerName}. Pilihan ini tidak mengubah Web Studio. Model berasal dari API atau katalog kompatibilitas khusus provider.</p>
              <div className="grid gap-3 md:grid-cols-2">
                <label className="block min-w-0">
                  <span className="mb-1 block text-xs font-semibold text-ink">Layanan</span>
                  <select value={effectiveService} onChange={(event) => changeService(event.target.value)} disabled={busy || !effectiveProviderId} aria-label="Pilih layanan BYOK" className="min-h-11 min-w-0 w-full cursor-pointer rounded-xl border border-paper-line bg-paper px-3 py-2 text-base text-ink outline-none focus:border-cinema-accent disabled:opacity-50 sm:text-sm">
                    <option value="">Pilih layanan...</option>
                    {capabilities.map((service) => <option key={service} value={service}>{BYOK_SERVICE_LABELS[service] || service}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-ink">Model</span>
                  <div className="flex gap-2">
                    <select value={effectiveModel} onChange={(event) => {setSelectedModel(event.target.value);setDuration('');setRatio('');setResolution('');}} disabled={busy || modelsLoading || !models.length} aria-label="Pilih model BYOK" className="min-h-11 min-w-0 w-full cursor-pointer rounded-xl border border-paper-line bg-paper px-3 py-2 text-base text-ink outline-none focus:border-cinema-accent disabled:opacity-50 sm:text-sm">
                      <option value="">{modelsLoading ? 'Memuat katalog...' : models.length ? 'Pilih model...' : 'Katalog belum tersedia'}</option>
                      {models.map((item) => <option key={item.id} value={item.id}>{item.name || item.id}{item.provider ? ` · ${item.provider}` : ''}</option>)}
                    </select>
                    <button type="button" onClick={() => void loadModels()} disabled={busy || modelsLoading || !effectiveService} aria-label="Muat ulang katalog model" className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-paper-line bg-paper text-ink-secondary hover:text-ink disabled:opacity-50"><RefreshCw className={'h-3.5 w-3.5 ' + (modelsLoading ? 'animate-spin' : '')} /></button>
                  </div>
                </label>
              </div>

              {routerVideo && effectiveModel && <div className="space-y-2">
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-sm">Durasi<select aria-label="Durasi video" className="block w-full border rounded-md p-2" value={duration} onChange={e=>setDuration(e.target.value)} disabled={busy}><option value="">Pilih</option>{(currentModel?.durations||[]).map(v=><option key={v} value={v}>{v} detik</option>)}</select></label>
                  <label className="text-sm">Rasio<select aria-label="Rasio video" className="block w-full border rounded-md p-2" value={ratio} onChange={e=>setRatio(e.target.value)} disabled={busy}><option value="">Pilih</option>{(currentModel?.ratios||[]).map(v=><option key={v} value={v}>{v}</option>)}</select></label>
                  <label className="text-sm">Resolusi<select aria-label="Resolusi video" className="block w-full border rounded-md p-2" value={resolution} onChange={e=>setResolution(e.target.value)} disabled={busy}><option value="">Pilih</option>{(currentModel?.resolutions||[]).map(v=><option key={v} value={v}>{v}</option>)}</select></label>
                </div>
                <p className="text-xs text-ink-secondary">Render memakai saldo OpenRouter. Periksa tarif model sebelum mengirim pekerjaan. Tidak ada render otomatis ulang.</p>
              </div>}
              {modelsError && (
                <div role="alert" className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 sm:flex-row sm:items-center sm:justify-between">
                  <span className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{modelsError} Tidak ada model cadangan yang dipakai.</span>
                  <button type="button" onClick={() => void loadModels()} disabled={modelsLoading} className="shrink-0 cursor-pointer rounded-lg border border-red-300 bg-white px-3 py-1.5 font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50">Coba Lagi</button>
                </div>
              )}

              {effectiveService && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="space-y-3">
                    {needsMedia && (
                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-ink">{acceptsVideo ? 'Gambar atau video sumber (wajib)' : 'Gambar sumber (wajib)'}</span>
                        <span className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-paper-line bg-paper px-3 py-2 text-xs text-ink-secondary hover:border-cinema-accent">
                          <Upload className="h-3.5 w-3.5 shrink-0 text-cinema-accent" /><span className="truncate">{mediaFile ? mediaFile.name : acceptsVideo ? 'Pilih PNG, JPG, WEBP, MP4, WEBM, atau MOV' : effectiveProviderId === 'pixverse' ? 'Pilih PNG, JPG, atau WEBP (maks. 3 MB)' : 'Pilih PNG, JPG, atau WEBP (maks. 8 MB)'}</span>
                          <input type="file" accept={acceptsVideo ? 'image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime' : 'image/png,image/jpeg,image/webp'} className="sr-only" disabled={busy} onChange={(event) => {
                            const file = event.target.files?.[0] || null;
                            if (file && file.size > (/^video\//.test(file.type) ? MAX_VIDEO_BYTES : maxImageBytes)) {
                              setMediaFile(null);
                              const imageLimitMessage = effectiveProviderId === 'pixverse'
                                ? 'Ukuran gambar PixVerse maksimal 3 MB pada preview ini agar request tetap di bawah batas payload Vercel.'
                                : 'Ukuran gambar maksimal 8 MB.';
                              showToast({ type: 'warning', title: 'File Terlalu Besar', message: /^video\//.test(file.type) ? 'Ukuran video maksimal 40 MB.' : imageLimitMessage });
                              return;
                            }
                            setMediaFile(file);
                          }} />
                        </span>
                        <span className="mt-1 block text-[11px] text-ink-muted">{effectiveProviderId === 'pixverse' ? 'Gambar diunggah ke endpoint privat PixVerse. Batas preview 3 MB menjaga request tetap di bawah batas payload standar Vercel.' : 'Media diunggah ke penyimpanan sementara privat sebelum diteruskan ke provider yang dipilih. Data URI/base64 tidak dikirim langsung ke API provider.'}</span>
                      </label>
                    )}
                    {(needsPrompt || effectiveService === 'image-to-image') && (
                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-ink">Prompt {needsPrompt ? '(wajib)' : '(opsional untuk edit)'}</span>
                        <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={4} maxLength={8000} disabled={busy} placeholder="Tuliskan instruksi sesuai layanan yang dipilih..." className="w-full resize-y rounded-xl border border-paper-line bg-paper px-3 py-2.5 text-base text-ink outline-none placeholder:text-ink-muted focus:border-cinema-accent sm:text-sm" />
                      </label>
                    )}
                    <button type="button" onClick={() => void run()} disabled={busy || !canRun} className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-xs font-semibold text-paper transition-colors hover:bg-[#292826] disabled:cursor-not-allowed disabled:opacity-50">
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                      {busy ? (statusText || 'Memproses...') : `Jalankan ${BYOK_SERVICE_LABELS[effectiveService] || effectiveService}`}
                    </button>
                    <p className="text-[11px] leading-relaxed text-ink-secondary">Jika provider gagal, proses berhenti tanpa fallback ke key admin dan tanpa potongan kredit Fixprom.</p>
                  </div>

                  <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border border-paper-line bg-paper p-4">
                    {busy && <><Loader2 className="h-6 w-6 animate-spin text-cinema-accent" /><p className="text-center text-xs text-ink-secondary">{statusText || 'Sedang memproses...'}</p></>}
                    {!busy && error && <div className="space-y-2 text-center"><p className="text-sm font-semibold text-red-700">Permintaan gagal tanpa fallback ke key admin</p><p className="max-w-md break-words text-xs leading-relaxed text-ink-secondary">{error}</p></div>}
                    {!busy && !error && outputs.length === 0 && <><ImageIcon className="h-7 w-7 text-ink-muted" /><p className="max-w-xs text-center text-xs leading-relaxed text-ink-secondary">Hasil akan tampil di sini.</p></>}
                    {!busy && outputs.map((url) => {
                      const videoOutput = /\.(mp4|webm|mov)(\?|$)/i.test(url) || effectiveService === 'text-to-video' || effectiveService === 'image-to-video';
                      return <div key={url} className="w-full space-y-2">{videoOutput ? <video src={url} controls playsInline className="max-h-96 w-full rounded-lg border border-paper-line bg-black" /> : <img src={url} alt="Hasil generate BYOK" className="max-h-96 w-full rounded-lg border border-paper-line bg-white object-contain" />}<a href={url} {...(url.startsWith('data:image/')?{download:'fixprom-image'}:{target:'_blank',rel:'noopener noreferrer'})} className="inline-flex min-h-9 items-center rounded-lg border border-paper-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:border-cinema-accent">Buka / unduh hasil</a></div>;
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
          {availableProviders.some((credential) => credential.status !== 'active') && (
            <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              Beberapa API key yang tersimpan belum berhasil diverifikasi. Provider tersebut tetap tercantum, tetapi tidak dapat dipilih untuk generasi sampai kredensial diperbaiki.
            </div>
          )}

        </>
      )}
    </section>
  );
}
