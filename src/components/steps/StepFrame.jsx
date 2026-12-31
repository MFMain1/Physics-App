import { CircleCheck, CircleExclamationPoint, Zap } from 'lucide-react'
import { RichText } from '../ui/MathText.jsx'
import SanityCheck from '../ui/SanityCheck.jsx'

/**
 * Layout for one lesson step: scrolling content, plus a footer pinned in the thumb zone.
 * keypad: the footer holds the number pad, so "Your work" takes less height to leave the question in view.
 */
export default function StepFrame({ children, footer, keypad = false }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col" style={keypad ? { '--work-max': '24dvh' } : undefined}>
      <div className="scroll-area min-h-0 flex-1 px-4 pb-6 pt-1">
        <div className="animate-pop-in mx-auto max-w-xl">{children}</div>
      </div>
      <div className="border-t border-white/5 bg-ink-900/95 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur">
        <div className="mx-auto max-w-xl">{footer}</div>
      </div>
    </div>
  )
}

export function PrimaryButton({ children, onClick, disabled, tone = 'primary' }) {
  const tones = {
    primary: 'bg-accent-400 text-ink-950',
    good: 'bg-emerald-400 text-ink-950',
    retry: 'bg-amber-400 text-ink-950',
    quiet: 'bg-ink-700 text-slate-100',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-4 text-base font-semibold transition-transform active:scale-[0.98] disabled:opacity-40 ${tones[tone]}`}
    >
      {children}
    </button>
  )
}

export function StepChip({ icon: Icon, label, color = 'text-accent-300' }) {
  return (
    <div className={`mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-wide ${color}`}>
      {Icon && <Icon size={14} />}
      {label}
    </div>
  )
}

/**
 * Answer feedback: what was right, the physical shortcut that makes it obvious, and (when the
 * step has one) a Feynman sanity check that tests the answer at an extreme or under scaling.
 */
export function Feedback({ correct, answerText, explanation, xp, sanity, note }) {
  return (
    <div
      className={`scroll-area mb-3 max-h-[38dvh] rounded-2xl border p-4 ${
        correct ? 'border-emerald-400/30 bg-emerald-400/10' : 'border-amber-400/30 bg-amber-400/10'
      }`}
      role="status"
    >
      <div className="flex items-center justify-between gap-2">
        <div className={`flex items-center gap-2 font-semibold ${correct ? 'text-emerald-300' : 'text-amber-300'}`}>
          {correct ? <CircleCheck size={20} /> : <CircleExclamationPoint size={20} />}
          {correct ? 'Correct' : 'Not quite'}
        </div>
        {xp > 0 && (
          <div className="flex items-center gap-1 text-sm font-semibold text-amber-200">
            <Zap size={14} /> +{xp} XP
          </div>
        )}
      </div>
      {!correct && answerText && (
        <p className="mt-2 text-sm text-slate-200">
          Answer: <RichText text={answerText} className="font-semibold" />
        </p>
      )}
      {explanation && (
        <p className="mt-2 text-sm leading-relaxed text-slate-200">
          <RichText text={explanation} />
        </p>
      )}
      {sanity && (
        <div className="mt-3">
          <SanityCheck item={sanity} compact />
        </div>
      )}
      {note && <p className="mt-2 text-xs text-amber-200">{note}</p>}
      {!correct && !note && <p className="mt-2 text-xs text-slate-400">This one comes back at the end of the lesson.</p>}
    </div>
  )
}
