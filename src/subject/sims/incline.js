/**
 * incline: a block on a surface tilted by `angle`, with friction, an optional push along the
 * surface and an optional hanging mass over a pulley (flat table only).
 * Free-body arrows ride on the block: weight (amber), normal (cyan), friction (red), push (lime),
 * string tension (violet), and the weight's two components along and across the surface.
 * Tap Release to let it go; Kick gives it a 2 m/s shove (first law demo).
 * Static and kinetic friction use the same coefficient, so the numbers stay clean.
 * Positive direction: down the slope, or toward the pulley on a flat table.
 */
import { COLORS, clamp, clear, arrow, line, dot, text, readout, nice, roundRect, DEG } from '../../utils/draw.js'

const TRACK = 10 // meters of surface

function forces(p) {
  const th = p.angle * DEG
  const W = p.m * p.g
  const N = W * Math.cos(th)
  const along = W * Math.sin(th)
  const hang = p.m2 > 0 && p.angle === 0 ? p.m2 * p.g : 0
  const drive = along + p.F + hang
  const fmax = p.mu * N
  const M = p.m + (hang ? p.m2 : 0)
  const stuck = Math.abs(drive) <= fmax + 1e-9
  const a = stuck ? 0 : (drive - Math.sign(drive) * fmax) / M
  const tension = hang ? p.m2 * (p.g - a) : 0
  return { W, N, along, hang, drive, fmax, M, stuck, a, tension, friction: stuck ? -drive : -Math.sign(drive) * fmax }
}

