/**
 * wave-interference: two equal traveling waves and their sum.
 * Slide the phase difference (degrees) or the path difference (in wavelengths).
 * Shows the resultant amplitude 2A|cos(Δφ/2)| and a detector whose brightness tracks intensity.
 */
import { COLORS, createFrame, clear, line, text, readout, circle, nice, fraction } from '../../utils/draw.js'

const TAU = Math.PI * 2

function phaseOf(p) {
  return p.mode === 'path' ? p.path * TAU : (p.phase * Math.PI) / 180
}

function pathLabel(path) {
  if (Math.abs(path) < 1e-9) return '0'
  const f = fraction(path, 8)
  if (f === '1') return 'λ'
  if (f.includes('/')) {
    const [n, d] = f.split('/')
    return `${n === '1' ? '' : n}λ/${d}`
  }
  return `${f}λ`
}

export default {
  defaults: { mode: 'phase', phase: 0, path: 0, amp: 1, speed: 0.4, wavelengths: 2.5, showDetector: true },
  aspect: 1.05,

  init() {
    return { t: 0 }
  },

  layout(w, h, p) {
    const top = 42
    const right = p.showDetector ? 64 : 10
    const plotW = w - 12 - right
    const gap = 10
    const avail = h - top - 10 - gap * 2
    const h1 = avail * 0.28
    const h3 = avail * 0.44
    const strip = (y, hh, amp) => createFrame({ x: 12, y, w: plotW, h: hh }, [0, p.wavelengths, -amp, amp], false)
    const f1 = strip(top, h1, 1.3)
    const f2 = strip(top + h1 + gap, h1, 1.3)
    const f3 = strip(top + 2 * (h1 + gap), h3, 2.3)
    return { f1, f2, f3, detector: { x: w - right / 2 - 4, y: top + 2 * (h1 + gap) + h3 / 2 } }
  },

  step(s, dt) {
    s.t += dt
  },

  draw(ctx, s, p, view) {
    const { w, h } = view
    const { f1, f2, f3, detector } = view.layout
    clear(ctx, w, h)
    const phi = phaseOf(p)
    const A = p.amp
    const ampSum = 2 * A * Math.abs(Math.cos(phi / 2))
    const intensity = (ampSum / A) ** 2

    const drawStrip = (f, fn, color, label) => {
      ctx.save()
      ctx.fillStyle = 'rgba(19, 26, 51, 0.55)'
      ctx.fillRect(f.left, f.top, f.right - f.left, f.bottom - f.top)
      ctx.restore()
      line(ctx, f.left, f.Y(0), f.right, f.Y(0), { color: COLORS.grid, width: 1 })
      ctx.save()
      ctx.beginPath()
      const steps = Math.max(60, Math.round(f.right - f.left) / 2)
      for (let i = 0; i <= steps; i++) {
        const x = (p.wavelengths * i) / steps
        const px = f.X(x)
        const py = f.Y(fn(x))
        if (i === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.strokeStyle = color
      ctx.lineWidth = 2.5
      ctx.lineJoin = 'round'
      ctx.stroke()
      ctx.restore()
      readout(ctx, f.left + 4, f.top + 3, [[label, color]], { size: 11, height: 20, pad: 6 })
    }

    const k = (x) => TAU * (x - p.speed * s.t)
    const y1 = (x) => A * Math.sin(k(x))
    const y2 = (x) => A * Math.sin(k(x) - phi)
    const phaseText = p.mode === 'path' ? `path difference ${pathLabel(p.path)}` : `shifted by Δφ = ${Math.round(p.phase)}°`

    drawStrip(f1, y1, COLORS.cyan, 'Wave 1')
    drawStrip(f2, y2, COLORS.amber, `Wave 2, ${phaseText}`)
    // Envelope on the sum strip
    line(ctx, f3.left, f3.Y(ampSum), f3.right, f3.Y(ampSum), { color: COLORS.pink, width: 1, dash: [4, 5], alpha: 0.6 })
    line(ctx, f3.left, f3.Y(-ampSum), f3.right, f3.Y(-ampSum), { color: COLORS.pink, width: 1, dash: [4, 5], alpha: 0.6 })
    drawStrip(f3, (x) => y1(x) + y2(x), COLORS.pink, 'Sum = Wave 1 + Wave 2')

    if (p.showDetector) {
      const b = Math.min(1, intensity / 4)
      ctx.save()
      const g = ctx.createRadialGradient(detector.x, detector.y, 2, detector.x, detector.y, 30)
      g.addColorStop(0, `rgba(255, 244, 214, ${0.15 + 0.85 * b})`)
      g.addColorStop(1, 'rgba(255, 244, 214, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(detector.x, detector.y, 30, 0, TAU)
      ctx.fill()
      ctx.restore()
      circle(ctx, detector.x, detector.y, 18, { color: COLORS.faint, width: 1.5 })
      text(ctx, 'detector', detector.x, detector.y + 36, { align: 'center', size: 10, color: COLORS.muted })
    }

    let x = 8
    x += readout(ctx, x, 8, [['amplitude ', COLORS.muted], [`${nice(ampSum / A)} A`, COLORS.pink]], { size: 12 }) + 4
    readout(ctx, x, 8, [['intensity ', COLORS.muted], [`${nice(intensity)} × one wave`, COLORS.text]], { size: 12 })
  },

  output(s, p) {
    const phi = phaseOf(p)
    const amplitude = 2 * Math.abs(Math.cos(phi / 2))
    return { phase: (phi * 180) / Math.PI, path: p.path, amplitude, intensity: amplitude * amplitude }
  },
}
