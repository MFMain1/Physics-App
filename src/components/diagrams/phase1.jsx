/**
 * Equation-sheet diagrams for Phase 1 modules 01 (lessons 4 and 5) to 06.
 * Same 120 x 72 frame and helpers as shapes.jsx. Register each one in ./index.js.
 */
import { C, Frame, Label, Arrow } from './shapes.jsx'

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
