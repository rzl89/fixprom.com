/**
 * Fixprom Public Tool Gateway — Vercel Serverless Function
 * Compatible with ChatGPT Actions (OpenAPI) and Model Context Protocol (MCP) clients.
 * Supports:
 * 1. list_categories — 21+ Viral Content Categories with Frameworks
 * 2. list_visual_styles — 22 Cinematic Visual Styles with Camera & Lighting keywords
 * 3. generate_viral_ideas — Retention-engineered short-form content ideas (0-3s hook, premise, conflict)
 * 4. generate_storyboard — 9-panel production-ready storyboard (image prompts, video prompts for Veo/Kling, voiceover, dialogue)
 *
 * Monetization & Security:
 * - Accepts Bearer Token / API Key in Authorization header or x-fixprom-key
 * - Checks Supabase profiles (tier pro or credit balance)
 * - Allows BYOK (OpenAI API key) for self-hosted execution
 *
 * BUG FIXES v1.1.0:
 * - [FIX #1] Auth: supabase query pakai .or() literal string rentan SQL injection → diganti .eq() + .maybeSingle()
 * - [FIX #2] Auth: service role key check dilakukan SEBELUM query DB, bukan sesudah
 * - [FIX #3] Auth: token yg bukan email/UUID valid sebelumnya fallback ke demo tanpa pesan → sekarang konsisten
 * - [FIX #4] generate_ideas: JSON.parse() pada content yg sudah diparse dua kali → diganti type-check + try/catch
 * - [FIX #5] generate_storyboard: same double-parse bug
 * - [FIX #6] Credit deduction: tidak ada error handling jika RPC kredit gagal (silent fail)
 * - [FIX #7] Count cap: tidak ada validasi count input (pengguna bisa input 999)
 * - [FIX #8] panelCount cap: tidak ada validasi (pengguna bisa input 999 panel → biaya besar)
 * - [FIX #9] model override: 'terra' heuristic terlalu luas, diganti whitelist eksplisit
 */

import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';
import { verifyJwt, looksLikeJwt } from '../src/lib/flowstoryboard/crypto.mjs';
import {
  getSigningSecret,
  recordApiKeyUse,
  verifyInternalMcpHeaders,
  applyRestrictedCors,
} from '../src/lib/flowstoryboard/security.mjs';
import {
  buildPerClipVideoPrompts,
  resolveStyleSpec,
  buildPublishingPackFallback,
  PILOT_VIRAL_CATEGORY_IDS,
} from '../src/lib/flowstoryboard/kids-animation-prompt.mjs';
import {
  fetchPromptEngineOverrides,
  getArchetypeForCategory,
  VIRAL_ENGAGEMENT_RUBRIC_V3,
  resolveEffectiveEnginePrompts,
  buildLiveTrendDirectiveForCategory,
  fetchActiveTrendRadarForPromptEngine,
} from '../src/lib/flowstoryboard/prompt-engine-registry.mjs';
import {
  DEFAULT_CATEGORY_PROMPTS,
  SILENT_BY_DEFAULT_CATEGORIES,
  sanitizeVoiceoverLine,
  getCategoryNegativePrompt,
} from '../src/lib/flowstoryboard/category-defaults.mjs';
import { buildTimeline } from '../src/lib/flowstoryboard/timing.mjs';
import {
  listProductAdModels,
  recommendProductAdModels,
  buildProductAdDirective,
  fetchGalleryModels,
} from '../src/lib/flowstoryboard/product-ad-models.mjs';
import {
  enrichVisionAttachments,
  isSafeVisionImageSource,
} from '../src/lib/flowstoryboard/ai-vision.mjs';
import {
  getCategoryMediaRule,
  buildCharacterAnchorDirective,
} from '../src/lib/flowstoryboard/category-media-rules.mjs';
import {
  fetchLlmConfig,
  buildLlmSamplingParams,
} from '../src/lib/flowstoryboard/llm-config.mjs';

const DURATION_PRESETS = {
  '10s': [1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1, 1.2],
  '15s': [1.5, 1.5, 1.8, 1.8, 1.8, 1.8, 1.8, 1.5, 1.5],
  '30s': [3.0, 3.0, 3.6, 3.6, 3.6, 3.6, 3.6, 3.0, 3.0],
  '60s': [6.0, 6.0, 7.2, 7.2, 7.2, 7.2, 7.2, 6.0, 6.0],
};

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

// Selalu pakai service role key untuk query auth — anon key tidak bisa baca profiles orang lain
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);

async function getHiddenCategoryIdsSet() {
  try {
    const { data: rows } = await supabase
      .from('system_settings')
      .select('key, value')
      .in('key', ['hidden_categories', 'deleted_categories']);

    const excluded = new Set();
    for (const row of rows || []) {
      if (row.key === 'deleted_categories') {
        const val = row?.value;
        if (val && typeof val === 'object' && val.rules && typeof val.rules === 'object') {
          for (const [id, rule] of Object.entries(val.rules)) {
            if (rule && rule.mcp) excluded.add(id);
          }
        } else {
          const deletedIds = Array.isArray(val?.deletedIds) ? val.deletedIds : [];
          for (const id of deletedIds) {
            if (typeof id === 'string') excluded.add(id);
          }
        }
      } else if (row.key === 'hidden_categories') {
        const val = row?.value;
        if (val && typeof val === 'object' && val.rules && typeof val.rules === 'object') {
          for (const [id, rule] of Object.entries(val.rules)) {
            if (rule && rule.mcp) excluded.add(id);
          }
        } else {
          const rawHidden = val?.hiddenIds ?? val;
          if (Array.isArray(rawHidden)) {
            for (const id of rawHidden) {
              if (typeof id === 'string') excluded.add(id);
            }
          }
        }
      }
    }
    return excluded;
  } catch {
    // Fallback: allow all categories if DB check fails
  }
  return new Set();
}

// Model resolution: honors Admin Panel defaultModel (default: gpt-6.1-terra), zero silent downgrade
function resolveOpenAIModel(adminDefaultModel) {
  const trimmed = typeof adminDefaultModel === 'string' ? adminDefaultModel.trim() : '';
  if (trimmed && /^[a-z0-9][a-z0-9._-]{1,63}$/i.test(trimmed)) {
    return trimmed;
  }
  return 'gpt-6.1-terra';
}

