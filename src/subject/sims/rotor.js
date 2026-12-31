/**
 * rotor: the complex exponential z(t) = e^{(-γ + iω)t + iφ} as an arrow turning in the complex plane.
 * Its shadow on the real axis, Re z, is unrolled downward below the plane against time: a cosine wave,
 * or a decaying one when γ > 0 (the arrow's tip then spirals in).
 * `showVelocity` draws dz/dt = (-γ + iω) z at the tip: at right angles to z when γ = 0, since multiplying
 * by i turns an arrow a quarter turn. `showI` draws i·z, the arrow turned 90° ahead.
 * Drag the arrow's tip to choose the starting angle φ (snapped to 15°); time restarts from zero.
 */
import { COLORS, createFrame, clear, grid, axes, arrow, line, dot, circle, text, readout, nice, snapTo, DEG } from '../../utils/draw.js'

const WIN = 9 // seconds shown in the unrolled trace

export default {
  defaults: { omega: 1, gamma: 0, phase: 0, showVelocity: true, showI: false, timeScale: 1 },
  aspect: 0.78,

  init(p) {
    return { t: 0, phase: p.phase, trace: [], nextSample: 0, drag: false, key: '' }
  },

  layout(w, h) {
    const side = Math.min(w - 16, h * 0.5)
    const f = createFrame({ x: (w - side) / 2, y: 34, w: side, h: side }, [-1.3, 1.3, -1.3, 1.3])
    const g = { top: f.bottom + 14, bottom: h - 14 }
    return { f, g }
  },

  z(s, p, t) {
    const r = Math.exp(-p.gamma * t)
    const a = p.omega * t + s.phase * DEG
    return [r * Math.cos(a), r * Math.sin(a)]
  },

  step(s, dt, p) {
    const key = `${p.omega}|${p.gamma}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p), { phase: s.phase })
      s.key = key
      s.changed = true
    }
    if (s.drag) return
    s.t += dt * p.timeScale
    if (s.t >= s.nextSample) {
      s.trace.push([s.t, this.z(s, p, s.t)[0]])
      s.nextSample = s.t + 1 / 30
      while (s.trace.length && s.trace[0][0] < s.t - WIN) s.trace.shift()
    }
    s.changed = true
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f, g } = view.layout
    clear(ctx, w, h)
    grid(ctx, f, 0.5, 2)
    axes(ctx, f)
    text(ctx, 'Re', f.right - 2, f.Y(0) - 9, { align: 'right', size: 11, color: COLORS.faint })
    text(ctx, 'Im', f.X(0) + 6, f.top + 8, { size: 11, color: COLORS.faint })
    circle(ctx, f.X(0), f.Y(0), f.sx, { color: COLORS.faint, dash: [4, 5], width: 1 })
    // spiral trail when damped
    if (p.gamma > 0) {
      ctx.strokeStyle = COLORS.cyan
      ctx.globalAlpha = 0.35
      ctx.lineWidth = 1.2
      ctx.beginPath()
      for (let i = 0; i <= 200; i++) {
        const t = (s.t * i) / 200
        const [x, y] = this.z(s, p, t)
        i ? ctx.lineTo(f.X(x), f.Y(y)) : ctx.moveTo(f.X(x), f.Y(y))
      }
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    const [zx, zy] = this.z(s, p, s.t)
    const O = [f.X(0), f.Y(0)]
    const T = [f.X(zx), f.Y(zy)]
    if (p.showI) {
      arrow(ctx, O[0], O[1], f.X(-zy), f.Y(zx), { color: COLORS.violet, width: 2.5, head: 9, alpha: 0.8 })
      text(ctx, 'i·z', f.X(-zy * 1.12), f.Y(zx * 1.12), { align: 'center', size: 11, weight: 700, color: COLORS.violet })
    }
    // the shadow on the real axis
    line(ctx, T[0], T[1], T[0], O[1], { color: COLORS.amber, dash: [3, 4], width: 1.2 })
    dot(ctx, T[0], O[1], 6, COLORS.amber)
    arrow(ctx, O[0], O[1], T[0], T[1], { color: COLORS.cyan, width: 3, head: 10 })
    if (p.showVelocity) {
      const vx = -p.gamma * zx - p.omega * zy
      const vy = -p.gamma * zy + p.omega * zx
      const k = 0.45
      arrow(ctx, T[0], T[1], f.X(zx + vx * k), f.Y(zy + vy * k), { color: COLORS.pink, width: 2.5, head: 8 })
    }
    dot(ctx, T[0], T[1], s.drag ? 10 : 7, COLORS.cyan, 0.5)
    text(ctx, 'z', T[0] + 10, T[1] - 10, { size: 12, weight: 700, color: COLORS.cyan })

    // unrolled real part, time running downward
    line(ctx, O[0], g.top, O[0], g.bottom, { color: COLORS.axis, width: 1 })
    text(ctx, 'time ↓', f.left + 2, g.top + 6, { size: 10, color: COLORS.faint })
    text(ctx, 'Re z', f.right - 2, g.top + 6, { align: 'right', size: 10, color: COLORS.amber })
    line(ctx, T[0], O[1] + 6, T[0], g.top, { color: COLORS.amber, dash: [2, 4], width: 1, alpha: 0.5 })
    if (s.trace.length > 1) {
      const span = g.bottom - g.top
      ctx.strokeStyle = COLORS.amber
      ctx.lineWidth = 2.2
      ctx.beginPath()
      s.trace.forEach(([t, x], i) => {
        const py = g.top + ((s.t - t) / WIN) * span
        const px = f.X(x)
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
      })
      ctx.stroke()
    }

    let x = 8
    x += readout(ctx, x, 8, [['ω ', COLORS.cyan], [`${nice(p.omega, 2)}`, COLORS.text]], { size: 12 }) + 4
    x += readout(ctx, x, 8, [['φ ', COLORS.amber], [`${nice(s.phase, 0)}°`, COLORS.text]], { size: 12 }) + 4
    if (p.gamma > 0) readout(ctx, x, 8, [['γ ', COLORS.red], [`${nice(p.gamma, 2)}`, COLORS.text]], { size: 12 })
    if (s.t < 2 && !s.drag) text(ctx, 'drag the arrow to set the start angle', w / 2, f.bottom + 4, { align: 'center', size: 10, color: COLORS.muted })
  },

  pointerDown(s, pt, p, view) {
    const { f } = view.layout
    const [zx, zy] = this.z(s, p, s.t)
    if (Math.hypot(pt.x - f.X(zx), pt.y - f.Y(zy)) > 40 && Math.hypot(pt.x - f.X(0), pt.y - f.Y(0)) > f.sx * 1.2) return false
    s.drag = true
    this.pointerMove(s, pt, p, view)
    return true
  },

  pointerMove(s, pt, p, view) {
    if (!s.drag) return
    const [wx, wy] = view.layout.f.toWorld(pt.x, pt.y)
    let ph = snapTo(Math.atan2(wy, wx) / DEG, 15)
    if (ph <= -180) ph += 360
    if (ph !== s.phase || s.t !== 0) {
      s.phase = ph
      s.t = 0
      s.trace = []
      s.nextSample = 0
      s.changed = true
    }
  },

  pointerUp(s) {
    s.drag = false
    s.changed = true
  },

  action(s, id, p) {
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key, phase: s.phase })
    s.changed = true
  },

  output(s, p) {
    return {
      phase: s.phase,
      omega: p.omega,
      gamma: p.gamma,
      period: (2 * Math.PI) / p.omega,
      re0: Math.cos(s.phase * DEG),
    }
  },
}
