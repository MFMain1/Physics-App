/**
 * The question types this app knows, without their screens: content rules, answer text and
 * flags. Plain JavaScript, so the content check (scripts/check-content.mjs) can load it in Node.
 * The screens are added in ./index.js. To add a type, see "Adding a question type" in README.md.
 */
import drill from './drill.js'
import puzzle from './puzzle.js'

export const QUESTION_RULES = {
  drill,
  puzzle,
}
