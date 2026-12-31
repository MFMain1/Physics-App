import { useCallback, useRef, useState } from 'react'
import { X, Zap, Trophy, Flame, ArrowRight, RotateCcw, Target, BookOpenText } from 'lucide-react'
import HookCard from './steps/HookCard.jsx'
import GeometryCard from './steps/GeometryCard.jsx'
import MathCard from './steps/MathCard.jsx'
import QuestionFlow from './steps/QuestionFlow.jsx'
import ProgressRing from './ui/ProgressRing.jsx'
import Sheet from './sheets/Sheet.jsx'
import EquationSheet from './sheets/EquationSheet.jsx'
import DeepDive from './sheets/DeepDive.jsx'
import ReferenceTabs from './sheets/ReferenceTabs.jsx'
import { MathMovesList } from './ui/MathMoveCard.jsx'
import { PrimaryButton } from './steps/StepFrame.jsx'
import { saveSessionPointer, recordSessionComplete } from '../utils/storage.js'
import { stepIndex, getModule, getLesson, moduleLabel, lessonNumber, followingLesson } from '../utils/curriculum.js'
import { formatDuration, pct } from '../utils/format.js'
import { XP } from '../utils/xp.js'
import { makeDraft, readDraft } from '../utils/draft.js'
import { QUESTION_TYPES } from '../questions/index.js'
import { labels, ReferenceIcon, SkillsIcon } from '../utils/subject.js'

/**
 * Tracks time spent with a sheet open on the current step, so reading the equation sheet or a
 * deep dive never eats into a speed bonus.
 */
function useSheetClock(stepKey) {
  const ref = useRef({ key: null, total: 0, since: null })
  const pause = useCallback(() => {
    if (ref.current.key !== stepKey) ref.current = { key: stepKey, total: 0, since: null }
    ref.current.since ??= performance.now()
  }, [stepKey])
  const resume = useCallback(() => {
    const c = ref.current
    if (c.key === stepKey && c.since != null) c.total += performance.now() - c.since
    c.since = null
  }, [stepKey])
  const getPausedMs = useCallback(() => {
    const c = ref.current
    if (c.key !== stepKey) return 0
    return c.total + (c.since != null ? performance.now() - c.since : 0)
  }, [stepKey])
  return { pause, resume, getPausedMs }
}

/** The reference sheet (header button), with the skills refreshers on a second tab. */
function ReferenceSheet({ onClose, save, current }) {
  const [tab, setTab] = useState('equations')
  const moves = tab === 'moves'
  return (
    <Sheet
      title={moves ? labels.skills.title : labels.reference.title}
      subtitle={moves ? labels.skills.subtitle : 'Everything you have met so far'}
      icon={moves ? SkillsIcon : ReferenceIcon}
      color={moves ? 'text-fuchsia-300' : 'text-sky-300'}
      onClose={onClose}
    >
      <div className="mb-3">
        <ReferenceTabs tab={tab} onChange={setTab} />
      </div>
      {moves ? <MathMovesList /> : <EquationSheet save={save} current={current} />}
    </Sheet>
  )
}

/** Reference sheet and deep dive overlays, shared by lessons and exams. */
export function LessonSheets({ sheet, onClose, save, current, deepDiveLesson }) {
  if (sheet === 'equations') return <ReferenceSheet onClose={onClose} save={save} current={current} />
  if (sheet === 'deepdive' && deepDiveLesson) {
    return (
      <Sheet title="Deep dive" subtitle={deepDiveLesson.title} icon={BookOpenText} color="text-violet-300" onClose={onClose}>
        <DeepDive deepDive={deepDiveLesson.deepDive} />
      </Sheet>
    )
  }
  return null
}

