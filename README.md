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
  App.jsx                      shell: Home, Path and Progress tabs, lesson launch
  components/
    PhysicsCanvas.jsx          generic 60fps touch simulation renderer
    Dashboard.jsx              resume card, streak, XP, offline badge, review button
    SkillTree.jsx              5-phase, 18-module curriculum map
    LessonPlayer.jsx           lesson engine with re-queue of missed questions
    ProgressView.jsx           history, mastery bars, export and import
    steps/                     HookCard, GeometryCard, MathCard, DrillCard, PuzzleCard
    ui/                        KaTeX, sanity check, progress ring, slider, keypad, mini graph
  sims/                        simulation models (one file each) + registry
  utils/
    storage.js                 IndexedDB save, SM-2, streak, session pointer, backup
    curriculum.js              merges the roadmap with module JSON files
    pwa.js                     service worker registration and offline status
  data/
    curriculum.json            phases and the 18 module slots
    modules/*.json             lesson content, auto-loaded
scripts/
  check-content.mjs            schema and teaching-style check, runs before every build
```

## Lesson cards

Every lesson plays the same four card types, and `npm run check` enforces them:

1. The Big Picture (Carlo Rovelli): a story of at most three sentences tying the topic to the wider universe, then what is strange about it, then the relational view (relative to what?). No symbols.
2. Geometric Truth (Newton's Principia): a touch simulation. The learner moves it first, then reveals what the picture shows, stated in geometric words. No symbols in the card text.
3. What, How & Why (Richard Feynman): a toy model, what the operation is, what we are measuring, why we care, and an optional ChemE bridge. The equation opens on a tap, followed by "Now it has a name" and Feynman sanity checks.
4. Feynman Sanity Check: extreme-limit and scaling-ratio puzzles, plus a check attached to the feedback of other practice questions. Mental math drills and simulation puzzles sit alongside them.

One `intuition` step in the JSON plays as a Geometric Truth card followed by its What, How & Why card.

## Adding a module

1. Create `src/data/modules/moduleNN_short_name.json` with `"id": "moduleNN"` matching a slot in `src/data/curriculum.json`.
2. Follow the shape of `module01_kinematics_intuition.json`: `lessons[]`, each with a `hook` and `steps[]`.
3. Lesson `hook` (required, The Big Picture): `{ "image", "wonder", "relational" }`. The image is the story (three sentences at most), the wonder is what makes it strange, and the relational line answers "relative to what?". No `$math$` here.
4. Step types:
   - `intuition` (plays as Geometric Truth, then What, How & Why). Geometric Truth fields, no `$math$`: `title`, `doing` (what to try with the simulation), `sim`, `geometry` `{ "see" }` (what the picture shows). What, How & Why fields: `what` (the operation), `measures` (what we are measuring), `why` (why we care), optional `toy` (a Feynman toy model), `bridge` (a ChemE connection), `equation`, `equationNote`, `names` (`[{ "term", "plain" }]`, the jargon named after the idea) and `sanity` (a list of checks, required when there is an equation).
   - `drill`: `prompt`, `answer` (number) with optional `unit`, `accept`, `tolerance`; or `choices` with `answer` as an index. Always include a `shortcut`. Optional `sanity` (one check shown after answering).
   - `puzzle`: `kind` (`vector-builder`, `wave-slider`, `state-builder`, `target`, `graph-match`, `limiting-case`, `scaling`, `concept`). Simulation puzzles use `sim` plus `goal` `{ key, target, tol }`; choice puzzles use `choices` and `answer`; graph puzzles use `given`, `options`, `answer`. Always include an `explanation`. Optional `sanity`.
   - A sanity check is `{ "kind": "limit" | "scaling", "ask", "answer" }`. The answer stays hidden until the learner taps.
5. Rules the check enforces: the Big Picture story has three sentences at most and no symbols; the first step is an `intuition` step with a simulation and `geometry`; Geometric Truth text has no symbols; every `intuition` step has `what`, `measures` and `why`; a step with an equation has a simulation and at least one sanity check; each lesson's practice questions include at least one extreme-limit check and one scaling check (a `limiting-case` or `scaling` puzzle counts); no em dashes or double hyphens in the text.
6. Every step id must be unique across all modules (it is the spaced-repetition key). `<lessonId>-hook` and `<stepId>-math` are reserved for the cards the engine builds.
7. Inline math goes between `$...$`; backslashes are doubled in JSON (`\\frac`).
8. Run `npm run check`, fix anything it lists, then `npm run build`. The module lights up on the Path tab.

Simulations available to lessons: `motion-graph`, `vector-add`, `projectile`, `wave-interference`, `phasor-add`, `qubit`. New ones go in `src/sims/` and are registered in `src/sims/index.js`.

## Deploying

- GitHub Pages: push to `main`. The workflow in `.github/workflows/deploy.yml` builds with `BASE_PATH=/<repo-name>/` and publishes. One-time setup: Settings, Pages, Source: GitHub Actions.
- Vercel: import the repository; the defaults (Vite, `npm run build`, output `dist`) work as is.

## Data and backups

All progress lives in IndexedDB on the device. Export Save (.json) on the Progress tab writes a backup file (on iPhone it opens the Share sheet, choose Save to Files). Import Save (.json) restores it. Safari and the Home Screen app keep separate storage, so export from one and import into the other if you switch.
