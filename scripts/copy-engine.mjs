/**
 * copy-engine.mjs: copies the engine from this template into a subject app.
 *
 * Run it in the template, with the app's folder next to it:
 *   npm run engine:preview ../Learn-AI    shows what would change, changes nothing
 *   npm run engine:apply ../Learn-AI      shows the same list, then makes the changes
 *
 * What it never touches: src/subject/, public/, and the name, description and version in the
 * app's package.json. Files that exist only in the app are kept and listed.
 *
 * It stops, and changes nothing, when:
 *   - an engine file was edited in the app. The template's Git history holds every version of
 *     every engine file, so a file it has never held is an edit made in the app. Bring that edit
 *     into the template first, or it would be lost.
 *   - the app or the template has changes that are not committed yet. With everything committed
 *     first, Git can always take a copy back.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const TEMPLATE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const TEMPLATE_NAME = 'learning-app-template'
const PROTECTED = ['src/subject/', 'public/']
const OWN_KEYS = ['name', 'description', 'version'] // of package.json, always the app's own

const isProtected = (file) => PROTECTED.some((dir) => file.toLowerCase().startsWith(dir))
const git = (cwd, ...args) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { cwd, encoding: 'utf8', maxBuffer: 1 << 28 })
const lines = (text) => text.split('\n').filter(Boolean)
const readJson = (dir, file) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))
const toJson = (value) => Buffer.from(`${JSON.stringify(value, null, 2)}\n`)
const blobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex')

function stop(message) {
  console.error(`\nStopped, nothing was changed. ${message}`)
  process.exit(1)
}

const [mode, target] = process.argv.slice(2)
if (!['preview', 'apply'].includes(mode) || !target) stop('Use: npm run engine:preview ../App-Folder, then npm run engine:apply ../App-Folder')

/* ---------------- the two folders ---------------- */

const APP = path.resolve(process.cwd(), target)
if (readJson(TEMPLATE, 'package.json').name !== TEMPLATE_NAME) stop('Run this in the Learning-App-Template folder. The engine is always copied out of the template.')
if (!fs.existsSync(path.join(APP, 'package.json'))) stop(`There is no app in ${APP}.`)
if (fs.realpathSync(APP) === fs.realpathSync(TEMPLATE)) stop('That folder is the template itself.')
if (!fs.existsSync(path.join(APP, 'src/subject/config.js'))) stop('This app has no src/subject/config.js, so it is not on the template layout yet. Move its content into src/subject/ first.')
if (fs.realpathSync(git(APP, 'rev-parse', '--show-toplevel').trim()) !== fs.realpathSync(APP)) stop('The app folder has to be the top folder of its own Git repository.')
if (git(TEMPLATE, 'rev-parse', '--is-shallow-repository').trim() === 'true') stop('This copy of the template is missing its history. Run "git fetch" with the unshallow option in the template first.')

const { default: subject } = await import(pathToFileURL(path.join(APP, 'src/subject/config.js')).href)

/** Tracked and new files, without ignored ones. */
const listFiles = (dir) => [...new Set(lines(git(dir, 'ls-files', '--cached', '--others', '--exclude-standard')))].filter((f) => fs.existsSync(path.join(dir, f)))
const templateFiles = listFiles(TEMPLATE).filter((f) => !isProtected(f))
const appFiles = listFiles(APP)
const read = (dir, file) => fs.readFileSync(path.join(dir, file))

/** The Git id of every file version the template has ever held, and every path it has ever used. */
const pastBlobs = new Set()
const pastPaths = new Set()
for (const row of lines(git(TEMPLATE, 'rev-list', '--objects', 'HEAD'))) {
  const space = row.indexOf(' ')
  if (space < 0) continue
  pastBlobs.add(row.slice(0, space))
  pastPaths.add(row.slice(space + 1))
}

/* ---------------- package.json: engine parts from the template, identity from the app ---------------- */

const templatePkg = readJson(TEMPLATE, 'package.json')
const appPkg = readJson(APP, 'package.json')
const pastVersions = (file) => lines(git(TEMPLATE, 'log', '--format=%H', '--', file)).map((commit) => JSON.parse(git(TEMPLATE, 'show', `${commit}:${file}`)))
const pastPkgs = pastVersions('package.json')
const extras = [] // packages and scripts only this app has

const mergedPkg = { ...templatePkg }
for (const [key, value] of Object.entries(appPkg)) {
  if (OWN_KEYS.includes(key) || !(key in templatePkg)) mergedPkg[key] = value
}
for (const group of ['scripts', 'dependencies', 'devDependencies']) {
  const own = Object.entries(appPkg[group] ?? {}).filter(([k]) => !(k in (templatePkg[group] ?? {})) && !pastPkgs.some((p) => k in (p[group] ?? {})))
  if (!own.length) continue
  mergedPkg[group] = { ...templatePkg[group], ...Object.fromEntries(own) }
  extras.push(...own.map(([k]) => ({ group, name: k })))
}
const needsInstall = extras.some((e) => e.group !== 'scripts')

