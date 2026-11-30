import { useState } from 'react'
import PlanStage from './PlanStage.jsx'
import DeriveStage from './DeriveStage.jsx'
import DrillCard from './DrillCard.jsx'
import PuzzleCard from './PuzzleCard.jsx'
import EquationPanel from './EquationPanel.jsx'
import { getEquations } from '../../utils/curriculum.js'
import { XP } from '../../utils/xp.js'
import { picksAllRight } from '../../utils/plan.js'

/**
 * Plays one graded question in up to three steps:
 *   1. Pick your equations (when the question has a "plan"): strategy coaching.
 *   2. Derive it first (when the plan has a "derive"): build the formula before any numbers.
 *   3. The numbers: the drill or puzzle itself, with the equations pinned on screen.
 * Questions without a plan go straight to step 3, still with their equations on screen.
 *
 * Lesson mode: picks are coaching only; the question counts as right when the derivation (if
 * any) and the answer are both right. Exam mode: every part is scored and nothing is revealed.
 */
export default function QuestionFlow({ step, mode = 'lesson', onAnswer, onContinue, xpFor, getPausedMs }) {
  const plan = step.plan
  const stages = ['plan', 'derive', 'solve'].filter((s) => (s === 'plan' ? !!plan : s === 'derive' ? !!plan?.derive : true))
  const [stage, setStage] = useState(stages[0])
  const [planRes, setPlanRes] = useState(null)
  const [deriveRes, setDeriveRes] = useState(null)
  const exam = mode === 'exam'
  const label = (s) => (stages.length > 1 ? `Step ${stages.indexOf(s) + 1} of ${stages.length}` : '')

  const pickedSet = new Set(planRes?.picked ?? [])
  // Equations on screen: in a lesson the ones the problem needs; in an exam the ones you chose.
  const pinnedIds = plan
    ? exam
      ? planRes?.picked ?? []
      : plan.pick.filter((o) => o.use === true || (o.use === 'alt' && pickedSet.has(o.eq))).map((o) => o.eq)
    : step.equations ?? []
  const pinned = getEquations(pinnedIds)

  if (stage === 'plan') {
    return (
      <PlanStage
        step={step}
        mode={mode}
        stepLabel={label('plan')}
        nextLabel={stages[1] === 'derive' ? 'Next: derive it' : 'Next: plug in the numbers'}
        onDone={(r) => {
          setPlanRes(r)
          setStage(stages[1])
        }}
      />
    )
  }

  if (stage === 'derive') {
    return (
      <DeriveStage
        step={step}
        mode={mode}
        equations={pinned}
        stepLabel={label('derive')}
        onDone={(r) => {
          setDeriveRes(r)
          setStage('solve')
        }}
      />
    )
  }

  const pickOk = planRes ? picksAllRight(plan, pickedSet) : null
  const deriveOk = deriveRes ? deriveRes.correct : null
  const derived = plan?.derive ? (exam ? { text: plan.derive.choices[deriveRes?.choice] ?? '' } : { tex: plan.derive.result }) : null

  const cardXpFor = (r) => {
    const base = xpFor({ ...r, correct: r.correct && deriveOk !== false })
    return base + (pickOk ? XP.planRight : 0) + (deriveOk ? XP.derive : 0)
  }

  const handleAnswer = (res) => {
    const parts = { pick: pickOk, derive: deriveOk, answer: res.correct }
    const scored = Object.values(parts).filter((v) => v !== null)
    onAnswer({
      ...res,
      correct: res.correct && deriveOk !== false,
      parts,
      points: scored.filter(Boolean).length,
      maxPoints: scored.length,
      response: { ...res.response, picked: planRes?.picked ?? null, deriveChoice: deriveRes?.choice ?? null },
    })
  }

  const Card = step.type === 'drill' ? DrillCard : PuzzleCard
  const note = deriveOk === false ? 'The derivation was missed, so this question comes back at the end of the lesson.' : null
  return (
    <Card
      step={step}
      exam={exam}
      onAnswer={handleAnswer}
      onContinue={onContinue}
      xpFor={cardXpFor}
      getPausedMs={getPausedMs}
      chipPrefix={stages.length > 1 ? label('solve') : null}
      note={note}
      aside={<EquationPanel equations={pinned} derived={derived} strategy={exam ? null : plan?.strategy} title={exam && plan ? 'Your picked equations' : 'Equations on screen'} />}
    />
  )
}
