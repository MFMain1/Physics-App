/**
 * orbit: a satellite launched sideways from distance r0 around a planet with GM = 64 (planet radius 1).
 * The circular speed at r0 = 4 is √(GM/r) = 4; at √2 times that, 5.66, it escapes.
 * Slower launches fall into an ellipse inside the start point, faster ones swing out; below about 3 it hits
 * the planet. With `showAreas` on, the path is cut into wedges of equal time (a twelfth of the period):
 * every wedge has the same area, Kepler's second law, because gravity pulls straight at the center.
 * The view zooms to fit the orbit, and time runs faster for big orbits so each lap takes a few seconds.
 */
import { COLORS, clamp, createFrame, clear, arrow, line, dot, circle, text, readout, nice } from '../../utils/draw.js'

const GM = 64
const RP = 1

function elements(p) {
  const r0 = p.r0
  const v0 = p.v0
  const eps = (v0 * v0) / 2 - GM / r0
  const hh = r0 * v0
  const e = Math.abs((hh * hh) / (GM * r0) - 1)
  if (eps >= 0) return { bound: false, eps, h: hh, e }
  const a = -GM / (2 * eps)
  return { bound: true, eps, h: hh, e, a, other: 2 * a - r0, b: a * Math.sqrt(Math.max(0, 1 - e * e)), T: 2 * Math.PI * Math.sqrt((a * a * a) / GM) }
}

