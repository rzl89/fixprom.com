import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (relativePath: string) =>
  fs.readFileSync(path.resolve(process.cwd(), relativePath), 'utf-8');

describe('Gemini Bridge Runner removal', () => {
  it('deletes the page and removes its lazy route and aliases', () => {
    expect(fs.existsSync(path.resolve(process.cwd(), 'src/pages/gemini-runner-page.tsx'))).toBe(false);
    const app = read('src/App.tsx');
    expect(app).not.toMatch(/GeminiRunnerPage|gemini-runner/);
    expect(app).not.toMatch(/path="\/runner"/);
  });

  it('removes the settings shortcut and the Developer Tools bridge entry points', () => {
    const settings = read('src/pages/settings-page.tsx');
    expect(settings).not.toMatch(/gemini-runner|Gemini Bridge Runner|Pemilih parameter 1-klik untuk Gemini/);
    const developerTools = read('src/pages/developer-tools-page.tsx');
    expect(developerTools).not.toMatch(/gemini-runner|Gemini Bridge Runner|GEMINI_BRIDGE_SKILL_MD|SKILL\.md/);
    expect(developerTools).not.toMatch(/Gems? Bridge|Gemini Gem/);
    expect(developerTools).toContain("id: 'gemini'");
    expect(developerTools).toContain('GeminiTab');
    expect(developerTools).not.toMatch(/Gemini CLI|geminiMcpConfig|gemini-mcp-cfg/);
    expect(developerTools).toContain('https://gemini.google.com/apps');
  });

  it('keeps Gemini CLI MCP support while dropping every bridge reference from config and docs', () => {
    const vercel = JSON.parse(read('vercel.json'));
    const noIndex = vercel.headers.find(
      (entry: { headers: Array<{ key: string; value: string }> }) =>
        entry.headers.some((header) => header.key === 'X-Robots-Tag')
    );
    expect(JSON.stringify(noIndex)).not.toMatch(/gemini-runner|runner/);
    expect(vercel.rewrites.some((entry: { source: string }) => /gemini-runner|\/runner/.test(entry.source))).toBe(false);
    expect(vercel.redirects.some((entry: { source: string }) => /gemini-runner|\/runner/.test(entry.source))).toBe(false);

    const prerender = read('scripts/prerender-seo-pages.mjs');
    expect(prerender).not.toMatch(/gemini-runner|\/runner/);

    const filesWithoutBridgeMentions = [
      'api/mcp.js',
      'src/lib/flowstoryboard/mcp-quick-pick-catalog.mjs',
      'DESIGN.md',
    ];
    for (const file of filesWithoutBridgeMentions) {
      expect(read(file), file).not.toMatch(/gemini[-_ ]?runner|Bridge Runner/i);
    }
    expect(read('api/mcp.js')).toContain('Gemini CLI');
  });
});
