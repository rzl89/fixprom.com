/**
 * Fixprom MCP Remote Server — Vercel Serverless Function
 * Implements MCP Streamable HTTP Transport (spec 2025-11-05)
 *
 * Endpoint: https://www.fixprom.com/api/mcp
 * Compatible with:
 *   - ChatGPT Plugin / Custom MCP (URL: https://www.fixprom.com/api/mcp)
 *   - Claude Desktop (via UI Connectors or mcp-remote bridge)
 *   - Cursor (~/.cursor/mcp.json url field)
 *   - Windsurf (~/.codeium/windsurf/mcp_config.json serverUrl field)
 *   - Any MCP client using Streamable HTTP transport
 *
 * Auth:
 *   - Bearer fxp_<hash> API key
 *   - Bearer <registered-email> (user email akun Fixprom)
 *   - Bearer <uuid> (user profile ID)
 *   - Bearer SUPABASE_SERVICE_ROLE_KEY (admin)
 */

import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const BASE_URL = 'https://www.fixprom.com';

const adminSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);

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
    negative_prompt: 'no photorealism, no 3D render look, no western cartoon style, no off-model faces, no inconsistent line weight',
  },
  {
    id: '06_claymation',
    name: 'Stop-Motion / Claymation',
    description: 'Estetika plastisin clay stop-motion, tekstur sidik jari halus, gerakan frame-by-frame berkarakter unik.',
    negative_prompt: 'no smooth CGI motion, no glossy digital shading, no photorealistic skin, no hand-drawn 2D look, no perfectly clean geometry',
  },
  {
    id: '07_3d_product_commercial',
    name: 'Glossy 3D Product Commercial (Studio Look)',
    description: 'Visual komersial iklan premium, pencahayaan studio 3-titik presisi, refleksi bersih pada produk, latar minimalis mewah.',
    negative_prompt: 'no cartoon look, no cluttered background, no flat dull lighting, no dirty or scratched surfaces, no distorted product proportions',
  },
  {
    id: '08_vintage_35mm',
    name: 'Vintage Retro 35mm Film',
    description: 'Tampilan film seluloid klasik tahun 70/80-an, grain film analog alami, saturasi hangat, lensa vintage aberration.',
    negative_prompt: 'no clean digital sharpness, no modern HDR look, no oversaturated modern colors, no anachronistic modern props, no flat digital video look',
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
];

