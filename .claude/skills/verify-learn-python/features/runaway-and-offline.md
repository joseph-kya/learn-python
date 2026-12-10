# Runaway programs and offline use

An endless loop never freezes the page: Stop kills the worker and boots a fresh interpreter, and every Run/Check has a 5 s limit. Everything (app, CodeMirror, Pyodide, stdlib) is served locally, so the site works with the network off.

## Sub-features

- `stop` `#run` shows "Stop" while busy; clicking it prints "Stopped." in the output.
- `timeout` Check on an endless loop ends with "Stopped after 5 s: the program did not finish." and a hint about loop conditions.
- `recover` the next Run/Check works without reloading.
- `offline` zero non-local requests; Check works after `setOffline(true)`.

## How to get to it (user POV)

- Any exercise; `u4-ex23` ("It never stops") has an endless-loop starter on purpose.

## Driving it with e2e.ts

Preconditions: Python ready.

- **Stop.** On `#/e/u4-ex23` click `#run`; wait for `#run` text "Stop"; click it; `.output pre` has "Stopped.".
- **Timeout.** Wait for ready, click `#check`; within ~6 s `.verdict.fail` includes "Stopped after 5 s".
- **Recover.** Insert the fixed loop (`i += 1`), Check → `.verdict.pass`.
- **Offline.** New context that aborts every non-127.0.0.1 request and records it; load `#/e/u2-ex04`, wait ready, `setOffline(true)`, solve → pass. `offline-external-requests.json` is `[]`.
- **Proof.** `endless-loop--running-endless.png`, `endless-loop--timeout.png`, `offline-pass.png`.

## Gotchas

- After Stop or a timeout the worker reboots (~1 s); wait for `data-state="ready"` before the next action.
- There is no service worker: "offline" means no external network is ever needed; the local server must still be running.
