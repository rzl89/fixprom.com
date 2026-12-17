import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const MAX_DEV_API_BODY_BYTES = 15 * 1024 * 1024;
const SAFE_API_ROUTE_RE = /^[a-z0-9-]+$/i;

export function resolveSafeApiDevFilePath(
  rootDir: string,
  rawUrl: string
): { filePath: string; urlPath: string } | null {
  if (!rawUrl || !rawUrl.startsWith('/api/')) return null;

  let decodedPath = '';
  try {
    decodedPath = decodeURIComponent(rawUrl.split('?')[0]);
  } catch {
    return null;
  }

  if (!decodedPath.startsWith('/api/')) return null;
  let routeName = decodedPath.slice('/api/'.length);
  if (routeName === 'admin-settings') routeName = 'admin-users';
  if (routeName === 'ai-image-tools-admin') routeName = 'admin-users';
  if (routeName === 'byok') routeName = 'manage-apikey';
  if (routeName === 'image-to-prompt') routeName = 'generate';
  if (
    routeName === 'duitku-create-invoice' ||
    routeName === 'duitku-callback' ||
    routeName === 'duitku-return'
  ) {
    routeName = 'duitku';
  }
  if (
    routeName === 'check-email' ||
    routeName === 'check-device' ||
    routeName === 'verify-turnstile'
  ) {
    routeName = 'auth-shield';
  }

  // Strict single-segment alphanumeric/hyphen allowlist + resolved directory containment
  if (!SAFE_API_ROUTE_RE.test(routeName)) {
    return null;
  }

  const apiDir = path.resolve(rootDir, 'api');
  const filePath = path.resolve(apiDir, `${routeName}.js`);
  if (!filePath.startsWith(apiDir + path.sep)) {
    return null;
  }

  return { filePath, urlPath: decodedPath };
}

function syncToolPreviewsManifest(rootDir: string) {
  const toolsDir = path.resolve(rootDir, 'public/previews/ai-image-tools/tools');
  const manifestPath = path.resolve(rootDir, 'src/data/ai-image-tools-previews.json');
  fs.mkdirSync(toolsDir, { recursive: true });
  const allowed = new Set(['.jpg', '.jpeg', '.png', '.webp']);
  const map: Record<string, string> = {};
  for (const file of fs.readdirSync(toolsDir).sort()) {
    const ext = path.extname(file).toLowerCase();
    if (!allowed.has(ext)) continue;
    const base = file.slice(0, -ext.length).trim();
    const id = base.replace(/^(?:#\d+|0\d|\d{2,})[-_.\s]+/, '').toLowerCase();
    if (id) map[id] = `/previews/ai-image-tools/tools/${file}`;
  }
  const nextJson = JSON.stringify(map, null, 2) + '\n';
  const prevJson = fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath, 'utf8') : '';
  if (prevJson !== nextJson) {
    fs.writeFileSync(manifestPath, nextJson, 'utf8');
  }
}

function aiImageToolPreviewsPlugin(): Plugin {
  const rootDir = import.meta.dirname;
  return {
    name: 'ai-image-tool-previews-sync',
    buildStart() {
      syncToolPreviewsManifest(rootDir);
    },
    configureServer(server) {
      syncToolPreviewsManifest(rootDir);
      const toolsDir = path.resolve(rootDir, 'public/previews/ai-image-tools/tools');
      server.watcher.add(toolsDir);
      const resync = (changedPath: string) => {
        if (changedPath.includes(path.join('previews', 'ai-image-tools', 'tools'))) {
          syncToolPreviewsManifest(rootDir);
        }
      };
      server.watcher.on('add', resync);
      server.watcher.on('unlink', resync);
    },
  };
}

function apiDevPlugin(): Plugin {
  return {
    name: 'api-dev-server',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }

        const resolved = resolveSafeApiDevFilePath(import.meta.dirname, req.url);
        if (!resolved) {
          return next();
        }
        const { filePath, urlPath } = resolved;

        try {
          if (!fs.existsSync(filePath)) {
            return next();
          }

          // Parse body if POST/PUT/PATCH with strict byte limit
          let body: unknown = {};
          if (['POST', 'PUT', 'PATCH'].includes(req.method || '')) {
            const chunks: Buffer[] = [];
            let totalBytes = 0;
            for await (const chunk of req) {
              const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
              totalBytes += buf.byteLength;
              if (totalBytes > MAX_DEV_API_BODY_BYTES) {
                res.statusCode = 413;
                res.setHeader('Content-Type', 'application/json');
                res.end(
                  JSON.stringify({
                    success: false,
                    error: 'PAYLOAD_TOO_LARGE',
                    message: 'Ukuran request melebihi batas maksimum server dev.',
                  })
                );
                return;
              }
              chunks.push(buf);
            }
            const rawBody = Buffer.concat(chunks).toString();
            if (rawBody) {
              try {
                body = JSON.parse(rawBody);
              } catch {
                body = rawBody;
              }
            }
          }

          const parsedUrl = new URL(req.url, 'http://localhost');
          const query: Record<string, string> = Object.fromEntries(parsedUrl.searchParams.entries());
          if (urlPath === '/api/byok' && !query.scope) {
            query.scope = 'byok';
          }
          const enhancedReq = Object.assign(req, { body, query });

          const enhancedRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return this;
            },
            json(data: unknown) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
              return this;
            },
            send(data: unknown) {
              res.end(data as string | Buffer);
              return this;
            },
          });

          const fileUrl = `${pathToFileURL(filePath).href}?t=${Date.now()}`;
          const mod = await import(fileUrl);
          if (typeof mod.default === 'function') {
            await mod.default(enhancedReq, enhancedRes);
          } else {
            next();
          }
        } catch (err: unknown) {
          console.error('[API Dev Server Error]', err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              success: false,
              message: err instanceof Error ? err.message : 'Internal Dev Server Error',
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss(), aiImageToolPreviewsPlugin(), apiDevPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});
