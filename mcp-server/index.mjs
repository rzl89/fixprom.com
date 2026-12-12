#!/usr/bin/env node

/**
 * Fixprom Model Context Protocol (MCP) Server
 * Standard stdio transport for Claude Desktop and custom AI agents.
 * Connects to Fixprom Public Gateway API (https://www.fixprom.com/api/v1-tools).
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const DEFAULT_GATEWAY_URL = 'https://www.fixprom.com/api/v1-tools';

const ALLOWED_GATEWAY_HOSTS = [
  /^fixprom\.com$/i,
  /^www\.fixprom\.com$/i,
  /^contentfinder[a-z0-9-]*\.vercel\.app$/i,
  /^localhost$/i,
  /^127\.0\.0\.1$/i,
];

export function validateFixpromGatewayUrl(rawUrl = DEFAULT_GATEWAY_URL) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || DEFAULT_GATEWAY_URL).trim());
  } catch {
    throw new Error('FIXPROM_BASE_URL bukan URL yang valid.');
  }
  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (!isLocal && parsed.protocol !== 'https:') {
    throw new Error('FIXPROM_BASE_URL wajib menggunakan HTTPS untuk melindungi API key.');
  }
  if (!ALLOWED_GATEWAY_HOSTS.some((re) => re.test(parsed.hostname))) {
    throw new Error(`Host FIXPROM_BASE_URL tidak diizinkan (${parsed.hostname}).`);
  }
  return parsed.toString().replace(/\/+$/, '');
}

const TOOL_ALLOWED_ARG_KEYS = Object.freeze({
  fixprom_generate_ideas: [
    'topic',
    'category',
    'categoryId',
    'subcategoryId',
    'subcatName',
    'subcatDescription',
    'tropeArchetype',
    'cliffhangerStyle',
    'count',
    'tone',
    'targetAudience',
    'duration',
    'cameraMode',
    'dialogLanguage',
    'dialogueMode',
    'targetModel',
    'timeTravelLocationId',
    'episodeNumber',
    'totalEpisodes',
  ],
  fixprom_generate_storyboard: [
    'ideaTitle',
    'premise',
    'categoryId',
    'subcategoryId',
    'subcatName',
    'subcatDescription',
    'tropeArchetype',
    'cliffhangerStyle',
    'visualStyleId',
    'targetModel',
    'duration',
    'panelCount',
    'aspectRatio',
    'projectType',
    'cameraMode',
    'voiceoverLanguage',
    'dialogueMode',
    'includeVoiceover',
    'timeTravelLocationId',
    'episodeNumber',
    'totalEpisodes',
  ],
});

/**
 * Filters untrusted LLM tool arguments strictly to declared schema fields and ensures
 * `action` & `customApiKey` can NEVER be overwritten by prompt-injected arguments.
 */
export function buildSafeStdioToolPayload(toolName, rawArgs, customOpenAiKey = '') {
  const allowedKeys = TOOL_ALLOWED_ARG_KEYS[toolName] || [];
  const safeArgs = {};
  if (rawArgs && typeof rawArgs === 'object') {
    for (const key of allowedKeys) {
      if (Object.prototype.hasOwnProperty.call(rawArgs, key) && rawArgs[key] !== undefined) {
        safeArgs[key] = rawArgs[key];
      }
    }
  }

  const fixedAction =
    toolName === 'fixprom_generate_ideas'
      ? 'generate_viral_ideas'
      : toolName === 'fixprom_generate_storyboard'
        ? 'generate_storyboard'
        : '';

  if (!fixedAction) {
    throw new Error(`Tool tidak dikenal: ${toolName}`);
  }

  const trimmedOpenAiKey = String(customOpenAiKey || '').trim();
  return {
    ...safeArgs,
    action: fixedAction,
    ...(trimmedOpenAiKey ? { customApiKey: trimmedOpenAiKey } : {}),
  };
}

const FIXPROM_BASE_URL = process.env.FIXPROM_BASE_URL || DEFAULT_GATEWAY_URL;
const FIXPROM_API_KEY = process.env.FIXPROM_API_KEY || '';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';

