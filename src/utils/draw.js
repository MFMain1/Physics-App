/**
 * Shared canvas helpers for simulation models.
 * All coordinates are CSS pixels; SimCanvas already scales the context for the screen's pixel ratio.
 */

import { theme } from './subject.js'

/**
 * Canvas palette. A subject can restyle any entry with theme.simColors in src/subject/config.js;
 * the canvas background defaults to theme.background.
 */
export const COLORS = {
  bg: theme.background ?? '#0b1020',
  panel: 'rgba(19, 26, 51, 0.92)',
  grid: 'rgba(148, 163, 184, 0.10)',
  gridMajor: 'rgba(148, 163, 184, 0.22)',
  axis: 'rgba(203, 213, 225, 0.55)',
  text: '#e2e8f0',
  muted: '#94a3b8',
  faint: '#64748b',
  cyan: '#22d3ee',
  amber: '#fbbf24',
  pink: '#f472b6',
  lime: '#a3e635',
  violet: '#a78bfa',
  red: '#f87171',
  green: '#4ade80',
  ...(theme.simColors ?? {}),
}

export const FONT_STACK = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif'
export const font = (size = 13, weight = 500) => `${weight} ${size}px ${FONT_STACK}`

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
export const snapTo = (v, step) => (step ? Math.round(v / step) * step : v)
export const DEG = Math.PI / 180

/** Wraps degrees into [0, 360). */
export const wrapDeg = (d) => ((d % 360) + 360) % 360

/**
 * Maps a world rectangle (bounds = [xMin, xMax, yMin, yMax], y up) into a pixel rectangle.
 * equal = true keeps one scale for both axes (needed for vectors and circles).
 */
export function createFrame(rect, bounds, equal = true) {
  const [xMin, xMax, yMin, yMax] = bounds
  let sx = rect.w / (xMax - xMin)
  let sy = rect.h / (yMax - yMin)
  if (equal) sx = sy = Math.min(sx, sy)
  const ox = rect.x + (rect.w - (xMax - xMin) * sx) / 2
  const oy = rect.y + (rect.h - (yMax - yMin) * sy) / 2
  return {
    bounds,
    sx,
    sy,
    left: ox,
    top: oy,
    right: ox + (xMax - xMin) * sx,
    bottom: oy + (yMax - yMin) * sy,
    X: (x) => ox + (x - xMin) * sx,
    Y: (y) => oy + (yMax - y) * sy,
    toWorld: (px, py) => [xMin + (px - ox) / sx, yMax - (py - oy) / sy],
  }
}

export function clear(ctx, w, h) {
  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, w, h)
}

export function clipFrame(ctx, f) {
  ctx.beginPath()
  ctx.rect(f.left, f.top, f.right - f.left, f.bottom - f.top)
  ctx.clip()
}

/** Grid lines every `step` world units; every `majorEvery`-th line drawn brighter. */
export function grid(ctx, f, step = 1, majorEvery = 0) {
  const [xMin, xMax, yMin, yMax] = f.bounds
  ctx.lineWidth = 1
  const start = (lo) => Math.ceil(lo / step - 1e-9) * step
  for (let x = start(xMin); x <= xMax + 1e-9; x += step) {
    const major = majorEvery && Math.abs(Math.round(x / step) % majorEvery) === 0
    ctx.strokeStyle = major ? COLORS.gridMajor : COLORS.grid
    const px = Math.round(f.X(x)) + 0.5
    ctx.beginPath()
    ctx.moveTo(px, f.top)
    ctx.lineTo(px, f.bottom)
    ctx.stroke()
  }
  for (let y = start(yMin); y <= yMax + 1e-9; y += step) {
    const major = majorEvery && Math.abs(Math.round(y / step) % majorEvery) === 0
    ctx.strokeStyle = major ? COLORS.gridMajor : COLORS.grid
    const py = Math.round(f.Y(y)) + 0.5
    ctx.beginPath()
    ctx.moveTo(f.left, py)
    ctx.lineTo(f.right, py)
    ctx.stroke()
  }
}

/** x and y axes through the origin (or the frame edge when the origin is off screen). */
export function axes(ctx, f, { color = COLORS.axis, width = 1.5 } = {}) {
  const [xMin, xMax, yMin, yMax] = f.bounds
  const y0 = clamp(0, yMin, yMax)
  const x0 = clamp(0, xMin, xMax)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(f.left, f.Y(y0))
  ctx.lineTo(f.right, f.Y(y0))
  ctx.moveTo(f.X(x0), f.top)
  ctx.lineTo(f.X(x0), f.bottom)
  ctx.stroke()
}

/** Arrow from (x1, y1) to (x2, y2) in pixels. */
export function arrow(ctx, x1, y1, x2, y2, { color = COLORS.cyan, width = 3, head = 11, dash = null, alpha = 1 } = {}) {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy)
  if (len < 0.5) return
  const ux = dx / len
  const uy = dy / len
  const h = Math.min(head, len * 0.6)
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  if (dash) ctx.setLineDash(dash)
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2 - ux * h * 0.8, y2 - uy * h * 0.8)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.moveTo(x2, y2)
  ctx.lineTo(x2 - ux * h - uy * h * 0.55, y2 - uy * h + ux * h * 0.55)
  ctx.lineTo(x2 - ux * h + uy * h * 0.55, y2 - uy * h - ux * h * 0.55)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

