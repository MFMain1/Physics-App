/**
 * App.jsx: the app shell.
 * Four tabs (Home, Path, Equations, Progress) with a bottom tab bar in the thumb zone, plus a
 * full-screen lesson player and exam player. All progress comes from the IndexedDB-backed store
 * in utils/storage.js.
 */
import { useCallback, useState, useSyncExternalStore } from 'react'
import { House, Route, ChartColumn, Atom, Sigma } from 'lucide-react'
import Dashboard from './components/Dashboard.jsx'
import SkillTree from './components/SkillTree.jsx'
import ProgressView from './components/ProgressView.jsx'
import ReferenceView from './components/ReferenceView.jsx'
import LessonPlayer from './components/LessonPlayer.jsx'
import ExamPlayer from './components/ExamPlayer.jsx'
import { subscribe, getSnapshot, saveSessionPointer, getDueQuestionIds, dayKey } from './utils/storage.js'
import { getModule, getLesson, stepIndex, examStepIndex, examsById, isExamUnlocked, moduleLabel, lessonNumber, mathId } from './utils/curriculum.js'

const TABS = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'path', label: 'Path', icon: Route },
  { id: 'reference', label: 'Equations', icon: Sigma },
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
 * adds the What, How & Why card after its Geometric Truth card when the pointer was saved before
 * refresher steps were split into two cards. The pointer keeps pointing at the same card.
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

function Splash() {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-ink-900 text-slate-400">
      <Atom size={40} className="animate-spin text-cyan-300" style={{ animationDuration: '3s' }} />
      <span className="text-sm">Loading your progress</span>
    </div>
  )
}

export default function App() {
  const { save, status } = useSyncExternalStore(subscribe, getSnapshot)
  const [tab, setTab] = useState('home')
  const [active, setActive] = useState(null) // the session being played
  const [toast, setToast] = useState(null)

  const notify = useCallback((text, tone = 'good') => {
    setToast({ text, tone, id: Date.now() })
    setTimeout(() => setToast((t) => (t && Date.now() - t.id >= 2900 ? null : t)), 3000)
  }, [])

  const play = (session) => {
    saveSessionPointer(session)
    setActive({ ...session, key: `${session.moduleId}/${session.lessonId}/${session.startedAt}` })
  }

  const startLesson = (moduleId, lessonId) => {
    const m = getModule(moduleId)
    const l = getLesson(moduleId, lessonId)
    if (!m || !l) return
    const existing = sanitize(save.session)
    if (existing && existing.mode === 'lesson' && existing.moduleId === moduleId && existing.lessonId === lessonId) {
      play(existing)
    } else {
      play(newLessonSession(m, l))
    }
  }

  const startReview = () => {
    const existing = sanitize(save.session)
    if (existing?.mode === 'review' && existing.lessonId === dayKey()) return play(existing)
    const ids = getDueQuestionIds(save).filter((id) => stepIndex[id])
    if (!ids.length) return notify('Nothing is due for review today', 'warn')
    play(newReviewSession(ids))
  }

  const startExam = (examId) => {
    const exam = examsById[examId]
    if (!exam || !isExamUnlocked(save, exam)) return
    const existing = sanitize(save.session)
    if (existing?.mode === 'exam' && existing.examId === examId) return play(existing)
    play(newExamSession(exam))
  }

  const resume = () => {
    const s = sanitize(save.session)
    if (s) play(s)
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
          <Dashboard save={save} onResume={resume} onStartLesson={startLesson} onStartReview={startReview} onStartExam={startExam} onOpenMap={() => setTab('path')} />
        )}
        {tab === 'path' && <SkillTree save={save} onStartLesson={startLesson} onStartExam={startExam} />}
        {tab === 'reference' && <ReferenceView save={save} />}
        {tab === 'progress' && <ProgressView save={save} storageStatus={status} notify={notify} />}
      </main>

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
              className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${tab === id ? 'text-cyan-300' : 'text-slate-500'}`}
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
