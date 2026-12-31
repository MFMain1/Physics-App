import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import subject from './src/subject/config.js'

// BASE_PATH is the URL folder the app is served from.
//   Vercel, Netlify, custom domain   -> '/'            (default)
//   GitHub Pages project site        -> '/<repo-name>/' (set automatically by .github/workflows/deploy.yml)
const base = process.env.BASE_PATH || '/'

const readJson = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
const pkg = readJson('./package.json') // the app's own version
const engine = readJson('./engine.json') // the engine version it runs (CHANGELOG.md)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const now = new Date()
const buildDate = `${String(now.getDate()).padStart(2, '0')}${MONTHS[now.getMonth()]}${now.getFullYear()}`

/** Fills the %APP_...% placeholders in index.html from the subject config. */
function subjectHtml() {
  const values = {
    APP_NAME: subject.name,
    APP_SHORT_NAME: subject.shortName,
    APP_DESCRIPTION: subject.description,
    APP_BACKGROUND: subject.theme.background,
  }
  const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  return {
    name: 'subject-html',
    transformIndexHtml: (html) => html.replace(/%(APP_[A-Z_]+)%/g, (m, key) => (key in values ? escape(values[key]) : m)),
  }
}

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __ENGINE_VERSION__: JSON.stringify(engine.version),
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
    subjectHtml(),
    react(),
    tailwindcss(),
    VitePWA({
      // New versions install in the background. The page reloads into them on the Home tab or on
      // the next launch, never during a lesson, review or exam (src/utils/pwa.js, src/App.jsx).
      registerType: 'autoUpdate',
      // We register the service worker ourselves in src/utils/pwa.js so the UI can show its status.
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        id: base,
        name: subject.name,
        short_name: subject.shortName,
        description: subject.description,
        lang: 'en-US',
        theme_color: subject.theme.background,
        background_color: subject.theme.background,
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
