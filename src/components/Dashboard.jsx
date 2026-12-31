import { useState } from 'react'
import { Flame, Zap, Brain, Play, ChevronRight, Wifi, WifiOff, LoaderCircle, CircleCheck, BookOpen, Map, GraduationCap } from 'lucide-react'
import { usePWAStatus, offlineSummary } from '../utils/pwa.js'
import { countDue, currentStreak, nextDueDay, practicedToday } from '../utils/storage.js'
import { getModule, getLesson, lessonNumber, moduleLabel, nextLesson, nextExam, examsById, isKnownQuestion, totalAvailableLessons } from '../utils/curriculum.js'
import { formatDayKey } from '../utils/format.js'
import { subject } from '../utils/subject.js'

function OfflineBadge() {
  const pwa = usePWAStatus()
  const s = offlineSummary(pwa)
  const [open, setOpen] = useState(false)
  const tone = {
    good: 'bg-emerald-400/15 text-emerald-300',
    busy: 'bg-accent-400/15 text-accent-300',
    warn: 'bg-amber-400/15 text-amber-300',
    muted: 'bg-white/5 text-slate-400',
  }[s.tone]
  const Icon = s.tone === 'busy' ? LoaderCircle : pwa.online ? (s.tone === 'good' ? CircleCheck : Wifi) : WifiOff
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${tone}`}
        aria-expanded={open}
        aria-label={`Offline status: ${s.label}`}
      >
        <Icon size={14} className={s.tone === 'busy' ? 'animate-spin' : ''} />
        {s.label}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-20 w-64 rounded-2xl border border-white/10 bg-ink-800 p-3 text-xs leading-relaxed text-slate-300 shadow-xl">
          <p>{s.detail}</p>
          <ul className="mt-2 space-y-1 text-slate-400">
            <li>Network: {pwa.online ? 'online' : 'offline'}</li>
            <li>Service worker: {pwa.dev ? 'off in dev mode' : pwa.swReady ? 'active' : pwa.swSupported ? 'starting' : 'not supported'}</li>
          </ul>
        </div>
      )}
    </div>
  )
}

function StatTile({ icon: Icon, color, label, value, sub }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-ink-800 p-3">
      <div className={`flex items-center gap-1.5 text-xs font-medium ${color}`}>
        <Icon size={15} /> {label}
      </div>
      <div className="mt-1 text-2xl font-bold tabular-nums text-white">{value}</div>
      {sub && <div className="text-[11px] text-slate-500">{sub}</div>}
    </div>
  )
}

/**
 * today: the current day key, so everything here follows the calendar when the app stays open overnight.
 * session: the unfinished lesson, review or exam that can be resumed, or null.
 */
export default function Dashboard({ save, today, session, onResume, onStartLesson, onStartReview, onStartExam, onOpenMap }) {
  const streak = currentStreak(save, today)
  const due = countDue(save, isKnownQuestion, today)
  const nextDue = nextDueDay(save, isKnownQuestion, today)
  const next = nextLesson(save)
  const exam = nextExam(save)
  const completed = Object.keys(save.lessons).length

  let resume = null
  if (session) {
    const total = session.queue.length
    const q = Math.min(session.questionIndex + 1, total)
    if (session.mode === 'review') {
      resume = { line1: 'Daily spaced-repetition review', line2: `${total} concepts`, q, total }
    } else if (session.mode === 'exam') {
      const ex = examsById[session.examId]
      if (ex) resume = { line1: ex.subtitle, line2: ex.title, q, total, exam: true }
    } else {
      const m = getModule(session.moduleId)
      const l = getLesson(session.moduleId, session.lessonId)
      if (m && l) {
        resume = {
          line1: `${moduleLabel(m)} · ${m.title}`,
          line2: `Lesson ${lessonNumber(m.id, l.id)} of ${m.lessons.length} · ${l.title}`,
          q,
          total,
        }
      }
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-6">
      <div className="flex items-center justify-between pt-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">{subject.name}</h1>
          <p className="text-xs text-slate-400">{formatDayKey(today)}</p>
        </div>
        <OfflineBadge />
      </div>

      {/* Resume or start */}
      {resume ? (
        <section className="mt-4 rounded-3xl border border-accent-400/25 bg-gradient-to-br from-accent-400/15 via-ink-800 to-ink-800 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-accent-300">{resume.exam ? 'Resume your exam' : 'Resume recent lesson'}</div>
          <div className="mt-2 text-sm text-slate-300">{resume.line1}</div>
          <div className="mt-0.5 text-lg font-semibold leading-snug text-white">{resume.line2}</div>
          <div className="mt-3 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-600">
              <div className="h-full rounded-full bg-accent-400" style={{ width: `${((resume.q - 1) / resume.total) * 100}%` }} />
            </div>
            <span className="text-xs tabular-nums text-slate-300">
              {resume.exam ? 'Question' : 'Step'} {resume.q} of {resume.total}
            </span>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent-400 text-base font-semibold text-ink-950 active:scale-[0.98]"
          >
            <Play size={18} fill="currentColor" /> {resume.exam ? 'Resume exam' : 'Resume lesson'}
          </button>
        </section>
      ) : next ? (
        <section className="mt-4 rounded-3xl border border-white/10 bg-ink-800 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-accent-300">Up next</div>
          <div className="mt-2 text-sm text-slate-300">
            {moduleLabel(next.module)} · {next.module.title}
          </div>
          <div className="mt-0.5 text-lg font-semibold leading-snug text-white">
            Lesson {next.index + 1} of {next.module.lessons.length} · {next.lesson.title}
          </div>
          <div className="mt-1 text-xs text-slate-400">About {next.lesson.minutes ?? 5} minutes</div>
          <button
            type="button"
            onClick={() => onStartLesson(next.module.id, next.lesson.id)}
            className="mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent-400 text-base font-semibold text-ink-950 active:scale-[0.98]"
          >
            <Play size={18} fill="currentColor" /> Start lesson
          </button>
        </section>
      ) : (
        <section className="mt-4 rounded-3xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-100">
          Every available lesson is complete. New modules appear on the path as they are added.
        </section>
      )}

      {exam && !resume?.exam && (
        <button
          type="button"
          onClick={() => onStartExam(exam.id)}
          className="mt-3 flex min-h-16 w-full items-center gap-3 rounded-3xl border border-amber-400/25 bg-amber-400/10 p-4 text-left active:scale-[0.99]"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-200">
            <GraduationCap size={22} />
          </div>
          <div className="flex-1">
            <div className="font-semibold text-white">{exam.title} is ready</div>
            <div className="text-xs text-slate-400">
              {exam.questions.length} questions on {exam.subtitle}
            </div>
          </div>
          <ChevronRight size={18} className="text-slate-500" />
        </button>
      )}

      {/* Stats */}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <StatTile icon={Flame} color="text-orange-300" label="Streak" value={streak} sub={practicedToday(save, today) ? 'done today' : streak ? 'practice today' : `best ${save.profile.streak.best}`} />
        <StatTile icon={Zap} color="text-amber-300" label="Total XP" value={save.profile.xp} />
        <StatTile icon={BookOpen} color="text-emerald-300" label="Lessons" value={`${completed}`} sub={`of ${totalAvailableLessons} available`} />
      </div>

      {/* Spaced repetition */}
      <button
        type="button"
        onClick={onStartReview}
        disabled={due === 0}
        className="mt-3 flex min-h-16 w-full items-center gap-3 rounded-3xl border border-violet-400/25 bg-violet-400/10 p-4 text-left active:scale-[0.99] disabled:border-white/5 disabled:bg-ink-800"
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-400/20 text-violet-200">
          <Brain size={22} />
        </div>
        <div className="flex-1">
          <div className="font-semibold text-white">Daily Spaced-Repetition Review</div>
          <div className="text-xs text-slate-400">
            {due > 0
              ? `${due} past ${due === 1 ? 'concept is' : 'concepts are'} due for reinforcement`
              : nextDue
                ? `All caught up. Next review ${formatDayKey(nextDue)}`
                : 'Finish a lesson to start your review queue'}
          </div>
        </div>
        {due > 0 && <span className="rounded-full bg-violet-400 px-2.5 py-1 text-sm font-bold text-ink-950">{due}</span>}
      </button>

      <button
        type="button"
        onClick={onOpenMap}
        className="mt-3 flex min-h-14 w-full items-center gap-3 rounded-2xl bg-ink-800 px-4 text-left text-sm text-slate-200 active:bg-ink-700"
      >
        <Map size={18} className="text-accent-300" />
        <span className="flex-1">Open the curriculum path</span>
        <ChevronRight size={18} className="text-slate-500" />
      </button>
    </div>
  )
}
