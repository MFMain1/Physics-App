/**
 * Content check: runs before every build (npm run build) and on its own with npm run check.
 *
 * It enforces the lesson design, so a new module cannot ship without it:
 *   1. The Big Picture (Rovelli): every lesson has a hook with a story of at most three sentences,
 *      a wonder and a relational view, all in words with no symbols.
 *   2. Geometric Truth (Newton): every lesson starts on a simulation, and every refresher step has
 *      a simulation plus a geometric statement. The title, instructions and statement on that card
 *      have no symbols; the math waits for the next card.
 *   3. What, How & Why (Feynman): every refresher step says what the operation is, what we are
 *      measuring, why we care and where it shows up in everyday life (no ChemE bridges).
 *      A step with an equation carries at least one sanity check.
 *   4. Feynman Sanity Check: every lesson's practice questions include an extreme-limit check and
 *      a scaling check.
 *   5. Equation sheet: every module lists its equations (name, TeX, one-line meaning, diagram), and
 *      every lesson adds at least one.
 *   6. Equations on screen: every graded question shows equations, either a list or a plan.
 *   7. Strategy coaching: every keypad question has a plan (what you want, what you know, which
 *      equations to pick and why or why not, the strategy), optionally with a derivation first.
 *   8. Difficulty ramps by phase: more derivation-first problems in later phases (RAMP below).
 *   9. Deep dive: every lesson has offline sections and specific textbook chapters to read.
 *  10. Exams: every module has an end-of-module exam, and every phase with written modules has
 *      an end-of-phase exam in src/data/exams/ that covers each of them.
 *  11. Guided steps: derivation moves ("plan.derive.moves") and number steps ("plan.numbers") each
 *      have a first hint and a why, derivation moves name a math move from src/data/mathMoves.json,
 *      and keypad answers fit the keypad. Exams carry no guided steps.
 * It also checks that every bit of TeX renders, ids are unique, simulations and diagrams exist,
 * and the wording rules hold (no em dashes, no banned filler words).
 *
 * Fix every error it prints, then build again. Exit code 1 stops the build.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import katex from 'katex'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const modulesDir = path.join(root, 'src/data/modules')
const examsDir = path.join(root, 'src/data/exams')
const roadmap = JSON.parse(fs.readFileSync(path.join(root, 'src/data/curriculum.json'), 'utf8'))
const registry = fs.readFileSync(path.join(root, 'src/sims/index.js'), 'utf8')
const SIM_TYPES = new Set([...registry.matchAll(/^\s+'?([a-z][a-z0-9-]*)'?\s*[:,]/gm)].map((m) => m[1]))
const diagramSrc = fs.readFileSync(path.join(root, 'src/components/diagrams/index.js'), 'utf8')
const diagramBlock = diagramSrc.slice(diagramSrc.indexOf('export const DIAGRAMS = {'))
const DIAGRAMS = new Set([...diagramBlock.slice(0, diagramBlock.indexOf('}')).matchAll(/^\s+'?([a-z][a-z0-9-]*)'?\s*:/gm)].map((m) => m[1]))

const mathMovesData = JSON.parse(fs.readFileSync(path.join(root, 'src/data/mathMoves.json'), 'utf8'))
const MATH_MOVES = new Set(mathMovesData.moves.map((m) => m.id))
const KEYPAD_MAX = 10 // characters the in-app keypad accepts

const PUZZLE_KINDS = new Set(['vector-builder', 'wave-slider', 'state-builder', 'target', 'graph-match', 'limiting-case', 'scaling', 'concept'])
const SANITY_KINDS = new Set(['limit', 'scaling'])

/**
 * Difficulty ramp: minimum number of derivation-first problems ("plan.derive").
 * lesson: in every lesson; module: across a module's lessons; exam: in each module or phase exam.
 */
const RAMP = {
  phase1: { lesson: 0, module: 1, exam: 2 },
  phase2: { lesson: 1, module: 2, exam: 3 },
  phase3: { lesson: 2, module: 4, exam: 4 },
  phase4: { lesson: 2, module: 4, exam: 4 },
  phase5: { lesson: 2, module: 4, exam: 5 },
}
const MODULE_EXAM_MIN = 6
const PHASE_EXAM_PER_MODULE = 3
const MEANING_MAX = 140

