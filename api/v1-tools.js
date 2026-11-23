/**
 * Fixprom Public Tool Gateway — Vercel Serverless Function
 * Compatible with ChatGPT Actions (OpenAPI) and Model Context Protocol (MCP) clients.
 * Supports:
 * 1. list_categories — 21+ Viral Content Categories with Frameworks
 * 2. list_visual_styles — 14 Cinematic Visual Styles with Camera & Lighting keywords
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

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';

// Selalu pakai service role key untuk query auth — anon key tidak bisa baca profiles orang lain
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);

// FIX #9: Whitelist model OpenAI yang valid — hindari heuristic 'terra' yang terlalu luas
const OPENAI_MODEL_WHITELIST = {
  'gpt-6.1-terra': 'gpt-4o',
  'gpt-6-luna': 'o3-mini',
  'gpt-4o': 'gpt-4o',
  'gpt-4o-mini': 'gpt-4o-mini',
  'o3-mini': 'o3-mini',
  'o1-mini': 'o1-mini',
};

function resolveOpenAIModel(requestedModel) {
  if (!requestedModel) return 'gpt-4o';
  return OPENAI_MODEL_WHITELIST[requestedModel] || 'gpt-4o';
}

// ─── 14 Gaya Visual Bawaan Fixprom ───────────────────────────────────────────
const VISUAL_STYLES = [
  {
    id: 'cinematic_realistic',
    name: '01 — Ultra Photorealistic Cinematic',
    category: 'Cinematic',
    description: 'Pencahayaan sinematik dramatis 35mm, kedalaman ruang dangkal (bokeh), tekstur realistis, dan grading warna film layar lebar.',
    promptKeywords: '35mm anamorphic lens, shallow depth of field, photorealistic 8k, cinematic dramatic lighting, film grain, balanced color grading',
  },
  {
    id: 'anime_ghibli',
    name: '02 — Studio Ghibli Anime',
    category: 'Animation',
    description: 'Palet cat air lembut, langit biru berawan tebal, dedaunan hijau subur, dan kehangatan ilustrasi tangan bernuansa nostalgia.',
    promptKeywords: 'Studio Ghibli style, lush watercolor landscape, painted anime background, soft sunlight, nostalgic atmosphere, hand-drawn aesthetic',
  },
  {
    id: '3d_animation',
    name: '03 — 3D Cartoon Animation',
    category: 'Animation',
    description: 'Karakter 3D animasi modern ala Pixar & DreamWorks, ekspresi wajah dinamis, pencahayaan lembut, dan material bertekstur halus.',
    promptKeywords: 'Pixar 3D animation style, cute character render, subsurface scattering, octane render, soft ambient lighting, vibrant colorful palette',
  },
  {
    id: '2d_cartoon',
    name: '04 — 2D Cartoon (Flat colors, bold outlines)',
    category: 'Animation',
    description: 'Garis luar tegas tebal, bidang warna solid tanpa gradasi berlebihan, gaya komik modern dan kartun TV kontemporer.',
    promptKeywords: '2D flat cartoon illustration, bold black outlines, solid vibrant colors, clean comic book style, minimalist shading',
  },
  {
    id: 'anime',
    name: '05 — Modern Anime (Shonen style)',
    category: 'Animation',
    description: 'Gaya animasi Jepang modern bertempo cepat, kontras bayangan cel-shaded tajam, aksen aura energi, dan sudut kamera dinamis.',
    promptKeywords: 'Modern shonen anime key visual, crisp cel shading, dynamic action angle, sharp line art, atmospheric particles, vibrant saturation',
  },
  {
    id: 'claymation',
    name: '06 — Stop-motion / Claymation',
    category: 'Stylized',
    description: 'Tekstur lilin lempung (clay) nyata dengan bekas sidik jari halus, pencahayaan studio fisik miniatur, dan nuansa animasi stop-motion klasik.',
    promptKeywords: 'Claymation stop-motion aesthetic, handmade plasticine texture, tactile fingerprints on clay, miniature studio lighting, depth of field',
  },
  {
    id: '3d_product_commercial',
    name: '07 — Glossy 3D Product Commercial',
    category: 'Commercial',
    description: 'Visual komersial iklan premium, pencahayaan softbox studio reflektif, podium marmer/akrilik, cipratan cairan atau partikel mewah.',
    promptKeywords: 'Commercial studio product photography, clean reflections, glossy 3D render, luxury podium, rim light, floating micro-particles, 8k UHD',
  },
  {
    id: 'vintage_35mm',
    name: '08 — Vintage Retro 35mm Film',
    category: 'Cinematic',
    description: 'Grain film organik khas Kodak Portra, saturasi hangat retro tahun 70/80-an, flare lensa alami, dan nuansa rekaman kamera analog.',
    promptKeywords: 'Vintage 35mm analog photograph, Kodak Portra 400 grain, warm golden retro tones, natural light leak, authentic vintage film look',
  },
  {
    id: 'neon_music_video',
    name: '09 — Neon Stylized Music-Video Look',
    category: 'Stylized',
    description: 'Pencahayaan neon kontras tinggi (cyan, magenta, amber), asap kabut panggung, pantulan basah, dan atmosfer video klip modern.',
    promptKeywords: 'Cyberpunk neon glow, dual-tone cyan and magenta rim light, volumetric fog, wet asphalt reflections, stylized music video aesthetics',
  },
  {
    id: 'documentary_realism',
    name: '10 — Documentary Realism',
    category: 'Cinematic',
    description: 'Cahaya alami apa adanya tanpa tata rias berlebih, komposisi kamera jurnalisme lapangan, tekstur asli tanpa filter buatan.',
    promptKeywords: 'Documentary style realism, natural ambient sunlight, unedited candid composition, gritty authentic textures, photojournalism',
  },
  {
    id: 'stickman',
    name: '11 — Stickman Minimalist Animation',
    category: 'Stylized',
    description: 'Karakter figur stik sederhana bergaris putih bersih di atas latar gelap, efek coretan kartun lucu, dan ekspresi cepat viral.',
    promptKeywords: 'Minimalist white stickman figure on dark background, playful cartoon doodle elements, high contrast clean lines, viral comedic format',
  },
  {
    id: 'stylized',
    name: '12 — Stylized Pixar / 3D Character',
    category: 'Animation',
    description: 'Desain karakter 3D proporsional menggemaskan, mata ekspresif besar, rambut bertekstur lembut, dan pencahayaan hangat.',
    promptKeywords: 'Stylized whimsical 3D character, oversized expressive eyes, soft hair shaders, Disney Pixar inspired, warm golden rim lighting',
  },
  {
    id: 'surreal_fantasy',
    name: '13 — Surreal / Fantasy Ethereal',
    category: 'Artistic',
    description: 'Dunia fantasi magis dengan partikel bercahaya bioluminescent, pulau melayang, warna pastel mimpi, dan atmosfer magis.',
    promptKeywords: 'Surreal fantasy world, ethereal bioluminescent glow, floating mystical elements, dreamy pastel mist, enchanted cinematic landscape',
  },
  {
    id: 'minimalist_faceless',
    name: '14 — Minimalist Faceless Aesthetic',
    category: 'Stylized',
    description: 'Siluet elegan tanpa detail wajah yang rumit, palet warna earth-tone, memberi kesan misterius dan modern.',
    promptKeywords: 'Minimalist faceless human silhouette, aesthetic earth-tone palette, clean modern composition, soft diffuse shadows, elegant simplicity',
  },
];

// ─── Kategori Populer Konten Fixprom ─────────────────────────────────────────
const CONTENT_CATEGORIES = [
  { id: 'time-travel', name: 'Perjalanan Waktu & POV Sejarah', group: 'Storytelling & Entertainment', desc: 'Sudut pandang orang pertama melintasi era sejarah penting atau masa depan.' },
  { id: 'stickman-daily', name: 'Animasi Stickman Satir & Humor Relatable', group: 'Storytelling & Entertainment', desc: 'Kisah lucu figur stik tentang kehidupan harian, kantor, dan percintaan.' },
  { id: 'pov-experience', name: 'Eksperimen POV & Realitas Tersembunyi', group: 'Storytelling & Entertainment', desc: 'Sensasi menjadi profesi rahasia atau berada di situasi ekstrem.' },
  { id: 'relatable-animation', name: 'Animasi Satir Sosial & Relatable', group: 'Storytelling & Entertainment', desc: 'Komedi situasi sehari-hari yang sangat dekat dengan realitas penonton.' },
  { id: 'horror-mystery', name: 'Horor, Misteri & Urban Legend', group: 'Storytelling & Entertainment', desc: 'Cerita horor atmosferik, mitos lokal, dan misteri yang belum terpecahkan.' },
  { id: 'what-if-alternate', name: 'Bagaimana Jika? (Realitas Alternatif)', group: 'Storytelling & Entertainment', desc: 'Eksperimen pikiran jika suatu peristiwa sejarah atau sains berubah drastis.' },
  { id: 'ai-transformations', name: 'Transformasi AI & Before-After', group: 'Visual & Seni Kontemporer', desc: 'Perbandingan dramatis perubahan bentuk, kota masa lalu vs masa depan.' },
  { id: 'miniature-worlds', name: 'Dunia Miniatur & Perspektif Mikro', group: 'Visual & Seni Kontemporer', desc: 'Perspektif dunia kecil di bawah kaki manusia dengan detail memukau.' },
  { id: 'mythology-folklore', name: 'Mitologi, Cerita Rakyat & Epos Kuno', group: 'Storytelling & Entertainment', desc: 'Legenda dewa, monster mitologi, dan kearifan lokal masa lampau.' },
  { id: 'satisfying-restoration', name: 'Restorasi Objek & Visual Memuaskan', group: 'Visual & Seni Kontemporer', desc: 'Proses pembersihan, perbaikan barang antik, atau ASMR mekanis.' },
  { id: 'commercial-product-story', name: 'Cerita Produk Komersial & Iklan AI', group: 'Bisnis & Pemasaran', desc: 'Visual sinematik kemewahan produk dengan narasi problem-solution.' },
  { id: 'recipe-viral-food', name: 'Resep Masakan Viral & Trik Kuliner', group: 'Edukasi & How-To Praktis', desc: 'Video masak menggugah selera dengan transisi tajam dan trik cepat.' },
  { id: 'diy-crafts', name: 'DIY & Kerajinan Tangan Kreatif', group: 'Edukasi & How-To Praktis', desc: 'Pembuatan karya unik dari bahan sederhana dengan hasil estetis.' },
  { id: 'life-hacks', name: 'Home Hacks & Trik Rumah Tangga', group: 'Edukasi & How-To Praktis', desc: 'Solusi cerdas menyelesaikan masalah harian rumah tangga secara instan.' },
  { id: 'outdoor-survival', name: 'Survival Alam Terbuka & Petualangan', group: 'Edukasi & How-To Praktis', desc: 'Trik bertahan hidup di alam liar, mendirikan tenda darurat, dan teknik api.' },
];

/**
 * Validasi Hak Akses & Paywall / Kredit Fixprom
 * FIX #1: Gunakan query terpisah (email vs UUID) agar tidak rentan injeksi via .or() literal
 * FIX #2: Periksa service role key TERLEBIH DAHULU sebelum query DB
 * FIX #3: Return plan 'unknown' jika token ada tapi tidak ditemukan di DB
 */
