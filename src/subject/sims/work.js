/**
 * work: a cart on a level track, pushed over the first `d` meters and then left to coast.
 * Under the track is a graph of the push along the motion against position, on the same x scale,
 * so the shaded area under the curve (the work) grows exactly as the cart moves over it.
 * Bars on the right compare the work done so far with the cart's kinetic energy: they stay equal.
 * profile 'constant' is a steady push; 'spring' is a released spring whose push fades to zero at d.
 * `angle` tilts the push above the track (only the part along the motion does work).
 * `fric` is a steady sliding friction force in newtons, whose negative work shows below the axis.
 * The speed is computed from the work done, so the bars match exactly.
 */
import { COLORS, clamp, createFrame, clear, arrow, line, dot, text, readout, nice, roundRect, DEG } from '../../utils/draw.js'

const TRACK = 8 // meters

function pushAt(p, x) {
  if (x >= p.d) return 0
  const F = p.profile === 'spring' ? p.F * (1 - x / p.d) : p.F
  return F * Math.cos(p.angle * DEG)
}

/** Work done by the push from 0 to x (area under the curve). */
function pushWork(p, x) {
  const xx = clamp(x, 0, p.d)
  const Fa = p.F * Math.cos(p.angle * DEG)
  return p.profile === 'spring' ? Fa * (xx - (xx * xx) / (2 * p.d)) : Fa * xx
}

