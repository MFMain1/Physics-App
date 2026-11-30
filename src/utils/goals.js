import { nice } from '../sims/draw.js'

/** Formats a goal value for feedback: vectors as (x, y), numbers rounded. */
export const fmt = (v) => (Array.isArray(v) ? `(${v.map((x) => nice(x)).join(', ')})` : typeof v === 'number' ? nice(v) : String(v))

/**
 * Checks a simulation output against a goal: { key, target, tol }.
 * target can be a number or a vector [x, y]; anyOf lists several acceptable targets.
 */
export function checkGoal(goal, out) {
  const v = out?.[goal.key]
  if (v === null || v === undefined) return { ready: false }
  const targets = goal.anyOf ?? [goal.target]
  const tol = goal.tol ?? 1e-6
  const ok = targets.some((t) => (Array.isArray(t) ? t.every((x, i) => Math.abs(v[i] - x) <= tol) : Math.abs(v - t) <= tol))
  return { ready: true, ok, value: v }
}
