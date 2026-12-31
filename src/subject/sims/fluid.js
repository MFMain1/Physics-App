/**
 * fluid: two pictures of still and moving water.
 * mode 'float': a tank 5 m deep with a 1 m cube in it. The block's density is `rho`, the liquid's
 *   is `rhoF` (kg/m³). Small arrows on the block's faces show the water pressure there, which grows
 *   with depth; their imbalance is the buoyant force (cyan), compared with the weight (amber).
 *   Drag the block to push it under or lift it, and let go to watch it bob back. Drag the gauge to
 *   read the pressure at any depth (gauge pressure, above the air's).
 * mode 'pipe': water flowing through a pipe that narrows by `ratio`. Tracer dots speed up in the
 *   narrow part (continuity) and the gauge columns show the pressure dropping there (Bernoulli).
 * g = 10 m/s², so each meter of water adds 10 kPa.
 */
import { COLORS, clamp, clear, arrow, line, dot, text, readout, nice, roundRect } from '../../utils/draw.js'

const DEPTH = 5
const G = 10

export default {
  defaults: { mode: 'float', rho: 600, rhoF: 1000, showProbe: true, v1: 2, ratio: 2, P1: 30, damping: 1.6 },
  aspect: 1.1,

  init(p) {
    const s = { y: 0, vy: 0, drag: null, probe: { x: 4.6, d: 2 }, dots: [], t: 0 }
    // start the block at its floating depth (or on the floor if it sinks)
    s.y = this.restY(p)
    for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) s.dots.push({ u: (i + 0.5 * (r % 2)) / 12, eta: -0.72 + (r * 1.44) / 3 })
    return s
  },

  /** Height of the block's bottom face (m, water surface at 0) when it is at rest. */
  restY(p) {
    if (p.rho >= p.rhoF) return -DEPTH
    return -p.rho / p.rhoF
  },

  layout(w, h, p) {
    if (p.mode === 'pipe') {
      const left = 16
      const right = w - 16
      const cy = h * 0.78
      const H1 = Math.min(56, h * 0.18)
      const colTop = 46
      const colBase = cy - H1 / 2
      return { left, right, cy, H1, colTop, colBase }
    }
    const top = 56
    const air = 1.2
    const scale = Math.min((h - top - 40) / (DEPTH + air), (w - 24) / 6.4)
    const left = (w - 6 * scale) / 2
    const Y = (y) => top + (air - y) * scale
    const X = (x) => left + x * scale
    return { scale, left, top, air, X, Y, toWorld: (px, py) => [(px - left) / scale, air - (py - top) / scale] }
  },

  submerged(s) {
    return clamp(-s.y, 0, 1)
  },

  step(s, dt, p) {
    const key = `${p.mode}|${p.rho}|${p.rhoF}`
    if (key !== s.key) {
      if (s.key && p.mode === 'float') {
        s.vy = 0
        s.y = this.restY(p)
      }
      s.key = key
      s.changed = true
    }
    if (p.mode === 'pipe') {
      const v2 = p.v1 * p.ratio
      for (const d of s.dots) {
        const v = d.u < 0.42 ? p.v1 : d.u > 0.58 ? v2 : p.v1 * this.areaRatio(p, d.u)
        d.u += (v * dt) / 14
        if (d.u > 1) d.u -= 1
      }
      s.changed = true
      return
    }
    if (s.drag?.type === 'block') return
    // block dynamics: buoyancy minus weight, with water drag
    const m = p.rho
    const sub = this.submerged(s)
    const B = p.rhoF * G * sub
    const W = p.rho * G
    let a = (B - W) / m - p.damping * s.vy * (sub > 0 ? 1 : 0.1)
    s.vy += a * dt
    s.y += s.vy * dt
    if (s.y <= -DEPTH) {
      s.y = -DEPTH
      if (s.vy < 0) s.vy = 0
    }
    if (s.y > 0.9) {
      s.y = 0.9
      s.vy = Math.min(s.vy, 0)
    }
    if (Math.abs(s.vy) > 1e-4 || Math.abs(a) > 1e-3) s.changed = true
  },

  /** Speed factor in the taper (A1 / A at position u). */
  areaRatio(p, u) {
    const f = clamp((u - 0.42) / 0.16, 0, 1)
    const H = 1 + (1 / p.ratio - 1) * f
    return 1 / H
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    clear(ctx, w, h)
    if (p.mode === 'pipe') return this.drawPipe(ctx, s, p, view)
    const L = view.layout
    const { X, Y } = L
    // tank and water
    ctx.fillStyle = 'rgba(34, 211, 238, 0.13)'
    ctx.fillRect(X(0), Y(0), X(6) - X(0), Y(-DEPTH) - Y(0))
    line(ctx, X(0), Y(0), X(6), Y(0), { color: COLORS.cyan, width: 1.5, alpha: 0.8 })
    line(ctx, X(0), Y(0.9), X(0), Y(-DEPTH), { color: COLORS.axis, width: 2 })
    line(ctx, X(6), Y(0.9), X(6), Y(-DEPTH), { color: COLORS.axis, width: 2 })
    line(ctx, X(0), Y(-DEPTH), X(6), Y(-DEPTH), { color: COLORS.axis, width: 2 })
    for (let d = 1; d <= DEPTH; d++) text(ctx, `${d} m`, X(0) - 4, Y(-d), { align: 'right', size: 9, color: COLORS.faint })

    // block: 1 m cube between x = 1.6 and 2.6
    const bx0 = 1.6
    const bx1 = 2.6
    const yb = s.y
    const yt = s.y + 1
    ctx.fillStyle = p.rho > p.rhoF ? '#57534e' : p.rho >= 900 ? '#cbd5e1' : '#a16207'
    roundRect(ctx, X(bx0), Y(yt), X(bx1) - X(bx0), Y(yb) - Y(yt), 3)
    ctx.fill()
    ctx.strokeStyle = COLORS.muted
    ctx.lineWidth = 1.5
    ctx.stroke()
    text(ctx, `${p.rho}`, X((bx0 + bx1) / 2), Y(yt - 0.35), { align: 'center', size: 10, weight: 700, color: '#0b1020' })
    text(ctx, 'kg/m³', X((bx0 + bx1) / 2), Y(yt - 0.62), { align: 'center', size: 8, color: '#0b1020' })

    // pressure arrows on the faces, scaled so the longest is at most 36 px
    const pAt = (y) => (y < 0 ? (p.rhoF * G * -y) / 1000 : 0)
    const pb = pAt(yb)
    const pt = pAt(yt)
    const kp = Math.min(3, 36 / Math.max(pb, 1))
    for (let i = 0; i < 4; i++) {
      const x = X(bx0 + 0.125 + i * 0.25)
      if (pb > 0.2) arrow(ctx, x, Y(yb) + pb * kp + 2, x, Y(yb) + 2, { color: COLORS.cyan, width: 1.5, head: 5, alpha: 0.7 })
      if (pt > 0.2) arrow(ctx, x, Y(yt) - pt * kp - 2, x, Y(yt) - 2, { color: COLORS.cyan, width: 1.5, head: 5, alpha: 0.7 })
    }
    // side pressure arrows cancel
    const side = clamp(-yb, 0, 1)
    if (side > 0.1) {
      const ym = Math.min(yt, 0) - (Math.min(yt, 0) - yb) / 2
      const ps = pAt(ym)
      arrow(ctx, X(bx0) - ps * kp - 2, Y(ym), X(bx0) - 2, Y(ym), { color: COLORS.cyan, width: 1.5, head: 5, alpha: 0.45 })
      arrow(ctx, X(bx1) + ps * kp + 2, Y(ym), X(bx1) + 2, Y(ym), { color: COLORS.cyan, width: 1.5, head: 5, alpha: 0.45 })
    }

    // net forces at the block center, scaled so the longer is 30 px
    const cx = X(bx1) + 30
    const cy = Y(s.y + 0.5)
    const sub = this.submerged(s)
    const B = (p.rhoF * G * sub) / 1000
    const W = (p.rho * G) / 1000
    const kf = 30 / Math.max(W, (p.rhoF * G) / 1000 * Math.max(sub, 0.2))
    arrow(ctx, cx, cy, cx, cy + W * kf, { color: COLORS.amber, width: 3, head: 9 })
    if (B > 0.05) arrow(ctx, cx + 12, cy, cx + 12, cy - B * kf, { color: COLORS.cyan, width: 3, head: 9 })
    const onFloor = s.y <= -DEPTH + 1e-6 && W > B + 1e-6
    if (onFloor) arrow(ctx, cx - 12, Y(-DEPTH), cx - 12, Y(-DEPTH) - (W - B) * kf, { color: COLORS.violet, width: 2.5, head: 8 })

    // pressure gauge
    if (p.showProbe) {
      const gx = X(s.probe.x)
      const gy = Y(-s.probe.d)
      dot(ctx, gx, gy, 6, COLORS.lime)
      const P = (p.rhoF * G * s.probe.d) / 1000
      readout(ctx, Math.min(gx + 10, w - 96), gy - 13, [['P ', COLORS.lime], [`${nice(P, 1)} kPa`, COLORS.text]], { size: 11, height: 22, pad: 6 })
    }

    let rx = 8
    rx += readout(ctx, rx, 8, [['weight ', COLORS.amber], [`${nice(W, 1)} kN`, COLORS.text]], { size: 12 }) + 4
    rx += readout(ctx, rx, 8, [['buoyancy ', COLORS.cyan], [`${nice(B, 1)} kN`, COLORS.text]], { size: 12 }) + 4
    const frac = Math.min(p.rho / p.rhoF, 1)
    text(ctx, p.rho > p.rhoF ? 'Denser than the liquid: it sinks' : `Floats with ${nice(frac * 100, 0)}% below the surface`, 10, 46, { size: 12, color: p.rho > p.rhoF ? COLORS.red : COLORS.muted })
  },

  drawPipe(ctx, s, p, view) {
    const { left, right, cy, H1, colTop, colBase } = view.layout
    const H2 = H1 / p.ratio
    const xa = left + (right - left) * 0.42
    const xb = left + (right - left) * 0.58
    const v2 = p.v1 * p.ratio
    const dP = (0.5 * 1000 * (v2 * v2 - p.v1 * p.v1)) / 1000
    const P2 = p.P1 - dP
    // pipe walls
    const wall = (sign) => {
      ctx.beginPath()
      ctx.moveTo(left, cy + (sign * H1) / 2)
      ctx.lineTo(xa, cy + (sign * H1) / 2)
      ctx.lineTo(xb, cy + (sign * H2) / 2)
      ctx.lineTo(right, cy + (sign * H2) / 2)
      ctx.strokeStyle = COLORS.axis
      ctx.lineWidth = 2.5
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(34, 211, 238, 0.13)'
    ctx.beginPath()
    ctx.moveTo(left, cy - H1 / 2)
    ctx.lineTo(xa, cy - H1 / 2)
    ctx.lineTo(xb, cy - H2 / 2)
    ctx.lineTo(right, cy - H2 / 2)
    ctx.lineTo(right, cy + H2 / 2)
    ctx.lineTo(xb, cy + H2 / 2)
    ctx.lineTo(xa, cy + H1 / 2)
    ctx.lineTo(left, cy + H1 / 2)
    ctx.closePath()
    ctx.fill()
    wall(-1)
    wall(1)
    // tracer dots
    for (const d of s.dots) {
      const x = left + d.u * (right - left)
      const f = clamp((d.u - 0.42) / 0.16, 0, 1)
      const H = H1 + (H2 - H1) * f
      dot(ctx, x, cy + (d.eta * H) / 2, 2.5, COLORS.cyan)
    }
    // gauge columns: height proportional to gauge pressure
    const kp = (colBase - colTop - 20) / Math.max(p.P1, 1)
    const cols = [
      [left + (xa - left) * 0.45, p.P1, cy - H1 / 2],
      [xb + (right - xb) * 0.55, P2, cy - H2 / 2],
    ]
    cols.forEach(([x, P, base]) => {
      const top = colTop + 20
      ctx.strokeStyle = COLORS.axis
      ctx.lineWidth = 1.5
      ctx.strokeRect(x - 7, top, 14, base - top)
      const hh = clamp(P * kp, 0, base - top)
      ctx.fillStyle = 'rgba(34, 211, 238, 0.45)'
      ctx.fillRect(x - 6, base - hh, 12, hh)
      text(ctx, `${nice(P, 1)} kPa`, x, top - 8, { align: 'center', size: 11, weight: 700, color: P < 0 ? COLORS.red : COLORS.text })
    })
    const arrowY = cy + H1 / 2 + 14
    arrow(ctx, left + 10, arrowY, left + 10 + p.v1 * 8, arrowY, { color: COLORS.pink, width: 2.5, head: 7 })
    arrow(ctx, xb + 10, cy + H2 / 2 + 14, xb + 10 + v2 * 8, cy + H2 / 2 + 14, { color: COLORS.pink, width: 2.5, head: 7 })
    let rx = 8
    rx += readout(ctx, rx, 8, [['v₁ ', COLORS.pink], [`${nice(p.v1, 1)} m/s`, COLORS.text]], { size: 12 }) + 4
    rx += readout(ctx, rx, 8, [['v₂ ', COLORS.pink], [`${nice(v2, 1)} m/s`, COLORS.text]], { size: 12 }) + 4
    readout(ctx, rx, 8, [['drop ', COLORS.cyan], [`${nice(dP, 1)} kPa`, COLORS.text]], { size: 12 })
    if (P2 < 0) text(ctx, 'Below zero: the water would boil into bubbles', view.w / 2, view.h - 10, { align: 'center', size: 11, color: COLORS.red })
  },

  pointerDown(s, pt, p, view) {
    if (p.mode === 'pipe') return false
    const L = view.layout
    const [wx, wy] = L.toWorld(pt.x, pt.y)
    if (p.showProbe && Math.hypot(pt.x - L.X(s.probe.x), pt.y - L.Y(-s.probe.d)) < 30) {
      s.drag = { type: 'probe' }
      return true
    }
    if (wx > 1.2 && wx < 3 && wy > s.y - 0.4 && wy < s.y + 1.4) {
      s.drag = { type: 'block', off: wy - s.y }
      s.vy = 0
      return true
    }
    return false
  },

  pointerMove(s, pt, p, view) {
    if (!s.drag) return
    const [wx, wy] = view.layout.toWorld(pt.x, pt.y)
    if (s.drag.type === 'probe') {
      s.probe.x = clamp(wx, 0.2, 5.8)
      s.probe.d = clamp(Math.round(-wy * 2) / 2, 0, DEPTH)
    } else {
      s.y = clamp(wy - s.drag.off, -DEPTH, 0.9)
    }
    s.changed = true
  },

  pointerUp(s) {
    s.drag = null
    s.changed = true
  },

  action(s, id, p) {
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key })
    if (id === 'dunk') {
      s.y = -DEPTH + 0.5
      s.vy = 0
    }
    s.changed = true
  },

  output(s, p) {
    if (p.mode === 'pipe') {
      const v2 = p.v1 * p.ratio
      const dP = (500 * (v2 * v2 - p.v1 * p.v1)) / 1000
      return { v1: p.v1, v2, dP, P2: p.P1 - dP, ratio: p.ratio }
    }
    const sub = this.submerged(s)
    return {
      fraction: Math.min(p.rho / p.rhoF, 1),
      floats: p.rho <= p.rhoF ? 1 : 0,
      buoyancy: (p.rhoF * G * sub) / 1000,
      weight: (p.rho * G) / 1000,
      submerged: sub,
      probeP: (p.rhoF * G * s.probe.d) / 1000,
      probeDepth: s.probe.d,
      rho: p.rho,
    }
  },
}