// Inisialisasi Server MCP
export const server = new Server(
  {
    name: 'fixprom-mcp-server',
    version: '1.2.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * Daftar Tools yang disediakan Fixprom untuk AI Client
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'fixprom_list_categories',
        description:
          'Mendapatkan daftar 31 kategori konten video viral Fixprom (beserta status Highlight Viral 🔥 & urutan Pin ke Atas dari Admin Panel) dan framework ceritanya.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'fixprom_list_visual_styles',
        description:
          'Mendapatkan daftar gaya visual sinematik Fixprom (Ghibli, Ultra Photorealistic, Claymation, Stickman, Neon Music Video, dsb) beserta prompt keywords sinematik untuk image/video AI.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'fixprom_generate_ideas',
        description:
          'Menghasilkan 1-5 konsep ide video pendek viral berdaya retensi tinggi (hook 0-3s, premis alur cerita, konflik, rekomendasi visual, target audiens).',
        inputSchema: {
          type: 'object',
          properties: {
            topic: {
              type: 'string',
              description:
                'Topik atau fokus konten yang ingin dibuat (Contoh: "Dilema fresh graduate menolak tawaran kerja toxic" atau "POV prajurit Majapahit saat patroli malam")',
            },
            category: {
              type: 'string',
              description:
                'ID kategori Fixprom (misal: "relatable-animated", "time-travel", "stickman", "microdrama", "what-if", "affiliate-marketing")',
              default: 'relatable-animated',
            },
            subcategoryId: { type: 'string', description: 'ID subkategori / tema spesifik pilihan user (opsional)' },
            subcatName: { type: 'string', description: 'Nama subkategori pilihan user agar menjadi referensi utama terpadu' },
            subcatDescription: { type: 'string', description: 'Deskripsi subkategori pilihan user' },
            tropeArchetype: { type: 'string', description: 'Arketipe konflik/alur viral atau "auto"' },
            cliffhangerStyle: { type: 'string', description: 'Gaya penutup/cliffhanger atau "auto"' },
            cameraMode: {
              type: 'string',
              enum: ['auto', 'vlog_host', 'first_person_pov', 'cinematic_third_person'],
              default: 'auto',
            },
            dialogLanguage: { type: 'string', default: 'indonesian' },
            dialogueMode: { type: 'string', default: 'auto' },
            duration: { type: 'string', default: '15s' },
            timeTravelLocationId: { type: 'string' },
            count: {
              type: 'number',
              description: 'Jumlah konsep yang dihasilkan (1 - 5)',
              default: 3,
            },
            tone: {
              type: 'string',
              description:
                'Nada atau gaya bicara konten (misal: "satir-komedi", "dramatis-emosional", "santai-relatable")',
              default: 'satir-komedi',
            },
            targetAudience: {
              type: 'string',
              description:
                'Kelompok target penonton (misal: "Gen Z Indonesia", "Pekerja korporat", "Kreator pemula")',
              default: 'Gen Z dan Milenial Indonesia',
            },
          },
          required: ['topic'],
        },
      },
      {
        name: 'fixprom_generate_storyboard',
        description:
          'Merancang storyboard lengkap siap produksi untuk video AI (Google Veo, Kling, Luma Dream Machine, Midjourney). Berisi prompt gambar bahasa Inggris presisi, video prompt gerak kamera, dialog, narasi voiceover, dan sound effect.',
        inputSchema: {
          type: 'object',
          properties: {
            ideaTitle: {
              type: 'string',
              description: 'Judul konsep ide video',
            },
            premise: {
              type: 'string',
              description:
                'Premis alur cerita atau deskripsi mandiri user (diperlakukan sebagai Priority #1 bersama subkategori & parameter pilihan)',
            },
            categoryId: {
              type: 'string',
              description: 'ID kategori resmi Fixprom (31 kategori)',
            },
            subcategoryId: { type: 'string', description: 'ID subkategori / tema pilihan user' },
            subcatName: { type: 'string', description: 'Nama subkategori pilihan user' },
            subcatDescription: { type: 'string', description: 'Deskripsi subkategori pilihan user' },
            tropeArchetype: { type: 'string', description: 'Arketipe konflik/alur atau "auto"' },
            cliffhangerStyle: { type: 'string', description: 'Gaya penutup/cliffhanger atau "auto"' },
            cameraMode: {
              type: 'string',
              enum: ['auto', 'vlog_host', 'first_person_pov', 'cinematic_third_person'],
              default: 'auto',
            },
            duration: {
              type: 'string',
              description: 'Durasi target (5s, 8s, 10s, 15s, 30s, 60s, 90s, 1-3min; otomatis pecah klip <= 8d untuk Google Flow / >= 30s)',
              default: '15s',
            },
            aspectRatio: { type: 'string', enum: ['9:16', '16:9', '1:1', '4:5'], default: '9:16' },
            voiceoverLanguage: { type: 'string', enum: ['ID', 'EN', 'NONE'], default: 'ID' },
            dialogueMode: { type: 'string', enum: ['auto', 'none', 'character_dialogue', 'narration'], default: 'auto' },
            visualStyleId: {
              type: 'string',
              description:
                'ID Gaya visual (misal: "01_cinematic_realistic", "02_anime_ghibli", "07_claymation", "11_stickman")',
              default: '01_cinematic_realistic',
            },
            targetModel: {
              type: 'string',
              description:
                'Alat video AI target (misal: "google-veo-3-1", "kling-3-0", "runway-gen-4-5")',
              default: 'google-veo-3-1',
            },
            panelCount: {
              type: 'number',
              description: 'Jumlah panel adegan storyboard (default 9 panel)',
              default: 9,
            },
            dialogueLanguage: {
              type: 'string',
              description:
                'Bahasa dialog karakter (misal: "Bahasa Indonesia santai", "Bahasa Jawa", "English")',
              default: 'Bahasa Indonesia santai',
            },
          },
          required: ['ideaTitle', 'premise'],
        },
      },
    ],
  };
});

