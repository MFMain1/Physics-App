/**
 * Equation-sheet diagrams for Phase 1 modules 01 (lessons 4 and 5) to 06.
 * Same 120 x 72 frame and building blocks as shapes.jsx. Register each one in ./index.js.
 */
import { C, Frame, Label, Arrow, Axes, curve } from '../../components/diagrams/primitives.jsx'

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

/* ---------------- Module 03 ---------------- */

export function Work() {
  return (
    <Frame label="A force at angle theta to the motion; only the part along the motion does work over distance d">
      <line x1={6} y1={50} x2={114} y2={50} stroke={C.axis} />
      <Block x={30} y={42} label="m" />
      <Arrow x1={42} y1={42} x2={72} y2={20} color={C.lime} width={2.2} />
      <Arrow x1={42} y1={42} x2={72} y2={42} color={C.lime} width={1.6} dash="3 2" />
      <Arrow x1={22} y1={62} x2={106} y2={62} color={C.cyan} width={1.4} />
      <Label x={74} y={20} color={C.lime}>F</Label>
      <Label x={48} y={38} color={C.text} size={7}>θ</Label>
      <Label x={76} y={45} color={C.lime} size={7}>F cos θ</Label>
      <Label x={62} y={71} anchor="middle" color={C.cyan}>d</Label>
    </Frame>
  )
}

export function WorkArea() {
  return (
    <Frame label="Work is the area under the force against position graph">
      <Axes x="x" y="F" />
      <path d={`${curve((x) => 50 - 26 * Math.sin((x - 14) / 30), 24, 96)} L96 62 L24 62 Z`} fill={C.lime} fillOpacity={0.3} />
      <path d={curve((x) => 50 - 26 * Math.sin((x - 14) / 30), 14, 110)} fill="none" stroke={C.lime} strokeWidth={2} />
      <Label x={60} y={52} anchor="middle" color={C.text}>W = area</Label>
    </Frame>
  )
}

export function Ke() {
  return (
    <Frame label="Kinetic energy grows as the square of the speed">
      <Axes x="v" y="K" />
      <path d={curve((x) => 62 - 0.0056 * (x - 14) ** 2, 14, 108)} fill="none" stroke={C.pink} strokeWidth={2.2} />
      <line x1={50} y1={62} x2={50} y2={54.7} stroke={C.axis} strokeDasharray="2 2" />
      <line x1={86} y1={62} x2={86} y2={33} stroke={C.axis} strokeDasharray="2 2" />
      <Label x={44} y={50} color={C.text} size={7}>v</Label>
      <Label x={76} y={28} color={C.text} size={7}>2v: 4K</Label>
      <Label x={22} y={14} color={C.pink}>K = ½mv²</Label>
    </Frame>
  )
}

export function WorkEnergy() {
  return (
    <Frame label="The net work done equals the change in kinetic energy">
      <rect x={30} y={18} width={18} height={44} rx={2} fill={C.lime} fillOpacity={0.8} />
      <rect x={70} y={18} width={18} height={44} rx={2} fill={C.pink} fillOpacity={0.8} />
      <Label x={39} y={70} anchor="middle" color={C.lime}>W net</Label>
      <Label x={79} y={70} anchor="middle" color={C.pink}>ΔK</Label>
      <Label x={59} y={42} anchor="middle" color={C.text} size={11}>=</Label>
      <Label x={60} y={11} anchor="middle" color={C.text}>always equal</Label>
    </Frame>
  )
}

export function Power() {
  return (
    <Frame label="Power is force times velocity: the rate of doing work">
      <line x1={6} y1={50} x2={114} y2={50} stroke={C.axis} />
      <Block x={52} y={42} label="m" />
      <Arrow x1={20} y1={42} x2={40} y2={42} color={C.lime} width={2.2} />
      <Arrow x1={52} y1={28} x2={84} y2={28} color={C.cyan} width={2} />
      <Label x={20} y={36} color={C.lime}>F</Label>
      <Label x={88} y={31} color={C.cyan}>v</Label>
      <Label x={60} y={66} anchor="middle" color={C.amber}>P = Fv (watts)</Label>
    </Frame>
  )
}

export function PeHeight() {
  return (
    <Frame label="Lifting a mass m by height h stores energy m g h">
      <line x1={6} y1={64} x2={114} y2={64} stroke={C.axis} />
      <circle cx={40} cy={18} r={6} fill={C.amber} />
      <circle cx={40} cy={58} r={6} fill="none" stroke={C.amber} strokeDasharray="2 2" />
      <Arrow x1={54} y1={58} x2={54} y2={18} color={C.text} width={1.2} />
      <Label x={58} y={42} color={C.text} italic>h</Label>
      <Label x={70} y={22} color={C.cyan}>U = mgh</Label>
    </Frame>
  )
}

export function Spring() {
  const coils = Array.from({ length: 9 }, (_, i) => `${16 + i * 6},${i % 2 ? 30 : 42}`).join(' ')
  return (
    <Frame label="A spring stretched by x stores energy one half k x squared">
      <line x1={8} y1={20} x2={8} y2={52} stroke={C.axis} strokeWidth={2} />
      <polyline points={`8,36 ${coils} 70,36`} fill="none" stroke={C.cyan} strokeWidth={1.6} />
      <Block x={78} y={36} w={16} h={16} />
      <line x1={50} y1={56} x2={50} y2={62} stroke={C.axis} />
      <Arrow x1={50} y1={60} x2={78} y2={60} color={C.text} width={1.2} />
      <Label x={62} y={70} anchor="middle" color={C.text} italic>x</Label>
      <Label x={70} y={16} color={C.cyan}>U = ½kx²</Label>
    </Frame>
  )
}

export function EnergyBars() {
  return (
    <Frame label="Kinetic and potential energy trade, but their sum stays fixed">
      {[[14, 36, 8], [48, 22, 22], [82, 6, 38]].map(([x, k, u]) => (
        <g key={x}>
          <rect x={x} y={62 - u} width={22} height={u} fill={C.cyan} fillOpacity={0.8} />
          <rect x={x} y={62 - u - k} width={22} height={k} fill={C.pink} fillOpacity={0.8} />
        </g>
      ))}
      <line x1={8} y1={18} x2={112} y2={18} stroke={C.amber} strokeDasharray="4 3" />
      <Label x={60} y={12} anchor="middle" color={C.amber}>K + U = E</Label>
      <Label x={14} y={70} color={C.pink}>K</Label>
      <Label x={26} y={70} color={C.cyan}>U</Label>
    </Frame>
  )
}

