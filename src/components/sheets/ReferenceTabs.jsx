import { Sigma, Wand2 } from 'lucide-react'

const REFERENCE_TABS = [
  { id: 'equations', label: 'Equations', icon: Sigma },
  { id: 'moves', label: 'Math moves', icon: Wand2 },
]

/** Segmented control between the equation sheet and the math moves refreshers. */
export default function ReferenceTabs({ tab, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-2xl bg-ink-800 p-1" role="tablist">
      {REFERENCE_TABS.map((t) => {
        const on = t.id === tab
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold transition ${on ? 'bg-ink-600 text-white' : 'text-slate-400'}`}
          >
            <t.icon size={16} /> {t.label}
          </button>
        )
      })}
    </div>
  )
}
