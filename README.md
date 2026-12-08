# Physics Mastery

An offline-first iPhone web app (PWA) for learning physics in 5-minute micro-lessons, from classical intuition to quantum frontiers. Built with Vite, React, Tailwind CSS and vite-plugin-pwa. Once it is added to the Home Screen it runs with no network connection at all.

## Quick start

Requires Node.js 20.19+ or 22.12+ (Node 24 LTS recommended).

```bash
npm install        # install the exact versions in package-lock.json
npm run dev        # local dev server at http://localhost:5173 (no service worker)
npm run dev:phone  # same, but reachable from your iPhone on the same Wi-Fi
npm run check      # check lesson content against the schema and teaching styles
npm run build      # content check, then production build into dist/ (includes the service worker)
npm run preview    # serve dist/ locally to test the real offline build
npm run lint       # static checks
```

## What is inside

```
src/
  main.jsx                     boot: service worker, IndexedDB, render
  App.jsx                      shell: Home, Path, Equations and Progress tabs, lesson and exam launch
  components/
    PhysicsCanvas.jsx          generic 60fps touch simulation renderer
    Dashboard.jsx              resume card, exam-ready card, streak, XP, offline badge, review button
    SkillTree.jsx              5-phase, 18-module curriculum map with module and phase exam rows
    LessonPlayer.jsx           lesson engine with re-queue of missed questions, sheet buttons
    ExamPlayer.jsx             module and phase exams: no feedback until the end, then a full review
    ReferenceView.jsx          Equations tab: the sheet that grows as lessons are finished
    ProgressView.jsx           history, mastery bars, export and import
    steps/                     HookCard, GeometryCard, MathCard, DrillCard, PuzzleCard,
                               QuestionFlow (pick equations, derive, numbers, answer), PlanStage,
                               DeriveStage, LadderStage (guided moves and number steps),
                               Board (the chalkboard), WorkPanel (pinned "Your work"), EquationPanel
    sheets/                    Sheet overlay, EquationSheet, ReferenceTabs, DeepDive
    diagrams/                  small SVG diagrams, one per equation (registry in index.js)
    ui/                        KaTeX, equation card, sanity check, progress ring, slider, keypad, mini graph
  sims/                        simulation models (one file each) + registry
  utils/
    storage.js                 IndexedDB save, SM-2, streak, session pointer, exam records, backup
    curriculum.js              merges the roadmap with module JSON files, equation sheet, exams
    plan.js                    grading of equation picks
    mathMoves.js               the math moves library (algebra and calculus refreshers)
    shuffle.js                 seeded order for multiple choice options
    pwa.js                     service worker registration and offline status
  data/
    curriculum.json            phases and the 18 module slots
    mathMoves.json             math moves: rule, plain words, why it is allowed, example
    modules/*.json             lesson content, equations and module exam, auto-loaded
    exams/phaseN.json          end-of-phase exams, auto-loaded
scripts/
  check-content.mjs            schema and teaching-style check, runs before every build
```

## Lesson cards

Every lesson plays the same four card types, and `npm run check` enforces them:

