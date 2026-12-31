/**
 * Makes the Home Screen and install icons from public/favicon.svg:
 *   public/apple-touch-icon-180x180.png  (iPhone Home Screen, no transparency)
 *   public/pwa-192x192.png, public/pwa-512x512.png  (install icons)
 *   public/maskable-icon-512x512.png  (Android, content kept inside the safe circle)
 *
 * Run it after changing favicon.svg:  node scripts/make-icons.mjs
 * It needs Playwright with Chromium. Claude's cloud machine has it already; on your own computer
 * run "npx playwright install chromium" once first.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import subject from '../src/subject/config.js'

const require = createRequire(import.meta.url)
let chromium
try {
  ;({ chromium } = require('playwright'))
} catch {
  console.error('Playwright is not installed here. Run: npm i -D playwright && npx playwright install chromium')
  process.exit(1)
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const svg = fs.readFileSync(path.join(root, 'public/favicon.svg'), 'utf8')
const bg = subject.theme.background

const targets = [
  { file: 'apple-touch-icon-180x180.png', size: 180, scale: 1, opaque: true },
  { file: 'pwa-192x192.png', size: 192, scale: 1, opaque: false },
  { file: 'pwa-512x512.png', size: 512, scale: 1, opaque: false },
  { file: 'maskable-icon-512x512.png', size: 512, scale: 0.8, opaque: true },
]

const browser = await chromium.launch()
const page = await browser.newPage({ deviceScaleFactor: 1 })
for (const t of targets) {
  const inner = Math.round(t.size * t.scale)
  await page.setViewportSize({ width: t.size, height: t.size })
  await page.setContent(
    `<html><body style="margin:0;width:${t.size}px;height:${t.size}px;display:flex;align-items:center;justify-content:center;background:${t.opaque ? bg : 'transparent'}">` +
      `<div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></body></html>`,
  )
  await page.screenshot({ path: path.join(root, 'public', t.file), omitBackground: !t.opaque })
  console.log(`wrote public/${t.file}`)
}
await browser.close()
