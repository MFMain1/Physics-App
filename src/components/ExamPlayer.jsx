import { useState } from 'react'
import { X, GraduationCap, Zap, Award, RotateCcw, Target, ChevronDown, CircleCheck, CircleX, Clock, ListChecks } from 'lucide-react'
import QuestionFlow from './steps/QuestionFlow.jsx'
import ProgressRing from './ui/ProgressRing.jsx'
import { RichText, TeX } from './ui/MathText.jsx'
import { PrimaryButton } from './steps/StepFrame.jsx'
import { LessonSheets, HeaderButton } from './LessonPlayer.jsx'
import { saveSessionPointer, recordExamComplete } from '../utils/storage.js'
import { examsById, examStepIndex, equationIndex } from '../utils/curriculum.js'
import { formatDuration, pct } from '../utils/format.js'
import { XP } from '../utils/xp.js'
import { pickVerdict } from '../utils/plan.js'
import { makeDraft, readDraft } from '../utils/draft.js'
import { questionType } from '../questions/index.js'
import { labels, ReferenceIcon } from '../utils/subject.js'

const noXp = () => 0
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1)

/**
 * End-of-module and end-of-phase exams. Same question types as the lessons, harder, with
 * derivations first. Exam conditions: every question once, no feedback until the end, the
 * equation sheet open at any time. Each question scores its parts (equation picks, derivation,
 * answer) and the exam passes at its pass mark. Progress is saved after every pick, choice and answer.
 *
 * session: { mode: 'exam', examId, title, queue, questionIndex, answers, started, startedAt, elapsedMs, draft? }
 */
