/**
 * storage.js: all local persistence for the app.
 *
 *  - One save object in IndexedDB (idb-keyval, a database named after "id" in src/subject/config.js,
 *    so subject apps on the same site never share a save).
 *  - navigator.storage.persist() on boot so iOS Safari does not evict progress.
 *  - Total XP, daily streak, timestamped lesson history log.
 *  - SM-2 spaced repetition card per question.
 *  - Exact session pointer { moduleId, lessonId, questionIndex, queue, ... } for "Resume Lesson".
 *  - Module and phase exam records (attempts, best score, first pass).
 *  - JSON export / import for backups.
 *
 * React reads it through subscribe() + getSnapshot() with useSyncExternalStore.
 * Every change makes a new immutable snapshot, updates the UI at once, then writes to
 * IndexedDB through a serialized queue so writes can never land out of order.
 */
import { createStore, get, set } from 'idb-keyval'
import { formatDate } from './format.js'
import { subject } from './subject.js'

export const SCHEMA_VERSION = 1
const APP_ID = subject.id
const DB_NAME = subject.id
const STORE_NAME = 'kv'
const SAVE_KEY = 'save'
const HISTORY_LIMIT = 2000
const DAY_MS = 86_400_000

let idbStore = null
let save = null
let status = {
  ready: false,
  persisted: null, // true once the browser promises not to evict our data
  persistSupported: true,
  error: null,
}
let snapshot = { save, status }
let initPromise = null
let writeChain = Promise.resolve()
const listeners = new Set()

/* ------------------------------------------------------------------ */
/* Subscription (for React's useSyncExternalStore)                     */
/* ------------------------------------------------------------------ */

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSnapshot() {
  return snapshot
}

function emit() {
  snapshot = { save, status }
  listeners.forEach((l) => l())
}

function setStatus(patch) {
  status = { ...status, ...patch }
  emit()
}

/* ------------------------------------------------------------------ */
/* Calendar days (local time, DST safe)                                */
/* ------------------------------------------------------------------ */

/** Local calendar day as 'YYYY-MM-DD'. */
export function dayKey(ts = Date.now()) {
  const d = new Date(ts)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

function dayIndex(key) {
  const [y, m, d] = key.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS)
}

/** Whole days from day key a to day key b (b later gives a positive number). */
export function daysBetween(a, b) {
  return dayIndex(b) - dayIndex(a)
}

export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + n).getTime())
}

/* ------------------------------------------------------------------ */
/* Save shape and migration                                            */
/* ------------------------------------------------------------------ */

export function createDefaultSave(now = Date.now()) {
  return {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    profile: {
      xp: 0,
      streak: { current: 0, best: 0, lastActiveDay: null },
    },
    // "moduleId/lessonId" -> { completions, bestAccuracy, lastAccuracy, firstCompletedAt, lastCompletedAt }
    lessons: {},
    // questionId -> SM-2 card { moduleId, lessonId, ef, reps, interval, lapses, due, lastReviewed, lastQuality, reviews }
    srs: {},
    // oldest first: { id, type, moduleId, lessonId, title, startedAt, completedAt, durationSec, accuracy, correct, total, retries, xp }
    history: [],
    // examId -> { attempts, bestScore, lastScore, passedAt, lastTakenAt }
    exams: {},
    // exact resume pointer, or null when no lesson, review or exam is in progress
    session: null,
    settings: {},
  }
}

const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v, fallback) => (Number.isFinite(Number(v)) ? Number(v) : fallback)

