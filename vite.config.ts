import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';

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

        const urlPath = req.url.split('?')[0];
        let routeName = urlPath.replace('/api/', '');
        if (routeName === 'admin-settings') routeName = 'admin-users';
        if (routeName === 'byok') routeName = 'manage-apikey';
        const filePath = path.resolve(import.meta.dirname, `./api/${routeName}.js`);

        try {
          const fs = await import('fs');
          if (!fs.existsSync(filePath)) {
            return next();
          }

          // Parse body if POST/PUT/PATCH
          let body: any = {};
          if (['POST', 'PUT', 'PATCH'].includes(req.method || '')) {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(chunk as Buffer);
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
            json(data: any) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
              return this;
            },
            send(data: any) {
              res.end(data);
              return this;
            },
          });

          const mod = await import(`${filePath}?t=${Date.now()}`);
          if (typeof mod.default === 'function') {
            await mod.default(enhancedReq, enhancedRes);
          } else {
            next();
          }
        } catch (err: any) {
          console.error('[API Dev Server Error]', err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, message: err.message }));
        }
      });
    },
  };
}

export default defineConfig({
  base: './',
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
