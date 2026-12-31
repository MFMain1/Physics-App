/**
 * qubit: a two-outcome state as a unit arrow, ψ = cos θ |0⟩ + sin θ |1⟩ (real amplitudes).
 * Drag the arrow; its shadows on the axes are the amplitudes, the bars are the squared shadows.
 * Measure buttons sample the Born rule on freshly prepared copies and tally the counts.
 * outcomes/ket let a lesson relabel the axes, for example a particle in a Left or Right box.
 */
import { COLORS, createFrame, clear, axes, arrow, line, circle, handle, text, readout, bar, snapTo, wrapDeg, trigExact, fraction, DEG } from '../../utils/draw.js'

export default {
  defaults: { theta: 45, snapDeg: 15, outcomes: ['0', '1'], ket: true },
  aspect: 1.25,

  init(p) {
    return { theta: p.theta, drag: false, counts: [0, 0], flash: null, time: 0 }
  },

  layout(w, h) {
    const planeW = w * 0.6
    const f = createFrame({ x: 6, y: 40, w: planeW, h: h - 48 }, [-1.3, 1.3, -1.3, 1.3], true)
    return { f, barsX: planeW + 16, barsW: w - planeW - 22 }
  },

  step(s, dt) {
    s.time += dt
  },

  label(p, i) {
    return p.ket ? `|${p.outcomes[i]}⟩` : p.outcomes[i]
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f, barsX, barsW } = view.layout
    clear(ctx, w, h)
    axes(ctx, f, { color: COLORS.gridMajor })
    circle(ctx, f.X(0), f.Y(0), f.sx, { color: COLORS.faint, width: 1.5, dash: [3, 5] })
    text(ctx, this.label(p, 0), f.X(1.06), f.Y(0) - 12, { size: 13, weight: 700, color: COLORS.cyan })
    text(ctx, this.label(p, 1), f.X(0) + 8, f.Y(1.18), { size: 13, weight: 700, color: COLORS.amber })

    const c = Math.cos(s.theta * DEG)
    const sn = Math.sin(s.theta * DEG)
    const tip = [f.X(c), f.Y(sn)]

    // Amplitude shadows
    line(ctx, f.X(0), f.Y(0), f.X(c), f.Y(0), { color: COLORS.cyan, width: 5, alpha: 0.75 })
    line(ctx, f.X(0), f.Y(0), f.X(0), f.Y(sn), { color: COLORS.amber, width: 5, alpha: 0.75 })
    line(ctx, tip[0], tip[1], tip[0], f.Y(0), { color: COLORS.faint, dash: [3, 4], width: 1 })
    line(ctx, tip[0], tip[1], f.X(0), tip[1], { color: COLORS.faint, dash: [3, 4], width: 1 })
    text(ctx, `α = ${trigExact(s.theta, 'cos')}`, f.X(c / 2), f.Y(0) + (sn >= 0 ? 14 : -14), { align: 'center', size: 12, weight: 700, color: COLORS.cyan })
    text(ctx, `β = ${trigExact(s.theta, 'sin')}`, f.X(0) + (c >= 0 ? -8 : 8), f.Y(sn / 2), { align: c >= 0 ? 'right' : 'left', size: 12, weight: 700, color: COLORS.amber })

    // θ arc
    ctx.save()
    ctx.strokeStyle = COLORS.violet
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(f.X(0), f.Y(0), 22, 0, -s.theta * DEG, true)
    ctx.stroke()
    ctx.restore()

    arrow(ctx, f.X(0), f.Y(0), tip[0], tip[1], { color: COLORS.violet, width: 4 })
    handle(ctx, tip[0], tip[1], COLORS.violet, s.drag)

    // Collapse flash after a single measurement
    if (s.flash && s.time - s.flash.at < 0.9) {
      const a = 1 - (s.time - s.flash.at) / 0.9
      const end = s.flash.outcome === 0 ? [f.X(1), f.Y(0)] : [f.X(0), f.Y(1)]
      arrow(ctx, f.X(0), f.Y(0), end[0], end[1], { color: COLORS.text, width: 5, alpha: a })
      text(ctx, `measured ${this.label(p, s.flash.outcome)}`, f.X(0), f.bottom - 8, { align: 'center', size: 14, weight: 700, color: COLORS.text, alpha: a })
    }

    // Probability bars with measured frequencies
    const p0 = c * c
    const p1 = sn * sn
    const n = s.counts[0] + s.counts[1]
    const bw = Math.min(40, (barsW - 12) / 2)
    const yb = h - 50
    const bh = h - 134
    bar(ctx, barsX, yb, bw, bh, p0, 1, COLORS.cyan, { label: `P(${p.outcomes[0]})`, valueText: fraction(p0) })
    bar(ctx, barsX + bw + 12, yb, bw, bh, p1, 1, COLORS.amber, { label: `P(${p.outcomes[1]})`, valueText: fraction(p1) })
    if (n > 0) {
      ;[0, 1].forEach((i) => {
        const bx = barsX + i * (bw + 12)
        const y = yb - (s.counts[i] / n) * bh
        line(ctx, bx - 3, y, bx + bw + 3, y, { color: COLORS.text, width: 2.5 })
        text(ctx, `${s.counts[i]}`, bx + bw / 2, yb + 30, { align: 'center', size: 11, weight: 700, color: COLORS.text })
      })
      text(ctx, `counts of ${n}`, barsX + bw + 6, yb + 44, { align: 'center', size: 10, color: COLORS.muted })
    }

    let x = 8
    x += readout(ctx, x, 8, [['θ = ', COLORS.muted], [`${Math.round(s.theta)}°`, COLORS.violet]], { size: 12 }) + 4
    readout(ctx, x, 8, [['α² + β² = ', COLORS.muted], ['1', COLORS.text]], { size: 12 })
  },

  pointerDown(s, pt, p, view) {
    s.drag = true
    this.pointerMove(s, pt, p, view)
    return true
  },

  pointerMove(s, pt, p, view) {
    if (!s.drag) return
    const [wx, wy] = view.layout.f.toWorld(pt.x, pt.y)
    if (Math.hypot(wx, wy) < 0.08) return
    let next = wrapDeg(snapTo(Math.atan2(wy, wx) / DEG, p.snapDeg))
    if (next === 360) next = 0
    if (next !== s.theta) {
      s.theta = next
      s.counts = [0, 0] // statistics belong to one prepared state
      s.flash = null
      s.changed = true
    }
  },

  pointerUp(s) {
    s.drag = false
    s.changed = true
  },

  action(s, id) {
    const p0 = Math.cos(s.theta * DEG) ** 2
    const shoot = () => (Math.random() < p0 ? 0 : 1)
    if (id === 'measure1') {
      const k = shoot()
      s.counts[k] += 1
      s.flash = { outcome: k, at: s.time }
    }
    if (id === 'measure100') {
      for (let i = 0; i < 100; i++) s.counts[shoot()] += 1
      s.flash = null
    }
    if (id === 'clear') s.counts = [0, 0]
    s.changed = true
  },

  output(s) {
    const c = Math.cos(s.theta * DEG)
    const sn = Math.sin(s.theta * DEG)
    return { theta: s.theta, alpha: c, beta: sn, p0: c * c, p1: sn * sn, counts: [...s.counts] }
  },
}
