/**
 * App.jsx: the app shell.
 * Four tabs (Home, Path, the reference sheet, Progress) with a bottom tab bar in the thumb zone, plus a
 * full-screen lesson player and exam player. All progress comes from the IndexedDB-backed store
 * in utils/storage.js.
 */
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { House, Route, ChartColumn } from 'lucide-react'
import Dashboard from './components/Dashboard.jsx'
import SkillTree from './components/SkillTree.jsx'
import ProgressView from './components/ProgressView.jsx'
import ReferenceView from './components/ReferenceView.jsx'
import LessonPlayer from './components/LessonPlayer.jsx'
import ExamPlayer from './components/ExamPlayer.jsx'
import ConfirmSheet from './components/ui/ConfirmSheet.jsx'
import { subscribe, getSnapshot, saveSessionPointer, getDueQuestionIds, dayKey } from './utils/storage.js'
import { getModule, getLesson, stepIndex, isKnownQuestion, examStepIndex, examsById, isExamUnlocked, moduleLabel, lessonNumber, mathId } from './utils/curriculum.js'
import { useToday } from './utils/today.js'
import { usePWAStatus, applyUpdate } from './utils/pwa.js'
import { labels, AppIcon, ReferenceIcon } from './utils/subject.js'

const TABS = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'path', label: 'Path', icon: Route },
  { id: 'reference', label: labels.reference.tab, icon: ReferenceIcon },
  { id: 'progress', label: 'Progress', icon: ChartColumn },
]

function newExamSession(exam) {
  return {
    mode: 'exam',
    examId: exam.id,
    moduleId: exam.moduleId ?? exam.phase,
    lessonId: 'exam',
    title: `${exam.title} · ${exam.subtitle}`,
    queue: exam.questions.map((q) => q.id),
    questionIndex: 0,
    answers: {},
    started: false,
    xp: 0,
    startedAt: Date.now(),
    elapsedMs: 0,
  }
}

function newLessonSession(module, lesson) {
  return {
    mode: 'lesson',
    moduleId: module.id,
    lessonId: lesson.id,
    title: `${moduleLabel(module)} · Lesson ${lessonNumber(module.id, lesson.id)}: ${lesson.title}`,
    queue: lesson.steps.map((s) => s.id),
    questionIndex: 0,
    results: {},
    xp: 0,
    startedAt: Date.now(),
    elapsedMs: 0,
  }
}

function newReviewSession(ids) {
  return {
    mode: 'review',
    moduleId: 'review',
    lessonId: dayKey(),
    title: 'Daily Spaced-Repetition Review',
    queue: ids,
    questionIndex: 0,
    results: {},
    xp: 0,
    startedAt: Date.now(),
    elapsedMs: 0,
  }
}

/**
 * Fits a saved session pointer to the current curriculum: drops steps that no longer exist, and
 * adds the explain card after its picture card when the pointer was saved before refresher steps
 * were split into two cards. The pointer keeps pointing at the same card.
 */
function sanitize(session) {
  if (!session) return null
  if (session.mode === 'exam') {
    if (!examsById[session.examId]) return null
    const queue = session.queue.filter((id) => examStepIndex[id])
    if (queue.length !== session.queue.length) return null // the exam changed: start it fresh
    return { ...session, answers: session.answers ?? {} }
  }
  const queue = []
  let questionIndex = 0
  session.queue.forEach((id, i) => {
    if (i === session.questionIndex) questionIndex = queue.length
    if (!stepIndex[id]) return
    queue.push(id)
    const math = mathId(id)
    if (stepIndex[id].step.type === 'geometry' && stepIndex[math] && !session.queue.includes(math)) queue.push(math)
  })
  if (session.questionIndex >= session.queue.length) questionIndex = queue.length
  if (!queue.length) return null
  return { ...session, queue, questionIndex }
}

/** True once there is something to lose: an answer, a card passed, or a move inside a question. */
const hasProgress = (session) =>
  !!session && (session.questionIndex > 0 || !!session.draft || Object.keys(session.results ?? session.answers ?? {}).length > 0)

/** "Module 01 · Lesson 2: Vectors, step 7 of 19" */
const placeIn = (session) =>
  `${session.title}, ${session.mode === 'exam' ? 'question' : 'step'} ${Math.min(session.questionIndex + 1, session.queue.length)} of ${session.queue.length}`

function Splash() {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-ink-900 text-slate-400">
      <AppIcon size={40} className="animate-spin text-accent-300" style={{ animationDuration: '3s' }} />
      <span className="text-sm">Loading your progress</span>
    </div>
  )
}

