/**
 * impulse: a ball thrown at a padded wall, in slow motion, with the force on it plotted against time.
 * The pad is a spring of stiffness `k`: a soft pad gives a long, low hump of force, a stiff pad a
 * short, tall spike. The shaded area (the impulse) equals the change in the ball's momentum either way.
 * `bounce` off makes the pad catch the ball (it stops dead), which halves the impulse.
 * Tap Throw; positive momentum points toward the wall.
 */
import { COLORS, clamp, createFrame, clear, arrow, line, dot, text, readout, nice } from '../../utils/draw.js'

const PAD = 2.6 // m, where the pad's face rests
const R = 0.15 // ball radius, m
const T_MAX = 0.4 // seconds of graph

export default {
  defaults: { m: 0.5, v: 4, k: 200, bounce: true, timeScale: 0.2 },
  aspect: 1.2,

  init(p) {
    return { x: 0.5, u: 0, t: 0, tc: null, running: false, contact: false, done: false, pts: [], area: 0, peak: 0, vAfter: null, comp: 0, key: '' }
  },

  layout(w, h) {
    const top = { x0: 16, x1: w - 16, y: h * 0.26 }
    const g = createFrame({ x: 40, y: h * 0.44, w: w - 56, h: h * 0.46 }, [0, T_MAX, 0, 100], false)
    return { top, g }
  },

  force(s, p) {
    const c = s.x + R - PAD
    if (c <= 0) return 0
    return p.k * c
  },

  step(s, dt, p) {
    const key = `${p.m}|${p.v}|${p.k}|${p.bounce}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p))
      s.key = key
      s.changed = true
    }
    if (!s.running) return
    const N = 12
    const h = (dt * p.timeScale) / N
    for (let i = 0; i < N; i++) {
      const F0 = this.force(s, p)
      const inContact = F0 > 0 || s.x + R >= PAD
      if (inContact && s.tc === null) s.tc = s.t
      // force on the ball points away from the wall (negative)
      const a0 = -F0 / p.m
      s.x += s.u * h + 0.5 * a0 * h * h
      const F1 = this.force(s, p)
      const a1 = -F1 / p.m
      const uPrev = s.u
      s.u += 0.5 * (a0 + a1) * h
      s.t += h
      if (s.tc !== null) {
        s.area += 0.5 * (F0 + F1) * h
        s.peak = Math.max(s.peak, F1)
        s.comp = Math.max(s.comp, s.x + R - PAD)
      }
      if (!p.bounce && uPrev > 0 && s.u <= 0 && s.tc !== null) {
        // the pad catches the ball at full squeeze
        s.u = 0
        s.vAfter = 0
        s.running = false
        s.done = true
        s.pts.push([s.t - s.tc, F1])
        s.pts.push([s.t - s.tc + 1e-4, 0])
        break
      }
      if (s.tc !== null && F1 <= 0 && s.u < 0 && s.vAfter === null) {
        s.vAfter = s.u
      }
    }
    if (s.tc !== null && !s.done) s.pts.push([s.t - s.tc, this.force(s, p)])
    if (s.vAfter !== null && s.vAfter < 0 && s.x < 0.4) {
      s.running = false
      s.done = true
    }
    s.changed = true
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { top, g } = view.layout
    clear(ctx, w, h)
    // scene: wall, pad, ball
    const sc = (top.x1 - top.x0) / 3
    const X = (x) => top.x0 + x * sc
    const y = top.y
    line(ctx, top.x0, y + 22, top.x1, y + 22, { color: COLORS.axis, width: 1.5 })
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)'
    ctx.fillRect(X(3) - 6, y - 40, 6, 62)
    // the pad's face moves with the squeeze
    const padFace = s.x + R > PAD ? s.x + R : PAD
    ctx.fillStyle = p.k >= 500 ? 'rgba(148, 163, 184, 0.75)' : 'rgba(167, 139, 250, 0.55)'
    ctx.fillRect(X(padFace), y - 30, X(3) - 6 - X(padFace), 52)
    text(ctx, p.k >= 500 ? 'stiff pad' : 'soft pad', X(2.8), y - 38, { align: 'center', size: 10, color: COLORS.muted })
    dot(ctx, X(s.x), y, R * sc, COLORS.amber)
    text(ctx, `${p.m} kg`, X(s.x), y, { align: 'center', size: 9, weight: 700, color: '#0b1020' })
    if (Math.abs(s.u) > 0.05) arrow(ctx, X(s.x), y - R * sc - 10, X(s.x) + s.u * 10, y - R * sc - 10, { color: COLORS.cyan, width: 2.5, head: 8 })
    const F = this.force(s, p)
    if (F > 0.5) arrow(ctx, X(s.x) - R * sc, y, X(s.x) - R * sc - F * 0.6, y, { color: COLORS.lime, width: 3, head: 9 })

    // graph of force against time
    const { left, right, top: gt, bottom } = g
    line(ctx, left, bottom, right, bottom, { color: COLORS.axis })
    line(ctx, left, gt, left, bottom, { color: COLORS.axis })
    for (let f = 0; f <= 100; f += 20) text(ctx, `${f}`, left - 6, g.Y(f), { align: 'right', size: 10, color: COLORS.faint })
    for (let t = 0; t <= T_MAX + 1e-9; t += 0.1) text(ctx, t === 0 ? '0' : `${nice(t, 1)}${t > T_MAX - 0.05 ? ' s' : ''}`, g.X(t), bottom + 12, { align: 'center', size: 10, color: COLORS.faint })
    text(ctx, 'force on the ball (N)', left + 4, gt - 8, { size: 10, color: COLORS.faint })
    if (s.pts.length > 1) {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.3)'
      ctx.beginPath()
      ctx.moveTo(g.X(0), g.Y(0))
      for (const [t, f] of s.pts) ctx.lineTo(g.X(Math.min(t, T_MAX)), g.Y(clamp(f, 0, 100)))
      ctx.lineTo(g.X(Math.min(s.pts[s.pts.length - 1][0], T_MAX)), g.Y(0))
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = COLORS.amber
      ctx.lineWidth = 2.5
      ctx.beginPath()
      s.pts.forEach(([t, f], i) => (i ? ctx.lineTo(g.X(Math.min(t, T_MAX)), g.Y(clamp(f, 0, 100))) : ctx.moveTo(g.X(t), g.Y(f))))
      ctx.stroke()
    }

    const pBefore = p.m * p.v
    const pNow = p.m * (s.tc === null ? (s.running ? p.v : 0) : s.u)
    let rx = 8
    rx += readout(ctx, rx, 8, [['area ', COLORS.amber], [`${nice(s.area, 2)} N·s`, COLORS.text]], { size: 12 }) + 4
    rx += readout(ctx, rx, 8, [['p ', COLORS.cyan], [`${nice(pNow, 2)}`, COLORS.text]], { size: 12 }) + 4
    readout(ctx, rx, 8, [['peak ', COLORS.lime], [`${nice(s.peak, 0)} N`, COLORS.text]], { size: 12 })
    if (s.done) {
      const dp = p.m * ((s.vAfter ?? 0) - p.v)
      text(ctx, `momentum change ${nice(dp, 2)} kg·m/s, area ${nice(s.area, 2)} N·s`, w / 2, h - 10, { align: 'center', size: 11, color: COLORS.amber })
    } else if (!s.running) text(ctx, `Tap Throw: ${p.m} kg at ${p.v} m/s carries ${nice(pBefore, 2)} kg·m/s`, w / 2, h - 10, { align: 'center', size: 11, color: COLORS.muted })
  },

  action(s, id, p) {
    if (id === 'throw') {
      Object.assign(s, this.init(p), { key: s.key })
      s.u = p.v
      s.running = true
    }
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key })
    s.changed = true
  },

  output(s, p) {
    const done = s.done
    return {
      impulse: done ? Math.abs(p.m * ((s.vAfter ?? 0) - p.v)) : null,
      area: s.area,
      peak: done ? s.peak : null,
      duration: done && s.pts.length ? s.pts[s.pts.length - 1][0] : null,
      done: done ? 1 : 0,
      k: p.k,
    }
  },
}
