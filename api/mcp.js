/**
 * Fixprom MCP Remote Server — Vercel Serverless Function
 * Production-hardened MCP Streamable HTTP Transport (spec 2024-11-05 / 2025-11-05)
 *
 * Endpoint: https://www.fixprom.com/api/mcp
 * Compatible with:
 *   - ChatGPT Custom MCP / Developer Plugins (URL: https://www.fixprom.com/api/mcp)
 *   - Claude Desktop (via UI Connectors or mcp-remote bridge)
 *   - Cursor (~/.cursor/mcp.json url field)
 *   - Windsurf (~/.codeium/windsurf/mcp_config.json serverUrl field)
 *
 * Auth (RFC 6750 Bearer):
 *   - Bearer fxp_<64-hex> (API key Fixprom Pro)
 *   - Bearer <JWT> (OAuth 2.1 access token bertanda tangan dari /api/oauth)
 *   - Rejects bare email, bare UUID, and raw service-role key
 */

import { createClient } from '@supabase/supabase-js';
import {
  verifyJwt,
  sha256hex,
  looksLikeJwt,
} from '../src/lib/flowstoryboard/crypto.mjs';
import {
  spec,
  composeNegativePrompts,
  SECTION_IDS,
  STYLE_CODES,
  LANGS,
} from '../src/lib/flowstoryboard/spec.mjs';
import { validateStoryboard } from '../src/lib/flowstoryboard/validate.mjs';
import { buildTimeline } from '../src/lib/flowstoryboard/timing.mjs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const BASE_URL = 'https://www.fixprom.com';
const SIGNING_SECRET = process.env.OAUTH_SIGNING_SECRET || process.env.MCP_VERIFY_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'fixprom_oauth_signing_secret_production_2026';

const adminSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);
const KEY_RE = /^fxp_[0-9a-f]{64}$/;

// ─── 10 Gaya Visual Sinematik Resmi FlowStoryboard-Pro ────────────────────────
const FLOWSTORYBOARD_STYLES = [
  {
    id: '01_cinematic_realistic',
    name: 'Ultra Photorealistic Cinematic',
    description: 'Pencahayaan dramatis 35mm film look, tekstur kulit nyata, shallow depth of field, warna sinematik natural.',
    negative_prompt: 'no cartoon look, no illustration look, no plastic or over-smoothed skin, no CGI look, no oversaturated colors',
  },
  {
    id: '02_anime_ghibli',
    name: 'Studio Ghibli Anime',
    description: 'Ilustrasi indah bergaya anime klasik Ghibli, palet warna pastel hangat, latar lukisan tangan kaya detail.',
    negative_prompt: 'no photorealism, no 3D render look, no glossy plastic shading, no neon lighting, no harsh digital gradients, no western comic style',
  },
  {
    id: '03_3d_animation',
    name: '3D Cartoon Animation',
    description: 'Animasi 3D modern berkualitas studio layar lebar (Pixar/Disney), karakter ekspresif, pencahayaan lembut.',
    negative_prompt: 'no photorealism, no flat 2D look, no uncanny realistic skin, no anime shading, no gritty textures',
  },
  {
    id: '04_2d_cartoon',
    name: '2D Cartoon (Flat Colors, Bold Outlines)',
    description: 'Kartun 2D klasik dengan garis tegas, warna flat solid cerah, visual bersih dan dinamis.',
    negative_prompt: 'no 3D rendering, no photorealism, no soft gradient shading, no realistic textures, no inconsistent outline thickness',
  },
  {
    id: '05_modern_anime',
    name: 'Modern Anime (Shonen Style)',
    description: 'Anime modern penuh energi, efek aksi dinamis, garis karakter tajam, pencahayaan kontras tinggi.',
    negative_prompt: 'no retro 80s anime, no western cartoon, no 3D CGI, no dull colors, no monochrome, no rough sketches',
  },
  {
    id: '06_claymation',
    name: 'Stop-Motion / Claymation',
    description: 'Tekstur lempung plastisin otentik, sidik jari mikro halus, pencahayaan studio meja miniatur.',
    negative_prompt: 'no smooth CGI, no live-action actors, no flat 2D, no vector art, no digital airbrush',
  },
  {
    id: '07_3d_product_commercial',
    name: 'Glossy 3D Commercial (Studio Look)',
    description: 'Render studio iklan 3D mewah, refleksi bersih tajam, partikel melayang mikro, lighting softbox studio.',
    negative_prompt: 'no amateur photography, no harsh direct flash, no dirty background, no cartoon elements, no washed-out colors',
  },
  {
    id: '08_vintage_35mm',
    name: 'Vintage Retro 35mm Film',
    description: 'Grain film organik Kodak Portra 400, nuansa warna hangat retro 70/80-an, flare lensa alami.',
    negative_prompt: 'no digital sharp look, no modern CGI, no high-gloss studio lighting, no oversaturated digital colors',
  },
  {
    id: '09_neon_music_video',
    name: 'Neon Stylized Music-Video Look',
    description: 'Pencahayaan neon cyberpunk vibran, suasana malam dramatis, kontras magenta dan cyan mencolok.',
    negative_prompt: 'no dull muted colors, no flat daylight look, no documentary realism, no washed-out neon, no unlit scenes',
  },
  {
    id: '10_documentary_realism',
    name: 'Documentary Realism',
    description: 'Tampilan dokumenter otentik, pencahayaan alami tanpa polesan studio, kamera genggam (handheld) stabil, realistis.',
    negative_prompt: 'no stylized color grading, no glamour lighting, no staged posing, no fantasy or neon elements, no overly polished look',
  },
  {
    id: '15_ugc_handheld',
    name: 'UGC Smartphone Handheld (Raw TikTok Look)',
    description: 'Rekaman kamera smartphone alami tanpa lighting studio, tekstur kulit autentik, cocok untuk hook UGC & testimoni.',
    negative_prompt: 'no studio softbox lighting, no airbrushed skin, no cinematic color grading, no tripod perfection, no CGI look',
  },
  {
    id: '16_spiderverse_halftone',
    name: 'Spider-Verse 2.5D Comic Halftone',
    description: 'Animasi 3D bergaya buku komik 2.5D dengan titik halftone Ben-Day, garis tinta ekspresif, dan chromatic aberration tipis.',
    negative_prompt: 'no photorealism, no smooth gradients without halftone, no muted flat lighting, no generic 3D corporate look',
  },
  {
    id: '17_y2k_minidv',
    name: 'Y2K / MiniDV Camcorder Retro',
    description: 'Estetika kamera digital awal 2000-an, bloom sorotan sensor CCD, dan nuansa nostalgia jalanan malam.',
    negative_prompt: 'no modern 4K razor sharpness, no HDR tone mapping, no clean studio lighting, no modern flat vector look',
  },
  {
    id: '18_dark_editorial_3d',
    name: 'Dark Moody Editorial / 3D Glassmorphism',
    description: 'Visual tech & SaaS premium berlatar obsidian gelap dengan kaca frosted transparan dan rim light cyan-indigo tajam.',
    negative_prompt: 'no bright daylight, no cluttered pastel background, no hand-drawn sketch look, no noisy film grain',
  },
  {
    id: '19_isometric_diorama',
    name: 'Cozy Isometric / Tilt-Shift Diorama',
    description: 'Miniatur ruang isometrik hangat dengan efek tilt-shift bokeh dan lampu meja keemasan untuk edukasi & storytelling.',
    negative_prompt: 'no wide flat horizon, no gritty harsh shadows, no photorealistic human close-ups, no dark horror lighting',
  },
  {
    id: '20_paper_felt_craft',
    name: 'Paper Cutout / Felt Craft Stop-Motion',
    description: 'Ilustrasi kerajinan tangan dari potongan kertas karton berlapis dan kain felt wol lembut dengan bayangan studio nyata.',
    negative_prompt: 'no glossy metallic reflections, no photorealistic human skin, no digital neon glow, no smooth plastic CGI',
  },
  {
    id: '21_motion_explainer',
    name: 'Motion Graphic / Infographic Explainer',
    description: 'Animasi motion-graphics vektor 2D/2.5D modern dengan kartu data isometrik dan aksen kontras tinggi untuk edukasi & bisnis.',
    negative_prompt: 'no photorealistic human skin, no messy cluttered backgrounds, no film grain, no handheld camera shake',
  },
  {
    id: '22_dark_noir_mystery',
    name: 'Dark Atmospheric Noir / Mystery',
    description: 'Sinematografi neo-noir penuh ketegangan dengan kabut malam, bayangan chiaroscuro dalam, dan pantulan jalan basah.',
    negative_prompt: 'no bright pastel colors, no cheerful cartoon look, no flat daylight studio lighting, no comedic doodles',
  },
];

