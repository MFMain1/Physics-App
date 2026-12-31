import { ArrowRight, Sparkles, Telescope, Orbit } from 'lucide-react'
import { RichText } from '../ui/MathText.jsx'
import StepFrame, { PrimaryButton, StepChip } from './StepFrame.jsx'
import { teaching } from '../../utils/subject.js'

const T = teaching.hook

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
 * The hook card (default name "The Big Picture", in the spirit of Carlo Rovelli): a short story
 * that ties the topic to the wider world, then the question that makes it strange, then the
 * relational view. Names come from teaching.hook in src/subject/config.js.
 * No math and no grading: it sets up the wonder that the simulation and equations then answer.
 *
 * step (built from lesson.hook): { title, image, wonder, relational }
 */
export default function HookCard({ step, onContinue }) {
  return (
    <StepFrame
      footer={
        <PrimaryButton onClick={() => onContinue()}>
          {T.begin} <ArrowRight size={18} />
        </PrimaryButton>
      }
    >
      <StepChip icon={Sparkles} label={T.label} color="text-pink-300" />
      <h2 className="text-xl font-bold leading-snug text-white">
        <RichText text={step.title} />
      </h2>

      <p className="mt-4 rounded-2xl border border-pink-400/20 bg-gradient-to-br from-pink-400/10 via-ink-800 to-ink-800 p-4 text-[17px] leading-relaxed text-slate-100">
        <RichText text={step.image} />
      </p>

      <div className="mt-5 space-y-4">
        <Block icon={Telescope} title={T.wonder} text={step.wonder} color="text-amber-300" />
        <Block icon={Orbit} title={T.relational} text={step.relational} color="text-violet-300" />
      </div>
    </StepFrame>
  )
}
