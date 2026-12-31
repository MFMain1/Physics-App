/**
 * oscillator: a block on a spring along a level track, with optional damping and a driving push.
 * Above the track is the phase circle: a dot at (x, v/ω0). For an undamped spring it runs around a
 * circle at the steady rate ω0 = √(k/m), and the block is its shadow (simple harmonic motion is
 * the shadow of circular motion). Damping turns the circle into an inward spiral.
 * Below, x is traced against time. mode 'driven' starts from rest and pushes with F0 cos(ωd t); an inset
 * plots the steady-state amplitude against drive frequency (the resonance curve) with the current ωd marked.
 * Tap Pull (free) or Drive (driven). Energy bars are optional.
 */
import { COLORS, clamp, createFrame, clear, arrow, line, dot, circle, text, readout, nice, roundRect } from '../../utils/draw.js'

const WIN = 10 // seconds of trace

function steadyAmp(p, wd) {
  const w0 = Math.sqrt(p.k / p.m)
  const g2 = p.b / p.m
  return p.F0 / p.m / Math.sqrt((w0 * w0 - wd * wd) ** 2 + (g2 * wd) ** 2)
}

export default {
  defaults: { mode: 'free', m: 1, k: 4, b: 0, F0: 1, wd: 1, x0: 1, showCircle: true, showEnergy: false, timeScale: 1 },
  aspect: 0.85,

  init() {
    return { x: 0, v: 0, t: 0, running: false, trace: [], nextSample: 0, key: '' }
  },

  layout(w, h, p) {
    const xs = Math.min(w * 0.2, h * 0.15) // px per meter, shared by the track and the phase circle
    const top = { cx: w / 2, cy: 46 + xs, xs }
    const trackY = top.cy + xs + 44
    const gy = trackY + 30
    const gh = h - gy - 14
    if (p.mode === 'driven') {
      const iw = Math.min(150, w * 0.42)
      const g = createFrame({ x: 30, y: gy, w: w - 50 - iw, h: gh }, [0, WIN, -2, 2], false)
      return { top, trackY, g, inset: { x: w - iw - 8, y: gy + 6, w: iw, h: gh - 26 } }
    }
    return { top, trackY, g: createFrame({ x: 30, y: gy, w: w - 40, h: gh }, [0, WIN, -2, 2], false) }
  },

  step(s, dt, p) {
    const key = `${p.mode}|${p.m}|${p.k}|${p.b}|${p.F0}|${p.wd}|${p.x0}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p))
      s.key = key
      s.changed = true
    }
    if (!s.running) return
    const N = 8
    const h = (dt * p.timeScale) / N
    const drive = p.mode === 'driven'
    for (let i = 0; i < N; i++) {
      // velocity Verlet with a velocity-dependent half step for the damping
      const F = (x, v, t) => -p.k * x - p.b * v + (drive ? p.F0 * Math.cos(p.wd * t) : 0)
      const a0 = F(s.x, s.v, s.t) / p.m
      const vHalf = s.v + 0.5 * a0 * h
      s.x += vHalf * h
      s.t += h
      const a1 = F(s.x, vHalf, s.t) / p.m
      s.v = vHalf + 0.5 * a1 * h
    }
    if (s.t >= s.nextSample) {
      s.trace.push([s.t, s.x])
      s.nextSample = s.t + 1 / 30
      while (s.trace.length && s.trace[0][0] < s.t - WIN) s.trace.shift()
    }
    s.changed = true
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { top, trackY, g } = view.layout
    clear(ctx, w, h)
    const w0 = Math.sqrt(p.k / p.m)
    const xs = top.xs
    const X0 = w / 2
    const bx = X0 + s.x * xs

    // phase circle: (x, v/ω0)
    if (p.showCircle) {
      const amp = Math.max(Math.hypot(s.x, s.v / w0), 0)
      circle(ctx, top.cx, top.cy, p.x0 * xs, { color: COLORS.faint, dash: [3, 5], width: 1 })
      line(ctx, top.cx - xs * 1.15, top.cy, top.cx + xs * 1.15, top.cy, { color: COLORS.grid, width: 1 })
      const py = top.cy + (s.v / w0) * xs
      if (amp > 1e-3) line(ctx, top.cx, top.cy, bx, py, { color: COLORS.violet, width: 2, alpha: 0.8 })
      dot(ctx, bx, py, 6, COLORS.violet)
      line(ctx, bx, py, bx, trackY - 26, { color: COLORS.violet, dash: [2, 4], width: 1, alpha: 0.6 })
      text(ctx, 'phase circle', 8, top.cy + xs - 14, { size: 9, color: COLORS.faint })
      text(ctx, 'x across, v/ω₀ down', 8, top.cy + xs - 2, { size: 9, color: COLORS.faint })
    }

    // track, wall, spring, block
    const wallX = 18
    line(ctx, wallX, trackY, w - 10, trackY, { color: COLORS.axis, width: 2 })
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)'
    ctx.fillRect(wallX - 8, trackY - 34, 8, 34)
    const bw = 34
    const left = bx - bw / 2
    ctx.strokeStyle = COLORS.muted
    ctx.lineWidth = 1.6
    ctx.beginPath()
    const coils = 10
    const sy = trackY - 13
    ctx.moveTo(wallX, sy)
    for (let i = 1; i < coils * 2; i++) {
      const x = wallX + ((left - wallX) * i) / (coils * 2)
      ctx.lineTo(x, sy + (i % 2 ? -7 : 7))
    }
    ctx.lineTo(left, sy)
    ctx.stroke()
    ctx.fillStyle = '#334155'
    roundRect(ctx, left, trackY - 26, bw, 26, 4)
    ctx.fill()
    ctx.strokeStyle = COLORS.amber
    ctx.lineWidth = 1.5
    ctx.stroke()
    text(ctx, `${p.m} kg`, bx, trackY - 13, { align: 'center', size: 10, weight: 700 })
    line(ctx, X0, trackY + 3, X0, trackY + 10, { color: COLORS.faint, width: 1 })
    if (p.mode === 'driven' && s.running) {
      const F = p.F0 * Math.cos(p.wd * s.t)
      if (Math.abs(F) > 0.02) arrow(ctx, bx, trackY - 34, bx + F * 22, trackY - 34, { color: COLORS.lime, width: 2.5, head: 7 })
    }

    // x against time
    line(ctx, g.left, g.Y(0), g.right, g.Y(0), { color: COLORS.axis, width: 1 })
    line(ctx, g.left, g.top, g.left, g.bottom, { color: COLORS.axis, width: 1 })
    text(ctx, 'x against time', g.left + 4, g.top + 4, { size: 10, color: COLORS.faint })
    for (const y of [-1, 1]) text(ctx, `${y}`, g.left - 6, g.Y(y), { align: 'right', size: 9, color: COLORS.faint })
    if (s.trace.length > 1) {
      const t0 = Math.max(0, s.t - WIN)
      ctx.strokeStyle = COLORS.amber
      ctx.lineWidth = 2
      ctx.beginPath()
      s.trace.forEach(([t, x], i) => {
        const px = g.X(t - t0)
        const py = g.Y(clamp(x, -2, 2))
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
      })
      ctx.stroke()
      if (p.b > 0 && p.mode === 'free') {
        // the decay envelope, e^(-bt/2m)
        ctx.strokeStyle = COLORS.red
        ctx.globalAlpha = 0.5
        ctx.setLineDash([3, 4])
        for (const sign of [1, -1]) {
          ctx.beginPath()
          for (let i = 0; i <= 60; i++) {
            const t = t0 + (WIN * i) / 60
            if (t > s.t) break
            const px = g.X(t - t0)
            const py = g.Y(sign * p.x0 * Math.exp((-p.b * t) / (2 * p.m)))
            i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
          }
          ctx.stroke()
        }
        ctx.setLineDash([])
        ctx.globalAlpha = 1
      }
    }

    // resonance curve inset (driven)
    if (p.mode === 'driven') {
      const { x: ix, y: iy, w: iw, h: ih } = view.layout.inset
      ctx.fillStyle = COLORS.panel
      roundRect(ctx, ix - 4, iy - 4, iw + 8, ih + 22, 6)
      ctx.fill()
      const wMax = 2 * w0 + 1
      const Amax = Math.max(steadyAmp(p, Math.sqrt(Math.max(0.01, w0 * w0 - (p.b * p.b) / (2 * p.m * p.m)))), 0.01)
      ctx.strokeStyle = COLORS.pink
      ctx.lineWidth = 1.8
      ctx.beginPath()
      for (let i = 0; i <= 80; i++) {
        const wd = (wMax * i) / 80
        const A = Math.min(steadyAmp(p, wd), Amax * 1.05)
        const px = ix + (iw * i) / 80
        const py = iy + ih - (A / Amax) * ih
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
      }
      ctx.stroke()
      const mx = ix + (iw * p.wd) / wMax
      const my = iy + ih - (Math.min(steadyAmp(p, p.wd), Amax) / Amax) * ih
      dot(ctx, mx, my, 4, COLORS.lime)
      line(ctx, ix + (iw * w0) / wMax, iy, ix + (iw * w0) / wMax, iy + ih, { color: COLORS.faint, dash: [2, 3], width: 1 })
      text(ctx, 'ω₀', ix + (iw * w0) / wMax, iy + ih + 9, { align: 'center', size: 9, color: COLORS.faint })
      text(ctx, 'steady swing', ix + 2, iy + 4, { size: 9, color: COLORS.faint })
      text(ctx, 'drive rate', ix + iw, iy + ih + 9, { align: 'right', size: 9, color: COLORS.faint })
    }

    // energy bars
    if (p.showEnergy) {
      const K = 0.5 * p.m * s.v * s.v
      const U = 0.5 * p.k * s.x * s.x
      const E0 = 0.5 * p.k * p.x0 * p.x0
      const bx0 = w - 52
      const by = 30
      const bh = 60
      ;[['KE', K, COLORS.pink], ['PE', U, COLORS.cyan]].forEach(([n, v, c], i) => {
        const x = bx0 + i * 22
        ctx.fillStyle = 'rgba(148, 163, 184, 0.12)'
        roundRect(ctx, x, by + 20, 14, bh, 3)
        ctx.fill()
        const hh = clamp((v / Math.max(E0, 1e-6)) * bh, 0, bh)
        if (hh > 0.5) {
          ctx.fillStyle = c
          roundRect(ctx, x, by + 20 + bh - hh, 14, hh, 3)
          ctx.fill()
        }
        text(ctx, n, x + 7, by + bh + 30, { align: 'center', size: 9, color: c })
      })
    }

    let rx = 8
    rx += readout(ctx, rx, 8, [['ω₀ ', COLORS.violet], [`${nice(w0, 2)} rad/s`, COLORS.text]], { size: 12 }) + 4
    if (p.mode === 'free') readout(ctx, rx, 8, [['T ', COLORS.amber], [`${nice((2 * Math.PI) / w0, 2)} s`, COLORS.text]], { size: 12 })
    else if (rx < w - 200) readout(ctx, rx, 8, [['ωd ', COLORS.lime], [`${nice(p.wd, 2)}`, COLORS.text]], { size: 12 })
    if (!s.running) text(ctx, p.mode === 'driven' ? 'Tap Drive' : 'Tap Pull to stretch the spring and let go', w / 2, trackY + 20, { align: 'center', size: 11, color: COLORS.muted })
  },

  action(s, id, p) {
    if (id === 'pull') {
      Object.assign(s, this.init(p), { key: s.key })
      s.x = p.x0
      s.running = true
    }
    if (id === 'drive') {
      Object.assign(s, this.init(p), { key: s.key })
      s.running = true
    }
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key })
    s.changed = true
  },

  output(s, p) {
    const w0 = Math.sqrt(p.k / p.m)
    return {
      omega0: w0,
      period: (2 * Math.PI) / w0,
      running: s.running ? 1 : 0,
      ampSteady: p.mode === 'driven' ? steadyAmp(p, p.wd) : null,
      wd: p.mode === 'driven' && s.running ? p.wd : null,
      q: p.b > 0 ? (p.m * w0) / p.b : null,
      x: s.x,
    }
  },
}
