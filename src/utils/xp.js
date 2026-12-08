/** XP awarded by the lesson engine. Tune freely; totals are stored, not recomputed. */
export const XP = {
  firstTry: 10,
  speedBonus: 5, // mental math answered correctly within 10 seconds (time with a sheet open does not count)
  retry: 4, // a re-queued question answered correctly later
  intuition: 2,
  planRight: 3, // strategy coaching: picked exactly the equations the problem needs (never a penalty)
  derive: 5, // derivation step answered correctly on the first try
  move: 1, // each guided derivation move or number step right on its first try (hints never count against it)
  lessonComplete: 20,
  perfect: 10, // every graded question right on the first try
  reviewComplete: 10,
  examPart: 3, // each graded part of an exam question: equation picks, derivation, answer
  examPass: 50,
}
