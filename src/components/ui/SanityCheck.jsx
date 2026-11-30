import { useState } from 'react'
import { Infinity as InfinityIcon, Scale, Eye } from 'lucide-react'
import { RichText } from './MathText.jsx'

const SANITY_KINDS = {
  limit: { label: 'Extreme limit', icon: InfinityIcon },
  scaling: { label: 'Scaling ratio', icon: Scale },
}

/**
 * Feynman sanity check: push the idea to an extreme, or scale one quantity and predict the ratio,
 * before looking at the answer. The answer stays hidden until the learner taps, so they commit
 * to a guess first.
 *
 * item: { kind: 'limit' | 'scaling', ask, answer }
 */
export default function SanityCheck({ item, compact = false }) {
  const [open, setOpen] = useState(false)
  const kind = SANITY_KINDS[item.kind] ?? SANITY_KINDS.limit
  const Icon = kind.icon
  return (
    <div className={`rounded-2xl border border-lime-400/25 bg-lime-400/[0.07] ${compact ? 'p-3' : 'p-4'}`}>
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-lime-300">
        <Icon size={14} /> Feynman Sanity Check · {kind.label}
      </div>
      <p className="mt-1.5 text-[15px] leading-relaxed text-slate-100">
        <RichText text={item.ask} />
      </p>
      {open ? (
        <p className="animate-pop-in mt-2 text-sm leading-relaxed text-lime-100">
          <RichText text={item.answer} />
        </p>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-2 flex min-h-12 items-center gap-2 rounded-xl bg-lime-400/15 px-4 text-sm font-semibold text-lime-200 active:scale-[0.98]"
        >
          <Eye size={16} /> Guess first, then check
        </button>
      )}
    </div>
  )
}