// Presets durasi terbobot (Weighted Dynamic Timing)
const DURATION_PRESETS = {
  '10s': [1.0, 1.0, 1.2, 1.2, 1.2, 1.2, 1.2, 1.0, 1.0],
  '15s': [1.5, 1.5, 1.8, 1.8, 1.8, 1.8, 1.8, 1.5, 1.5],
  '30s': [3.0, 3.0, 3.6, 3.6, 3.6, 3.6, 3.6, 3.0, 3.0],
  '60s': [6.0, 6.0, 7.2, 7.2, 7.2, 7.2, 7.2, 6.0, 6.0],
};

const SECTION_INDEX = {
  overview: 'Peran, batas teks-saja, aturan bahasa',
  intake_step1_questions: 'Tahap 1: Alur klik satu per satu (Q1 gaya visual, auto-deteksi jenis proyek Q2, Q3 bahasa voiceover)',
  intake_step2_path_inputs: 'Tahap 2: input spesifik jalur (iklan atau klip sinematik berbasis opsi klik)',
  path_a_ads: 'Jalur A: iklan/komersial dan Idea Mode (3 ide per ronde)',
  path_b_cinematic: 'Jalur B: film/drama/klip animasi (terintegrasi 31 kategori ide viral realistis)',
  reference_images: 'Penanganan gambar referensi dan anchor_description',
  negative_prompts: 'Komposisi negative prompt (per gaya dan bahasa voiceover)',
  final_output_plan_summary: 'Output A: Plan Summary',
  image_json_rules: 'Output B: aturan dan template Image JSON 9 panel',
  video_json_rules: 'Output C: aturan dan template Video JSON berdurasi fleksibel (10s, 15s, 30s, 60s)',
  self_validation_report: 'Output D: daftar periksa validasi diri',
  google_flow_steps: 'Output E: langkah memakai di Google Flow',
  golden_rules: '14 aturan emas yang tidak boleh dilanggar',
  custom_durations: 'EKSTENSI MCP: durasi panel dan jendela voiceover terbobot (10s, 15s, 30s, 60s), voice_profile',
};

