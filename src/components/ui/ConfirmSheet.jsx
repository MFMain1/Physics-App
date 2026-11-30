/** Bottom sheet confirmation, reachable with a thumb. Used instead of window.confirm. */
export default function ConfirmSheet({ title, body, confirmLabel, onConfirm, onCancel, danger }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onCancel} role="dialog" aria-modal="true" aria-label={title}>
      <div
        className="animate-pop-in w-full rounded-t-3xl border-t border-white/10 bg-ink-800 px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+1rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto max-w-xl">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">{body}</p>
          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={onConfirm}
              className={`min-h-14 w-full rounded-2xl text-base font-semibold active:scale-[0.98] ${danger ? 'bg-red-400 text-ink-950' : 'bg-cyan-400 text-ink-950'}`}
            >
              {confirmLabel}
            </button>
            <button type="button" onClick={onCancel} className="min-h-14 w-full rounded-2xl bg-ink-700 text-base font-semibold text-white active:scale-[0.98]">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
