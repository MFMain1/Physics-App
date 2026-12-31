/**
 * motion-graph: drag a cart along a track and watch x(t) or v(t) draw itself live.
 * graph: 'x' shows the tangent line (slope = velocity).
 * graph: 'v' shades the area under v(t) (area = displacement).
 * Released carts coast; the accel param makes them speed up or slow down.
 */
import { COLORS, clamp, createFrame, clear, clipFrame, text, arrow, line, dot, readout, roundRect, signed } from '../../utils/draw.js'

const SAMPLE_DT = 1 / 30

export default {
  defaults: { accel: 0, track: 10, window: 6, graph: 'x', coast: true, maxSpeed: 8, start: 2 },
  aspect: 1.0,

  init(p) {
    return {
      t: 0,
      x: p.start,
      v: 0,
      drag: false,
      target: p.start,
      grabOffset: 0,
      touched: false,
      hist: [{ t: 0, x: p.start, v: 0 }],
      nextSample: SAMPLE_DT,
    }
  },

  layout(w, h, p) {
    const trackTop = 44
    const trackH = 58
    const track = createFrame({ x: 26, y: trackTop, w: w - 52, h: trackH }, [0, p.track, 0, 1], false)
    const gTop = trackTop + trackH + 26
    const yRange = p.graph === 'v' ? [-p.maxSpeed, p.maxSpeed] : [0, p.track]
    const graph = createFrame({ x: 44, y: gTop, w: w - 58, h: h - gTop - 28 }, [-p.window, 1.5, yRange[0], yRange[1]], false)
    return { track, graph }
  },

  step(s, dt, p) {
    if (s.drag) {
      const nx = clamp(s.target, 0, p.track)
      const vInst = (nx - s.x) / dt
      s.v = clamp(s.v + (vInst - s.v) * 0.1, -p.maxSpeed, p.maxSpeed)
      s.x = nx
    } else {
      // Velocity Verlet: exact for constant acceleration.
      s.x += s.v * dt + 0.5 * p.accel * dt * dt
      s.v = clamp(s.v + p.accel * dt, -p.maxSpeed, p.maxSpeed)
      if (s.x < 0) {
        s.x = -s.x
        s.v = -s.v
      } else if (s.x > p.track) {
        s.x = 2 * p.track - s.x
        s.v = -s.v
      }
    }
    s.t += dt
    if (s.t >= s.nextSample) {
      s.hist.push({ t: s.t, x: s.x, v: s.v })
      s.nextSample += SAMPLE_DT
      while (s.hist.length > 2 && s.hist[0].t < s.t - p.window - 0.2) s.hist.shift()
    }
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { track, graph } = view.layout
    clear(ctx, w, h)

    // Readouts
    let x0 = 10
    x0 += readout(ctx, x0, 8, [['x = ', COLORS.muted], [`${s.x.toFixed(1)} m`, COLORS.cyan]]) + 6
    x0 += readout(ctx, x0, 8, [['v = ', COLORS.muted], [`${signed(s.v)} m/s`, COLORS.amber]]) + 6
    if (p.accel !== 0 || p.graph === 'v') readout(ctx, x0, 8, [['a = ', COLORS.muted], [`${signed(p.accel)} m/s²`, COLORS.lime]])

    // Track
    const ty = track.Y(0.35)
    line(ctx, track.X(0), ty, track.X(p.track), ty, { color: COLORS.axis, width: 2 })
    for (let m = 0; m <= p.track; m++) {
      const tx = track.X(m)
      line(ctx, tx, ty, tx, ty + (m % 5 === 0 ? 8 : 4), { color: COLORS.axis, width: 1 })
      if (m % 5 === 0) text(ctx, `${m} m`, tx, ty + 17, { align: 'center', size: 11, color: COLORS.faint })
    }
    const cx = track.X(s.x)
    ctx.fillStyle = s.drag ? '#38bdf8' : COLORS.cyan
    roundRect(ctx, cx - 17, ty - 24, 34, 18, 5)
    ctx.fill()
    dot(ctx, cx - 9, ty - 4, 4, COLORS.text)
    dot(ctx, cx + 9, ty - 4, 4, COLORS.text)
    if (Math.abs(s.v) > 0.05) arrow(ctx, cx, ty - 32, cx + s.v * 9, ty - 32, { color: COLORS.amber, width: 3, head: 8 })
    if (!s.touched) text(ctx, 'Drag anywhere to move the cart', w / 2, ty + 36, { align: 'center', size: 12, color: COLORS.muted })

    // Graph frame
    ctx.save()
    ctx.fillStyle = 'rgba(19, 26, 51, 0.55)'
    ctx.fillRect(graph.left, graph.top, graph.right - graph.left, graph.bottom - graph.top)
    ctx.restore()
    const [, , yMin, yMax] = graph.bounds
    const yStep = p.graph === 'v' ? 2 : 2
    for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
      line(ctx, graph.left, graph.Y(y), graph.right, graph.Y(y), { color: y === 0 ? COLORS.axis : COLORS.grid, width: 1 })
      text(ctx, String(y), graph.left - 6, graph.Y(y), { align: 'right', size: 10, color: COLORS.faint })
    }
    for (let t = -p.window; t <= 0; t += 1) {
      line(ctx, graph.X(t), graph.top, graph.X(t), graph.bottom, { color: COLORS.grid, width: 1 })
    }
    line(ctx, graph.X(0), graph.top, graph.X(0), graph.bottom, { color: COLORS.faint, width: 1, dash: [4, 4] })
    text(ctx, p.graph === 'v' ? 'v (m/s)' : 'x (m)', graph.left + 6, graph.top + 10, { size: 11, weight: 600, color: COLORS.muted })
    text(ctx, 't (s), now at the dashed line', graph.left, graph.bottom + 14, { size: 10, color: COLORS.faint })

    const pts = s.hist.filter((q) => q.t >= s.t - p.window)
    const val = (q) => (p.graph === 'v' ? q.v : q.x)
    ctx.save()
    clipFrame(ctx, graph)

    if (p.graph === 'v' && pts.length > 1) {
      // Shaded area under v(t), positive and negative
      ctx.beginPath()
      ctx.moveTo(graph.X(pts[0].t - s.t), graph.Y(0))
      pts.forEach((q) => ctx.lineTo(graph.X(q.t - s.t), graph.Y(val(q))))
      ctx.lineTo(graph.X(0), graph.Y(s.v))
      ctx.lineTo(graph.X(0), graph.Y(0))
      ctx.closePath()
      ctx.fillStyle = 'rgba(163, 230, 53, 0.22)'
      ctx.fill()
    }

    ctx.beginPath()
    pts.forEach((q, i) => {
      const px = graph.X(q.t - s.t)
      const py = graph.Y(val(q))
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    })
    ctx.lineTo(graph.X(0), graph.Y(p.graph === 'v' ? s.v : s.x))
    ctx.strokeStyle = p.graph === 'v' ? COLORS.amber : COLORS.cyan
    ctx.lineWidth = 2.5
    ctx.lineJoin = 'round'
    ctx.stroke()

    if (p.graph === 'x') {
      // Tangent line: slope = v right now
      const a = -1.6
      const b = 1.4
      line(ctx, graph.X(a), graph.Y(s.x + s.v * a), graph.X(b), graph.Y(s.x + s.v * b), { color: COLORS.amber, width: 2, dash: [6, 4] })
      dot(ctx, graph.X(0), graph.Y(s.x), 5, COLORS.amber)
    } else {
      dot(ctx, graph.X(0), graph.Y(s.v), 5, COLORS.amber)
    }
    ctx.restore()

    if (p.graph === 'x') {
      readout(ctx, graph.right - 4, graph.top + 6, [['slope = v = ', COLORS.muted], [`${signed(s.v)} m/s`, COLORS.amber]], { align: 'right', size: 12, height: 24 })
    } else {
      let area = 0
      for (let i = 1; i < pts.length; i++) area += 0.5 * (pts[i].v + pts[i - 1].v) * (pts[i].t - pts[i - 1].t)
      readout(ctx, graph.right - 4, graph.top + 6, [['green area = Δx = ', COLORS.muted], [`${signed(area)} m`, COLORS.lime]], { align: 'right', size: 12, height: 24 })
    }
  },

  pointerDown(s, pt, p, view) {
    const [wx] = view.layout.track.toWorld(pt.x, pt.y)
    s.drag = true
    s.touched = true
    s.grabOffset = wx - s.x
    s.target = s.x
    return true
  },

  pointerMove(s, pt, p, view) {
    if (!s.drag) return
    s.target = view.layout.track.toWorld(pt.x, pt.y)[0] - s.grabOffset
  },

  pointerUp(s, pt, p) {
    s.drag = false
    if (!p.coast) s.v = 0
  },

  action(s, id, p) {
    if (id === 'reset') Object.assign(s, this.init(p))
    if (id === 'stop') s.v = 0
    if (id === 'push') s.v = 2
  },

  output(s) {
    return { x: s.x, v: s.v }
  },
}
