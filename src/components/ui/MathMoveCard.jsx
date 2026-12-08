import { Wand2 } from 'lucide-react'
import { RichText, TeX } from './MathText.jsx'
import { mathMoveGroups } from '../../utils/mathMoves.js'

/**
 * One math move: what the step is, the rule, why it is allowed and a tiny worked example.
 * Shown as a hint inside a guided derivation and listed on the Math moves tab.
 */
export default function MathMoveCard({ move, compact = false }) {
  if (!move) return null
  return (
    <div className={`rounded-2xl border border-fuchsia-400/25 bg-fuchsia-400/[0.07] ${compact ? 'p-3' : 'p-4'}`}>
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-fuchsia-300">
        <Wand2 size={13} /> Math move
      </div>
      <div className="mt-0.5 text-[15px] font-semibold text-white">{move.name}</div>
      <TeX tex={move.rule} display className="text-white [&_.katex-display]:my-1.5" />
      <p className="text-sm leading-relaxed text-slate-200">
        <RichText text={move.plain} />
      </p>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
        <span className="font-semibold text-slate-300">Why it is allowed: </span>
        <RichText text={move.why} />
      </p>
      {move.example?.length > 0 && (
        <div className="mt-2 rounded-xl bg-ink-900/60 px-3 py-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Example</div>
          {move.example.map((line, i) => (
            <TeX key={i} tex={line} display className="text-slate-100 [&_.katex-display]:my-0.5" />
          ))}
        </div>
      )}
    </div>
  )
}

/** The Math moves tab: every refresher, grouped, available any time. */
export function MathMovesList() {
  return (
    <div className="space-y-5">
      <p className="rounded-2xl bg-ink-800 p-4 text-sm leading-relaxed text-slate-300">
        The algebra and calculus moves that derivations use, each with what it is, why it is allowed and a small example. Inside a derivation, the hint button opens the one you need.
      </p>
      {mathMoveGroups.map((g) => (
        <section key={g.id}>
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{g.title}</div>
          <div className="mt-2 space-y-2">
            {g.moves.map((m) => (
              <MathMoveCard key={m.id} move={m} compact />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
