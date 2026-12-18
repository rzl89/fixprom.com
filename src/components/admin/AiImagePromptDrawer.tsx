import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ChevronDown,
  Eye,
  Info,
  Loader2,
  PencilLine,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import type { AiImagePromptBlocks } from '@/lib/ai-image-tools-admin';
import {
  NANO_BANANA_PROMPT_BLOCK_KEYS,
  NANO_BANANA_PROMPT_BLOCK_LABELS,
  NANO_BANANA_PROMPT_LIMITS,
  NANO_BANANA_PROMPT_TOKEN_GUIDE,
  collectNanoBananaPromptWarnings,
  findNanoBananaTool,
  getNanoBananaPromptDefaults,
  validateNanoBananaPromptOverride,
} from '@/lib/nano-banana/prompt-overrides.mjs';
import { buildNanoBananaPrompt } from '@/lib/nano-banana/prompt-compiler.mjs';
import type { NanoBananaPromptBlockKey } from '@/lib/nano-banana/prompt-overrides.mjs';

type AiImagePromptDrawerProps = {
  toolId: string;
  toolName: string;
  categoryLabel: string;
  savedOverride: AiImagePromptBlocks | null;
  onClose: () => void;
  onSave: (toolId: string, blocks: AiImagePromptBlocks) => Promise<AiImagePromptBlocks>;
  onReset: (toolId: string) => Promise<void>;
};

const BLOCK_HINTS: Record<NanoBananaPromptBlockKey, string> = {
  system: 'Arahan dasar yang mengatur cara model membaca template dan brief pengguna.',
  template: 'Isi prompt khas tool. Teks ini menggantikan template bawaan untuk semua varian setelah disimpan.',
  reference: 'Aturan slot gambar. Pertahankan token di bawah agar daftar slot, status lampiran, dan pengaman tetap terisi otomatis.',
  final: 'Penutup prompt: rasio gambar, kualitas, dan hal yang harus dihindari.',
};

const FIELD_INPUT =
  'w-full rounded-xl border border-white/10 bg-[#0b0b0e] px-3 py-2.5 text-base leading-relaxed text-zinc-100 outline-none transition-colors placeholder:text-zinc-600 focus:border-amber-400/60 sm:text-sm';
const DRAWER_BUTTON =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-10';

function normalizeBlockValue(value: string) {
  return value.replace(/\r\n?/g, '\n').trim();
}

function isDraftDirty(draft: AiImagePromptBlocks, baseline: AiImagePromptBlocks) {
  return NANO_BANANA_PROMPT_BLOCK_KEYS.some((key) => normalizeBlockValue(draft[key]) !== normalizeBlockValue(baseline[key]));
}

