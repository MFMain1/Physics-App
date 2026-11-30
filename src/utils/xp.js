/** XP awarded by the lesson engine. Tune freely; totals are stored, not recomputed. */
export const XP = {
  firstTry: 10,
  speedBonus: 5, // mental math answered correctly within 10 seconds
  retry: 4, // a re-queued question answered correctly later
  intuition: 2,
  lessonComplete: 20,
  perfect: 10, // every graded question right on the first try
  reviewComplete: 10,
}
