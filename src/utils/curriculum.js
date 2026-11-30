/**
 * curriculum.js: merges the 18-module roadmap with whatever module JSON files exist.
 *
 * Drop a file into src/data/modules/ whose "id" matches a roadmap slot (for example "module02")
 * and it lights up in the skill tree on the next build. No code changes needed.
 * Vite bundles the JSON into the app, so it is precached and works offline.
 */
import roadmap from '../data/curriculum.json'
import { getLessonRecord, lessonKey } from './storage.js'

/** Id of the opening screen the engine builds from a lesson's "hook". */
export const hookId = (lessonId) => `${lessonId}-hook`

/** Id of the math card the engine builds from a refresher step. */
export const mathId = (stepId) => `${stepId}-math`

/**
 * Turns one lesson from its JSON into the cards the learner plays:
 *
 *   1. The Big Picture   built from lesson.hook (Rovelli): image, what is strange, relative to what
 *   2. Geometric Truth   built from an "intuition" step (Newton): simulation first, then what the
 *                        picture shows; no symbols on this card
 *   3. What, How & Why   built from the same step (Feynman): toy model, the operation, what we are
 *                        measuring, why we care, then the equation, names and sanity checks
 *   4. Drills and puzzles, including Feynman Sanity Check puzzles
 *
 * The Geometric Truth card keeps the step's own id and the math card gets "<id>-math", so ids
 * saved in older progress still resolve. None of these cards is graded or enters spaced review.
 */
function buildLesson(lesson) {
  const steps = (lesson.steps ?? []).flatMap(expandStep)
  if (lesson.hook) steps.unshift({ id: hookId(lesson.id), type: 'hook', title: lesson.title, ...lesson.hook })
  return { ...lesson, steps }
}

function expandStep(step) {
  if (step.type !== 'intuition') return [step]
  if (!(step.sim && step.geometry)) return [{ ...step, type: 'math' }]
  return [
    { ...step, type: 'geometry' },
    { ...step, id: mathId(step.id), type: 'math', geometryId: step.id },
  ]
}

const files = import.meta.glob('../data/modules/*.json', { eager: true, import: 'default' })
const loaded = Object.entries(files).map(([path, mod]) => ({
  ...mod,
  sourceFile: path.split('/').pop(),
  lessons: (mod.lessons ?? []).map(buildLesson),
}))

/** Steps of these types are graded and get an SM-2 card. */
export const GRADED_TYPES = new Set(['drill', 'puzzle'])

const slots = roadmap.modules.map((slot) => {
  const content = loaded.find((m) => m.id === slot.id)
  return content ? { ...slot, ...content, available: true } : { ...slot, available: false, lessons: [] }
})
// Modules with no roadmap slot still appear, placed by their own phase and number.
loaded
  .filter((m) => !roadmap.modules.some((s) => s.id === m.id))
  .forEach((m) => slots.push({ plannedLessons: m.lessons?.length ?? 0, ...m, available: true }))

export const modules = slots
  .map((m) => ({
    ...m,
    prerequisites: m.prerequisites ?? defaultPrereq(m),
    lessonCount: m.available ? m.lessons.length : m.plannedLessons ?? 0,
  }))
  .sort((a, b) => a.number - b.number)

function defaultPrereq(m) {
  const prev = roadmap.modules.find((s) => s.number === m.number - 1)
  return prev ? [prev.id] : []
}

export const modulesById = Object.fromEntries(modules.map((m) => [m.id, m]))

export const phases = roadmap.phases.map((ph) => ({
  ...ph,
  modules: modules.filter((m) => m.phase === ph.id),
}))

export const phasesById = Object.fromEntries(phases.map((p) => [p.id, p]))

/** questionId -> { step, lesson, module } for every step in every loaded module. */
export const stepIndex = {}
for (const m of modules) {
  for (const lesson of m.lessons ?? []) {
    for (const step of lesson.steps ?? []) {
      if (stepIndex[step.id]) console.warn(`[curriculum] duplicate step id "${step.id}" in ${m.sourceFile}`)
      stepIndex[step.id] = { step, lesson, module: m }
    }
  }
}

