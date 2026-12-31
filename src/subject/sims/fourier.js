/**
 * fourier: building waves out of sines.
 * mode 'series': pick a target shape with the buttons (square, triangle, sawtooth) and slide the number of
 *   terms N. Each sine term is drawn faintly, their sum in amber, the target dashed. Underneath, the spectrum:
 *   one bar per harmonic n, its height the amplitude. All shapes are scaled so the first harmonic is exactly 1:
 *   square b_n = 1/n (odd n), triangle ±1/n² (odd n), sawtooth ±1/n (every n).
 *   The overshoot next to a jump never drops below about 18% of the height (the Gibbs effect); it only narrows.
 * mode 'fit': sin x + a₃ sin 3x + a₅ sin 5x against a square wave of height π/4. The red shading is the
 *   mismatch; the best a₃ and a₅ are the ones that make it smallest (they turn out to be 1/3 and 1/5).
 */
import { COLORS, createFrame, clear, line, text, readout, nice, roundRect } from '../../utils/draw.js'

const SHAPES = {
  square: { name: 'square wave', coef: (n) => (n % 2 ? 1 / n : 0), f: (x) => (Math.PI / 4) * Math.sign(Math.sin(x)), top: Math.PI / 4 },
  triangle: { name: 'triangle wave', coef: (n) => (n % 2 ? (((n - 1) / 2) % 2 ? -1 : 1) / (n * n) : 0), f: (x) => (Math.PI / 4) * Math.asin(Math.sin(x)), top: (Math.PI * Math.PI) / 8 },
  saw: { name: 'sawtooth', coef: (n) => (n % 2 ? 1 : -1) / n, f: (x) => (((x + Math.PI) % (2 * Math.PI)) - Math.PI) / 2, top: Math.PI / 2 },
}
const HUES = ['#22d3ee', '#a78bfa', '#f472b6', '#a3e635', '#4ade80', '#f87171']
const X1 = 4 * Math.PI

function terms(shape, N) {
  const list = []
  for (let n = 1; list.length < N && n < 80; n++) {
    const b = SHAPES[shape].coef(n)
    if (b !== 0) list.push([n, b])
  }
  return list
}

