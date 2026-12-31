/**
 * Question type "drill": a mental math question answered on the in-app keypad (a number), or a
 * multiple choice ("choices" plus "answer" as an index). With a "plan" it gets the strategy
 * coaching stages first: pick the sheet entries, derive, work the numbers, then the answer.
 *
 * JSON: { id, type: 'drill', prompt, answer, unit?, accept?, tolerance?, answerText?, choices?,
 *         shortcut, sanity?, plan? | equations? }
 */
const str = (v) => typeof v === 'string' && v.trim().length > 0

export default {
  /** Keypad questions (no choices) need strategy coaching when rules.keypadNeedsPlan is on. */
  needsPlan: (s) => !Array.isArray(s.choices),

  /** Answering fast and right on the first try earns the speed bonus. */
  timed: true,

  /** Content rules for one question. err(message) records a problem. */
  check(s, err) {
    if (!str(s.prompt)) err('drill needs "prompt"')
    if (!str(s.shortcut)) err('drill needs "shortcut" (the shortcut shown after answering)')
    if (Array.isArray(s.choices)) {
      if (!Number.isInteger(s.answer) || s.answer < 0 || s.answer >= s.choices.length) err('"answer" must be the index of a choice')
    } else if (typeof s.answer !== 'number') {
      err('drill "answer" must be a number')
    }
  },

  /** The right answer, as text for feedback and the exam review. */
  answerText(s) {
    return s.answerText ?? (Array.isArray(s.choices) ? s.choices[s.answer] : `${s.answer}${s.unit ? ` ${s.unit}` : ''}`)
  },

  /** What the learner gave, as text for the exam review. */
  responseText(s, r) {
    if (r?.choice != null) return s.choices?.[r.choice] ?? ''
    if (r?.text != null) return `${r.text}${s.unit ? ` ${s.unit}` : ''}`
    return 'No answer'
  },

  /** The line shown under the answer in the exam review. */
  explanation: (s) => s.shortcut ?? '',
}