export default {
  defaults: { angle: 30, mu: 0, m: 2, F: 0, m2: 0, g: 10, showComponents: true, start: 1 },
  aspect: 1.35,

  init(p) {
    return { s: p.start, v: 0, t: 0, held: true, done: false }
  },

  layout(w, h, p) {
    const th = p.angle * DEG
    const pulley = p.m2 > 0 && p.angle === 0
    const right = w - (pulley ? 70 : 36)
    const bottom = pulley ? h * 0.46 : p.angle < 5 ? h * 0.66 : h - 28
    const S = Math.min(right - 30, (bottom - 60) / Math.max(Math.sin(th), 0.01))
    const B = [right, bottom]
    const A = [right - S * Math.cos(th), bottom - S * Math.sin(th)]
    return { A, B, S, th, pulley }
  },

  step(st, dt, p) {
    if (st.held || st.done) return
    const f = forces(p)
    let a
    if (Math.abs(st.v) < 1e-9) {
      a = f.a
    } else {
      const N = f.N
      a = (f.drive - Math.sign(st.v) * p.mu * N) / f.M
    }
    const v0 = st.v
    st.v += a * dt
    if (v0 !== 0 && Math.sign(st.v) !== Math.sign(v0)) {
      // friction cannot reverse the motion: it stops, then the static rule applies
      st.v = 0
    }
    st.s += st.v * dt
    st.t += dt
    if (st.s >= TRACK - 0.6 || st.s <= 0.4) {
      st.s = clamp(st.s, 0.4, TRACK - 0.6)
      st.done = true
    }
    st.changed = true
  },

  draw(ctx, st, p, view) {
    const { w, h } = view
    const { A, B, S, th, pulley } = view.layout
    clear(ctx, w, h)
    const f = forces(p)
    // ground wedge or table
    ctx.save()
    ctx.fillStyle = 'rgba(148, 163, 184, 0.12)'
    ctx.beginPath()
    ctx.moveTo(A[0], A[1])
    ctx.lineTo(B[0], B[1])
    if (pulley) {
      ctx.lineTo(B[0], B[1] + 14)
      ctx.lineTo(A[0], A[1] + 14)
    } else {
      ctx.lineTo(A[0], B[1])
    }
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    line(ctx, A[0], A[1], B[0], B[1], { color: COLORS.axis, width: 2 })
    if (!pulley && p.angle > 0) {
      ctx.save()
      ctx.strokeStyle = COLORS.muted
      ctx.beginPath()
      ctx.arc(B[0], B[1], 34, Math.PI, Math.PI + th, false)
      ctx.stroke()
      ctx.restore()
      text(ctx, `${p.angle}°`, B[0] - 46, B[1] - 10, { size: 12, color: COLORS.muted, align: 'right' })
    }

    // block position along the surface (from A toward B)
    const u = [Math.cos(th), Math.sin(th)] // unit vector down the slope in screen coords
    const n = [Math.sin(th), -Math.cos(th)] // unit normal out of the surface
    const frac = st.s / TRACK
    const base = [A[0] + u[0] * S * frac, A[1] + u[1] * S * frac]
    const bw = 40
    const bh = 26
    const C = [base[0] + n[0] * bh * 0.5, base[1] + n[1] * bh * 0.5]
    // pulley and hanging mass
    if (pulley) {
      const P = [B[0] + 14, B[1] - 2]
      ctx.save()
      ctx.strokeStyle = COLORS.muted
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(P[0], P[1] + 12, 12, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
      line(ctx, C[0] + bw / 2, C[1], P[0], P[1], { color: COLORS.text, width: 1.5 })
      const drop = 40 + (st.s - p.start) * (S / TRACK)
      const H = [P[0] + 12, P[1] + 12 + drop]
      line(ctx, P[0] + 12, P[1] + 12, H[0], H[1], { color: COLORS.text, width: 1.5 })
      ctx.fillStyle = '#4c1d95'
      roundRect(ctx, H[0] - 16, H[1], 32, 26, 5)
      ctx.fill()
      text(ctx, `${p.m2} kg`, H[0], H[1] + 13, { align: 'center', size: 11, weight: 700 })
      if (f.tension > 0) arrow(ctx, H[0], H[1], H[0], H[1] - f.tension * (60 / (p.m * p.g)), { color: COLORS.violet, width: 2.5, head: 8 })
    }

    ctx.save()
    ctx.translate(C[0], C[1])
    ctx.rotate(th)
    ctx.fillStyle = '#334155'
    roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 5)
    ctx.fill()
    ctx.strokeStyle = COLORS.muted
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.restore()

    // free-body arrows from the block center, 60 px per weight of the block
    const k = 70 / (p.m * p.g)
    const vec = (mag, dir, color, opts = {}) => {
      if (Math.abs(mag) < 1e-6) return
      arrow(ctx, C[0], C[1], C[0] + dir[0] * mag * k, C[1] + dir[1] * mag * k, { color, width: 3, head: 9, ...opts })
    }
    vec(f.W, [0, 1], COLORS.amber)
    vec(f.N, n, COLORS.cyan)
    if (p.showComponents && p.angle > 0) {
      vec(f.along, u, COLORS.amber, { dash: [4, 4], width: 2, alpha: 0.8 })
      vec(f.W * Math.cos(th), [-n[0], -n[1]], COLORS.amber, { dash: [4, 4], width: 2, alpha: 0.8 })
    }
    const fr = st.held || Math.abs(st.v) < 1e-9 ? f.friction : -Math.sign(st.v) * p.mu * f.N
    vec(fr, u, COLORS.red)
    vec(p.F, u, COLORS.lime)
    if (pulley && f.tension > 0) vec(f.tension, u, COLORS.violet)

    text(ctx, `${p.m} kg`, C[0] - 34, C[1] - 20, { align: 'center', size: 11, weight: 700, color: COLORS.muted })
    // readouts
    let x = 8
    const net = f.stuck ? 0 : f.M * f.a
    x += readout(ctx, x, 8, [['net ', COLORS.muted], [`${nice(net, 1)} N`, COLORS.text]], { size: 12 }) + 4
    x += readout(ctx, x, 8, [['a ', COLORS.pink], [`${nice(f.a, 2)} m/s²`, COLORS.text]], { size: 12 }) + 4
    if (p.mu > 0) x += readout(ctx, x, 8, [['μ ', COLORS.red], [nice(p.mu, 2), COLORS.text]], { size: 12 }) + 4
    const balanced = Math.abs(f.drive) < 1e-9
    if (st.held) text(ctx, balanced ? 'Forces balance. Tap Kick or Release.' : f.stuck ? 'Friction holds it. Tap Release to check.' : 'Tap Release', 10, 48, { size: 12, color: COLORS.muted })
    else if (f.stuck && !balanced && Math.abs(st.v) < 1e-9) text(ctx, 'Stuck: friction balances the pull', 10, 48, { size: 12, color: COLORS.red })
    else readout(ctx, 8, 40, [['v ', COLORS.cyan], [`${nice(st.v, 1)} m/s`, COLORS.text], ['  t ', COLORS.muted], [`${nice(st.t, 1)} s`, COLORS.text]], { size: 12 })
    // legend
    const lg = [['weight', COLORS.amber], ['normal', COLORS.cyan], ['friction', COLORS.red], ['push', COLORS.lime], ['tension', COLORS.violet]]
    let ly = h - 14
    let lx = 10
    if (pulley) ly = h - 14
    lg.forEach(([name, c]) => {
      if (name === 'push' && !p.F) return
      if (name === 'tension' && !pulley) return
      if (name === 'friction' && !p.mu) return
      dot(ctx, lx + 4, ly, 4, c)
      text(ctx, name, lx + 11, ly, { size: 10, color: COLORS.muted })
      lx += 60
    })
  },

  action(st, id, p) {
    if (id === 'release') {
      st.held = false
      st.done = false
    }
    if (id === 'kick') {
      st.held = false
      st.done = false
      st.v = 2
    }
    if (id === 'reset') {
      Object.assign(st, { s: p.start, v: 0, t: 0, held: true, done: false })
    }
    st.changed = true
  },

  output(st, p) {
    const f = forces(p)
    return { accel: f.a, stuck: f.stuck, normal: f.N, friction: Math.abs(f.friction), net: f.stuck ? 0 : f.M * f.a, tension: f.tension, v: st.v, t: st.t, angle: p.angle, mu: p.mu }
  },
}