export default function App() {
  const { save, status } = useSyncExternalStore(subscribe, getSnapshot)
  const [tab, setTab] = useState('home')
  const [active, setActive] = useState(null) // the session being played
  const [toast, setToast] = useState(null)
  const [replacing, setReplacing] = useState(null) // a new session waiting for the learner's yes
  const { updateReady } = usePWAStatus()
  const today = useToday()

  const notify = useCallback((text, tone = 'good') => {
    setToast({ text, tone, id: Date.now() })
    setTimeout(() => setToast((t) => (t && Date.now() - t.id >= 2900 ? null : t)), 3000)
  }, [])

  // A new version waits for a moment when a reload costs nothing: Home, with nothing open.
  const idle = status.ready && !active && !replacing && tab === 'home'
  useEffect(() => {
    if (updateReady && idle) applyUpdate()
  }, [updateReady, idle])

  const unfinished = sanitize(save?.session)

  const play = (session) => {
    saveSessionPointer(session)
    setActive({ ...session, key: `${session.moduleId}/${session.lessonId}/${session.startedAt}` })
  }

  /** Starts a new session. There is one resume point, so ask before it replaces unfinished work. */
  const playNew = (session) => {
    if (hasProgress(unfinished)) setReplacing(session)
    else play(session)
  }

  const startLesson = (moduleId, lessonId) => {
    const m = getModule(moduleId)
    const l = getLesson(moduleId, lessonId)
    if (!m || !l) return
    if (unfinished?.mode === 'lesson' && unfinished.moduleId === moduleId && unfinished.lessonId === lessonId) play(unfinished)
    else playNew(newLessonSession(m, l))
  }

  const startReview = () => {
    // A review left unfinished on an earlier day carries on: its answers are not on the cards yet.
    if (unfinished?.mode === 'review' && (unfinished.lessonId === dayKey() || hasProgress(unfinished))) return play(unfinished)
    const ids = getDueQuestionIds(save, isKnownQuestion)
    if (!ids.length) return notify('Nothing is due for review today', 'warn')
    playNew(newReviewSession(ids))
  }

  const startExam = (examId) => {
    const exam = examsById[examId]
    if (!exam || !isExamUnlocked(save, exam)) return
    if (unfinished?.mode === 'exam' && unfinished.examId === examId) return play(unfinished)
    playNew(newExamSession(exam))
  }

  const resume = () => {
    if (unfinished) play(unfinished)
  }

  if (!status.ready || !save) return <Splash />

  if (active?.mode === 'exam') {
    return (
      <ExamPlayer
        key={active.key}
        session={active}
        save={save}
        onExit={() => setActive(null)}
        onRetake={() => {
          const id = active.examId
          setActive(null)
          setTimeout(() => play(newExamSession(examsById[id])), 0)
        }}
      />
    )
  }

  if (active) {
    return (
      <LessonPlayer
        key={active.key}
        session={active}
        save={save}
        onExit={() => setActive(null)}
        onStartLesson={(m, l) => {
          setActive(null)
          // Start on the next tick so the finished player unmounts first.
          setTimeout(() => startLesson(m, l), 0)
        }}
      />
    )
  }

  return (
    <div className="flex h-dvh flex-col bg-ink-900">
      <main className="scroll-area min-h-0 flex-1 pt-[env(safe-area-inset-top)]">
        {tab === 'home' && (
          <Dashboard save={save} today={today} session={unfinished} onResume={resume} onStartLesson={startLesson} onStartReview={startReview} onStartExam={startExam} onOpenMap={() => setTab('path')} />
        )}
        {tab === 'path' && <SkillTree save={save} onStartLesson={startLesson} onStartExam={startExam} />}
        {tab === 'reference' && <ReferenceView save={save} />}
        {tab === 'progress' && <ProgressView save={save} storageStatus={status} notify={notify} />}
      </main>

      {replacing && unfinished && (
        <ConfirmSheet
          title={`You have an unfinished ${unfinished.mode}`}
          body={`${placeIn(unfinished)}. Only one can be kept at a time, so starting ${replacing.title} erases this one and its answers so far. Finished lessons, reviews and exams are not affected.`}
          confirmLabel={`Resume the ${unfinished.mode}`}
          onConfirm={() => {
            setReplacing(null)
            resume()
          }}
          altLabel={`Erase it and start the ${replacing.mode}`}
          onAlt={() => {
            setReplacing(null)
            play(replacing)
          }}
          onCancel={() => setReplacing(null)}
        />
      )}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-40 flex justify-center px-4">
          <div className={`animate-pop-in rounded-full px-4 py-2 text-sm font-medium shadow-lg ${toast.tone === 'warn' ? 'bg-amber-400 text-ink-950' : 'bg-emerald-400 text-ink-950'}`}>
            {toast.text}
          </div>
        </div>
      )}

      <nav className="border-t border-white/5 bg-ink-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur" aria-label="Main">
        <div className="mx-auto flex max-w-xl">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${tab === id ? 'text-accent-300' : 'text-slate-500'}`}
            >
              <Icon size={22} strokeWidth={tab === id ? 2.4 : 2} />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
