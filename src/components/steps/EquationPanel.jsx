import { useState } from 'react'
import { ChevronDown, ListOrdered, PencilRuler } from 'lucide-react'
import EquationCard from '../ui/EquationCard.jsx'
import { RichText, TeX } from '../ui/MathText.jsx'
import { labels, ReferenceIcon } from '../../utils/subject.js'

/**
 * Equations pinned on screen while you answer, so the work is applying them rather than
 * remembering them. Open by default; never costs XP. Optional: the result derived in an earlier
 * step of the same question, and the strategy map from the planning step.
 *
 * derived: { tex } (the worked result) or { text } (the choice you locked in during an exam)
 */
export default function EquationPanel({ equations = [], derived = null, strategy = null, title = labels.reference.pinned }) {
  const [open, setOpen] = useState(true)
  const [showPlan, setShowPlan] = useState(false)
  if (!equations.length && !derived) return null
  // A derivation that is one formula shows full size, the way it was written.
  const derivedTex = derived?.tex ?? derived?.text?.match(/^\s*\$([^$]+)\$\s*$/)?.[1] ?? null
  return (
    <div className="mt-4 rounded-2xl border border-sky-400/20 bg-sky-400/[0.05] px-3 pt-2 pb-1">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-9 w-full items-center gap-1.5 text-left text-xs font-semibold uppercase tracking-wide text-sky-300">
        <ReferenceIcon size={14} /> <span className="flex-1">{title}</span>
        <ChevronDown size={16} className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="pb-1">
          {derived && (
            <div className="mb-1 rounded-xl border border-violet-400/25 bg-violet-400/10 px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-violet-300">
                <PencilRuler size={12} /> {derived.tex ? 'You derived' : 'Your derivation'}
              </div>
              {derivedTex ? (
                <TeX tex={`\\displaystyle ${derivedTex}`} className="block overflow-x-auto py-0.5 text-[15px] text-white" />
              ) : (
                <RichText text={derived.text} className="text-[15px] text-white" />
              )}
            </div>
          )}
          <div className="divide-y divide-white/5">
            {equations.map((eq) => (
              <EquationCard key={eq.id} eq={eq} compact />
            ))}
          </div>
          {strategy?.length > 0 && (
            <div className="border-t border-white/5 pt-1">
              <button type="button" onClick={() => setShowPlan((s) => !s)} aria-expanded={showPlan} className="flex min-h-9 w-full items-center gap-1.5 text-left text-xs font-semibold text-sky-200">
                <ListOrdered size={14} /> <span className="flex-1">{showPlan ? 'Hide the strategy' : 'Show the strategy'}</span>
                <ChevronDown size={14} className={`transition ${showPlan ? 'rotate-180' : ''}`} />
              </button>
              {showPlan && <StrategyList steps={strategy} compact />}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function StrategyList({ steps, compact = false }) {
  return (
    <ol className={`space-y-1.5 ${compact ? 'pb-2' : ''}`}>
      {steps.map((s, i) => (
        <li key={i} className="flex gap-2 text-sm leading-relaxed text-slate-200">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-400/20 text-[11px] font-bold text-sky-200">{i + 1}</span>
          <span>
            <RichText text={s} />
          </span>
        </li>
      ))}
    </ol>
  )
}
