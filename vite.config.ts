import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
        manifest: {
          id: '/',
          name: 'VastraLoom ERP',
          short_name: 'VastraLoom',
          description: 'Garments & Textile Retail SaaS PWA ERP for Readymade Apparel, Per-Meter Fabric Rolls, POS Billing, Alterations, Attendance & Payroll.',
          theme_color: '#0F172A',
          background_color: '#F8FAFC',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,jpg}'],
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Local dev & AI Studio preview server for /api/sync (mirrors Cloudflare Pages Function /functions/api/sync.js)
      {
        name: 'cloudflare-sync-dev-endpoint',
        configureServer(server) {
          const syncFilePath = path.resolve(__dirname, 'dev-dist', 'erp-cloud-sync.json');
          server.middlewares.use('/api/sync', (req, res) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

            if (req.method === 'OPTIONS') {
              res.statusCode = 204;
              res.end();
              return;
            }

            if (req.method === 'GET') {
              try {
                if (fs.existsSync(syncFilePath)) {
                  const raw = fs.readFileSync(syncFilePath, 'utf-8');
                  const parsed = JSON.parse(raw);
                  const isMeta = req.url?.includes('mode=meta');
                  res.statusCode = 200;
                  res.end(
                    JSON.stringify({
                      ok: true,
                      engine: 'Cloudflare-Sync',
                      version: parsed.version || 1,
                      updatedAt: parsed.updatedAt || null,
                      deviceId: parsed.deviceId || null,
                      ...(isMeta ? {} : { state: parsed.state || null }),
                    })
                  );
                  return;
                }
              } catch {
                // ignore read error
              }
              res.statusCode = 200;
              res.end(
                JSON.stringify({
                  ok: true,
                  engine: 'Cloudflare-Sync',
                  version: 0,
                  updatedAt: null,
                  state: null,
                })
              );
              return;
            }

            if (req.method === 'POST') {
              let bodyStr = '';
              req.on('data', (chunk) => {
                bodyStr += chunk;
              });
              req.on('end', () => {
                try {
                  const parsed = JSON.parse(bodyStr || '{}');
                  if (!parsed.state) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ ok: false, error: 'Missing state' }));
                    return;
                  }
                  const dir = path.dirname(syncFilePath);
                  if (!fs.existsSync(dir)) {
                    fs.mkdirSync(dir, { recursive: true });
                  }
                  const payload = {
                    version: Number(parsed.version) || Date.now(),
                    updatedAt: new Date().toISOString(),
                    deviceId: parsed.deviceId || 'dev',
                    state: parsed.state,
                  };
                  fs.writeFileSync(syncFilePath, JSON.stringify(payload));
                  res.statusCode = 200;
                  res.end(
                    JSON.stringify({
                      ok: true,
                      engine: 'Cloudflare-Sync',
                      version: payload.version,
                      updatedAt: payload.updatedAt,
                    })
                  );
                } catch (e) {
                  res.statusCode = 500;
                  res.end(
                    JSON.stringify({
                      ok: false,
                      error: e instanceof Error ? e.message : 'Write failed',
                    })
                  );
                }
              });
              return;
            }

            res.statusCode = 405;
            res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
