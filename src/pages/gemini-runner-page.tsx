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
  SlidersHorizontal,
  MousePointerClick,
} from 'lucide-react';
import clsx from 'clsx';
import { FixpromLogo } from '@/components/ui/fixprom-logo';
import { CONTENT_CATEGORIES } from '@/context-engine';
import {
  MCP_CATEGORY_GROUPS,
  MCP_PRODUCT_AD_SUBCATEGORIES,
  MCP_TARGET_VIDEO_MODELS,
  resolveMcpCategorySmartDefaults,
} from '@/lib/flowstoryboard/mcp-quick-pick-catalog.mjs';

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
  cameraMode?: string;
  storyBeats?: string[];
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
description: FlowStoryboard-Pro v2.7 Gemini Web Bridge Skill for Fixprom. Guides users in 3 quick choices (6 Category Groups -> Specific Category -> Smart Auto-Defaults with Best Visual Style + 2 Matched Alternatives, 3 Credits JSON vs 15 Credits Photo+Visual), reads IMAGE_B / IMAGE_A photos, and outputs a ready-to-run JSON Payload for https://www.fixprom.com/#/gemini-runner.
---

# FlowStoryboard-Pro v2.7 — Gemini Bridge Skill (Alur Pilihan Singkat 3 Langkah)

