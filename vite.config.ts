import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({command}) => {
  const isBuild = command === 'build';

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'favicon-32x32.png',
          'og-cover.png',
          'offline.html',
          'brand/logo.svg',
          'icons/*.png',
          'photos/*.jpg',
        ],
        manifest: {
          id: '/',
          name: 'Antonio – Lomos & Costillas',
          short_name: 'Antonio',
          description:
            'Carta digital interactiva y pedidos por WhatsApp de Antonio – Lomos & Costillas en El Tambo, Huancayo.',
          lang: 'es-PE',
          categories: ['food', 'restaurants'],
          display: 'standalone',
          display_override: ['standalone', 'minimal-ui'],
          orientation: 'portrait',
          start_url: '/?source=pwa',
          scope: '/',
          theme_color: '#2A2B22',
          background_color: '#2A2B22',
          icons: [
            {
              src: '/icons/pwa-48x48.png',
              sizes: '48x48',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa-72x72.png',
              sizes: '72x72',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa-96x96.png',
              sizes: '96x96',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa-144x144.png',
              sizes: '144x144',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa-maskable-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: '/icons/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Ver carta',
              short_name: 'Carta',
              description: 'Explorar todos los lomos, costillas y típicos',
              url: '/?tab=carta&source=shortcut',
              icons: [{src: '/icons/pwa-96x96.png', sizes: '96x96', type: 'image/png'}],
            },
            {
              name: 'Mi pedido',
              short_name: 'Pedido',
              description: 'Revisar tu carrito y enviar por WhatsApp',
              url: '/?tab=pedido&source=shortcut',
              icons: [{src: '/icons/pwa-96x96.png', sizes: '96x96', type: 'image/png'}],
            },
            {
              name: 'Llamar / WhatsApp',
              short_name: 'Contacto',
              description: 'Ubicación, horarios y WhatsApp del local',
              url: '/?tab=info&source=shortcut',
              icons: [{src: '/icons/pwa-96x96.png', sizes: '96x96', type: 'image/png'}],
            },
          ],
          screenshots: [
            {
              src: '/icons/screenshot-carta.png',
              sizes: '540x960',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'Carta digital interactiva de Antonio',
            },
            {
              src: '/icons/screenshot-portada.png',
              sizes: '540x960',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'Portada Antonio Lomos & Costillas',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,jpg,woff,woff2}'],
          skipWaiting: true,
          clientsClaim: true,
          ...(isBuild
            ? {
                navigateFallback: '/index.html',
                navigateFallbackDenylist: [/^\/api\//],
              }
            : {
                navigateFallback: undefined,
              }),
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-stylesheets',
                expiration: {
                  maxEntries: 12,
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
                cacheName: 'google-fonts-webfonts',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: ({request}) => request.destination === 'image',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'antonio-images-v3',
                networkTimeoutSeconds: 4,
                expiration: {
                  maxEntries: 120,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              // Solo cachear endpoints API/JSON reales, nunca módulos TSX/TS de Vite dev
              urlPattern: /\/api\/(menu|settings).*$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'antonio-api-menu-v2',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
              },
            },
            {
              urlPattern: /^https:\/\/(wa\.me|maps\.google\.com|www\.google\.com)\/.*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'antonio-external-links',
                networkTimeoutSeconds: 4,
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
        },
      }),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'zustand',
        'zustand/middleware',
        'motion/react',
        'lucide-react',
        'qrcode',
        'workbox-window',
      ],
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
