import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Check, ChevronRight, Copy, Download, ImagePlus, Search,
  Sparkles, Upload, WandSparkles, X,
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { useSubscriptionStore, calculateActionCredits } from '@/stores/subscription-store';
import { supabase } from '@/lib/supabase';
import { compressImageToDataUrl } from '@/lib/image-compress';
import { useLanguageStore } from '@/stores/language-store';
import {
  NANO_BANANA_CATEGORIES,
  NANO_BANANA_CATALOG_STATS,
  NANO_BANANA_TOOLS,
} from '@/data/nano-banana-tools.mjs';

type InputMode = 'all' | 'image_required' | 'text_only';
type Quality = 'medium' | 'high';
type AspectRatio = '1:1' | '16:9' | '4:5' | '9:16';
type ToolDefinition = {
  id: string;
  title: string;
  description: string;
  category: string;
  inputMode: 'image_required' | 'text_only';
  inputSlots: Array<{ id: string; label: string; hint: string; required: boolean }>;
  promptTemplate: string;
  source: { author: string; url: string; license: string; sourceDate: string | null; historicalLikes: number | null };
};
type UploadedReference = { name: string; dataUrl: string };

const tools = NANO_BANANA_TOOLS as ToolDefinition[];
const categorySymbols: Record<string, string> = {
  Photography: '◉', 'Illustration & 3D': '◇', 'Product & Brand': '▣',
  'Food & Drink': '✳', 'Poster Design': '▤', 'UI & Graphic': '▦',
};
const creditCostFor = (quality: Quality) =>
  calculateActionCredits(quality === 'high' ? 'nano_banana_high' : 'nano_banana_medium', 0).totalCost;

