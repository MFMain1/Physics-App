/**
 * projectile: drag anywhere to set the launch velocity (vx, vy), tap Launch.
 * Integrates with velocity Verlet on the fixed timestep (exact for constant gravity),
 * drops strobe dots every 0.5 s, and shows the velocity components riding on the ball.
 * g = 10 m/s² by default so every number stays mental-math friendly.
 */
import { COLORS, clamp, createFrame, clear, grid, axes, arrow, line, dot, text, readout, snapTo, nice } from '../../utils/draw.js'

export default {
  defaults: {
    vx: 10,
    vy: 20,
    g: 10,
    bounds: [0, 50, 0, 25],
    snap: 1,
    maxV: 25,
    velScale: 1, // world meters of arrow per m/s
    strobe: 0.5,
    timeScale: 1,
    showComponents: true,
    showPrediction: true,
    target: null, // x position of a flag to hit
  },
  aspect: 1.45,

  init(p) {
    return {
      phase: 'aim',
      vx: p.vx,
      vy: p.vy,
      drag: false,
      t: 0,
      x: 0,
      y: 0,
      svx: 0,
      svy: 0,
      trail: [],
      path: [],
      nextStrobe: 0,
      landed: null,
    }
  },

  layout(w, h, p) {
    return { f: createFrame({ x: 30, y: 40, w: w - 40, h: h - 62 }, p.bounds, true) }
  },

  step(s, dt, p) {
    if (s.phase !== 'fly') return
    const d = dt * p.timeScale
    s.x += s.svx * d
    s.y += s.svy * d - 0.5 * p.g * d * d
    s.svy -= p.g * d
    s.t += d
    s.path.push([s.x, s.y])
    while (s.t >= s.nextStrobe) {
      const ts = s.nextStrobe
      s.trail.push([s.vx * ts, s.vy * ts - 0.5 * p.g * ts * ts])
      s.nextStrobe += p.strobe
    }
    if (s.y <= 0 && s.t > 0) {
      const T = (2 * s.vy) / p.g
      s.x = s.vx * T
      s.y = 0
      s.t = T
      s.path.push([s.x, 0])
      s.phase = 'landed'
      s.landed = { T, R: s.vx * T, H: (s.vy * s.vy) / (2 * p.g) }
      s.changed = true
    }
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f } = view.layout
    const [, xMax, , yMax] = p.bounds
    clear(ctx, w, h)
    grid(ctx, f, 5, 2)
    axes(ctx, f)
    for (let x = 0; x <= xMax; x += 10) {
      const last = x + 10 > xMax
      text(ctx, last ? `${x} m` : `${x}`, f.X(x), f.Y(0) + 12, { align: last ? 'right' : 'center', size: 10, color: COLORS.faint })
    }
    for (let y = 5; y <= yMax; y += 5) text(ctx, `${y}`, f.X(0) - 6, f.Y(y), { align: 'right', size: 10, color: COLORS.faint })

    // Target flag
    if (p.target != null) {
      const fx = f.X(p.target)
      const fy = f.Y(0)
      line(ctx, fx, fy, fx, fy - 34, { color: COLORS.text, width: 2 })
      ctx.fillStyle = COLORS.red
      ctx.beginPath()
      ctx.moveTo(fx, fy - 34)
      ctx.lineTo(fx + 18, fy - 28)
      ctx.lineTo(fx, fy - 22)
      ctx.closePath()
      ctx.fill()
      text(ctx, `${p.target} m`, fx, fy - 42, { align: 'center', size: 11, weight: 700, color: COLORS.red })
    }

    const O = [f.X(0), f.Y(0)]
    const T = (2 * s.vy) / p.g

    // Predicted path while aiming
    if (s.phase === 'aim' && p.showPrediction && s.vy > 0) {
      ctx.save()
      ctx.setLineDash([3, 5])
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)'
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let i = 0; i <= 48; i++) {
        const t = (T * i) / 48
        const px = f.X(s.vx * t)
        const py = f.Y(s.vy * t - 0.5 * p.g * t * t)
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
      ctx.restore()
    }

    // Flight path and strobe dots
    if (s.path.length > 1) {
      ctx.save()
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(O[0], O[1])
      s.path.forEach(([x, y]) => ctx.lineTo(f.X(x), f.Y(y)))
      ctx.stroke()
      ctx.restore()
    }
    s.trail.forEach(([x, y]) => dot(ctx, f.X(x), f.Y(y), 3.5, COLORS.text, 0.75))

    if (s.phase === 'aim') {
      const tip = [f.X(s.vx * p.velScale), f.Y(s.vy * p.velScale)]
      if (p.showComponents) {
        arrow(ctx, O[0], O[1], tip[0], O[1], { color: COLORS.amber, width: 3, alpha: 0.85 })
        arrow(ctx, O[0], O[1], O[0], tip[1], { color: COLORS.lime, width: 3, alpha: 0.85 })
        line(ctx, tip[0], tip[1], tip[0], O[1], { color: COLORS.faint, dash: [3, 4], width: 1 })
        line(ctx, tip[0], tip[1], O[0], tip[1], { color: COLORS.faint, dash: [3, 4], width: 1 })
      }
      arrow(ctx, O[0], O[1], tip[0], tip[1], { color: COLORS.cyan, width: 4 })
      dot(ctx, tip[0], tip[1], s.drag ? 15 : 12, COLORS.cyan, 0.2)
      dot(ctx, tip[0], tip[1], 6, COLORS.cyan)
      if (!s.drag && s.trail.length === 0) text(ctx, 'Drag to aim, then tap Launch', w / 2, f.top + 12, { align: 'center', size: 12, color: COLORS.muted })
    }

    // Ball and its velocity components
    if (s.phase !== 'aim') {
      const bx = f.X(s.x)
      const by = f.Y(s.y)
      if (p.showComponents && s.phase === 'fly') {
        const k = f.sx * 0.55
        arrow(ctx, bx, by, bx + s.svx * k, by, { color: COLORS.amber, width: 3, head: 8 })
        arrow(ctx, bx, by, bx, by - s.svy * k, { color: COLORS.lime, width: 3, head: 8 })
      }
      dot(ctx, bx, by, 7, COLORS.pink)
    }

    // Apex marker after landing
    if (s.landed) {
      const ax = f.X((s.vx * s.vy) / p.g)
      line(ctx, ax, f.Y(0), ax, f.Y(s.landed.H), { color: COLORS.violet, dash: [4, 4], width: 1.5 })
    }

    // Readouts
    let x = 8
    x += readout(ctx, x, 8, [['vx ', COLORS.amber], [`${s.vx} m/s`, COLORS.text]], { size: 12 }) + 4
    x += readout(ctx, x, 8, [['vy ', COLORS.lime], [`${s.vy} m/s`, COLORS.text]], { size: 12 }) + 4
    if (s.phase === 'fly') readout(ctx, x, 8, [['t ', COLORS.muted], [`${s.t.toFixed(1)} s`, COLORS.text]], { size: 12 })
    if (s.landed) {
      readout(ctx, x, 8, [['T ', COLORS.muted], [`${nice(s.landed.T)} s`, COLORS.text], ['  R ', COLORS.muted], [`${nice(s.landed.R)} m`, COLORS.pink], ['  H ', COLORS.muted], [`${nice(s.landed.H)} m`, COLORS.violet]], { size: 12 })
    }
  },

  aimAt(s, pt, p, view) {
    const [wx, wy] = view.layout.f.toWorld(pt.x, pt.y)
    s.vx = clamp(snapTo(wx / p.velScale, p.snap), 0, p.maxV)
    s.vy = clamp(snapTo(wy / p.velScale, p.snap), 0, p.maxV)
    s.changed = true
  },

  pointerDown(s, pt, p, view) {
    if (s.phase === 'fly') return false
    if (s.phase === 'landed') this.action(s, 'reset', p)
    s.drag = true
    this.aimAt(s, pt, p, view)
    return true
  },

  pointerMove(s, pt, p, view) {
    if (s.drag) this.aimAt(s, pt, p, view)
  },

  pointerUp(s) {
    s.drag = false
  },

  action(s, id) {
    if (id === 'launch') {
      if (s.phase === 'fly') return
      Object.assign(s, { phase: 'fly', t: 0, x: 0, y: 0, svx: s.vx, svy: s.vy, trail: [], path: [[0, 0]], nextStrobe: 0, landed: null })
      if (s.vy <= 0) {
        s.phase = 'landed'
        s.landed = { T: 0, R: 0, H: 0 }
      }
      s.changed = true
    }
    if (id === 'reset') {
      Object.assign(s, { phase: 'aim', t: 0, x: 0, y: 0, trail: [], path: [], landed: null })
      s.changed = true
    }
  },

  output(s, p) {
    return {
      vx: s.vx,
      vy: s.vy,
      predictedRange: (2 * s.vx * s.vy) / p.g,
      landedRange: s.landed ? s.landed.R : null,
      flightTime: s.landed ? s.landed.T : null,
      maxHeight: s.landed ? s.landed.H : null,
    }
  },
}