export default {
  defaults: { v0: 4, r0: 4, showAreas: false, showCircle: true },
  aspect: 1,

  init(p) {
    return { x: p.r0, y: 0, vx: 0, vy: 0, t: 0, launched: false, crashed: false, escaped: false, trail: [], wedges: [], nextMark: 0, key: '' }
  },

  layout(w, h) {
    return { rect: { x: 8, y: 36, w: w - 16, h: h - 58 } }
  },

  frame(p, rect) {
    const el = elements(p)
    let b
    if (el.bound) {
      const xc = p.r0 - el.a
      const half = Math.max(el.a, el.b, 2) + 0.8
      b = [xc - half, xc + half, -half, half]
    } else b = [-12, 12, -6, 18]
    const cap = 60
    b = b.map((v) => clamp(v, -cap, cap))
    return createFrame(rect, b)
  },

  step(s, dt, p) {
    const key = `${p.v0}|${p.r0}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p))
      s.key = key
      s.changed = true
    }
    if (!s.launched || s.crashed || s.escaped) return
    const el = elements(p)
    const ts = el.bound ? clamp(el.T / 6.3, 1, 12) : 1.5
    const N = 40
    const hstep = (dt * ts) / N
    const acc = (x, y) => {
      const r = Math.hypot(x, y)
      const k = -GM / (r * r * r)
      return [k * x, k * y]
    }
    const mark = el.bound ? el.T / 12 : 0.8
    for (let i = 0; i < N; i++) {
      const [ax, ay] = acc(s.x, s.y)
      s.vx += 0.5 * ax * hstep
      s.vy += 0.5 * ay * hstep
      s.x += s.vx * hstep
      s.y += s.vy * hstep
      const [bx, by] = acc(s.x, s.y)
      s.vx += 0.5 * bx * hstep
      s.vy += 0.5 * by * hstep
      s.t += hstep
      if (s.t >= s.nextMark) {
        s.wedges.push([[s.x, s.y]])
        if (s.wedges.length > 12) s.wedges.shift()
        s.nextMark += mark
      } else if (s.wedges.length) s.wedges[s.wedges.length - 1].push([s.x, s.y])
      const r = Math.hypot(s.x, s.y)
      if (r <= RP) {
        s.crashed = true
        break
      }
      if (r > 60) {
        s.escaped = true
        break
      }
    }
    s.trail.push([s.x, s.y])
    if (s.trail.length > 1600) s.trail.splice(0, s.trail.length - 1600)
    s.changed = true
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const f = this.frame(p, view.layout.rect)
    clear(ctx, w, h)
    const el = elements(p)
    // equal-time wedges
    if (p.showAreas && s.wedges.length) {
      s.wedges.forEach((pts, i) => {
        if (pts.length < 2) return
        ctx.fillStyle = i % 2 ? 'rgba(167, 139, 250, 0.30)' : 'rgba(251, 191, 36, 0.28)'
        ctx.beginPath()
        ctx.moveTo(f.X(0), f.Y(0))
        for (const [x, y] of pts) ctx.lineTo(f.X(x), f.Y(y))
        ctx.closePath()
        ctx.fill()
      })
    }
    if (p.showCircle) circle(ctx, f.X(0), f.Y(0), p.r0 * f.sx, { color: COLORS.faint, dash: [3, 5], width: 1 })
    // planet
    ctx.fillStyle = '#1d4ed8'
    ctx.beginPath()
    ctx.arc(f.X(0), f.Y(0), Math.max(4, RP * f.sx), 0, 2 * Math.PI)
    ctx.fill()
    // trail
    if (s.trail.length > 1) {
      ctx.strokeStyle = COLORS.cyan
      ctx.globalAlpha = 0.7
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(f.X(p.r0), f.Y(0))
      for (const [x, y] of s.trail) ctx.lineTo(f.X(x), f.Y(y))
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    // satellite with velocity and gravity arrows
    const vx = s.launched ? s.vx : 0
    const vy = s.launched ? s.vy : p.v0
    const r = Math.hypot(s.x, s.y)
    const kv = 9
    if (!s.crashed) {
      arrow(ctx, f.X(s.x), f.Y(s.y), f.X(s.x) + vx * kv, f.Y(s.y) - vy * kv, { color: COLORS.cyan, width: 2.5, head: 8 })
      const g = GM / (r * r)
      const kg = 6
      arrow(ctx, f.X(s.x), f.Y(s.y), f.X(s.x) - (s.x / r) * g * kg, f.Y(s.y) + (s.y / r) * g * kg, { color: COLORS.red, width: 2.5, head: 8 })
    }
    dot(ctx, f.X(s.x), f.Y(s.y), 6, COLORS.amber)

    const speed = Math.hypot(vx, vy)
    let x = 8
    x += readout(ctx, x, 8, [['v ', COLORS.cyan], [`${nice(speed, 2)}`, COLORS.text]], { size: 12 }) + 4
    x += readout(ctx, x, 8, [['r ', COLORS.muted], [`${nice(r, 1)}`, COLORS.text]], { size: 12 }) + 4
    if (el.bound && s.launched) readout(ctx, x, 8, [['period ', COLORS.amber], [`${nice(el.T / (2 * Math.PI), 2)} × 2π`, COLORS.text]], { size: 12 })
    let msg = `Launch at ${p.v0} from r = ${p.r0}`
    if (s.crashed) msg = 'Too slow: it falls into the planet'
    else if (s.escaped || (s.launched && !el.bound)) msg = 'Fast enough to escape: it never comes back'
    else if (s.launched && el.e < 0.01) msg = 'A circle: gravity supplies exactly the centripetal pull'
    else if (s.launched) msg = el.other > p.r0 ? 'An ellipse that swings out past the start' : 'An ellipse that falls inside the start'
    text(ctx, msg, w / 2, h - 10, { align: 'center', size: 11, color: s.launched ? COLORS.text : COLORS.muted })
  },

  action(s, id, p) {
    if (id === 'launch') {
      Object.assign(s, this.init(p), { key: s.key })
      s.vy = p.v0
      s.launched = true
    }
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key })
    s.changed = true
  },

  output(s, p) {
    const el = elements(p)
    const L = s.launched
    return {
      launched: L ? 1 : 0,
      ecc: L ? el.e : null,
      period: L && el.bound ? el.T : null,
      periodRatio: L && el.bound && el.e < 0.01 ? el.T / (2 * Math.PI) : null,
      circular: L && el.bound && el.e < 0.01 ? 1 : 0,
      escaped: L && !el.bound ? 1 : 0,
      crashed: s.crashed ? 1 : 0,
      v0: p.v0,
      r0: p.r0,
    }
  },
}
