/**
 * coupled: two equal blocks (m = 1) on a track, each held by an outer spring k = 1 to a wall and joined
 * to each other by a middle spring of stiffness `kappa`.
 * Buttons start them in a pattern: Together (both pulled the same way), Opposite (pulled apart), or
 * Pluck one (only the left block pulled). The first two are the normal modes: each repeats forever at its own
 * rate, ω₁ = 1 and ω₂ = √(1 + 2κ). Plucking one block mixes both, and the motion sloshes from block to block
 * at the beat rate ω₂ - ω₁. Traces of both blocks run underneath; the bars show each block's energy.
 */
import { COLORS, clamp, createFrame, clear, line, text, readout, nice, roundRect } from '../../utils/draw.js'

const WIN = 24

export default {
  defaults: { kappa: 1.5, timeScale: 2, start: '' },
  aspect: 0.95,

  init() {
    return { x1: 0, x2: 0, v1: 0, v2: 0, t: 0, running: false, mode: '', trace: [], nextSample: 0, key: '' }
  },

  layout(w, h) {
    const trackY = h * 0.27
    const g1 = createFrame({ x: 30, y: h * 0.4, w: w - 40, h: h * 0.24 }, [0, WIN, -0.7, 0.7], false)
    const g2 = createFrame({ x: 30, y: h * 0.68, w: w - 40, h: h * 0.24 }, [0, WIN, -0.7, 0.7], false)
    return { trackY, g1, g2 }
  },

  step(s, dt, p) {
    const key = `${p.kappa}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p))
      s.key = key
      s.changed = true
    }
    if (!s.running) return
    const N = 8
    const h = (dt * p.timeScale) / N
    const acc = (x1, x2) => [-x1 - p.kappa * (x1 - x2), -x2 - p.kappa * (x2 - x1)]
    for (let i = 0; i < N; i++) {
      const [a1, a2] = acc(s.x1, s.x2)
      s.v1 += 0.5 * a1 * h
      s.v2 += 0.5 * a2 * h
      s.x1 += s.v1 * h
      s.x2 += s.v2 * h
      const [b1, b2] = acc(s.x1, s.x2)
      s.v1 += 0.5 * b1 * h
      s.v2 += 0.5 * b2 * h
      s.t += h
    }
    if (s.t >= s.nextSample) {
      s.trace.push([s.t, s.x1, s.x2])
      s.nextSample = s.t + 1 / 20
      while (s.trace.length && s.trace[0][0] < s.t - WIN) s.trace.shift()
    }
    s.changed = true
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { trackY, g1, g2 } = view.layout
    clear(ctx, w, h)
    const wallL = 14
    const wallR = w - 14
    const span = wallR - wallL
    const scale = span * 0.16 // px per unit of displacement
    const e1 = wallL + span / 3
    const e2 = wallL + (2 * span) / 3
    const b1 = e1 + s.x1 * scale
    const b2 = e2 + s.x2 * scale
    const bw = 30
    line(ctx, wallL, trackY, wallR, trackY, { color: COLORS.axis, width: 2 })
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)'
    ctx.fillRect(wallL - 8, trackY - 32, 8, 32)
    ctx.fillRect(wallR, trackY - 32, 8, 32)
    const spring = (xa, xb, color, coils = 8) => {
      ctx.strokeStyle = color
      ctx.lineWidth = 1.6
      ctx.beginPath()
      const y = trackY - 13
      ctx.moveTo(xa, y)
      for (let i = 1; i < coils * 2; i++) ctx.lineTo(xa + ((xb - xa) * i) / (coils * 2), y + (i % 2 ? -6 : 6))
      ctx.lineTo(xb, y)
      ctx.stroke()
    }
    spring(wallL, b1 - bw / 2, COLORS.muted)
    spring(b1 + bw / 2, b2 - bw / 2, COLORS.lime, 6 + Math.round(p.kappa * 2))
    spring(b2 + bw / 2, wallR, COLORS.muted)
    ;[[b1, COLORS.cyan], [b2, COLORS.pink]].forEach(([bx, c]) => {
      ctx.fillStyle = '#334155'
      roundRect(ctx, bx - bw / 2, trackY - 25, bw, 25, 4)
      ctx.fill()
      ctx.strokeStyle = c
      ctx.lineWidth = 2
      ctx.stroke()
    })
    for (const e of [e1, e2]) line(ctx, e, trackY + 3, e, trackY + 9, { color: COLORS.faint, width: 1 })
    text(ctx, `middle spring κ = ${p.kappa}`, w / 2, trackY + 20, { align: 'center', size: 10, color: COLORS.lime })

    // energy of each block (spring to the wall plus motion, plus half the middle spring)
    const mid = 0.5 * p.kappa * (s.x1 - s.x2) ** 2
    const E1 = 0.5 * s.v1 * s.v1 + 0.5 * s.x1 * s.x1 + mid / 2
    const E2 = 0.5 * s.v2 * s.v2 + 0.5 * s.x2 * s.x2 + mid / 2
    const Et = Math.max(E1 + E2, 1e-6)
    const barW = w - 150
    ;[[E1, COLORS.cyan, 'left'], [E2, COLORS.pink, 'right']].forEach(([E, c, n], i) => {
      const y = trackY - 62 + i * 14
      text(ctx, n, 10, y + 5, { size: 9, color: c })
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)'
      roundRect(ctx, 42, y, barW, 10, 3)
      ctx.fill()
      const ww = s.running ? clamp((E / Et) * barW, 0, barW) : 0
      if (ww > 0.5) {
        ctx.fillStyle = c
        roundRect(ctx, 42, y, ww, 10, 3)
        ctx.fill()
      }
    })
    text(ctx, 'energy share', 46 + barW, trackY - 50, { size: 9, color: COLORS.faint })

    // traces
    ;[[g1, 1, COLORS.cyan, 'left block'], [g2, 2, COLORS.pink, 'right block']].forEach(([g, k, c, label]) => {
      line(ctx, g.left, g.Y(0), g.right, g.Y(0), { color: COLORS.axis, width: 1 })
      text(ctx, label, g.left + 4, g.top + 4, { size: 10, color: c })
      if (s.trace.length > 1) {
        const t0 = Math.max(0, s.t - WIN)
        ctx.strokeStyle = c
        ctx.lineWidth = 1.8
        ctx.beginPath()
        s.trace.forEach((row, i) => {
          const px = g.X(row[0] - t0)
          const py = g.Y(clamp(row[k], -0.7, 0.7))
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)
        })
        ctx.stroke()
      }
    })

    const w1 = 1
    const w2 = Math.sqrt(1 + 2 * p.kappa)
    let x = 8
    x += readout(ctx, x, 8, [['ω₁ ', COLORS.cyan], [`${nice(w1, 2)}`, COLORS.text]], { size: 12 }) + 4
    x += readout(ctx, x, 8, [['ω₂ ', COLORS.pink], [`${nice(w2, 2)}`, COLORS.text]], { size: 12 }) + 4
    if (s.mode) text(ctx, { together: 'together mode', opposite: 'opposite mode', pluck: 'one plucked: both modes mixed' }[s.mode], w - 8, 21, { align: 'right', size: 11, color: COLORS.muted })
    else text(ctx, 'Pick a start', w - 8, 21, { align: 'right', size: 11, color: COLORS.muted })
  },

  action(s, id, p) {
    const starts = { together: [0.5, 0.5], opposite: [0.5, -0.5], pluck: [0.5, 0] }
    if (starts[id]) {
      Object.assign(s, this.init(p), { key: s.key })
      ;[s.x1, s.x2] = starts[id]
      s.mode = id
      s.running = true
    }
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key })
    s.changed = true
  },

  output(s, p) {
    const w2 = Math.sqrt(1 + 2 * p.kappa)
    return {
      omega1: 1,
      omega2: w2,
      ratio: w2,
      beatPeriod: (2 * Math.PI) / (w2 - 1),
      mode: s.mode || null,
      started: s.running ? 1 : 0,
      ratioStarted: s.running ? w2 : null,
    }
  },
}
