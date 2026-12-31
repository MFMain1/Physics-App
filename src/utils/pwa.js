/**
 * pwa.js: service worker registration and live offline status.
 * The Dashboard badge reads usePWAStatus(): network state from navigator.onLine,
 * and cache state from the service worker lifecycle.
 *
 * A new version installs in the background. The page keeps running the old one until App.jsx calls
 * applyUpdate(), which it does only on the Home tab, so an update never interrupts a lesson.
 */
import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { flush } from './storage.js'

const hasSW = typeof navigator !== 'undefined' && 'serviceWorker' in navigator

let state = {
  online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  swSupported: hasSW,
  swReady: false, // a service worker is active for this origin
  controlled: hasSW && !!navigator.serviceWorker.controller, // this page is served through it
  offlineReady: false, // first-time precache finished
  updateReady: false, // a new version is installed and waits for a reload
  dev: import.meta.env.DEV,
  error: null,
}
const listeners = new Set()

function set(patch) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

let started = false

export function initPWA() {
  if (started) return
  started = true
  window.addEventListener('online', () => set({ online: true }))
  window.addEventListener('offline', () => set({ online: false }))

  if (!hasSW || import.meta.env.DEV) return

  registerSW({
    immediate: true,
    onOfflineReady() {
      set({ offlineReady: true })
    },
    // Without this callback the plugin reloads the page itself, even in the middle of a lesson.
    onNeedReload() {
      set({ updateReady: true })
    },
    onRegisteredSW(_url, registration) {
      // While the app stays open, look for a new version once an hour (only when online).
      if (!registration) return
      setInterval(() => {
        if (navigator.onLine) registration.update().catch(() => {})
      }, 60 * 60 * 1000)
    },
    onRegisterError(err) {
      set({ error: String(err?.message ?? err) })
    },
  })

  navigator.serviceWorker.ready.then(() => set({ swReady: true }))
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    set({ controlled: !!navigator.serviceWorker.controller })
  })
}

/** Reloads into the new version once every pending write has landed. */
export async function applyUpdate() {
  await flush()
  window.location.reload()
}

function subscribe(l) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function usePWAStatus() {
  return useSyncExternalStore(subscribe, () => state)
}

/** One summary for the badge: what the user needs to know about offline use right now. */
export function offlineSummary(s) {
  const cached = s.swReady && (s.controlled || s.offlineReady)
  if (s.dev) return { tone: 'muted', label: s.online ? 'Dev mode' : 'Dev offline', detail: 'Service worker runs only in the production build.' }
  if (!s.swSupported) return { tone: 'warn', label: 'No offline cache', detail: 'This browser does not support service workers.' }
  if (s.error) return { tone: 'warn', label: 'Cache error', detail: s.error }
  if (!s.online && cached) return { tone: 'good', label: 'Offline', detail: 'No network. Everything is running from the on-device cache.' }
  if (!s.online) return { tone: 'warn', label: 'Offline', detail: 'No network and the cache is not ready yet.' }
  if (cached) return { tone: 'good', label: 'Offline ready', detail: 'Cached on this device. Works with no connection.' }
  return { tone: 'busy', label: 'Caching', detail: 'Saving the app to this device for offline use.' }
}
