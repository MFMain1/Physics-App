/**
 * Building blocks for the small reference sheet diagrams: a 120 x 72 SVG frame, text labels,
 * arrows, axes and a curve sampler. Subject diagrams live in src/subject/diagrams/ and are
 * built from these.
 */

import { theme } from '../../utils/subject.js'

/** Diagram palette. A subject can restyle any entry with theme.diagramColors in src/subject/config.js. */
export const C = {
  axis: '#64748b',
  text: '#94a3b8',
  cyan: '#22d3ee',
  amber: '#fbbf24',
  pink: '#f472b6',
  violet: '#a78bfa',
  lime: '#a3e635',
  ...(theme.diagramColors ?? {}),
}

export function Frame({ children, label }) {
  return (
    <svg viewBox="0 0 120 72" role="img" aria-label={label} className="h-full w-full" fontFamily="inherit">
      {children}
    </svg>
  )
}

export function Label({ x, y, children, color = C.text, anchor = 'start', size = 8, italic = false }) {
  return (
    <text x={x} y={y} fill={color} fontSize={size} textAnchor={anchor} fontStyle={italic ? 'italic' : 'normal'}>
      {children}
    </text>
  )
}

/** A straight arrow with a filled head. */
export function Arrow({ x1, y1, x2, y2, color = C.cyan, width = 2, dash }) {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const h = 4 + width
  const p = (ang) => `${x2 - h * Math.cos(a + ang)},${y2 - h * Math.sin(a + ang)}`
  const bx = x2 - h * 0.8 * Math.cos(a)
  const by = y2 - h * 0.8 * Math.sin(a)
  return (
    <g>
      <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinecap="round" />
      <polygon points={`${x2},${y2} ${p(0.45)} ${p(-0.45)}`} fill={color} />
    </g>
  )
}

export function Axes({ x = 'x', y = 'y', ox = 14, oy = 62 }) {
  return (
    <g>
      <Arrow x1={ox} y1={oy} x2={114} y2={oy} color={C.axis} width={1} />
      <Arrow x1={ox} y1={oy} x2={ox} y2={4} color={C.axis} width={1} />
      <Label x={112} y={oy + 9} anchor="end" italic>
        {x}
      </Label>
      <Label x={ox - 4} y={10} anchor="end" italic>
        {y}
      </Label>
    </g>
  )
}

/** Samples f over [x0, x1] into an SVG path. */
export function curve(f, x0, x1, n = 48) {
  let d = ''
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${f(x).toFixed(1)} `
  }
  return d
}
