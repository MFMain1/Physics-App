/**
 * Small SVG function plot for graph-matching puzzles.
 * fn: { type: 'constant', c } | { type: 'linear', m, b } | { type: 'quadratic', a, b, c } | { type: 'sine', A, w, phi }
 */
function evalFn(fn, t) {
  switch (fn?.type) {
    case 'constant':
      return fn.c ?? 0
    case 'linear':
      return (fn.m ?? 0) * t + (fn.b ?? 0)
    case 'quadratic':
      return (fn.a ?? 0) * t * t + (fn.b ?? 0) * t + (fn.c ?? 0)
    case 'sine':
      return (fn.A ?? 1) * Math.sin((fn.w ?? 1) * t + (fn.phi ?? 0))
    default:
      return 0
  }
}

export default function MiniGraph({ fn, yLabel = 'y', tRange = [0, 4], yRange = [-1, 5], color = '#22d3ee', height = 110 }) {
  const W = 160
  const H = 100
  const pad = { l: 18, r: 6, t: 8, b: 16 }
  const X = (t) => pad.l + ((t - tRange[0]) / (tRange[1] - tRange[0])) * (W - pad.l - pad.r)
  const Y = (y) => pad.t + ((yRange[1] - y) / (yRange[1] - yRange[0])) * (H - pad.t - pad.b)
  const pts = []
  for (let i = 0; i <= 40; i++) {
    const t = tRange[0] + ((tRange[1] - tRange[0]) * i) / 40
    const y = Math.min(yRange[1] + 1, Math.max(yRange[0] - 1, evalFn(fn, t)))
    pts.push(`${X(t).toFixed(1)},${Y(y).toFixed(1)}`)
  }
  const y0 = Math.min(yRange[1], Math.max(yRange[0], 0))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={height} aria-hidden="true">
      <defs>
        <clipPath id="mg-clip">
          <rect x={pad.l} y={pad.t} width={W - pad.l - pad.r} height={H - pad.t - pad.b} />
        </clipPath>
      </defs>
      <line x1={pad.l} y1={Y(y0)} x2={W - pad.r} y2={Y(y0)} stroke="rgba(203,213,225,0.5)" strokeWidth="1" />
      <line x1={pad.l} y1={pad.t} x2={pad.l} y2={H - pad.b} stroke="rgba(203,213,225,0.5)" strokeWidth="1" />
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" clipPath="url(#mg-clip)" />
      <text x={pad.l - 4} y={pad.t + 6} fill="#94a3b8" fontSize="10" textAnchor="end">
        {yLabel}
      </text>
      <text x={W - pad.r} y={H - 3} fill="#94a3b8" fontSize="10" textAnchor="end">
        t
      </text>
    </svg>
  )
}
