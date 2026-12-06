/**
 * Fixprom MCP Remote Server — Vercel Serverless Function
 * Production-hardened MCP Streamable HTTP Transport (spec 2024-11-05 / 2025-11-05)
 *
 * Endpoint: https://www.fixprom.com/api/mcp
 * Compatible with:
 *   - ChatGPT Custom MCP / Developer Plugins (URL: https://www.fixprom.com/api/mcp)
 *   - Claude Chat / Claude Desktop (via UI Connectors or mcp-remote bridge)
 *   - Gemini (MCP clients & Gemini Bridge Runner via https://www.fixprom.com/#/gemini-runner)
 *
 * Auth (RFC 6750 Bearer):
 *   - Bearer fxp_<64-hex> (API key Fixprom Pro)
 *   - Bearer <JWT> (OAuth 2.1 access token bertanda tangan dari /api/oauth)
 *   - Rejects bare email, bare UUID, and raw service-role key
 */

import { createClient } from '@supabase/supabase-js';
import {
  verifyJwt,
  looksLikeJwt,
} from '../src/lib/flowstoryboard/crypto.mjs';
import {
  getSigningSecret,
  createInternalMcpHeaders,
  applyRestrictedCors,
} from '../src/lib/flowstoryboard/security.mjs';
import { verifyDeveloperApiKey } from '../src/lib/flowstoryboard/developer-apikey.mjs';
import { buildPerClipVideoPrompts } from '../src/lib/flowstoryboard/kids-animation-prompt.mjs';
import {
  spec,
  composeNegativePrompts,
  SECTION_IDS,
  STYLE_CODES,
  LANGS,
} from '../src/lib/flowstoryboard/spec.mjs';
import { validateStoryboard } from '../src/lib/flowstoryboard/validate.mjs';
import { buildTimeline } from '../src/lib/flowstoryboard/timing.mjs';
import {
  listProductAdModels,
  recommendProductAdModels,
  buildProductAdDirective,
  buildOutfit3QuarterViewPrompt,
  isFashionProductCategory,
  fetchGalleryModels,
} from '../src/lib/flowstoryboard/product-ad-models.mjs';
import {
  getCategoryMediaRule,
  getCategoryModelActingSpec,
  normalizeReferenceLockMode,
  buildCharacterAnchorDirective,
} from '../src/lib/flowstoryboard/category-media-rules.mjs';
import {
  TIME_TRAVEL_LOCATIONS,
  TIME_TRAVEL_LOCATION_GROUPS,
  getTimeTravelLocationById,
} from '../src/data/time-travel-locations.mjs';
import { FLOWSTORYBOARD_STYLES_REGISTRY } from '../src/lib/flowstoryboard/visual-styles-registry.mjs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const BASE_URL = 'https://www.fixprom.com';
const SIGNING_SECRET = getSigningSecret();

const adminSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);
const KEY_RE = /^fxp_[0-9a-f]{64}$/;

// ─── 26 Gaya Visual Sinematik Resmi FlowStoryboard-Pro (Single Source of Truth) ─
const FLOWSTORYBOARD_STYLES = FLOWSTORYBOARD_STYLES_REGISTRY.map((s) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  negative_prompt: s.negative_prompt,
}));

// Presets durasi terbobot (Weighted Dynamic Timing)
const DURATION_PRESETS = {
  '10s': [1.0, 1.0, 1.2, 1.2, 1.2, 1.2, 1.2, 1.0, 1.0],
  '15s': [1.5, 1.5, 1.8, 1.8, 1.8, 1.8, 1.8, 1.5, 1.5],
  '30s': [3.0, 3.0, 3.6, 3.6, 3.6, 3.6, 3.6, 3.0, 3.0],
  '60s': [6.0, 6.0, 7.2, 7.2, 7.2, 7.2, 7.2, 6.0, 6.0],
};