export const NanoBananaPromptStudio: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { t } = useLanguageStore();
  const { hasSufficientCredits, syncCreditsBalance } = useSubscriptionStore();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [inputMode, setInputMode] = useState<InputMode>('all');
  const [selectedToolId, setSelectedToolId] = useState<string | null>(null);
  const [userBrief, setUserBrief] = useState('');
  const [uploaded, setUploaded] = useState<Record<string, UploadedReference>>({});
  const [quality, setQuality] = useState<Quality>('medium');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('4:5');
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultImage, setResultImage] = useState('');
  const [resultPrompt, setResultPrompt] = useState('');
  const [showPrompt, setShowPrompt] = useState(false);

  const selectedTool = tools.find((tool) => tool.id === selectedToolId) || null;
  const creditCost = creditCostFor(quality);

  const filteredTools = useMemo(() => {
    const search = query.trim().toLowerCase();
    return tools.filter((tool) => {
      const matchesCategory = category === 'All' || tool.category === category;
      const matchesMode = inputMode === 'all' || tool.inputMode === inputMode;
      const matchesSearch =
        !search || tool.title.toLowerCase().includes(search) ||
        tool.description.toLowerCase().includes(search) ||
        tool.category.toLowerCase().includes(search);
      return matchesCategory && matchesMode && matchesSearch;
    });
  }, [query, category, inputMode]);

  const selectTool = (tool: ToolDefinition) => {
    setSelectedToolId(tool.id);
    setUserBrief('');
    setUploaded({});
    setResultImage('');
    setResultPrompt('');
    setShowPrompt(false);
  };

  const handleUpload = async (slotId: string, file?: File) => {
    if (!file || !selectedTool) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast({ type: 'error', title: 'Invalid image format', message: 'Upload PNG, JPG, or WEBP files only.' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast({ type: 'error', title: 'Image is too large', message: 'The original image must be 10 MB or smaller.' });
      return;
    }
    try {
      const dataUrl = await compressImageToDataUrl(file, 768, 0.78);
      if (!dataUrl.startsWith('data:image/') || dataUrl.length > 2_500_000) {
        throw new Error('The compressed image is still too large. Try a smaller image.');
      }
      setUploaded((current) => ({ ...current, [slotId]: { name: file.name, dataUrl } }));
      setResultImage('');
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Could not process image',
        message: error instanceof Error ? error.message : 'Please choose another image.',
      });
    }
  };

  const handleGenerate = async () => {
    if (!selectedTool) return;
    if (selectedTool.inputMode === 'text_only' && !userBrief.trim()) {
      showToast({ type: 'warning', title: 'Add an image idea', message: 'Describe the subject or visual you want to generate.' });
      return;
    }
    const missingSlot = selectedTool.inputSlots.find((slot) => slot.required && !uploaded[slot.id]);
    if (missingSlot) {
      showToast({ type: 'warning', title: 'Reference image required', message: 'Upload: ' + missingSlot.label + '.' });
      return;
    }
    if (!hasSufficientCredits(creditCost)) {
      showToast({
        type: 'warning',
        title: 'Not enough credits',
        message: 'This generation needs ' + creditCost + ' credits. Upgrade or top up to continue.',
      });
      navigate('/pricing');
      return;
    }

    setIsGenerating(true);
    setResultImage('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Your Fixprom session has expired. Please sign in again.');

      const referenceImages = selectedTool.inputSlots
        .filter((slot) => uploaded[slot.id])
        .map((slot) => ({ slotId: slot.id, dataUrl: uploaded[slot.id].dataUrl }));

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session.access_token,
        },
        body: JSON.stringify({
          action: 'nano_banana_generate',
          payload: {
            toolId: selectedTool.id,
            userBrief: userBrief.trim(),
            referenceImages,
            quality,
            aspectRatio,
          },
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success || !data.imageDataUrl) {
        throw new Error(data.message || data.error || 'Image generation failed.');
      }

      setResultImage(data.imageDataUrl);
      setResultPrompt(data.promptUsed || '');
      if (typeof data.newBalance === 'number') {
        syncCreditsBalance(data.newBalance, 'nano_banana_' + quality, data.creditsCost ?? creditCost);
      }
      const usageMessage = typeof data.creditsCost === 'number' ? ' Used ' + data.creditsCost + ' credits.' : '';
      showToast({
        type: 'success',
        title: 'Image generated',
        message: 'Your ' + selectedTool.title + ' image is ready.' + usageMessage,
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Generation failed',
        message: error instanceof Error ? error.message : 'An unexpected error occurred.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!resultImage) return;
    const slug = (selectedTool?.id || 'nano-banana').replace(/[^a-z0-9-]/g, '');
    const anchor = document.createElement('a');
    anchor.href = resultImage;
    anchor.download = 'fixprom-' + slug + '-' + Date.now() + '.png';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleCopyPrompt = async () => {
    if (!resultPrompt) return;
    try {
      await navigator.clipboard.writeText(resultPrompt);
      showToast({ type: 'success', title: 'Prompt copied', message: 'The combined English prompt has been copied.' });
    } catch {
      showToast({ type: 'error', title: 'Copy failed', message: 'Select and copy the prompt from the preview below.' });
      setShowPrompt(true);
    }
  };

  return (
    <section className="space-y-5">
      {!selectedTool ? (
        <>
          <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-br from-[#1b1711] via-[#111115] to-[#111115] p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-semibold tracking-wide uppercase">
                  <WandSparkles className="w-4 h-4" /> Universal Image Generation Studio
                </div>
                <h2 className="mt-2 text-xl sm:text-2xl font-bold text-white">Nano Banana Prompt Studio</h2>
                <p className="mt-2 text-sm text-zinc-400">
                  Explore 80 curated image-generation tools. Choose a reference-image workflow or create a new visual from text, then generate directly with Fixprom AI.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center">
                  <strong className="block text-xl text-white">{NANO_BANANA_CATALOG_STATS.total}</strong>
                  <span className="text-[10px] text-zinc-500">TOOLS</span>
                </span>
                <span className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center">
                  <strong className="block text-xl text-sky-300">{NANO_BANANA_CATALOG_STATS.imageRequired}</strong>
                  <span className="text-[10px] text-zinc-500">IMAGE INPUT</span>
                </span>
                <span className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center">
                  <strong className="block text-xl text-emerald-300">{NANO_BANANA_CATALOG_STATS.textOnly}</strong>
                  <span className="text-[10px] text-zinc-500">TEXT INPUT</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder={t('Cari 80 tools...', 'Search 80 tools...')}
                className="w-full rounded-xl border border-white/10 bg-[#111115] py-3 pl-10 pr-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-amber-500/50" />
            </div>
            <select value={inputMode} onChange={(event) => setInputMode(event.target.value as InputMode)}
              className="rounded-xl border border-white/10 bg-[#111115] px-3 py-3 text-sm text-zinc-200 outline-none focus:border-amber-500/50">
              <option value="all">All input types</option>
              <option value="image_required">Image required · 30</option>
              <option value="text_only">Text only · 50</option>
            </select>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {['All', ...NANO_BANANA_CATEGORIES].map((item) => (
              <button key={item} type="button" onClick={() => setCategory(item)}
                className={'whitespace-nowrap rounded-full border px-3 py-2 text-xs transition-colors ' +
                  (category === item
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                    : 'border-white/10 bg-[#111115] text-zinc-400 hover:border-white/20 hover:text-white')}>
                {item}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {filteredTools.map((tool) => (
              <button key={tool.id} type="button" onClick={() => selectTool(tool)}
                className="group rounded-2xl border border-white/10 bg-[#111115] p-4 text-left transition-all hover:border-amber-500/40 hover:bg-[#17171d]">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-lg text-amber-300">
                    {categorySymbols[tool.category] || '✧'}
                  </span>
                  <span className={'rounded-full border px-2 py-1 text-[10px] ' +
                    (tool.inputMode === 'image_required'
                      ? 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                      : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300')}>
                    {tool.inputMode === 'image_required' ? 'Image required' : 'Text only'}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-white group-hover:text-amber-200">{tool.title}</h3>
                <p className="mt-1.5 min-h-10 text-xs leading-relaxed text-zinc-500">{tool.description}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-zinc-500">{tool.category}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-amber-300">Open tool <ChevronRight className="w-3 h-3" /></span>
                </div>
              </button>
            ))}
          </div>

          {filteredTools.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-zinc-500">
              No tools match this search. Try another keyword or category.
            </div>
          )}
        </>
      ) : (
        <>
          <button type="button" onClick={() => setSelectedToolId(null)} className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Back to all 80 tools
          </button>

          <div className="rounded-2xl border border-white/10 bg-[#111115] p-4 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-white/5 pb-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">{selectedTool.category}</div>
                <h2 className="mt-1 text-lg sm:text-xl font-bold text-white">{selectedTool.title}</h2>
                <p className="mt-1.5 text-xs text-zinc-400">{selectedTool.description}</p>
              </div>
              <span className={'w-fit rounded-full border px-2.5 py-1 text-[10px] ' +
                (selectedTool.inputMode === 'image_required'
                  ? 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300')}>
                {selectedTool.inputMode === 'image_required' ? 'Image-to-Image' : 'Text-to-Image'}
              </span>
            </div>

            {selectedTool.inputSlots.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedTool.inputSlots.map((slot) => {
                  const image = uploaded[slot.id];
                  return (
                    <div key={slot.id} className="rounded-xl border border-white/10 bg-[#17171e] p-3 space-y-3">
                      <div>
                        <div className="text-xs font-semibold text-zinc-100">{slot.label} <span className="text-rose-300">*</span></div>
                        <p className="mt-1 text-[11px] text-zinc-500">{slot.hint}</p>
                      </div>
                      {image ? (
                        <div className="flex items-center gap-3">
                          <img src={image.dataUrl} alt={slot.label} className="h-16 w-16 rounded-lg border border-white/10 object-cover" />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs text-zinc-200">{image.name}</div>
                            <div className="text-[10px] text-emerald-300">Compressed and ready</div>
                          </div>
                          <button type="button" onClick={() => setUploaded((current) => {
                            const next = { ...current }; delete next[slot.id]; return next;
                          })} className="rounded-lg p-2 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-300" aria-label="Remove reference image">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/15 bg-black/20 p-5 text-center transition-colors hover:border-sky-400/50">
                          <ImagePlus className="h-6 w-6 text-sky-300" />
                          <span className="mt-2 text-xs font-medium text-zinc-200">Upload reference image</span>
                          <span className="mt-1 text-[10px] text-zinc-500">PNG, JPG, WEBP · max 10 MB before compression</span>
                          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
                            onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; void handleUpload(slot.id, file); }} />
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-200">
                {selectedTool.inputMode === 'text_only' ? 'Describe what you want to create *' : 'Additional instructions (optional)'}
              </label>
              <textarea rows={4} maxLength={4000} value={userBrief} onChange={(event) => setUserBrief(event.target.value)}
                placeholder={selectedTool.inputMode === 'text_only'
                  ? 'Describe the subject, brand or object, key visual details, mood, colors, and any exact text...'
                  : 'Add details such as brand name, colors, background, composition, copy, or styling preferences...'}
                className="w-full resize-y rounded-xl border border-white/10 bg-[#17171e] p-3 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-amber-500/50" />
              <div className="text-right text-[10px] text-zinc-600">{userBrief.length}/4000</div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-zinc-300">Output ratio</span>
                <select value={aspectRatio} onChange={(event) => setAspectRatio(event.target.value as AspectRatio)} className="w-full rounded-xl border border-white/10 bg-[#17171e] px-3 py-2.5 text-sm text-white outline-none">
                  <option value="1:1">1:1 Square</option><option value="16:9">16:9 Landscape</option>
                  <option value="4:5">4:5 Portrait</option><option value="9:16">9:16 Vertical</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="block text-xs font-semibold text-zinc-300">Generation quality</span>
                <select value={quality} onChange={(event) => setQuality(event.target.value as Quality)} className="w-full rounded-xl border border-white/10 bg-[#17171e] px-3 py-2.5 text-sm text-white outline-none">
                  <option value="medium">Medium · 12 credits</option><option value="high">High · 32 credits</option>
                </select>
              </label>
              <div className="flex flex-col justify-end rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                <span className="text-[10px] uppercase tracking-wide text-zinc-500">Cost per image</span>
                <strong className="mt-1 text-lg text-amber-300">{creditCost} credits</strong>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/5 pt-4">
              <div className="text-[11px] text-zinc-500">
                {selectedTool.inputMode === 'image_required'
                  ? 'Your reference images are used only for this generation request and are not saved to Fixprom Storage.'
                  : 'No reference image or external asset is required. Image generation uses Fixprom AI.'}
              </div>
              <button type="button" disabled={isGenerating} onClick={() => void handleGenerate()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-black transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60">
                {isGenerating ? <span className="animate-pulse">Generating image...</span> : <><Sparkles className="h-4 w-4" /> Generate image · {creditCost} credits</>}
              </button>
            </div>
          </div>

          {resultImage && (
            <div className="rounded-2xl border border-emerald-500/25 bg-[#111115] p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300"><Check className="h-4 w-4" /> Image generated successfully</div>
                  <p className="mt-1 text-[11px] text-zinc-500">{selectedTool.title} · {aspectRatio} · PNG</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => void handleCopyPrompt()} className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300 hover:bg-white/5"><Copy className="h-3.5 w-3.5" /> Copy prompt</button>
                  <button type="button" onClick={handleDownload} className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-black hover:bg-emerald-300"><Download className="h-3.5 w-3.5" /> Download PNG</button>
                </div>
              </div>
              <div className="overflow-hidden rounded-xl border border-white/10 bg-black/30">
                <img src={resultImage} alt={'Generated ' + selectedTool.title} className="mx-auto max-h-[720px] w-full object-contain" />
              </div>
              <div className="rounded-xl border border-white/5 bg-black/20">
                <button type="button" onClick={() => setShowPrompt((value) => !value)} className="flex w-full items-center justify-between px-3 py-2.5 text-xs text-zinc-300">
                  <span>Combined English prompt</span><span>{showPrompt ? 'Hide' : 'Show'}</span>
                </button>
                {showPrompt && <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap border-t border-white/5 p-3 text-[11px] leading-relaxed text-zinc-400">{resultPrompt}</pre>}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-white/5 bg-[#0c0c10] p-3 text-[10px] leading-relaxed text-zinc-500">
            Template source: <a href={selectedTool.source.url} target="_blank" rel="noreferrer" className="text-amber-300 hover:underline">{selectedTool.source.author}</a>
            {' · '}Curated source under CC BY 4.0. Adapted for Fixprom Universal Image Generation Engine.
          </div>
        </>
      )}
    </section>
  );
};
