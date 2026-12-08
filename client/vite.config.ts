import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Dev proxy target; override with VITE_API_PROXY (e.g. a second API on another port).
const API_TARGET = process.env.VITE_API_PROXY || 'http://localhost:4000';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'brand/logo-full.webp', 'brand/logo-mark.webp', 'apple-touch-icon.png', 'offline.html', 'brand/og-logo.png'],
      manifest: {
        name: 'Souqly — Every shop, one souq',
        short_name: 'Souqly',
        description: 'Souqly is a multi-vendor marketplace: every shop, one souq.',
        theme_color: '#0E5E5A',
        background_color: '#FBF8F3',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'en',
        shortcuts: [{ name: 'Rider', short_name: 'Rider', url: '/rider', icons: [{ src: '/pwa-192.png', sizes: '192x192', type: 'image/png' }] }],
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Only the shell is precached. Precaching every lazy route chunk (~5 MB) made the first visit
        // download the whole app in the background and compete with the page the user is looking at.
        // Route chunks are hashed and immutable, so they are cached on first use instead.
        globPatterns: ['**/*.{html,css,svg,png,webp,woff2}', 'assets/{index,react,query,i18n,radix,zod,socket,ui}-*.js'],
        globIgnores: ['**/leaflet-*.css'],
        // Web push + notification click handlers (plain script in public/).
        importScripts: ['/push-sw.js'],
        // SPA shell is precached, so client routes work offline. Routes on the denylist
        // (server-rendered or API) are never served the shell. `offline.html` is precached as a
        // self-contained fallback page; the shell also shows an in-app offline notice.
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//, /^\/socket\.io/, /^\/sitemap\.xml$/, /^\/robots\.txt$/],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/') && url.pathname.endsWith('.js'),
            handler: 'CacheFirst',
            options: { cacheName: 'route-chunks', expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 } },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      '/uploads': { target: API_TARGET, changeOrigin: true },
      '/socket.io': { target: API_TARGET, changeOrigin: true, ws: true },
      '/sitemap.xml': { target: API_TARGET, changeOrigin: true },
      '/robots.txt': { target: API_TARGET, changeOrigin: true },
    },
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Long-lived vendor chunks cache across deploys; app code changes don't bust them.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          query: ['@tanstack/react-query', 'axios', 'zustand'],
          i18n: ['i18next', 'react-i18next', 'i18next-browser-languagedetector'],
          // Large libraries the shell always needs: their own chunks so app deploys don't bust them.
          zod: ['zod'],
          socket: ['socket.io-client'],
          ui: ['sonner', 'tailwind-merge', 'clsx', 'react-helmet-async'],
          radix: [
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-select',
            '@radix-ui/react-switch',
            '@radix-ui/react-tabs',
            '@radix-ui/react-tooltip',
          ],
        },
      },
    },
  },
});
