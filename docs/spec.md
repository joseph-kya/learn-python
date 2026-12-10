# Spec: learn-python

## Learner
Joseph, 1st semester BSc Robotics & AI, AAU Klagenfurt, Programming 1 (VO + UE, Python). Knows the theory from the VO notes but writes too little code. Wants to write a lot of code quickly and get instant, honest feedback. Uses it on his Mac in Chrome or Arc, sometimes on a phone-sized window.

## Core loop
1. Pick a unit (VO chapter order, see `course-map.md`).
2. Read a short explanation (a few paragraphs, in plain words, pointing to the matching VO note).
3. Run 2–4 examples in place and change them.
4. Do many small exercises in the in-browser editor. **Run** executes the code; **Check** runs hidden tests.
5. A failed test says what went wrong in plain words: the input, the expected value, what you got, and any traceback, shortened to the learner's own lines.
6. Hints open one at a time. The reference solution unlocks only after 3 checked attempts **and** all hints opened (or a deliberate "give up" with confirmation).
7. Progress (solved, attempts, hints used, last code) is saved in `localStorage`, with export/import as a JSON file so it survives a browser reset.

## Pages
- **Home:** units with progress bars, "continue where I stopped".
- **Unit:** explanation, examples, exercise list grouped by kind and difficulty.
- **Exercise:** prompt, editor, Run / Check / Hint / Reset, test results, output pane, stdin box when the task reads input.
- **Review:** exercises failed before or solved with the solution, mixed for spaced practice.
- **Settings:** export/import progress, reset, theme, font size.

## Data model
One TypeScript or YAML file per unit in `content/`, checked by a schema at build time.

```ts
Unit     { id, number, title, vaultRef, summary, examples: Example[], exercises: Exercise[] }
Example  { title, code, note? }
Exercise {
  id: string            // "u4-ex07", stable forever (progress keys on it)
  kind: "drill" | "predict-output" | "fix-the-bug" | "mini-project"
  difficulty: 1 | 2 | 3
  prompt: string        // markdown
  starter: string
  tests: Test[]         // hidden
  hints: string[]       // 1–3, from nudge to near-answer
  solution: string      // reference solution
  concepts: string[]    // e.g. ["for", "range"], for review and coverage
}
Test = { kind: "call", expr: string, expect: unknown, msg: string }        // call a function
     | { kind: "io", stdin: string, stdout: string, msg: string }           // CodeRunner style, exact output
     | { kind: "assert", code: string, msg: string }                         // free-form checks (classes, mutation)
```
`predict-output` exercises compare the learner's typed answer with the real output of `solution`. The `io` kind matters: the UE grades in CodeRunner on exact stdout, so the site should train that habit.

## Build-time check
`npm run check` starts CPython (same minor version as the bundled Pyodide), runs every exercise's tests against its `solution`, and also confirms that `starter` **fails** at least one test (so no exercise is solved from the start). Any mismatch fails the build. It runs before `npm run build`.

## Exercise ramp per unit
About 60 % drills (one concept, 3–8 lines), 15 % predict-output, 15 % fix-the-bug, then 1–3 harder tasks that combine the unit with earlier ones. Difficulty rises within the unit. Mini projects start at chapter 7 (classes): multi-step tasks with several test groups, robotics/AI flavour, e.g. a grid robot that follows commands, a sensor-reading filter, an occupancy-grid class, a battery/state class with invariants, a tiny perceptron with lists, a line-following state machine, grayscale image steps that are **not** the merit-point riddles.

## Content rules
Exercises are written fresh, grounded in the VO notes, in the lecturer's conventions (PEP 8 names, type hints where they help, private `__attrs` in classes). No copying of graded material, quiz questions or merit-point riddles. No invented course facts (dates, grading). Reference docs: docs.python.org.

## Stack
- **Vite + TypeScript, no framework at first.** A few pages and one editor do not need React; plain TS keeps the build small and fast. Can add Preact later if state gets messy.
- **CodeMirror 6** for the editor: light, good on mobile, Python mode, accessible.
- **Pyodide**, self-hosted under `public/pyodide/` so it works offline; runs in a **Web Worker** so an endless loop can be stopped (terminate and restart the worker, with a time limit per run).
- **No backend, no accounts.** Static files served by `vite preview` on localhost. Progress in `localStorage`.
- Tests are run by a small Python harness inside the worker; the same harness runs under CPython for the build check.

## UI and access
Mobile-first, designed at 390 px wide first, then wider. Touch targets at least 44 × 44 px. Honour `prefers-reduced-motion` and `prefers-color-scheme`. Keyboard-only use works (Ctrl/Cmd+Enter runs, Esc leaves the editor). Test results announced via `aria-live`. Colour is never the only signal (pass/fail also has an icon and text). Tested in Chrome and Arc.

## Out of scope
Backend, login, sync between devices, AI tutor, grading or exam simulation with real exam questions, `tkinter`/`Graph.py` graphics (maybe a canvas shim later), packages beyond the standard library and Pillow, other courses.
