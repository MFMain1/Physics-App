/**
 * phasor-add: probability amplitudes as arrows in the complex plane.
 * ψ1 is fixed along the real axis; drag ψ2's tip around its circle to change the phase difference.
 * Compares the quantum probability |ψ1 + ψ2|² with the classical sum |ψ1|² + |ψ2|².
 */
import { COLORS, createFrame, clear, grid, axes, arrow, circle, handle, text, readout, bar, nice, snapTo, wrapDeg, DEG } from '../../utils/draw.js'

export default {
  defaults: { r1: 1, r2: 1, phase: 60, snapDeg: 15, showClassical: true },
  aspect: 1.25,

  init(p) {
    return { phase: p.phase, drag: false }
  },

  layout(w, h, p) {
    const pad = 0.45
    const bounds = [Math.min(0, p.r1 - p.r2) - pad, p.r1 + p.r2 + pad, -p.r2 - pad, p.r2 + pad]
    const planeW = w * 0.64
    const f = createFrame({ x: 6, y: 40, w: planeW, h: h - 48 }, bounds, true)
    return { f, barsX: planeW + 14, barsW: w - planeW - 20 }
  },

  probs(s, p) {
    const c = Math.cos(s.phase * DEG)
    return {
      pQuantum: p.r1 * p.r1 + p.r2 * p.r2 + 2 * p.r1 * p.r2 * c,
      pClassical: p.r1 * p.r1 + p.r2 * p.r2,
    }
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f, barsX, barsW } = view.layout
    clear(ctx, w, h)
    grid(ctx, f, 0.5, 2)
    axes(ctx, f)
    text(ctx, 'Re', f.right - 4, f.Y(0) - 10, { align: 'right', size: 11, color: COLORS.faint })
    text(ctx, 'Im', f.X(0) + 6, f.top + 10, { size: 11, color: COLORS.faint })

    const t1 = [p.r1, 0]
    const tip = [p.r1 + p.r2 * Math.cos(s.phase * DEG), p.r2 * Math.sin(s.phase * DEG)]
    circle(ctx, f.X(t1[0]), f.Y(0), p.r2 * f.sx, { color: COLORS.amber, dash: [3, 5], alpha: 0.45 })

    // Phase arc at ψ1's tip
    ctx.save()
    ctx.strokeStyle = COLORS.violet
    ctx.lineWidth = 2
    ctx.beginPath()
    const rArc = Math.min(26, p.r2 * f.sx * 0.4)
    ctx.arc(f.X(t1[0]), f.Y(0), rArc, 0, -s.phase * DEG, s.phase > 0)
    ctx.stroke()
    ctx.restore()

    arrow(ctx, f.X(0), f.Y(0), f.X(t1[0]), f.Y(0), { color: COLORS.cyan, width: 3.5 })
    arrow(ctx, f.X(t1[0]), f.Y(0), f.X(tip[0]), f.Y(tip[1]), { color: COLORS.amber, width: 3.5 })
    arrow(ctx, f.X(0), f.Y(0), f.X(tip[0]), f.Y(tip[1]), { color: COLORS.pink, width: 4 })
    text(ctx, 'ψ₁', f.X(t1[0] / 2), f.Y(0) + 14, { align: 'center', size: 14, weight: 700, color: COLORS.cyan })
    text(ctx, 'ψ₂', f.X((t1[0] + tip[0]) / 2) + 10, f.Y(tip[1] / 2) - 8, { size: 14, weight: 700, color: COLORS.amber })
    if (Math.hypot(tip[0], tip[1]) > 0.35) {
      text(ctx, 'ψ₁+ψ₂', f.X(tip[0] / 2) - 8, f.Y(tip[1] / 2) - 12, { align: 'right', size: 13, weight: 700, color: COLORS.pink })
    }
    handle(ctx, f.X(tip[0]), f.Y(tip[1]), COLORS.amber, s.drag)

    const { pQuantum, pClassical } = this.probs(s, p)
    const max = (p.r1 + p.r2) ** 2
    const gap = 18
    const bw = Math.min(38, (barsW - gap) / 2)
    const yb = h - 34
    const bh = h - 120
    bar(ctx, barsX, yb, bw, bh, pQuantum, max, COLORS.pink, { label: 'quantum', valueText: nice(pQuantum), labelSize: 10.5 })
    if (p.showClassical) bar(ctx, barsX + bw + gap, yb, bw, bh, pClassical, max, '#64748b', { label: 'classical', valueText: nice(pClassical), labelSize: 10.5 })

    let x = 8
    x += readout(ctx, x, 8, [['Δφ = ', COLORS.muted], [`${Math.round(s.phase)}°`, COLORS.violet]], { size: 12 }) + 4
    readout(ctx, x, 8, [['|ψ₁+ψ₂|² = ', COLORS.muted], [nice(pQuantum), COLORS.pink]], { size: 12 })
  },

  pointerDown(s, pt, p, view) {
    s.drag = true
    this.pointerMove(s, pt, p, view)
    return true
  },

  pointerMove(s, pt, p, view) {
    if (!s.drag) return
    const [wx, wy] = view.layout.f.toWorld(pt.x, pt.y)
    const deg = Math.atan2(wy, wx - p.r1) / DEG
    const next = wrapDeg(snapTo(deg, p.snapDeg))
    if (next !== s.phase) {
      s.phase = next === 360 ? 0 : next
      s.changed = true
    }
  },

  pointerUp(s) {
    s.drag = false
    s.changed = true
  },

  output(s, p) {
    return { phase: s.phase, ...this.probs(s, p) }
  },
}
