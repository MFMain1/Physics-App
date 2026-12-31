/**
 * curriculum.js: merges the roadmap with whatever module JSON files exist.
 *
 * Drop a file into src/subject/data/modules/ whose "id" matches a roadmap slot (for example "module02")
 * and it lights up in the skill tree on the next build. No code changes needed.
 * Vite bundles the JSON into the app, so it is precached and works offline.
 */
import roadmap from '../subject/data/curriculum.json'
import { QUESTION_RULES } from '../questions/rules.js'
import { getLessonRecord, lessonKey } from './storage.js'

/** Steps of these types are graded and get an SM-2 card (every type in src/questions/rules.js). */
export const GRADED_TYPES = new Set(Object.keys(QUESTION_RULES))

/** Id of the opening screen the engine builds from a lesson's "hook". */
export const hookId = (lessonId) => `${lessonId}-hook`

/** Id of the math card the engine builds from a refresher step. */
export const mathId = (stepId) => `${stepId}-math`

/**
 * Turns one lesson from its JSON into the cards the learner plays:
 *
 *   1. The hook card     built from lesson.hook: image, what is strange, relative to what
 *   2. The picture card  built from an "intuition" step: simulation first, then what the
 *                        picture shows; no symbols on this card
 *   3. The explain card  built from the same step: toy model, the operation, what we are
 *                        measuring, why we care, then the equation, names and sanity checks
 *   4. Graded questions (src/questions/), including sanity check puzzles
 * The card names on screen come from teaching in src/subject/config.js.
 *
 * The picture card keeps the step's own id and the explain card gets "<id>-math", so ids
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

const files = import.meta.glob('../subject/data/modules/*.json', { eager: true, import: 'default' })
const loaded = Object.entries(files).map(([path, mod]) => ({
  ...mod,
  sourceFile: path.split('/').pop(),
  lessons: (mod.lessons ?? []).map(buildLesson),
}))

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

/** The module just before this one on the path (lettered modules such as 08B sit between whole numbers). */
function defaultPrereq(m) {
  const prev = roadmap.modules.filter((s) => s.number < m.number).sort((a, b) => b.number - a.number)[0]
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

/** True for a question that is in the app today (saved cards can outlive theirs). */
export const isKnownQuestion = (id) => !!stepIndex[id]

export const pad2 = (n) => String(n).padStart(2, '0')
/** "01", "13", or a lettered label such as "08B". */
export const moduleTag = (m) => m?.label ?? pad2(m?.number ?? 0)
export const moduleLabel = (m) => `Module ${moduleTag(m)}`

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

/* ---------------- equation sheet ---------------- */

/**
 * Every module lists its equations once, in "equations": { id, lesson, name, tex, meaning, diagram }.
 * An equation joins the reference sheet when its lesson is complete. Inside that lesson it shows
 * from the start, unless "derivedIn" names a question that asks you to derive it.
 */
export const equationIndex = {}
for (const m of modules) {
  for (const eq of m.equations ?? []) equationIndex[eq.id] = { ...eq, moduleId: m.id }
}

export const getEquations = (ids = []) => ids.map((id) => equationIndex[id]).filter(Boolean)

/**
 * The sheet as groups of { module, lesson, equations, open }. A lesson's equations are open once
 * the lesson is complete; the lesson being played (current) shows its non-derived ones early.
 */
export function equationSheet(save, current = null) {
  const groups = []
  for (const m of modules) {
    if (!m.available || !m.equations?.length) continue
    for (const lesson of m.lessons) {
      const all = m.equations.filter((e) => e.lesson === lesson.id).map((e) => equationIndex[e.id])
      if (!all.length) continue
      const done = isLessonComplete(save, m.id, lesson.id)
      const isCurrent = current && current.moduleId === m.id && current.lessonId === lesson.id
      const equations = done ? all : isCurrent ? all.filter((e) => !e.derivedIn) : []
      groups.push({ module: m, lesson, equations, total: all.length, open: done, current: !!isCurrent && !done })
    }
  }
  return groups
}

export const unlockedEquationCount = (save) => equationSheet(save).reduce((n, g) => n + g.equations.length, 0)
export const totalEquationCount = Object.keys(equationIndex).length

/* ---------------- exams ---------------- */

/**
 * Module exams live inside the module file ("exam"); phase exams live in src/subject/data/exams/.
 * Exam questions use the drill and puzzle schema, are never re-queued, and give no feedback
 * until the results screen. They do not enter spaced review.
 */
const phaseExamFiles = import.meta.glob('../subject/data/exams/*.json', { eager: true, import: 'default' })

export const exams = []
for (const m of modules) {
  if (!m.available || !m.exam) continue
  exams.push({
    ...m.exam,
    id: `${m.id}-exam`,
    kind: 'module',
    moduleId: m.id,
    phase: m.phase,
    title: `${moduleLabel(m)} exam`,
    subtitle: m.title,
  })
}
for (const ex of Object.values(phaseExamFiles)) {
  const ph = roadmap.phases.find((p) => p.id === ex.phase)
  exams.push({ ...ex, kind: 'phase', title: `Phase ${ph?.number ?? '?'} exam`, subtitle: ph?.title ?? '' })
}

export const examsById = Object.fromEntries(exams.map((e) => [e.id, e]))
export const moduleExam = (moduleId) => examsById[`${moduleId}-exam`] ?? null
export const phaseExam = (phaseId) => exams.find((e) => e.kind === 'phase' && e.phase === phaseId) ?? null

/** questionId -> { step, exam } for every exam question. */
export const examStepIndex = {}
for (const ex of exams) {
  for (const step of ex.questions ?? []) examStepIndex[step.id] = { step, exam: ex }
}

export const examRecord = (save, examId) => save?.exams?.[examId] ?? null
export const isExamPassed = (save, examId) => !!examRecord(save, examId)?.passedAt

/** What still stands between the learner and this exam, or null when it is open. */
export function examLock(save, exam) {
  if (!exam) return 'Not written yet'
  if (exam.kind === 'module') {
    const m = getModule(exam.moduleId)
    const left = m.lessons.length - lessonsDone(save, m)
    return left > 0 ? `Finish ${left} more ${left === 1 ? 'lesson' : 'lessons'} to open this exam` : null
  }
  const ph = phasesById[exam.phase]
  const range = `Modules ${moduleTag(ph.modules[0])} to ${moduleTag(ph.modules.at(-1))}`
  const ready = ph.modules.every((m) => isModuleComplete(save, m) && (!moduleExam(m.id) || isExamPassed(save, `${m.id}-exam`)))
  return ready ? null : `Opens when ${range} are complete and their exams are passed`
}

export const isExamUnlocked = (save, exam) => !examLock(save, exam)

/** First open exam not yet passed, module exams first. */
export function nextExam(save) {
  return exams.find((e) => isExamUnlocked(save, e) && !isExamPassed(save, e.id)) ?? null
}

export { lessonKey }
