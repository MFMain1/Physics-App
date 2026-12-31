/**
 * potential: a marble moving along x under a potential energy curve U(x), for a 1 kg marble.
 * The force is minus the slope of the curve, so the marble always accelerates downhill.
 * Drag the marble to place it (it starts from rest, so its energy E equals U there), or drag the
 * square handles to reshape the curve. The dashed line is the total energy E; where it meets the
 * curve are the turning points. Valleys (stable) and hilltops (unstable) are marked.
 * preset 'gravity' is a planet's well U = -GM/x outside its surface at x = 1, with a launch speed.
 * Energy is conserved (velocity Verlet), with optional damping to let the marble settle.
 */
import { COLORS, clamp, createFrame, clear, grid, arrow, line, dot, text, readout, nice, roundRect, clipFrame } from '../../utils/draw.js'

const PRESETS = {
  bowl: [10, 6.4, 3.6, 1.6, 0.4, 0, 0.4, 1.6, 3.6, 6.4, 10],
  double: [9, 4, 1, 1.5, 4, 5, 4, 1.5, 1, 4, 9],
  hill: [8, 4, 1, 2, 5, 6, 5, 3, 2, 2, 2],
  skate: [10, 8, 5, 2, 0, 2, 4, 5, 4, 3, 3],
}

/** Catmull-Rom through evenly spaced heights on x = 0..10. */
function spline(h, x) {
  const n = h.length - 1
  const xx = clamp(x, 0, n)
  const i = Math.min(Math.floor(xx), n - 1)
  const t = xx - i
  const p0 = h[Math.max(i - 1, 0)]
  const p1 = h[i]
  const p2 = h[i + 1]
  const p3 = h[Math.min(i + 2, n)]
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t)
}

