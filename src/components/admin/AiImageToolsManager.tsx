import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronRight, History, Image as ImageIcon, Layers, Loader2, Power, RefreshCw, RotateCcw, Search, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import { NANO_BANANA_CATALOG_STATS, NANO_BANANA_TOOLS } from '@/data/nano-banana-tools.mjs';
import { getAiImageCategoryMeta, getAiImageToolDisplay, getAiImageToolPreview } from '@/data/ai-image-tools-meta';
import { getAdminAuthHeaders } from '@/stores/admin-store';
import { useToast } from '@/components/ui/toast';

type ToolStatus = 'active' | 'inactive' | 'trash' | 'permanently_deleted';
type ViewTab = 'all' | ToolStatus | 'activity';
type ToolRow = { tool_id: string; tool_name: string; tool_type: 'nano_banana' | 'studio'; category: string; status: ToolStatus; is_protected: boolean; created_at?: string; updated_at?: string; deleted_at?: string | null };
type ActivityRow = { id: number; tool_id: string; tool_name: string; action: string; actor_email?: string | null; actor_role: string; details?: Record<string, unknown>; created_at: string };
type NanoTool = { id: string; title: string; description: string; category: string; inputMode?: 'image_required' | 'image_optional' | 'text_only'; inputSlots?: Array<{ id: string; required?: boolean }>; variants?: Array<{ id: string }> };
type Presentation = { title: string; description: string; output: string; bestFor: string; inputBadge: { label: string; kind: 'required' | 'optional' | 'text' }; preview: string; fallback: string; category: string; searchText: string };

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
  { id: 'all', label: 'Semua' }, { id: 'active', label: 'Aktif' }, { id: 'inactive', label: 'Nonaktif' },
  { id: 'trash', label: 'Trash' }, { id: 'permanently_deleted', label: 'Dihapus Permanen' }, { id: 'activity', label: 'Riwayat Aktivitas' },
];

async function requestAdminApi(path: string, method: 'GET' | 'POST' = 'GET', body?: Record<string, unknown>) {
  const headers = await getAdminAuthHeaders();
  const response = await fetch('/api/admin-users' + path, { method, headers, cache: 'no-store', ...(body ? { body: JSON.stringify(body) } : {}) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.ok) throw new Error(data?.message || data?.error || 'Permintaan pengelolaan AI Image Tools gagal.');
  return data;
}
function statusLabel(status: ToolStatus) { return status === 'active' ? 'Aktif' : status === 'inactive' ? 'Nonaktif' : status === 'trash' ? 'Trash' : 'Dihapus permanen'; }
function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}
function actionLabel(action: string) {
  const labels: Record<string, string> = { activate: 'Mengaktifkan', deactivate: 'Menonaktifkan', move_to_trash: 'Memindahkan ke Trash', restore: 'Memulihkan dari Trash', permanent_delete: 'Menghapus permanen' };
  return labels[action] || action.replace(/_/g, ' ');
}
function getPresentation(tool: ToolRow): Presentation {
  const nano = NANO_BY_ID.get(tool.tool_id);
  if (nano) {
    const display = getAiImageToolDisplay(nano, 'id');
    const preview = getAiImageToolPreview(nano.id, nano.category);
    const category = nano.category || 'Photography';
    return {
      title: display.title, description: display.description, output: display.outputSummary, bestFor: display.bestFor,
      inputBadge: display.inputBadge, preview: preview.url, fallback: preview.fallbackUrl, category,
      searchText: [tool.tool_name, tool.tool_id, tool.category, category, display.functionBadge, display.title, display.description, display.outputSummary, display.bestFor].join(' ').toLowerCase(),
    };
  }
  const studio = STUDIOS[tool.tool_id];
  if (studio) return { ...studio, searchText: [tool.tool_name, tool.tool_id, tool.category, studio.category, studio.title, studio.description, studio.output, studio.bestFor].join(' ').toLowerCase() };
  const meta = getAiImageCategoryMeta(tool.category || 'Photography');
  return { title: tool.tool_name, description: 'Studio AI Image Tool Fixprom.', output: 'Hasil visual mengikuti konfigurasi studio terkait.', bestFor: '', inputBadge: { label: 'Studio khusus', kind: 'required' }, preview: meta.previewImage, fallback: '/previews/ai-image-tools/photography.jpg', category: tool.category || 'Photography', searchText: [tool.tool_name, tool.tool_id, tool.category, tool.tool_type].join(' ').toLowerCase() };
}