export function HeaderButton({ icon: Icon, label, onClick, color }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/5 active:bg-white/10 ${color}`}>
      <Icon size={20} />
    </button>
  )
}


/**
 * Interactive Lesson Engine.
 * Plays a queue of step ids: the hook card, then picture and explain card pairs, then graded
 * questions (including sanity checks). Graded questions run through QuestionFlow: pick the sheet
 * entries, derive first when needed, then the numbers with the entries on screen. The header
 * button opens the reference sheet at any moment without losing place.
 * A missed question is appended to the end of the queue and keeps
 * coming back until it is answered correctly. After every answer and every Continue, the exact
 * position is written to IndexedDB, and so is every pick and move inside a multi-step question, so
 * closing the app resumes in the same place.
 *
 * session: { mode, moduleId, lessonId, title, queue, questionIndex, results, xp, startedAt, elapsedMs, draft? }
 */
export default function LessonPlayer({ session: initial, save, onExit, onStartLesson }) {
  // The draft (the place inside one question) belongs to the saved pointer, never to the run.
  const [run, setRun] = useState({ ...initial, draft: undefined })
  const [answered, setAnswered] = useState(false)
  const [summary, setSummary] = useState(null)
  const [sheet, setSheet] = useState(null) // 'equations' | 'deepdive' | null
  const [mountedAt] = useState(() => Date.now())

  const index = run.questionIndex
  const qid = run.queue[index]
  const current = stepIndex[qid]
  const [draft] = useState(() => readDraft(initial, current?.step))
  const isRetry = !!run.results[qid] && !answered
  const clock = useSheetClock(`${index}-${qid}`)

  const openSheet = (name) => {
    clock.pause()
    setSheet(name)
  }
  const closeSheet = () => {
    clock.resume()
    setSheet(null)
  }
  // The lesson whose sheet and deep dive apply: the lesson being played, or in a review the
  // lesson the current question came from.
  const sheetLesson = run.mode === 'lesson' ? getLesson(run.moduleId, run.lessonId) : current?.lesson ?? null
  const sheetCurrent = run.mode === 'lesson' ? { moduleId: run.moduleId, lessonId: run.lessonId } : null

  const elapsedTotal = (r) => r.elapsedMs + (Date.now() - mountedAt)

  const persist = (r) => saveSessionPointer({ ...r, elapsedMs: elapsedTotal(r) })
  const saveDraft = (flow) => persist({ ...run, draft: makeDraft(current.step, index, flow) })

  const xpFor = ({ correct, seconds, type }) => {
    if (!correct) return 0
    if (run.results[qid]) return XP.retry
    return XP.firstTry + (QUESTION_TYPES[type]?.timed && seconds <= 10 ? XP.speedBonus : 0)
  }

  const handleAnswer = ({ correct, seconds, xp }) => {
    const prev = run.results[qid]
    const results = {
      ...run.results,
      [qid]: prev
        ? { ...prev, attempts: prev.attempts + 1, mastered: correct }
        : { firstTry: correct, seconds: Math.round(seconds * 10) / 10, attempts: 1, mastered: correct },
    }
    const queue = correct ? run.queue : [...run.queue, qid] // session queue: missed questions re-queue at the end
    const next = { ...run, results, queue, xp: run.xp + xp }
    setRun(next)
    setAnswered(true)
    // Saved pointing at the next question, so a reload never asks the same answered question twice.
    persist({ ...next, questionIndex: index + 1 })
  }

  const finish = (r) => {
    // An update can remove a question between two sittings; it gets no review card.
    const graded = Object.entries(r.results).filter(([id]) => stepIndex[id]).map(([id, res]) => ({
      questionId: id,
      moduleId: stepIndex[id].module.id,
      lessonId: stepIndex[id].lesson.id,
      firstTry: res.firstTry,
      seconds: res.seconds,
    }))
    const allFirstTry = graded.length > 0 && graded.every((g) => g.firstTry)
    const bonus = r.mode === 'lesson' ? XP.lessonComplete + (allFirstTry ? XP.perfect : 0) : XP.reviewComplete
    const out = recordSessionComplete({
      mode: r.mode,
      moduleId: r.moduleId,
      lessonId: r.lessonId,
      title: r.title,
      startedAt: r.startedAt,
      durationSec: Math.round(elapsedTotal(r) / 1000),
      results: graded,
      xp: r.xp + bonus,
    })
    setSummary({ ...out, bonus, perfect: allFirstTry })
  }

  const handleContinue = () => {
    let next = run
    if (current?.step.type === 'math') next = { ...next, xp: next.xp + XP.intuition }
    const newIndex = index + 1
    if (newIndex >= next.queue.length) return finish(next)
    next = { ...next, questionIndex: newIndex }
    setRun(next)
    setAnswered(false)
    persist(next)
  }

  /* ---------------- summary screen ---------------- */
  if (summary) {
    const { entry, streak, bonus, perfect } = summary
    const following = run.mode === 'lesson' ? followingLesson(save, run.moduleId, run.lessonId) : null
    return (
      <div className="flex h-dvh flex-col bg-ink-900 pt-[env(safe-area-inset-top)]">
        <div className="scroll-area flex-1 px-5 pt-8">
          <div className="animate-pop-in mx-auto flex max-w-md flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
              <Trophy size={30} />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-white">{run.mode === 'review' ? 'Review complete' : 'Lesson complete'}</h1>
            <p className="mt-1 text-sm text-slate-400">{run.title}</p>
            <div className="mt-6">
              <ProgressRing value={entry.accuracy} size={132} stroke={10} color={entry.accuracy >= 0.8 ? '#4ade80' : 'var(--color-accent-400)'}>
                <div>
                  <div className="text-3xl font-bold text-white">{pct(entry.accuracy)}</div>
                  <div className="text-xs text-slate-400">first-try accuracy</div>
                </div>
              </ProgressRing>
            </div>
            <div className="mt-6 grid w-full grid-cols-2 gap-2">
              <Stat icon={Zap} color="text-amber-300" label="XP earned" value={`+${entry.xp}`} sub={bonus ? `includes +${bonus} bonus${perfect ? ' (perfect run)' : ''}` : null} />
              <Stat icon={Flame} color="text-orange-300" label="Streak" value={`${streak} ${streak === 1 ? 'day' : 'days'}`} />
              <Stat icon={Target} color="text-emerald-300" label="Right first try" value={`${entry.correct} of ${entry.total}`} />
              <Stat icon={RotateCcw} color="text-accent-300" label="Re-queued and mastered" value={String(entry.retries)} sub={formatDuration(entry.durationSec)} />
            </div>
            {entry.total > 0 && (
              <p className="mt-4 text-xs leading-relaxed text-slate-400">
                Every question from this session is now scheduled for spaced review. Missed ones come back tomorrow; the rest space out over days and weeks.
              </p>
            )}
          </div>
        </div>
        <div className="space-y-2 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          {run.mode === 'lesson' && sheetLesson?.deepDive && (
            <button
              type="button"
              onClick={() => setSheet('deepdive')}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-violet-400/30 bg-violet-400/10 text-sm font-semibold text-violet-200 active:scale-[0.98]"
            >
              <BookOpenText size={16} /> Go deeper on this lesson
            </button>
          )}
          {following && (
            <PrimaryButton onClick={() => onStartLesson(following.module.id, following.lesson.id)}>
              Next: {following.lesson.title} <ArrowRight size={18} />
            </PrimaryButton>
          )}
          <PrimaryButton tone={following ? 'quiet' : 'primary'} onClick={onExit}>
            Done
          </PrimaryButton>
        </div>
        <LessonSheets sheet={sheet} onClose={() => setSheet(null)} save={save} current={null} deepDiveLesson={sheetLesson} />
      </div>
    )
  }

  /* ---------------- lesson screen ---------------- */
  const done = index + (answered ? 1 : 0)
  const progress = run.queue.length ? done / run.queue.length : 0
  const module = getModule(run.moduleId)
  const where =
    run.mode === 'review'
      ? 'Daily spaced-repetition review'
      : `${module ? moduleLabel(module) : ''} · Lesson ${lessonNumber(run.moduleId, run.lessonId)}`

  const stepProps = { step: current?.step, onAnswer: handleAnswer, onContinue: handleContinue, xpFor, getPausedMs: clock.getPausedMs }
  const key = `${index}-${qid}`

  return (
    <div className="flex h-dvh flex-col bg-ink-900 pt-[env(safe-area-inset-top)]">
      <header className="px-3 pt-2 pb-2">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <button
            type="button"
            onClick={onExit}
            aria-label="Close lesson (progress is saved)"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-slate-300 active:bg-white/10"
          >
            <X size={24} />
          </button>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink-700" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-accent-400 transition-all duration-300" style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="flex shrink-0 items-center gap-1 rounded-full bg-amber-400/10 px-2.5 py-1.5 text-sm font-semibold tabular-nums text-amber-200">
            <Zap size={14} /> {run.xp}
          </div>
          <HeaderButton icon={ReferenceIcon} label={`Open the ${labels.reference.title.toLowerCase()}`} onClick={() => openSheet('equations')} color="text-sky-300" />
          {sheetLesson?.deepDive && <HeaderButton icon={BookOpenText} label="Open the deep dive for this lesson" onClick={() => openSheet('deepdive')} color="text-violet-300" />}
        </div>
        <div className="mx-auto mt-1 flex max-w-xl items-center justify-between px-1 text-xs text-slate-400">
          <span className="truncate">{where}</span>
          <span className="flex shrink-0 items-center gap-2 tabular-nums">
            {isRetry && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 font-semibold text-amber-300">Second look</span>}
            Step {Math.min(index + 1, run.queue.length)} of {run.queue.length}
          </span>
        </div>
      </header>

      {!current ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="text-slate-300">Every question in this session is answered.</p>
          <div className="w-full max-w-xs">
            <PrimaryButton onClick={() => finish(run)}>See results</PrimaryButton>
          </div>
        </div>
      ) : current.step.type === 'hook' ? (
        <HookCard key={key} {...stepProps} />
      ) : current.step.type === 'geometry' ? (
        <GeometryCard key={key} {...stepProps} />
      ) : current.step.type === 'math' ? (
        <MathCard key={key} {...stepProps} />
      ) : (
        <QuestionFlow key={key} {...stepProps} draft={index === initial.questionIndex ? draft : null} onDraft={saveDraft} />
      )}
      <LessonSheets sheet={sheet} onClose={closeSheet} save={save} current={sheetCurrent} deepDiveLesson={sheetLesson} />
    </div>
  )
}

function Stat({ icon: Icon, color, label, value, sub }) {
  return (
    <div className="rounded-2xl bg-ink-800 p-3 text-left">
      <div className={`flex items-center gap-1.5 text-xs font-medium ${color}`}>
        <Icon size={14} /> {label}
      </div>
      <div className="mt-1 text-xl font-bold text-white">{value}</div>
      {sub && <div className="text-[11px] text-slate-500">{sub}</div>}
    </div>
  )
}
