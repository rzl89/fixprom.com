import React, { useEffect, useMemo, useState } from 'react';
import { CONTENT_CATEGORIES } from '@/context-engine';
import { useAdminStore } from '@/stores/admin-store';
import { useTrendStore } from '@/stores/trend-store';
import {
  ENGINE_ARCHETYPE_DEFAULTS,
  getArchetypeForCategory,
  resolveCategoryWithOverrides,
  type PromptEngineOverrides,
} from '@/lib/flowstoryboard/prompt-engine-registry.mjs';
import { BentoTile, Button, Badge, Input } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import {
  Search,
  RotateCcw,
  Save,
  Copy,
  Check,
  Download,
  Cpu,
  Layers,
  Eye,
  EyeOff,
  Trash2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

type SubMode = 'categories' | 'engines';
type EngineFilter = 'all' | 'commercial' | 'how_to' | 'thought_experiment' | 'storytelling';

export const PromptEngineEditor: React.FC = () => {
  const { showToast } = useToast();
  const {
    settings,
    fetchPromptEngineOverrides,
    savePromptEngineOverrides,
    resetPromptEngineOverrides,
    optimizeCategoryPromptWithAi,
  } = useAdminStore();
  const { trends } = useTrendStore();

  const [subMode, setSubMode] = useState<SubMode>('categories');
  const [searchQuery, setSearchQuery] = useState('');
  const [engineFilter, setEngineFilter] = useState<EngineFilter>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    CONTENT_CATEGORIES[0]?.id || 'kids-animation'
  );
  const [selectedEngineId, setSelectedEngineId] = useState<
    'commercial' | 'how_to' | 'thought_experiment' | 'storytelling'
  >('storytelling');

  const [draftOverrides, setDraftOverrides] = useState<PromptEngineOverrides>(
    () => settings.promptEngineOverrides || { engines: {}, categories: {} }
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isOptimizingAi, setIsOptimizingAi] = useState(false);
  const [showDefaultPreview, setShowDefaultPreview] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    void fetchPromptEngineOverrides().then((remote) => {
      setDraftOverrides(remote || { engines: {}, categories: {} });
    });
  }, [fetchPromptEngineOverrides]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CONTENT_CATEGORIES.filter((cat) => {
      const arch = getArchetypeForCategory(cat.id);
      if (engineFilter !== 'all' && arch !== engineFilter) return false;
      if (!q) return true;
      return (
        cat.name.toLowerCase().includes(q) ||
        cat.id.toLowerCase().includes(q) ||
        cat.group.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, engineFilter]);

  const activeCategoryRaw = useMemo(
    () => CONTENT_CATEGORIES.find((c) => c.id === selectedCategoryId) || CONTENT_CATEGORIES[0],
    [selectedCategoryId]
  );

  const activeCategoryResolved = useMemo(
    () => resolveCategoryWithOverrides(activeCategoryRaw, draftOverrides),
    [activeCategoryRaw, draftOverrides]
  );

  const activeArchetype = getArchetypeForCategory(activeCategoryRaw?.id);
  const activeEngineMeta = ENGINE_ARCHETYPE_DEFAULTS[activeArchetype];
  const activeCategoryLinkedTrends = useMemo(
    () =>
      trends.filter(
        (t) => Array.isArray(t.categoryRelevance) && t.categoryRelevance.includes(activeCategoryRaw?.id || '')
      ),
    [trends, activeCategoryRaw?.id]
  );

  const customizedCategoriesCount = Object.keys(draftOverrides.categories || {}).length;
  const customizedEnginesCount = Object.keys(draftOverrides.engines || {}).length;

  const updateCategoryField = (
    catId: string,
    field:
      | 'creativeFramework'
      | 'hookStyle'
      | 'visualGuidance'
      | 'globalGuidance'
      | 'customDirective'
      | 'disableBuiltinDirective',
    value: string | boolean
  ) => {
    setDraftOverrides((prev) => {
      const nextCats = { ...(prev.categories || {}) };
      const existing = { ...(nextCats[catId] || {}) };
      const rawCat = CONTENT_CATEGORIES.find((c) => c.id === catId);

      if (field === 'disableBuiltinDirective') {
        if (value) {
          existing.disableBuiltinDirective = true;
        } else {
          delete existing.disableBuiltinDirective;
        }
      } else {
        const str = String(value);
        const defaultVal = rawCat ? String(rawCat[field] || '') : '';
        if (str === defaultVal) {
          delete existing[field];
        } else {
          existing[field] = str;
        }
      }

      if (Object.keys(existing).length === 0) {
        delete nextCats[catId];
      } else {
        nextCats[catId] = existing;
      }

      return { ...prev, categories: nextCats };
    });
  };

  const resetSingleCategory = (catId: string) => {
    setDraftOverrides((prev) => {
      const nextCats = { ...(prev.categories || {}) };
      delete nextCats[catId];
      return { ...prev, categories: nextCats };
    });
    showToast({
      type: 'info',
      title: 'Draft Kategori Direset',
      message: `Kategori "${catId}" dikembalikan ke sumber default. Klik Simpan untuk sinkron ke cloud.`,
    });
  };

  const updateEngineField = (
    engineId: string,
    field: 'ideasPrompt' | 'storyboardPrompt',
    value: string
  ) => {
    const def = ENGINE_ARCHETYPE_DEFAULTS[engineId];
    const defaultVal =
      field === 'ideasPrompt' ? def?.defaultIdeasPrompt || '' : def?.defaultStoryboardPrompt || '';

    setDraftOverrides((prev) => {
      const nextEngines = { ...(prev.engines || {}) };
      const existing = { ...(nextEngines[engineId] || {}) };
      if (value === defaultVal || !value.trim()) {
        delete existing[field];
      } else {
        existing[field] = value;
      }
      if (Object.keys(existing).length === 0) {
        delete nextEngines[engineId];
      } else {
        nextEngines[engineId] = existing;
      }
      return { ...prev, engines: nextEngines };
    });
  };

  const resetSingleEngine = (engineId: string) => {
    setDraftOverrides((prev) => {
      const nextEngines = { ...(prev.engines || {}) };
      delete nextEngines[engineId];
      return { ...prev, engines: nextEngines };
    });
    showToast({
      type: 'info',
      title: 'Draft Engine Direset',
      message: `Engine "${engineId}" dikembalikan ke prompt default. Klik Simpan untuk sinkron ke cloud.`,
    });
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      await savePromptEngineOverrides(draftOverrides);
      showToast({
        type: 'success',
        title: 'System Prompt Disimpan & Disinkronkan',
        message: 'Perubahan aktif di Web App (/api/generate) dan MCP/API (/api/v1-tools & /api/mcp).',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan ke Cloud',
        message: err instanceof Error ? err.message : 'Periksa koneksi Supabase atau izin tabel system_settings.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetAll = async () => {
    setIsSaving(true);
    try {
      await resetPromptEngineOverrides();
      setDraftOverrides({ engines: {}, categories: {} });
      showToast({
        type: 'info',
        title: 'Semua Prompt Direset',
        message: 'Seluruh 31 kategori dan 4 engine utama kembali ke default bawaan.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Gagal Mereset di Cloud',
        message: err instanceof Error ? err.message : 'Periksa koneksi Supabase.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyText = (key: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleOptimizeSelectedCategory = async () => {
    if (!activeCategoryRaw || !activeCategoryResolved) return;
    setIsOptimizingAi(true);
    try {
      const res = await optimizeCategoryPromptWithAi({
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
      if (res.ok && res.overrides) {
        setDraftOverrides(res.overrides);
        showToast({
          type: 'success',
          title: `Prompt "${activeCategoryRaw.name}" Dioptimasi AI`,
          message: `5 kolom direktif dipertajam dengan sinyal ${
            res.matchedTrendsCount || activeCategoryLinkedTrends.length
          } tren minggu ini & langsung disinkronkan secara Realtime.`,
        });
      } else {
        showToast({
          type: 'error',
          title: 'Gagal Optimasi AI',
          message: res.error || 'Pastikan OPENAI_API_KEY aktif di server.',
        });
      }
    } finally {
      setIsOptimizingAi(false);
    }
  };

  const handleExportMarkdown = () => {
    const lines: string[] = [
      '# Fixprom — Sumber System Prompt Default & Override (31 Kategori + 4 Engine)',
      '',
      `Diekspor pada: ${new Date().toISOString()}`,
      '',
      '---',
      '',
      '## Bagian 1: 4 Engine Utama',
      '',
    ];

    for (const eng of Object.values(ENGINE_ARCHETYPE_DEFAULTS)) {
      const ov = draftOverrides.engines?.[eng.id] || {};
      lines.push(`### ${eng.name}`);
      lines.push(`- **ID:** \`${eng.id}\` | **Format:** ${eng.badge}`);
      lines.push('');
      lines.push('#### Ideas System Prompt');
      lines.push('```text');
      lines.push(ov.ideasPrompt || eng.defaultIdeasPrompt);
      lines.push('```');
      lines.push('');
      lines.push('#### Storyboard System Prompt');
      lines.push('```text');
      lines.push(ov.storyboardPrompt || eng.defaultStoryboardPrompt);
      lines.push('```');
      lines.push('');
    }

    lines.push('---', '', `## Bagian 2: ${CONTENT_CATEGORIES.length} Kategori Konten`, '');

    for (const cat of CONTENT_CATEGORIES) {
      const resolved = resolveCategoryWithOverrides(cat, draftOverrides);
      const arch = getArchetypeForCategory(cat.id);
      lines.push(`### ${cat.name} (\`${cat.id}\`)`);
      lines.push(`- **Grup:** ${cat.group} | **Engine:** \`${arch}\` | **Custom:** ${resolved.isCustomized ? 'Ya' : 'Default'}`);
      lines.push('');
      lines.push(`**Creative Framework:**\n${resolved.creativeFramework}`);
      lines.push('');
      lines.push(`**Hook Style:**\n${resolved.hookStyle}`);
      lines.push('');
      lines.push(`**Visual Guidance:**\n${resolved.visualGuidance}`);
      lines.push('');
      lines.push(`**Global Guidance:**\n${resolved.globalGuidance || '-'}`);
      if (resolved.customDirective) {
        lines.push('');
        lines.push(`**Custom Directive:**\n${resolved.customDirective}`);
      }
      lines.push('', '---', '');
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fixprom-31-kategori-prompts-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeEngineObj = ENGINE_ARCHETYPE_DEFAULTS[selectedEngineId];
  const activeEngineOverride = draftOverrides.engines?.[selectedEngineId] || {};

  return (
    <div className="space-y-5">
      {/* Top Header & Global Controls */}
      <BentoTile className="p-5 bg-[#111115] border-white/10 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Editor System Prompt 31 Kategori & 4 Engine Storyboard</span>
              <Badge variant="amber">{CONTENT_CATEGORIES.length} Kategori</Badge>
              <Badge variant="emerald">Ide: ID · Eksekusi AI: EN · VLOG/POV Viral</Badge>
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Lihat sumber prompt default, edit, tambah instruksi baru, atau hapus bagian tertentu. Perubahan tersinkron ke Web App (<code className="text-amber-300">/api/generate</code>) & MCP/API (<code className="text-amber-300">/api/v1-tools</code>, <code className="text-amber-300">/api/mcp</code>).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<Download className="w-3.5 h-3.5" />}
              onClick={handleExportMarkdown}
            >
              Export .MD
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={handleResetAll}
              disabled={isSaving}
            >
              Reset Semua
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Save className="w-3.5 h-3.5" />}
              onClick={handleSaveAll}
              disabled={isSaving}
            >
              {isSaving ? 'Menyimpan...' : 'Simpan & Sinkronkan'}
            </Button>
          </div>
        </div>

        {/* Sub-mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/5">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSubMode('categories')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                subMode === 'categories'
                  ? 'bg-amber-500 text-black font-bold'
                  : 'bg-black/40 text-zinc-400 hover:text-white border border-white/5'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>31 Kategori Konten</span>
              {customizedCategoriesCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-black/20">
                  {customizedCategoriesCount} diubah
                </span>
              )}
            </button>
            <button
              onClick={() => setSubMode('engines')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                subMode === 'engines'
                  ? 'bg-amber-500 text-black font-bold'
                  : 'bg-black/40 text-zinc-400 hover:text-white border border-white/5'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>4 Engine Utama (Global)</span>
              {customizedEnginesCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-black/20">
                  {customizedEnginesCount} diubah
                </span>
              )}
            </button>
          </div>

          <div className="text-[11px] text-zinc-500">
            Status Sync: <span className="text-emerald-400 font-medium">Supabase `system_settings`</span>
          </div>
        </div>
      </BentoTile>

      {/* SUB-MODE 1: 31 CATEGORIES */}
      {subMode === 'categories' && activeCategoryRaw && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Category Selector */}
          <BentoTile className="lg:col-span-4 p-4 bg-[#111115] border-white/10 space-y-3 h-fit max-h-190 flex flex-col">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari 31 kategori..."
                className="pl-8 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'storytelling', label: 'Story' },
                  { id: 'how_to', label: 'How-To' },
                  { id: 'thought_experiment', label: 'Edu/What-If' },
                  { id: 'commercial', label: 'Ads' },
                ] as { id: EngineFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setEngineFilter(f.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-medium cursor-pointer transition-colors ${
                    engineFilter === f.id
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-black/30 text-zinc-400 hover:text-zinc-200 border border-white/5'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 overflow-y-auto pr-1 max-h-150">
              {filteredCategories.map((cat) => {
                const isSelected = cat.id === activeCategoryRaw.id;
                const isCustom = Boolean(draftOverrides.categories?.[cat.id]);
                const arch = getArchetypeForCategory(cat.id);
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500/50 text-white'
                        : 'bg-black/30 border-white/5 text-zinc-300 hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{cat.name}</span>
                      {isCustom && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 shrink-0">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[10px] text-zinc-500 font-mono">
                      <span>{cat.id}</span>
                      <span>{arch}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </BentoTile>

          {/* Right Column: Category Prompt Editor */}
          <BentoTile className="lg:col-span-8 p-5 bg-[#111115] border-white/10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-base font-bold text-white">{activeCategoryRaw.name}</h4>
                  <Badge variant="zinc">{activeCategoryRaw.id}</Badge>
                  <Badge variant="amber">{activeEngineMeta?.shortName}</Badge>
                  {activeCategoryResolved.isCustomized && (
                    <Badge variant="emerald">Override Aktif</Badge>
                  )}
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                    <TrendingUp className="w-3 h-3" />
                    <span>
                      {activeCategoryLinkedTrends.length > 0
                        ? `${activeCategoryLinkedTrends.length} Tren Mingguan Terhubung`
                        : 'Sinyal Tren Global Aktif'}
                    </span>
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">{activeCategoryRaw.description}</p>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <Button
                  variant="primary"
                  size="sm"
                  loading={isOptimizingAi}
                  icon={<Sparkles className="w-3.5 h-3.5 text-black" />}
                  onClick={handleOptimizeSelectedCategory}
                >
                  {isOptimizingAi ? 'Mengoptimasi...' : 'Optimasi AI + Tren Minggu Ini'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={showDefaultPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  onClick={() => setShowDefaultPreview((v) => !v)}
                >
                  {showDefaultPreview ? 'Tutup Default' : 'Lihat Default'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={() => resetSingleCategory(activeCategoryRaw.id)}
                  disabled={!activeCategoryResolved.isCustomized}
                >
                  Reset Kategori
                </Button>
              </div>
            </div>

            {showDefaultPreview && (
              <div className="p-4 rounded-xl bg-black/50 border border-amber-500/20 space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-amber-300">
                    Sumber Bawaan (Default) — {activeCategoryRaw.id}
                  </span>
                  <button
                    onClick={() =>
                      handleCopyText(
                        `def-${activeCategoryRaw.id}`,
                        `Creative Framework:\n${activeCategoryRaw.creativeFramework}\n\nHook Style:\n${activeCategoryRaw.hookStyle}\n\nVisual Guidance:\n${activeCategoryRaw.visualGuidance}\n\nGlobal Guidance:\n${activeCategoryRaw.globalGuidance || ''}`
                      )
                    }
                    className="flex items-center gap-1 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {copiedKey === `def-${activeCategoryRaw.id}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Salin Default</span>
                  </button>
                </div>
                <pre className="whitespace-pre-wrap text-zinc-400 font-mono leading-relaxed max-h-56 overflow-y-auto">
{`[Creative Framework]\n${activeCategoryRaw.creativeFramework}\n\n[Hook Style]\n${activeCategoryRaw.hookStyle}\n\n[Visual Guidance]\n${activeCategoryRaw.visualGuidance}\n\n[Global Guidance]\n${activeCategoryRaw.globalGuidance || '-'}`}
                </pre>
              </div>
            )}

            {/* Editable Fields */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-zinc-200">
                    1. Creative Framework (Struktur & Alur Cerita)
                  </label>
                  <button
                    onClick={() => updateCategoryField(activeCategoryRaw.id, 'creativeFramework', '')}
                    className="text-[10px] text-zinc-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Kosongkan
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={activeCategoryResolved.creativeFramework}
                  onChange={(e) =>
                    updateCategoryField(activeCategoryRaw.id, 'creativeFramework', e.target.value)
                  }
                  className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none font-mono leading-relaxed"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-zinc-200">
                    2. Hook Style (Aturan Pembuka 0–3 Detik)
                  </label>
                  <button
                    onClick={() => updateCategoryField(activeCategoryRaw.id, 'hookStyle', '')}
                    className="text-[10px] text-zinc-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Kosongkan
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={activeCategoryResolved.hookStyle}
                  onChange={(e) =>
                    updateCategoryField(activeCategoryRaw.id, 'hookStyle', e.target.value)
                  }
                  className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none font-mono leading-relaxed"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-zinc-200">
                    3. Visual Guidance (Kamera, Pencahayaan, & Komposisi)
                  </label>
                  <button
                    onClick={() => updateCategoryField(activeCategoryRaw.id, 'visualGuidance', '')}
                    className="text-[10px] text-zinc-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Kosongkan
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={activeCategoryResolved.visualGuidance}
                  onChange={(e) =>
                    updateCategoryField(activeCategoryRaw.id, 'visualGuidance', e.target.value)
                  }
                  className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none font-mono leading-relaxed"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-zinc-200">
                    4. Global Guidance (Konteks Budaya, Dunia & Realisme)
                  </label>
                  <button
                    onClick={() => updateCategoryField(activeCategoryRaw.id, 'globalGuidance', '')}
                    className="text-[10px] text-zinc-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Kosongkan
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={activeCategoryResolved.globalGuidance || ''}
                  onChange={(e) =>
                    updateCategoryField(activeCategoryRaw.id, 'globalGuidance', e.target.value)
                  }
                  className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none font-mono leading-relaxed"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-amber-300 block mb-1.5">
                  5. Instruksi Tambahan / Custom Directive (Khusus {activeCategoryRaw.name})
                </label>
                <textarea
                  rows={3}
                  value={activeCategoryResolved.customDirective}
                  onChange={(e) =>
                    updateCategoryField(activeCategoryRaw.id, 'customDirective', e.target.value)
                  }
                  placeholder="Tambahkan aturan khusus Anda sendiri di sini (misal: wajib ending cliffhanger, gunakan tone komedi absurd, larangan elemen tertentu, dll)..."
                  className="w-full rounded-xl bg-black/40 border border-amber-500/20 p-3 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none font-mono leading-relaxed"
                />
              </div>
            </div>
          </BentoTile>
        </div>
      )}

      {/* SUB-MODE 2: 4 CORE ENGINES */}
      {subMode === 'engines' && activeEngineObj && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(Object.values(ENGINE_ARCHETYPE_DEFAULTS) as typeof ENGINE_ARCHETYPE_DEFAULTS[string][]).map(
              (eng) => {
                const isSelected = eng.id === selectedEngineId;
                const isCustom = Boolean(draftOverrides.engines?.[eng.id]);
                return (
                  <button
                    key={eng.id}
                    onClick={() => setSelectedEngineId(eng.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500/60 text-white'
                        : 'bg-[#111115] border-white/10 text-zinc-300 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{eng.shortName}</span>
                      {isCustom && <Badge variant="emerald">Custom</Badge>}
                    </div>
                    <p className="text-[10px] text-zinc-400 mt-1">{eng.badge}</p>
                  </button>
                );
              }
            )}
          </div>

          <BentoTile className="p-5 bg-[#111115] border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
              <div>
                <h4 className="text-sm font-bold text-white">{activeEngineObj.name}</h4>
                <p className="text-xs text-zinc-400 mt-0.5">{activeEngineObj.description}</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => resetSingleEngine(selectedEngineId)}
                disabled={!draftOverrides.engines?.[selectedEngineId]}
              >
                Reset Engine Ini
              </Button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-zinc-200">
                    Engine Prompt 1 — Generate Ide Konten ({activeEngineObj.shortName})
                  </label>
                  <button
                    onClick={() =>
                      handleCopyText(
                        `eng-ideas-${selectedEngineId}`,
                        activeEngineOverride.ideasPrompt ?? activeEngineObj.defaultIdeasPrompt
                      )
                    }
                    className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === `eng-ideas-${selectedEngineId}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    Salin
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={activeEngineOverride.ideasPrompt ?? activeEngineObj.defaultIdeasPrompt}
                  onChange={(e) =>
                    updateEngineField(selectedEngineId, 'ideasPrompt', e.target.value)
                  }
                  className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none font-mono leading-relaxed"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-zinc-200">
                    Engine Prompt 2 — Develop Storyboard & Shot Breakdown ({activeEngineObj.badge})
                  </label>
                  <button
                    onClick={() =>
                      handleCopyText(
                        `eng-story-${selectedEngineId}`,
                        activeEngineOverride.storyboardPrompt ??
                          activeEngineObj.defaultStoryboardPrompt
                      )
                    }
                    className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === `eng-story-${selectedEngineId}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    Salin
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={
                    activeEngineOverride.storyboardPrompt ??
                    activeEngineObj.defaultStoryboardPrompt
                  }
                  onChange={(e) =>
                    updateEngineField(selectedEngineId, 'storyboardPrompt', e.target.value)
                  }
                  className="w-full rounded-xl bg-black/40 border border-white/10 p-3 text-xs text-zinc-200 focus:border-amber-500/60 focus:outline-none font-mono leading-relaxed"
                />
              </div>
            </div>
          </BentoTile>
        </div>
      )}
    </div>
  );
};
