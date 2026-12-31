/**
 * Simulation registry. A lesson step names a sim by its key ("type") and passes params.
 * To add a new simulation: write a model file with the same shape as these, then register it here.
 *
 * Model shape:
 *   defaults        default params (lesson JSON params are merged over these)
 *   aspect          canvas width / height
 *   init(params)    -> mutable state
 *   layout(w, h, params)            -> frames and positions (recomputed on resize)
 *   step(state, dt, params)         fixed timestep physics, dt in seconds (optional)
 *   draw(ctx, state, params, view)  view = { w, h, layout }
 *   pointerDown/Move/Up(state, pt, params, view)  pt = { x, y } in CSS px (optional)
 *   action(state, id, params)       button presses (optional)
 *   output(state, params)           -> values a puzzle goal can check (optional)
 * A model sets state.changed = true when its output changes.
 */
import motionGraph from './motionGraph.js'
import vectorAdd from './vectorAdd.js'
import projectile from './projectile.js'
import waveInterference from './waveInterference.js'
import phasorAdd from './phasorAdd.js'
import qubit from './qubit.js'
import circular from './circular.js'
import incline from './incline.js'
import stepper from './stepper.js'
import elevator from './elevator.js'
import potential from './potential.js'
import work from './work.js'
import fluid from './fluid.js'
import impulse from './impulse.js'
import collider from './collider.js'
import lever from './lever.js'
import rolling from './rolling.js'
import spinner from './spinner.js'
import orbit from './orbit.js'
import gyro from './gyro.js'
import oscillator from './oscillator.js'
import rotor from './rotor.js'
import coupled from './coupled.js'
import fourier from './fourier.js'

export const SIMS = {
  'motion-graph': motionGraph,
  'vector-add': vectorAdd,
  projectile,
  'wave-interference': waveInterference,
  'phasor-add': phasorAdd,
  qubit,
  circular,
  incline,
  stepper,
  elevator,
  potential,
  work,
  fluid,
  impulse,
  collider,
  lever,
  rolling,
  spinner,
  orbit,
  gyro,
  oscillator,
  rotor,
  coupled,
  fourier,
}
