import { BookOpenText, Lock, Sparkles } from 'lucide-react'
import EquationCard from '../ui/EquationCard.jsx'
import { equationSheet, moduleLabel, lessonNumber, isLessonUnlocked } from '../../utils/curriculum.js'
import { labels } from '../../utils/subject.js'

const { item, items, buttonSymbol } = labels.reference

/**
 * The reference sheet: every equation met so far, grouped by module and lesson, each with its
 * one-line meaning and diagram. It grows as lessons are completed. When opened from inside a
 * lesson (current), that lesson's equations appear first.
 */
export default function EquationSheet({ save, current = null, onDeepDive }) {
  const groups = equationSheet(save, current)
  const ordered = current ? [...groups.filter((g) => g.current), ...groups.filter((g) => !g.current)] : groups
  const count = groups.reduce((n, g) => n + g.equations.length, 0)

  return (
    <div className="space-y-3">
      {count === 0 && (
        <p className="rounded-2xl bg-ink-800 p-4 text-sm leading-relaxed text-slate-300">
          Finish your first lesson to add its {items} here. Inside any lesson or exam, the {buttonSymbol} button at the top opens this sheet without losing your place.
        </p>
      )}
      {ordered.map((g, i) => {
        const showModule = i === 0 || ordered[i - 1].module.id !== g.module.id
        const lessonIdx = g.module.lessons.findIndex((l) => l.id === g.lesson.id)
        const reachable = isLessonUnlocked(save, g.module, lessonIdx)
        return (
          <section key={`${g.module.id}/${g.lesson.id}`}>
            {showModule && (
              <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {moduleLabel(g.module)} · {g.module.title}
              </div>
            )}
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                  {g.current && <Sparkles size={14} className="shrink-0 text-accent-300" />}
                  <span className="truncate">
                    Lesson {lessonNumber(g.module.id, g.lesson.id)} · {g.lesson.title}
                  </span>
                </div>
                {g.current && <div className="text-xs text-accent-300">This lesson</div>}
              </div>
              {onDeepDive && g.lesson.deepDive && reachable && (
                <button
                  type="button"
                  onClick={() => onDeepDive(g.module, g.lesson)}
                  className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-violet-400/15 px-3 text-xs font-semibold text-violet-200 active:scale-[0.97]"
                >
                  <BookOpenText size={14} /> Deep dive
                </button>
              )}
            </div>
            {g.equations.length > 0 ? (
              <div className="mt-2 space-y-2">
                {g.equations.map((eq) => (
                  <EquationCard key={eq.id} eq={eq} />
                ))}
                {g.current && g.equations.length < g.total && (
                  <p className="text-xs text-slate-500">
                    {g.total - g.equations.length} more {g.total - g.equations.length === 1 ? `${item} joins` : `${items} join`} when you finish this lesson. You derive {g.total - g.equations.length === 1 ? 'it' : 'them'} along the way.
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-2 flex items-center gap-2 rounded-2xl border border-dashed border-white/10 px-3 py-3 text-xs text-slate-500">
                <Lock size={14} /> Finish this lesson to add {g.total} {g.total === 1 ? item : items}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
