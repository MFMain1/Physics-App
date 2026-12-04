/**
 * Small diagrams for the equation sheet. Each one is a 120 x 72 SVG that shows what its
 * equation says as a picture: a slope, an area, an arrow, a curve. Labels are plain text.
 * Register a new diagram in ./index.js; the content check reads the names from there.
 */

export const C = {
  axis: '#64748b',
  text: '#94a3b8',
  cyan: '#22d3ee',
  amber: '#fbbf24',
  pink: '#f472b6',
  violet: '#a78bfa',
  lime: '#a3e635',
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

/* ---------------- Module 01 ---------------- */

export function Slope() {
  return (
    <Frame label="A straight position graph with a rise-over-run triangle">
      <Axes x="t" y="x" />
      <line x1={20} y1={56} x2={104} y2={16} stroke={C.cyan} strokeWidth={2.2} strokeLinecap="round" />
      <path d="M44 44.6 H80 V27.4" fill="none" stroke={C.amber} strokeWidth={1.5} strokeDasharray="3 2" />
      <Label x={62} y={53} anchor="middle" color={C.amber} italic>
        Δt
      </Label>
      <Label x={84} y={39} color={C.amber} italic>
        Δx
      </Label>
    </Frame>
  )
}

export function Ramp() {
  return (
    <Frame label="Velocity rising in a straight line from v zero with slope a">
      <Axes x="t" y="v" />
      <line x1={14} y1={48} x2={106} y2={12} stroke={C.cyan} strokeWidth={2.2} strokeLinecap="round" />
      <circle cx={14} cy={48} r={2.5} fill={C.amber} />
      <Label x={18} y={58} color={C.amber} italic>
        v₀
      </Label>
      <path d="M60 30 H84 V20.6" fill="none" stroke={C.amber} strokeWidth={1.3} strokeDasharray="3 2" />
      <Label x={88} y={30} color={C.amber}>
        slope a
      </Label>
    </Frame>
  )
}

export function Area() {
  const f = (x) => 44 - 14 * Math.sin((x - 14) / 22) - (x - 14) * 0.12
  return (
    <Frame label="Shaded area under a velocity curve">
      <Axes x="t" y="v" />
      <path d={`${curve(f, 14, 100)} L100 62 L14 62 Z`} fill={C.cyan} fillOpacity={0.2} />
      <path d={curve(f, 14, 100)} fill="none" stroke={C.cyan} strokeWidth={2.2} />
      <Label x={57} y={56} anchor="middle" color="#e2e8f0">
        area = Δx
      </Label>
    </Frame>
  )
}

export function Trapezoid() {
  return (
    <Frame label="Area under a rising velocity line split into a rectangle and a triangle">
      <Axes x="t" y="v" />
      <rect x={14} y={46} width={86} height={16} fill={C.cyan} fillOpacity={0.22} />
      <polygon points="14,46 100,46 100,14" fill={C.amber} fillOpacity={0.25} />
      <line x1={14} y1={46} x2={100} y2={14} stroke={C.cyan} strokeWidth={2.2} />
      <line x1={100} y1={14} x2={100} y2={62} stroke={C.axis} strokeDasharray="2 2" />
      <Label x={57} y={57} anchor="middle" color={C.cyan}>
        v₀t
      </Label>
      <Label x={76} y={42} anchor="middle" color={C.amber}>
        ½at²
      </Label>
    </Frame>
  )
}

export function Pythagoras() {
  return (
    <Frame label="A right triangle with legs A x and A y and the vector as hypotenuse">
      <line x1={20} y1={60} x2={92} y2={60} stroke={C.amber} strokeWidth={2} strokeDasharray="4 2" />
      <line x1={92} y1={60} x2={92} y2={12} stroke={C.pink} strokeWidth={2} strokeDasharray="4 2" />
      <path d="M86 60 V54 H92" fill="none" stroke={C.axis} />
      <Arrow x1={20} y1={60} x2={92} y2={12} color={C.cyan} width={2.4} />
      <Label x={56} y={70} anchor="middle" color={C.amber} italic>
        Aₓ
      </Label>
      <Label x={96} y={40} color={C.pink} italic>
        Ay
      </Label>
      <Label x={48} y={32} anchor="middle" color={C.cyan}>
        |A|
      </Label>
    </Frame>
  )
}

export function Components() {
  return (
    <Frame label="A vector at angle theta with its shadows on the x and y axes">
      <Axes />
      <line x1={90} y1={16} x2={90} y2={62} stroke={C.axis} strokeDasharray="2 2" />
      <line x1={14} y1={16} x2={90} y2={16} stroke={C.axis} strokeDasharray="2 2" />
      <line x1={14} y1={62} x2={90} y2={62} stroke={C.amber} strokeWidth={3} />
      <line x1={14} y1={62} x2={14} y2={16} stroke={C.pink} strokeWidth={3} />
      <Arrow x1={14} y1={62} x2={90} y2={16} color={C.cyan} width={2.2} />
      <path d="M30 62 A16 16 0 0 0 27.7 53.7" fill="none" stroke={C.text} />
      <Label x={33} y={58} italic>
        θ
      </Label>
      <Label x={52} y={70} anchor="middle" color={C.amber}>
        A cos θ
      </Label>
      <Label x={17} y={34} color={C.pink}>
        A sin θ
      </Label>
    </Frame>
  )
}

export function TipToTail() {
  return (
    <Frame label="Vector A then vector B, and their sum from start to finish">
      <Arrow x1={14} y1={60} x2={62} y2={44} color={C.cyan} width={2.2} />
      <Arrow x1={62} y1={44} x2={98} y2={10} color={C.amber} width={2.2} />
      <Arrow x1={14} y1={60} x2={98} y2={10} color={C.pink} width={2.2} dash="4 2" />
      <Label x={40} y={62} color={C.cyan} italic>
        A
      </Label>
      <Label x={86} y={34} color={C.amber} italic>
        B
      </Label>
      <Label x={42} y={30} color={C.pink}>
        A + B
      </Label>
    </Frame>
  )
}

const arc = (x) => 62 - 50 * (1 - ((x - 60) / 48) ** 2)

export function Projectile() {
  return (
    <Frame label="A parabolic flight path with horizontal and vertical launch velocity">
      <line x1={6} y1={62} x2={114} y2={62} stroke={C.axis} />
      <path d={curve(arc, 12, 108)} fill="none" stroke={C.cyan} strokeWidth={2} />
      {[24, 36, 48, 60, 72, 84, 96].map((x) => (
        <circle key={x} cx={x} cy={arc(x)} r={1.6} fill="#e2e8f0" />
      ))}
      <Arrow x1={12} y1={62} x2={34} y2={62} color={C.amber} width={2} />
      <Arrow x1={12} y1={62} x2={12} y2={36} color={C.pink} width={2} />
      <Label x={36} y={70} color={C.amber} italic>
        vₓ t
      </Label>
      <Label x={66} y={54} anchor="middle" color={C.pink} italic>
        vy t − ½gt²
      </Label>
    </Frame>
  )
}

export function Range() {
  return (
    <Frame label="A parabolic flight path with its range marked along the ground">
      <line x1={6} y1={58} x2={114} y2={58} stroke={C.axis} />
      <path d={curve((x) => arc(x) - 4, 12, 108)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <Arrow x1={60} y1={66} x2={12} y2={66} color={C.amber} width={1.4} />
      <Arrow x1={60} y1={66} x2={108} y2={66} color={C.amber} width={1.4} />
      <Label x={60} y={52} anchor="middle" color={C.amber} italic>
        R
      </Label>
    </Frame>
  )
}

export function Apex() {
  return (
    <Frame label="A parabolic flight path with its peak height marked">
      <line x1={6} y1={62} x2={114} y2={62} stroke={C.axis} />
      <path d={curve(arc, 12, 108)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <Arrow x1={60} y1={62} x2={60} y2={14} color={C.amber} width={1.4} />
      <Label x={64} y={42} color={C.amber} italic>
        H
      </Label>
      <Arrow x1={60} y1={12} x2={80} y2={12} color={C.pink} width={1.6} />
      <Label x={84} y={15} color={C.pink} italic>
        vy = 0
      </Label>
    </Frame>
  )
}

/* ---------------- Module 13 ---------------- */

const wave = (y0, amp, k, phase = 0) => (x) => y0 - amp * Math.sin(k * (x - 22) + phase)

export function Superpose() {
  return (
    <Frame label="Two waves in step and their taller sum">
      <path d={curve(wave(12, 5, 0.18), 22, 114)} fill="none" stroke={C.cyan} strokeWidth={1.8} />
      <path d={curve(wave(28, 5, 0.18), 22, 114)} fill="none" stroke={C.amber} strokeWidth={1.8} />
      <path d={curve(wave(54, 11, 0.18), 22, 114)} fill="none" stroke={C.pink} strokeWidth={2.2} />
      <Label x={2} y={15} color={C.cyan} italic>
        y₁
      </Label>
      <Label x={2} y={31} color={C.amber} italic>
        y₂
      </Label>
      <Label x={2} y={57} color={C.pink} italic>
        sum
      </Label>
    </Frame>
  )
}

export function Phasor() {
  const end = { x: 66 + 40 * Math.cos(0.9), y: 56 - 40 * Math.sin(0.9) }
  return (
    <Frame label="Two amplitude arrows added tip to tail with a phase angle between them">
      <line x1={66} y1={56} x2={100} y2={56} stroke={C.axis} strokeDasharray="2 2" />
      <Arrow x1={16} y1={56} x2={66} y2={56} color={C.cyan} width={2.2} />
      <Arrow x1={66} y1={56} x2={end.x} y2={end.y} color={C.amber} width={2.2} />
      <Arrow x1={16} y1={56} x2={end.x} y2={end.y} color={C.pink} width={2} dash="4 2" />
      <path d={`M82 56 A16 16 0 0 0 ${66 + 16 * Math.cos(0.9)} ${56 - 16 * Math.sin(0.9)}`} fill="none" stroke={C.text} />
      <Label x={85} y={51} italic>
        Δφ
      </Label>
      <Label x={36} y={67} color={C.cyan} italic>
        ψ₁
      </Label>
      <Label x={end.x + 4} y={end.y + 8} color={C.amber} italic>
        ψ₂
      </Label>
      <Label x={36} y={36} color={C.pink}>
        ψ₁ + ψ₂
      </Label>
    </Frame>
  )
}

export function CosSquared() {
  const f = (x) => 62 - 44 * Math.cos(((x - 14) / 92) * Math.PI) ** 2
  return (
    <Frame label="Detection probability against phase difference: four at zero, zero at pi">
      <Axes x="Δφ" y="P" />
      <path d={curve(f, 14, 106)} fill="none" stroke={C.cyan} strokeWidth={2.2} />
      <line x1={14} y1={18} x2={106} y2={18} stroke={C.axis} strokeDasharray="2 2" />
      <Label x={18} y={15} color={C.cyan}>
        4a²
      </Label>
      <Label x={60} y={70} anchor="middle">
        π
      </Label>
      <Label x={106} y={70} anchor="middle">
        2π
      </Label>
    </Frame>
  )
}

export function Wavelength() {
  return (
    <Frame label="A long wave for small momentum and a short wave for large momentum">
      <path d={curve(wave(18, 8, 0.12), 22, 114)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <path d={curve(wave(52, 8, 0.36), 22, 114)} fill="none" stroke={C.amber} strokeWidth={2} />
      <Label x={2} y={16} color={C.cyan} italic>
        small
      </Label>
      <Label x={2} y={25} color={C.cyan} italic>
        p
      </Label>
      <Label x={2} y={50} color={C.amber} italic>
        large
      </Label>
      <Label x={2} y={59} color={C.amber} italic>
        p
      </Label>
      <Arrow x1={48} y1={4} x2={74} y2={4} color={C.text} width={1} />
      <Arrow x1={74} y1={4} x2={48} y2={4} color={C.text} width={1} />
      <Label x={78} y={7} italic>
        λ
      </Label>
    </Frame>
  )
}

export function PathDifference() {
  return (
    <Frame label="Two equal waves, the second shifted by an extra path length">
      <path d={curve(wave(20, 9, 0.22), 10, 114)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <path d={curve(wave(50, 9, 0.22, -1.6), 10, 114)} fill="none" stroke={C.amber} strokeWidth={2} />
      <line x1={29.1} y1={8} x2={29.1} y2={64} stroke={C.axis} strokeDasharray="2 2" />
      <line x1={36.4} y1={8} x2={36.4} y2={64} stroke={C.axis} strokeDasharray="2 2" />
      <Label x={32.7} y={6} anchor="middle" color={C.pink} italic>
        Δ
      </Label>
      <Label x={114} y={70} anchor="end" color={C.pink} italic>
        Δφ = 2πΔ/λ
      </Label>
    </Frame>
  )
}

export function BornBars() {
  const th = 0.6
  const tip = { x: 12 + 42 * Math.cos(th), y: 58 - 42 * Math.sin(th) }
  return (
    <Frame label="A state arrow between two axes and the two probability bars it sets">
      <line x1={12} y1={58} x2={60} y2={58} stroke={C.axis} />
      <line x1={12} y1={58} x2={12} y2={10} stroke={C.axis} />
      <path d="M54 58 A42 42 0 0 0 12 16" fill="none" stroke={C.axis} strokeDasharray="2 2" />
      <Arrow x1={12} y1={58} x2={tip.x} y2={tip.y} color={C.cyan} width={2.2} />
      <Label x={56} y={67} italic>
        L
      </Label>
      <Label x={4} y={12} italic>
        R
      </Label>
      <rect x={78} y={58 - 44 * Math.cos(th) ** 2} width={12} height={44 * Math.cos(th) ** 2} fill={C.cyan} fillOpacity={0.7} rx={2} />
      <rect x={98} y={58 - 44 * Math.sin(th) ** 2} width={12} height={44 * Math.sin(th) ** 2} fill={C.amber} fillOpacity={0.7} rx={2} />
      <Label x={84} y={67} anchor="middle">
        |α|²
      </Label>
      <Label x={104} y={67} anchor="middle">
        |β|²
      </Label>
    </Frame>
  )
}

export function UnitCircle() {
  const th = 0.62
  const tip = { x: 36 + 28 * Math.cos(th), y: 38 - 28 * Math.sin(th) }
  return (
    <Frame label="A state arrow of length one on a circle, with its two shadows">
      <circle cx={36} cy={38} r={28} fill="none" stroke={C.axis} strokeDasharray="2 2" />
      <line x1={4} y1={38} x2={70} y2={38} stroke={C.axis} />
      <line x1={36} y1={6} x2={36} y2={70} stroke={C.axis} />
      <line x1={tip.x} y1={tip.y} x2={tip.x} y2={38} stroke={C.amber} strokeDasharray="3 2" />
      <Arrow x1={36} y1={38} x2={tip.x} y2={tip.y} color={C.cyan} width={2.2} />
      <Label x={48} y={47} color={C.cyan} italic>
        α
      </Label>
      <Label x={tip.x + 3} y={30} color={C.amber} italic>
        β
      </Label>
      <Label x={76} y={34} color="#e2e8f0">
        length 1
      </Label>
      <Label x={76} y={46} color={C.text}>
        α² + β² = 1
      </Label>
    </Frame>
  )
}

export function ComplexArrow() {
  return (
    <Frame label="A complex number as an arrow with real part a and imaginary part b">
      <Axes x="Re" y="Im" />
      <line x1={14} y1={62} x2={74} y2={62} stroke={C.amber} strokeWidth={3} />
      <line x1={74} y1={62} x2={74} y2={18} stroke={C.pink} strokeWidth={2} strokeDasharray="3 2" />
      <Arrow x1={14} y1={62} x2={74} y2={18} color={C.cyan} width={2.2} />
      <Label x={44} y={70} anchor="middle" color={C.amber} italic>
        a
      </Label>
      <Label x={78} y={44} color={C.pink} italic>
        b
      </Label>
      <Label x={34} y={36} color={C.cyan}>
        |ψ|
      </Label>
    </Frame>
  )
}

export function Normalize() {
  const th = 0.93
  const at = (r) => ({ x: 14 + r * Math.cos(th), y: 62 - r * Math.sin(th) })
  const long = at(66)
  const unit = at(36)
  return (
    <Frame label="A long arrow shrunk onto the unit circle in the same direction">
      <path d="M50 62 A36 36 0 0 0 14 26" fill="none" stroke={C.axis} strokeDasharray="2 2" />
      <line x1={14} y1={62} x2={110} y2={62} stroke={C.axis} />
      <line x1={14} y1={62} x2={14} y2={4} stroke={C.axis} />
      <Arrow x1={14} y1={62} x2={long.x} y2={long.y} color={C.text} width={1.4} dash="3 2" />
      <Arrow x1={14} y1={62} x2={unit.x} y2={unit.y} color={C.cyan} width={2.4} />
      <Label x={long.x + 4} y={long.y + 4} color={C.text}>
        (α, β)
      </Label>
      <Label x={64} y={52} color={C.cyan}>
        ÷ length
      </Label>
    </Frame>
  )
}

export function Histogram() {
  const bars = [
    { n: '10', h: 0.3 },
    { n: '100', h: 0.56 },
    { n: '1000', h: 0.49 },
    { n: '10⁴', h: 0.505 },
  ]
  return (
    <Frame label="Measured frequency settling onto the predicted probability as the count grows">
      <line x1={6} y1={62} x2={114} y2={62} stroke={C.axis} />
      <line x1={6} y1={62 - 50 * 0.5} x2={114} y2={62 - 50 * 0.5} stroke={C.amber} strokeDasharray="3 2" />
      {bars.map((b, i) => (
        <g key={b.n}>
          <rect x={12 + i * 26} y={62 - 50 * b.h} width={14} height={50 * b.h} fill={C.cyan} fillOpacity={0.7} rx={2} />
          <Label x={19 + i * 26} y={70} anchor="middle">
            {b.n}
          </Label>
        </g>
      ))}
      <Label x={112} y={33} anchor="end" color={C.amber} italic>
        P
      </Label>
    </Frame>
  )
}

export function Bell() {
  const f = (x) => 62 - 48 * Math.exp(-(((x - 60) / 16) ** 2) / 2)
  return (
    <Frame label="A bell curve of counts with one standard deviation shaded either side of the mean">
      <line x1={6} y1={62} x2={114} y2={62} stroke={C.axis} />
      <path d={`${curve(f, 44, 76)} L76 62 L44 62 Z`} fill={C.cyan} fillOpacity={0.22} />
      <path d={curve(f, 10, 110)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <line x1={60} y1={14} x2={60} y2={62} stroke={C.amber} strokeDasharray="3 2" />
      <Label x={60} y={70} anchor="middle" color={C.amber} italic>
        Np
      </Label>
      <Label x={44} y={70} anchor="middle" italic>
        −σ
      </Label>
      <Label x={76} y={70} anchor="middle" italic>
        +σ
      </Label>
    </Frame>
  )
}

export function SqrtN() {
  const f = (x) => 62 - 50 / Math.sqrt((x - 10) / 6)
  return (
    <Frame label="Scatter falling like one over the square root of the number of looks">
      <Axes x="N" y="σ" />
      <path d={curve(f, 18, 110)} fill="none" stroke={C.cyan} strokeWidth={2.2} />
      <circle cx={34} cy={f(34)} r={2.4} fill={C.amber} />
      <circle cx={106} cy={f(106)} r={2.4} fill={C.amber} />
      <Label x={60} y={26} color={C.amber}>
        4× N, ½ σ
      </Label>
    </Frame>
  )
}
