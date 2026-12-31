/**
 * subject/config.js: everything that makes this app about one subject.
 *
 * The engine (src/components, src/utils, src/questions, scripts/) reads these values and never
 * names a subject itself. To make a new subject app, change this file and the other files in
 * src/subject/, plus the icons in public/. Leave the engine alone, so an engine improvement can
 * be copied from one subject app to another without touching its content.
 *
 * This file is plain data (no imports): the app, the build (vite.config.js) and the content
 * check (scripts/check-content.mjs) all read it.
 */
export default {
  /* ------------------------------------------------------------------ */
  /* Identity                                                            */
  /* ------------------------------------------------------------------ */

  // Storage key for progress on the device. Every app needs its own: all your GitHub Pages
  // apps live on the same site (<user>.github.io), so two apps with the same id would share
  // one save. Lowercase letters, digits and dashes. Never change it after you start studying.
  id: 'physics-mastery',

  name: 'Physics Mastery', // home screen title, install name and browser tab
  shortName: 'Physics', // label under the Home Screen icon (12 characters or fewer)
  description: 'Five-minute physics micro-lessons, from classical intuition to quantum frontiers. Works fully offline.',
  tagline: 'from classical intuition to quantum frontiers', // Path tab: "N modules in N phases, <tagline>"

  /* ------------------------------------------------------------------ */
  /* Look                                                                */
  /* ------------------------------------------------------------------ */

  theme: {
    // Status bar, splash screen and the install background. Matches the dark "ink" palette.
    background: '#0b1020',
    // One color per phase on the Path and Progress tabs (hex, used for rings and gradients).
    phaseColors: ['#22d3ee', '#a3e635', '#fbbf24', '#a78bfa', '#f472b6'],
    // The accent color for buttons, progress bars and the active tab is set in
    // src/subject/theme.css, where Tailwind can see it.
    // Optional: restyle the simulation canvas and the reference sheet diagrams. List only the
    // colors to change; the names and defaults are COLORS in src/utils/draw.js and C in
    // src/components/diagrams/primitives.jsx.
    // simColors: { cyan: '#22d3ee', text: '#e2e8f0' },
    // diagramColors: { cyan: '#22d3ee', text: '#94a3b8' },
  },

  /* ------------------------------------------------------------------ */
  /* Words on screen                                                     */
  /* ------------------------------------------------------------------ */

  labels: {
    // The reference sheet that grows with every finished lesson (the Σ button in a lesson).
    // For a subject without equations call it "Key ideas", "Rules", "Glossary" and so on.
    reference: {
      tab: 'Equations', // bottom tab label
      title: 'Equation sheet', // sheet heading
      item: 'equation', // one entry, lower case
      items: 'equations', // several entries, lower case
      pinned: 'Equations on screen', // panel shown under a question
      pickTitle: 'Pick your equations', // strategy step title
      buttonSymbol: 'Σ', // how the text refers to the header button
    },
    // The second reference tab: short refreshers that guided steps point to as hints
    // (src/subject/data/mathMoves.json). Set enabled to false to hide the tab.
    skills: {
      enabled: true,
      tab: 'Math moves',
      title: 'Math moves',
      subtitle: 'Algebra and calculus refreshers, with why each move is allowed',
      intro: 'The algebra and calculus moves that derivations use, each with what it is, why it is allowed and a small example. Inside a derivation, the hint button opens the one you need.',
      item: 'Math move',
    },
    // Field names shown when a module is opened on the Path tab (from src/subject/data/curriculum.json).
    module: {
      concepts: 'Core concepts',
      refresher: 'Math refresher',
      simulation: 'Touch simulation',
    },
    // Text for a "preview" module that opens early (a module with "preview": true).
    previewNote: 'Preview module: open early so you can try quantum mechanics now.',
  },

  /* ------------------------------------------------------------------ */
  /* Teaching styles                                                     */
  /* ------------------------------------------------------------------ */

  // Every lesson plays the same card sequence. The names and section titles are yours to set
  // per subject; the layout and order stay the same. The defaults follow the physics app:
  // a Carlo Rovelli style hook, a Newton Principia style picture first, Richard Feynman style
  // plain words, and Feynman sanity checks.
  teaching: {
    hook: {
      label: 'The Big Picture', // card 1: the story that opens the lesson
      wonder: 'What is strange here',
      relational: 'Relative to what?',
      begin: 'Begin',
    },
    picture: {
      label: 'Geometric Truth', // card 2: the simulation, before any symbols
      tryThis: 'Try this',
      locked: 'Move the simulation first',
      reveal: 'What does the picture show?',
      shows: 'What the picture shows',
    },
    explain: {
      label: 'What, How & Why', // card 3: plain words, then the equation
      toy: 'Toy model',
      what: 'What the operation is',
      measures: 'What we are measuring',
      why: 'Why we care',
      everyday: 'In everyday life',
      show: 'Show the equation',
      formula: 'The equation',
      names: 'Now it has a name',
    },
    sanity: {
      label: 'Feynman Sanity Check', // checks at the extremes and under scaling
      limit: 'Extreme limit',
      scaling: 'Scaling ratio',
      reveal: 'Guess first, then check',
    },
  },

  /* ------------------------------------------------------------------ */
  /* Content rules (npm run check, which runs before every build)        */
  /* ------------------------------------------------------------------ */

  rules: {
    // Minimum derivation-first questions ("plan.derive") per lesson, per module and per exam,
    // by phase id. Phases not listed use "default". Set all to 0 for a subject without derivations.
    ramp: {
      phase1: { lesson: 0, module: 1, exam: 2 },
      phase2: { lesson: 1, module: 2, exam: 3 },
      phase3: { lesson: 2, module: 4, exam: 4 },
      phase4: { lesson: 2, module: 4, exam: 4 },
      phase5: { lesson: 2, module: 4, exam: 5 },
      default: { lesson: 2, module: 4, exam: 5 },
    },
    moduleExamMin: 6, // questions in every end-of-module exam
    phaseExamPerModule: 3, // questions per written module in every end-of-phase exam
    equationsPerLesson: 1, // sheet entries every lesson adds (0 turns the rule off)
    questionsShowEquations: true, // every graded question lists sheet entries or has a plan
    keypadNeedsPlan: true, // every number-answer question has strategy coaching ("plan")
    firstStepSimulation: true, // every lesson opens on a simulation (picture before symbols)
    sanityKinds: ['limit', 'scaling'], // sanity check kinds every lesson's questions must include
    hookMaxSentences: 3, // the opening story stays short
    deepDive: { sections: 2, reading: 2 }, // minimum offline sections and chapter pointers per lesson
    meaningMax: 140, // characters in an equation's one-line meaning
    // Words the content may not use (whole words, any case). Titles and book names are exempt.
    bannedWords: [
      'delve', 'intricate', 'tapestry', 'pivotal', 'underscore', 'underscores', 'underscored', 'landscape',
      'foster', 'testament', 'enhance', 'enhances', 'enhanced', 'crucial', 'showcase', 'vibrant', 'realm',
      'seamless', 'seamlessly', 'robust', 'leverage', 'elevate', 'embark', 'unlock', 'unlocks', 'unlocked',
      'harness', 'meticulous', 'meticulously', 'garner', 'interplay', 'journey', 'game-changer',
    ],
    // Text the content may not contain (exact, case sensitive), with the reason shown on a match.
    bannedText: [{ text: 'ChemE', why: 'use an everyday application instead of a ChemE bridge' }],
  },
}