// ─── 22 Gaya Visual Bawaan Fixprom (Diperbarui Nov 2026) ──────────────────────
const VISUAL_STYLES = [
  {
    id: 'cinematic_realistic',
    name: '01 — Ultra Photorealistic Cinematic',
    category: 'Cinematic',
    description: 'Pencahayaan sinematik dramatis 35mm, kedalaman ruang dangkal (bokeh), tekstur kulit realistis dengan pori natural, dan grading film layar lebar.',
    promptKeywords: '35mm anamorphic lens, shallow depth of field, natural skin pores and micro-texture, motivated practical lighting, subtle halation, organic film grain, cinema-grade color grading',
  },
  {
    id: 'anime_ghibli',
    name: '02 — Studio Ghibli Anime',
    category: 'Animation',
    description: 'Palet cat air lembut, langit biru berawan tebal, dedaunan hijau subur, dan kehangatan ilustrasi tangan bernuansa nostalgia.',
    promptKeywords: 'Studio Ghibli hand-painted gouache and watercolor background, lush foliage, dappled warm sunlight, expressive cel animation, nostalgic atmospheric depth',
  },
  {
    id: '3d_animation',
    name: '03 — 3D Cartoon Animation',
    category: 'Animation',
    description: 'Karakter 3D animasi modern berstandar fitur animasi 2026, ekspresi wajah dinamis, pencahayaan global illumination lembut, dan material bertekstur halus.',
    promptKeywords: 'Modern feature-film 3D animation render, physically based subsurface scattering, soft global illumination, expressive squash-and-stretch character design, rich fabric and hair micro-detail',
  },
  {
    id: '2d_cartoon',
    name: '04 — 2D Cartoon (Flat colors, bold outlines)',
    category: 'Animation',
    description: 'Garis luar tegas tebal, bidang warna solid tanpa gradasi berlebihan, gaya komik modern dan animasi vektor kontemporer.',
    promptKeywords: '2D crisp vector cartoon illustration, consistent bold ink outlines, flat cel color blocking, clean modern graphic storytelling, minimal hard-edge shading',
  },
  {
    id: 'anime',
    name: '05 — Modern Anime (Shonen style)',
    category: 'Animation',
    description: 'Gaya animasi Jepang modern bertempo cepat, kontras bayangan cel-shaded tajam, aksen aura energi, dan sudut kamera dinamis.',
    promptKeywords: 'Modern high-budget shonen anime key visual, sharp two-tone cel shading, dynamic foreshortened action angle, clean sakuga line art, volumetric light streaks, high-contrast saturation',
  },
  {
    id: 'claymation',
    name: '06 — Stop-motion / Claymation',
    category: 'Stylized',
    description: 'Tekstur lilin lempung (clay) nyata dengan bekas sidik jari halus, pencahayaan studio fisik miniatur, dan nuansa animasi stop-motion klasik.',
    promptKeywords: 'Tactile plasticine claymation stop-motion, visible hand-sculpted thumbprints, practical miniature tabletop set, soft studio Fresnel lighting, shallow macro depth of field',
  },
  {
    id: '3d_product_commercial',
    name: '07 — Glossy 3D Product Commercial',
    category: 'Commercial',
    description: 'Visual komersial iklan premium, pencahayaan softbox studio reflektif, podium marmer/akrilik, cipratan cairan atau partikel mewah.',
    promptKeywords: 'High-end commercial product cinematography, crisp specular softbox reflections, physical caustic glass and liquid simulation, travertine or brushed metal podium, controlled rim lighting',
  },
  {
    id: 'vintage_35mm',
    name: '08 — Vintage Retro 35mm Film',
    category: 'Cinematic',
    description: 'Grain film organik khas Kodak Portra, saturasi hangat retro tahun 70/80-an, flare lensa alami, dan nuansa rekaman kamera analog.',
    promptKeywords: 'Authentic 35mm Kodak Portra 400 analog film stock, organic silver-halide grain, warm amber midtones, natural lens halation, subtle light leak, unpolished retro framing',
  },
  {
    id: 'neon_music_video',
    name: '09 — Neon Stylized Music-Video Look',
    category: 'Stylized',
    description: 'Pencahayaan neon kontras tinggi (cyan, magenta, amber), asap kabut panggung, pantulan basah, dan atmosfer video klip modern.',
    promptKeywords: 'Stylized music-video cinematography, anamorphic cyan and magenta neon rim light, atmospheric haze and volumetric beams, wet reflective pavement, high-contrast nocturnal mood',
  },
  {
    id: 'documentary_realism',
    name: '10 — Documentary Realism',
    category: 'Cinematic',
    description: 'Cahaya alami apa adanya tanpa tata rias berlebih, komposisi kamera jurnalisme lapangan, tekstur asli tanpa filter buatan.',
    promptKeywords: 'Observational documentary realism, unscripted natural daylight, candid handheld 35mm photojournalism framing, unretouched textures, authentic environmental ambience',
  },
  {
    id: 'stickman',
    name: '11 — Stickman Minimalist Animation',
    category: 'Stylized',
    description: 'Karakter figur stik sederhana bergaris putih bersih di atas latar gelap, efek coretan kartun lucu, dan ekspresi cepat viral.',
    promptKeywords: 'Minimalist clean white stickman figure on matte charcoal background, expressive hand-drawn doodle motion accents, high-contrast explainer visual, punchy short-form pacing',
  },
  {
    id: 'stylized',
    name: '12 — Stylized Pixar / 3D Character',
    category: 'Animation',
    description: 'Desain karakter 3D proporsional menggemaskan, mata ekspresif besar, rambut bertekstur lembut, dan pencahayaan hangat.',
    promptKeywords: 'Stylized whimsical 3D character design, expressive eyes with natural catchlights, soft groom hair shaders, warm golden-hour rim lighting, emotional storytelling appeal',
  },
  {
    id: 'surreal_fantasy',
    name: '13 — Surreal / Fantasy Ethereal',
    category: 'Artistic',
    description: 'Dunia fantasi magis dengan partikel bercahaya bioluminescent, pulau melayang, warna pastel mimpi, dan atmosfer magis.',
    promptKeywords: 'Ethereal surreal fantasy world, subtle bioluminescent mist, impossible floating architecture, iridescent pastel volumetric light, dreamlike fine-art cinematography',
  },
  {
    id: 'minimalist_faceless',
    name: '14 — Minimalist Faceless Aesthetic',
    category: 'Stylized',
    description: 'Siluet elegan tanpa detail wajah yang rumit, palet warna earth-tone, memberi kesan misterius dan modern.',
    promptKeywords: 'Minimalist faceless human silhouette, curated warm earth-tone palette, architectural negative space, soft diffused window shadows, editorial calm',
  },
  {
    id: 'ugc_handheld',
    name: '15 — UGC Smartphone Handheld (Raw TikTok Look)',
    category: 'Cinematic',
    description: 'Gaya rekaman kamera smartphone alami tanpa lighting studio: fokus autentik, gerakan tangan organik, cocok untuk hook UGC & testimoni.',
    promptKeywords: 'Raw handheld smartphone camera aesthetic, natural window daylight, authentic unretouched skin texture, subtle micro-handheld framing, candid vertical creator POV, zero studio gloss',
  },
  {
    id: 'spiderverse_halftone',
    name: '16 — Spider-Verse 2.5D Comic Halftone',
    category: 'Animation',
    description: 'Animasi 3D bergaya buku komik 2.5D dengan titik halftone Ben-Day, garis tinta ekspresif, chromatic aberration tipis, dan pencahayaan urban neon.',
    promptKeywords: '2.5D stylized comic-book animation, visible Ben-Day halftone dot shading, expressive ink hatching, subtle RGB chromatic aberration, stepped-frame graphic energy, bold shadow shapes',
  },
  {
    id: 'y2k_minidv',
    name: '17 — Y2K / MiniDV Camcorder Retro',
    category: 'Stylized',
    description: 'Estetika kamera digital awal 2000-an (MiniDV / digicam flash): bloom sorotan sensor CCD, tekstur scanline tipis, dan nostalgia jalanan malam.',
    promptKeywords: 'Early-2000s MiniDV camcorder and digicam flash aesthetic, CCD sensor highlight bloom, subtle vertical light smear, cool cyan-silver street night tones, authentic Y2K lo-fi nostalgia',
  },
  {
    id: 'dark_editorial_3d',
    name: '18 — Dark Moody Editorial / 3D Glassmorphism',
    category: 'Commercial',
    description: 'Visual tech & SaaS premium berlatar obsidian gelap dengan kaca frosted transparan, refraksi cahaya volumetrik, dan rim light cyan-indigo tajam.',
    promptKeywords: 'Dark moody editorial 3D motion design, frosted translucent glassmorphism layers, matte obsidian backdrop, crisp volumetric cyan-indigo rim lighting, sleek architectural minimalism',
  },
  {
    id: 'isometric_diorama',
    name: '19 — Cozy Isometric / Tilt-Shift Diorama',
    category: 'Animation',
    description: 'Miniatur ruang isometrik hangat dengan efek tilt-shift bokeh, lampu meja keemasan, dan permukaan kayu/lempung matte.',
    promptKeywords: 'Cozy isometric cutaway miniature diorama, tilt-shift macro lens bokeh, warm golden practical lamp glow, tactile matte wood and clay materials, inviting storytelling atmosphere',
  },
  {
    id: 'paper_felt_craft',
    name: '20 — Paper Cutout / Felt Craft Stop-Motion',
    category: 'Artistic',
    description: 'Ilustrasi kerajinan tangan dari potongan kertas karton berlapis dan kain felt wol lembut dengan bayangan studio nyata.',
    promptKeywords: 'Layered handcrafted cardstock paper cutout and wool felt stop-motion, visible paper edge thickness, soft felt fiber texture, gentle overhead studio softbox shadows, tactile storybook charm',
  },
  {
    id: 'motion_explainer',
    name: '21 — Motion Graphic / Infographic Explainer',
    category: 'Commercial',
    description: 'Animasi motion-graphics vektor 2D/2.5D modern dengan kartu data isometrik, kurva halus, dan aksen warna kontras tinggi.',
    promptKeywords: 'Clean 2.5D vector motion-graphics explainer, dark slate-navy canvas, crisp isometric data cards, glowing emerald and amber geometric accents, smooth minimalist UI iconography, Kurzgesagt-inspired clarity',
  },
  {
    id: 'dark_noir_mystery',
    name: '22 — Dark Atmospheric Noir / Mystery',
    category: 'Cinematic',
    description: 'Sinematografi neo-noir penuh ketegangan dengan kabut malam, bayangan chiaroscuro dalam, dan pantulan jalan basah.',
    promptKeywords: 'Atmospheric neo-noir thriller cinematography, dramatic single-source streetlight through swirling mist, deep chiaroscuro shadows, rain-slicked cobblestones, cool steel-blue and subtle amber contrast',
  },
];

// ─── 31 Kategori Konten Resmi Fixprom (Sinkron dengan Context Engine) ─────────
const CONTENT_CATEGORIES = [
  { id: 'time-travel', name: 'Perjalanan Waktu & POV Sejarah', group: 'Storytelling & Entertainment', desc: 'Perspektif orang pertama melintasi era sejarah nyata atau refleksi lintas generasi.' },
  { id: 'stickman', name: 'Animasi Stickman', group: 'Storytelling & Entertainment', desc: 'Cerita visual figur stik sederhana tentang realita keseharian, kerja, dan dilema manusia.' },
  { id: 'pov-experience', name: 'Pengalaman POV', group: 'Storytelling & Entertainment', desc: 'Sudut pandang orang pertama dalam profesi nyata, situasi sosial, atau keseharian manusia.' },
  { id: 'relatable-animated', name: 'Cerita Animasi Relatable', group: 'Storytelling & Entertainment', desc: 'Kisah animasi dekat dengan realitas sosial, tekanan ekonomi, keluarga, dan pertemanan.' },
  { id: 'microdrama', name: 'Microdrama & Mini Seri', group: 'Storytelling & Entertainment', desc: 'Drama pendek berkonflik emosional nyata dengan alur tajam dan plot twist realistis.' },
  { id: 'what-if', name: 'Bagaimana Jika & Realitas Alternatif', group: 'Storytelling & Entertainment', desc: 'Skenario "bagaimana jika" yang tetap realistis secara sosial, ekonomi, atau sejarah manusia.' },
  { id: 'ai-transformation', name: 'Transformasi AI & Before-After', group: 'Visual & AI Creativity', desc: 'Perbandingan sebelum-sesudah yang nyata pada ruang, kota, profesi, atau gaya hidup.' },
  { id: 'miniature-giant', name: 'Dunia Miniatur & Raksasa', group: 'Visual & AI Creativity', desc: 'Visualisasi skala mikro-makro untuk menggambarkan detail benda atau proses nyata sehari-hari.' },
  { id: 'fantasy-mythology', name: 'Fantasi & Mitologi', group: 'Visual & AI Creativity', desc: 'Adaptasi cerita rakyat, legenda Nusantara, dan mitologi budaya dengan nilai moral manusia.' },
  { id: 'satisfying-restoration', name: 'Video Satisfying & Restorasi', group: 'Visual & AI Creativity', desc: 'Proses nyata pembersihan, perbaikan barang usang, dan restorasi mekanis yang memuaskan.' },
  { id: 'scenic-aesthetic', name: 'Visual Scenic & Estetik', group: 'Visual & AI Creativity', desc: 'Keindahan lanskap alam nyata, suasana pagi/hujan, dan ketenangan ruang hidup manusia.' },
  { id: 'kids-animation', name: 'Animasi Edukasi & Cerita Anak', group: 'Visual & AI Creativity', desc: 'Cerita edukatif pembentukan karakter, empati, dan kebiasaan baik anak dalam keseharian.' },
  { id: 'educational-facts', name: 'Fakta Edukatif & Rasa Ingin Tahu', group: 'Education, Facts & Mystery', desc: 'Fakta ilmiah, psikologi, sejarah, dan fenomena nyata kehidupan manusia yang jarang diketahui.' },
  { id: 'mystery-horror', name: 'Misteri, Horor & Tak Terjelaskan', group: 'Education, Facts & Mystery', desc: 'Kisah misteri berbasis urban legend lokal, kejadian nyata, atau fenomena psikologis manusia.' },
  { id: 'animal-pet', name: 'Hewan & POV Peliharaan', group: 'Social & Short-form Formats', desc: 'Perilaku unik hewan peliharaan dan ikatan emosional nyata dengan pemiliknya.' },
  { id: 'comedy-meme', name: 'Komedi, Meme & Reaksi', group: 'Social & Short-form Formats', desc: 'Humor observasional dari kejadian nyata sehari-hari, kantor, dan interaksi sosial.' },
  { id: 'social-relationship', name: 'Kehidupan Sosial & Hubungan', group: 'Social & Short-form Formats', desc: 'Dinamika nyata keluarga, pasangan, persahabatan, dan komunikasi antarmanusia.' },
  { id: 'challenges-journey', name: 'Tantangan & Perjalanan Pribadi', group: 'Social & Short-form Formats', desc: 'Dokumentasi progres nyata, perubahan kebiasaan, perjuangan karier, dan pencapaian diri.' },
  { id: 'food-imagination', name: 'Makanan & Imajinasi', group: 'Social & Short-form Formats', desc: 'Eksplorasi kuliner nyata, tekstur makanan menggugah selera, dan budaya makan masyarakat.' },
  { id: 'product-story', name: 'Cerita Produk & Iklan AI', group: 'Social & Short-form Formats', desc: 'Narasi iklan produk yang berangkat dari masalah nyata konsumen menuju solusi konkret.' },
  { id: 'affiliate-marketing', name: 'Affiliate & Review Produk TikTok/Shopee', group: 'Social & Short-form Formats', desc: 'Ulasan produk jujur berbasis pengalaman pemakaian nyata dan perbandingan value.' },
  { id: 'howto-cooking', name: 'Memasak & Resep Viral', group: 'How-To & Viral Knowledge', desc: 'Resep praktis, teknik dapur rumahan, dan trik kuliner nyata yang mudah ditiru.' },
  { id: 'howto-diy', name: 'DIY & Kerajinan Kreatif', group: 'How-To & Viral Knowledge', desc: 'Proyek kerajinan fungsional dari bahan terjangkau untuk kebutuhan rumah tangga nyata.' },
  { id: 'howto-survival', name: 'Survival & Alam Terbuka', group: 'How-To & Viral Knowledge', desc: 'Keterampilan bertahan hidup nyata di alam bebas, mitigasi darurat, dan teknik lapangan.' },
  { id: 'howto-repair', name: 'Reparasi & Perawatan Mandiri', group: 'How-To & Viral Knowledge', desc: 'Panduan perbaikan alat rumah tangga, elektronik, atau kendaraan secara mandiri dan aman.' },
  { id: 'howto-home-hacks', name: 'Home Hacks & Trik Rumah Tangga', group: 'How-To & Viral Knowledge', desc: 'Trik praktis menata ruang, membersihkan noda, dan menghemat waktu pekerjaan rumah.' },
  { id: 'howto-gardening', name: 'Berkebun & Tanaman Hijau', group: 'How-To & Viral Knowledge', desc: 'Cara merawat tanaman hias, hidroponik, atau kebun sayur di lahan sempit perkotaan.' },
  { id: 'howto-outdoor', name: 'Keterampilan Outdoor & Petualangan', group: 'How-To & Viral Knowledge', desc: 'Tips hiking, berkemah, dan persiapan perjalanan alam yang aman serta realistis.' },
  { id: 'howto-science', name: 'Sains & Eksperimen Visual', group: 'How-To & Viral Knowledge', desc: 'Demonstrasi prinsip fisika/kimia nyata dalam kehidupan sehari-hari yang mengejutkan.' },
  { id: 'howto-art', name: 'Seni, Ilustrasi & Gambar Kreatif', group: 'How-To & Viral Knowledge', desc: 'Proses kreatif menggambar, melukis, atau tipografi dengan teknik yang bisa dipelajari.' },
  { id: 'howto-productivity', name: 'Produktivitas & Alur Kerja Efisien', group: 'How-To & Viral Knowledge', desc: 'Strategi manajemen waktu, fokus kerja, dan kebiasaan produktif berbasis riset perilaku.' },
];

