# learn-python verification map

Recipes for the user-facing behaviour of Python reps. Read this index, then the feature file, then drive with `scripts/e2e.ts` (each feature names its journey id for `--only`).

## Baseline preconditions

- `dist/` built by `npm run build` (this also runs `npm run check`).
- A server started by this run (`e2e.ts` does it) on a free port; empty `localStorage` (fresh context).
- `.py-status[data-state="ready"]` before any Run or Check.

## Driving conventions

- Exercise ids are stable (`u2-ex04`); go there by route instead of clicking through the list unless the list itself is under test.
- Type code with `Meta+A` + `keyboard.insertText` (typing char by char triggers auto-closing brackets).
- Desktop viewport 1440×900 is the reference; narrow screens only need to not break.

## Proof and skip reporting

- Capture the action and the resulting state (verdict, ledger, stored JSON), not only the last screen.
- If a journey cannot reach its precondition, report the failure and why; never weaken the assertion.

## Features

- [Units and examples](./units-and-examples.md) (`open-unit`)
- [Check an exercise](./check-exercise.md) (`solve-exercise`, `exception`, `quiz`)
- [Hints and the solution gate](./hints-and-solution.md) (`hints-solution`)
- [Progress](./progress.md) (`progress-persists`)
- [Runaway programs and offline use](./runaway-and-offline.md) (`endless-loop`, `offline`)
