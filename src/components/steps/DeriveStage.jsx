import { useState } from 'react'
import { PencilRuler, ArrowRight, CircleCheck, CircleExclamationPoint, Zap } from 'lucide-react'
import { RichText, TeX } from '../ui/MathText.jsx'
import EquationPanel from './EquationPanel.jsx'
import { ChoiceList } from './DrillCard.jsx'
import StepFrame, { PrimaryButton, StepChip } from './StepFrame.jsx'
import { XP } from '../../utils/xp.js'

/**
 * Derivation first: before any numbers, build the formula the problem needs from the equations
 * you picked. In a lesson the worked derivation appears after you choose; in an exam the choice
 * is locked in and reviewed at the end.
 *
 * derive: { prompt, choices, answer, steps: [TeX lines], result: TeX, explanation }
 */
export default function DeriveStage({ step, equations, mode = 'lesson', stepLabel, onDone }) {
  const d = step.plan.derive
  const exam = mode === 'exam'
  const [choice, setChoice] = useState(null)
  const [checked, setChecked] = useState(false)
  const correct = choice === d.answer
  const result = () => ({ choice, correct })

  const footer = checked ? (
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
        Now the numbers <ArrowRight size={18} />
      </PrimaryButton>
    </>
  ) : (
    <PrimaryButton disabled={choice === null} onClick={() => (exam ? onDone(result()) : setChecked(true))}>
      {exam ? 'Lock in my derivation' : 'Check my derivation'}
    </PrimaryButton>
  )

  return (
    <StepFrame footer={footer}>
      <StepChip icon={PencilRuler} label={`${stepLabel} · Derive it first`} color="text-violet-300" />
      <p className="text-lg font-medium leading-relaxed text-white">
        <RichText text={d.prompt} />
      </p>
      <EquationPanel equations={equations} title={exam ? 'Your picked equations' : 'Equations you need'} />
      <div className="mt-4">
        <ChoiceList choices={d.choices} selected={choice} onSelect={setChoice} locked={checked} answer={d.answer} />
      </div>
    </StepFrame>
  )
}
