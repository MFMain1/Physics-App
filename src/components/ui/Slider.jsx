import { useRef } from 'react'
import { formatValue } from '../../utils/format.js'

/**
 * Touch-first slider: 48px tall hit area, Pointer Events with capture, touch-action: none
 * so a horizontal drag never scrolls the lesson. Arrow keys work too.
 */
export default function Slider({ label, value, min, max, step = 1, onChange, format, unit }) {
  const trackRef = useRef(null)
  const dragging = useRef(false)
  const t = max > min ? (value - min) / (max - min) : 0

  const commit = (raw) => {
    const snapped = Math.round((raw - min) / step) * step + min
    const v = Math.min(max, Math.max(min, Number(snapped.toFixed(6))))
    if (v !== value) onChange(v)
  }

  const fromClientX = (clientX) => {
    const r = trackRef.current.getBoundingClientRect()
    const frac = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    commit(min + frac * (max - min))
  }

  return (
    <div className="rounded-xl bg-ink-800 px-4 pt-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-400">{label}</span>
        <span className="font-semibold tabular-nums text-accent-200">{formatValue(value, format, unit)}</span>
      </div>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={formatValue(value, format, unit)}
        className="relative h-12 cursor-pointer outline-none"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          fromClientX(e.clientX)
        }}
        onPointerMove={(e) => dragging.current && fromClientX(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') commit(value + step)
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') commit(value - step)
        }}
      >
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-ink-600" />
        <div className="absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-accent-400" style={{ width: `${t * 100}%` }} />
        <div
          className="absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent-300 bg-white shadow-lg shadow-black/40"
          style={{ left: `${t * 100}%` }}
        />
      </div>
    </div>
  )
}
