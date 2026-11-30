import { Delete } from 'lucide-react'

const KEYS = ['7', '8', '9', 'back', '4', '5', '6', '/', '1', '2', '3', '-', '0', '.', 'clear']

/**
 * In-app number pad for mental math answers. Using our own keys (not the iOS keyboard) keeps the
 * layout still, keeps the Check button in the thumb zone, and allows fractions like 3/4.
 */
export default function Keypad({ value, onChange, disabled }) {
  const press = (k) => {
    if (disabled) return
    if (k === 'back') return onChange(value.slice(0, -1))
    if (k === 'clear') return onChange('')
    if (k === '-') return onChange(value.startsWith('-') ? value.slice(1) : `-${value}`)
    if (k === '/' && (value.includes('/') || value === '' || value === '-')) return
    if (k === '.' && /\.\d*$/.test(value.split('/').pop())) return
    if (value.length >= 10) return
    onChange(value + k)
  }

  return (
    <div className="grid grid-cols-4 gap-2">
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          disabled={disabled}
          onClick={() => press(k)}
          aria-label={k === 'back' ? 'Delete' : k === 'clear' ? 'Clear' : k === '-' ? 'Plus or minus' : k}
          className={`flex min-h-12 items-center justify-center rounded-xl text-xl font-semibold tabular-nums active:scale-95 disabled:opacity-40 ${
            k === 'clear' ? 'col-span-2 bg-ink-700 text-base text-slate-300' : /\d/.test(k) ? 'bg-ink-800 text-slate-100' : 'bg-ink-700 text-cyan-200'
          }`}
        >
          {k === 'back' ? <Delete size={22} /> : k === 'clear' ? 'Clear' : k === '-' ? '±' : k}
        </button>
      ))}
    </div>
  )
}