export const pad2 = (n) => String(n).padStart(2, '0')
export const moduleLabel = (m) => `Module ${pad2(m.number)}`

export function getModule(id) {
  return modulesById[id] ?? null
}

export function getLesson(moduleId, lessonId) {
  return getModule(moduleId)?.lessons?.find((l) => l.id === lessonId) ?? null
}

export function lessonNumber(moduleId, lessonId) {
  const idx = getModule(moduleId)?.lessons?.findIndex((l) => l.id === lessonId) ?? -1
  return idx + 1
}

export const isGraded = (step) => GRADED_TYPES.has(step?.type)

/* ---------------- progress and unlocking ---------------- */

export function isLessonComplete(save, moduleId, lessonId) {
  return !!getLessonRecord(save, moduleId, lessonId)
}

export function isModuleComplete(save, m) {
  return !!m?.available && m.lessons.length > 0 && m.lessons.every((l) => isLessonComplete(save, m.id, l.id))
}

export function isModuleUnlocked(save, m) {
  if (!m?.available) return false
  if (m.preview) return true
  return m.prerequisites.every((id) => isModuleComplete(save, modulesById[id]))
}

/** Lessons open in order inside an unlocked module. */
export function isLessonUnlocked(save, m, index) {
  if (!isModuleUnlocked(save, m)) return false
  if (index === 0) return true
  return isLessonComplete(save, m.id, m.lessons[index - 1].id)
}

/** Mastery 0..1 = mean of best first-try accuracy across lessons (unfinished lessons count 0). */
export function moduleMastery(save, m) {
  if (!m?.available || !m.lessons.length) return 0
  const total = m.lessons.reduce((acc, l) => acc + (getLessonRecord(save, m.id, l.id)?.bestAccuracy ?? 0), 0)
  return total / m.lessons.length
}

export function lessonsDone(save, m) {
  return (m?.lessons ?? []).filter((l) => isLessonComplete(save, m.id, l.id)).length
}

/** Mastery per phase across the lessons that exist today. */
export function phaseMastery(save, phase) {
  const avail = phase.modules.filter((m) => m.available)
  const lessons = avail.flatMap((m) => m.lessons.map((l) => ({ m, l })))
  if (!lessons.length) return { available: false, mastery: 0, done: 0, total: 0 }
  const sum = lessons.reduce((acc, { m, l }) => acc + (getLessonRecord(save, m.id, l.id)?.bestAccuracy ?? 0), 0)
  const done = lessons.filter(({ m, l }) => isLessonComplete(save, m.id, l.id)).length
  return { available: true, mastery: sum / lessons.length, done, total: lessons.length }
}

/** First unlocked, unfinished lesson along the path (non-preview modules first). */
export function nextLesson(save) {
  const ordered = [...modules.filter((m) => !m.preview), ...modules.filter((m) => m.preview)]
  for (const m of ordered) {
    if (!isModuleUnlocked(save, m)) continue
    const idx = m.lessons.findIndex((l, i) => isLessonUnlocked(save, m, i) && !isLessonComplete(save, m.id, l.id))
    if (idx >= 0) return { module: m, lesson: m.lessons[idx], index: idx }
  }
  return null
}

/** The lesson after this one in the same module, if it is unlocked now. */
export function followingLesson(save, moduleId, lessonId) {
  const m = getModule(moduleId)
  if (!m) return null
  const idx = m.lessons.findIndex((l) => l.id === lessonId)
  const next = m.lessons[idx + 1]
  if (next && isLessonUnlocked(save, m, idx + 1)) return { module: m, lesson: next }
  return nextLesson(save)
}

export const totalAvailableLessons = modules.reduce((acc, m) => acc + (m.available ? m.lessons.length : 0), 0)

export { lessonKey }
