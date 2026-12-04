import React, { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Key,
  Play,
  Copy,
  CheckCircle2,
  Download,
  AlertTriangle,
  Eye,
  EyeOff,
  ArrowLeft,
  FileCode2,
  Layers,
  Film,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import clsx from 'clsx';

type RunnerAction = 'generate_storyboard' | 'generate_viral_ideas' | 'recommend_models';

interface ClipPrompt {
  sceneCode: string;
  beatTitle: string;
  timeSlot: string;
  videoPrompt: string;
  audioDesign?: string;
  continuity?: string;
}

interface ViralIdeaItem {
  id?: string;
  title: string;
  hook: string;
  premise: string;
  category?: string;
  callToAction?: string;
  viralMetrics?: {
    viralScore?: number;
    hookScore?: number;
    retentionScore?: number;
    visualFitScore?: number;
  };
}

interface RecommendedModelItem {
  id: string;
  label: string;
  gender: string;
  ageRange: string;
  ethnicity: string;
  matchScore: number;
  matchReason: string;
  appearanceAnchor: string;
}

interface RunnerApiResponse {
  success: boolean;
  error?: string;
  message?: string;
  flowstoryboard?: {
    planSummary?: Record<string, unknown>;
    imageJson?: Record<string, unknown>;
    videoJson?: Record<string, unknown>;
    clipPrompts?: ClipPrompt[];
    copyAllVideoPrompts?: string;
    selfValidation?: Record<string, unknown>;
  };
  ideas?: ViralIdeaItem[];
  data?: RecommendedModelItem[];
  meta?: {
    duration?: string;
    aspectRatio?: string;
    voiceoverLanguage?: string;
    visualStyle?: string;
    projectType?: string;
    modelId?: string;
    includeModel?: boolean;
  };
}

const GEMINI_BRIDGE_SKILL_MD = `---
name: flowstoryboard-pro
description: FlowStoryboard-Pro Gemini Web Bridge Skill for Fixprom. Guides users through Product Ad WITH/WITHOUT Model (IMAGE_A model upload or AI Gallery + mandatory IMAGE_B product upload with OUTFIT_3_QUARTER_VIEW) and 31-category Cinematic Storyboards, then outputs a strict JSON Payload to authorize and generate on https://www.fixprom.com/#/gemini-runner using a Fixprom Pro API Key (fxp_...).
---

# FlowStoryboard-Pro — Gemini Bridge Skill (Otorisasi API Key Fixprom)

## Kebijakan Fail-Closed (Wajib Dipatuhi)
1. **DILARANG mengarang atau menghasilkan Image JSON 9-panel maupun Video JSON secara lokal.**
2. Tugas Anda di Gemini Web adalah memandu user memilih opsi, membaca visual foto produk (\`IMAGE_B\`) dan foto model (\`IMAGE_A\`) yang diunggah user, lalu mengeluarkan **1 blok JSON Payload** siap-eksekusi.
3. Eksekusi & otorisasi API Key Fixprom (\`fxp_...\`) dilakukan di **https://www.fixprom.com/#/gemini-runner**.

## Deteksi Otomatis Foto yang Diunggah di Chat
- **2 foto diunggah:** Konfirmasi Foto 1 = \`IMAGE_A\` (Model/Talent) dan Foto 2 = \`IMAGE_B\` (Produk).
- **1 foto diunggah:** Tanya apakah itu Foto Produk (\`IMAGE_B\`) atau Foto Model (\`IMAGE_A\`).
- **Product Ad:** Foto Produk (\`IMAGE_B\`) wajib ada (atau deskripsi visual produk lengkap).

## Alur Pilihan Cepat 1 Sesi Sekaligus (Tanpa Widget & Tanpa Tanya-Jawab Berulang)
Saat sesi dimulai, tampilkan **SELURUH pertanyaan & parameter berikut sekaligus dalam 1 pesan ringkas** agar user cukup membalas **1 kali** (+ upload foto di chat jika ada):

### 1. Jenis Proyek
- \`1a\` **Product Ad WITH Model *(Rekomendasi)*** — Wajib \`IMAGE_B\` (produk) + model (\`IMAGE_A\` upload di chat atau pilih 9 AI Model Gallery). Khusus kategori **Fashion**, referensi \`OUTFIT 3 QUARTER VIEW\` otomatis masuk ke CODE BLOCK 1.
- \`1b\` **Product Ad WITHOUT Model** — Fokus showcase produk & kemasan (\`includeModel: false\`).
- \`1c\` **Cinematic Storyboard (31 Kategori Viral)** — Film pendek, drama, edukasi, animasi, tutorial.

### 2. Kategori & Produk/Topik
- **Jika Iklan Produk (\`1a\`/\`1b\`):** Pilih kategori \`2a\` Skincare/Beauty, \`2b\` F&B, \`2c\` Gadget, \`2d\` Fashion, \`2e\` Parfum/Luxury, \`2f\` SaaS/Digital + Nama Produk/Brand *(atau upload foto produk \`IMAGE_B\` di chat)*.
- **Jika Cinematic (\`1c\`):** Sebutkan topik cerita/kategori viral *(atau minta AI buatkan ide dulu)*.

### 3. AI Model Gallery (9 Model Studio Indonesia) *(khusus \`1a\`, atau upload foto model sendiri \`IMAGE_A\` di chat)*
- Wanita (\`f_01..f_07\`): \`f_01\` Aira (Corporate Blazer), \`f_02\` Sari (Casual Utility), \`f_03\` Mika (Chic Trench), \`f_04\` Rania (Berhijab Executive), \`f_05\` Dewi (Berhijab Emerald), \`f_06\` Clara (Evening Satin), \`f_07\` Nadia (Cozy Knitwear)
- Pria (\`m_01..m_02\`): \`m_01\` Raka (Executive Suit), \`m_02\` Faiz (Cozy Knitwear)

### 4. Parameter Produksi (Pilih Cepat Sekaligus)
- **Gaya Visual:** \`01\`–\`22\` *(default \`01_cinematic_realistic\`, atau ketik gaya kustom / upload ref gaya)*
- **Durasi:** \`10s\` / \`15s\` / \`30s\` / \`60s\`
- **Aspect Ratio:** \`9:16\` / \`4:5\` / \`16:9\` / \`1:1\`
- **Voiceover:** \`ID\` / \`EN\` / \`NONE\`
- **CTA Panel 9:** *(khusus iklan produk)*

*Begitu user membalas 1x dengan pilihan cepat (beserta foto di chat jika ada), JANGAN ajukan pertanyaan ulang yang tidak perlu — langsung susun dan keluarkan JSON Payload.*

## Output Wajib Setelah Semua Pilihan Terkumpul
Keluarkan **1 blok JSON** persis seperti format berikut (tanpa teks JSON storyboard palsu), lalu arahkan user membuka **https://www.fixprom.com/#/gemini-runner**, menempelkan payload ini + API Key \`fxp_...\`, dan klik **Otorisasi & Generate**:

\`\`\`json
{
  "action": "generate_storyboard",
  "categoryId": "product-story",
  "projectType": "ad",
  "productCategory": "1",
  "productOrTitle": "<Nama Produk / Judul>",
  "premise": "<Premis singkat>",
  "includeModel": true,
  "modelId": "<f_01..f_07, m_01..m_02, custom_upload, atau none>",
  "imageARef": "<Deskripsi visual detail model IMAGE_A>",
  "imageBRef": "<Deskripsi visual detail produk IMAGE_B: warna, label, tekstur, proporsi>",
  "productKeyFeatures": ["<Fitur 1>", "<Fitur 2>"],
  "ctaText": "<CTA Panel 9>",
  "visualStyleId": "01_cinematic_realistic",
  "duration": "15s",
  "aspectRatio": "9:16",
  "voiceoverLanguage": "ID"
}
\`\`\`
`;

const SAMPLE_PRODUCT_AD_PAYLOAD = JSON.stringify(
  {
    action: 'generate_storyboard',
    categoryId: 'product-story',
    projectType: 'ad',
    productCategory: '1',
    productOrTitle: 'MatchaGlow Brightening Serum 30ml',
    premise: 'Kulit kusam akibat polusi dan kurang tidur berubah cerah kenyal dengan MatchaGlow Serum.',
    includeModel: true,
    modelId: 'f_02',
    imageARef:
      'Sari — 20–25 yo female, deep warm skin NC45, long wavy black hair, natural dewy glow, crisp cream linen top',
    imageBRef:
      'Frosted sage-green glass dropper bottle 30ml, minimalist white serif label reading MatchaGlow Serum, brushed gold collar and white rubber pipette bulb',
    productKeyFeatures: ['Niacinamide 10% + Matcha Extract', 'Non-sticky rapid absorption'],
    ctaText: 'Coba Sekarang — Diskon 20%',
    visualStyleId: '01_cinematic_realistic',
    duration: '15s',
    aspectRatio: '9:16',
    voiceoverLanguage: 'ID',
  },
  null,
  2,
);

function CopyIconButton({ text, label = 'Salin' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const onCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs border border-white/10 transition-colors"
    >
      {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Tersalin' : label}</span>
    </button>
  );
}

export function GeminiRunnerPage() {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [payloadText, setPayloadText] = useState(SAMPLE_PRODUCT_AD_PAYLOAD);
  const [selectedAction, setSelectedAction] = useState<'auto' | RunnerAction>('auto');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<RunnerApiResponse | null>(null);

  const parsedSummary = useMemo(() => {
    try {
      const obj = JSON.parse(payloadText) as Record<string, unknown>;
      const detectedAction =
        typeof obj.action === 'string' &&
        ['generate_storyboard', 'generate_viral_ideas', 'recommend_models'].includes(obj.action)
          ? (obj.action as RunnerAction)
          : 'generate_storyboard';
      return {
        valid: true as const,
        data: obj,
        detectedAction,
      };
    } catch (err) {
      return {
        valid: false as const,
        error: err instanceof Error ? err.message : 'Format JSON tidak valid',
      };
    }
  }, [payloadText]);

  const effectiveAction: RunnerAction =
    selectedAction === 'auto'
      ? parsedSummary.valid
        ? parsedSummary.detectedAction
        : 'generate_storyboard'
      : selectedAction;

  const handleDownloadSkill = () => {
    const blob = new Blob([GEMINI_BRIDGE_SKILL_MD], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SKILL.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExecute = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResult(null);

    const trimmedKey = apiKey.trim();
    if (!trimmedKey.startsWith('fxp_')) {
      setErrorMsg('API Key Fixprom Pro wajib diawali "fxp_...". Buat atau salin key di menu Developer Tools.');
      return;
    }

    if (!parsedSummary.valid) {
      setErrorMsg(`Payload JSON belum valid: ${parsedSummary.error}`);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/v1-tools?action=${encodeURIComponent(effectiveAction)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${trimmedKey}`,
        },
        body: JSON.stringify(parsedSummary.data),
      });
      const rawText = await response.text();
      let json: RunnerApiResponse | null = null;
      try {
        json = JSON.parse(rawText) as RunnerApiResponse;
      } catch {
        setErrorMsg('Verifikasi ke server Fixprom gagal sementara (respons bukan JSON). Pastikan mengakses lewat https://www.fixprom.com.');
        return;
      }
      if (!response.ok || !json?.success) {
        const msg = String(json?.message || json?.error || '');
        if (/vercel authentication/i.test(msg)) {
          setErrorMsg('Verifikasi ke server Fixprom gagal sementara, silakan coba lagi atau akses melalui domain produksi https://www.fixprom.com.');
        } else {
          setErrorMsg(msg || `API Key Fixprom salah, dicabut, atau request gagal (HTTP ${response.status}).`);
        }
        return;
      }
      setResult(json);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghubungi server Fixprom.');
    } finally {
      setLoading(false);
    }
  };

  const handleIdeaToStoryboard = (idea: ViralIdeaItem) => {
    const nextPayload = {
      action: 'generate_storyboard',
      categoryId: idea.category || 'relatable-animated',
      projectType: idea.category === 'product-story' || idea.category === 'affiliate-marketing' ? 'ad' : 'cinematic',
      ideaTitle: idea.title,
      premise: `${idea.hook} ${idea.premise}`.trim(),
      visualStyleId: '01_cinematic_realistic',
      duration: '15s',
      aspectRatio: '9:16',
      voiceoverLanguage: 'ID',
    };
    setPayloadText(JSON.stringify(nextPayload, null, 2));
    setSelectedAction('auto');
    setResult(null);
  };

  return (
    <div className="min-h-screen bg-[#09090c] text-zinc-100">
      <header className="border-b border-white/8 px-6 py-4">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <NavLink
              to="/developer-tools"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/8 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Developer Tools
            </NavLink>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                Fixprom Gemini Bridge Runner
              </h1>
              <p className="text-xs text-zinc-400">
                Otorisasi API Key Fixprom (<code className="text-amber-300">fxp_...</code>) untuk mengeksekusi payload dari Gemini Web Keahlian di server Fixprom.
              </p>
            </div>
          </div>
          <NavLink
            to="/studio"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-300 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-900 border border-white/10"
          >
            Buka Studio <ExternalLink className="w-3.5 h-3.5" />
          </NavLink>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        {/* Step 1: Gemini SKILL.md Single-File Bridge */}
        <section className="rounded-2xl bg-zinc-900/70 border border-white/8 p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Langkah 1 — Pasang Skill Bridge ke Gemini Web
              </p>
              <h2 className="text-sm font-semibold text-white">
                Unduh file tunggal <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-amber-300">SKILL.md</code> (tanpa folder bersarang / tanpa JSON)
              </h2>
              <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
                Unggah file <code className="text-zinc-200">SKILL.md</code> ini ke{' '}
                <strong className="text-zinc-200">gemini.google.com → Sesuaikan → Keahlian → Upload keahlian</strong>. Di chat Gemini, Anda dapat langsung mengunggah Foto Produk (<code className="text-zinc-200">IMAGE_B</code>) &amp; Foto Model (<code className="text-zinc-200">IMAGE_A</code>), lalu Gemini menghasilkan 1 Payload JSON siap-eksekusi untuk ditempel di bawah.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadSkill}
                className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Unduh SKILL.md
              </button>
              <CopyIconButton text={GEMINI_BRIDGE_SKILL_MD} label="Salin Isi SKILL.md" />
            </div>
          </div>
        </section>

        {/* Step 2 & 3: Authorize & Execute */}
        <form onSubmit={handleExecute} className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl bg-zinc-900/70 border border-white/8 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="payload-json" className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-amber-400" />
                  Langkah 2 — Tempel Payload JSON dari Gemini
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setPayloadText(SAMPLE_PRODUCT_AD_PAYLOAD);
                    setSelectedAction('auto');
                  }}
                  className="text-xs text-amber-400 hover:text-amber-300 underline underline-offset-2"
                >
                  Muat Contoh Product Ad + Model
                </button>
              </div>

              <textarea
                id="payload-json"
                value={payloadText}
                onChange={(e) => setPayloadText(e.target.value)}
                rows={16}
                spellCheck={false}
                className="w-full rounded-xl bg-zinc-950 border border-white/10 focus:border-amber-500/50 focus:outline-none p-3.5 font-mono text-xs text-zinc-200 leading-relaxed"
                placeholder='Tempel JSON dari Gemini di sini, misalnya { "action": "generate_storyboard", ... }'
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                {parsedSummary.valid ? (
                  <span className="text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> JSON valid · Action terdeteksi:{' '}
                    <code className="bg-emerald-950/60 px-1.5 py-0.5 rounded">{parsedSummary.detectedAction}</code>
                  </span>
                ) : (
                  <span className="text-rose-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> {parsedSummary.error}
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <span className="text-zinc-500">Mode Eksekusi:</span>
                  <select
                    value={selectedAction}
                    onChange={(e) => setSelectedAction(e.target.value as 'auto' | RunnerAction)}
                    className="bg-zinc-950 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-200"
                  >
                    <option value="auto">Otomatis dari JSON</option>
                    <option value="generate_storyboard">generate_storyboard (2 Kredit)</option>
                    <option value="generate_viral_ideas">generate_viral_ideas (1 Kredit)</option>
                    <option value="recommend_models">recommend_models (Gratis)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-zinc-900/70 border border-white/8 p-5 space-y-4">
              <div className="space-y-1">
                <label htmlFor="fixprom-api-key" className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                  <Key className="w-4 h-4 text-amber-400" />
                  Langkah 3 — Masukkan API Key Fixprom Pro
                </label>
                <p className="text-xs text-zinc-400">
                  Diperiksa langsung ke server Fixprom (Pro tier + batas IP perangkat + kredit). Belum punya key?{' '}
                  <NavLink to="/developer-tools" className="text-amber-400 hover:underline">
                    Buat di Developer Tools
                  </NavLink>.
                </p>
              </div>

              <div className="relative">
                <input
                  id="fixprom-api-key"
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="fxp_..."
                  autoComplete="off"
                  className="w-full rounded-xl bg-zinc-950 border border-white/10 focus:border-amber-500/50 focus:outline-none px-3.5 py-2.5 pr-10 font-mono text-xs text-zinc-100"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1"
                  aria-label={showKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {parsedSummary.valid && (
                <div className="rounded-xl bg-zinc-950/90 border border-white/8 p-3.5 space-y-1.5 text-xs">
                  <p className="font-semibold text-zinc-300">Ringkasan Payload Terbaca</p>
                  <p className="text-zinc-400">
                    Produk / Judul:{' '}
                    <span className="text-zinc-100">
                      {String(parsedSummary.data.productOrTitle || parsedSummary.data.ideaTitle || parsedSummary.data.topic || '—')}
                    </span>
                  </p>
                  <p className="text-zinc-400">
                    Model (`IMAGE_A`):{' '}
                    <span className="text-amber-300">
                      {parsedSummary.data.includeModel === false
                        ? 'Tanpa Model'
                        : String(parsedSummary.data.modelId || (parsedSummary.data.imageARef ? 'custom_upload' : 'auto'))}
                    </span>
                  </p>
                  <p className="text-zinc-400">
                    Referensi Produk (`IMAGE_B`):{' '}
                    <span className={parsedSummary.data.imageBRef ? 'text-emerald-400' : 'text-zinc-500'}>
                      {parsedSummary.data.imageBRef ? 'Terisi' : 'Belum ada'}
                    </span>
                  </p>
                  <p className="text-zinc-400">
                    Format:{' '}
                    <span className="text-zinc-200">
                      {String(parsedSummary.data.duration || '10s')} · {String(parsedSummary.data.aspectRatio || '9:16')} · VO {String(parsedSummary.data.voiceoverLanguage || 'ID')}
                    </span>
                  </p>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl bg-rose-950/50 border border-rose-500/30 p-3 text-xs text-rose-200 flex gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !parsedSummary.valid}
                className={clsx(
                  'w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-colors',
                  loading || !parsedSummary.valid
                    ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                    : 'bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-500/15',
                )}
              >
                <Play className="w-3.5 h-3.5" />
                {loading ? 'Mengotorisasi & Memproses...' : `Otorisasi & Jalankan (${effectiveAction})`}
              </button>
            </div>
          </div>
        </form>

        {/* Results Section */}
        {result && (
          <section className="space-y-6">
            {result.flowstoryboard && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-semibold">
                    Otorisasi Server Berhasil
                  </span>
                  {result.meta?.duration && (
                    <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10 text-zinc-200">
                      Durasi: {result.meta.duration}
                    </span>
                  )}
                  {result.meta?.aspectRatio && (
                    <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10 text-zinc-200">
                      Rasio: {result.meta.aspectRatio}
                    </span>
                  )}
                  {result.meta?.voiceoverLanguage && (
                    <span className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/10 text-zinc-200">
                      VO: {result.meta.voiceoverLanguage}
                    </span>
                  )}
                  {result.meta?.includeModel !== false && result.meta?.modelId && (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/25">
                      OUTFIT_3_QUARTER_VIEW · Model: {result.meta.modelId}
                    </span>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-zinc-900/70 border border-white/8 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                        <Layers className="w-4 h-4" /> Code Block 1 — Image JSON (9 Panel)
                      </h3>
                      <CopyIconButton text={JSON.stringify(result.flowstoryboard.imageJson || {}, null, 2)} />
                    </div>
                    <pre className="max-h-96 overflow-auto rounded-xl bg-zinc-950 border border-white/8 p-3 text-[11px] font-mono text-zinc-300 whitespace-pre-wrap">
                      {JSON.stringify(result.flowstoryboard.imageJson || {}, null, 2)}
                    </pre>
                  </div>

                  <div className="rounded-2xl bg-zinc-900/70 border border-white/8 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-violet-400 flex items-center gap-1.5">
                        <Film className="w-4 h-4" /> Code Block 2 — Video JSON
                      </h3>
                      <CopyIconButton text={JSON.stringify(result.flowstoryboard.videoJson || {}, null, 2)} />
                    </div>
                    <pre className="max-h-96 overflow-auto rounded-xl bg-zinc-950 border border-white/8 p-3 text-[11px] font-mono text-zinc-300 whitespace-pre-wrap">
                      {JSON.stringify(result.flowstoryboard.videoJson || {}, null, 2)}
                    </pre>
                  </div>
                </div>

                {result.flowstoryboard.copyAllVideoPrompts && (
                  <div className="rounded-2xl bg-zinc-900/70 border border-white/8 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                        Copy All Video Generation Prompts
                      </h3>
                      <CopyIconButton text={result.flowstoryboard.copyAllVideoPrompts} />
                    </div>
                    <pre className="max-h-80 overflow-auto rounded-xl bg-zinc-950 border border-white/8 p-3 text-xs font-mono text-zinc-300 whitespace-pre-wrap">
                      {result.flowstoryboard.copyAllVideoPrompts}
                    </pre>
                  </div>
                )}

                {Array.isArray(result.flowstoryboard.clipPrompts) && result.flowstoryboard.clipPrompts.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Prompt Video Per Klip ({result.flowstoryboard.clipPrompts.length} Panel)
                    </h3>
                    <div className="grid md:grid-cols-3 gap-3">
                      {result.flowstoryboard.clipPrompts.map((clip) => (
                        <div key={clip.sceneCode} className="rounded-xl bg-zinc-900/70 border border-white/8 p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-amber-300">
                              {clip.sceneCode} · {clip.timeSlot}
                            </span>
                            <CopyIconButton text={clip.videoPrompt} label="Salin" />
                          </div>
                          <p className="text-xs font-medium text-white">{clip.beatTitle}</p>
                          <p className="text-[11px] text-zinc-400 leading-relaxed line-clamp-5">{clip.videoPrompt}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {Array.isArray(result.ideas) && result.ideas.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Hasil Ide Viral ({result.ideas.length})
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {result.ideas.map((idea, idx) => (
                    <div key={idea.id || idx} className="rounded-xl bg-zinc-900/70 border border-white/8 p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-white">{idea.title}</h4>
                        <button
                          type="button"
                          onClick={() => handleIdeaToStoryboard(idea)}
                          className="shrink-0 text-xs px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30"
                        >
                          Pakai → Storyboard
                        </button>
                      </div>
                      <p className="text-xs text-amber-200/90">Hook: {idea.hook}</p>
                      <p className="text-xs text-zinc-400 leading-relaxed">{idea.premise}</p>
                      {idea.viralMetrics && (
                        <p className="text-[11px] text-zinc-500">
                          Viral {idea.viralMetrics.viralScore ?? '-'}% · Hook {idea.viralMetrics.hookScore ?? '-'}% · Retensi {idea.viralMetrics.retentionScore ?? '-'}%
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {Array.isArray(result.data) && result.data.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Top {result.data.length} Rekomendasi Model AI Product Ad
                </h3>
                <div className="grid md:grid-cols-3 gap-3">
                  {result.data.map((m) => (
                    <div key={m.id} className="rounded-xl bg-zinc-900/70 border border-white/8 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <code className="text-xs font-bold text-amber-300">{m.id}</code>
                        <span className="text-xs text-emerald-400 font-semibold">Match {m.matchScore}%</span>
                      </div>
                      <p className="text-sm font-semibold text-white">{m.label}</p>
                      <p className="text-xs text-zinc-400">{m.matchReason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
