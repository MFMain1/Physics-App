# Learning App Template

An offline-first iPhone web app (PWA) for learning any subject in 5-minute micro-lessons, with guided practice, spaced review and exams. It is the engine and layout of the Physics Mastery app (https://mfmain1.github.io/Physics-App/) with the subject pulled out into one folder, so each new subject is a copy of this template with its own settings and lessons.

Built with Vite, React, Tailwind CSS and vite-plugin-pwa. Once it is added to the Home Screen it runs with no network connection at all.

To start a new subject app, follow [NEW_SUBJECT.md](NEW_SUBJECT.md).

## Quick start

Requires Node.js 20.19+ or 22.12+ (Node 24 LTS recommended).

```bash
npm install        # install the exact versions in package-lock.json
npm run dev        # local dev server at http://localhost:5173 (no service worker)
npm run dev:phone  # same, but reachable from your iPhone on the same Wi-Fi
npm run check      # check lesson content against the schema and the rules in the config
npm run build      # content check, then production build into dist/ (includes the service worker)
npm run preview    # serve dist/ locally to test the real offline build
npm run lint       # static checks
npm run icons      # remake the PNG icons in public/ from public/favicon.svg (needs Playwright)
npm run engine:preview ../App-Folder  # what copying the engine into an app would change
npm run engine:apply ../App-Folder    # copy the engine into an app
```

## Engine and subject

Everything about one subject lives in `src/subject/` and the icons in `public/`. Everything else is the engine, which never names a subject. Keep it that way: every app can then take a new engine version without its lessons, look or saved progress changing.

```
src/subject/                   THE SUBJECT (change these for a new app)
  BRIEF.md                     goal, teaching voices, decisions and curriculum status, for whoever works on it next
  config.js                    name, storage id, colors, words on screen, teaching style names, content rules
  theme.css                    accent color (buttons, progress bars, active tab)
  icons.js                     the icons that stand for the subject inside the app
  sims/                        touch simulations for this subject + registry (index.js)
  diagrams/                    small SVG diagrams for the reference sheet + registry (index.js)
  data/
    curriculum.json            phases and module slots (the roadmap on the Path tab)
    modules/*.json             lessons, reference sheet entries and the module exam, auto-loaded
    exams/phaseN.json          end-of-phase exams, auto-loaded
    mathMoves.json             skills refreshers that guided steps point to (the Math moves tab)
public/                        favicon.svg and the PNG install icons made from it

src/                           THE ENGINE (same in every subject app)
  main.jsx, App.jsx            boot (service worker, IndexedDB) and the four-tab shell
  components/                  Dashboard, SkillTree, LessonPlayer, ExamPlayer, ReferenceView,
                               ProgressView, SimCanvas (60fps touch simulation runner),
                               steps/ (lesson cards and the guided question flow), sheets/, ui/,
                               diagrams/primitives.jsx (building blocks for subject diagrams)
  questions/                   question types: rules files and the registry (see below)
  utils/                       storage (IndexedDB, SM-2, backups), curriculum, subject, draw, pwa
scripts/
  check-content.mjs            schema and teaching-style check, runs before every build
  make-icons.mjs               renders the install icons from public/favicon.svg
  copy-engine.mjs              copies the engine into a subject app (see "Copying the engine into an app")
engine.json, CHANGELOG.md      the engine version and what each version changed
```

### What the config controls

`src/subject/config.js` is plain data with comments on every field:

- Identity: `id` (the storage key, unique per app because all apps on one GitHub Pages site share storage space), `name`, `shortName` (under the Home Screen icon), `description`, `tagline`.
- Look: `theme.background` and `theme.phaseColors`. The accent color is in `src/subject/theme.css`, which lists ready-made palettes. Optional `theme.simColors` and `theme.diagramColors` restyle the simulation canvas and the reference sheet diagrams; leave them out to keep the default colors.
- Words on screen: `labels.reference` (what the reference sheet is called: Equations, Key ideas, Rules, Glossary), `labels.skills` (the Math moves tab, or `enabled: false` to hide it), `labels.module` (the field names on the Path tab).
- Teaching styles: `teaching.hook`, `teaching.picture`, `teaching.explain`, `teaching.sanity` hold the names and section titles of the four card types. The default follows the physics app (Carlo Rovelli hook, Newton Principia picture, Feynman plain words, Feynman sanity checks).
- Content rules: `rules` sets what `npm run check` enforces: derivation minimums by phase, exam sizes, entries per lesson, required sanity checks, the opening story length, deep dive size, and banned words.

## Lesson cards

Every lesson plays the same four card types, with the names set in `teaching` in the config:

1. Hook card (default "The Big Picture"): a short story tying the topic to the wider world, then what is strange about it, then the relational view (relative to what?). No symbols.
2. Picture card (default "Geometric Truth"): a touch simulation. The learner moves it first, then reveals what the picture shows, in words. No symbols.
3. Explain card (default "What, How & Why"): a toy model, what the operation is, what we are measuring, why we care, and an everyday example. The equation opens on a tap, followed by "Now it has a name" and sanity checks.
4. Sanity checks (default "Feynman Sanity Check"): extreme-limit and scaling puzzles, plus a check attached to the feedback of other questions.

One `intuition` step in the JSON plays as a picture card followed by its explain card.

Graded questions with a `plan` play in up to four stages:

1. Pick the sheet entries that link what you know to what you want; then see why each one is or is not needed, and the strategy. Coaching only in lessons; a graded part in exams.
2. Derive it (with `plan.derive`). With `plan.derive.moves`, a lesson walks the derivation on a chalkboard one move at a time, with a hint ladder (a nudge, the skills refresher, then the choices narrowed to two). "I can do this one in one go" skips to a single choice; a miss there leads into the guided walk.
3. Work the numbers (with `plan.numbers`, lessons only): the arithmetic in small keypad steps.
4. The answer.

Number answers use the app's own keypad, pinned at the bottom with its Check key, so typing never needs a scroll (`src/components/ui/Keypad.jsx`; a card that shows it sets `keypad` on `StepFrame`).

From stage 2 on, a "Your work" panel stays pinned at the top: the problem, what you want and know, the entries, the derivation and every number found. A question counts as right on the first try only when the answer and every move and number step were right on the first try; otherwise it comes back at the end of the lesson. Choices show in a shuffled order fixed per question and day.

The reference tab (and the header button inside any lesson or exam) opens the reference sheet: each entry is a formula or idea, a one-line meaning and a diagram. An entry joins the sheet when its lesson is finished. Every lesson also has a deep dive: offline sections plus specific chapters to read.

Exams: every module ends with a module exam (opens when its lessons are done) and every phase with a phase exam (opens when its modules and their exams are done). No feedback until the end, each part scored, pass at the pass mark, best score kept, resumable.

Spaced review: every graded lesson question gets an SM-2 card, and the daily review asks up to 15 cards that are due. A right answer moves a card once a day, so repeating a lesson the same day leaves the schedule alone; a miss always brings the card back tomorrow. Cards of questions that are no longer in the app are kept in the save and skipped.

Unfinished work: there is one resume point, for a lesson, a review or an exam. It is saved after every answer, pick, move and hint, so closing the app inside a multi-step question keeps the place (`src/utils/draft.js`). Starting something else while it holds progress asks first. A new version of the app installs in the background and reloads only on Home, never in the middle of a lesson, review or exam.

## Adding a module

1. Create `src/subject/data/modules/moduleNN_short_name.json` with `"id": "moduleNN"` matching a slot in `src/subject/data/curriculum.json`. The sample `module01_sample.json` shows every field in use.
2. Module `equations[]` (the reference sheet): `{ "id", "lesson", "name", "tex", "meaning", "diagram" }`, plus `derivedIn` (a step id) for an entry the learner derives. `meaning` is one line (`rules.meaningMax` characters); `diagram` is a key in `src/subject/diagrams/index.js`.
3. Lesson `hook`: `{ "image", "wonder", "relational" }`. The image is the story (`rules.hookMaxSentences` sentences at most). No `$math$`.
4. Lesson `deepDive`: `{ "sections": [{ "title", "body": [paragraphs] }], "reading": [{ "source", "where", "why", "url" }] }`. `where` names the chapter or section; `url` (https) is optional.
5. Step types:
   - `intuition` (plays as the picture card, then the explain card). Picture fields, no `$math$`: `title`, `doing` (what to try), `sim`, `geometry` `{ "see" }`. Explain fields: `what`, `measures`, `why`, `everyday` (required), optional `toy`, `equation`, `equationNote`, `names` (`[{ "term", "plain" }]`) and `sanity` (a list, required when there is an equation).
   - Graded questions: any type registered in `src/questions/` (today `drill` and `puzzle`, described in `src/questions/drill.js` and `src/questions/puzzle.js`).
   - A sanity check is `{ "kind": "limit" | "scaling", "ask", "answer" }`. The answer stays hidden until the learner taps.
6. Strategy coaching: a keypad drill needs a `plan` (when `rules.keypadNeedsPlan` is on): `find`, `known` (list), `pick` (at least three `{ "eq", "use", "why" }` with `use` true, false or `"alt"`; at least one true and one false) and `strategy` (at least two steps). Picks may only use entries from this lesson or earlier.
   - Derivation first: `plan.derive` `{ "prompt", "choices", "answer", "steps" (TeX lines), "result" (TeX), "explanation" }`.
   - Guided derivation (lessons): `plan.derive.moves`, at least two `{ "ask", "choices", "answer", "line", "move", "hint", "why" }`, where `move` is an id from `mathMoves.json`. Optional `plan.derive.start` and `plan.derive.goal` (TeX).
   - Number steps (lessons): `plan.numbers`, a list of `{ "ask", "answer", "unit", "line", "hint", "why" }` with optional `setup`, `move`, `accept`, `tolerance`, or `choices`. Stop one step short of the final answer.
   - Exam questions carry no moves or number steps.
7. Difficulty: `rules.ramp` sets the minimum derivation-first questions per lesson, module and exam for each phase.
8. Module `exam`: `{ "passMark", "minutes", "questions": [...] }` with at least `rules.moduleExamMin` questions. Each phase with written modules needs `src/subject/data/exams/phaseN.json` (`{ "id", "phase", "passMark", "minutes", "questions" }`) with at least `rules.phaseExamPerModule` questions per written module, each tagged `"module"`.
9. Every step id is unique across all modules (it is the spaced-repetition key). `<lessonId>-hook` and `<stepId>-math` are reserved. Never rename a graded id once it has shipped, or saved progress for it is lost.
10. Inline math goes between `$...$`; backslashes are doubled in JSON (`\\frac`).
11. Run `npm run check`, fix anything it lists, then `npm run build`.

## Adding a question type

Question formats are plug-ins, so a subject can add its own (flashcards, short written answers, put events in order, match pairs) without touching the lesson engine. They are part of the engine, so add one in the template and copy it into the app; apps that do not use it are not affected. A type is three pieces:

1. A rules file, `src/questions/<type>.js`, plain JavaScript (the content check loads it in Node):

   ```js
   export default {
     check(step, err, { simTypes }) {},   // content rules: call err('message') for each problem
     answerText(step) {},                 // the right answer as text (feedback and exam review)
     responseText(step, response) {},     // what the learner gave, as text (exam review)
     explanation: (step) => '',           // the line under the answer in the exam review
     needsPlan: (step) => false,          // true if rules.keypadNeedsPlan should require a "plan"
     sanityKinds: (step) => [],           // sanity check kinds the question provides on its own
     timed: false,                        // true earns the speed bonus for fast first-try answers
   }
   ```

2. A card component in `src/components/steps/` that shows the question and reports the answer. It gets `{ step, exam, onAnswer, onContinue, xpFor, getPausedMs, chipPrefix, note, aside, work }`. Call `onAnswer({ correct, seconds, response, xp })` once when the learner commits (use `xpFor({ correct, seconds, type })` for `xp`, or 0 in an exam), and `onContinue()` when they tap Continue after the feedback. In an exam (`exam: true`) lock the answer in and show no feedback. Build it from `StepFrame`, `StepChip`, `PrimaryButton` and `Feedback` in `StepFrame.jsx` so it matches the layout.

3. Two registry lines: the rules file in `src/questions/rules.js` and the card in `src/questions/index.js`.

Questions of the new type then get spaced review, re-queueing on a miss, the reference sheet, exams and the exam review with no other change. A question without a `plan` skips the strategy stages and goes straight to its card. For a subject without formulas, set `rules.keypadNeedsPlan`, `rules.questionsShowEquations` and `rules.equationsPerLesson` to fit.

## Simulations and diagrams

Simulations are plain JavaScript models in `src/subject/sims/`, registered in `src/subject/sims/index.js` (the shape is documented there). `SimCanvas` runs them with a fixed-timestep `requestAnimationFrame` loop outside React state and Pointer Events with `touch-action: none`, so dragging never scrolls the page. Shared canvas helpers are in `src/utils/draw.js`. The sample sims are `motion-graph`, `vector-add` and `projectile`.

Diagrams are small SVG components in `src/subject/diagrams/`, built from `src/components/diagrams/primitives.jsx` and registered in `src/subject/diagrams/index.js`.

## Deploying

- GitHub Pages: push to `main`. The workflow in `.github/workflows/deploy.yml` runs the content check, builds with `BASE_PATH=/<repo-name>/` and publishes. One-time setup: Settings, Pages, Source: GitHub Actions. Publishing needs a public repository on a free plan; while the repository is private the build still runs and the publish step is skipped.
- Vercel: import the repository; the defaults (Vite, `npm run build`, output `dist`) work as is.

The content check refuses to build a copy whose `id` is still `learning-app-template`, so two apps never share a save.

## Data and backups

All progress lives in IndexedDB on the device, in a database named after the config `id`. Export Save (.json) on the Progress tab writes a backup file (on iPhone it opens the Share sheet, choose Save to Files). Import Save (.json) restores it. Safari and the Home Screen app keep separate storage, so export from one and import into the other if you switch.

## Engine versions

The engine version is in `engine.json` and at the bottom of the Progress tab. `CHANGELOG.md` says what each version changed for the learner. Each app also has a version of its own in `package.json`, which the engine never changes.

Every engine change starts here, in the template: raise the version in `engine.json`, add a changelog entry with the same number and date (the content check compares the two), and merge it.

## Copying the engine into an app

Each subject app is its own copy, so an engine change does not spread by itself. With this repository and the app's repository side by side in one folder, and everything committed in both:

```bash
npm run engine:preview ../Learn-AI   # lists every file that would change, changes nothing
npm run engine:apply ../Learn-AI     # shows the same list, then copies
```

Then run `npm ci`, `npm run check` and `npm run build` in the app, and open a pull request there.

The copy never touches `src/subject/` or `public/`, and it keeps the app's own name, description and version in `package.json`. Files that only the app has are kept and listed. If someone edited an engine file inside the app, it stops and names the file, because copying would lose that edit: bring it into the template first.
