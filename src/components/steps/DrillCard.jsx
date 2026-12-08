import { useCallback, useEffect, useState } from 'react'
import { Timer, Calculator } from 'lucide-react'
import Keypad from '../ui/Keypad.jsx'
import { parseAnswer, finalQuestion } from '../../utils/answers.js'
import { seededOrder, daySeed } from '../../utils/shuffle.js'
import { RichText } from '../ui/MathText.jsx'
import StepFrame, { Feedback, PrimaryButton, StepChip } from './StepFrame.jsx'

/**
 * Multiple choice list. locked: the answer is shown. crossed: choices already tried and ruled out
 * (struck through and disabled), and they stay struck once the answer is found. seed: shows the choices in a
 * shuffled order fixed for that seed and day; indexes passed in and out stay the JSON indexes.
 */
export function ChoiceList({ choices, selected, onSelect, locked, answer, crossed = null, seed = null }) {
  const [order] = useState(() => (seed ? seededOrder(`${seed}|${daySeed()}`, choices.length) : choices.map((_, i) => i)))
  return (
    <div className="space-y-2">
      {order.map((i, pos) => {
        const c = choices[i]
        const isAnswer = locked && i === answer
        const isWrongPick = locked && i === selected && i !== answer
        const out = !!crossed?.has(i)
        return (
          <button
            key={i}
            type="button"
            disabled={locked || out}
            onClick={() => onSelect(i)}
            aria-label={out ? `Choice ${String.fromCharCode(65 + pos)}, ruled out` : undefined}
            className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[15px] transition active:scale-[0.99] ${
              isAnswer
                ? 'border-emerald-400/60 bg-emerald-400/15 text-white'
                : isWrongPick
                  ? 'border-amber-400/60 bg-amber-400/10 text-white'
                  : out
                    ? 'border-white/5 bg-ink-900 text-slate-500 line-through opacity-50'
                    : selected === i
                      ? 'border-cyan-400/70 bg-cyan-400/10 text-white'
                      : 'border-white/10 bg-ink-800 text-slate-200'
            }`}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold">
              {String.fromCharCode(65 + pos)}
            </span>
            <RichText text={c} />
          </button>
        )
      })}
    </div>
  )
}

/**
 * Mental math drill: a clean-number problem, an in-app keypad or choices, and the physical shortcut.
 * aside: the equations panel shown under the prompt. work: the pinned "Your work" panel, which carries
 * the problem, so only its question sentence repeats below it. exam: no feedback, the answer is just locked in.
 * getPausedMs: time spent with a sheet open, which never counts toward the speed bonus.
 */
export default function DrillCard({ step, onAnswer, onContinue, xpFor, aside = null, work = null, exam = false, getPausedMs = () => 0, chipPrefix = null, chipTitle = 'The numbers', note = null }) {
  const [input, setInput] = useState('')
  const [choice, setChoice] = useState(null)
  const [result, setResult] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [startedAt] = useState(() => performance.now())
  // Only sheet time from after this card appeared comes off its clock.
  const [pausedBefore] = useState(() => getPausedMs())
  const activeMs = useCallback(() => Math.max(0, performance.now() - startedAt - (getPausedMs() - pausedBefore)), [startedAt, getPausedMs, pausedBefore])

  useEffect(() => {
    if (result) return
    const id = setInterval(() => setElapsed(Math.floor(activeMs() / 1000)), 500)
    return () => clearInterval(id)
  }, [result, activeMs])

  const hasChoices = Array.isArray(step.choices)
  const ready = hasChoices ? choice !== null : Number.isFinite(parseAnswer(input))

  const check = () => {
    const seconds = activeMs() / 1000
    let correct
    if (hasChoices) {
      correct = choice === step.answer
    } else {
      const v = parseAnswer(input)
      const targets = [step.answer, ...(step.accept ?? [])]
      const tol = step.tolerance ?? 1e-6
      correct = targets.some((t) => Math.abs(v - t) <= tol + 1e-9 * Math.abs(t))
    }
    const response = hasChoices ? { choice } : { value: parseAnswer(input), text: input }
    const res = { correct, seconds, response, xp: exam ? 0 : xpFor({ correct, seconds, type: 'drill' }) }
    setResult(res)
    onAnswer(res)
  }

  const answerText = step.answerText ?? (hasChoices ? step.choices[step.answer] : `${step.answer}${step.unit ? ` ${step.unit}` : ''}`)

  return (
    <StepFrame
      footer={
        <>
          {result && !exam && <Feedback correct={result.correct} answerText={answerText} explanation={step.shortcut} xp={result.xp} sanity={step.sanity} note={note} />}
          {exam ? (
            <PrimaryButton onClick={check} disabled={!ready || !!result}>
              Submit answer
            </PrimaryButton>
          ) : result ? (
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
      <div className="flex items-center justify-between">
        <StepChip icon={Calculator} label={chipPrefix ? `${chipPrefix} · ${chipTitle}` : 'Mental math'} color="text-amber-300" />
        <div className="mb-3 flex items-center gap-1 text-sm tabular-nums text-slate-400">
          <Timer size={14} /> {result ? Math.round(result.seconds) : elapsed}s
        </div>
      </div>
      {work ? (
        <>
          {work}
          <p className="mt-3 text-lg font-medium leading-relaxed text-white">
            <RichText text={finalQuestion(step.prompt) ?? 'Your answer'} />
          </p>
        </>
      ) : (
        <>
          <p className="text-lg font-medium leading-relaxed text-white">
            <RichText text={step.prompt} />
          </p>
          {aside}
        </>
      )}

      <div className={work ? 'mt-3' : 'mt-5'}>
        {hasChoices ? (
          <ChoiceList choices={step.choices} selected={choice} onSelect={setChoice} locked={!!result && !exam} answer={step.answer} seed={step.id} />
        ) : (
          <>
            <div
              className={`mb-3 flex min-h-14 items-center justify-between rounded-2xl border px-4 text-2xl font-semibold tabular-nums ${
                result && !exam ? (result.correct ? 'border-emerald-400/50 text-emerald-200' : 'border-amber-400/50 text-amber-200') : 'border-white/10 text-white'
              }`}
              aria-live="polite"
            >
              <span className={input ? '' : 'text-base font-normal text-slate-500'}>{input || 'Type your answer'}</span>
              {step.unit && <span className="text-base font-medium text-slate-400">{step.unit}</span>}
            </div>
            <Keypad value={input} onChange={setInput} disabled={!!result} />
          </>
        )}
      </div>
    </StepFrame>
  )
}