/** Matthew's banned filler words. Titles and book names are exempt. */
const BANNED = /\b(delve|intricate|tapestry|pivotal|underscore[sd]?|landscape|foster|testament|enhance[sd]?|crucial|showcase|vibrant|realm|seamless(ly)?|robust|leverage|elevate|embark|unlock(s|ed)?|harness|meticulous(ly)?|garner|interplay|journey|game-changer)\b/i
const BANNED_EXEMPT_KEYS = new Set(['title', 'source', 'where'])
const TEX_KEYS = new Set(['equation', 'limit', 'tex', 'result', 'steps'])

const errors = []
const warnings = []
const seenIds = new Map()
const stats = { tex: 0, steps: 0, lessons: 0, equations: 0, examQuestions: 0, derivations: 0, guided: 0, moves: 0, numberSteps: 0 }

const str = (v) => typeof v === 'string' && v.trim().length > 0
const strList = (v, min = 1) => Array.isArray(v) && v.length >= min && v.every(str)

function checkTex(tex, where, display = false) {
  stats.tex++
  try {
    katex.renderToString(tex, { throwOnError: true, displayMode: display, strict: 'ignore' })
  } catch (e) {
    errors.push(`${where}: TeX does not render (${e.message.replace(/^KaTeX parse error: /, '')})`)
  }
}

/** Walks every string: TeX must render, no em dashes or double hyphens, no banned words, no ChemE. */
function checkStrings(node, where, key = '') {
  if (typeof node === 'string') {
    if (/—|--/.test(node)) errors.push(`${where}: use a comma, period or parentheses instead of an em dash or "--"`)
    if (/\\'/.test(node)) errors.push(`${where}: stray backslash before an apostrophe in "${node.slice(0, 50)}..."`)
    if (/ChemE/.test(node)) errors.push(`${where}: ChemE bridges were removed (30Nov2026); use an everyday application instead`)
    if (!BANNED_EXEMPT_KEYS.has(key) && BANNED.test(node.replace(/\$[^$]*\$/g, ''))) errors.push(`${where}: banned word "${node.match(BANNED)[0]}" (see the writing rules)`)
    if ((node.match(/\$/g) ?? []).length % 2) errors.push(`${where}: unmatched $ in "${node.slice(0, 50)}..."`)
    for (const m of node.matchAll(/\$([^$]+)\$/g)) checkTex(m[1], where)
  } else if (Array.isArray(node)) {
    node.forEach((x, i) => checkStrings(x, `${where}[${i}]`, key))
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (TEX_KEYS.has(k) && typeof v === 'string') checkTex(v, `${where}.${k}`, true)
      // "steps" is TeX lines in a derivation but lesson step objects in a lesson: check each kind.
      else if (TEX_KEYS.has(k) && Array.isArray(v)) v.forEach((t, i) => (typeof t === 'string' ? checkTex(t, `${where}.${k}[${i}]`, true) : checkStrings(t, `${where}.${k}[${i}]`, k)))
      else if (k !== 'sim' && k !== 'fn') checkStrings(v, `${where}.${k}`, k)
    }
  }
}

function checkSanity(item, where) {
  if (!item || typeof item !== 'object') return errors.push(`${where}: sanity check must be an object { kind, ask, answer }`)
  if (!SANITY_KINDS.has(item.kind)) errors.push(`${where}: sanity kind must be "limit" or "scaling"`)
  if (!str(item.ask)) errors.push(`${where}: sanity check needs "ask"`)
  if (!str(item.answer)) errors.push(`${where}: sanity check needs "answer"`)
}

function checkSim(sim, where) {
  if (!sim || !str(sim.type)) return errors.push(`${where}: "sim" needs a "type"`)
  if (!SIM_TYPES.has(sim.type)) errors.push(`${where}: simulation "${sim.type}" is not registered in src/sims/index.js`)
}

const sentences = (text) => text.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length
const hasSymbols = (text) => typeof text === 'string' && text.includes('$')

