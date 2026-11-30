import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'katex/dist/katex.min.css'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { initStorage } from './utils/storage.js'
import { initPWA } from './utils/pwa.js'

// Boot order: register the service worker (offline cache), then open IndexedDB
// and ask the browser to protect it from eviction, then render.
initPWA()
initStorage()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
