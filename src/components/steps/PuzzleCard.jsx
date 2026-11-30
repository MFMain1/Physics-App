import { useRef, useState } from 'react'
import { Move, AudioWaveform, Atom, ChartLine, Infinity as InfinityIcon, Scale, Lightbulb, Crosshair, Info } from 'lucide-react'
import PhysicsCanvas from '../PhysicsCanvas.jsx'
import MiniGraph from '../ui/MiniGraph.jsx'
import { RichText, TeX } from '../ui/MathText.jsx'
import { ChoiceList } from './DrillCard.jsx'
import StepFrame, { Feedback, PrimaryButton, StepChip } from './StepFrame.jsx'
import { checkGoal, fmt } from '../../utils/goals.js'

const KINDS = {
  'vector-builder': { label: 'Vector builder', icon: Move, color: 'text-cyan-300' },
  'wave-slider': { label: 'Interference slider', icon: AudioWaveform, color: 'text-pink-300' },
  'state-builder': { label: 'State builder', icon: Atom, color: 'text-violet-300' },
  target: { label: 'Target practice', icon: Crosshair, color: 'text-red-300' },
  'graph-match': { label: 'Graph matcher', icon: ChartLine, color: 'text-cyan-300' },
  // Feynman sanity checks: push to an extreme, or scale one quantity and predict the ratio.
  'limiting-case': { label: 'Feynman Sanity Check · Extreme limit', icon: InfinityIcon, color: 'text-lime-300' },
  scaling: { label: 'Feynman Sanity Check · Scaling ratio', icon: Scale, color: 'text-lime-300' },
  concept: { label: 'Concept check', icon: Lightbulb, color: 'text-amber-300' },
}

/** Interactive puzzles: simulation goals, graph matching, limiting-case and scaling selectors. */
export default function PuzzleCard({ step, onAnswer, onContinue, xpFor }) {
  const kind = KINDS[step.kind] ?? KINDS.concept
  const [choice, setChoice] = useState(null)
  const [result, setResult] = useState(null)
  const [hint, setHint] = useState(null)
  const outRef = useRef(null)
  const [startedAt] = useState(() => performance.now())

  const isSim = !!step.sim && !!step.goal
  const isGraph = step.kind === 'graph-match'
  const ready = isSim ? true : choice !== null

  const check = () => {
    const seconds = (performance.now() - startedAt) / 1000
    let correct
    let detail = null
    if (isSim) {
      const g = checkGoal(step.goal, outRef.current)
      if (!g.ready) {
        setHint(step.goal.notReady ?? 'Finish the setup in the simulation first.')
        return
      }
      correct = g.ok
      detail = g.value
    } else {
      correct = choice === step.answer
    }
    setHint(null)
    const res = { correct, seconds, detail, xp: xpFor({ correct, seconds, type: 'puzzle' }) }
    setResult(res)
    onAnswer(res)
  }

  const answerText = isSim
    ? `${step.goal.answerText ?? fmt(step.goal.target)}${result && !result.correct && result.detail != null ? ` (you had ${fmt(result.detail)})` : ''}`
    : isGraph
      ? `Graph ${String.fromCharCode(65 + step.answer)}`
      : step.choices?.[step.answer]

  return (
    <StepFrame
      footer={
        <>
          {hint && !result && (
            <div className="mb-3 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2 text-sm text-slate-200">
              <Info size={16} className="shrink-0 text-cyan-300" /> {hint}
            </div>
          )}
          {result && <Feedback correct={result.correct} answerText={answerText} explanation={step.explanation} xp={result.xp} sanity={step.sanity} />}
          {result ? (
            <PrimaryButton tone={result.correct ? 'good' : 'retry'} onClick={() => onContinue()}>
              Continue
            </PrimaryButton>
          ) : (
            <PrimaryButton onClick={check} disabled={!ready}>
              Check
            </PrimaryButton>
          )}
        </>
      }
    >
      <StepChip icon={kind.icon} label={kind.label} color={kind.color} />
      {step.limit && (
        <div className="mb-3 inline-flex items-center gap-2 rounded-xl border border-lime-400/25 bg-lime-400/10 px-3 py-2 text-lime-200">
          <TeX tex={step.limit} />
        </div>
      )}
      <p className="text-lg font-medium leading-relaxed text-white">
        <RichText text={step.prompt} />
      </p>
      {step.hint && (
        <p className="mt-2 text-sm text-slate-400">
          <RichText text={step.hint} />
        </p>
      )}

      {isSim && (
        <div className="mt-4">
          <PhysicsCanvas sim={step.sim} onOutput={(o) => (outRef.current = o)} />
        </div>
      )}

      {isGraph && (
        <div className="mt-4">
          <div className="rounded-2xl border border-white/10 bg-ink-800 p-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">{step.given.label}</div>
            <MiniGraph {...step.given} height={130} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {step.options.map((o, i) => {
              const locked = !!result
              const state = locked && i === step.answer ? 'right' : locked && i === choice ? 'wrong' : choice === i ? 'picked' : 'idle'
              return (
                <button
                  key={i}
                  type="button"
                  disabled={locked}
                  onClick={() => setChoice(i)}
                  className={`rounded-2xl border p-2 text-left transition active:scale-[0.98] ${
                    {
                      right: 'border-emerald-400/70 bg-emerald-400/10',
                      wrong: 'border-amber-400/70 bg-amber-400/10',
                      picked: 'border-cyan-400/70 bg-cyan-400/10',
                      idle: 'border-white/10 bg-ink-800',
                    }[state]
                  }`}
                  aria-label={`Graph ${String.fromCharCode(65 + i)}`}
                >
                  <span className="ml-1 text-xs font-bold text-slate-300">{String.fromCharCode(65 + i)}</span>
                  <MiniGraph {...o} color="#fbbf24" height={90} />
                </button>
              )
            })}
          </div>
        </div>
      )}

      {!isSim && !isGraph && step.choices && (
        <div className="mt-5">
          <ChoiceList choices={step.choices} selected={choice} onSelect={setChoice} locked={!!result} answer={step.answer} />
        </div>
      )}
    </StepFrame>
  )
}