/**
 * Eksekusi Pemanggilan Tool
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const safeGatewayBase = validateFixpromGatewayUrl(FIXPROM_BASE_URL);
    const headers = {
      'Content-Type': 'application/json',
    };

    if (FIXPROM_API_KEY) {
      headers.Authorization = `Bearer ${FIXPROM_API_KEY}`;
    }

    // ── Tool 1: List Categories
    if (name === 'fixprom_list_categories') {
      const url = new URL(safeGatewayBase);
      url.searchParams.set('action', 'list_categories');
      const res = await fetch(url.toString(), { headers });
      const json = await res.json();
      return {
        content: [{ type: 'text', text: JSON.stringify(json, null, 2) }],
      };
    }

    // ── Tool 2: List Visual Styles
    if (name === 'fixprom_list_visual_styles') {
      const url = new URL(safeGatewayBase);
      url.searchParams.set('action', 'list_visual_styles');
      const res = await fetch(url.toString(), { headers });
      const json = await res.json();
      return {
        content: [{ type: 'text', text: JSON.stringify(json, null, 2) }],
      };
    }

    // ── Tool 3 & 4: Generate Ideas / Storyboard (strictly allowlisted args, non-overridable action)
    if (name === 'fixprom_generate_ideas' || name === 'fixprom_generate_storyboard') {
      const safeBody = buildSafeStdioToolPayload(name, args, OPENAI_API_KEY);
      const url = new URL(safeGatewayBase);
      url.searchParams.set('action', safeBody.action);
      const res = await fetch(url.toString(), {
        method: 'POST',
        headers,
        body: JSON.stringify(safeBody),
      });
      const json = await res.json();
      return {
        content: [{ type: 'text', text: JSON.stringify(json, null, 2) }],
      };
    }

    throw new Error(`Tool tidak dikenal: ${name}`);
  } catch (error) {
    return {
      isError: true,
      content: [{ type: 'text', text: `Error menjalankan tool Fixprom: ${error.message}` }],
    };
  }
});

// Jalankan transport stdio hanya ketika dieksekusi langsung sebagai CLI
async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Fixprom MCP Server running on stdio');
}

const isDirectExecution =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  run().catch((error) => {
    console.error('Fatal error running Fixprom MCP server:', error);
    process.exit(1);
  });
}