export const AiImagePromptDrawer: React.FC<AiImagePromptDrawerProps> = ({
  toolId,
  toolName,
  categoryLabel,
  savedOverride,
  onClose,
  onSave,
  onReset,
}) => {
  const nanoTool = useMemo(() => findNanoBananaTool(toolId), [toolId]);
  const defaults = useMemo<AiImagePromptBlocks>(() => getNanoBananaPromptDefaults(nanoTool), [nanoTool]);
  const [draft, setDraft] = useState<AiImagePromptBlocks>(() => ({ ...(savedOverride || defaults) }));
  const [baseline, setBaseline] = useState<AiImagePromptBlocks>(() => ({ ...(savedOverride || defaults) }));
  const [activeBlock, setActiveBlock] = useState<NanoBananaPromptBlockKey>('template');
  const [working, setWorking] = useState<'save' | 'reset' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [previewBrief, setPreviewBrief] = useState('Produk kopi lokal di atas meja kayu dengan cahaya pagi.');
  const baseId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Partial<Record<NanoBananaPromptBlockKey, HTMLButtonElement | null>>>({});
  const liveStateRef = useRef({ dirty: false, working: null as 'save' | 'reset' | null, onClose });

  const dirty = isDraftDirty(draft, baseline);
  const validation = useMemo(() => validateNanoBananaPromptOverride(draft), [draft]);
  const errors = useMemo(() => (validation.ok ? [] : validation.errors), [validation]);
  const fieldErrors = useMemo(() => {
    const map: Record<string, { code: string; message: string }> = {};
    for (const error of errors) {
      if (error.field !== 'total' && !map[error.field]) map[error.field] = { code: error.code, message: error.message };
    }
    return map;
  }, [errors]);
  const errorCountByBlock = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const error of errors) counts[error.field] = (counts[error.field] || 0) + 1;
    return counts;
  }, [errors]);
  const totalError = errors.find((error) => error.field === 'total');
  const warnings = useMemo(
    () => collectNanoBananaPromptWarnings({ tool: nanoTool, blocks: draft, defaults }),
    [nanoTool, draft, defaults]
  );

  const variantLabels = useMemo(
    () => (Array.isArray(nanoTool?.variants) ? nanoTool!.variants.map((variant) => variant.labelEn || variant.id) : []),
    [nanoTool]
  );
  const preview = useMemo(() => {
    if (!nanoTool) return '';
    const allowedRatios = ['1:1', '16:9', '3:4', '4:5', '9:16'];
    const aspectRatio = (nanoTool.output?.aspectRatios || []).find((ratio) => allowedRatios.includes(ratio)) || '4:5';
    const previewBlocks = { ...draft };
    for (const key of NANO_BANANA_PROMPT_BLOCK_KEYS) {
      if (!normalizeBlockValue(previewBlocks[key])) previewBlocks[key] = defaults[key];
    }
    const referenceImages = (nanoTool.inputSlots || []).map((slot) => ({ slotId: slot.id }));
    try {
      return buildNanoBananaPrompt({
        tool: nanoTool,
        variantId: nanoTool.variants?.[0]?.id || '',
        userBrief: previewBrief,
        aspectRatio,
        referenceImages,
        promptOverride: previewBlocks,
      });
    } catch {
      return '';
    }
  }, [nanoTool, draft, defaults, previewBrief]);

  useEffect(() => {
    liveStateRef.current = { dirty, working, onClose };
  }, [dirty, working, onClose]);
  const requestClose = useCallback(() => {
    const current = liveStateRef.current;
    if (current.working) return;
    if (current.dirty && !window.confirm('Perubahan prompt belum disimpan. Tutup editor dan buang perubahan?')) return;
    current.onClose();
  }, []);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 0);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
      )).filter((element) => element.getClientRects().length > 0 && element.getAttribute('aria-hidden') !== 'true');
      if (!focusables.length) {
        event.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      previousFocus?.focus();
    };
  }, [requestClose]);

  if (typeof document === 'undefined') return null;

  const activeError = fieldErrors[activeBlock];
  const activeValue = draft[activeBlock] ?? '';
  const dialogTitleId = baseId + '-title';
  const dialogNoteId = baseId + '-note';
  const textareaId = baseId + '-textarea-' + activeBlock;

  const updateDraft = (value: string) => {
    setActionError(null);
    setDraft((current) => ({ ...current, [activeBlock]: value }));
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % NANO_BANANA_PROMPT_BLOCK_KEYS.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + NANO_BANANA_PROMPT_BLOCK_KEYS.length) % NANO_BANANA_PROMPT_BLOCK_KEYS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = NANO_BANANA_PROMPT_BLOCK_KEYS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextKey = NANO_BANANA_PROMPT_BLOCK_KEYS[nextIndex];
    setActiveBlock(nextKey);
    tabRefs.current[nextKey]?.focus();
  };

  const handleSave = async () => {
    if (working || !dirty || !validation.ok) return;
    setActionError(null);
    setWorking('save');
    try {
      const saved = await onSave(toolId, validation.blocks);
      setBaseline({ ...saved });
      setDraft({ ...saved });
      onClose();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Prompt default gagal disimpan.');
    } finally {
      setWorking(null);
    }
  };

  const handleReset = async () => {
    if (!savedOverride || working) return;
    const confirmed = window.confirm(
      'Kembalikan prompt "' + toolName + '" ke default bawaan?\n\nTeks kustom yang tersimpan akan dihapus, termasuk perubahan yang belum disimpan. Tidak ada riwayat versi untuk memulihkannya.'
    );
    if (!confirmed) return;
    setActionError(null);
    setWorking('reset');
    try {
      await onReset(toolId);
      setBaseline({ ...defaults });
      setDraft({ ...defaults });
      onClose();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Prompt default gagal dikembalikan ke bawaan.');
    } finally {
      setWorking(null);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex justify-end bg-black/75"
      onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose(); }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={dialogTitleId}
        aria-describedby={dialogNoteId}
        className="flex h-full w-full max-w-3xl flex-col border-l border-white/10 bg-[#111115] text-zinc-100 shadow-[-24px_0_60px_rgba(0,0,0,0.45)]"
      >
        <header className="flex items-start justify-between gap-3 border-b border-white/10 bg-[#0d0d10] px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
              <PencilLine className="h-3.5 w-3.5" aria-hidden="true" /> Edit Prompt Default
            </p>
            <h2 id={dialogTitleId} className="mt-1.5 break-words font-display text-lg font-bold leading-snug text-white sm:text-xl">
              {toolName}
            </h2>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-400">
              <span>{categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <code className="break-all font-mono text-zinc-500">{toolId}</code>
              <span aria-hidden="true">·</span>
              <span className={savedOverride ? 'font-medium text-amber-300' : 'text-zinc-400'}>
                {savedOverride ? 'Teks kustom tersimpan' : 'Default bawaan'}
              </span>
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={requestClose}
            disabled={Boolean(working)}
            aria-label="Tutup editor prompt"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 disabled:cursor-not-allowed disabled:opacity-40 active:scale-[0.97]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          <p id={dialogNoteId} className="text-xs leading-relaxed text-zinc-400">
            Prompt ini dipakai untuk semua pengguna tool aktif dan semua variannya. Menyimpan langsung berlaku untuk permintaan berikutnya, menimpa teks kustom sebelumnya tanpa riwayat versi. Prompt yang sudah tersalin dan gambar yang sudah dibuat tidak berubah.
          </p>

          {variantLabels.length > 1 && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2.5 text-xs leading-relaxed text-amber-100">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <p>
                Tool ini punya {variantLabels.length} varian: {variantLabels.join(', ')}. Teks yang disimpan di sini berlaku untuk semuanya dan menggantikan template bawaan tiap varian.
                {savedOverride ? '' : ' Isian awal memakai template utama tool.'}
              </p>
            </div>
          )}

          <div role="tablist" aria-label="Blok teks prompt" className="mt-5 flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-black/25 p-1">
            {NANO_BANANA_PROMPT_BLOCK_KEYS.map((key, index) => {
              const active = activeBlock === key;
              const errorCount = errorCountByBlock[key] || 0;
              return (
                <button
                  key={key}
                  ref={(element) => { tabRefs.current[key] = element; }}
                  id={baseId + '-tab-' + key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={baseId + '-panel-' + key}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setActiveBlock(key)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={'inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 sm:min-h-10 ' + (active ? 'border-amber-400/30 bg-amber-400/10 font-semibold text-amber-100' : 'border-transparent text-zinc-400 hover:bg-white/5 hover:text-zinc-100')}
                >
                  {NANO_BANANA_PROMPT_BLOCK_LABELS[key]}
                  {errorCount > 0 && (
                    <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-rose-200" aria-label={errorCount + ' kesalahan'}>{errorCount}</span>
                  )}
                </button>
              );
            })}
          </div>

          {totalError && (
            <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-400/[0.07] px-3 py-2.5 text-xs leading-relaxed text-rose-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" /> {totalError.message}
            </p>
          )}

          <div
            key={activeBlock}
            id={baseId + '-panel-' + activeBlock}
            role="tabpanel"
            aria-labelledby={baseId + '-tab-' + activeBlock}
            className="mt-4"
          >
            <div className="flex items-end justify-between gap-3">
              <label htmlFor={textareaId} className="text-sm font-semibold text-zinc-100">
                {NANO_BANANA_PROMPT_BLOCK_LABELS[activeBlock]}
              </label>
              <span className={'shrink-0 text-[11px] tabular-nums ' + (activeError?.code === 'BLOCK_TOO_LONG' ? 'text-rose-300' : 'text-zinc-500')}>
                {activeValue.length.toLocaleString('id-ID')} / {NANO_BANANA_PROMPT_LIMITS.maxBlockLength.toLocaleString('id-ID')} karakter
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">{BLOCK_HINTS[activeBlock]}</p>
            <textarea
              id={textareaId}
              value={activeValue}
              onChange={(event) => updateDraft(event.target.value)}
              readOnly={Boolean(working)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              rows={14}
              aria-invalid={Boolean(activeError)}
              aria-describedby={activeError ? textareaId + '-error' : undefined}
              className={'mt-2 min-h-[280px] w-full resize-y rounded-xl border bg-[#0b0b0e] p-3 font-mono text-base leading-relaxed text-zinc-100 outline-none transition-colors placeholder:text-zinc-600 focus:border-amber-400/60 focus-visible:ring-2 focus-visible:ring-amber-400/40 sm:min-h-[340px] sm:text-sm ' + (activeError ? 'border-rose-400/50' : 'border-white/10')}
            />
            {activeError && (
              <p id={textareaId + '-error'} role="alert" className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-rose-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {activeError.message}
              </p>
            )}
          </div>

          <details key={activeBlock + '-tokens'} open={activeBlock === 'reference' ? true : undefined} className="group mt-4 rounded-xl border border-white/10 bg-black/20">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-300 outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-amber-400/70 [&::-webkit-details-marker]:hidden">
              <span>Token dinamis yang didukung ({NANO_BANANA_PROMPT_TOKEN_GUIDE.length})</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
            </summary>
            <div className="border-t border-white/10 px-3 py-3">
              <p className="text-[11px] leading-relaxed text-zinc-400">
                Token ditulis dengan kurung kurawal ganda dan diganti otomatis saat prompt dikirim. Token yang tidak dikenal dikirim apa adanya.
              </p>
              <ul className="mt-2.5 space-y-2">
                {NANO_BANANA_PROMPT_TOKEN_GUIDE.map((item) => (
                  <li key={item.token} className="flex flex-col gap-0.5 text-[11px] leading-relaxed sm:flex-row sm:gap-2">
                    <code className="w-fit shrink-0 rounded bg-black/40 px-1.5 py-0.5 font-mono text-amber-200">{item.token}</code>
                    <span className="text-zinc-400">{item.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </details>

          {warnings.length > 0 && (
            <div role="status" className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-amber-100">Periksa sebelum menyimpan</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-amber-100/70">Peringatan ini tidak menghalangi penyimpanan.</p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-amber-100/90">
                    {warnings.map((warning, index) => <li key={warning + ':' + index}>{warning}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <details className="group mt-4 rounded-xl border border-white/10 bg-black/20">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-300 outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-amber-400/70 [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2"><Eye className="h-4 w-4 text-zinc-500" aria-hidden="true" /> Pratinjau prompt final</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
            </summary>
            <div className="border-t border-white/10 px-3 py-3">
              <p className="text-[11px] leading-relaxed text-zinc-400">
                Pratinjau memakai isian editor saat ini, brief contoh di bawah, dan menganggap semua slot gambar terisi. Hasil untuk pengguna tetap mengikuti brief, rasio, dan gambar mereka sendiri.
              </p>
              <label htmlFor={baseId + '-preview-brief'} className="mt-3 block text-[11px] font-medium text-zinc-300">Brief contoh</label>
              <input
                id={baseId + '-preview-brief'}
                type="text"
                value={previewBrief}
                onChange={(event) => setPreviewBrief(event.target.value)}
                maxLength={300}
                className={FIELD_INPUT + ' mt-1'}
              />
              <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-white/5 bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-zinc-300">{preview || 'Pratinjau belum tersedia untuk tool ini.'}</pre>
            </div>
          </details>

          {actionError && (
            <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-rose-400/25 bg-rose-400/[0.07] px-3.5 py-3 text-xs leading-relaxed text-rose-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" /> {actionError}
            </p>
          )}
        </div>

        <footer className="border-t border-white/10 bg-[#0d0d10] px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => void handleReset()}
              disabled={!savedOverride || Boolean(working)}
              className={DRAWER_BUTTON + ' border-rose-400/25 bg-rose-400/[0.07] text-rose-100 hover:border-rose-400/40 hover:bg-rose-400/15'}
            >
              {working === 'reset' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              {working === 'reset' ? 'Mengembalikan...' : 'Reset ke default'}
            </button>
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() => { setActionError(null); setDraft({ ...baseline }); }}
                disabled={!dirty || Boolean(working)}
                className={DRAWER_BUTTON + ' border-transparent text-zinc-300 hover:bg-white/5 hover:text-zinc-100'}
              >
                Batalkan perubahan
              </button>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={!dirty || !validation.ok || Boolean(working)}
                className={DRAWER_BUTTON + ' border-amber-400/35 bg-amber-400/15 text-amber-100 hover:border-amber-400/50 hover:bg-amber-400/20'}
              >
                {working === 'save' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Save className="h-3.5 w-3.5" aria-hidden="true" />}
                {working === 'save' ? 'Menyimpan...' : 'Simpan Prompt'}
              </button>
            </div>
          </div>
          {dirty && !working && (
            <p className="mt-2 text-[11px] text-amber-200/80 sm:text-right">Ada perubahan yang belum disimpan.</p>
          )}
        </footer>
      </div>
    </div>,
    document.body
  );
};
