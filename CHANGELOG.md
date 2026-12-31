# Engine changelog

The engine is everything outside `src/subject/` and `public/`. Its version is in `engine.json`, it shows at the bottom of the Progress tab, and it is separate from each app's own version in `package.json`.

How the number moves: the last part goes up for a fix, the middle part for something new, and the first part when the save changes shape or an app needs a change by hand to take the update.

## 1.4.1 · 31Dec2026

- Docs only, nothing changes on screen: how to start a new app from the Learning-App-Template project, the subject brief (`src/subject/BRIEF.md`), and the rule for changing the save.

## 1.4.0 · 31Dec2026

- The whole number keypad stays on screen while you answer, on a 6.1-inch iPhone and smaller. The problem scrolls above it.
- Check is the bottom right key of the keypad. Clear is the small x next to the number.
- "Your work" takes less height while the keypad is open, so the question stays in view.

## 1.3.0 · 31Dec2026

- Home shows the right day when the app was left open overnight: the date, the streak and the reviews that are due.
- Repeating a lesson on the same day no longer pushes its reviews further out. A right answer counts once a day; a miss always brings the question back tomorrow.
- Review cards of questions that are no longer in the app stay in the save but no longer count as due or block the daily review.

## 1.2.0 · 31Dec2026

- Starting a lesson, review or exam while another one is unfinished now asks first, with a button to resume the unfinished one.
- A new version of the app no longer reloads the screen during a lesson, review or exam. It waits until you are back on Home.
- Closing the app inside a multi-step question keeps your place: picks, derivation moves, number steps and hints. This works in exams too.
- A review left unfinished overnight carries on the next day instead of starting over.
- The save keeps its shape, so an older version of the app still opens it.

## 1.1.0 · 31Dec2026

- Simulation and diagram colors can be set per app in the config (`theme.simColors`, `theme.diagramColors`). Apps that leave them out look the same as before.
- Content check messages use the app's own card names.
- The engine has a version number, this changelog, and a command that copies it into an app (`npm run engine:preview`, `npm run engine:apply`).
- The Progress tab shows the engine version.

## 1.0.0 · 08Dec2026

- First engine, taken out of Physics Mastery: lessons, guided questions, spaced review, exams, reference sheet, backups and offline use, with the subject in one folder.
