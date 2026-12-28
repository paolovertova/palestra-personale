/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// BASE_PATH permette di pubblicare sia su GitHub Pages (sottocartella) sia su Firebase (radice).
const base = process.env.BASE_PATH ?? '/'
// la versione rosa: stessa app, vuota e rosa, pubblicata in /rosa/ (vedi src/app/versione.ts)
const rosa = process.env.VITE_ROSA === '1'
const icona = rosa ? 'icone/rosa' : 'icone/icona'
const fondo = rosa ? '#ffcfe2' : '#0a0d1a'

export default defineConfig({
  base,
  // data di pubblicazione, per vedere nell'app quale versione è caricata
  define: { 'import.meta.env.VITE_VERSIONE': JSON.stringify(new Date().toISOString()) },
  plugins: [
    react(),
    rosa && {
      name: 'pagina-rosa',
      transformIndexHtml: (h: string) => h.replace('<html lang="it"', '<html lang="it" class="rosa"').replaceAll('#0a0d1a', fondo).replace('content="black"', 'content="default"').replace('icona.svg', 'icona-rosa.svg').replace('apple-touch-icon.png', 'rosa-apple.png'),
    },
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: rosa ? ['icona-rosa.svg', 'icone/rosa-apple.png'] : ['icona.svg', 'icone/apple-touch-icon.png'],
      manifest: {
        name: 'Palestra Personale',
        short_name: 'Palestra',
        description: 'Il tuo diario di palestra e corsa, con un coach che ti consiglia',
        lang: 'it',
        theme_color: fondo,
        background_color: fondo,
        display: 'standalone',
        orientation: 'any',
        start_url: '.',
        scope: '.',
        icons: [
          { src: `${icona}-192.png`, sizes: '192x192', type: 'image/png' },
          { src: `${icona}-512.png`, sizes: '512x512', type: 'image/png' },
          { src: `${icona}-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,wav}', '**/*-latin-*.woff2'],
        globIgnores: rosa ? ['icona.svg', 'icone/icona-*', 'icone/apple-touch-icon.png', 'assets/Montagna*'] : ['icona-rosa.svg', 'icone/rosa-*', 'rosa/**'],
        // il Cervino pesa 8 MB: si scarica la prima volta che lo apri, poi resta sul telefono
        runtimeCaching: rosa ? [] : [{ urlPattern: /\/cervino\/[^/]+$/, handler: 'CacheFirst', options: { cacheName: 'cervino', expiration: { maxEntries: 12 }, cacheableResponse: { statuses: [200] } } }],
        // la versione rosa ha il suo indirizzo: quella normale non deve rispondere al suo posto
        navigateFallbackDenylist: rosa ? [] : [/\/rosa(\/|$)/],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
})
