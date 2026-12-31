import { useEffect, useRef, useState } from 'react'
import { ArrowRight, CircleCheck, Lightbulb, PencilRuler, Calculator, Zap, Info, Eye } from 'lucide-react'
import { RichText } from '../ui/MathText.jsx'
import MathMoveCard from '../ui/MathMoveCard.jsx'
import Keypad, { AnswerLine } from '../ui/Keypad.jsx'
import Board from './Board.jsx'
import { ChoiceList } from './DrillCard.jsx'
import StepFrame, { PrimaryButton, StepChip } from './StepFrame.jsx'
import { parseAnswer } from '../../utils/answers.js'
import { getMathMove } from '../../utils/mathMoves.js'
import { XP } from '../../utils/xp.js'
import { useReport } from '../../utils/draft.js'

const SHOW_ME_AFTER = 3 // wrong keypad tries, with every hint open, before "Show me the number" appears

/** Hints for one rung, in the order they open: a nudge, the math move, then narrowing it down. */
function hintsFor(rung) {
  const out = []
  if (rung.hint) out.push('nudge')
  if (getMathMove(rung.move)) out.push('move')
  if (Array.isArray(rung.choices)) {
    if (rung.choices.length > 2) out.push('narrow')
  } else if (rung.setup) out.push('setup')
  return out
}

function isRight(rung, { choice, input }) {
  if (Array.isArray(rung.choices)) return choice === rung.answer
  const v = parseAnswer(input)
  if (!Number.isFinite(v)) return false
  const tol = rung.tolerance ?? 1e-6
  return [rung.answer, ...(rung.accept ?? [])].some((t) => Math.abs(v - t) <= tol + 1e-9 * Math.abs(t))
}

const answerText = (rung) => (Array.isArray(rung.choices) ? rung.choices[rung.answer] : `${rung.answer}${rung.unit ? ` ${rung.unit}` : ''}`)

/**
 * A guided derivation (kind "derive") or a run of number steps (kind "numbers"), one move at a
 * time. Each move must be right before the next one opens; a wrong pick is crossed out and the
 * learner tries again. Hints open in order (a nudge, the math move refresher, then the choices
 * narrowed to two or the arithmetic set up) and never cost XP. A move that took more than one
 * try is remembered, so the question comes back at the end of the lesson.
 *
 * rungs: [{ ask, choices + answer (index) | answer (number) + unit/accept/tolerance,
 *           line (TeX for derive, rich text for numbers), move?, hint?, setup?, why? }]
 * start: lines already on the board. goal/result: the derived formula (derive only).
 * seed: the question id, for the shuffled order of choices. onSwitch: offered before the first try, "do it in one go". onDone({ lines, allFirstTry, firstTryCount })
 * saved, onProgress: the place reached on this stage, for resuming after the app was closed.
 */