/** Accepts any older or partial save and returns one in the current shape. */
export function migrate(raw) {
  if (!isObj(raw)) throw new Error('The save data is empty or damaged.')
  const version = num(raw.schemaVersion, 0)
  if (version > SCHEMA_VERSION) {
    throw new Error('This save was made by a newer version of the app. Open the app online once to update, then import again.')
  }
  const base = createDefaultSave(num(raw.createdAt, Date.now()))
  const profile = isObj(raw.profile) ? raw.profile : {}
  const streak = isObj(profile.streak) ? profile.streak : {}
  return {
    ...base,
    updatedAt: num(raw.updatedAt, base.updatedAt),
    profile: {
      xp: Math.max(0, num(profile.xp, 0)),
      streak: {
        current: Math.max(0, num(streak.current, 0)),
        best: Math.max(0, num(streak.best, 0)),
        lastActiveDay: typeof streak.lastActiveDay === 'string' ? streak.lastActiveDay : null,
      },
    },
    lessons: isObj(raw.lessons) ? raw.lessons : {},
    srs: isObj(raw.srs) ? raw.srs : {},
    exams: isObj(raw.exams) ? raw.exams : {},
    history: Array.isArray(raw.history) ? raw.history.filter(isObj) : [],
    session: isObj(raw.session) && Array.isArray(raw.session.queue) ? raw.session : null,
    settings: isObj(raw.settings) ? raw.settings : {},
  }
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

/** Opens IndexedDB, loads the save, and requests persistent storage. Safe to call twice. */
export function initStorage() {
  if (initPromise) return initPromise
  initPromise = (async () => {
    requestPersistentStorage()
    try {
      idbStore = createStore(DB_NAME, STORE_NAME)
      const raw = await get(SAVE_KEY, idbStore)
      save = raw ? migrate(raw) : createDefaultSave()
      if (!raw) await set(SAVE_KEY, save, idbStore)
    } catch (err) {
      console.error('[storage] IndexedDB unavailable', err)
      idbStore = null
      save = save ?? createDefaultSave()
      status = { ...status, error: 'Local storage is unavailable, so progress will not be kept after you close the app.' }
    }
    setStatus({ ready: true })
    // iOS can suspend a Home Screen app without warning; make sure pending writes land first.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush()
    })
  })()
  return initPromise
}

/** Asks the browser to exempt our IndexedDB data from automatic eviction. */
export async function requestPersistentStorage() {
  const sm = typeof navigator !== 'undefined' ? navigator.storage : undefined
  if (!sm?.persist) {
    setStatus({ persistSupported: false, persisted: false })
    return false
  }
  try {
    let persisted = sm.persisted ? await sm.persisted() : false
    if (!persisted) persisted = await sm.persist()
    setStatus({ persistSupported: true, persisted })
    return persisted
  } catch (err) {
    console.warn('[storage] persist() failed', err)
    setStatus({ persistSupported: true, persisted: false })
    return false
  }
}

export async function getStorageEstimate() {
  try {
    const est = await navigator.storage?.estimate?.()
    return est ? { usage: est.usage ?? 0, quota: est.quota ?? 0 } : null
  } catch {
    return null
  }
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */
/* ------------------------------------------------------------------ */

function persist(snapshotToWrite) {
  if (!idbStore) return writeChain
  writeChain = writeChain
    .then(() => set(SAVE_KEY, snapshotToWrite, idbStore))
    .catch((err) => {
      console.error('[storage] write failed', err)
      setStatus({ error: 'The last change could not be written to this device. Export a backup to be safe.' })
    })
  return writeChain
}

/** Resolves when every queued write has reached IndexedDB. */
export function flush() {
  return writeChain
}

/** Copies the save, lets `mutator` edit the copy, then publishes and stores it. */
function commit(mutator) {
  if (!save) throw new Error('Storage is not ready yet.')
  const draft = structuredClone(save)
  const result = mutator(draft)
  draft.updatedAt = Date.now()
  save = draft
  emit()
  persist(save)
  return result
}

/* ------------------------------------------------------------------ */
/* SM-2 spaced repetition                                              */
/* ------------------------------------------------------------------ */

/**
 * Classic SM-2 (Wozniak, 1987).
 * quality 0..5: 5 = instant and correct, 4 = correct, 3 = correct with effort, below 3 = missed.
 * A miss resets the repetition count so the card comes back tomorrow.
 * The ease factor (ef) grows with easy answers and shrinks with hard ones, floored at 1.3.
 */
export function sm2(card, quality, today = dayKey()) {
  const q = Math.max(0, Math.min(5, Math.round(quality)))
  let ef = num(card?.ef, 2.5)
  let reps = num(card?.reps, 0)
  let interval = num(card?.interval, 0)
  let lapses = num(card?.lapses, 0)

  if (q >= 3) {
    interval = reps === 0 ? 1 : reps === 1 ? 6 : Math.round(interval * ef)
    reps += 1
  } else {
    reps = 0
    interval = 1
    lapses += 1
  }
  ef = Math.max(1.3, ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))

  return {
    ...card,
    ef: Math.round(ef * 100) / 100,
    reps,
    interval,
    lapses,
    due: addDays(today, interval),
    lastReviewed: today,
    lastQuality: q,
    reviews: num(card?.reviews, 0) + 1,
  }
}