/**
 * Validasi Hak Akses & Paywall / Kredit Fixprom
 * FIX #1: Gunakan query terpisah (email vs UUID) agar tidak rentan injeksi via .or() literal
 * FIX #2: Periksa service role key TERLEBIH DAHULU sebelum query DB
 * FIX #3: Return plan 'unknown' jika token ada tapi tidak ditemukan di DB
 */
async function authenticateUser(authHeader, req) {
  // 1. Cryptographically signed internal call from /api/mcp (no hardcoded 'admin' token)
  const internalUserId = verifyInternalMcpHeaders(req);
  if (internalUserId) {
    const { data: userProfile, error: dbError } = await supabase
      .from('profiles')
      .select('id, email, plan_tier, subscription_status, credits_balance, subscription_expires_at')
      .eq('id', internalUserId)
      .maybeSingle();

    if (dbError || !userProfile) {
      return { ok: false, status: 404, error: 'USER_NOT_FOUND', message: 'Akun pengguna MCP tidak ditemukan.' };
    }
    const isPro = (userProfile.plan_tier === 'pro' || userProfile.plan_tier === 'studio') &&
      (!userProfile.subscription_expires_at || new Date(userProfile.subscription_expires_at) > new Date());
    const hasCredits = (userProfile.credits_balance || 0) > 0;
    if (!isPro && !hasCredits) {
      return { ok: false, status: 402, error: 'SUBSCRIPTION_REQUIRED', message: 'Kredit Fixprom habis atau langganan Pro telah berakhir.' };
    }
    return { ok: true, user: userProfile, isPro, credits: userProfile.credits_balance };
  }

  const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();

  // Tanpa token = tolak (401 Unauthorized), selaras dengan /api/mcp
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'AUTH_REQUIRED',
      message:
        'Header Authorization: Bearer fxp_<API_KEY_ANDA> wajib disertakan. Paket plugin hanya dapat memanggil generator dengan API Key Creator Pro yang valid.',
    };
  }

  const KEY_RE = /^fxp_[0-9a-f]{64}$/;

  try {
    let targetUserId = null;

    // 2. Official Fixprom API Key (fxp_<64-hex>)
    if (KEY_RE.test(token)) {
      const hashed = createHash('sha256').update(token).digest('hex');
      const { data: keyRow, error: keyErr } = await supabase
        .from('api_keys')
        .select('id, user_id, is_active')
        .eq('key_hash', hashed)
        .eq('is_active', true)
        .maybeSingle();

      if (keyErr || !keyRow) {
        return {
          ok: false,
          status: 401,
          error: 'INVALID_API_KEY',
          message: 'API Key Fixprom tidak valid atau telah dicabut. Cek Developer Tools di fixprom.com.',
        };
      }

      recordApiKeyUse(supabase, keyRow);

      targetUserId = keyRow.user_id;
    } else if (looksLikeJwt(token)) {
      // 3. Signed Fixprom OAuth JWT OR verified Supabase session JWT
      const signingSecret = getSigningSecret();
      let oauthVerified = false;
      if (signingSecret) {
        try {
          const payload = verifyJwt(token, signingSecret, 'access');
          if (payload.kid) {
            const { data: keyRow } = await supabase
              .from('api_keys')
              .select('id, user_id, is_active')
              .eq('id', payload.kid)
              .eq('is_active', true)
              .maybeSingle();
            if (!keyRow) {
              return { ok: false, status: 401, error: 'REVOKED_KEY', message: 'API Key asal token telah dicabut.' };
            }
            recordApiKeyUse(supabase, keyRow);
          }
          targetUserId = payload.sub;
          oauthVerified = true;
        } catch {
          // Fall through to Supabase user JWT verification
        }
      }

      if (!oauthVerified) {
        const userSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        const { data: authData, error: authErr } = await userSupabase.auth.getUser(token);
        if (authErr || !authData?.user) {
          return {
            ok: false,
            status: 401,
            error: 'INVALID_JWT',
            message: 'Token JWT tidak valid atau telah kedaluwarsa.',
          };
        }
        targetUserId = authData.user.id;
      }
    } else {
      // Tolak token email, UUID polos, admin literal, atau format tidak resmi
      return {
        ok: false,
        status: 401,
        error: 'INVALID_TOKEN_FORMAT',
        message: 'Token tidak valid. Wajib menggunakan API Key Fixprom Pro (fxp_...) atau OAuth JWT yang sah.',
      };
    }

    const { data: userProfile, error: dbError } = await supabase
      .from('profiles')
      .select('id, email, plan_tier, subscription_status, credits_balance, subscription_expires_at')
      .eq('id', targetUserId)
      .maybeSingle();

    if (dbError) {
      console.warn('[Fixprom Tool Gateway] DB query error:', dbError.message);
      return { ok: false, status: 503, error: 'DB_ERROR', message: 'Gagal memverifikasi identitas. Coba lagi.' };
    }

    if (userProfile) {
      const isPro = (userProfile.plan_tier === 'pro' || userProfile.plan_tier === 'studio') &&
        (!userProfile.subscription_expires_at || new Date(userProfile.subscription_expires_at) > new Date());
      const hasCredits = (userProfile.credits_balance || 0) > 0;

      if (isPro || hasCredits) {
        return { ok: true, user: userProfile, isPro, credits: userProfile.credits_balance };
      }

      return {
        ok: false,
        status: 402,
        error: 'SUBSCRIPTION_REQUIRED',
        message: 'Kredit Fixprom habis atau langganan Pro Anda telah berakhir. Kunjungi https://fixprom.com/#/pricing untuk isi ulang kredit.',
      };
    }

    return {
      ok: false,
      status: 404,
      error: 'USER_NOT_FOUND',
      message: 'Akun tidak ditemukan. Pastikan Anda sudah mendaftar di https://fixprom.com.',
    };
  } catch (err) {
    console.warn('[Fixprom Tool Gateway] Auth check error:', err);
    return { ok: false, status: 503, error: 'AUTH_ERROR', message: 'Terjadi kesalahan saat verifikasi. Coba lagi.' };
  }
}

