/**
 * spinner: a turntable seen from above, with two masses m on a light arm at distance r from the axle.
 * Tap Spin to give it angular momentum L0. Then slide the masses in or out with the r slider: nothing
 * outside twists the turntable, so L = I ω stays fixed while I = I0 + 2 m r² changes, and ω follows.
 * The kinetic energy L² / (2I) grows when you pull in: your pull does that work.
 * Bars on the right compare L (flat) with the kinetic energy.
 */
import { COLORS, clamp, createFrame, clear, arrow, line, dot, circle, text, readout, nice, roundRect } from '../../utils/draw.js'

export default {
  defaults: { m: 1, I0: 0, L0: 4, r: 1 },
  aspect: 1.1,

  init(p) {
    return { phi: 0, r: p.r, L: 0, trail: [], key: '' }
  },

  layout(w, h) {
    const f = createFrame({ x: 10, y: 40, w: w - 90, h: h - 60 }, [-1.3, 1.3, -1.3, 1.3])
    return { f, barX: w - 66 }
  },

  inertia(p, r) {
    return p.I0 + 2 * p.m * r * r
  },

  step(s, dt, p) {
    const key = `${p.m}|${p.I0}|${p.L0}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p))
      s.key = key
      s.changed = true
    }
    if (s.r !== p.r) {
      // the masses slide toward the slider's radius over about half a second
      const d = p.r - s.r
      s.r = Math.abs(d) < 0.004 ? p.r : s.r + clamp(d, -1.5 * dt, 1.5 * dt)
      s.changed = true
    }
    if (s.L > 0) {
      const w = s.L / this.inertia(p, s.r)
      s.phi += w * dt
      for (const sign of [1, -1]) s.trail.push([sign * s.r * Math.cos(s.phi), sign * s.r * Math.sin(s.phi)])
      if (s.trail.length > 120) s.trail.splice(0, s.trail.length - 120)
      s.changed = true
    }
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f, barX } = view.layout
    clear(ctx, w, h)
    const I = this.inertia(p, s.r)
    const om = s.L / I
    const K = s.L > 0 ? (s.L * s.L) / (2 * I) : 0
    // turntable
    ctx.fillStyle = 'rgba(71, 85, 105, 0.35)'
    ctx.beginPath()
    ctx.arc(f.X(0), f.Y(0), 1.2 * f.sx, 0, 2 * Math.PI)
    ctx.fill()
    for (const rr of [0.25, 0.5, 0.75, 1]) circle(ctx, f.X(0), f.Y(0), rr * f.sx, { color: COLORS.grid, width: 1 })
    // trails
    s.trail.forEach(([x, y], i) => dot(ctx, f.X(x), f.Y(y), 1.6, COLORS.cyan, (i / s.trail.length) * 0.6))
    // arm and masses
    const c = Math.cos(s.phi)
    const sn = Math.sin(s.phi)
    line(ctx, f.X(-1.15 * c), f.Y(-1.15 * sn), f.X(1.15 * c), f.Y(1.15 * sn), { color: '#64748b', width: 4 })
    for (const sign of [1, -1]) {
      const x = sign * s.r * c
      const y = sign * s.r * sn
      dot(ctx, f.X(x), f.Y(y), 13, COLORS.amber)
      text(ctx, `${p.m} kg`, f.X(x), f.Y(y), { align: 'center', size: 9, weight: 700, color: '#0b1020' })
      if (om > 0.05) {
        const v = om * s.r
        const k = 9 // px per m/s
        arrow(ctx, f.X(x), f.Y(y), f.X(x) - sign * sn * v * k, f.Y(y) - sign * c * v * k, { color: COLORS.cyan, width: 2.5, head: 8 })
      }
    }
    // axle with L pointing out of the screen
    circle(ctx, f.X(0), f.Y(0), 9, { color: COLORS.pink, width: 2 })
    dot(ctx, f.X(0), f.Y(0), 3, COLORS.pink)
    if (s.L > 0) text(ctx, 'L points out of the screen', f.X(0), f.bottom + 10, { align: 'center', size: 10, color: COLORS.pink })

    // bars: L and kinetic energy
    const top = 44
    const base = h - 30
    const scL = (base - top) / 8
    const scK = (base - top) / 32
    const bars = [
      ['L', s.L * scL, COLORS.pink],
      ['KE', K * scK, COLORS.lime],
    ]
    bars.forEach(([name, hh, col], i) => {
      const bx = barX + i * 30
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)'
      roundRect(ctx, bx, top, 20, base - top, 4)
      ctx.fill()
      const hb = clamp(hh, 0, base - top)
      if (hb > 0.5) {
        ctx.fillStyle = col
        roundRect(ctx, bx, base - hb, 20, hb, 3)
        ctx.fill()
      }
      text(ctx, name, bx + 10, base + 12, { align: 'center', size: 10, color: col })
    })
    text(ctx, `${nice(s.L, 1)}`, barX + 10, top - 8, { align: 'center', size: 10, color: COLORS.pink })
    text(ctx, `${nice(K, 1)} J`, barX + 40, top - 8, { align: 'center', size: 10, color: COLORS.lime })

    let x = 8
    x += readout(ctx, x, 8, [['ω ', COLORS.cyan], [`${nice(om, 1)} rad/s`, COLORS.text]], { size: 12 }) + 4
    x += readout(ctx, x, 8, [['I ', COLORS.amber], [`${nice(I, 2)}`, COLORS.text]], { size: 12 }) + 4
    readout(ctx, x, 8, [['r ', COLORS.muted], [`${nice(s.r, 2)} m`, COLORS.text]], { size: 12 })
    if (s.L === 0) text(ctx, 'Tap Spin, then move the masses', f.X(0), f.bottom + 10, { align: 'center', size: 11, color: COLORS.muted })
  },

  action(s, id, p) {
    if (id === 'spin') {
      s.L = p.L0
      s.trail = []
    }
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key })
    s.changed = true
  },

  output(s, p) {
    const I = this.inertia(p, s.r)
    const settled = s.r === p.r
    return {
      spinning: s.L > 0 ? 1 : 0,
      omega: s.L > 0 && settled ? s.L / I : null,
      L: s.L,
      I,
      ke: s.L > 0 ? (s.L * s.L) / (2 * I) : 0,
      r: s.r,
    }
  },
}
