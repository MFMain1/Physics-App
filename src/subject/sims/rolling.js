/**
 * rolling: a race down a 30° ramp between a sliding block (no friction, no spin), a solid sphere,
 * a solid disk and a hoop, side by side in four lanes. Tap Race.
 * Each rolling racer has I = c m R² (sphere c = 2/5, disk 1/2, hoop 1), so its acceleration is
 * g sin 30° / (1 + c) whatever its mass or radius. The bars underneath split each racer's kinetic
 * energy into moving along (cyan) and spinning (pink); the spinning share is c / (1 + c).
 * `h` is the ramp height in meters; the ramp is 2h long. Slow motion by `timeScale`. g = 10.
 */
import { COLORS, clear, line, text, readout, nice, roundRect, DEG } from '../../utils/draw.js'

const G = 10
const RACERS = [
  { id: 'block', name: 'block', c: 0, color: '#94a3b8' },
  { id: 'sphere', name: 'sphere', c: 0.4, color: COLORS.cyan },
  { id: 'disk', name: 'disk', c: 0.5, color: COLORS.amber },
  { id: 'hoop', name: 'hoop', c: 1, color: COLORS.pink },
]
const LANE = [16, -13] // px offset per lane, into the screen

export default {
  defaults: { h: 0.8, timeScale: 0.5, size: 1 },
  aspect: 0.82,

  init() {
    return { t: 0, running: false, done: false, key: '' }
  },

  layout(w, h) {
    // ramp from top left to bottom right, 30 degrees
    const x0 = 26
    const x1 = w - 26 - 3 * LANE[0]
    const run = x1 - x0
    const rise = run * Math.tan(30 * DEG)
    const yTop = 74 + 3 * -LANE[1]
    return { x0, x1, yTop, yBot: yTop + rise, bars: yTop + rise + 30 }
  },

  accel(c) {
    return (G * Math.sin(30 * DEG)) / (1 + c)
  },

  step(s, dt, p) {
    const key = `${p.h}`
    if (key !== s.key) {
      if (s.key) Object.assign(s, this.init(p))
      s.key = key
      s.changed = true
    }
    if (!s.running) return
    s.t += dt * p.timeScale
    const L = 2 * p.h
    const tLast = Math.sqrt((2 * L) / this.accel(1))
    if (s.t >= tLast) {
      s.t = tLast
      s.running = false
      s.done = true
    }
    s.changed = true
  },

  pos(s, p, c) {
    const L = 2 * p.h
    return Math.min(L, 0.5 * this.accel(c) * s.t * s.t)
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { x0, x1, yTop, yBot, bars } = view.layout
    clear(ctx, w, h)
    const L = 2 * p.h
    // lanes from back (3) to front (0)
    for (let k = RACERS.length - 1; k >= 0; k--) {
      const ox = k * LANE[0]
      const oy = k * LANE[1]
      // ramp surface strip for this lane
      ctx.fillStyle = k % 2 ? 'rgba(71, 85, 105, 0.55)' : 'rgba(71, 85, 105, 0.75)'
      ctx.beginPath()
      ctx.moveTo(x0 + ox, yTop + oy)
      ctx.lineTo(x1 + ox, yBot + oy)
      ctx.lineTo(x1 + ox + LANE[0], yBot + oy + LANE[1])
      ctx.lineTo(x0 + ox + LANE[0], yTop + oy + LANE[1])
      ctx.closePath()
      ctx.fill()
      const r = RACERS[k]
      const sPos = this.pos(s, p, r.c)
      const f = sPos / L
      const cx = x0 + ox + LANE[0] / 2 + f * (x1 - x0)
      const cy = yTop + oy + LANE[1] / 2 + f * (yBot - yTop)
      const R = 11 * p.size
      // center sits R above the surface, along the ramp's normal
      const nx = -Math.sin(30 * DEG)
      const ny = -Math.cos(30 * DEG)
      const px = cx + nx * R
      const py = cy + ny * R
      if (r.c === 0) {
        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(30 * DEG)
        ctx.fillStyle = r.color
        roundRect(ctx, -R, -R, 2 * R, 2 * R, 2)
        ctx.fill()
        ctx.restore()
      } else {
        const spin = sPos / 0.09 // radians turned, for a 9 cm racer; the look only
        if (r.c === 1) {
          ctx.strokeStyle = r.color
          ctx.lineWidth = 3.5
          ctx.beginPath()
          ctx.arc(px, py, R - 1.5, 0, 2 * Math.PI)
          ctx.stroke()
        } else {
          ctx.fillStyle = r.color
          ctx.beginPath()
          ctx.arc(px, py, R, 0, 2 * Math.PI)
          ctx.fill()
          if (r.c === 0.4) {
            ctx.fillStyle = 'rgba(255,255,255,0.35)'
            ctx.beginPath()
            ctx.arc(px - R * 0.35, py - R * 0.35, R * 0.35, 0, 2 * Math.PI)
            ctx.fill()
          }
        }
        line(ctx, px, py, px + (R - 1) * Math.cos(spin), py + (R - 1) * Math.sin(spin), { color: r.c === 1 ? r.color : COLORS.bg, width: 2 })
      }
    }
    // height marker
    line(ctx, x1 + 3 * LANE[0] + 8, yTop + 3 * LANE[1], x1 + 3 * LANE[0] + 8, yBot + 3 * LANE[1], { color: COLORS.faint, dash: [3, 3], width: 1 })
    text(ctx, `h = ${p.h} m`, x1 + 3 * LANE[0] + 4, (yTop + yBot) / 2 + 3 * LANE[1], { align: 'right', size: 10, color: COLORS.muted })
    text(ctx, '30°', x1 - 34, yBot - 8, { size: 10, color: COLORS.faint })
    line(ctx, x0 - 10, yBot, x1 + 10, yBot, { color: COLORS.axis, width: 1 })

    // energy bars: moving along (cyan) and spinning (pink), out of m g h
    const bw = w - 120
    RACERS.forEach((r, i) => {
      const y = bars + i * 22
      const sPos = this.pos(s, p, r.c)
      const frac = sPos / L // share of m g h released so far
      const rot = r.c / (1 + r.c)
      text(ctx, r.name, 8, y + 7, { size: 11, color: r.color, weight: 600 })
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)'
      roundRect(ctx, 62, y, bw, 14, 3)
      ctx.fill()
      const a = bw * frac * (1 - rot)
      const b = bw * frac * rot
      if (a > 0.5) {
        ctx.fillStyle = COLORS.cyan
        roundRect(ctx, 62, y, a, 14, 3)
        ctx.fill()
      }
      if (b > 0.5) {
        ctx.fillStyle = COLORS.pink
        roundRect(ctx, 62 + a, y, b, 14, 3)
        ctx.fill()
      }
      const done = sPos >= L - 1e-9
      const tEnd = Math.sqrt((2 * L) / this.accel(r.c))
      if (done) text(ctx, `${nice(tEnd, 2)} s`, w - 8, y + 7, { align: 'right', size: 11, color: COLORS.text })
    })
    text(ctx, 'kinetic energy: moving along', 62, bars + 4 * 22 + 8, { size: 10, color: COLORS.cyan })
    text(ctx, 'spinning', 62 + 152, bars + 4 * 22 + 8, { size: 10, color: COLORS.pink })

    const vh = Math.sqrt((2 * G * p.h) / 2)
    readout(ctx, 8, 8, [['hoop at bottom ', COLORS.pink], [s.done ? `${nice(vh, 2)} m/s` : '...', COLORS.text]], { size: 12 })
    if (!s.running && !s.done) text(ctx, 'Tap Race', w - 10, 21, { align: 'right', size: 12, color: COLORS.muted })
    if (s.done) text(ctx, 'block, sphere, disk, hoop', w - 10, 21, { align: 'right', size: 11, color: COLORS.green })
  },

  action(s, id, p) {
    if (id === 'race') {
      Object.assign(s, this.init(p), { key: s.key })
      s.running = true
    }
    if (id === 'reset') Object.assign(s, this.init(p), { key: s.key })
    s.changed = true
  },

  output(s, p) {
    const L = 2 * p.h
    const v = (c) => Math.sqrt((2 * G * p.h) / (1 + c))
    const t = (c) => Math.sqrt((2 * L) / this.accel(c))
    return {
      done: s.done ? 1 : 0,
      vHoop: s.done ? v(1) : null,
      vDisk: s.done ? v(0.5) : null,
      vSphere: s.done ? v(0.4) : null,
      vBlock: s.done ? v(0) : null,
      tHoop: s.done ? t(1) : null,
      tDisk: s.done ? t(0.5) : null,
      h: p.h,
    }
  },
}
