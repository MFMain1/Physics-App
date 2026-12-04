/**
 * Diagram registry for the equation sheet. An equation's "diagram" field names one of these.
 * scripts/check-content.mjs reads the keys between the braces below, so keep one per line.
 */
import * as D from './shapes.jsx'
import * as P from './phase1.jsx'

export const DIAGRAMS = {
  slope: D.Slope,
  ramp: D.Ramp,
  area: D.Area,
  trapezoid: D.Trapezoid,
  pythagoras: D.Pythagoras,
  components: D.Components,
  'tip-to-tail': D.TipToTail,
  projectile: D.Projectile,
  range: D.Range,
  apex: D.Apex,
  superpose: D.Superpose,
  phasor: D.Phasor,
  'cos-squared': D.CosSquared,
  wavelength: D.Wavelength,
  'path-difference': D.PathDifference,
  'born-bars': D.BornBars,
  'unit-circle': D.UnitCircle,
  'complex-arrow': D.ComplexArrow,
  normalize: D.Normalize,
  histogram: D.Histogram,
  bell: D.Bell,
  'sqrt-n': D.SqrtN,
  radian: P.Radian,
  centripetal: P.Centripetal,
  period: P.Period,
  river: P.River,
  reverse: P.Reverse,
  fbd: P.Fbd,
  weight: P.Weight,
  incline: P.Incline,
  friction: P.Friction,
  'third-law': P.ThirdLaw,
  pulley: P.Pulley,
  euler: P.Euler,
  terminal: P.Terminal,
  fictitious: P.Fictitious,
  elevator: P.Elevator,
  centrifugal: P.Centrifugal,
}
