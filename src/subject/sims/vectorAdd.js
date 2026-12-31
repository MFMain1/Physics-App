/**
 * vector-add: drag vector tips on an integer grid.
 * One vector shows components and Pythagoras; two vectors add tip to tail (or from a common tail).
 * Outputs a, b, sum and magnitudes so puzzles can check targets like "make A + B = (3, 4)".
 */
import { COLORS, clamp, createFrame, clear, grid, axes, arrow, line, handle, text, readout, circle, snapTo } from '../../utils/draw.js'

const fmtVec = ([x, y]) => `(${x}, ${y})`

/** Length of an integer vector: exact when it is a whole number, otherwise √n ≈ value. */
function fmtLen([x, y]) {
  const n2 = x * x + y * y
  const r = Math.sqrt(n2)
  if (Math.abs(r - Math.round(r)) < 1e-9) return String(Math.round(r))
  return `√${n2} ≈ ${r.toFixed(2)}`
}

export default {
  defaults: {
    a: [3, 4],
    b: [0, 0],
    showB: false,
    arrangement: 'tip-to-tail', // or 'common-tail'
    showSum: true,
    showComponents: true,
    lockA: false,
    lockB: false,
    snap: 1,
    bounds: [-2, 8, -2, 6],
    target: null, // [x, y] dashed ghost of the goal
    labels: { a: 'A', b: 'B', sum: 'A + B' },
  },
  aspect: 1.15,

  init(p) {
    return { a: [...p.a], b: [...p.b], drag: null }
  },

  layout(w, h, p) {
    return { f: createFrame({ x: 8, y: 42, w: w - 16, h: h - 50 }, p.bounds, true) }
  },

  bTail(s, p) {
    return p.showB && p.arrangement === 'tip-to-tail' ? s.a : [0, 0]
  },

  sum(s, p) {
    return p.showB ? [s.a[0] + s.b[0], s.a[1] + s.b[1]] : [...s.a]
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f } = view.layout
    clear(ctx, w, h)
    grid(ctx, f, 1, 5)
    axes(ctx, f)
    const P = ([x, y]) => [f.X(x), f.Y(y)]
    const la = p.labels?.a ?? 'A'
    const lb = p.labels?.b ?? 'B'
    const ls = p.labels?.sum ?? 'A + B'

    // Target ghost
    if (p.target) {
      const [tx, ty] = P(p.target)
      arrow(ctx, f.X(0), f.Y(0), tx, ty, { color: COLORS.text, width: 2, dash: [6, 6], alpha: 0.45 })
      circle(ctx, tx, ty, 14, { color: COLORS.text, dash: [3, 4], alpha: 0.6 })
      text(ctx, `target ${fmtVec(p.target)}`, tx + 16, ty - 14, { size: 11, color: COLORS.muted })
    }

    const sum = this.sum(s, p)
    const main = p.showB ? sum : s.a
    if (p.showComponents) {
      // Component shadows on the axes for the main vector
      const [mx, my] = P(main)
      line(ctx, f.X(0), f.Y(0), mx, f.Y(0), { color: COLORS.cyan, width: 3, alpha: 0.55 })
      line(ctx, mx, f.Y(0), mx, my, { color: COLORS.lime, width: 3, alpha: 0.55 })
      line(ctx, f.X(0), my, mx, my, { color: COLORS.faint, width: 1, dash: [3, 4] })
      if (!p.showB) {
        text(ctx, `${main[0]}`, (f.X(0) + mx) / 2, f.Y(0) + (main[1] >= 0 ? 12 : -12), { align: 'center', size: 12, weight: 700, color: COLORS.cyan })
        text(ctx, `${main[1]}`, mx + (main[0] >= 0 ? 10 : -10), (f.Y(0) + my) / 2, { align: main[0] >= 0 ? 'left' : 'right', size: 12, weight: 700, color: COLORS.lime })
      }
    }

    const [ax, ay] = P(s.a)
    arrow(ctx, f.X(0), f.Y(0), ax, ay, { color: COLORS.cyan, width: 3.5 })
    text(ctx, la, (f.X(0) + ax) / 2 - 12, (f.Y(0) + ay) / 2 - 10, { size: 14, weight: 700, color: COLORS.cyan })

    if (p.showB) {
      const [bx0, by0] = P(this.bTail(s, p))
      const [bx, by] = P([this.bTail(s, p)[0] + s.b[0], this.bTail(s, p)[1] + s.b[1]])
      arrow(ctx, bx0, by0, bx, by, { color: COLORS.amber, width: 3.5 })
      text(ctx, lb, (bx0 + bx) / 2 + 12, (by0 + by) / 2 - 10, { size: 14, weight: 700, color: COLORS.amber })
      if (p.showSum) {
        const [sx, sy] = P(sum)
        arrow(ctx, f.X(0), f.Y(0), sx, sy, { color: COLORS.pink, width: 4 })
        text(ctx, ls, (f.X(0) + sx) / 2 + 10, (f.Y(0) + sy) / 2 + 14, { size: 13, weight: 700, color: COLORS.pink })
      }
      if (!p.lockB) handle(ctx, bx, by, COLORS.amber, s.drag === 'b')
    }
    if (!p.lockA) handle(ctx, ax, ay, COLORS.cyan, s.drag === 'a')

    // Readout strip
    if (p.showB) {
      let x = 8
      x += readout(ctx, x, 8, [[`${la} `, COLORS.cyan], [fmtVec(s.a), COLORS.text]], { size: 12 }) + 4
      x += readout(ctx, x, 8, [[`${lb} `, COLORS.amber], [fmtVec(s.b), COLORS.text]], { size: 12 }) + 4
      readout(ctx, x, 8, [['sum ', COLORS.pink], [fmtVec(sum), COLORS.text], ['  |sum| ', COLORS.muted], [fmtLen(sum), COLORS.pink]], { size: 12 })
    } else {
      readout(ctx, 8, 8, [[`${la} = `, COLORS.cyan], [fmtVec(s.a), COLORS.text], [`   |${la}| = `, COLORS.muted], [fmtLen(s.a), COLORS.cyan]])
    }
  },

  tipOf(which, s, p) {
    if (which === 'a') return s.a
    const t = this.bTail(s, p)
    return [t[0] + s.b[0], t[1] + s.b[1]]
  },

  pointerDown(s, pt, p, view) {
    const { f } = view.layout
    const candidates = []
    if (!p.lockA) candidates.push('a')
    if (p.showB && !p.lockB) candidates.push('b')
    if (!candidates.length) return false
    // Nearest draggable tip wins: thumbs never have to land exactly on a handle.
    let best = candidates[0]
    let bestD = Infinity
    for (const c of candidates) {
      const [tx, ty] = this.tipOf(c, s, p)
      const d = Math.hypot(f.X(tx) - pt.x, f.Y(ty) - pt.y)
      if (d < bestD) {
        bestD = d
        best = c
      }
    }
    s.drag = best
    this.pointerMove(s, pt, p, view)
    return true
  },

  pointerMove(s, pt, p, view) {
    if (!s.drag) return
    const { f } = view.layout
    const [xMin, xMax, yMin, yMax] = p.bounds
    let [wx, wy] = f.toWorld(pt.x, pt.y)
    wx = clamp(snapTo(wx, p.snap), Math.ceil(xMin), Math.floor(xMax))
    wy = clamp(snapTo(wy, p.snap), Math.ceil(yMin), Math.floor(yMax))
    if (s.drag === 'a') {
      // Moving A carries B along (B keeps its own components), exactly like walking A then B.
      s.a = [wx, wy]
    } else {
      const t = this.bTail(s, p)
      s.b = [wx - t[0], wy - t[1]]
    }
    s.changed = true
  },

  pointerUp(s) {
    s.drag = null
    s.changed = true
  },

  action(s, id, p) {
    if (id === 'reset') Object.assign(s, this.init(p))
  },

  output(s, p) {
    const sum = this.sum(s, p)
    return { a: s.a, b: s.b, sum, mag: Math.hypot(sum[0], sum[1]), magA: Math.hypot(s.a[0], s.a[1]) }
  },
}
