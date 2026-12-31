import { Component } from 'react'
import { exportSave } from '../utils/storage.js'

/** Last line of defense: if a screen crashes, offer a reload and a backup instead of a blank page. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[app] crashed', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-ink-900 px-6 text-center pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <h1 className="text-xl font-bold text-white">Something went wrong</h1>
        <p className="text-sm text-slate-400">Your progress is stored on this device and is safe. Reload to continue.</p>
        <pre className="max-w-full overflow-x-auto rounded-xl bg-ink-800 p-3 text-left text-xs text-amber-200">{String(this.state.error?.message ?? this.state.error)}</pre>
        <button type="button" onClick={() => window.location.reload()} className="min-h-14 w-full max-w-xs rounded-2xl bg-accent-400 font-semibold text-ink-950">
          Reload
        </button>
        <button type="button" onClick={() => exportSave().catch(() => {})} className="min-h-14 w-full max-w-xs rounded-2xl bg-ink-700 font-semibold text-white">
          Export a backup
        </button>
      </div>
    )
  }
}
