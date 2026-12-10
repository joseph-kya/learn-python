# Python reps (learn-python)

Practice site for Programming 1 (AAU, chapters 1–5): 131 small exercises in the style of the UE task sheets and VO exams, checked in the browser by hidden tests with exact-output comparison, like CodeRunner. Python runs locally in Pyodide (no network, no backend).

## Run it

```bash
npm install          # also copies Pyodide into public/pyodide
npm run build        # runs npm run check first, then builds dist/
npm run preview      # http://localhost:4173/
```

`npm run dev` (http://localhost:5173/) for development.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run check` | type-checks, validates every `content/*.yaml` against the schema and the milestone counts, then runs every exercise's tests under CPython 3.13: each solution must pass, each starter must fail |
| `npm run build` | `check` + `vite build` |
| `npm run e2e` | the verification journeys (see `.claude/skills/verify-learn-python/SKILL.md`), evidence in `verify-artifacts/` |
| `node scripts/screenshots.ts <prefix>` | desktop screenshots into `docs/screenshots/` (needs `npm run preview`) |

## Where things are

- `docs/spec.md`, `docs/milestone-1.md`, `docs/course-map.md`: what to build and the exercise style guide. `docs/design.md`: visual system.
- `content/u*.yaml`: one unit per file (summary, examples, exercises with tests, hints, solution). Test shapes: `{in, out}` exact stdout (optional `pre`/`post` code for preset variables, optional `raises: "ValueError: msg"` when the program must end with that uncaught exception), `{expr, expect}` a value after the run (`expect` is a Python literal), `{assert}`, `{uses, forbid}` AST construct rules (incl. `try`, `try-else`, `finally`, `raise`, `except:ValueError`). `kind: quiz` exercises have `parts` (`choice`, `blank`, `output`).
- `src/harness/harness.py`: the judge, shared by the browser worker and `npm run check`.
- `src/py/`: Pyodide worker and the runner (5 s limit, Stop restarts the worker).
- `src/ui/`: pages (home, unit, exercise workbench, settings).

Progress is stored in `localStorage` (`learn-python:progress:v1`); Settings exports/imports it as JSON.
