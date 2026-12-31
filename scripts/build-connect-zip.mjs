import { FIXPROM_CONNECT_RELEASED } from '../src/lib/connect-release.mjs';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const CONNECT_ZIP_FILES = [
  'manifest.json', 'icon.png', 'import-proxy.js', 'popup.css',
  'popup.html', 'popup.js', 'rules.js', 'worker.js',
];

export function buildConnectZip() {
  return zipSync(Object.fromEntries(CONNECT_ZIP_FILES.map(name => [
    name, new Uint8Array(readFileSync(resolve(root, 'extension/connect', name))),
  ])), { level: 9, mtime: new Date('2026-01-01T00:00:00Z') });
}

if (FIXPROM_CONNECT_RELEASED && process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const target = resolve(root, 'dist/downloads/fixprom-connect.zip');
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, buildConnectZip());
  console.log('[connect] Packaged dist/downloads/fixprom-connect.zip');
}
