# Subject brief: Physics Mastery

What this app teaches and what has been decided, so any new work starts from the same place. This repository is public: keep names, employers and anything personal out of it.

## Goal

Rebuild physics from classical intuition to quantum frontiers, seeing the geometry first and then deriving the equations. It assumes a quantitative background (calculus, differential equations, vectors). Lessons are short enough for daily study on a phone, and work offline.

## Look

Cyan on navy.

## Teaching voices

1. Hook card, "The Big Picture": Carlo Rovelli style. A story of at most three sentences, what is strange about it, then relative to what.
2. Picture card, "Geometric Truth": Newton's Principia. A simulation the learner moves before seeing any symbols.
3. Explain card, "What, How & Why": Richard Feynman's plain words. A toy model, what the operation is, what we are measuring, why we care, then the equation and its name.
4. Sanity checks, "Feynman Sanity Check": push to an extreme, or scale one quantity and predict the ratio.

## Decisions

- Storage id: `physics-mastery`. It names the saved progress on the phone, so it never changes. Lesson, module and question ids that have shipped never change either.
- Question formats: keypad drills with "pick your equations", guided derivations and number steps, plus simulation, graph and sanity check puzzles.
- Every lesson has an everyday example and a deep dive with specific textbook chapters.
- Difficulty (derivation-first questions per lesson, module and exam): Phase 1: 0, 1, 2. Phase 2: 1, 2, 3. Phases 3 and 4: 2, 4, 4. Phase 5: 2, 4, 5.
- The reference sheet holds equations, and the Math moves tab is on (algebra and calculus).
- Module 13 opens early as a preview of quantum mechanics.

## Curriculum status (31Dec2026)

5 phases and 24 modules planned (18 numbered, 6 lettered such as 08B), with lesson titles in `curriculum.json`.

- Phase 1, Classical intuition (Modules 1 to 6): live, 31 lessons, 6 module exams and the phase exam.
- Phase 2, Fields, spacetime and statistical mechanics (Modules 7 to 10B): next.
- Phase 3, The bridge to quantum theory (Modules 11 to 12B): planned.
- Phase 4, Quantum mechanics core (Modules 13 to 16B): Module 13 is live with 2 of 5 lessons and its exam, the rest is planned.
- Phase 5, Advanced quantum and current frontiers (Modules 17 to 18): planned.

Update this section in the pull request that adds a module.

This app was built before the template and still has the old layout (`src/data`, `src/sims`). When it moves onto the template, this file is already in its final place.
