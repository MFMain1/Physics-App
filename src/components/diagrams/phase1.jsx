/**
 * Equation-sheet diagrams for Phase 1 modules 01 (lessons 4 and 5) to 06.
 * Same 120 x 72 frame and helpers as shapes.jsx. Register each one in ./index.js.
 */
import { C, Frame, Label, Arrow, Axes, curve } from './shapes.jsx'

/* ---------------- Module 01, lessons 4 and 5 ---------------- */

export function Radian() {
  return (
    <Frame label="An arc of length s on a circle of radius r subtending angle theta">
      <circle cx={46} cy={40} r={28} fill="none" stroke={C.axis} strokeDasharray="3 3" />
      <line x1={46} y1={40} x2={74} y2={40} stroke={C.text} strokeWidth={1.4} />
      <line x1={46} y1={40} x2={61.1} y2={16.4} stroke={C.text} strokeWidth={1.4} />
      <path d="M74 40 A28 28 0 0 0 61.1 16.4" fill="none" stroke={C.cyan} strokeWidth={3} />
      <path d="M56 40 A10 10 0 0 0 51.4 31.6" fill="none" stroke={C.amber} />
      <Label x={58} y={35} color={C.amber} italic>θ</Label>
      <Label x={58} y={48} italic>r</Label>
      <Label x={74} y={24} color={C.cyan} italic>s = rθ</Label>
      <Label x={86} y={60} color={C.text}>v = ωr</Label>
    </Frame>
  )
}

export function Centripetal() {
  return (
    <Frame label="A ball on a circle with velocity along the tangent and acceleration toward the center">
      <circle cx={50} cy={38} r={28} fill="none" stroke={C.axis} strokeDasharray="3 3" />
      <circle cx={50} cy={38} r={2} fill={C.axis} />
      <Arrow x1={78} y1={38} x2={78} y2={8} color={C.cyan} width={2.2} />
      <Arrow x1={78} y1={38} x2={58} y2={38} color={C.pink} width={2.2} />
      <circle cx={78} cy={38} r={4} fill={C.amber} />
      <Label x={82} y={16} color={C.cyan} italic>v</Label>
      <Label x={52} y={60} color={C.pink}>a = v²/r</Label>
    </Frame>
  )
}

export function Period() {
  return (
    <Frame label="One lap of a circle: circumference two pi r covered at speed v">
      <circle cx={30} cy={38} r={22} fill="none" stroke={C.violet} strokeWidth={2.4} />
      <path d="M52 38 A22 22 0 0 0 30 16" fill="none" stroke={C.amber} strokeWidth={3} />
      <Arrow x1={30} y1={16} x2={22} y2={17.5} color={C.amber} width={2} />
      <Label x={60} y={30} color={C.violet}>lap = 2πr</Label>
      <Label x={60} y={46} color={C.text}>T = 2πr / v</Label>
    </Frame>
  )
}

export function River() {
  return (
    <Frame label="Boat velocity relative to the water plus the current gives the velocity relative to the ground">
      <rect x={4} y={6} width={112} height={60} fill={C.cyan} fillOpacity={0.07} />
      <Arrow x1={24} y1={62} x2={24} y2={20} color={C.cyan} width={2.2} />
      <Arrow x1={24} y1={20} x2={58} y2={20} color={C.amber} width={2.2} />
      <Arrow x1={24} y1={62} x2={58} y2={20} color={C.pink} width={2.2} dash="4 2" />
      <Label x={28} y={14} color={C.amber}>current</Label>
      <Label x={6} y={46} color={C.cyan} size={7}>boat</Label>
      <Label x={46} y={50} color={C.pink}>boat over ground</Label>
    </Frame>
  )
}

export function Reverse() {
  return (
    <Frame label="The velocity of B relative to A is minus the velocity of A relative to B">
      <circle cx={24} cy={36} r={5} fill={C.amber} />
      <circle cx={96} cy={36} r={5} fill={C.violet} />
      <Label x={14} y={39} anchor="end" color={C.amber}>A</Label>
      <Label x={106} y={39} color={C.violet}>B</Label>
      <Arrow x1={34} y1={24} x2={86} y2={24} color={C.cyan} width={2} />
      <Arrow x1={86} y1={48} x2={34} y2={48} color={C.pink} width={2} />
      <Label x={60} y={16} anchor="middle" color={C.cyan}>v(A rel B)</Label>
      <Label x={60} y={62} anchor="middle" color={C.pink}>v(B rel A) = −v(A rel B)</Label>
    </Frame>
  )
}

