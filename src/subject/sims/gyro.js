/**
 * gyro: a spinning bicycle wheel (m = 2 kg, I = 0.2 kg·m²) on an axle whose far end rests on a post.
 * Gravity at the wheel's center, a distance d from the pivot, gives a horizontal torque τ = m g d.
 * Torque is the rate of change of L, so each instant adds τ dt to L, at right angles to it: L swings
 * around the post without falling, at Ω = τ / L = m g d / (I ω). With the spin at zero the wheel just falls.
 * The inset is the view from above: L as an arrow, τ dt at its tip, pushing it around the circle.
 * g = 10.
 */
import { COLORS, clamp, clear, arrow, line, dot, circle, text, readout, nice, DEG } from '../../utils/draw.js'

const M = 2
const I = 0.2
const R = 0.2 // drawn radius; the physics uses I directly
const G = 10
const EL = 22 * DEG

export default {
  defaults: { spin: 20, d: 0.2, showInset: true },
  aspect: 1,

  init() {
    return { phi: 0, psi: 0, dpsi: 0, spinAngle: 0, tips: [], key: '' }
  },

  layout(w, h) {
    return { cx: w * 0.4, cy: h * 0.4, S: Math.min(w, h) * 0.85, inset: { x: w - 64, y: h - 84, r: 46 } }
  },

  step(s, dt, p) {
    const key = `${p.spin}|${p.d}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p))
      s.key = key
      s.changed = true
    }
    s.spinAngle += p.spin * dt * 0.25
    if (p.spin > 0) {
      s.phi += ((M * G * p.d) / (I * p.spin)) * dt
      s.tips.push(s.phi)
      if (s.tips.length > 240) s.tips.shift()
    } else {
      // no spin: it swings down about the pivot like a pendulum, with some damping
      const Ip = M * p.d * p.d + I / 2
      const acc = ((M * G * p.d) / Ip) * Math.cos(s.psi) - 1.2 * s.dpsi
      s.dpsi += acc * dt
      s.psi = Math.min(s.psi + s.dpsi * dt, 160 * DEG)
    }
    s.changed = true
  },

  P(view, x, y, z) {
    const { cx, cy, S } = view.layout
    return [cx + S * x, cy - S * (z * Math.cos(EL) + y * Math.sin(EL))]
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    clear(ctx, w, h)
    const P = (x, y, z) => this.P(view, x, y, z)
    // floor and post
    const floorZ = -0.4
    ctx.strokeStyle = COLORS.grid
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let a = 0; a <= 360; a += 6) {
      const [u, v] = P(0.42 * Math.cos(a * DEG), 0.42 * Math.sin(a * DEG), floorZ)
      a ? ctx.lineTo(u, v) : ctx.moveTo(u, v)
    }
    ctx.stroke()
    const base = P(0, 0, floorZ)
    const top = P(0, 0, 0)
    line(ctx, base[0], base[1], top[0], top[1], { color: '#64748b', width: 5 })
    // axle direction
    const cp = Math.cos(s.psi)
    const u = [cp * Math.cos(s.phi), cp * Math.sin(s.phi), -Math.sin(s.psi)]
    const e1 = [-Math.sin(s.phi), Math.cos(s.phi), 0]
    const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]]
    const C = [p.d * u[0], p.d * u[1], p.d * u[2]]
    const end = P(u[0] * (p.d + 0.08), u[1] * (p.d + 0.08), u[2] * (p.d + 0.08))
    line(ctx, top[0], top[1], end[0], end[1], { color: '#cbd5e1', width: 3 })
    // rim and spokes
    const rim = (a) => P(C[0] + R * (Math.cos(a) * e1[0] + Math.sin(a) * e2[0]), C[1] + R * (Math.cos(a) * e1[1] + Math.sin(a) * e2[1]), C[2] + R * (Math.cos(a) * e1[2] + Math.sin(a) * e2[2]))
    const c0 = P(C[0], C[1], C[2])
    for (let k = 0; k < 6; k++) {
      const q = rim(s.spinAngle + (k * Math.PI) / 3)
      line(ctx, c0[0], c0[1], q[0], q[1], { color: k === 0 ? COLORS.amber : '#64748b', width: k === 0 ? 2 : 1 })
    }
    ctx.strokeStyle = '#94a3b8'
    ctx.lineWidth = 4
    ctx.beginPath()
    for (let i = 0; i <= 48; i++) {
      const [x, y] = rim((i / 48) * 2 * Math.PI)
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
    }
    ctx.stroke()
    dot(ctx, top[0], top[1], 4, COLORS.text)

    const L = I * p.spin
    const tau = M * G * p.d
    // weight at the center
    arrow(ctx, c0[0], c0[1], c0[0], c0[1] + 40, { color: COLORS.red, width: 2.5, head: 8 })
    text(ctx, 'mg', c0[0] + 6, c0[1] + 34, { size: 10, color: COLORS.red })
    if (p.spin > 0) {
      // L along the axle from the pivot, τ at its tip (horizontal, at right angles to L)
      const kL = 0.05
      const Lt = [u[0] * L * kL, u[1] * L * kL, u[2] * L * kL]
      const a0 = P(0, 0, 0.0)
      const a1 = P(Lt[0], Lt[1], Lt[2] + 0.0)
      arrow(ctx, a0[0], a0[1] - 2, a1[0], a1[1] - 2, { color: COLORS.pink, width: 3, head: 10 })
      text(ctx, 'L', a1[0] + 6, a1[1] - 12, { size: 12, weight: 700, color: COLORS.pink })
      const kT = 0.04
      const tv = [-u[1] * tau * kT, u[0] * tau * kT, 0]
      const b1 = P(Lt[0] + tv[0], Lt[1] + tv[1], Lt[2])
      arrow(ctx, a1[0], a1[1] - 2, b1[0], b1[1] - 2, { color: COLORS.lime, width: 2.5, head: 8 })
      text(ctx, 'τ', b1[0] + 4, b1[1] - 10, { size: 12, weight: 700, color: COLORS.lime })
    }

    // view from above
    if (p.showInset) {
      const { x, y, r } = view.layout.inset
      circle(ctx, x, y, r + 8, { color: COLORS.grid, width: 1 })
      text(ctx, 'from above', x, y - r - 16, { align: 'center', size: 10, color: COLORS.faint })
      if (p.spin > 0) {
        const rr = r * clamp(L / 8, 0.35, 1)
        circle(ctx, x, y, rr, { color: COLORS.pink, dash: [3, 4], width: 1, alpha: 0.5 })
        const tx = x + rr * Math.cos(s.phi)
        const ty = y - rr * Math.sin(s.phi)
        arrow(ctx, x, y, tx, ty, { color: COLORS.pink, width: 2.5, head: 8 })
        const dl = 14 * clamp(tau / L, 0.3, 2)
        arrow(ctx, tx, ty, tx - dl * Math.sin(s.phi), ty - dl * Math.cos(s.phi), { color: COLORS.lime, width: 2.2, head: 6 })
        text(ctx, 'τ dt', tx - dl * Math.sin(s.phi) + 4, ty - dl * Math.cos(s.phi) - 8, { size: 9, color: COLORS.lime })
      } else text(ctx, 'no L', x, y + 14, { align: 'center', size: 10, color: COLORS.muted })
      dot(ctx, x, y, 3, COLORS.text)
    }

    let rx = 8
    rx += readout(ctx, rx, 8, [['L ', COLORS.pink], [`${nice(L, 1)}`, COLORS.text]], { size: 12 }) + 4
    rx += readout(ctx, rx, 8, [['τ ', COLORS.lime], [`${nice(tau, 1)} N·m`, COLORS.text]], { size: 12 }) + 4
    if (p.spin > 0) readout(ctx, rx, 8, [['Ω ', COLORS.amber], [`${nice(tau / L, 2)} rad/s`, COLORS.text]], { size: 12 })
    text(ctx, p.spin > 0 ? `L turns, it does not fall: one lap in ${nice((2 * Math.PI * L) / tau, 1)} s` : 'No spin, no angular momentum: it just falls', w / 2, h - 10, { align: 'center', size: 11, color: COLORS.muted })
  },

  output(s, p) {
    const L = I * p.spin
    const tau = M * G * p.d
    return {
      Omega: p.spin > 0 ? tau / L : null,
      L,
      torque: tau,
      lap: p.spin > 0 ? (2 * Math.PI * L) / tau : null,
      spin: p.spin,
      d: p.d,
      fell: s.psi > 45 * DEG ? 1 : 0,
    }
  },
}
