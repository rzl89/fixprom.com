import { inspectPair, safePair } from '../src/lib/flowstoryboard/prompt-inspector.mjs';
import { directionBrief } from '../src/lib/flowstoryboard/scene-direction.mjs';
import { adaptiveCategory } from '../src/lib/flowstoryboard/adaptive-pair.mjs';
import { resolveEffectivePanelSpec } from '../src/lib/flowstoryboard/adaptive-panel-engine.mjs';
import { buildStoryboardCharacterSheets } from '../src/lib/flowstoryboard/character-sheet-export.mjs';
import { buildVideoTextExport } from '../src/lib/flowstoryboard/video-text-export.mjs';
import { DRAMA_TEXT_RULE } from '../src/lib/flowstoryboard/drama-text.mjs';
import { dramaDirection, dramaStyles } from '../src/lib/flowstoryboard/drama-catalog.mjs';
import { customResearchRule, travelDurations, isMovedTimeTravelLocation, fantasyOnlyMessage } from '../src/lib/flowstoryboard/time-travel-events.mjs';
import { productModes } from '../src/lib/flowstoryboard/product-production.mjs';
import { computeAutoClipSegmentationSpec, buildPanelTimelineSpec } from '../src/lib/flowstoryboard/video-duration.mjs';
import { commercialCopyDirection, commercialCopyEvidence, commercialSpeechProfile } from '../src/lib/flowstoryboard/commercial-copy.mjs';
import { COMMERCIAL_STORY, FRAME_RULE, commercialImage, commercialVideo, groupShots, isCommercialCategory } from '../src/lib/flowstoryboard/commercial-continuity.mjs';
import { witnessShot, witnessContinuityAt, validateWitnessStateChain, contextualizeWitnessStyle, isLunarWitness, lunarWitnessEnvironment, lunarWitnessAudio } from '../src/lib/flowstoryboard/time-travel-witness.mjs';
import { isDrasticTimeTravelEvent, getSpectacleDetail, spectacleRule, spectaclePanelDetail } from '../src/lib/flowstoryboard/time-travel-events.mjs';
import { parameterIntake } from '../src/lib/flowstoryboard/mcp-parameters.mjs';
import { intakeProperties, guide, hostGuide } from '../src/lib/flowstoryboard/mcp-intake.mjs';
import { nativeChoiceGuide } from '../src/lib/flowstoryboard/mcp-choice-policy.mjs';
import { briefSchema } from '../src/lib/creative-brief.mjs';
import {
  buildTemplateVariationDirective,
  findSharedCategoryTemplateById,
  makeVariationSeed,
} from '../src/lib/flowstoryboard/category-template-ideas.mjs';
import {
  buildStickmanSubcategoryDirective,
  getStickmanSubcategoryProfile,
  resolveStickmanRecommendedPanels,
  validateStickmanContinuity,
} from '../src/lib/flowstoryboard/stickman-profile-registry.mjs';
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
  applyRestrictedCors,
} from '../src/lib/flowstoryboard/security.mjs';
import { verifyDeveloperApiKey } from '../src/lib/flowstoryboard/developer-apikey.mjs';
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
} from '../src/lib/flowstoryboard/mcp-quick-pick-catalog.mjs';

import { normalizeCameraMode } from '../src/lib/flowstoryboard/category-defaults.mjs';
import { buildCategoryQualityDirective, buildTimeTravelDialogueDirective, buildTimeTravelVlogDirective } from '../src/lib/flowstoryboard/category-experience-engine.mjs';

import { hostCreativeGuidance, mcpHostInputs } from '../src/lib/flowstoryboard/mcp-host-generation.mjs';
import {
  MOTION_CATEGORY, MOTION_ENVIRONMENTS, MOTION_OBJECTS, MOTION_OUTFITS, MOTION_CAMERAS, MOTION_MOVES,
  motionIntake, compileMotionHtml,
} from '../src/lib/flowstoryboard/motion-graphic.mjs';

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
  '45s': Array(9).fill(5),
  '60s': [6.0, 6.0, 7.2, 7.2, 7.2, 7.2, 7.2, 6.0, 6.0],
  '90s': [10.0, 10.0, 10.0, 10.0, 10.0, 10.0, 10.0, 10.0, 10.0],
  '1-3min': [14.0, 13.0, 13.0, 13.0, 13.0, 13.5, 13.5, 13.5, 13.5],
};

