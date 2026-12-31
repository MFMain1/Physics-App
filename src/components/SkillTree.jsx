import { useState } from 'react'
import { Lock, Check, Play, ChevronDown, Sparkles, Clock, GraduationCap, Award } from 'lucide-react'
import ProgressRing from './ui/ProgressRing.jsx'
import {
  phases,
  phaseMastery,
  isModuleUnlocked,
  isModuleComplete,
  isLessonUnlocked,
  isLessonComplete,
  moduleMastery,
  lessonsDone,
  nextLesson,
  moduleTag,
  getModule,
  moduleExam,
  phaseExam,
  examLock,
  examRecord,
} from '../utils/curriculum.js'
import { getLessonRecord } from '../utils/storage.js'
import { pct } from '../utils/format.js'
import { subject, labels, theme } from '../utils/subject.js'

const PHASE_COLORS = theme.phaseColors

/** Exam row: locked with the reason, open, or passed with the best score. */
function ExamRow({ exam, save, onStartExam, big = false }) {
  const lock = examLock(save, exam)
  const rec = examRecord(save, exam.id)
  const passed = !!rec?.passedAt
  const derivations = exam.questions.filter((q) => q.plan?.derive).length
  return (
    <button
      type="button"
      disabled={!!lock}
      onClick={() => onStartExam(exam.id)}
      className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left active:scale-[0.99] disabled:opacity-60 ${
        passed ? 'border-emerald-400/25 bg-emerald-400/10' : lock ? 'border-white/5 bg-ink-850' : 'border-amber-400/30 bg-amber-400/10'
      } ${big ? 'py-3' : ''}`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
          passed ? 'bg-emerald-400/20 text-emerald-300' : lock ? 'bg-white/5 text-slate-500' : 'bg-amber-400/20 text-amber-200'
        }`}
      >
        {passed ? <Award size={18} /> : lock ? <Lock size={14} /> : <GraduationCap size={18} />}
      </span>
      <span className="flex-1">
        <span className="block text-sm font-semibold text-white">{exam.title}</span>
        <span className="block text-xs text-slate-400">
          {lock
            ? lock
            : `${exam.questions.length} questions · ${derivations} derivations · pass ${pct(exam.passMark)}${rec ? ` · best ${pct(rec.bestScore)}` : ''}${passed ? ' · passed' : ''}`}
        </span>
      </span>
      {!lock && <Play size={16} className={passed ? 'text-emerald-300' : 'text-amber-200'} fill="currentColor" />}
    </button>
  )
}