export default function ExamPlayer({ session: initial, save, onExit, onRetake }) {
  const exam = examsById[initial.examId]
  const [run, setRun] = useState({ ...initial, draft: undefined }) // the draft belongs to the saved pointer only
  const [summary, setSummary] = useState(null)
  const [sheet, setSheet] = useState(null)
  const [mountedAt] = useState(() => Date.now())

  const index = run.questionIndex
  const qid = run.queue[index]
  const current = examStepIndex[qid]
  const [draft] = useState(() => readDraft(initial, current?.step))

  const elapsedTotal = (r) => r.elapsedMs + (Date.now() - mountedAt)
  const persist = (r) => saveSessionPointer({ ...r, elapsedMs: elapsedTotal(r) })
  const saveDraft = (flow) => persist({ ...run, draft: makeDraft(current.step, index, flow) })

  const finish = (r) => {
    const answers = r.queue.map((id) => r.answers[id]).filter(Boolean)
    const points = answers.reduce((a, x) => a + x.points, 0)
    const max = r.queue.reduce((a, id) => a + (r.answers[id]?.maxPoints ?? maxPointsFor(examStepIndex[id]?.step)), 0)
    const score = max ? points / max : 0
    const passed = score >= exam.passMark
    const xp = points * XP.examPart + (passed ? XP.examPass : 0)
    const out = recordExamComplete({
      examId: exam.id,
      title: `${exam.title} · ${exam.subtitle}`,
      startedAt: r.startedAt,
      durationSec: Math.round(elapsedTotal(r) / 1000),
      score,
      passed,
      correct: answers.filter((a) => a.points === a.maxPoints).length,
      total: r.queue.length,
      xp,
    })
    setSummary({ ...out, score, passed, points, max, xp, answers: r.answers })
  }

  const handleAnswer = (res) => {
    const answers = {
      ...run.answers,
      [qid]: { parts: res.parts, points: res.points, maxPoints: res.maxPoints, response: res.response, seconds: Math.round(res.seconds * 10) / 10 },
    }
    const next = { ...run, answers, questionIndex: index + 1 }
    if (next.questionIndex >= next.queue.length) return finish(next)
    setRun(next)
    persist(next)
  }

  if (!exam) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-ink-900 px-6 text-center">
        <p className="text-slate-300">This exam is no longer in the app.</p>
        <div className="w-full max-w-xs">
          <PrimaryButton onClick={onExit}>Back</PrimaryButton>
        </div>
      </div>
    )
  }

  /* ---------------- results ---------------- */
  if (summary) {
    const { entry, streak, score, passed, points, max, xp, record } = summary
    return (
      <div className="flex h-dvh flex-col bg-ink-900 pt-[env(safe-area-inset-top)]">
        <div className="scroll-area flex-1 px-5 pt-8 pb-4">
          <div className="animate-pop-in mx-auto max-w-md">
            <div className="flex flex-col items-center text-center">
              <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${passed ? 'bg-emerald-400/15 text-emerald-300' : 'bg-amber-400/15 text-amber-300'}`}>
                {passed ? <Award size={30} /> : <GraduationCap size={30} />}
              </div>
              <h1 className="mt-4 text-2xl font-bold text-white">{passed ? 'Exam passed' : 'Not passed yet'}</h1>
              <p className="mt-1 text-sm text-slate-400">
                {exam.title} · {exam.subtitle}
              </p>
              <div className="mt-6">
                <ProgressRing value={score} size={132} stroke={10} color={passed ? '#4ade80' : '#fbbf24'}>
                  <div>
                    <div className="text-3xl font-bold text-white">{pct(score)}</div>
                    <div className="text-xs text-slate-400">pass mark {pct(exam.passMark)}</div>
                  </div>
                </ProgressRing>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                {passed
                  ? `${points} of ${max} parts right. ${record.attempts > 1 ? `Best so far: ${pct(record.bestScore)}.` : ''}`
                  : `${points} of ${max} parts right. Go through the review below, then retake it when you are ready. Your best score is kept.`}
              </p>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              <MiniStat icon={Zap} color="text-amber-300" label="XP" value={`+${xp}`} />
              <MiniStat icon={Target} color="text-emerald-300" label="Fully right" value={`${entry.correct}/${entry.total}`} />
              <MiniStat icon={Clock} color="text-accent-300" label="Time" value={formatDuration(entry.durationSec)} />
            </div>
            {streak > 0 && <p className="mt-2 text-center text-xs text-slate-500">Streak: {streak} {streak === 1 ? 'day' : 'days'}</p>}

            <h2 className="mt-6 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <ListChecks size={14} /> Review every question
            </h2>
            <ol className="mt-2 space-y-2">
              {run.queue.map((id, i) => (
                <ReviewItem key={id} n={i + 1} step={examStepIndex[id]?.step} answer={summary.answers[id] ?? null} />
              ))}
            </ol>
          </div>
        </div>
        <div className="space-y-2 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          {!passed && (
            <PrimaryButton onClick={onRetake}>
              <RotateCcw size={18} /> Retake the exam
            </PrimaryButton>
          )}
          <PrimaryButton tone={passed ? 'primary' : 'quiet'} onClick={onExit}>
            Done
          </PrimaryButton>
        </div>
      </div>
    )
  }

  /* ---------------- intro ---------------- */
  if (!run.started) {
    const derivations = exam.questions.filter((q) => q.plan?.derive).length
    return (
      <div className="flex h-dvh flex-col bg-ink-900 pt-[env(safe-area-inset-top)]">
        <header className="flex items-center px-3 pt-2">
          <button type="button" onClick={onExit} aria-label="Close exam" className="flex h-12 w-12 items-center justify-center rounded-full text-slate-300 active:bg-white/10">
            <X size={24} />
          </button>
        </header>
        <div className="scroll-area flex-1 px-5 pt-4">
          <div className="animate-pop-in mx-auto max-w-md">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
              <GraduationCap size={30} />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-white">{exam.title}</h1>
            <p className="text-sm text-slate-400">{exam.subtitle}</p>
            <ul className="mt-5 space-y-2 text-[15px] leading-relaxed text-slate-200">
              <li>· {exam.questions.length} questions, about {exam.minutes ?? exam.questions.length * 2} minutes, pass mark {pct(exam.passMark)}.</li>
              {derivations > 0 && <li>· {derivations} of them ask you to derive the formula before any numbers.</li>}
              <li>· Each question scores its parts: the {labels.reference.items} you pick, the derivation, and the answer.</li>
              <li>· No feedback until the end, then a full review of every question.</li>
              <li>
                · The {labels.reference.title.toLowerCase()} ({labels.reference.buttonSymbol}) is open the whole time. Close the app any time and you resume on the same question.
              </li>
            </ul>
          </div>
        </div>
        <div className="px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <PrimaryButton
            onClick={() => {
              const next = { ...run, started: true }
              setRun(next)
              persist(next)
            }}
          >
            Start the exam
          </PrimaryButton>
        </div>
      </div>
    )
  }

  /* ---------------- question ---------------- */
  const progress = index / run.queue.length
  return (
    <div className="flex h-dvh flex-col bg-ink-900 pt-[env(safe-area-inset-top)]">
      <header className="px-3 pt-2 pb-2">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <button type="button" onClick={onExit} aria-label="Close exam (progress is saved)" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-slate-300 active:bg-white/10">
            <X size={24} />
          </button>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink-700" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-amber-400 transition-all duration-300" style={{ width: `${progress * 100}%` }} />
          </div>
          <HeaderButton icon={ReferenceIcon} label={`Open the ${labels.reference.title.toLowerCase()}`} onClick={() => setSheet('equations')} color="text-sky-300" />
        </div>
        <div className="mx-auto mt-1 flex max-w-xl items-center justify-between px-1 text-xs text-slate-400">
          <span className="flex items-center gap-1 truncate">
            <GraduationCap size={12} /> {exam.title}
          </span>
          <span className="shrink-0 tabular-nums">
            Question {Math.min(index + 1, run.queue.length)} of {run.queue.length}
          </span>
        </div>
      </header>
      {current ? (
        <QuestionFlow key={`${index}-${qid}`} step={current.step} mode="exam" onAnswer={handleAnswer} onContinue={() => {}} xpFor={noXp} draft={index === initial.questionIndex ? draft : null} onDraft={saveDraft} />
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="text-slate-300">Every question is answered.</p>
          <div className="w-full max-w-xs">
            <PrimaryButton onClick={() => finish(run)}>See results</PrimaryButton>
          </div>
        </div>
      )}
      <LessonSheets sheet={sheet} onClose={() => setSheet(null)} save={save} current={null} />
    </div>
  )
}

/** Parts a question is worth: equation picks (when it has a plan), derivation, answer. */
function maxPointsFor(step) {
  if (!step) return 1
  return 1 + (step.plan ? 1 : 0) + (step.plan?.derive ? 1 : 0)
}

function MiniStat({ icon: Icon, color, label, value }) {
  return (
    <div className="rounded-2xl bg-ink-800 p-2.5">
      <div className={`flex items-center justify-center gap-1 text-[11px] font-medium ${color}`}>
        <Icon size={12} /> {label}
      </div>
      <div className="mt-0.5 text-lg font-bold tabular-nums text-white">{value}</div>
    </div>
  )
}

const correctAnswerText = (step) => questionType(step)?.answerText(step) ?? ''

const yourAnswerText = (step, response) => (response ? questionType(step)?.responseText(step, response) ?? 'No answer' : 'No answer')

function PartLine({ ok, label, children }) {
  return (
    <div className="mt-2">
      <div className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${ok ? 'text-emerald-300' : 'text-amber-300'}`}>
        {ok ? <CircleCheck size={14} /> : <CircleX size={14} />} {label}
      </div>
      <div className="mt-1 text-sm leading-relaxed text-slate-300">{children}</div>
    </div>
  )
}