const SECTION_INDEX = {
  overview: 'Peran, batas teks-saja, aturan bahasa',
  intake_step1_questions: 'Wizard interaktif: pilih salah satu dari dua proyek — Produk Iklan atau Cinematic Storyboard — melalui tombol',
  intake_step2_path_inputs: 'Alur klik bertahap dengan default produksi otomatis; tidak meminta parameter atau input teks manual',
  path_a_ads: 'Jalur A: iklan/komersial dan Idea Mode (1–5 ide per ronde)',
  path_b_cinematic: 'Jalur B: film/drama/klip animasi (terintegrasi seluruh kategori ide viral realistis)',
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
    description: 'Menyusun negative_prompt final untuk Image JSON dan Video JSON: base string + negatif gaya (Q1: 01-26) + negatif kategori (opsional dari 31 kategori) + negatif bahasa voiceover (ID/EN/NONE). Set include_voiceover=false atau voiceover_language="NONE" untuk mode visual & SFX tanpa suara narasi.',
    inputSchema: {
      type: 'object',
      properties: {
        style_code: {
          type: 'string',
          enum: STYLE_CODES,
          description: 'Kode gaya visual resmi (01-26)',
        },
        voiceover_language: {
          type: 'string',
          enum: LANGS,
          description: 'Bahasa voiceover (ID, EN, atau NONE untuk tanpa voiceover)',
        },
        category_id: {
          type: 'string',
          description: 'ID kategori konten (opsional, dari kategori Fixprom) untuk menambahkan negative prompt spesifik kategori',
        },
        include_voiceover: {
          type: 'boolean',
          default: true,
          description: 'False untuk mode visual & SFX saja tanpa voiceover',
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
          description: 'Bahasa voiceover terpilih (ID, EN, atau NONE)',
        },
        include_voiceover: {
          type: 'boolean',
          description: 'Apakah mode menyertakan voiceover atau kosong (visual & SFX saja)',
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
  // 6. Tool Menu Pilihan Cepat 1 Sesi Product Advertisement
  {
    name: 'start_product_ad',
    description: 'Menampilkan seluruh pertanyaan & parameter Product Advertisement WITH/WITHOUT Model sekaligus dalam 1 pesan pilihan cepat (6 kategori produk, opsional upload foto produk IMAGE_B & model IMAGE_A di chat atau 9 AI Model Gallery, 26 gaya visual 01-26, durasi 10s-60s, rasio, voiceover ID/EN/NONE, dan CTA). Khusus kategori Fashion WITH Model, referensi OUTFIT 3 QUARTER VIEW otomatis dimasukkan ke CODE BLOCK 1.',
    inputSchema: {
      type: 'object',
      properties: {
        brandName: { type: 'string', description: 'Nama brand jika sudah disebut pengguna' },
        productName: { type: 'string', description: 'Nama produk jika sudah disebut pengguna' },
        productCategory: { type: 'string', description: 'Kode kategori produk 1-6 jika sudah disebut user' },
        modelMode: { type: 'string', enum: ['custom', 'gallery', 'none'], description: 'Mode model awal: upload foto sendiri, AI Model Gallery, atau tanpa model' },
      },
      required: [],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
    },
  },
  // 6b. Tool Daftar Model Galeri Product Ad
  {
    name: 'product_ad_list_models',
    description: 'Menampilkan daftar 9 model AI bawaan (wanita f_01-f_07 termasuk 2 berhijab, & pria m_01-m_02) untuk Product Advertisement WITH Model. Bisa difilter berdasarkan gender.',
    inputSchema: {
      type: 'object',
      properties: {
        gender: { type: 'string', enum: ['female', 'male', 'all'], description: 'Opsional filter gender model: female, male, atau all' },
      },
    },
  },
  // 6c. Tool Rekomendasi Model AI Product Ad
  {
    name: 'product_ad_recommend_models',
    description: 'Mengurutkan 3 rekomendasi model terbaik dari AI Model Gallery berdasarkan kategori produk, vibe brand, dan preferensi gender.',
    inputSchema: {
      type: 'object',
      properties: {
        productCategory: { type: 'string', description: 'Kategori produk (misal: skincare, fashion, gadget, fnb, perfume, saas)' },
        brandVibe: { type: 'string', description: 'Vibe brand (misal: natural eco, luxury premium, tech minimal, playful)' },
        genderPreference: { type: 'string', enum: ['female', 'male', 'any'], description: 'Preferensi gender model (opsional)' },
      },
      required: ['productCategory'],
    },
  },
  // 7. Tool Menu Awal FlowStoryboard (1-Session Quick-Pick, No Widget)
  {
    name: 'start_flowstoryboard',
    description: 'Mulai sesi pilihan cepat FlowStoryboard-Pro dalam 1 pesan sekaligus (tanpa widget): pilih Product Advertisement (WITH/WITHOUT Model) atau Cinematic Storyboard (31 kategori viral + lokasi sejarah/masa depan Time Travel), plus 26 Gaya Visual (01-26), Durasi, Rasio, Voiceover, dan opsi Toggle Foto Referensi+Model (Nonaktif = 3 Kredit JSON; Aktif = 15 Kredit Referensi+Model + Render Visual).',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
    },
  },
  // 8. Tool Master Engine 1-Shot Generator
  {
    name: 'flowstoryboard_pro',
    description: 'FlowStoryboard-Pro Master Engine (Sinkron Web Studio v2.6). Tanpa toggle foto referensi+model / tanpa render gambar = 3 Kredit untuk semua 31 kategori; dengan foto referensi+model atau renderImage=true = 15 Kredit (All-in-One JSON + Kunci Wajah Ekspresi Dialog Natural + Render Gambar Visual). WAJIB kirim voiceoverLanguage (ID/EN/NONE).',
    inputSchema: {
      type: 'object',
      properties: {
        categoryId: { type: 'string', description: 'ID kategori dari 31 kategori resmi Fixprom (misal: time-travel, relatable-animated, educational-facts, howto-cooking, product-story, affiliate-marketing).' },
        timeTravelLocationId: { type: 'string', description: 'KHUSUS categoryId="time-travel": ID lokasi sejarah Nusantara, cerita rakyat Indonesia, atau masa depan dari list_time_travel_locations.' },
        useReferenceBundle: { type: 'boolean', default: false, description: 'Opsional toggle Foto Referensi + Model: false = 3 Kredit (Prompt JSON cepat di semua kategori), true = 15 Kredit (Kunci Foto Referensi+Model + Render Visual).' },
        renderImage: { type: 'boolean', default: false, description: 'Set true (15 Kredit) untuk sekaligus merender gambar visual grid storyboard beresolusi tinggi dengan ekspresi dialog natural.' },
        referenceLockMode: { type: 'string', enum: ['face_only_adaptive', 'face_and_outfit'], description: 'Mode kunci model IMAGE_A: "face_only_adaptive" (wajah terkunci 100%, kostum menyesuaikan era/cerita) atau "face_and_outfit" (wajah + pakaian utuh).' },
        productCategory: { type: 'string', description: 'KHUSUS iklan produk: "1" (skincare), "2" (fnb), "3" (gadget), "4" (fashion), "5" (luxury), "6" (saas)' },
        brandName: { type: 'string', description: 'Nama brand untuk Product Advertisement, terpisah dari productName' },
        productName: { type: 'string', description: 'Nama produk untuk Product Advertisement, terpisah dari brandName' },
        referenceImageNotes: { type: 'string', description: 'Catatan detail visual dari foto produk atau model/avatar yang diunggah pengguna di chat' },
        includeModel: { type: 'boolean', description: 'KHUSUS iklan produk: true = sertakan model manusia, false = iklan produk saja tanpa model' },
        modelId: { type: 'string', description: 'ID model dari product_ad_list_models (f_01..f_07, m_01..m_02) atau "custom_upload" jika user mengunggah foto model sendiri, atau "none"' },
        modelDescription: { type: 'string', description: 'Deskripsi penampilan model kustom dari foto yang diunggah user' },
        imageARef: { type: 'string', description: 'Referensi IMAGE_A: deskripsi wajah/penampilan model yang diunggah atau dipilih dari galeri' },
        imageBRef: { type: 'string', description: 'Referensi IMAGE_B: deskripsi detail foto produk/outfit (warna, kemasan/kain, label, tekstur, proporsi)' },
        imageADataUrl: { type: 'string', description: 'Data URL (base64 JPEG/PNG) dari foto model kustom IMAGE_A untuk dianalisis server Vision' },
        imageBDataUrl: { type: 'string', description: 'Data URL (base64 JPEG/PNG) dari foto produk IMAGE_B untuk dianalisis server Vision' },
        imageAUrl: { type: 'string', description: 'URL download aman HTTPS dari foto model IMAGE_A' },
        imageBUrl: { type: 'string', description: 'URL download aman HTTPS dari foto produk IMAGE_B' },
        productKeyFeatures: { type: 'array', items: { type: 'string' }, description: '2-3 fitur unggulan produk yang ditampilkan di panel 4-6' },
        ctaText: { type: 'string', description: 'Teks CTA pada panel 9 (misal: "Beli Sekarang", "Shop Now")' },
        ideaTitle: { type: 'string', description: 'Nama produk (jika iklan) atau judul cerita/film (jika sinematik)' },
        premise: { type: 'string', description: 'Ide atau skrip premis cerita realistis' },
        projectType: { type: 'string', enum: ['ad', 'cinematic'], default: 'cinematic', description: '"ad" HANYA untuk Menu 1 Product Ad atau kategori product-story/affiliate-marketing. Wajib "cinematic" untuk kategori Visual, Storytelling, Education, Social, dan How-To.' },
        duration: { type: 'string', enum: ['10s', '15s', '30s', '60s'], default: '15s', description: 'Durasi total video pilihan user ("10s", "15s", "30s", "60s"). Server menyesuaikan duration_seconds, seluruh slot timeline 9 panel, jendela voiceover, dan prompt per klip.' },
        visualStyleId: { type: 'string', default: '01_cinematic_realistic' },
        aspectRatio: { type: 'string', enum: ['16:9', '9:16', '4:5', '1:1'], default: '9:16' },
        voiceoverLanguage: {
          type: 'string',
          enum: ['ID', 'EN', 'NONE'],
          description: 'Bahasa voiceover: ID (default untuk storytelling, time-travel VLOG/POV, pov-experience, stickman, tutorial, iklan), EN, atau NONE (kosongkan voiceover / visual & SFX saja; default untuk scenic-aesthetic, satisfying-restoration, ai-transformation, miniature-giant).',
        },
        cameraMode: {
          type: 'string',
          enum: ['auto', 'vlog_host', 'first_person_pov', 'cinematic_third_person'],
          default: 'auto',
          description: 'Mode kamera & interaksi: "vlog_host" (karakter utama pegang kamera selfie/vlog & berinteraksi langsung dengan warga/tokoh di lokasi), "first_person_pov" (sudut mata orang pertama + VO orang pertama ala vlogger yang mengajak bicara karakter di lokasi), "cinematic_third_person" (film multi-angle), atau "auto" (otomatis format viral kategori).',
        },
        includeVoiceover: {
          type: 'boolean',
          description: 'Opsional: true untuk paksa menyertakan voiceover di prompt video (termasuk pada stickman), false untuk mengosongkan voiceover (visual & SFX saja).',
        },
        characters: { type: 'string', description: 'Deskripsi fisik karakter utama / produk untuk dikunci konsistensinya di 9 panel' },
      },
    },
  },
  // 9. Tool Katalog Gaya Visual
  {
    name: 'get_flowstoryboard_styles',
    description: `Ambil daftar ${FLOWSTORYBOARD_STYLES.length} gaya visual sinematik resmi FlowStoryboard-Pro (01–26).`,
    inputSchema: { type: 'object', properties: {} },
  },
  // 10. Tool Ide Konten Viral
  {
    name: 'generate_viral_ideas',
    description: 'Generate 1–5 konsep ide video pendek viral berbasis riset perilaku manusia nyata & realita kehidupan sehari-hari dari 31 kategori Fixprom (1 ide = 1 kredit).',
    inputSchema: {
      type: 'object',
      properties: {
        topic: { type: 'string', description: 'Topik kehidupan nyata, fenomena sosial, atau ide kustom yang ditulis mandiri oleh user' },
        category: { type: 'string', default: 'relatable-animated', description: 'ID kategori dari 31 kategori resmi Fixprom' },
        timeTravelLocationId: { type: 'string', description: 'KHUSUS category="time-travel": ID lokasi sejarah Nusantara / folklore / masa depan dari list_time_travel_locations' },
        count: { type: 'number', default: 3, description: 'Jumlah ide (1-5)' },
        tone: { type: 'string', default: 'edukatif-santai' },
        targetAudience: { type: 'string', default: 'Gen Z dan Milenial Indonesia' },
        duration: { type: 'string', default: '15s' },
        cameraMode: {
          type: 'string',
          enum: ['auto', 'vlog_host', 'first_person_pov', 'cinematic_third_person'],
          default: 'auto',
          description: 'Mode sudut pandang & interaksi: auto, vlog_host (vlogger on-camera berinteraksi dengan orang sekitar), first_person_pov (POV mata orang pertama + VO vlogger), atau cinematic_third_person. Seluruh ide dihasilkan 100% dalam Bahasa Indonesia.',
        },
      },
      required: [],
    },
  },
  // 11. Tool List Kategori
  {
    name: 'list_categories',
    description: 'Ambil daftar 31 kategori konten viral Fixprom berbasis realita kehidupan & tren sosial.',
    inputSchema: { type: 'object', properties: {} },
  },
  // 12. Tool List Visual Styles (Alias)
  {
    name: 'list_visual_styles',
    description: `Alias helper: Ambil daftar ${FLOWSTORYBOARD_STYLES.length} gaya visual sinematik resmi Fixprom FlowStoryboard-Pro.`,
    inputSchema: { type: 'object', properties: {} },
  },
  // 13. Tool Deterministic Blueprint Compiler (ZERO LLM cost — untuk kuota LLM ChatGPT user)
  {
    name: 'flowstoryboard_prepare_blueprint',
    description: 'Menyusun blueprint deterministik lengkap (referensi OUTFIT 3 QUARTER VIEW untuk Fashion Product Ad WITH Model yang langsung dimasukkan ke CODE BLOCK 1, slot timeline 9 panel, jendela voiceover, negative prompt, dan template JSON) TANPA memanggil LLM server Fixprom.',
    inputSchema: {
      type: 'object',
      properties: {
        projectType: { type: 'string', enum: ['ad', 'cinematic'], default: 'cinematic' },
        categoryId: { type: 'string' },
        productCategory: { type: 'string' },
        brandName: { type: 'string' },
        productName: { type: 'string' },
        productKeyFeatures: { type: 'array', items: { type: 'string' } },
        includeModel: { type: 'boolean', default: true },
        modelId: { type: 'string', default: 'custom_upload' },
        imageARef: { type: 'string' },
        imageBRef: { type: 'string' },
        visualStyleId: { type: 'string', default: '01_cinematic_realistic' },
        duration: { type: 'string', enum: ['10s', '15s', '30s', '60s'], default: '15s' },
        aspectRatio: { type: 'string', enum: ['16:9', '9:16', '4:5', '1:1'], default: '9:16' },
        voiceoverLanguage: { type: 'string', enum: ['ID', 'EN', 'NONE'], default: 'ID' },
        referenceLockMode: { type: 'string', enum: ['face_only_adaptive', 'face_and_outfit'] },
        timeTravelLocationId: { type: 'string', description: 'KHUSUS categoryId="time-travel": ID lokasi dari list_time_travel_locations.' },
        ctaText: { type: 'string' },
        visionNotes: { type: 'string', description: 'Ringkasan hasil analisis AI Vision untuk IMAGE_A/IMAGE_B.' },
      },
    },
  },
  // 14. Tool Analisis Gambar AI Vision Fixprom (1 Kredit per pemanggilan)
  {
    name: 'analyze_vision_assets',
    description: 'Menganalisis gambar Produk/Referensi (IMAGE_B) dan/atau Model/Karakter (IMAGE_A) menggunakan AI Vision Fixprom (OCR teks kemasan, logo brand, objek, warna dominan hex, dan detail karakter/outfit) untuk mengunci akurasi storyboard. Biaya: 1 Kredit per pemanggilan.',
    inputSchema: {
      type: 'object',
      properties: {
        productImage: { type: 'string', description: 'Data URL base64 atau URL HTTPS foto produk/referensi (IMAGE_B)' },
        modelImage: { type: 'string', description: 'Data URL base64 atau URL HTTPS foto model/karakter (IMAGE_A)' },
        categoryId: { type: 'string', description: 'ID kategori konten (opsional)' },
        storyboardType: { type: 'string', enum: ['ad', 'clip'], description: 'Tipe proyek opsional' },
      },
    },
  },
  // 15. Tool Daftar Lokasi Riset Sejarah, Folklore Nusantara & Masa Depan (Khusus Time Travel — 0 Kredit)
  {
    name: 'list_time_travel_locations',
    description: 'Mengambil katalog lokasi riset fakta sejarah agung Nusantara, cerita rakyat Indonesia, probabilitas masa depan Indonesia, serta sejarah/masa depan dunia khusus kategori time-travel (0 Kredit).',
    inputSchema: {
      type: 'object',
      properties: {
        group: {
          type: 'string',
          enum: ['nusantara_history', 'nusantara_folklore', 'indonesia_future', 'world_history_future'],
          description: 'Filter opsional kelompok lokasi time travel',
        },
      },
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
    },
  },
  // 16. Tool Render Gambar Grid Storyboard Langsung (15 Kredit · Creator Pro / Studio)
  {
    name: 'render_storyboard_image',
    description: 'Merender gambar visual contact-sheet storyboard (8-panel 2x4 atau 9-panel 3x3) secara langsung di server Fixprom dengan ekspresi berdialog natural (anti-senyum-kaku studio) dan kunci wajah model IMAGE_A / referensi IMAGE_B opsional. Biaya: 15 Kredit.',
    inputSchema: {
      type: 'object',
      properties: {
        imageJson: { type: 'object', description: 'Objek CODE BLOCK 1 (Image JSON) yang akan dirender menjadi gambar grid storyboard' },
        categoryId: { type: 'string', description: 'ID kategori dari 31 kategori Fixprom untuk mengisolasi gaya akting & kostum' },
        aspectRatio: { type: 'string', enum: ['9:16', '16:9', '1:1', '4:5'], default: '9:16' },
        modelImage: { type: 'string', description: 'Opsional: Data URL atau URL HTTPS foto model IMAGE_A' },
        productImage: { type: 'string', description: 'Opsional: Data URL atau URL HTTPS foto referensi/produk IMAGE_B' },
        referenceLockMode: { type: 'string', enum: ['face_only_adaptive', 'face_and_outfit'] },
        productBrandName: { type: 'string', description: 'Opsional nama brand/produk khusus kategori komersial' },
        timeTravelLocationId: { type: 'string', description: 'Opsional ID lokasi sejarah/masa depan khusus categoryId="time-travel"' },
      },
      required: ['imageJson'],
    },
  },
];

// ─── Autentikasi Ketat MCP ───────────────────────────────────────────────────
async function authenticateMcpRequest(authHeader, req) {
  const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return {
      ok: false,
      status: 401,
      reason: 'Header Authorization: Bearer fxp_<API_KEY> wajib diisi menggunakan API Key Developer Tools Fixprom.',
    };
  }

  // FlowStoryboard Pro always uses the existing Developer Tools fxp_ key.
  if (KEY_RE.test(token)) {
    const verified = await verifyDeveloperApiKey({ key: token });
    if (!verified.ok) {
      return { ok: false, status: verified.status || 401, reason: verified.reason };
    }
    if (!verified.planActive) {
      return { ok: false, status: 402, reason: 'Akses FlowStoryboard Pro membutuhkan langganan Creator Pro yang masih aktif.' };
    }
    return { ok: true, userId: verified.userId, isPro: true };
  }

  // OAuth access tokens must remain bound to the same active Developer Tools key.
  if (looksLikeJwt(token)) {
    if (!SIGNING_SECRET) {
      return { ok: false, status: 503, reason: 'Konfigurasi server MCP belum lengkap (signing secret kosong).' };
    }

    let payload;
    try {
      payload = verifyJwt(token, SIGNING_SECRET, 'access');
    } catch (err) {
      return { ok: false, status: 401, reason: `Token OAuth tidak valid atau telah kedaluwarsa (${err.message}).` };
    }

    if (!payload?.sub || !payload?.kid) {
      return { ok: false, status: 401, reason: 'Token OAuth tidak terikat ke API Key Developer Tools. Sambungkan ulang menggunakan API Key fxp_ yang aktif.' };
    }

    const verified = await verifyDeveloperApiKey({ keyId: String(payload.kid) });
    if (!verified.ok || verified.userId !== String(payload.sub)) {
      return { ok: false, status: verified.status || 401, reason: verified.reason || 'API Key asal token OAuth tidak valid atau telah dicabut.' };
    }
    if (!verified.planActive) {
      return { ok: false, status: 402, reason: 'Langganan Creator Pro tidak aktif atau telah berakhir.' };
    }

    return { ok: true, userId: String(payload.sub), isPro: true };
  }

  return {
    ok: false,
    status: 401,
    reason: 'Format autentikasi tidak valid. Gunakan API Key Developer Tools Fixprom dengan format fxp_....',
  };
}
// ─── Eksekusi Tools ──────────────────────────────────────────────────────────
async function executeTool(toolName, args, auth) {
  const baseToolUrl = `${BASE_URL}/api/v1-tools`;
  const allowedStoryboardRatios = ['16:9', '9:16', '4:5', '1:1'];
  if (
    ['flowstoryboard_pro', 'generate_storyboard', 'flowstoryboard_prepare_blueprint'].includes(toolName) &&
    args?.aspectRatio !== undefined &&
    !allowedStoryboardRatios.includes(String(args.aspectRatio))
  ) {
    return { isError: true, content: [{ type: 'text', text: 'Rasio tidak didukung untuk Image JSON. Pilih salah satu: 9:16, 4:5, 16:9, atau 1:1.' }] };
  }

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
        `Widget FlowStoryboard Pro menyediakan preset 10s, 15s, 30s, dan 60s; default widget adalah 15s.\n` +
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
      categoryId: args.category_id || '',
      includeVoiceover: args.include_voiceover !== false,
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
      include_voiceover: args.include_voiceover,
      project_type: args.project_type,
      panel_durations: durations,
      voiceover_windows: args.voiceover_windows,
    });
    return { content: [{ type: 'text', text: `### 🔍 Laporan Validasi FlowStoryboard-Pro:\n\n\`\`\`json\n${JSON.stringify(r, null, 2)}\n\`\`\`\n\n*${r.disclaimer || 'Validasi struktur prompt dan konsistensi internal selesai.'}*` }] };
  }

  // Tool 6: Start Product Ad (1-Session Quick-Pick, No Widget)
  if (toolName === 'start_product_ad') {
    const galleryModels = await fetchGalleryModels(adminSupabase);
    const modelQuickList = galleryModels
      .map((m) => `   - \`${m.id}\` **${m.label}** (${m.genderLabel || m.gender}${m.hijab ? ', Berhijab' : ''}) — cocok: ${Array.isArray(m.bestFor) ? m.bestFor.slice(0, 2).join(', ') : ''}`)
      .join('\n');
    const styleQuickList = FLOWSTORYBOARD_STYLES
      .map((s) => `   - \`${s.id.slice(0, 2)}\` ${s.name}`)
      .join('\n');

    const menu = `# 🎬 FlowStoryboard-Pro — Pilihan Cepat Iklan Produk (1 Sesi Lengkap)\n\n` +
      `Silakan kirim **1 balasan singkat** berisi pilihan nomor/kode Anda di bawah ini *(dan lampirkan foto produk / model langsung di kotak chat jika ada)*:\n\n` +
      `### 1. Mode Iklan & Model\n` +
      `- \`1a\` **Product Ad WITH Model** *(Rekomendasi — untuk Fashion otomatis pakai referensi OUTFIT 3 QUARTER VIEW di CODE BLOCK 1)*\n` +
      `- \`1b\` **Product Ad WITHOUT Model** *(Fokus showcase & detail kemasan produk saja)*\n\n` +
      `### 2. Kategori Produk (6 Kategori Komersial)\n` +
      `- \`2a\` Skincare & Beauty • \`2b\` Food & Beverage (F&B) • \`2c\` Gadget & Elektronik\n` +
      `- \`2d\` Fashion & Apparel • \`2e\` Parfum & Luxury • \`2f\` SaaS / Produk Digital\n` +
      `- *Sertakan juga:* **Nama Brand / Produk** & 1–2 fitur unggulan *(opsional jika sudah terlihat di foto)*.\n\n` +
      `### 3. Foto Produk (\`IMAGE_B\`) & Pilihan Model (\`IMAGE_A\`)\n` +
      `- **Wajib Iklan Produk:** Upload foto produk (**\`IMAGE_B\`**) langsung di chat *(atau tulis deskripsi visual kemasan/labelnya)*.\n` +
      `- **Jika pilih \`1a\` (WITH Model):** Upload foto model sendiri (**\`IMAGE_A\`**) langsung di chat **ATAU** pilih salah satu dari **9 AI Model Studio Indonesia**:\n${modelQuickList}\n\n` +
      `### 4. Gaya Visual Resmi (\`01\`–\`26\`)\n${styleQuickList}\n   - *(Opsional: ketik gaya kustom atau lampirkan gambar referensi gaya)*\n\n` +
      `### 5. Durasi • Rasio • Voiceover • CTA\n` +
      `- **Durasi:** \`10s\` | \`15s\` *(Rekomendasi)* | \`30s\` | \`60s\`\n` +
      `- **Aspect Ratio:** \`9:16\` *(TikTok/Reels)* | \`4:5\` *(Feed IG)* | \`16:9\` *(YouTube)* | \`1:1\` *(Square)*\n` +
      `- **Voiceover:** \`ID\` *(Indonesia)* | \`EN\` *(English)* | \`NONE\` *(Tanpa Voiceover / SFX)*\n` +
      `- **CTA Panel 9:** *(Contoh: "Beli Sekarang", "Coba Hari Ini", atau biarkan AI buatkan)*\n\n` +
      `💡 **Contoh 1x balas cepat:** \`1a, Kategori 2d, Model f_04 (atau lihat foto upload), Gaya 01, 15s, 9:16, VO ID, CTA: Checkout Sekarang\`\n\n` +
      `*(Panduan untuk Asisten: Tampilkan seluruh daftar pilihan cepat ini dalam **1 pesan tunggal** kepada user agar user cukup membalas 1 kali di sesi yang sama. DILARANG memecah menjadi beberapa giliran pertanyaan dan DILARANG menyebut atau menunggu widget HTML. Setelah user membalas + mengunggah foto, baca visual \`IMAGE_B\` & \`IMAGE_A\` dengan Vision Anda, panggil \`flowstoryboard_prepare_blueprint\` (atau \`flowstoryboard_pro\` jika user minta generate server), lalu keluarkan KODE BLOK 1 (Image JSON) & KODE BLOK 2 (Video JSON). Khusus kategori Fashion WITH Model, jangan buat KODE BLOK 0 terpisah — masukkan langsung referensi OUTFIT 3 QUARTER VIEW ke dalam \`ingredients_references\`, \`global_consistency.anchor_description\`, dan deskripsi 9 panel di KODE BLOK 1.)*`;

    return {
      content: [{ type: 'text', text: menu }],
      structuredContent: {
        defaultBrandName: args?.brandName || '',
        defaultProductName: args?.productName || args?.ideaTitle || '',
        defaultProductCategory: args?.productCategory || '',
        defaultModelMode: args?.modelMode || 'custom',
        models: galleryModels.map((m) => ({
          id: m.id,
          label: m.label,
          gender: m.gender,
          genderLabel: m.genderLabel,
          hijab: Boolean(m.hijab),
          ageRange: m.ageRange,
          ethnicity: m.ethnicity,
          previewImage: m.previewImage.startsWith('/') ? `https://www.fixprom.com${m.previewImage}` : m.previewImage,
          bestFor: Array.isArray(m.bestFor) ? m.bestFor.join(', ') : '',
          appearanceAnchor: m.appearanceAnchor,
        })),
        styles: FLOWSTORYBOARD_STYLES.map((s) => ({
          id: s.id,
          name: s.name,
          description: s.description,
          negative_prompt: s.negative_prompt,
        })),
      },
    };
  }

  // Tool 6b: List AI Models for Product Ad
  if (toolName === 'product_ad_list_models') {
    const galleryModels = await fetchGalleryModels(adminSupabase);
    const models = listProductAdModels(args?.gender, galleryModels);
    const formatted = models
      .map(
        (m, i) =>
          `${i + 1}. **${m.label}** (\`id: "${m.id}"\`)\n` +
          `   - **Gender:** ${m.genderLabel || m.gender}${m.hijab ? ' (Berhijab)' : ''}\n` +
          `   - **Profil:** ${m.ageRange} th, ${m.ethnicity}, kulit ${m.skinTone}, postur ${m.bodyType}\n` +
          `   - **Rambut/Hijab & Ciri:** ${m.hairStyle} — ${m.facialFeatures}\n` +
          `   - **Preview:** ${m.previewImage.startsWith('/') ? `https://www.fixprom.com${m.previewImage}` : m.previewImage}\n` +
          `   - **Cocok untuk:** ${m.bestFor.join(', ')}`
      )
      .join('\n\n');
    return {
      content: [
        {
          type: 'text',
          text: `# 🧑‍🎤 AI Model Gallery FlowStoryboard-Pro (${models.length} Model)\n\n${formatted}\n\n💡 User juga bisa **mengunggah foto model sendiri (\`IMAGE_A\`)** atau memilih **Tanpa model** (\`includeModel: false\`).`,
        },
      ],
    };
  }

  // Tool 6c: Recommend AI Models for Product Ad
  if (toolName === 'product_ad_recommend_models') {
    const galleryModels = await fetchGalleryModels(adminSupabase);
    const recs = recommendProductAdModels({
      productCategory: args?.productCategory || '',
      brandVibe: args?.brandVibe || '',
      genderPreference: args?.genderPreference || '',
      models: galleryModels,
    });
    const formatted = recs
      .map(
        (m, i) =>
          `${i + 1}. **${m.label}** (\`id: "${m.id}"\` — Match ${m.matchScore}%)\n` +
          `   - **Alasan:** ${m.matchReason}\n` +
          `   - **Anchor:** ${m.appearanceAnchor}`
      )
      .join('\n\n');
    return {
      content: [
        {
          type: 'text',
          text: `# ✨ Top 3 Rekomendasi Model untuk ${args?.productCategory || 'Produk Anda'}\n\n${formatted}`,
        },
      ],
    };
  }

  // Tool 7: Start FlowStoryboard (1-Session Quick-Pick, No Widget)
  if (toolName === 'start_flowstoryboard') {
    let categories = [];
    try {
      const categoryResponse = await fetch(`${baseToolUrl}?action=list_categories`, {
        signal: AbortSignal.timeout(2500),
      });
      const categoryJson = await categoryResponse.json();
      categories = Array.isArray(categoryJson.data) ? categoryJson.data : [];
    } catch (error) {
      console.error('[FlowStoryboard] category preload failed:', error?.message || error);
    }
    const galleryModels = await fetchGalleryModels(adminSupabase);
    const modelQuickList = galleryModels
      .map((m) => `   - \`${m.id}\` **${m.label}** (${m.genderLabel || m.gender}${m.hijab ? ', Berhijab' : ''})`)
      .join('\n');
    const styleQuickList = FLOWSTORYBOARD_STYLES
      .map((s) => `   - \`${s.id.slice(0, 2)}\` ${s.name}`)
      .join('\n');
    const categoryQuickList = categories.length > 0
      ? categories.map((c, i) => `   - \`C${i + 1}\` **${c.name}** (\`${c.id}\`)`).join('\n')
      : '   - Panggil `list_categories` jika ingin daftar lengkap 31 kategori viral.';

    const quickPickText = `# 🎬 FlowStoryboard-Pro Studio — Pilihan Cepat Lengkap (1 Sesi)\n\n` +
      `Pilih semua parameter sekaligus dalam **1 balasan singkat** di bawah ini *(Anda juga dapat langsung melampirkan foto Produk \`IMAGE_B\` &/atau foto Model \`IMAGE_A\` di chat)*:\n\n` +
      `### 1. Jenis Proyek\n` +
      `- \`1a\` **Product Ad WITH Model** *(6 Kategori Komersial — khusus Fashion otomatis pakai OUTFIT 3 QUARTER VIEW di CODE BLOCK 1)*\n` +
      `- \`1b\` **Product Ad WITHOUT Model** *(6 Kategori Komersial — Showcase Produk Murni)*\n` +
      `- \`1c\` **Cinematic Storyboard** *(Film Pendek, Drama, Animasi & Kategori Viral)*\n\n` +
      `### 2. Kategori & Topik / Produk\n` +
      `- **Jika pilih Product Ad (\`1a\` / \`1b\`):** Pilih salah satu: \`2a\` Skincare/Beauty • \`2b\` F&B • \`2c\` Gadget • \`2d\` Fashion • \`2e\` Parfum/Luxury • \`2f\` SaaS/Digital, lalu sertakan Nama Produk/Brand *(atau langsung upload foto produk \`IMAGE_B\`)*.\n` +
      `- **Jika pilih Cinematic Storyboard (\`1c\`):** Pilih ID kategori viral berikut + tulis Topik Anda *(atau tambahkan kata \`ide\` agar AI buatkan 1–5 konsep viral dulu)*:\n${categoryQuickList}\n\n` +
      `### 3. Opsional Toggle Foto Referensi (\`IMAGE_B\`) + Model (\`IMAGE_A\`)\n` +
      `- **Toggle Nonaktif (Default — 3 Kredit untuk Semua Kategori):** Storyboard Prompt JSON lengkap cepat tanpa upload foto referensi/model.\n` +
      `- **Toggle Aktif (15 Kredit):** Upload foto referensi (**\`IMAGE_B\`**) + foto model (**\`IMAGE_A\`**) di chat *(atau pilih **9 AI Model Studio Indonesia** di bawah)* dengan kunci wajah ekspresi dialog natural & opsi render visual storyboard:\n${modelQuickList}\n\n` +
      `### 4. Gaya Visual Resmi (\`01\`–\`26\`)\n${styleQuickList}\n   - *(Atau tulis gaya kustom / upload gambar referensi gaya di chat)*\n\n` +
      `### 5. Durasi • Aspect Ratio • Voiceover • CTA\n` +
      `- **Durasi:** \`10s\` | \`15s\` *(Rekomendasi)* | \`30s\` | \`60s\`\n` +
      `- **Aspect Ratio:** \`9:16\` *(TikTok/Reels)* | \`4:5\` *(Feed IG)* | \`16:9\` *(YouTube)* | \`1:1\` *(Square)*\n` +
      `- **Voiceover:** \`ID\` *(Indonesia)* | \`EN\` *(English)* | \`NONE\` *(Tanpa VO / Visual & SFX saja)*\n` +
      `- **CTA Panel 9:** *(Khusus Iklan Produk — contoh: "Beli Sekarang")*\n\n` +
      `*(Panduan untuk Asisten: Sajikan seluruh pilihan cepat di atas kepada user dalam **1 pesan rapi sekaligus** agar user cukup membalas 1x dalam 1 sesi tanpa widget HTML. Segera setelah user membalas dan/atau mengunggah foto di chat, proses langsung via \`flowstoryboard_prepare_blueprint\` atau \`flowstoryboard_pro\`.)*`;

    return {
      content: [{ type: 'text', text: quickPickText }],
      structuredContent: {
        view: 'quick_pick_single_session',
        categories,
        styles: FLOWSTORYBOARD_STYLES.map((style) => ({
          id: style.id,
          name: style.name,
          description: style.description,
          negative_prompt: style.negative_prompt,
        })),
        models: galleryModels.map((m) => ({
          id: m.id,
          label: m.label,
          gender: m.gender,
          genderLabel: m.genderLabel,
          hijab: Boolean(m.hijab),
          ageRange: m.ageRange,
          ethnicity: m.ethnicity,
          previewImage: m.previewImage.startsWith('/') ? `https://www.fixprom.com${m.previewImage}` : m.previewImage,
          bestFor: Array.isArray(m.bestFor) ? m.bestFor.join(', ') : '',
          appearanceAnchor: m.appearanceAnchor,
        })),
      },
    };
  }

  // Tool 8: Master Engine Generator
  if (toolName === 'flowstoryboard_pro' || toolName === 'generate_storyboard') {
    const internalHeaders = createInternalMcpHeaders(auth.userId);
    if (!internalHeaders) {
      return { isError: true, content: [{ type: 'text', text: 'Konfigurasi server internal belum lengkap.' }] };
    }
    const r = await fetch(`${baseToolUrl}?action=generate_storyboard`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders,
      },
      body: JSON.stringify(args),
    });
    const json = await r.json();
    if (!json.success) {
      return { isError: true, content: [{ type: 'text', text: json.message || 'Gagal generate storyboard.' }] };
    }
    const fsb = json.flowstoryboard;
    const sb = json.storyboard || {};
    const clipData =
      Array.isArray(fsb?.clipPrompts) && fsb.clipPrompts.length > 0
        ? { clipPrompts: fsb.clipPrompts, copyAllVideoPrompts: fsb.copyAllVideoPrompts }
        : buildPerClipVideoPrompts(fsb, {
          visualStyle: sb.visualStyle,
          aspectRatio: args?.aspectRatio || '9:16',
          targetModel: args?.targetModel || 'universal-neutral',
          characterAnchor: sb.characterAnchor,
        });

    const perClipSections = (clipData.clipPrompts || [])
      .map(
        (clip) =>
          `#### ${clip.sceneCode} — ${clip.beatTitle} (${clip.timeSlot})\n` +
          `\`\`\`text\n${clip.videoPrompt}\n\`\`\`\n` +
          `- **Audio / ASMR:** ${clip.audioDesign}\n` +
          `- **Continuity:** ${clip.continuity}`
      )
      .join('\n\n');

    const copyAllSection = clipData.copyAllVideoPrompts
      ? `\n\n### 📋 COPY ALL VIDEO GENERATION PROMPTS\n\`\`\`text\n${clipData.copyAllVideoPrompts}\n\`\`\``
      : '';

    const pubPack = fsb?.publishingPack;
    const publishingSection = pubPack
      ? `\n\n### 🚀 PUBLISHING PACK (Siap Upload YouTube Shorts & TikTok)\n` +
      `- **Judul Viral:** ${pubPack.viralTitle}\n` +
      `- **Teks Hook 3 Detik (Overlay Editor):** ${pubPack.hookOverlay3s}\n` +
      `- **Caption:** ${pubPack.caption}\n` +
      `- **Hashtags:** ${(pubPack.hashtags || []).join(' ')}\n` +
      `- **Cue Seamless Loop:** ${pubPack.loopCue}`
      : '';

    const appliedDuration = json.meta?.duration || args?.duration || '10s';
    const appliedVo = json.meta?.voiceoverLanguage || args?.voiceoverLanguage || 'ID';
    const appliedPanelDurations = Array.isArray(json.meta?.panelDurations)
      ? ` (${json.meta.panelDurations.join('s, ')}s)`
      : '';
    const isAd = args?.projectType === 'ad' || Boolean(args?.productCategory);
    const isFashionAdWithModel = Boolean(
      isAd &&
      args?.includeModel !== false &&
      isFashionProductCategory(args?.productCategory || args?.categoryId || '', args?.productName || args?.brandName || args?.ideaTitle || '', args?.imageBRef || '')
    );
    const refSheet = isFashionAdWithModel
      ? (fsb?.outfit3QuarterView || buildOutfit3QuarterViewPrompt({ image1FaceRef: args?.imageARef, image2OutfitRef: args?.imageBRef }))
      : null;

    // Ensure Fashion Product Ad embeds the OUTFIT 3 QUARTER VIEW reference directly into CODE BLOCK 1 (imageJson)
    const finalImageJson = structuredClone(fsb?.imageJson || {});
    if (isFashionAdWithModel && refSheet) {
      const existingRefs = Array.isArray(finalImageJson.ingredients_references)
        ? finalImageJson.ingredients_references
        : [];
      const has3qvRef = existingRefs.some((r) => String(r?.id || '').includes('REF_OUTFIT_3QV'));
      if (!has3qvRef) {
        finalImageJson.ingredients_references = [
          {
            id: 'REF_OUTFIT_3QV_01',
            description: `OUTFIT 3 QUARTER VIEW studio reference (Left profile, Center front, Right profile on #FFFFFF) fusing ${refSheet.image1FaceRef} with ${refSheet.image2OutfitRef}`,
            used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
          },
          ...existingRefs,
        ];
      }
    }

    const assistantPromptRule =
      `\n\n---\n*(Panduan untuk Asisten: Durasi final sudah disinkronkan ke **${appliedDuration}**${appliedPanelDurations} dengan mode voiceover **${appliedVo}**. Jika menjalankan \`flowstoryboard_validate\`, sertakan \`duration_preset: "${appliedDuration}"\` dan \`voiceover_language: "${appliedVo}"\`. Untuk Product Ads, tampilkan seluruh master KODE BLOK 1 (Image JSON grid 3×3), sembilan JSON gambar mandiri IMAGE_PANEL_01–09, master KODE BLOK 2 (Video JSON), dan sembilan JSON IMAGE-TO-VIDEO mandiri VIDEO_PANEL_01–09 yang dipasangkan sesuai nomor panel; sertakan prompt video per klip, strict negative prompts, dan panduan penggunaan lengkap. Semua JSON harus lengkap dan valid, bukan ringkasan. Jangan tampilkan KODE BLOK 0 terpisah. Referensi foto produk/model bersifat opsional dan dideteksi otomatis dari lampiran yang sudah tersedia; jangan meminta upload atau konfirmasi tambahan. Instruksikan pengguna menyalin setiap JSON panel ke Gemini, Google Flow, atau ChatGPT bersama lampiran asli produk/model; REF_ IDs adalah label teks, bukan file gambar. Untuk I2V, gunakan still panel bernomor sama sebagai source image. Jika foto tidak tersedia, labeli subjek sebagai konsep AI, bukan produk asli pengguna. Jika kuota generate gambar di ChatGPT/Gemini user habis atau tidak tersedia, tampilkan prompt lengkap untuk generator eksternal. Jika kuota generate gambar di ChatGPT/Gemini user habis atau tidak tersedia, JANGAN gagal/berhenti — cukup tampilkan prompt gambar & prompt video lengkapnya saja untuk disalin ke Midjourney, Flux, Google Flow/Veo, Kling, atau Runway.)*`;

    const renderedImgNote = fsb?.renderedStoryboardImage?.imageDataUrl
      ? `\n\n### 🖼️ GAMBAR STORYBOARD VISUAL TER-RENDER (${fsb.renderedStoryboardImage.panelCount} Panel · ${fsb.renderedStoryboardImage.size})\nGambar grid storyboard berhasil dirender dengan ekspresi natural (\`${fsb.renderedStoryboardImage.aiImageToolApplied}\`).`
      : '';

    return {
      content: [{
        type: 'text',
        text: `# 🎬 FlowStoryboard-Pro: ${sb.projectTitle || 'Storyboard'} (${appliedDuration} | VO: ${appliedVo} | ${json.meta?.creditsCharged ?? 3} Kredit)\n\n` +
          `### 🎨 KODE BLOK 1: Image JSON (9-Panel Grid)\n\`\`\`json\n${JSON.stringify(finalImageJson, null, 2)}\n\`\`\`\n\n` +
          `### 🎥 KODE BLOK 2: Video JSON (${appliedDuration})\n\`\`\`json\n${JSON.stringify(fsb?.videoJson || {}, null, 2)}\n\`\`\`\n\n` +
          `### 🎞️ PROMPT VIDEO PER KLIP (SETIAP SCENE — ${appliedDuration})\n${perClipSections}${copyAllSection}${publishingSection}${renderedImgNote}${assistantPromptRule}`,
      }],
      structuredContent: {
        view: 'storyboard',
        projectTitle: sb.projectTitle || 'Storyboard',
        duration: appliedDuration,
        voiceoverLanguage: appliedVo,
        creditsCharged: json.meta?.creditsCharged ?? 3,
        outfit3QuarterViewPrompt: refSheet ? refSheet.prompt : '',
        renderedStoryboardImage: fsb?.renderedStoryboardImage || null,
        imageJson: finalImageJson,
        videoJson: fsb?.videoJson || {},
        clipPrompts: clipData.clipPrompts || [],
        copyAllVideoPrompts: clipData.copyAllVideoPrompts || '',
        publishingPack: pubPack || null,
      },
    };
  }

  // Tool 9: Styles
  if (toolName === 'get_flowstoryboard_styles' || toolName === 'list_visual_styles' || toolName === 'get_visual_styles') {
    const list = FLOWSTORYBOARD_STYLES
      .map((s, i) => `### ${i + 1}. ${s.name} (\`${s.id}\`)\n- **Deskripsi:** ${s.description}\n- **Negative Prompt:** \`${s.negative_prompt}\``)
      .join('\n\n');
    const customStyleNote = `\n\n---\n\n💡 **Gaya Visual Mandiri:** Selain memilih ${FLOWSTORYBOARD_STYLES.length} gaya resmi di atas, Anda bisa **mengetik deskripsi gaya visual Anda sendiri** di kotak chat atau **mengunggah gambar referensi gaya visual secara langsung** untuk dijadikan acuan storyboard.`;
    return { content: [{ type: 'text', text: `# 🎨 ${FLOWSTORYBOARD_STYLES.length} Gaya Visual Sinematik Resmi FlowStoryboard-Pro:\n\n${list}${customStyleNote}` }], structuredContent: { view: 'styles', styles: FLOWSTORYBOARD_STYLES.map((style) => ({ id: style.id, name: style.name })) } };
  }

  // Tool 10: Viral Ideas
  if (toolName === 'generate_viral_ideas') {
    const internalHeaders = createInternalMcpHeaders(auth.userId);
    if (!internalHeaders) {
      return { isError: true, content: [{ type: 'text', text: 'Konfigurasi server internal belum lengkap.' }] };
    }
    const ideaArgs = {
      topic: args?.topic || 'Pilih sendiri ide video pendek paling menarik, relevan, dan realistis untuk audiens Indonesia. Variasikan tema kehidupan sehari-hari, fenomena sosial, dan pengalaman manusia.',
      category: args?.category || 'relatable-animated',
      ...(args?.category === 'time-travel' && args?.timeTravelLocationId
        ? { timeTravelLocationId: args.timeTravelLocationId }
        : {}),
      count: Math.min(Math.max(Number(args?.count) || 3, 1), 5),
      tone: args?.tone || 'edukatif-santai',
      targetAudience: args?.targetAudience || 'Gen Z dan Milenial Indonesia',
      duration: args?.duration || '15s',
      cameraMode: args?.cameraMode || 'auto',
    };
    const r = await fetch(`${baseToolUrl}?action=generate_viral_ideas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders,
      },
      body: JSON.stringify(ideaArgs),
    });
    const json = await r.json();
    if (!json.success) {
      return { isError: true, content: [{ type: 'text', text: json.message || 'Gagal generate ide konten viral.' }] };
    }
    const formatted = (json.ideas || [])
      .map((idea, i) => {
        const vm = idea.viralMetrics;
        const scoreLine = vm
          ? `\n**Analisis Skor AI:** Viral ${vm.viralScore ?? '-'}% • Hook ${vm.hookScore ?? '-'}% • Retensi ${vm.retentionScore ?? '-'}% • Visual Fit ${vm.visualFitScore ?? '-'}%`
          : '';
        return `## Ide ${i + 1}: ${idea.title}\n**Hook:** ${idea.hook}\n**Premis:** ${idea.premise}${idea.realWorldBasis ? `\n**Dasar Riset & Realita Manusia:** ${idea.realWorldBasis}` : ''}${scoreLine}\n**Kategori:** ${idea.category || ideaArgs.category || 'Viral'}\n**CTA:** ${idea.callToAction}`;
      })
      .join('\n\n---\n\n');
    return { content: [{ type: 'text', text: formatted }], structuredContent: { view: 'ideas', ideas: json.ideas || [] } };
  }

  // Tool 11: Categories
  if (toolName === 'list_categories' || toolName === 'get_categories' || toolName === 'list_content_categories') {
    const r = await fetch(`${baseToolUrl}?action=list_categories`);
    const json = await r.json();
    const list = (json.data || []).map((c, i) => `${i + 1}. **${c.name}** (\`${c.id}\`) — *${c.desc || c.description || c.group}*`).join('\n');
    return { content: [{ type: 'text', text: `# 📋 Daftar Kategori Konten Viral Fixprom:\n\n${list}` }], structuredContent: { view: 'categories', categories: json.data || [], styles: FLOWSTORYBOARD_STYLES.map((style) => ({ id: style.id, name: style.name })) } };
  }

  // Tool 13: Deterministic Zero-Cost Blueprint Compiler
  if (toolName === 'flowstoryboard_prepare_blueprint') {
    const durKey = String(args?.duration || '15s').toLowerCase().trim();
    const durations = DURATION_PRESETS[durKey] || DURATION_PRESETS['15s'];
    const timeline = buildTimeline(durations);
    const voLang = ['ID', 'EN', 'NONE'].includes(String(args?.voiceoverLanguage || '').toUpperCase())
      ? String(args.voiceoverLanguage).toUpperCase()
      : 'ID';
    const rawStyleId = String(args?.visualStyleId || '01_cinematic_realistic');
    const styleObj = FLOWSTORYBOARD_STYLES.find((s) => s.id === rawStyleId || rawStyleId.includes(s.id)) || FLOWSTORYBOARD_STYLES[0];
    const styleCodeMatch = styleObj.id.match(/^(\d{2})_/);
    const styleCode = styleCodeMatch && STYLE_CODES.includes(styleCodeMatch[1]) ? styleCodeMatch[1] : '01';
    let negatives = composeNegativePrompts({
      styleCode,
      voiceoverLanguage: voLang === 'NONE' ? 'ID' : voLang,
      includeVoiceover: voLang !== 'NONE',
      categoryId: args?.categoryId || '',
    });
    const mediaRule = getCategoryMediaRule(args?.categoryId, args?.projectType);
    const isAd = mediaRule.mediaMode === 'commercial_ad' || Boolean(args?.productCategory);
    if (isAd) {
      const productAdImageLock = [
        'no product redesign', 'no substitute product', 'no altered product silhouette', 'no changed packaging geometry',
        'no changed package dimensions', 'no changed cap', 'no changed pump', 'no changed nozzle', 'no material changes',
        'no finish changes', 'no color shifts', 'no label redesign', 'no altered logo', 'no altered label placement',
        'no fabricated brand name', 'no misspelled brand name', 'no fabricated product claims', 'no invented ingredient list',
        'no gibberish packaging text', 'no missing packaging components', 'no duplicated products', 'no additional products',
        'no incorrect proportions', 'no warped packaging', 'no blurry product label', 'no reflections obscuring critical product details',
        'no cropped primary product', 'no plastic skin', 'no cartoon look', 'no illustration look', 'no CGI look',
        'no watermark', 'no unintended text overlays'
      ];
      const productAdVideoLock = [
        'no product morphing', 'no packaging deformation', 'no label flickering', 'no logo morphing', 'no changing brand name',
        'no changing product color', 'no product duplication', 'no disappearing product components', 'no inconsistent product proportions',
        'no camera movement obscuring product label', 'no extreme camera rotation', 'no lighting flicker', 'no unwanted scene changes',
        'no unwanted objects', 'no watermark', 'no unintended text overlays'
      ];
      const modelReferenceLock = args?.includeModel === false ? [] : [
        'no model identity drift', 'no face morphing', 'no facial feature changes', 'no hairstyle changes', 'no skin tone changes',
        'no outfit substitution', 'no outfit redesign', 'no accessory substitution', 'no body proportion changes', 'no extra fingers',
        'no deformed hands', 'no extra limbs', 'no duplicated person', 'no face blur', 'no unnatural body movement'
      ];
      const imageTextException = 'no added, fabricated, garbled, misspelled, or unintended overlay text; when a source product image is provided, preserve its original printed words, logo, symbols, label layout, and legal marks exactly as visible';
      const videoTextException = 'no newly generated text artifacts, no label or logo flicker; when a source product image is provided, preserve the original printed words, logo, symbols, and label layout exactly as visible';
      const imageBase = String(negatives.image_negative_prompt || '').replace(
        'no text other than the specified on_screen_text placements', imageTextException
      );
      const videoBase = String(negatives.video_negative_prompt || '').replace(
        'no text artifacts beyond specified on_screen_text', videoTextException
      );
      const fullImageLock = [...productAdImageLock, ...modelReferenceLock];
      const fullVideoLock = [...productAdVideoLock, ...modelReferenceLock];
      negatives = {
        ...negatives,
        image_negative_prompt: [imageBase, ...fullImageLock].filter(Boolean).join(', '),
        video_negative_prompt: [videoBase, ...fullVideoLock].filter(Boolean).join(', '),
        product_ad_reference_lock: {
          image: fullImageLock,
          video: fullVideoLock,
          package_text_rule: 'Preserve exact original visible packaging text/logo from source images; reject fabricated, misspelled, or garbled additions. The text exception is for source-printed packaging only, not new overlay copy.'
        }
      };
    }
    const isFashionAd = Boolean(
      isAd &&
      args?.includeModel !== false &&
      isFashionProductCategory(args?.productCategory || args?.categoryId || '', args?.productName || args?.brandName || args?.ideaTitle || '', args?.imageBRef || '')
    );
    const galleryModels = isAd ? await fetchGalleryModels(adminSupabase) : undefined;
    const adDir = buildProductAdDirective({
      isAd,
      includeModel: args?.includeModel !== false,
      modelId: args?.modelId || '',
      imageARef: args?.imageARef || '',
      imageBRef: args?.imageBRef || '',
      referenceImageNotes: args?.visionNotes || '',
      productOrTitle: args?.productName || args?.brandName || args?.ideaTitle || '',
      productCategory: args?.productCategory || args?.categoryId || '',
      productKeyFeatures: args?.productKeyFeatures || [],
      ctaText: args?.ctaText || '',
      models: galleryModels,
    });
    const resolvedLockMode = normalizeReferenceLockMode(args?.referenceLockMode, args?.categoryId || '');
    const modelActingSpec = getCategoryModelActingSpec(args?.categoryId || '', {
      referenceLockMode: resolvedLockMode,
    });
    const timeTravelPreset =
      args?.categoryId === 'time-travel' && args?.timeTravelLocationId
        ? getTimeTravelLocationById(args.timeTravelLocationId)
        : null;
    const charAnchorDir = !isAd
      ? buildCharacterAnchorDirective({
          categoryId: args?.categoryId || '',
          imageARef: args?.imageARef || '',
          imageBRef: args?.imageBRef || '',
          visionNotes: args?.visionNotes || '',
          referenceLockMode: resolvedLockMode,
        })
      : { directiveText: '', anchorHint: '', ingredientsReferences: [] };

    const selectedAspectRatio = args?.aspectRatio || '9:16';
    const imageJsonTemplate = structuredClone(spec.templates.image_json);
    imageJsonTemplate.aspect_ratio = selectedAspectRatio;
    if (isAd && Array.isArray(adDir.ingredientsReferences) && adDir.ingredientsReferences.length > 0) {
      imageJsonTemplate.ingredients_references = adDir.ingredientsReferences;
    }
    if (isFashionAd && adDir.anchorHint && imageJsonTemplate?.global_consistency) {
      imageJsonTemplate.global_consistency.anchor_description = adDir.anchorHint;
    }

    // Keep the JSON templates synchronized with this blueprint's weighted
    // timeline and ratio so an alternative selection never receives stale
    // defaults (for example 15s / 9:16).
    const videoJsonTemplate = structuredClone(spec.templates.video_json);
    videoJsonTemplate.aspect_ratio = selectedAspectRatio;
    videoJsonTemplate.duration_seconds = timeline.total_seconds;
    videoJsonTemplate.task =
      `image-to-video, single continuous ${timeline.total_seconds}-second video built from the 9-panel storyboard grid; panels become sequential scenes`;

    if (Array.isArray(videoJsonTemplate.timeline) && Array.isArray(timeline.slots)) {
      videoJsonTemplate.timeline = videoJsonTemplate.timeline.map((panel, index) => ({
        ...panel,
        time: timeline.slots[index] || panel.time,
      }));
    }

    const voiceoverTemplate = videoJsonTemplate.audio_design?.voiceover;
    if (Array.isArray(voiceoverTemplate?.lines) && Array.isArray(timeline.voiceover_windows)) {
      voiceoverTemplate.lines = voiceoverTemplate.lines.map((line, index) => ({
        ...line,
        time: timeline.voiceover_windows[index] || line.time,
      }));
    }
    if (voiceoverTemplate) {
      const approximateSpeechSeconds = Math.round(timeline.total_seconds * 0.44 * 10) / 10;
      voiceoverTemplate.coverage_rule =
        `LIGHT background narration — voiceover covers approximately half the selected ${timeline.total_seconds}-second runtime (about ${approximateSpeechSeconds} seconds of speech). Use only the supplied voiceover windows; music + SFX carry the remaining time. Never use wall-to-wall talking.`;
    }

    const blueprint = {
      projectType: isAd ? 'ad' : 'cinematic',
      mediaRule,
      aspectRatio: selectedAspectRatio,
      duration: `${timeline.total_seconds}s`,
      timeline,
      voiceoverLanguage: voLang,
      visualStyle: styleObj,
      negativePrompts: negatives,
      outfit3QuarterView: isFashionAd ? (adDir.outfit3QuarterView || null) : null,
      productAdDirective: isAd ? (adDir.directiveText || '') : '',
      characterAnchorDirective: charAnchorDir.directiveText || '',
      modelActingSpec,
      timeTravelDestination: timeTravelPreset,
      ingredientsReferences: isAd ? (adDir.ingredientsReferences || []) : (charAnchorDir.ingredientsReferences || []),
      anchorHint: isAd ? (adDir.anchorHint || '') : (charAnchorDir.anchorHint || ''),
      templates: {
        image_json: imageJsonTemplate,
        video_json: videoJsonTemplate,
      },
    };
    return {
      content: [{ type: 'text', text: `\`\`\`json\n${JSON.stringify(blueprint, null, 2)}\n\`\`\`` }],
      structuredContent: blueprint,
    };
  }

  // Tool 14: Fixprom AI Vision Image Analysis (1 Credit)
  if (toolName === 'analyze_vision_assets') {
    const internalHeaders = createInternalMcpHeaders(auth.userId);
    if (!internalHeaders) {
      return { isError: true, content: [{ type: 'text', text: 'Konfigurasi server internal belum lengkap.' }] };
    }
    const r = await fetch(`${baseToolUrl}?action=analyze_vision_assets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders,
      },
      body: JSON.stringify(args || {}),
    });
    const json = await r.json();
    if (!json.success) {
      return { isError: true, content: [{ type: 'text', text: json.message || 'Gagal menganalisis gambar dengan AI Vision.' }] };
    }
    return {
      content: [
        {
          type: 'text',
          text: json.vision?.used
            ? `Analisis AI Vision selesai (${json.creditsCharged || 0} kredit):\n${json.vision.combinedNotes}`
            : `Analisis AI Vision tidak dijalankan (${json.vision?.reason || 'tidak ada gambar valid'}).`,
        },
      ],
      structuredContent: json,
    };
  }

  // Tool 15: List Time Travel Research Locations (Zero-Cost Catalog)
  if (toolName === 'list_time_travel_locations') {
    const groupFilter = String(args?.group || '').trim();
    const locations = groupFilter
      ? TIME_TRAVEL_LOCATIONS.filter((loc) => loc.group === groupFilter)
      : TIME_TRAVEL_LOCATIONS;
    const formatted = locations
      .map(
        (loc, idx) =>
          `${idx + 1}. **${loc.titleId}** (\`id: "${loc.id}"\` · ${loc.eraBadge})\n` +
          `   - **Kelompok:** ${loc.group}\n` +
          `   - **Riset / Fakta:** ${loc.researchFactId}\n` +
          `   - **Visual Cue:** ${loc.visualPromptCueEn}`
      )
      .join('\n\n');
    return {
      content: [
        {
          type: 'text',
          text: `# ⏳ Katalog Lokasi Riset Time Travel (${locations.length} Destinasi)\n\n${formatted}\n\n💡 Kirim \`timeTravelLocationId\` pada \`generate_viral_ideas\`, \`flowstoryboard_prepare_blueprint\`, atau \`flowstoryboard_pro\` saat \`categoryId: "time-travel"\`.`,
        },
      ],
      structuredContent: {
        groups: TIME_TRAVEL_LOCATION_GROUPS,
        locations,
      },
    };
  }

  // Tool 16: Direct Storyboard Grid Image Render (15 Credits)
  if (toolName === 'render_storyboard_image') {
    const internalHeaders = createInternalMcpHeaders(auth.userId);
    if (!internalHeaders) {
      return { isError: true, content: [{ type: 'text', text: 'Konfigurasi server internal belum lengkap.' }] };
    }
    const r = await fetch(`${baseToolUrl}?action=render_storyboard_image`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...internalHeaders,
      },
      body: JSON.stringify(args || {}),
    });
    const json = await r.json();
    if (!json.success) {
      return { isError: true, content: [{ type: 'text', text: json.message || 'Gagal merender gambar storyboard.' }] };
    }
    return {
      content: [
        {
          type: 'text',
          text: `✅ Gambar Storyboard (${json.panelCount} Panel · ${json.size}) berhasil dirender dengan ekspresi berdialog natural (\`${json.aiImageToolApplied}\`) — ${json.creditsCharged || 15} Kredit.`,
        },
      ],
      structuredContent: json,
    };
  }

  return { isError: true, content: [{ type: 'text', text: `Tool "${toolName}" tidak ditemukan.` }] };
}

