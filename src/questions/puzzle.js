/**
 * Question type "puzzle": interactive questions. A simulation goal ("sim" plus "goal"), a graph
 * match ("given", "options", "answer"), or a multiple choice ("choices", "answer") of one of the
 * kinds below. The kinds "limiting-case" and "scaling" are the sanity check puzzles.
 *
 * JSON: { id, type: 'puzzle', kind, prompt, hint?, limit?, explanation, sanity?, equations? | plan?,
 *         sim + goal | given + options + answer | choices + answer }
 */
import { fmt } from '../utils/goals.js'

const str = (v) => typeof v === 'string' && v.trim().length > 0

export const PUZZLE_KINDS = ['vector-builder', 'wave-slider', 'state-builder', 'target', 'graph-match', 'limiting-case', 'scaling', 'concept']

const letter = (i) => String.fromCharCode(65 + i)

export default {
  needsPlan: () => false,
  timed: false,

  check(s, err, { simTypes }) {
    if (!PUZZLE_KINDS.includes(s.kind)) err(`unknown puzzle kind "${s.kind}" (use one of: ${PUZZLE_KINDS.join(', ')})`)
    if (!str(s.prompt)) err('puzzle needs "prompt"')
    if (!str(s.explanation)) err('puzzle needs "explanation"')
    if (s.sim) {
      if (!str(s.sim.type)) err('"sim" needs a "type"')
      else if (!simTypes.has(s.sim.type)) err(`simulation "${s.sim.type}" is not registered in src/subject/sims/index.js`)
      if (!str(s.goal?.key)) err('a simulation puzzle needs "goal": { key, target }')
    } else if (s.kind === 'graph-match') {
      if (!s.given || !Array.isArray(s.options) || !Number.isInteger(s.answer) || !s.options[s.answer]) err('graph-match needs "given", "options" and an "answer" index')
    } else if (!Array.isArray(s.choices) || !Number.isInteger(s.answer) || s.answer < 0 || s.answer >= s.choices.length) {
      err('a choice puzzle needs "choices" and an "answer" index')
    }
  },

  /** Sanity check kinds this question provides on its own (beyond a "sanity" field). */
  sanityKinds(s) {
    if (s.kind === 'limiting-case') return ['limit']
    if (s.kind === 'scaling') return ['scaling']
    return []
  },

  answerText(s) {
    if (s.sim && s.goal) return s.goal.answerText ?? fmt(s.goal.target)
    if (s.kind === 'graph-match') return `Graph ${letter(s.answer)}`
    return s.choices?.[s.answer] ?? ''
  },

  responseText(s, r) {
    if (r?.choice != null) return s.kind === 'graph-match' ? `Graph ${letter(r.choice)}` : s.choices?.[r.choice] ?? ''
    if (r?.value != null) return fmt(r.value)
    return 'No answer'
  },

  explanation: (s) => s.explanation ?? '',
}
