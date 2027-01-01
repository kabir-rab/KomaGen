import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const icon = (n, purpose = 'any') => ({
  src: `icons/${purpose === 'maskable' ? 'maskable' : 'icon'}-${n}x${n}.png`,
  sizes: `${n}x${n}`,
  type: 'image/png',
  purpose,
});

// Build only: the dev server needs inline scripts and a websocket.
const csp = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [{
    tag: 'meta',
    injectTo: 'head-prepend',
    attrs: {
      'http-equiv': 'Content-Security-Policy',
      content: [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: blob:",
        "connect-src 'self' https://generativelanguage.googleapis.com",
        "object-src 'none'",
        "base-uri 'self'",
      ].join('; '),
    },
  }],
};

export default defineConfig({
  base: './', // relative paths work under https://<user>.github.io/KomaGen-/
  plugins: [
    csp,
    react(),
    VitePWA({
      registerType: 'prompt',
      manifest: {
        name: 'KomaGen — AI Manga Studio',
        short_name: 'KomaGen',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0A0A0C',
        theme_color: '#0A0A0C',
        icons: [...[72, 96, 128, 144, 152, 192, 384, 512].map((n) => icon(n)), icon(512, 'maskable')],
      },
      workbox: { maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, globPatterns: ['**/*.{mjs,js,css,html,png,jpg,svg,woff2}'] },
    }),
  ],
});
