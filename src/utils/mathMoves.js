/**
 * Math moves: the algebra and calculus refreshers that guided derivations point to.
 * Each move says what the step is, why it is allowed, and shows a tiny worked example.
 * The library lives in src/subject/data/mathMoves.json and is bundled, so it works offline.
 */
import data from '../subject/data/mathMoves.json'

export const mathMoveGroups = data.groups.map((g) => ({ ...g, moves: data.moves.filter((m) => m.group === g.id) }))

export const mathMoves = Object.fromEntries(data.moves.map((m) => [m.id, m]))

export const getMathMove = (id) => (id ? mathMoves[id] ?? null : null)
