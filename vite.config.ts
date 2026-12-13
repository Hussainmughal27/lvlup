import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves the repo under /<RepoName>/ (case sensitive, so it is
// read from the workflow's GITHUB_REPOSITORY, not typed). Cloudflare and
// localhost use /.
const REPO = process.env.GITHUB_REPOSITORY?.split('/')[1] || 'LVLUP';
const BASE = process.env.GITHUB_PAGES === 'true' ? `/${REPO}/` : '/';

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'icon-maskable-512.png'],
      workbox: {
        // Cache the app shell AND the exercise photos so everything works in a
        // gym with no signal.
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,jpeg,webp,woff2}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/\/audio\//, /\/media\//],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Voice clips are cached the first time they are played or shown.
        runtimeCaching: [
          {
            // Fonts are fetched once, then kept for offline use.
            urlPattern: ({ url }: { url: URL }) =>
              url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'atrova-fonts-v1',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }: { url: URL }) => url.pathname.startsWith(`${BASE}audio/`),
            handler: 'CacheFirst',
            options: {
              cacheName: 'lvlup-audio-v2',
              expiration: { maxEntries: 300 },
            },
          },
        ],
      },
      manifest: {
        id: BASE,
        start_url: BASE,
        scope: BASE,
        orientation: 'portrait',
        categories: ['health', 'fitness', 'sports'],
        name: 'Atrova',
        short_name: 'Atrova',
        description: 'Train sharp. Rise. Your plan, your gym, your progress.',
        theme_color: '#0A0A0B',
        background_color: '#0A0A0B',
        display: 'standalone',
        icons: [
          {
            src: `${BASE}icon-192.png`,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${BASE}icon-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: `${BASE}icon-maskable-512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
});