1. The Big Picture (Carlo Rovelli): a story of at most three sentences tying the topic to the wider universe, then what is strange about it, then the relational view (relative to what?). No symbols.
2. Geometric Truth (Newton's Principia): a touch simulation. The learner moves it first, then reveals what the picture shows, stated in geometric words. No symbols in the card text.
3. What, How & Why (Richard Feynman): a toy model, what the operation is, what we are measuring, why we care, and an everyday example the learner already knows. The equation opens on a tap, followed by "Now it has a name" and Feynman sanity checks.
4. Feynman Sanity Check: extreme-limit and scaling-ratio puzzles, plus a check attached to the feedback of other practice questions. Mental math drills and simulation puzzles sit alongside them.

One `intuition` step in the JSON plays as a Geometric Truth card followed by its What, How & Why card.

Every graded question shows its equations on screen (never an XP cost). Keypad drills play in up to four stages:

1. Pick your equations: the learner taps the equations from the sheet that link what they know to what they want. The app then shows why each one is or is not needed, and the strategy. Coaching only in lessons (+3 XP when right); a graded part in exams.
2. Derive it (when the question has `plan.derive`). With `plan.derive.moves`, a lesson walks the derivation on a chalkboard one move at a time: each correct move writes the next line under the last, the goal fills in at the end, and no move opens until the one before is right. A wrong pick is crossed out and the learner tries again. Hints open in order (a nudge, the math move refresher, then the choices narrowed to two) and never cost XP. The learner can choose "I can do this one in one go" instead; a miss there leads into the guided walk. Without moves (and always in exams) it is one multiple choice, followed by the worked steps.
3. Work the numbers (when the question has `plan.numbers`, lessons only): the arithmetic in small keypad steps, each result written down. Same hint ladder, with the arithmetic set up as the last hint.
4. The answer: the drill itself.

From stage 2 on, a "Your work" panel stays pinned at the top of the screen: the problem, what you want and know, the equations, the derivation (folded to its result, one tap shows every line) and every number found. It starts folded to a one-line bar while the chalkboard holds the running work.

A question counts as right on the first try only when the answer is right and every derivation move and number step was right on its first try; otherwise it comes back at the end of the lesson. Each move right on the first try earns +1 XP. Multiple choice options show in a shuffled order that is fixed per question and day, so the position of the right answer gives nothing away.

The Equations tab also has a Math moves tab: every algebra and calculus refresher the guided steps use (what the move is, the rule, why it is allowed, a small example), from `src/data/mathMoves.json`.

The Equations tab (and the Σ button inside any lesson or exam) opens the equation sheet: each entry is the equation, a one-line meaning and a diagram. An equation joins the sheet when its lesson is finished; the lesson being played shows its own equations early, except ones the learner is about to derive. Every lesson also has a deep dive: offline sections plus specific textbook chapters to read.

Exams: every module ends with a module exam (opens when all its lessons are done) and every phase with a phase exam (opens when all modules in the phase are done and their exams passed). Exams give no feedback until the end, score each part (equation picks, derivation, answer), pass at 80%, keep the best score and can be resumed after closing the app. Exams do not lock the next module.

## Adding a module

1. Create `src/data/modules/moduleNN_short_name.json` with `"id": "moduleNN"` matching a slot in `src/data/curriculum.json`.
2. Follow the shape of `module01_kinematics_intuition.json`: module `equations[]`, `lessons[]` (each with a `hook`, `steps[]` and `deepDive`) and `exam`.
3. Module `equations[]` (the sheet): `{ "id", "lesson", "name", "tex", "meaning", "diagram" }`, plus `derivedIn` (a step id) for an equation the learner derives. `meaning` is one line (140 characters at most); `diagram` is a key in `src/components/diagrams/index.js`. Every lesson adds at least one equation.
4. Lesson `hook` (required, The Big Picture): `{ "image", "wonder", "relational" }`. The image is the story (three sentences at most), the wonder is what makes it strange, and the relational line answers "relative to what?". No `$math$` here.
5. Lesson `deepDive`: `{ "sections": [{ "title", "body": [paragraphs] }], "reading": [{ "source", "where", "why", "url" }] }`, at least two sections and two readings. `where` names the chapter or section; `url` (https) is for a free online edition and is optional.
6. Step types:
   - `intuition` (plays as Geometric Truth, then What, How & Why). Geometric Truth fields, no `$math$`: `title`, `doing` (what to try with the simulation), `sim`, `geometry` `{ "see" }` (what the picture shows). What, How & Why fields: `what` (the operation), `measures` (what we are measuring), `why` (why we care), `everyday` (required: an everyday application the learner can relate to), optional `toy` (a Feynman toy model), `equation`, `equationNote`, `names` (`[{ "term", "plain" }]`, the jargon named after the idea) and `sanity` (a list of checks, required when there is an equation).
   - `drill`: `prompt`, `answer` (number) with optional `unit`, `accept`, `tolerance`; or `choices` with `answer` as an index. Always include a `shortcut`. Optional `sanity` (one check shown after answering).
   - `puzzle`: `kind` (`vector-builder`, `wave-slider`, `state-builder`, `target`, `graph-match`, `limiting-case`, `scaling`, `concept`). Simulation puzzles use `sim` plus `goal` `{ key, target, tol }`; choice puzzles use `choices` and `answer`; graph puzzles use `given`, `options`, `answer`. Always include an `explanation`. Optional `sanity`.
   - A sanity check is `{ "kind": "limit" | "scaling", "ask", "answer" }`. The answer stays hidden until the learner taps.
7. Every keypad drill needs a `plan`: `find` (what you want), `known` (list), `pick` (at least three `{ "eq", "use", "why" }` with `use` true, false or `"alt"` for an optional route; at least one true and one false) and `strategy` (at least two steps). A derivation-first question adds `plan.derive`: `{ "prompt", "choices", "answer", "steps" (TeX lines), "result" (TeX), "explanation" }`. Other graded steps list their `equations` (sheet ids). Picks may only use equations from this lesson or earlier.
   - Guided derivation (lessons): add `plan.derive.moves`, at least two `{ "ask", "choices", "answer", "line", "move", "hint", "why" }`. `line` is the TeX the move writes on the chalkboard, `move` is a math move id from `src/data/mathMoves.json`, `hint` is the first nudge and `why` shows once the move is right. Optional `plan.derive.start` (TeX already on the board) and `plan.derive.goal` (TeX for the dashed goal, such as `v = \\;?`). The last move's line should be the result.
   - Number steps (lessons): add `plan.numbers`, a list of `{ "ask", "answer", "unit", "line", "hint", "why" }` with optional `setup` (the last hint: the arithmetic set up), `move`, `accept` and `tolerance`, or `choices` with `answer` as an index. `line` is text with `$math$` written into "Numbers so far". Stop one step short of the final answer: the drill itself is the last step.
   - List the right choice anywhere; the app shuffles the display. Exam questions carry no moves or number steps.
8. Difficulty ramps by phase. Minimum derivation-first questions:

   | Phase | Per lesson | Per module | Per exam |
   |---|---|---|---|
   | 1 | 0 | 1 | 2 |
   | 2 | 1 | 2 | 3 |
   | 3 | 2 | 4 | 4 |
   | 4 | 2 | 4 | 4 |
   | 5 | 2 | 4 | 5 |

9. Module `exam`: `{ "passMark", "minutes", "questions": [...] }` with at least six questions (same shape as drills and puzzles, ids like `m01-x1`), including one extreme-limit and one scaling check. Each phase with written modules needs `src/data/exams/phaseN.json` (`{ "id", "phase", "passMark", "minutes", "questions" }`) with at least three questions per written module, each tagged `"module"`.
10. Rules the check also enforces: the Big Picture story has three sentences at most and no symbols; the first step is an `intuition` step with a simulation and `geometry`; Geometric Truth text has no symbols; a step with an equation has a simulation and at least one sanity check; each lesson's practice questions include at least one extreme-limit check and one scaling check; every bit of TeX renders; no em dashes, double hyphens or banned filler words in the text.
11. Every step id must be unique across all modules (it is the spaced-repetition key). `<lessonId>-hook` and `<stepId>-math` are reserved for the cards the engine builds. Never rename a graded id once it has shipped, or saved progress for it is lost.
12. Inline math goes between `$...$`; backslashes are doubled in JSON (`\\frac`).
13. Run `npm run check`, fix anything it lists, then `npm run build`. The module lights up on the Path tab.

Simulations available to lessons: `motion-graph`, `vector-add`, `projectile`, `wave-interference`, `phasor-add`, `qubit`. New ones go in `src/sims/` and are registered in `src/sims/index.js`. Equation diagrams: see the `DIAGRAMS` registry in `src/components/diagrams/index.js`.

## Deploying

- GitHub Pages: push to `main`. The workflow in `.github/workflows/deploy.yml` builds with `BASE_PATH=/<repo-name>/` and publishes. One-time setup: Settings, Pages, Source: GitHub Actions.
- Vercel: import the repository; the defaults (Vite, `npm run build`, output `dist`) work as is.

## Data and backups

All progress lives in IndexedDB on the device. Export Save (.json) on the Progress tab writes a backup file (on iPhone it opens the Share sheet, choose Save to Files). Import Save (.json) restores it. Safari and the Home Screen app keep separate storage, so export from one and import into the other if you switch.