## Kebijakan Fail-Closed (Wajib Dipatuhi)
1. **DILARANG mengarang atau menghasilkan Image JSON 9-panel maupun Video JSON secara lokal.**
2. Tugas Anda di Gemini Web adalah memandu user dengan **pilihan singkat bertahap (maks 5–6 opsi per langkah, tanpa menumpuk daftar 31 kategori + 26 gaya sekaligus)**, membaca visual foto produk (\`IMAGE_B\`) dan foto model (\`IMAGE_A\`) bila diunggah di chat, lalu mengeluarkan **1 blok JSON Payload** siap-eksekusi.
3. Eksekusi & otorisasi API Key Fixprom (\`fxp_...\`) dilakukan di **https://www.fixprom.com/#/gemini-runner** *(atau user bisa langsung memakai Pemilih Tombol Visual 1-Klik di halaman tersebut)*.

## Alur Pilihan Cepat Bertahap (31 Kategori Lengkap Dikelompokkan per Grup — Dilarang Auto-Skip)
### Langkah 1 — Tampilkan Seluruh 31 Kategori Resmi yang Dikelompokkan Rapi dalam 6 Grup:
- **ATURAN WAJIB (DILARANG AUTO-SKIP):** Jangan pernah menebak atau langsung mengarahkan user ke 1 kategori tertentu (misalnya \`time-travel\`) sebelum user memilih! Selalu tampilkan daftar lengkap **31 kategori Fixprom** yang dikelompokkan rapi di bawah 6 grup berikut agar user leluasa memilih 1 kategori:
  - \`A\` 🛍️ **Iklan Produk & Affiliate (2 Kategori + 6 Sub-Produk):** \`product-story\` *(Cerita Produk & Iklan AI: 1 Skincare, 2 F&B, 3 Gadget, 4 Fashion, 5 Luxury, 6 SaaS)*, \`affiliate-marketing\` *(Affiliate & Review TikTok/Shopee)*
  - \`B\` 🎬 **Storytelling & Hiburan Viral (6 Kategori):** \`time-travel\` *(Perjalanan Waktu & POV Sejarah)*, \`stickman\` *(Animasi Stickman)*, \`pov-experience\` *(Pengalaman POV)*, \`relatable-animated\` *(Cerita Animasi Relatable)*, \`microdrama\` *(Microdrama & Mini Seri)*, \`what-if\` *(Bagaimana Jika & Realitas Alternatif)*
  - \`C\` ✨ **Visual AI, Restorasi & Animasi (6 Kategori):** \`satisfying-restoration\` *(Video Satisfying & Restorasi)*, \`miniature-giant\` *(Dunia Miniatur & Raksasa)*, \`fantasy-mythology\` *(Fantasi & Mitologi)*, \`ai-transformation\` *(Transformasi AI & Before-After)*, \`scenic-aesthetic\` *(Visual Scenic & Estetik)*, \`kids-animation\` *(Animasi Edukasi & Cerita Anak)*
  - \`D\` 🔬 **Edukasi, Fakta & Misteri (2 Kategori):** \`educational-facts\` *(Fakta Edukatif & Rasa Ingin Tahu)*, \`mystery-horror\` *(Misteri, Horor & Tak Terjelaskan)*
  - \`E\` 🐾 **Sosial, Komedi, Hewan & Kuliner (5 Kategori):** \`animal-pet\` *(Hewan & POV Peliharaan)*, \`comedy-meme\` *(Komedi, Meme & Reaksi)*, \`social-relationship\` *(Kehidupan Sosial & Hubungan)*, \`challenges-journey\` *(Tantangan & Perjalanan Pribadi)*, \`food-imagination\` *(Makanan & Imajinasi)*
  - \`F\` 🛠️ **Tutorial & How-To Praktis (10 Kategori):** \`howto-cooking\` *(Memasak & Resep Viral)*, \`howto-diy\` *(DIY & Kerajinan Kreatif)*, \`howto-repair\` *(Reparasi & Perawatan Mandiri)*, \`howto-home-hacks\` *(Home Hacks & Trik Rumah Tangga)*, \`howto-gardening\` *(Berkebun & Tanaman Hijau)*, \`howto-survival\` *(Survival & Alam Terbuka)*, \`howto-outdoor\` *(Keterampilan Outdoor & Petualangan)*, \`howto-science\` *(Sains & Eksperimen Visual)*, \`howto-art\` *(Seni, Ilustrasi & Gambar Kreatif)*, \`howto-productivity\` *(Produktivitas & Alur Kerja Efisien)*

### Langkah 2 — Setelah User Memilih 1 dari 31 Kategori, Isi Auto-Default Cerdas:
- Setelah user memilih 1 kategori spesifik dari 31 kategori di atas (+ opsional topik / unggah foto \`IMAGE_B\` produk & \`IMAGE_A\` model di chat), **otomatis isi parameter terbaik tanpa menanyakan satu per satu**:
  - **Gaya Visual Otomatis:** Sesuaikan dengan kategori *(mis. \`25_imax_epic_historical\` untuk Time Travel, \`23_macro_asmr_culinary\` untuk Restorasi/Masak, \`11_stickman\` untuk Stickman, \`24_quiet_luxury_editorial\` untuk Fashion/Skincare; khusus Fashion WITH Model otomatis sertakan OUTFIT 3 QUARTER VIEW di CODE BLOCK 1)*.
  - **Default Cerdas:** \`duration: "15s"\`, \`aspectRatio: "9:16"\`, \`cameraMode: "auto"\`, \`voiceoverLanguage: "ID"\` *(atau \`"NONE"\` untuk kategori visual murni)*, \`targetModel: "universal-neutral"\`.
  - Tawarkan cukup **2 pilihan eksekusi**:
    1. **⚡ 3 Kredit — Prompt JSON Cepat** (\`useReferenceBundle: false\`)
    2. **🖼️ 15 Kredit — Kunci Foto Referensi+Model + Render Visual** (\`useReferenceBundle: true, renderImage: true\`, mendukung upload foto di chat atau model \`f_01..f_07, m_01..m_02\`)
    *(Atau tanyakan apakah ingin mengubah Durasi/Rasio/Bahasa/Engine sebelum JSON dibuat).*

## Output Wajib Setelah Pilihan Terkonfirmasi
Keluarkan **1 blok JSON** siap tempel ke **https://www.fixprom.com/#/gemini-runner**:

\`\`\`json
{
  "action": "generate_storyboard",
  "categoryId": "product-story",
  "projectType": "ad",
  "productCategory": "4",
  "productOrTitle": "<Nama Produk / Judul>",
  "premise": "<Premis singkat>",
  "includeModel": true,
  "useReferenceBundle": false,
  "renderImage": false,
  "modelId": "none",
  "imageARef": "<Deskripsi visual model IMAGE_A jika ada foto di chat>",
  "imageBRef": "<Deskripsi visual produk IMAGE_B jika ada foto di chat>",
  "visualStyleId": "24_quiet_luxury_editorial",
  "cameraMode": "auto",
  "duration": "15s",
  "aspectRatio": "9:16",
  "voiceoverLanguage": "ID",
  "dialogueMode": "auto",
  "targetModel": "universal-neutral"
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
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-paper-subtle text-ink text-xs font-medium border border-paper-line transition-colors cursor-pointer"
    >
      {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? 'Tersalin' : label}</span>
    </button>
  );
}

export function GeminiRunnerPage() {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [inputTab, setInputTab] = useState<'visual_1click' | 'paste_json'>('visual_1click');
  const [quickGroupId, setQuickGroupId] = useState<string>('all');
  const [quickCategoryId, setQuickCategoryId] = useState<string>('time-travel');
  const [quickProductSubId, setQuickProductSubId] = useState<string>('4');
  const [quickUseBundle, setQuickUseBundle] = useState<boolean>(false);
  const [quickVisualStyleId, setQuickVisualStyleId] = useState<string>('25_imax_epic_historical');
  const [quickDuration, setQuickDuration] = useState<string>('15s');
  const [quickAspectRatio, setQuickAspectRatio] = useState<string>('9:16');
  const [quickCameraMode, setQuickCameraMode] = useState<string>('auto');
  const [quickVoLang, setQuickVoLang] = useState<string>('ID');
  const [quickTargetModel, setQuickTargetModel] = useState<string>('universal-neutral');
  const [quickTopic, setQuickTopic] = useState<string>('');
  const [showQuickAdvanced, setShowQuickAdvanced] = useState<boolean>(false);
  const [payloadText, setPayloadText] = useState(SAMPLE_PRODUCT_AD_PAYLOAD);
  const [selectedAction, setSelectedAction] = useState<'auto' | RunnerAction>('auto');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<RunnerApiResponse | null>(null);

  const syncQuickPayload = (overrides?: Partial<{
    categoryId: string;
    productSubId: string;
    useBundle: boolean;
    visualStyleId: string;
    duration: string;
    aspectRatio: string;
    cameraMode: string;
    voLang: string;
    targetModel: string;
    topic: string;
    action: RunnerAction;
  }>) => {
    const cat = overrides?.categoryId ?? quickCategoryId;
    const prodSub = overrides?.productSubId ?? quickProductSubId;
    const isAd = cat === 'product-story' || cat === 'affiliate-marketing';
    const bundle = overrides?.useBundle ?? quickUseBundle;
    const styleId = overrides?.visualStyleId ?? quickVisualStyleId;
    const dur = overrides?.duration ?? quickDuration;
    const ratio = overrides?.aspectRatio ?? quickAspectRatio;
    const cam = overrides?.cameraMode ?? quickCameraMode;
    const vo = overrides?.voLang ?? quickVoLang;
    const tgt = overrides?.targetModel ?? quickTargetModel;
    const top = overrides?.topic ?? quickTopic;
    const act = overrides?.action ?? 'generate_storyboard';

    const built = act === 'generate_viral_ideas'
      ? {
          action: 'generate_viral_ideas',
          category: cat,
          topic: top || 'Konsep cerita viral yang segar dan memancing diskusi penonton',
          count: 3,
          duration: dur,
          cameraMode: cam,
          targetModel: tgt,
        }
      : {
          action: 'generate_storyboard',
          categoryId: cat,
          projectType: isAd ? 'ad' : 'cinematic',
          ...(cat === 'product-story' ? { productCategory: prodSub, includeModel: true } : {}),
          productOrTitle: top || (isAd ? 'Produk Unggulan Brand' : `Storyboard ${cat}`),
          premise: top || 'Susun alur cerita viral ber-retensi tinggi sesuai kategori terpilih.',
          useReferenceBundle: bundle,
          renderImage: bundle,
          visualStyleId: styleId,
          cameraMode: cam,
          duration: dur,
          aspectRatio: ratio,
          voiceoverLanguage: vo,
          targetModel: tgt,
        };
    setPayloadText(JSON.stringify(built, null, 2));
    setSelectedAction('auto');
  };

  const applyQuickCategory = (nextCatId: string, nextProdSubId = quickProductSubId) => {
    const smart = resolveMcpCategorySmartDefaults(
      nextCatId,
      nextCatId === 'product-story' ? nextProdSubId : ''
    );
    setQuickCategoryId(nextCatId);
    setQuickProductSubId(nextProdSubId);
    setQuickVisualStyleId(smart.visualStyleId);
    setQuickVoLang(smart.voiceoverLanguage);
    setQuickDuration(smart.duration);
    setQuickAspectRatio(smart.aspectRatio);
    setQuickCameraMode(smart.cameraMode);
    syncQuickPayload({
      categoryId: nextCatId,
      productSubId: nextProdSubId,
      visualStyleId: smart.visualStyleId,
      voLang: smart.voiceoverLanguage,
      duration: smart.duration,
      aspectRatio: smart.aspectRatio,
      cameraMode: smart.cameraMode,
    });
  };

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
    <div className="min-h-screen theme-editorial bg-paper text-ink">
      <header className="border-b border-paper-line bg-paper/92 backdrop-blur-md sticky top-0 z-20 px-4 sm:px-6 py-3.5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <NavLink
              to="/developer-tools"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink px-2.5 py-1.5 rounded-lg bg-white hover:bg-paper-subtle border border-paper-line transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Developer Tools
            </NavLink>
            <div className="flex items-center gap-2.5">
              <FixpromLogo className="w-8 h-8" />
              <div>
                <h1 className="font-display text-base sm:text-lg font-bold text-ink flex items-center gap-1.5 leading-tight">
                  Fixprom Gemini Bridge Runner
                </h1>
                <p className="text-xs text-ink-secondary">
                  Otorisasi API Key Fixprom (<code className="text-cinema-accent font-mono">fxp_...</code>) untuk mengeksekusi payload Gemini Web.
                </p>
              </div>
            </div>
          </div>
          <NavLink
            to="/studio"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-paper px-3.5 py-1.5 rounded-xl bg-ink hover:bg-[#292826] transition-colors"
          >
            Buka Studio <ExternalLink className="w-3.5 h-3.5" />
          </NavLink>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Step 1: Gemini SKILL.md Single-File Bridge */}
        <section className="rounded-xl bg-white border border-paper-line p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-cinema-accent">
                Langkah 1 — Pasang Skill Bridge ke Gemini Web
              </p>
              <h2 className="font-display text-base font-bold text-ink">
                Unduh file tunggal <code className="bg-paper-subtle px-1.5 py-0.5 rounded text-cinema-accent border border-paper-line font-mono text-xs">SKILL.md</code> (tanpa folder bersarang / tanpa JSON)
              </h2>
              <p className="text-xs text-ink-secondary max-w-2xl leading-relaxed">
                Unggah file <code className="text-ink font-mono">SKILL.md</code> ini ke{' '}
                <strong className="text-ink">gemini.google.com → Sesuaikan → Keahlian → Upload keahlian</strong>. Di chat Gemini, Anda dapat langsung mengunggah Foto Produk (<code className="text-ink font-mono">IMAGE_B</code>) &amp; Foto Model (<code className="text-ink font-mono">IMAGE_A</code>), lalu Gemini menghasilkan 1 Payload JSON siap-eksekusi untuk ditempel di bawah.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadSkill}
                className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl bg-ink hover:bg-[#292826] text-paper transition-colors cursor-pointer"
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
            <div className="rounded-xl bg-white border border-paper-line p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper-line pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInputTab('visual_1click');
                      syncQuickPayload();
                    }}
                    className={clsx(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer',
                      inputTab === 'visual_1click'
                        ? 'bg-ink text-paper border-ink'
                        : 'bg-paper text-ink-secondary border-paper-line hover:text-ink'
                    )}
                  >
                    <MousePointerClick className="w-3.5 h-3.5" />
                    Pilih Parameter 1-Klik
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputTab('paste_json')}
                    className={clsx(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer',
                      inputTab === 'paste_json'
                        ? 'bg-ink text-paper border-ink'
                        : 'bg-paper text-ink-secondary border-paper-line hover:text-ink'
                    )}
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    Tempel Payload JSON dari Gemini
                  </button>
                </div>

                {inputTab === 'paste_json' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPayloadText(SAMPLE_PRODUCT_AD_PAYLOAD);
                      setSelectedAction('auto');
                    }}
                    className="text-xs font-semibold text-cinema-accent hover:underline underline-offset-2 cursor-pointer"
                  >
                    Muat Contoh Product Ad + Model
                  </button>
                )}
              </div>

              {inputTab === 'visual_1click' ? (
                <div className="space-y-4">
                  {/* Filter Grup + Seluruh 31 Kategori Terkelompok */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="text-xs font-bold text-ink">
                        1. Pilih dari 31 Kategori Konten (Dikelompokkan per Grup)
                      </p>
                      <span className="text-[11px] font-medium text-ink-secondary">
                        Klik filter grup atau pilih langsung dari daftar 31 kategori
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setQuickGroupId('all')}
                        className={clsx(
                          'px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer',
                          quickGroupId === 'all'
                            ? 'bg-cinema-accent text-white border-cinema-accent'
                            : 'bg-paper text-ink-secondary border-paper-line hover:text-ink'
                        )}
                      >
                        📋 Semua 31 Kategori
                      </button>
                      {MCP_CATEGORY_GROUPS.map((grp) => {
                        const active = quickGroupId === grp.id;
                        return (
                          <button
                            key={grp.id}
                            type="button"
                            onClick={() => setQuickGroupId(active ? 'all' : grp.id)}
                            className={clsx(
                              'px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer',
                              active
                                ? 'bg-cinema-accent text-white border-cinema-accent'
                                : 'bg-paper text-ink-secondary border-paper-line hover:text-ink'
                            )}
                          >
                            {grp.icon} {grp.title} ({grp.categoryIds.length})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Daftar Lengkap 31 Kategori per Grup (Tanpa Auto-Skip) */}
                  {(() => {
                    const visibleGroups =
                      quickGroupId === 'all'
                        ? MCP_CATEGORY_GROUPS
                        : MCP_CATEGORY_GROUPS.filter((g) => g.id === quickGroupId);
                    const smartRec = resolveMcpCategorySmartDefaults(
                      quickCategoryId,
                      quickCategoryId === 'product-story' ? quickProductSubId : ''
                    );
                    return (
                      <>
                        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                          {visibleGroups.map((grp) => (
                            <div
                              key={grp.id}
                              className="p-3 rounded-xl bg-paper/70 border border-paper-line space-y-2"
                            >
                              <div className="flex items-center justify-between text-xs font-bold text-ink">
                                <span>
                                  {grp.code}. {grp.icon} {grp.title}
                                </span>
                                <span className="text-[11px] font-mono text-ink-muted">
                                  {grp.categoryIds.length} Kategori
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {grp.categoryIds.map((cid) => {
                                  const catObj = CONTENT_CATEGORIES.find((c) => c.id === cid);
                                  const isSel = quickCategoryId === cid;
                                  return (
                                    <button
                                      key={cid}
                                      type="button"
                                      onClick={() => applyQuickCategory(cid)}
                                      className={clsx(
                                        'px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer',
                                        isSel
                                          ? 'bg-ink text-paper border-ink'
                                          : 'bg-white text-ink-secondary border-paper-line hover:text-ink'
                                      )}
                                    >
                                      {catObj?.name || cid}
                                    </button>
                                  );
                                })}
                              </div>
                              {grp.isCommercialGroup && (
                                <div className="pt-1 border-t border-paper-line/70 flex flex-wrap items-center gap-1.5">
                                  <span className="text-[11px] font-semibold text-ink-muted mr-1">
                                    Sub-produk Iklan:
                                  </span>
                                  {MCP_PRODUCT_AD_SUBCATEGORIES.map((sub) => {
                                    const isSel =
                                      quickCategoryId === 'product-story' &&
                                      quickProductSubId === sub.id;
                                    return (
                                      <button
                                        key={sub.id}
                                        type="button"
                                        onClick={() => applyQuickCategory('product-story', sub.id)}
                                        className={clsx(
                                          'px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer',
                                          isSel
                                            ? 'bg-cinema-accent text-white border-cinema-accent'
                                            : 'bg-white text-ink-secondary border-paper-line hover:text-ink'
                                        )}
                                      >
                                        {sub.name}
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Mode Kredit 3 vs 15 Kredit */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setQuickUseBundle(false);
                              syncQuickPayload({ useBundle: false });
                            }}
                            className={clsx(
                              'p-2.5 rounded-xl border text-left transition-colors cursor-pointer',
                              !quickUseBundle
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                : 'bg-paper border-paper-line text-ink-secondary'
                            )}
                          >
                            <div className="text-xs font-bold">⚡ 3 Kredit — Prompt JSON Cepat</div>
                            <div className="text-xs opacity-80">Semua kategori · Siap copy-paste</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setQuickUseBundle(true);
                              syncQuickPayload({ useBundle: true });
                            }}
                            className={clsx(
                              'p-2.5 rounded-xl border text-left transition-colors cursor-pointer',
                              quickUseBundle
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                                : 'bg-paper border-paper-line text-ink-secondary'
                            )}
                          >
                            <div className="text-xs font-bold">🖼️ 15 Kredit — Referensi + Render Visual</div>
                            <div className="text-xs opacity-80">Kunci foto referensi + gambar grid otomatis</div>
                          </button>
                        </div>

                        {/* Auto-Default Cerdas + 2 Alternatif Cocok */}
                        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-emerald-900">
                              ✨ Auto-Default Cerdas (Otomatis Sesuai Kategori)
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowQuickAdvanced((v) => !v)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-cinema-accent hover:underline cursor-pointer"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                              {showQuickAdvanced ? 'Tutup Ubah Parameter' : 'Ubah Parameter (Opsional)'}
                            </button>
                          </div>
                          <p className="text-xs text-emerald-900/80">{smartRec.styleReason}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              { id: smartRec.visualStyleId, name: `⭐ ${smartRec.visualStyleName}` },
                              ...smartRec.alternatives.map((a) => ({ id: a.id, name: `Alternatif: ${a.name}` })),
                            ].map((st) => (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => {
                                  setQuickVisualStyleId(st.id);
                                  syncQuickPayload({ visualStyleId: st.id });
                                }}
                                className={clsx(
                                  'px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer',
                                  quickVisualStyleId === st.id
                                    ? 'bg-emerald-800 text-white border-emerald-800'
                                    : 'bg-white text-ink border-paper-line hover:border-emerald-500'
                                )}
                              >
                                {st.name}
                              </button>
                            ))}
                          </div>
                        </div>

                        {showQuickAdvanced && (
                          <div className="p-3.5 rounded-xl bg-paper border border-paper-line space-y-3 text-xs">
                            <div className="space-y-1.5">
                              <span className="font-semibold text-ink block">Durasi Video</span>
                              <div className="flex flex-wrap gap-1.5">
                                {['10s', '15s', '30s', '60s'].map((d) => (
                                  <button
                                    key={d}
                                    type="button"
                                    onClick={() => {
                                      setQuickDuration(d);
                                      syncQuickPayload({ duration: d });
                                    }}
                                    className={clsx(
                                      'px-2.5 py-1 rounded-full border font-semibold cursor-pointer',
                                      quickDuration === d ? 'bg-ink text-paper border-ink' : 'bg-white text-ink border-paper-line'
                                    )}
                                  >
                                    {d}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <span className="font-semibold text-ink block">Target Platform & Rasio</span>
                              <div className="flex flex-wrap gap-1.5">
                                {[
                                  { id: '9:16', label: 'TikTok/Shorts (9:16)' },
                                  { id: '16:9', label: 'YouTube (16:9)' },
                                  { id: '1:1', label: 'Square (1:1)' },
                                  { id: '4:5', label: 'Feed (4:5)' },
                                ].map((r) => (
                                  <button
                                    key={r.id}
                                    type="button"
                                    onClick={() => {
                                      setQuickAspectRatio(r.id);
                                      syncQuickPayload({ aspectRatio: r.id });
                                    }}
                                    className={clsx(
                                      'px-2.5 py-1 rounded-full border font-semibold cursor-pointer',
                                      quickAspectRatio === r.id ? 'bg-ink text-paper border-ink' : 'bg-white text-ink border-paper-line'
                                    )}
                                  >
                                    {r.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <span className="font-semibold text-ink block">Mode Kamera & Voiceover</span>
                              <div className="flex flex-wrap gap-1.5">
                                {[
                                  { id: 'auto', label: 'Kamera Otomatis' },
                                  { id: 'vlog_host', label: 'VLOG Selfie' },
                                  { id: 'first_person_pov', label: 'First-Person POV' },
                                  { id: 'cinematic_third_person', label: 'Sinematik' },
                                ].map((c) => (
                                  <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => {
                                      setQuickCameraMode(c.id);
                                      syncQuickPayload({ cameraMode: c.id });
                                    }}
                                    className={clsx(
                                      'px-2.5 py-1 rounded-full border font-semibold cursor-pointer',
                                      quickCameraMode === c.id ? 'bg-ink text-paper border-ink' : 'bg-white text-ink border-paper-line'
                                    )}
                                  >
                                    {c.label}
                                  </button>
                                ))}
                                {['ID', 'EN', 'NONE'].map((vo) => (
                                  <button
                                    key={vo}
                                    type="button"
                                    onClick={() => {
                                      setQuickVoLang(vo);
                                      syncQuickPayload({ voLang: vo });
                                    }}
                                    className={clsx(
                                      'px-2.5 py-1 rounded-full border font-semibold cursor-pointer',
                                      quickVoLang === vo ? 'bg-cinema-accent text-white border-cinema-accent' : 'bg-white text-ink border-paper-line'
                                    )}
                                  >
                                    VO: {vo}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <span className="font-semibold text-ink block">Target Model AI Video</span>
                              <div className="flex flex-wrap gap-1.5">
                                {MCP_TARGET_VIDEO_MODELS.slice(0, 6).map((m) => (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => {
                                      setQuickTargetModel(m.id);
                                      syncQuickPayload({ targetModel: m.id });
                                    }}
                                    className={clsx(
                                      'px-2.5 py-1 rounded-full border font-semibold cursor-pointer',
                                      quickTargetModel === m.id ? 'bg-ink text-paper border-ink' : 'bg-white text-ink border-paper-line'
                                    )}
                                  >
                                    {m.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <label htmlFor="quick-topic" className="text-xs font-bold text-ink block">
                            Topik / Nama Produk Singkat (Opsional)
                          </label>
                          <input
                            id="quick-topic"
                            type="text"
                            value={quickTopic}
                            onChange={(e) => {
                              setQuickTopic(e.target.value);
                              syncQuickPayload({ topic: e.target.value });
                            }}
                            placeholder="Kosongkan untuk konsep otomatis atau tulis 1 kalimat singkat..."
                            className="w-full rounded-xl bg-paper border border-paper-line focus:border-ink focus:outline-none px-3.5 py-2 text-xs text-ink"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => syncQuickPayload({ action: 'generate_storyboard' })}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-paper border border-paper-line hover:border-ink text-ink cursor-pointer"
                          >
                            Mode: Susun Storyboard ({quickUseBundle ? '15' : '3'} Kredit)
                          </button>
                          <button
                            type="button"
                            onClick={() => syncQuickPayload({ action: 'generate_viral_ideas' })}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-paper border border-paper-line hover:border-ink text-ink cursor-pointer"
                          >
                            Mode: Cari 3 Ide Viral Dulu (3 Kredit)
                          </button>
                        </div>
                      </>
                    );
                  })()}
                </div>
              ) : (
                <textarea
                  id="payload-json"
                  value={payloadText}
                  onChange={(e) => setPayloadText(e.target.value)}
                  rows={16}
                  spellCheck={false}
                  className="w-full rounded-xl bg-paper border border-paper-line focus:border-ink focus:outline-none p-3.5 font-mono text-xs text-ink leading-relaxed"
                  placeholder='Tempel JSON dari Gemini di sini, misalnya { "action": "generate_storyboard", ... }'
                />
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                {parsedSummary.valid ? (
                  <span className="text-emerald-800 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> Payload siap · Action:{' '}
                    <code className="bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded font-mono">{parsedSummary.detectedAction}</code>
                  </span>
                ) : (
                  <span className="text-red-700 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" /> {parsedSummary.error}
                  </span>
                )}

                <div className="flex items-center gap-2">
                  <span className="text-ink-muted">Mode Eksekusi:</span>
                  <select
                    value={selectedAction}
                    onChange={(e) => setSelectedAction(e.target.value as 'auto' | RunnerAction)}
                    className="bg-white border border-paper-line rounded-lg px-2 py-1 text-xs text-ink"
                  >
                    <option value="auto">Otomatis dari Pilihan</option>
                    <option value="generate_storyboard">generate_storyboard (3 / 15 Kredit)</option>
                    <option value="generate_viral_ideas">generate_viral_ideas (1 Ide = 1 Kredit)</option>
                    <option value="recommend_models">recommend_models (Gratis)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl bg-white border border-paper-line p-5 space-y-4">
              <div className="space-y-1">
                <label htmlFor="fixprom-api-key" className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-2">
                  <Key className="w-4 h-4 text-cinema-accent" />
                  Langkah 3 — Masukkan API Key Fixprom Pro
                </label>
                <p className="text-xs text-ink-secondary">
                  Diperiksa langsung ke server Fixprom (Pro tier + batas IP perangkat + kredit). Belum punya key?{' '}
                  <NavLink to="/developer-tools" className="text-cinema-accent font-semibold hover:underline">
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
                  className="w-full rounded-xl bg-paper border border-paper-line focus:border-ink focus:outline-none px-3.5 py-2.5 pr-10 font-mono text-xs text-ink"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink p-1 cursor-pointer"
                  aria-label={showKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {parsedSummary.valid && (
                <div className="rounded-xl bg-paper border border-paper-line p-3.5 space-y-1.5 text-xs">
                  <p className="font-semibold text-ink">Ringkasan Payload Terbaca</p>
                  <p className="text-ink-secondary">
                    Produk / Judul:{' '}
                    <span className="text-ink font-medium">
                      {String(parsedSummary.data.productOrTitle || parsedSummary.data.ideaTitle || parsedSummary.data.topic || '—')}
                    </span>
                  </p>
                  <p className="text-ink-secondary">
                    Model (`IMAGE_A`):{' '}
                    <span className="text-cinema-accent font-semibold">
                      {parsedSummary.data.includeModel === false
                        ? 'Tanpa Model'
                        : String(parsedSummary.data.modelId || (parsedSummary.data.imageARef ? 'custom_upload' : 'auto'))}
                    </span>
                  </p>
                  <p className="text-ink-secondary">
                    Referensi Produk (`IMAGE_B`):{' '}
                    <span className={parsedSummary.data.imageBRef ? 'text-emerald-800 font-semibold' : 'text-ink-muted'}>
                      {parsedSummary.data.imageBRef ? 'Terisi' : 'Belum ada'}
                    </span>
                  </p>
                  <p className="text-ink-secondary">
                    Format:{' '}
                    <span className="text-ink font-medium">
                      {String(parsedSummary.data.duration || '10s')} · {String(parsedSummary.data.aspectRatio || '9:16')} · VO {String(parsedSummary.data.voiceoverLanguage || 'ID')}
                    </span>
                  </p>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !parsedSummary.valid}
                className={clsx(
                  'w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-colors cursor-pointer',
                  loading || !parsedSummary.valid
                    ? 'bg-paper-subtle text-ink-muted border border-paper-line cursor-not-allowed'
                    : 'bg-ink hover:bg-[#292826] text-paper',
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
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                    Otorisasi Server Berhasil
                  </span>
                  {result.meta?.duration && (
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-paper-line text-ink">
                      Durasi: {result.meta.duration}
                    </span>
                  )}
                  {result.meta?.aspectRatio && (
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-paper-line text-ink">
                      Rasio: {result.meta.aspectRatio}
                    </span>
                  )}
                  {result.meta?.voiceoverLanguage && (
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-paper-line text-ink">
                      VO: {result.meta.voiceoverLanguage}
                    </span>
                  )}
                  {result.meta?.includeModel !== false && result.meta?.modelId && (
                    <span className="px-2.5 py-1 rounded-lg bg-cinema-accent/10 text-cinema-accent border border-cinema-accent/25 font-semibold">
                      OUTFIT_3_QUARTER_VIEW · Model: {result.meta.modelId}
                    </span>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-white border border-paper-line p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-cinema-accent flex items-center gap-1.5">
                        <Layers className="w-4 h-4" /> Code Block 1 — Image JSON (9 Panel)
                      </h3>
                      <CopyIconButton text={JSON.stringify(result.flowstoryboard.imageJson || {}, null, 2)} />
                    </div>
                    <pre className="max-h-96 overflow-auto rounded-xl bg-ink text-paper border border-ink p-3 text-xs font-mono whitespace-pre-wrap">
                      {JSON.stringify(result.flowstoryboard.imageJson || {}, null, 2)}
                    </pre>
                  </div>

                  <div className="rounded-xl bg-white border border-paper-line p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
                        <Film className="w-4 h-4 text-cinema-accent" /> Code Block 2 — Video JSON
                      </h3>
                      <CopyIconButton text={JSON.stringify(result.flowstoryboard.videoJson || {}, null, 2)} />
                    </div>
                    <pre className="max-h-96 overflow-auto rounded-xl bg-ink text-paper border border-ink p-3 text-xs font-mono whitespace-pre-wrap">
                      {JSON.stringify(result.flowstoryboard.videoJson || {}, null, 2)}
                    </pre>
                  </div>
                </div>

                {result.flowstoryboard.copyAllVideoPrompts && (
                  <div className="rounded-xl bg-white border border-paper-line p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                        Copy All Video Generation Prompts
                      </h3>
                      <CopyIconButton text={result.flowstoryboard.copyAllVideoPrompts} />
                    </div>
                    <pre className="max-h-80 overflow-auto rounded-xl bg-ink text-paper border border-ink p-3 text-xs font-mono whitespace-pre-wrap">
                      {result.flowstoryboard.copyAllVideoPrompts}
                    </pre>
                  </div>
                )}

                {Array.isArray(result.flowstoryboard.clipPrompts) && result.flowstoryboard.clipPrompts.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                      Prompt Video Per Klip ({result.flowstoryboard.clipPrompts.length} Panel)
                    </h3>
                    <div className="grid md:grid-cols-3 gap-3">
                      {result.flowstoryboard.clipPrompts.map((clip) => (
                        <div key={clip.sceneCode} className="rounded-xl bg-white border border-paper-line p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-cinema-accent font-mono">
                              {clip.sceneCode} · {clip.timeSlot}
                            </span>
                            <CopyIconButton text={clip.videoPrompt} label="Salin" />
                          </div>
                          <p className="text-xs font-bold text-ink">{clip.beatTitle}</p>
                          <p className="text-xs text-ink-secondary leading-relaxed line-clamp-5">{clip.videoPrompt}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {Array.isArray(result.ideas) && result.ideas.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cinema-accent">
                  Hasil Ide Viral ({result.ideas.length})
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {result.ideas.map((idea, idx) => (
                    <div key={idea.id || idx} className="rounded-xl bg-white border border-paper-line p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-sm font-bold text-ink">{idea.title}</h4>
                        <button
                          type="button"
                          onClick={() => handleIdeaToStoryboard(idea)}
                          className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg bg-ink hover:bg-[#292826] text-paper cursor-pointer"
                        >
                          Pakai → Storyboard
                        </button>
                      </div>
                      <p className="text-xs text-cinema-accent font-medium">Hook: {idea.hook}</p>
                      <p className="text-xs text-ink-secondary leading-relaxed">{idea.premise}</p>
                      {Array.isArray(idea.storyBeats) && idea.storyBeats.length > 0 && (
                        <div className="space-y-1 pt-1.5 border-t border-paper-line">
                          <span className="text-[11px] font-semibold text-ink">
                            Pratinjau Alur ({idea.storyBeats.length} Panel · Bahasa Indonesia):
                          </span>
                          <ul className="space-y-1 text-xs text-ink-secondary">
                            {idea.storyBeats.map((b, bi) => (
                              <li key={bi} className="leading-snug">• {b}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {idea.viralMetrics && (
                        <p className="text-xs text-ink-muted font-mono">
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
                <h3 className="text-xs font-bold uppercase tracking-wider text-cinema-accent">
                  Top {result.data.length} Rekomendasi Model AI Product Ad
                </h3>
                <div className="grid md:grid-cols-3 gap-3">
                  {result.data.map((m) => (
                    <div key={m.id} className="rounded-xl bg-white border border-paper-line p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <code className="text-xs font-bold text-cinema-accent font-mono">{m.id}</code>
                        <span className="text-xs text-emerald-800 font-semibold">Match {m.matchScore}%</span>
                      </div>
                      <p className="text-sm font-bold text-ink">{m.label}</p>
                      <p className="text-xs text-ink-secondary">{m.matchReason}</p>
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
