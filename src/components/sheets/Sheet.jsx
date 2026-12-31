import { X } from 'lucide-react'

/**
 * Full-screen sheet that slides over whatever is open (a lesson, a question, an exam) without
 * unmounting it, so closing the sheet returns to exactly the same state.
 */
export default function Sheet({ title, subtitle, icon: Icon, color = 'text-accent-300', onClose, children }) {
  return (
    <div className="animate-sheet-in fixed inset-0 z-50 flex flex-col bg-ink-900 pt-[env(safe-area-inset-top)]" role="dialog" aria-modal="true" aria-label={title}>
      <header className="flex items-center gap-2 border-b border-white/5 px-3 py-2">
        <div className="min-w-0 flex-1 pl-1">
          <div className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${color}`}>
            {Icon && <Icon size={14} />} {title}
          </div>
          {subtitle && <div className="truncate text-sm font-semibold text-white">{subtitle}</div>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-slate-300 active:bg-white/10"
        >
          <X size={24} />
        </button>
      </header>
      <div className="scroll-area min-h-0 flex-1 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <div className="mx-auto max-w-xl">{children}</div>
      </div>
    </div>
  )
}
