/**
 * Content check: runs before every build (npm run build) and on its own with npm run check.
 *
 * It enforces the lesson schema and the four card types, so a new module cannot ship without them:
 *   1. The Big Picture (Rovelli): every lesson has a hook with a story of at most three sentences,
 *      a wonder and a relational view, all in words with no symbols.
 *   2. Geometric Truth (Newton): every lesson starts on a simulation, and every refresher step has
 *      a simulation plus a geometric statement. The title, instructions and statement on that card
 *      have no symbols; the math waits for the next card.
 *   3. What, How & Why (Feynman): every refresher step says what the operation is, what we are
 *      measuring and why we care. A step with an equation carries at least one sanity check.
 *   4. Feynman Sanity Check: every lesson's practice questions include an extreme-limit check and
 *      a scaling check.
 * It also checks that every bit of TeX renders, step ids are unique and simulations exist.
 *
 * Fix every error it prints, then build again. Exit code 1 stops the build.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import katex from 'katex'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const modulesDir = path.join(root, 'src/data/modules')
const roadmap = JSON.parse(fs.readFileSync(path.join(root, 'src/data/curriculum.json'), 'utf8'))
const registry = fs.readFileSync(path.join(root, 'src/sims/index.js'), 'utf8')
const SIM_TYPES = new Set([...registry.matchAll(/^\s+'?([a-z][a-z-]*)'?\s*[:,]/gm)].map((m) => m[1]))

const PUZZLE_KINDS = new Set(['vector-builder', 'wave-slider', 'state-builder', 'target', 'graph-match', 'limiting-case', 'scaling', 'concept'])
const SANITY_KINDS = new Set(['limit', 'scaling'])

const errors = []
const warnings = []
const seenIds = new Map()
let texCount = 0
let stepCount = 0
let lessonCount = 0

const str = (v) => typeof v === 'string' && v.trim().length > 0

function checkTex(tex, where, display = false) {
  texCount++
  try {
    katex.renderToString(tex, { throwOnError: true, displayMode: display, strict: 'ignore' })
  } catch (e) {
    errors.push(`${where}: TeX does not render (${e.message.replace(/^KaTeX parse error: /, '')})`)
  }
}

/** Walks every string: inline $...$ math must render, and no em dashes or double hyphens. */
function checkStrings(node, where) {
  if (typeof node === 'string') {
    if (/—|--/.test(node)) errors.push(`${where}: use a comma, period or parentheses instead of an em dash or "--"`)
    if ((node.match(/\$/g) ?? []).length % 2) errors.push(`${where}: unmatched $ in "${node.slice(0, 50)}..."`)
    for (const m of node.matchAll(/\$([^$]+)\$/g)) checkTex(m[1], where)
  } else if (Array.isArray(node)) {
    node.forEach((x, i) => checkStrings(x, `${where}[${i}]`))
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if ((k === 'equation' || k === 'limit') && typeof v === 'string') checkTex(v, `${where}.${k}`, true)
      else if (k !== 'sim' && k !== 'fn') checkStrings(v, `${where}.${k}`)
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
  for (const k of ['title', 'doing', 'what', 'measures', 'why']) if (!str(s[k])) errors.push(`${where}: refresher step needs "${k}"`)
  for (const k of ['title', 'doing']) if (hasSymbols(s[k])) errors.push(`${where}: "${k}" shows on the Geometric Truth card, so no $math$ in it`)
  if (hasSymbols(s.geometry?.see)) errors.push(`${where}: "geometry.see" shows on the Geometric Truth card, so no $math$ in it`)
  if (s.bridge !== undefined && !str(s.bridge)) errors.push(`${where}: "bridge" must be text`)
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

const files = fs.readdirSync(modulesDir).filter((f) => f.endsWith('.json')).sort()
for (const file of files) {
  let mod
  try {
    mod = JSON.parse(fs.readFileSync(path.join(modulesDir, file), 'utf8'))
  } catch (e) {
    errors.push(`${file}: not valid JSON (${e.message})`)
    continue
  }
  if (!str(mod.id)) errors.push(`${file}: module needs "id"`)
  else if (!roadmap.modules.some((m) => m.id === mod.id)) warnings.push(`${file}: "${mod.id}" has no slot in src/data/curriculum.json`)
  if (!Array.isArray(mod.lessons) || mod.lessons.length === 0) {
    errors.push(`${file}: module needs at least one lesson`)
    continue
  }
  checkStrings(mod, file)

  for (const lesson of mod.lessons) {
    lessonCount++
    const lw = `${file} > ${lesson.id ?? '(lesson without id)'}`
    if (!str(lesson.id)) errors.push(`${lw}: lesson needs "id"`)
    if (!str(lesson.title)) errors.push(`${lw}: lesson needs "title"`)
    const hook = lesson.hook
    for (const k of ['image', 'wonder', 'relational']) {
      if (!str(hook?.[k])) errors.push(`${lw}: lesson needs "hook.${k}" (The Big Picture: image, wonder, relational view)`)
      else if (hasSymbols(hook[k])) errors.push(`${lw}: "hook.${k}" is on The Big Picture card, so no $math$ in it`)
    }
    if (str(hook?.image) && sentences(hook.image) > 3) errors.push(`${lw}: "hook.image" is the Big Picture story, keep it to three sentences (it has ${sentences(hook.image)})`)
    const steps = Array.isArray(lesson.steps) ? lesson.steps : []
    if (!steps.length) errors.push(`${lw}: lesson needs steps`)
    const first = steps[0]
    if (first && !(first.type === 'intuition' && first.sim && first.geometry)) {
      errors.push(`${lw}: the first step must be a refresher card with a simulation and "geometry" (geometry before equations)`)
    }

    const lessonChecks = new Set()
    const hookStepId = `${lesson.id}-hook`
    const mathIds = new Set(steps.filter((s) => s.type === 'intuition').map((s) => `${s.id}-math`))
    for (const s of steps) {
      stepCount++
      const where = `${lw} > ${s.id ?? '(step without id)'}`
      if (!str(s.id)) errors.push(`${where}: step needs "id"`)
      else if (s.id === hookStepId) errors.push(`${where}: "${hookStepId}" is reserved for The Big Picture card`)
      else if (mathIds.has(s.id)) errors.push(`${where}: "${s.id}" is reserved for a What, How & Why card`)
      else if (seenIds.has(s.id)) errors.push(`${where}: step id already used in ${seenIds.get(s.id)} (ids are the spaced-repetition keys)`)
      else seenIds.set(s.id, file)

      if (s.type === 'intuition') checkIntuition(s, where)
      else if (s.type === 'drill') checkDrill(s, where)
      else if (s.type === 'puzzle') checkPuzzle(s, where)
      else errors.push(`${where}: unknown step type "${s.type}" (use intuition, drill or puzzle)`)

      if (s.type === 'drill' || s.type === 'puzzle') {
        if (s.sanity !== undefined) checkSanity(s.sanity, `${where}.sanity`)
        practiceChecks(s).forEach((k) => lessonChecks.add(k))
      }
    }
    if (!lessonChecks.has('limit')) errors.push(`${lw}: practice questions need an extreme-limit check (a "limiting-case" puzzle or a step with "sanity": { "kind": "limit" })`)
    if (!lessonChecks.has('scaling')) errors.push(`${lw}: practice questions need a scaling check (a "scaling" puzzle or a step with "sanity": { "kind": "scaling" })`)
  }
}

for (const w of warnings) console.warn(`warning  ${w}`)
if (errors.length) {
  for (const e of errors) console.error(`error    ${e}`)
  console.error(`\nContent check failed: ${errors.length} problem${errors.length === 1 ? '' : 's'} to fix in src/data/modules/.`)
  process.exit(1)
}
console.log(`Content check passed: ${files.length} modules, ${lessonCount} lessons, ${stepCount} steps, ${texCount} math expressions.`)