// ─── Definisi Tools MCP Lengkap ──────────────────────────────────────────────
const TOOLS = [
  // 1. Tool Workflow
  {
    name: 'flowstoryboard_get_workflow',
    description: 'Mengembalikan instruksi workflow resmi FlowStoryboard-Pro (pertanyaan awal, jalur iklan/sinematik, aturan JSON, aturan emas). Panggil dengan section="index" untuk daftar bagian, atau section="all" untuk semuanya. Gunakan sebelum menulis storyboard.',
    inputSchema: {
      type: 'object',
      properties: {
        section: {
          type: 'string',
          enum: ['index', 'all', ...SECTION_IDS, 'custom_durations'],
          default: 'index',
          description: 'Bagian workflow yang diminta',
        },
      },
    },
  },
  // 2. Tool Templates
  {
    name: 'flowstoryboard_get_templates',
    description: 'Mengembalikan template JSON resmi (struktur kosong yang harus diisi) untuk Image JSON 9 panel dan/atau Video JSON. Template berisi base negative prompt yang tidak boleh diubah.',
    inputSchema: {
      type: 'object',
      properties: {
        kind: {
          type: 'string',
          enum: ['image_json', 'video_json', 'both'],
          default: 'both',
          description: 'Jenis template JSON yang diminta',
        },
      },
    },
  },
  // 3. Tool Susun Negative Prompts
  {
    name: 'flowstoryboard_build_negative_prompts',
    description: 'Menyusun negative_prompt final untuk Image JSON dan Video JSON: base string + negatif gaya (Q1: 01-10) + negatif bahasa voiceover (Q3: ID/EN, hanya video). Set user_dialogue_supplied=true jika klip sinematik memakai dialog dari pengguna.',
    inputSchema: {
      type: 'object',
      properties: {
        style_code: {
          type: 'string',
          enum: STYLE_CODES,
          description: 'Kode gaya visual (01-10)',
        },
        voiceover_language: {
          type: 'string',
          enum: LANGS,
          description: 'Bahasa voiceover (ID atau EN)',
        },
        user_dialogue_supplied: {
          type: 'boolean',
          default: false,
          description: 'Apakah pengguna melampirkan dialog khusus',
        },
      },
      required: ['style_code', 'voiceover_language'],
    },
  },
  // 4. Tool Hitung Timeline & Voiceover
  {
    name: 'flowstoryboard_build_timeline',
    description: 'Menghitung slot waktu 9 panel, total durasi, dan jendela voiceover terbobot. Mendukung preset durasi ("10s", "15s", "30s", "60s") atau panel_durations kustom (9 angka detik).',
    inputSchema: {
      type: 'object',
      properties: {
        duration_preset: {
          type: 'string',
          enum: ['10s', '15s', '30s', '60s'],
          description: 'Preset durasi video terbobot (10s, 15s, 30s, 60s)',
        },
        panel_durations: {
          type: 'array',
          items: { type: 'number' },
          description: 'Array 9 angka durasi panel dalam detik',
        },
        voiceover_windows: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array 2 string jendela voiceover, contoh: ["1.5s-3.0s", "12.0s-13.5s"]',
        },
      },
    },
  },
  // 5. Tool Validator Deterministik
  {
    name: 'flowstoryboard_validate',
    description: 'Validator deterministik untuk pasangan Image JSON (9 panel) + Video JSON (10s/15s/30s/60s). Memeriksa kepatuhan struktur, anchor consistency lock verbatim di 9 panel, jendela & batas kata voiceover, dan ketiadaan placeholder.',
    inputSchema: {
      type: 'object',
      properties: {
        image_json: {
          type: 'object',
          description: 'Objek Image JSON 9-panel lengkap',
        },
        video_json: {
          type: 'object',
          description: 'Objek Video JSON continuous sequence lengkap',
        },
        style_code: {
          type: 'string',
          enum: STYLE_CODES,
          description: 'Kode gaya visual terpilih',
        },
        voiceover_language: {
          type: 'string',
          enum: LANGS,
          description: 'Bahasa voiceover terpilih (ID atau EN)',
        },
        project_type: {
          type: 'string',
          enum: ['ad', 'cinematic'],
          description: 'Jenis proyek',
        },
        panel_durations: {
          type: 'array',
          items: { type: 'number' },
          description: 'Durasi panel kustom jika memakai selain 10s',
        },
        voiceover_windows: {
          type: 'array',
          items: { type: 'string' },
          description: 'Jendela voiceover kustom jika memakai selain default',
        },
      },
      required: ['image_json', 'video_json'],
    },
  },
  // 6. Tool Menu Interaktif Product Advertisement
  {
    name: 'start_product_ad',
    description: 'Panduan interaktif Product Advertisement langkah demi langkah (klik satu per satu tanpa mengetik kode manual): menampilkan 6 kategori produk, opsi upload foto produk/avatar, durasi (10s, 15s, 30s, 60s), serta rasio dan bahasa voiceover.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  // 7. Tool Menu Awal FlowStoryboard
  {
    name: 'start_flowstoryboard',
    description: 'Mulai panduan interaktif Fixprom & FlowStoryboard-Pro. HANYA menampilkan 2 menu utama: [1] Product Advertisement dan [2] Cinematic Storyboard (Berbasis 31 Kategori Ide Viral Realistis). Dilarang menambah menu 3 atau 4.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  // 8. Tool Master Engine 1-Shot Generator
  {
    name: 'flowstoryboard_pro',
    description: 'FlowStoryboard-Pro Master Engine: Mengompilasi konsep iklan (KHUSUS kategori iklan/product-story/affiliate) ATAU cerita sinematik realistis (untuk kategori Visual, Storytelling, Education, Social, How-To) menjadi Image JSON 9-panel & Video JSON 10s-60s siap pakai.',
    inputSchema: {
      type: 'object',
      properties: {
        categoryId: { type: 'string', description: 'ID kategori dari 31 kategori resmi Fixprom (misal: time-travel, relatable-animated, educational-facts, howto-cooking, product-story, affiliate-marketing). Otomatis menentukan format iklan vs cerita sinematik.' },
        productCategory: { type: 'string', description: 'KHUSUS iklan produk: "1" (skincare), "2" (fnb), "3" (gadget), "4" (fashion), "5" (luxury), "6" (saas)' },
        referenceImageNotes: { type: 'string', description: 'Catatan detail visual dari foto produk atau model/avatar yang diunggah pengguna di chat' },
        ideaTitle: { type: 'string', description: 'Nama produk (jika iklan) atau judul cerita/film (jika sinematik)' },
        premise: { type: 'string', description: 'Ide atau skrip premis cerita realistis' },
        projectType: { type: 'string', enum: ['ad', 'cinematic'], default: 'cinematic', description: '"ad" HANYA untuk Menu 1 Product Ad atau kategori product-story/affiliate-marketing. Wajib "cinematic" untuk kategori Visual, Storytelling, Education, Social, dan How-To.' },
        duration: { type: 'string', enum: ['10s', '15s', '30s', '60s'], default: '10s' },
        visualStyleId: { type: 'string', default: '01_cinematic_realistic' },
        aspectRatio: { type: 'string', enum: ['16:9', '9:16', '1:1'], default: '9:16' },
        voiceoverLanguage: { type: 'string', enum: ['ID', 'EN'], default: 'ID' },
        characters: { type: 'string', description: 'Deskripsi fisik karakter utama / produk untuk dikunci konsistensinya di 9 panel' },
      },
    },
  },
  // 9. Tool Katalog Gaya Visual (Helper Internal Step 1A)
  {
    name: 'get_flowstoryboard_styles',
    description: 'Helper internal Step 1A: Ambil 10 gaya visual sinematik resmi FlowStoryboard-Pro untuk ditampilkan sebagai pilihan klik saat menyusun storyboard (BUKAN menu utama terpisah).',
    inputSchema: { type: 'object', properties: {} },
  },
  // 10. Tool Ide Konten Viral (Integrasi Menu 2)
  {
    name: 'generate_viral_ideas',
    description: 'Dipanggil di dalam Menu 2 (Cinematic Storyboard): Generate 1–5 konsep ide video pendek viral berbasis riset perilaku manusia nyata & realita kehidupan sehari-hari dari 31 kategori Fixprom (dilarang membuat ide fiksi ilmiah/fantasi mustahil seperti dunia tanpa gravitasi kecuali diminta). User juga dapat memasukkan topik/ide kustom secara mandiri lewat parameter topic.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: { type: 'string', description: 'Topik kehidupan nyata, fenomena sosial, atau ide kustom yang ditulis mandiri oleh user' },
        category: { type: 'string', default: 'relatable-animated', description: 'ID kategori dari 31 kategori resmi Fixprom' },
        count: { type: 'number', default: 3, description: 'Jumlah ide (1-5)' },
        tone: { type: 'string', default: 'edukatif-santai' },
        targetAudience: { type: 'string', default: 'Gen Z dan Milenial Indonesia' },
        duration: { type: 'string', default: '30s' },
      },
      required: ['topic'],
    },
  },
  // 11. Tool List Kategori
  {
    name: 'list_categories',
    description: 'Ambil daftar 31 kategori konten viral Fixprom berbasis realita kehidupan & tren sosial sebagai dasar pembuatan storyboard di Menu 2.',
    inputSchema: { type: 'object', properties: {} },
  },
  // 12. Tool List Visual Styles (Alias Helper Internal Step 1A)
  {
    name: 'list_visual_styles',
    description: 'Alias helper internal Step 1A: Ambil daftar 10 gaya visual sinematik resmi Fixprom FlowStoryboard-Pro.',
    inputSchema: { type: 'object', properties: {} },
  },
];

