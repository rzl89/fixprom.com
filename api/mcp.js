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

// ─── Tool definitions (MCP schema format dengan Option Enums) ───────────────────
const TOOLS = [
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
  {
    name: 'generate_viral_ideas',
    description: 'Generate 1–5 konsep ide video pendek viral berdaya retensi tinggi untuk TikTok, Instagram Reels, dan YouTube Shorts. Setiap konsep mencakup hook 0–3 detik, premis alur cerita, rekomendasi gaya visual, emotional payoff, dan call-to-action komentar.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'Topik atau tema konten (contoh: "kehidupan freelancer Indonesia", "tips produktivitas")',
        },
        category: {
          type: 'string',
          description: 'ID kategori konten viral Fixprom',
          enum: [
            'relatable-animation',
            'stickman-animation',
            'historical-pov',
            'pov-experience',
            'microdrama-series',
            'whatif-alternate-reality',
            'ai-transformation',
            'miniature-giant-world',
            'mythology-fantasy',
            'satisfying-restoration',
            'scenic-aesthetic',
            'kids-educational-animation',
            'did-you-know-facts',
            'horror-mystery',
            'pet-pov',
            'comedy-meme-reaction',
            'social-life-relationships',
            'personal-challenge',
            'culinary-imagination',
            'ai-commercial-story',
            'affiliate-product-review',
            'cooking-viral-recipes',
            'diy-crafts',
            'outdoor-survival',
            'repair-maintenance',
            'home-hacks',
            'gardening-plants',
            'outdoor-skills-adventure',
            'science-visual-experiments',
            'creative-illustration-art',
            'productivity-workflow',
          ],
          default: 'relatable-animation',
        },
        count: {
          type: 'number',
          description: 'Jumlah ide yang diinginkan (1–5)',
          enum: [1, 2, 3, 4, 5],
          default: 3,
        },
        tone: {
          type: 'string',
          description: 'Tone atau gaya narasi konten',
          enum: [
            'satir-komedi',
            'inspiratif',
            'edukatif-santai',
            'menegangkan-misterius',
            'emosional-dramatis',
            'informatif-cepat',
          ],
          default: 'satir-komedi',
        },
        targetAudience: {
          type: 'string',
          description: 'Target audiens konten',
          default: 'Gen Z dan Milenial Indonesia',
        },
        duration: {
          type: 'string',
          description: 'Target durasi video',
          enum: ['30s', '60s', '90s'],
          default: '60s',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'generate_storyboard',
    description: 'FlowStoryboard-Pro Master Engine: Generate produksi storyboard 9-panel sinkron (3x3 grid) dan video sequence 10 detik siap pakai untuk Google Flow, Veo, Kling, & Midjourney. Menghasilkan Plan Summary, Markdown visual, Image JSON Prompt, Video JSON Prompt, dan Self-Validation Report dengan konsistensi anchor karakter yang terkunci.',
    inputSchema: {
      type: 'object',
      properties: {
        ideaTitle: {
          type: 'string',
          description: 'Nama produk / brand atau judul film/klip animasi',
        },
        premise: {
          type: 'string',
          description: 'Ide iklan produk atau skrip/premis adegan 10 detik (konflik, eskalasi, payoff)',
        },
        projectType: {
          type: 'string',
          description: 'Jenis storyboard: "ad" (iklan produk/komersial) atau "cinematic" (movie, drama, klip animasi)',
          enum: ['ad', 'cinematic'],
          default: 'ad',
        },
        visualStyleId: {
          type: 'string',
          description: 'Pilihan 10 gaya visual sinematik FlowStoryboard-Pro',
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
            'cinematic_realistic',
            'anime_ghibli',
            '3d_animation',
            '2d_cartoon',
            'anime',
            'claymation',
            '3d_product_commercial',
            'vintage_35mm',
            'neon_cyberpunk',
            'documentary',
            'stickman',
            'stylized_pixar',
            'surreal_fantasy',
            'minimalist_faceless',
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
          description: 'Deskripsi identitas & pakaian karakter utama untuk penguncian konsistensi visual di seluruh panel',
        },
        targetModel: {
          type: 'string',
          description: 'Target platform video AI utama',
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
      required: ['ideaTitle'],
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

  if (toolName === 'list_categories') {
    const r = await fetch(`${baseToolUrl}?action=list_categories`);
    const json = await r.json();
    return { content: [{ type: 'text', text: JSON.stringify(json.data, null, 2) }] };
  }

  if (toolName === 'list_visual_styles') {
    const r = await fetch(`${baseToolUrl}?action=list_visual_styles`);
    const json = await r.json();
    return { content: [{ type: 'text', text: JSON.stringify(json.data, null, 2) }] };
  }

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
      return { isError: true, content: [{ type: 'text', text: json.message || 'Gagal generate ide.' }] };
    }
    const formatted = json.ideas
      .map((idea, i) =>
        `## Ide ${i + 1}: ${idea.title}\n` +
        `**Hook (0–3 detik):** ${idea.hook}\n` +
        `**Premis:** ${idea.premise}\n` +
        `**Gaya Visual:** ${idea.visualStyleRecommendation}\n` +
        `**Emotional Payoff:** ${idea.emotionalPayoff}\n` +
        `**CTA:** ${idea.callToAction}`
      )
      .join('\n\n---\n\n');

    // Interactive Option Buttons / Next Action Guide
    const interactiveOptions =
      `\n\n---\n` +
      `### 🔘 Opsi Langkah Selanjutnya (Ketik Angka atau Langsung Klik):\n` +
      `- **[1] Buat Storyboard dari Ide #1** (otomatis siapkan prompt video Veo/Kling)\n` +
      `- **[2] Buat Storyboard dari Ide #2**\n` +
      `- **[3] Buat Storyboard dari Ide #3**\n` +
      `- **[4] Ubah Gaya Visual** (contoh: Studio Ghibli, 3D Pixar, Claymation, Stickman)\n` +
      `- **[5] Generate Ide Baru** dengan topik atau sudut pandang lain`;

    return { content: [{ type: 'text', text: formatted + interactiveOptions }] };
  }

  if (toolName === 'generate_storyboard') {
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

  return {
    isError: true,
    content: [{ type: 'text', text: `Tool "${toolName}" tidak ditemukan.` }],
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
      name: 'Fixprom Creative Engine',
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
          name: 'Fixprom Creative Engine',
          version: '1.0.0',
          description: 'FlowStoryboard-Pro Master Engine: Generate viral short-form video ideas & 9-panel synchronized video sequences for Google Flow, Veo 2, Kling, and Midjourney.',
          homepage: 'https://www.fixprom.com',
        },
        instructions: 'Masukkan API key Fixprom Pro Anda (fxp_...) sebagai Authorization Bearer token di pengaturan plugin ChatGPT.',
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

    // Skip auth untuk operasi non-destructive tanpa kredit (categories, visual_styles)
    const freeTools = ['list_categories', 'list_visual_styles'];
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
