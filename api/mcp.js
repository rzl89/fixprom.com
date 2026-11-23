/**
 * Fixprom MCP Remote Server — Vercel Serverless Function
 * Implements MCP Streamable HTTP Transport (spec 2025-11-05)
 *
 * Endpoint: https://fixprom.com/api/mcp
 * Compatible with:
 *   - ChatGPT Plugin (URL: https://fixprom.com/api/mcp)
 *   - Claude Desktop (via UI Connectors or mcp-remote bridge)
 *   - Cursor (~/.cursor/mcp.json  url field)
 *   - Windsurf (~/.codeium/windsurf/mcp_config.json  serverUrl field)
 *   - Any MCP client using Streamable HTTP transport
 *
 * Auth: Bearer fxp_<hash> API key OR Supabase service role key (admin)
 *
 * JSON-RPC methods handled:
 *   initialize          → server info + capabilities
 *   notifications/initialized → ack (no-op)
 *   tools/list          → list 4 Fixprom tools
 *   tools/call          → execute tool (proxies to v1-tools logic)
 */

import { createClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://uoxoljiucezwdpqfnuga.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVveG9saml1Y2V6d2RwcWZudWdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ3NTM4NzQsImV4cCI6MjExMDMyOTg3NH0.KR2gmO2jx0rQ4msUcFZmct9_eMzeLyqImUADqlnLWfo';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const BASE_URL = 'https://fixprom.com';

const adminSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY);

// ─── Tool definitions (MCP schema format) ────────────────────────────────────
const TOOLS = [
  {
    name: 'list_categories',
    description: 'Ambil daftar 15+ kategori konten viral Fixprom lengkap dengan deskripsi dan grup. Gunakan categoryId-nya saat memanggil generate_viral_ideas.',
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
          description: 'ID kategori dari list_categories (contoh: "relatable-animation", "horror-mystery")',
          default: 'relatable-animation',
        },
        count: {
          type: 'number',
          description: 'Jumlah ide yang diinginkan (1–5)',
          minimum: 1,
          maximum: 5,
          default: 3,
        },
        tone: {
          type: 'string',
          description: 'Tone atau gaya narasi (contoh: "satir-komedi", "inspiratif", "menegangkan")',
          default: 'satir-komedi',
        },
        targetAudience: {
          type: 'string',
          description: 'Target audiens konten',
          default: 'Gen Z dan Milenial Indonesia',
        },
        duration: {
          type: 'string',
          description: 'Target durasi video (contoh: "30s", "60s", "90s")',
          default: '60s',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'generate_storyboard',
    description: 'Generate storyboard 4–15 panel production-ready lengkap dengan imagePrompt (untuk image AI), videoPrompt (untuk Veo/Kling/Sora), dialogue, voiceover, dan soundEffect per panel. Character anchor konsisten di seluruh panel.',
    inputSchema: {
      type: 'object',
      properties: {
        ideaTitle: {
          type: 'string',
          description: 'Judul ide atau konsep video yang akan dijadikan storyboard',
        },
        premise: {
          type: 'string',
          description: 'Premis singkat alur cerita (konflik, eskalasi, twist)',
        },
        visualStyleId: {
          type: 'string',
          description: 'ID gaya visual dari list_visual_styles (contoh: "cinematic_realistic", "anime_ghibli", "stickman")',
          default: 'cinematic_realistic',
        },
        panelCount: {
          type: 'number',
          description: 'Jumlah panel storyboard (4–15)',
          minimum: 4,
          maximum: 15,
          default: 9,
        },
        targetModel: {
          type: 'string',
          description: 'Target platform video AI (contoh: "google-veo-2", "kling-ai", "sora")',
          default: 'google-veo-2',
        },
        dialogueLanguage: {
          type: 'string',
          description: 'Bahasa dialog yang digunakan',
          default: 'Bahasa Indonesia santai',
        },
      },
      required: ['ideaTitle'],
    },
  },
];

// ─── Auth: validasi API key fxp_ via hash lookup ──────────────────────────────
async function authenticateMcpRequest(authHeader) {
  const token = (authHeader || '').replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    return { ok: false, reason: 'Missing Authorization header. Use: Authorization: Bearer fxp_<your-api-key>' };
  }

  // Admin service role key
  if (SUPABASE_SERVICE_ROLE_KEY && token === SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: true, tier: 'admin' };
  }

  // fxp_ API key — cari di tabel api_keys
  if (token.startsWith('fxp_')) {
    const hashed = createHash('sha256').update(token).digest('hex');
    const { data: keyRow } = await adminSupabase
      .from('api_keys')
      .select('id, user_id, is_active')
      .eq('key_hash', hashed)
      .eq('is_active', true)
      .maybeSingle();

    if (!keyRow) {
      return { ok: false, reason: 'API key tidak valid atau telah dicabut. Generate ulang di fixprom.com/developer-tools.' };
    }

    // Check plan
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

  return { ok: false, reason: 'Format token tidak dikenal. Gunakan API key Fixprom (fxp_...).' };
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
    return { content: [{ type: 'text', text: formatted }] };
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
    const sb = json.storyboard;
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
    const result = `# ${sb.projectTitle}\n**Visual Style:** ${sb.visualStyle}\n**Character:** ${sb.characterAnchor}\n\n${panels}`;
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
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, mcp-session-id');
  res.setHeader('Access-Control-Expose-Headers', 'WWW-Authenticate, Link');
  res.setHeader('WWW-Authenticate', 'Bearer resource_metadata="https://fixprom.com/.well-known/oauth-protected-resource"');
  res.setHeader('Link', '<https://fixprom.com/.well-known/oauth-authorization-server>; rel="oauth-authorization-server"');

  if (req.method === 'OPTIONS') return res.status(200).end();

  // GET: Health / info ping (beberapa client mengirim GET untuk verifikasi endpoint)
  if (req.method === 'GET') {
    return res.status(200).json({
      name: 'Fixprom MCP Server',
      version: '1.0.0',
      protocol: 'MCP/2025-11-05 Streamable HTTP',
      endpoint: `${BASE_URL}/api/mcp`,
      tools: TOOLS.map((t) => t.name),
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
    return res.status(200).json({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-11-05',
        capabilities: { tools: {} },
        serverInfo: {
          name: 'Fixprom Creative Engine',
          version: '1.0.0',
          description: 'Generate viral short-form video ideas & storyboards. Requires Fixprom Pro API key.',
          homepage: 'https://fixprom.com',
        },
        instructions: 'Gunakan API key Fixprom Pro (fxp_...) sebagai Authorization Bearer token. Dapatkan di fixprom.com/developer-tools.',
      },
    });
  }

  // ── notifications/initialized (no-op ack) ───────────────────────────────
  if (method === 'notifications/initialized') {
    return res.status(200).end();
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
            content: [{ type: 'text', text: `Auth gagal: ${auth.reason}` }],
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