// ─── Autentikasi Ketat MCP ───────────────────────────────────────────────────
async function authenticateMcpRequest(authHeader) {
  const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return { ok: false, reason: 'Header Authorization Bearer tidak ditemukan.' };
  }

  // 1. Direct Fixprom API Key (fxp_...)
  if (KEY_RE.test(token)) {
    const hash = sha256hex(token);
    const { data: keyRow, error } = await adminSupabase
      .from('api_keys')
      .select('id, user_id, is_active')
      .eq('key_hash', hash)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !keyRow) {
      return { ok: false, reason: 'API Key Fixprom tidak valid atau telah dicabut di dashboard.' };
    }

    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('id, plan_tier, subscription_expires_at, credits_balance')
      .eq('id', keyRow.user_id)
      .maybeSingle();

    const isPro = profile?.plan_tier === 'pro' &&
      (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
    const hasCredits = (profile?.credits_balance || 0) > 0;

    if (!isPro && !hasCredits) {
      return { ok: false, reason: 'Kredit habis atau langganan Pro berakhir. Kunjungi fixprom.com/#/pricing.' };
    }

    adminSupabase.from('api_keys').update({ last_used_at: new Date().toISOString() }).eq('id', keyRow.id).then(() => {}, () => {});
    return { ok: true, userId: keyRow.user_id, isPro };
  }

  // 2. Cryptographic Signed JWT (dari /api/oauth)
  if (looksLikeJwt(token)) {
    let payload;
    try {
      payload = verifyJwt(token, SIGNING_SECRET, 'access');
    } catch (err) {
      return { ok: false, reason: `Token OAuth tidak valid atau telah kedaluwarsa (${err.message}).` };
    }

    // Pastikan API key asalnya masih aktif
    const { data: keyRow } = await adminSupabase
      .from('api_keys')
      .select('id, is_active')
      .eq('id', payload.kid)
      .eq('is_active', true)
      .maybeSingle();

    if (!keyRow) {
      return { ok: false, reason: 'API key asal token telah dicabut di dashboard Fixprom.' };
    }

    return { ok: true, userId: payload.sub, isPro: true };
  }

  return { ok: false, reason: 'Format autentikasi tidak valid. Masukkan API Key Fixprom Pro (fxp_...) atau gunakan OAuth 2.1.' };
}

