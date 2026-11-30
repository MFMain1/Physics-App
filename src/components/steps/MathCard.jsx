import { useEffect, useRef, useState } from 'react'
import { Atom, Sigma, Ruler, Eye, ToyBrick, Tag, FlaskConical } from 'lucide-react'
import { RichText, TeX } from '../ui/MathText.jsx'
import SanityCheck from '../ui/SanityCheck.jsx'
import StepFrame, { PrimaryButton, StepChip } from './StepFrame.jsx'

function Block({ icon: Icon, title, text, color }) {
  return (
    <div className="flex gap-3">
      <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 ${color}`}>
        <Icon size={18} />
      </div>
      <div>
        <div className={`text-xs font-semibold uppercase tracking-wide ${color}`}>{title}</div>
        <p className="mt-0.5 text-[15px] leading-relaxed text-slate-200">
          <RichText text={text} />
        </p>
      </div>
    </div>
  )
}

/**
 * What, How & Why card, in Feynman's plain-words style. It follows the Geometric Truth card, so
 * the learner already has the picture. Order: a toy model, what the operation is, what we are
 * measuring, why we care, and an optional bridge to chemical engineering. The equation stays
 * hidden until asked for, followed by the names for the ideas and the Feynman sanity checks.
 *
 * step (from an "intuition" step): { title, toy, what, measures, why, bridge, equation,
 *                                    equationNote, names, sanity }
 */
export default function MathCard({ step, onContinue }) {
  const [revealed, setRevealed] = useState(!step.equation)
  const eqRef = useRef(null)

  useEffect(() => {
    if (revealed && step.equation) eqRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [revealed, step.equation])

  const footer = revealed ? (
    <PrimaryButton onClick={() => onContinue()}>Continue</PrimaryButton>
  ) : (
    <PrimaryButton tone="quiet" onClick={() => setRevealed(true)}>
      <Eye size={18} /> Show the equation
    </PrimaryButton>
  )

  return (
    <StepFrame footer={footer}>
      <StepChip icon={Sigma} label="What, How & Why" color="text-violet-300" />
      <h2 className="text-xl font-bold leading-snug text-white">
        <RichText text={step.title} />
      </h2>

      <div className="mt-4 space-y-3">
        {step.toy && <Block icon={ToyBrick} title="Toy model" text={step.toy} color="text-emerald-300" />}
        <Block icon={Sigma} title="What the operation is" text={step.what} color="text-cyan-300" />
        {step.measures && <Block icon={Ruler} title="What we are measuring" text={step.measures} color="text-amber-300" />}
        <Block icon={Atom} title="Why we care" text={step.why} color="text-pink-300" />
        {step.bridge && <Block icon={FlaskConical} title="ChemE bridge" text={step.bridge} color="text-sky-300" />}
      </div>

      {revealed && step.equation && (
        <div ref={eqRef} className="animate-pop-in mt-5 scroll-mt-2 rounded-2xl border border-violet-400/25 bg-violet-400/10 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-violet-300">The equation</div>
          <TeX tex={step.equation} display className="text-white" />
          {step.equationNote && (
            <p className="text-sm leading-relaxed text-slate-300">
              <RichText text={step.equationNote} />
            </p>
          )}
        </div>
      )}

      {revealed && step.names?.length > 0 && (
        <div className="animate-pop-in mt-4 rounded-2xl border border-white/10 bg-ink-800 p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-300">
            <Tag size={14} /> Now it has a name
          </div>
          <ul className="mt-2 space-y-1.5">
            {step.names.map((n) => (
              <li key={n.term} className="text-sm leading-relaxed text-slate-300">
                <span className="font-semibold text-white">{n.term}</span>: <RichText text={n.plain} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {revealed && step.sanity?.length > 0 && (
        <div className="animate-pop-in mt-4 space-y-3">
          {step.sanity.map((item, i) => (
            <SanityCheck key={i} item={item} />
          ))}
        </div>
      )}
    </StepFrame>
  )
}
