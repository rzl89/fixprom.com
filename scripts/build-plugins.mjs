import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const PUBLIC = resolve(ROOT, 'public');
const PY_SCRIPT = resolve(__dirname, 'build_plugins.py');

const MERGED_PREVIEW_ALIASES = {
  'product-9-panel-campaign-storyboard': '9-panel-product-campaign-generator.jpg',
  'product-flat-lay-studio': 'ai-product-flat-lay-generator.jpg',
  'brand-logo-sculpture-studio': 'brand-logo-ice-sculpture.jpg',
  'food-commercial-hero-studio': 'cinematic-food-advertising.jpg',
  'fashion-editorial-poster': 'personal-high-fashion-poster.jpg',
};
const MERGED_SOURCE_PREVIEW_IDS = new Set([
  '9-panel-product-campaign-generator',
  'ai-product-flat-lay-generator',
  'brand-logo-ice-sculpture',
  'cinematic-food-advertising',
  'personal-high-fashion-poster',
]);

function syncAiImageToolPreviewsManifest() {
  const toolsDir = resolve(PUBLIC, 'previews', 'ai-image-tools', 'tools');
  const manifestPath = resolve(ROOT, 'src', 'data', 'ai-image-tools-previews.json');
  mkdirSync(toolsDir, { recursive: true });

  const allowedExts = new Set(['.jpg', '.jpeg', '.png', '.webp']);
  const map = {};
  if (existsSync(toolsDir)) {
    const files = readdirSync(toolsDir).sort();
    for (const file of files) {
      const ext = extname(file).toLowerCase();
      if (!allowedExts.has(ext)) continue;
      const base = file.slice(0, -ext.length).trim();
      const normalizedId = base.replace(/^(?:#\d+|0\d|\d{2,})[-_.\s]+/, '').toLowerCase();
      if (normalizedId && !MERGED_SOURCE_PREVIEW_IDS.has(normalizedId)) {
        map[normalizedId] = `/previews/ai-image-tools/tools/${file}`;
      }
    }
  }

  for (const [toolId, sourceFile] of Object.entries(MERGED_PREVIEW_ALIASES)) {
    if (existsSync(resolve(toolsDir, sourceFile))) {
      map[toolId] = `/previews/ai-image-tools/tools/${sourceFile}`;
    }
  }

  const nextJson = JSON.stringify(map, null, 2) + '\n';
  const prevJson = existsSync(manifestPath) ? readFileSync(manifestPath, 'utf8') : '';
  if (prevJson !== nextJson) {
    writeFileSync(manifestPath, nextJson, 'utf8');
  }
  console.log(`[prebuild] Synced AI Image Tools preview manifest (${Object.keys(map).length} active template previews)`);
}

function tryPythonBuild() {
  const candidates = [
    ['python3', [PY_SCRIPT]],
    ['python', [PY_SCRIPT]],
    ['py', ['-3', PY_SCRIPT]],
  ];
  for (const [cmd, args] of candidates) {
    try {
      execFileSync(cmd, args, { cwd: ROOT, stdio: 'pipe' });
      console.log(`[prebuild] Built plugin ZIP via ${cmd} scripts/build_plugins.py`);
      return true;
    } catch {
      // Try next candidate
    }
  }
  return false;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const [name, content] of Object.entries(entries)) {
    const nameBuf = Buffer.from(name, 'utf8');
    const rawBuf = Buffer.from(content, 'utf8');
    const compBuf = deflateRawSync(rawBuf);
    const sum = crc32(rawBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5821, 12);
    localHeader.writeUInt32LE(sum, 14);
    localHeader.writeUInt32LE(compBuf.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5821, 14);
    centralHeader.writeUInt32LE(sum, 16);
    centralHeader.writeUInt32LE(compBuf.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compBuf.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const entryCount = Object.keys(entries).length;
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entryCount, 8);
  endRecord.writeUInt16LE(entryCount, 10);
  endRecord.writeUInt32LE(centralBuf.length, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, endRecord]);
}

function buildWithNodeFallback() {
  const claudeZipSkillPath = resolve(PUBLIC, 'fixprom-openapi.json');
  const openapiText = readFileSync(claudeZipSkillPath, 'utf8');
  const pySource = readFileSync(PY_SCRIPT, 'utf8');
  const skillMatch = pySource.match(/THIN_SKILL_MD = """([\s\S]*?)"""/);
  const thinSkillMd = skillMatch ? skillMatch[1] : '';

  const pluginManifest = {
    $schema: 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json',
    name: 'flowstoryboard-pro',
    version: '2.6.0',
    description:
      'Authenticated Fixprom FlowStoryboard Pro MCP Plugin v2.6 (24 isolated categories, 26 visual styles, optional Reference+Model Toggle: JSON and image rendering with no Fixprom credits via remote MCP, Time Travel locations, 9-model AI Gallery, Fashion-only OUTFIT 3 QUARTER VIEW in CODE BLOCK 1). Requires Fixprom Creator Pro OAuth 2.1 login or API Key (fxp_...).',
    author: {
      name: 'Fixprom Creative Engine',
      url: 'https://www.fixprom.com',
    },
    homepage: 'https://www.fixprom.com',
    keywords: [
      'storyboard',
      'prompt engineering',
      'Google Flow',
      'Veo 3.1',
      'Kling 3.0',
      'Runway Gen-4.5',
      'Seedance 2.5',
      'Luma Ray 3.2',
      'Wan 2.2',
      'MCP',
      'Fixprom',
    ],
    skills: './skills/',
    mcpServers: './.mcp.json',
    interface: {
      displayName: 'FlowStoryboard Pro',
      shortDescription: '1-session quick-pick workflow + photo upload in chat + 9-panel storyboard',
      longDescription:
        'Authenticated Fixprom MCP plugin for ChatGPT, Claude, and Gemini with 1-session quick-pick project menu, all parameters in one message, direct chat photo upload (IMAGE_A/IMAGE_B), 9-model AI Gallery, Fashion-only OUTFIT 3 QUARTER VIEW embedded in CODE BLOCK 1, and 9-panel image & video JSON prompts.',
      developerName: 'Fixprom Creative Engine',
      category: 'Productivity',
      capabilities: ['Interactive', 'Read', 'Write'],
      websiteURL: 'https://www.fixprom.com',
      privacyPolicyURL: 'https://www.fixprom.com/#/privacy',
      defaultPrompt: [
        'Mulai FlowStoryboard Pro — tampilkan semua pilihan cepat parameter sekaligus dalam 1 pesan',
        'Buatkan iklan produk dengan upload foto produk dan model di chat',
        'Buat storyboard sinematik 9 panel dari 24 kategori viral',
      ],
    },
  };

  const mcpJson = {
    mcpServers: {
      fixprom: {
        type: 'http',
        url: 'https://www.fixprom.com/api/mcp',
      },
    },
  };

  const manifestText = JSON.stringify(pluginManifest, null, 2);
  const mcpText = JSON.stringify(mcpJson, null, 2);

  const zipBuf = buildZipBuffer({
    'plugin.json': manifestText,
    '.codex-plugin/plugin.json': manifestText,
    '.mcp.json': mcpText,
    'openapi-fixprom.json': openapiText,
    'skills/flowstoryboard-pro/SKILL.md': thinSkillMd,
  });

  const outPath = resolve(PUBLIC, 'FlowStoryboard_Pro.zip');
  writeFileSync(outPath, zipBuf);
  console.log(`[prebuild] Wrote FlowStoryboard_Pro.zip via Node fallback (${zipBuf.length} bytes)`);

  const claudeZipBuf = buildZipBuffer({
    'SKILL.md': thinSkillMd,
    'README-CLAUDE.md':
      '# FlowStoryboard Pro v2.6 - Panduan Claude Web & Claude Desktop\n\nUnggah FlowStoryboard_Pro-Claude.zip ke Claude Skills dan sambungkan https://www.fixprom.com/api/mcp di Claude Connectors.\n',
  });
  writeFileSync(resolve(PUBLIC, 'FlowStoryboard_Pro-Claude.zip'), claudeZipBuf);
}

syncAiImageToolPreviewsManifest();
if (!tryPythonBuild()) {
  buildWithNodeFallback();
}
