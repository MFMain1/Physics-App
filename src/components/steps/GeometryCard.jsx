import { useEffect, useRef, useState } from 'react'
import { Hand, Shapes } from 'lucide-react'
import SimCanvas from '../SimCanvas.jsx'
import { RichText } from '../ui/MathText.jsx'
import StepFrame, { PrimaryButton, StepChip } from './StepFrame.jsx'
import { teaching } from '../../utils/subject.js'

const T = teaching.picture

/** If the learner never touches the simulation, the reveal button still unlocks after this long. */
const EXPLORE_FALLBACK_MS = 12000

/**
 * The picture card (default name "Geometric Truth", in the spirit of Newton's Principia): the
 * picture comes before any symbol. Names come from teaching.picture in src/subject/config.js.
 * The learner moves the simulation first; only then can they reveal the geometric statement
 * ("what the picture shows"). The math, with its symbols, waits on the next card.
 *
 * step (from an "intuition" step): { title, doing, sim, simCaption, geometry: { see } }
 */
export default function GeometryCard({ step, onContinue }) {
  const [touched, setTouched] = useState(false)
  const [waited, setWaited] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const seeRef = useRef(null)

  useEffect(() => {
    const id = setTimeout(() => setWaited(true), EXPLORE_FALLBACK_MS)
    return () => clearTimeout(id)
  }, [])

  useEffect(() => {
    if (revealed) seeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [revealed])

  let footer
  if (revealed) footer = <PrimaryButton onClick={() => onContinue()}>Continue</PrimaryButton>
  else if (touched || waited)
    footer = (
      <PrimaryButton tone="quiet" onClick={() => setRevealed(true)}>
        <Shapes size={18} /> {T.reveal}
      </PrimaryButton>
    )
  else
    footer = (
      <PrimaryButton tone="quiet" disabled>
        <Hand size={18} /> {T.locked}
      </PrimaryButton>
    )

  return (
    <StepFrame footer={footer}>
      <StepChip icon={Shapes} label={T.label} color="text-accent-300" />
      <h2 className="text-xl font-bold leading-snug text-white">
        <RichText text={step.title} />
      </h2>

      <div className="mt-3 flex gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-amber-300">
          <Hand size={18} />
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-amber-300">{T.tryThis}</div>
          <p className="mt-0.5 text-[15px] leading-relaxed text-slate-200">
            <RichText text={step.doing} />
          </p>
        </div>
      </div>

      <div className="mt-4">
        <SimCanvas sim={step.sim} caption={step.simCaption} onInteract={() => setTouched(true)} />
      </div>

      {revealed && (
        <div ref={seeRef} className="animate-pop-in mt-4 scroll-mb-4 rounded-2xl border border-accent-400/25 bg-accent-400/[0.07] p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-accent-300">
            <Shapes size={14} /> {T.shows}
          </div>
          <p className="mt-1.5 text-[15px] leading-relaxed text-slate-100">
            <RichText text={step.geometry.see} />
          </p>
        </div>
      )}
    </StepFrame>
  )
}