export default function LadderStage({ seed, kind, rungs, start = [], goal = null, result = null, header = null, stepLabel, title, work, finalNote = null, nextLabel, onSwitch = null, switchLabel = null, onDone, saved = null, onProgress }) {
  const [index, setIndex] = useState(saved?.index ?? 0)
  const [lines, setLines] = useState(saved?.lines ?? start)
  const [firstTry, setFirstTry] = useState(saved?.firstTry ?? []) // per completed rung
  const [choice, setChoice] = useState(saved?.choice ?? null)
  const [input, setInput] = useState(saved?.input ?? '')
  const [crossed, setCrossed] = useState(() => new Set(saved?.crossed))
  const [wrong, setWrong] = useState(saved?.wrong ?? 0)
  const [hintLevel, setHintLevel] = useState(saved?.hintLevel ?? 0)
  const [shown, setShown] = useState(saved?.shown ?? false) // keypad safety valve used
  const [solved, setSolved] = useState(saved?.solved ?? false)
  // An answer is kept once it is right. Half-typed digits are not, so typing never writes to storage.
  useReport({ index, lines, firstTry, choice: solved ? choice : null, input: solved ? input : '', crossed: [...crossed], wrong, hintLevel, shown, solved }, onProgress)

  // The board grows with every step and the pinned keypad leaves less room, so bring the new
  // question, or the hint just opened, into view.
  const askRef = useRef(null)
  const hintsRef = useRef(null)
  useEffect(() => {
    const target = hintLevel > 0 ? hintsRef.current?.lastElementChild : askRef.current
    if (!solved) target?.scrollIntoView({ block: 'nearest' })
  }, [index, hintLevel, solved])

  const rung = rungs[index]
  const last = index === rungs.length - 1
  const hasChoices = Array.isArray(rung.choices)
  const hints = hintsFor(rung)
  const open = hints.slice(0, hintLevel)
  const derive = kind === 'derive'
  const ready = hasChoices ? choice !== null && !crossed.has(choice) : Number.isFinite(parseAnswer(input))

  const openHint = () => {
    const next = hintLevel + 1
    setHintLevel(next)
    if (hints[next - 1] === 'narrow') {
      // Cross out every wrong choice but one.
      const wrongOnes = rung.choices.map((_, i) => i).filter((i) => i !== rung.answer && !crossed.has(i))
      setCrossed((s) => new Set([...s, ...wrongOnes.slice(1)]))
      if (choice !== null && wrongOnes.slice(1).includes(choice)) setChoice(null)
    }
  }

  const check = () => {
    if (isRight(rung, { choice, input })) {
      const ok = wrong === 0 && !shown
      setSolved(true)
      setFirstTry((f) => [...f, ok])
      setLines((ls) => [...ls, derive ? { tex: rung.line, move: rung.move } : { text: rung.line, move: rung.move }])
      return
    }
    setWrong((w) => w + 1)
    if (hasChoices) {
      setCrossed((s) => new Set([...s, choice]))
      setChoice(null)
    }
  }

  const next = () => {
    if (last) {
      const all = [...firstTry]
      onDone({ lines, allFirstTry: all.every(Boolean), firstTryCount: all.filter(Boolean).length })
      return
    }
    setIndex((i) => i + 1)
    setChoice(null)
    setInput('')
    setCrossed(new Set())
    setWrong(0)
    setHintLevel(0)
    setShown(false)
    setSolved(false)
  }

  const gotItFirst = solved && firstTry[firstTry.length - 1]
  const tryAgain = wrong > 0 && !solved && (
    <div className={`flex items-center gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-sm text-amber-100 ${hasChoices ? 'mt-3' : 'mb-2'}`} role="status">
      <Info size={16} className="shrink-0 text-amber-300" />
      {hasChoices ? 'Not that one. Try again' : 'Not yet. Try again'}
      {hintLevel < hints.length ? ', or open a hint.' : '.'}
    </div>
  )
  const footer = solved ? (
    <>
      <div className="scroll-area mb-3 max-h-[34dvh] rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4" role="status">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-emerald-300">
            <CircleCheck size={20} />
            {last ? (derive ? 'Derived' : 'Numbers done') : derive ? 'Right move' : 'Right'}
          </div>
          {gotItFirst && (
            <div className="flex items-center gap-1 text-sm font-semibold text-amber-200">
              <Zap size={14} /> +{XP.move} XP
            </div>
          )}
        </div>
        {rung.why && (
          <p className="mt-2 text-sm leading-relaxed text-slate-200">
            <RichText text={rung.why} />
          </p>
        )}
        {last && finalNote && (
          <p className="mt-2 text-sm leading-relaxed text-slate-200">
            <RichText text={finalNote} />
          </p>
        )}
        {!gotItFirst && <p className="mt-2 text-xs text-slate-400">This move took more than one try, so the question comes back at the end of the lesson for a second look.</p>}
      </div>
      <PrimaryButton tone="good" onClick={next}>
        {last ? nextLabel : derive ? 'Next move' : 'Next number'} <ArrowRight size={18} />
      </PrimaryButton>
    </>
  ) : hasChoices ? (
    <PrimaryButton onClick={check} disabled={!ready}>
      Check
    </PrimaryButton>
  ) : (
    <>
      {tryAgain}
      {wrong >= SHOW_ME_AFTER && hintLevel >= hints.length && (
        <div className="mb-2">
          {shown ? (
            <p className="rounded-xl bg-white/5 px-3 py-2 text-sm text-slate-200">
              It is <RichText text={answerText(rung)} className="font-semibold text-white" />. Type it in to carry on.
            </p>
          ) : (
            <button type="button" onClick={() => setShown(true)} className="flex min-h-11 items-center gap-1.5 rounded-full bg-white/5 px-4 text-sm font-semibold text-slate-200">
              <Eye size={16} /> Show me the number
            </button>
          )}
        </div>
      )}
      <Keypad value={input} onChange={setInput} unit={rung.unit} placeholder="Type the number" tone={wrong > 0 ? 'border-amber-400/50 text-white' : undefined} ready={ready} onCheck={check} />
    </>
  )

  return (
    <StepFrame footer={footer} keypad={!hasChoices && !solved}>
      <StepChip icon={derive ? PencilRuler : Calculator} label={`${stepLabel} · ${title}`} color={derive ? 'text-violet-300' : 'text-amber-300'} />
      {work}
      <Board
        label={derive ? 'Derivation' : 'Numbers'}
        icon={derive ? PencilRuler : Calculator}
        color={derive ? 'violet' : 'amber'}
        lines={lines}
        goal={goal}
        result={result}
        done={derive && last && solved}
        header={header}
      />

      <div className="mt-4 flex items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {derive ? 'Move' : 'Step'} {index + 1} of {rungs.length}
        </span>
        <div className="flex flex-1 gap-1">
          {rungs.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i < index || (i === index && solved) ? 'bg-emerald-400' : i === index ? 'bg-accent-400/60' : 'bg-white/10'}`} />
          ))}
        </div>
      </div>
      <p ref={askRef} className="mt-2 scroll-mb-16 scroll-mt-16 text-lg font-medium leading-relaxed text-white">
        <RichText text={rung.ask} />
      </p>

      {!solved && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openHint}
            disabled={hintLevel >= hints.length}
            className="flex min-h-11 items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-300/10 px-4 text-sm font-semibold text-amber-200 active:scale-[0.97] disabled:opacity-40"
          >
            <Lightbulb size={16} />
            {hints.length === 0 ? 'No hints for this one' : hintLevel >= hints.length ? 'All hints open' : hintLevel === 0 ? `Hint (1 of ${hints.length})` : `Another hint (${hintLevel + 1} of ${hints.length})`}
          </button>
          {index === 0 && wrong === 0 && hintLevel === 0 && onSwitch && (
            <button type="button" onClick={onSwitch} className="min-h-11 px-2 text-sm font-medium text-slate-400 underline decoration-slate-600 underline-offset-4">
              {switchLabel}
            </button>
          )}
        </div>
      )}

      {open.length > 0 && !solved && (
        <div ref={hintsRef} className="mt-3 space-y-2 *:scroll-mb-4">
          {open.map((h) =>
            h === 'nudge' ? (
              <div key={h} className="animate-pop-in flex gap-2 rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] p-3 text-sm leading-relaxed text-slate-100">
                <Lightbulb size={16} className="mt-0.5 shrink-0 text-amber-300" />
                <span>
                  <RichText text={rung.hint} />
                </span>
              </div>
            ) : h === 'move' ? (
              <div key={h} className="animate-pop-in">
                <MathMoveCard move={getMathMove(rung.move)} compact />
              </div>
            ) : h === 'narrow' ? (
              <p key={h} className="animate-pop-in text-sm text-slate-400">
                Down to two choices.
              </p>
            ) : (
              <div key={h} className="animate-pop-in rounded-2xl border border-amber-300/20 bg-amber-300/[0.07] p-3 text-sm text-slate-100">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">Set up </span>
                <RichText text={rung.setup} />
              </div>
            ),
          )}
        </div>
      )}

      {hasChoices && tryAgain}

      <div className="mt-4">
        {hasChoices ? (
          <ChoiceList key={index} choices={rung.choices} selected={choice} onSelect={setChoice} locked={solved} answer={rung.answer} crossed={crossed} seed={`${seed}-${kind}-${index}`} />
        ) : (
          solved && <AnswerLine value={input} unit={rung.unit} tone="border-emerald-400/50 text-emerald-200" />
        )}
      </div>
    </StepFrame>
  )
}
