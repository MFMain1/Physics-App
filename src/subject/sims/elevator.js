/**
 * elevator: a person on a bathroom scale inside an elevator that accelerates at `a` (up positive).
 * The scale reads m(g + a). Tap Drop to release a ball from the ceiling: inside the cabin it falls
 * with an effective gravity g + a, and floats when the cabin is in free fall (a = -g).
 * Toggle the fictitious force to see the cabin's point of view: an extra -m a on everything.
 * The shaft markings slide past to show the cabin's motion; the cabin itself stays centered.
 */
import { COLORS, clear, arrow, line, dot, text, readout, nice, roundRect } from '../../utils/draw.js'

export default {
  defaults: { a: 0, m: 60, g: 10, h: 2.5, showFictitious: false, v0: 0 },
  aspect: 1.25,

  init(p) {
    return { v: p.v0, shaft: 0, ball: null, t: 0 }
  },

  layout(w, h) {
    const cabW = Math.min(170, w * 0.46)
    const cabH = h - 70
    const cab = { x: w * 0.36 - cabW / 2, y: 46, w: cabW, h: cabH }
    return { cab, meterX: w * 0.72 }
  },

  step(s, dt, p) {
    s.t += dt
    s.v += p.a * dt
    if (s.v > 6) s.v = -6 // loop the shaft speed so markings keep moving without leaving the screen
    if (s.v < -6) s.v = 6
    s.shaft = (s.shaft + s.v * dt) % 1
    if (s.ball && !s.ball.landed) {
      const gEff = p.g + p.a
      s.ball.t += dt
      s.ball.y = p.h - 0.5 * gEff * s.ball.t * s.ball.t
      if (s.ball.y <= 0.15) {
        s.ball.y = 0.15
        s.ball.landed = true
        s.changed = true
      }
      if (gEff <= 0 && s.ball.t > 3) {
        s.ball.landed = true
        s.ball.floated = true
        s.changed = true
      }
    }
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { cab, meterX } = view.layout
    clear(ctx, w, h)
    // shaft lines sliding past
    const gap = 30
    const off = ((s.shaft * gap) % gap + gap) % gap
    for (let y = -gap + off; y < h; y += gap) {
      line(ctx, cab.x - 18, y, cab.x - 6, y, { color: COLORS.faint, width: 1.5 })
      line(ctx, cab.x + cab.w + 6, y, cab.x + cab.w + 18, y, { color: COLORS.faint, width: 1.5 })
    }
    // cabin
    ctx.save()
    ctx.fillStyle = 'rgba(148, 163, 184, 0.08)'
    roundRect(ctx, cab.x, cab.y, cab.w, cab.h, 8)
    ctx.fill()
    ctx.strokeStyle = COLORS.axis
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()
    // elevator acceleration arrow
    if (Math.abs(p.a) > 0) {
      const ax = cab.x + cab.w / 2
      arrow(ctx, ax, cab.y - 4, ax, cab.y - 4 - Math.sign(p.a) * Math.min(30, 6 + Math.abs(p.a) * 2.4), { color: COLORS.pink, width: 3, head: 8 })
    }
    text(ctx, `cabin a = ${nice(p.a)} m/s² ${p.a > 0 ? 'up' : p.a < 0 ? 'down' : ''}`, cab.x + cab.w / 2, h - 12, { align: 'center', size: 11, color: COLORS.pink })

    // person on a scale
    const floor = cab.y + cab.h - 8
    const px = cab.x + cab.w * 0.35
    ctx.fillStyle = '#475569'
    roundRect(ctx, px - 22, floor - 10, 44, 10, 3)
    ctx.fill()
    const top = floor - 10
    ctx.strokeStyle = COLORS.text
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(px - 8, top)
    ctx.lineTo(px, top - 34)
    ctx.lineTo(px + 8, top)
    ctx.moveTo(px, top - 34)
    ctx.lineTo(px, top - 66)
    ctx.moveTo(px - 14, top - 50)
    ctx.lineTo(px + 14, top - 50)
    ctx.stroke()
    dot(ctx, px, top - 76, 9, COLORS.text)
    const N = p.m * (p.g + p.a)
    const k = 46 / (p.m * p.g)
    // forces on the person
    arrow(ctx, px + 20, top - 40, px + 20, top - 40 + p.m * p.g * k, { color: COLORS.amber, width: 3, head: 8 })
    if (N > 0) arrow(ctx, px - 20, top - 40, px - 20, top - 40 - N * k, { color: COLORS.cyan, width: 3, head: 8 })
    if (p.showFictitious && p.a !== 0) arrow(ctx, px + 34, top - 40, px + 34, top - 40 + p.m * p.a * k, { color: COLORS.violet, width: 3, head: 8, dash: [4, 3] })

    // ball
    const bx = cab.x + cab.w * 0.78
    const scaleY = (cab.h - 20) / p.h
    const by = s.ball ? floor - s.ball.y * scaleY : cab.y + 12
    dot(ctx, bx, by, 7, COLORS.lime)

    // scale display
    const kg = N / p.g
    let x = 8
    x += readout(ctx, x, 8, [['scale ', COLORS.muted], [`${nice(Math.max(kg, 0))} kg`, COLORS.cyan]], { size: 12 }) + 4
    readout(ctx, x, 8, [['g inside ', COLORS.muted], [`${nice(p.g + p.a)} m/s²`, COLORS.lime]], { size: 12 })
    if (s.ball?.landed) {
      readout(ctx, 8, 40, s.ball.floated ? [['ball floats', COLORS.lime]] : [['fall time ', COLORS.muted], [`${nice(s.ball.t, 2)} s`, COLORS.text]], { size: 12 })
    }
    // legend
    const lg = [['weight', COLORS.amber], ['scale push', COLORS.cyan]]
    if (p.showFictitious) lg.push(['fictitious', COLORS.violet])
    lg.forEach(([name, c], i) => {
      dot(ctx, meterX + 4, 70 + i * 18, 4, c)
      text(ctx, name, meterX + 12, 70 + i * 18, { size: 11, color: COLORS.muted })
    })
  },

  pointerDown() {
    return false
  },

  action(s, id, p) {
    if (id === 'drop') s.ball = { t: 0, y: p.h, landed: false }
    if (id === 'reset') s.ball = null
    s.changed = true
  },

  output(s, p) {
    const N = p.m * (p.g + p.a)
    return { a: p.a, scaleN: N, scaleKg: N / p.g, gEff: p.g + p.a, dropTime: s.ball?.landed && !s.ball.floated ? s.ball.t : null }
  },
}
