import { useState } from 'react'
import PlanStage from './PlanStage.jsx'
import DeriveStage from './DeriveStage.jsx'
import LadderStage from './LadderStage.jsx'
import EquationPanel from './EquationPanel.jsx'
import WorkPanel from './WorkPanel.jsx'
import { TeX } from '../ui/MathText.jsx'
import { getEquations } from '../../utils/curriculum.js'
import { XP } from '../../utils/xp.js'
import { picksAllRight } from '../../utils/plan.js'
import { questionType } from '../../questions/index.js'
import { useReport } from '../../utils/draft.js'
import { labels } from '../../utils/subject.js'

const norm = (tex = '') => tex.replace(/\s+/g, '')

/** Derivation lines for "Your work", with the result added when the last line is not already it. */
function derivationLines(lines, result) {
  const last = lines[lines.length - 1]?.tex
  return { lines, result: result && norm(last) !== norm(result) ? result : null }
}

/**
 * How "Your work" opens on each step. On the guided steps the chalkboard holds the running work
 * and each move states what it needs, so the panel starts folded to a one-line bar (one tap opens
 * it). For the final answer it opens with the derivation folded to its result.
 */
const VIEW = {
  plan: { open: true, eq: true, strategy: false, deriv: false },
  guided: { open: false, eq: true, strategy: false, deriv: false },
  single: { open: true, eq: true, strategy: false, deriv: false },
  numbers: { open: false, eq: false, strategy: false, deriv: false },
  solve: { open: true, eq: false, strategy: false, deriv: false },
}

/**
 * Plays one graded question in up to four steps:
 *   1. Pick your equations (when the question has a "plan"): strategy coaching.
 *   2. Derive it (when the plan has a "derive"). With "derive.moves", a lesson walks the derivation
 *      one move at a time on a chalkboard, with hints, and no move is skipped until it is right.
 *      The learner can instead try it in one go; a miss then leads into the guided walk.
 *   3. Work the numbers (when the plan has "numbers", lessons only): the arithmetic in small
 *      keypad steps, each result written down.
 *   4. The answer: the drill itself.
 * From step 2 on, "Your work" stays pinned at the top: the problem, what you want and know, the
 * equations, the derivation so far and every number found.
 *
 * Lesson mode: picks and hints never cost anything. The question counts as right on the first try
 * when the answer is right and every derivation move and number step was right on its first try.
 * Exam mode: every part is scored, nothing is revealed, and the guided steps are not offered.
 *
 * draft, onDraft: the place reached inside this question. onDraft gets it after every pick, move,
 * hint and stage, and the same object handed back as draft reopens the question right there.
 */
