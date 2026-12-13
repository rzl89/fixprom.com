import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Filter,
  History,
  Image as ImageIcon,
  Layers,
  Loader2,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { getAdminAuthHeaders } from '@/stores/admin-store';
import { useToast } from '@/components/ui/toast';

type ToolStatus = 'active' | 'inactive' | 'trash' | 'permanently_deleted';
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
type ViewTab = 'active' | 'inactive' | 'trash' | 'activity';

const TAB_ITEMS: Array<{ id: ViewTab; label: string }> = [
  { id: 'active', label: 'Aktif' },
  { id: 'inactive', label: 'Nonaktif' },
  { id: 'trash', label: 'Trash' },
  { id: 'activity', label: 'Riwayat Aktivitas' },
];

async function requestAdminApi(path: string, method: 'GET' | 'POST' = 'GET', body?: Record<string, unknown>) {
  const headers = await getAdminAuthHeaders();
  const response = await fetch('/api/admin-users' + path, {
    method,
    headers,
    cache: 'no-store',
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.ok) {
    throw new Error(data?.message || data?.error || 'Permintaan pengelolaan AI Image Tools gagal.');
  }
  return data;
}

function formatDate(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

function statusLabel(status: ToolStatus) {
  if (status === 'active') return 'Aktif';
  if (status === 'inactive') return 'Nonaktif';
  if (status === 'trash') return 'Trash';
  return 'Dihapus permanen';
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

export const AiImageToolsManager: React.FC = () => {
  const { showToast } = useToast();
  const [tools, setTools] = useState<ToolRow[]>([]);
  const [activity, setActivity] = useState<ActivityRow[]>([]);
  const [role, setRole] = useState('admin');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [tab, setTab] = useState<ViewTab>('active');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(true);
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
      setRole(String(listResult.role || 'admin'));
      setIsSuperAdmin(Boolean(listResult.isSuperAdmin));
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal Memuat AI Image Tools',
        message: error instanceof Error ? error.message : 'Periksa sesi admin dan koneksi database.',
      });
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => ({
    active: tools.filter((tool) => tool.status === 'active').length,
    inactive: tools.filter((tool) => tool.status === 'inactive').length,
    trash: tools.filter((tool) => tool.status === 'trash').length,
    permanentlyDeleted: tools.filter((tool) => tool.status === 'permanently_deleted').length,
    total: tools.length,
  }), [tools]);

  const categories = useMemo(
    () => [...new Set(tools.filter((tool) => tool.status !== 'permanently_deleted').map((tool) => tool.category || 'Uncategorized'))].sort(),
    [tools]
  );

  const visibleTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter((tool) => {
      if (tool.status !== tab) return false;
      if (category !== 'all' && tool.category !== category) return false;
      if (!q) return true;
      return [tool.tool_name, tool.tool_id, tool.category, tool.tool_type].join(' ').toLowerCase().includes(q);
    });
  }, [tools, tab, category, query]);

  const toggleSelection = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectVisible = () => {
    setSelectedIds((current) => {
      const next = new Set(current);
      const allSelected = visibleTools.length > 0 && visibleTools.every((tool) => next.has(tool.tool_id));
      if (allSelected) visibleTools.forEach((tool) => next.delete(tool.tool_id));
      else visibleTools.forEach((tool) => next.add(tool.tool_id));
      return next;
    });
  };

  const perform = async (action: string, payload: Record<string, unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      const result = await requestAdminApi('', 'POST', { action, ...payload });
      if (Array.isArray(result.failed) && result.failed.length > 0) {
        showToast({
          type: 'warning',
          title: 'Sebagian perubahan berhasil',
          message: `${result.updated?.length || 0} berhasil, ${result.failed.length} gagal. Tool yang dilindungi atau tidak sesuai status perlu diperiksa.`,
        });
      } else {
        showToast({ type: 'success', title: 'Perubahan Tersimpan', message: 'Status katalog AI Image Tools berhasil diperbarui.' });
      }
      setSelectedIds(new Set());
      await load(false);
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Aksi Gagal',
        message: error instanceof Error ? error.message : 'Tidak dapat menyelesaikan perubahan.',
      });
    } finally {
      setBusy(false);
    }
  };

  const selectedVisibleTools = visibleTools.filter((tool) => selectedIds.has(tool.tool_id));
  const allVisibleSelected = visibleTools.length > 0 && visibleTools.every((tool) => selectedIds.has(tool.tool_id));

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-[#111115] p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-amber-300">
              <ImageIcon className="h-4 w-4" />
              <span className="text-[11px] font-bold uppercase tracking-[0.16em]">AI Image Tools Management</span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-white">Kelola AI Image Tools</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-zinc-400">
              Kelola visibilitas katalog tanpa mengubah alur kategori pengguna. Riwayat penggunaan dan gambar lama tetap dipertahankan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-zinc-300">
              Role: <strong className="text-white">{role === 'superadmin' ? 'Super Admin' : 'Admin'}</strong>
            </span>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading || busy}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Total terdaftar', value: counts.total, icon: <Layers className="h-4 w-4" /> },
            { label: 'Aktif', value: counts.active, icon: <CheckCircle2 className="h-4 w-4" /> },
            { label: 'Nonaktif', value: counts.inactive, icon: <Power className="h-4 w-4" /> },
            { label: 'Di Trash', value: counts.trash, icon: <Trash2 className="h-4 w-4" /> },
            { label: 'Dihapus permanen', value: counts.permanentlyDeleted, icon: <XCircle className="h-4 w-4" /> },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-white/5 bg-black/25 p-3">
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-[10px]">{item.label}</span>
                {item.icon}
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums text-white">{item.value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-2">
        {TAB_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => { setTab(item.id); setSelectedIds(new Set()); }}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${tab === item.id ? 'border-amber-400/40 bg-amber-400/10 text-amber-200' : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white'}`}
          >
            {item.label}
            {item.id !== 'activity' && <span className="ml-2 rounded bg-black/30 px-1.5 py-0.5 text-[10px]">{counts[item.id]}</span>}
          </button>
        ))}
      </div>

      {tab !== 'activity' ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari nama tool, ID, atau kategori..."
                className="w-full rounded-xl border border-white/10 bg-[#111115] py-3 pl-10 pr-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-amber-400/50"
              />
            </div>
            <div className="relative sm:w-64">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="w-full appearance-none rounded-xl border border-white/10 bg-[#111115] py-3 pl-10 pr-3 text-sm text-white outline-none focus:border-amber-400/50"
              >
                <option value="all">Semua kategori</option>
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#111115] p-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
              <input type="checkbox" checked={allVisibleSelected} onChange={selectVisible} disabled={visibleTools.length === 0 || busy} />
              Pilih semua yang terlihat ({visibleTools.length})
              <span className="text-zinc-500">· {selectedVisibleTools.length} dipilih</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {tab === 'active' && (
                <>
                  <button type="button" disabled={!selectedVisibleTools.length || busy} onClick={() => void perform('ai_image_tools_bulk_change_status', { toolIds: selectedVisibleTools.map((item) => item.tool_id), status: 'inactive' })} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-zinc-200 hover:bg-white/10 disabled:opacity-40">Nonaktifkan</button>
                  <button type="button" disabled={!selectedVisibleTools.length || busy} onClick={() => void perform('ai_image_tools_bulk_change_status', { toolIds: selectedVisibleTools.map((item) => item.tool_id), status: 'trash' }, 'Pindahkan tool terpilih ke Trash? Tool tidak lagi tampil di katalog pengguna.')} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 disabled:opacity-40">Pindahkan ke Trash</button>
                </>
              )}
              {tab === 'inactive' && (
                <>
                  <button type="button" disabled={!selectedVisibleTools.length || busy} onClick={() => void perform('ai_image_tools_bulk_change_status', { toolIds: selectedVisibleTools.map((item) => item.tool_id), status: 'active' })} className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 disabled:opacity-40">Aktifkan</button>
                  <button type="button" disabled={!selectedVisibleTools.length || busy} onClick={() => void perform('ai_image_tools_bulk_change_status', { toolIds: selectedVisibleTools.map((item) => item.tool_id), status: 'trash' }, 'Pindahkan tool terpilih ke Trash?')} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 disabled:opacity-40">Pindahkan ke Trash</button>
                </>
              )}
              {tab === 'trash' && (
                <>
                  <button type="button" disabled={!selectedVisibleTools.length || busy} onClick={() => void perform('ai_image_tools_bulk_restore', { toolIds: selectedVisibleTools.map((item) => item.tool_id) })} className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 disabled:opacity-40">Pulihkan</button>
                  {isSuperAdmin && <button type="button" disabled={!selectedVisibleTools.some((item) => !item.is_protected) || busy} onClick={() => void perform('ai_image_tools_bulk_permanent_delete', { toolIds: selectedVisibleTools.filter((item) => !item.is_protected).map((item) => item.tool_id) }, 'Hapus permanen semua tool terpilih yang tidak dilindungi? Tindakan ini tidak dapat dibatalkan.')} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-200 disabled:opacity-40">Hapus permanen</button>}
                </>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111115]">
            {loading ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-zinc-400"><Loader2 className="h-4 w-4 animate-spin" /> Memuat katalog...</div>
            ) : visibleTools.length === 0 ? (
              <div className="p-10 text-center text-sm text-zinc-500">Tidak ada tool pada filter ini.</div>
            ) : (
              <div className="divide-y divide-white/5">
                {visibleTools.map((tool) => (
                  <div key={tool.tool_id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <input type="checkbox" checked={selectedIds.has(tool.tool_id)} onChange={() => toggleSelection(tool.tool_id)} disabled={busy} className="mt-1" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-white">{tool.tool_name}</p>
                          {tool.tool_type === 'studio' ? <span className="rounded bg-violet-400/10 px-2 py-0.5 text-[10px] text-violet-200">Studio khusus</span> : <span className="rounded bg-sky-400/10 px-2 py-0.5 text-[10px] text-sky-200">Nano Banana</span>}
                          {tool.is_protected && <span className="inline-flex items-center gap-1 rounded bg-amber-400/10 px-2 py-0.5 text-[10px] text-amber-200"><ShieldCheck className="h-3 w-3" /> Dilindungi</span>}
                        </div>
                        <p className="mt-1 truncate font-mono text-[10px] text-zinc-500">{tool.tool_id}</p>
                        <p className="mt-1 text-xs text-zinc-400">{tool.category} · {statusLabel(tool.status)}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 pl-7 lg:pl-0">
                      {tab === 'active' && (
                        <>
                          <button type="button" disabled={busy} onClick={() => void perform('ai_image_tools_change_status', { toolId: tool.tool_id, status: 'inactive' })} className="rounded-lg border border-white/10 px-3 py-2 text-[11px] text-zinc-300 hover:bg-white/5 disabled:opacity-40">Nonaktifkan</button>
                          <button type="button" disabled={busy} onClick={() => void perform('ai_image_tools_change_status', { toolId: tool.tool_id, status: 'trash' }, `Pindahkan "${tool.tool_name}" ke Trash?`)} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200 disabled:opacity-40">Hapus</button>
                        </>
                      )}
                      {tab === 'inactive' && (
                        <>
                          <button type="button" disabled={busy} onClick={() => void perform('ai_image_tools_change_status', { toolId: tool.tool_id, status: 'active' })} className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200 disabled:opacity-40">Aktifkan</button>
                          <button type="button" disabled={busy} onClick={() => void perform('ai_image_tools_change_status', { toolId: tool.tool_id, status: 'trash' }, `Pindahkan "${tool.tool_name}" ke Trash?`)} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200 disabled:opacity-40">Hapus</button>
                        </>
                      )}
                      {tab === 'trash' && (
                        <>
                          <button type="button" disabled={busy} onClick={() => void perform('ai_image_tools_restore', { toolId: tool.tool_id })} className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200 disabled:opacity-40"><RotateCcw className="mr-1 inline h-3 w-3" /> Pulihkan</button>
                          {isSuperAdmin && !tool.is_protected && <button type="button" disabled={busy} onClick={() => void perform('ai_image_tools_permanent_delete', { toolId: tool.tool_id }, `Hapus permanen "${tool.tool_name}" dari katalog? Tindakan ini tidak dapat dibatalkan. Riwayat dan gambar lama tetap disimpan.`)} className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200 disabled:opacity-40">Hapus permanen</button>}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-500">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            Hapus memindahkan tool ke Trash, bukan menghapus gambar atau riwayat. Tiga studio sistem utama dilindungi dari penghapusan permanen.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111115]">
          <div className="flex items-center justify-between border-b border-white/5 p-4">
            <div><h3 className="text-sm font-semibold text-white">Riwayat Aktivitas Admin</h3><p className="mt-1 text-xs text-zinc-500">150 aktivitas terbaru terkait katalog AI Image Tools.</p></div>
            <History className="h-4 w-4 text-zinc-500" />
          </div>
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-10 text-sm text-zinc-400"><Loader2 className="h-4 w-4 animate-spin" /> Memuat riwayat...</div>
          ) : activity.length === 0 ? (
            <div className="p-10 text-center text-sm text-zinc-500">Belum ada aktivitas.</div>
          ) : (
            <div className="divide-y divide-white/5">
              {activity.map((item) => (
                <div key={item.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-200">{actionLabel(item.action)} · {item.tool_name}</p>
                    <p className="mt-1 truncate font-mono text-[10px] text-zinc-500">{item.tool_id}</p>
                    <p className="mt-1 text-[10px] text-zinc-500">{item.actor_email || 'Admin via PIN'} · {item.actor_role}</p>
                  </div>
                  <time className="text-[10px] text-zinc-500">{formatDate(item.created_at)}</time>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {busy && <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-white/10 bg-[#111115] px-4 py-3 text-xs text-zinc-200 shadow-2xl"><Loader2 className="h-4 w-4 animate-spin" /> Menyimpan perubahan...</div>}
    </div>
  );
};
