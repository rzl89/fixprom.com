#!/usr/bin/env node

/**
 * Fixprom Model Context Protocol (MCP) Server
 * Standard stdio transport for Claude Desktop, Cursor, Windsurf, and custom AI agents.
 * Connects to Fixprom Public Gateway API (https://fixprom.com/api/v1-tools).
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const FIXPROM_BASE_URL = process.env.FIXPROM_BASE_URL || 'https://fixprom.com/api/v1-tools';
const FIXPROM_API_KEY = process.env.FIXPROM_API_KEY || '';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';

// Inisialisasi Server MCP
const server = new Server(
  {
    name: 'fixprom-mcp-server',
    version: '1.0.0',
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
        description: 'Mendapatkan daftar 21+ kategori konten video viral Fixprom beserta deskripsi dan framework ceritanya (POV sejarah, animasi stickman, komedi satir, horor, dsb).',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'fixprom_list_visual_styles',
        description: 'Mendapatkan 14 gaya visual sinematik Fixprom (Ghibli, Ultra Photorealistic, Claymation, Stickman, Neon Music Video, dsb) beserta prompt keywords sinematik untuk image/video AI.',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'fixprom_generate_ideas',
        description: 'Menghasilkan 3-5 konsep ide video pendek viral berdaya retensi tinggi (hook 0-3s, premis alur cerita, konflik, rekomendasi visual, target audiens).',
        inputSchema: {
          type: 'object',
          properties: {
            topic: {
              type: 'string',
              description: 'Topik atau fokus konten yang ingin dibuat (Contoh: "Dilema fresh graduate menolak tawaran kerja toxic" atau "POV prajurit Majapahit saat patroli malam")',
            },
            category: {
              type: 'string',
              description: 'ID kategori Fixprom (misal: "relatable-animation", "time-travel", "stickman-daily", "horror-mystery")',
              default: 'relatable-animation',
            },
            count: {
              type: 'number',
              description: 'Jumlah konsep yang dihasilkan (1 - 5)',
              default: 3,
            },
            tone: {
              type: 'string',
              description: 'Nada atau gaya bicara konten (misal: "satir-komedi", "dramatis-emosional", "santai-relatable")',
              default: 'satir-komedi',
            },
            targetAudience: {
              type: 'string',
              description: 'Kelompok target penonton (misal: "Gen Z Indonesia", "Pekerja korporat", "Kreator pemula")',
              default: 'Gen Z dan Milenial Indonesia',
            },
          },
          required: ['topic'],
        },
      },
      {
        name: 'fixprom_generate_storyboard',
        description: 'Merancang storyboard 9-panel lengkap siap produksi untuk video AI (Google Veo, Kling, Luma Dream Machine, Midjourney). Berisi prompt gambar bahasa Inggris presisi, video prompt gerak kamera, dialog, narasi voiceover, dan sound effect.',
        inputSchema: {
          type: 'object',
          properties: {
            ideaTitle: {
              type: 'string',
              description: 'Judul konsep ide video',
            },
            premise: {
              type: 'string',
              description: 'Premis alur cerita lengkap (awal -> eskalasi -> puncak konflik -> twist/ending)',
            },
            visualStyleId: {
              type: 'string',
              description: 'ID Gaya visual (misal: "cinematic_realistic", "anime_ghibli", "claymation", "stickman", "vintage_35mm")',
              default: 'cinematic_realistic',
            },
            targetModel: {
              type: 'string',
              description: 'Alat video AI target (misal: "google-veo-2", "kling-2-1", "luma-dream-machine", "runway-gen3")',
              default: 'google-veo-2',
            },
            panelCount: {
              type: 'number',
              description: 'Jumlah panel adegan storyboard (default 9 panel)',
              default: 9,
            },
            dialogueLanguage: {
              type: 'string',
              description: 'Bahasa dialog karakter (misal: "Bahasa Indonesia santai", "Bahasa Jawa", "English")',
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
    const headers = {
      'Content-Type': 'application/json',
    };

    if (FIXPROM_API_KEY) {
      headers['Authorization'] = `Bearer ${FIXPROM_API_KEY}`;
    }

    // ── Tool 1: List Categories
    if (name === 'fixprom_list_categories') {
      const res = await fetch(`${FIXPROM_BASE_URL}?action=list_categories`, { headers });
      const json = await res.json();
      return {
        content: [{ type: 'text', text: JSON.stringify(json, null, 2) }],
      };
    }

    // ── Tool 2: List Visual Styles
    if (name === 'fixprom_list_visual_styles') {
      const res = await fetch(`${FIXPROM_BASE_URL}?action=list_visual_styles`, { headers });
      const json = await res.json();
      return {
        content: [{ type: 'text', text: JSON.stringify(json, null, 2) }],
      };
    }

    // ── Tool 3: Generate Ideas
    if (name === 'fixprom_generate_ideas') {
      const res = await fetch(FIXPROM_BASE_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'generate_viral_ideas',
          customApiKey: OPENAI_API_KEY || undefined,
          ...args,
        }),
      });
      const json = await res.json();
      return {
        content: [{ type: 'text', text: JSON.stringify(json, null, 2) }],
      };
    }

    // ── Tool 4: Generate Storyboard
    if (name === 'fixprom_generate_storyboard') {
      const res = await fetch(FIXPROM_BASE_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'generate_storyboard',
          customApiKey: OPENAI_API_KEY || undefined,
          ...args,
        }),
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

// Jalankan transport stdio
async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Fixprom MCP Server running on stdio');
}

run().catch((error) => {
  console.error('Fatal error running Fixprom MCP server:', error);
  process.exit(1);
});
