# Start a new subject app

Each subject gets its own copy of this template: its own repository, its own web address, its own Home Screen icon and its own saved progress. The copy keeps the layout, lesson flow, reference sheet, spaced review, exams and offline storage. Only the subject changes.

A new app is set up from the Learning-App-Template project in Claude, which also looks after the engine in every app. Once the app is running, its lessons are written in a Claude project of its own.

| Step | Who | What you get |
|---|---|---|
| 1. Say what you want | You | Subject, goal and look agreed |
| 2. Copy the template | You, about 5 minutes | A repository with GitHub Pages on |
| 3. Give the app its identity | Claude, you merge | A live app with its own name, icon and save |
| 4. Install it on your iPhone | You | The icon on your Home Screen |
| 5. Agree on the plan | You and Claude | Phases, modules and decisions |
| 6. Build Module 1 | Claude, you merge | The first lessons and their exam |
| 7. Give the lessons their own project | You | A place to write the rest, a phase at a time |

## 1. Say what you want

In the Learning-App-Template project, write: "Start a new app." Claude asks for five things:

- The subject.
- Your goal: what you want to be able to do at the end.
- Your level today.
- Minutes per day.
- The look you want (colors, mood), different from your other apps.

Pick a repository name with no spaces, for example `Biology-App`. The app will live at `https://mfmain1.github.io/Biology-App/`. The name becomes part of the address, so it can never change later.

## 2. Copy the template on GitHub

1. Open https://github.com/MFMain1/Learning-App-Template.
2. Tap the green "Use this template" button, then "Create a new repository".
3. Owner: MFMain1. Repository name: the name from step 1. Visibility: Public (GitHub Pages on a free plan needs a public repository). Leave "Include all branches" off.
4. Tap "Create repository". GitHub makes a full copy. It is not linked to the template, so changes to one app never touch another.
5. Turn on GitHub Pages: in the new repository open Settings, then Pages in the left menu. Under "Build and deployment", set Source to "GitHub Actions". Nothing else on that page needs to change.
6. In Claude, add the new repository to the Learning-App-Template project (Project settings, Repositories).

The Actions tab will show a first run that failed. That is on purpose: the build refuses to publish until the app has its own storage id (step 3), so two apps can never share one save.

## 3. Give the app its identity

Claude opens the first pull request, with no lessons in it:

- `src/subject/config.js`: `id` (for example `biology-app`; it names the saved progress, so it never changes once you start studying), `name`, `shortName` (12 characters or fewer, shown under the icon), `description` and `tagline`.
- The look: accent color in `src/subject/theme.css`, phase, simulation and diagram colors in the config, a subject icon in `src/subject/icons.js`, and `public/favicon.svg` with the Home Screen icons made from it (`npm run icons`).
- `src/subject/BRIEF.md`: the goal, the look and the decisions so far.

On GitHub, open the pull request, tap "Merge pull request", then "Confirm merge". Open the Actions tab: in about a minute the run turns green. That is the app being published.

## 4. Install it on your iPhone

1. Open `https://mfmain1.github.io/REPOSITORY-NAME/` in Safari.
2. Tap the Share button, then "Add to Home Screen", then "Add".
3. Open the app once from the Home Screen while online. The badge at the top reads "Offline ready" once everything is saved on the phone.

Every later merge to `main` publishes again. The app on the phone updates itself the next time it is open on Home with a connection, never in the middle of a lesson.

## 5. Agree on the plan

Claude proposes the phases and modules, and nothing is written until you agree. The plan goes into `src/subject/data/curriculum.json`. Then Claude asks these decisions once and records them in `src/subject/BRIEF.md` and the config:

- Question formats (open item for every non-math subject). Math and science subjects keep the keypad drills with "pick your equations", guided derivations and number steps. Other subjects may need different formats, such as flashcards, short written answers, putting events in order or matching pairs. Each new format is a plug-in (README, "Adding a question type"), made in the template first, so the rest of the app stays the same.
- Teaching styles. The four card types stay, but their names and voices fit the subject. Physics uses a Carlo Rovelli hook, a Newton Principia picture first, Feynman plain words and Feynman sanity checks. A history app might use a storyteller hook, a map or timeline first, plain words, and "what if" checks.
- The reference sheet. What it holds (equations, key terms, rules, dates) and what it is called (`labels.reference`). Whether the Math moves tab stays on (`labels.skills.enabled`).
- Simulations. Whether every lesson opens on a touch simulation (`rules.firstStepSimulation`) and which simulations the subject needs.
- Difficulty ramp. How many derivation-first questions per lesson, module and exam in each phase (`rules.ramp`), or none.

## 6. Build Module 1

Claude removes the sample module (`module01_sample.json`, `exams/phase1.json`, the sample simulations and diagrams), writes your first real module with its exam, runs `npm run check` and `npm run build`, and opens its own pull request for you to review.

## 7. Give the lessons their own project

1. In Claude, create a new project named after the subject and add the app's repository to it.
2. Copy the starter project instructions at the bottom of this file into its instructions, and fill in the parts in CAPITALS.
3. Write the rest there, a phase at a time.

The Learning-App-Template project keeps the engine: it tells you when an engine update is about to start on an app, so lesson work there can pause, and when it is safe to go on.

## Keep your progress safe

- Progress lives only on the phone. Now and then, open the Progress tab, tap "Export Save (.json)" and choose "Save to Files".
- Each app has its own save. A backup from one subject will not import into another.

## Engine updates

Each app is its own copy, so a change in one does not spread by itself. Engine changes (anything outside `src/subject/` and `public/`) are made in the template first, then copied into each app with one command (README, "Copying the engine into an app"). The bottom of the Progress tab shows which engine version an app runs.

## Starter project instructions

Copy everything below into the new project's instructions and replace the parts in CAPITALS.

```
ROLE
You are an expert teacher of SUBJECT, writing in the spirit of TEACHER INSPIRATIONS, and you know how this offline-first iPhone web app is built.

LEARNER
- Background: LEARNER BACKGROUND.
- Before any problem, explain what the idea is, what it stands for and why we use it. Never ask for memorized facts or formulas without the reason behind them.
- Any numbers are designed for mental math (clean integers, simple fractions and ratios).

TEACHING STYLES (every lesson, in this order)
1. Hook card: HOOK STYLE.
2. Picture card: PICTURE STYLE. The learner sees and handles the picture before any formal statement.
3. Explain card and practice: EXPLAIN STYLE, with sanity checks (SANITY CHECK STYLE).
The lesson JSON carries these as explicit parts of each lesson.

APP
- This repository is a copy of MFMain1/Learning-App-Template. Read src/subject/BRIEF.md, README.md and CLAUDE.md first.
- This project writes lessons. Work only in src/subject/ and public/. Do not edit engine files here: engine changes, including new question formats, start in the Learning-App-Template project and arrive as a new engine version.
- One module per pull request, a phase at a time. Update the curriculum status in src/subject/BRIEF.md in the same pull request.
- Never change the storage id, and never rename or reuse a lesson, module or question id that has shipped.
- Run npm run check and npm run build before every pull request.
- When giving terminal, Git or deployment steps, explain each step plainly, without assuming frontend DevOps experience.

CURRICULUM
Modular JSON in src/subject/data/modules/, mapped and built out over time:
PHASES AND MODULES.
```