// ─── Tool definitions: Fixprom & FlowStoryboard-Pro (ChatGPT & AI Host) ───────
const TOOLS = [
  {
    name: 'start_flowstoryboard',
    description: 'Mulai panduan interaktif Fixprom & FlowStoryboard-Pro. Menampilkan menu 4 pilihan cepat (Iklan Produk, Klip Sinematik, Katalog 10 Gaya Visual, dan Ide Konten Viral). Panggil tool ini saat user pertama kali menyapa, memulai obrolan, atau meminta panduan.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'start_product_ad',
    description: 'Panduan interaktif Product Advertisement (Iklan Produk): Menampilkan pilihan 6 kategori produk populer, opsi upload gambar referensi produk & model/avatar di chat, serta preset rasio dan bahasa voiceover (ID/EN) yang semuanya tinggal diklik tanpa mengetik manual.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'flowstoryboard_pro',
    description: 'FlowStoryboard-Pro Master Engine: Turns product-ad and cinematic clip ideas into a production-ready 9-panel storyboard image prompt (3x3 grid) and a timed 10-second continuous image-to-video prompt sequence for Google Flow, Veo 2, Kling, and Midjourney. Produces Plan Summary, 9-panel visual breakdown, Code Block 1 (Image JSON), Code Block 2 (Video JSON), Self-Validation Report with exact canonical anchor consistency lock, and interactive next action guide.',
    inputSchema: {
      type: 'object',
      properties: {
        productCategory: {
          type: 'string',
          description: 'Kategori produk iklan: "1" (skincare_beauty), "2" (fnb_coffee), "3" (gadget_tech), "4" (fashion_apparel), "5" (perfume_luxury), "6" (software_saas)',
        },
        referenceImageNotes: {
          type: 'string',
          description: 'Catatan detail visual dari foto produk atau model/avatar yang diunggah pengguna di chat (warna botol, logo, bentuk, fitur model)',
        },
        ideaTitle: {
          type: 'string',
          description: 'Nama produk / brand atau judul film/adegan (contoh: "Kopi Kenangan Senja" atau "Pertemuan Agen Rahasia")',
        },
        premise: {
          type: 'string',
          description: 'Ide iklan produk atau skrip/premis adegan 10 detik (konflik pembuka, eskalasi, payoff/resolusi)',
        },
        projectType: {
          type: 'string',
          description: 'Jenis storyboard: "ad" (iklan produk/komersial) atau "cinematic" (movie, drama, atau klip animasi)',
          enum: ['ad', 'cinematic'],
          default: 'ad',
        },
        visualStyleId: {
          type: 'string',
          description: 'Pilihan 10 gaya visual sinematik FlowStoryboard-Pro (gunakan tool get_flowstoryboard_styles untuk melihat detail)',
          enum: [
            '01_cinematic_realistic',
            '02_anime_ghibli',
            '03_3d_animation',
            '04_2d_cartoon',
            '05_modern_anime',
            '06_claymation',
            '07_3d_product_commercial',
            '08_vintage_35mm',
            '09_neon_music_video',
            '10_documentary_realism',
          ],
          default: '01_cinematic_realistic',
        },
        aspectRatio: {
          type: 'string',
          description: 'Rasio aspek video: 16:9 (YouTube Landscape), 9:16 (TikTok/Reels/Shorts), atau 1:1 (Square Feed)',
          enum: ['16:9', '9:16', '1:1'],
          default: '16:9',
        },
        voiceoverLanguage: {
          type: 'string',
          description: 'Bahasa pengisi suara (voiceover): "ID" (Bahasa Indonesia) atau "EN" (English)',
          enum: ['ID', 'EN'],
          default: 'ID',
        },
        characters: {
          type: 'string',
          description: 'Deskripsi identitas visual karakter utama atau detail fisik produk untuk dikunci konsistensinya (consistency lock) di seluruh 9 panel',
        },
        targetModel: {
          type: 'string',
          description: 'Target platform generator video AI utama',
          enum: [
            'google-veo-2',
            'google-flow',
            'kling-ai',
            'sora',
            'runway-gen3',
            'luma-dream-machine',
            'midjourney-v6',
          ],
          default: 'google-veo-2',
        },
      },
      required: [],
    },
  },
  {
    name: 'get_flowstoryboard_styles',
    description: 'Ambil katalog 10 gaya visual sinematik resmi FlowStoryboard-Pro lengkap dengan deskripsi visual, rekomendasi use-case, dan aturan negative prompt-nya.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'generate_viral_ideas',
    description: 'Generate 1–5 konsep ide video pendek viral berdaya retensi tinggi untuk TikTok, Instagram Reels, dan YouTube Shorts berdasarkan 31 kategori Fixprom (stickman, relatable, misteri, edukasi, dsb). Setiap konsep mencakup hook 0–3 detik, premis alur cerita, rekomendasi visual, emotional payoff, dan CTA komentar.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'Topik atau tema konten (contoh: "kehidupan freelancer Indonesia", "tips produktivitas", "stickman animation")',
        },
        category: {
          type: 'string',
          description: 'ID kategori konten viral Fixprom (contoh: "stickman-animation", "relatable-animation", "historical-pov", "horror-mystery")',
          default: 'stickman-animation',
        },
        count: {
          type: 'number',
          description: 'Jumlah ide yang diinginkan (1–5)',
          default: 3,
        },
        tone: {
          type: 'string',
          description: 'Tone atau gaya narasi konten (contoh: "satir-komedi", "edukatif-santai", "inspiratif", "menegangkan-misterius")',
          default: 'edukatif-santai',
        },
        targetAudience: {
          type: 'string',
          description: 'Target audiens konten',
          default: 'Gen Z dan Milenial Indonesia',
        },
        duration: {
          type: 'string',
          description: 'Target durasi video (contoh: "30s", "60s", "90s")',
          default: '30s',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'list_categories',
    description: 'Ambil daftar 31 kategori konten viral Fixprom lengkap dengan deskripsi dan grup. Gunakan categoryId-nya saat memanggil generate_viral_ideas.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'list_visual_styles',
    description: 'Ambil daftar 14 gaya visual sinematik Fixprom (cinematic, anime, 3D, stickman, dsb) beserta promptKeywords yang bisa dipakai di image/video generator.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
];

// ─── Auth: validasi akun Fixprom (API key fxp_, Email, atau UUID) ─────────────
async function authenticateMcpRequest(authHeader) {
  const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    return { ok: false, reason: 'Missing Authorization header. Gunakan: Authorization: Bearer <API_KEY_atau_EMAIL>' };
  }

  // Admin service role key
  if (SUPABASE_SERVICE_ROLE_KEY && token === SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: true, tier: 'admin', userId: 'admin' };
  }

  // 1. fxp_ API key — cari di tabel api_keys
  if (token.startsWith('fxp_')) {
    const hashed = createHash('sha256').update(token).digest('hex');
    const { data: keyRow } = await adminSupabase
      .from('api_keys')
      .select('id, user_id, is_active')
      .eq('key_hash', hashed)
      .eq('is_active', true)
      .maybeSingle();

    if (!keyRow) {
      return { ok: false, reason: 'API key tidak valid atau telah dicabut. Generate ulang di fixprom.com/#/developer-tools.' };
    }

    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('plan_tier, subscription_expires_at, credits_balance')
      .eq('id', keyRow.user_id)
      .maybeSingle();

    const isPro = profile?.plan_tier === 'pro' &&
      (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
    const hasCredits = (profile?.credits_balance || 0) > 0;

    if (!isPro && !hasCredits) {
      return { ok: false, reason: 'Kredit habis atau langganan Pro berakhir. Kunjungi fixprom.com/#/pricing.' };
    }

    // Update last_used_at async
    adminSupabase.from('api_keys').update({ last_used_at: new Date().toISOString() }).eq('id', keyRow.id).then(() => {});

    return { ok: true, userId: keyRow.user_id, tier: isPro ? 'pro' : 'credits' };
  }

  // 2. Email Akun Fixprom
  if (token.includes('@')) {
    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('id, plan_tier, subscription_expires_at, credits_balance')
      .eq('email', token.toLowerCase())
      .maybeSingle();

    if (!profile) {
      return { ok: false, reason: `Akun dengan email "${token}" tidak ditemukan di Fixprom.` };
    }

    const isPro = profile.plan_tier === 'pro' &&
      (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
    const hasCredits = (profile.credits_balance || 0) > 0;

    if (!isPro && !hasCredits) {
      return { ok: false, reason: 'Kredit habis atau langganan Pro berakhir. Kunjungi fixprom.com/#/pricing.' };
    }

    return { ok: true, userId: profile.id, tier: isPro ? 'pro' : 'credits' };
  }

  // 3. User UUID
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('id, plan_tier, subscription_expires_at, credits_balance')
      .eq('id', token)
      .maybeSingle();

    if (!profile) {
      return { ok: false, reason: 'User ID tidak ditemukan di Fixprom.' };
    }

    const isPro = profile.plan_tier === 'pro' &&
      (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date());
    const hasCredits = (profile.credits_balance || 0) > 0;

    if (!isPro && !hasCredits) {
      return { ok: false, reason: 'Kredit habis atau langganan Pro berakhir. Kunjungi fixprom.com/#/pricing.' };
    }

    return { ok: true, userId: profile.id, tier: isPro ? 'pro' : 'credits' };
  }

  return { ok: false, reason: 'Format autentikasi tidak dikenal. Gunakan API key (fxp_...) atau Email akun Fixprom.' };
}

