import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  PencilLine,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { NANO_BANANA_CATALOG_STATS, NANO_BANANA_TOOLS } from '@/data/nano-banana-tools.mjs';
import { getAiImageCategoryMeta, getAiImageToolDisplay, getAiImageToolPreview } from '@/data/ai-image-tools-meta';
import { getAdminAuthHeaders } from '@/stores/admin-store';
import { useToast } from '@/components/ui/toast';
import {
  canEditAiImagePrompt,
  canPermanentlyDeleteAiImageTool,
  getAiImageBulkTargets,
  isAiImageToolInactive,
  summarizeAiImageAction,
  type AiImageAdminActionResult,
  type AiImagePromptBlocks,
  type AiImagePromptOverrides,
  type AiImageToolStatus,
} from '@/lib/ai-image-tools-admin';
import { AiImagePromptDrawer } from './AiImagePromptDrawer';

type ToolStatus = AiImageToolStatus;
type ViewTab = 'all' | 'active' | 'inactive' | 'permanently_deleted' | 'activity';
type ToolRow = {
  tool_id: string;
  tool_name: string;
  tool_type: 'nano_banana' | 'studio';
  category: string;
  status: ToolStatus;
  is_protected: boolean;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
};
type ActivityRow = {
  id: number;
  tool_id: string;
  tool_name: string;
  action: string;
  actor_email?: string | null;
  actor_role: string;
  details?: Record<string, unknown>;
  created_at: string;
};
type NanoTool = {
  id: string;
  title: string;
  description: string;
  category: string;
  inputMode?: 'image_required' | 'image_optional' | 'text_only';
  inputSlots?: Array<{ id: string; required?: boolean }>;
  variants?: Array<{ id: string }>;
};
type Presentation = {
  title: string;
  description: string;
  output: string;
  bestFor: string;
  inputBadge: { label: string; kind: 'required' | 'optional' | 'text' };
  preview: string;
  fallback: string;
  category: string;
  searchText: string;
};

const NANO_TOOLS = NANO_BANANA_TOOLS as NanoTool[];
const NANO_BY_ID = new Map(NANO_TOOLS.map((item) => [item.id, item]));
const CATEGORIES = Object.keys(NANO_BANANA_CATALOG_STATS.categoryCounts);
const STUDIOS: Record<string, Omit<Presentation, 'searchText'>> = {
  'outfit-3-quarter-view': {
    title: 'Outfit 3 Quarter View Studio',
    description: 'Gabungkan foto wajah model (atau 9 AI Gallery) + foto outfit/busana menjadi 1 lembar katalog 3 sudut siap masuk Storyboard.',
    output: '1 lembar katalog studio berisikan 3 sudut sekaligus (Kiri, Depan, Kanan) dengan wajah & detail kain terkunci presisi.',
    bestFor: 'Kreator Affiliate fashion/gamis/hijab, toko baju & referensi konsisten video AI.',
    inputBadge: { label: 'Wajib 2 Foto (Wajah/Galeri + Outfit)', kind: 'required' },
    preview: '/previews/fashion-3qv/outfit-3-quarter-view.jpg',
    fallback: '/previews/ai-image-tools/photography.jpg',
    category: 'Photography',
  },
  'product-packshot-studio-v3': {
    title: 'Product Packshot Studio v3',
    description: 'Studio foto produk komersial (1–4 foto) dengan 6 preset studio, 10 profil material & inspeksi otomatis Vision QA.',
    output: '1 foto packshot komersial presisi (putih #FFFFFF, Hero Banner 16:9, Dark Luxury, atau Lifestyle) dengan label 100% terbaca.',
    bestFor: 'Foto utama Shopee/Tokopedia, iklan Meta/Google Ads & katalog skincare/parfum/F&B.',
    inputBadge: { label: 'Wajib 1–4 Foto Produk', kind: 'required' },
    preview: '/previews/packshot/luxury_dark.jpg',
    fallback: '/previews/ai-image-tools/product-brand.jpg',
    category: 'Product & Brand',
  },
  'character-turnaround-studio-v3': {
    title: 'Character Turnaround Studio v3',
    description: 'Hasilkan 1 lembar karakter utuh lengkap (5 sudut badan penuh + ekspresi wajah & detail tangan) dari 1 foto referensi dalam 1 klik.',
    output: '1 lembar utuh 16:9 berisi 5 sudut lengkap (Depan, 3/4, Kiri, Belakang, Kanan) + ekspresi wajah & detail tangan di latar #D9D9D9 bersih.',
    bestFor: 'Referensi karakter Microdrama/Veo/Flow, modeling 3D, animasi 2D & kunci tokoh Storyboard.',
    inputBadge: { label: '1 Foto Karakter / Galeri', kind: 'required' },
    preview: '/previews/character-turnaround/character-turnaround-v3.jpg',
    fallback: '/previews/ai-image-tools/illustration-3d.jpg',
    category: 'Illustration & 3D',
  },
  'product-ad-storyboard': {
    title: 'Product Advertising Storyboard',
    description: 'Ubah 1 foto produk menjadi visual iklan komersial 8K (Dynamic Splash / Hero Moody Splash) atau storyboard siap masuk referensi iklan AI.',
    output: 'Visual iklan produk komersial 8K atau storyboard produk yang konsisten.',
    bestFor: 'Cerita produk, iklan AI, affiliate review, poster minuman, skincare, dan kemasan.',
    inputBadge: { label: 'Wajib 1 Foto Produk', kind: 'required' },
    preview: '/previews/ai-image-tools/tools/9-panel-product-campaign-generator.jpg',
    fallback: '/previews/ai-image-tools/product-brand.jpg',
    category: 'Product & Brand',
  },
};
const TABS: Array<{ id: ViewTab; label: string }> = [
  { id: 'active', label: 'Aktif' },
  { id: 'inactive', label: 'Nonaktif' },
  { id: 'all', label: 'Semua' },
  { id: 'permanently_deleted', label: 'Dihapus Permanen' },
  { id: 'activity', label: 'Riwayat Aktivitas' },
];