const SECTION_INDEX = {
  overview: 'Peran, batas teks-saja, aturan bahasa',
  intake_step1_questions: 'Produk Affiliate & Iklan atau Ide Konten Viral',
  intake_step2_path_inputs: 'Pertanyaan berkelompok dan konfirmasi pilihan pengguna',
  path_a_ads: 'Jalur A: iklan/komersial dan Idea Mode (10 ide per ronde)',
  path_b_cinematic: 'Jalur B: film/drama/klip animasi (terintegrasi seluruh kategori ide viral realistis)',
  reference_images: 'Penanganan gambar referensi dan anchor_description',
  negative_prompts: 'Komposisi negative prompt (per gaya dan bahasa voiceover)',
  final_output_plan_summary: 'Output A: Plan Summary',
  image_json_rules: 'Output B: aturan dan template Image JSON 9 panel',
  video_json_rules: 'Output C: aturan dan template Video JSON berdurasi fleksibel (10s, 15s, 30s, 45s, 60s)',
  self_validation_report: 'Output D: daftar periksa validasi diri',
  google_flow_steps: 'Output E: langkah memakai di Google Flow',
  golden_rules: '14 aturan emas yang tidak boleh dilanggar',
  custom_durations: 'EKSTENSI MCP: durasi panel dan jendela voiceover terbobot (10s, 15s, 30s, 45s, 60s), voice_profile',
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
          default: 'ID',
          description: 'Gunakan ID secara otomatis, atau bahasa dan mode suara yang dipilih pengguna.',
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
      required: ['style_code'],
    },
  },
  // 4. Tool Hitung Timeline & Voiceover
  {
    name: 'flowstoryboard_build_timeline',
    description: 'Menghitung slot waktu 9 panel, total durasi, dan jendela voiceover terbobot. Mendukung preset durasi 5–120 detik atau panel_durations kustom (9 angka detik).',
    inputSchema: {
      type: 'object',
      properties: {
        duration_preset: {
          type: 'string',
          enum: ['5s', '8s', '10s', '15s', '30s', '45s', '60s', '90s', '1-3min'],
          description: 'Preset durasi video terbobot (5s, 8s Google Flow, 10s, 15s, 30s, 45s, 60s, 90s, 1-3min)',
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
  {
    name: 'flowstoryboard_format_video_text',
    description: 'Ubah Video JSON final menjadi prompt teks natural lengkap dan per panel/klip tanpa mengubah isi, dialog, durasi atau JSON. Gunakan setelah storyboard selesai; bekerja untuk semua jumlah panel, termasuk drama. Sertakan canon karakter untuk menghasilkan prompt Character Sheet terpisah.',
    inputSchema: {
      type: 'object',
      properties: {
        video_json: { type: 'object', description: 'Video JSON final untuk episode/proyek yang sedang dikerjakan' },
        image_json: { type: 'object', description: 'Image JSON final, opsional untuk konteks visual yang sama' },
        include_voiceover: { type: 'boolean', description: 'False hanya bila pengguna memilih tanpa ucapan' },
        category_id: { type: 'string', description: 'ID kategori storyboard final' },
        characters: { type: 'array', items: { type: 'object', properties: {
          name: { type: 'string' }, role: { type: 'string' }, appearance: { type: 'string' }, clothing: { type: 'string' }, englishAnchor: { type: 'string' },
          subjectKind: { type: 'string', enum: ['human','animal','stickman','object','subject'] },
          referenceSlot: { type: 'string', enum: ['IMAGE_A','IMAGE_COSTAR','REF_CHARACTER_01','REF_CHARACTER_02','REF_CHARACTER_03','REF_CHARACTER_04'] },
          consistencyAnchors: { type: 'array', items: { type: 'string' } },
        }, required: ['name'] }, description: 'Daftar tokoh/subjek dengan canon visual final; [] jika tidak ada. Jangan sertakan berkas foto atau URL.' },
        series_characters: { type: 'array', items: { type: 'object' }, description: 'Canon pemeran yang telah disetujui dari episode sebelumnya, episode 1 dahulu. Tanpa foto, URL atau data berkas.' },
        series: { type: 'boolean', description: 'True untuk miniseri atau drama multi-episode' },
        cultural_style_preset: { type: 'string', description: 'Preset budaya dari proyek drama, bila ada' },
        reference_lock_mode: { type: 'string', enum: ['face_only_adaptive','face_and_outfit'], description: 'Mode kunci referensi yang dipilih pengguna' },
      },
      required: ['video_json'],
    },
  },
  // 5. Tool Validator Deterministik (+ Auto-Canonicalizer)
  {
    name: 'flowstoryboard_validate',
    description: 'Validasi pasangan storyboard sesuai kategori, jumlah panel dan durasi. Pertahankan hasil saat ada peringatan kreatif. Jangan panggil ulang generator.',
    inputSchema: {
      type: 'object',
      properties: {
        image_json: {
          type: 'object',
          description: 'Objek Image JSON lengkap',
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
          enum: ['5s', '8s', '10s', '15s', '30s', '45s', '60s', '90s', '1-3min'],
          description: 'Preset durasi video terbobot (5s, 8s Google Flow, 10s, 15s, 30s, 45s, 60s, 90s, 1-3min)',
        },
        voiceover_language: {
          type: 'string',
          enum: LANGS,
          description: 'Bahasa voiceover terpilih (ID, EN, JV, SU, MIX, atau NONE)',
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
          description: 'Sinkronkan metadata yang aman tanpa mengganti jumlah panel.',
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
    description: 'Mulai Iklan Cinematic Professional. Gunakan data dan lampiran yang sudah diberikan.',
    inputSchema: {
      type: 'object',
      properties: {
        ...intakeProperties,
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
  {
    name: 'build_3d_motion_graphic_html',
    description: 'Kompilasi adegan 3D Motion Graphic yang disetujui menjadi HTML mandiri untuk preview dan ekspor di browser pengguna. Tidak memanggil AI, tidak merender di server. Gunakan setelah start_flowstoryboard dan persetujuan produksi.',
    inputSchema: {
      type: 'object',
      properties: {
        spec: {
          type: 'object',
          properties: {
            title: { type: 'string', maxLength: 100 },
            duration: { type: 'integer', minimum: 10, maximum: 90 },
            captions: { type: 'boolean' },
            cast: { type: 'array', maxItems: 8, items: {
              type: 'object', properties: {
                id: { type: 'string' }, name: { type: 'string' },
                outfit: { type: 'string', enum: MOTION_OUTFITS },
                skin: { type: 'string', enum: ['sawo','hangat','gelap'] },
              }, required: ['id','name','outfit','skin'],
            }},
            scenes: { type: 'array', minItems: 2, maxItems: 12, items: {
              type: 'object', properties: {
                seconds: { type: 'integer', minimum: 1, maximum: 30 },
                environment: { type: 'string', enum: MOTION_ENVIRONMENTS },
                camera: { type: 'string', enum: MOTION_CAMERAS },
                voiceover: { type: 'string', maxLength: 400, description: 'Narasi Bahasa Indonesia.' },
                caption: { type: 'string', maxLength: 90 },
                objects: { type: 'array', minItems: 1, maxItems: 10, items: {
                  type: 'object', properties: {
                    type: { type: 'string', enum: MOTION_OBJECTS },
                    x: { type: 'number', minimum: -5, maximum: 5 },
                    z: { type: 'number', minimum: -5, maximum: 5 },
                    scale: { type: 'number', minimum: 0.3, maximum: 2 },
                    motion: { type: 'string', enum: MOTION_MOVES },
                    color: { type: 'string', description: 'Warna heksadesimal #rrggbb opsional.' },
                    character: { type: 'string', description: 'ID cast untuk warga atau petani.' },
                  }, required: ['type','x','z','scale'],
                }},
              }, required: ['seconds','environment','camera','voiceover','objects'],
            }},
          }, required: ['title','duration','cast','scenes'],
        },
      }, required: ['spec'],
    },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  // 7. Tool Menu Awal FlowStoryboard (All 24 Categories Grouped + Guided Intake)
  {
    name: 'start_flowstoryboard',
    description: 'Mulai dari Affiliate Vlog UGC, Iklan Cinematic Professional, atau konten viral. Teruskan kategori dan data yang sudah disebut pengguna.',
    inputSchema: {
      type: 'object',
      properties: {
        ...intakeProperties,
        entryPoint: {
          type: 'string',
          enum: ['commercial', 'viral'],
          description: 'Isi hanya saat pengguna sudah memilih Produk Affiliate & Iklan (commercial) atau Kategori Ide Konten Viral (viral). Kosongkan untuk menu awal.',
        },
        groupId: {
          type: 'string',
          enum: ['commercial_ad', 'storytelling', 'visual_ai', 'education_mystery', 'social_life', 'howto', 'A', 'B', 'C', 'D', 'E', 'F'],
          description: 'Opsional untuk alur bertahap di chat: ID atau kode kelompok kategori yang dipilih user pada Langkah 1.',
        },
        categoryId: {
          type: 'string',
          description: 'Opsional: ID kategori spesifik yang dipilih user pada Langkah 2 untuk membuka arahan ide.',
        },
        productCategory: {
          type: 'string',
          enum: ['1', '2', '3', '4', '5', '6'],
          description: 'Opsional khusus Iklan Produk: kode 1-6 sesuai pilihan pengguna.',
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
    description: 'Mulai melalui start_flowstoryboard. Siapkan blueprint dan aturan Fixprom agar model chat pengguna menyusun storyboard JSON. Gambar opsional dirender oleh fitur gambar bawaan aplikasi pengguna.',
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
        timeTravelLocationId: { type: 'string', description: 'KHUSUS categoryId="time-travel": ID lokasi sejarah Nusantara atau masa depan dari list_time_travel_locations.' },
        templateId: { type: 'string', description: 'ID ide template khusus kategori aktif (terisolasi per kategori). Menghasilkan variasi storyboard unik setiap pemanggilan dalam konteks template yang sama.' },
        useReferenceBundle: { type: 'boolean', description: 'Gunakan foto referensi secara langsung di aplikasi chat pengguna.' },
        renderImage: { type: 'boolean', description: 'Set true untuk meminta aplikasi chat pengguna merender gambar setelah JSON siap; bukan render Fixprom.' },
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
        productKeyFeatures: { type: 'array', items: { type: 'string' }, description: 'Fitur unggulan yang benar-benar diberikan atau dikonfirmasi pengguna' },
        productDescription: { type: 'string', description: 'Deskripsi asli produk dari pengguna, sumber utama VO promosi' },
        productFacts: { type: 'array', items: { type: 'string' }, description: 'Poin faktual produk yang diekstrak dari deskripsi pengguna' },
        ctaText: { type: 'string', description: 'Teks CTA pada panel 9 (misal: "Beli Sekarang", "Shop Now")' },
        ideaTitle: { type: 'string', description: 'Nama produk (jika iklan) atau judul cerita/film (jika sinematik)' },
        premise: { type: 'string', description: 'Ide atau skrip premis cerita realistis' },
        projectType: { type: 'string', enum: ['ad', 'cinematic'], description: '"ad" HANYA untuk Menu 1 Product Ad atau kategori product-story/affiliate-marketing. Wajib "cinematic" untuk kategori Visual, Storytelling, Education, Social, dan How-To.' },
        duration: { type: 'string', enum: ['5s', '8s', '10s', '15s', '30s', '45s', '60s', '90s', '1-3min'], description: 'Durasi total video pilihan user ("5s".."1-3min"). Jika >= 30s atau targetModel="google-veo-3-1" (>8s), server otomatis memecah menjadi segmen klip sambung <= 8d + naskah VO utuh anti-potong.' },
        visualStyleId: { type: 'string' },
        aspectRatio: { type: 'string', enum: ['16:9', '9:16', '4:5', '1:1'] },
        voiceoverLanguage: {
          type: 'string',
          enum: LANGS,
          description: 'Bahasa pilihan pengguna. Untuk Time Travel gunakan ID atau NONE.',
        },
        cameraMode: {
          type: 'string',
          enum: ['auto', 'vlog_host', 'first_person_pov', 'cinematic_third_person'],
          description: 'Mode kamera & interaksi: "vlog_host" (karakter utama pegang kamera selfie/vlog & berinteraksi langsung dengan warga/tokoh di lokasi), "first_person_pov" (sudut mata orang pertama + VO orang pertama ala vlogger yang mengajak bicara karakter di lokasi), "cinematic_third_person" (film multi-angle), atau "auto" (otomatis format viral kategori).',
        },
        dialogLanguage: {
          type: 'string',
          enum: ['indonesian', 'english', 'javanese', 'sundanese', 'mixed', 'none'],
          description: 'Bahasa dialog/narasi lanjutan (Indonesia, English, Jawa, Sunda, Campuran ID+EN, atau none untuk tanpa suara).',
        },
        dialogueMode: {
          type: 'string',
          enum: ['auto', 'none', 'character_dialogue', 'narration'],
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
          description: 'Psikologi & emosi dialog realistis untuk kategori time-travel, mystery-horror, what-if, dan microdrama agar ucapan terasa spontan dan terikat pada situasi/arketipe yang dipilih.',
        },
        targetModel: {
          type: 'string',
          default: 'universal-neutral',
          description: 'Isi hanya jika pengguna sudah menyebut generator video. Gunakan Universal sebagai format standar.',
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
    description: 'Mulai melalui start_flowstoryboard. Siapkan arahan Fixprom untuk 10 ide viral. Model chat pengguna menulis ide berdasarkan hasil ini, tanpa memanggil AI Fixprom.',
    inputSchema: {
      type: 'object',
      properties: {
        creativeBrief: briefSchema,
        dialogueMode: {type:'string'}, dialogLanguage: {type:'string'}, targetModel: {type:'string'},
        topic: { type: 'string', description: 'Ide kustom, premis, atau topik yang ditulis mandiri oleh user (Priority #1)' },
        category: { type: 'string', description: 'ID kategori resmi Fixprom' },
        productDescription: { type: 'string', description: 'Deskripsi asli produk dari pengguna' },
        productFacts: { type: 'array', items: { type: 'string' } },
        subcategoryId: { type: 'string', description: 'ID subkategori pilihan user (opsional)' },
        subcatName: { type: 'string', description: 'Nama subkategori / tema pilihan user (dikunci agar ide 100% relevan)' },
        subcatDescription: { type: 'string', description: 'Fokus subkategori pilihan user' },
        tropeArchetype: { type: 'string', description: 'Arketipe konflik viral atau "auto"' },
        cliffhangerStyle: { type: 'string', description: 'Gaya penutup/cliffhanger atau "auto"' },
        episodeNumber: { type: 'number', description: 'Episode aktif (khusus seri)' },
        totalEpisodes: { type: 'number', description: 'Total episode termasuk cerita tunggal (1, 3, 4, 5, 7, 8, 12)' },
        timeTravelLocationId: { type: 'string', description: 'KHUSUS category="time-travel": ID lokasi sejarah Nusantara / masa depan dari list_time_travel_locations' },
        count: { type: 'number', description: 'Selalu 10 ide' },
        tone: { type: 'string' },
        targetAudience: { type: 'string' },
        duration: { type: 'string' },
        cameraMode: {
          type: 'string',
          enum: ['auto', 'vlog_host', 'first_person_pov', 'cinematic_third_person'],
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
        projectType: { type: 'string', enum: ['ad', 'cinematic'] },
        categoryId: { type: 'string' },
        productCategory: { type: 'string' },
        brandName: { type: 'string' },
        productName: { type: 'string' },
        productKeyFeatures: { type: 'array', items: { type: 'string' } },
        productDescription: { type: 'string', description: 'Deskripsi asli produk dari pengguna' },
        productFacts: { type: 'array', items: { type: 'string' } },
        includeModel: { type: 'boolean' },
        modelId: { type: 'string' },
        imageARef: { type: 'string' },
        imageBRef: { type: 'string' },
        visualStyleId: { type: 'string' },
        duration: { type: 'string', enum: ['5s', '8s', '10s', '15s', '30s', '45s', '60s', '90s', '1-3min'] },
        aspectRatio: { type: 'string', enum: ['16:9', '9:16', '4:5', '1:1'] },
        voiceoverLanguage: { type: 'string', enum: LANGS },
        referenceLockMode: { type: 'string', enum: ['face_only_adaptive', 'face_and_outfit'] },
        timeTravelLocationId: { type: 'string', description: 'KHUSUS categoryId="time-travel": ID lokasi dari list_time_travel_locations.' },
        templateId: { type: 'string', description: 'ID ide template khusus kategori aktif (terisolasi per kategori). Menghasilkan variasi storyboard unik setiap pemanggilan dalam konteks template yang sama.' },
        cameraMode: { type: 'string', enum: ['auto', 'vlog_host', 'first_person_pov', 'cinematic_third_person'] },
        ctaText: { type: 'string' },
        targetModel: { type: 'string' },
        visionNotes: { type: 'string', description: 'Ringkasan hasil analisis AI Vision untuk IMAGE_A/IMAGE_B.' },
      },
    },
  },
  // 14. Panduan analisis gambar di aplikasi chat
  {
    name: 'analyze_vision_assets',
    description: 'Berikan instruksi agar Gemini, ChatGPT atau Claude menganalisis gambar yang terlampir di chat. Tidak mengirim foto ke model Fixprom.',
    inputSchema: {
      type: 'object',
      properties: {
        categoryId: { type: 'string', description: 'ID kategori konten (opsional)' },
        storyboardType: { type: 'string', enum: ['ad', 'clip'], description: 'Tipe proyek opsional' },
      },
    },
  },
  // 15. Tool Daftar Lokasi Riset Sejarah Nusantara & Masa Depan (Khusus Time Travel)
  {
    name: 'list_time_travel_locations',
    description: 'Mengambil katalog lokasi riset fakta sejarah agung Nusantara, probabilitas masa depan Indonesia, serta sejarah/masa depan dunia khusus kategori time-travel.',
    inputSchema: {
      type: 'object',
      properties: {
        group: {
          type: 'string',
          enum: ['nusantara_history', 'indonesia_future', 'world_history_future'],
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
    if (!verified.mcpEligible) {
      return { ok: false, status: 402, reason: 'MCP khusus akun yang pernah memiliki Creator Pro atau Studio Business.' };
    }
    return { ok: true, userId: verified.userId, mcpEligible: true };
  }

  // OAuth access tokens must remain bound to the same non-revoked Developer Tools key.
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
    if (!verified.mcpEligible) {
      return { ok: false, status: 402, reason: 'Akun ini belum memiliki hak akses MCP.' };
    }

    return { ok: true, userId: String(payload.sub), mcpEligible: true };
  }

  return {
    ok: false,
    status: 401,
    reason: 'Format autentikasi tidak valid. Gunakan API Key Developer Tools Fixprom dengan format fxp_....',
  };
}
// ─── Eksekusi Tools ──────────────────────────────────────────────────────────
const workflow = {
  ...spec.sections,
  overview: spec.sections.overview.replace(/^\*\*Text-only boundary.*$/m, 'Write ideas and storyboard in chat. Tampilkan hanya format yang disetujui. '+hostGuide),
  intake_step1_questions: 'Tampilkan menu awal dari start_flowstoryboard, lalu kategori viral jika pengguna memilih jalur viral. '+guide,
  intake_step2_path_inputs: guide,
  path_a_ads: 'Gunakan start_product_ad untuk iklan produk dan start_flowstoryboard untuk Affiliate. '+guide,
  path_b_cinematic: guide,
  reference_images: 'Ikuti slot foto dari tool. '+guide,
  golden_rules: spec.sections.golden_rules.replace(/^[478]\. .*$/gm,'') + '\n' + guide,
  video_json_rules: spec.sections.video_json_rules.replace(/selected in the widget[^.]+/g,'confirmed in chat'),
};

function inspectorReport(image,video) {
  const findings = inspectPair(image,video);
  const summary = findings.filter(x=>!x.safe).concat(findings.filter(x=>x.safe)).slice(0,12)
    .map(x=>x.path+' — '+x.problem+'. '+x.solution+(x.suggestion && x.suggestion.length<=100 ? ' '+JSON.stringify(x.suggestion) : ''));
  return {
    findings,
    text: findings.length ? [
      'Periksa JSON • '+findings.length+' temuan. Pertahankan hasil dan jangan panggil generator lagi.',
      ...summary,
      'Gunakan pilihan interaktif bawaan jika tersedia, tanpa widget. Jika tidak, tampilkan pilihan bernomor. Tawarkan terapkan saran, edit nilai, abaikan, perbaiki semua yang aman, atau urungkan. Simpan versi asli di percakapan. Sinkronkan bidang terkait dan periksa lagi setelah perubahan.'
    ].join('\n') : ''
  };
}

const naturalVideoDelivery = 'Setelah Video JSON final siap, panggil flowstoryboard_format_video_text dengan JSON video dan gambar final, category_id, mode suara pilihan pengguna, serta characters berisi canon visual setiap tokoh/subjek yang benar-benar ada (nama, peran, appearance, clothing, englishAnchor, subjectKind, referenceSlot bila foto milik tokoh itu; jangan kirim URL atau foto). Untuk miniseri/drama, sertakan series=true dan series_characters yang telah disetujui, episode 1 dahulu; pertahankan canonical wardrobe dan identitas. Tampilkan bagian Character Sheet dari characterSheets.items sebagai blok prompt terpisah per tokoh, termasuk pada kategori affiliate; bila kosong jelaskan tidak ada tokoh/subjek yang perlu lembar referensi. Jangan merender Character Sheet; bila storyboard dirender, jangan memasukkan Character Sheet ke grid storyboard atau mengirim render tambahan. Tampilkan prompt video teks natural lengkap dan prompt terpisah per panel/klip dari hasil tool, tanpa menulis ulang isi, mengganti dialog, atau menghapus CODE BLOCK 1/2. Jika memakai referensi gambar, unggah satu frame bersih per klip (start/end hanya bila model mendukung). Sesuaikan parameter durasi, rasio dan audio pada generator; jangan menganggap semua model mendukungnya.';

function hostGeneration(task, instructions, data) {
  if (task === 'storyboard' && data.inputs.formats) {
    const { formats, renderImage } = data.inputs;
    data.delivery = { formats, renderImage };
    instructions += ' ' + hostGuide + ' Ikuti promptLanguage, bahasa ucapan, genre dan semua parameter. Untuk seri jaga kontinuitas, produksi episode pertama saja lalu tunggu. Validasi struktur secara internal. Gunakan flowstoryboard_format_video_text untuk prompt video dan Character Sheet bila dipilih. Jangan render Character Sheet. Tampilkan hanya: ' + formats.join(', ') + '. ' +
      (renderImage ? 'Gunakan fitur gambar bawaan untuk storyboard. Jika tidak tersedia, jelaskan kendalanya.' : 'Dalam mode ini jangan merender gambar.');
  } else if (task === 'storyboard') instructions += ' ' + naturalVideoDelivery;
  return {
    content: [{ type: 'text', text: instructions + '\n\n' + JSON.stringify(data) }],
    structuredContent: { view: 'host_generation', task, execution: 'chat_host', instructions, ...data },
  };
}

export async function executeTool(toolName, args) {
  if ((args?.categoryId || args?.category) === 'time-travel' &&
      isMovedTimeTravelLocation(args?.timeTravelLocationId || args?.answers?.timeTravelLocationId || args?.customTimeTravelLocation?.id)) {
    return { isError: true, content: [{ type: 'text', text: fantasyOnlyMessage }] };
  }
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
      const full = SECTION_IDS.map(id => `## Bagian: ${id}\n\n${workflow[id]}`).join('\n\n---\n\n');
      return { content: [{ type: 'text', text: full }] };
    }
    if (section === 'custom_durations') {
      const ext = ['Pilih durasi bersama pengguna sebelum menyusun timeline.',
        ...Object.entries(DURATION_PRESETS).map(([key, panels]) =>
          key + ' (' + buildTimeline(panels).total_seconds + ' detik) — ' + panels.join(' + '))].join('\n');
      return { content: [{ type: 'text', text: ext }] };
    }
    const content = workflow[section] || 'Bagian tidak ditemukan.';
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
      voiceoverLanguage: args.voiceover_language || 'ID',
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

  if (toolName === 'flowstoryboard_format_video_text') {
    const video = args?.video_json;
    const image = args?.image_json;
    if (!Array.isArray(video?.timeline) || !video.timeline.length ||
        video.timeline.length > 40 || JSON.stringify({ video, image, characters:args?.characters, series_characters:args?.series_characters }).length > 200_000 || (args?.characters?.length || 0) > 64 || (args?.series_characters?.length || 0) > 64) {
      return { isError: true, content: [{ type: 'text', text: 'Gunakan Video JSON final berisi 1–40 panel untuk satu proyek/episode; kirim konteks gambar tanpa data berkas atau URL privat.' }] };
    }
    const inspection = inspectorReport(image,video);
    const result = buildVideoTextExport(video, image, { includeVoiceover: args?.include_voiceover });
    const characterSheets = buildStoryboardCharacterSheets({categoryId:args?.category_id || video?.category_id || image?.category_id,
      characters:args?.characters, seriesCharacters:args?.series_characters, visualStyleLabel:image?.style || video?.style,
      culturalStylePreset:args?.cultural_style_preset, referenceLockMode:args?.reference_lock_mode, series:args?.series === true});
    return {
      content: [{ type: 'text', text: [
        'PROMPT VIDEO TEKS (salin sebagai teks biasa):',
        result.fullText,
        ...result.clips.map(clip => 'PANEL ' + clip.panel + (clip.endPanel ? '–' + clip.endPanel : '') + ':\n' + clip.promptText),
        ...(result.editingSpeechText ? ['VOICEOVER UNTUK EDITING (bukan untuk generator):\n' + result.editingSpeechText] : []),
        ...result.warnings,
        ...(inspection.text ? [inspection.text] : []),
        ...(characterSheets.items.length ? ['CHARACTER SHEET (prompt referensi, bukan panel storyboard; jangan render otomatis):', ...characterSheets.items.map(item=>item.characterName+' — '+item.role+'\n'+item.promptText)] : []),
      ].join('\n\n') }],
      structuredContent: { ...result,
        ...(args?.characters !== undefined || args?.series_characters !== undefined ? {characterSheets} : {}),

      },
    };
  }

  // Tool 5: Validate Storyboard (+ Deterministic Canonical Sync)
  if (toolName === 'flowstoryboard_validate') {
    const preset = args.duration_preset || (args.video_json?.duration_seconds + 's');
    const travelSpec = args.category_id === 'time-travel' && travelDurations.includes(preset) && !args.panel_durations
      ? buildPanelTimelineSpec(preset,9,'time-travel') : null;
    const adaptive = adaptiveCategory(args.image_json,args.video_json,args.category_id);
    const durations = args.panel_durations || (adaptive ? undefined : travelSpec?.panelSeconds || DURATION_PRESETS[args.duration_preset]);
    const baseCommercialTimeline = isCommercialCategory(args.category_id) && durations && buildTimeline(durations);
    const copyProfile = baseCommercialTimeline?.ok ? commercialSpeechProfile(args.category_id, durations) : null;
    const windows =
      (travelSpec
        ? travelSpec.recommendedSpokenPanels.map((p) => travelSpec.slots[p - 1])
        : copyProfile ? copyProfile.activePanels.map(p => baseCommercialTimeline.slots[p - 1]) : args.voiceover_windows);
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
          voiceover_windows: windows,
          category_id: args.category_id || (args.project_type === 'ad' ? 'product-story' : ''),
          user_dialogue_supplied: args.user_dialogue_supplied,
        })
      : null;

    const original = {image:synced ? synced.image_json : args.image_json,video:synced ? synced.video_json : args.video_json};
    const inspection = inspectorReport(original.image,original.video);
    const {image:targetImg,video:targetVid} = shouldCanonicalize && inspection.findings.some(x=>x.safe)
      ? safePair(original.image,original.video) : original;
    const targetVoiceProfile = args.voice_profile || synced?.voice_profile || undefined;

    const r = validateStoryboard({
      image_json: targetImg,
      video_json: targetVid,
      style_code: normalizedStyle || synced?.style_code,
      voiceover_language: args.voiceover_language || synced?.voiceover_language,
      include_voiceover: args.include_voiceover,
      voice_profile: targetVoiceProfile,
      project_type: isCommercialCategory(args.category_id) ? 'ad' : args.project_type,
      category_id: args.category_id || (args.project_type === 'ad' ? 'product-story' : ''),
      user_dialogue_supplied: args.user_dialogue_supplied,
      allowed_terms: args.allowed_terms,
      strict_word_limit: Boolean(args.strict_word_limit),
      panel_durations: durations || synced?.panel_durations,
      voiceover_windows: windows || synced?.voiceover_windows,
    });

    const resolvedCategoryId = args.category_id || (args.project_type === 'ad' ? 'product-story' : '');
    const stickmanContinuity = resolvedCategoryId === 'stickman'
      ? validateStickmanContinuity({
          scenes: targetImg?.panels || targetVid?.timeline || [],
          subcategoryId: args.subcategory_id || args.subcategoryId || '',
          speechMode: args.include_voiceover === false || args.voiceover_language === 'NONE' ? 'none' : 'spoken',
          dialogLanguage: args.voiceover_language === 'NONE' ? 'none' : (args.voiceover_language || 'none'),
          durationSeconds: targetVid?.duration_seconds || undefined,
          imageJson: targetImg,
          videoJson: targetVid,
        })
      : null;

    const hasTravelState = resolvedCategoryId === 'time-travel' && (
      targetImg?.event_state_plan || targetVid?.event_state_plan ||
      (Array.isArray(targetImg?.panels) && targetImg.panels.some(p => p?.event_state)) || (Array.isArray(targetVid?.timeline) && targetVid.timeline.some(p => p?.event_state))
    );
    const travelStateIssue = hasTravelState ? (() => {
      const imageStates = Array.isArray(targetImg?.panels) ? targetImg.panels : [];
      const videoStates = Array.isArray(targetVid?.timeline) ? targetVid.timeline : [];
      if (targetImg?.event_state_plan !== targetVid?.event_state_plan) return 'Image and video event phase plans do not match';
      const legacyAftermath = targetImg?.event_state_plan === 'aftermath';
      const drastic = targetImg?.event_state_plan === 'spectacle';
      const expectedPanelCount = 9;
      const imageIssue = validateWitnessStateChain(imageStates.map(p => ({ eventState: p?.event_state, description: p?.description })), { expectedPanelCount, drastic, legacyAftermath });
      const videoIssue = validateWitnessStateChain(videoStates.map(p => ({ eventState: p?.event_state })), { expectedPanelCount, drastic, legacyAftermath });
      if (imageIssue || videoIssue) return imageIssue || videoIssue;
      const mismatch = imageStates.some((p, i) => ['phase', 'start', 'end'].some(k => p.event_state?.[k] !== videoStates[i]?.event_state?.[k]));
      return mismatch ? 'Image and video event states do not match' : '';
    })() : '';
    const mergedValid = travelStateIssue ? false : stickmanContinuity ? (r.valid && stickmanContinuity.ok) : r.valid;
    const fullResult = {
      ...r,
      valid: mergedValid,
      summary: travelStateIssue ? { ...r.summary, errors: (r.summary?.errors || 0) + 1 } : stickmanContinuity && !stickmanContinuity.ok
        ? { ...r.summary, errors: (r.summary?.errors || 0) + stickmanContinuity.issues.length }
        : r.summary,
      ...(stickmanContinuity ? { stickman_continuity: stickmanContinuity } : {}),
      ...(hasTravelState ? { time_travel_continuity: { ok: !travelStateIssue, issues: travelStateIssue ? [travelStateIssue] : [] } } : {}),
      inspection,
      auto_canonicalized: shouldCanonicalize,
      voice_profile_applied: targetVoiceProfile || null,
      canonical_image_json: targetImg,
      canonical_video_json: targetVid,
    };

    const displayResult = hasTravelState ? fullResult : r;
    return {
      content: [
        {
          type: 'text',
          text:
            `### ✅ Laporan Validasi FlowStoryboard-Pro (${displayResult.valid ? 'LOLOS SEMUA' : 'PERLU PERBAIKAN'} — ${displayResult.summary.passed} Lolos, ${displayResult.summary.errors} Gagal, ${displayResult.summary.warnings} Peringatan):\n\n` +
            `\`\`\`json\n${JSON.stringify(hasTravelState ? { ...r, valid: fullResult.valid, summary: fullResult.summary, time_travel_continuity: fullResult.time_travel_continuity } : r, null, 2)}\n\`\`\`\n\n` +
            (inspection.text ? inspection.text + '\n\n' : '') +
            (adaptive ? 'Pertahankan hasil. Periksa peringatan dan perbaiki struktur secara lokal sebelum ekspor.'
              : shouldCanonicalize
              ? `*(Catatan Kanonis: \`anchor_description\` telah disinkronkan verbatim di seluruh 9 \`panels[].description\`, \`consistency_lock\`, dan 9 \`timeline[].action\`, beserta \`negative_prompt\` lengkap dan \`voice_profile\` otomatis. Gunakan \`canonical_image_json\` dan \`canonical_video_json\` pada \`structuredContent\` sebagai JSON final setelah semua pemeriksaan dinyatakan lolos.)*\n\n`
              : '') +
            `*${r.disclaimer || 'Validasi struktur prompt dan konsistensi internal selesai.'}*`,
        },
      ],
      structuredContent: fullResult,
    };
  }

  // Tool 6: Start Product Ad (Plain chat)
  if (toolName === 'start_product_ad') {
    return executeTool('start_flowstoryboard', { ...args, categoryId: 'product-story' });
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

  if (toolName === 'build_3d_motion_graphic_html') return compileMotionHtml(args?.spec);

  // Tool 7: Start FlowStoryboard (Plain chat)
  if (toolName === 'start_flowstoryboard') {
    if (args?.categoryId === MOTION_CATEGORY.id) return motionIntake(args);

    let categories = [];
    try {
      const categoryResponse = await fetch(`${baseToolUrl}?action=list_categories`, {
        signal: AbortSignal.timeout(6000),
      });
      const categoryJson = await categoryResponse.json();
      categories = Array.isArray(categoryJson.data) ? categoryJson.data : [];
    } catch (error) {
      console.error('[FlowStoryboard] category preload failed:', error?.message || error);
    }
    if (!categories.length) return { isError: true, content: [{ type: 'text', text: 'Katalog kategori belum tersedia. Coba lagi nanti.' }] };
    const categoryId = args?.categoryId || (args?.productCategory ? 'product-story' : '');
    const commercialIds = new Set(['affiliate-marketing', 'product-story']);
    const commercial = categories.filter(({ id }) => commercialIds.has(id));
    const viral = [...categories.filter(({ id }) => !commercialIds.has(id) && id !== MOTION_CATEGORY.id), MOTION_CATEGORY];
    const group = String(args?.groupId || '').toLowerCase();
    const entryPoint = args?.entryPoint || (group ? (group === 'commercial_ad' || group === 'a' ? 'commercial' : 'viral') : '');
    const select = (id, label, next) => ({ id, label, next });
    const carried = {
      ...(args.answers && { answers: args.answers }),
      ...(args.generateNow === true && { generateNow: true }),
    };
    const start = (arguments_) => ({
      tool: 'start_flowstoryboard',
      arguments: { ...arguments_, ...carried },
    });
    const menu = (stage, question, choices, extra = {}) => ({
      content: [{ type: 'text', text: [question, '', ...choices.map(({ label },i) => `${i+1}. ${label}`), '', nativeChoiceGuide].join('\n') }],
      structuredContent: {
        view: 'chat_category_picker', stage, question, choices, awaitingCategorySelection: true, smartDefaults: null, ...extra,
      },
    });

    const categoryChoice = (id, name) => select(
      id,
      productModes[id] || name || id,
      id === 'product-story'
        ? { tool: 'start_product_ad', arguments: { ...carried, configure: !carried.generateNow } }
        : start({ categoryId: id, configure: !carried.generateNow }),
    );

    if (!categoryId && !entryPoint) {
      return menu('entry', 'Mau mulai dari mana?', [
        ...['affiliate-marketing', 'product-story']
          .filter((id) => commercial.some((category) => category.id === id))
          .map((id) => categoryChoice(id)),
        select('viral', 'Kategori Ide Konten Viral', start({ entryPoint: 'viral' })),
      ], { viralCategoryCount: viral.length });
    }

    if (!categoryId) {
      const isCommercial = entryPoint === 'commercial';
      const focused = !isCommercial && group ? visibleMcpGroups(viral).find((g) => g.id === group || g.code.toLowerCase() === group) : null;
      const visible = isCommercial ? commercial : focused ? viral.filter((c) => focused.categoryIds.includes(c.id) || (focused.id === 'visual_ai' && c.id === MOTION_CATEGORY.id)) : viral;
      const choices = visible.map(({ id, name }) => categoryChoice(id, name));
      if (!choices.length) {
        return { isError: true, content: [{ type: 'text', text: 'Belum ada kategori aktif di pilihan ini. Pilih jalur yang lain.' }] };
      }
      return menu(
        isCommercial ? 'commercial_category' : 'viral_category',
        isCommercial ? 'Mau buat konten Affiliate atau Iklan Produk?' : focused ? `Pilih kategori: ${focused.title}` : 'Mau buat storyboard untuk kategori apa?',
        choices,
        { viralCategoryCount: viral.length },
      );
    }

    const category = categories.find((c) => c.id === categoryId);
    if (!category) {
      return { isError: true, content: [{ type: 'text', text: 'Pilih kategori yang tersedia di katalog.' }] };
    }
    const step = parameterIntake(category, args, FLOWSTORYBOARD_STYLES_REGISTRY);
    if (step.resume) return executeTool('generate_viral_ideas', { ...step.inputs, resume: step.resume });
    if (step.product) {
      const { instructions, ...plan } = step.product;
      step.inputs = mcpHostInputs(step.inputs);
      const directives = await hostCreativeGuidance(adminSupabase, step.inputs, 'storyboard');
      return hostGeneration('storyboard', hostGuide+' '+instructions, { inputs: step.inputs, plan, directives });
    }
    if (!step.inputs) return step;
    return executeTool(step.inputs.count ? 'generate_viral_ideas' : 'flowstoryboard_pro', step.inputs);
  }

  if (toolName === 'flowstoryboard_pro' || toolName === 'generate_storyboard') {
    const inputs = mcpHostInputs(args);
    if(inputs.categoryId==='microdrama'){
      const spec=buildPanelTimelineSpec(inputs.duration||'60s',8,'microdrama');
      const directions=await hostCreativeGuidance(adminSupabase,inputs,'storyboard');
      const plan={
        episodes:inputs.totalEpisodes||4,production:dramaStyles[inputs.culturalStylePreset]||dramaStyles.indonesia_modern,
        durationSeconds:spec.totalSeconds,slots:spec.slots,genre:inputs.genre,
        referenceNotes:inputs.referenceImageNotes,panels:8,
      };
      return hostGeneration('storyboard',[
        hostGuide, dramaDirection,
        'Gunakan rencana drama ini sebagai pengganti templat sembilan panel. Tampilkan garis besar semua episode terlebih dahulu, dengan pembuka, konflik, perubahan dan penutup. Produksi hanya episode yang dipilih (standar episode 1), lalu berhenti untuk ditinjau. Lanjutkan atas permintaan dengan mempertahankan rencana dan keadaan terakhir.',
        'Pertahankan masing-masing wajah sesuai urutan sampai empat foto di chat, nama, peran, hubungan dan busana. Dialog langsung satu pembicara per panel, maksimal 2,2 kata per detik. Buat delapan panel dalam grid 2 kolom × 4 baris untuk format vertikal. Gunakan waktu pada plan.slots untuk gambar, Video JSON dan prompt per segmen. Periksa kesinambungan dan perbaiki sekali sebelum menampilkan kode.',
        inputs.formats ? '' : inputs.renderImage?'Setelah Image JSON, Video JSON, dan prompt per segmen, render storyboard episode ini dengan fitur gambar akun pengguna bila tersedia.':'Tampilkan kode tanpa render gambar.'
      ].join(' '),{inputs,plan,directions});
    }
    const blueprint = await executeTool('flowstoryboard_prepare_blueprint', {
      ...inputs, visualStyleId: inputs.visualStyleId || inputs.visualStyle,
      visionNotes: inputs.visionNotes || inputs.referenceImageNotes,
    });
    if (blueprint.isError) return blueprint;
    if (inputs.formats) return hostGeneration('storyboard',
      'Gunakan creativeGuidance dan template blueprint secara internal. Patuhi referensi, waktu dan audio. Periksa dengan flowstoryboard_validate.',
      { inputs, blueprint: blueprint.structuredContent });
    return hostGeneration('storyboard', [
      'Tentukan alur, hook dan penutup yang belum ditentukan tanpa bertanya. Gunakan creativeGuidance dari blueprint terbaru untuk cerita, gambar dan video. Patuhi pilihan pengguna, durasi, bahasa dan pengaturan suara yang sudah dikonfirmasi. Jangan panggil AI server Fixprom untuk teks, analisis foto, atau render.',
      'Susun dan cek dengan flowstoryboard_validate. Tampilkan CODE BLOCK 1 (Image JSON), CODE BLOCK 2 (Video JSON), lalu blok kode terpisah per gambar/panel seperti storyboard Fixprom. Gunakan lampiran chat bila ada. Untuk iklan fashion dengan model, pertahankan REF_OUTFIT_3QV_01 di Image JSON saja.',
      'Pertahankan bahasa, format dialog, referensi, dan parameter yang dikonfirmasi. Kirim semua blok kode sebagai jawaban teks yang terlihat sebelum panggilan render gambar. Jika host tidak bisa mengirim teks dan merender secara terpisah pada giliran yang sama, selesaikan jawaban teks dahulu dan pisahkan render ke giliran berikutnya.',
      blueprint.structuredContent.projectType === 'ad'
        ? 'Gunakan satu frame bersih per klip. Jangan unggah grid ke generator video. Jika ada clipPlan, berikan prompt terpisah per klip sesuai daftar panelnya. Untuk klip lanjutan gunakan Extend atau frame terakhir. Sertakan setiap aksi perantara dan kondisi produk saat perpindahan klip. Periksa logo, jumlah komponen, klaim, dan pelafalan kode produk secara utuh. Tambahkan teks promosi di editor saja.'
        : '',
      inputs.renderImage
        ? 'Setelah kode terlihat, gunakan fitur gambar bawaan aplikasi chat pengguna. '+hostGuide
        : 'Kembalikan JSON dan prompt per panel; jangan merender gambar kecuali diminta.',
    ].join(' '), {
      inputs,
      blueprint: blueprint.structuredContent,
      delivery: {
        textBeforeImageRender: true,
        textBlocks: ['CODE BLOCK 1: Image JSON', 'CODE BLOCK 2: Video JSON', 'Prompt Video Teks', 'Kode per gambar/panel', 'Character Sheet'],
        quotaExhausted: 'text_only_no_fixprom_offer',
        safetyRefusal: 'safe_text_only_no_provider_fallback',
        unknownFailure: 'text_only_no_fixprom_offer',
      },
    });
  }

  // Tool 9: Styles
  if (toolName === 'get_flowstoryboard_styles' || toolName === 'list_visual_styles' || toolName === 'get_visual_styles') {
    const list = FLOWSTORYBOARD_STYLES
      .map((s, i) => `### ${i + 1}. ${s.name} (\`${s.id}\`)\n- **Deskripsi:** ${s.description}\n- **Negative Prompt:** \`${s.negative_prompt}\``)
      .join('\n\n');
    const customStyleNote = `\n\n---\n\n💡 **Gaya Visual Mandiri:** Selain memilih ${FLOWSTORYBOARD_STYLES.length} gaya resmi di atas, Anda bisa **mengetik deskripsi gaya visual Anda sendiri** di kotak chat atau **mengunggah gambar referensi gaya visual secara langsung** untuk dijadikan acuan storyboard.`;
    return { content: [{ type: 'text', text: `# 🎨 ${FLOWSTORYBOARD_STYLES.length} Gaya Visual Sinematik Resmi FlowStoryboard-Pro:\n\n${list}${customStyleNote}` }], structuredContent: { view: 'styles', styles: FLOWSTORYBOARD_STYLES.map((style) => ({ id: style.id, name: style.name })) } };
  }

  if (toolName === 'generate_viral_ideas') {
    const inputs = mcpHostInputs(args);
    const category = inputs.category || inputs.categoryId || 'relatable-animated';
    const { resume } = inputs;
    delete inputs.resume;
    const count = resume ? 10 : Math.min(Math.max(Math.trunc(Number(inputs.count) || 3), 1), 10);
    const travelContext = {
      locationId: inputs.timeTravelLocationId || '',
      customLocation: inputs.customTimeTravelLocation || args?.customTimeTravelLocation || null,
      userBrief: inputs.topic || inputs.premise || args?.topic || args?.premise || '',
    };
    const directives = [
      ...await hostCreativeGuidance(adminSupabase, { ...inputs, category }, 'ideas'),
      buildCategoryQualityDirective(category),
      category==='microdrama' && dramaDirection+' Give each idea a title, genre, conflict, opening line and season outline. Wait for the selected idea before producing episode one.',
      isCommercialCategory(category) ? COMMERCIAL_STORY : '',
      category === 'time-travel' && !inputs.timeTravelLocationId && customResearchRule,
      buildTimeTravelLocationDirective({ categoryId: category, locationId: inputs.timeTravelLocationId, customLocation: travelContext.customLocation, userBrief: travelContext.userBrief, stage: 'ideas' }),
      buildTimeTravelVlogDirective(category, 'ideas', normalizeCameraMode(inputs.cameraMode), 9, travelContext),
      buildTimeTravelDialogueDirective(category, 'ideas', travelContext),
    ].filter(Boolean);
    return hostGeneration('ideas',
      (resume ? hostGuide + ' Buat tepat 10 ' + (inputs.source === 'own' ? 'variasi ide pengguna' : 'ide berbeda') + ' bernomor 1–10. Semua wajib mengikuti genre atau subkategori pilihan. Jika auto, rekomendasikan yang relevan. Ikuti promptLanguage. Jangan minta foto dulu. Tunggu pilihan, panggil resume.tool dengan resume.arguments dan tambahkan answers.ideaNumber serta answers.selectedIdea berisi ide terpilih lengkap. ' : '') +
      'Tentukan alur, hook dan penutup yang belum ditentukan tanpa bertanya. Tulis ide langsung di chat sesuai jumlah, kategori, seluruh parameter dan brief. Tawarkan pilihan ide untuk lanjut ke storyboard. Untuk tiap ide tampilkan judul, hook, premis, dan CTA. Jangan mengarang skor analitik atau mengklaim riset yang tidak dilakukan.',
      { inputs: { ...inputs, category, count }, directives, ...(resume && { resume }) });
  }

  // Tool 11: Categories
  if (toolName === 'list_categories' || toolName === 'get_categories' || toolName === 'list_content_categories') {
    const r = await fetch(`${baseToolUrl}?action=list_categories`);
    const json = await r.json();
    const allCategories = [...(json.data || []).filter(c => c.id !== MOTION_CATEGORY.id), MOTION_CATEGORY];
    const list = allCategories
      .map(
        (c, i) =>
          `${i + 1}. ${c.highlight?.enabled ? `🔥 **[${c.highlight.badgeText}]** ` : ''}**${c.name}** (\`${c.id}\`) — *${c.desc || c.description || c.group}*`
      )
      .join('\n');
    return {
      content: [{ type: 'text', text: `# 📋 Daftar Kategori Konten Viral Fixprom:\n\n${list}` }],
      structuredContent: {
        view: 'categories',
        categories: allCategories,
        highlights: json.highlights || {},
        styles: FLOWSTORYBOARD_STYLES.map((style) => ({ id: style.id, name: style.name })),
      },
    };
  }

  // Tool 13: Deterministic Zero-Cost Blueprint Compiler
  if (toolName === 'flowstoryboard_prepare_blueprint') {
    const isTimeTravelBlueprint = args?.categoryId === 'time-travel';
    const durKey = String(args?.duration || (isTimeTravelBlueprint ? '30s' : '15s')).toLowerCase().trim();
    const travelSpec = isTimeTravelBlueprint && travelDurations.includes(durKey)
      ? buildPanelTimelineSpec(durKey, 9, 'time-travel') : null;
    const durations = travelSpec?.panelSeconds || DURATION_PRESETS[durKey] || DURATION_PRESETS['15s'];
    const baseCommercialTimeline = isCommercialCategory(args?.categoryId) ? buildTimeline(durations) : null;
    const copyProfile = baseCommercialTimeline?.ok ? commercialSpeechProfile(args.categoryId, durations) : null;
    const drama = args?.categoryId === 'microdrama'
      ? buildPanelTimelineSpec(durKey,8,'microdrama') : null;
    const timeline = drama ? {
      ok:true, slots:drama.slots, total_seconds:drama.totalSeconds, panel_durations:drama.panelSeconds, voiceover_windows:[],
    } : buildTimeline(
      durations,
      travelSpec
        ? travelSpec.recommendedSpokenPanels.map((p) => travelSpec.slots[p - 1])
        : copyProfile ? copyProfile.activePanels.map(p => baseCommercialTimeline.slots[p - 1]) : undefined,
      { allowVariableWindows: Boolean(travelSpec || copyProfile) },
    );
    if (!timeline.ok) return { isError: true, content: [{ type: 'text', text: timeline.error }] };
    const requestedVoice = String(args?.voiceoverLanguage || '').trim().toUpperCase();
    const commercialSilent = (isCommercialCategory(args?.categoryId) || isTimeTravelBlueprint) && (args?.includeVoiceover === false || args?.dialogueMode === 'none' || args?.dialogLanguage === 'none');
    const voLang = requestedVoice === 'NONE' || commercialSilent ? 'NONE' : LANGS.includes(requestedVoice) && !isTimeTravelBlueprint ? requestedVoice : 'ID';
    const productFacts = isCommercialCategory(args?.categoryId) ? commercialCopyEvidence({
      description: args?.productDescription, facts: args?.productFacts || args?.productKeyFeatures,
      benefits: args?.creativeBrief?.values?.['Keunggulan terverifikasi'], request: [args?.topic, args?.ctaText, args?.creativeBrief?.values?.['Harga dan promo']].filter(Boolean).join(' '),
    }) : null;
    const rawStyleId = String(args?.visualStyleId || (isTimeTravelBlueprint ? 'imax_epic_historical' : '01_cinematic_realistic'));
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
    const isAd = mediaRule.mediaMode === 'commercial_ad' || (!isTimeTravelBlueprint && Boolean(args?.productCategory));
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
    const [galleryModels, creativeGuidance] = await Promise.all([
      isAd ? fetchGalleryModels(adminSupabase) : undefined,
      hostCreativeGuidance(adminSupabase, args, 'storyboard'),
    ]);
    const adDir = buildProductAdDirective({
      isAd,
      includeModel: args?.includeModel !== false,
      modelId: args?.modelId || '',
      imageARef: args?.imageARef || '',
      imageBRef: args?.imageBRef || '',
      referenceImageNotes: args?.visionNotes || '',
      productOrTitle: args?.productName || args?.brandName || args?.ideaTitle || '',
      productCategory: args?.productCategory || args?.categoryId || '',
      productKeyFeatures: productFacts || args?.productKeyFeatures || [],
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
    const timeTravelDrasticMcp = isTimeTravelBlueprint && isDrasticTimeTravelEvent({
      locationId: args?.timeTravelLocationId || '',
      customLocation: args?.customTimeTravelLocation || timeTravelPreset || null,
      userBrief: args?.premise || args?.topic || args?.ideaTitle || '',
    });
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
    const lunarWitness = isTimeTravelBlueprint && isLunarWitness({
      locationId: args?.timeTravelLocationId,
      brief: args?.premise || args?.topic || args?.ideaTitle,
      environment: args?.customTimeTravelLocation?.englishSettingAnchor,
    });
    const descriptiveStyleString = `${styleObj.name} — ${isTimeTravelBlueprint ? contextualizeWitnessStyle(styleObj.description) : styleObj.description}`;
    const resolvedRefs = isAd ? (adDir.ingredientsReferences || []) : (charAnchorDir.ingredientsReferences || []);
    const resolvedAnchorHint = isAd ? (adDir.anchorHint || '') : (charAnchorDir.anchorHint || '');

    const imageJsonTemplate = structuredClone(spec.templates.image_json);
    imageJsonTemplate.style = descriptiveStyleString;
    imageJsonTemplate.aspect_ratio = selectedAspectRatio;
    imageJsonTemplate.negative_prompt = negatives.image_negative_prompt;
    if (args?.categoryId === 'microdrama') imageJsonTemplate.on_screen_text = {rule:DRAMA_TEXT_RULE,placements:[]};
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
    if (args?.categoryId === 'microdrama') videoJsonTemplate.on_screen_text = {rule:DRAMA_TEXT_RULE,placements:[]};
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

    if (isTimeTravelBlueprint) {
      const camera = normalizeCameraMode(args?.cameraMode);
      imageJsonTemplate.event_state_plan = videoJsonTemplate.event_state_plan = timeTravelDrasticMcp ? 'spectacle' : 'eyewitness';
      const spectacleDetail = timeTravelDrasticMcp ? getSpectacleDetail({ locationId: args?.timeTravelLocationId, customLocation: args?.customTimeTravelLocation || timeTravelPreset, userBrief: args?.premise || args?.topic || args?.ideaTitle }) : '';
      if (spectacleDetail) {
        imageJsonTemplate.global_consistency.environment = [imageJsonTemplate.global_consistency.environment, spectacleRule, spectacleDetail].filter(Boolean).join(' ');
        videoJsonTemplate.closing_directive = [videoJsonTemplate.closing_directive, spectacleRule, spectacleDetail].filter(Boolean).join(' ');
      }
      if (lunarWitness) {
        imageJsonTemplate.global_consistency.environment = [timeTravelPreset?.englishSettingAnchor, lunarWitnessEnvironment].filter(Boolean).join(' ');
        videoJsonTemplate.audio_design.sfx_layers = lunarWitnessAudio;
        imageJsonTemplate.negative_prompt += ', atmospheric fog, unsealed pressure helmet, airborne sound';
        videoJsonTemplate.negative_prompt += ', atmospheric fog, unsealed pressure helmet, airborne engine roar, reversed descent, hovering after touchdown';
      }
      imageJsonTemplate.panels.forEach((frame,index) => {
        const shot = witnessShot(index+1, camera, { drastic: timeTravelDrasticMcp, lunar: lunarWitness });
        frame.beat = shot.beat;
        const state = witnessContinuityAt(index + 1, imageJsonTemplate.panels.length, { drastic: timeTravelDrasticMcp, lunar: lunarWitness });
        const panelFocus = spectacleDetail ? spectaclePanelDetail({ locationId: args?.timeTravelLocationId, customLocation: args?.customTimeTravelLocation || timeTravelPreset, userBrief: args?.premise || args?.topic || args?.ideaTitle }, index+1, imageJsonTemplate.panels.length) || spectacleDetail : '';
        frame.description = shot.action + ' EVENT STATE: ' + state.still + (panelFocus ? ' Apply this event profile to the current phase only: ' + panelFocus : '') + ' Fill with the actual era-specific scene setting, focal subject and concrete visible discovery; do not copy generic guidance as the action.';
        frame.event_state = { phase: state.phase, start: '', end: '' };
        frame.time = timeline.slots[index];
        frame.camera = shot.angle;
        frame.shot_type = shot.shot;
        const clip = videoJsonTemplate.timeline[index];
        clip.action = shot.action + ' EVENT STATE: ' + state.motion + (panelFocus ? ' Apply this event profile to the current phase only: ' + panelFocus : '');
        clip.event_state = { ...frame.event_state };
        clip.audio = index===6
          ? (voLang==='NONE' ? 'Event sound only' : timeTravelDrasticMcp ? 'Brief natural fearful or awed host reaction to the visible peak, then physically timed event sound' : 'Brief natural host observation of the defining discovery or event, then event sound')
          : 'Match environmental sound to the visible action';
        if (lunarWitness) clip.audio += ' ' + lunarWitnessAudio;
        clip.camera_move = shot.angle + ', ' + shot.movement;
        clip.transition_to_next = index===8 ? 'end' : 'match on action';
      });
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
        if (isTimeTravelBlueprint) {
          const activePanels = travelSpec?.recommendedSpokenPanels || Array.from({length:9},(_,i)=>i+1);
          voiceoverTemplate.coverage_rule = travelSpec?.travelSpeechProfile
            ? travelSpec.travelSpeechProfile.coverage + ' ' + travelSpec.travelSpeechProfile.label + ' Panel 1 introduces the era or year. Leave silent panels for event sound. Never repeat or paraphrase the same sentence across panels.'
            : `Use natural distinct Bahasa Indonesia narration across panels ${activePanels.join(', ')} with an era-first opening, connected discoveries and natural pauses.`;
          if (travelSpec?.travelSpeechProfile) voiceoverTemplate.total_word_limit = 'maximum ' + travelSpec.travelSpeechProfile.maxWords + ' spoken words across the whole voiceover';
          voiceoverTemplate.voice_match_rule = 'Same host voice across all shots, off-camera in eye-level POV. Never lip-sync a listener.';
          voiceoverTemplate.lines = timeline.voiceover_windows.map((time, index) => ({
            time,
            line: voiceoverTemplate.lines?.[index]?.line || '',
          }));
        } else if (copyProfile) {
          voiceoverTemplate.coverage_rule = copyProfile.coverage + ' ' + copyProfile.label;
          voiceoverTemplate.total_word_limit = 'maximum ' + copyProfile.maxWords + ' spoken words across the whole voiceover';
          voiceoverTemplate.lines = timeline.voiceover_windows.map(time => ({time, line: ''}));
        } else if (Array.isArray(voiceoverTemplate.lines) && Array.isArray(timeline.voiceover_windows)) {
          voiceoverTemplate.lines = voiceoverTemplate.lines.map((line, index) => ({
            ...line,
            time: timeline.voiceover_windows[index] || line.time,
          }));
        }
        voiceoverTemplate.language = spec.voiceoverLanguageStrings[voLang] || spec.voiceoverLanguageStrings.ID;
        const approximateSpeechSeconds = Math.round(timeline.total_seconds * 0.44 * 10) / 10;
        if (!isTimeTravelBlueprint && !copyProfile) voiceoverTemplate.coverage_rule =
          `LIGHT background narration — voiceover covers approximately half the selected ${timeline.total_seconds}-second runtime (about ${approximateSpeechSeconds} seconds of speech). Use only the supplied voiceover windows; music + SFX carry the remaining time. Never use wall-to-wall talking.`;
      }
    }

    const blueprintVoiceProfile = voLang === 'NONE'
      ? null
      : inferVoiceProfile(resolvedAnchorHint || '', voiceoverTemplate?.voice_match_rule || '');

    const clips = computeAutoClipSegmentationSpec(timeline.total_seconds, args.targetModel);
    const blueprint = {
      creativeGuidance,
      ...(productFacts ? { productFacts } : {}),
      ...(copyProfile ? { commercialCopyProfile: copyProfile } : {}),
      ...(isAd && clips.shouldSegment ? {
        clipPlan: groupShots(9, clips.segmentCount).map((shots, i) => ({
          clip: i + 1,
          time: clips.slots[i],
          panels: shots.map((index) => index + 1),
          input: i === 0 ? 'Clean standalone shot 1' : 'Extend or use the previous final frame',
          instruction: shots.length
            ? 'Include each listed action in order, preserve all transfers and finish speech before the cut.'
            : 'Continue natural motion from the preceding shot without repeating its action or speech.',
        })),
      } : {}),
      projectType: isAd ? 'ad' : 'cinematic',
      mediaRule,
      aspectRatio: selectedAspectRatio,
      duration: `${timeline.total_seconds}s`,
      styleCode,
      timeline,
      voiceoverLanguage: voLang,
      voiceProfile: blueprintVoiceProfile,
      visualStyle: isTimeTravelBlueprint ? { ...styleObj, description: contextualizeWitnessStyle(styleObj.description, { lunar: lunarWitness }) } : styleObj,
      negativePrompts: negatives,
      strictValidatorRules: [
        directionBrief({gridLayout:imageJsonTemplate.grid_layout},timeline.total_seconds,selectedAspectRatio,args.cameraMode),
        ...(args.formats ? [] : [naturalVideoDelivery]),
        'Copy global_consistency.anchor_description VERBATIM at the start of all 9 image_json.panels[].description entries.',
        'Copy global_consistency.anchor_description VERBATIM into video_json.consistency_lock AND at the start of all 9 video_json.timeline[].action entries.',
        'Keep image_json.negative_prompt and video_json.negative_prompt verbatim from templates (do not remove base or style clauses).',
        ...(args?.categoryId === 'microdrama' ? [DRAMA_TEXT_RULE] : []),
        `When calling flowstoryboard_validate, pass style_code="${styleCode}", duration_preset="${durKey}", voiceover_language="${voLang}", and category_id="${args?.categoryId || ''}".`,
        ...(args.formats ? [] : ['After CODE BLOCK 1 (image_json) and CODE BLOCK 2 (video_json), ALWAYS output paired per-panel blocks PANEL 01..PANEL 09 containing: (1) Single-Frame Image Prompt with verbatim anchor & continuity bridge, (2) Image Negative Prompt, (3) Image-to-Video Prompt, (4) Voiceover & Audio SFX, and (5) Video Negative Prompt.']),
        ...(copyProfile ? ['Use only productFacts and visible reference details as claim evidence. Write benefit-led spoken lines only in the supplied windows; omit genuinely silent slots, never fabricate filler, and retain a complete CTA in the last spoken slot. Respect commercialCopyProfile.panelWordCaps.'] : []),
        ...(isTimeTravelBlueprint ? ['Fill every event_state.start/end with concrete physical event states, not camera angle; copy the preceding end verbatim into the next start. Keep phase as provided and event_state identical between image/clip. The climax visibly changes the physical state before the cut. Preserve event_state_plan. Each frame description and clip action must identify the same distinct era-specific visual discovery, setting and focal subject; no repeated minor prop or background with only a different host expression.'] : []),
        ...(isScenicBlueprint
          ? [
              'SCENIC-AESTHETIC SMOOTH TRANSITION LOCK: Keep timeline[0..7].transition_to_next strictly as soft cross-dissolves / gentle rack-focus dissolves / seamless floating camera glides (NEVER use "cut", "hard cut", "jump cut", or "match-cut"); keep timeline[8].transition_to_next = "end" with a gentle lingering loop hold.',
            ]
          : []),
      ],
      outfit3QuarterView: isFashionAd ? (adDir.outfit3QuarterView || null) : null,
      productAdDirective: isAd ? [adDir.directiveText, COMMERCIAL_STORY, commercialCopyDirection(args.categoryId || 'product-story', timeline.total_seconds, voLang !== 'NONE'), FRAME_RULE].filter(Boolean).join('\n') : '',
      characterAnchorDirective: charAnchorDir.directiveText || '',
      modelActingSpec,
      timeTravelDestination: timeTravelPreset,
      ...(args?.categoryId === 'stickman'
        ? (() => {
            const subId = args?.subcategoryId || args?.subcategory_id || '';
            const recPanels = resolveStickmanRecommendedPanels(subId, timeline.total_seconds);
            return {
              stickmanSubcategoryProfile: getStickmanSubcategoryProfile(subId),
              stickmanRecommendedPanels: recPanels,
              stickmanCreativeRules: buildStickmanSubcategoryDirective({
                subcategoryId: subId,
                panelCount: args?.panelCount || recPanels.panelCount,
                durationSeconds: timeline.total_seconds,
                speechMode: args?.dialogueMode || (voLang === 'NONE' ? 'none' : 'auto'),
                dialogLanguage: voLang === 'NONE' ? 'none' : (args?.dialogLanguage || 'none'),
              }),
            };
          })()
        : {}),
      ...(() => {
        const templateItem = args?.templateId
          ? findSharedCategoryTemplateById(args?.categoryId || '', String(args.templateId))
          : null;
        if (!templateItem) return {};
        const variationSeed = makeVariationSeed();
        return {
          templateId: templateItem.id,
          variationSeed,
          templateVariationDirective: buildTemplateVariationDirective(
            args?.categoryId || '',
            templateItem,
            variationSeed,
          ),
        };
      })(),
      ...(isTimeTravelBlueprint ? {
        timeTravelCreativeRules: [
          !args?.timeTravelLocationId && customResearchRule,
          buildTimeTravelLocationDirective({ categoryId: 'time-travel', locationId: args?.timeTravelLocationId, customLocation: args?.customTimeTravelLocation, userBrief: args?.premise || args?.topic || args?.ideaTitle, stage: 'storyboard' }),
          buildTimeTravelVlogDirective('time-travel', 'story', normalizeCameraMode(args?.cameraMode), 9, { drastic: timeTravelDrasticMcp, locationId: args?.timeTravelLocationId, customLocation: args?.customTimeTravelLocation, userBrief: args?.premise || args?.topic || args?.ideaTitle }),
          buildTimeTravelDialogueDirective('time-travel', 'story', { drastic: timeTravelDrasticMcp }),
        ].filter(Boolean).join('\n\n'),
      } : {}),
      ingredientsReferences: resolvedRefs,
      anchorHint: resolvedAnchorHint,
      templates: {
        image_json: isAd ? commercialImage(imageJsonTemplate) : imageJsonTemplate,
        video_json: isAd ? commercialVideo(videoJsonTemplate) : videoJsonTemplate,
      },
    };
    if (drama) {
      const layout = resolveEffectivePanelSpec({categoryId:'microdrama',explicitPanelCount:drama.panelCount,
        duration:durKey,aspectRatio:selectedAspectRatio});
      Object.assign(imageJsonTemplate,{category_id:'microdrama',task:layout.taskDescription,
        grid_layout:layout.gridLayout,panels:imageJsonTemplate.panels.slice(0,drama.panelCount)});
      for (const ref of imageJsonTemplate.ingredients_references || []) {
        if (Array.isArray(ref.used_in_panels)) ref.used_in_panels = ref.used_in_panels.filter(n=>n<=drama.panelCount);
      }
      Object.assign(videoJsonTemplate,{category_id:'microdrama',dialogue_mode:'character_dialogue',
        task:'Use each panel in order as a full-screen scene. Never show the reference grid.',
        source_image:layout.sourceImageLabel,timeline:videoJsonTemplate.timeline.slice(0,drama.panelCount)});
      videoJsonTemplate.audio_design.voiceover = {
        language:voiceoverTemplate?.language, lines:[],
        coverage_rule:voLang === 'NONE' ? 'Silent scene' : 'Character dialogue in timeline only. No narrator.',
      };
      videoJsonTemplate.dialogue_language = voiceoverTemplate?.language;
      if (voLang === 'NONE') videoJsonTemplate.dialogue_mode = 'none';
      imageJsonTemplate.negative_prompt = negatives.image_negative_prompt =
        negatives.image_negative_prompt.replace('no more than 9 panels',layout.negativeGridGuardrails);
      blueprint.voiceProfile = null;
      blueprint.strictValidatorRules = [
        ...(args.formats ? [] : [naturalVideoDelivery]),DRAMA_TEXT_RULE,dramaDirection,
        directionBrief(layout,drama.totalSeconds,selectedAspectRatio,'cinematic_third_person'),
        'Use the same framing in camera, shot_type, description and video. Use actual props, character reactions and dialogue intent. Match each reference to visible panels. Keep a shared identity lock. Respect dialogue_mode and the selected language.',
        'Validate with category_id=microdrama. Preserve the completed script and correct warnings locally.',
      ];
    }
    return {
      content: [{ type: 'text', text: `\`\`\`json\n${JSON.stringify(blueprint, null, 2)}\n\`\`\`` }],
      structuredContent: blueprint,
    };
  }

  if (toolName === 'analyze_vision_assets') {
    return hostGeneration('vision',
      'Analisis foto IMAGE_A dan IMAGE_B yang tersedia langsung di aplikasi chat: teks kemasan, merek, warna, bentuk, pakaian dan ciri visual. Jika tidak bisa melihat lampiran, minta deskripsi; jangan mengirim foto ke AI Fixprom.',
      { inputs: mcpHostInputs(args) });
  }

  // Tool 15: List Time Travel Research Locations (Zero-Cost Catalog)
  if (toolName === 'list_time_travel_locations') {
    const groupFilter = String(args?.group || '').trim();
    if (groupFilter === 'nusantara_folklore') return { isError: true, content: [{ type: 'text', text: fantasyOnlyMessage }] };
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
        message: `${message} Silakan login OAuth 2.1 dengan akun Fixprom yang berhak mengakses MCP.`,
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
      version: '2.15.0',
      status: 'ready',
      revision: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12),
      auth_required: 'oauth2_or_entitled_apikey',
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
          resources: {},
        },
        serverInfo: {
          name: 'Fixprom - FlowStoryboard Pro',
          version: '2.15.0',
          description: 'Authenticated Fixprom FlowStoryboard-Pro MCP Server v2.15 (Admin Viral Highlights 🔥 + Unified Subcategory & User Brief Lock + Google Flow <= 8s Auto-Segmentation + Guided Intake + 12 Dec 2026 Video Generators across ChatGPT, Claude & Gemini).',
          homepage: BASE_URL,
        },
        instructions: `Fixprom FlowStoryboard-Pro MCP Server v2.15 (OAuth / MCP Entitlement Authorized — Active Category Picker + Admin Viral Highlights + Unified Parameters):
- PANDUAN CHAT FIXPROM:
  Gunakan arahan kreatif kategori dari hasil tool terbaru setiap kali membuat ide atau storyboard. Terapkan hanya pada isi kreatif. Pertahankan alur chat, pilihan pengguna, mode tanpa suara bila dipilih dan aturan eksekusi di aplikasi pengguna.
  1. Untuk "Buka Fixprom" atau permintaan umum tanpa kategori, panggil \`start_flowstoryboard\` tanpa opsi. Tampilkan tiga pilihan awal yang tersedia: Affiliate Vlog UGC, Iklan Cinematic Professional, dan Kategori Ide Konten Viral. Setelah pilihan dibuat, ikuti tool dan argumen pada choices. ${nativeChoiceGuide}
  2. Jika pengguna memilih Affiliate atau Iklan, buka formulir pengaturannya langsung. Untuk jalur viral, tampilkan kategori aktif lalu buka formulir kategori terpilih. Jika kategori atau preferensi sudah jelas, teruskan nilainya tanpa menanyakan ulang. Untuk ide iklan yang langsung disebut, gunakan \`start_product_ad\` dan simpulkan tipe produk dari konteks bila tersedia.
  3. Untuk 3D Motion Graphic, gunakan categoryId "3d-motion-graphic" pada start_flowstoryboard. Ikuti form, pilihan ide dan persetujuan produksi. Setelah disetujui susun spec lalu panggil build_3d_motion_graphic_html. HTML dirender di browser pengguna, bukan server. Jangan gunakan tool storyboard gambar atau AI admin untuk kategori ini.
  4. ${guide}
- TIME TRAVEL: Folklore and legend adaptations belong exclusively to Fantasy & Mythology. Use the viral brief and review. For custom events use native web search when available, cite relevant links, label guesses and disclose missing sources. Keep place and era. Review speech in context, allow solo reactions, repair broken exchanges once and keep valid ideas only. Use Campuran Vlog + POV (auto) by default. Honor Vlog Host Handheld (vlog_host) or POV Mata Host (first_person_pov) when requested. In mixed mode only 1, 3 and 8 show the host; 2, 4, 5, 6, 7 and 9 use their eyes. React physically, then hold steady at the peak. Apply timeTravelCreativeRules to Image JSON, timeline, individual prompts and native image rendering. Panel 7 must clearly show the defining moment. Preserve explicit camera overrides. Use list_time_travel_locations for destinations. Preserve the selected camera and locale. Spoken dialogue/narration is Bahasa Indonesia; NONE remains silent. For a real conversation, later replies must continue the exchange even after silent shots. Solo reactions can respond to what the host sees.
- ENGINE & GOOGLE FLOW DEC 2026 SYNC:
  - \`what-if\`: Unlimited Infinite-Probability & full-bleed real-human worlds (zero textbook molecule diagrams); 14 Storytelling categories honor chosen camera mode (vlog_host / first_person_pov / cinematic_third_person) with high-dopamine twists; Education/Restoration/How-To use verified scientific research.
  - \`stickman\`: Defaults to zero-dialogue expressive visual pantomime (\`dialogueMode: "none"\`) unless user enables voiceover.
  - \`affiliate-marketing\`: Respect selected audio, focus on creator demonstration & I2V product showcase without fictional storytelling.
  - For both commercial categories follow the returned product plan. ${FRAME_RULE} If selected, give a separate prompt for each clip with every intermediate action, the exact ending state and the matching next start. No numbers or overlays on the storyboard. Speak from the extracted user product facts: explain feature, appearance, functionality and buyer benefit, not a step-by-step tutorial. Only use user-confirmed claims. Read technical ratings in full and allow a pause before each cut.
  - Long durations (>= 30s) & Google Flow (\`google-veo-3-1\` > 8s): Auto-segments into continuous <= 8s clips with natural sentence-complete VO scripts.
  - For legacy templates only, deterministically preserve \`OUTFIT 3 QUARTER VIEW\` inside CODE BLOCK 1 ONLY for Fashion Product Ads WITH Model (\`productCategory === "4"\`), never output CODE BLOCK 0.`,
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
      const input = params?.arguments || {};
      const direct = ['generate_viral_ideas','flowstoryboard_pro','generate_storyboard'].includes(toolName);
      const toolResult = direct
        ? await executeTool('start_flowstoryboard', {
            categoryId: input.categoryId || input.category,
            generateNow: true,
            answers: {
              ...Object.fromEntries(Object.entries(mcpHostInputs(input)).filter(([,v])=>typeof v==='string')),
              ...Object.fromEntries(Object.entries(input.creativeBrief?.values || {}).map(([k,v])=>['brief.'+k,v])),
              ...(Array.isArray(input.productFacts) && {benefits:input.productFacts.join(' ')}),
              ...(input.totalEpisodes && {totalEpisodes:String(input.totalEpisodes)}),
              ...(input.includeModel===false && {modelMode:'none'}),
              ...(input.voiceoverLanguage && !input.dialogLanguage && {dialogLanguage:({ID:'indonesian',EN:'english',NONE:'none',JV:'javanese',SU:'sundanese',MIX:'mixed'})[input.voiceoverLanguage]}),
              ...(input.premise && {topic:input.premise,source:'own'}),
              action: toolName==='generate_viral_ideas'?'ideas':input.renderImage?'render':'storyboard',
            },
          })
        : await executeTool(toolName, input);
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