/**
 * The card after one more answer. SM-2 spaces reviews by days, so a second right answer on the
 * same day (repeating a lesson) leaves the schedule alone. A miss always counts.
 */
export function reviewCard(card, quality, today = dayKey()) {
  if (card?.lastReviewed === today && quality >= 3) return card
  return sm2(card, quality, today)
}

/** Turns one question's result into an SM-2 quality grade. */
export function qualityFor({ firstTry, seconds }) {
  if (!firstTry) return 2
  return seconds != null && seconds <= 10 ? 5 : 4
}

/**
 * The card lists below take isKnown(questionId): is the question still in the app? Cards of
 * questions that an update removed stay in the save, but are never due and never fill a review.
 */
const cardsOf = (s, isKnown) => Object.entries(s?.srs ?? {}).filter(([id, c]) => c.due && isKnown(id))

export function getDueQuestionIds(s, isKnown, today = dayKey(), limit = 15) {
  return cardsOf(s, isKnown)
    .filter(([, c]) => c.due <= today)
    .sort((a, b) => a[1].due.localeCompare(b[1].due) || a[1].ef - b[1].ef)
    .slice(0, limit)
    .map(([id]) => id)
}

export function countDue(s, isKnown, today = dayKey()) {
  return cardsOf(s, isKnown).filter(([, c]) => c.due <= today).length
}

/** The next day (after today) on which at least one card is due, or null. */
export function nextDueDay(s, isKnown, today = dayKey()) {
  const future = cardsOf(s, isKnown)
    .map(([, c]) => c.due)
    .filter((d) => d > today)
    .sort()
  return future[0] ?? null
}

/* ------------------------------------------------------------------ */
/* Streak                                                              */
/* ------------------------------------------------------------------ */

function touchStreak(profile, today) {
  const st = profile.streak
  if (st.lastActiveDay === today) return
  st.current = st.lastActiveDay && daysBetween(st.lastActiveDay, today) === 1 ? st.current + 1 : 1
  st.best = Math.max(st.best, st.current)
  st.lastActiveDay = today
}

/** Streak as it stands today: it survives until the end of the day after the last session. */
export function currentStreak(s, today = dayKey()) {
  const st = s?.profile?.streak
  if (!st?.lastActiveDay) return 0
  return daysBetween(st.lastActiveDay, today) <= 1 ? st.current : 0
}

export function practicedToday(s, today = dayKey()) {
  return s?.profile?.streak?.lastActiveDay === today
}

/* ------------------------------------------------------------------ */
/* Lessons, session pointer, history                                   */
/* ------------------------------------------------------------------ */

export const lessonKey = (moduleId, lessonId) => `${moduleId}/${lessonId}`

export function getLessonRecord(s, moduleId, lessonId) {
  return s?.lessons?.[lessonKey(moduleId, lessonId)] ?? null
}

/**
 * Saves the exact place in the current lesson. Called after every answer and every
 * "Continue", so closing the app mid-question resumes on that same question.
 * pointer: { mode, moduleId, lessonId, questionIndex, queue, results, xp, startedAt, elapsedMs, title }
 */
export function saveSessionPointer(pointer) {
  commit((s) => {
    s.session = { ...pointer, updatedAt: Date.now() }
  })
}

export function clearSessionPointer() {
  if (!save?.session) return
  commit((s) => {
    s.session = null
  })
}

/**
 * Records a finished lesson or review in one atomic write:
 * SM-2 cards, lesson best score, XP, streak, history entry, and clears the session pointer.
 * results: [{ questionId, moduleId, lessonId, firstTry, seconds }] for graded questions only.
 */