export default {
  defaults: { m: 2, F: 4, d: 4, profile: 'constant', angle: 0, fric: 0, v0: 0, showPower: false },
  aspect: 1.15,

  init(p) {
    return { x: 0, v: p.v0, t: 0, running: false, done: false, vEnd: null, key: '' }
  },

  layout(w, h) {
    const right = w - 64
    const g = createFrame({ x: 34, y: h * 0.42, w: right - 34, h: h * 0.5 }, [0, TRACK, 0, 12], false)
    return { g, trackY: h * 0.3, barX: w - 52 }
  },

  energy(s, p, x) {
    return 0.5 * p.m * p.v0 * p.v0 + pushWork(p, x) - p.fric * x
  },

  step(s, dt, p) {
    const key = `${p.m}|${p.F}|${p.d}|${p.profile}|${p.angle}|${p.fric}|${p.v0}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p))
      s.key = key
      s.changed = true
    }
    if (!s.running) return
    const push = pushAt(p, s.x)
    const a = s.v > 1e-9 || push > p.fric ? (push - p.fric) / p.m : 0
    if (s.v <= 1e-9 && a <= 0) {
      s.running = false
      s.done = true
      s.v = 0
      s.changed = true
      return
    }
    const nx = s.x + s.v * dt + 0.5 * a * dt * dt
    const crossed = s.x < p.d && nx >= p.d
    s.x = nx
    s.t += dt
    const K = this.energy(s, p, s.x)
    if (K <= 0) {
      // friction has taken all the energy: find where it stopped
      s.v = 0
      s.running = false
      s.done = true
    } else {
      s.v = Math.sqrt((2 * K) / p.m)
    }
    if (crossed) s.vEnd = Math.sqrt(Math.max(0, (2 * this.energy(s, p, p.d)) / p.m))
    if (s.x >= TRACK - 0.4) {
      s.x = TRACK - 0.4
      s.running = false
      s.done = true
    }
    s.changed = true
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { g, trackY, barX } = view.layout
    clear(ctx, w, h)
    const yMin = p.fric > 0 ? -4 : 0
    const yMax = Math.max(12, p.F + 2)
    const gf = createFrame({ x: g.left, y: g.top, w: g.right - g.left, h: g.bottom - g.top }, [0, TRACK, yMin, yMax], false)

    // track with the push zone
    ctx.fillStyle = 'rgba(163, 230, 53, 0.10)'
    ctx.fillRect(gf.X(0), trackY - 40, gf.X(p.d) - gf.X(0), 40)
    line(ctx, gf.X(0), trackY, gf.X(TRACK), trackY, { color: COLORS.axis, width: 2 })
    text(ctx, 'push zone', gf.X(p.d / 2), trackY + 12, { align: 'center', size: 10, color: COLORS.lime })
    line(ctx, gf.X(p.d), trackY - 40, gf.X(p.d), gf.bottom, { color: COLORS.lime, dash: [3, 4], width: 1, alpha: 0.5 })

    // cart
    const cx = gf.X(s.x)
    const cw = 40
    const ch = 20
    ctx.fillStyle = '#334155'
    roundRect(ctx, cx - cw / 2, trackY - ch - 6, cw, ch, 4)
    ctx.fill()
    ctx.strokeStyle = COLORS.muted
    ctx.lineWidth = 1.5
    ctx.stroke()
    dot(ctx, cx - 11, trackY - 4, 4, COLORS.muted)
    dot(ctx, cx + 11, trackY - 4, 4, COLORS.muted)
    text(ctx, `${p.m} kg`, cx, trackY - ch / 2 - 6, { align: 'center', size: 10, weight: 700 })

    // force arrows on the cart, 5 px per newton
    const k = 5
    const Fnow = s.x < p.d ? (p.profile === 'spring' ? p.F * (1 - s.x / p.d) : p.F) : 0
    if (Fnow > 0) {
      const th = p.angle * DEG
      // the push acts at the cart's front face, tilted up by the push angle
      const ox = cx + cw / 2 + 2
      const oy = trackY - ch / 2 - 6
      arrow(ctx, ox, oy, ox + Fnow * k * Math.cos(th), oy - Fnow * k * Math.sin(th), { color: COLORS.lime, width: 3, head: 9 })
      if (p.angle > 0) arrow(ctx, ox, oy, ox + Fnow * k * Math.cos(th), oy, { color: COLORS.lime, width: 2, head: 7, dash: [4, 3], alpha: 0.7 })
    }
    if (p.fric > 0 && (s.v > 0 || s.running)) arrow(ctx, cx, trackY - 2, cx - p.fric * k, trackY - 2, { color: COLORS.red, width: 3, head: 8 })
    if (s.v > 0.01) arrow(ctx, cx, trackY - ch - 14, cx + s.v * 8, trackY - ch - 14, { color: COLORS.cyan, width: 2.5, head: 8 })

    // graph: push along the motion against position
    line(ctx, gf.left, gf.Y(0), gf.right, gf.Y(0), { color: COLORS.axis })
    line(ctx, gf.left, gf.top, gf.left, gf.bottom, { color: COLORS.axis })
    for (let y = Math.ceil(yMin / 4) * 4; y <= yMax; y += 4) text(ctx, `${y}`, gf.left - 6, gf.Y(y), { align: 'right', size: 10, color: COLORS.faint })
    for (let x = 0; x <= TRACK; x += 2) text(ctx, x === TRACK ? `${x} m` : `${x}`, gf.X(x), gf.Y(yMin) + 12, { align: 'center', size: 10, color: COLORS.faint })
    text(ctx, 'force along motion (N)', gf.left + 4, gf.top - 8, { size: 10, color: COLORS.faint })
    // shaded work so far
    const xe = Math.min(s.x, p.d)
    if (xe > 0) {
      ctx.fillStyle = 'rgba(163, 230, 53, 0.32)'
      ctx.beginPath()
      ctx.moveTo(gf.X(0), gf.Y(0))
      for (let i = 0; i <= 40; i++) {
        const x = (xe * i) / 40
        ctx.lineTo(gf.X(x), gf.Y(pushAt(p, Math.min(x, p.d - 1e-9))))
      }
      ctx.lineTo(gf.X(xe), gf.Y(0))
      ctx.closePath()
      ctx.fill()
    }
    if (p.fric > 0 && s.x > 0) {
      ctx.fillStyle = 'rgba(248, 113, 113, 0.28)'
      ctx.fillRect(gf.X(0), gf.Y(0), gf.X(s.x) - gf.X(0), gf.Y(-p.fric) - gf.Y(0))
      line(ctx, gf.X(0), gf.Y(-p.fric), gf.X(TRACK), gf.Y(-p.fric), { color: COLORS.red, width: 2, alpha: 0.7 })
    }
    // the push curve
    ctx.strokeStyle = COLORS.lime
    ctx.lineWidth = 2.5
    ctx.beginPath()
    for (let i = 0; i <= 80; i++) {
      const x = (TRACK * i) / 80
      const y = gf.Y(pushAt(p, x))
      if (i === 0) ctx.moveTo(gf.X(x), y)
      else ctx.lineTo(gf.X(x), y)
    }
    ctx.stroke()
    // link the cart to the graph
    line(ctx, cx, trackY + 4, cx, gf.bottom, { color: COLORS.cyan, dash: [2, 4], width: 1, alpha: 0.5 })

    // bars: work done so far against kinetic energy
    const W = pushWork(p, s.x) - p.fric * s.x
    const K0 = 0.5 * p.m * p.v0 * p.v0
    const KE = 0.5 * p.m * s.v * s.v
    const top = gf.top
    const base = gf.Y(0)
    const Emax = Math.max(K0 + pushWork(p, p.d), 1)
    const sc = (base - top) / Emax
    const bars = [
      ['W', W, COLORS.lime, K0],
      ['KE', KE, COLORS.pink, 0],
    ]
    bars.forEach(([name, val, c, under], i) => {
      const bx = barX + i * 22
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)'
      roundRect(ctx, bx, top, 16, base - top, 4)
      ctx.fill()
      if (under > 0) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.45)'
        roundRect(ctx, bx, base - under * sc, 16, under * sc, 3)
        ctx.fill()
      }
      const hh = clamp(val * sc, 0, base - top)
      if (hh > 0.5) {
        ctx.fillStyle = c
        roundRect(ctx, bx, base - under * sc - hh, 16, hh, 3)
        ctx.fill()
      }
      text(ctx, name, bx + 8, base + 12, { align: 'center', size: 10, color: c })
    })

    let rx = 8
    rx += readout(ctx, rx, 8, [['W ', COLORS.lime], [`${nice(W, 1)} J`, COLORS.text]], { size: 12 }) + 4
    rx += readout(ctx, rx, 8, [['KE ', COLORS.pink], [`${nice(KE, 1)} J`, COLORS.text]], { size: 12 }) + 4
    rx += readout(ctx, rx, 8, [['v ', COLORS.cyan], [`${nice(s.v, 1)} m/s`, COLORS.text]], { size: 12 }) + 4
    if (p.showPower) readout(ctx, rx, 8, [['P ', COLORS.amber], [`${nice(pushAt(p, s.x) * s.v, 1)} W`, COLORS.text]], { size: 12 })
    if (!s.running && !s.done && s.x === 0) text(ctx, 'Tap Push', w / 2, trackY - 52, { align: 'center', size: 12, color: COLORS.muted })
    if (s.vEnd !== null) text(ctx, `left the push zone at ${nice(s.vEnd, 2)} m/s`, w - 10, trackY + 12, { align: 'right', size: 10, color: COLORS.cyan })
  },

  action(s, id, p) {
    if (id === 'push') {
      if (s.done || s.x > 0) Object.assign(s, this.init(p), { key: s.key })
      s.running = true
    }
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key })
    s.changed = true
  },

  output(s, p) {
    const W = pushWork(p, s.x) - p.fric * s.x
    return {
      x: s.x,
      v: s.v,
      work: W,
      pushWork: pushWork(p, s.x),
      ke: 0.5 * p.m * s.v * s.v,
      vEnd: s.vEnd,
      power: pushAt(p, s.x) * s.v,
      done: s.done ? 1 : 0,
    }
  },
}