const withIdentity = (lock, { name, version }) => {
  const copy = structuredClone(lock)
  for (const entry of [copy, copy.packages['']]) Object.assign(entry, { name, version })
  return copy
}
const merged = {
  'package.json': toJson(mergedPkg),
  'package-lock.json': toJson(withIdentity(readJson(TEMPLATE, 'package-lock.json'), appPkg)),
}

/** package.json and its lock, without what an app may change, to spot any other edit made in the app. */
const enginePart = (pkg) => {
  const part = Object.fromEntries(Object.entries(pkg).filter(([k]) => k in templatePkg && !OWN_KEYS.includes(k)))
  for (const { group, name } of extras) {
    part[group] = { ...part[group] }
    delete part[group][name]
  }
  return JSON.stringify(part)
}
const isEdited = {
  'package.json': () => !pastPkgs.some((p) => enginePart(p) === enginePart(appPkg)),
  'package-lock.json': () => {
    if (needsInstall) return false
    const own = JSON.stringify(readJson(APP, 'package-lock.json'))
    return !pastVersions('package-lock.json').some((lock) => JSON.stringify(withIdentity(lock, appPkg)) === own)
  },
}

/* ---------------- what would change ---------------- */

const added = []
const updated = []
const removed = []
const edited = [] // engine files changed in the app: these block the copy
const appOnly = []

for (const file of templateFiles) {
  const next = merged[file] ?? read(TEMPLATE, file)
  if (!fs.existsSync(path.join(APP, file))) {
    added.push({ file, next })
    continue
  }
  const current = read(APP, file)
  if (current.equals(next)) continue
  if (isEdited[file] ? isEdited[file]() : !pastBlobs.has(blobId(current))) edited.push(file)
  updated.push({ file, next })
}
for (const file of appFiles) {
  if (isProtected(file) || templateFiles.includes(file)) continue
  if (!pastPaths.has(file)) appOnly.push(file)
  else if (pastBlobs.has(blobId(read(APP, file)))) removed.push({ file })
  else edited.push(file)
}

const version = readJson(TEMPLATE, 'engine.json').version
const appVersion = fs.existsSync(path.join(APP, 'engine.json')) ? readJson(APP, 'engine.json').version : null
const section = (title, sign, list) => {
  if (!list.length) return
  console.log(`\n${title} (${list.length})`)
  for (const item of list) console.log(`  ${sign} ${item.file ?? item}`)
}

/** Changelog entries newer than the engine the app has now. */
const newer = (a, b) => a.split('.').map(Number).reduce((order, n, i) => order || n - Number(b.split('.')[i]), 0) > 0
const news = read(TEMPLATE, 'CHANGELOG.md')
  .toString()
  .split(/^(?=## )/m)
  .filter((entry) => /^## \d/.test(entry) && newer(entry.match(/^## ([\d.]+)/)[1], appVersion ?? '1.0.0'))

console.log(`${subject.name} (${path.basename(APP)}): engine ${appVersion ?? 'not recorded'} to ${version}`)
if (news.length) console.log(`\nWhat is new\n\n${news.join('').trim()}`)
section('New files', '+', added)
section('Updated files', '~', updated)
section('Files the engine no longer has', '-', removed)
section('Only in this app, kept', '=', [...appOnly, ...extras.map((e) => `package.json ${e.group}: ${e.name}`)])

const protectedFiles = appFiles.filter(isProtected)
const fingerprint = () => createHash('sha1').update(protectedFiles.map((f) => `${f} ${blobId(read(APP, f))}`).join('\n')).digest('hex')
const before = fingerprint()
console.log(`\nNot touched: ${protectedFiles.length} files in src/subject/ and public/, and the name "${appPkg.name}", description and version ${appPkg.version} in package.json`)

if (edited.length) {
  section('Engine files edited in this app', '!', edited)
  stop('Bring these edits into the template first (or undo them in the app), then run this again.')
}
if (!added.length && !updated.length && !removed.length) {
  console.log('\nNothing to copy. This app already has the current engine.')
  process.exit(0)
}
if (mode === 'preview') {
  console.log(`\nPreview only, nothing was changed. To make these changes: npm run engine:apply ${target}`)
  process.exit(0)
}

/* ---------------- copy ---------------- */

if (git(TEMPLATE, 'status', '--porcelain').trim()) stop('The template has changes that are not committed yet.')
if (git(APP, 'status', '--porcelain').trim()) stop('The app has changes that are not committed yet.')

for (const { file, next } of [...added, ...updated]) {
  if (isProtected(file)) throw new Error(`Refusing to write ${file}`)
  fs.mkdirSync(path.dirname(path.join(APP, file)), { recursive: true })
  fs.writeFileSync(path.join(APP, file), next)
}
for (const { file } of removed) {
  if (isProtected(file)) throw new Error(`Refusing to remove ${file}`)
  fs.rmSync(path.join(APP, file))
}
if (fingerprint() !== before) throw new Error('A file in src/subject/ or public/ changed. Undo with "git checkout ." in the app.')

console.log(`\nDone. ${subject.name} now has engine ${version}. In ${target}, run:`)
console.log(needsInstall ? '  npm install (this app has packages of its own)' : '  npm ci')
console.log('  npm run check\n  npm run build')
