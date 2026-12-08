import { useEffect, useRef } from 'react'
import { ArrowDown, Goal, CircleCheck } from 'lucide-react'
import { RichText, TeX } from '../ui/MathText.jsx'
import { getMathMove } from '../../utils/mathMoves.js'

/**
 * The chalkboard for a guided derivation or a run of number steps. Every correct move writes the
 * next line under the last one, with the move named on the arrow between them, so the learner
 * watches the starting equation turn into the result. The goal waits at the bottom (dashed) and
 * fills in when the last move lands.
 *
 * lines: [{ tex } | { text }, move?]  tex lines render as display math, text lines as rich text
 * goal: TeX for what is being derived, e.g. "v_{\text{esc}} = \;?"   result: TeX shown when done
 */
export default function Board({ label, icon: Icon, color = 'violet', lines, goal = null, result = null, done = false, header = null }) {
  const endRef = useRef(null)
  const count = lines.length
  useEffect(() => {
    if (count > 1) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [count])

  const tone = color === 'amber' ? { border: 'border-amber-400/30', text: 'text-amber-300', glow: 'bg-amber-400/15' } : { border: 'border-violet-400/30', text: 'text-violet-300', glow: 'bg-violet-400/15' }

  return (
    <div className={`mt-3 rounded-2xl border ${tone.border} bg-[#0d1426] p-3 shadow-inner`}>
      <div className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${tone.text}`}>
        {Icon && <Icon size={13} />} {label}
      </div>
      {header && <div className="mt-1 text-sm text-slate-300">{header}</div>}
      <div className="mt-1">
        {lines.map((l, i) => {
          const current = i === count - 1
          const m = getMathMove(l.move)
          return (
            <div key={i}>
              {i > 0 && (
                <div className="flex items-center gap-1.5 py-0.5 pl-2 text-[11px] text-slate-500">
                  <ArrowDown size={12} className={current ? tone.text : ''} />
                  {m && <span className={current ? 'text-slate-300' : ''}>{m.short}</span>}
                </div>
              )}
              <div
                className={`rounded-xl px-2 transition-colors duration-500 ${current ? `${tone.glow} animate-pop-in` : ''} ${current ? 'text-white' : 'text-slate-400'}`}
              >
                {l.tex ? (
                  <TeX tex={`\\displaystyle ${l.tex}`} className="block overflow-x-auto py-1 text-[17px]" />
                ) : (
                  <div className="py-1.5 text-[15px]">
                    <RichText text={l.text} />
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {goal && (
        <div
          ref={endRef}
          className={`mt-2 flex items-center gap-2 rounded-xl border px-2 py-1 ${
            done ? 'animate-pop-in border-emerald-400/50 bg-emerald-400/10' : 'border-dashed border-white/15'
          }`}
        >
          {done ? <CircleCheck size={16} className="shrink-0 text-emerald-300" /> : <Goal size={16} className="shrink-0 text-slate-500" />}
          <span className={`text-[11px] font-semibold uppercase tracking-wide ${done ? 'text-emerald-300' : 'text-slate-500'}`}>{done ? 'Derived' : 'Goal'}</span>
          <TeX tex={`\\displaystyle ${done && result ? result : goal}`} className={`block min-w-0 flex-1 overflow-x-auto py-0.5 text-[15px] ${done ? 'text-white' : 'text-slate-400'}`} />
        </div>
      )}
      {!goal && <div ref={endRef} />}
    </div>
  )
}
