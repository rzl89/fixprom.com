import { adminIssues } from '@/lib/flowstoryboard/web-category-policy.mjs';
import React, { useEffect, useMemo, useState } from 'react';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { useAdminStore } from '@/stores/admin-store';
import { useTrendStore } from '@/stores/trend-store';
import {
  resolveCategoryWithOverrides,
} from '@/lib/flowstoryboard/category-prompt-registry.mjs';
import { DEFAULT_CATEGORY_PROMPTS } from '@/lib/flowstoryboard/category-defaults.mjs';
import type { CategoryPromptOverrides } from '@/types';
import { BentoTile, Button, Badge, Input } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import {
  Search,
  RotateCcw,
  Save,
  Copy,
  Check,
  Download,
  Eye,
  EyeOff,
  Trash2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

type EditableField =
  | 'creativeFramework'
  | 'hookStyle'
  | 'visualGuidance'
  | 'globalGuidance'
  | 'customDirective';

const EMPTY_OVERRIDES: CategoryPromptOverrides = { categories: {} };

export const CategoryPromptEditor: React.FC = () => {
  const { showToast } = useToast();
  const {
    settings,
    fetchCategoryPromptOverrides,
    saveCategoryPromptOverrides,
    resetCategoryPromptOverrides,
    optimizeCategoryPromptWithAi,
  } = useAdminStore();
  const { trends } = useTrendStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    CONTENT_CATEGORIES[0]?.id || 'kids-animation'
  );
  const [draftOverrides, setDraftOverrides] = useState<CategoryPromptOverrides>(
    () => settings.categoryPromptOverrides || EMPTY_OVERRIDES
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isOptimizingAi, setIsOptimizingAi] = useState(false);
  const [showDefaultPreview, setShowDefaultPreview] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    void fetchCategoryPromptOverrides().then((remote) => {
      setDraftOverrides(remote || EMPTY_OVERRIDES);
    });
  }, [fetchCategoryPromptOverrides]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CONTENT_CATEGORIES;
    return CONTENT_CATEGORIES.filter((cat) =>
      cat.name.toLowerCase().includes(q) ||
      cat.id.toLowerCase().includes(q) ||
      cat.group.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const activeCategoryRaw = useMemo(
    () => CONTENT_CATEGORIES.find((category) => category.id === selectedCategoryId) || CONTENT_CATEGORIES[0],
    [selectedCategoryId]
  );

  const activeCategoryResolved = useMemo(
    () => (resolveCategoryWithOverrides(activeCategoryRaw, draftOverrides) || activeCategoryRaw) as
      typeof activeCategoryRaw & { isCustomized?: boolean; disableBuiltinDirective?: boolean },
    [activeCategoryRaw, draftOverrides]
  );

  const activeCategoryLinkedTrends = useMemo(
    () => trends.filter((trend) =>
      Array.isArray(trend.categoryRelevance) &&
      trend.categoryRelevance.includes(activeCategoryRaw?.id || '')
    ),
    [trends, activeCategoryRaw?.id]
  );

  const customizedCategoriesCount = Object.keys(draftOverrides.categories || {}).length;

  const updateCategoryField = (
    categoryId: string,
    field: EditableField | 'disableBuiltinDirective',
    value: string | boolean
  ) => {
    setDraftOverrides((previous) => {
      const categories = { ...(previous.categories || {}) };
      const existing = { ...(categories[categoryId] || {}) };

      if (field === 'disableBuiltinDirective') {
        if (value === true) existing.disableBuiltinDirective = true;
        else delete existing.disableBuiltinDirective;
      } else {
        const text = String(value);
        const defaultValue = String(DEFAULT_CATEGORY_PROMPTS[categoryId]?.[field] || '');
        if (text === defaultValue) delete existing[field];
        else existing[field] = text;
      }

      if (Object.keys(existing).length === 0) delete categories[categoryId];
      else categories[categoryId] = existing;
      return { categories };
    });
  };

  const resetSingleCategory = (categoryId: string) => {
    setDraftOverrides((previous) => {
      const categories = { ...(previous.categories || {}) };
      delete categories[categoryId];
      return { categories };
    });
    showToast({
      type: 'info',
      title: 'Draft Kategori Direset',
      message: `Kategori "${categoryId}" kembali ke System Prompt bawaan kategori tersebut. Klik Simpan untuk sinkron ke cloud.`,
    });
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await saveCategoryPromptOverrides(draftOverrides);
      showToast({
        type: 'success',
        title: 'System Prompt Kategori Disimpan',
        message: 'Perubahan hanya berlaku pada kategori yang dipilih dan tersinkron ke Web App serta MCP/API.',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan ke Cloud',
        message: error instanceof Error ? error.message : 'Periksa koneksi Supabase atau izin tabel system_settings.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetAll = async () => {
    setIsSaving(true);
    try {
      await resetCategoryPromptOverrides();
      setDraftOverrides(EMPTY_OVERRIDES);
      showToast({
        type: 'info',
        title: 'Override Kategori Direset',
        message: 'Seluruh 24 kategori kembali menggunakan System Prompt bawaan masing-masing.',
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal Mereset di Cloud',
        message: error instanceof Error ? error.message : 'Periksa koneksi Supabase.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyText = (key: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleOptimizeSelectedCategory = async () => {
    if (!activeCategoryRaw || !activeCategoryResolved) return;
    setIsOptimizingAi(true);
    try {
      const result = await optimizeCategoryPromptWithAi({
        categoryId: activeCategoryRaw.id,
        categoryName: activeCategoryRaw.name,
        currentFields: {
          creativeFramework: activeCategoryResolved.creativeFramework,
          hookStyle: activeCategoryResolved.hookStyle,
          visualGuidance: activeCategoryResolved.visualGuidance,
          globalGuidance: activeCategoryResolved.globalGuidance || '',
          customDirective: activeCategoryResolved.customDirective || '',
        },
      });
      if (result.ok && result.overrides) {
        setDraftOverrides(result.overrides);
        showToast({
          type: 'success',
          title: `Prompt "${activeCategoryRaw.name}" Dioptimasi AI`,
          message: `5 bidang prompt diperbaiki dengan ${result.matchedTrendsCount || activeCategoryLinkedTrends.length} sinyal tren dan disinkronkan ke cloud.`,
        });
      } else {
        showToast({
          type: 'error',
          title: 'Gagal Optimasi AI',
          message: result.error || 'Pastikan konfigurasi provider LLM aktif di server.',
        });
      }
    } catch (error) {
      showToast({
        type: 'error',
        title: 'Gagal Optimasi AI',
        message: error instanceof Error ? error.message : 'Periksa koneksi server.',
      });
    } finally {
      setIsOptimizingAi(false);
    }
  };

  const handleExportMarkdown = () => {
    const lines: string[] = [
      '# Fixprom — 24 Category System Prompts',
      '',
      `Diekspor pada: ${new Date().toISOString()}`,
      '',
      'Sumber instruksi kreatif: System Prompt dari kategori yang dipilih.',
      '',
      '---',
      '',
    ];

    for (const category of CONTENT_CATEGORIES) {
      const resolved = resolveCategoryWithOverrides(category, draftOverrides);
      const values = (resolved || category) as typeof category & Record<string, unknown>;
      const negativePrompt = DEFAULT_CATEGORY_PROMPTS[category.id]?.negativePrompt;
      lines.push(`## ${category.name} (${category.id})`, '');
      lines.push(`- Grup: ${category.group}`);
      lines.push(`- Status: ${resolved?.isCustomized ? 'Override kategori aktif' : 'Default kategori'}`, '');
      for (const [label, field] of [
        ['Creative Framework', 'creativeFramework'],
        ['Hook Style', 'hookStyle'],
        ['Visual Guidance', 'visualGuidance'],
        ['Panduan Umum Kategori', 'globalGuidance'],
        ['Custom Directive', 'customDirective'],
        ['Negative Prompt', 'negativePrompt'],
      ] as const) {
        const value = field === 'negativePrompt' ? negativePrompt : values[field];
        if (typeof value === 'string' && value.trim()) {
          lines.push(`### ${label}`, '', value, '');
        }
      }
      lines.push('---', '');
    }

    const file = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `fixprom-24-category-system-prompts-${new Date().toISOString().slice(0, 10)}.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (!activeCategoryRaw) {
    return <BentoTile className="p-5 bg-[#111115] border-white/10">Tidak ada definisi kategori yang tersedia.</BentoTile>;
  }

  const review = adminIssues(activeCategoryRaw.id,draftOverrides.categories?.[activeCategoryRaw.id]);
  const defaultPrompt = DEFAULT_CATEGORY_PROMPTS[activeCategoryRaw.id] || {};
  const previewText = [
    ['Creative Framework', defaultPrompt.creativeFramework],
    ['Hook Style', defaultPrompt.hookStyle],
    ['Visual Guidance', defaultPrompt.visualGuidance],
    ['Panduan Umum Kategori', defaultPrompt.globalGuidance || ''],
    ['Custom Directive', defaultPrompt.customDirective || ''],
    ['Negative Prompt', defaultPrompt.negativePrompt || ''],
  ].map(([label, value]) => `[${label}]\\n${value || '-'}`).join('\\n\\n');

  return (
    <div className="space-y-5">
      <BentoTile className="p-5 bg-[#111115] border-white/10 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Editor System Prompt 24 Kategori</span>
              <Badge variant="amber">{CONTENT_CATEGORIES.length} Kategori</Badge>
              <Badge variant="emerald">Satu sumber instruksi per kategori</Badge>
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Kelola System Prompt bawaan dan penyesuaian untuk seluruh 24 kategori. Setiap generator mengikuti instruksi kategori yang dipilih.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={handleExportMarkdown}>
              Export .MD
            </Button>
            <Button variant="secondary" size="sm" icon={<RotateCcw className="w-3.5 h-3.5" />} onClick={handleResetAll} disabled={isSaving}>
              Reset Override
            </Button>
            <Button variant="primary" size="sm" icon={<Save className="w-3.5 h-3.5" />} onClick={handleSaveAll} disabled={isSaving}>
              {isSaving ? 'Menyimpan...' : 'Simpan & Sinkronkan'}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/5">
          <span className="text-[11px] text-zinc-500">
            Override aktif: <span className="text-amber-300 font-semibold">{customizedCategoriesCount}</span> kategori
          </span>
          <span className="text-[11px] text-zinc-500">
            Status Sync: <span className="text-emerald-400 font-medium">Supabase category_prompt_overrides</span>
          </span>
        </div>
      </BentoTile>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <BentoTile className="lg:col-span-4 p-4 bg-[#111115] border-white/10 space-y-3 h-fit max-h-190 flex flex-col">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cari 24 kategori..." className="pl-8 text-xs" />
          </div>
          <div className="space-y-1.5 overflow-y-auto pr-1 max-h-150">
            {filteredCategories.map((category) => {
              const selected = category.id === activeCategoryRaw.id;
              const customized = Boolean(draftOverrides.categories?.[category.id]);
              return (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategoryId(category.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-amber-500/10 border-amber-500/50 text-white'
                      : 'bg-black/30 border-white/5 text-zinc-300 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{category.name}</span>
                    {customized && <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 shrink-0">Custom</span>}
                  </div>
                  <div className="mt-1 text-[10px] text-zinc-500 font-mono">{category.id}</div>
                </button>
              );
            })}
          </div>
        </BentoTile>

        <BentoTile className="lg:col-span-8 p-5 bg-[#111115] border-white/10 space-y-5">
          {review.length > 0 && (
            <aside role="status" className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
              <strong>Periksa prompt {activeCategoryRaw.name}</strong>
              <p>{review.join('. ')}. Versi tersimpan tetap utuh.</p>
              {review.some(issue=>!issue.startsWith('Istilah')) && <p>Web memakai aturan bawaan kategori ini selama konflik belum diperbaiki.</p>}
            </aside>
          )}
          {activeCategoryRaw.id === 'stickman' && (
            <details className="text-sm text-zinc-200">
              <summary className="cursor-pointer text-amber-300">Usulan panduan Stickman untuk ditinjau</summary>
              <p className="mt-2">Mulai dengan satu masalah sehari-hari. Perlihatkan niat tokoh lewat pose, hambatan lewat satu benda, lalu tahan gerak sesaat sebelum lelucon visual. Jaga ketebalan garis dan bentuk tokoh. Gunakan efek bunyi singkat. Tambahkan dialog hanya jika diminta.</p>
              <p className="mt-2 text-zinc-400">Usulan ini belum diterapkan pada prompt tersimpan.</p>
            </details>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-base font-bold text-white">{activeCategoryRaw.name}</h4>
                <Badge variant="zinc">{activeCategoryRaw.id}</Badge>
                {activeCategoryResolved.isCustomized && <Badge variant="emerald">Override Aktif</Badge>}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  <TrendingUp className="w-3 h-3" />
                  {activeCategoryLinkedTrends.length > 0
                    ? `${activeCategoryLinkedTrends.length} Tren Mingguan Terhubung`
                    : 'Sinyal Tren Mingguan'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-1">{activeCategoryRaw.description}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <Button variant="primary" size="sm" loading={isOptimizingAi} icon={<Sparkles className="w-3.5 h-3.5 text-black" />} onClick={handleOptimizeSelectedCategory}>
                {isOptimizingAi ? 'Mengoptimasi...' : 'Optimasi AI + Tren'}
              </Button>
              <Button variant="secondary" size="sm" icon={showDefaultPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />} onClick={() => setShowDefaultPreview((value) => !value)}>
                {showDefaultPreview ? 'Tutup Default' : 'Lihat Default'}
              </Button>
              <Button variant="secondary" size="sm" icon={<RotateCcw className="w-3.5 h-3.5" />} onClick={() => resetSingleCategory(activeCategoryRaw.id)} disabled={!activeCategoryResolved.isCustomized}>
                Reset Kategori
              </Button>
            </div>
          </div>

          {showDefaultPreview && (
            <div className="p-4 rounded-xl bg-black/50 border border-amber-500/20 space-y-2 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-amber-300">System Prompt Bawaan — {activeCategoryRaw.id}</span>
                <button onClick={() => handleCopyText(`default-${activeCategoryRaw.id}`, previewText)} className="flex items-center gap-1 text-zinc-400 hover:text-white cursor-pointer">
                  {copiedKey === `default-${activeCategoryRaw.id}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Salin Default</span>
                </button>
              </div>
              <pre className="whitespace-pre-wrap text-zinc-400 font-mono leading-relaxed max-h-56 overflow-y-auto">{previewText}</pre>
            </div>
          )}

          <div className="space-y-4">
            {([
              ['creativeFramework', '1. Creative Framework (Struktur & Alur Cerita)', 4],
              ['hookStyle', '2. Hook Style (Aturan Pembuka)', 3],
              ['visualGuidance', '3. Visual Guidance (Kamera, Pencahayaan, Komposisi)', 3],
              ['globalGuidance', '4. Global Guidance (Konteks & Realisme)', 3],
              ['customDirective', '5. Custom Directive Khusus Kategori', 3],
            ] as [EditableField, string, number][]).map(([field, label, rows]) => (
              <div key={field}>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-zinc-200">{label}</label>
                  <button onClick={() => updateCategoryField(activeCategoryRaw.id, field, '')} className="text-[10px] text-zinc-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer">
                    <Trash2 className="w-3 h-3" /> Kosongkan
                  </button>
                </div>
                <textarea
                  rows={rows}
                  value={String(activeCategoryResolved[field] || '')}
                  onChange={(event) => updateCategoryField(activeCategoryRaw.id, field, event.target.value)}
                  className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none font-mono leading-relaxed"
                />
              </div>
            ))}
            <label className="flex items-start gap-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={Boolean(draftOverrides.categories?.[activeCategoryRaw.id]?.disableBuiltinDirective)}
                onChange={(event) => updateCategoryField(activeCategoryRaw.id, 'disableBuiltinDirective', event.target.checked)}
                className="mt-0.5 accent-amber-500"
              />
              <span>Nonaktifkan instruksi bawaan khusus kategori ini (bila tersedia). Tidak memengaruhi kategori lain.</span>
            </label>
          </div>
        </BentoTile>
      </div>
    </div>
  );
};
