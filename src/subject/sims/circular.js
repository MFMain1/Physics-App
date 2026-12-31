/**
 * circular: a ball on a circle at steady speed.
 * mode 'circle': velocity (tangent) and acceleration (toward the center) arrows, plus an inset
 *   "velocity circle" (hodograph): the velocity arrow's tip also runs around a circle, and the speed
 *   of that tip is the acceleration. Tap "Let go" and the ball leaves along the tangent.
 * mode 'shadow': the ball's height is projected onto a vertical line and traced against time to the
 *   right, so simple harmonic motion appears as the shadow of steady circular motion.
 * mode 'complex': the same picture labeled as the complex plane: e^{iθ} and its real part.
 * Drag the ball in or out to change the radius. g is not involved; everything is mental-math friendly.
 */
import { COLORS, clamp, createFrame, clear, grid, axes, arrow, line, dot, circle, text, readout, nice, snapTo } from '../../utils/draw.js'

const TAU = Math.PI * 2

export default {
  defaults: {
    mode: 'circle',
    r: 4,
    v: 4,
    minR: 1,
    maxR: 5,
    snapR: 0.5,
    showVelocity: true,
    showAccel: true,
    showHodograph: true,
    window: 8, // seconds of trace in shadow mode
    timeScale: 1,
    startDeg: 0,
  },
  aspect: 1.3,

  init(p) {
    return { theta: (p.startDeg * Math.PI) / 180, t: 0, r: p.r, drag: false, released: null, trace: [], nextSample: 0 }
  },

  layout(w, h, p) {
    const R = p.maxR + 1
    if (p.mode === 'circle') {
      const side = p.showHodograph ? Math.min(130, w * 0.32) : 0
      const f = createFrame({ x: 8, y: 40, w: w - 16 - side, h: h - 48 }, [-R, R, -R, R], true)
      const insetR = Math.max(24, Math.min(50, side / 2 - 12))
      return { f, inset: side ? { cx: w - side / 2 - 8, cy: 44 + insetR + 14, R: insetR } : null }
    }
    const cw = Math.min(w * 0.46, h - 48)
    const f = createFrame({ x: 6, y: 40, w: cw, h: h - 48 }, [-R, R, -R, R], true)
    const g = { left: f.right + 10, right: w - 10, top: f.top, bottom: f.bottom }
    return { f, g }
  },

  omega(s, p) {
    return p.v / s.r
  },

  step(s, dt, p) {
    const d = dt * p.timeScale
    s.t += d
    if (s.released) {
      s.released.x += s.released.vx * d
      s.released.y += s.released.vy * d
      s.released.t += d
      if (s.released.t > 3) {
        s.released = null
        s.changed = true
      }
      return
    }
    if (s.drag) return
    s.theta = (s.theta + this.omega(s, p) * d) % TAU
    if (p.mode !== 'circle' && s.t >= s.nextSample) {
      s.trace.push([s.t, s.r * Math.sin(s.theta)])
      s.nextSample = s.t + 1 / 30
      const cut = s.t - p.window
      while (s.trace.length && s.trace[0][0] < cut) s.trace.shift()
    }
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f } = view.layout
    clear(ctx, w, h)
    grid(ctx, f, 1, 5)
    axes(ctx, f)
    const C = [f.X(0), f.Y(0)]
    const Rpx = s.r * f.sx
    circle(ctx, C[0], C[1], Rpx, { color: COLORS.faint, width: 1.5, dash: [4, 5] })
    const bx = s.r * Math.cos(s.theta)
    const by = s.r * Math.sin(s.theta)
    const B = [f.X(bx), f.Y(by)]
    const om = this.omega(s, p)
    const a = (p.v * p.v) / s.r
    const complex = p.mode === 'complex'

    if (complex) {
      text(ctx, 'Re', f.right - 4, f.Y(0) - 10, { align: 'right', size: 11, color: COLORS.faint })
      text(ctx, 'Im', f.X(0) + 6, f.top + 10, { size: 11, color: COLORS.faint })
    }

    if (s.released) {
      const R = s.released
      line(ctx, f.X(R.x0), f.Y(R.y0), f.X(R.x), f.Y(R.y), { color: COLORS.pink, dash: [3, 4], width: 1.5 })
      dot(ctx, f.X(R.x), f.Y(R.y), 8, COLORS.amber)
      text(ctx, 'Straight off along the tangent', w / 2, f.bottom - 8, { align: 'center', size: 12, color: COLORS.muted })
    } else {
      // radius line
      line(ctx, C[0], C[1], B[0], B[1], { color: complex ? COLORS.cyan : COLORS.axis, width: complex ? 3 : 1.2, alpha: complex ? 1 : 0.6 })
      if (complex) dot(ctx, C[0], C[1], 3, COLORS.cyan)
      if (p.mode !== 'circle') {
        // projection onto the vertical axis
        line(ctx, B[0], B[1], C[0], B[1], { color: COLORS.violet, dash: [3, 4], width: 1.2 })
        dot(ctx, C[0], B[1], 6, COLORS.violet)
        if (complex) {
          line(ctx, B[0], B[1], B[0], C[1], { color: COLORS.amber, dash: [3, 4], width: 1.2 })
          dot(ctx, B[0], C[1], 6, COLORS.amber)
        }
      }
      const k = f.sx * 0.5
      if (p.showVelocity) {
        const ux = -Math.sin(s.theta)
        const uy = Math.cos(s.theta)
        arrow(ctx, B[0], B[1], B[0] + ux * p.v * k, B[1] - uy * p.v * k, { color: COLORS.cyan, width: 3, head: 9 })
      }
      if (p.showAccel && p.mode === 'circle') {
        const len = Math.min(a * k * 0.9, Rpx * 0.95)
        arrow(ctx, B[0], B[1], B[0] - Math.cos(s.theta) * len, B[1] + Math.sin(s.theta) * len, { color: COLORS.pink, width: 3, head: 9 })
      }
      dot(ctx, B[0], B[1], s.drag ? 11 : 9, COLORS.amber)
    }

    // inset hodograph: the velocity arrow drawn from one point
    if (p.mode === 'circle' && p.showHodograph && view.layout.inset) {
      const { cx, cy, R } = view.layout.inset
      ctx.save()
      ctx.fillStyle = COLORS.panel
      ctx.beginPath()
      ctx.arc(cx, cy, R + 8, 0, TAU)
      ctx.fill()
      ctx.restore()
      circle(ctx, cx, cy, R * 0.8, { color: COLORS.faint, dash: [3, 4] })
      const ux = -Math.sin(s.theta)
      const uy = Math.cos(s.theta)
      arrow(ctx, cx, cy, cx + ux * R * 0.8, cy - uy * R * 0.8, { color: COLORS.cyan, width: 2.5, head: 8 })
      // the tip moves toward the center of the real circle direction
      const tx = cx + ux * R * 0.8
      const ty = cy - uy * R * 0.8
      arrow(ctx, tx, ty, tx - Math.cos(s.theta) * 16, ty + Math.sin(s.theta) * 16, { color: COLORS.pink, width: 2, head: 6 })
      text(ctx, 'velocity arrows', cx, cy + R + 20, { align: 'center', size: 10, color: COLORS.faint })
    }

    // trace panel for shadow and complex modes
    if (view.layout.g) {
      const g = view.layout.g
      const yMid = C[1]
      line(ctx, g.left, yMid, g.right, yMid, { color: COLORS.axis, width: 1 })
      text(ctx, 'time', g.right - 2, yMid + 12, { align: 'right', size: 10, color: COLORS.faint })
      if (!s.released) line(ctx, C[0], B[1], g.left, B[1], { color: COLORS.violet, dash: [2, 5], width: 1, alpha: 0.6 })
      ctx.save()
      ctx.strokeStyle = COLORS.violet
      ctx.lineWidth = 2.2
      ctx.beginPath()
      const span = g.right - g.left
      s.trace.forEach(([t, y], i) => {
        const px = g.left + ((s.t - t) / p.window) * span
        const py = f.Y(y)
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      })
      ctx.stroke()
      ctx.restore()
      text(ctx, complex ? 'imaginary part over time' : 'height over time', g.left + 4, g.top + 10, { size: 10, color: COLORS.faint })
    }

    // readouts
    let x = 8
    x += readout(ctx, x, 8, [['r ', COLORS.muted], [`${nice(s.r)} m`, COLORS.amber]], { size: 12 }) + 4
    x += readout(ctx, x, 8, [['v ', COLORS.cyan], [`${nice(p.v)} m/s`, COLORS.text]], { size: 12 }) + 4
    if (p.mode === 'circle') {
      x += readout(ctx, x, 8, [['a ', COLORS.pink], [`${nice(a)} m/s²`, COLORS.text]], { size: 12 }) + 4
    } else {
      x += readout(ctx, x, 8, [['ω ', COLORS.violet], [`${nice(om)} rad/s`, COLORS.text]], { size: 12 }) + 4
    }
    if (x < w - 110) readout(ctx, x, 8, [['T ', COLORS.muted], [`${nice((TAU * s.r) / p.v, 1)} s`, COLORS.text]], { size: 12 })
    if (!s.drag && s.t < 2.5 && !s.released) text(ctx, 'Drag the ball in or out', f.X(0), f.bottom - 8, { align: 'center', size: 11, color: COLORS.muted })
  },

  pointerDown(s, pt, p, view) {
    const { f } = view.layout
    const bx = f.X(s.r * Math.cos(s.theta))
    const by = f.Y(s.r * Math.sin(s.theta))
    if (Math.hypot(pt.x - bx, pt.y - by) > 40) return false
    s.drag = true
    return true
  },

  pointerMove(s, pt, p, view) {
    if (!s.drag) return
    const [wx, wy] = view.layout.f.toWorld(pt.x, pt.y)
    const r = clamp(snapTo(Math.hypot(wx, wy), p.snapR), p.minR, p.maxR)
    if (r !== s.r) {
      s.r = r
      s.trace = []
      s.changed = true
    }
    s.theta = Math.atan2(wy, wx)
  },

  pointerUp(s) {
    s.drag = false
    s.changed = true
  },

  action(s, id, p) {
    if (id === 'release' && !s.released) {
      const x0 = s.r * Math.cos(s.theta)
      const y0 = s.r * Math.sin(s.theta)
      s.released = { x0, y0, x: x0, y: y0, vx: -Math.sin(s.theta) * p.v, vy: Math.cos(s.theta) * p.v, t: 0 }
      s.changed = true
    }
    if (id === 'reset') {
      s.released = null
      s.trace = []
      s.r = p.r
      s.changed = true
    }
  },

  output(s, p) {
    const omega = p.v / s.r
    return { r: s.r, v: p.v, omega, accel: (p.v * p.v) / s.r, period: (TAU * s.r) / p.v, released: !!s.released }
  },
}