export default function QuestionFlow({ step, mode = 'lesson', onAnswer, onContinue, xpFor, getPausedMs, draft = null, onDraft }) {
  const plan = step.plan
  const exam = mode === 'exam'
  const moves = !exam && plan?.derive?.moves?.length ? plan.derive.moves : null
  const numberSteps = !exam && plan?.numbers?.length ? plan.numbers : null
  const stages = ['plan', 'derive', 'numbers', 'solve'].filter((s) =>
    s === 'plan' ? !!plan : s === 'derive' ? !!plan?.derive : s === 'numbers' ? !!numberSteps : true,
  )
  const [stage, setStage] = useState(draft?.stage ?? stages[0])
  const [planRes, setPlanRes] = useState(draft?.planRes ?? null)
  const [deriveMode, setDeriveMode] = useState(draft?.deriveMode ?? (moves ? 'guided' : 'single'))
  const [walkMissed, setWalkMissed] = useState(draft?.walkMissed ?? false)
  const [deriveRes, setDeriveRes] = useState(draft?.deriveRes ?? null) // { correct, choice } or { guided, correct, lines, firstTryCount }
  const [numbersRes, setNumbersRes] = useState(draft?.numbersRes ?? null) // { correct, lines, firstTryCount } or { skipped }
  const [part, setPart] = useState(draft?.part ?? null) // the place reached inside the current stage
  const [view, setView] = useState(VIEW[stage === 'derive' ? deriveMode : stage])
  useReport({ stage, planRes, deriveMode, walkMissed, deriveRes, numbersRes, part }, onDraft)

  const label = (s) => (stages.length > 1 ? `Step ${stages.indexOf(s) + 1} of ${stages.length}` : '')
  const after = (s) => stages[stages.indexOf(s) + 1]
  const go = (s, viewKey = s) => {
    setStage(s)
    setPart(null)
    setView(VIEW[viewKey] ?? VIEW.solve)
  }
  const switchDerive = (how) => {
    setDeriveMode(how)
    setPart(null)
    setView(VIEW[how])
  }
  const saving = { saved: part, onProgress: setPart }

  const pickedSet = new Set(planRes?.picked ?? [])
  // Equations on screen: in a lesson the ones the problem needs; in an exam the ones you chose.
  const pinnedIds = plan
    ? exam
      ? planRes?.picked ?? []
      : plan.pick.filter((o) => o.use === true || (o.use === 'alt' && pickedSet.has(o.eq))).map((o) => o.eq)
    : step.equations ?? []
  const pinned = getEquations(pinnedIds)

  // The record kept in "Your work".
  let derivation = null
  if (plan?.derive && deriveRes) {
    if (exam) derivation = { text: plan.derive.choices[deriveRes.choice] ?? '' }
    else if (deriveRes.guided) derivation = derivationLines(deriveRes.lines, plan.derive.result)
    else derivation = derivationLines(plan.derive.steps.map((tex) => ({ tex })), plan.derive.result)
  }
  const numberLines = numbersRes?.lines ?? []
  const work = plan
    ? {
        problem: step.prompt,
        find: plan.find,
        known: plan.known,
        equations: pinned,
        strategy: exam ? null : plan.strategy,
        derivation,
        numbers: numberLines,
      }
    : null
  const panel = (w) => <WorkPanel work={w} view={view} setView={setView} />

  if (stage === 'plan') {
    const next = after('plan')
    return (
      <PlanStage
        {...saving}
        step={step}
        mode={mode}
        stepLabel={label('plan')}
        nextLabel={next === 'derive' ? 'Next: derive it' : next === 'numbers' ? 'Next: work the numbers' : 'Next: plug in the numbers'}
        onDone={(r) => {
          setPlanRes(r)
          go(next, next === 'derive' ? deriveMode : next)
        }}
      />
    )
  }

  if (stage === 'derive') {
    const next = after('derive')
    const nextLabel = next === 'numbers' ? 'Next: work the numbers' : 'Now the numbers'
    const d = plan.derive
    if (deriveMode === 'guided') {
      return (
        <LadderStage
          key="derive"
          {...saving}
          seed={step.id}
          kind="derive"
          rungs={moves}
          start={d.start ? [{ tex: d.start }] : []}
          goal={d.goal ?? null}
          result={d.result}
          stepLabel={label('derive')}
          title="Derive it, one move at a time"
          work={panel({ ...work, derivation: null })}
          finalNote={d.explanation}
          nextLabel={nextLabel}
          onSwitch={walkMissed ? null : () => switchDerive('single')}
          switchLabel="I can do this one in one go"
          onDone={(r) => {
            setDeriveRes({ guided: true, correct: !walkMissed && r.allFirstTry, lines: r.lines, firstTryCount: r.firstTryCount })
            go(next)
          }}
        />
      )
    }
    return (
      <DeriveStage
        key="derive-single"
        {...saving}
        step={step}
        mode={mode}
        work={panel({ ...work, derivation: null })}
        stepLabel={label('derive')}
        nextLabel={nextLabel}
        onWalk={
          moves
            ? ({ missed }) => {
                setWalkMissed(missed)
                switchDerive('guided')
              }
            : null
        }
        onDone={(r) => {
          setDeriveRes(r)
          go(next)
        }}
      />
    )
  }

  if (stage === 'numbers') {
    const header = plan.derive ? (
      <span>
        Using <TeX tex={plan.derive.result} />
      </span>
    ) : null
    return (
      <LadderStage
        key="numbers"
        {...saving}
        seed={step.id}
        kind="numbers"
        rungs={numberSteps}
        header={header}
        stepLabel={label('numbers')}
        title="Work the numbers"
        work={panel({ ...work, numbers: [] })}
        nextLabel="Now the answer"
        onSwitch={() => {
          setNumbersRes({ skipped: true })
          go('solve')
        }}
        switchLabel="I'll do the numbers in one go"
        onDone={(r) => {
          setNumbersRes({ correct: r.allFirstTry, lines: r.lines, firstTryCount: r.firstTryCount })
          go('solve')
        }}
      />
    )
  }

  const pickOk = planRes ? picksAllRight(plan, pickedSet) : null
  const deriveOk = deriveRes ? deriveRes.correct : null
  const numbersOk = numbersRes && !numbersRes.skipped ? numbersRes.correct : null
  const moveCount = (deriveRes?.firstTryCount ?? 0) + (numbersRes?.firstTryCount ?? 0)

  const cardXpFor = (r) => {
    const base = xpFor({ ...r, correct: r.correct && deriveOk !== false && numbersOk !== false })
    return base + (pickOk ? XP.planRight : 0) + (deriveOk ? XP.derive : 0) + moveCount * XP.move
  }

  const handleAnswer = (res) => {
    const parts = { pick: pickOk, derive: deriveOk, numbers: numbersOk, answer: res.correct }
    const scored = Object.values(parts).filter((v) => v !== null)
    onAnswer({
      ...res,
      correct: res.correct && deriveOk !== false && numbersOk !== false,
      parts,
      points: scored.filter(Boolean).length,
      maxPoints: scored.length,
      response: { ...res.response, picked: planRes?.picked ?? null, deriveChoice: deriveRes?.choice ?? null },
    })
  }

  const note =
    deriveOk === false || numbersOk === false ? 'A step on the way took more than one try, so this question comes back at the end of the lesson for a second look.' : null
  const shared = { step, exam, onAnswer: handleAnswer, onContinue, xpFor: cardXpFor, getPausedMs, chipPrefix: stages.length > 1 ? label('solve') : null, note }

  const type = questionType(step)
  if (!type) {
    return <p className="p-6 text-sm text-amber-200">Question type "{step.type}" is not registered in src/questions/index.js.</p>
  }
  const Card = type.Card
  if (type.usesWorkPanel && work) {
    return <Card {...shared} work={panel(work)} chipTitle={numbersRes && !numbersRes.skipped ? 'Finish it' : 'The numbers'} />
  }
  const derived = plan?.derive ? (exam ? { text: plan.derive.choices[deriveRes?.choice] ?? '' } : { tex: plan.derive.result }) : null
  const aside = <EquationPanel equations={pinned} derived={derived} strategy={exam ? null : plan?.strategy} title={exam && plan ? `Your picked ${labels.reference.items}` : labels.reference.pinned} />
  return <Card {...shared} aside={aside} />
}