export default {
  defaults: { mode: 'series', shape: 'square', N: 1, a3: 0, a5: 0, showParts: true },
  aspect: 0.95,

  init(p) {
    return { shape: p.shape, picked: false }
  },

  layout(w, h) {
    const g = createFrame({ x: 10, y: 40, w: w - 20, h: h * 0.52 }, [0, X1, -1.75, 1.75], false)
    return { g, specTop: h * 0.7, specBottom: h - 22 }
  },

  parts(s, p) {
    if (p.mode === 'fit') return [[1, 1], [3, p.a3], [5, p.a5]]
    return terms(s.shape, p.N)
  },

  sum(parts, x) {
    let y = 0
    for (const [n, b] of parts) y += b * Math.sin(n * x)
    return y
  },

  mismatch(parts, shape) {
    const f = SHAPES[shape].f
    let e = 0
    const M = 720
    for (let i = 0; i < M; i++) {
      const x = ((i + 0.5) / M) * 2 * Math.PI
      const d = this.sum(parts, x) - f(x)
      e += d * d
    }
    return Math.sqrt(e / M)
  },

  overshoot(parts, shape) {
    let m = 0
    for (let i = 0; i <= 2000; i++) m = Math.max(m, this.sum(parts, (i / 2000) * Math.PI))
    return m / SHAPES[shape].top - 1
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { g, specTop, specBottom } = view.layout
    clear(ctx, w, h)
    const shape = p.mode === 'fit' ? 'square' : s.shape
    const S = SHAPES[shape]
    const parts = this.parts(s, p)
    line(ctx, g.left, g.Y(0), g.right, g.Y(0), { color: COLORS.axis, width: 1 })
    // mismatch shading in fit mode
    if (p.mode === 'fit') {
      ctx.fillStyle = 'rgba(248, 113, 113, 0.28)'
      const M = 240
      for (let i = 0; i < M; i++) {
        const x = ((i + 0.5) / M) * X1
        const a = g.Y(this.sum(parts, x))
        const b = g.Y(S.f(x))
        ctx.fillRect(g.X((i / M) * X1), Math.min(a, b), (g.right - g.left) / M + 0.5, Math.abs(a - b))
      }
    }
    const plot = (fn, color, width, alpha = 1, dash = null) => {
      ctx.save()
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.globalAlpha = alpha
      if (dash) ctx.setLineDash(dash)
      ctx.beginPath()
      for (let i = 0; i <= 400; i++) {
        const x = (i / 400) * X1
        const y = fn(x)
        i ? ctx.lineTo(g.X(x), g.Y(y)) : ctx.moveTo(g.X(x), g.Y(y))
      }
      ctx.stroke()
      ctx.restore()
    }
    if (p.showParts) parts.forEach(([n, b], i) => b !== 0 && plot((x) => b * Math.sin(n * x), HUES[i % HUES.length], 1.2, 0.55))
    plot(S.f, '#e2e8f0', 1.4, 0.8, [5, 4])
    plot((x) => this.sum(parts, x), COLORS.amber, 2.6)

    // spectrum
    const nMax = 15
    const bw = (w - 40) / nMax
    const base = specBottom
    const hMax = specBottom - specTop
    line(ctx, 20, base, w - 20, base, { color: COLORS.axis, width: 1 })
    text(ctx, 'amplitude of each harmonic', 22, specTop - 10, { size: 10, color: COLORS.faint })
    for (let n = 1; n <= nMax; n++) {
      const used = parts.find(([k]) => k === n)
      const b = p.mode === 'fit' ? (used ? used[1] : 0) : S.coef(n)
      const x = 20 + (n - 1) * bw + bw * 0.2
      const hh = Math.min(Math.abs(b), 1) * hMax
      if (hh > 0.5) {
        ctx.fillStyle = used ? COLORS.amber : 'rgba(148, 163, 184, 0.3)'
        roundRect(ctx, x, base - hh, bw * 0.6, hh, 2)
        ctx.fill()
      }
      if (n <= 9 || n % 2) text(ctx, `${n}`, x + bw * 0.3, base + 10, { align: 'center', size: 9, color: used && used[1] !== 0 ? COLORS.text : COLORS.faint })
    }

    let rx = 8
    if (p.mode === 'fit') {
      rx += readout(ctx, rx, 8, [['mismatch ', COLORS.red], [`${nice(this.mismatch(parts, 'square'), 3)}`, COLORS.text]], { size: 12 }) + 4
    } else {
      rx += readout(ctx, rx, 8, [['terms ', COLORS.amber], [`${p.N}`, COLORS.text]], { size: 12 }) + 4
      rx += readout(ctx, rx, 8, [['top harmonic ', COLORS.muted], [`${parts[parts.length - 1][0]}`, COLORS.text]], { size: 12 }) + 4
      if (shape === 'square' && rx < w - 110) readout(ctx, rx, 8, [['overshoot ', COLORS.red], [`${Math.round(this.overshoot(parts, shape) * 100)}%`, COLORS.text]], { size: 12 })
    }
    text(ctx, `dashed: ${S.name}`, w - 10, g.bottom + 12, { align: 'right', size: 10, color: COLORS.muted })
  },

  action(s, id) {
    if (SHAPES[id]) {
      s.shape = id
      s.picked = true
    }
    s.changed = true
  },

  output(s, p) {
    const shape = p.mode === 'fit' ? 'square' : s.shape
    const parts = this.parts(s, p)
    return {
      shape,
      N: p.N,
      topHarmonic: parts[parts.length - 1][0],
      a3: p.a3,
      a5: p.a5,
      mismatch: this.mismatch(parts, shape),
      overshoot: this.overshoot(parts, shape),
    }
  },
}
