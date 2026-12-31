import { CircleX, Delete } from 'lucide-react'

const KEYS = ['7', '8', '9', 'back', '4', '5', '6', '/', '1', '2', '3', '-', '0', '.']

/** The number typed so far, with its unit. tone colors it once it is checked; onClear shows the clear button. */
export function AnswerLine({ value, unit, placeholder, tone = 'border-white/10 text-white', onClear = null }) {
  return (
    <div className={`flex min-h-12 items-center gap-2 rounded-2xl border pl-4 pr-1 text-2xl font-semibold tabular-nums ${tone}`}>
      <span className={`flex-1 ${value ? '' : 'text-base font-normal text-slate-500'}`} aria-live="polite">
        {value || placeholder}
      </span>
      {unit && <span className="pr-2 text-base font-medium text-slate-400">{unit}</span>}
      {onClear && value && (
        <button type="button" onClick={onClear} aria-label="Clear" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-400 active:bg-white/10">
          <CircleX size={20} />
        </button>
      )}
    </div>
  )
}

/**
 * In-app number pad for mental math answers, pinned at the bottom of the screen (StepFrame "pad")
 * so every key and the check button are in reach without scrolling. Using our own keys (not the
 * iOS keyboard) keeps the layout still and allows fractions like 3/4.
 */
export default function Keypad({ value, onChange, unit, placeholder, tone, checkLabel = 'Check', ready, onCheck }) {
  const press = (k) => {
    if (k === 'back') return onChange(value.slice(0, -1))
    if (k === '-') return onChange(value.startsWith('-') ? value.slice(1) : `-${value}`)
    if (k === '/' && (value.includes('/') || value === '' || value === '-')) return
    if (k === '.' && /\.\d*$/.test(value.split('/').pop())) return
    if (value.length >= 10) return
    onChange(value + k)
  }

  return (
    <>
      <AnswerLine value={value} unit={unit} placeholder={placeholder} tone={tone} onClear={() => onChange('')} />
      <div className="mt-2 grid grid-cols-4 gap-2">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => press(k)}
            aria-label={k === 'back' ? 'Delete' : k === '-' ? 'Plus or minus' : k}
            className={`flex min-h-12 items-center justify-center rounded-xl text-xl font-semibold tabular-nums active:scale-95 ${/\d/.test(k) ? 'bg-ink-800 text-slate-100' : 'bg-ink-700 text-accent-200'}`}
          >
            {k === 'back' ? <Delete size={22} /> : k === '-' ? '±' : k}
          </button>
        ))}
        <button
          type="button"
          onClick={onCheck}
          disabled={!ready}
          className="col-span-2 flex min-h-12 items-center justify-center rounded-xl bg-accent-400 text-base font-semibold text-ink-950 active:scale-[0.98] disabled:opacity-40"
        >
          {checkLabel}
        </button>
      </div>
    </>
  )
}
