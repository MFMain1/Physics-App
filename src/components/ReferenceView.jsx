import { useState } from 'react'
import { BookOpenText } from 'lucide-react'
import EquationSheet from './sheets/EquationSheet.jsx'
import Sheet from './sheets/Sheet.jsx'
import DeepDive from './sheets/DeepDive.jsx'
import ReferenceTabs from './sheets/ReferenceTabs.jsx'
import { MathMovesList } from './ui/MathMoveCard.jsx'
import { unlockedEquationCount, totalEquationCount } from '../utils/curriculum.js'
import { labels } from '../utils/subject.js'

/**
 * Reference tab: the cumulative sheet (entry, one-line meaning, diagram) that grows with every
 * finished lesson, plus each lesson's deep dive. A second tab lists the skills refreshers (Math
 * moves). The same sheet opens from the header button inside any lesson or exam.
 */
export default function ReferenceView({ save }) {
  const [deepDive, setDeepDive] = useState(null) // { module, lesson }
  const [tab, setTab] = useState('equations')
  const unlocked = unlockedEquationCount(save)
  return (
    <div className="mx-auto max-w-xl px-4 pb-8">
      <div className="pt-3">
        <h1 className="text-2xl font-bold tracking-tight text-white">{tab === 'moves' ? labels.skills.title : labels.reference.title}</h1>
        <p className="text-xs text-slate-400">
          {tab === 'moves' ? labels.skills.subtitle : `${unlocked} of ${totalEquationCount} ${labels.reference.items} so far · it grows with every lesson you finish`}
        </p>
      </div>
      <div className="mt-3">
        <ReferenceTabs tab={tab} onChange={setTab} />
      </div>
      <div className="mt-3">
        {tab === 'moves' ? <MathMovesList /> : <EquationSheet save={save} onDeepDive={(module, lesson) => setDeepDive({ module, lesson })} />}
      </div>
      {deepDive && (
        <Sheet title="Deep dive" subtitle={deepDive.lesson.title} icon={BookOpenText} color="text-violet-300" onClose={() => setDeepDive(null)}>
          <DeepDive deepDive={deepDive.lesson.deepDive} />
        </Sheet>
      )}
    </div>
  )
}
