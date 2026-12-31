import { useEffect, useRef, useState } from 'react'
import { Download, Upload, ShieldCheck, Shield, Trash, Zap, BookOpen, Target, Flame, Clock, Brain, GraduationCap } from 'lucide-react'
import { phases, phaseMastery } from '../utils/curriculum.js'
import { exportSave, parseSaveFile, replaceSave, resetSave, getStorageEstimate } from '../utils/storage.js'
import { formatDate, formatTime, formatDuration, pct } from '../utils/format.js'
import ConfirmSheet from './ui/ConfirmSheet.jsx'
import { theme } from '../utils/subject.js'

const PHASE_COLORS = theme.phaseColors

function Tile({ icon: Icon, color, label, value }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-ink-800 p-3">
      <div className={`flex items-center gap-1.5 text-xs font-medium ${color}`}>
        <Icon size={14} /> {label}
      </div>
      <div className="mt-1 text-xl font-bold tabular-nums text-white">{value}</div>
    </div>
  )
}

/** Progress and Record tab: history log, accuracy, domain mastery, and backup controls. */
export default function ProgressView({ save, storageStatus, notify }) {
  const history = save.history
  const lessonsCompleted = Object.keys(save.lessons).length
  const graded = history.filter((h) => h.total > 0 && h.type !== 'exam')
  const avgAccuracy = graded.length ? graded.reduce((a, h) => a + h.correct, 0) / graded.reduce((a, h) => a + h.total, 0) : null
  const fileRef = useRef(null)
  const [pending, setPending] = useState(null) // parsed import awaiting confirmation
  const [confirmReset, setConfirmReset] = useState(false)
  const [estimate, setEstimate] = useState(null)

  useEffect(() => {
    getStorageEstimate().then(setEstimate)
  }, [save.updatedAt])

  const doExport = async () => {
    try {
      const r = await exportSave()
      if (r.method !== 'cancelled') notify(`Saved ${r.filename}`)
    } catch (err) {
      notify(err.message || 'Export failed', 'warn')
    }
  }

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setPending(await parseSaveFile(file))
    } catch (err) {
      notify(err.message, 'warn')
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-8">
      <div className="pt-3">
        <h1 className="text-2xl font-bold tracking-tight text-white">Progress and Record</h1>
        <p className="text-xs text-slate-400">Everything is stored on this device only</p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Tile icon={Zap} color="text-amber-300" label="Total XP" value={save.profile.xp} />
        <Tile icon={BookOpen} color="text-emerald-300" label="Lessons completed" value={lessonsCompleted} />
        <Tile icon={Target} color="text-accent-300" label="First-try accuracy" value={avgAccuracy == null ? '–' : pct(avgAccuracy)} />
        <Tile icon={Flame} color="text-orange-300" label="Best streak" value={`${save.profile.streak.best} d`} />
      </div>

      <section className="mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Domain mastery</h2>
        <div className="mt-2 space-y-3 rounded-2xl border border-white/5 bg-ink-800 p-4">
          {phases.map((ph, i) => {
            const pm = phaseMastery(save, ph)
            return (
              <div key={ph.id}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="text-slate-200">
                    <span className="font-semibold" style={{ color: PHASE_COLORS[i % PHASE_COLORS.length] }}>
                      P{ph.number}
                    </span>{' '}
                    {ph.title}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-slate-400">{pm.available ? pct(pm.mastery) : 'soon'}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-600">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pm.mastery * 100}%`, background: PHASE_COLORS[i % PHASE_COLORS.length] }} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">History · newest first</h2>
        {history.length === 0 ? (
          <p className="mt-2 rounded-2xl bg-ink-800 p-4 text-sm text-slate-400">Completed lessons and reviews will be logged here with date, time and accuracy.</p>
        ) : (
          <ol className="mt-2 space-y-2">
            {[...history].reverse().map((h) => (
              <li key={h.id} className="flex items-center gap-3 rounded-2xl bg-ink-800 p-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    h.type === 'review' ? 'bg-violet-400/15 text-violet-300' : h.type === 'exam' ? 'bg-amber-400/15 text-amber-300' : 'bg-accent-400/15 text-accent-300'
                  }`}
                >
                  {h.type === 'review' ? <Brain size={18} /> : h.type === 'exam' ? <GraduationCap size={18} /> : <BookOpen size={18} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-white">{h.title}</div>
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <Clock size={11} /> {formatDate(h.completedAt)} · {formatTime(h.completedAt)} · {formatDuration(h.durationSec)}
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-sm font-bold tabular-nums ${h.accuracy >= 0.8 ? 'text-emerald-300' : 'text-accent-200'}`}>
                    {pct(h.accuracy)}
                    {h.type === 'exam' && <span className="ml-1 text-[11px] font-semibold">{h.passed ? 'pass' : 'retry'}</span>}
                  </div>
                  <div className="text-[11px] tabular-nums text-amber-200">+{h.xp} XP</div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Backup and settings</h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={doExport}
            className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-accent-400 text-sm font-semibold text-ink-950 active:scale-[0.98]"
          >
            <Download size={18} /> Export Save (.json)
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-ink-700 text-sm font-semibold text-white active:scale-[0.98]"
          >
            <Upload size={18} /> Import Save (.json)
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} />
        </div>

        <div className="mt-3 space-y-2 rounded-2xl bg-ink-800 p-4 text-xs leading-relaxed text-slate-400">
          <div className="flex items-start gap-2">
            {storageStatus.persisted ? <ShieldCheck size={16} className="shrink-0 text-emerald-300" /> : <Shield size={16} className="shrink-0 text-amber-300" />}
            <span>
              {storageStatus.persisted
                ? 'Persistent storage granted: the browser will not clear your progress to free space.'
                : storageStatus.persistSupported
                  ? 'Persistent storage not granted yet. Add the app to your Home Screen and export a backup now and then.'
                  : 'This browser cannot promise persistent storage. Export a backup now and then.'}
            </span>
          </div>
          {storageStatus.error && <p className="text-amber-300">{storageStatus.error}</p>}
          <p>
            {Object.keys(save.srs).length} review cards · {history.length} sessions logged
            {estimate ? ` · ${(estimate.usage / 1024 / 1024).toFixed(1)} MB used on this device` : ''}
          </p>
          <p>
            Version {__APP_VERSION__} · engine {__ENGINE_VERSION__} · built {__BUILD_DATE__} · save started {formatDate(save.createdAt)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-red-400/30 text-sm font-semibold text-red-300 active:bg-red-400/10"
        >
          <Trash size={16} /> Reset all progress
        </button>
      </section>

      {pending && (
        <ConfirmSheet
          title="Replace progress with this save?"
          body={`The file holds ${pending.summary.xp} XP, ${pending.summary.lessonsCompleted} completed lessons and ${pending.summary.sessions} logged sessions, exported ${formatDate(pending.summary.exportedAt)}. Your current progress on this device will be replaced.`}
          confirmLabel="Import and replace"
          onCancel={() => setPending(null)}
          onConfirm={async () => {
            await replaceSave(pending.save)
            setPending(null)
            notify('Save imported')
          }}
        />
      )}
      {confirmReset && (
        <ConfirmSheet
          title="Reset all progress?"
          body="This deletes XP, streak, history, review cards and the resume point on this device. Export a backup first if you might want it back."
          confirmLabel="Reset everything"
          danger
          onCancel={() => setConfirmReset(false)}
          onConfirm={async () => {
            await resetSave()
            setConfirmReset(false)
            notify('Progress reset')
          }}
        />
      )}
    </div>
  )
}
