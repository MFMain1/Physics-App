/**
 * Content check: runs before every build (npm run build) and on its own with npm run check.
 * It reads the content in src/subject/data/ and the rules in "rules" of src/subject/config.js.
 *
 * It enforces the lesson design, so a new module cannot ship without it:
 *   1. Hook card: every lesson has a hook with a short story (rules.hookMaxSentences), a wonder
 *      and a relational view, all in words with no symbols.
 *   2. Picture card: every lesson starts on a simulation (rules.firstStepSimulation), and every
 *      refresher step with a simulation has a statement of what the picture shows. The title,
 *      instructions and statement on that card have no symbols; the math waits for the next card.
 *   3. Explain card: every refresher step says what the operation is, what we are measuring, why
 *      we care and where it shows up in everyday life. A step with an equation has a simulation
 *      and at least one sanity check.
 *   4. Sanity checks: every lesson's practice questions include the kinds in rules.sanityKinds.
 *   5. Reference sheet: every module lists its entries (name, TeX, one-line meaning, diagram), and
 *      every lesson adds at least rules.equationsPerLesson of them.
 *   6. Entries on screen: every graded question shows entries, either a list or a plan
 *      (rules.questionsShowEquations).
 *   7. Strategy coaching: every keypad question has a plan (rules.keypadNeedsPlan): what you want,
 *      what you know, which entries to pick and why or why not, the strategy.
 *   8. Difficulty ramps by phase: more derivation-first problems in later phases (rules.ramp).
 *   9. Deep dive: every lesson has offline sections and specific chapters to read (rules.deepDive).
 *  10. Exams: every module has an end-of-module exam, and every phase with written modules has
 *      an end-of-phase exam in src/subject/data/exams/ that covers each of them.
 *  11. Guided steps: derivation moves ("plan.derive.moves") and number steps ("plan.numbers") each
 *      have a first hint and a why, derivation moves name a move from src/subject/data/mathMoves.json,
 *      and keypad answers fit the keypad. Exams carry no guided steps.
 *  12. Question types: each graded question's own rules, from src/questions/<type>.js.
 * It also checks that every bit of TeX renders, ids are unique, simulations and diagrams exist,
 * and the wording rules hold (no em dashes, no banned words or text from rules).
 *
 * Fix every error it prints, then build again. Exit code 1 stops the build.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import katex from 'katex'
import subject from '../src/subject/config.js'
import { QUESTION_RULES } from '../src/questions/rules.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = path.join(root, 'src/subject/data')
const modulesDir = path.join(dataDir, 'modules')
const examsDir = path.join(dataDir, 'exams')
const roadmap = JSON.parse(fs.readFileSync(path.join(dataDir, 'curriculum.json'), 'utf8'))

/** The keys of a registry object ("export const NAME = { ... }"), one per line. */
function registryKeys(file, name) {
  const src = fs.readFileSync(path.join(root, file), 'utf8')
  const block = src.slice(src.indexOf(`export const ${name} = {`))
  return new Set([...block.slice(0, block.indexOf('}')).matchAll(/^\s+'?([a-z][a-z0-9-]*)'?\s*[:,]/gm)].map((m) => m[1]))
}
const SIM_TYPES = registryKeys('src/subject/sims/index.js', 'SIMS')
const DIAGRAMS = registryKeys('src/subject/diagrams/index.js', 'DIAGRAMS')

const mathMovesData = JSON.parse(fs.readFileSync(path.join(dataDir, 'mathMoves.json'), 'utf8'))
const MATH_MOVES = new Set(mathMovesData.moves.map((m) => m.id))
const KEYPAD_MAX = 10 // characters the in-app keypad accepts

const SANITY_KINDS = new Set(['limit', 'scaling'])
const R = subject.rules
/** Card names from the config, so messages match what the learner sees. */
const CARD = { hook: subject.teaching?.hook?.label ?? 'hook', picture: subject.teaching?.picture?.label ?? 'picture', explain: subject.teaching?.explain?.label ?? 'explain' }

/**
 * Difficulty ramp: minimum number of derivation-first problems ("plan.derive").
 * lesson: in every lesson; module: across a module's lessons; exam: in each module or phase exam.
 */
