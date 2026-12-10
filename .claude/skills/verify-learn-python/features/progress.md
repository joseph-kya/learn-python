# Progress

Solved state, attempts, hints used and the last code are saved in `localStorage` and survive a reload; Settings exports them to a JSON file and imports them back.

## Sub-features

- `persist` reload keeps solved rows tinted, counts, Solved badge and the editor code.
- `export` Settings → Export → "Download file" saves `learn-python-progress-<date>.json`.
- `reset` "Reset progress" with confirmation clears it.
- `import` "Choose file" + confirmation restores it ("Imported N exercise records.").

## How to get to it (user POV)

- Gear icon top right → Settings.

## Driving it with e2e.ts

Preconditions: `solve-exercise` and `hints-solution` ran in the same context.

- **Reload.** `#/u/u2`, reload. `localStorage["learn-python:progress:v1"].exercises["u2-ex04"].solved === true`; `a.ex-row.is-solved:has-text("Greet the operator")`; `.aside-count` starts with `1 of`.
- **Code restored.** `#/e/u2-ex04` editor contains `"Hello, "`.
- **Export → reset → import.** Download via `button:has-text("Download file")`; reset (`dialog button[value="ok"]`, wait for "Progress reset."); `setInputFiles("#import-file", file)`, confirm; `.notice` "Imported"; stored `u2-ex04` solved again.
- **Proof.** `localStorage.json`, `export.json`, `progress-persists--unit-after-reload.png`, `progress-persists--settings-after-import.png`.

## Gotchas

- Confirm dialogs resolve asynchronously: wait for the notice before reading storage.
