import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import type { Plugin } from 'vite';

// Content-Security-Policy: the browser itself refuses any connection to
// another website. The only exceptions are the four relay servers that carry
// the (locked) supervisor conversation, so no other data can leave the device
// even if something in the app tried. (Only added to the built app; the dev
// server needs more.)
const RELAYS = ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom'];
const CSP =
  "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; " +
  `script-src 'self'; connect-src 'self' ${RELAYS.join(' ')}; worker-src 'self'; ` +
  "font-src 'self' data:; media-src 'self' blob:; " +
  "object-src 'none'; base-uri 'self'; form-action 'none'";

function csp(): Plugin {
  return {
    name: 'csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      );
    },
  };
}

// base './' keeps every path relative, so the same build works on
// GitHub Pages (any repository name) and from a local preview.
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    // The day this copy of the app was built. Shown on the What's new screen,
    // so "am I running the version I think I am?" has an answer on the device
    // itself, with no internet and nothing to look up.
    __BUILT_AT__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [
    react(),
    csp(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/*.png', 'icons/*.svg', 'dict/*'],
      manifest: {
        name: 'Thesis Lab',
        short_name: 'Thesis Lab',
        description: 'Offline lab notebook and thesis tracker',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#3d7bd9',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,webp,svg,ico,webmanifest,woff2,dic,aff}'],
        // The two walking people are about 34 MB between them. Everything the
        // notebook needs is kept on the device from the first visit; the
        // people are fetched when they are first shown and kept from then on,
        // so installing the app does not begin with a 34 MB download.
        // The wings are the same bargain as the people below: four rooms is
        // about four megabytes of pictures, and none of it is needed to sign
        // in, open the notebook or record a result. A room is fetched the
        // first time you walk into it and kept from then on, so it is there
        // offline afterwards without making the first install carry it.
        // The detailed campus is the same bargain again: four pictures of
        // about two megabytes, none of which is needed unless somebody
        // zooms in. Fetched on the first zoom, kept from then on.
        globIgnores: ['**/lab/people/**', '**/wings/**', '**/campus/hi/**'],
        maximumFileSizeToCacheInBytes: 14 * 1024 * 1024,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/lab\/people\//, /^\/wings\//, /^\/campus\/hi\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }: { url: URL }) => url.pathname.includes('/wings/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'bawars-lab-wings',
              // Six faces a room, and room enough for every wing of the
              // campus once they are all built.
              expiration: { maxEntries: 120 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }: { url: URL }) => url.pathname.includes('/campus/hi/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'bawars-lab-campus',
              expiration: { maxEntries: 8 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }: { url: URL }) => url.pathname.includes('/lab/people/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'bawars-lab-people',
              expiration: { maxEntries: 16 },
              cacheableResponse: { statuses: [0, 200] },
              rangeRequests: true,
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