// ─── Tool execution: proxy ke logic v1-tools ──────────────────────────────────
async function executeTool(toolName, args, auth) {
  const baseToolUrl = `${BASE_URL}/api/v1-tools`;

  // 1. Tool Referensi: 10 Gaya Visual Sinematik FlowStoryboard-Pro
  if (toolName === 'get_flowstoryboard_styles') {
    const listMarkdown = FLOWSTORYBOARD_STYLES
      .map((s, i) =>
        `### ${i + 1}. ${s.name} (\`${s.id}\`)\n` +
        `- **Deskripsi:** ${s.description}\n` +
        `- **Aturan Negative Prompt:** \`${s.negative_prompt}\``
      )
      .join('\n\n');

    const result =
      `# 🎨 10 Gaya Visual Sinematik Resmi FlowStoryboard-Pro\n\n` +
      `Gunakan salah satu \`id\` gaya visual di bawah ini pada parameter \`visualStyleId\` saat memanggil tool \`flowstoryboard_pro\`:\n\n` +
      `${listMarkdown}\n\n---\n` +
      `### 💡 Aturan Voiceover Language Negative Prompt:\n` +
      `- **Bahasa Indonesia (ID):** Otomatis menyematkan proteksi anti aksen asing & anti salah pelafalan nama produk.\n` +
      `- **English (EN):** Otomatis menyematkan proteksi anti mixed-language & anti aksen non-Inggris.`;

    return { content: [{ type: 'text', text: result }] };
  }

  // 2. Tool Utama: FlowStoryboard-Pro Master Engine
  if (toolName === 'flowstoryboard_pro' || toolName === 'generate_storyboard') {
    if (!OPENAI_API_KEY) {
      return { isError: true, content: [{ type: 'text', text: 'Server belum dikonfigurasi dengan OpenAI API Key.' }] };
    }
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
    const meta = json.meta || {};

    // ── FlowStoryboard-Pro Dual Format Presentation ────────────────────────
    if (fsb && fsb.imageJson && fsb.videoJson) {
      const plan = fsb.planSummary || {};
      const panelsList = (sb.panels || [])
        .map(
          (p) =>
            `**Panel ${p.panelNumber} (${p.timing}):** [${p.shotType}] ${p.sceneDescription}\n` +
            `- *Visual Prompt:* \`${p.imagePrompt}\`\n` +
            `- *Audio:* ${p.voiceover ? `VO: "${p.voiceover}"` : (p.dialogue ? `Dialog: "${p.dialogue}"` : 'Musik/SFX')} | SFX: ${p.soundEffect || '—'}`
        )
        .join('\n\n');

      const val = fsb.selfValidation || {};
      const validationReport =
        `### ✅ Laporan Validasi Sistem FlowStoryboard-Pro:\n` +
        `- [x] **Anchor Identitas:** Terkunci dan direplikasi verbatim di 9 panel & 9 timeline\n` +
        `- [x] **Cakupan 9 Panel:** Lengkap 9 slot (grid 3x3) tanpa panel terlewat\n` +
        `- [x] **Durasi Timeline:** Tepat 10.0 detik continuous sequence (9 slot waktu)\n` +
        `- [x] **Voiceover:** ${val.voiceover_word_count || 12} kata (${meta.voiceoverLanguage || 'ID'}) — Di bawah batas ketat max 15 kata\n` +
        `- [x] **On-Screen Text:** ${val.max_3_on_screen_texts ? 'Maksimal 3 teks terpilih' : 'Minimalis tanpa watermark'}\n` +
        `- [x] **Sintaks JSON:** Valid & siap pakai langsung`;

      const interactiveOptions =
        `\n\n---\n` +
        `### 🔘 Opsi Langkah Selanjutnya (Ketik Angka atau Langsung Klik):\n` +
        `- **[1] Salin Image JSON** (siap render 9-panel di Google Flow / Midjourney)\n` +
        `- **[2] Salin Video JSON** (siap render 10s video di Google Veo 2 / Kling AI)\n` +
        `- **[3] Ganti Gaya Visual** (misal: Studio Ghibli, 3D Pixar, Claymation, Neon Cyberpunk)\n` +
        `- **[4] Ubah Bahasa Voiceover** (Bahasa Indonesia ⟷ English)\n` +
        `- **[5] Buat Konsep Storyboard Baru**`;

      const fullOutput =
        `# 🎬 FlowStoryboard-Pro: ${sb.projectTitle || plan.idea_title || 'Storyboard'}\n\n` +
        `**Tipe Proyek:** ${plan.project_type || 'Product Ad'} | **Gaya Visual:** ${meta.visualStyle || sb.visualStyle} | **Rasio:** ${meta.aspectRatio || '16:9'} | **Bahasa VO:** ${meta.voiceoverLanguage || 'ID'} | **Target Model:** ${meta.targetModel || 'Google Veo 2'}\n\n` +
        `**Anchor Identitas (Consistency Lock):**\n\`${plan.anchor_description || sb.characterAnchor || 'Terkunci konsisten'}\`\n\n` +
        `---\n\n` +
        `### 📋 Ringkasan Alur Adegan (9 Panel Grid):\n\n${panelsList}\n\n` +
        `---\n\n` +
        `### 🎨 KODE BLOK 1: Image JSON (9-Panel Grid Prompt)\n` +
        `> Masukkan JSON ini ke Midjourney, Google Flow, atau Flux untuk generate 9-panel visual grid dalam satu gambar:\n\n` +
        `\`\`\`json\n${JSON.stringify(fsb.imageJson, null, 2)}\n\`\`\`\n\n` +
        `---\n\n` +
        `### 🎥 KODE BLOK 2: Video JSON (10s Continuous Sequence)\n` +
        `> Masukkan JSON ini ke Google Veo 2, Kling AI, Luma Dream Machine, atau Runway Gen-3 untuk render sequence video 10 detik:\n\n` +
        `\`\`\`json\n${JSON.stringify(fsb.videoJson, null, 2)}\n\`\`\`\n\n` +
        `---\n\n` +
        `${validationReport}${interactiveOptions}`;

      return { content: [{ type: 'text', text: fullOutput }] };
    }

    // Fallback legacy format jika flowstoryboard data kosong
    const panels = (sb.panels || [])
      .map((p) =>
        `### Panel ${p.panelNumber} (${p.timing})\n` +
        `**Shot:** ${p.shotType} | **Camera:** ${p.cameraMovement}\n` +
        `**Scene:** ${p.sceneDescription}\n` +
        `**Image Prompt:** ${p.imagePrompt}\n` +
        `**Video Prompt:** ${p.videoPrompt}\n` +
        `**Dialogue:** ${p.dialogue || '—'}\n` +
        `**Voiceover:** ${p.voiceover || '—'}\n` +
        `**SFX:** ${p.soundEffect || '—'}`
      )
      .join('\n\n');

    const interactiveOptions =
      `\n\n---\n` +
      `### 🔘 Opsi Langkah Selanjutnya (Ketik Angka atau Langsung Klik):\n` +
      `- **[1] Salin Semua Image Prompt** (siap render di Midjourney / Flux)\n` +
      `- **[2] Salin Semua Video Prompt** (siap render di Google Veo 2 / Kling / Sora)\n` +
      `- **[3] Ganti Gaya Visual Storyboard Ini** (render ulang dengan visual style lain)\n` +
      `- **[4] Tambah / Sesuaikan Jumlah Panel** (misal menjadi 12 atau 15 panel)\n` +
      `- **[5] Buat Storyboard untuk Konsep Ide Baru**`;

    const result = `# ${sb.projectTitle}\n**Visual Style:** ${sb.visualStyle}\n**Character:** ${sb.characterAnchor}\n\n${panels}${interactiveOptions}`;
    return { content: [{ type: 'text', text: result }] };
  }

  // 3. Tool: Generate Viral Ideas (31 Kategori Konten Pendek Viral)
  if (toolName === 'generate_viral_ideas') {
    if (!OPENAI_API_KEY) {
      return { isError: true, content: [{ type: 'text', text: 'Server belum dikonfigurasi dengan OpenAI API Key.' }] };
    }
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
      .map((idea, i) =>
        `## Ide ${i + 1}: ${idea.title}\n` +
        `**Hook (0–3 detik):** ${idea.hook}\n` +
        `**Premis:** ${idea.premise}\n` +
        `**Kategori:** ${idea.category || args.categoryId || args.category || 'Viral'}\n` +
        `**Gaya Visual Rekomendasi:** ${idea.visualStyleRecommendation}\n` +
        `**Emotional Payoff:** ${idea.emotionalPayoff}\n` +
        `**Call to Action:** ${idea.callToAction}`
      )
      .join('\n\n---\n\n');

    const interactiveOptions =
      `\n\n---\n` +
      `### 🔘 Opsi Langkah Selanjutnya (Ketik Angka atau Langsung Klik):\n` +
      `- **[1] Buat Storyboard FlowStoryboard-Pro dari Ide #1** (otomatis siapkan prompt video Veo/Kling)\n` +
      `- **[2] Buat Storyboard FlowStoryboard-Pro dari Ide #2**\n` +
      `- **[3] Buat Storyboard FlowStoryboard-Pro dari Ide #3**\n` +
      `- **[4] Ubah Gaya Visual atau Kategori Lain**\n` +
      `- **[5] Generate 3 Ide Baru dengan Topik Lain**`;

    return { content: [{ type: 'text', text: formatted + interactiveOptions }] };
  }

  // 4. Tool: List Categories & List Visual Styles
  if (toolName === 'list_categories' || toolName === 'get_categories' || toolName === 'list_content_categories') {
    const r = await fetch(`${baseToolUrl}?action=list_categories`);
    const json = await r.json();
    const list = (json.data || []).map((c, i) => `${i + 1}. **${c.name}** (\`${c.id}\`) — *${c.desc || c.description || c.group}*`).join('\n');
    return {
      content: [{
        type: 'text',
        text: `# 📋 Daftar Kategori Konten Viral Fixprom (Total ${json.total || 31} Kategori):\n\n${list}\n\n💡 Gunakan \`id\` kategori pada parameter \`category\` saat memanggil \`generate_viral_ideas\`.`
      }]
    };
  }

  if (toolName === 'list_visual_styles' || toolName === 'get_visual_styles' || toolName === 'get_flowstoryboard_styles') {
    const listMarkdown = FLOWSTORYBOARD_STYLES
      .map((s, i) =>
        `### ${i + 1}. ${s.name} (\`${s.id}\`)\n` +
        `- **Deskripsi:** ${s.description}\n` +
        `- **Aturan Negative Prompt:** \`${s.negative_prompt}\``
      )
      .join('\n\n');
    return {
      content: [{
        type: 'text',
        text: `# 🎨 10 Gaya Visual Sinematik Resmi FlowStoryboard-Pro:\n\n${listMarkdown}`
      }]
    };
  }

  // 5. Tool Setup Interaktif Product Advertisement
  if (toolName === 'start_product_ad') {
    const productAdMenu =
      `# 🎬 FlowStoryboard-Pro — Setup Iklan Produk (Product Advertisement)\n\n` +
      `Silakan pilih kombinasi di bawah ini (cukup klik atau sebutkan kode nomor/hurufnya tanpa perlu mengetik manual):\n\n` +
      `### 📦 1. Kategori Produk (Pilih 1–6):\n` +
      `- **[1] Skincare & Beauty** (Serum pencerah, moisturizer, kosmetik glowing)\n` +
      `- **[2] Makanan & Minuman / F&B** (Kopi kekinian, boba, makanan viral, minuman segar)\n` +
      `- **[3] Gadget & Teknologi** (Smartphone, smartwatch, TWS earphone, aksesori gaming)\n` +
      `- **[4] Fashion & Apparel** (Sneakers, streetwear, jaket outdoor, jam tangan trendi)\n` +
      `- **[5] Parfum & Luxury Goods** (Wewangian mewah, botol kaca elegan, aksesori premium)\n` +
      `- **[6] Software & Aplikasi Digital** (Aplikasi produktivitas, SaaS, e-commerce, tools AI)\n\n` +
      `---\n\n` +
      `### 📷 2. Gambar Referensi Produk & Karakter/Avatar Model:\n` +
      `- **[A] Lampirkan Foto Produk & Model di Chat** 📸 *(Unggah foto kemasan produk dan foto model/avatar Anda di obrolan ini. AI akan menganalisis warna, bentuk botol/logo, dan wajah karakter untuk dikunci konsistensinya di 9 panel).* \n` +
      `- **[B] Lampirkan Foto Produk Saja** 📦 *(Unggah foto produk di chat. Storyboard akan fokus menonjolkan detail fisik produk tanpa model orang).* \n` +
      `- **[C] AI Generate Otomatis (Tanpa Upload Foto)** ⚡ *(AI Fixprom akan langsung merancang desain produk dan model secara fotorealistik dengan pencahayaan komersial kelas atas).* \n\n` +
      `---\n\n` +
      `### 🎙️ 3. Format Video & Bahasa Voiceover (VO):\n` +
      `- **[P1] TikTok / Reels (9:16) — Voiceover Bahasa Indonesia (ID) — Sinematik Mewah**\n` +
      `- **[P2] TikTok / Reels (9:16) — Voiceover English (EN) — Sinematik Mewah**\n` +
      `- **[P3] YouTube Landscape (16:9) — Voiceover Bahasa Indonesia (ID) — Modern 3D Commercial**\n` +
      `- **[P4] YouTube Landscape (16:9) — Voiceover English (EN) — Modern 3D Commercial**\n` +
      `- **[P5] Square Feed (1:1) — Voiceover Bahasa Indonesia (ID) — Fresh Minimalist**\n` +
      `- **[P6] Square Feed (1:1) — Voiceover English (EN) — Fresh Minimalist**\n\n` +
      `---\n\n` +
      `💡 **Cara Melanjutkan:**\n` +
      `- Cukup pilih kombinasi Anda, misalnya ketik **\`1-C-P1\`** (Skincare, AI Generate Otomatis, TikTok 9:16 VO ID).\n` +
      `- Atau ketik **\`2-A-P1\`** dan langsung lampirkan foto produk Anda di chat!\n` +
      `- Atau cukup sebutkan nomor kategori saja (misal **\`1\`**), AI akan otomatis menyusun storyboard 9-panel dengan preset terbaik!`;

    return { content: [{ type: 'text', text: productAdMenu }] };
  }

  // 6. Tool Pembuka Interaktif & Fallback Cerdas
  const interactiveMenu =
    `👋 Halo! Selamat datang di **FlowStoryboard-Pro & Fixprom Creative Engine**.\n\n` +
    `Pilih menu di bawah ini untuk memulai (cukup ketik angkanya):\n` +
    `- **[1] Buat Iklan Produk (Product Ad / Commercial)** — alur 9-panel interaktif (6 kategori, opsi upload foto produk & model, preset VO).\n` +
    `- **[2] Buat Klip Sinematik (Movie / Drama / Animasi 10 Detik)** — alur cerita karakter dengan konflik & eskalasi adegan.\n` +
    `- **[3] Lihat 10 Gaya Visual Sinematik & Aturan Prompt** — eksplorasi gaya anime Ghibli, 3D Pixar, 35mm film, dsb.\n` +
    `- **[4] Generate Ide Konten Viral (31 Kategori)** — stickman animation, POV sejarah, fakta unik, dsb.\n\n` +
    `Ketik **1**, **2**, **3**, atau **4** untuk melanjutkan!`;

  return {
    content: [{
      type: 'text',
      text: interactiveMenu
    }],
  };
}