function checkIntuition(s, where) {
  for (const k of ['title', 'doing', 'what', 'measures', 'why', 'everyday']) if (!str(s[k])) errors.push(`${where}: refresher step needs "${k}"${k === 'everyday' ? ' (a relatable everyday application)' : ''}`)
  if (s.bridge !== undefined) errors.push(`${where}: "bridge" was removed (30Nov2026); put a relatable everyday application in "everyday"`)
  for (const k of ['title', 'doing']) if (hasSymbols(s[k])) errors.push(`${where}: "${k}" shows on the Geometric Truth card, so no $math$ in it`)
  if (hasSymbols(s.geometry?.see)) errors.push(`${where}: "geometry.see" shows on the Geometric Truth card, so no $math$ in it`)
  if (s.sim) {
    checkSim(s.sim, where)
    if (!str(s.geometry?.see)) errors.push(`${where}: a card with a simulation needs "geometry": { "see": ... } (geometry first)`)
  }
  if (s.equation) {
    if (!s.sim) errors.push(`${where}: a card with an equation needs a simulation first (geometry before equations)`)
    if (!Array.isArray(s.sanity) || s.sanity.length === 0) errors.push(`${where}: a card with an equation needs at least one Feynman sanity check in "sanity"`)
  }
  if (s.sanity !== undefined) {
    if (!Array.isArray(s.sanity)) errors.push(`${where}: on a refresher card "sanity" is a list`)
    else s.sanity.forEach((x, i) => checkSanity(x, `${where}.sanity[${i}]`))
  }
  if (s.names !== undefined) {
    if (!Array.isArray(s.names)) errors.push(`${where}: "names" is a list of { term, plain }`)
    else s.names.forEach((n, i) => (!str(n?.term) || !str(n?.plain)) && errors.push(`${where}.names[${i}]: needs "term" and "plain"`))
  }
}

const isNumericDrill = (s) => s.type === 'drill' && !Array.isArray(s.choices)

function checkDrill(s, where) {
  if (!str(s.prompt)) errors.push(`${where}: drill needs "prompt"`)
  if (!str(s.shortcut)) errors.push(`${where}: drill needs "shortcut" (the physical shortcut shown after answering)`)
  if (Array.isArray(s.choices)) {
    if (!Number.isInteger(s.answer) || s.answer < 0 || s.answer >= s.choices.length) errors.push(`${where}: "answer" must be the index of a choice`)
  } else if (typeof s.answer !== 'number') {
    errors.push(`${where}: drill "answer" must be a number`)
  }
}

function checkPuzzle(s, where) {
  if (!PUZZLE_KINDS.has(s.kind)) errors.push(`${where}: unknown puzzle kind "${s.kind}"`)
  if (!str(s.prompt)) errors.push(`${where}: puzzle needs "prompt"`)
  if (!str(s.explanation)) errors.push(`${where}: puzzle needs "explanation"`)
  if (s.sim) {
    checkSim(s.sim, where)
    if (!str(s.goal?.key)) errors.push(`${where}: a simulation puzzle needs "goal": { key, target }`)
  } else if (s.kind === 'graph-match') {
    if (!s.given || !Array.isArray(s.options) || !Number.isInteger(s.answer) || !s.options[s.answer]) errors.push(`${where}: graph-match needs "given", "options" and an "answer" index`)
  } else if (!Array.isArray(s.choices) || !Number.isInteger(s.answer) || s.answer < 0 || s.answer >= s.choices.length) {
    errors.push(`${where}: a choice puzzle needs "choices" and an "answer" index`)
  }
}

/** Which Feynman sanity checks does a practice question provide? */
function practiceChecks(s) {
  const kinds = new Set()
  if (s.kind === 'limiting-case') kinds.add('limit')
  if (s.kind === 'scaling') kinds.add('scaling')
  if (s.sanity?.kind) kinds.add(s.sanity.kind)
  return kinds
}

/* ---------------- load everything ---------------- */

const modules = []
for (const file of fs.readdirSync(modulesDir).filter((f) => f.endsWith('.json')).sort()) {
  try {
    modules.push({ file, mod: JSON.parse(fs.readFileSync(path.join(modulesDir, file), 'utf8')) })
  } catch (e) {
    errors.push(`${file}: not valid JSON (${e.message})`)
  }
}
const phaseExams = []
if (fs.existsSync(examsDir)) {
  for (const file of fs.readdirSync(examsDir).filter((f) => f.endsWith('.json')).sort()) {
    try {
      phaseExams.push({ file, exam: JSON.parse(fs.readFileSync(path.join(examsDir, file), 'utf8')) })
    } catch (e) {
      errors.push(`exams/${file}: not valid JSON (${e.message})`)
    }
  }
}