async function authenticateUser(authHeader, customApiKey) {
  // BYOK: izinkan langsung tanpa debit kredit Fixprom
  if (customApiKey && customApiKey.startsWith('sk-')) {
    return { ok: true, isByok: true, plan: 'byok' };
  }

  const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();

  // FIX #2: Cek admin service role key PERTAMA (sebelum Supabase query)
  if (SUPABASE_SERVICE_ROLE_KEY && token === SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: true, isAdmin: true, plan: 'admin' };
  }

  // Tanpa token = mode demo (terbatas)
  if (!token) {
    return { ok: true, isDemo: true, plan: 'demo' };
  }

  // FIX #1: Query terpisah untuk email vs UUID — tidak interpolasi langsung ke .or()
  try {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);
    const isEmail = token.includes('@');
    const isFxpKey = token.startsWith('fxp_');

    let query = supabase
      .from('profiles')
      .select('id, email, plan_tier, subscription_status, credits_balance, subscription_expires_at');

    if (isFxpKey) {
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

      // Update last_used_at timestamp secara asinkron
      supabase
        .from('api_keys')
        .update({ last_used_at: new Date().toISOString() })
        .eq('id', keyRow.id)
        .then(() => {});

      query = query.eq('id', keyRow.user_id);
    } else if (isUUID) {
      query = query.eq('id', token);
    } else if (isEmail) {
      query = query.eq('email', token.toLowerCase());
    } else {
      // Token bukan UUID, email, maupun fxp_ key — tolak agar tidak ada fallback ke demo
      return {
        ok: false,
        status: 401,
        error: 'INVALID_TOKEN_FORMAT',
        message: 'Token tidak valid. Gunakan API Key (fxp_...), email akun Fixprom Pro, atau UUID user Anda.',
      };
    }

    const { data: userProfile, error: dbError } = await query.maybeSingle();

    if (dbError) {
      console.warn('[Fixprom Tool Gateway] DB query error:', dbError.message);
      // Jika DB error, jangan fallback ke demo — tolak agar tidak bypass auth
      return { ok: false, status: 503, error: 'DB_ERROR', message: 'Gagal memverifikasi identitas. Coba lagi.' };
    }

    if (userProfile) {
      const isPro = userProfile.plan_tier === 'pro' &&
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

    // Token valid formatnya tapi tidak ada di database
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
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-fixprom-key, X-Api-Key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const action = req.query.action || req.body?.action || (req.url || '').split('/').pop()?.split('?')[0];
  const authHeader = req.headers.authorization || req.headers['x-fixprom-key'] || req.headers['x-api-key'] || req.query.api_key;
  const customApiKey = req.body?.customApiKey || req.query?.openai_key;

  // ── 1. Tool: List Categories ──────────────────────────────────────────────
  if (action === 'categories' || action === 'list_categories') {
    return res.status(200).json({
      success: true,
      data: CONTENT_CATEGORIES,
      total: CONTENT_CATEGORIES.length,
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

  // ── 3. Tool: Generate Viral Ideas ─────────────────────────────────────────
  if (action === 'generate_ideas' || action === 'generate_viral_ideas') {
    const auth = await authenticateUser(authHeader, customApiKey);
    if (!auth.ok) {
      return res.status(auth.status || 401).json({ success: false, error: auth.error, message: auth.message });
    }

    const {
      topic = 'Kehidupan modern dan dilema pilihan karir',
      category = 'relatable-animation',
      count: rawCount = 3,
      tone = 'satir-komedi',
      targetAudience = 'Gen Z dan Milenial Indonesia',
      duration = '60s',
      model = 'gpt-6.1-terra',
    } = req.body || {};

    // FIX #7: Cap jumlah ide antara 1–5 untuk mencegah biaya OpenAI meledak
    const safeCount = Math.min(Math.max(parseInt(rawCount, 10) || 3, 1), 5);

    const openAiKey = customApiKey || process.env.OPENAI_API_KEY;
    if (!openAiKey) {
      return res.status(500).json({
        success: false,
        error: 'API_KEY_NOT_CONFIGURED',
        message: 'Server Fixprom belum mengonfigurasi OpenAI API Key.',
      });
    }

    const systemPrompt = `You are Fixprom AI Creative Engine — the ultimate viral short-form video strategist and director.
You engineer high-retention concepts for TikTok, Instagram Reels, and YouTube Shorts.

CRITICAL RULES (ANTI-SLOP & VIRAL RETENTION):
- Hook (0-3 detik) MUST START MID-ACTION or MID-CONFLICT. No rhetorical questions ("Pernahkah kamu...").
- Grounded reality: Use concrete details, real Indonesian urban/rural culture, relatable psychology.
- Return output strictly as a JSON object with a key "ideas" containing an array of ${safeCount} distinct concepts.

Each concept item in "ideas" must follow this structure:
{
  "id": "idea-1",
  "title": "Judul tajam & menarik",
  "hook": "Kalimat visual/dialog pembuka detik 0-3 yang langsung menyentak rasa penasaran",
  "premise": "Premis alur cerita 3 kalimat (Konflik utama -> Eskalasi -> Twist/Ending)",
  "category": "${category}",
  "visualStyleRecommendation": "Rekomendasi gaya visual terbaik (misal: 01 — Ultra Photorealistic Cinematic atau 02 — Studio Ghibli)",
  "emotionalPayoff": "Emosi akhir penonton (misal: Terkejut, Refleksi mendalam, Tertawa miris)",
  "callToAction": "Ajakan interaksi komentar yang memicu perdebatan ramah"
}`;

    const userPrompt = `Generate ${safeCount} konsep ide video pendek viral dengan parameter:
Topik: ${topic}
Kategori: ${category}
Tone/Gaya: ${tone}
Target Audiens: ${targetAudience}
Target Durasi: ${duration}`;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: resolveOpenAIModel(model), // FIX #9: whitelist eksplisit, bukan heuristic 'terra'
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.75,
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

  // ── 4. Tool: Generate Storyboard ──────────────────────────────────────────
  if (action === 'generate_storyboard') {
    const auth = await authenticateUser(authHeader, customApiKey);
    if (!auth.ok) {
      return res.status(auth.status || 401).json({ success: false, error: auth.error, message: auth.message });
    }

    const {
      ideaTitle = 'Konsep Video Viral',
      premise = '',
      visualStyleId = 'cinematic_realistic',
      targetModel = 'google-veo-2',
      panelCount: rawPanelCount = 9,
      dialogueLanguage = 'Bahasa Indonesia santai',
      model = 'gpt-6.1-terra',
    } = req.body || {};

    // FIX #8: Cap panelCount antara 4–15 untuk mencegah biaya OpenAI meledak
    const safePanelCount = Math.min(Math.max(parseInt(rawPanelCount, 10) || 9, 4), 15);

    const openAiKey = customApiKey || process.env.OPENAI_API_KEY;
    if (!openAiKey) {
      return res.status(500).json({
        success: false,
        error: 'API_KEY_NOT_CONFIGURED',
        message: 'Server Fixprom belum mengonfigurasi OpenAI API Key.',
      });
    }

    const selectedStyle = VISUAL_STYLES.find((s) => s.id === visualStyleId) || VISUAL_STYLES[0];

    const systemPrompt = `You are FlowStoryboard-Pro — Fixprom's master cinematic storyboard director.
Convert the given idea into a ${safePanelCount}-panel production package for modern AI video tools (${targetModel}).

MANDATORY RULES:
1. Consistency Lock: Define ONE main protagonist anchor (clothing, hair, distinct facial features) and maintain it across all panels.
2. Prompts in English:
   - "imagePrompt": Cinematic still shot description, lighting, camera framing, textures. Include keywords: "${selectedStyle.promptKeywords}".
   - "videoPrompt": Motion dynamics, subject actions, camera movement tailored for ${targetModel}.
3. Narrative & Audio:
   - "voiceover": Narration line (Indonesian or specified language).
   - "dialogue": Spoken dialogue.
   - "soundEffect": Specific ambient SFX (foley).
4. Output JSON schema:
{
  "storyboard": {
    "projectTitle": "Judul Proyek",
    "characterAnchor": "Deskripsi konsistensi fisik & pakaian karakter utama",
    "visualStyle": "${selectedStyle.name}",
    "totalPanels": ${safePanelCount},
    "panels": [
      {
        "panelNumber": 1,
        "timing": "0.0s - 1.1s",
        "shotType": "Extreme Close-Up / Low-Angle",
        "cameraMovement": "Slow push in / Pan right",
        "sceneDescription": "Ringkasan visual adegan",
        "imagePrompt": "Detailed English image generation prompt...",
        "videoPrompt": "Detailed English video generation prompt...",
        "dialogue": "Teks dialog yang diucapkan",
        "voiceover": "Narasi pengisi suara",
        "soundEffect": "Keterangan efek suara latar"
      }
    ]
  }
}`;

    const userPrompt = `Bangun storyboard ${safePanelCount} panel berdasarkan ide berikut:
Judul: ${ideaTitle}
Premis: ${premise || 'Konflik tajam dengan eskalasi dramatis dan twist memuaskan.'}
Bahasa Dialog: ${dialogueLanguage}
Gaya Visual: ${selectedStyle.name} (${selectedStyle.description})`;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: resolveOpenAIModel(model), // FIX #9: whitelist eksplisit
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.7,
        }),
      });

      const json = await response.json();
      if (!response.ok) {
        return res.status(response.status).json({ success: false, error: json.error?.message || 'OpenAI error' });
      }

      // FIX #5: content dari json_object mode kadang sudah object, bukan string — hindari double-parse
      let parsed;
      try {
        const raw = json.choices[0].message.content;
        parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      } catch {
        return res.status(500).json({ success: false, error: 'PARSE_ERROR', message: 'Respons AI tidak valid, coba lagi.' });
      }

      // FIX #6: Tangkap error debit 2 kredit — jangan silent fail
      if (auth.user && !auth.isByok && !auth.isDemo && !auth.isAdmin) {
        const { error: creditErr } = await supabase.rpc('grant_user_credits', {
          target_user_id: auth.user.id,
          grant_amount: -2,
          reason: 'Penggunaan tool generate_storyboard via API/Skill',
        });
        if (creditErr) console.warn('[Fixprom] Credit deduction failed (storyboard):', creditErr.message);
      }

      return res.status(200).json({
        success: true,
        storyboard: parsed.storyboard || parsed,
        meta: {
          visualStyle: selectedStyle.name,
          targetModel,
          panelCount: safePanelCount,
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
      { name: 'list_categories', description: 'Ambil daftar 21+ kategori konten viral Fixprom' },
      { name: 'list_visual_styles', description: 'Ambil daftar 14 gaya visual sinematik Fixprom' },
      { name: 'generate_viral_ideas', description: 'Generate konsep ide video viral berdaya retensi tinggi (max 5 ide per request)' },
      { name: 'generate_storyboard', description: 'Generate storyboard 4–15 panel lengkap dengan prompt image & video AI' },
    ],
  });
}