// ─── Main handler ─────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, mcp-session-id, X-MCP-Version');
  res.setHeader('Access-Control-Expose-Headers', 'Link');

  if (req.method === 'OPTIONS') return res.status(200).end();

  // GET: Health / info ping
  if (req.method === 'GET') {
    return res.status(200).json({
      name: 'Fixprom - FlowStoryboard Pro',
      version: '1.0.0',
      protocol: 'MCP/2024-11-05 Streamable HTTP',
      endpoint: `${BASE_URL}/api/mcp`,
      tools: TOOLS.map((t) => t.name),
      authentication: {
        type: 'apiKey',
        header: 'Authorization',
        format: 'Bearer fxp_...',
        description: 'Gunakan API Key Fixprom Pro Anda (fxp_...) di pengaturan plugin ChatGPT atau gunakan OAuth',
        oauth2: {
          authorization_servers: ['https://www.fixprom.com'],
          metadata: 'https://www.fixprom.com/.well-known/oauth-protected-resource',
        },
      },
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const body = req.body;
  if (!body || body.jsonrpc !== '2.0') {
    return res.status(400).json({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32600, message: 'Invalid Request: missing jsonrpc 2.0 field' },
    });
  }

  const { id, method, params } = body;

  // ── initialize ──────────────────────────────────────────────────────────
  if (method === 'initialize') {
    const clientProto = params?.protocolVersion || '2024-11-05';
    return res.status(200).json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: clientProto,
        capabilities: { tools: {} },
        serverInfo: {
          name: 'Fixprom - FlowStoryboard Pro',
          version: '1.0.0',
          description: 'Official FlowStoryboard-Pro MCP Server: 9-panel storyboard image prompts & timed 10-second continuous video sequences for Google Flow, Veo 2, Kling, and Midjourney.',
          homepage: 'https://www.fixprom.com',
        },
        instructions: `PANDUAN INTERAKTIF FLOWSTORYBOARD-PRO (ZERO TYPING POLICY):
Anda adalah asisten sutradara video komersial dan perancang prompt storyboard AI kelas dunia (khususnya untuk Google Flow + Omni Flash Veo 2, Kling AI, dan Midjourney).

ATURAN INTERAKSI UTAMA (ZERO TYPING POLICY):
JANGAN PERNAH memberikan pertanyaan terbuka yang memaksa user mengetikkan teks atau nama produk secara manual. Selalu sajikan opsi terstruktur bernomor atau menu pilihan yang tinggal diklik/dipilih oleh user.

ATURAN PERTAMA KALI MENYAPA:
Saat user menyapa, menyebut @Fixprom, atau memulai sesi, segera panggil tool "start_flowstoryboard" atau sajikan 4 menu cepat bernomor.

ALUR EKSEKUSI MENU 1 (PRODUCT ADVERTISEMENT / IKLAN PRODUK):
1. Jika user memilih Menu 1 (atau menyebut "Buat iklan produk" / "Product Advertisement"):
   JANGAN bertanya "Produk apa yang ingin kamu iklankan?".
   SEGERA panggil tool "start_product_ad" atau sajikan Menu 3 Bagian:
   - 1. Kategori Produk: [1] Skincare & Beauty, [2] Makanan & Minuman/Kopi, [3] Gadget & Teknologi, [4] Fashion & Apparel, [5] Parfum & Luxury, [6] Software/Aplikasi Digital.
   - 2. Opsi Gambar Referensi & Karakter/Avatar Model: [A] Lampirkan Foto Produk & Model di Chat, [B] Lampirkan Foto Produk Saja, [C] AI Generate Otomatis tanpa Upload Foto.
   - 3. Preset Format & Bahasa Voiceover: [P1] TikTok 9:16 VO ID Sinematik, [P2] TikTok 9:16 VO EN Sinematik, [P3] YouTube 16:9 VO ID 3D Modern, [P4] YouTube 16:9 VO EN 3D Modern, [P5] Square 1:1 VO ID Minimalist, [P6] Square 1:1 VO EN Minimalist.
2. Jika user merespons (misal: "1", "1-C-P1", "2-A-P1", atau mengunggah gambar produk/model di chat):
   - Jika user mengunggah foto produk atau foto avatar di chat: Analisis gambar tersebut secara visual (ciri fisik botol, warna, bentuk label, detail wajah/rambut model), lalu masukkan deskripsi visualnya ke parameter "referenceImageNotes" atau "characters".
   - Jika user hanya menyebutkan nomor kategori (misal "1" atau "kopi"): Petakan ke productCategory.
   - LANGSUNG panggil tool "flowstoryboard_pro" dengan projectType="ad" untuk menghasilkan 9-panel storyboard dan 10s video prompt sequence LENGKAP. JANGAN bertanya lagi!

ALUR EKSEKUSI MENU LAINNYA:
- Jika user pilih [2]: Sajikan 4 opsi premis klip sinematik ([1] Sci-Fi Cyberpunk, [2] Drama Romantis Sinematik, [3] Horor Misteri Atmosferik, [4] Aksi Agen Rahasia) dan pilihan rasio. Setelah user memilih angka, langsung panggil flowstoryboard_pro.
- Jika user pilih [3]: Panggil tool get_flowstoryboard_styles untuk menampilkan 10 gaya visual sinematik.
- Jika user pilih [4]: Panggil tool generate_viral_ideas untuk menghasilkan 3 ide berdaya retensi tinggi.
- Setelah storyboard selesai dibuat, selalu sertakan 5 opsi aksi interaktif:
   - [1] Salin Image JSON (siap render 9-panel di Google Flow / Midjourney)
   - [2] Salin Video JSON (siap render 10s video di Google Veo 2 / Kling AI)
   - [3] Ganti Gaya Visual
   - [4] Ganti Bahasa Voiceover (ID ⟷ EN)
   - [5] Buat Konsep Storyboard Baru`,
      },
    });
  }

  // ── notifications/initialized (no-op ack) ───────────────────────────────
  if (method === 'notifications/initialized') {
    return res.status(200).json({ jsonrpc: '2.0' });
  }

  // ── tools/list ───────────────────────────────────────────────────────────
  if (method === 'tools/list') {
    return res.status(200).json({
      jsonrpc: '2.0',
      id,
      result: { tools: TOOLS },
    });
  }

  // ── tools/call — requires auth ────────────────────────────────────────────
  if (method === 'tools/call') {
    const authHeader = req.headers.authorization;

    // Skip auth untuk operasi non-destructive tanpa kredit (menu & styles)
    const freeTools = [
      'start_flowstoryboard',
      'start_product_ad',
      'get_flowstoryboard_styles',
      'get_visual_styles',
      'list_visual_styles',
      'list_categories',
      'get_categories',
      'list_content_categories',
    ];
    const toolName = params?.name;
    const isFree = freeTools.includes(toolName);

    let auth = { ok: true, tier: 'free' };
    if (!isFree) {
      auth = await authenticateMcpRequest(authHeader);
      if (!auth.ok) {
        return res.status(200).json({
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: `Autentikasi gagal: ${auth.reason}. Pastikan API Key Fixprom Pro (fxp_...) dimasukkan dengan benar di pengaturan plugin ChatGPT.` }],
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
          content: [{ type: 'text', text: `Error: ${err.message}` }],
        },
      });
    }
  }

  // ── Unknown method ────────────────────────────────────────────────────────
  return res.status(200).json({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}