export function line(ctx, x1, y1, x2, y2, { color = COLORS.axis, width = 1.5, dash = null, alpha = 1 } = {}) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = width
  if (dash) ctx.setLineDash(dash)
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.restore()
}

export function dot(ctx, x, y, r, color, alpha = 1) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function circle(ctx, x, y, r, { color = COLORS.axis, width = 1.5, dash = null, alpha = 1 } = {}) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = width
  if (dash) ctx.setLineDash(dash)
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

/** A draggable tip: solid center plus a soft halo so it reads as "touch me". */
export function handle(ctx, x, y, color, active = false) {
  dot(ctx, x, y, active ? 16 : 13, color, 0.18)
  dot(ctx, x, y, 6.5, color)
  circle(ctx, x, y, 6.5, { color: COLORS.bg, width: 2 })
}

export function text(ctx, str, x, y, { size = 13, weight = 500, color = COLORS.text, align = 'left', baseline = 'middle', alpha = 1 } = {}) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.font = font(size, weight)
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = baseline
  ctx.fillText(str, x, y)
  ctx.restore()
}

/**
 * One line of colored segments on a dark pill, e.g.
 * readout(ctx, 12, 10, [['x = ', COLORS.muted], ['4.0 m', COLORS.cyan]])
 * align: 'left' | 'right' | 'center' relative to x. Returns the pill width.
 */
export function readout(ctx, x, y, segments, { size = 13, align = 'left', pad = 8, height = 26 } = {}) {
  ctx.save()
  ctx.font = font(size, 600)
  const widths = segments.map(([s]) => ctx.measureText(s).width)
  const total = widths.reduce((a, b) => a + b, 0) + pad * 2
  const left = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x
  ctx.fillStyle = COLORS.panel
  roundRect(ctx, left, y, total, height, 8)
  ctx.fill()
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  let cx = left + pad
  segments.forEach(([s, c], i) => {
    ctx.fillStyle = c ?? COLORS.text
    ctx.fillText(s, cx, y + height / 2 + 0.5)
    cx += widths[i]
  })
  ctx.restore()
  return total
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

/** Vertical probability style bar, value 0..max, label under it. */
export function bar(ctx, x, yBottom, width, heightMax, value, max, color, { label, valueText, labelColor = COLORS.muted, labelSize = 12 } = {}) {
  ctx.save()
  ctx.fillStyle = 'rgba(148, 163, 184, 0.12)'
  roundRect(ctx, x, yBottom - heightMax, width, heightMax, 6)
  ctx.fill()
  const hgt = max > 0 ? clamp(value / max, 0, 1) * heightMax : 0
  if (hgt > 0.5) {
    ctx.fillStyle = color
    roundRect(ctx, x, yBottom - hgt, width, hgt, 6)
    ctx.fill()
  }
  ctx.restore()
  if (valueText) text(ctx, valueText, x + width / 2, yBottom - heightMax - 12, { align: 'center', size: 13, weight: 700, color })
  if (label) text(ctx, label, x + width / 2, yBottom + 14, { align: 'center', size: labelSize, weight: 600, color: labelColor })
}

/** Rounds to `digits` decimals, drops trailing zeros, never prints -0. */
export function nice(v, digits = 2) {
  if (!Number.isFinite(v)) return '?'
  const r = Number(v.toFixed(digits))
  return String(Object.is(r, -0) ? 0 : r)
}

export function signed(v, digits = 1) {
  const r = Number(v.toFixed(digits))
  if (r === 0) return (0).toFixed(digits)
  return (r > 0 ? '+' : '') + r.toFixed(digits)
}

/** Exact small fraction for values like 0.25 or 0.75, else a rounded decimal. */
export function fraction(v, maxDen = 12) {
  if (Math.abs(v) < 1e-9) return '0'
  if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v))
  for (let d = 2; d <= maxDen; d++) {
    const n = Math.round(v * d)
    if (Math.abs(v - n / d) < 1e-9) return `${n}/${d}`
  }
  return nice(v, 2)
}

/** Exact forms of cos/sin for multiples of 30 and 45 degrees. */
export function trigExact(deg, fn) {
  const d = wrapDeg(Math.round(deg))
  const val = fn === 'cos' ? Math.cos(d * DEG) : Math.sin(d * DEG)
  const table = [
    [0, '0'],
    [0.5, '1/2'],
    [Math.SQRT1_2, '1/√2'],
    [Math.sqrt(3) / 2, '√3/2'],
    [1, '1'],
  ]
  for (const [x, s] of table) {
    if (Math.abs(Math.abs(val) - x) < 1e-9) return (val < 0 && x !== 0 ? '-' : '') + s
  }
  return nice(val, 2)
}