export const AiImageToolsManager: React.FC = () => {
  const { showToast } = useToast();
  const [tools, setTools] = useState<ToolRow[]>([]);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [role, setRole] = useState('admin');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [tab, setTab] = useState<ViewTab>('all');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [listResult, activityResult] = await Promise.all([requestAdminApi('?action=ai_image_tools_list'), requestAdminApi('?action=ai_image_tools_activity')]);
      setTools(Array.isArray(listResult.tools) ? listResult.tools : []);
      setActivity(Array.isArray(activityResult.activity) ? activityResult.activity : []);
      setRole(String(listResult.role || 'admin'));
      setIsSuperAdmin(Boolean(listResult.isSuperAdmin));
    } catch (error) {
      showToast({ type: 'error', title: 'Gagal Memuat AI Image Tools', message: error instanceof Error ? error.message : 'Periksa sesi admin dan koneksi database.' });
    } finally { if (showSpinner) setLoading(false); }
  }, [showToast]);
  useEffect(() => { void load(); }, [load]);

  const counts = useMemo(() => ({
    total: tools.length, active: tools.filter((item) => item.status === 'active').length,
    inactive: tools.filter((item) => item.status === 'inactive').length,
    trash: tools.filter((item) => item.status === 'trash').length,
    permanently_deleted: tools.filter((item) => item.status === 'permanently_deleted').length,
  }), [tools]);
  const presentations = useMemo(() => new Map(tools.map((item) => [item.tool_id, getPresentation(item)])), [tools]);
  const statusTools = useMemo(() => tools.filter((item) => tab === 'all' || item.status === tab), [tools, tab]);
  const categoryCounts = useMemo(() => {
    const result: Record<string, number> = {};
    CATEGORIES.forEach((item) => { result[item] = 0; });
    statusTools.forEach((tool) => { const item = presentations.get(tool.tool_id); if (item && Object.prototype.hasOwnProperty.call(result, item.category)) result[item.category] += 1; });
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
  const selectedDeletable = selectedVisible.filter((item) => !item.is_protected);
  const allVisibleSelected = selectableVisibleTools.length > 0 && selectableVisibleTools.every((item) => selectedIds.has(item.tool_id));
  const requiredCount = visibleTools.filter((item) => presentations.get(item.tool_id)?.inputBadge.kind === 'required').length;
  const optionalCount = visibleTools.filter((item) => presentations.get(item.tool_id)?.inputBadge.kind === 'optional').length;

  const toggleSelection = (id: string) => setSelectedIds((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const selectVisible = () => setSelectedIds((current) => {
    const next = new Set(current);
    if (allVisibleSelected) selectableVisibleTools.forEach((item) => next.delete(item.tool_id));
    else selectableVisibleTools.forEach((item) => next.add(item.tool_id));
    return next;
  });
  const deleteConfirm = (items: ToolRow[]) => {
    const labels = items.slice(0, 5).map((item) => item.tool_name).join(', ');
    const extra = items.length > 5 ? ' dan ' + (items.length - 5) + ' tool lainnya' : '';
    return 'Hapus permanen ' + items.length + ' tool: ' + labels + extra + '?\n\nTindakan ini tidak dapat dibatalkan. Klaim Copy Prompt khusus tool akan dihapus. Riwayat audit dan transaksi kredit tetap disimpan. Studio sistem yang dilindungi tidak ikut dihapus.';
  };
  const perform = async (action: string, payload: Record<string, unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const result = await requestAdminApi('', 'POST', { action, ...payload });
      if (Array.isArray(result.failed) && result.failed.length) {
        showToast({ type: 'warning', title: 'Sebagian perubahan berhasil', message: (result.updated?.length || 0) + ' berhasil, ' + result.failed.length + ' gagal. Periksa kembali daftar tool.' });
      } else {
        const deletedRows = Number(result.tool?.deletedPromptCopyRows || 0);
        showToast({ type: 'success', title: action.includes('permanent_delete') ? 'Tool Dihapus Permanen' : 'Perubahan Tersimpan', message: action.includes('permanent_delete') ? 'Data operasional tool dibersihkan. ' + deletedRows + ' catatan Copy Prompt dihapus; audit dan transaksi kredit tetap disimpan.' : 'Status katalog AI Image Tools berhasil diperbarui.' });
      }
      setSelectedIds(new Set());
      await load(false);
    } catch (error) {
      showToast({ type: 'error', title: 'Aksi Gagal', message: error instanceof Error ? error.message : 'Tidak dapat menyelesaikan perubahan.' });
    } finally { setBusy(false); }
  };
  const permanentDeleteOne = (tool: ToolRow) => {
    if (!isSuperAdmin || tool.is_protected) return;
    void perform('ai_image_tools_permanent_delete', { toolId: tool.tool_id }, deleteConfirm([tool]));
  };

  const renderCard = (tool: ToolRow) => {
    const item = presentations.get(tool.tool_id);
    if (!item) return null;
    const catMeta = getAiImageCategoryMeta(item.category);
    const buttons: React.ReactNode[] = [];
    if (tool.status === 'active') {
      buttons.push(<button key="off" type="button" disabled={busy} onClick={() => void perform('ai_image_tools_change_status', { toolId: tool.tool_id, status: 'inactive' })} className="rounded-lg border border-paper-line bg-white px-3 py-2 text-[11px] font-semibold text-ink-secondary hover:border-ink/35 disabled:opacity-40"><Power className="mr-1 inline h-3.5 w-3.5" /> Nonaktifkan</button>);
      buttons.push(<button key="delete" type="button" disabled={busy || (isSuperAdmin && tool.is_protected)} onClick={() => isSuperAdmin ? permanentDeleteOne(tool) : void perform('ai_image_tools_change_status', { toolId: tool.tool_id, status: 'trash' }, 'Pindahkan "' + tool.tool_name + '" ke Trash?')} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[11px] font-semibold text-rose-700 disabled:opacity-40"><Trash2 className="mr-1 inline h-3.5 w-3.5" /> {isSuperAdmin ? 'Hapus permanen' : 'Hapus'}</button>);
    } else if (tool.status === 'inactive') {
      buttons.push(<button key="on" type="button" disabled={busy} onClick={() => void perform('ai_image_tools_change_status', { toolId: tool.tool_id, status: 'active' })} className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800 disabled:opacity-40"><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> Aktifkan</button>);
      buttons.push(<button key="delete" type="button" disabled={busy || (isSuperAdmin && tool.is_protected)} onClick={() => isSuperAdmin ? permanentDeleteOne(tool) : void perform('ai_image_tools_change_status', { toolId: tool.tool_id, status: 'trash' }, 'Pindahkan "' + tool.tool_name + '" ke Trash?')} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[11px] font-semibold text-rose-700 disabled:opacity-40"><Trash2 className="mr-1 inline h-3.5 w-3.5" /> {isSuperAdmin ? 'Hapus permanen' : 'Hapus'}</button>);
    } else if (tool.status === 'trash') {
      buttons.push(<button key="restore" type="button" disabled={busy} onClick={() => void perform('ai_image_tools_restore', { toolId: tool.tool_id })} className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-800 disabled:opacity-40"><RotateCcw className="mr-1 inline h-3.5 w-3.5" /> Pulihkan</button>);
      if (isSuperAdmin && !tool.is_protected) buttons.push(<button key="delete" type="button" disabled={busy} onClick={() => permanentDeleteOne(tool)} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[11px] font-semibold text-rose-700 disabled:opacity-40"><Trash2 className="mr-1 inline h-3.5 w-3.5" /> Hapus permanen</button>);
    }

    return <div key={tool.tool_id} className="min-w-0 space-y-2">
      <div className="overflow-hidden rounded-xl border border-paper-line bg-white">
        <div className="relative aspect-video w-full overflow-hidden border-b border-paper-line bg-paper-subtle">
          <img src={item.preview} alt={item.title} loading="lazy" onError={(event) => {
            if (event.currentTarget.dataset.fallbackApplied === 'true') return;
            event.currentTarget.dataset.fallbackApplied = 'true'; event.currentTarget.src = item.fallback;
          }} className="h-full w-full object-cover transition-transform duration-500" />
          <span className={'absolute left-2.5 top-2.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold ' + (item.inputBadge.kind === 'required' ? 'border-paper-line bg-white/95 text-ink' : item.inputBadge.kind === 'optional' ? 'border-emerald-200 bg-emerald-50/95 text-emerald-900' : 'border-cinema-accent/20 bg-cinema-accent/10 text-cinema-accent')}>{item.inputBadge.label}</span>
          {tool.tool_type === 'studio' && <span className="absolute right-2.5 top-2.5 rounded-md bg-ink/85 px-2 py-0.5 text-[10px] font-semibold text-paper">Studio khusus</span>}
          {tool.is_protected && <span className="absolute bottom-2.5 left-2.5 rounded-md border border-amber-200 bg-amber-50/95 px-2 py-0.5 text-[10px] font-semibold text-amber-900">Dilindungi</span>}
        </div>
        <div className="space-y-2 p-4">
          <h3 className="font-display text-sm font-bold text-ink">{item.title}</h3>
          <p className="text-xs leading-relaxed text-ink-secondary">{item.description}</p>
          <div className="space-y-1 border-t border-paper-line/80 pt-1.5 text-[11px] leading-snug">
            <div><strong className="text-emerald-800">Hasil akhir: </strong>{item.output}</div>
            {item.bestFor && <div className="text-ink-secondary"><strong className="text-ink">Cocok untuk: </strong>{item.bestFor}</div>}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-paper-line bg-[#fbf7f2] px-4 py-2.5">
          <span className="text-xs font-medium text-ink-secondary">{catMeta.labelId}</span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-cinema-accent">Gunakan tool <ChevronRight className="h-3.5 w-3.5" /></span>
        </div>
      </div>
      <div className="flex flex-col gap-2 rounded-xl border border-paper-line bg-white p-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <input type="checkbox" aria-label={'Pilih ' + item.title} checked={selectedIds.has(tool.tool_id)} onChange={() => toggleSelection(tool.tool_id)} disabled={busy || tool.status === 'permanently_deleted'} className="h-4 w-4 accent-amber-600" />
          <span className={'rounded-md px-2 py-0.5 text-[10px] font-semibold ' + (tool.status === 'active' ? 'bg-emerald-50 text-emerald-800' : tool.status === 'inactive' ? 'bg-amber-50 text-amber-800' : tool.status === 'trash' ? 'bg-rose-50 text-rose-800' : 'bg-zinc-100 text-zinc-600')}>{statusLabel(tool.status)}</span>
          <span className="truncate font-mono text-[10px] text-zinc-500">{tool.tool_id}</span>
        </div>
        {buttons.length ? <div className="flex flex-wrap gap-2">{buttons}</div> : <p className="text-[11px] text-zinc-500">Tool sudah dihapus permanen dan tidak dapat dipulihkan.</p>}
      </div>
    </div>;
  };

  return <div className="space-y-5">
    <section className="space-y-5">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-cinema-accent">AI Image Tools · 6 Kategori Visual</div>
            <h2 className="mt-1 font-display text-xl font-bold text-ink">Kelola AI Image Tools</h2>
            <p className="mt-1 max-w-2xl text-sm text-ink-secondary">Tampilan katalog dan preview menggunakan sumber yang sama dengan halaman publik. Fungsi administrasi diletakkan terpisah dari kartu katalog.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-paper-line bg-white px-3 py-2 text-xs text-ink-muted">Role: <strong className="text-ink">{role === 'superadmin' ? 'Super Admin' : 'Admin'}</strong></span>
            <button type="button" onClick={() => void load()} disabled={loading || busy} className="inline-flex items-center gap-2 rounded-lg border border-paper-line bg-white px-3 py-2 text-xs font-semibold text-ink-secondary hover:border-ink/35 disabled:opacity-50"><RefreshCw className={'h-3.5 w-3.5 ' + (loading ? 'animate-spin' : '')} /> Refresh</button>
          </div>
        </div>
        <div className="rounded-lg border border-paper-line bg-white px-3 py-2 text-xs text-ink-muted"><strong className="text-ink">{visibleTools.length}</strong> tools terlihat · {requiredCount} wajib foto · {optionalCount} foto opsional · {counts.total} total terdaftar</div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {CATEGORIES.map((name) => {
            const meta = getAiImageCategoryMeta(name); const active = category === name;
            return <button key={name} type="button" onClick={() => setCategory(active ? 'All' : name)} aria-pressed={active} className={'group relative cursor-pointer overflow-hidden rounded-xl border bg-white text-left transition-colors duration-150 ' + (active ? 'border-ink ring-2 ring-ink/10' : 'border-paper-line hover:border-ink/35')}>
              <div className="relative h-36 w-full overflow-hidden border-b border-paper-line bg-paper-subtle">
                <img src={meta.previewImage} alt={meta.labelId} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-paper"><span>{meta.symbol}</span><span>{meta.badgeId}</span></div>
                <div className="absolute right-2.5 top-2.5 rounded-md border border-white/15 bg-ink/85 px-2.5 py-1 text-[11px] font-mono text-paper">{categoryCounts[name] || 0} tools</div>
              </div>
              <div className="space-y-1.5 p-3.5">
                <div className="flex items-center justify-between gap-2"><h3 className="font-display text-sm font-bold text-ink group-hover:text-cinema-accent">{meta.labelId}</h3><span className="shrink-0 text-xs font-semibold text-cinema-accent">{active ? 'Aktif ✓' : 'Filter →'}</span></div>
                <p className="line-clamp-2 text-xs leading-relaxed text-ink-secondary">{meta.summaryId}</p>
              </div>
            </button>;
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-paper-line pb-2">
        {TABS.map((item) => <button key={item.id} type="button" onClick={() => { setTab(item.id); setSelectedIds(new Set()); }} className={'rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ' + (tab === item.id ? 'border-ink bg-ink text-paper' : 'border-paper-line bg-white text-ink-secondary hover:border-ink/35 hover:text-ink')}>
          {item.label}{item.id !== 'activity' && <span className="ml-2 rounded bg-black/10 px-1.5 py-0.5 text-[10px]">{item.id === 'all' ? counts.total : counts[item.id]}</span>}
        </button>)}
      </div>

      {tab !== 'activity' ? <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari berdasarkan fungsi, kategori, atau nama… contoh: foto produk, karakter 3D, poster makanan" aria-label="Cari AI Image Tools" className="w-full rounded-xl border border-paper-line bg-white py-3 pl-10 pr-3 text-base text-ink outline-none placeholder:text-ink-muted focus:border-ink sm:text-sm" />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button type="button" onClick={() => setCategory('All')} aria-pressed={category === 'All'} className={'whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ' + (category === 'All' ? 'border-ink bg-ink text-paper font-semibold' : 'border-paper-line bg-white text-ink-secondary hover:border-ink/35 hover:text-ink')}>Semua Kategori ({statusTools.length})</button>
          {CATEGORIES.map((name) => {
            const meta = getAiImageCategoryMeta(name); const active = category === name;
            return <button key={name} type="button" onClick={() => setCategory(active ? 'All' : name)} aria-pressed={active} className={'whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ' + (active ? 'border-ink bg-ink text-paper font-semibold' : 'border-paper-line bg-white text-ink-secondary hover:border-ink/35 hover:text-ink')}>{meta.symbol} {meta.labelId} ({categoryCounts[name] || 0})</button>;
          })}
        </div>
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"><h3 className="font-display text-base font-bold text-ink">{category === 'All' ? 'Semua tools visual' : getAiImageCategoryMeta(category).labelId}</h3><p className="text-xs tabular-nums text-ink-muted">{query.trim() ? visibleTools.length + ' dari ' + statusTools.length + ' tools cocok' : 'Menampilkan ' + visibleTools.length + ' dari ' + statusTools.length + ' tools'}</p></div>
        <div className="flex flex-col gap-3 rounded-xl border border-paper-line bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-secondary"><input type="checkbox" checked={allVisibleSelected} onChange={selectVisible} disabled={visibleTools.length === 0 || busy} className="accent-amber-600" /> Pilih semua yang dapat dikelola ({selectableVisibleTools.length}) <span className="text-ink-muted">· {selectedVisible.length} dipilih</span></label>
          <div className="flex flex-wrap gap-2">
            {(tab === 'active' || tab === 'all') && <button type="button" disabled={!selectedVisible.some((item) => item.status === 'active') || busy} onClick={() => void perform('ai_image_tools_bulk_change_status', { toolIds: selectedVisible.filter((item) => item.status === 'active').map((item) => item.tool_id), status: 'inactive' })} className="rounded-lg border border-paper-line bg-white px-3 py-2 text-xs font-semibold text-ink-secondary hover:border-ink/35 disabled:opacity-40">Nonaktifkan</button>}
            {(tab === 'inactive' || tab === 'all') && <button type="button" disabled={!selectedVisible.some((item) => item.status === 'inactive') || busy} onClick={() => void perform('ai_image_tools_bulk_change_status', { toolIds: selectedVisible.filter((item) => item.status === 'inactive').map((item) => item.tool_id), status: 'active' })} className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 disabled:opacity-40">Aktifkan</button>}
            {(tab === 'active' || tab === 'inactive' || tab === 'all') && <button type="button" disabled={!selectedVisible.some((item) => item.status === 'active' || item.status === 'inactive') || busy} onClick={() => void perform('ai_image_tools_bulk_change_status', { toolIds: selectedVisible.filter((item) => item.status === 'active' || item.status === 'inactive').map((item) => item.tool_id), status: 'trash' }, 'Pindahkan tool terpilih ke Trash? Tool tidak akan tampil di katalog publik.')} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-40">Pindahkan ke Trash</button>}
            {tab === 'trash' && <button type="button" disabled={!selectedVisible.length || busy} onClick={() => void perform('ai_image_tools_bulk_restore', { toolIds: selectedVisible.map((item) => item.tool_id) })} className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 disabled:opacity-40">Pulihkan</button>}
            {isSuperAdmin && tab !== 'permanently_deleted' && <button type="button" disabled={!selectedDeletable.length || busy} onClick={() => void perform('ai_image_tools_bulk_permanent_delete', { toolIds: selectedDeletable.map((item) => item.tool_id) }, deleteConfirm(selectedDeletable))} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-40"><Trash2 className="mr-1 inline h-3.5 w-3.5" /> Hapus permanen ({selectedDeletable.length})</button>}
          </div>
        </div>
        {loading ? <div className="flex items-center justify-center gap-2 rounded-xl border border-paper-line bg-white p-10 text-sm text-ink-secondary"><Loader2 className="h-4 w-4 animate-spin" /> Memuat katalog...</div>
          : visibleTools.length === 0 ? <div className="rounded-xl border border-dashed border-[#c7bfb0] bg-white p-10 text-center text-sm text-ink-secondary">Tidak ada tool yang cocok pada filter ini.</div>
            : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{visibleTools.map(renderCard)}</div>}
        <p className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-muted"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" /> Hapus permanen hanya tersedia untuk Super Admin terverifikasi. Data operasional dibersihkan, sedangkan penanda penghapusan dan riwayat audit disimpan agar tool tidak muncul atau dijalankan kembali.</p>
      </div> : <div className="overflow-hidden rounded-xl border border-paper-line bg-white">
        <div className="flex items-center justify-between border-b border-paper-line p-4"><div><h3 className="text-sm font-semibold text-ink">Riwayat Aktivitas Admin</h3><p className="mt-1 text-xs text-ink-muted">150 aktivitas terbaru terkait katalog AI Image Tools.</p></div><History className="h-4 w-4 text-ink-muted" /></div>
        {loading ? <div className="flex items-center justify-center gap-2 p-10 text-sm text-ink-secondary"><Loader2 className="h-4 w-4 animate-spin" /> Memuat riwayat...</div>
          : activity.length === 0 ? <div className="p-10 text-center text-sm text-ink-muted">Belum ada aktivitas.</div>
            : <div className="divide-y divide-paper-line">{activity.map((item) => <div key={item.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0"><p className="text-xs font-semibold text-ink">{actionLabel(item.action)} · {item.tool_name}</p><p className="mt-1 truncate font-mono text-[10px] text-ink-muted">{item.tool_id}</p><p className="mt-1 text-[10px] text-ink-muted">{item.actor_email || 'Admin via PIN'} · {item.actor_role}</p></div><time className="text-[10px] text-ink-muted">{formatDate(item.created_at)}</time>
            </div>)}</div>}
      </div>}
    </section>
    {busy && <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-paper-line bg-white px-4 py-3 text-xs text-ink shadow-2xl"><Loader2 className="h-4 w-4 animate-spin" /> Menyimpan perubahan...</div>}
  </div>;
};