const NO_RAMP = { lesson: 0, module: 0, exam: 0 }
const rampFor = (phaseId) => R.ramp?.[phaseId] ?? R.ramp?.default ?? NO_RAMP
const MODULE_EXAM_MIN = R.moduleExamMin ?? 6
const PHASE_EXAM_PER_MODULE = R.phaseExamPerModule ?? 3
const MEANING_MAX = R.meaningMax ?? 140
const EQUATIONS_PER_LESSON = R.equationsPerLesson ?? 1
const SANITY_REQUIRED = R.sanityKinds ?? []
const HOOK_MAX = R.hookMaxSentences ?? 3
const DEEP_DIVE = { sections: 2, reading: 2, ...(R.deepDive ?? {}) }

/** Banned words from the config (whole words, any case). Titles and book names are exempt. */
const escapeRe = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const BANNED = R.bannedWords?.length ? new RegExp(`\\b(${R.bannedWords.map(escapeRe).join('|')})\\b`, 'i') : null
const BANNED_TEXT = R.bannedText ?? []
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
    for (const b of BANNED_TEXT) if (node.includes(b.text)) errors.push(`${where}: "${b.text}" is not allowed (${b.why})`)
    if (BANNED && !BANNED_EXEMPT_KEYS.has(key) && BANNED.test(node.replace(/\$[^$]*\$/g, ''))) errors.push(`${where}: banned word "${node.match(BANNED)[0]}" (see rules.bannedWords in src/subject/config.js)`)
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
  if (!SIM_TYPES.has(sim.type)) errors.push(`${where}: simulation "${sim.type}" is not registered in src/subject/sims/index.js`)
}

const sentences = (text) => text.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length
const hasSymbols = (text) => typeof text === 'string' && text.includes('$')