const ACTION_BUTTON =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-9';
const ACTION_NEUTRAL = ACTION_BUTTON + ' border-white/10 bg-white/5 text-zinc-200 hover:border-white/20 hover:bg-white/10';
const ACTION_ACCENT = ACTION_BUTTON + ' border-amber-400/30 bg-amber-400/10 text-amber-100 hover:border-amber-400/45 hover:bg-amber-400/15';
const ACTION_POSITIVE = ACTION_BUTTON + ' border-emerald-400/25 bg-emerald-400/10 text-emerald-200 hover:border-emerald-400/40 hover:bg-emerald-400/15';
const ACTION_PERMANENT = ACTION_BUTTON + ' border-rose-500/35 bg-rose-500/15 text-rose-100 hover:border-rose-400/55 hover:bg-rose-500/25';
const ACTION_QUIET =
  'inline-flex min-h-9 cursor-pointer items-center rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70';

async function requestAdminApi(path: string, method: 'GET' | 'POST' = 'GET', body?: Record<string, unknown>) {
  const headers = await getAdminAuthHeaders();
  const response = await fetch('/api/admin-users' + path, {
    method,
    headers,
    cache: 'no-store',
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const raw = await response.text();
  let data: Record<string, any> = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }
  if (!response.ok || !data?.ok) {
    throw new Error(data?.message || data?.error || `Permintaan pengelolaan AI Image Tools gagal (HTTP ${response.status}).`);
  }
  return data;
}

function statusLabel(status: ToolStatus) {
  return status === 'active' ? 'Aktif' : isAiImageToolInactive(status) ? 'Nonaktif' : 'Dihapus permanen';
}

function statusBadgeClass(status: ToolStatus) {
  if (status === 'active') return 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300';
  if (isAiImageToolInactive(status)) return 'border-amber-400/20 bg-amber-400/10 text-amber-200';
  return 'border-white/10 bg-white/5 text-zinc-400';
}

function formatDate(value?: string | null) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

function actionLabel(action: string) {
  const labels: Record<string, string> = {
    activate: 'Mengaktifkan',
    deactivate: 'Menonaktifkan',
    move_to_trash: 'Memindahkan ke Trash',
    restore: 'Memulihkan dari Trash',
    permanent_delete: 'Menghapus permanen',
  };
  return labels[action] || action.replace(/_/g, ' ');
}

function getPresentation(tool: ToolRow): Presentation {
  const nano = NANO_BY_ID.get(tool.tool_id);
  if (nano) {
    const display = getAiImageToolDisplay(nano, 'id');
    const preview = getAiImageToolPreview(nano.id, nano.category);
    const category = nano.category || 'Photography';
    return {
      title: display.title,
      description: display.description,
      output: display.outputSummary,
      bestFor: display.bestFor,
      inputBadge: display.inputBadge,
      preview: preview.url,
      fallback: preview.fallbackUrl,
      category,
      searchText: [
        tool.tool_name,
        tool.tool_id,
        tool.category,
        category,
        display.functionBadge,
        display.title,
        display.description,
        display.outputSummary,
        display.bestFor,
      ].join(' ').toLowerCase(),
    };
  }
  const studio = STUDIOS[tool.tool_id];
  if (studio) {
    return {
      ...studio,
      searchText: [tool.tool_name, tool.tool_id, tool.category, studio.category, studio.title, studio.description, studio.output, studio.bestFor]
        .join(' ')
        .toLowerCase(),
    };
  }
  const meta = getAiImageCategoryMeta(tool.category || 'Photography');
  return {
    title: tool.tool_name,
    description: 'Studio AI Image Tool Fixprom.',
    output: 'Hasil visual mengikuti konfigurasi studio terkait.',
    bestFor: '',
    inputBadge: { label: 'Studio khusus', kind: 'required' },
    preview: meta.previewImage,
    fallback: '/previews/ai-image-tools/photography.jpg',
    category: tool.category || 'Photography',
    searchText: [tool.tool_name, tool.tool_id, tool.category, tool.tool_type].join(' ').toLowerCase(),
  };
}

export const AiImageToolsManager: React.FC = () => {
  const { showToast } = useToast();
  const [tools, setTools] = useState<ToolRow[]>([]);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [promptOverrides, setPromptOverrides] = useState<AiImagePromptOverrides>({});
  const [editingToolId, setEditingToolId] = useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [tab, setTab] = useState<ViewTab>('active');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [listResult, activityResult] = await Promise.all([
        requestAdminApi('?action=ai_image_tools_list'),
        requestAdminApi('?action=ai_image_tools_activity'),
      ]);
      setTools(Array.isArray(listResult.tools) ? listResult.tools : []);
      setActivity(Array.isArray(activityResult.activity) ? activityResult.activity : []);
      setIsSuperAdmin(Boolean(listResult.isSuperAdmin));
      setPromptOverrides(
        listResult.isSuperAdmin && listResult.promptOverrides && typeof listResult.promptOverrides === 'object'
          ? listResult.promptOverrides as AiImagePromptOverrides
          : {}
      );
      setLoadError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Periksa sesi admin dan koneksi database.';
      setLoadError(message);
      showToast({ type: 'error', title: 'Gagal Memuat AI Image Tools', message });
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    queueMicrotask(() => { void load(); });
  }, [load]);

  const counts = useMemo(() => ({
    total: tools.length,
    active: tools.filter((item) => item.status === 'active').length,
    inactive: tools.filter((item) => isAiImageToolInactive(item.status)).length,
    permanently_deleted: tools.filter((item) => item.status === 'permanently_deleted').length,
  }), [tools]);
  const presentations = useMemo(() => new Map(tools.map((item) => [item.tool_id, getPresentation(item)])), [tools]);
  const editingToolCandidate = useMemo(
    () => (editingToolId ? tools.find((item) => item.tool_id === editingToolId) || null : null),
    [tools, editingToolId]
  );
  const editingTool = editingToolCandidate && canEditAiImagePrompt(editingToolCandidate, isSuperAdmin)
    ? editingToolCandidate
    : null;
  const editingPresentation = editingTool ? presentations.get(editingTool.tool_id) || null : null;

  const statusTools = useMemo(() => tools.filter((item) => {
    if (tab === 'all') return true;
    if (tab === 'active') return item.status === 'active';
    if (tab === 'inactive') return isAiImageToolInactive(item.status);
    return item.status === tab;
  }), [tools, tab]);
  const categoryCounts = useMemo(() => {
    const result: Record<string, number> = {};
    CATEGORIES.forEach((item) => { result[item] = 0; });
    statusTools.forEach((tool) => {
      const item = presentations.get(tool.tool_id);
      if (item && Object.prototype.hasOwnProperty.call(result, item.category)) result[item.category] += 1;
    });
    return result;
  }, [statusTools, presentations]);
  const visibleTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return statusTools.filter((item) => {
      const display = presentations.get(item.tool_id);
      return Boolean(display) && (category === 'All' || display!.category === category) && (!q || display!.searchText.includes(q));
    });
  }, [statusTools, presentations, category, query]);
  const selectableVisibleTools = visibleTools.filter((item) => item.status !== 'permanently_deleted');
  const selectedVisible = selectableVisibleTools.filter((item) => selectedIds.has(item.tool_id));
  const bulkTargets = getAiImageBulkTargets(selectedVisible, isSuperAdmin);
  const allVisibleSelected = selectableVisibleTools.length > 0 && selectableVisibleTools.every((item) => selectedIds.has(item.tool_id));
  const hasActiveFilter = query.trim() !== '' || category !== 'All';

  const clearSelection = () => setSelectedIds(new Set());
  const changeTab = (next: ViewTab) => { setTab(next); clearSelection(); };
  const changeCategory = (next: string) => { setCategory(next); clearSelection(); };
  const changeQuery = (next: string) => { setQuery(next); clearSelection(); };
  const resetFilters = () => { setQuery(''); setCategory('All'); clearSelection(); };

  const toggleSelection = (id: string) => setSelectedIds((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const selectVisible = () => setSelectedIds((current) => {
    const next = new Set(current);
    if (allVisibleSelected) selectableVisibleTools.forEach((item) => next.delete(item.tool_id));
    else selectableVisibleTools.forEach((item) => next.add(item.tool_id));
    return next;
  });

  const deleteConfirm = (items: ToolRow[]) => {
    const labels = items.slice(0, 5).map((item) => item.tool_name).join(', ');
    const extra = items.length > 5 ? ' dan ' + (items.length - 5) + ' tool lainnya' : '';
    return 'Hapus permanen ' + items.length + ' tool: ' + labels + extra
      + '?\n\nTindakan ini tidak dapat dibatalkan. Klaim Copy Prompt khusus tool akan dihapus. Riwayat audit, transaksi kredit, dan aset gambar tetap disimpan. Studio sistem yang dilindungi tidak ikut dihapus.';
  };

  const perform = async (action: string, payload: Record<string, unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const result = await requestAdminApi('', 'POST', { action, ...payload });
      const feedback = summarizeAiImageAction(action, result as AiImageAdminActionResult);
      showToast(feedback);

      const succeededIds = new Set<string>();
      if (Array.isArray(result.updated)) {
        result.updated.forEach((item: { tool_id?: string }) => { if (item?.tool_id) succeededIds.add(item.tool_id); });
      }
      if (typeof result.tool?.tool_id === 'string') succeededIds.add(result.tool.tool_id);
      if (succeededIds.size > 0) {
        setSelectedIds((current) => new Set([...current].filter((id) => !succeededIds.has(id))));
      } else if (!action.includes('_bulk_') && feedback.type === 'success') {
        clearSelection();
      }
      await load(false);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Aksi Gagal',
        message: error instanceof Error ? error.message : 'Tidak dapat menyelesaikan perubahan.',
      });
    } finally { setBusy(false); }
  };

  const permanentDeleteOne = (tool: ToolRow) => {
    if (!canPermanentlyDeleteAiImageTool(tool, isSuperAdmin)) return;
    void perform('ai_image_tools_permanent_delete', { toolId: tool.tool_id }, deleteConfirm([tool]));
  };

  const savePromptOverride = async (toolId: string, blocks: AiImagePromptBlocks): Promise<AiImagePromptBlocks> => {
    try {
      const result = await requestAdminApi('', 'POST', { action: 'ai_image_tools_save_prompt', toolId, prompt: blocks });
      const saved = result.promptOverride as AiImagePromptBlocks | undefined;
      if (!saved || typeof saved !== 'object') throw new Error('Server tidak mengembalikan prompt yang tersimpan.');
      setPromptOverrides((current) => ({ ...current, [toolId]: saved }));
      showToast({
        type: 'success',
        title: 'Prompt Default Disimpan',
        message: 'Berlaku untuk semua varian tool ini pada permintaan berikutnya.',
      });
      return saved;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Prompt default gagal disimpan.';
      showToast({ type: 'error', title: 'Gagal Menyimpan Prompt', message });
      throw error;
    }
  };

  const resetPromptOverride = async (toolId: string): Promise<void> => {
    try {
      await requestAdminApi('', 'POST', { action: 'ai_image_tools_reset_prompt', toolId });
      setPromptOverrides((current) => {
        const next = { ...current };
        delete next[toolId];
        return next;
      });
      showToast({
        type: 'success',
        title: 'Prompt Dikembalikan ke Default',
        message: 'Tool ini memakai prompt bawaan dari kode pada permintaan berikutnya.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Prompt default gagal dikembalikan ke bawaan.';
      showToast({ type: 'error', title: 'Gagal Mereset Prompt', message });
      throw error;
    }
  };

  const renderActionButtons = (tool: ToolRow) => {
    const buttons: React.ReactNode[] = [];
    if (canEditAiImagePrompt(tool, isSuperAdmin)) {
      buttons.push(
        <button key="edit-prompt" type="button" disabled={busy} onClick={() => setEditingToolId(tool.tool_id)} className={ACTION_ACCENT}>
          <PencilLine className="h-3.5 w-3.5" aria-hidden="true" /> Edit Prompt
        </button>
      );
    }
    if (tool.status === 'active') {
      buttons.push(
        <button key="deactivate" type="button" disabled={busy} onClick={() => void perform('ai_image_tools_change_status', { toolId: tool.tool_id, status: 'inactive' })} className={ACTION_NEUTRAL}>
          <Power className="h-3.5 w-3.5" aria-hidden="true" /> Nonaktifkan
        </button>
      );
    }
    if (isAiImageToolInactive(tool.status)) {
      buttons.push(
        <button key="activate" type="button" disabled={busy} onClick={() => void perform('ai_image_tools_change_status', { toolId: tool.tool_id, status: 'active' })} className={ACTION_POSITIVE}>
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Aktifkan
        </button>
      );
    }
    if (canPermanentlyDeleteAiImageTool(tool, isSuperAdmin)) {
      buttons.push(
        <button key="permanent" type="button" disabled={busy} onClick={() => permanentDeleteOne(tool)} className={ACTION_PERMANENT}>
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Hapus permanen
        </button>
      );
    }
    if (buttons.length) return <div className="flex flex-wrap gap-2 lg:shrink-0 lg:justify-end">{buttons}</div>;
    if (tool.status === 'permanently_deleted') {
      return <p className="text-[11px] leading-relaxed text-zinc-500 lg:max-w-44 lg:text-right">Tidak dapat dipulihkan. Riwayat tetap tersimpan.</p>;
    }
    return null;
  };

  const renderRow = (tool: ToolRow) => {
    const item = presentations.get(tool.tool_id);
    if (!item) return null;
    const catMeta = getAiImageCategoryMeta(item.category);
    return (
      <div key={tool.tool_id} className="flex flex-col gap-3 p-4 transition-colors hover:bg-white/[0.025] lg:flex-row lg:items-center lg:justify-between lg:gap-5">
        <div className="flex min-w-0 items-start gap-3">
          <input
            type="checkbox"
            aria-label={'Pilih ' + item.title + ' (' + tool.tool_id + ')'}
            checked={selectedIds.has(tool.tool_id)}
            onChange={() => toggleSelection(tool.tool_id)}
            disabled={busy || tool.status === 'permanently_deleted'}
            className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-amber-500 disabled:cursor-not-allowed disabled:opacity-40"
          />
          <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-black/40 sm:h-[72px] sm:w-28">
            <img
              src={item.preview}
              alt=""
              width={112}
              height={72}
              loading="lazy"
              onError={(event) => {
                if (event.currentTarget.dataset.fallbackApplied === 'true') return;
                event.currentTarget.dataset.fallbackApplied = 'true';
                event.currentTarget.src = item.fallback;
              }}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="mr-1 text-sm font-semibold leading-snug text-zinc-100">{item.title}</h3>
              <span className={'rounded-md border px-2 py-0.5 text-[10px] font-semibold ' + statusBadgeClass(tool.status)}>{statusLabel(tool.status)}</span>
              {promptOverrides[tool.tool_id] && (
                <span className="rounded-md border border-amber-400/20 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">Prompt kustom</span>
              )}
              {tool.tool_type === 'studio' && (
                <span className="rounded-md border border-violet-400/20 bg-violet-400/10 px-2 py-0.5 text-[10px] font-medium text-violet-200">Studio khusus</span>
              )}
              {tool.is_protected && (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/20 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Dilindungi
                </span>
              )}
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-400">{item.description}</p>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-zinc-500">
              <span className="font-medium text-zinc-400">{catMeta.labelId}</span>
              <span aria-hidden="true">·</span>
              <code className="break-all font-mono text-zinc-500">{tool.tool_id}</code>
            </p>
          </div>
        </div>
        {renderActionButtons(tool)}
      </div>
    );
  };

  const statCards: Array<{ label: string; value: number; icon: React.ReactNode; tone: string }> = [
    { label: 'Total terdaftar', value: counts.total, icon: <Layers className="h-4 w-4" />, tone: 'text-zinc-400' },
    { label: 'Aktif', value: counts.active, icon: <CheckCircle2 className="h-4 w-4" />, tone: 'text-emerald-300' },
    { label: 'Nonaktif', value: counts.inactive, icon: <Power className="h-4 w-4" />, tone: 'text-amber-300' },
    { label: 'Dihapus permanen', value: counts.permanently_deleted, icon: <XCircle className="h-4 w-4" />, tone: 'text-zinc-500' },
  ];

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-white/10 bg-[#111115] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-amber-300">
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase tracking-[0.16em]">AI Image Tools Management</span>
            </div>
            <h2 className="mt-2 font-display text-xl font-bold text-white">Kelola AI Image Tools</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-zinc-400">
              Atur tool yang tampil di katalog publik, sunting prompt default tool Nano Banana yang aktif, atau hapus permanen langsung dari daftar. Edit prompt dan penghapusan permanen hanya tersedia untuk Super Admin.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-zinc-300">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              Role: <strong className={isSuperAdmin ? 'text-amber-200' : 'text-white'}>{isSuperAdmin ? 'Super Admin' : 'Admin'}</strong>
            </span>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading || busy}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={'h-3.5 w-3.5 ' + (loading ? 'animate-spin' : '')} aria-hidden="true" /> Refresh
            </button>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {statCards.map((item) => (
            <div key={item.label} className="rounded-xl border border-white/5 bg-black/25 p-3">
              <div className="flex items-center justify-between gap-2 text-zinc-500">
                <span className="text-[10px] leading-tight">{item.label}</span>
                <span className={item.tone} aria-hidden="true">{item.icon}</span>
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-white">{item.value}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#111115]">
        <div className="flex gap-1 overflow-x-auto border-b border-white/5 bg-black/20 px-3 py-2 scrollbar-none" role="tablist" aria-label="Filter status AI Image Tools">
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => changeTab(item.id)}
                className={'inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 ' + (active ? 'border-amber-400/30 bg-amber-400/10 font-semibold text-amber-200' : 'border-transparent text-zinc-400 hover:bg-white/5 hover:text-zinc-100')}
              >
                {item.label}
                {item.id !== 'activity' && (
                  <span className={'rounded px-1.5 py-0.5 text-[10px] tabular-nums ' + (active ? 'bg-amber-400/15 text-amber-100' : 'bg-white/5 text-zinc-500')}>{item.id === 'all' ? counts.total : counts[item.id]}</span>
                )}
              </button>
            );
          })}
        </div>

        {tab === 'activity' ? (
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-white/5 px-4 py-3.5">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">Riwayat Aktivitas Admin</h3>
                <p className="mt-0.5 text-xs text-zinc-500">150 aktivitas terbaru terkait katalog AI Image Tools.</p>
              </div>
              <History className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
            </div>
            {loading ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-zinc-400"><Loader2 className="h-4 w-4 animate-spin" /> Memuat riwayat...</div>
            ) : loadError && tools.length === 0 ? (
              <div className="p-10 text-center text-sm text-rose-200">{loadError}</div>
            ) : activity.length === 0 ? (
              <div className="p-10 text-center text-sm text-zinc-500">Belum ada aktivitas.</div>
            ) : (
              <div className="divide-y divide-white/5">
                {activity.map((item) => (
                  <div key={item.id} className="flex flex-col gap-1.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-200">{actionLabel(item.action)} · {item.tool_name}</p>
                      <p className="mt-1 truncate font-mono text-[10px] text-zinc-500">{item.tool_id}</p>
                      <p className="mt-1 text-[10px] text-zinc-500">{item.actor_email || 'Admin via PIN'} · {item.actor_role}</p>
                    </div>
                    <time className="shrink-0 text-[10px] text-zinc-500">{formatDate(item.created_at)}</time>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="flex flex-col gap-3 border-b border-white/5 p-4 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
                <input
                  value={query}
                  onChange={(event) => changeQuery(event.target.value)}
                  placeholder="Cari nama tool, ID, atau kategori..."
                  aria-label="Cari AI Image Tools"
                  className="w-full rounded-xl border border-white/10 bg-[#0b0b0e] py-2.5 pl-10 pr-3 text-base text-zinc-100 outline-none transition-colors placeholder:text-zinc-600 focus:border-amber-400/60 sm:text-sm"
                />
              </div>
              <select
                value={category}
                onChange={(event) => changeCategory(event.target.value)}
                aria-label="Filter kategori AI Image Tools"
                className="w-full cursor-pointer rounded-xl border border-white/10 bg-[#0b0b0e] px-3 py-2.5 text-base text-zinc-200 outline-none transition-colors focus:border-amber-400/60 sm:w-64 sm:text-sm"
              >
                <option value="All">Semua kategori ({statusTools.length})</option>
                {CATEGORIES.map((name) => (
                  <option key={name} value={name}>{getAiImageCategoryMeta(name).labelId} ({categoryCounts[name] || 0})</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              {tab === 'permanently_deleted' ? (
                <span className="text-xs text-zinc-500">Tool yang dihapus permanen tidak dapat dipulihkan atau dipilih.</span>
              ) : (
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={selectVisible}
                    disabled={selectableVisibleTools.length === 0 || busy}
                    className="h-4 w-4 cursor-pointer accent-amber-500 disabled:cursor-not-allowed disabled:opacity-40"
                  />
                  Pilih semua yang dapat dikelola ({selectableVisibleTools.length})
                  <span className="text-zinc-500">· {selectedVisible.length} dipilih</span>
                </label>
              )}
              <p className="text-xs tabular-nums text-zinc-500">
                {query.trim() ? visibleTools.length + ' dari ' + statusTools.length + ' tools cocok' : 'Menampilkan ' + visibleTools.length + ' dari ' + statusTools.length + ' tools'}
              </p>
            </div>

            {selectedVisible.length > 0 && (
              <div className="mx-4 mb-3 flex flex-col gap-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-amber-100"><strong className="tabular-nums">{selectedVisible.length}</strong> tool dipilih</p>
                <div className="flex flex-wrap items-center gap-2">
                  {bulkTargets.deactivate.length > 0 && (
                    <button type="button" disabled={busy} onClick={() => void perform('ai_image_tools_bulk_change_status', { toolIds: bulkTargets.deactivate, status: 'inactive' })} className={ACTION_NEUTRAL}>
                      <Power className="h-3.5 w-3.5" aria-hidden="true" /> Nonaktifkan ({bulkTargets.deactivate.length})
                    </button>
                  )}
                  {bulkTargets.activate.length > 0 && (
                    <button type="button" disabled={busy} onClick={() => void perform('ai_image_tools_bulk_change_status', { toolIds: bulkTargets.activate, status: 'active' })} className={ACTION_POSITIVE}>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Aktifkan ({bulkTargets.activate.length})
                    </button>
                  )}
                  {isSuperAdmin && bulkTargets.permanentDelete.length > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        const targets = selectedVisible.filter((item) => bulkTargets.permanentDelete.includes(item.tool_id));
                        void perform('ai_image_tools_bulk_permanent_delete', { toolIds: bulkTargets.permanentDelete }, deleteConfirm(targets));
                      }}
                      className={ACTION_PERMANENT}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Hapus permanen ({bulkTargets.permanentDelete.length})
                    </button>
                  )}
                  <button type="button" onClick={clearSelection} className={ACTION_QUIET}>Batalkan pilihan</button>
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center gap-2 border-t border-white/5 p-10 text-sm text-zinc-400"><Loader2 className="h-4 w-4 animate-spin" /> Memuat katalog...</div>
            ) : loadError && tools.length === 0 ? (
              <div className="flex flex-col items-center gap-3 border-t border-white/5 p-10 text-center">
                <AlertTriangle className="h-5 w-5 text-rose-300" aria-hidden="true" />
                <p className="max-w-md text-sm text-rose-200">{loadError}</p>
                <button type="button" onClick={() => void load()} className={ACTION_NEUTRAL}><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Coba Lagi</button>
              </div>
            ) : visibleTools.length === 0 ? (
              <div className="flex flex-col items-center gap-3 border-t border-white/5 p-10 text-center text-sm text-zinc-500">
                <span>{hasActiveFilter ? 'Tidak ada tool yang cocok dengan filter ini.' : 'Belum ada tool pada status ini.'}</span>
                {hasActiveFilter && <button type="button" onClick={resetFilters} className={ACTION_NEUTRAL}>Bersihkan filter</button>}
              </div>
            ) : (
              <div className="divide-y divide-white/5 border-t border-white/5">{visibleTools.map(renderRow)}</div>
            )}
          </div>
        )}
      </section>

      <p className="flex items-start gap-2 rounded-xl border border-white/5 bg-[#111115] px-4 py-3 text-[11px] leading-relaxed text-zinc-400">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
        <span>
          Hapus permanen langsung membersihkan tool dari katalog tanpa memindahkannya ke Trash. Tindakan ini hanya tersedia bagi Super Admin, tidak dapat dibatalkan, dan tidak berlaku untuk studio yang dilindungi. Klaim Copy Prompt tool dibersihkan; riwayat audit, transaksi kredit, dan aset gambar tetap disimpan.
        </span>
      </p>

      {editingTool && editingPresentation && (
        <AiImagePromptDrawer
          key={editingTool.tool_id}
          toolId={editingTool.tool_id}
          toolName={editingPresentation.title}
          categoryLabel={getAiImageCategoryMeta(editingPresentation.category).labelId}
          savedOverride={promptOverrides[editingTool.tool_id] || null}
          onClose={() => setEditingToolId(null)}
          onSave={savePromptOverride}
          onReset={resetPromptOverride}
        />
      )}

      {busy && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-white/10 bg-[#111115] px-4 py-3 text-xs text-zinc-200 shadow-2xl">
          <Loader2 className="h-4 w-4 animate-spin text-amber-300" aria-hidden="true" /> Memproses perubahan...
        </div>
      )}
    </div>
  );
};
