/**
 * collider: carts on a track (mode '1d') or pucks on a table (mode '2d').
 * 1d: cart 1 (mass m1, velocity v1) runs into cart 2 (m2, v2). Bounciness `e` is the coefficient of
 *   restitution: 1 is perfectly elastic, 0 makes them stick. Bars show each momentum and the total,
 *   with faint outlines for the values before the collision. `showCM` marks the center of mass;
 *   `zmf` redraws everything in the zero-momentum frame, where the center of mass stands still.
 * 2d: puck 1 slides along +x, offset sideways by `b`, into puck 2 at rest. After the hit, an inset
 *   adds the two outgoing momenta tip to tail on top of the incoming one.
 * Tap Go to run, Reset to start over. Velocities in m/s, masses in kg.
 */
import { COLORS, clamp, createFrame, clear, arrow, line, dot, text, readout, nice, roundRect } from '../../utils/draw.js'

const TRACK = 12
const W = 1 // cart width, m
const DEG = 180 / Math.PI

function collide1d(m1, m2, u1, u2, e) {
  const M = m1 + m2
  const P = m1 * u1 + m2 * u2
  return [(P + m2 * e * (u2 - u1)) / M, (P + m1 * e * (u1 - u2)) / M]
}

export default {
  defaults: { mode: '1d', m1: 2, m2: 1, v1: 3, v2: 0, e: 1, showCM: false, zmf: false, b: 0.6, r: 0.6 },
  aspect: 1.15,

  init(p) {
    const s = { t: 0, running: false, done: false, collided: false, stuck: false, after: null, key: '', trail1: [], trail2: [] }
    if (p.mode === '2d') {
      Object.assign(s, { a: [-5, p.b], b: [0, 0], ua: [p.v1, 0], ub: [0, 0] })
    } else {
      Object.assign(s, { x1: 3, x2: 7.5, u1: p.v1, u2: p.v2 })
    }
    return s
  },

  layout(w, h, p) {
    if (p.mode === '2d') {
      const f = createFrame({ x: 8, y: 40, w: w - 16, h: h - 48 }, [-6, 6, -4, 4], true)
      return { f }
    }
    const f = createFrame({ x: 14, y: 0, w: w - 28, h: 10 }, [0, TRACK, 0, 1], false)
    return { f, trackY: h * 0.36, barTop: h * 0.5 }
  },

  vcm(p) {
    return (p.m1 * p.v1 + p.m2 * p.v2) / (p.m1 + p.m2)
  },

  step(s, dt, p) {
    const key = `${p.mode}|${p.m1}|${p.m2}|${p.v1}|${p.v2}|${p.e}|${p.b}|${p.zmf}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p))
      s.key = key
      s.changed = true
    }
    if (!s.running) return
    if (p.mode === '2d') return this.step2d(s, dt, p)
    s.x1 += s.u1 * dt
    s.x2 += s.u2 * dt
    s.t += dt
    if (!s.collided && s.x2 - s.x1 <= W && s.u1 > s.u2) {
      const [a, b] = collide1d(p.m1, p.m2, s.u1, s.u2, p.e)
      s.u1 = a
      s.u2 = b
      s.collided = true
      s.stuck = p.e === 0
      s.after = { v1: a, v2: b }
      const gap = W - (s.x2 - s.x1)
      s.x1 -= gap / 2
      s.x2 += gap / 2
    }
    // stop when a cart leaves the visible track (in the frame being shown)
    const shift = p.zmf ? this.vcm(p) * s.t : 0
    const lo = Math.min(s.x1, s.x2) - shift
    const hi = Math.max(s.x1, s.x2) - shift
    if (lo < 0.6 || hi > TRACK - 0.6 || s.t > 10) {
      s.running = false
      s.done = true
    }
    s.changed = true
  },

  step2d(s, dt, p) {
    const r = p.r
    s.a[0] += s.ua[0] * dt
    s.a[1] += s.ua[1] * dt
    s.b[0] += s.ub[0] * dt
    s.b[1] += s.ub[1] * dt
    s.t += dt
    const dx = s.b[0] - s.a[0]
    const dy = s.b[1] - s.a[1]
    const d = Math.hypot(dx, dy)
    if (!s.collided && d <= 2 * r) {
      // back up to the exact moment of contact so the angles come out exact
      const wv = [s.ub[0] - s.ua[0], s.ub[1] - s.ua[1]]
      const A = wv[0] ** 2 + wv[1] ** 2
      const B = -2 * (dx * wv[0] + dy * wv[1])
      const C = d * d - 4 * r * r
      const tau = A > 0 ? (-B + Math.sqrt(Math.max(B * B - 4 * A * C, 0))) / (2 * A) : 0
      s.a = [s.a[0] - s.ua[0] * tau, s.a[1] - s.ua[1] * tau]
      s.b = [s.b[0] - s.ub[0] * tau, s.b[1] - s.ub[1] * tau]
      const ex = s.b[0] - s.a[0]
      const ey = s.b[1] - s.a[1]
      const ed = Math.hypot(ex, ey)
      const n = [ex / ed, ey / ed]
      const rel = (s.ua[0] - s.ub[0]) * n[0] + (s.ua[1] - s.ub[1]) * n[1]
      if (rel > 0) {
        const M = p.m1 + p.m2
        const ja = ((1 + p.e) * p.m2 * rel) / M
        const jb = ((1 + p.e) * p.m1 * rel) / M
        s.ua = [s.ua[0] - ja * n[0], s.ua[1] - ja * n[1]]
        s.ub = [s.ub[0] + jb * n[0], s.ub[1] + jb * n[1]]
        s.collided = true
        s.after = { ua: [...s.ua], ub: [...s.ub] }
      }
      s.a = [s.a[0] + s.ua[0] * tau, s.a[1] + s.ua[1] * tau]
      s.b = [s.b[0] + s.ub[0] * tau, s.b[1] + s.ub[1] * tau]
    }
    if (Math.round(s.t * 60) % 3 === 0) {
      s.trail1.push([...s.a])
      s.trail2.push([...s.b])
    }
    const out = (q) => Math.abs(q[0]) > 6.5 || Math.abs(q[1]) > 4.5
    const still = (u) => Math.hypot(u[0], u[1]) < 1e-6
    if ((out(s.a) || still(s.ua)) && (out(s.b) || still(s.ub)) && (s.collided || out(s.a))) {
      s.running = false
      s.done = true
    }
    if (s.t > 8) {
      s.running = false
      s.done = true
    }
    s.changed = true
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    clear(ctx, w, h)
    if (p.mode === '2d') return this.draw2d(ctx, s, p, view)
    const { f, trackY, barTop } = view.layout
    const vcm = this.vcm(p)
    const frameV = p.zmf ? vcm : 0
    const shift = p.zmf ? vcm * s.t - (6 - (p.m1 * 3 + p.m2 * 7.5) / (p.m1 + p.m2)) : 0
    const X = (x) => f.X(x - shift)
    line(ctx, f.left, trackY, f.right, trackY, { color: COLORS.axis, width: 2 })
    if (p.zmf) text(ctx, 'zero-momentum frame', w - 8, 21, { align: 'right', size: 10, weight: 700, color: COLORS.amber })
    const cart = (x, m, color, u, label) => {
      const hh = 12 + 6 * m
      const cx = X(x)
      const ww = W * f.sx
      ctx.fillStyle = color
      roundRect(ctx, cx - ww / 2, trackY - hh - 2, ww, hh, 4)
      ctx.fill()
      text(ctx, `${m} kg`, cx, trackY - hh / 2 - 2, { align: 'center', size: 10, weight: 700 })
      const uf = u - frameV
      if (Math.abs(uf) > 0.02) arrow(ctx, cx, trackY - hh - 12, cx + uf * 12, trackY - hh - 12, { color: COLORS.cyan, width: 2.5, head: 8 })
      text(ctx, label, cx, trackY + 12, { align: 'center', size: 10, color: COLORS.muted })
    }
    cart(s.x1, p.m1, '#0e7490', s.u1, `${nice(s.u1 - frameV, 1)} m/s`)
    cart(s.x2, p.m2, '#9d174d', s.u2, `${nice(s.u2 - frameV, 1)} m/s`)
    if (p.showCM || p.zmf) {
      const xc = (p.m1 * s.x1 + p.m2 * s.x2) / (p.m1 + p.m2)
      const cx = X(xc)
      ctx.fillStyle = COLORS.amber
      ctx.beginPath()
      ctx.moveTo(cx, trackY + 22)
      ctx.lineTo(cx - 7, trackY + 34)
      ctx.lineTo(cx + 7, trackY + 34)
      ctx.closePath()
      ctx.fill()
      text(ctx, 'CM', cx + 10, trackY + 30, { size: 10, color: COLORS.amber })
    }

    // momentum bars, in the frame being shown
    const p1 = p.m1 * (s.u1 - frameV)
    const p2 = p.m2 * (s.u2 - frameV)
    const p10 = p.m1 * (p.v1 - frameV)
    const p20 = p.m2 * (p.v2 - frameV)
    const K = 0.5 * p.m1 * (s.u1 - frameV) ** 2 + 0.5 * p.m2 * (s.u2 - frameV) ** 2
    const K0 = 0.5 * p.m1 * (p.v1 - frameV) ** 2 + 0.5 * p.m2 * (p.v2 - frameV) ** 2
    const pmax = Math.max(Math.abs(p10) + Math.abs(p20), 1)
    const cx0 = w / 2 + 10
    const half = (w - 120) / 2
    const rowH = (h - barTop - 20) / 4
    const rows = [
      ['p₁', p1, p10, COLORS.cyan, pmax],
      ['p₂', p2, p20, COLORS.pink, pmax],
      ['total p', p1 + p2, p10 + p20, COLORS.amber, pmax],
      ['KE', K, K0, COLORS.lime, Math.max(K0, 1)],
    ]
    line(ctx, cx0, barTop - 6, cx0, barTop + rowH * 3 - 6, { color: COLORS.axis, width: 1 })
    rows.forEach(([name, val, before, color, max], i) => {
      const yy = barTop + i * rowH
      const len = (val / max) * half
      const len0 = (before / max) * half
      const isKE = name === 'KE'
      const x0 = cx0
      const k = 1
      ctx.strokeStyle = color
      ctx.globalAlpha = 0.45
      ctx.lineWidth = 1
      ctx.strokeRect(Math.min(x0, x0 + len0 * k), yy, Math.abs(len0 * k), rowH * 0.55)
      ctx.globalAlpha = 1
      ctx.fillStyle = color
      if (Math.abs(len) > 0.5) ctx.fillRect(Math.min(x0, x0 + len * k), yy, Math.abs(len * k), rowH * 0.55)
      text(ctx, name, 8, yy + rowH * 0.28, { size: 11, color })
      text(ctx, isKE ? `${nice(val, 1)} J` : `${nice(val, 1)}`, w - 8, yy + rowH * 0.28, { align: 'right', size: 11, color: COLORS.text })
    })
    let rx = 8
    rx += readout(ctx, rx, 8, [['v(CM) ', COLORS.amber], [`${nice(vcm, 2)} m/s`, COLORS.text]], { size: 12 }) + 4
    readout(ctx, rx, 8, [['e ', COLORS.muted], [`${nice(p.e, 2)}`, COLORS.text]], { size: 12 })
    if (!s.running && !s.done) text(ctx, 'Tap Go', w / 2, 52, { align: 'center', size: 12, color: COLORS.muted })
    if (s.collided && K0 > 0) text(ctx, `kinetic energy kept: ${nice((100 * K) / K0, 0)}%`, w / 2, 52, { align: 'center', size: 11, color: COLORS.lime })
  },

  draw2d(ctx, s, p, view) {
    const { w, h } = view
    const { f } = view.layout
    const r = p.r
    ctx.save()
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)'
    ctx.strokeRect(f.left, f.top, f.right - f.left, f.bottom - f.top)
    ctx.restore()
    const trail = (pts, color) => {
      if (pts.length < 2) return
      ctx.save()
      ctx.strokeStyle = color
      ctx.globalAlpha = 0.5
      ctx.setLineDash([3, 4])
      ctx.beginPath()
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(f.X(x), f.Y(y)) : ctx.moveTo(f.X(x), f.Y(y))))
      ctx.stroke()
      ctx.restore()
    }
    trail(s.trail1, COLORS.cyan)
    trail(s.trail2, COLORS.pink)
    if (!s.running && !s.collided) line(ctx, f.X(-6), f.Y(p.b), f.X(6), f.Y(p.b), { color: COLORS.cyan, dash: [2, 5], width: 1, alpha: 0.4 })
    const puck = (q, m, color, u) => {
      dot(ctx, f.X(q[0]), f.Y(q[1]), r * f.sx, color)
      text(ctx, `${m}`, f.X(q[0]), f.Y(q[1]), { align: 'center', size: 10, weight: 700, color: '#0b1020' })
      if (Math.hypot(u[0], u[1]) > 0.05) arrow(ctx, f.X(q[0]), f.Y(q[1]), f.X(q[0] + u[0] * 0.5), f.Y(q[1] + u[1] * 0.5), { color: COLORS.text, width: 2, head: 7 })
    }
    puck(s.a, p.m1, COLORS.cyan, s.ua)
    puck(s.b, p.m2, COLORS.pink, s.ub)

    // momentum inset: incoming total (dashed) and the outgoing pair tip to tail
    const ix = f.left + 12
    const iy = f.bottom - 14
    const k = 64 / Math.max(p.m1 * p.v1, 0.5)
    arrow(ctx, ix, iy, ix + p.m1 * p.v1 * k, iy, { color: COLORS.amber, width: 2, head: 7, dash: [4, 3] })
    if (s.after) {
      const pa = [p.m1 * s.after.ua[0], p.m1 * s.after.ua[1]]
      const pb = [p.m2 * s.after.ub[0], p.m2 * s.after.ub[1]]
      arrow(ctx, ix, iy, ix + pa[0] * k, iy - pa[1] * k, { color: COLORS.cyan, width: 2.5, head: 7 })
      arrow(ctx, ix + pa[0] * k, iy - pa[1] * k, ix + (pa[0] + pb[0]) * k, iy - (pa[1] + pb[1]) * k, { color: COLORS.pink, width: 2.5, head: 7 })
    }
    text(ctx, 'momentum', ix, iy + 10, { size: 9, color: COLORS.faint })

    const o = this.output(s, p)
    let rx = 8
    if (o.angle !== null) {
      rx += readout(ctx, rx, 8, [['between paths ', COLORS.muted], [`${nice(o.angle, 0)}°`, COLORS.text]], { size: 12 }) + 4
      readout(ctx, rx, 8, [['puck 2 ', COLORS.pink], [`${nice(o.angle2, 0)}°`, COLORS.text]], { size: 12 })
    } else {
      readout(ctx, rx, 8, [['offset ', COLORS.cyan], [`${nice(p.b, 1)} m`, COLORS.text]], { size: 12 })
      if (!s.running) text(ctx, 'Tap Go', w / 2, h - 16, { align: 'center', size: 12, color: COLORS.muted })
    }
  },

  action(s, id, p) {
    if (id === 'go') {
      if (s.done || s.t > 0) Object.assign(s, this.init(p), { key: s.key })
      s.running = true
    }
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key })
    s.changed = true
  },

  output(s, p) {
    if (p.mode === '2d') {
      if (!s.after) return { angle: null, angle2: null, angle1: null, collided: 0, missed: s.done ? 1 : 0 }
      const { ua, ub } = s.after
      const sa = Math.hypot(...ua)
      const sb = Math.hypot(...ub)
      const angle = sa < 1e-6 || sb < 1e-6 ? null : Math.acos(clamp((ua[0] * ub[0] + ua[1] * ub[1]) / (sa * sb), -1, 1)) * DEG
      return {
        angle,
        angle1: sa < 1e-6 ? 0 : Math.abs(Math.atan2(ua[1], ua[0]) * DEG),
        angle2: Math.abs(Math.atan2(ub[1], ub[0]) * DEG),
        speed1: sa,
        speed2: sb,
        collided: 1,
        pTotal: [p.m1 * ua[0] + p.m2 * ub[0], p.m1 * ua[1] + p.m2 * ub[1]],
      }
    }
    const K0 = 0.5 * p.m1 * p.v1 ** 2 + 0.5 * p.m2 * p.v2 ** 2
    const K = 0.5 * p.m1 * s.u1 ** 2 + 0.5 * p.m2 * s.u2 ** 2
    return {
      p1: p.m1 * s.u1,
      p2: p.m2 * s.u2,
      pTotal: p.m1 * s.u1 + p.m2 * s.u2,
      vcm: this.vcm(p),
      ke: K,
      keBefore: K0,
      v1After: s.after ? s.after.v1 : null,
      v2After: s.after ? s.after.v2 : null,
      keKept: s.after && K0 > 0 ? K / K0 : null,
      collided: s.collided ? 1 : 0,
    }
  },
}