function checkIntuition(s, where) {
  for (const k of ['title', 'doing', 'what', 'measures', 'why', 'everyday']) if (!str(s[k])) errors.push(`${where}: refresher step needs "${k}"${k === 'everyday' ? ' (a relatable everyday application)' : ''}`)
  if (s.bridge !== undefined) errors.push(`${where}: "bridge" was removed (30Nov2026); put a relatable everyday application in "everyday"`)
  for (const k of ['title', 'doing']) if (hasSymbols(s[k])) errors.push(`${where}: "${k}" shows on the ${CARD.picture} card, so no $math$ in it`)
  if (hasSymbols(s.geometry?.see)) errors.push(`${where}: "geometry.see" shows on the ${CARD.picture} card, so no $math$ in it`)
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

/** Which sanity check kinds does a practice question provide? Its type's own, plus "sanity". */
function practiceChecks(s) {
  const kinds = new Set(QUESTION_RULES[s.type]?.sanityKinds?.(s) ?? [])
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
    if (EQUATIONS_PER_LESSON > 0) errors.push(`${file}: module needs "equations", the master list for the reference sheet`)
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
    if (str(e.diagram) && !DIAGRAMS.has(e.diagram)) errors.push(`${where}: diagram "${e.diagram}" is not registered in src/subject/diagrams/index.js`)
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
 * src/subject/data/mathMoves.json; a keypad step may add "setup" as its last hint.
 */
function checkRung(r, where, kind) {
  if (kind === 'derive') stats.moves++
  else stats.numberSteps++
  if (!r || typeof r !== 'object') return errors.push(`${where}: must be an object`)
  for (const k of ['ask', 'line', 'hint', 'why']) if (!str(r[k])) errors.push(`${where}: needs "${k}"`)
  if (kind === 'derive' && str(r.line)) checkTex(r.line, `${where}.line`, true)
  if (r.move !== undefined && !MATH_MOVES.has(r.move)) errors.push(`${where}: math move "${r.move}" is not in src/subject/data/mathMoves.json`)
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
  const type = QUESTION_RULES[s.type]
  if (!type) return errors.push(`${where}: unknown question type "${s.type}" (use one of: ${Object.keys(QUESTION_RULES).join(', ')}; types live in src/questions/)`)
  type.check(s, (msg) => errors.push(`${where}: ${msg}`), { simTypes: SIM_TYPES })
  if (s.sanity !== undefined) checkSanity(s.sanity, `${where}.sanity`)
  if (s.plan) checkPlan(s.plan, where, ctx)
  else if (R.keypadNeedsPlan && type.needsPlan?.(s)) errors.push(`${where}: a keypad question needs a "plan" (strategy coaching: pick the sheet entries, then the numbers)`)
  if (!s.plan) {
    if (!Array.isArray(s.equations) || !s.equations.length) {
      if (R.questionsShowEquations) errors.push(`${where}: needs "equations" (ids from the sheet, shown on screen while answering) or a "plan"`)
    } else s.equations.forEach((id) => {
      const why = equationReady(id, ctx)
      if (why) errors.push(`${where}.equations: "${id}" ${why}`)
    })
  }
}

/* ---------------- pass 2: lessons ---------------- */

const lessonsOf = new Map()
for (const { file, mod } of modules) {
  if (!str(mod.id)) errors.push(`${file}: module needs "id"`)
  else if (!slotOf(mod.id)) warnings.push(`${file}: "${mod.id}" has no slot in src/subject/data/curriculum.json`)
  if (!Array.isArray(mod.lessons) || mod.lessons.length === 0) {
    errors.push(`${file}: module needs at least one lesson`)
    continue
  }
  checkStrings(mod, file)
  const ramp = rampFor(phaseOf(mod))
  let moduleDerive = 0

  mod.lessons.forEach((lesson, lessonIndex) => {
    stats.lessons++
    const lw = `${file} > ${lesson.id ?? '(lesson without id)'}`
    if (!str(lesson.id)) errors.push(`${lw}: lesson needs "id"`)
    if (!str(lesson.title)) errors.push(`${lw}: lesson needs "title"`)
    const hook = lesson.hook
    for (const k of ['image', 'wonder', 'relational']) {
      if (!str(hook?.[k])) errors.push(`${lw}: lesson needs "hook.${k}" (${CARD.hook}: image, wonder, relational view)`)
      else if (hasSymbols(hook[k])) errors.push(`${lw}: "hook.${k}" is on the ${CARD.hook} card, so no $math$ in it`)
    }
    if (str(hook?.image) && sentences(hook.image) > HOOK_MAX) errors.push(`${lw}: "hook.image" is the opening story, keep it to ${HOOK_MAX} sentences (it has ${sentences(hook.image)})`)

    const dd = lesson.deepDive
    if (!dd) errors.push(`${lw}: lesson needs "deepDive" { sections, reading }`)
    else {
      if (!Array.isArray(dd.sections) || dd.sections.length < DEEP_DIVE.sections) errors.push(`${lw}: deepDive needs at least ${DEEP_DIVE.sections} "sections"`)
      else dd.sections.forEach((sec, i) => (!str(sec?.title) || !strList(sec?.body)) && errors.push(`${lw}: deepDive.sections[${i}] needs "title" and "body" (a list of paragraphs)`))
      if (!Array.isArray(dd.reading) || dd.reading.length < DEEP_DIVE.reading) errors.push(`${lw}: deepDive needs at least ${DEEP_DIVE.reading} "reading" pointers to specific chapters`)
      else
        dd.reading.forEach((r, i) => {
          for (const k of ['source', 'where', 'why']) if (!str(r?.[k])) errors.push(`${lw}: deepDive.reading[${i}] needs "${k}"`)
          if (r?.url !== undefined && !/^https:\/\//.test(r.url)) errors.push(`${lw}: deepDive.reading[${i}].url must start with https://`)
        })
    }

    const added = (mod.equations ?? []).filter((e) => e.lesson === lesson.id).length
    if (added < EQUATIONS_PER_LESSON) errors.push(`${lw}: lesson adds ${added} entries to the sheet, it needs at least ${EQUATIONS_PER_LESSON} (add them to the module's "equations" with "lesson": "${lesson.id}")`)

    const steps = Array.isArray(lesson.steps) ? lesson.steps : []
    if (!steps.length) errors.push(`${lw}: lesson needs steps`)
    const first = steps[0]
    if (R.firstStepSimulation && first && !(first.type === 'intuition' && first.sim && first.geometry)) {
      errors.push(`${lw}: the first step must be a refresher card with a simulation and "geometry" (picture before symbols)`)
    }

    const lessonChecks = new Set()
    let lessonDerive = 0
    const hookStepId = `${lesson.id}-hook`
    const mathIds = new Set(steps.filter((s) => s.type === 'intuition').map((s) => `${s.id}-math`))
    steps.forEach((s, stepIndex) => {
      const where = `${lw} > ${s.id ?? '(step without id)'}`
      if (s.id === hookStepId) errors.push(`${where}: "${hookStepId}" is reserved for the ${CARD.hook} card`)
      else if (mathIds.has(s.id)) errors.push(`${where}: "${s.id}" is reserved for a ${CARD.explain} card`)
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
    for (const k of SANITY_REQUIRED) {
      if (!lessonChecks.has(k)) errors.push(`${lw}: practice questions need a "${k}" sanity check (a ${k === 'limit' ? '"limiting-case"' : '"scaling"'} puzzle or a step with "sanity": { "kind": "${k}" })`)
    }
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
  for (const k of SANITY_REQUIRED) if (!checks.has(k)) errors.push(`${where}: exam needs a "${k}" sanity check`)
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
  checkExamQuestions(ex.questions, where, { exam: 'module', mod, phase: phaseOf(mod) }, rampFor(phaseOf(mod)))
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
  checkExamQuestions(exam.questions, where, { exam: 'phase', phase: ph.id }, rampFor(ph.id))
}
for (const ph of roadmap.phases) {
  const written = modules.filter(({ mod }) => phaseOf(mod) === ph.id)
  if (written.length && !examPhases.has(ph.id)) errors.push(`src/subject/data/exams: ${ph.id} has written modules but no end-of-phase exam file`)
}

/* ---------------- subject identity ---------------- */

// Every app on one GitHub Pages site shares storage space, so each needs its own "id".
// The deploy workflow sets BASE_PATH to /<repo-name>/; only the template itself may keep the template id.
const TEMPLATE_ID = 'learning-app-template'
const repoName = (process.env.BASE_PATH ?? '').replace(/\//g, '').toLowerCase()
if (!/^[a-z0-9][a-z0-9-]*$/.test(subject.id ?? '')) errors.push(`src/subject/config.js: "id" must be lowercase letters, digits and dashes`)
if (repoName && repoName !== TEMPLATE_ID && subject.id === TEMPLATE_ID) {
  errors.push(`src/subject/config.js: set "id" to a name for this subject (for example "${repoName}"), so its saves never mix with another app on the same site`)
}
for (const k of ['name', 'shortName', 'description']) if (!str(subject[k])) errors.push(`src/subject/config.js: needs "${k}"`)
if (str(subject.shortName) && subject.shortName.length > 12) warnings.push(`src/subject/config.js: "shortName" is longer than 12 characters, so the Home Screen may cut it off`)

/* ---------------- engine version ---------------- */

const engine = JSON.parse(fs.readFileSync(path.join(root, 'engine.json'), 'utf8'))
if (!fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes(`\n## ${engine.version} · ${engine.date}\n`)) {
  errors.push(`engine.json says ${engine.version} · ${engine.date}, and CHANGELOG.md has no entry with that heading`)
}

/* ---------------- report ---------------- */

for (const w of warnings) console.warn(`warning  ${w}`)
if (errors.length) {
  for (const e of errors) console.error(`error    ${e}`)
  console.error(`\nContent check failed: ${errors.length} problem${errors.length === 1 ? '' : 's'} to fix in src/subject/.`)
  process.exit(1)
}
console.log(
  `Content check passed for ${subject.name}: ${modules.length} modules, ${stats.lessons} lessons, ${stats.steps} steps and questions, ${stats.equations} sheet entries, ` +
    `${phaseExams.length + modules.length} exams (${stats.examQuestions} questions), ${stats.derivations} derivations ` +
    `(${stats.guided} guided, ${stats.moves} moves), ${stats.numberSteps} number steps, ${mathMovesData.moves.length} math moves, ${stats.tex} math expressions.`,
)