const slotOf = (id) => roadmap.modules.find((m) => m.id === id)
const phaseIndex = (phaseId) => roadmap.phases.findIndex((p) => p.id === phaseId)
const numberOf = (mod) => mod.number ?? slotOf(mod.id)?.number ?? 0
const phaseOf = (mod) => mod.phase ?? slotOf(mod.id)?.phase

/* ---------------- math moves library ---------------- */

{
  const groups = new Set((mathMovesData.groups ?? []).map((g) => g.id))
  const seen = new Set()
  checkStrings(mathMovesData, 'mathMoves.json')
  mathMovesData.moves.forEach((m, i) => {
    const where = `mathMoves.json > moves[${i}]${m?.id ? ` (${m.id})` : ''}`
    for (const k of ['id', 'group', 'name', 'short', 'rule', 'plain', 'why']) if (!str(m?.[k])) errors.push(`${where}: needs "${k}"`)
    if (seen.has(m.id)) errors.push(`${where}: id used twice`)
    seen.add(m.id)
    if (!groups.has(m.group)) errors.push(`${where}: group "${m.group}" is not in "groups"`)
    if (str(m.rule)) checkTex(m.rule, `${where}.rule`, true)
    if (!strList(m.example)) errors.push(`${where}: needs "example", a list of TeX lines`)
    else m.example.forEach((t, j) => checkTex(t, `${where}.example[${j}]`, true))
  })
}

/* ---------------- pass 1: equation master lists ---------------- */

/** id -> { eq, mod, lessonIndex, file } */
const equationIndex = new Map()
for (const { file, mod } of modules) {
  const lessons = Array.isArray(mod.lessons) ? mod.lessons : []
  if (!Array.isArray(mod.equations) || !mod.equations.length) {
    errors.push(`${file}: module needs "equations", the master list for the equation sheet`)
    continue
  }
  mod.equations.forEach((e, i) => {
    const where = `${file} > equations[${i}]${e?.id ? ` (${e.id})` : ''}`
    stats.equations++
    for (const k of ['id', 'lesson', 'name', 'tex', 'meaning', 'diagram']) if (!str(e?.[k])) errors.push(`${where}: equation needs "${k}"`)
    if (!str(e?.id)) return
    if (equationIndex.has(e.id)) errors.push(`${where}: equation id already used in ${equationIndex.get(e.id).file}`)
    const lessonIndex = lessons.findIndex((l) => l.id === e.lesson)
    if (lessonIndex < 0) errors.push(`${where}: "lesson" must be a lesson id in this module`)
    if (str(e.diagram) && !DIAGRAMS.has(e.diagram)) errors.push(`${where}: diagram "${e.diagram}" is not registered in src/components/diagrams/index.js`)
    if (str(e.meaning) && e.meaning.length > MEANING_MAX) errors.push(`${where}: "meaning" is the one-line meaning, keep it to ${MEANING_MAX} characters (it has ${e.meaning.length})`)
    if (e.derivedIn !== undefined) {
      const step = lessons[lessonIndex]?.steps?.find((s) => s.id === e.derivedIn)
      if (!step) errors.push(`${where}: "derivedIn" must name a question in lesson ${e.lesson}`)
      else if (!step.plan?.derive) errors.push(`${where}: "derivedIn" question ${e.derivedIn} has no derivation step ("plan.derive")`)
    }
    equationIndex.set(e.id, { eq: e, mod, lessonIndex, file })
  })
}

/**
 * Is equation `id` on the sheet by the time this question is asked?
 * ctx: { mod, lessonIndex, stepIndex, lesson } for lessons, { exam: 'module', mod } or { exam: 'phase', phase }.
 */
