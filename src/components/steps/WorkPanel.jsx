import { NotebookPen, ChevronDown, ListOrdered, PencilRuler, Calculator } from 'lucide-react'
import { RichText, TeX } from '../ui/MathText.jsx'
import { StrategyList } from './EquationPanel.jsx'
import { labels, ReferenceIcon } from '../../utils/subject.js'
import { getMathMove } from '../../utils/mathMoves.js'

/**
 * Your work: a running record of one question that stays pinned to the top of the screen through
 * every step (derivation, number steps, final answer). Nothing found earlier scrolls away or
 * disappears when the step changes.
 *
 * work: {
 *   problem,                 the question as asked
 *   find, known: [..],       what you want and what you know (from the plan)
 *   equations: [eq],         the equations in play
 *   strategy: [..] | null,   the route (lessons only)
 *   derivation: { lines: [{ tex, move }], result, text } | null
 *   numbers: [{ text, move }]
 * }
 * view: { open, eq, strategy, deriv } and setView: which parts are open. deriv false folds a finished
 * derivation down to its result, with a tap to show every line.
 */
export default function WorkPanel({ work, view, setView, sticky = true }) {
  const toggle = (key) => setView((v) => ({ ...v, [key]: !v[key] }))
  const eqs = work.equations ?? []
  const d = work.derivation
  const summary = [
    eqs.length ? `${eqs.length} ${eqs.length === 1 ? 'equation' : 'equations'}` : null,
    d?.lines?.length || d?.text ? 'derivation' : null,
    work.numbers?.length ? `${work.numbers.length} ${work.numbers.length === 1 ? 'number' : 'numbers'}` : null,
  ].filter(Boolean)

  return (
    <div className={sticky ? 'sticky top-0 z-20 -mx-4 bg-ink-900/95 px-4 pt-1 pb-2 backdrop-blur' : 'mt-2'}>
      <div className="rounded-2xl border border-emerald-400/25 bg-ink-850">
        <button
          type="button"
          onClick={() => toggle('open')}
          aria-expanded={view.open}
          className="flex min-h-11 w-full items-center gap-2 px-3 text-left"
        >
          <NotebookPen size={16} className="shrink-0 text-emerald-300" />
          <span className="text-xs font-semibold uppercase tracking-wide text-emerald-300">Your work</span>
          <span className="min-w-0 flex-1 truncate text-xs text-slate-400">{view.open ? '' : `the problem${summary.length ? `, ${summary.join(', ')}` : ''}`}</span>
          <ChevronDown size={18} className={`shrink-0 text-slate-400 transition ${view.open ? 'rotate-180' : ''}`} />
        </button>
        {view.open && (
          <div className="scroll-area max-h-[var(--work-max,40dvh)] space-y-2.5 px-3 pb-3 text-sm">
            {work.problem && (
              <p className="leading-relaxed text-slate-100">
                <RichText text={work.problem} />
              </p>
            )}
            {(work.find || work.known?.length > 0) && (
              <div className="grid gap-1 rounded-xl bg-ink-900/60 px-3 py-2">
                {work.find && (
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">Want </span>
                    <RichText text={work.find} className="text-slate-100" />
                  </div>
                )}
                {work.known?.length > 0 && (
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-300">Know </span>
                    {work.known.map((k, i) => (
                      <span key={i} className="text-slate-200">
                        {i > 0 && <span className="px-1 text-slate-500">·</span>}
                        <RichText text={k} />
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {d && (d.lines?.length > 0 || d.text) && (
              <div className="rounded-xl border border-violet-400/25 bg-violet-400/[0.08] px-3 py-2">
                {d.text ? (
                  <>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-violet-300">
                      <PencilRuler size={12} /> Your derivation
                    </div>
                    <RichText text={d.text} className="text-[15px] text-white" />
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => toggle('deriv')} aria-expanded={view.deriv} className="flex min-h-8 w-full items-center gap-1.5 text-left text-[11px] font-semibold uppercase tracking-wide text-violet-300">
                      <PencilRuler size={12} /> <span className="flex-1">Derivation</span>
                      <span className="font-medium normal-case tracking-normal text-slate-400">{view.deriv ? 'just the result' : `all ${d.lines.length} lines`}</span>
                      <ChevronDown size={14} className={`transition ${view.deriv ? 'rotate-180' : ''}`} />
                    </button>
                    {view.deriv &&
                      d.lines.map((l, i) => (
                        <Line key={i} move={l.move}>
                          <TeX tex={l.tex} className="block overflow-x-auto py-0.5 text-[15px] text-white" />
                        </Line>
                      ))}
                    <div className="mt-1 rounded-lg bg-violet-400/15 px-2 py-1">
                      <TeX tex={`\\displaystyle ${d.result ?? d.lines[d.lines.length - 1].tex}`} className="block overflow-x-auto text-[15px] text-white" />
                    </div>
                  </>
                )}
              </div>
            )}

            {work.numbers?.length > 0 && (
              <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-3 py-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                  <Calculator size={12} /> Numbers so far
                </div>
                {work.numbers.map((n, i) => (
                  <Line key={i} move={n.move}>
                    <RichText text={n.text} className="text-[15px] text-white" />
                  </Line>
                ))}
              </div>
            )}
            {(eqs.length > 0 || work.strategy?.length > 0) && (
              <div className="rounded-xl bg-ink-900/40 px-2">
                <div className="flex gap-1">
                  {eqs.length > 0 && <Toggle icon={ReferenceIcon} color="text-sky-300" title={`${labels.reference.tab} (${eqs.length})`} open={view.eq} onToggle={() => toggle('eq')} />}
                  {work.strategy?.length > 0 && <Toggle icon={ListOrdered} color="text-sky-200" title="Strategy" open={view.strategy} onToggle={() => toggle('strategy')} />}
                </div>
                {view.eq && eqs.length > 0 && (
                  <div className="divide-y divide-white/5 px-1 pb-2">
                    {eqs.map((eq) => (
                      <div key={eq.id} className="py-1">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{eq.name}</div>
                        <TeX tex={eq.tex} className="block overflow-x-auto text-[15px] text-white" />
                      </div>
                    ))}
                  </div>
                )}
                {view.strategy && work.strategy?.length > 0 && (
                  <div className="px-1 pt-1">
                    <StrategyList steps={work.strategy} compact />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function Toggle({ icon: Icon, color, title, open, onToggle }) {
  return (
    <button type="button" onClick={onToggle} aria-expanded={open} className={`flex min-h-10 flex-1 items-center gap-1.5 px-1 text-left text-[11px] font-semibold uppercase tracking-wide ${color}`}>
      <Icon size={12} /> <span className="flex-1">{title}</span>
      <ChevronDown size={14} className={`transition ${open ? 'rotate-180' : ''}`} />
    </button>
  )
}

function Line({ children, move }) {
  const m = getMathMove(move)
  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">{children}</div>
      {m && <span className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-slate-400">{m.short}</span>}
    </div>
  )
}
