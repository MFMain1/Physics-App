import { DIAGRAMS } from '../../subject/diagrams/index.js'
import { RichText, TeX } from './MathText.jsx'

export function EquationDiagram({ name, className = '' }) {
  const Diagram = DIAGRAMS[name]
  if (!Diagram) return null
  return (
    <div className={`shrink-0 rounded-xl bg-ink-900/70 p-1 ${className}`}>
      <Diagram />
    </div>
  )
}

/**
 * One equation from the sheet: its name, the equation, a one-line meaning and a small diagram.
 * compact = a single row for panels inside a question (name and equation only).
 */
export default function EquationCard({ eq, compact = false, tone = 'default' }) {
  const border = {
    default: 'border-white/10 bg-ink-800',
    pinned: 'border-sky-400/25 bg-sky-400/[0.06]',
  }[tone]
  if (compact) {
    return (
      <div className="flex items-center gap-3 py-1.5">
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{eq.name}</div>
          <TeX tex={eq.tex} className="block overflow-x-auto text-[15px] text-white" />
        </div>
        <EquationDiagram name={eq.diagram} className="h-10 w-16" />
      </div>
    )
  }
  return (
    <div className={`rounded-2xl border p-3 ${border}`}>
      <div className="flex gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-white">{eq.name}</div>
          <TeX tex={eq.tex} display className="text-white [&_.katex-display]:my-2" />
        </div>
      </div>
      <div className="flex items-end gap-3">
        <p className="flex-1 text-[13px] leading-snug text-slate-300">
          <RichText text={eq.meaning} />
        </p>
        <EquationDiagram name={eq.diagram} className="h-[60px] w-[100px]" />
      </div>
    </div>
  )
}