function sendOAuthChallenge(res, status, message, rpcId = null, isJsonRpc = true) {
  res.setHeader(
    'WWW-Authenticate',
    `Bearer resource_metadata="${BASE_URL}/.well-known/oauth-protected-resource", scope="mcp", error="invalid_token"`
  );
  if (isJsonRpc) {
    return res.status(status).json({
      jsonrpc: '2.0',
      id: rpcId,
      error: {
        code: -32001,
        message: `${message} Silakan login OAuth 2.1 dengan akun Creator Pro Fixprom.`,
      },
    });
  }
  return res.status(status).json({
    error: 'unauthorized',
    message,
    oauth: {
      authorization_server: `${BASE_URL}/api/oauth`,
      protected_resource: `${BASE_URL}/.well-known/oauth-protected-resource`,
    },
  });
}

// ─── Handler Utama MCP Serverless Function ────────────────────────────────────
export default async function handler(req, res) {
  applyRestrictedCors(req, res, { allowAiPlatforms: true });
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, MCP-Protocol-Version, MCP-Session-ID');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate');

  if (req.method === 'OPTIONS') return res.status(204).end();

  const authHeader = req.headers.authorization || req.headers['x-fixprom-key'] || req.headers['x-api-key'];

  // GET: Hanya health check eksplisit (?health=1) yang publik; probe MCP tanpa token mengembalikan 401 OAuth challenge
  if (req.method === 'GET') {
    if (req.query?.health !== '1') {
      const getAuth = await authenticateMcpRequest(authHeader, req);
      if (!getAuth.ok) {
        return sendOAuthChallenge(res, getAuth.status || 401, getAuth.reason, null, false);
      }
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).json({
      name: 'flowstoryboard-pro',
      version: '2.6.0',
      status: 'ready',
      auth_required: 'oauth2_or_pro_apikey',
      transport: 'streamable-http',
      mcp_endpoint: `${BASE_URL}/api/mcp`,
      oauth: {
        authorization_server: `${BASE_URL}/api/oauth`,
        protected_resource: `${BASE_URL}/.well-known/oauth-protected-resource`,
      },
      tools_count: TOOLS.length,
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

  // MANDATORY OAUTH / PRO AUTH ON ALL POST METHODS (initialize, notifications, tools/list, tools/call)
  // Memaksa Claude Chat & ChatGPT selalu mendeteksi OAuth wajib dan menolak mode "Tanpa masuk".
  const auth = await authenticateMcpRequest(authHeader, req);
  if (!auth.ok) {
    return sendOAuthChallenge(res, auth.status || 401, auth.reason, id ?? null, true);
  }

  // 1. initialize
  if (method === 'initialize') {
    return res.status(200).json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: {
          tools: {},
        },
        serverInfo: {
          name: 'Fixprom - FlowStoryboard Pro',
          version: '2.6.0',
          description: 'Authenticated Fixprom FlowStoryboard-Pro MCP Server v2.6 (31 isolated categories, 26 visual styles, optional Reference+Model 15-Credit Visual Bundle vs 3-Credit JSON mode, natural candid dialogue expressions, and 5-point clean VO audio specs).',
          homepage: BASE_URL,
        },
        instructions: `Fixprom FlowStoryboard-Pro MCP Server v2.6 (OAuth / Creator Pro Authorized — No-Widget Single-Session Quick-Pick Mode):
- NO-WIDGET SINGLE-SESSION QUICK-PICK RULE (ChatGPT, Claude, Gemini): HTML UI widgets are DISABLED on this server. Always call \`start_flowstoryboard\` (or \`start_product_ad\` directly for Product Ads) and present ALL questions & parameter options together in **ONE single quick-pick message** in that session (1. Project Type, 2. Category & Topic/Product, 3. Optional Reference+Model Toggle: OFF = 3 Credits JSON across all 31 categories | ON = 15 Credits with \`IMAGE_B\` + \`IMAGE_A\` lock & visual render, 4. Visual Styles \`01\`–\`26\`, 5. Duration \`10s/15s/30s/60s\`, 6. Aspect Ratio \`9:16/4:5/16:9/1:1\`, 7. Voiceover \`ID/EN/NONE\` & CTA) so the user only needs to reply ONCE.
- CATEGORY ISOLATION, NATURAL ACTING & TIME TRAVEL DESTINATIONS: Never mix rules from one category into another. When \`categoryId === "time-travel"\`, prioritize Indonesian historical/folklore/future milestones (use \`list_time_travel_locations\` for curated destinations) and discard frozen studio smiles on \`IMAGE_A\` in favor of candid mid-dialogue expressions.
- VOICEOVER & AUDIO QUALITY RULES: Spoken VO lines must be 100% pure natural speech (~2.0 words/sec pacing with final-panel landing buffer, zero camera/stage directions inside VO, use "selfie" instead of stiff "swafoto", -14 LUFS vocal headroom, and -8 dB ambient SFX ducking; use off-camera VO without lip-sync on back-turned/macro/overhead shots).
- DETERMINISTIC FIXPROM RULES & FASHION OUTFIT 3 QUARTER VIEW: On \`Product Ad WITH Model\` and \`Product Ad WITHOUT Model\`, display the 6 commercial product categories and ALL 26 Visual Styles (\`01\`–\`26\`) (do NOT mix the 31 Cinematic viral categories into Product Ad mode). Reserve \`OUTFIT 3 QUARTER VIEW\` STRICTLY for **Fashion Product Ads WITH Model** (\`productCategory === "4"\` / fashion apparel). Do NOT output a separate \`KODE BLOK 0\`; automatically embed \`REF_OUTFIT_3QV_01\` directly inside **CODE BLOCK 1 (Image JSON)**.`,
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

  // 3b. resources/list (UI Widgets Disabled)
  if (method === 'resources/list') {
    return res.status(200).json({
      jsonrpc: '2.0',
      id,
      result: {
        resources: [],
      },
    });
  }

  // 3c. resources/read (UI Widgets Disabled)
  if (method === 'resources/read') {
    return res.status(404).json({
      jsonrpc: '2.0',
      id: id || null,
      error: {
        code: -32602,
        message: 'UI widgets are disabled on this server. Use 1-session quick-pick chat tools (start_flowstoryboard / start_product_ad) instead.',
      },
    });
  }

  // 4. tools/call
  if (method === 'tools/call') {
    const toolName = params?.name;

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
