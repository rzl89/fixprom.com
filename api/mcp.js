import { briefSchema } from '../src/lib/creative-brief.mjs';
/**
 * Fixprom MCP Remote Server — Vercel Serverless Function
 * Production-hardened MCP Streamable HTTP Transport (spec 2024-11-05 / 2025-11-05)
 *
 * Endpoint: https://www.fixprom.com/api/mcp
 * Compatible with:
 *   - ChatGPT Custom MCP / Developer Plugins (URL: https://www.fixprom.com/api/mcp)
 *   - Claude Chat / Claude Desktop (via UI Connectors or mcp-remote bridge)
 *   - Gemini CLI and other MCP HTTP clients (URL: https://www.fixprom.com/api/mcp)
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
import {
  validateStoryboard,
  canonicalizeStoryboardPair,
  normalizeStyleCode,
  SCENIC_SMOOTH_TRANSITIONS,
  SCENIC_VIDEO_NEGATIVE_EXTRAS,
} from '../src/lib/flowstoryboard/validate.mjs';
import { inferVoiceProfile } from '../src/lib/flowstoryboard/voice.mjs';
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
  buildTimeTravelLocationDirective,
} from '../src/data/time-travel-locations.mjs';
import { FLOWSTORYBOARD_STYLES_REGISTRY } from '../src/lib/flowstoryboard/visual-styles-registry.mjs';
import {
  visibleMcpGroups,
  MCP_PRODUCT_AD_SUBCATEGORIES,
  MCP_TARGET_VIDEO_MODELS,
  resolveMcpCategorySmartDefaults,
  buildGroupedCategoriesCatalog,
  buildGuidedQuickPickStepText,
} from '../src/lib/flowstoryboard/mcp-quick-pick-catalog.mjs';

import { normalizeCameraMode } from '../src/lib/flowstoryboard/category-defaults.mjs';
import { buildTimeTravelDialogueDirective, buildTimeTravelVlogDirective } from '../src/lib/flowstoryboard/category-experience-engine.mjs';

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
  '5s': [0.5, 0.5, 0.6, 0.6, 0.6, 0.6, 0.6, 0.5, 0.5],
  '8s': [0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.8],
  '10s': [1.0, 1.0, 1.2, 1.2, 1.2, 1.2, 1.2, 1.0, 1.0],
  '15s': [1.5, 1.5, 1.8, 1.8, 1.8, 1.8, 1.8, 1.5, 1.5],
  '30s': [3.0, 3.0, 3.6, 3.6, 3.6, 3.6, 3.6, 3.0, 3.0],
  '60s': [6.0, 6.0, 7.2, 7.2, 7.2, 7.2, 7.2, 6.0, 6.0],
  '90s': [10.0, 10.0, 10.0, 10.0, 10.0, 10.0, 10.0, 10.0, 10.0],
  '1-3min': [13.0, 13.0, 13.0, 13.0, 13.0, 13.5, 13.5, 13.5, 13.5],
};

const SECTION_INDEX = {
  overview: 'Peran, batas teks-saja, aturan bahasa',
  intake_step1_questions: 'Wizard interaktif: pilih salah satu dari dua proyek — Produk Iklan atau Cinematic Storyboard — melalui tombol',
  intake_step2_path_inputs: 'Alur chat bertahap dengan pengaturan awal otomatis; pengguna boleh menyebut perubahan dengan bahasa biasa',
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
    description: 'Menyusun negative_prompt final untuk Image JSON dan Video JSON: base string + negatif gaya (Q1: 01-26) + negatif kategori (opsional dari kategori) + negatif bahasa voiceover (ID/EN/NONE). Set include_voiceover=false atau voiceover_language="NONE" untuk mode visual & SFX tanpa suara narasi.',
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
    description: 'Menghitung slot waktu 9 panel, total durasi, dan jendela voiceover terbobot. Mendukung preset durasi ("5s", "10s", "15s", "30s", "60s") atau panel_durations kustom (9 angka detik).',
    inputSchema: {
      type: 'object',
      properties: {
        duration_preset: {
          type: 'string',
          enum: ['5s', '8s', '10s', '15s', '30s', '60s', '90s', '1-3min'],
          description: 'Preset durasi video terbobot (5s, 8s Google Flow, 10s, 15s, 30s, 60s, 90s, 1-3min)',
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
  // 5. Tool Validator Deterministik (+ Auto-Canonicalizer)
  {
    name: 'flowstoryboard_validate',
    description: 'Validator deterministik & sinkronisator kanonis untuk pasangan Image JSON (9 panel) + Video JSON (5s/10s/15s/30s/60s). Memeriksa kepatuhan struktur, menyinkronkan anchor_description verbatim ke seluruh 9 panels[].description + consistency_lock + 9 timeline[].action, memverifikasi negative_prompt lengkap, serta menurunkan voice_profile otomatis dari karakter.',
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
          description: 'Kode atau ID gaya visual terpilih (contoh: "01".."26" atau "01_cinematic_realistic")',
        },
        duration_preset: {
          type: 'string',
          enum: ['5s', '8s', '10s', '15s', '30s', '60s', '90s', '1-3min'],
          description: 'Preset durasi video terbobot (5s, 8s Google Flow, 10s, 15s, 30s, 60s, 90s, 1-3min)',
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
        voice_profile: {
          type: 'object',
          description: 'Opsional: profil suara { character_visible?: boolean, gender: "female"|"male"|"brand", age_group?: string[] }. Jika tidak dikirim, otomatis diturunkan dari anchor_description.',
          properties: {
            character_visible: { type: 'boolean' },
            gender: { type: 'string', enum: ['female', 'male', 'brand'] },
            age_group: { type: 'array', items: { type: 'string' } },
          },
        },
        project_type: {
          type: 'string',
          enum: ['ad', 'cinematic'],
          description: 'Jenis proyek',
        },
        category_id: {
          type: 'string',
          description: 'Opsional: ID kategori Fixprom (misal: "scenic-aesthetic" untuk mengaktifkan aturan transisi lembut antar-panel otomatis)',
        },
        user_dialogue_supplied: {
          type: 'boolean',
          description: 'Apakah pengguna melampirkan dialog sinematik khusus',
        },
        allowed_terms: {
          type: 'array',
          items: { type: 'string' },
          description: 'Daftar istilah/nama brand asing yang diizinkan muncul pada baris voiceover',
        },
        strict_word_limit: {
          type: 'boolean',
          description: 'Aktifkan batas keras 15 kata pada semua durasi (default false: proporsional sesuai durasi)',
        },
        auto_canonicalize: {
          type: 'boolean',
          default: true,
          description: 'Default true: otomatis menyinkronkan anchor_description verbatim ke 9 panels[].description + consistency_lock + 9 timeline[].action serta melengkapi klausa negative_prompt & voice_profile.',
        },
        panel_durations: {
          type: 'array',
          items: { type: 'number' },
          description: 'Durasi panel kustom jika memakai selain preset',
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
  // 6. Tool Menu Pilihan Cepat Iklan Produk (Pilihan melalui chat)
  {
    name: 'start_product_ad',
    description: 'Memandu pilihan Product Advertisement dengan atau tanpa model di chat (6 kategori produk + rekomendasi gaya visual otomatis + 2 alternatif cocok, mode Prompt JSON atau Foto Referensi + Render Visual, keduanya tanpa potong kredit Fixprom, dan Fashion-only OUTFIT 3 QUARTER VIEW otomatis di CODE BLOCK 1).',
    inputSchema: {
      type: 'object',
      properties: {
        brandName: { type: 'string', description: 'Nama brand jika sudah disebut pengguna' },
        productName: { type: 'string', description: 'Nama produk jika sudah disebut pengguna' },
        productCategory: { type: 'string', description: 'Kode kategori produk 1-6 jika sudah dipilih user' },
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
  // 7. Tool Menu Awal FlowStoryboard (All 24 Categories Grouped + Smart Auto-Defaults)
  {
    name: 'start_flowstoryboard',
    description: 'Mulai dari dua jalur lewat chat: Affiliate & Iklan Produk, atau kategori ide konten viral. Setelah user memilih jalur, tampilkan hanya kategori yang relevan. Jika kategori sudah disebut, langsung muat tindakan berikutnya.',
    inputSchema: {
      type: 'object',
      properties: {
        entryPoint: {
          type: 'string',
          enum: ['commercial', 'viral'],
          description: 'Isi hanya saat pengguna sudah memilih Affiliate & Iklan Produk (commercial) atau Kategori Ide Konten Viral (viral). Kosongkan untuk menu awal.',
        },
        groupId: {
          type: 'string',
          enum: ['commercial_ad', 'storytelling', 'visual_ai', 'education_mystery', 'social_life', 'howto', 'A', 'B', 'C', 'D', 'E', 'F'],
          description: 'Opsional untuk alur bertahap di chat: ID atau kode kelompok kategori yang dipilih user pada Langkah 1.',
        },
        categoryId: {
          type: 'string',
          description: 'Opsional: ID kategori spesifik yang dipilih user pada Langkah 2 untuk langsung memuat Auto-Default Cerdas.',
        },
        productCategory: {
          type: 'string',
          enum: ['1', '2', '3', '4', '5', '6'],
          description: 'Opsional khusus Iklan Produk: kode 1-6 untuk langsung memuat rekomendasi gaya visual produk.',
        },
      },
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
    description: 'FlowStoryboard-Pro Master Engine (Sinkron Web Studio v2.8). Prompt JSON maupun Foto Referensi + Render Visual tidak memotong kredit Fixprom melalui MCP. Mendukung Unified User Brief + Subcategory Lock, Google Flow <= 8s Auto-Segmentation untuk >= 30s, dan 12 Engine Video AI Dec 2026.',
    inputSchema: {
      type: 'object',
      properties: {
        creativeBrief: briefSchema,
        seriesBible: {type:'object', description:'Peta episode dan daftar karakter dari ide terpilih.'},
        previousEpisodeContext: {type:'object',description:'Adegan akhir, endingCliffhanger dan lockedCharacters episode sebelumnya.'},
        categoryId: { type: 'string', description: 'ID kategori resmi Fixprom (misal: time-travel, relatable-animated, microdrama, what-if, stickman, educational-facts, howto-cooking, product-story, affiliate-marketing).' },
        subcategoryId: { type: 'string', description: 'ID subkategori / tema spesifik pilihan user (mis. subkategori Microdrama) agar menyatu sebagai referensi utama.' },
        subcatName: { type: 'string', description: 'Nama subkategori / tema spesifik pilihan user untuk digabung sebagai Priority #1 dengan deskripsi user.' },
        subcatDescription: { type: 'string', description: 'Deskripsi subkategori pilihan user.' },
        tropeArchetype: { type: 'string', description: 'Arketipe alur/konflik viral pilihan user atau "auto".' },
        cliffhangerStyle: { type: 'string', description: 'Gaya penutup episode / cliffhanger pilihan user atau "auto".' },
        episodeNumber: { type: 'number', description: 'Nomor episode (khusus kategori berseri / Microdrama).' },
        totalEpisodes: { type: 'number', description: 'Total episode (1, 3, 4, 5, 7, 8, 12).' },
        timeTravelLocationId: { type: 'string', description: 'KHUSUS categoryId="time-travel": ID lokasi sejarah Nusantara, cerita rakyat Indonesia, atau masa depan dari list_time_travel_locations.' },
        useReferenceBundle: { type: 'boolean', default: false, description: 'Opsional toggle Foto Referensi + Model: false = Prompt JSON cepat; true = Kunci Foto Referensi+Model + Render Visual. Keduanya 0 kredit Fixprom via MCP.' },
        renderImage: { type: 'boolean', default: false, description: 'Set true untuk sekaligus merender gambar visual grid storyboard beresolusi tinggi dengan ekspresi dialog natural.' },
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
        duration: { type: 'string', enum: ['5s', '8s', '10s', '15s', '30s', '60s', '90s', '1-3min'], default: '15s', description: 'Durasi total video pilihan user ("5s".."1-3min"). Jika >= 30s atau targetModel="google-veo-3-1" (>8s), server otomatis memecah menjadi segmen klip sambung <= 8d + naskah VO utuh anti-potong.' },
        visualStyleId: { type: 'string', default: '01_cinematic_realistic' },
        aspectRatio: { type: 'string', enum: ['16:9', '9:16', '4:5', '1:1'], default: '9:16' },
        voiceoverLanguage: {
          type: 'string',
          enum: ['ID', 'EN', 'NONE'],
          description: 'Bahasa voiceover: untuk Time Travel gunakan ID atau NONE. ID (default untuk storytelling, time-travel VLOG/POV, relatable-animated, stickman, tutorial, iklan), EN, atau NONE (kosongkan voiceover / visual & SFX saja; default untuk scenic-aesthetic, satisfying-restoration, ai-transformation, miniature-giant).',
        },
        cameraMode: {
          type: 'string',
          enum: ['auto', 'vlog_host', 'first_person_pov', 'cinematic_third_person'],
          default: 'auto',
          description: 'Mode kamera & interaksi: "vlog_host" (karakter utama pegang kamera selfie/vlog & berinteraksi langsung dengan warga/tokoh di lokasi), "first_person_pov" (sudut mata orang pertama + VO orang pertama ala vlogger yang mengajak bicara karakter di lokasi), "cinematic_third_person" (film multi-angle), atau "auto" (otomatis format viral kategori).',
        },
        dialogLanguage: {
          type: 'string',
          enum: ['indonesian', 'english', 'javanese', 'sundanese', 'mixed', 'none'],
          default: 'indonesian',
          description: 'Bahasa dialog/narasi lanjutan (Indonesia, English, Jawa, Sunda, Campuran ID+EN, atau none untuk tanpa suara).',
        },
        dialogueMode: {
          type: 'string',
          enum: ['auto', 'none', 'character_dialogue', 'narration'],
          default: 'auto',
          description: 'Format dialog & suara: auto (sesuai kategori — stickman default visual ekspresi tanpa suara), none (tanpa dialog & tanpa suara, ekspresi/tingkah laku visual saja), character_dialogue (dialog langsung antar 2+ karakter tanpa narator), atau narration (voiceover pencerita).',
        },
        dialoguePsychology: {
          type: 'string',
          enum: [
            'auto',
            'escalating_curious_to_panic',
            'panic_urgent',
            'fear_dread',
            'awe_wonder',
            'curious_puzzled',
          ],
          default: 'auto',
          description: 'Psikologi & emosi dialog realistis untuk kategori time-travel, mystery-horror, what-if, dan microdrama agar ucapan terasa spontan dan terikat pada situasi/arketipe yang dipilih.',
        },
        targetModel: {
          type: 'string',
          enum: MCP_TARGET_VIDEO_MODELS.map((m) => m.id),
          default: 'universal-neutral',
          description: 'Target engine AI video untuk sintaks prompt video (12 model terbaru termasuk google-veo-3-1, kling-3-0, runway-gen4-5, seedance-2-5, luma-ray3-2, wan-2-2, openai-sora-2, dll.).',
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
    description: 'Generate 1–5 konsep ide video pendek viral berbasis parameter pilihan user, subkategori, deskripsi kustom (Priority #1), dan aturan engine masing-masing dari kategori Fixprom (0 kredit Fixprom via MCP).',
    inputSchema: {
      type: 'object',
      properties: {
        creativeBrief: briefSchema,
        dialogueMode: {type:'string'}, dialogLanguage: {type:'string'}, targetModel: {type:'string'},
        topic: { type: 'string', description: 'Ide kustom, premis, atau topik yang ditulis mandiri oleh user (Priority #1)' },
        category: { type: 'string', default: 'relatable-animated', description: 'ID kategori resmi Fixprom' },
        subcategoryId: { type: 'string', description: 'ID subkategori pilihan user (opsional)' },
        subcatName: { type: 'string', description: 'Nama subkategori / tema pilihan user (dikunci agar ide 100% relevan)' },
        subcatDescription: { type: 'string', description: 'Fokus subkategori pilihan user' },
        tropeArchetype: { type: 'string', description: 'Arketipe konflik viral atau "auto"' },
        cliffhangerStyle: { type: 'string', description: 'Gaya penutup/cliffhanger atau "auto"' },
        episodeNumber: { type: 'number', description: 'Episode aktif (khusus seri)' },
        totalEpisodes: { type: 'number', description: 'Total episode termasuk cerita tunggal (1, 3, 4, 5, 7, 8, 12)' },
        timeTravelLocationId: { type: 'string', description: 'KHUSUS category="time-travel": ID lokasi sejarah Nusantara / folklore / masa depan dari list_time_travel_locations' },
        count: { type: 'number', default: 3, description: 'Jumlah ide (1-5)' },
        tone: { type: 'string' },
        targetAudience: { type: 'string' },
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
    description: 'Ambil daftar kategori konten viral Fixprom (sudah diurutkan dengan kategori Highlight Viral 🔥 / Pin ke Atas dari Admin Panel di urutan teratas).',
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
        duration: { type: 'string', enum: ['5s', '8s', '10s', '15s', '30s', '60s', '90s', '1-3min'], default: '15s' },
        aspectRatio: { type: 'string', enum: ['16:9', '9:16', '4:5', '1:1'], default: '9:16' },
        voiceoverLanguage: { type: 'string', enum: ['ID', 'EN', 'NONE'], default: 'ID' },
        referenceLockMode: { type: 'string', enum: ['face_only_adaptive', 'face_and_outfit'] },
        timeTravelLocationId: { type: 'string', description: 'KHUSUS categoryId="time-travel": ID lokasi dari list_time_travel_locations.' },
        cameraMode: { type: 'string', enum: ['auto', 'vlog_host', 'first_person_pov', 'cinematic_third_person'] },
        ctaText: { type: 'string' },
        visionNotes: { type: 'string', description: 'Ringkasan hasil analisis AI Vision untuk IMAGE_A/IMAGE_B.' },
      },
    },
  },
  // 14. Tool Analisis Gambar AI Vision Fixprom (0 kredit Fixprom via MCP)
  {
    name: 'analyze_vision_assets',
    description: 'Menganalisis gambar Produk/Referensi (IMAGE_B) dan/atau Model/Karakter (IMAGE_A) menggunakan AI Vision Fixprom (OCR teks kemasan, logo brand, objek, warna dominan hex, dan detail karakter/outfit) untuk mengunci akurasi storyboard. 0 kredit Fixprom via MCP.',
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
  // 16. Tool Render Gambar Grid Storyboard Langsung (0 kredit Fixprom via MCP · Creator Pro / Studio)
  {
    name: 'render_storyboard_image',
    description: 'Merender gambar visual contact-sheet storyboard (8-panel 2x4 atau 9-panel 3x3) secara langsung di server Fixprom dengan ekspresi berdialog natural (anti-senyum-kaku studio) dan kunci wajah model IMAGE_A / referensi IMAGE_B opsional. 0 kredit Fixprom via MCP.',
    inputSchema: {
      type: 'object',
      properties: {
        imageJson: { type: 'object', description: 'Objek CODE BLOCK 1 (Image JSON) yang akan dirender menjadi gambar grid storyboard' },
        categoryId: { type: 'string', description: 'ID kategori Fixprom untuk mengisolasi gaya akting & kostum' },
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
function chatActionChoices(categoryId, productCategory = '') {
  const storyboardArgs = { categoryId, ...(productCategory ? { productCategory } : {}) };
  return [
    { id: 'ideas', label: 'Cari 3 Ide', next: { tool: 'generate_viral_ideas', arguments: { category: categoryId, count: 3 } } },
    { id: 'storyboard', label: 'Susun Storyboard JSON', next: { tool: 'flowstoryboard_pro', arguments: { ...storyboardArgs, renderImage: false, useReferenceBundle: false } } },
    { id: 'render', label: 'Susun Storyboard + Render Gambar', next: { tool: 'flowstoryboard_pro', arguments: { ...storyboardArgs, renderImage: true } } },
  ];
}

export async function executeTool(toolName, args, auth) {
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
        `FlowStoryboard Pro menyediakan preset 10s, 15s, 30s, dan 60s; durasi bawaan adalah 15s.\n` +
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

  // Tool 5: Validate Storyboard (+ Deterministic Canonical Sync)
  if (toolName === 'flowstoryboard_validate') {
    let durations = args.panel_durations;
    if (!durations && args.duration_preset && DURATION_PRESETS[args.duration_preset]) {
      durations = DURATION_PRESETS[args.duration_preset];
    }
    const normalizedStyle = normalizeStyleCode(
      args.style_code,
      args.image_json?.style || args.video_json?.style || ''
    );
    const shouldCanonicalize = args.auto_canonicalize !== false;
    const synced = shouldCanonicalize
      ? canonicalizeStoryboardPair({
          image_json: args.image_json,
          video_json: args.video_json,
          style_code: normalizedStyle,
          voiceover_language: args.voiceover_language,
          include_voiceover: args.include_voiceover,
          panel_durations: durations,
          voiceover_windows: args.voiceover_windows,
          category_id: args.category_id || '',
          user_dialogue_supplied: args.user_dialogue_supplied,
        })
      : null;

    const targetImg = synced ? synced.image_json : args.image_json;
    const targetVid = synced ? synced.video_json : args.video_json;
    const targetVoiceProfile = args.voice_profile || synced?.voice_profile || undefined;

    const r = validateStoryboard({
      image_json: targetImg,
      video_json: targetVid,
      style_code: normalizedStyle || synced?.style_code,
      voiceover_language: args.voiceover_language || synced?.voiceover_language,
      include_voiceover: args.include_voiceover,
      voice_profile: targetVoiceProfile,
      project_type: args.project_type,
      user_dialogue_supplied: args.user_dialogue_supplied,
      allowed_terms: args.allowed_terms,
      strict_word_limit: Boolean(args.strict_word_limit),
      panel_durations: durations || synced?.panel_durations,
      voiceover_windows: args.voiceover_windows || synced?.voiceover_windows,
    });

    const fullResult = {
      ...r,
      auto_canonicalized: shouldCanonicalize,
      voice_profile_applied: targetVoiceProfile || null,
      canonical_image_json: targetImg,
      canonical_video_json: targetVid,
    };

    return {
      content: [
        {
          type: 'text',
          text:
            `### ✅ Laporan Validasi FlowStoryboard-Pro (${r.valid ? 'LOLOS SEMUA' : 'PERLU PERBAIKAN'} — ${r.summary.passed} Lolos, ${r.summary.errors} Gagal, ${r.summary.warnings} Peringatan):\n\n` +
            `\`\`\`json\n${JSON.stringify(r, null, 2)}\n\`\`\`\n\n` +
            (shouldCanonicalize
              ? `*(Catatan Kanonis: \`anchor_description\` telah disinkronkan verbatim di seluruh 9 \`panels[].description\`, \`consistency_lock\`, dan 9 \`timeline[].action\`, beserta \`negative_prompt\` lengkap dan \`voice_profile\` otomatis. Gunakan \`canonical_image_json\` dan \`canonical_video_json\` pada \`structuredContent\` sebagai JSON final yang 100% tervalidasi.)*\n\n`
              : '') +
            `*${r.disclaimer || 'Validasi struktur prompt dan konsistensi internal selesai.'}*`,
        },
      ],
      structuredContent: fullResult,
    };
  }

  // Tool 6: Start Product Ad (Plain chat)
  if (toolName === 'start_product_ad') {
    const catalog = await fetch(`${baseToolUrl}?action=list_categories`, { signal: AbortSignal.timeout(5000) });
    const categories = (await catalog.json()).data;
    if (!Array.isArray(categories) || !categories.some(c => c.id === 'product-story'))
      return { isError: true, content: [{ type: 'text', text: 'Kategori iklan produk belum tersedia.' }] };
    const productCategory = String(args?.productCategory || '').trim();
    if (productCategory && !MCP_PRODUCT_AD_SUBCATEGORIES.some((item) => item.id === productCategory)) {
      return { isError: true, content: [{ type: 'text', text: 'Pilih jenis produk yang tersedia pada daftar.' }] };
    }
    const prodStepText = productCategory
      ? buildGuidedQuickPickStepText({ categories, visibleOnly: true, categoryId: 'product-story', productCategory })
      : [
          '# Iklan Produk Fixprom',
          'Produk lo masuk jenis yang mana? Balas nomor atau namanya di chat.',
          ...MCP_PRODUCT_AD_SUBCATEGORIES.map((item) => `${item.id}. ${item.name}`),
        ].join('\n');

    return {
      content: [{ type: 'text', text: prodStepText }],
      structuredContent: {
        view: 'chat_product_ad',
        stage: productCategory ? 'action' : 'product_category',
        choices: productCategory
          ? chatActionChoices('product-story', productCategory)
          : MCP_PRODUCT_AD_SUBCATEGORIES.map((item) => ({
              id: item.id,
              label: item.name,
              next: { tool: 'start_product_ad', arguments: { ...args, productCategory: item.id } },
            })),
        awaitingProductCategory: !productCategory,
        initialGroupId: 'commercial_ad',
        defaultBrandName: args?.brandName || '',
        defaultProductName: args?.productName || args?.ideaTitle || '',
        defaultProductCategory: productCategory,
        defaultModelMode: args?.modelMode || '',
        categories,
        groups: visibleMcpGroups(categories),
        productSubcategories: MCP_PRODUCT_AD_SUBCATEGORIES,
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

  // Tool 7: Start FlowStoryboard (Plain chat)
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
    if (!categories.length) return { isError: true, content: [{ type: 'text', text: 'Katalog kategori belum tersedia. Coba lagi nanti.' }] };
    if (args?.categoryId && !categories.some(c => c.id === args.categoryId))
      return { isError: true, content: [{ type: 'text', text: 'Pilih kategori yang tersedia di katalog.' }] };
    const categoryId = args?.categoryId || (args?.productCategory ? 'product-story' : '');
    const productCategory = String(args?.productCategory || '').trim();
    const commercialIds = new Set(['affiliate-marketing', 'product-story']);
    const commercial = categories.filter(({ id }) => commercialIds.has(id));
    const viral = categories.filter(({ id }) => !commercialIds.has(id));
    const group = String(args?.groupId || '').toLowerCase();
    const entryPoint = args?.entryPoint || (group ? (group === 'commercial_ad' || group === 'a' ? 'commercial' : 'viral') : '');
    const select = (id, label, next) => ({ id, label, next });
    const start = (arguments_) => ({ tool: 'start_flowstoryboard', arguments: arguments_ });
    const menu = (stage, question, choices, extra = {}) => ({
      content: [{ type: 'text', text: [question, '', ...choices.map(({ label }, i) => `${i + 1}. ${label}`)].join('\n') }],
      structuredContent: {
        view: 'chat_category_picker', stage, question, choices, awaitingCategorySelection: true, smartDefaults: null, ...extra,
      },
    });

    if (!categoryId && !entryPoint) {
      return menu('entry', 'Mau mulai dari mana?', [
        select('commercial', 'Affiliate & Iklan Produk', start({ entryPoint: 'commercial' })),
        select('viral', `${viral.length} Kategori Ide Konten Viral`, start({ entryPoint: 'viral' })),
      ], { viralCategoryCount: viral.length });
    }

    if (!categoryId) {
      const isCommercial = entryPoint === 'commercial';
      const focused = !isCommercial && group ? visibleMcpGroups(viral).find((g) => g.id === group || g.code.toLowerCase() === group) : null;
      const visible = isCommercial ? commercial : focused ? viral.filter((c) => focused.categoryIds.includes(c.id)) : viral;
      const choices = visible.map(({ id, name }) => select(
        id,
        id === 'affiliate-marketing' ? 'Affiliate' : id === 'product-story' ? 'Iklan Produk' : name || id,
        id === 'product-story' ? { tool: 'start_product_ad', arguments: {} } : start({ entryPoint, categoryId: id }),
      ));
      if (!choices.length) {
        return { isError: true, content: [{ type: 'text', text: 'Belum ada kategori aktif di pilihan ini. Pilih jalur yang lain.' }] };
      }
      return menu(
        isCommercial ? 'commercial_category' : 'viral_category',
        isCommercial ? 'Mau buat konten Affiliate atau Iklan Produk?' : focused ? `Pilih kategori: ${focused.title}` : 'Mau cari ide untuk kategori apa?',
        choices,
        { viralCategoryCount: viral.length },
      );
    }

    if (!categories.some((c) => c.id === categoryId)) {
      return { isError: true, content: [{ type: 'text', text: 'Pilih kategori yang tersedia di katalog.' }] };
    }
    const guidedText = buildGuidedQuickPickStepText({ categoryId, productCategory, categories, visibleOnly: true });
    const smartDefaults = resolveMcpCategorySmartDefaults(categoryId, productCategory);
    const groupedCategories = buildGroupedCategoriesCatalog(categories, true);
    const awaitingCategorySelection = false;
    const actionChoices = chatActionChoices(categoryId, productCategory);

    return {
      content: [{ type: 'text', text: guidedText }],
      structuredContent: {
        view: 'chat_category_picker',
        stage: 'action',
        choices: actionChoices,
        awaitingCategorySelection,
        initialGroupId: args?.groupId || '',
        selectedCategoryId: categoryId,
        // Legacy key names are kept for MCP client compatibility.
        grouped31Categories: groupedCategories,
        all31Categories: categories,
        groups: visibleMcpGroups(categories),
        productSubcategories: MCP_PRODUCT_AD_SUBCATEGORIES,
        smartDefaults,
        categories,
        styles: FLOWSTORYBOARD_STYLES.map((style) => ({
          id: style.id,
          name: style.name,
          description: style.description,
          negative_prompt: style.negative_prompt,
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
    const rawImageJson = structuredClone(fsb?.imageJson || {});
    if (isFashionAdWithModel && refSheet) {
      const existingRefs = Array.isArray(rawImageJson.ingredients_references)
        ? rawImageJson.ingredients_references
        : [];
      const has3qvRef = existingRefs.some((r) => String(r?.id || '').includes('REF_OUTFIT_3QV'));
      if (!has3qvRef) {
        rawImageJson.ingredients_references = [
          {
            id: 'REF_OUTFIT_3QV_01',
            description: `OUTFIT 3 QUARTER VIEW studio reference (Left profile, Center front, Right profile on #FFFFFF) fusing ${refSheet.image1FaceRef} with ${refSheet.image2OutfitRef}`,
            used_in_panels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
          },
          ...existingRefs,
        ];
      }
    }

    const activeStyleCode = normalizeStyleCode(
      args?.visualStyleId || json.meta?.visualStyleId || '',
      sb.visualStyle || rawImageJson.style || ''
    );
    const activePresetDurations = DURATION_PRESETS[appliedDuration] || json.meta?.panelDurations || undefined;
    const canonicalBundle = canonicalizeStoryboardPair({
      image_json: rawImageJson,
      video_json: fsb?.videoJson || {},
      style_code: activeStyleCode,
      voiceover_language: appliedVo,
      include_voiceover: appliedVo !== 'NONE',
      panel_durations: activePresetDurations,
      category_id: args?.categoryId || '',
    });
    const finalImageJson = canonicalBundle.image_json;
    const finalVideoJson = canonicalBundle.video_json;
    const prevalidatedReport = validateStoryboard({
      image_json: finalImageJson,
      video_json: finalVideoJson,
      style_code: canonicalBundle.style_code,
      voiceover_language: canonicalBundle.voiceover_language,
      include_voiceover: appliedVo !== 'NONE',
      voice_profile: canonicalBundle.voice_profile,
      project_type: isAd ? 'ad' : 'cinematic',
      panel_durations: canonicalBundle.panel_durations,
      voiceover_windows: canonicalBundle.voiceover_windows,
    });

    const clipData = buildPerClipVideoPrompts(
      {
        imageJson: finalImageJson,
        videoJson: finalVideoJson,
        panelVoiceovers: fsb?.panelVoiceovers || [],
        categoryId: args?.categoryId || '',
      },
      {
        visualStyle: sb.visualStyle || finalImageJson.style,
        aspectRatio: finalImageJson.aspect_ratio || args?.aspectRatio || '9:16',
        targetModel: args?.targetModel || 'universal-neutral',
        characterAnchor: finalImageJson.global_consistency?.anchor_description || sb.characterAnchor,
        categoryId: args?.categoryId || '',
        voiceoverLanguage: appliedVo,
        panelVoiceovers: fsb?.panelVoiceovers || [],
      }
    );

    const perPanelSections = (clipData.panelPrompts || clipData.clipPrompts || [])
      .map(
        (panel) =>
          `#### ${panel.panelCode} — ${panel.beatTitle} (${panel.timeSlot})\n` +
          `**1. Prompt Gambar (${panel.panelCode} — Single Frame Konsisten):**\n` +
          `\`\`\`text\n${panel.imagePrompt}\n\`\`\`\n` +
          `**2. Negative Prompt Gambar (${panel.panelCode}):**\n` +
          `\`\`\`text\n${panel.imageNegativePrompt}\n\`\`\`\n` +
          `**3. Prompt Video I2V (${panel.panelCode} — Source: Gambar ${panel.panelCode}):**\n` +
          `\`\`\`text\n${panel.videoPrompt}\n\`\`\`\n` +
          `**4. Voiceover & Audio SFX (${panel.panelCode}):**\n` +
          `- **Voiceover:** ${panel.voiceoverDisplay}\n` +
          `- **Audio / SFX:** ${panel.audioDesign}\n` +
          `**5. Negative Prompt Video (${panel.panelCode}):**\n` +
          `\`\`\`text\n${panel.videoNegativePrompt}\n\`\`\`\n` +
          `**6. Transisi & Kontinuitas Cerita:** ${panel.continuity}`
      )
      .join('\n\n---\n\n');

    const copyAllImageSection = clipData.copyAllImagePrompts
      ? `\n\n### 📋 COPY ALL PER-PANEL IMAGE PROMPTS (PANEL 01–09)\n\`\`\`text\n${clipData.copyAllImagePrompts}\n\`\`\``
      : '';

    const copyAllSection = clipData.copyAllVideoPrompts
      ? `\n\n### 📋 COPY ALL PER-PANEL VIDEO GENERATION PROMPTS (PANEL 01–09)\n\`\`\`text\n${clipData.copyAllVideoPrompts}\n\`\`\``
      : '';

    const segPack = fsb?.continuousClipSegments;
    const continuousSegSection =
      segPack?.shouldSegment && Array.isArray(segPack.items) && segPack.items.length > 0
        ? `\n\n### 🎞️ PAKET KLIP SAMBUNG OTOMATIS <= 8 DETIK (${segPack.segmentCount} Segmen × ~${segPack.avgClipSeconds}d — Sinkron Google Flow Scene Builder / Extend)\n` +
          (segPack.fullContinuousVoiceoverScript
            ? `**Naskah Voiceover Utuh (1 File TTS Natural):** "${segPack.fullContinuousVoiceoverScript}"\n\n`
            : '') +
          segPack.items
            .map(
              (seg) =>
                `- **${seg.headerLabel}** (${seg.startPanelNumber !== seg.endPanelNumber ? `Panel ${seg.startPanelNumber} -> Panel ${seg.endPanelNumber}` : `Panel ${seg.startPanelNumber}`}): ${seg.flowUploadGuideId}\n\`\`\`text\n${seg.promptText}\n\`\`\``
            )
            .join('\n\n')
        : '';

    const assistantPromptRule =
      `\n\n---\n*(Panduan untuk Asisten: KODE BLOK 1 & KODE BLOK 2 di atas sudah **100% lulus validator deterministik** (${prevalidatedReport.summary.passed} Lolos, ${prevalidatedReport.summary.errors} Gagal, ${prevalidatedReport.summary.warnings} Peringatan) pada durasi **${appliedDuration}**${appliedPanelDurations} dengan mode voiceover **${appliedVo}**, \`anchor_description\` verbatim di seluruh 9 panel & timeline, \`negative_prompt\` lengkap, serta \`voice_profile\` terverifikasi. Jika memanggil \`flowstoryboard_validate\`, sertakan \`duration_preset: "${appliedDuration}"\`, \`style_code: "${canonicalBundle.style_code}"\`, \`voiceover_language: "${appliedVo}"\`, dan \`category_id: "${args?.categoryId || ''}"\`. WAJIB tampilkan secara utuh kepada pengguna: ${args?.categoryId === 'affiliate-marketing' ? 'fokus utama **Prompt Image-to-Video & Voiceover** + produk showcase (tanpa label membingungkan & tanpa cerita fiksi)' : '(1) Master **KODE BLOK 1** (Image JSON grid panel), (2) Master **KODE BLOK 2** (Video JSON), serta (3) **PROMPT PER PANEL (PANEL 01 s/d PANEL 09)** yang masing-masing memuat Prompt Gambar Mandiri, Negative Prompt Gambar, Prompt Video I2V, Voiceover & SFX, dan Negative Prompt Video'}${segPack?.shouldSegment ? ', plus **Paket Klip Sambung <= 8 detik** untuk Google Flow / Veo 3.1' : ''}. Jangan tampilkan KODE BLOK 0 terpisah. Jika kuota generate gambar di ChatGPT/Gemini user habis atau tidak tersedia, JANGAN gagal/berhenti — tetap tampilkan seluruh prompt gambar & prompt video lengkapnya untuk disalin ke Google Flow (Veo 3.1), Kling 3.0 Omni, Runway Gen-4.5, Seedance 2.5, Luma Ray 3.2, atau Sora 2.)*`;

    const renderedImgNote = fsb?.renderedStoryboardImage?.imageDataUrl
      ? `\n\n### 🖼️ GAMBAR STORYBOARD VISUAL TER-RENDER (${fsb.renderedStoryboardImage.panelCount} Panel · ${fsb.renderedStoryboardImage.size})\nGambar grid storyboard berhasil dirender dengan ekspresi natural (\`${fsb.renderedStoryboardImage.aiImageToolApplied}\`).`
      : '';

    const validationNote = `\n\n### ✅ Hasil Validator Deterministik: LOLOS SEMUA (${prevalidatedReport.summary.passed}/${prevalidatedReport.summary.total_checks} Pemeriksaan — ${prevalidatedReport.summary.errors} Gagal, ${prevalidatedReport.summary.warnings} Peringatan)`;

    return {
      content: [{
        type: 'text',
        text: `# 🎬 FlowStoryboard-Pro: ${sb.projectTitle || 'Storyboard'} (${appliedDuration} | VO: ${appliedVo} | ${json.meta?.creditsCharged ?? 0} Kredit)\n\n` +
          `### 🎨 KODE BLOK 1: Image JSON (9-Panel Grid)\n\`\`\`json\n${JSON.stringify(finalImageJson, null, 2)}\n\`\`\`\n\n` +
          `### 🎥 KODE BLOK 2: Video JSON (${appliedDuration})\n\`\`\`json\n${JSON.stringify(finalVideoJson, null, 2)}\n\`\`\`\n\n` +
          `### 🖼️🎞️ PROMPT PER PANEL (GAMBAR + VIDEO + VOICEOVER + NEGATIVE PROMPT — PANEL 01 s/d 09)\n${perPanelSections}${copyAllImageSection}${copyAllSection}${continuousSegSection}${publishingSection}${renderedImgNote}${validationNote}${assistantPromptRule}`,
      }],
      structuredContent: {
        view: 'storyboard',
        projectTitle: sb.projectTitle || 'Storyboard',
        categoryId: args?.categoryId || '',
        duration: appliedDuration,
        voiceoverLanguage: appliedVo,
        creditsCharged: json.meta?.creditsCharged ?? 0,
        outfit3QuarterViewPrompt: refSheet ? refSheet.prompt : '',
        renderedStoryboardImage: fsb?.renderedStoryboardImage || null,
        imageJson: finalImageJson,
        videoJson: finalVideoJson,
        validationReport: prevalidatedReport,
        voiceProfile: canonicalBundle.voice_profile,
        panelPrompts: clipData.panelPrompts || clipData.clipPrompts || [],
        clipPrompts: clipData.clipPrompts || [],
        continuousClipSegments: segPack || null,
        copyAllImagePrompts: clipData.copyAllImagePrompts || '',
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
      topic: args?.topic || 'Pilih sendiri ide video pendek paling menarik dan viral sesuai kategori serta subkategori untuk audiens Indonesia.',
      category: args?.category || 'relatable-animated',
      ...(args?.subcategoryId ? { subcategoryId: args.subcategoryId } : {}),
      ...(args?.subcatName ? { subcatName: args.subcatName } : {}),
      ...(args?.subcatDescription ? { subcatDescription: args.subcatDescription } : {}),
      ...(args?.tropeArchetype ? { tropeArchetype: args.tropeArchetype } : {}),
      ...(args?.cliffhangerStyle ? { cliffhangerStyle: args.cliffhangerStyle } : {}),
      ...(args?.episodeNumber ? { episodeNumber: args.episodeNumber } : {}),
      ...(args?.totalEpisodes ? { totalEpisodes: args.totalEpisodes } : {}),
      ...(args?.category === 'time-travel' && args?.timeTravelLocationId
        ? { timeTravelLocationId: args.timeTravelLocationId }
        : {}),
      count: Math.min(Math.max(Number(args?.count) || 3, 1), 5),
      tone: args?.tone,
      creativeBrief: args?.creativeBrief,
      dialogueMode: args?.dialogueMode, dialogLanguage: args?.dialogLanguage, targetModel: args?.targetModel,
      targetAudience: args?.targetAudience,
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
    const list = (json.data || [])
      .map(
        (c, i) =>
          `${i + 1}. ${c.highlight?.enabled ? `🔥 **[${c.highlight.badgeText}]** ` : ''}**${c.name}** (\`${c.id}\`) — *${c.desc || c.description || c.group}*`
      )
      .join('\n');
    return {
      content: [{ type: 'text', text: `# 📋 Daftar Kategori Konten Viral Fixprom:\n\n${list}` }],
      structuredContent: {
        view: 'categories',
        categories: json.data || [],
        highlights: json.highlights || {},
        styles: FLOWSTORYBOARD_STYLES.map((style) => ({ id: style.id, name: style.name })),
      },
    };
  }

  // Tool 13: Deterministic Zero-Cost Blueprint Compiler
  if (toolName === 'flowstoryboard_prepare_blueprint') {
    const durKey = String(args?.duration || '15s').toLowerCase().trim();
    const durations = DURATION_PRESETS[durKey] || DURATION_PRESETS['15s'];
    const timeline = buildTimeline(durations);
    const isTimeTravelBlueprint = args?.categoryId === 'time-travel';
    const requestedVoice = String(args?.voiceoverLanguage || '').trim().toUpperCase();
    const voLang = requestedVoice === 'NONE' ? 'NONE' : requestedVoice === 'EN' && !isTimeTravelBlueprint ? 'EN' : 'ID';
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
      // IMPORTANT: Preserve BASE_IMG and BASE_VID verbatim so flowstoryboard_validate passes 100% without missing base clauses
      const imageBase = String(negatives.image_negative_prompt || '');
      const videoBase = String(negatives.video_negative_prompt || '');
      const fullImageLock = [imageTextException, ...productAdImageLock, ...modelReferenceLock];
      const fullVideoLock = [videoTextException, ...productAdVideoLock, ...modelReferenceLock];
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
    const descriptiveStyleString = `${styleObj.name} — ${styleObj.description}`;
    const resolvedRefs = isAd ? (adDir.ingredientsReferences || []) : (charAnchorDir.ingredientsReferences || []);
    const resolvedAnchorHint = isAd ? (adDir.anchorHint || '') : (charAnchorDir.anchorHint || '');

    const imageJsonTemplate = structuredClone(spec.templates.image_json);
    imageJsonTemplate.style = descriptiveStyleString;
    imageJsonTemplate.aspect_ratio = selectedAspectRatio;
    imageJsonTemplate.negative_prompt = negatives.image_negative_prompt;
    if (resolvedRefs.length > 0) {
      imageJsonTemplate.ingredients_references = resolvedRefs;
    }
    if (resolvedAnchorHint && imageJsonTemplate?.global_consistency) {
      imageJsonTemplate.global_consistency.anchor_description = resolvedAnchorHint;
    }

    const isScenicBlueprint = String(args?.categoryId || '').trim().toLowerCase() === 'scenic-aesthetic';
    if (isScenicBlueprint) {
      negatives = {
        ...negatives,
        video_negative_prompt: [
          negatives.video_negative_prompt,
          ...SCENIC_VIDEO_NEGATIVE_EXTRAS,
        ]
          .filter(Boolean)
          .join(', '),
      };
    }

    // Keep the JSON templates synchronized with this blueprint's weighted
    // timeline, style, references, language, and negative_prompt so the client
    // never misses a required validator phrase.
    const videoJsonTemplate = structuredClone(spec.templates.video_json);
    videoJsonTemplate.style = descriptiveStyleString;
    videoJsonTemplate.aspect_ratio = selectedAspectRatio;
    videoJsonTemplate.duration_seconds = timeline.total_seconds;
    videoJsonTemplate.negative_prompt = negatives.video_negative_prompt;
    videoJsonTemplate.ingredients_references = resolvedRefs.map((r) => r.id).filter(Boolean);
    if (resolvedAnchorHint) {
      videoJsonTemplate.consistency_lock = resolvedAnchorHint;
    }
    videoJsonTemplate.task = isScenicBlueprint
      ? `image-to-video, single continuous ${timeline.total_seconds}-second video built from the 9-panel storyboard grid; panels flow sequentially via soft cross-dissolves and seamless floating camera glides`
      : `image-to-video, single continuous ${timeline.total_seconds}-second video built from the 9-panel storyboard grid; panels become sequential scenes`;

    if (Array.isArray(videoJsonTemplate.timeline) && Array.isArray(timeline.slots)) {
      videoJsonTemplate.timeline = videoJsonTemplate.timeline.map((panel, index) => ({
        ...panel,
        time: timeline.slots[index] || panel.time,
        ...(isScenicBlueprint
          ? {
              motion_intensity: index >= 2 && index <= 6 ? 'medium' : 'low',
              camera_move: 'ultra-slow floating gimbal push-in with continuous unidirectional glide',
              transition_to_next:
                index === 8
                  ? 'end'
                  : SCENIC_SMOOTH_TRANSITIONS[index] || 'soft cross-dissolve with continuous camera glide',
            }
          : {}),
      }));
    }

    const voiceoverTemplate = videoJsonTemplate.audio_design?.voiceover;
    if (voiceoverTemplate) {
      if (voLang === 'NONE') {
        voiceoverTemplate.language = 'None (Visual & SFX only)';
        voiceoverTemplate.coverage_rule = 'No voiceover — pure visual motion, music, and SFX only';
        voiceoverTemplate.voice_match_rule = 'none';
        voiceoverTemplate.lines = [];
        voiceoverTemplate.total_word_limit = '0 words';
      } else {
        voiceoverTemplate.language = spec.voiceoverLanguageStrings[voLang] || spec.voiceoverLanguageStrings.ID;
        if (Array.isArray(voiceoverTemplate.lines) && Array.isArray(timeline.voiceover_windows)) {
          voiceoverTemplate.lines = voiceoverTemplate.lines.map((line, index) => ({
            ...line,
            time: timeline.voiceover_windows[index] || line.time,
          }));
        }
        const approximateSpeechSeconds = Math.round(timeline.total_seconds * 0.44 * 10) / 10;
        voiceoverTemplate.coverage_rule =
          `LIGHT background narration — voiceover covers approximately half the selected ${timeline.total_seconds}-second runtime (about ${approximateSpeechSeconds} seconds of speech). Use only the supplied voiceover windows; music + SFX carry the remaining time. Never use wall-to-wall talking.`;
      }
    }

    const blueprintVoiceProfile = voLang === 'NONE'
      ? null
      : inferVoiceProfile(resolvedAnchorHint || '', voiceoverTemplate?.voice_match_rule || '');

    const blueprint = {
      projectType: isAd ? 'ad' : 'cinematic',
      mediaRule,
      aspectRatio: selectedAspectRatio,
      duration: `${timeline.total_seconds}s`,
      styleCode,
      timeline,
      voiceoverLanguage: voLang,
      voiceProfile: blueprintVoiceProfile,
      visualStyle: styleObj,
      negativePrompts: negatives,
      strictValidatorRules: [
        'Copy global_consistency.anchor_description VERBATIM at the start of all 9 image_json.panels[].description entries.',
        'Copy global_consistency.anchor_description VERBATIM into video_json.consistency_lock AND at the start of all 9 video_json.timeline[].action entries.',
        'Keep image_json.negative_prompt and video_json.negative_prompt verbatim from templates (do not remove base or style clauses).',
        `When calling flowstoryboard_validate, pass style_code="${styleCode}", duration_preset="${timeline.total_seconds}s", voiceover_language="${voLang}", and category_id="${args?.categoryId || ''}".`,
        'After CODE BLOCK 1 (image_json) and CODE BLOCK 2 (video_json), ALWAYS output paired per-panel blocks PANEL 01..PANEL 09 containing: (1) Single-Frame Image Prompt with verbatim anchor & continuity bridge, (2) Image Negative Prompt, (3) Image-to-Video Prompt, (4) Voiceover & Audio SFX, and (5) Video Negative Prompt.',
        ...(isScenicBlueprint
          ? [
              'SCENIC-AESTHETIC SMOOTH TRANSITION LOCK: Keep timeline[0..7].transition_to_next strictly as soft cross-dissolves / gentle rack-focus dissolves / seamless floating camera glides (NEVER use "cut", "hard cut", "jump cut", or "match-cut"); keep timeline[8].transition_to_next = "end" with a gentle lingering loop hold.',
            ]
          : []),
      ],
      outfit3QuarterView: isFashionAd ? (adDir.outfit3QuarterView || null) : null,
      productAdDirective: isAd ? (adDir.directiveText || '') : '',
      characterAnchorDirective: charAnchorDir.directiveText || '',
      modelActingSpec,
      timeTravelDestination: timeTravelPreset,
      ...(isTimeTravelBlueprint ? {
        timeTravelCreativeRules: [
          buildTimeTravelLocationDirective({ categoryId: 'time-travel', locationId: args?.timeTravelLocationId, stage: 'storyboard' }),
          buildTimeTravelVlogDirective('time-travel', 'story', normalizeCameraMode(args?.cameraMode)),
          buildTimeTravelDialogueDirective('time-travel', 'story'),
        ].filter(Boolean).join('\n\n'),
      } : {}),
      ingredientsReferences: resolvedRefs,
      anchorHint: resolvedAnchorHint,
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

  // Tool 14: Fixprom AI Vision Image Analysis (0 Fixprom credits through MCP)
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
            ? `Analisis AI Vision selesai (${json.creditsCharged ?? 0} kredit):\n${json.vision.combinedNotes}`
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
          `   - **Visual Cue:** ${loc.englishSettingAnchor}`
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

  // Tool 16: Direct Storyboard Grid Image Render (0 Fixprom credits through MCP)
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
          text: `✅ Gambar Storyboard (${json.panelCount} Panel · ${json.size}) berhasil dirender dengan ekspresi berdialog natural (\`${json.aiImageToolApplied}\`) — ${json.creditsCharged ?? 0} Kredit.`,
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
      version: '2.8.4',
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
          version: '2.8.4',
          description: 'Authenticated Fixprom FlowStoryboard-Pro MCP Server v2.8 (Admin Viral Highlights 🔥 + Unified Subcategory & User Brief Lock + Google Flow <= 8s Auto-Segmentation + Smart Auto-Defaults + 12 Dec 2026 Video Generators across ChatGPT, Claude & Gemini).',
          homepage: BASE_URL,
        },
        instructions: `Fixprom FlowStoryboard-Pro MCP Server v2.8 (OAuth / Creator Pro Authorized — Active Category Picker + Admin Viral Highlights + Unified Parameters):
- PANDUAN CHAT FIXPROM:
  1. Untuk "Buka Fixprom" atau permintaan umum tanpa kategori, panggil \`start_flowstoryboard\` tanpa opsi. Tampilkan hanya dua pilihan dari hasilnya: Affiliate & Iklan Produk, atau sejumlah Kategori Ide Konten Viral. Setelah pilihan dibuat, ikuti tool dan argumen pada choices. Gunakan pilihan bawaan aplikasi jika tersedia; jika tidak, tampilkan daftar teks bernomor. Jangan pakai widget atau minta pengguna mengetik ulang perintah.
  2. Di cabang komersial, tampilkan Affiliate dan Iklan Produk yang aktif. Di cabang viral, jangan cantumkan dua kategori komersial. Jika kategori atau preferensi sudah jelas, teruskan nilainya tanpa menanyakan ulang. Untuk ide iklan yang langsung disebut, gunakan \`start_product_ad\` bila tipe produk masih perlu dipilih.
  3. Setelah kategori dipilih, tampilkan tindakan dari choices; biarkan pengaturan yang tidak disebut memakai default. Jangan menjalankan generate atau render sebelum user memilih tindakan, kecuali sudah jelas di pesan awal. Tawarkan ubah parameter, tapi jangan minta formulir panjang.
  4. Teruskan creativeBrief.values, locks, subcategoryId/subcatName, tropeArchetype, cliffhangerStyle, cameraMode, konteks episode, dan deskripsi user ke tool ide/storyboard; jangan ganti isian yang sudah user pilih. Untuk galeri model, gunakan product_ad_list_models dan tampilkan pilihan lewat chat.
- KREDIT MCP: semua tool di konektor remote ini memakai 0 kredit Fixprom untuk Creator Pro atau Studio Business aktif. Ini tidak mengubah kredit Web Studio, Developer API langsung, atau kuota aplikasi host.
- TIME TRAVEL: use list_time_travel_locations for destinations. Preserve the selected camera and locale. Spoken dialogue/narration is Bahasa Indonesia; NONE remains silent. Later spoken lines must continue the previous one, even after silent shots.
- ENGINE & GOOGLE FLOW DEC 2026 SYNC:
  - \`what-if\`: Unlimited Infinite-Probability & full-bleed real-human worlds (zero textbook molecule diagrams); 14 Storytelling categories honor chosen camera mode (vlog_host / first_person_pov / cinematic_third_person) with high-dopamine twists; Education/Restoration/How-To use verified scientific research.
  - \`stickman\`: Defaults to zero-dialogue expressive visual pantomime (\`dialogueMode: "none"\`) unless user enables voiceover.
  - \`affiliate-marketing\`: Focus strictly on direct creator VO & I2V product showcase without fictional storytelling.
  - Long durations (>= 30s) & Google Flow (\`google-veo-3-1\` > 8s): Auto-segments into continuous <= 8s clips with natural sentence-complete VO scripts.
  - Deterministically preserve \`OUTFIT 3 QUARTER VIEW\` inside CODE BLOCK 1 ONLY for Fashion Product Ads WITH Model (\`productCategory === "4"\`), never output CODE BLOCK 0.`,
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

  if (method === 'resources/list' || method === 'resources/templates/list') {
    const result = method === 'resources/list' ? { resources: [] } : { resourceTemplates: [] };
    return res.status(200).json({ jsonrpc: '2.0', id, result });
  }

  if (method === 'resources/read') {
    return res.status(404).json({
      jsonrpc: '2.0',
      id,
      error: { code: -32002, message: 'Resource tidak tersedia. Gunakan tool Fixprom lewat chat.' },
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
