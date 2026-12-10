---
name: verify-learn-python
description: Drive the learn-python ("Python reps") web app in a real Chromium like a user (open a unit, solve an exercise, wrong-answer diff, hints and solution gate, progress persistence and export/import, stopping an endless loop, offline load, exam-style quiz) and capture screenshot/JSON evidence. Use after any change to src/, content/ or the harness, before claiming a feature works.
---

# Verify learn-python

The app is a static Vite + TypeScript site. Python runs in Pyodide inside a Web Worker (`src/py/worker.ts`); tests are judged by `src/harness/harness.py`. There is no backend: state is `localStorage` key `learn-python:progress:v1`. The surface is the browser UI; the only other surface is `npm run check` (CPython content check), which is not a user path.

## Launch

One command does build → own server → journeys → teardown:

```bash
node .claude/skills/verify-learn-python/scripts/e2e.ts              # full: npm run build (incl. npm run check) first
node .claude/skills/verify-learn-python/scripts/e2e.ts --no-build   # reuse dist/
node .claude/skills/verify-learn-python/scripts/e2e.ts --only solve-exercise,offline
node .claude/skills/verify-learn-python/scripts/e2e.ts --no-build --keep --port 4400   # leave the server up for manual driving
```

- It starts `vite preview --strictPort --host 127.0.0.1` on the first free port from 4317 up (or `--port`). Other local apps use nearby ports (4317, 4318 belonged to other projects when this skill was written): never reuse a port you did not open.
- Ready means usable, not just "port answers": every journey waits for `.py-status[data-state="ready"]` (the top bar says "Python ready"), which means Pyodide booted in the worker. Cold boot takes ~1–2 s.
- Each run uses a fresh browser context, so `localStorage` starts empty. Journeys share that context in order (progress-persists relies on solve-exercise and hints-solution having run before it).
- Teardown: the script kills only the child process it spawned. With `--keep`, stop it yourself: `kill <pid of the vite preview on your --port>` (find it with `lsof -nP -iTCP:<port> -sTCP:LISTEN`), never `pkill node`/`pkill vite`.

## Doctor

```bash
node .claude/skills/verify-learn-python/scripts/e2e.ts doctor --port <port>
```

Read-only. Checks `dist/` holds the app and the self-hosted Pyodide (`dist/pyodide/pyodide.asm.wasm`, `python_stdlib.zip`, `pyodide.mjs`), that the server on the port serves `<title>Python reps</title>`, and that the wasm is reachable. Before launching, the script runs the same checks and refuses a port it doesn't own. If Pyodide files are missing, `npm install` re-runs `scripts/copy-pyodide.ts` (postinstall).

## Drive

Harness: Playwright (`playwright` is a devDependency; Chromium via `npx playwright install chromium`). Stable handles:

| What | Handle |
| --- | --- |
| Python ready | `.py-status[data-state="ready"]` |
| Routes | `#/` home, `#/u/<unitId>` (u1, u2, u3, u4, u5a, u5b, u5c, u6, u7, u8, u9), `#/e/<exerciseId>` (e.g. `u2-ex04`), `#/settings` |
| Unit rows on home | `a.unit-row` (text = unit title) |
| Exercise list on a unit | `a.ex-row` with `.is-solved` / `.is-tried` / `.is-todo` |
| Editor | `.editor-pane .cm-content` (CodeMirror; focus it, `Meta+A`, then `keyboard.insertText`) |
| Buttons | `#check` (turns into "Next exercise" once solved), `#run` (turns into "Stop" while busy), `#hint`, `#give-up`, `#show-solution` |
| Input box for Run | `#stdin` |
| Results | `.verdict.pass` / `.verdict.fail`, `.ledger > li` (failed rows `.is-bad`, first one `details[open]`), diff marks `mark.e` (expected) / `mark.d` (yours), `.detail` plain-words message |
| Run output | `.output pre`, errors `.output .trace` |
| Solved state | `.solved-badge` next to the title |
| Quiz parts | `#q0`, `#q1`, … (input, select or textarea); choices are checkboxes/radios named `q<i>` |
| Dialogs | `dialog[open]`, confirm `dialog button[value="ok"]` |
| Keyboard | in the editor `Meta+Enter` check / next, `Meta+Shift+Enter` run, `Escape` leaves; outside: `n`, `p`, `h`, `r`, `e` |

## Evidence

Each run writes `verify-artifacts/<ISO-time>/` at the repo root (gitignored): one PNG per journey step (`<journey>--<step>.png`, `<journey>--FAILED.png` on failure), `report.json` (pass/fail, timings, notes, page errors), `localStorage.json` (the stored progress after reload), `export.json` (the downloaded progress file) and `offline-external-requests.json` (must be `[]`). Teardown never deletes this folder. Proofs go through the real UI: clicks and keys, downloads and file uploads, never `store.*` calls or injected state.

## Cleanup

The script stops its own server and closes the browser. Delete old `verify-artifacts/*` runs only when asked. If a run crashed mid-way, find the leftover by port (`lsof`) and kill that PID only.

## Feature map

See `features/README.md`. Journeys in the script map 1:1 to those files.