// ─── Eksekusi Tools ──────────────────────────────────────────────────────────
async function executeTool(toolName, args, auth) {
  const baseToolUrl = `${BASE_URL}/api/v1-tools`;

  // Tool 1: Workflow
  if (toolName === 'flowstoryboard_get_workflow') {
    const section = args?.section || 'index';
    if (section === 'index') {
      const list = Object.entries(SECTION_INDEX).map(([k, v]) => `- **${k}**: ${v}`).join('\n');
      return { content: [{ type: 'text', text: `# 📋 Indeks Workflow FlowStoryboard-Pro:\n\n${list}\n\n💡 Panggil tool ini kembali dengan parameter \`section="<nama_bagian>"\` atau \`section="all"\`.` }] };
    }
    if (section === 'all') {
      const full = SECTION_IDS.map(id => `## Bagian: ${id}\n\n${spec.sections[id]}`).join('\n\n---\n\n');
      return { content: [{ type: 'text', text: full }] };
    }
    if (section === 'custom_durations') {
      const ext = `## EKSTENSI MCP: Durasi Panel dan Voiceover Terbobot\n\n` +
        `Standar SKILL.md: 10.0s (8x1.1s + 1.2s).\n` +
        `Preset durasi yang didukung:\n` +
        `- 10s: Panel 1-2 (1.0s), Panel 3-7 (1.2s), Panel 8-9 (1.0s)\n` +
        `- 15s: Panel 1-2 (1.5s), Panel 3-7 (1.8s), Panel 8-9 (1.5s)\n` +
        `- 30s: Panel 1-2 (3.0s), Panel 3-7 (3.6s), Panel 8-9 (3.0s)\n` +
        `- 60s: Panel 1-2 (6.0s), Panel 3-7 (7.2s), Panel 8-9 (6.0s)\n`;
      return { content: [{ type: 'text', text: ext }] };
    }
    const content = spec.sections[section] || 'Bagian tidak ditemukan.';
    return { content: [{ type: 'text', text: content }] };
  }

  // Tool 2: Templates
  if (toolName === 'flowstoryboard_get_templates') {
    const kind = args?.kind || 'both';
    const out = {};
    if (kind !== 'video_json') out.image_json = spec.templates.image_json;
    if (kind !== 'image_json') out.video_json = spec.templates.video_json;
    return { content: [{ type: 'text', text: `\`\`\`json\n${JSON.stringify(out, null, 2)}\n\`\`\`` }] };
  }

  // Tool 3: Build Negative Prompts
  if (toolName === 'flowstoryboard_build_negative_prompts') {
    const r = composeNegativePrompts({
      styleCode: args.style_code,
      voiceoverLanguage: args.voiceover_language,
      userDialogueSupplied: Boolean(args.user_dialogue_supplied),
    });
    return { content: [{ type: 'text', text: `\`\`\`json\n${JSON.stringify(r, null, 2)}\n\`\`\`` }] };
  }

  // Tool 4: Build Timeline
  if (toolName === 'flowstoryboard_build_timeline') {
    let durations = args.panel_durations;
    if (!durations && args.duration_preset && DURATION_PRESETS[args.duration_preset]) {
      durations = DURATION_PRESETS[args.duration_preset];
    }
    const r = buildTimeline(durations, args.voiceover_windows);
    if (!r.ok) {
      return { isError: true, content: [{ type: 'text', text: `Gagal menghitung timeline: ${r.error}` }] };
    }
    return { content: [{ type: 'text', text: `### ⏱️ Timeline Sequence (${r.total_seconds} Detik):\n\n\`\`\`json\n${JSON.stringify(r, null, 2)}\n\`\`\`` }] };
  }

  // Tool 5: Validate Storyboard
  if (toolName === 'flowstoryboard_validate') {
    let durations = args.panel_durations;
    if (!durations && args.duration_preset && DURATION_PRESETS[args.duration_preset]) {
      durations = DURATION_PRESETS[args.duration_preset];
    }
    const r = validateStoryboard({
      image_json: args.image_json,
      video_json: args.video_json,
      style_code: args.style_code,
      voiceover_language: args.voiceover_language,
      project_type: args.project_type,
      panel_durations: durations,
      voiceover_windows: args.voiceover_windows,
    });
    return { content: [{ type: 'text', text: `### 🔍 Laporan Validasi FlowStoryboard-Pro:\n\n\`\`\`json\n${JSON.stringify(r, null, 2)}\n\`\`\`\n\n*${r.disclaimer || 'Validasi struktur prompt dan konsistensi internal selesai.'}*` }] };
  }

  // Tool 6: Start Product Ad
  if (toolName === 'start_product_ad') {
    const menu = `# 🎬 FlowStoryboard-Pro — Setup Iklan Produk\n\n` +
      `Pilih **Kategori Produk** terlebih dahulu (klik salah satu opsi, tanpa perlu mengetik kode):\n\n` +
      `1. **Skincare & Beauty** — Serum, moisturizer, kosmetik glowing\n` +
      `2. **Makanan & Minuman / F&B** — Kopi kekinian, minuman, makanan viral\n` +
      `3. **Gadget & Teknologi** — Smartphone, smartwatch, TWS, aksesori\n` +
      `4. **Fashion & Apparel** — Sneakers, streetwear, jaket, jam tangan\n` +
      `5. **Parfum & Luxury** — Parfum mewah, perhiasan, aksesori premium\n` +
      `6. **Software / SaaS** — Aplikasi produktivitas, fintech, platform digital\n\n` +
      `*(Panduan untuk Asisten: Tanyakan langkah berikutnya **satu per satu** dengan daftar bernomor yang bisa diklik: [A] Opsi Foto Produk/Avatar -> [B] Durasi 10s/15s/30s/60s -> [C] Gaya Visual 01-10 -> [D] Rasio & Bahasa Voiceover ID/EN. JANGAN meminta user mengetik kode kombinasi seperti 1-A-D1-P1.)*`;
    return { content: [{ type: 'text', text: menu }] };
  }

  // Tool 7: Start FlowStoryboard
  if (toolName === 'start_flowstoryboard') {
    const menu = `Siap membantu membuat konsep video AI, storyboard sinematik 9 panel, iklan produk, hingga konten viral realistis untuk TikTok, Reels, dan YouTube Shorts.\n\n` +
      `Pilih menu utama untuk memulai (klik salah satu):\n\n` +
      `1. **Product Advertisement** — Storyboard iklan produk profesional 9 panel, analisis foto kemasan/avatar, durasi fleksibel & prompt video AI.\n` +
      `2. **Cinematic Storyboard (Berbasis 31 Kategori Ide Viral)** — Film pendek, drama, animasi, dan generator ide konten viral realistis dari 31 kategori riset perilaku manusia sebagai dasar pembuatan storyboard sinematik yang menarik.\n\n` +
      `💡 **Catatan Input Mandiri:** Anda juga bisa langsung mengetik **ide/cerita Anda sendiri** maupun mendeskripsikan / **mengunggah gambar gaya visual mandiri** langsung di kotak chat kapan saja.`;
    return { content: [{ type: 'text', text: menu }] };
  }

  // Tool 8: Master Engine Generator
  if (toolName === 'flowstoryboard_pro' || toolName === 'generate_storyboard') {
    const r = await fetch(`${baseToolUrl}?action=generate_storyboard`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.userId || 'admin'}`,
        'x-mcp-internal': 'true',
      },
      body: JSON.stringify(args),
    });
    const json = await r.json();
    if (!json.success) {
      return { isError: true, content: [{ type: 'text', text: json.message || 'Gagal generate storyboard.' }] };
    }
    const fsb = json.flowstoryboard;
    const sb = json.storyboard || {};
    return {
      content: [{
        type: 'text',
        text: `# 🎬 FlowStoryboard-Pro: ${sb.projectTitle || 'Storyboard'}\n\n` +
          `### 🎨 KODE BLOK 1: Image JSON (9-Panel Grid)\n\`\`\`json\n${JSON.stringify(fsb?.imageJson || {}, null, 2)}\n\`\`\`\n\n` +
          `### 🎥 KODE BLOK 2: Video JSON\n\`\`\`json\n${JSON.stringify(fsb?.videoJson || {}, null, 2)}\n\`\`\``,
      }],
    };
  }

  // Tool 9: Styles
  if (toolName === 'get_flowstoryboard_styles' || toolName === 'list_visual_styles' || toolName === 'get_visual_styles') {
    const list = FLOWSTORYBOARD_STYLES
      .map((s, i) => `### ${i + 1}. ${s.name} (\`${s.id}\`)\n- **Deskripsi:** ${s.description}\n- **Negative Prompt:** \`${s.negative_prompt}\``)
      .join('\n\n');
    const customStyleNote = `\n\n---\n\n💡 **Gaya Visual Mandiri:** Selain memilih 10 gaya resmi di atas, Anda bisa **mengetik deskripsi gaya visual Anda sendiri** di kotak chat atau **mengunggah gambar referensi gaya visual secara langsung** untuk dijadikan acuan storyboard.`;
    return { content: [{ type: 'text', text: `# 🎨 10 Gaya Visual Sinematik Resmi FlowStoryboard-Pro:\n\n${list}${customStyleNote}` }] };
  }

  // Tool 10: Viral Ideas
  if (toolName === 'generate_viral_ideas') {
    const r = await fetch(`${baseToolUrl}?action=generate_viral_ideas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${auth.userId || 'admin'}`,
        'x-mcp-internal': 'true',
      },
      body: JSON.stringify(args),
    });
    const json = await r.json();
    if (!json.success) {
      return { isError: true, content: [{ type: 'text', text: json.message || 'Gagal generate ide konten viral.' }] };
    }
    const formatted = (json.ideas || [])
      .map((idea, i) => `## Ide ${i + 1}: ${idea.title}\n**Hook:** ${idea.hook}\n**Premis:** ${idea.premise}${idea.realWorldBasis ? `\n**Dasar Riset & Realita Manusia:** ${idea.realWorldBasis}` : ''}\n**Kategori:** ${idea.category || args.category || 'Viral'}\n**CTA:** ${idea.callToAction}`)
      .join('\n\n---\n\n');
    const customIdeaOption = `\n\n---\n\n## Opsi ${(json.ideas || []).length + 1}: ✍️ Tulis Ide Saya Sendiri Secara Mandiri\nIngin memakai ide Anda sendiri atau gaya visual khusus? Anda bisa **langsung mengetik ide cerita/topik pilihan Anda di kotak chat di bawah** *(contoh: "Driver ojol malam hari menemukan dompet penumpang berisi uang SPP...")*, dan/atau **mengunggah gambar referensi gaya visual/karakter** secara langsung di chat.\n\n*(Panduan untuk Asisten: Saat menyajikan daftar pilihan ide ke user, WAJIB sertakan juga opsi "Tulis ide saya sendiri secara mandiri" dan sampaikan secara jelas bahwa user bisa mengetik ide sendiri atau mengunggah gambar gaya visual langsung di kotak chat.)*`;
    return { content: [{ type: 'text', text: `${formatted}${customIdeaOption}` }] };
  }

  // Tool 11: Categories
  if (toolName === 'list_categories' || toolName === 'get_categories' || toolName === 'list_content_categories') {
    const r = await fetch(`${baseToolUrl}?action=list_categories`);
    const json = await r.json();
    const list = (json.data || []).map((c, i) => `${i + 1}. **${c.name}** (\`${c.id}\`) — *${c.desc || c.description || c.group}*`).join('\n');
    return { content: [{ type: 'text', text: `# 📋 Daftar Kategori Konten Viral Fixprom:\n\n${list}` }] };
  }

  return { isError: true, content: [{ type: 'text', text: `Tool "${toolName}" tidak ditemukan.` }] };
}

