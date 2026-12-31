# Notes for Claude

This repository is a subject learning app built from MFMain1/Learning-App-Template (an offline iPhone PWA: Vite, React, Tailwind, vite-plugin-pwa, idb-keyval, lucide-react, KaTeX). Read `src/subject/BRIEF.md` first: the subject's goal, teaching voices, decisions and curriculum status. README.md documents the architecture and the lesson JSON. NEW_SUBJECT.md is the setup checklist for a new subject.

## Where things go

- Subject content and settings live only in `src/subject/` (BRIEF.md, config.js, theme.css, icons.js, sims/, diagrams/, data/) and the icons in `public/`. Change these freely for the subject.
- Everything else is the engine, shared by every subject app. Do not put subject words, colors or content in it; read them from `src/utils/subject.js` instead. Engine changes start in MFMain1/Learning-App-Template and reach the apps with its copy command (README, "Copying the engine into an app"), so do not edit engine files inside an app. If a fix has to start in an app, say so in the pull request and bring it into the template before any other engine work.
- Every engine change raises the version in `engine.json` and adds a `CHANGELOG.md` entry that says what changed for the learner. A new config option needs a default that leaves existing apps as they are.
- New question formats are plug-ins in `src/questions/` (README, "Adding a question type"). The lesson and exam players do not change for a new format. Like any engine change, a new format starts in the template.

## Rules

- Run `npm run check` until it passes, then `npm run build`, before every pull request. The check enforces the lesson design and the rules in `config.rules`.
- Never change `config.id` once the app is in use (it names the on-device database), and never rename a graded question id that has shipped (it is the spaced-review key).
- Writing in lessons and docs: American English, no em dashes or double hyphens, none of the banned words in `config.rules.bannedWords`, dates written ddMonyyyy (for example 08Dec2026). Every lesson gets an everyday example and a deep dive with specific chapter pointers; never invent a source, chapter or fact.
- Numbers in questions are built for mental math.
- A pull request that adds a module or settles a subject decision also updates `src/subject/BRIEF.md`. These repositories are public: keep personal and employer details out of every file.
- If the shape of the save changes, raise `SCHEMA_VERSION` in `src/utils/storage.js`, write the migration, and test it with a save made by the version that is live. An older version refuses a newer save, so never ship that together with a layout move.
- When giving the learner terminal, Git or deployment steps, explain each step plainly.

## Deploying

Work on a branch, open a pull request, and let the learner merge it. Every push to `main` runs `.github/workflows/deploy.yml`, which builds with `BASE_PATH=/<repo-name>/` and publishes to GitHub Pages (Settings, Pages, Source: GitHub Actions; a public repository on a free plan).
