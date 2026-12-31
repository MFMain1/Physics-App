import { useState } from 'react'
import { PencilRuler, ArrowRight, CircleCheck, CircleExclamationPoint, Zap, Footprints } from 'lucide-react'
import { RichText, TeX } from '../ui/MathText.jsx'
import { ChoiceList } from './DrillCard.jsx'
import StepFrame, { PrimaryButton, StepChip } from './StepFrame.jsx'
import { XP } from '../../utils/xp.js'
import { useReport } from '../../utils/draft.js'

/**
 * Derivation in one go: before any numbers, choose the formula the problem needs, built from the
 * equations in "Your work". In a lesson the worked derivation appears after you choose; in an
 * exam the choice is locked in and reviewed at the end.
 *
 * When the question also has a guided derivation (onWalk), a miss leads straight into it, one
 * move at a time, and "Walk me through it" is offered before trying.
 *
 * derive: { prompt, choices, answer, steps: [TeX lines], result: TeX, explanation }
 * saved, onProgress: the place reached on this stage, for resuming after the app was closed.
 */
export default function DeriveStage({ step, work, mode = 'lesson', stepLabel, nextLabel = 'Now the numbers', onDone, onWalk = null, saved = null, onProgress }) {
  const d = step.plan.derive
  const exam = mode === 'exam'
  const [choice, setChoice] = useState(saved?.choice ?? null)
  const [checked, setChecked] = useState(saved?.checked ?? false)
  useReport({ choice: checked ? choice : null, checked }, onProgress)
  const correct = choice === d.answer
  const result = () => ({ choice, correct })

  let footer
  if (!checked) {
    footer = (
      <PrimaryButton disabled={choice === null} onClick={() => (exam ? onDone(result()) : setChecked(true))}>
        {exam ? 'Lock in my derivation' : 'Check my derivation'}
      </PrimaryButton>
    )
  } else if (!correct && onWalk) {
    footer = (
      <>
        <div className="mb-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4" role="status">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <CircleExclamationPoint size={20} /> Not quite
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-200">Let&apos;s build it one move at a time. Each move gets its own hints.</p>
          <p className="mt-2 text-xs text-slate-400">This question comes back at the end of the lesson for a second look.</p>
        </div>
        <PrimaryButton tone="retry" onClick={() => onWalk({ missed: true })}>
          <Footprints size={18} /> Walk me through it
        </PrimaryButton>
      </>
    )
  } else {
    footer = (
      <>
        <div className={`scroll-area mb-3 max-h-[40dvh] rounded-2xl border p-4 ${correct ? 'border-emerald-400/30 bg-emerald-400/10' : 'border-amber-400/30 bg-amber-400/10'}`} role="status">
          <div className="flex items-center justify-between gap-2">
            <div className={`flex items-center gap-2 font-semibold ${correct ? 'text-emerald-300' : 'text-amber-300'}`}>
              {correct ? <CircleCheck size={20} /> : <CircleExclamationPoint size={20} />}
              {correct ? 'Derived correctly' : 'Not quite. Here is the derivation'}
            </div>
            {correct && (
              <div className="flex items-center gap-1 text-sm font-semibold text-amber-200">
                <Zap size={14} /> +{XP.derive} XP
              </div>
            )}
          </div>
          <div className="mt-2 space-y-0.5 text-white">
            {d.steps.map((line, i) => (
              <TeX key={i} tex={line} display className="[&_.katex-display]:my-1" />
            ))}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-200">
            <RichText text={d.explanation} />
          </p>
          {!correct && <p className="mt-2 text-xs text-slate-400">Carry on with the numbers. This question comes back at the end so you can derive it again.</p>}
        </div>
        <PrimaryButton tone={correct ? 'good' : 'retry'} onClick={() => onDone(result())}>
          {nextLabel} <ArrowRight size={18} />
        </PrimaryButton>
      </>
    )
  }

  return (
    <StepFrame footer={footer}>
      <StepChip icon={PencilRuler} label={`${stepLabel} · Derive it first`} color="text-violet-300" />
      {work}
      <p className="mt-3 text-lg font-medium leading-relaxed text-white">
        <RichText text={d.prompt} />
      </p>
      {onWalk && !checked && (
        <button type="button" onClick={() => onWalk({ missed: false })} className="mt-2 flex min-h-11 items-center gap-1.5 text-sm font-medium text-violet-200 underline decoration-violet-400/40 underline-offset-4">
          <Footprints size={16} /> Walk me through it, one move at a time
        </button>
      )}
      <div className="mt-4">
        <ChoiceList choices={d.choices} selected={choice} onSelect={setChoice} locked={checked} answer={d.answer} seed={`${step.id}-derive`} />
      </div>
    </StepFrame>
  )
}