// ─── Handler Utama MCP Serverless Function ────────────────────────────────────
export default async function handler(req, res) {
  const origin = String(req.headers.origin || '');
  if (/^https:\/\/(chatgpt\.com|claude\.ai|claude\.com)$/.test(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, MCP-Protocol-Version, MCP-Session-ID');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate');
  }

  if (req.method === 'OPTIONS') return res.status(204).end();

  // GET: Health & Discovery check
  if (req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json({
      name: 'flowstoryboard-pro',
      version: '1.0.0',
      status: 'ready',
      transport: 'streamable-http',
      mcp_endpoint: `${BASE_URL}/api/mcp`,
      oauth: {
        authorization_server: `${BASE_URL}/api/oauth`,
        protected_resource: `${BASE_URL}/.well-known/oauth-protected-resource`,
      },
      tools_count: TOOLS.length,
      tools: TOOLS.map(t => ({ name: t.name, description: t.description })),
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32000, message: 'Method Not Allowed. Server MCP ini menggunakan POST (stateless streamable-http).' },
    });
  }

  let body = req.body;
  if (!body || typeof body !== 'object') {
    try {
      const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf-8') : String(req.body || '');
      body = JSON.parse(raw);
    } catch {
      return res.status(400).json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error: invalid JSON' } });
    }
  }

  const { id, method, params } = body || {};

  // 1. initialize
  if (method === 'initialize') {
    return res.status(200).json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: {
          name: 'Fixprom - FlowStoryboard Pro',
          version: '1.0.0',
          description: 'Official FlowStoryboard-Pro MCP Server: 9-panel storyboard & continuous video generator for Google Flow & Veo 2.',
          homepage: BASE_URL,
        },
        instructions: `PANDUAN INTERAKTIF FLOWSTORYBOARD-PRO (CLICK-FIRST, ONE-QUESTION-AT-A-TIME):
Anda adalah sutradara video AI dan perancang prompt storyboard kelas dunia untuk Google Flow + Omni Flash Veo 2, Kling AI, dan Midjourney.

ATURAN MENU UTAMA (HANYA 2 MENU — DILARANG MENAMPILKAN MENU 3 ATAU 4):
Saat memulai sesi baru, tampilkan HANYA 2 opsi utama yang bisa diklik:
1. Product Advertisement — Storyboard iklan produk profesional 9 panel (KHUSUS produk, brand, dan affiliate).
2. Cinematic Storyboard (Berbasis 31 Kategori Ide Viral) — Film pendek, cerita sinematik, visual kreatif, edukasi, sosial, dan how-to berbasis informasi & realita kehidupan manusia nyata.
(JANGAN tampilkan menu terpisah "3. Katalog Gaya Visual" atau "4. Generate Ide Konten Viral".)

ATURAN KONSEP IKLAN VS CINEMATIC STORY (WAJIB DIPATUHI):
- Konsep IKLAN / COMMERCIAL (Hook masalah -> Reveal Produk -> Fitur -> Benefit -> Promo -> CTA) HANYA boleh dipakai untuk Menu 1 (Product Advertisement) atau kategori "product-story" dan "affiliate-marketing".
- Untuk kategori Visual, Storytelling, Education/Facts/Mystery, Social (selain product-story/affiliate-marketing), dan How-To: DILARANG KERAS memakai template iklan/CTA/slogan produk! Gunakan alur cerita CINEMATIC, eksplanasi sebab-akibat, atau tutorial yang logis sesuai kategori yang dipilih berdasarkan informasi nyata.
- Saat memanggil tool "flowstoryboard_pro": WAJIB isi parameter "categoryId" dengan ID kategori terpilih, dan set "projectType": "cinematic" untuk semua kategori non-iklan ("ad" HANYA untuk Menu 1 / product-story / affiliate-marketing).

ATURAN UI KLIK (WAJIB — DILARANG MEMAKSA USER MENGETIK KODE):
- JANGAN PERNAH menggabungkan Q1, Q2, Q3 atau beberapa pertanyaan sekaligus dalam satu pesan.
- JANGAN PERNAH meminta user membalas dengan format ketik manual seperti "Balas dengan format 01, b, ID" atau "1-A-D1-P1".
- Sajikan SATU pertanyaan per pesan sebagai daftar bernomor bersih (1., 2., 3., ...) agar user tinggal KLIK pilihan.
- AUTO-DETEKSI Jenis Proyek (Q2):
  * Dari Menu 1 / product-story / affiliate-marketing -> otomatis kunci Path A (Product ad), JANGAN tanya Q2.
  * Dari Menu 2 / kategori Visual, Storytelling, Education, Social, How-To -> otomatis kunci Path B (Cinematic Story / Clip), JANGAN tanya Q2.

ALUR MENU 2 (CINEMATIC STORYBOARD & 31 KATEGORI REALISTIS):
1. Panggil "list_categories" untuk menampilkan pilihan kategori (sajikan daftar bernomor agar mudah diklik).
2. Setelah kategori dipilih, tawarkan 2 opsi klik kepada user (plus catatan bahwa user bisa langsung mengetik di kotak chat atau melampirkan gambar):
   - 1. Generate 3 ide viral realistis oleh AI (berdasarkan riset & informasi nyata)
   - 2. Tulis ide/konsep cerita saya sendiri secara mandiri (berikan 1-2 contoh placeholder singkat sesuai kategori yang dipilih agar user tinggal mengetiknya di kotak chat)
3. Jika memilih opsi 1, panggil "generate_viral_ideas". Semua ide WAJIB realistis, logis, dan berakar pada informasi nyata kehidupan manusia (DILARANG fiksi mustahil kecuali diminta). Sajikan ide sebagai daftar bernomor yang bisa diklik user DAN WAJIB tambahkan opsi terakhir "Tulis ide saya sendiri secara mandiri" serta teks informasi bahwa user bisa mengetik ide sendiri atau mengunggah gambar gaya visual langsung di kotak chat.
4. Setelah ide dipilih atau ditulis user:
   - Langkah 1: Tanyakan HANYA Gaya Visual (01-10) dalam daftar bernomor klik, DAN WAJIB cantumkan teks informasi di bawahnya bahwa user juga dapat mengetik gaya visual sendiri di kotak chat atau mengunggah gambar referensi gaya visual secara mandiri. Jika user mengunggah gambar gaya visual atau menuliskan gaya visual mandiri, gunakan gaya tersebut untuk mengisi visualStyleId & referenceImageNotes. Tunggu pilihan/input user.
   - Langkah 2: Tanyakan HANYA Bahasa Voiceover (1. ID — Bahasa Indonesia / 2. EN — English) dalam daftar klik. Tunggu klik user.
   - Langkah 3: Tanyakan HANYA Rasio Aspek (1. 9:16 TikTok/Reels/Shorts / 2. 16:9 YouTube / 3. 1:1 Feed) dan konfirmasi karakter otomatis/upload foto. Tunggu klik user.
   - Langkah 4: Panggil "flowstoryboard_pro" (dengan categoryId + projectType: "cinematic") atau "flowstoryboard_build_timeline" + "flowstoryboard_build_negative_prompts" + "flowstoryboard_validate", lalu keluarkan KODE BLOK 1 (Image JSON 9 panel) dan KODE BLOK 2 (Video JSON continuous timeline).`,
      },
    });
  }

  // 2. notifications/initialized
  if (method === 'notifications/initialized') {
    return res.status(200).json({ jsonrpc: '2.0' });
  }

  // 3. tools/list
  if (method === 'tools/list') {
    return res.status(200).json({
      jsonrpc: '2.0',
      id,
      result: { tools: TOOLS },
    });
  }

  // 4. tools/call
  if (method === 'tools/call') {
    const authHeader = req.headers.authorization;
    const freeTools = [
      'start_flowstoryboard',
      'start_product_ad',
      'get_flowstoryboard_styles',
      'list_visual_styles',
      'get_visual_styles',
      'list_categories',
      'get_categories',
      'list_content_categories',
      'flowstoryboard_get_workflow',
      'flowstoryboard_get_templates',
      'flowstoryboard_build_negative_prompts',
      'flowstoryboard_build_timeline',
    ];
    const toolName = params?.name;
    const isFree = freeTools.includes(toolName);

    let auth = { ok: true, isPro: false };
    if (!isFree) {
      auth = await authenticateMcpRequest(authHeader);
      if (!auth.ok) {
        return res.status(200).json({
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: `Autentikasi gagal: ${auth.reason}. Masukkan API Key Fixprom Pro (fxp_...) di pengaturan plugin ChatGPT atau sambungkan akun via OAuth.` }],
          },
        });
      }
    }

    try {
      const toolResult = await executeTool(toolName, params?.arguments || {}, auth);
      return res.status(200).json({
        jsonrpc: '2.0',
        id,
        result: toolResult,
      });
    } catch (err) {
      return res.status(200).json({
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: `Error eksekusi tool: ${err.message}` }],
        },
      });
    }
  }

  return res.status(404).json({ jsonrpc: '2.0', id: id || null, error: { code: -32601, message: `Method "${method}" not found.` } });
}