export function recordSessionComplete({ mode, moduleId, lessonId, title, startedAt, durationSec, results, xp }) {
  return commit((s) => {
    const now = Date.now()
    const today = dayKey(now)
    const correct = results.filter((r) => r.firstTry).length
    const accuracy = results.length ? correct / results.length : 1

    for (const r of results) {
      const prev = s.srs[r.questionId]
      s.srs[r.questionId] = { moduleId: r.moduleId, lessonId: r.lessonId, ...reviewCard(prev, qualityFor(r), today) }
    }

    if (mode === 'lesson') {
      const key = lessonKey(moduleId, lessonId)
      const prev = s.lessons[key]
      s.lessons[key] = {
        completions: (prev?.completions ?? 0) + 1,
        bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
        lastAccuracy: accuracy,
        firstCompletedAt: prev?.firstCompletedAt ?? now,
        lastCompletedAt: now,
      }
    }

    s.profile.xp += xp
    touchStreak(s.profile, today)

    const entry = {
      id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      type: mode,
      moduleId,
      lessonId,
      title,
      startedAt,
      completedAt: now,
      durationSec: Math.max(1, Math.round(durationSec ?? (now - startedAt) / 1000)),
      accuracy,
      correct,
      total: results.length,
      retries: results.length - correct,
      xp,
    }
    s.history.push(entry)
    if (s.history.length > HISTORY_LIMIT) s.history.splice(0, s.history.length - HISTORY_LIMIT)
    s.session = null
    return { entry, streak: s.profile.streak.current, totalXp: s.profile.xp }
  })
}

/**
 * Records a finished module or phase exam in one atomic write: exam record (attempts, best
 * score, first pass), XP, streak and a history entry. Exam questions do not get SM-2 cards.
 * score is 0..1 across every graded part; correct and total count whole questions.
 */
export function recordExamComplete({ examId, title, startedAt, durationSec, score, passed, correct, total, xp }) {
  return commit((s) => {
    const now = Date.now()
    const today = dayKey(now)
    const prev = s.exams[examId]
    s.exams[examId] = {
      attempts: (prev?.attempts ?? 0) + 1,
      bestScore: Math.max(prev?.bestScore ?? 0, score),
      lastScore: score,
      passedAt: prev?.passedAt ?? (passed ? now : null),
      lastTakenAt: now,
    }
    s.profile.xp += xp
    touchStreak(s.profile, today)
    const entry = {
      id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      type: 'exam',
      moduleId: examId,
      lessonId: null,
      title,
      startedAt,
      completedAt: now,
      durationSec: Math.max(1, Math.round(durationSec ?? (now - startedAt) / 1000)),
      accuracy: score,
      correct,
      total,
      retries: 0,
      xp,
      passed,
    }
    s.history.push(entry)
    if (s.history.length > HISTORY_LIMIT) s.history.splice(0, s.history.length - HISTORY_LIMIT)
    s.session = null
    return { entry, streak: s.profile.streak.current, totalXp: s.profile.xp, record: s.exams[examId] }
  })
}

/* ------------------------------------------------------------------ */
/* Backup: export / import / reset                                     */
/* ------------------------------------------------------------------ */

/** Exports the save as a .json file: Share sheet on iPhone ("Save to Files"), download on desktop. */
export async function exportSave() {
  if (!save) throw new Error('Storage is not ready yet.')
  await flush()
  const data = JSON.stringify({ ...save, exportedAt: Date.now() }, null, 2)
  const filename = `${APP_ID}-save-${formatDate(Date.now())}.json`
  const file = new File([data], filename, { type: 'application/json' })

  const touchDevice = window.matchMedia?.('(pointer: coarse)').matches
  if (touchDevice && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `${subject.name} save` })
      return { method: 'share', filename }
    } catch (err) {
      if (err?.name === 'AbortError') return { method: 'cancelled', filename }
      // Share failed for another reason: fall back to a normal download below.
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
  return { method: 'download', filename }
}

/** Reads and validates a save file without applying it, so the UI can confirm first. */
export async function parseSaveFile(file) {
  let raw
  try {
    raw = JSON.parse(await file.text())
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  if (!isObj(raw) || raw.app !== APP_ID) throw new Error(`That file is not a ${subject.name} save.`)
  const parsed = migrate(raw)
  return {
    save: parsed,
    summary: {
      xp: parsed.profile.xp,
      lessonsCompleted: Object.keys(parsed.lessons).length,
      sessions: parsed.history.length,
      cards: Object.keys(parsed.srs).length,
      exportedAt: num(raw.exportedAt, parsed.updatedAt),
    },
  }
}

/** Replaces all progress with an imported save. */
export function replaceSave(next) {
  save = migrate(next)
  save.updatedAt = Date.now()
  emit()
  return persist(save)
}

/** Wipes all progress on this device. */
export function resetSave() {
  save = createDefaultSave()
  emit()
  return persist(save)
}
