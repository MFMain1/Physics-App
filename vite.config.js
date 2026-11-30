import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// BASE_PATH is the URL folder the app is served from.
//   Vercel, Netlify, custom domain   -> '/'            (default)
//   GitHub Pages project site        -> '/<repo-name>/' (set automatically by .github/workflows/deploy.yml)
const base = process.env.BASE_PATH || '/'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const now = new Date()
const buildDate = `${String(now.getDate()).padStart(2, '0')}${MONTHS[now.getMonth()]}${now.getFullYear()}`

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_DATE__: JSON.stringify(buildDate),
  },
  build: {
    rolldownOptions: {
      output: {
        // Libraries change rarely; keeping them in their own files means a curriculum update
        // only re-downloads the small app chunk on the phone.
        codeSplitting: {
          groups: [
            { name: 'katex', test: /node_modules[\\/]katex/ },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // New versions install in the background and take over on the next launch.
      // Lesson progress lives in IndexedDB, so an update never loses your place.
      registerType: 'autoUpdate',
      // We register the service worker ourselves in src/utils/pwa.js so the UI can show its status.
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        id: base,
        name: 'Physics Mastery',
        short_name: 'Physics',
        description: 'Five-minute physics micro-lessons, from classical intuition to quantum frontiers. Works fully offline.',
        lang: 'en-US',
        theme_color: '#0b1020',
        background_color: '#0b1020',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache everything the app needs: JS, CSS, HTML, curriculum JSON, KaTeX fonts, icons.
        globPatterns: ['**/*.{js,css,html,json,webmanifest,woff2,woff,ttf,svg,png,ico}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        // Any in-app URL opened offline falls back to the cached app shell.
        navigateFallback: 'index.html',
      },
      // Service worker stays off during `npm run dev` so code edits are never served stale.
      devOptions: { enabled: false },
    }),
  ],
})
