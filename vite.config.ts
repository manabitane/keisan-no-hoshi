import { defineConfig, type ViteUserConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readdir, stat, writeFile } from 'node:fs/promises'
import { getManifest } from 'workbox-build'
import {
  APP_CACHE_PREFIX,
  APP_ICONS,
  APP_NAME,
  APP_THEME_COLOR,
} from './src/pwa/identity'

declare const self: {
  location: { origin: string }
  registration: { scope: string }
}

const legacyBase = '/math-planet/'
const githubPagesBase = '/keisan-no-hoshi/'

const createConfig = (base: string): ViteUserConfig => ({
  base,
  define: {
    __PWA_BUILD_ID__: JSON.stringify(
      process.env.PWA_BUILD_ID ?? 'phase-18.1-ui',
    ),
  },
  plugins: [
    react(),
    VitePWA({
      strategies: 'generateSW',
      injectRegister: false,
      registerType: 'prompt',
      scope: base,
      filename: 'sw.js',
      includeAssets: [
        'icons.svg',
        APP_ICONS.favicon,
        'icons/*.png',
        'pwa-coordination.js',
      ],
      manifest: {
        // Keep the installed app's identity on its origin even when its entry changes.
        id: legacyBase,
        name: APP_NAME,
        short_name: APP_NAME,
        lang: 'ja',
        start_url: base,
        scope: base,
        display: 'standalone',
        theme_color: APP_THEME_COLOR,
        background_color: APP_THEME_COLOR,
        icons: [
          {
            src: APP_ICONS.small,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: APP_ICONS.large,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: APP_ICONS.maskable,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        cacheId: APP_CACHE_PREFIX,
        clientsClaim: false,
        skipWaiting: false,
        // Precache activation removes obsolete entries in our cache, not other apps' caches.
        cleanupOutdatedCaches: false,
        importScripts: ['pwa-coordination.js'],
        globPatterns: ['index.html', 'assets/*.js', 'assets/*.css', 'art/*.webp'],
        navigateFallback: 'index.html',
        navigateFallbackAllowlist: [new RegExp(`^${base}`)],
        navigateFallbackDenylist: [new RegExp(`^${base}(?:assets|icons)/`)],
        runtimeCaching: [
          {
            urlPattern: ({ request, url }) =>
              request.destination === 'image' &&
              url.origin === self.location.origin &&
              url.pathname.startsWith(
                new URL(self.registration.scope).pathname,
              ),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: `${APP_CACHE_PREFIX}-media-v1`,
              expiration: { maxEntries: 40, maxAgeSeconds: 7 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
    {
      name: 'pwa-cache-audit',
      apply: 'build',
      configResolved(config) {
        if (config.base !== base)
          throw new Error('Choose the PWA path via Vite mode; do not override it with --base.')
      },
      closeBundle: {
        sequential: true,
        order: 'post',
        async handler() {
          // includeAssets entries are appended after Workbox manifestTransforms.
          const { manifestEntries } = await getManifest({
            globDirectory: 'dist',
            globPatterns: [
              'index.html',
              'assets/*.js',
              'assets/*.css',
              'art/*.webp',
              'icons.svg',
              APP_ICONS.favicon,
              'icons/*.png',
              'pwa-coordination.js',
              'manifest.webmanifest',
            ],
          })
          const files = []
          for (const entry of manifestEntries)
            files.push({
              url: `${base}${entry.url}`,
              bytes: (await stat(`dist/${entry.url}`)).size,
            })
          const workerFiles = []
          for (const name of await readdir('dist')) {
            if (name === 'sw.js' || /^workbox-.*\.js$/.test(name))
              workerFiles.push({
                url: `${base}${name}`,
                bytes: (await stat(`dist/${name}`)).size,
              })
          }
          await writeFile(
            'dist/pwa-cache-report.json',
            JSON.stringify(
              {
                build: process.env.PWA_BUILD_ID ?? 'phase-18.1-ui',
                files,
                workerFiles,
                totalBytes: files.reduce(
                  (total, entry) => total + entry.bytes,
                  0,
                ),
              },
              null,
              2,
            ),
          )
        },
      },
    },
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/tests/setup.ts',
    css: true,
    testTimeout: 60000,
    // Keep file isolation while reusing one worker under memory pressure.
    pool: 'vmThreads',
    maxWorkers: 1,
  },
})

export default defineConfig(({ mode }) =>
  createConfig(mode === 'github-pages' ? githubPagesBase : legacyBase),
)
