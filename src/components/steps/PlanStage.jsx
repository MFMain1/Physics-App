import { useState } from 'react'
import { Compass, CircleCheck, CircleX, Square, SquareCheck, ListOrdered, ArrowRight, Zap } from 'lucide-react'
import { RichText, TeX } from '../ui/MathText.jsx'
import { EquationDiagram } from '../ui/EquationCard.jsx'
import { StrategyList } from './EquationPanel.jsx'
import StepFrame, { PrimaryButton, StepChip } from './StepFrame.jsx'
import { equationIndex } from '../../utils/curriculum.js'
import { XP } from '../../utils/xp.js'
import { pickVerdict, picksAllRight } from '../../utils/plan.js'
import { useReport } from '../../utils/draft.js'
import { labels } from '../../utils/subject.js'

const { item, items, pickTitle } = labels.reference

const USE = {
  true: { label: 'Needed', cls: 'bg-emerald-400/15 text-emerald-300' },
  false: { label: 'Not needed', cls: 'bg-white/10 text-slate-300' },
  alt: { label: 'Optional route', cls: 'bg-sky-400/15 text-sky-300' },
}

/**
 * Strategy coaching, step 1 of a problem: what do you want, what do you know, and which
 * equations from your sheet connect them? After checking, every option explains why it is or
 * is not needed, and the strategy map lays out the route. In a lesson this is coaching and
 * never costs XP; in an exam the picks are one graded part, with no feedback until the end.
 *
 * plan: { find, known: [..], pick: [{ eq, use: true | false | 'alt', why }], strategy: [..], derive? }
 * saved, onProgress: the place reached on this stage, for resuming after the app was closed.
 */
export default function PlanStage({ step, mode = 'lesson', stepLabel, nextLabel, onDone, saved = null, onProgress }) {
  const plan = step.plan
  const [picked, setPicked] = useState(() => new Set(saved?.picked))
  const [checked, setChecked] = useState(saved?.checked ?? false)
  useReport({ picked: [...picked], checked }, onProgress)
  const exam = mode === 'exam'
  const pickCorrect = picksAllRight(plan, picked)

  const toggle = (id) => {
    if (checked) return
    setPicked((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  const result = () => ({ picked: [...picked], pickCorrect })

  const footer = checked ? (
    <PrimaryButton onClick={() => onDone(result())}>
      {nextLabel} <ArrowRight size={18} />
    </PrimaryButton>
  ) : (
    <PrimaryButton disabled={picked.size === 0} onClick={() => (exam ? onDone(result()) : setChecked(true))}>
      {exam ? 'Lock in my picks' : 'Check my picks'}
    </PrimaryButton>
  )

  return (
    <StepFrame footer={footer}>
      <StepChip icon={Compass} label={`${stepLabel} · ${pickTitle}`} color="text-sky-300" />
      <p className="text-lg font-medium leading-relaxed text-white">
        <RichText text={step.prompt} />
      </p>

      <div className="mt-4 grid gap-2 rounded-2xl border border-white/10 bg-ink-800 p-3 text-sm">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-amber-300">You want </span>
          <RichText text={plan.find} className="text-slate-100" />
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-emerald-300">You know</div>
          <ul className="mt-0.5 space-y-0.5 text-slate-200">
            {plan.known.map((k, i) => (
              <li key={i}>
                · <RichText text={k} />
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-4 text-sm text-slate-400">
        {checked ? 'Here is why each one is or is not needed.' : `Tap every ${item} from your sheet that links what you know to what you want. Leave out the rest.`}
      </p>

      <div className="mt-2 space-y-2">
        {plan.pick.map((o) => {
          const eq = equationIndex[o.eq]
          const on = picked.has(o.eq)
          const right = pickVerdict(o, picked)
          const use = USE[String(o.use)]
          return (
            <button
              key={o.eq}
              type="button"
              onClick={() => toggle(o.eq)}
              aria-pressed={on}
              className={`w-full rounded-2xl border p-3 text-left transition active:scale-[0.99] ${
                on ? 'border-sky-400/60 bg-sky-400/10' : 'border-white/10 bg-ink-800'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className={`mt-0.5 shrink-0 ${on ? 'text-sky-300' : 'text-slate-500'}`}>{on ? <SquareCheck size={22} /> : <Square size={22} />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">{eq.name}</span>
                  <TeX tex={eq.tex} className="block overflow-x-auto text-[15px] text-white" />
                </span>
                <EquationDiagram name={eq.diagram} className="h-10 w-16" />
              </div>
              {checked && (
                <div className="animate-pop-in mt-2 border-t border-white/5 pt-2">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${use.cls}`}>{use.label}</span>
                    {right ? <CircleCheck size={16} className="text-emerald-300" /> : <CircleX size={16} className="text-amber-300" />}
                    <span className={`text-xs ${right ? 'text-emerald-300' : 'text-amber-300'}`}>{right ? 'your call matches' : on ? 'you picked it' : 'you left it out'}</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">
                    <RichText text={o.why} />
                  </p>
                </div>
              )}
            </button>
          )
        })}
      </div>

      {checked && (
        <div className="animate-pop-in mt-4 rounded-2xl border border-sky-400/25 bg-sky-400/[0.07] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-300">
              <ListOrdered size={14} /> The strategy
            </div>
            {pickCorrect && (
              <div className="flex items-center gap-1 text-sm font-semibold text-amber-200">
                <Zap size={14} /> +{XP.planRight} XP
              </div>
            )}
          </div>
          <div className="mt-2">
            <StrategyList steps={plan.strategy} />
          </div>
          <p className="mt-2 text-xs text-slate-400">The needed {items} stay on screen while you solve. Picks never count against you in a lesson.</p>
        </div>
      )}
    </StepFrame>
  )
}
