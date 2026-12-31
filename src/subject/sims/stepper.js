/**
 * stepper: predicting the future one time step at a time (Euler's method), for a falling object
 * with air drag: acceleration a = g - c v. The left panel shows the ball with its weight and the
 * drag force; the graph shows v(t). Each Euler step follows the slope at the start of the step
 * (a straight segment), the dashed curve is the exact answer, the dashed line the terminal speed g/c.
 * Tap Step for one step, Run for all of them. Smaller steps hug the exact curve.
 */
import { COLORS, createFrame, clear, grid, arrow, line, dot, text, readout, nice, clipFrame } from '../../utils/draw.js'

export default {
  defaults: { g: 10, c: 1, dt: 0.5, tMax: 5, vMax: 12, showExact: true },
  aspect: 1.35,

  init() {
    return { pts: [[0, 0]], running: false, timer: 0, key: null }
  },

  layout(w, h, p) {
    const panel = 64
    const f = createFrame({ x: panel + 30, y: 44, w: w - panel - 40, h: h - 74 }, [0, p.tMax, 0, p.vMax], false)
    return { f, panel }
  },

  next(s, p) {
    const [t, v] = s.pts[s.pts.length - 1]
    if (t >= p.tMax - 1e-9) return false
    const a = p.g - p.c * v
    s.pts.push([t + p.dt, v + a * p.dt])
    s.changed = true
    return true
  },

  step(s, dt, p) {
    const key = `${p.dt}|${p.c}|${p.g}`
    if (s.key !== key) {
      // a slider changed: start the prediction over with the new step size or drag
      s.key = key
      s.pts = [[0, 0]]
      s.running = false
      s.changed = true
    }
    if (!s.running) return
    s.timer += dt
    if (s.timer >= 0.35) {
      s.timer = 0
      if (!this.next(s, p)) s.running = false
    }
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f, panel } = view.layout
    clear(ctx, w, h)
    grid(ctx, f, 1, 5)
    line(ctx, f.left, f.bottom, f.right, f.bottom, { color: COLORS.axis })
    line(ctx, f.left, f.top, f.left, f.bottom, { color: COLORS.axis })
    for (let t = 0; t <= p.tMax; t += 1) text(ctx, `${t}`, f.X(t), f.bottom + 10, { align: 'center', size: 10, color: COLORS.faint })
    text(ctx, 't (s)', f.right, f.bottom + 22, { align: 'right', size: 10, color: COLORS.faint })
    for (let v = 0; v <= p.vMax; v += 2) text(ctx, `${v}`, f.left - 6, f.Y(v), { align: 'right', size: 10, color: COLORS.faint })
    text(ctx, 'v (m/s)', f.left + 4, f.top - 8, { size: 10, color: COLORS.faint })

    ctx.save()
    clipFrame(ctx, f)
    const vt = p.c > 0 ? p.g / p.c : Infinity
    if (Number.isFinite(vt) && vt <= p.vMax) {
      line(ctx, f.left, f.Y(vt), f.right, f.Y(vt), { color: COLORS.violet, dash: [5, 5], width: 1.5 })
    }
    if (p.showExact) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)'
      ctx.setLineDash([3, 4])
      ctx.lineWidth = 1.8
      ctx.beginPath()
      for (let i = 0; i <= 80; i++) {
        const t = (p.tMax * i) / 80
        const v = p.c > 0 ? vt * (1 - Math.exp(-p.c * t)) : p.g * t
        if (i === 0) ctx.moveTo(f.X(t), f.Y(v))
        else ctx.lineTo(f.X(t), f.Y(v))
      }
      ctx.stroke()
      ctx.setLineDash([])
    }
    // Euler segments
    ctx.strokeStyle = COLORS.cyan
    ctx.lineWidth = 2.5
    ctx.beginPath()
    s.pts.forEach(([t, v], i) => (i ? ctx.lineTo(f.X(t), f.Y(v)) : ctx.moveTo(f.X(t), f.Y(v))))
    ctx.stroke()
    ctx.restore()
    s.pts.forEach(([t, v]) => dot(ctx, f.X(t), f.Y(v), 4, COLORS.cyan))
    // slope preview for the next step
    const [tl, vl] = s.pts[s.pts.length - 1]
    if (tl < p.tMax - 1e-9) {
      const a = p.g - p.c * vl
      arrow(ctx, f.X(tl), f.Y(vl), f.X(tl + p.dt), f.Y(vl + a * p.dt), { color: COLORS.amber, width: 2, head: 7, dash: [4, 3] })
    }
    if (Number.isFinite(vt) && vt <= p.vMax) text(ctx, `terminal ${nice(vt)} m/s`, f.right - 4, f.Y(vt) - 9, { align: 'right', size: 10, color: COLORS.violet })

    // falling ball panel with forces
    const cx = panel / 2 + 6
    const cy = h / 2 + 6
    text(ctx, 'forces', cx, 54, { align: 'center', size: 10, color: COLORS.faint })
    dot(ctx, cx, cy, 12, COLORS.pink)
    const scale = 55 / p.g
    arrow(ctx, cx, cy + 12, cx, cy + 12 + p.g * scale, { color: COLORS.amber, width: 3, head: 8 })
    const drag = Math.min(p.c * vl, p.g * 1.6)
    arrow(ctx, cx, cy - 12, cx, cy - 12 - drag * scale, { color: COLORS.lime, width: 3, head: 8 })
    text(ctx, 'weight', cx, cy + 12 + p.g * scale + 12, { align: 'center', size: 10, color: COLORS.amber })
    text(ctx, 'drag', cx, Math.max(70, cy - 12 - drag * scale - 10), { align: 'center', size: 10, color: COLORS.lime })

    let x = 8
    x += readout(ctx, x, 8, [['step ', COLORS.muted], [`${s.pts.length - 1}`, COLORS.text]], { size: 12 }) + 4
    x += readout(ctx, x, 8, [['t ', COLORS.muted], [`${nice(tl, 2)} s`, COLORS.text]], { size: 12 }) + 4
    readout(ctx, x, 8, [['v ', COLORS.cyan], [`${nice(vl, 2)} m/s`, COLORS.text]], { size: 12 })
  },

  pointerDown() {
    return false
  },

  action(s, id, p) {
    if (id === 'step') this.next(s, p)
    if (id === 'run') s.running = true
    if (id === 'reset') {
      s.pts = [[0, 0]]
      s.running = false
      s.changed = true
    }
  },

  output(s, p) {
    const [t, v] = s.pts[s.pts.length - 1]
    const vt = p.c > 0 ? p.g / p.c : null
    return { steps: s.pts.length - 1, t, v, terminal: vt, dt: p.dt, c: p.c, v1: s.pts[1]?.[1] ?? null, vEnd: t >= p.tMax - 1e-9 ? v : null }
  },
}