export default {
  defaults: {
    preset: 'skate',
    heights: null,
    editable: false,
    start: 1,
    damping: 0,
    GM: 50,
    v0: 0,
    showForce: true,
    showTangent: false,
    showEquilibria: true,
    showTurning: true,
    hold: false,
    yMax: 11,
  },
  aspect: 1.25,

  init(p) {
    const s = { h: [...(p.heights ?? PRESETS[p.preset] ?? PRESETS.skate)], x: p.start, v: 0, drag: null, running: false, escaped: false, launched: false, E: 0, preset: p.preset }
    if (p.preset === 'gravity') {
      s.x = 1
      s.v = 0
    }
    s.E = this.U(s, p, s.x) + 0.5 * s.v * s.v
    return s
  },

  U(s, p, x) {
    if (p.preset === 'gravity') return -p.GM / Math.max(x, 1)
    return spline(s.h, x)
  },

  F(s, p, x) {
    if (p.preset === 'gravity') return -p.GM / Math.max(x, 1) ** 2
    const e = 1e-3
    return -(this.U(s, p, x + e) - this.U(s, p, x - e)) / (2 * e)
  },

  bounds(p) {
    return p.preset === 'gravity' ? [0, 10, -p.GM - 4, 6] : [0, 10, -1, p.yMax]
  },

  layout(w, h, p) {
    const f = createFrame({ x: 40, y: 54, w: w - 92, h: h - 80 }, this.bounds(p), false)
    return { f, barX: w - 44 }
  },

  step(s, dt, p) {
    if (s.preset !== p.preset) {
      Object.assign(s, this.init(p))
      s.preset = p.preset
    }
    if (!s.running || s.drag) return
    // resting exactly at a balance point: stay put until nudged
    if (Math.abs(s.v) < 1e-9 && Math.abs(this.F(s, p, s.x)) < 1e-6) return
    const a0 = this.F(s, p, s.x) - p.damping * s.v
    s.x += s.v * dt + 0.5 * a0 * dt * dt
    const a1 = this.F(s, p, s.x) - p.damping * s.v
    s.v += 0.5 * (a0 + a1) * dt
    const lo = p.preset === 'gravity' ? 1 : 0
    if (s.x < lo) {
      s.x = lo
      s.v = Math.abs(s.v) * (p.preset === 'gravity' ? 0 : 1)
      if (p.preset === 'gravity') s.running = false
    }
    if (s.x > 10) {
      if (p.preset === 'gravity') {
        s.x = 10
        s.escaped = s.E >= -1e-9
        s.beyond = !s.escaped
        s.running = false
      } else {
        s.x = 10
        s.v = -Math.abs(s.v)
      }
    }
    if (p.damping > 0) s.E = this.U(s, p, s.x) + 0.5 * s.v * s.v
    s.changed = true
  },

  equilibria(s, p) {
    if (p.preset === 'gravity') return []
    const out = []
    let prev = this.F(s, p, 0.05)
    for (let x = 0.1; x <= 9.95; x += 0.05) {
      const f = this.F(s, p, x)
      if ((prev > 0 && f <= 0) || (prev < 0 && f >= 0)) out.push({ x, stable: prev > 0 })
      prev = f
    }
    return out
  },

  turning(s, p) {
    const pts = []
    if (p.preset === 'gravity') {
      if (s.E < 0) pts.push(-p.GM / s.E)
      return pts
    }
    let prev = this.U(s, p, 0) - s.E
    for (let x = 0.02; x <= 10; x += 0.02) {
      const d = this.U(s, p, x) - s.E
      if ((prev < 0 && d >= 0) || (prev > 0 && d <= 0)) pts.push(x)
      prev = d
    }
    return pts
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f, barX } = view.layout
    clear(ctx, w, h)
    if (p.preset === 'gravity') grid(ctx, f, 5, 2)
    else grid(ctx, f, 1, 5)
    const [, , yMin, yMax] = this.bounds(p)
    line(ctx, f.left, f.Y(0), f.right, f.Y(0), { color: COLORS.axis })
    line(ctx, f.left, f.top, f.left, f.bottom, { color: COLORS.axis })
    const step = p.preset === 'gravity' ? 10 : 2
    for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) text(ctx, `${y}`, f.left - 6, f.Y(y), { align: 'right', size: 10, color: COLORS.faint })
    text(ctx, 'U (J)', f.left + 4, f.top - 8, { size: 10, color: COLORS.faint })
    text(ctx, p.preset === 'gravity' ? 'distance from center (planet radii)' : 'x (m)', f.right, f.bottom + 14, { align: 'right', size: 10, color: COLORS.faint })

    ctx.save()
    clipFrame(ctx, f)
    // planet body
    if (p.preset === 'gravity') {
      ctx.fillStyle = 'rgba(34, 211, 238, 0.12)'
      ctx.fillRect(f.left, f.top, f.X(1) - f.left, f.bottom - f.top)
    }
    // curve
    ctx.strokeStyle = COLORS.cyan
    ctx.lineWidth = 3
    ctx.beginPath()
    const x0 = p.preset === 'gravity' ? 1 : 0
    for (let i = 0; i <= 200; i++) {
      const x = x0 + ((10 - x0) * i) / 200
      const px = f.X(x)
      const py = f.Y(this.U(s, p, x))
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
    // energy line and turning points
    line(ctx, f.left, f.Y(s.E), f.right, f.Y(s.E), { color: COLORS.amber, dash: [6, 5], width: 1.5 })
    ctx.restore()
    text(ctx, 'E', f.right + 4, f.Y(s.E), { size: 11, weight: 700, color: COLORS.amber })
    if (p.showTurning) for (const tx of this.turning(s, p)) if (tx <= 10) {
      line(ctx, f.X(tx), f.Y(s.E), f.X(tx), f.bottom, { color: COLORS.amber, dash: [2, 4], width: 1, alpha: 0.6 })
      dot(ctx, f.X(tx), f.Y(s.E), 4, COLORS.amber)
    }
    if (p.showEquilibria) for (const e of this.equilibria(s, p)) {
      const ex = f.X(e.x)
      const ey = f.Y(this.U(s, p, e.x))
      ctx.save()
      ctx.strokeStyle = e.stable ? COLORS.green : COLORS.red
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(ex, ey, 7, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
    // control handles
    if (p.editable && p.preset !== 'gravity') s.h.forEach((y, i) => {
      ctx.fillStyle = s.drag?.type === 'h' && s.drag.i === i ? COLORS.violet : 'rgba(167, 139, 250, 0.55)'
      roundRect(ctx, f.X(i) - 5, f.Y(y) - 5, 10, 10, 2)
      ctx.fill()
    })

    // marble, kinetic energy gap, force
    const U = this.U(s, p, s.x)
    const mx = f.X(s.x)
    const my = f.Y(U)
    const KE = Math.max(s.E - U, 0)
    if (KE > 0.05) line(ctx, mx, my, mx, f.Y(s.E), { color: COLORS.pink, width: 3, alpha: 0.7 })
    if (p.showTangent) {
      const sl = -this.F(s, p, s.x)
      const dx = 1.2
      line(ctx, f.X(s.x - dx), f.Y(U - sl * dx), f.X(s.x + dx), f.Y(U + sl * dx), { color: COLORS.violet, width: 1.5, dash: [4, 3] })
    }
    if (p.showForce) {
      const F = this.F(s, p, s.x)
      const len = clamp(F * 10, -70, 70)
      if (Math.abs(len) > 2) arrow(ctx, mx, my - 16, mx + len, my - 16, { color: COLORS.lime, width: 3, head: 8 })
    }
    dot(ctx, mx, my - 8, 8, COLORS.amber)

    // energy bars: kinetic and potential (relative to the bottom of the frame)
    const base = f.bottom
    const sc = (f.bottom - f.top) / (yMax - yMin)
    const bars = [['KE', KE, COLORS.pink], ['U', U - yMin, COLORS.cyan]]
    bars.forEach(([name, val, c], i) => {
      const bx = barX + i * 20
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)'
      roundRect(ctx, bx, f.top, 14, base - f.top, 4)
      ctx.fill()
      ctx.fillStyle = c
      const hh = clamp(val * sc, 0, base - f.top)
      if (hh > 0.5) {
        roundRect(ctx, bx, base - hh, 14, hh, 4)
        ctx.fill()
      }
      text(ctx, name, bx + 7, base + 12, { align: 'center', size: 10, color: c })
    })

    let rx = 8
    rx += readout(ctx, rx, 8, [['E ', COLORS.amber], [`${nice(s.E, 1)} J`, COLORS.text]], { size: 12 }) + 4
    rx += readout(ctx, rx, 8, [['KE ', COLORS.pink], [`${nice(KE, 1)} J`, COLORS.text]], { size: 12 }) + 4
    rx += readout(ctx, rx, 8, [['F ', COLORS.lime], [`${nice(this.F(s, p, s.x), 1)} N`, COLORS.text]], { size: 12 }) + 4
    if (p.preset === 'gravity') {
      if (s.escaped) text(ctx, 'Escaped!', f.right - 4, f.top + 12, { align: 'right', size: 13, weight: 700, color: COLORS.green })
      else if (s.beyond) text(ctx, `Off the chart, but turns back at ${nice(-p.GM / s.E, 0)} radii`, f.right - 4, f.top + 12, { align: 'right', size: 12, weight: 700, color: COLORS.amber })
      else if (s.launched && !s.running && s.x <= 1.001) text(ctx, 'Fell back', f.right - 4, f.top + 12, { align: 'right', size: 13, weight: 700, color: COLORS.red })
      else if (!s.launched) text(ctx, 'Set a launch speed, then Launch', f.right - 4, f.top + 12, { align: 'right', size: 11, color: COLORS.muted })
    } else if (!s.running && !s.drag) {
      text(ctx, p.editable ? 'Drag the marble or the squares' : p.hold ? 'Drag the marble to a spot' : 'Drag the marble, then let go', f.X(5), f.top + 12, { align: 'center', size: 11, color: COLORS.muted })
    }
  },

  pointerDown(s, pt, p, view) {
    const { f } = view.layout
    if (p.preset === 'gravity') return false
    const mx = f.X(s.x)
    const my = f.Y(this.U(s, p, s.x)) - 8
    if (Math.hypot(pt.x - mx, pt.y - my) < 36) {
      s.drag = { type: 'm' }
      s.running = false
      return true
    }
    if (p.editable) {
      for (let i = 0; i < s.h.length; i++) {
        if (Math.hypot(pt.x - f.X(i), pt.y - f.Y(s.h[i])) < 22) {
          s.drag = { type: 'h', i }
          return true
        }
      }
    }
    // tap elsewhere on the track: move the marble there
    const [wx] = f.toWorld(pt.x, pt.y)
    if (wx >= 0 && wx <= 10) {
      s.drag = { type: 'm' }
      s.running = false
      this.pointerMove(s, pt, p, view)
      return true
    }
    return false
  },

  pointerMove(s, pt, p, view) {
    if (!s.drag) return
    const { f } = view.layout
    const [wx, wy] = f.toWorld(pt.x, pt.y)
    if (s.drag.type === 'm') {
      s.x = clamp(Math.round(wx * 4) / 4, 0, 10)
      s.v = 0
      s.E = this.U(s, p, s.x)
    } else {
      s.h[s.drag.i] = clamp(Math.round(wy * 2) / 2, 0, p.yMax - 0.5)
      s.E = this.U(s, p, s.x) + 0.5 * s.v * s.v
    }
    s.changed = true
  },

  pointerUp(s, pt, p) {
    if (s.drag?.type === 'm' && !p.hold) s.running = true
    s.drag = null
    s.changed = true
  },

  action(s, id, p) {
    if (id === 'launch' && p.preset === 'gravity') {
      Object.assign(s, { x: 1, v: p.v0, vL: p.v0, running: true, escaped: false, beyond: false, launched: true })
      s.E = this.U(s, p, 1) + 0.5 * p.v0 * p.v0
    }
    if (id === 'reset') {
      const fresh = this.init(p)
      Object.assign(s, fresh)
    }
    if (id === 'stop') s.running = false
    if (id === 'nudge' && p.preset !== 'gravity') {
      s.v = 0.4
      s.E = this.U(s, p, s.x) + 0.08
      s.running = true
    }
    s.changed = true
  },

  output(s, p) {
    const U = this.U(s, p, s.x)
    const eq = this.equilibria(s, p)
    const near = eq.reduce((best, e) => (!best || Math.abs(e.x - s.x) < Math.abs(best.x - s.x) ? e : best), null)
    return {
      x: s.x,
      E: s.E,
      U,
      KE: Math.max(s.E - U, 0),
      force: this.F(s, p, s.x),
      atStable: !!near && near.stable && Math.abs(near.x - s.x) < 0.3 && !s.running ? 1 : 0,
      escaped: s.launched && !s.running ? (s.escaped ? 1 : 0) : null,
      escV: s.escaped ? s.vL : s.launched && !s.running ? 0 : null,
      v0: s.launched ? s.vL : p.v0,
      turning: this.turning(s, p),
    }
  },
}