function equationReady(id, ctx) {
  const ref = equationIndex.get(id)
  if (!ref) return 'is not in any module\'s "equations" list'
  if (ctx.exam === 'phase') {
    return phaseIndex(phaseOf(ref.mod)) <= phaseIndex(ctx.phase) ? null : 'comes from a later phase'
  }
  if (ref.mod !== ctx.mod) return numberOf(ref.mod) < numberOf(ctx.mod) ? null : 'comes from a later module'
  if (ctx.exam === 'module') return null
  if (ref.lessonIndex < ctx.lessonIndex) return null
  if (ref.lessonIndex > ctx.lessonIndex) return 'is introduced in a later lesson'
  const d = ref.eq.derivedIn
  if (!d) return null
  const at = ctx.lesson.steps.findIndex((s) => s.id === d)
  if (at === ctx.stepIndex) return 'is the result this question asks you to derive'
  return at < ctx.stepIndex ? null : `is derived later in this lesson (${d})`
}

function checkPlan(plan, where, ctx) {
  if (!str(plan.find)) errors.push(`${where}.plan: needs "find" (what the problem wants)`)
  if (!strList(plan.known)) errors.push(`${where}.plan: needs "known", a list of what the problem gives`)
  if (!strList(plan.strategy, 2)) errors.push(`${where}.plan: needs "strategy", at least two steps that map the route`)
  if (!Array.isArray(plan.pick) || plan.pick.length < 3) {
    errors.push(`${where}.plan: needs "pick" with at least three equations to choose from (with why or why not)`)
  } else {
    const ids = new Set()
    plan.pick.forEach((o, i) => {
      const w = `${where}.plan.pick[${i}]`
      if (!str(o?.eq)) return errors.push(`${w}: needs "eq"`)
      if (ids.has(o.eq)) errors.push(`${w}: "${o.eq}" is listed twice`)
      ids.add(o.eq)
      const why = equationReady(o.eq, ctx)
      if (why) errors.push(`${w}: equation "${o.eq}" ${why}`)
      if (![true, false, 'alt'].includes(o.use)) errors.push(`${w}: "use" must be true, false or "alt"`)
      if (!str(o.why)) errors.push(`${w}: needs "why" (why it is or is not needed)`)
    })
    if (!plan.pick.some((o) => o.use === true)) errors.push(`${where}.plan: at least one pick needs "use": true`)
    if (!plan.pick.some((o) => o.use === false)) errors.push(`${where}.plan: at least one pick needs "use": false, so there is a real choice`)
  }
  const d = plan.derive
  if (d !== undefined) {
    stats.derivations++
    if (!str(d.prompt)) errors.push(`${where}.plan.derive: needs "prompt"`)
    if (!Array.isArray(d.choices) || d.choices.length < 3) errors.push(`${where}.plan.derive: needs at least three "choices"`)
    else if (!Number.isInteger(d.answer) || d.answer < 0 || d.answer >= d.choices.length) errors.push(`${where}.plan.derive: "answer" must be the index of a choice`)
    if (!strList(d.steps)) errors.push(`${where}.plan.derive: needs "steps", the worked derivation as TeX lines`)
    if (!str(d.result)) errors.push(`${where}.plan.derive: needs "result", the derived formula pinned for the numbers step`)
    if (!str(d.explanation)) errors.push(`${where}.plan.derive: needs "explanation"`)
    for (const k of ['start', 'goal']) {
      if (d[k] === undefined) continue
      if (!str(d[k])) errors.push(`${where}.plan.derive.${k}: must be a TeX line`)
      else checkTex(d[k], `${where}.plan.derive.${k}`, true)
    }
    if (d.moves !== undefined) {
      if (ctx.exam) errors.push(`${where}.plan.derive.moves: exam questions are not walked through; remove "moves"`)
      if (!Array.isArray(d.moves) || d.moves.length < 2) errors.push(`${where}.plan.derive.moves: a guided derivation needs at least two moves`)
      else {
        stats.guided++
        d.moves.forEach((r, i) => checkRung(r, `${where}.plan.derive.moves[${i}]`, 'derive'))
      }
    }
  }
  if (plan.numbers !== undefined) {
    if (ctx.exam) errors.push(`${where}.plan.numbers: exam questions are not walked through; remove "numbers"`)
    if (!Array.isArray(plan.numbers) || !plan.numbers.length) errors.push(`${where}.plan.numbers: needs at least one number step`)
    else plan.numbers.forEach((r, i) => checkRung(r, `${where}.plan.numbers[${i}]`, 'numbers'))
  }
}