/** One question in the results review: each graded part, what you gave, what was right, and why. */
function ReviewItem({ n, step, answer }) {
  const allRight = answer && answer.points === answer.maxPoints
  const [open, setOpen] = useState(!allRight)
  if (!step) return null
  const picked = new Set(answer?.response?.picked ?? [])
  const d = step.plan?.derive
  return (
    <li className="rounded-2xl border border-white/10 bg-ink-800">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-start gap-3 p-3 text-left">
        <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${allRight ? 'bg-emerald-400/20 text-emerald-300' : 'bg-amber-400/20 text-amber-300'}`}>{n}</span>
        <span className="min-w-0 flex-1 text-sm leading-relaxed text-slate-100">
          <RichText text={step.prompt} />
          <span className="mt-0.5 block text-xs text-slate-400">
            {answer ? `${answer.points} of ${answer.maxPoints} parts right` : 'Not answered'}
          </span>
        </span>
        <ChevronDown size={16} className={`mt-1 shrink-0 text-slate-500 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-white/5 px-3 pb-3">
          {step.plan && (
            <PartLine ok={answer?.parts?.pick} label={`${cap(labels.reference.item)} picks`}>
              <ul className="space-y-1.5">
                {step.plan.pick.map((o) => {
                  const right = pickVerdict(o, picked)
                  return (
                    <li key={o.eq}>
                      <span className={right ? 'text-emerald-200' : 'text-amber-200'}>
                        {right ? '✓' : '✗'} {equationIndex[o.eq]?.name}
                      </span>
                      <span className="text-slate-500"> · {o.use === true ? 'needed' : o.use === 'alt' ? 'optional route' : 'not needed'}{picked.has(o.eq) ? ', you picked it' : ''}</span>
                      <span className="block text-slate-400">
                        <RichText text={o.why} />
                      </span>
                    </li>
                  )
                })}
              </ul>
            </PartLine>
          )}
          {d && (
            <PartLine ok={answer?.parts?.derive} label="Derivation">
              <div>
                You chose: <RichText text={d.choices[answer?.response?.deriveChoice] ?? 'nothing'} />
              </div>
              <div className="mt-1 text-white">
                {d.steps.map((line, i) => (
                  <TeX key={i} tex={line} display className="[&_.katex-display]:my-1" />
                ))}
              </div>
              <RichText text={d.explanation} />
            </PartLine>
          )}
          <PartLine ok={answer?.parts?.answer} label="Answer">
            <div>
              You gave: <RichText text={yourAnswerText(step, answer?.response)} />
              {!answer?.parts?.answer && (
                <>
                  {' '}
                  · Answer: <RichText text={correctAnswerText(step)} className="font-semibold text-white" />
                </>
              )}
            </div>
            <div className="mt-1">
              <RichText text={questionType(step)?.explanation(step) ?? ''} />
            </div>
          </PartLine>
        </div>
      )}
    </li>
  )
}
