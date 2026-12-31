/**
 * lever: torque as a turning effect, two modes.
 * mode 'wrench': a wrench on a bolt at the origin. Drag the tip of the force arrow (snapped to 5 N and 15°).
 *   The shaded parallelogram spanned by r and F has area |r × F| = r F sin θ, the torque. The dashed
 *   line from the bolt is the lever arm, the perpendicular distance to the force's line of action.
 *   `r` sets where along the handle the force acts. The bolt turns once the torque reaches `need`.
 * mode 'seesaw': a beam on a center pivot. Mass m1 sits at x1 (left of the pivot); drag mass m2 along
 *   the right arm. The beam tips toward the larger turning effect and levels when m1 |x1| = m2 x2.
 * g = 10. Counterclockwise torque is positive.
 */
import { COLORS, clamp, snapTo, createFrame, clear, arrow, line, dot, text, readout, nice, roundRect, DEG } from '../../utils/draw.js'

const SF = 0.01 // meters of drawing per newton of force
const G = 10

export default {
  defaults: { mode: 'wrench', r: 0.5, need: 30, F0: 40, ang0: 60, m1: 3, x1: -1, m2: 2, x2: 0.5 },
  aspect: 1.25,

  init(p) {
    return { F: p.F0, ang: p.ang0, x2: p.x2, tilt: 0, bolt: 0, drag: null, key: '' }
  },

  layout(w, h, p) {
    if (p.mode === 'seesaw') return { f: createFrame({ x: 14, y: 44, w: w - 28, h: h - 70 }, [-2.3, 2.3, -1.1, 1.2]) }
    return { f: createFrame({ x: 14, y: 44, w: w - 28, h: h - 64 }, [-0.35, 1.35, -0.75, 0.75]) }
  },

  torque(s, p) {
    if (p.mode === 'seesaw') return -G * (p.m1 * p.x1 + p.m2 * s.x2)
    return p.r * s.F * Math.sin(s.ang * DEG)
  },

  step(s, dt, p) {
    const key = `${p.mode}|${p.m1}|${p.x1}|${p.m2}|${p.F0}|${p.ang0}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p))
      s.key = key
      s.changed = true
    }
    if (p.mode === 'seesaw') {
      const target = clamp(this.torque(s, p) * 1.2, -12, 12)
      const nt = s.tilt + (target - s.tilt) * Math.min(1, dt * 5)
      if (Math.abs(nt - s.tilt) > 1e-4) {
        s.tilt = nt
        s.changed = true
      }
    } else if (this.torque(s, p) >= p.need - 1e-9) {
      s.bolt += dt * 90
      s.changed = true
    }
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f } = view.layout
    clear(ctx, w, h)
    if (p.mode === 'seesaw') return this.drawSeesaw(ctx, s, p, view)
    const tau = this.torque(s, p)
    const O = [f.X(0), f.Y(0)]
    // wrench handle
    ctx.fillStyle = '#475569'
    roundRect(ctx, f.X(0), f.Y(0.05), f.X(1.05) - f.X(0), f.Y(-0.05) - f.Y(0.05), 6)
    ctx.fill()
    // bolt (hexagon) turns once the torque is enough
    ctx.save()
    ctx.translate(O[0], O[1])
    ctx.rotate(-s.bolt * DEG)
    ctx.beginPath()
    for (let i = 0; i < 6; i++) ctx.lineTo(16 * Math.cos((i * 60) * DEG), 16 * Math.sin((i * 60) * DEG))
    ctx.closePath()
    ctx.fillStyle = '#94a3b8'
    ctx.fill()
    line(ctx, 0, 0, 14, 0, { color: COLORS.bg, width: 2 })
    ctx.restore()
    // where the force acts
    const Rx = p.r
    const Fx = s.F * SF * Math.cos(s.ang * DEG)
    const Fy = s.F * SF * Math.sin(s.ang * DEG)
    // parallelogram: its area is the torque
    ctx.fillStyle = 'rgba(251, 191, 36, 0.22)'
    ctx.beginPath()
    ctx.moveTo(f.X(0), f.Y(0))
    ctx.lineTo(f.X(Rx), f.Y(0))
    ctx.lineTo(f.X(Rx + Fx), f.Y(Fy))
    ctx.lineTo(f.X(Fx), f.Y(Fy))
    ctx.closePath()
    ctx.fill()
    line(ctx, f.X(0), f.Y(0), f.X(Fx), f.Y(Fy), { color: COLORS.amber, dash: [3, 4], width: 1, alpha: 0.7 })
    line(ctx, f.X(Fx), f.Y(Fy), f.X(Rx + Fx), f.Y(Fy), { color: COLORS.amber, dash: [3, 4], width: 1, alpha: 0.7 })
    // the force's line of action and the lever arm
    const ux = Math.cos(s.ang * DEG)
    const uy = Math.sin(s.ang * DEG)
    line(ctx, f.X(Rx - ux * 2), f.Y(-uy * 2), f.X(Rx + ux * 2), f.Y(uy * 2), { color: COLORS.lime, dash: [2, 5], width: 1, alpha: 0.45 })
    const tdot = -Rx * ux
    const foot = [Rx + tdot * ux, tdot * uy]
    const arm = Math.abs(Rx * uy)
    if (arm > 0.01) {
      line(ctx, f.X(0), f.Y(0), f.X(foot[0]), f.Y(foot[1]), { color: COLORS.violet, dash: [5, 4], width: 2 })
      text(ctx, `lever arm ${nice(arm, 2)} m`, f.X(foot[0]) + (foot[0] >= 0 ? 6 : -6), f.Y(foot[1]) + (foot[1] <= 0 ? 12 : -12), { align: foot[0] >= 0 ? 'left' : 'right', size: 10, color: COLORS.violet })
    }
    // r arrow along the handle, F arrow at its tip
    arrow(ctx, f.X(0), f.Y(0) + 0, f.X(Rx), f.Y(0), { color: COLORS.cyan, width: 2.5, head: 8 })
    text(ctx, 'r', f.X(Rx / 2), f.Y(0) + 14, { align: 'center', size: 12, weight: 700, color: COLORS.cyan })
    if (s.F > 0) arrow(ctx, f.X(Rx), f.Y(0), f.X(Rx + Fx), f.Y(Fy), { color: COLORS.lime, width: 3.5, head: 11 })
    dot(ctx, f.X(Rx + Fx), f.Y(Fy), s.drag ? 9 : 7, COLORS.lime, 0.35)
    text(ctx, 'F', f.X(Rx + Fx) + 10, f.Y(Fy) - 8, { size: 12, weight: 700, color: COLORS.lime })
    text(ctx, `θ ${nice(s.ang, 0)}°`, f.X(Rx) + 14, f.Y(0) + 14, { size: 10, color: COLORS.muted })

    let x = 8
    x += readout(ctx, x, 8, [['τ ', COLORS.amber], [`${nice(tau, 1)} N·m`, COLORS.text]], { size: 12 }) + 4
    x += readout(ctx, x, 8, [['F ', COLORS.lime], [`${s.F} N`, COLORS.text]], { size: 12 }) + 4
    readout(ctx, x, 8, [['r ', COLORS.cyan], [`${p.r} m`, COLORS.text]], { size: 12 })
    const ok = tau >= p.need - 1e-9
    text(ctx, ok ? `The bolt turns: ${nice(tau, 1)} N·m is enough` : `The bolt needs ${p.need} N·m. Drag the green arrow tip.`, w / 2, h - 10, { align: 'center', size: 11, color: ok ? COLORS.green : COLORS.muted })
  },

  drawSeesaw(ctx, s, p, view) {
    const { w, h } = view
    const { f } = view.layout
    const th = s.tilt * DEG
    const P = (x, y = 0) => [f.X(x * Math.cos(th) - y * Math.sin(th)), f.Y(x * Math.sin(th) + y * Math.cos(th))]
    // pivot
    ctx.fillStyle = '#475569'
    ctx.beginPath()
    ctx.moveTo(f.X(0), f.Y(0))
    ctx.lineTo(f.X(-0.25), f.Y(-0.45))
    ctx.lineTo(f.X(0.25), f.Y(-0.45))
    ctx.closePath()
    ctx.fill()
    line(ctx, f.X(-2.3), f.Y(-0.45), f.X(2.3), f.Y(-0.45), { color: COLORS.axis })
    // beam with tick marks every 0.5 m
    const a = P(-2.1)
    const b = P(2.1)
    line(ctx, a[0], a[1], b[0], b[1], { color: '#cbd5e1', width: 6 })
    for (let x = -2; x <= 2.001; x += 0.5) {
      const q = P(x, -0.08)
      text(ctx, `${Math.abs(x)}`, q[0], q[1] + 8, { align: 'center', size: 9, color: COLORS.faint })
    }
    dot(ctx, f.X(0), f.Y(0), 4, COLORS.text)
    // masses as boxes resting on the beam, size grows with mass
    const box = (x, m, c, label) => {
      const side = 0.18 + 0.06 * m
      const corners = [P(x - side / 2, 0.03), P(x + side / 2, 0.03), P(x + side / 2, 0.03 + side), P(x - side / 2, 0.03 + side)]
      ctx.fillStyle = c
      ctx.beginPath()
      corners.forEach(([u, v], i) => (i ? ctx.lineTo(u, v) : ctx.moveTo(u, v)))
      ctx.closePath()
      ctx.fill()
      const mid = P(x, 0.03 + side / 2)
      text(ctx, label, mid[0], mid[1], { align: 'center', size: 10, weight: 700, color: '#e2e8f0' })
      return P(x, 0.03 + side)
    }
    box(p.x1, p.m1, '#0e7490', `${p.m1} kg`)
    const top2 = box(s.x2, p.m2, s.drag ? '#be185d' : '#9d174d', `${p.m2} kg`)
    // weights and their lever arms
    const w1 = P(p.x1, 0.03)
    const w2 = P(s.x2, 0.03)
    arrow(ctx, w1[0], w1[1] + 2, w1[0], w1[1] + 2 + p.m1 * 12, { color: COLORS.red, width: 2.5, head: 7 })
    arrow(ctx, w2[0], w2[1] + 2, w2[0], w2[1] + 2 + p.m2 * 12, { color: COLORS.red, width: 2.5, head: 7 })
    const yArm = f.Y(-0.8)
    line(ctx, f.X(p.x1), yArm, f.X(0), yArm, { color: COLORS.cyan, width: 2 })
    line(ctx, f.X(0), yArm, f.X(s.x2), yArm, { color: COLORS.pink, width: 2 })
    text(ctx, `${p.m1 * G} N × ${Math.abs(p.x1)} m = ${nice(p.m1 * G * Math.abs(p.x1), 1)}`, f.X(p.x1 / 2), yArm + 12, { align: 'center', size: 10, color: COLORS.cyan })
    text(ctx, `${p.m2 * G} N × ${s.x2} m = ${nice(p.m2 * G * s.x2, 1)}`, f.X(s.x2 / 2) + 6, yArm + 12, { align: s.x2 < 0.8 ? 'left' : 'center', size: 10, color: COLORS.pink })
    if (!s.drag && s.x2 === p.x2) text(ctx, 'drag', top2[0], top2[1] - 10, { align: 'center', size: 10, color: COLORS.muted })
    const tau = this.torque(s, p)
    const bal = Math.abs(tau) < 1e-6
    readout(ctx, 8, 8, [['net τ ', COLORS.amber], [`${nice(tau, 1)} N·m`, COLORS.text]], { size: 12 })
    text(ctx, bal ? 'Balanced' : tau > 0 ? 'Tips left' : 'Tips right', w - 10, 21, { align: 'right', size: 12, weight: 700, color: bal ? COLORS.green : COLORS.muted })
  },

  pointerDown(s, pt, p, view) {
    const { f } = view.layout
    if (p.mode === 'seesaw') {
      const th = s.tilt * DEG
      const side = 0.18 + 0.06 * p.m2
      const cx = f.X(s.x2 * Math.cos(th) - (0.03 + side / 2) * Math.sin(th))
      const cy = f.Y(s.x2 * Math.sin(th) + (0.03 + side / 2) * Math.cos(th))
      if (Math.hypot(pt.x - cx, pt.y - cy) > 44) return false
      s.drag = 'm2'
      return true
    }
    const tx = f.X(p.r + s.F * SF * Math.cos(s.ang * DEG))
    const ty = f.Y(s.F * SF * Math.sin(s.ang * DEG))
    if (Math.hypot(pt.x - tx, pt.y - ty) > 40) return false
    s.drag = 'F'
    s.changed = true
    return true
  },

  pointerMove(s, pt, p, view) {
    if (!s.drag) return
    const [wx, wy] = view.layout.f.toWorld(pt.x, pt.y)
    if (s.drag === 'm2') {
      const x = clamp(snapTo(wx, 0.25), 0.25, 2)
      if (x !== s.x2) {
        s.x2 = x
        s.changed = true
      }
      return
    }
    const dx = wx - p.r
    const dy = wy
    const F = clamp(snapTo(Math.hypot(dx, dy) / SF, 5), 0, 50)
    let ang = snapTo(Math.atan2(dy, dx) / DEG, 15)
    if (ang < 0) ang += 360
    if (F !== s.F || ang !== s.ang) {
      s.F = F
      s.ang = ang % 360
      s.changed = true
    }
  },

  pointerUp(s) {
    s.drag = null
    s.changed = true
  },

  action(s, id, p) {
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key })
    s.changed = true
  },

  output(s, p) {
    const tau = this.torque(s, p)
    return {
      torque: tau,
      netTorque: tau,
      F: s.F,
      angle: s.ang,
      r: p.r,
      arm: Math.abs(p.r * Math.sin(s.ang * DEG)),
      turning: p.mode === 'wrench' && tau >= p.need - 1e-9 ? 1 : 0,
      x2: s.x2,
      balanced: p.mode === 'seesaw' && Math.abs(tau) < 1e-6 ? 1 : 0,
    }
  },
}