/**
 * One guided step: a derivation move (kind "derive", always multiple choice, its "line" is TeX) or
 * a number step (kind "numbers", keypad or choices, its "line" is text with $math$). Every step
 * needs a first hint ("hint") and a "why" shown once it is right. "move" names a math move from
 * src/data/mathMoves.json; a keypad step may add "setup" as its last hint.
 */
function checkRung(r, where, kind) {
  if (kind === 'derive') stats.moves++
  else stats.numberSteps++
  if (!r || typeof r !== 'object') return errors.push(`${where}: must be an object`)
  for (const k of ['ask', 'line', 'hint', 'why']) if (!str(r[k])) errors.push(`${where}: needs "${k}"`)
  if (kind === 'derive' && str(r.line)) checkTex(r.line, `${where}.line`, true)
  if (r.move !== undefined && !MATH_MOVES.has(r.move)) errors.push(`${where}: math move "${r.move}" is not in src/data/mathMoves.json`)
  if (kind === 'derive' && r.move === undefined) errors.push(`${where}: a derivation move needs "move" (the math move refresher behind it)`)
  if (Array.isArray(r.choices)) {
    if (r.choices.length < 3 || !r.choices.every(str)) errors.push(`${where}: needs at least three "choices"`)
    if (!Number.isInteger(r.answer) || r.answer < 0 || r.answer >= (r.choices?.length ?? 0)) errors.push(`${where}: "answer" must be the index of a choice`)
    if (r.setup !== undefined) errors.push(`${where}: "setup" is the last hint of a keypad step; choice steps narrow the choices instead`)
  } else if (kind === 'derive') {
    errors.push(`${where}: a derivation move needs "choices" and an "answer" index`)
  } else if (typeof r.answer !== 'number' || !Number.isFinite(r.answer)) {
    errors.push(`${where}: a keypad step needs a number "answer" (or "choices")`)
  } else if (String(r.answer).length > KEYPAD_MAX) {
    errors.push(`${where}: the answer ${r.answer} is too long to type on the keypad (${KEYPAD_MAX} characters at most)`)
  }
}

/** Shared checks for every graded question, in a lesson or an exam. */
function checkGraded(s, where, ctx) {
  stats.steps++
  if (!str(s.id)) errors.push(`${where}: question needs "id"`)
  else if (seenIds.has(s.id)) errors.push(`${where}: id already used in ${seenIds.get(s.id)} (ids are the spaced-repetition and exam keys)`)
  else seenIds.set(s.id, where.split(' > ')[0])
  if (s.type === 'drill') checkDrill(s, where)
  else if (s.type === 'puzzle') checkPuzzle(s, where)
  else return errors.push(`${where}: unknown question type "${s.type}" (use drill or puzzle)`)
  if (s.sanity !== undefined) checkSanity(s.sanity, `${where}.sanity`)
  if (s.plan) checkPlan(s.plan, where, ctx)
  else if (isNumericDrill(s)) errors.push(`${where}: a keypad question needs a "plan" (strategy coaching: pick the equations, then the numbers)`)
  if (!s.plan) {
    if (!Array.isArray(s.equations) || !s.equations.length) errors.push(`${where}: needs "equations" (ids from the sheet, shown on screen while answering) or a "plan"`)
    else s.equations.forEach((id) => {
      const why = equationReady(id, ctx)
      if (why) errors.push(`${where}.equations: "${id}" ${why}`)
    })
  }
}

/* ---------------- pass 2: lessons ---------------- */