export default async function handler(req, res) {
  applyRestrictedCors(req, res, { allowAiPlatforms: true });
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-fixprom-key, X-Api-Key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const action = req.query.action || req.body?.action || (req.url || '').split('/').pop()?.split('?')[0];
  const authHeader = req.headers.authorization || req.headers['x-fixprom-key'] || req.headers['x-api-key'];
  const customApiKey = req.body?.customApiKey;

  // ── 1. Tool: List Categories ──────────────────────────────────────────────
  if (action === 'categories' || action === 'list_categories') {
    const hiddenSet = await getHiddenCategoryIdsSet();
    const visibleCategories = CONTENT_CATEGORIES.filter((cat) => !hiddenSet.has(cat.id));
    return res.status(200).json({
      success: true,
      data: visibleCategories,
      total: visibleCategories.length,
      recommendation: 'Gunakan parameter `categoryId` saat memanggil generate_viral_ideas.',
    });
  }

  // ── 2. Tool: List Visual Styles ───────────────────────────────────────────
  if (action === 'visual_styles' || action === 'list_visual_styles') {
    return res.status(200).json({
      success: true,
      data: VISUAL_STYLES,
      total: VISUAL_STYLES.length,
      recommendation: 'Gunakan `promptKeywords` dari gaya visual ini untuk menyempurnakan prompt gambar & video di storyboard.',
    });
  }

  // ── 2b. Tool: List Product Ad AI Models ───────────────────────────────────
  if (action === 'models' || action === 'list_models') {
    const gender = req.query.gender || req.body?.gender || '';
    const galleryModels = await fetchGalleryModels(supabase);
    const models = listProductAdModels(gender, galleryModels);
    return res.status(200).json({
      success: true,
      data: models,
      total: models.length,
      recommendation: 'Pilih `id` model (misal f_01..f_07, m_01..m_02) atau gunakan "custom_upload" + `imageARef` jika mengunggah foto model sendiri.',
    });
  }

  // ── 2c. Tool: Recommend Product Ad AI Models ──────────────────────────────
  if (action === 'recommend_models') {
    const productCategory = req.body?.productCategory || req.query.productCategory || '';
    const brandVibe = req.body?.brandVibe || req.query.brandVibe || '';
    const genderPreference = req.body?.genderPreference || req.query.genderPreference || '';
    const galleryModels = await fetchGalleryModels(supabase);
    const recommended = recommendProductAdModels({ productCategory, brandVibe, genderPreference, models: galleryModels });
    return res.status(200).json({
      success: true,
      data: recommended,
      total: recommended.length,
      recommendation: 'Tampilkan 3 rekomendasi model ini ke user agar memilih salah satu, atau tawarkan upload foto model sendiri (IMAGE_A) / tanpa model.',
    });
  }

  // ── 2d. Tool: Analyze Reference Images via Fixprom AI Vision ──────────────
  if (action === 'analyze_vision_assets') {
    const auth = await authenticateUser(authHeader, req);
    if (!auth.ok) {
      return res.status(auth.status || 401).json({ success: false, error: auth.error, message: auth.message });
    }

    const {
      productImage = '',
      modelImage = '',
      imageBDataUrl = '',
      imageBUrl = '',
      imageADataUrl = '',
      imageAUrl = '',
      categoryId = '',
      storyboardType = '',
      customApiKey = '',
    } = req.body || {};

    const openAiKey = customApiKey || process.env.OPENAI_API_KEY || '';
    const resolvedProductImg =
      [productImage, imageBDataUrl, imageBUrl].find((u) => isSafeVisionImageSource(u)) || '';
    const resolvedModelImg =
      [modelImage, imageADataUrl, imageAUrl].find((u) => isSafeVisionImageSource(u)) || '';

    const llmConfig = await fetchLlmConfig(supabase);
    const vision = await enrichVisionAttachments({
      productImage: resolvedProductImg,
      modelImage: resolvedModelImg,
      apiKey: openAiKey,
      llmConfig,
    });

    const creditsCharged =
      vision.used && auth.user && !auth.isByok && !auth.isDemo && !auth.isAdmin ? 1 : 0;
    if (creditsCharged > 0) {
      const { error: creditErr } = await supabase.rpc('grant_user_credits', {
        target_user_id: auth.user.id,
        grant_amount: -creditsCharged,
        reason: 'Analisis gambar AI Vision via MCP/API',
      });
      if (creditErr) console.warn('[Fixprom] Credit deduction failed (vision):', creditErr.message);
    }

    return res.status(200).json({
      success: true,
      vision,
      mediaRule: getCategoryMediaRule(categoryId, storyboardType),
      creditsCharged,
    });
  }

  // ── 3. Tool: Generate Viral Ideas ─────────────────────────────────────────
  if (action === 'generate_ideas' || action === 'generate_viral_ideas') {
    const auth = await authenticateUser(authHeader, req);
    if (!auth.ok) {
      return res.status(auth.status || 401).json({ success: false, error: auth.error, message: auth.message });
    }

    const {
      topic = 'Kehidupan modern dan dilema pilihan karir',
      category: rawCategory,
      categoryId,
      count: rawCount = 1,
      tone = 'satir-komedi',
      targetAudience = 'Gen Z dan Milenial Indonesia',
      duration = '60s',
    } = req.body || {};
    const category = rawCategory || categoryId || 'relatable-animation';

    const hiddenSet = await getHiddenCategoryIdsSet();
    if (hiddenSet.has(category)) {
      return res.status(403).json({
        success: false,
        error: 'CATEGORY_HIDDEN',
        message: `Kategori "${category}" sedang dinonaktifkan/disembunyikan oleh Admin Fixprom. Silakan pilih kategori lain dari list_categories.`,
      });
    }

    // Cap jumlah ide antara 1–5 untuk semua kategori
    const maxCount = 5;
    const defaultCount = 1;
    const safeCount = Math.min(Math.max(parseInt(rawCount, 10) || defaultCount, 1), maxCount);

    const openAiKey = customApiKey || process.env.OPENAI_API_KEY;
    if (!openAiKey) {
      return res.status(500).json({
        success: false,
        error: 'API_KEY_NOT_CONFIGURED',
        message: 'Server Fixprom belum mengonfigurasi OpenAI API Key.',
      });
    }

    const baseIdeaPrompt = `You are Fixprom AI Creative Engine — a viral short-form video strategist grounded in real-world human behavior, social research, and high-retention storytelling for TikTok, Instagram Reels, and YouTube Shorts.

CRITICAL RULES (REAL-WORLD GROUNDING & VIRAL RETENTION):
- CATEGORY-TRUE AUTHENTICITY: Strictly obey the selected category's v3.0 Creative Framework, Hook Style, Visual Guidance, Global Guidance, and Custom Directive. Anchor realistic categories in authentic human psychology, and fully embrace stylized/imaginative worlds for animation, mythology, miniature/giant, or speculative what-if categories without forcing unrelated soap-opera drama.
- RESEARCH-BACKED VIRALITY: Base each idea on proven 2026 viral triggers (0-3s curiosity gap, 8-12s mid-video re-hook, DM-share social currency, bookmark-save utility, or balanced two-sided comment debate).
- Hook (0-3 detik) MUST START MID-ACTION, MID-TENSION, or OUTCOME-FIRST with concrete visual details. No generic greetings or slow intros.
- Return output strictly as a JSON object with a key "ideas" containing an array of ${safeCount} distinct concepts.`;

    const [promptOverrides, activeTrendRadar] = await Promise.all([
      fetchPromptEngineOverrides(supabase),
      fetchActiveTrendRadarForPromptEngine(supabase),
    ]);
    const ideaArchetype = getArchetypeForCategory(category);
    const ideaCatOv = promptOverrides?.categories?.[category] || {};
    const ideaCatDef = DEFAULT_CATEGORY_PROMPTS[category] || {};
    const effectiveIdeaEngine = resolveEffectiveEnginePrompts(ideaArchetype, promptOverrides);
    const { directiveBlock: mcpTrendDirective } = buildLiveTrendDirectiveForCategory(
      activeTrendRadar,
      category,
      'trend_first'
    );
    const effIdeaFramework = ideaCatOv.creativeFramework || ideaCatDef.creativeFramework;
    const effIdeaHook = ideaCatOv.hookStyle || ideaCatDef.hookStyle;
    const effIdeaVisual = ideaCatOv.visualGuidance || ideaCatDef.visualGuidance;
    const effIdeaGlobal = ideaCatOv.globalGuidance || ideaCatDef.globalGuidance;
    const effIdeaCustom = ideaCatOv.customDirective || ideaCatDef.customDirective;
    const ideaAdminBlock = [
      `CORE ENGINE v3.0 (${ideaArchetype}):\n${effectiveIdeaEngine.ideasPrompt}`,
      VIRAL_ENGAGEMENT_RUBRIC_V3,
      mcpTrendDirective ? mcpTrendDirective.trim() : null,
      effIdeaFramework ? `CREATIVE FRAMEWORK:\n${effIdeaFramework}` : null,
      effIdeaHook ? `HOOK STYLE:\n${effIdeaHook}` : null,
      effIdeaVisual ? `VISUAL GUIDANCE:\n${effIdeaVisual}` : null,
      effIdeaGlobal ? `GLOBAL GUIDANCE:\n${effIdeaGlobal}` : null,
      effIdeaCustom ? `CUSTOM DIRECTIVE:\n${effIdeaCustom}` : null,
    ]
      .filter(Boolean)
      .join('\n\n');

    const systemPrompt = `${ideaAdminBlock ? `${ideaAdminBlock}\n\n` : ''}${baseIdeaPrompt}

Each concept item in "ideas" must follow this structure:
{
  "id": "idea-1",
  "title": "Judul tajam, realistis & memicu rasa ingin tahu",
  "hook": "Kalimat visual/dialog pembuka detik 0-3 yang langsung menyentak dari realita sehari-hari",
  "premise": "Premis alur cerita 3 kalimat yang realistis (Konflik nyata -> Eskalasi -> Konsekuensi/Insight nyata)",
  "realWorldBasis": "Fakta psikologi, fenomena sosial, atau hasil riset perilaku manusia nyata yang mendasari potensi viral ide ini",
  "category": "${category}",
  "visualStyleRecommendation": "Rekomendasi gaya visual terbaik (misal: 01 — Ultra Photorealistic Cinematic atau 10 — Documentary Realism)",
  "emotionalPayoff": "Emosi akhir penonton (misal: Terkejut, Refleksi mendalam, Merasa sangat relate)",
  "callToAction": "Ajakan interaksi komentar yang memicu diskusi pengalaman nyata penonton",
  "viralMetrics": {
    "viralScore": 85,
    "hookScore": 88,
    "retentionScore": 84,
    "visualFitScore": 86
  }
}`;

    const userPrompt = `Generate ${safeCount} konsep ide video pendek viral dengan parameter:
Topik: ${topic}
Kategori: ${category}
Tone/Gaya: ${tone}
Target Audiens: ${targetAudience}
Target Durasi: ${duration}`;

    try {
      const llmConfig = await fetchLlmConfig(supabase);
      const activeIdeaModel = resolveOpenAIModel(llmConfig.defaultModel);
      const ideaSampling = buildLlmSamplingParams({
        model: activeIdeaModel,
        temperature: llmConfig.temperature ?? 0.9,
        hasVisionImages: false,
        llmConfig,
        apiSurface: 'chat',
      });

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: activeIdeaModel,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          response_format: { type: 'json_object' },
          ...ideaSampling,
        }),
      });

      const json = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({ success: false, error: json.error?.message || 'OpenAI error' });
      }

      // FIX #4: content dari json_object mode kadang sudah object, bukan string — hindari double-parse
      let parsed;
      try {
        const raw = json.choices[0].message.content;
        parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch {
        return res.status(500).json({ success: false, error: 'PARSE_ERROR', message: 'Respons AI tidak valid, coba lagi.' });
      }

      // FIX #6: Tangkap error debit kredit — jangan silent fail
      if (auth.user && !auth.isByok && !auth.isDemo && !auth.isAdmin) {
        const { error: creditErr } = await supabase.rpc('grant_user_credits', {
          target_user_id: auth.user.id,
          grant_amount: -1,
          reason: 'Penggunaan tool generate_viral_ideas via API/Skill',
        });
        if (creditErr) console.warn('[Fixprom] Credit deduction failed (ideas):', creditErr.message);
      }

      return res.status(200).json({
        success: true,
        ideas: parsed.ideas || parsed,
        meta: {
          topic,
          category,
          count: safeCount,
          tier: auth.plan || (auth.isPro ? 'pro' : 'free'),
        },
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // ── 4. Tool: FlowStoryboard-Pro Master Engine ────────────────────────────
  if (action === 'generate_storyboard' || action === 'flowstoryboard_pro') {
    const auth = await authenticateUser(authHeader, req);
    if (!auth.ok) {
      return res.status(auth.status || 401).json({ success: false, error: auth.error, message: auth.message });
    }

    // ─── ARCHETYPE MAP (mirrors generate.js & _archetype-engine.ts) ──────────
    const STORYBOARD_ARCHETYPE_MAP = {
      'product-story': 'commercial', 'affiliate-marketing': 'commercial',
      'howto-cooking': 'how_to', 'howto-diy': 'how_to', 'howto-survival': 'how_to',
      'howto-repair': 'how_to', 'howto-home-hacks': 'how_to', 'howto-gardening': 'how_to',
      'howto-outdoor': 'how_to', 'howto-science': 'how_to', 'howto-art': 'how_to',
      'howto-productivity': 'how_to', 'satisfying-restoration': 'how_to',
      'what-if': 'thought_experiment', 'educational-facts': 'thought_experiment',
      'mystery-horror': 'thought_experiment', 'scenic-aesthetic': 'thought_experiment',
    };

    const {
      ideaTitle = '',
      brandName = '',
      productName = '',
      premise = '',
      idea = '',
      productOrTitle = '',
      productCategory = '',
      categoryId = '',
      referenceImageNotes = '',
      includeModel,
      modelId = '',
      modelDescription = '',
      imageARef = '',
      imageBRef = '',
      imageADataUrl = '',
      imageAUrl = '',
      imageBDataUrl = '',
      imageBUrl = '',
      productKeyFeatures = [],
      ctaText = '',
      visualStyleId = '01_cinematic_realistic',
      aspectRatio = '16:9',
      voiceoverLanguage, // 'ID' | 'EN' | 'NONE' | undefined
      includeVoiceover,
      characters = '',
      targetModel = 'google-veo-2',
      duration = '10s',
      duration_preset,
      panel_durations,
      panelCount: _rawPanelCount = 9,
      model = 'gpt-6.1-terra',
    } = req.body || {};

    if (categoryId) {
      const hiddenSet = await getHiddenCategoryIdsSet();
      if (hiddenSet.has(categoryId)) {
        return res.status(403).json({
          success: false,
          error: 'CATEGORY_HIDDEN',
          message: `Kategori "${categoryId}" sedang dinonaktifkan/disembunyikan oleh Admin Fixprom. Silakan pilih kategori lain dari list_categories.`,
        });
      }
    }

    const normalizedDurationKey = String(duration_preset || duration || '10s').toLowerCase().trim();
    const resolvedPanelDurations =
      Array.isArray(panel_durations) && panel_durations.length === 9
        ? panel_durations
        : DURATION_PRESETS[normalizedDurationKey] || DURATION_PRESETS['10s'];
    const timelineEval = buildTimeline(resolvedPanelDurations);
    const activeTimeline = timelineEval.ok ? timelineEval : buildTimeline(DURATION_PRESETS['10s']);
    const totalDurationSeconds = activeTimeline.total_seconds;
    const timelineSlots = activeTimeline.slots;
    const voWindows = activeTimeline.voiceover_windows;

    // Auto-detect archetype from categoryId; legacy projectType='ad' kept for backward compat
    const rawProjectType = req.body?.projectType;
    const detectedArchetype = STORYBOARD_ARCHETYPE_MAP[categoryId] || null;
    const isCommercialCategory = detectedArchetype === 'commercial';
    // isAd only when: commercial ad category, OR explicit projectType='ad' with no categoryId override
    const isExplicitAd = rawProjectType === 'ad' && !categoryId;
    const isAd = isCommercialCategory || isExplicitAd;
    const projectType = isAd ? 'ad' : 'cinematic';
    // Fine-grained archetype for prompt branching
    const storyArchetype = detectedArchetype || (isAd ? 'commercial' : 'storytelling');

    const CATEGORY_DEFAULTS = {
      '1': { title: 'HydraGlow Skin Renewal Serum', premise: 'Kulit kusam dan lelah akibat polusi kota langsung bertransformasi menjadi glowing dan kenyal seketika dengan formula micro-hydrating serum.' },
      'skincare': { title: 'HydraGlow Skin Renewal Serum', premise: 'Kulit kusam dan lelah akibat polusi kota langsung bertransformasi menjadi glowing dan kenyal seketika dengan formula micro-hydrating serum.' },
      'skincare_beauty': { title: 'HydraGlow Skin Renewal Serum', premise: 'Kulit kusam dan lelah akibat polusi kota langsung bertransformasi menjadi glowing dan kenyal seketika dengan formula micro-hydrating serum.' },
      '2': { title: 'Aroma Senja Artisanal Coffee', premise: 'Pagi hari yang dingin dan penat langsung berubah menjadi penuh energi dan kehangatan saat tetesan espresso artisanal menyatu dengan susu creamy dingin.' },
      'coffee': { title: 'Aroma Senja Artisanal Coffee', premise: 'Pagi hari yang dingin dan penat langsung berubah menjadi penuh energi dan kehangatan saat tetesan espresso artisanal menyatu dengan susu creamy dingin.' },
      'fnb': { title: 'Aroma Senja Artisanal Coffee', premise: 'Pagi hari yang dingin dan penat langsung berubah menjadi penuh energi dan kehangatan saat tetesan espresso artisanal menyatu dengan susu creamy dingin.' },
      'fnb_coffee': { title: 'Aroma Senja Artisanal Coffee', premise: 'Pagi hari yang dingin dan penat langsung berubah menjadi penuh energi dan kehangatan saat tetesan espresso artisanal menyatu dengan susu creamy dingin.' },
      '3': { title: 'Pulse X Pro Smartwatch', premise: 'Aktivitas sibuk dan mobilitas tinggi tetap terkontrol sempurna dengan pelacakan kesehatan real-time dan desain titanium futuristik.' },
      'gadget': { title: 'Pulse X Pro Smartwatch', premise: 'Aktivitas sibuk dan mobilitas tinggi tetap terkontrol sempurna dengan pelacakan kesehatan real-time dan desain titanium futuristik.' },
      'gadget_tech': { title: 'Pulse X Pro Smartwatch', premise: 'Aktivitas sibuk dan mobilitas tinggi tetap terkontrol sempurna dengan pelacakan kesehatan real-time dan desain titanium futuristik.' },
      '4': { title: 'UrbanApex Streetwear & Sneakers', premise: 'Menembus keramaian jalanan kota metropolis dengan gaya percaya diri, siluet modern, dan bantalan langkah ultra-responsif.' },
      'fashion': { title: 'UrbanApex Streetwear & Sneakers', premise: 'Menembus keramaian jalanan kota metropolis dengan gaya percaya diri, siluet modern, dan bantalan langkah ultra-responsif.' },
      'fashion_apparel': { title: 'UrbanApex Streetwear & Sneakers', premise: 'Menembus keramaian jalanan kota metropolis dengan gaya percaya diri, siluet modern, dan bantalan langkah ultra-responsif.' },
      '5': { title: 'Midnight Velvet Luxury Fragrance', premise: 'Aroma mewah dengan paduan black amber dan vanilla bourbon yang memikat perhatian dalam sekali semprotan di malam pesta sinematik.' },
      'perfume': { title: 'Midnight Velvet Luxury Fragrance', premise: 'Aroma mewah dengan paduan black amber dan vanilla bourbon yang memikat perhatian dalam sekali semprotan di malam pesta sinematik.' },
      'perfume_luxury': { title: 'Midnight Velvet Luxury Fragrance', premise: 'Aroma mewah dengan paduan black amber dan vanilla bourbon yang memikat perhatian dalam sekali semprotan di malam pesta sinematik.' },
      '6': { title: 'NovaFlow AI Workspace', premise: 'Kerumitan pekerjaan harian dan deadline menumpuk selesai dalam hitungan detik dengan kolaborasi cerdas dan automasi sekali klik.' },
      'software': { title: 'NovaFlow AI Workspace', premise: 'Kerumitan pekerjaan harian dan deadline menumpuk selesai dalam hitungan detik dengan kolaborasi cerdas dan automasi sekali klik.' },
      'software_saas': { title: 'NovaFlow AI Workspace', premise: 'Kerumitan pekerjaan harian dan deadline menumpuk selesai dalam hitungan detik dengan kolaborasi cerdas dan automasi sekali klik.' },
    };

    const catKey = (productCategory || '').toLowerCase();
    const catDefault = CATEGORY_DEFAULTS[catKey] || {};

    const cinematicDefaultPremise = isAd
      ? 'Promosi produk komersial dengan hook masalah, demo solusi dramatis, dan visual kemewahan produk.'
      : 'Cerita sinematik pendek dengan arc narasi yang kuat, karakter relatable, dan payoff emosional yang memuaskan.';

    const activeTitle = productName || productOrTitle || ideaTitle || catDefault.title || (isAd ? 'FlowStoryboard Pro Commercial' : 'FlowStoryboard Pro Cinematic');
    let activePremise = premise || idea || catDefault.premise || cinematicDefaultPremise;
    if (brandName) activePremise += ` [Brand Name: ${brandName}]`;
    if (productName) activePremise += ` [Product Name: ${productName}]`;
    const primaryProductImg = isSafeVisionImageSource(imageBDataUrl)
      ? imageBDataUrl
      : isSafeVisionImageSource(imageBUrl)
        ? imageBUrl
        : '';
    const primaryModelImg = isSafeVisionImageSource(imageADataUrl)
      ? imageADataUrl
      : isSafeVisionImageSource(imageAUrl)
        ? imageAUrl
        : '';

    const hasUniversalProductFusion = Boolean(
      isAd ||
      primaryProductImg ||
      imageBRef ||
      productName ||
      productOrTitle ||
      productCategory
    );

    const effectiveReferenceImageNotes = [
      referenceImageNotes,
      primaryProductImg ? 'IMAGE_B product photo attached for direct AI Vision inspection' : '',
      primaryModelImg ? 'IMAGE_A model/character photo attached for direct AI Vision inspection' : '',
    ]
      .filter(Boolean)
      .join(' | ');
    const effectiveImageBRef = [
      imageBRef,
      primaryProductImg && !imageBRef ? 'Uploaded product photo (IMAGE_B — inspect exact label, logo, colors, and shape directly)' : '',
    ]
      .filter(Boolean)
      .join(' | ');
    const effectiveImageARef = [
      imageARef,
      primaryModelImg && !imageARef ? 'Uploaded model/character photo (IMAGE_A — inspect exact face, hair, and outfit directly)' : '',
    ]
      .filter(Boolean)
      .join(' | ');

    if (effectiveReferenceImageNotes) {
      activePremise += ` [Referensi Visual Gambar/Avatar: ${effectiveReferenceImageNotes}]`;
    }

    // Resolve visual style (syncs full 3D CGI / Stylized Pixar / Stickman specs & negative prompts)
    const selectedStyle =
      VISUAL_STYLES.find((s) => s.id === visualStyleId || visualStyleId.includes(s.id)) ||
      VISUAL_STYLES[0];
    const resolvedSpec = resolveStyleSpec(selectedStyle?.id || visualStyleId);
    const mergedPromptKeywords = resolvedSpec.promptKeywords || selectedStyle.promptKeywords;

    const galleryModels = await fetchGalleryModels(supabase);
    const productAdDir = buildProductAdDirective({
      isAd,
      includeModel,
      modelId,
      modelDescription,
      imageARef: effectiveImageARef,
      imageBRef: effectiveImageBRef,
      referenceImageNotes: effectiveReferenceImageNotes,
      characters,
      productOrTitle: activeTitle,
      productCategory: productCategory || categoryId || '',
      productKeyFeatures,
      ctaText,
      visualStyleId: selectedStyle.id,
      visualStyleName: selectedStyle.name,
      visualStyleDescription: selectedStyle.description,
      visualStylePromptKeywords: mergedPromptKeywords,
      visualStyleNegativePrompt: resolvedSpec.negativePrompt || '',
      models: galleryModels,
    });
    if (productAdDir.activeModel) {
      activePremise += ` [Model AI: ${productAdDir.activeModel.label}]`;
    }
    if (effectiveImageBRef) {
      activePremise += ` [IMAGE_B Produk: ${effectiveImageBRef}]`;
    }

    const rawVoLang = typeof voiceoverLanguage === 'string' ? voiceoverLanguage.trim().toUpperCase() : '';
    const includeVo =
      typeof includeVoiceover === 'boolean'
        ? includeVoiceover
        : rawVoLang === 'NONE'
          ? false
          : rawVoLang === 'ID' || rawVoLang === 'EN'
            ? true
            : !SILENT_BY_DEFAULT_CATEGORIES.has(categoryId);
    const voLang = rawVoLang === 'EN' ? 'EN' : 'ID';
    const validAspectRatio = ['16:9', '9:16', '4:5', '1:1'].includes(aspectRatio) ? aspectRatio : '16:9';

    const openAiKey = customApiKey || process.env.OPENAI_API_KEY;
    if (!openAiKey) {
      return res.status(500).json({
        success: false,
        error: 'API_KEY_NOT_CONFIGURED',
        message: 'Server Fixprom belum mengonfigurasi OpenAI API Key.',
      });
    }

    // Style-specific negative prompt mapping
    const styleNegativesMap = {
      '01_cinematic_realistic': 'no cartoon look, no illustration look, no plastic or over-smoothed skin, no CGI look, no oversaturated colors',
      'cinematic_realistic': 'no cartoon look, no illustration look, no plastic or over-smoothed skin, no CGI look, no oversaturated colors',
      '02_anime_ghibli': 'no photorealism, no 3D render look, no glossy plastic shading, no neon lighting, no harsh digital gradients, no western comic style',
      'anime_ghibli': 'no photorealism, no 3D render look, no glossy plastic shading, no neon lighting, no harsh digital gradients, no western comic style',
      '03_3d_animation': 'no photorealism, no flat 2D look, no uncanny realistic skin, no anime shading, no gritty textures',
      '3d_animation': 'no photorealism, no flat 2D look, no uncanny realistic skin, no anime shading, no gritty textures',
      '04_2d_cartoon': 'no 3D rendering, no photorealism, no soft gradient shading, no realistic textures, no inconsistent outline thickness',
      '2d_cartoon': 'no 3D rendering, no photorealism, no soft gradient shading, no realistic textures, no inconsistent outline thickness',
      '05_modern_anime': 'no photorealism, no 3D render look, no western cartoon style, no off-model faces, no inconsistent line weight',
      'anime': 'no photorealism, no 3D render look, no western cartoon style, no off-model faces, no inconsistent line weight',
      '06_claymation': 'no smooth CGI motion, no glossy digital shading, no photorealistic skin, no hand-drawn 2D look, no perfectly clean geometry',
      'claymation': 'no smooth CGI motion, no glossy digital shading, no photorealistic skin, no hand-drawn 2D look, no perfectly clean geometry',
      '07_3d_product_commercial': 'no cartoon look, no cluttered background, no flat dull lighting, no dirty or scratched surfaces, no distorted product proportions',
      '3d_product_commercial': 'no cartoon look, no cluttered background, no flat dull lighting, no dirty or scratched surfaces, no distorted product proportions',
      '08_vintage_35mm': 'no clean digital sharpness, no modern HDR look, no oversaturated modern colors, no anachronistic modern props, no flat digital video look',
      'vintage_35mm': 'no clean digital sharpness, no modern HDR look, no oversaturated modern colors, no anachronistic modern props, no flat digital video look',
      '09_neon_music_video': 'no dull muted colors, no flat daylight look, no documentary realism, no washed-out neon, no unlit scenes',
      'neon_cyberpunk': 'no dull muted colors, no flat daylight look, no documentary realism, no washed-out neon, no unlit scenes',
      '10_documentary_realism': 'no stylized color grading, no glamour lighting, no staged posing, no fantasy or neon elements, no overly polished look',
      'documentary': 'no stylized color grading, no glamour lighting, no staged posing, no fantasy or neon elements, no overly polished look',
      'ugc_handheld': 'no studio softbox lighting, no airbrushed skin, no cinematic color grading, no tripod perfection, no CGI look',
      'spiderverse_halftone': 'no photorealism, no smooth gradients without halftone, no muted flat lighting, no generic 3D corporate look',
      'y2k_minidv': 'no modern 4K razor sharpness, no HDR tone mapping, no clean studio lighting, no modern flat vector look',
      'dark_editorial_3d': 'no bright daylight, no cluttered pastel background, no hand-drawn sketch look, no noisy film grain',
      'isometric_diorama': 'no wide flat horizon, no gritty harsh shadows, no photorealistic human close-ups, no dark horror lighting',
      'paper_felt_craft': 'no glossy metallic reflections, no photorealistic human skin, no digital neon glow, no smooth plastic CGI',
      'motion_explainer': 'no photorealistic human skin, no messy cluttered backgrounds, no film grain, no handheld camera shake',
      'dark_noir_mystery': 'no bright pastel colors, no cheerful cartoon look, no flat daylight studio lighting, no comedic doodles',
    };
    const styleNegative =
      styleNegativesMap[visualStyleId] ||
      styleNegativesMap[selectedStyle.id] ||
      resolvedSpec.negativePrompt ||
      'no blurry panels, no distorted geometry';

    const langNegative = !includeVo
      ? 'no voiceover, no spoken narration, no talking, no speech, no subtitles or auto-generated captions'
      : voLang === 'ID'
        ? 'no voiceover in any language other than Indonesian, no mixed-language voiceover, no English voiceover, no foreign accent, no mispronounced Indonesian words, no mispronounced brand names, no auto-generated subtitles or captions beyond the specified on_screen_text placements, no extra or altered voiceover lines'
        : 'no voiceover in any language other than English, no mixed-language voiceover, no Indonesian voiceover, no foreign accent, no mispronounced English words, no mispronounced brand names, no auto-generated subtitles or captions beyond the specified on_screen_text placements, no extra or altered voiceover lines';

    const catNegative = getCategoryNegativePrompt(categoryId);
    const baseImageNegative = 'no more than 9 panels, no missing panels, no merged panels, no watermark, no text other than the specified on_screen_text placements, no long paragraphs of text, no misspelled brand names, no blurry panels, no inconsistent product design, no distorted characters';
    const finalImageNegative = [baseImageNegative, styleNegative, catNegative].filter(Boolean).join(', ');

    const baseVideoNegative = 'no morphing product shape, no style drift, no new panels appearing, no extra limbs, no watermark, no text artifacts beyond specified on_screen_text, no camera shake unless requested, no voiceover covering the full duration';
    const finalVideoNegative = [baseVideoNegative, styleNegative, langNegative, catNegative].filter(Boolean).join(', ');

    // Build archetype-specific beat structure for the system prompt
    const archetypeBeatStructure = isAd
      ? `9-PANEL COMMERCIAL ARC (Product Ad):
   - Panel 1: Hook — attention-grabbing opener (consumer problem statement, 0-3s visual)
   - Panel 2: Pain Amplification — close-up showing the consumer's frustration or need
   - Panel 3: Product Reveal — first appearance of the hero product in premium framing
   - Panel 4: Feature Demo — close-up of key feature or ingredient in action
   - Panel 5: Feature Callout — second feature or USP with graphic callout
   - Panel 6: Benefit / Before-After — transformation scene or lifestyle benefit
   - Panel 7: Lifestyle Shot — aspirational scene of product integrated into ideal life
   - Panel 8: Social Proof / Result — testimonial, rating badge, or visible end result
   - Panel 9: CTA + Brand End-Card — price, offer, urgency cue, brand logo, website`
      : storyArchetype === 'how_to'
      ? `9-PANEL HOW-TO / TUTORIAL ARC:
   - Panel 1: Goal Reveal — show the finished result first (reverse hook), tease the wow outcome
   - Panel 2: Problem / Starting Point — show the messy or unfinished starting state
   - Panel 3: Materials & Tools — lay out what is needed, clean flat-lay or hands-presenting shot
   - Panel 4: First Action — the process begins, hands in motion, first visible step
   - Panel 5: Key Technique — the most important or surprising technique, extreme close-up
   - Panel 6: Mid-Progress — clear visible improvement, satisfying transformation underway
   - Panel 7: Final Step — almost done, anticipation building, hands in final motion
   - Panel 8: Dramatic Reveal — finished product unveiled, satisfying beauty shot
   - Panel 9: Takeaway / Celebration — presenter reaction + 1-line tip or call to action
   STRICT RULE: ZERO brand CTA panels, ZERO product logo end-cards. Pure tutorial arc.`
      : storyArchetype === 'thought_experiment'
      ? `9-PANEL EXPLANATORY / THOUGHT EXPERIMENT ARC (Kurzgesagt / Vsauce style):
   - Panel 1: Hook Question — sharp scenario question posed visually, wide dramatic shot
   - Panel 2: Initial Condition — show the world as it currently is (baseline reality)
   - Panel 3: Scenario Trigger — the pivotal event begins, first physical effect visible
   - Panel 4: Immediate Cascade — direct cause-and-effect domino shown in close detail
   - Panel 5: Systemic Spread — effects ripple across ecosystems, infrastructure, or society
   - Panel 6: Global Scale Impact — consequences at civilizational or planetary scale
   - Panel 7: Scientific Mechanism — diagram overlay or explainer of why this happens
   - Panel 8: Counterpoint / Paradox — unexpected twist or overlooked reality check
   - Panel 9: Conclusion & Insight — final takeaway: what reality teaches us from this scenario
   STRICT RULE: NO fictional teen drama, NO romantic subplot, NO brand CTA. Subject = phenomenon, science, civilization.`
      : `9-PANEL CINEMATIC STORY ARC:
   - Panel 1: Establishing Shot — set the world, mood, and stakes; introduce protagonist in context
   - Panel 2: Character & Desire — introduce character's goal, want, or daily reality up close
   - Panel 3: Inciting Incident — the disruption that sets the story in motion
   - Panel 4: Rising Tension — stakes escalate, internal or external conflict intensifies
   - Panel 5: Obstacle / Complication — biggest barrier or misunderstanding appears
   - Panel 6: Turning Point — character makes a crucial decision or takes a risk
   - Panel 7: Climax Build-Up — maximum emotional or physical tension, the point of no return
   - Panel 8: Climax Moment — the peak: confrontation, revelation, or most emotional beat
   - Panel 9: Resolution / Payoff — emotional release, twist, or earned transformation end frame
   STRICT RULE: ZERO product CTA, ZERO brand taglines, ZERO commercial end-cards. Pure story arc.`;

    // On-screen text rule varies by archetype: ads get 3 placements, cinematic gets zero on-screen text overlays
    const onScreenTextRule = isAd
      ? `MINIMAL premium typography — maximum 3 text placements across all 9 panels (panel 1 hook, panel 5 spec callout, panel 9 brand end-card).`
      : `STRICT ZERO TEXT OVERLAY: Pure visual cinematic frames only — no brand taglines, no price callouts, no CTA buttons, no on-screen text overlays.`;

    const onScreenTextPlacements = isAd
      ? `[
        { "panel": 1, "text": "...", "style": "..." },
        { "panel": 5, "text": "...", "style": "..." },
        { "panel": 9, "text": "...", "style": "..." }
      ]`
      : `[]`;

    const [storyOverrides, storyTrendRadar] = await Promise.all([
      fetchPromptEngineOverrides(supabase),
      fetchActiveTrendRadarForPromptEngine(supabase),
    ]);
    const storyCatOv = storyOverrides?.categories?.[categoryId || ''] || {};
    const storyCatDef = DEFAULT_CATEGORY_PROMPTS[categoryId || ''] || {};
    const effectiveMcpStoryEngine = resolveEffectiveEnginePrompts(storyArchetype, storyOverrides);
    const { directiveBlock: mcpStoryTrendBlock } = buildLiveTrendDirectiveForCategory(
      storyTrendRadar,
      categoryId || '',
      'balanced'
    );
    const effStoryFramework = storyCatOv.creativeFramework || storyCatDef.creativeFramework;
    const effStoryHook = storyCatOv.hookStyle || storyCatDef.hookStyle;
    const effStoryVisual = storyCatOv.visualGuidance || storyCatDef.visualGuidance;
    const effStoryGlobal = storyCatOv.globalGuidance || storyCatDef.globalGuidance;
    const effStoryCustom = storyCatOv.customDirective || storyCatDef.customDirective;
    const storyAdminBlock = [
      `CORE STORYBOARD ENGINE v3.0 (${storyArchetype}):\n${effectiveMcpStoryEngine.storyboardPrompt}`,
      mcpStoryTrendBlock ? mcpStoryTrendBlock.trim() : null,
      effStoryFramework ? `CREATIVE FRAMEWORK:\n${effStoryFramework}` : null,
      effStoryHook ? `HOOK STYLE:\n${effStoryHook}` : null,
      effStoryVisual ? `VISUAL GUIDANCE:\n${effStoryVisual}` : null,
      effStoryGlobal ? `GLOBAL GUIDANCE:\n${effStoryGlobal}` : null,
      effStoryCustom ? `CUSTOM DIRECTIVE:\n${effStoryCustom}` : null,
    ]
      .filter(Boolean)
      .join('\n\n');

    const isPilotCategory = PILOT_VIRAL_CATEGORY_IDS.has(categoryId || '');
    const characterAnchorDir = !isAd
      ? buildCharacterAnchorDirective({
          categoryId,
          modelDescription,
          imageARef: effectiveImageARef,
          visionNotes: effectiveReferenceImageNotes,
          characters,
        })
      : { directiveText: '', anchorHint: '', ingredientsReferences: [] };
    const effectiveIngredientsRefs = productAdDir.ingredientsReferences.length > 0
      ? productAdDir.ingredientsReferences
      : characterAnchorDir.ingredientsReferences;
    const productAdDirectiveBlock = productAdDir.directiveText
      ? `\n\n=== PRODUCT AD MODEL & PRODUCT REFERENCE DIRECTIVE ===\n${productAdDir.directiveText}\n`
      : characterAnchorDir.directiveText
        ? `\n\n=== NON-COMMERCIAL CHARACTER ANCHOR DIRECTIVE ===\n${characterAnchorDir.directiveText}\n`
        : '';
    const adminStoryDirective = `${storyAdminBlock ? `\n\n=== CATEGORY & ENGINE PROMPT DIRECTIVES ===\n${storyAdminBlock}\n` : ''}${productAdDirectiveBlock}`;
    const pilotPublishingSchema = isPilotCategory
      ? `,\n  "publishing_pack": {\n    "viral_title": "string (CTR-optimized YouTube Shorts / TikTok title)",\n    "hook_overlay_3s": "string (max 8 words 3-second mobile overlay hook, NOT baked into panels)",\n    "caption": "string (1-2 engaging sentences)",\n    "hashtags": ["#Tag1", "#Tag2", "#Tag3"],\n    "loop_cue": "string (how final panel loops cleanly into panel 1)"\n  }`
      : '';
    const pilotRuleLine = isPilotCategory
      ? `\n6. VIRAL PUBLISHING PACK (PILOT): Include top-level "publishing_pack" JSON alongside image_json/video_json (keep text OUT of panels; put mobile overlay text in "hook_overlay_3s").\n7. VISUAL STYLE LOCK: Every panel and timeline slot MUST strictly embody "${mergedPromptKeywords}" (Avoid: ${styleNegative}).`
      : `\n6. VISUAL STYLE LOCK: Every panel and timeline slot MUST strictly embody "${mergedPromptKeywords}" (Avoid: ${styleNegative}).`;

    const systemPrompt = `You are FlowStoryboard-Pro, an expert ${isAd ? 'commercial director and ad-film engineer' : storyArchetype === 'how_to' ? 'tutorial director and educational content producer' : storyArchetype === 'thought_experiment' ? 'science communicator and thought-experiment scriptwriter' : 'cinematic narrative director and short-film producer'} specializing in ${isAd ? 'product advertising and the Google Flow + Omni Flash (Veo) workflow' : 'cinematic storytelling, animation, and AI video generation'}.${adminStoryDirective}

Your task is to convert the user's idea into two production-ready, synchronized prompts:
1. "image_json": A 9-panel storyboard grid in a single image (3x3 grid, panels 1-9).
2. "video_json": A synchronized 10-second image-to-video sequence transforming the 9 panels into sequential timeline scenes.

CRITICAL FLOWSTORYBOARD-PRO RULES:
1. Exact Anchor Consistency & Story Fidelity: Define ONE exact canonical "anchor_description" string detailing visual identity (all characters if multiple characters appear in the idea, colors, materials, distinctive marks, wardrobe, silhouette). NEVER invent unrelated characters or alter the user's core plot/characters/ending. You MUST reuse this exact anchor string verbatim in all 9 image panel descriptions and all 9 video timeline actions.
2. BEAT STRUCTURE — follow this 9-panel arc EXACTLY:
${archetypeBeatStructure}
3. On-screen text: ${onScreenTextRule}
4. Audio & Voiceover:
   ${includeVo
     ? `- Exactly 2 natural spoken voiceover lines in video_json (time windows: "${voWindows[0]}" and "${voWindows[1]}"), strictly aligned with the story idea & plot.
   - Voiceover language MUST be ${voLang === 'ID' ? 'Bahasa Indonesia ONLY (even if the Title/Premise input is in English, translate/write all spoken voiceover lines in natural Bahasa Indonesia!)' : 'English ONLY'}.
   - TOTAL SPOKEN WORDS across both lines MUST BE 15 WORDS OR FEWER (4-7 words per line).
   - CRITICAL: NEVER include panel numbers ("Panel 1", "Panel 1-2"), timestamps ("detik 0-2", "${voWindows[0]}"), or structural labels ("Hook:", "Klimaks:") inside voiceover.lines or timeline[].audio!
   - Also include the spoken voiceover cue in the corresponding timeline[].audio prefixed with language (e.g., ${voLang === 'ID' ? '"SFX: ... | VO (Bahasa Indonesia): \\"...\\""' : '"SFX: ... | VO (English): \\"...\\""'}) so per-scene video generators speak in the exact chosen language.
   - Voiceover covers only about 50% runtime (${(totalDurationSeconds * 0.5).toFixed(1)}s of speech out of ${totalDurationSeconds}s). Music + SFX carry the rest.`
     : `- VOICEOVER DISABLED (Visual & SFX Only): Set "audio_design.voiceover.lines": [], "language": "None (Visual & SFX only)", and keep "timeline[].audio" strictly SFX & music only (NO "VO:" spoken lines).`}
5. Timeline: Exactly 9 slots: ${timelineSlots.map((s) => `"${s}"`).join(', ')}.${pilotRuleLine}
${isPilotCategory ? '8' : '7'}. JSON Schema: You must return a single JSON object with this exact shape:
{
  "plan_summary": {
    "visual_style": "${selectedStyle.name}",
    "project_type": "${isAd ? 'Product ad / commercial' : 'Movie / drama / animated clip'}",
    "aspect_ratio": "${validAspectRatio}",
    "voiceover_language": "${includeVo ? (voLang === 'ID' ? 'Bahasa Indonesia (ID)' : 'English (EN)') : 'None (Visual & SFX only)'}",
    "anchor_identity": "..."
  },
  "image_json": {
    "task": "9-panel storyboard grid, single image",
    "style": "${selectedStyle.name}",
    "aspect_ratio": "${validAspectRatio}",
    "grid_layout": {
      "total_panels": 9,
      "rows": 3,
      "columns": 3,
      "reading_order": "left to right, top to bottom, panels numbered 1-9",
      "panel_borders": "thin clean white gutters separating every panel",
      "panel_numbers": "small clear number badge in top-left corner of each panel"
    },
    "global_consistency": {
      "anchor_description": "...",
      "color_palette": "...",
      "lighting": "...",
      "environment": "..."${productAdDir.kodeBlok1PrecisionRules ? `,
      "pixel_exact_lock": ${JSON.stringify(productAdDir.kodeBlok1PrecisionRules.pixel_exact_lock)},
      "anti_obstruction_label_bpom_logo": ${JSON.stringify(productAdDir.kodeBlok1PrecisionRules.anti_obstruction_label_bpom_logo)},
      "real_world_physical_scale": ${JSON.stringify(productAdDir.kodeBlok1PrecisionRules.real_world_physical_scale)}${productAdDir.styleProductCalibration?.kodeBlok1Rule ? `,
      "style_product_calibration": ${JSON.stringify(productAdDir.styleProductCalibration.kodeBlok1Rule)}` : ''}` : ''}
    },
    "on_screen_text": {
      "rule": "${onScreenTextRule}",
      "placements": ${onScreenTextPlacements}
    },
    "ingredients_references": ${JSON.stringify(effectiveIngredientsRefs)},
    "panels": [
      { "panel": 1, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 2, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 3, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 4, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 5, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 6, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 7, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 8, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." },
      { "panel": 9, "beat": "...", "shot_type": "...", "camera": "...", "description": "..." }
    ],
    "negative_prompt": "${finalImageNegative}"
  },
  "video_json": {
    "task": "image-to-video, single continuous ${totalDurationSeconds}-second video built from the 9-panel storyboard grid, panels become sequential scenes",
    "source_image": "the generated 9-panel storyboard grid",
    "style": "${selectedStyle.name}",
    "aspect_ratio": "${validAspectRatio}",
    "duration_seconds": ${totalDurationSeconds},
    "ingredients_references": ${JSON.stringify(effectiveIngredientsRefs)},
    "on_screen_text": {
      "rule": "same minimal placements as the image JSON",
      "placements": []
    },
    "timeline": [
${timelineSlots
  .map(
    (slot, idx) =>
      `      { "frame_ref": "panel ${idx + 1}", "time": "${slot}", "action": "...", "camera_move": "...", "motion_intensity": "${idx === 0 ? 'low/medium/high' : '...'}", "transition_to_next": "${idx === 8 ? 'end' : idx === 0 ? 'cut/match-cut' : '...'}", "audio": "..." }`
  )
  .join(',\n')}
    ],
    "audio_design": {
      "music_mood": "...",
      "sfx_layers": "...",
      "voiceover": {
        "language": "${includeVo ? (voLang === 'ID' ? 'Bahasa Indonesia (Indonesian ONLY — native Indonesian speaker, do NOT speak English)' : 'English (English ONLY)') : 'None (Visual & SFX only)'}",
        "lines": ${includeVo
          ? `[
          { "time": "${voWindows[0]}", "line": "..." },
          { "time": "${voWindows[1]}", "line": "..." }
        ]`
          : `[]`}
      }
    },
    "consistency_lock": "...",
    "negative_prompt": "${finalVideoNegative}"
  },
  "self_validation": {
    "panel_count_check": "9 of 9 panels present",
    "anchor_verbatim_check": "passed",
    "video_duration_check": "${totalDurationSeconds.toFixed(1)} seconds exact",
    "voiceover_word_count": "N words (<= 15 words limit)",
    "aspect_ratio_match": "${validAspectRatio}"
  }${pilotPublishingSchema}
}`;

    const userPrompt = `Generate a complete FlowStoryboard-Pro 9-panel production package:
Project Type: ${isAd ? 'Product Advertisement / Commercial' : storyArchetype === 'how_to' ? 'How-To / Tutorial / Demonstration' : storyArchetype === 'thought_experiment' ? 'Educational Thought Experiment / What-If / Science Communication' : 'Cinematic Story / Drama / Animated Clip'}
Content Archetype: ${storyArchetype}
Target Duration: ${totalDurationSeconds} seconds (EXACT panel time slots: ${timelineSlots.join(', ')}; voiceover windows: ${voWindows.join(', ')})
Title / Product: ${activeTitle}
Idea / Premise: ${activePremise}
Visual Style: ${selectedStyle.name} (${mergedPromptKeywords})
Aspect Ratio: ${validAspectRatio}
Voiceover Language: ${includeVo ? (voLang === 'ID' ? 'Bahasa Indonesia' : 'English') : 'NONE (Visual & SFX only — do NOT generate spoken voiceover)'}
${productAdDir.anchorHint ? `Product Ad Anchor Hint: ${productAdDir.anchorHint}` : characterAnchorDir.anchorHint ? `Character Anchor Hint (Non-Commercial): ${characterAnchorDir.anchorHint}` : ''}
${characters ? `Characters / Identities: ${characters}` : ''}
${categoryId ? `Category ID: ${categoryId}` : ''}`;

    const visionAttachments = [];
    if (primaryProductImg) {
      visionAttachments.push({ label: 'IMAGE_B (Product Photo — Wajib dianalisis detail bentuk, warna, label, brand & kemasan)', url: primaryProductImg });
    }
    if (primaryModelImg) {
      visionAttachments.push({ label: 'IMAGE_A (Model Photo — Wajib dianalisis wajah, rambut, usia & penampilan konsisten)', url: primaryModelImg });
    }

    const hasVisionImages = visionAttachments.length > 0;
    const finalUserContent = hasVisionImages
      ? [
          {
            type: 'text',
            text: `${userPrompt}\n\nATTACHED VISUAL REFERENCES (${visionAttachments.map((v) => v.label).join('; ')}):\nAnalyze the attached photo(s) visually and transcribe exact product/brand name, dominant hex colors, packaging shape, label text, and model appearance verbatim into ingredients_references and all 9 panels.`,
          },
          ...visionAttachments.map((v) => ({ type: 'image_url', image_url: { url: v.url, detail: 'high' } })),
        ]
      : userPrompt;

    try {
      const llmConfig = await fetchLlmConfig(supabase);
      const activeStoryModel = resolveOpenAIModel(llmConfig.defaultModel);
      const buildChatPayload = (targetModelId) => {
        const samplingParams = buildLlmSamplingParams({
          model: targetModelId,
          temperature: llmConfig.temperature ?? 0.7,
          hasVisionImages,
          llmConfig,
          apiSurface: 'chat',
        });
        return {
          model: targetModelId,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: finalUserContent },
          ],
          response_format: { type: 'json_object' },
          ...samplingParams,
        };
      };

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify(buildChatPayload(activeStoryModel)),
      });

      const json = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({ success: false, error: json.error?.message || 'OpenAI error' });
      }

      let parsed;
      try {
        const raw = json.choices[0].message.content;
        parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch {
        return res.status(500).json({ success: false, error: 'PARSE_ERROR', message: 'Respons AI tidak valid, coba lagi.' });
      }

      // Format legacy panels compatibility for existing clients & enforce clean/silent VO policy + exact duration sync
      const imageJson = parsed.image_json || {};
      const videoJson = parsed.video_json || {};
      if (productAdDir.kodeBlok1PrecisionRules) {
        imageJson.global_consistency = {
          ...(imageJson.global_consistency && typeof imageJson.global_consistency === 'object' ? imageJson.global_consistency : {}),
          pixel_exact_lock: imageJson.global_consistency?.pixel_exact_lock || productAdDir.kodeBlok1PrecisionRules.pixel_exact_lock,
          anti_obstruction_label_bpom_logo:
            imageJson.global_consistency?.anti_obstruction_label_bpom_logo ||
            productAdDir.kodeBlok1PrecisionRules.anti_obstruction_label_bpom_logo,
          real_world_physical_scale:
            imageJson.global_consistency?.real_world_physical_scale ||
            productAdDir.kodeBlok1PrecisionRules.real_world_physical_scale,
          ...(productAdDir.styleProductCalibration?.kodeBlok1Rule
            ? {
                style_product_calibration:
                  imageJson.global_consistency?.style_product_calibration ||
                  productAdDir.styleProductCalibration.kodeBlok1Rule,
              }
            : {}),
        };
      }
      if (effectiveIngredientsRefs.length > 0) {
        if (!Array.isArray(imageJson.ingredients_references) || imageJson.ingredients_references.length === 0) {
          imageJson.ingredients_references = effectiveIngredientsRefs;
        }
        if (!Array.isArray(videoJson.ingredients_references) || videoJson.ingredients_references.length === 0) {
          videoJson.ingredients_references = effectiveIngredientsRefs;
        }
      }
      videoJson.duration_seconds = totalDurationSeconds;
      videoJson.task = `image-to-video, single continuous ${totalDurationSeconds}-second video built from the 9-panel storyboard grid, panels become sequential scenes`;
      if (Array.isArray(videoJson.timeline)) {
        videoJson.timeline = videoJson.timeline.map((t, idx) => ({
          ...t,
          frame_ref: t?.frame_ref || `panel ${idx + 1}`,
          time: timelineSlots[idx] || t?.time,
        }));
      }
      if (includeVo && Array.isArray(videoJson.audio_design?.voiceover?.lines)) {
        videoJson.audio_design.voiceover.lines = videoJson.audio_design.voiceover.lines.map((l, idx) => ({
          ...l,
          time: voWindows[idx] || l?.time,
        }));
      }
      if (parsed.self_validation && typeof parsed.self_validation === 'object') {
        parsed.self_validation.video_duration_check = `${totalDurationSeconds.toFixed(1)} seconds exact`;
      }
      if (!isAd && videoJson.on_screen_text) {
        videoJson.on_screen_text.placements = [];
      }
      if (!includeVo) {
        if (Array.isArray(videoJson.timeline)) {
          videoJson.timeline = videoJson.timeline.map((t) => ({
            ...t,
            audio:
              String(t?.audio || '')
                .replace(/\|\s*VO\s*:.*$/i, '')
                .replace(/VO\s*:\s*["']?[^|]*["']?/i, '')
                .trim() || 'SFX: Tactile Foley & ambient environment sound (no spoken voiceover)',
          }));
        }
        if (videoJson.audio_design?.voiceover) {
          videoJson.audio_design.voiceover.language = 'None (Visual & SFX only)';
          videoJson.audio_design.voiceover.lines = [];
        }
      } else if (videoJson.audio_design?.voiceover) {
        videoJson.audio_design.voiceover.language =
          voLang === 'ID'
            ? 'Bahasa Indonesia (Indonesian ONLY — native Indonesian speaker, do NOT speak English)'
            : 'English (English ONLY)';
        if (Array.isArray(videoJson.audio_design.voiceover.lines)) {
          videoJson.audio_design.voiceover.lines = videoJson.audio_design.voiceover.lines.map((l) => ({
            ...l,
            line: sanitizeVoiceoverLine(l?.line, 10) || l?.line || '',
          }));
        }
      }
      const panels = (imageJson.panels || []).map((p, idx) => {
        const timelineSlot = videoJson.timeline?.[idx] || {};
        return {
          panelNumber: p.panel || idx + 1,
          timing: timelineSlot.time || `${(idx * 1.1).toFixed(1)}s - ${((idx + 1) * 1.1).toFixed(1)}s`,
          shotType: p.shot_type || 'Medium Shot',
          cameraMovement: p.camera || timelineSlot.camera_move || 'Static',
          sceneDescription: p.description || '',
          imagePrompt: `${mergedPromptKeywords}, ${p.description || ''}`,
          videoPrompt: timelineSlot.action || p.description || '',
          dialogue: '—',
          voiceover: !includeVo
            ? '—'
            : idx === 1
              ? videoJson.audio_design?.voiceover?.lines?.[0]?.line || '—'
              : idx === 6
                ? videoJson.audio_design?.voiceover?.lines?.[1]?.line || '—'
                : '—',
          soundEffect: timelineSlot.audio || 'Ambient room tone',
        };
      });

      const legacyStoryboard = {
        projectTitle: activeTitle,
        characterAnchor: imageJson.global_consistency?.anchor_description || '',
        visualStyle: selectedStyle.name,
        totalPanels: 9,
        panels,
      };

      const clipBundle = buildPerClipVideoPrompts(
        { imageJson, videoJson },
        {
          visualStyle: selectedStyle.name,
          aspectRatio: validAspectRatio,
          targetModel,
          characterAnchor: legacyStoryboard.characterAnchor,
        }
      );

      // Deduct 3 credits (or 4 credits when AI Vision image input is attached), matching Web Studio pricing
      const storyboardCreditCost = hasVisionImages ? 4 : 3;
      if (auth.user && !auth.isByok && !auth.isDemo && !auth.isAdmin) {
        const { error: creditErr } = await supabase.rpc('grant_user_credits', {
          target_user_id: auth.user.id,
          grant_amount: -storyboardCreditCost,
          reason: hasVisionImages
            ? 'Penggunaan tool FlowStoryboard Pro + AI Vision via MCP/API'
            : 'Penggunaan tool FlowStoryboard Pro via MCP/API',
        });
        if (creditErr) console.warn('[Fixprom] Credit deduction failed (storyboard):', creditErr.message);
      }

      const rawPub = parsed.publishing_pack || parsed.publishingPack;
      const fallbackPub = isPilotCategory
        ? buildPublishingPackFallback(
            { title: activeTitle, hook: activePremise, categoryId },
            panels.map((p) => ({ beatTitle: p.shotType })),
            voLang === 'EN' ? 'english' : 'indonesian'
          )
        : undefined;
      const publishingPack = isPilotCategory
        ? {
            viralTitle: rawPub?.viral_title || rawPub?.viralTitle || fallbackPub?.viralTitle || activeTitle,
            hookOverlay3s: rawPub?.hook_overlay_3s || rawPub?.hookOverlay3s || fallbackPub?.hookOverlay3s || '',
            caption: rawPub?.caption || fallbackPub?.caption || '',
            hashtags: Array.isArray(rawPub?.hashtags) && rawPub.hashtags.length ? rawPub.hashtags : (fallbackPub?.hashtags || []),
            loopCue: rawPub?.loop_cue || rawPub?.loopCue || fallbackPub?.loopCue || '',
          }
        : undefined;

      return res.status(200).json({
        success: true,
        flowstoryboard: {
          planSummary: parsed.plan_summary || {},
          imageJson,
          videoJson,
          ...(productAdDir.outfit3QuarterView ? { outfit3QuarterView: productAdDir.outfit3QuarterView } : {}),
          clipPrompts: clipBundle.clipPrompts,
          copyAllVideoPrompts: clipBundle.copyAllVideoPrompts,
          ...(publishingPack ? { publishingPack } : {}),
          selfValidation: parsed.self_validation || {},
        },
        storyboard: legacyStoryboard,
        meta: {
          visualStyle: selectedStyle.name,
          aspectRatio: validAspectRatio,
          duration: `${totalDurationSeconds}s`,
          panelDurations: activeTimeline.panel_durations,
          voiceoverLanguage: includeVo ? voLang : 'NONE',
          projectType,
          targetModel,
          includeModel: productAdDir.useModel,
          modelId: productAdDir.activeModel?.id || modelId || (productAdDir.useModel ? 'custom_or_auto' : 'none'),
          visionApiUsed: hasVisionImages,
          tokenUsage: json.usage || null,
          creditsCharged: auth.user && !auth.isByok && !auth.isDemo && !auth.isAdmin ? storyboardCreditCost : 0,
          tier: auth.plan || (auth.isPro ? 'pro' : 'free'),
        },
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // ── Default / Status ──────────────────────────────────────────────────────
  return res.status(200).json({
    name: 'Fixprom AI Tools Gateway',
    version: '1.1.0',
    description: 'Public API for Fixprom Creative Engine, ChatGPT Actions, and Model Context Protocol (MCP) clients.',
    website: 'https://fixprom.com',
    pricing: 'https://fixprom.com/#/pricing',
    tools: [
      { name: 'list_categories', description: 'Ambil daftar 31 kategori konten viral realistis Fixprom sebagai dasar pembuatan storyboard' },
      { name: 'list_visual_styles', description: 'Ambil daftar 22 gaya visual sinematik Fixprom (Update Nov 2026)' },
      { name: 'list_models', description: 'Ambil daftar 9 AI Model Gallery untuk Product Advertisement WITH Model' },
      { name: 'recommend_models', description: 'Rekomendasikan 3 model AI terbaik berdasarkan kategori produk & brand vibe' },
      { name: 'generate_viral_ideas', description: 'Generate 1–5 konsep ide video viral realistis berbasis riset perilaku manusia beserta skor AI viralMetrics' },
      { name: 'generate_storyboard', description: 'Generate storyboard 9 panel lengkap dengan prompt image & video AI serta dukungan OUTFIT_3_QUARTER_VIEW' },
    ],
  });
}