function ModuleNode({ m, save, color, expanded, onToggle, onStartLesson, onStartExam, last }) {
  const unlocked = isModuleUnlocked(save, m)
  const complete = isModuleComplete(save, m)
  const mastery = moduleMastery(save, m)
  const done = lessonsDone(save, m)
  const minutes = m.lessonCount * 5

  let status
  if (!m.available) status = { text: 'Coming soon', cls: 'bg-white/5 text-slate-400' }
  else if (complete) status = { text: 'Complete', cls: 'bg-emerald-400/15 text-emerald-300' }
  else if (m.preview) status = { text: 'Preview', cls: 'bg-violet-400/15 text-violet-300' }
  else if (unlocked) status = { text: done ? 'In progress' : 'Open', cls: 'bg-accent-400/15 text-accent-300' }
  else status = { text: 'Locked', cls: 'bg-white/5 text-slate-400' }

  return (
    <li className="relative pl-[4.25rem]">
      {/* path line */}
      {!last && <span className="absolute left-[1.7rem] top-14 bottom-[-0.75rem] w-0.5 rounded bg-white/10" aria-hidden="true" />}
      <div className="absolute left-0 top-1">
        <ProgressRing value={m.available ? mastery : 0} size={56} stroke={5} color={color}>
          {complete ? (
            <Check size={22} className="text-emerald-300" />
          ) : unlocked ? (
            <span className="text-sm font-bold text-white">{moduleTag(m)}</span>
          ) : (
            <Lock size={18} className="text-slate-500" />
          )}
        </ProgressRing>
      </div>

      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={`w-full rounded-2xl border p-3 text-left active:scale-[0.99] ${
          unlocked ? 'border-white/10 bg-ink-800' : 'border-white/5 bg-ink-850 opacity-80'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Module {moduleTag(m)}</div>
            <div className={`text-[15px] font-semibold leading-snug ${unlocked ? 'text-white' : 'text-slate-300'}`}>{m.title}</div>
          </div>
          <ChevronDown size={18} className={`mt-1 shrink-0 text-slate-500 transition ${expanded ? 'rotate-180' : ''}`} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full px-2 py-0.5 font-semibold ${status.cls}`}>{status.text}</span>
          <span className="flex items-center gap-1 text-slate-400">
            <Clock size={12} /> {m.lessonCount} × 5-min lessons · ~{minutes} min{m.available ? '' : ' (planned)'}
          </span>
          {m.available && <span className="text-slate-400">· mastery {pct(mastery)}</span>}
        </div>
      </button>

      {expanded && (
        <div className="animate-pop-in mt-2 space-y-2">
          <div className="rounded-2xl bg-ink-850 p-3 text-xs leading-relaxed text-slate-400">
            <p>
              <span className="font-semibold text-slate-300">{labels.module.concepts}: </span>
              {m.concepts}
            </p>
            {m.mathRefresher && (
              <p className="mt-1">
                <span className="font-semibold text-slate-300">{labels.module.refresher}: </span>
                {m.mathRefresher}
              </p>
            )}
            {m.simulation && (
              <p className="mt-1">
                <span className="font-semibold text-slate-300">{labels.module.simulation}: </span>
                {m.simulation}
              </p>
            )}
            {!m.available && <p className="mt-2 text-slate-500">Lessons for this module are not written yet.</p>}
            {m.available && !unlocked && <p className="mt-2 text-slate-500">Complete Module {moduleTag(getModule(m.prerequisites[0]))} to open it.</p>}
            {m.preview && <p className="mt-2 text-violet-300">{labels.previewNote}</p>}
          </div>
          {m.available &&
            m.lessons.map((l, i) => {
              const open = isLessonUnlocked(save, m, i)
              const doneL = isLessonComplete(save, m.id, l.id)
              const rec = getLessonRecord(save, m.id, l.id)
              return (
                <button
                  key={l.id}
                  type="button"
                  disabled={!open}
                  onClick={() => onStartLesson(m.id, l.id)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-ink-800 px-3 py-2 text-left active:bg-ink-700 disabled:opacity-50"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      doneL ? 'bg-emerald-400/20 text-emerald-300' : open ? 'bg-accent-400/20 text-accent-200' : 'bg-white/5 text-slate-500'
                    }`}
                  >
                    {doneL ? <Check size={16} /> : open ? i + 1 : <Lock size={14} />}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-white">{l.title}</span>
                    <span className="block text-xs text-slate-400">
                      {l.minutes ?? 5} min · {l.steps.length} steps
                      {rec ? ` · best ${pct(rec.bestAccuracy)}` : ''}
                    </span>
                  </span>
                  {open && <Play size={16} className="text-accent-300" fill="currentColor" />}
                </button>
              )
            })}
          {(m.plannedTitles?.length ?? 0) > m.lessons.length && (
            <div className="rounded-2xl border border-dashed border-white/10 p-3">
              <div className="text-xs font-semibold text-slate-400">{m.available ? 'Lessons still to come' : 'Planned lessons'}</div>
              <ol className="mt-1 space-y-1 text-sm text-slate-300" start={m.lessons.length + 1}>
                {m.plannedTitles.slice(m.lessons.length).map((t, i) => (
                  <li key={t} className="flex gap-2">
                    <span className="w-5 shrink-0 text-right text-slate-500">{m.lessons.length + i + 1}.</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {m.available && moduleExam(m.id) && <ExamRow exam={moduleExam(m.id)} save={save} onStartExam={onStartExam} />}
        </div>
      )}
    </li>
  )
}

/** Skill-tree curriculum map: one vertical, thumb-friendly path through all five phases. */
export default function SkillTree({ save, onStartLesson, onStartExam }) {
  const nl = nextLesson(save)
  const [expanded, setExpanded] = useState(() => new Set(nl ? [nl.module.id] : []))
  const toggle = (id) =>
    setExpanded((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  return (
    <div className="mx-auto max-w-xl px-4 pb-8">
      <div className="pt-3">
        <h1 className="text-2xl font-bold tracking-tight text-white">Curriculum Path</h1>
        <p className="text-xs text-slate-400">
          {phases.reduce((n, ph) => n + ph.modules.length, 0)} modules in {phases.length} phases, {subject.tagline}
        </p>
      </div>

      {phases.map((ph, pi) => {
        const pm = phaseMastery(save, ph)
        const color = PHASE_COLORS[pi % PHASE_COLORS.length]
        return (
          <section key={ph.id} className="mt-6">
            <div className="mb-3 rounded-2xl border border-white/5 p-3" style={{ background: `linear-gradient(135deg, ${color}22, transparent 70%)` }}>
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold uppercase tracking-wider" style={{ color }}>
                  Phase {ph.number}
                </div>
                {pm.available ? (
                  <div className="text-xs text-slate-400">
                    {pm.done} of {pm.total} lessons · {pct(pm.mastery)}
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-xs text-slate-500">
                    <Sparkles size={12} /> coming soon
                  </div>
                )}
              </div>
              <h2 className="mt-0.5 text-lg font-semibold leading-snug text-white">{ph.title}</h2>
              <p className="mt-0.5 text-xs text-slate-400">{ph.focus}</p>
            </div>
            <ol className="space-y-3">
              {ph.modules.map((m, mi) => (
                <ModuleNode
                  key={m.id}
                  m={m}
                  save={save}
                  color={color}
                  expanded={expanded.has(m.id)}
                  onToggle={() => toggle(m.id)}
                  onStartLesson={onStartLesson}
                  onStartExam={onStartExam}
                  last={mi === ph.modules.length - 1}
                />
              ))}
            </ol>
            {phaseExam(ph.id) && (
              <div className="mt-3">
                <ExamRow exam={phaseExam(ph.id)} save={save} onStartExam={onStartExam} big />
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