/* ---------------- Module 02 ---------------- */

function Block({ x, y, w = 24, h = 16, label }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={3} fill="#334155" stroke={C.text} strokeWidth={1} />
      {label && <Label x={x} y={y + 3} anchor="middle" size={7} color="#e2e8f0">{label}</Label>}
    </g>
  )
}

export function Fbd() {
  return (
    <Frame label="A block with weight, normal force and a push; the net force sets the acceleration">
      <line x1={8} y1={50} x2={112} y2={50} stroke={C.axis} />
      <Arrow x1={50} y1={42} x2={50} y2={12} color={C.cyan} width={2} />
      <Arrow x1={50} y1={42} x2={50} y2={68} color={C.amber} width={2} />
      <Arrow x1={62} y1={42} x2={94} y2={42} color={C.lime} width={2.2} />
      <Block x={50} y={42} label="m" />
      <Label x={54} y={16} color={C.cyan}>N</Label>
      <Label x={54} y={68} color={C.amber}>mg</Label>
      <Label x={84} y={36} color={C.lime}>F</Label>
    </Frame>
  )
}

export function Weight() {
  return (
    <Frame label="The Earth pulls a mass m down with force m g">
      <path d="M0 72 Q60 52 120 72 Z" fill={C.cyan} fillOpacity={0.12} />
      <circle cx={60} cy={20} r={8} fill={C.pink} />
      <Arrow x1={60} y1={28} x2={60} y2={56} color={C.amber} width={2.4} />
      <Label x={66} y={46} color={C.amber}>W = mg</Label>
      <Label x={4} y={10} color={C.text}>about 10 N per kg</Label>
    </Frame>
  )
}

export function Incline() {
  return (
    <Frame label="A block on a slope: weight split into a part along the slope and a part into it">
      <polygon points="20,62 100,62 20,32" fill={C.axis} fillOpacity={0.15} />
      <line x1={20} y1={32} x2={100} y2={62} stroke={C.axis} strokeWidth={1.5} />
      <Arrow x1={50} y1={40} x2={50} y2={66} color={C.amber} width={2} />
      <Arrow x1={50} y1={40} x2={73} y2={48.6} color={C.amber} width={1.6} dash="3 2" />
      <Arrow x1={50} y1={40} x2={41} y2={64} color={C.amber} width={1.6} dash="3 2" />
      <circle cx={50} cy={40} r={3} fill={C.text} />
      <Label x={76} y={46} color={C.amber}>mg sin θ</Label>
      <Label x={6} y={70} color={C.amber}>mg cos θ</Label>
      <Label x={86} y={58} color={C.text}>θ</Label>
    </Frame>
  )
}

export function Friction() {
  return (
    <Frame label="Friction grows to match a push until it reaches mu N, then the block slides">
      <Axes x="push" y="f" />
      <polyline points="14,62 60,24 108,32" fill="none" stroke={C.pink} strokeWidth={2.2} />
      <line x1={60} y1={24} x2={60} y2={62} stroke={C.axis} strokeDasharray="2 2" />
      <Label x={64} y={20} color={C.pink}>μN</Label>
      <Label x={20} y={22} color={C.text}>holds</Label>
      <Label x={76} y={46} color={C.text}>slides</Label>
    </Frame>
  )
}

export function ThirdLaw() {
  return (
    <Frame label="Two boxes push on each other with equal and opposite forces">
      <rect x={18} y={26} width={36} height={26} rx={3} fill="#334155" stroke={C.text} />
      <rect x={58} y={30} width={22} height={22} rx={3} fill="#4c1d95" stroke={C.text} />
      <Arrow x1={56} y1={20} x2={80} y2={20} color={C.cyan} width={2} />
      <Arrow x1={56} y1={60} x2={32} y2={60} color={C.pink} width={2} />
      <Label x={84} y={23} color={C.cyan}>A on B</Label>
      <Label x={4} y={70} color={C.pink}>B on A, equal and opposite</Label>
      <Label x={36} y={42} anchor="middle" size={7} color="#e2e8f0">A</Label>
      <Label x={69} y={44} anchor="middle" size={7} color="#e2e8f0">B</Label>
    </Frame>
  )
}