export function Drop() {
  return (
    <Frame label="Falling from height h, the speed at the bottom is the square root of 2 g h">
      <line x1={6} y1={64} x2={114} y2={64} stroke={C.axis} />
      <circle cx={30} cy={12} r={5} fill={C.amber} />
      <line x1={30} y1={18} x2={30} y2={52} stroke={C.axis} strokeDasharray="2 3" />
      <circle cx={30} cy={58} r={5} fill={C.amber} />
      <Arrow x1={38} y1={46} x2={38} y2={62} color={C.pink} width={2} />
      <Label x={20} y={38} anchor="end" color={C.text} italic>h</Label>
      <Label x={50} y={34} color={C.pink}>v = √(2gh)</Label>
    </Frame>
  )
}

export function SlopeForce() {
  const U = (x) => 60 - 0.017 * (x - 64) ** 2
  return (
    <Frame label="The force is minus the slope of the potential energy curve: it points downhill">
      <Axes x="x" y="U" />
      <path d={curve(U, 18, 110)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <line x1={78} y1={60} x2={106} y2={33.4} stroke={C.violet} strokeDasharray="3 2" />
      <circle cx={92} cy={U(92) - 4} r={4} fill={C.amber} />
      <Arrow x1={90} y1={34} x2={70} y2={34} color={C.lime} width={2} />
      <Label x={22} y={12} color={C.lime}>F = −dU/dx</Label>
    </Frame>
  )
}

export function Hooke() {
  const coils = Array.from({ length: 9 }, (_, i) => `${16 + i * 6},${i % 2 ? 30 : 42}`).join(' ')
  return (
    <Frame label="A stretched spring pulls back with force minus k x">
      <line x1={8} y1={20} x2={8} y2={52} stroke={C.axis} strokeWidth={2} />
      <polyline points={`8,36 ${coils} 70,36`} fill="none" stroke={C.cyan} strokeWidth={1.6} />
      <Block x={78} y={36} w={16} h={16} />
      <Arrow x1={88} y1={36} x2={112} y2={36} color={C.text} width={1} dash="2 2" />
      <Arrow x1={78} y1={56} x2={54} y2={56} color={C.lime} width={2.2} />
      <Label x={100} y={30} color={C.text} italic>x</Label>
      <Label x={20} y={66} color={C.lime}>F = −kx</Label>
    </Frame>
  )
}

export function Turning() {
  return (
    <Frame label="Motion is allowed only where the energy line lies above the potential curve; turning points are where they cross">
      <Axes x="x" y="U" />
      <path d={curve((x) => 58 - 0.02 * (x - 64) ** 2, 20, 108)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <line x1={14} y1={30} x2={110} y2={30} stroke={C.amber} strokeDasharray="4 3" />
      <circle cx={26.6} cy={30} r={3} fill={C.amber} />
      <circle cx={101.4} cy={30} r={3} fill={C.amber} />
      <line x1={64} y1={57} x2={64} y2={31} stroke={C.pink} strokeWidth={3} />
      <Label x={116} y={27} anchor="end" color={C.amber}>E</Label>
      <Label x={68} y={48} color={C.pink} size={7}>K = E − U</Label>
      <Label x={22} y={20} color={C.text} size={7}>turning points: U = E</Label>
    </Frame>
  )
}

export function Stability() {
  return (
    <Frame label="A valley bottom is stable; a hilltop is unstable; both have zero slope">
      <path d={curve((x) => 40 + 22 * Math.sin((x - 4) / 18), 4, 116)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <circle cx={88.8} cy={57} r={4.5} fill={C.amber} />
      <circle cx={32.3} cy={13} r={4.5} fill={C.amber} />
      <Label x={88.8} y={47} anchor="middle" color={C.lime} size={7}>stable</Label>
      <Label x={44} y={12} color={C.pink} size={7}>unstable</Label>
      <Label x={4} y={70} color={C.text} size={7}>dU/dx = 0 at both</Label>
    </Frame>
  )
}

export function SmallOsc() {
  return (
    <Frame label="Near the bottom of any smooth valley the curve is a parabola, so motion there is a simple oscillation">
      <Axes x="x" y="U" />
      <path d={curve((x) => 20 + 40 * Math.exp(-(((x - 60) / 24) ** 2)) * 1, 16, 112)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <path d={curve((x) => 20 + 40 * (1 - ((x - 60) / 24) ** 2), 37, 83)} fill="none" stroke={C.amber} strokeWidth={1.6} strokeDasharray="3 2" />
      <Label x={62} y={12} anchor="middle" color={C.amber}>ω = √(U″/m)</Label>
    </Frame>
  )
}

export function GravityLaw() {
  return (
    <Frame label="Two masses attract with a force proportional to their masses and falling as one over distance squared">
      <circle cx={26} cy={36} r={14} fill={C.cyan} fillOpacity={0.3} stroke={C.cyan} />
      <circle cx={94} cy={36} r={5} fill={C.amber} />
      <Arrow x1={88} y1={36} x2={66} y2={36} color={C.lime} width={2} />
      <Arrow x1={40} y1={36} x2={58} y2={36} color={C.lime} width={1.4} />
      <line x1={26} y1={58} x2={94} y2={58} stroke={C.axis} />
      <Label x={60} y={66} anchor="middle" color={C.text} italic>r</Label>
      <Label x={60} y={16} anchor="middle" color={C.lime}>F = GMm / r²</Label>
    </Frame>
  )
}

export function GravWell() {
  return (
    <Frame label="Gravitational potential energy minus G M m over r: a well that flattens to zero far away">
      <line x1={14} y1={12} x2={114} y2={12} stroke={C.axis} />
      <line x1={14} y1={4} x2={14} y2={68} stroke={C.axis} />
      <path d={curve((x) => 12 + 480 / (x - 8), 18, 112)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <Label x={110} y={9} anchor="end" color={C.text} size={7}>0 far away</Label>
      <Label x={40} y={52} color={C.cyan}>U = −GMm / r</Label>
    </Frame>
  )
}

export function Escape() {
  return (
    <Frame label="Launch fast enough and the total energy is zero or more, so the object never falls back">
      <circle cx={10} cy={62} r={40} fill={C.cyan} fillOpacity={0.15} stroke={C.cyan} />
      <path d="M44 42 Q72 24 112 14" fill="none" stroke={C.lime} strokeDasharray="3 2" />
      <path d="M40 34 Q58 6 66 34" fill="none" stroke={C.pink} strokeDasharray="3 2" />
      <circle cx={112} cy={14} r={3} fill={C.lime} />
      <Label x={70} y={40} color={C.lime} size={7}>v ≥ √(2GM/R)</Label>
      <Label x={56} y={10} color={C.pink} size={7}>too slow</Label>
    </Frame>
  )
}

export function Pressure() {
  return (
    <Frame label="Pressure grows with depth: rho g h more at depth h">
      <rect x={10} y={10} width={64} height={56} fill={C.cyan} fillOpacity={0.15} stroke={C.axis} />
      {[22, 36, 50, 62].map((y, i) => (
        <Arrow key={y} x1={86 + i * 8} x2={76} y1={y} y2={y} color={C.cyan} width={1 + i * 0.4} />
      ))}
      <Arrow x1={20} y1={12} x2={20} y2={58} color={C.text} width={1} />
      <Label x={24} y={40} color={C.text} italic>h</Label>
      <Label x={36} y={26} color={C.cyan} size={7}>P₀ + ρgh</Label>
    </Frame>
  )
}

export function Buoyancy() {
  return (
    <Frame label="The upward push of the liquid equals the weight of the liquid the object displaces">
      <rect x={4} y={28} width={112} height={42} fill={C.cyan} fillOpacity={0.15} />
      <line x1={4} y1={28} x2={116} y2={28} stroke={C.cyan} />
      <rect x={40} y={14} width={26} height={30} rx={2} fill="#a16207" />
      <Arrow x1={53} y1={64} x2={53} y2={46} color={C.cyan} width={2.2} />
      <Arrow x1={76} y1={18} x2={76} y2={40} color={C.amber} width={2} />
      <Label x={58} y={62} color={C.cyan} size={7}>ρ g V(sub)</Label>
      <Label x={80} y={22} color={C.amber} size={7}>mg</Label>
    </Frame>
  )
}

export function Continuity() {
  return (
    <Frame label="Where a pipe narrows the flow speeds up so the volume per second stays the same">
      <path d="M4 18 L50 18 L70 28 L116 28 M4 54 L50 54 L70 44 L116 44" fill="none" stroke={C.axis} strokeWidth={2} />
      <Arrow x1={14} y1={36} x2={30} y2={36} color={C.pink} width={2} />
      <Arrow x1={80} y1={36} x2={112} y2={36} color={C.pink} width={2} />
      <Label x={10} y={66} color={C.text} size={7}>A₁v₁ = A₂v₂</Label>
    </Frame>
  )
}

export function Bernoulli() {
  return (
    <Frame label="Faster flow means lower pressure: the gauge over the narrow part reads less">
      <path d="M4 46 L50 46 L66 52 L116 52 M4 68 L50 68 L66 62 L116 62" fill="none" stroke={C.axis} strokeWidth={1.6} />
      <rect x={22} y={8} width={8} height={38} fill="none" stroke={C.axis} />
      <rect x={23} y={14} width={6} height={32} fill={C.cyan} fillOpacity={0.5} />
      <rect x={88} y={8} width={8} height={44} fill="none" stroke={C.axis} />
      <rect x={89} y={36} width={6} height={16} fill={C.cyan} fillOpacity={0.5} />
      <Label x={36} y={20} color={C.text} size={7}>P + ½ρv²</Label>
      <Label x={36} y={30} color={C.text} size={7}>= constant</Label>
    </Frame>
  )
}

/* ---------------- Module 04 ---------------- */

export function Momentum() {
  return (
    <Frame label="Momentum is mass times velocity, an arrow along the motion">
      <circle cx={34} cy={38} r={12} fill={C.amber} />
      <Label x={34} y={41} anchor="middle" size={7} color="#0b1020">m</Label>
      <Arrow x1={48} y1={38} x2={100} y2={38} color={C.cyan} width={2.4} />
      <Label x={74} y={30} anchor="middle" color={C.cyan}>p = mv</Label>
      <Label x={6} y={66} color={C.text} size={7}>kg·m/s, with a direction</Label>
    </Frame>
  )
}

export function Impulse() {
  const f = (t) => 62 - 46 * Math.sin(((t - 30) / 50) * Math.PI)
  return (
    <Frame label="Impulse is the area under the force against time graph and equals the change in momentum">
      <Axes x="t" y="F" />
      <path d={`${curve(f, 30, 80)} L80 62 L30 62 Z`} fill={C.amber} fillOpacity={0.3} />
      <path d={curve(f, 30, 80)} fill="none" stroke={C.amber} strokeWidth={2} />
      <Label x={86} y={30} color={C.text} size={7}>area = Δp</Label>
    </Frame>
  )
}

export function MomentumCons() {
  return (
    <Frame label="Two carts trade momentum in a collision but the total stays the same">
      <rect x={10} y={14} width={18} height={12} rx={2} fill="#0e7490" />
      <Arrow x1={30} y1={20} x2={48} y2={20} color={C.cyan} width={2} />
      <rect x={60} y={14} width={14} height={12} rx={2} fill="#9d174d" />
      <rect x={10} y={46} width={18} height={12} rx={2} fill="#0e7490" />
      <Arrow x1={30} y1={52} x2={36} y2={52} color={C.cyan} width={2} />
      <rect x={60} y={46} width={14} height={12} rx={2} fill="#9d174d" />
      <Arrow x1={76} y1={52} x2={100} y2={52} color={C.pink} width={2} />
      <Label x={86} y={22} color={C.text} size={7}>before</Label>
      <Label x={86} y={42} color={C.text} size={7}>after</Label>
      <Label x={4} y={70} color={C.amber} size={7}>total p unchanged</Label>
    </Frame>
  )
}

export function Elastic() {
  return (
    <Frame label="Equal masses in an elastic collision: the moving one stops and the other leaves at its speed">
      <circle cx={24} cy={22} r={8} fill={C.cyan} />
      <Arrow x1={34} y1={22} x2={52} y2={22} color={C.text} width={1.6} />
      <circle cx={70} cy={22} r={8} fill={C.pink} />
      <circle cx={52} cy={52} r={8} fill={C.cyan} />
      <circle cx={70} cy={52} r={8} fill={C.pink} />
      <Arrow x1={80} y1={52} x2={104} y2={52} color={C.text} width={1.6} />
      <Label x={4} y={70} color={C.text} size={7}>equal masses: speeds swap</Label>
    </Frame>
  )
}

export function Inelastic() {
  return (
    <Frame label="In a perfectly inelastic collision the bodies stick and move together">
      <rect x={8} y={14} width={22} height={14} rx={2} fill="#0e7490" />
      <Arrow x1={32} y1={21} x2={52} y2={21} color={C.cyan} width={2} />
      <rect x={66} y={16} width={14} height={12} rx={2} fill="#9d174d" />
      <rect x={30} y={44} width={22} height={14} rx={2} fill="#0e7490" />
      <rect x={52} y={46} width={14} height={12} rx={2} fill="#9d174d" />
      <Arrow x1={68} y1={51} x2={84} y2={51} color={C.amber} width={2} />
      <Label x={88} y={54} color={C.amber} size={7}>v′</Label>
      <Label x={4} y={70} color={C.text} size={7}>stuck together</Label>
    </Frame>
  )
}

export function Restitution() {
  return (
    <Frame label="Bounciness is the separation speed divided by the approach speed">
      <circle cx={20} cy={22} r={7} fill={C.cyan} />
      <Arrow x1={30} y1={22} x2={50} y2={22} color={C.text} width={1.4} />
      <circle cx={88} cy={22} r={7} fill={C.pink} />
      <Arrow x1={78} y1={22} x2={66} y2={22} color={C.text} width={1.4} />
      <circle cx={40} cy={50} r={7} fill={C.cyan} />
      <Arrow x1={30} y1={50} x2={20} y2={50} color={C.text} width={1.4} />
      <circle cx={70} cy={50} r={7} fill={C.pink} />
      <Arrow x1={80} y1={50} x2={98} y2={50} color={C.text} width={1.4} />
      <Label x={4} y={70} color={C.amber} size={7}>e = separation / approach</Label>
    </Frame>
  )
}

export function Cm() {
  return (
    <Frame label="The center of mass is the balance point, nearer the heavier mass">
      <line x1={14} y1={30} x2={104} y2={30} stroke={C.text} strokeWidth={2} />
      <circle cx={22} cy={30} r={12} fill="#0e7490" />
      <circle cx={100} cy={30} r={6} fill="#9d174d" />
      <polygon points="41.5,34 35.5,46 47.5,46" fill={C.amber} />
      <Label x={22} y={33} anchor="middle" size={7} color="#e2e8f0">3m</Label>
      <Label x={100} y={52} anchor="middle" size={7} color={C.text}>m</Label>
      <Label x={41.5} y={58} anchor="middle" color={C.amber} size={7}>CM</Label>
      <Label x={60} y={68} color={C.text} size={7}>x = Σmx / M</Label>
    </Frame>
  )
}

export function Vcm() {
  return (
    <Frame label="The center of mass moves in a straight line at steady speed through a collision">
      <line x1={8} y1={36} x2={112} y2={36} stroke={C.amber} strokeDasharray="4 3" />
      {[16, 40, 64, 88].map((x) => <polygon key={x} points={`${x},38 ${x - 4},46 ${x + 4},46`} fill={C.amber} />)}
      <circle cx={52} cy={24} r={5} fill={C.cyan} />
      <circle cx={63} cy={24} r={4} fill={C.pink} />
      <Label x={60} y={64} anchor="middle" color={C.amber} size={7}>v(CM) = P / M, steady</Label>
    </Frame>
  )
}

export function KeSplit() {
  return (
    <Frame label="Kinetic energy splits into the motion of the center of mass plus motion relative to it">
      <rect x={16} y={14} width={20} height={48} fill={C.lime} fillOpacity={0.8} />
      <rect x={62} y={30} width={20} height={32} fill={C.amber} fillOpacity={0.8} />
      <rect x={90} y={46} width={20} height={16} fill={C.pink} fillOpacity={0.8} />
      <Label x={46} y={42} color={C.text} size={10}>=</Label>
      <Label x={84} y={58} color={C.text} size={8}>+</Label>
      <Label x={26} y={70} anchor="middle" color={C.lime} size={7}>K</Label>
      <Label x={72} y={70} anchor="middle" color={C.amber} size={7}>½Mv²</Label>
      <Label x={100} y={70} anchor="middle" color={C.pink} size={7}>K(cm)</Label>
    </Frame>
  )
}

export function Momentum2d() {
  return (
    <Frame label="The outgoing momenta add tip to tail to the incoming momentum">
      <Arrow x1={12} y1={58} x2={108} y2={58} color={C.amber} width={1.8} dash="4 3" />
      <Arrow x1={12} y1={58} x2={48} y2={22} color={C.cyan} width={2.2} />
      <Arrow x1={48} y1={22} x2={108} y2={58} color={C.pink} width={2.2} />
      <Label x={20} y={30} color={C.cyan} size={7}>p₁′</Label>
      <Label x={84} y={34} color={C.pink} size={7}>p₂′</Label>
      <Label x={60} y={70} anchor="middle" color={C.amber} size={7}>p before</Label>
    </Frame>
  )
}

export function RightAngle() {
  return (
    <Frame label="Equal masses, elastic, one at rest: the two leave at a right angle">
      <line x1={6} y1={40} x2={48} y2={40} stroke={C.cyan} strokeDasharray="3 2" />
      <circle cx={48} cy={40} r={4} fill={C.text} />
      <Arrow x1={48} y1={40} x2={84} y2={14} color={C.cyan} width={2} />
      <Arrow x1={48} y1={40} x2={72} y2={70} color={C.pink} width={2} />
      <path d="M57 33.5 L63.5 42 L55 49" fill="none" stroke={C.amber} />
      <Label x={86} y={44} color={C.amber}>90°</Label>
    </Frame>
  )
}

/* ---------------- Module 05 ---------------- */

export function Torque() {
  return (
    <Frame label="A force on a wrench at angle theta, with the lever arm drawn from the pivot to the force's line">
      <rect x={16} y={33} width={84} height={6} rx={3} fill="#475569" />
      <circle cx={18} cy={36} r={6} fill="#94a3b8" />
      <line x1={55} y1={72} x2={106} y2={4} stroke={C.lime} strokeDasharray="2 3" strokeWidth={0.8} />
      <Arrow x1={82} y1={36} x2={100} y2={12} color={C.lime} width={2.2} />
      <line x1={18} y1={36} x2={59} y2={66.7} stroke={C.violet} strokeDasharray="3 2" strokeWidth={1.4} />
      <path d="M90 36 A8 8 0 0 0 86.8 29.6" fill="none" stroke={C.amber} />
      <Label x={92} y={33} color={C.amber} size={7} italic>θ</Label>
      <Label x={102} y={12} color={C.lime} italic>F</Label>
      <Label x={46} y={30} color={C.cyan} italic>r</Label>
      <Label x={14} y={62} color={C.violet} size={7}>lever arm</Label>
      <Label x={4} y={12} color={C.text}>τ = rF sin θ</Label>
    </Frame>
  )
}

export function Cross() {
  return (
    <Frame label="The parallelogram spanned by r and F; its area is the size of the torque">
      <polygon points="20,58 76,58 100,22 44,22" fill="rgba(251,191,36,0.25)" stroke={C.amber} strokeDasharray="3 2" strokeWidth={0.8} />
      <Arrow x1={20} y1={58} x2={76} y2={58} color={C.cyan} width={2.2} />
      <Arrow x1={76} y1={58} x2={100} y2={22} color={C.lime} width={2.2} />
      <circle cx={58} cy={40} r={5} fill="none" stroke={C.pink} strokeWidth={1.4} />
      <circle cx={58} cy={40} r={1.6} fill={C.pink} />
      <Label x={44} y={68} color={C.cyan} italic>r</Label>
      <Label x={102} y={44} color={C.lime} italic>F</Label>
      <Label x={70} y={12} color={C.pink} size={7}>τ: out of page</Label>
      <Label x={4} y={12} color={C.text}>|r × F| = area</Label>
    </Frame>
  )
}

export function Lever() {
  return (
    <Frame label="A beam balanced on a pivot: the heavy mass close in, the light mass far out">
      <line x1={10} y1={40} x2={110} y2={40} stroke={C.text} strokeWidth={2} />
      <polygon points="60,40 53,54 67,54" fill="#475569" />
      <rect x={28} y={26} width={14} height={14} fill="#0e7490" />
      <rect x={97} y={32} width={8} height={8} fill="#9d174d" />
      <line x1={35} y1={60} x2={60} y2={60} stroke={C.cyan} strokeWidth={1.4} />
      <line x1={60} y1={60} x2={101} y2={60} stroke={C.pink} strokeWidth={1.4} />
      <Label x={47} y={69} anchor="middle" color={C.cyan} size={7}>d₁</Label>
      <Label x={80} y={69} anchor="middle" color={C.pink} size={7}>d₂</Label>
      <Label x={35} y={22} anchor="middle" size={7}>m₁</Label>
      <Label x={101} y={28} anchor="middle" size={7}>m₂</Label>
      <Label x={4} y={12} color={C.text}>m₁d₁ = m₂d₂</Label>
    </Frame>
  )
}

export function RotKe() {
  return (
    <Frame label="A spinning disk: each bit at radius r moves at omega r">
      <circle cx={44} cy={40} r={26} fill="rgba(148,163,184,0.15)" stroke={C.axis} />
      <circle cx={44} cy={40} r={2} fill={C.text} />
      <circle cx={70} cy={40} r={3} fill={C.amber} />
      <circle cx={57} cy={40} r={3} fill={C.amber} />
      <Arrow x1={70} y1={40} x2={70} y2={14} color={C.cyan} width={2} />
      <Arrow x1={57} y1={40} x2={57} y2={27} color={C.cyan} width={2} />
      <Label x={74} y={22} color={C.cyan} size={7}>v = ωr</Label>
      <Label x={84} y={50} color={C.text}>K = ½Iω²</Label>
      <Label x={84} y={62} color={C.text} size={7}>I = Σmr²</Label>
    </Frame>
  )
}

export function Inertia() {
  return (
    <Frame label="A hoop, a disk and a sphere of the same mass and radius, with their moments of inertia">
      <circle cx={20} cy={32} r={13} fill="none" stroke={C.pink} strokeWidth={3} />
      <circle cx={60} cy={32} r={13} fill={C.amber} />
      <circle cx={100} cy={32} r={13} fill={C.cyan} />
      <circle cx={96} cy={28} r={4} fill="rgba(255,255,255,0.35)" />
      <Label x={20} y={60} anchor="middle" color={C.pink} size={7}>MR²</Label>
      <Label x={60} y={60} anchor="middle" color={C.amber} size={7}>½MR²</Label>
      <Label x={100} y={60} anchor="middle" color={C.cyan} size={7}>⅖MR²</Label>
      <Label x={60} y={70} anchor="middle" size={6}>more mass far out, more I</Label>
    </Frame>
  )
}

export function Roll() {
  return (
    <Frame label="A rolling wheel: the contact point is at rest, the center moves at v, the top at 2v">
      <line x1={4} y1={64} x2={116} y2={64} stroke={C.axis} />
      <circle cx={50} cy={38} r={26} fill="none" stroke={C.text} strokeWidth={2} />
      <circle cx={50} cy={64} r={2.5} fill={C.amber} />
      <Arrow x1={50} y1={38} x2={74} y2={38} color={C.cyan} width={2} />
      <Arrow x1={50} y1={12} x2={98} y2={12} color={C.cyan} width={2} />
      <Label x={78} y={41} color={C.cyan} size={7}>v</Label>
      <Label x={100} y={15} color={C.cyan} size={7}>2v</Label>
      <Label x={56} y={62} color={C.amber} size={6}>at rest</Label>
      <Label x={84} y={56} color={C.text}>v = ωR</Label>
    </Frame>
  )
}

export function RollSpeed() {
  return (
    <Frame label="A ball rolling down a ramp of height h">
      <polygon points="8,16 108,62 8,62" fill="rgba(71,85,105,0.5)" />
      <circle cx={30} cy={18} r={7} fill={C.amber} />
      <line x1={30} y1={18} x2={34} y2={13} stroke="#0b1020" strokeWidth={1.5} />
      <line x1={4} y1={16} x2={4} y2={62} stroke={C.text} strokeDasharray="2 2" />
      <Label x={6} y={42} italic>h</Label>
      <Label x={46} y={14} color={C.text}>v² = 2gh / (1 + c)</Label>
      <Label x={60} y={30} size={6}>c = I / mR²</Label>
    </Frame>
  )
}

export function AngMom() {
  return (
    <Frame label="A mass moving past a point: its angular momentum is m v times the perpendicular distance">
      <circle cx={24} cy={56} r={2.5} fill={C.text} />
      <line x1={10} y1={22} x2={112} y2={22} stroke={C.axis} strokeDasharray="3 3" />
      <line x1={24} y1={56} x2={24} y2={22} stroke={C.violet} strokeDasharray="3 2" strokeWidth={1.4} />
      <circle cx={62} cy={22} r={4} fill={C.amber} />
      <Arrow x1={62} y1={22} x2={96} y2={22} color={C.cyan} width={2} />
      <Label x={28} y={42} color={C.violet} size={7} italic>r⊥</Label>
      <Label x={98} y={16} color={C.cyan} size={7} italic>v</Label>
      <Label x={44} y={50} color={C.text}>L = m v r⊥</Label>
      <Label x={44} y={62} color={C.text} size={7}>a rigid body: L = Iω</Label>
    </Frame>
  )
}

export function TorqueDl() {
  return (
    <Frame label="Torque adds tau dt to the angular momentum, tip to tail">
      <Arrow x1={14} y1={58} x2={88} y2={40} color={C.pink} width={2.2} />
      <Arrow x1={88} y1={40} x2={98} y2={16} color={C.lime} width={2} />
      <Arrow x1={14} y1={58} x2={98} y2={16} color={C.pink} width={1.2} dash="3 2" />
      <Label x={46} y={60} color={C.pink} italic>L</Label>
      <Label x={100} y={30} color={C.lime} size={7}>τ dt</Label>
      <Label x={4} y={12} color={C.text}>τ = dL/dt</Label>
    </Frame>
  )
}

export function AngCons() {
  return (
    <Frame label="Masses held out spin slowly; pulled in, the same angular momentum spins fast">
      <circle cx={30} cy={34} r={3} fill={C.text} />
      <line x1={8} y1={34} x2={52} y2={34} stroke={C.axis} strokeWidth={1.5} />
      <circle cx={8} cy={34} r={4} fill={C.amber} />
      <circle cx={52} cy={34} r={4} fill={C.amber} />
      <path d="M44 20 A16 16 0 0 1 46 44" fill="none" stroke={C.cyan} strokeWidth={1.2} />
      <Arrow x1={58} y1={34} x2={66} y2={34} color={C.text} width={1.2} />
      <circle cx={92} cy={34} r={3} fill={C.text} />
      <line x1={84} y1={34} x2={100} y2={34} stroke={C.axis} strokeWidth={1.5} />
      <circle cx={84} cy={34} r={4} fill={C.amber} />
      <circle cx={100} cy={34} r={4} fill={C.amber} />
      <path d="M104 22 A16 16 0 1 1 82 22" fill="none" stroke={C.cyan} strokeWidth={2.4} />
      <Label x={30} y={60} anchor="middle" size={7}>big I, slow</Label>
      <Label x={92} y={60} anchor="middle" size={7}>small I, fast</Label>
      <Label x={60} y={70} anchor="middle" color={C.text} size={7}>I₁ω₁ = I₂ω₂</Label>
    </Frame>
  )
}

export function KeL() {
  return (
    <Frame label="At fixed angular momentum, kinetic energy L squared over 2I rises as I shrinks">
      <Axes x="I" y="K" />
      <path d={curve((x) => 62 - 520 / (x - 4), 14, 110)} fill="none" stroke={C.lime} strokeWidth={2} />
      <Label x={60} y={20} color={C.text}>K = L² / 2I</Label>
      <Label x={60} y={32} size={6}>fixed L</Label>
    </Frame>
  )
}

export function CircOrbit() {
  return (
    <Frame label="A circular orbit: gravity toward the planet supplies the centripetal pull">
      <circle cx={44} cy={38} r={26} fill="none" stroke={C.axis} strokeDasharray="3 3" />
      <circle cx={44} cy={38} r={6} fill="#1d4ed8" />
      <circle cx={70} cy={38} r={3} fill={C.amber} />
      <Arrow x1={70} y1={38} x2={70} y2={12} color={C.cyan} width={2} />
      <Arrow x1={70} y1={38} x2={56} y2={38} color={C.pink} width={2} />
      <Label x={74} y={18} color={C.cyan} size={7} italic>v</Label>
      <Label x={116} y={66} anchor="end" color={C.text} size={7}>v = √(GM/r)</Label>
    </Frame>
  )
}

export function Kepler2() {
  return (
    <Frame label="An ellipse with two shaded wedges of equal area: short and wide near the planet, long and thin far away">
      <ellipse cx={60} cy={36} rx={48} ry={26} fill="none" stroke={C.axis} />
      <path d="M92 36 L108 36 A48 26 0 0 0 104.7 22 Z" fill="rgba(251,191,36,0.4)" />
      <path d="M92 36 L14 33 A48 26 0 0 0 13.5 41 Z" fill="rgba(167,139,250,0.45)" />
      <circle cx={92} cy={36} r={4} fill="#1d4ed8" />
      <Label x={60} y={70} anchor="middle" color={C.text} size={7}>equal areas in equal times</Label>
    </Frame>
  )
}

export function Kepler3() {
  return (
    <Frame label="Orbits of radius r and 4r: the outer one takes 8 times as long">
      <circle cx={40} cy={38} r={30} fill="none" stroke={C.axis} strokeDasharray="3 3" />
      <circle cx={40} cy={38} r={7.5} fill="none" stroke={C.cyan} strokeWidth={1.5} />
      <circle cx={40} cy={38} r={3} fill="#1d4ed8" />
      <Label x={50} y={30} color={C.cyan} size={6}>T</Label>
      <Label x={60} y={14} color={C.text} size={6}>4r: 8T</Label>
      <Label x={78} y={44} color={C.text}>T² ∝ r³</Label>
    </Frame>
  )
}

export function Precession() {
  return (
    <Frame label="A spinning wheel on a post: L along the axle, torque sideways, so the axle swings around the post">
      <line x1={30} y1={66} x2={30} y2={30} stroke="#64748b" strokeWidth={3} />
      <line x1={30} y1={30} x2={66} y2={30} stroke="#cbd5e1" strokeWidth={2} />
      <ellipse cx={60} cy={30} rx={5} ry={16} fill="none" stroke={C.text} strokeWidth={2} />
      <Arrow x1={30} y1={30} x2={100} y2={30} color={C.pink} width={2} />
      <Arrow x1={60} y1={46} x2={60} y2={62} color="#f87171" width={1.6} />
      <Arrow x1={100} y1={30} x2={108} y2={44} color={C.lime} width={1.8} />
      <path d="M16 18 A16 6 0 0 0 44 20" fill="none" stroke={C.amber} strokeWidth={1.2} />
      <Label x={96} y={24} color={C.pink} size={7}>L</Label>
      <Label x={104} y={56} color={C.lime} size={7}>τ</Label>
      <Label x={4} y={12} color={C.amber}>Ω = τ / L</Label>
    </Frame>
  )
}

export function Swing() {
  return (
    <Frame label="Seen from above, a small sideways change dL turns L through the angle dL over L">
      <circle cx={30} cy={56} r={2.5} fill={C.text} />
      <Arrow x1={30} y1={56} x2={96} y2={56} color={C.pink} width={2.2} />
      <Arrow x1={96} y1={56} x2={96} y2={36} color={C.lime} width={2} />
      <line x1={30} y1={56} x2={96} y2={36} stroke={C.pink} strokeDasharray="3 2" />
      <path d="M58 56 A28 28 0 0 0 57 47.6" fill="none" stroke={C.amber} />
      <Label x={60} y={52} color={C.amber} size={7}>dφ</Label>
      <Label x={99} y={46} color={C.lime} size={7}>τ dt</Label>
      <Label x={4} y={12} color={C.text}>dφ = τ dt / L</Label>
    </Frame>
  )
}

/* ---------------- Module 06 ---------------- */

export function Shm() {
  return (
    <Frame label="A point going around a circle; its shadow on the axis moves back and forth as a cosine">
      <circle cx={24} cy={36} r={18} fill="none" stroke={C.axis} strokeDasharray="3 3" />
      <line x1={24} y1={36} x2={36.7} y2={23.3} stroke={C.violet} strokeWidth={1.5} />
      <circle cx={36.7} cy={23.3} r={3} fill={C.violet} />
      <line x1={36.7} y1={23.3} x2={36.7} y2={36} stroke={C.violet} strokeDasharray="2 2" />
      <line x1={4} y1={36} x2={44} y2={36} stroke={C.axis} />
      <circle cx={36.7} cy={36} r={2.5} fill={C.amber} />
      <path d={curve((x) => 36 - 18 * Math.cos(((x - 52) / 60) * 2 * Math.PI), 52, 116)} fill="none" stroke={C.amber} strokeWidth={2} />
      <Label x={60} y={68} color={C.text} size={7}>x = A cos(ωt + φ)</Label>
    </Frame>
  )
}

export function OmegaSpring() {
  return (
    <Frame label="A block on a spring: stiffer spring, faster; heavier block, slower">
      <rect x={4} y={22} width={4} height={30} fill="#64748b" />
      <path d="M8 40 l5 -6 l6 12 l6 -12 l6 12 l6 -12 l6 12 l5 -6" fill="none" stroke={C.text} strokeWidth={1.4} />
      <rect x={48} y={30} width={20} height={20} rx={2} fill="#334155" stroke={C.amber} />
      <line x1={4} y1={52} x2={116} y2={52} stroke={C.axis} />
      <Label x={20} y={28} size={7} italic>k</Label>
      <Label x={58} y={43} anchor="middle" size={7} italic>m</Label>
      <Label x={74} y={30} color={C.violet}>ω = √(k/m)</Label>
      <Label x={74} y={44} size={7}>T = 2π√(m/k)</Label>
    </Frame>
  )
}

export function ShmEnergy() {
  return (
    <Frame label="The spring energy bowl with a level total energy line: the gap above the bowl is kinetic energy">
      <Axes x="x" y="E" ox={60} oy={64} />
      <path d={curve((x) => 64 - ((x - 60) * (x - 60)) / 30, 34, 86)} fill="none" stroke={C.cyan} strokeWidth={2} />
      <line x1={34} y1={41.5} x2={86} y2={41.5} stroke={C.amber} strokeWidth={1.5} />
      <line x1={74} y1={41.5} x2={74} y2={57.5} stroke={C.pink} strokeWidth={3} />
      <Label x={88} y={40} color={C.amber} size={7}>½kA²</Label>
      <Label x={77} y={53} color={C.pink} size={7}>KE</Label>
      <Label x={4} y={12} color={C.text} size={7}>v_max = ωA</Label>
    </Frame>
  )
}

export function Pendulum() {
  return (
    <Frame label="A pendulum of length L swinging through a small angle">
      <line x1={30} y1={8} x2={70} y2={8} stroke="#64748b" strokeWidth={2} />
      <line x1={50} y1={8} x2={64} y2={56} stroke={C.text} strokeWidth={1.2} />
      <line x1={50} y1={8} x2={50} y2={62} stroke={C.axis} strokeDasharray="2 2" />
      <circle cx={64} cy={56} r={5} fill={C.amber} />
      <path d="M50 24 A16 16 0 0 0 54.5 23.4" fill="none" stroke={C.violet} />
      <Label x={60} y={30} size={7} italic>L</Label>
      <Label x={76} y={30} color={C.violet}>ω = √(g/L)</Label>
    </Frame>
  )
}

export function EulerFormula() {
  return (
    <Frame label="The unit circle: e to the i theta has real part cos theta and imaginary part sin theta">
      <line x1={4} y1={46} x2={74} y2={46} stroke={C.axis} />
      <line x1={36} y1={70} x2={36} y2={6} stroke={C.axis} />
      <circle cx={36} cy={46} r={26} fill="none" stroke={C.axis} strokeDasharray="3 3" />
      <Arrow x1={36} y1={46} x2={54.4} y2={27.6} color={C.cyan} width={2} />
      <line x1={36} y1={46} x2={54.4} y2={46} stroke={C.amber} strokeWidth={2.2} />
      <line x1={54.4} y1={46} x2={54.4} y2={27.6} stroke={C.violet} strokeWidth={2.2} />
      <Label x={40} y={56} color={C.amber} size={7}>cos θ</Label>
      <Label x={57} y={40} color={C.violet} size={7}>sin θ</Label>
      <Label x={72} y={14} color={C.text} size={6}>e^(iθ) =</Label>
      <Label x={72} y={23} color={C.text} size={6}>cos θ + i sin θ</Label>
    </Frame>
  )
}

export function PhasorShadow() {
  return (
    <Frame label="An arrow of length A at angle omega t plus phi; its real part is the oscillation">
      <line x1={4} y1={40} x2={76} y2={40} stroke={C.axis} />
      <line x1={40} y1={70} x2={40} y2={6} stroke={C.axis} />
      <circle cx={40} cy={40} r={26} fill="none" stroke={C.axis} strokeDasharray="3 3" />
      <Arrow x1={40} y1={40} x2={58.4} y2={21.6} color={C.cyan} width={2} />
      <line x1={58.4} y1={21.6} x2={58.4} y2={40} stroke={C.amber} strokeDasharray="2 2" />
      <circle cx={58.4} cy={40} r={2.5} fill={C.amber} />
      <path d="M48 40 A8 8 0 0 0 45.7 34.3" fill="none" stroke={C.violet} />
      <Label x={62} y={18} color={C.cyan} size={7}>A</Label>
      <Label x={56} y={52} color={C.amber} size={7}>x = Re</Label>
      <Label x={74} y={12} color={C.text} size={6}>Ae^(i(ωt+φ))</Label>
    </Frame>
  )
}

export function TimesI() {
  return (
    <Frame label="Multiplying by i turns an arrow a quarter turn, so the velocity of a turning arrow is at right angles to it">
      <circle cx={40} cy={42} r={24} fill="none" stroke={C.axis} strokeDasharray="3 3" />
      <Arrow x1={40} y1={42} x2={64} y2={42} color={C.cyan} width={2} />
      <Arrow x1={40} y1={42} x2={40} y2={18} color={C.violet} width={2} />
      <Arrow x1={64} y1={42} x2={64} y2={22} color={C.pink} width={2} />
      <Label x={52} y={52} color={C.cyan} size={7}>z</Label>
      <Label x={30} y={18} color={C.violet} size={7}>iz</Label>
      <Label x={67} y={26} color={C.pink} size={7}>dz/dt = iωz</Label>
    </Frame>
  )
}

export function Damped() {
  return (
    <Frame label="A cosine whose swings shrink inside a decaying exponential envelope">
      <line x1={6} y1={36} x2={116} y2={36} stroke={C.axis} />
      <path d={curve((x) => 36 - 28 * Math.exp(-(x - 6) / 40), 6, 116)} fill="none" stroke="#f87171" strokeDasharray="3 2" />
      <path d={curve((x) => 36 + 28 * Math.exp(-(x - 6) / 40), 6, 116)} fill="none" stroke="#f87171" strokeDasharray="3 2" />
      <path d={curve((x) => 36 - 28 * Math.exp(-(x - 6) / 40) * Math.cos(((x - 6) / 18) * 2 * Math.PI), 6, 116, 120)} fill="none" stroke={C.amber} strokeWidth={1.8} />
      <Label x={50} y={10} color={C.text} size={6}>x = Ae^(−γt) cos ωt</Label>
    </Frame>
  )
}

export function QFactor() {
  return (
    <Frame label="A tall narrow resonance peak for high Q and a low broad one for low Q">
      <Axes x="ω" y="A" />
      <path d={curve((x) => 62 - 46 / (1 + ((x - 64) / 5) ** 2), 16, 112)} fill="none" stroke={C.pink} strokeWidth={2} />
      <path d={curve((x) => 62 - 18 / (1 + ((x - 64) / 18) ** 2), 16, 112)} fill="none" stroke={C.cyan} strokeWidth={1.5} />
      <Label x={72} y={20} color={C.pink} size={7}>high Q</Label>
      <Label x={88} y={46} color={C.cyan} size={7}>low Q</Label>
      <Label x={20} y={12} color={C.text} size={7}>Q = ω₀/2γ</Label>
    </Frame>
  )
}

export function Resonance() {
  return (
    <Frame label="The steady swing of a driven oscillator against drive rate, peaking at the natural rate">
      <Axes x="ω" y="A" />
      <path d={curve((x) => 62 - 48 / (1 + ((x - 64) / 8) ** 2), 16, 112)} fill="none" stroke={C.pink} strokeWidth={2} />
      <line x1={64} y1={62} x2={64} y2={10} stroke={C.axis} strokeDasharray="2 2" />
      <Label x={64} y={70} anchor="middle" size={7}>ω₀</Label>
      <Label x={76} y={22} color={C.text} size={6}>peak near ω₀</Label>
    </Frame>
  )
}

export function NormalModes() {
  return (
    <Frame label="Two blocks moving together in the slow mode and in opposite directions in the fast mode">
      <rect x={24} y={10} width={14} height={12} fill="#334155" stroke={C.cyan} />
      <rect x={70} y={10} width={14} height={12} fill="#334155" stroke={C.pink} />
      <Arrow x1={31} y1={28} x2={45} y2={28} color={C.text} width={1.5} />
      <Arrow x1={77} y1={28} x2={91} y2={28} color={C.text} width={1.5} />
      <rect x={24} y={42} width={14} height={12} fill="#334155" stroke={C.cyan} />
      <rect x={70} y={42} width={14} height={12} fill="#334155" stroke={C.pink} />
      <Arrow x1={31} y1={60} x2={17} y2={60} color={C.text} width={1.5} />
      <Arrow x1={77} y1={60} x2={91} y2={60} color={C.text} width={1.5} />
      <Label x={96} y={20} color={C.cyan} size={7}>√(k/m)</Label>
      <Label x={96} y={52} color={C.pink} size={6}>√((k+2κ)/m)</Label>
    </Frame>
  )
}

export function Beats() {
  return (
    <Frame label="Two close frequencies added: a fast wave inside a slowly swelling and fading envelope">
      <line x1={4} y1={36} x2={116} y2={36} stroke={C.axis} />
      <path d={curve((x) => 36 - 26 * Math.cos(((x - 4) / 112) * 2 * Math.PI) * Math.sin(((x - 4) / 6) * 2 * Math.PI), 4, 116, 200)} fill="none" stroke={C.amber} strokeWidth={1.3} />
      <path d={curve((x) => 36 - 26 * Math.abs(Math.cos(((x - 4) / 112) * 2 * Math.PI)), 4, 116)} fill="none" stroke={C.violet} strokeDasharray="3 2" />
      <Label x={40} y={70} color={C.text} size={7}>beat rate = ω₂ − ω₁</Label>
    </Frame>
  )
}

export function Fourier() {
  return (
    <Frame label="Three sine waves adding up to something close to a square wave">
      <line x1={4} y1={36} x2={116} y2={36} stroke={C.axis} />
      <path d={curve((x) => 36 - 18 * Math.sin(((x - 4) / 56) * 2 * Math.PI), 4, 116)} fill="none" stroke={C.cyan} strokeWidth={1} opacity={0.6} />
      <path d={curve((x) => 36 - 6 * Math.sin(((x - 4) / 56) * 6 * Math.PI), 4, 116)} fill="none" stroke={C.violet} strokeWidth={1} opacity={0.6} />
      <path d={curve((x) => { const t = ((x - 4) / 56) * 2 * Math.PI; return 36 - 18 * (Math.sin(t) + Math.sin(3 * t) / 3 + Math.sin(5 * t) / 5) }, 4, 116, 160)} fill="none" stroke={C.amber} strokeWidth={2} />
      <Label x={6} y={12} color={C.text} size={7}>f = Σ bₙ sin nωt</Label>
    </Frame>
  )
}

export function FourierCoef() {
  return (
    <Frame label="Multiply the wave by one sine and average: only the matching harmonic survives">
      <line x1={4} y1={40} x2={116} y2={40} stroke={C.axis} />
      <path d={curve((x) => 40 - 20 * Math.sin(((x - 4) / 112) * 4 * Math.PI) ** 2, 4, 116, 120) + ' L116 40 L4 40 Z'} fill="rgba(251,191,36,0.3)" stroke={C.amber} strokeWidth={1.2} />
      <Label x={6} y={12} color={C.text} size={7}>bₙ = (2/T)∫ f sin nωt dt</Label>
      <Label x={60} y={64} anchor="middle" size={6}>only the matching harmonic leaves area</Label>
    </Frame>
  )
}

export function SquareSeries() {
  return (
    <Frame label="The spectrum of a square wave: odd harmonics with heights 1, one third, one fifth, one seventh">
      <line x1={8} y1={62} x2={116} y2={62} stroke={C.axis} />
      {[1, 3, 5, 7, 9].map((n, i) => (
        <rect key={n} x={12 + i * 21} y={62 - 44 / n} width={9} height={44 / n} fill={C.amber} />
      ))}
      {[1, 3, 5, 7, 9].map((n, i) => (
        <Label key={n} x={16.5 + i * 21} y={70} anchor="middle" size={6}>{n}</Label>
      ))}
      <Label x={40} y={14} color={C.text} size={7}>1, 1/3, 1/5, 1/7, …</Label>
    </Frame>
  )
}
