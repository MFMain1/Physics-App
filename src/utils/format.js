import { fraction } from '../sims/draw.js'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** 30Nov2026 */
export function formatDate(ts) {
  const d = new Date(ts)
  return `${String(d.getDate()).padStart(2, '0')}${MONTHS[d.getMonth()]}${d.getFullYear()}`
}

/** 'YYYY-MM-DD' day key to 30Nov2026 */
export function formatDayKey(key) {
  if (!key) return ''
  const [y, m, d] = key.split('-').map(Number)
  return formatDate(new Date(y, m - 1, d).getTime())
}

/** 14:05 */
export function formatTime(ts) {
  const d = new Date(ts)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function formatDuration(sec) {
  if (sec < 60) return `${sec}s`
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s ? `${m}m ${s}s` : `${m}m`
}

export const pct = (x) => `${Math.round((x ?? 0) * 100)}%`

export const pad2 = (n) => String(n).padStart(2, '0')

/** Formats a slider value: 'deg' (90°), 'lambda' (3λ/8), 'fraction' (3/4), or a plain number plus unit. */
export function formatValue(v, format, unit = '') {
  if (format === 'deg') return `${Math.round(v)}°`
  if (format === 'lambda') {
    if (Math.abs(v) < 1e-9) return '0'
    const f = fraction(v, 8)
    if (f === '1') return 'λ'
    if (f.includes('/')) {
      const [n, d] = f.split('/')
      return `${n === '1' ? '' : n}λ/${d}`
    }
    return `${f}λ`
  }
  if (format === 'fraction') return fraction(v)
  const s = Number(v.toFixed(3)).toString()
  return unit ? `${s} ${unit}` : s
}
