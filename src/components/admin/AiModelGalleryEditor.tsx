import React, { useEffect, useMemo, useState } from 'react';
import {
  Image as ImageIcon,
  Upload,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  Sparkles,
} from 'lucide-react';
import { BentoTile, Button, Badge, Input, Textarea } from '@/components/ui';
import { useToast } from '@/components/ui/toast';
import { useAdminStore } from '@/stores/admin-store';
import {
  AI_MODEL_GALLERY,
  AI_MODEL_UPLOAD_RULES,
  mergeGalleryModels,
  normalizeGalleryOverrides,
  type GalleryModelEntry,
  type GalleryModelOverrides,
} from '@/lib/flowstoryboard/product-ad-models.mjs';
import { validateAndCompressGalleryPortrait } from '@/lib/image-compress';

export const AiModelGalleryEditor: React.FC = () => {
  const { showToast } = useToast();
  const {
    settings,
    fetchAiModelGalleryOverrides,
    saveAiModelGalleryOverrides,
    resetAiModelGalleryOverrides,
  } = useAdminStore();

  const [draftOverrides, setDraftOverrides] = useState<GalleryModelOverrides>(
    () => settings.aiModelGalleryOverrides || {}
  );
  const [selectedId, setSelectedId] = useState<string>(AI_MODEL_GALLERY[0]?.id || 'f_01');
  const [uploadMeta, setUploadMeta] = useState<string>('');
  const [uploadWarning, setUploadWarning] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    void fetchAiModelGalleryOverrides().then((cloudOverrides) => {
      if (cloudOverrides && typeof cloudOverrides === 'object') {
        setDraftOverrides(cloudOverrides);
      }
    });
  }, [fetchAiModelGalleryOverrides]);

  const mergedModels = useMemo(() => mergeGalleryModels(draftOverrides), [draftOverrides]);
  const activeModel: GalleryModelEntry =
    mergedModels.find((m) => m.id === selectedId) || mergedModels[0];
  const baseModel = AI_MODEL_GALLERY.find((m) => m.id === activeModel.id) || AI_MODEL_GALLERY[0];

  const updateSlotField = (modelId: string, patch: Partial<GalleryModelEntry>) => {
    setDraftOverrides((prev) => {
      const merged = mergeGalleryModels(prev).find((m) => m.id === modelId);
      const nextEntry = { ...(merged || {}), ...(prev[modelId] || {}), ...patch };
      return normalizeGalleryOverrides({
        ...prev,
        [modelId]: nextEntry,
      });
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    setUploadWarning('');
    setUploadMeta('');

    try {
      const res = await validateAndCompressGalleryPortrait(file);
      updateSlotField(activeModel.id, { previewImage: res.dataUrl });
      const kb = Math.round(res.originalSizeBytes / 1024);
      setUploadMeta(
        `Asli: ${res.originalWidth}×${res.originalHeight} px (${kb} KB) → Dioptimasi: ${res.width}×${res.height} px JPEG`
      );
      if (res.ratioWarning) {
        setUploadWarning(res.ratioWarning);
      }
      showToast({
        type: 'success',
        title: `Foto ${activeModel.id} Siap Disimpan`,
        message: 'Klik "Simpan ke Cloud" untuk mengaktifkan di seluruh aplikasi & MCP.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses foto model.';
      setUploadError(msg);
      showToast({ type: 'error', title: 'Upload Foto Ditolak', message: msg });
    }
  };

  const handleSaveCloud = async () => {
    setIsSaving(true);
    try {
      const result = await saveAiModelGalleryOverrides(draftOverrides);
      if (!result.ok) {
        throw new Error(result.error || 'Gagal menyimpan ke Supabase');
      }
      showToast({
        type: 'success',
        title: `${AI_MODEL_GALLERY.length} AI Model Gallery Tersimpan`,
        message: 'Foto wajah, gender, hijab & metadata model telah sinkron realtime ke /tools, backend AI & MCP.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Gagal Menyimpan ke Cloud',
        message: err instanceof Error ? err.message : 'Cek koneksi atau PIN admin.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetSlot = async () => {
    const next = { ...draftOverrides };
    delete next[activeModel.id];
    setDraftOverrides(next);
    setUploadError('');
    setUploadWarning('');
    setUploadMeta('');
    setIsSaving(true);
    try {
      const result = await saveAiModelGalleryOverrides(next);
      if (!result.ok) throw new Error(result.error || 'Gagal reset slot.');
      showToast({
        type: 'info',
        title: `Slot ${activeModel.id} Direset`,
        message: 'Kembali ke potret & metadata bawaan Indonesia.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Gagal Reset Slot',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetAll = async () => {
    setIsSaving(true);
    try {
      const result = await resetAiModelGalleryOverrides();
      if (!result.ok) throw new Error(result.error || 'Gagal reset semua model.');
      setDraftOverrides({});
      setUploadError('');
      setUploadWarning('');
      setUploadMeta('');
      showToast({
        type: 'info',
        title: `Semua ${AI_MODEL_GALLERY.length} Model Direset ke Default`,
        message: 'Seluruh slot kembali menggunakan aset potret default Fixprom.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Gagal Reset Semua Model',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const maxMbLabel = `${Math.round(AI_MODEL_UPLOAD_RULES.maxFileBytes / (1024 * 1024))} MB`;
  const overriddenCount = Object.keys(draftOverrides).length;

  return (
    <div className="space-y-6">
      <BentoTile className="p-6 space-y-5 bg-[#111115] border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/5">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-sky-400" />
              <span>Manajemen Wajah {AI_MODEL_GALLERY.length} AI Model Gallery</span>
              {overriddenCount > 0 && <Badge variant="amber">{overriddenCount} Slot Diedit</Badge>}
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Ganti foto potret referensi wajah, keterangan gender, status hijab, atau deskripsi visual model Indonesia untuk Fashion Studio (`/tools`) &amp; MCP Widget.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={handleResetAll}
              disabled={isSaving || overriddenCount === 0}
            >
              Reset Semua
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<CheckCircle2 className="w-3.5 h-3.5 text-black" />}
              onClick={handleSaveCloud}
              disabled={isSaving}
            >
              {isSaving ? 'Menyimpan...' : 'Simpan Semua ke Cloud'}
            </Button>
          </div>
        </div>

        {/* Ketentuan Upload Banner (Option 1A) */}
        <div className="p-3.5 rounded-xl bg-sky-950/25 border border-sky-500/25 text-xs text-sky-200 flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-400" />
          <div className="space-y-0.5">
            <p className="font-semibold">Ketentuan Upload Foto Referensi Model AI:</p>
            <p className="text-[11px] text-zinc-300 leading-relaxed">
              Format <strong>JPG / PNG / WEBP</strong> • Maksimal ukuran file <strong>{maxMbLabel}</strong> • Dimensi minimal{' '}
              <strong>
                {AI_MODEL_UPLOAD_RULES.minWidth}×{AI_MODEL_UPLOAD_RULES.minHeight} px
              </strong>{' '}
              (rasio ideal portrait <strong>3:4</strong> atau <strong>1:1</strong>, wajah menghadap kamera jelas tanpa watermark). Foto otomatis dikompresi ke maks{' '}
              <strong>{AI_MODEL_UPLOAD_RULES.maxOutputDim} px JPEG</strong> agar sinkron realtime &amp; presisi saat menjadi Image 1 (FACE Lock).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: 8 Slot Selector */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 max-h-[640px] overflow-y-auto pr-1">
            {mergedModels.map((m) => {
              const active = m.id === activeModel.id;
              const isFemale = m.gender === 'Female';
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(m.id);
                    setUploadError('');
                    setUploadWarning('');
                    setUploadMeta('');
                  }}
                  className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-sky-500/15 border-sky-400/60 text-white'
                      : 'bg-black/30 border-white/10 text-zinc-300 hover:border-white/25'
                  }`}
                >
                  <img
                    src={m.previewImage}
                    alt={m.label}
                    className="w-12 h-14 rounded-lg object-cover object-top border border-white/15 bg-zinc-900 shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-mono text-zinc-400">{m.id}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                          isFemale
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        }`}
                      >
                        {m.genderLabel}
                      </span>
                      {m.hijab && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          Berhijab
                        </span>
                      )}
                      {m.isOverridden && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold truncate text-white">{m.label}</div>
                    <div className="text-[10px] text-zinc-400 truncate">
                      {m.ethnicity} • {m.ageRange} th
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Active Slot Editor */}
          <div className="lg:col-span-7 p-4 rounded-2xl bg-black/35 border border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
              <div>
                <p className="text-[11px] font-mono text-sky-400 uppercase tracking-wider">
                  Edit Slot Model: {activeModel.id} {activeModel.isOverridden ? '(Custom Cloud Override)' : '(Default)'}
                </p>
                <h4 className="text-sm font-bold text-white mt-0.5">{activeModel.label}</h4>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={handleResetSlot}
                disabled={isSaving || !activeModel.isOverridden}
              >
                Reset Slot Ini
              </Button>
            </div>

            {/* Portrait Preview + Upload Button */}
            <div className="flex flex-col sm:flex-row items-start gap-4 p-3.5 rounded-xl bg-[#0e0e14] border border-white/10">
              <img
                src={activeModel.previewImage}
                alt={`Preview ${activeModel.label}`}
                className="w-28 h-36 rounded-xl object-cover object-top border border-white/15 bg-zinc-900 shrink-0"
              />
              <div className="flex-1 space-y-2.5 w-full">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-semibold cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Ganti Foto Wajah Model</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handlePhotoUpload}
                    />
                  </label>
                  {activeModel.previewImage !== baseModel.previewImage && (
                    <button
                      type="button"
                      onClick={() => updateSlotField(activeModel.id, { previewImage: baseModel.previewImage })}
                      className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-zinc-300 border border-white/10 cursor-pointer"
                    >
                      Kembalikan Foto Default
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-zinc-400">
                  Syarat: JPG/PNG/WEBP, maks 2 MB, min 400×400 px (ideal 3:4 / 1:1). Wajah jelas &amp; tanpa teks.
                </p>

                {uploadMeta && (
                  <p className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{uploadMeta}</span>
                  </p>
                )}
                {uploadWarning && (
                  <p className="text-[11px] text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{uploadWarning}</span>
                  </p>
                )}
                {uploadError && (
                  <p className="text-[11px] text-red-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{uploadError}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Metadata Fields (Option 3A) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Nama & Gelar Model"
                value={activeModel.label}
                onChange={(e) => updateSlotField(activeModel.id, { label: e.target.value })}
              />

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400 block">Gender &amp; Hijab</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={activeModel.gender}
                    onChange={(e) => {
                      const nextGender = e.target.value === 'Male' ? 'Male' : 'Female';
                      updateSlotField(activeModel.id, {
                        gender: nextGender,
                        hijab: nextGender === 'Male' ? false : activeModel.hijab,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#0b0b10] border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-sky-400"
                  >
                    <option value="Female">Wanita</option>
                    <option value="Male">Pria</option>
                  </select>
                  <button
                    type="button"
                    disabled={activeModel.gender === 'Male'}
                    onClick={() => updateSlotField(activeModel.id, { hijab: !activeModel.hijab })}
                    className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      activeModel.hijab
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-[#0b0b10] border-white/10 text-zinc-400 hover:border-white/20'
                    }`}
                  >
                    {activeModel.hijab ? '✓ Berhijab' : 'Non-Hijab'}
                  </button>
                </div>
              </div>

              <Input
                label="Etnis / Latar Indonesia"
                value={activeModel.ethnicity}
                onChange={(e) => updateSlotField(activeModel.id, { ethnicity: e.target.value })}
              />
              <Input
                label="Rentang Usia (th)"
                value={activeModel.ageRange}
                onChange={(e) => updateSlotField(activeModel.id, { ageRange: e.target.value })}
              />
              <Input
                label="Postur Tubuh Ideal"
                value={activeModel.bodyType}
                onChange={(e) => updateSlotField(activeModel.id, { bodyType: e.target.value })}
              />
              <Input
                label="Gaya Rambut / Hijab"
                value={activeModel.hairStyle}
                onChange={(e) => updateSlotField(activeModel.id, { hairStyle: e.target.value })}
              />
            </div>

            <Input
              label="Ciri Wajah & Riasan"
              value={activeModel.facialFeatures}
              onChange={(e) => updateSlotField(activeModel.id, { facialFeatures: e.target.value })}
            />

            <Textarea
              label="Appearance Anchor (Instruksi Konsistensi Wajah ke AI)"
              value={activeModel.appearanceAnchor}
              onChange={(e) => updateSlotField(activeModel.id, { appearanceAnchor: e.target.value })}
              rows={3}
            />

            <div className="flex justify-end pt-1">
              <Button
                variant="primary"
                size="md"
                icon={<CheckCircle2 className="w-4 h-4 text-black" />}
                onClick={handleSaveCloud}
                disabled={isSaving}
              >
                {isSaving ? 'Menyimpan ke Cloud...' : 'Simpan Perubahan ke Cloud'}
              </Button>
            </div>
          </div>
        </div>
      </BentoTile>
    </div>
  );
};