const lessonsOf = new Map()
for (const { file, mod } of modules) {
  if (!str(mod.id)) errors.push(`${file}: module needs "id"`)
  else if (!slotOf(mod.id)) warnings.push(`${file}: "${mod.id}" has no slot in src/data/curriculum.json`)
  if (!Array.isArray(mod.lessons) || mod.lessons.length === 0) {
    errors.push(`${file}: module needs at least one lesson`)
    continue
  }
  checkStrings(mod, file)
  const ramp = RAMP[phaseOf(mod)] ?? RAMP.phase5
  let moduleDerive = 0

  mod.lessons.forEach((lesson, lessonIndex) => {
    stats.lessons++
    const lw = `${file} > ${lesson.id ?? '(lesson without id)'}`
    if (!str(lesson.id)) errors.push(`${lw}: lesson needs "id"`)
    if (!str(lesson.title)) errors.push(`${lw}: lesson needs "title"`)
    const hook = lesson.hook
    for (const k of ['image', 'wonder', 'relational']) {
      if (!str(hook?.[k])) errors.push(`${lw}: lesson needs "hook.${k}" (The Big Picture: image, wonder, relational view)`)
      else if (hasSymbols(hook[k])) errors.push(`${lw}: "hook.${k}" is on The Big Picture card, so no $math$ in it`)
    }
    if (str(hook?.image) && sentences(hook.image) > 3) errors.push(`${lw}: "hook.image" is the Big Picture story, keep it to three sentences (it has ${sentences(hook.image)})`)

    const dd = lesson.deepDive
    if (!dd) errors.push(`${lw}: lesson needs "deepDive" { sections, reading }`)
    else {
      if (!Array.isArray(dd.sections) || dd.sections.length < 2) errors.push(`${lw}: deepDive needs at least two "sections"`)
      else dd.sections.forEach((sec, i) => (!str(sec?.title) || !strList(sec?.body)) && errors.push(`${lw}: deepDive.sections[${i}] needs "title" and "body" (a list of paragraphs)`))
      if (!Array.isArray(dd.reading) || dd.reading.length < 2) errors.push(`${lw}: deepDive needs at least two "reading" pointers to specific chapters`)
      else
        dd.reading.forEach((r, i) => {
          for (const k of ['source', 'where', 'why']) if (!str(r?.[k])) errors.push(`${lw}: deepDive.reading[${i}] needs "${k}"`)
          if (r?.url !== undefined && !/^https:\/\//.test(r.url)) errors.push(`${lw}: deepDive.reading[${i}].url must start with https://`)
        })
    }

    if (!(mod.equations ?? []).some((e) => e.lesson === lesson.id)) errors.push(`${lw}: lesson adds no equations to the sheet (add one to the module's "equations" with "lesson": "${lesson.id}")`)

    const steps = Array.isArray(lesson.steps) ? lesson.steps : []
    if (!steps.length) errors.push(`${lw}: lesson needs steps`)
    const first = steps[0]
    if (first && !(first.type === 'intuition' && first.sim && first.geometry)) {
      errors.push(`${lw}: the first step must be a refresher card with a simulation and "geometry" (geometry before equations)`)
    }

    const lessonChecks = new Set()
    let lessonDerive = 0
    const hookStepId = `${lesson.id}-hook`
    const mathIds = new Set(steps.filter((s) => s.type === 'intuition').map((s) => `${s.id}-math`))
    steps.forEach((s, stepIndex) => {
      const where = `${lw} > ${s.id ?? '(step without id)'}`
      if (s.id === hookStepId) errors.push(`${where}: "${hookStepId}" is reserved for The Big Picture card`)
      else if (mathIds.has(s.id)) errors.push(`${where}: "${s.id}" is reserved for a What, How & Why card`)
      if (s.type === 'intuition') {
        stats.steps++
        if (!str(s.id)) errors.push(`${where}: step needs "id"`)
        else if (seenIds.has(s.id)) errors.push(`${where}: step id already used in ${seenIds.get(s.id)}`)
        else seenIds.set(s.id, file)
        checkIntuition(s, where)
        return
      }
      checkGraded(s, where, { mod, lessonIndex, stepIndex, lesson })
      if (s.plan?.derive) lessonDerive++
      practiceChecks(s).forEach((k) => lessonChecks.add(k))
    })
    moduleDerive += lessonDerive
    if (!lessonChecks.has('limit')) errors.push(`${lw}: practice questions need an extreme-limit check (a "limiting-case" puzzle or a step with "sanity": { "kind": "limit" })`)
    if (!lessonChecks.has('scaling')) errors.push(`${lw}: practice questions need a scaling check (a "scaling" puzzle or a step with "sanity": { "kind": "scaling" })`)
    if (lessonDerive < ramp.lesson) errors.push(`${lw}: ${phaseOf(mod)} lessons need at least ${ramp.lesson} derivation-first problems ("plan.derive"); this one has ${lessonDerive}`)
  })
  if (moduleDerive < ramp.module) errors.push(`${file}: ${phaseOf(mod)} modules need at least ${ramp.module} derivation-first problems across their lessons; this one has ${moduleDerive}`)
  lessonsOf.set(mod.id, mod.lessons)
}

/* ---------------- pass 3: exams ---------------- */

function checkExamQuestions(questions, where, ctx, ramp) {
  if (!Array.isArray(questions)) return errors.push(`${where}: exam needs "questions"`)
  const checks = new Set()
  let derive = 0
  questions.forEach((q, i) => {
    stats.examQuestions++
    checkGraded(q, `${where} > ${q.id ?? `questions[${i}]`}`, ctx)
    if (q.plan?.derive) derive++
    practiceChecks(q).forEach((k) => checks.add(k))
  })
  if (derive < ramp.exam) errors.push(`${where}: ${ctx.phase ?? 'this phase'} exams need at least ${ramp.exam} derivation-first questions; this one has ${derive}`)
  if (!checks.has('limit')) errors.push(`${where}: exam needs an extreme-limit check`)
  if (!checks.has('scaling')) errors.push(`${where}: exam needs a scaling check`)
}

const passMarkOk = (p) => typeof p === 'number' && p >= 0.5 && p <= 1

for (const { file, mod } of modules) {
  const where = `${file} > exam`
  const ex = mod.exam
  if (!ex) {
    errors.push(`${file}: module needs an end-of-module "exam" { passMark, questions }`)
    continue
  }
  if (!passMarkOk(ex.passMark)) errors.push(`${where}: "passMark" must be a fraction between 0.5 and 1`)
  if (!Array.isArray(ex.questions) || ex.questions.length < MODULE_EXAM_MIN) errors.push(`${where}: a module exam needs at least ${MODULE_EXAM_MIN} questions`)
  checkExamQuestions(ex.questions, where, { exam: 'module', mod, phase: phaseOf(mod) }, RAMP[phaseOf(mod)] ?? RAMP.phase5)
}

const examPhases = new Set()
for (const { file, exam } of phaseExams) {
  checkStrings(exam, `exams/${file}`)
  const where = `exams/${file}`
  const ph = roadmap.phases.find((p) => p.id === exam.phase)
  if (!str(exam.id)) errors.push(`${where}: phase exam needs "id"`)
  if (!ph) {
    errors.push(`${where}: "phase" must be a phase id from curriculum.json`)
    continue
  }
  if (examPhases.has(ph.id)) errors.push(`${where}: ${ph.id} already has a phase exam`)
  examPhases.add(ph.id)
  if (!passMarkOk(exam.passMark)) errors.push(`${where}: "passMark" must be a fraction between 0.5 and 1`)
  const written = modules.filter(({ mod }) => phaseOf(mod) === ph.id).map(({ mod }) => mod.id)
  for (const q of exam.questions ?? []) {
    if (!written.includes(q.module)) errors.push(`${where} > ${q.id}: "module" must name a written module in ${ph.id}`)
  }
  for (const id of written) {
    const n = (exam.questions ?? []).filter((q) => q.module === id).length
    if (n < PHASE_EXAM_PER_MODULE) errors.push(`${where}: needs at least ${PHASE_EXAM_PER_MODULE} questions on ${id} (has ${n}); add them as each module is written`)
  }
  checkExamQuestions(exam.questions, where, { exam: 'phase', phase: ph.id }, RAMP[ph.id] ?? RAMP.phase5)
}
for (const ph of roadmap.phases) {
  const written = modules.filter(({ mod }) => phaseOf(mod) === ph.id)
  if (written.length && !examPhases.has(ph.id)) errors.push(`src/data/exams: ${ph.id} has written modules but no end-of-phase exam file`)
}

/* ---------------- report ---------------- */

for (const w of warnings) console.warn(`warning  ${w}`)
if (errors.length) {
  for (const e of errors) console.error(`error    ${e}`)
  console.error(`\nContent check failed: ${errors.length} problem${errors.length === 1 ? '' : 's'} to fix in src/data/.`)
  process.exit(1)
}
console.log(
  `Content check passed: ${modules.length} modules, ${stats.lessons} lessons, ${stats.steps} steps and questions, ${stats.equations} sheet equations, ` +
    `${phaseExams.length + modules.length} exams (${stats.examQuestions} questions), ${stats.derivations} derivations ` +
    `(${stats.guided} guided, ${stats.moves} moves), ${stats.numberSteps} number steps, ${mathMovesData.moves.length} math moves, ${stats.tex} math expressions.`,
)
