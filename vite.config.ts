/// <reference types="vitest/config" />
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/App-From-0/',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-*.png'],
      manifest: {
        name: 'Fit From 0',
        short_name: 'Fit From 0',
        lang: 'fr',
        display: 'standalone',
        start_url: '/App-From-0/',
        scope: '/App-From-0/',
        background_color: '#3A1208',
        theme_color: '#3A1208',
        icons: [
          { src: 'icon-volcan-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-volcan-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-volcan-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'], navigateFallback: 'index.html' },
    }),
  ],
  resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
  },
})
