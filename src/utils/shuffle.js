/**
 * Deterministic shuffles for multiple choice. Content authors often list the right answer first;
 * showing choices in a seeded order (per question and per day) keeps the position from giving it
 * away, while staying stable for re-renders and for the rest of the day.
 */
export function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A permutation of 0..n-1 that depends only on the seed string. */
export function seededOrder(seed, n) {
  const order = Array.from({ length: n }, (_, i) => i)
  const rand = rng(hash(seed))
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

/** Today's date as a seed suffix, so the order changes from one day's review to the next. */
export const daySeed = () => new Date().toDateString()