export function Pulley() {
  return (
    <Frame label="A block on a table pulled by a hanging mass over a pulley">
      <rect x={6} y={30} width={84} height={6} fill={C.axis} fillOpacity={0.3} />
      <Block x={30} y={22} w={22} h={16} label="m₁" />
      <line x1={41} y1={22} x2={96} y2={22} stroke={C.text} />
      <circle cx={96} cy={30} r={8} fill="none" stroke={C.text} />
      <line x1={104} y1={30} x2={104} y2={50} stroke={C.text} />
      <rect x={95} y={50} width={18} height={16} rx={3} fill="#4c1d95" stroke={C.text} />
      <Label x={104} y={61} anchor="middle" size={7} color="#e2e8f0">m₂</Label>
      <Label x={6} y={54} color={C.pink}>a = m₂g / (m₁ + m₂)</Label>
    </Frame>
  )
}

export function Euler() {
  const f = (x) => 62 - 46 * (1 - Math.exp(-(x - 14) / 26))
  return (
    <Frame label="Euler steps follow the slope at the start of each step and cut the corner of the true curve">
      <Axes x="t" y="v" />
      <path d={curve(f, 14, 112)} fill="none" stroke={C.text} strokeDasharray="3 2" strokeWidth={1.4} />
      <polyline points="14,62 38,20 62,18 86,16 110,16" fill="none" stroke={C.cyan} strokeWidth={2} />
      {[[14, 62], [38, 20], [62, 18], [86, 16]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={2.5} fill={C.cyan} />)}
      <Label x={44} y={40} color={C.cyan}>vₙ₊₁ = vₙ + aₙΔt</Label>
    </Frame>
  )
}

export function Terminal() {
  const f = (x) => 62 - 40 * (1 - Math.exp(-(x - 14) / 22))
  return (
    <Frame label="Speed rises and levels off at the terminal speed where drag equals weight">
      <Axes x="t" y="v" />
      <line x1={14} y1={22} x2={114} y2={22} stroke={C.violet} strokeDasharray="4 3" />
      <path d={curve(f, 14, 112)} fill="none" stroke={C.cyan} strokeWidth={2.2} />
      <Label x={60} y={16} color={C.violet}>vₜ = mg / b</Label>
    </Frame>
  )
}

export function Fictitious() {
  return (
    <Frame label="In an accelerating frame every object seems to feel an extra force minus m a">
      <rect x={16} y={10} width={60} height={52} rx={4} fill="none" stroke={C.axis} />
      <Arrow x1={46} y1={8} x2={46} y2={-2} color={C.pink} width={2} />
      <circle cx={46} cy={34} r={5} fill={C.lime} />
      <Arrow x1={46} y1={40} x2={46} y2={58} color={C.violet} width={2} dash="3 2" />
      <Label x={82} y={14} color={C.pink}>a up</Label>
      <Label x={82} y={52} color={C.violet}>−ma</Label>
    </Frame>
  )
}

export function Elevator() {
  return (
    <Frame label="The scale reading m times g plus a in an accelerating elevator">
      <rect x={6} y={6} width={44} height={60} rx={4} fill="none" stroke={C.axis} />
      <Arrow x1={28} y1={20} x2={28} y2={4} color={C.pink} width={2} />
      <rect x={17} y={56} width={22} height={6} fill={C.axis} />
      <circle cx={28} cy={36} r={6} fill={C.text} />
      <line x1={28} y1={42} x2={28} y2={56} stroke={C.text} strokeWidth={2} />
      <Label x={56} y={30} color={C.cyan}>N = m(g + a)</Label>
      <Label x={56} y={44} color={C.text}>a = −g: zero</Label>
    </Frame>
  )
}

export function Centrifugal() {
  return (
    <Frame label="On a turning platform an outward centrifugal force m omega squared r seems to act">
      <circle cx={44} cy={38} r={28} fill={C.cyan} fillOpacity={0.08} stroke={C.axis} />
      <path d="M44 6 A32 32 0 0 1 76 38" fill="none" stroke={C.text} strokeDasharray="3 2" />
      <circle cx={44} cy={38} r={2} fill={C.axis} />
      <circle cx={64} cy={38} r={4} fill={C.amber} />
      <Arrow x1={68} y1={38} x2={92} y2={38} color={C.violet} width={2} dash="3 2" />
      <Label x={80} y={30} color={C.violet}>mω²r</Label>
      <Label x={4} y={70} color={C.text}>turning frame</Label>
    </Frame>
  )
}
