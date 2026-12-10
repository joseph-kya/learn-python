# Hints and the solution gate

Hints open one at a time; the reference solution unlocks only after 3 checks and every hint, or after a confirmed "Give up".

## Sub-features

- `hint-one-by-one` "Show a hint" / `h` reveals the next hint; the button disappears after the last.
- `gate` "Solution opens after 3 checks and every hint: …" with live counts; `#show-solution` appears when both are met.
- `give-up` `#give-up` opens a confirm sheet; confirming shows `#solution`.

## How to get to it (user POV)

- Task pane (left on desktop), below the prompt.

## Driving it with e2e.ts

Preconditions: fresh `u3-ex05` and `u3-ex06`.

- **Hints.** Click `#hint` → one `.hint`; click the page background, press `h` → two `.hint`; `#hint` gone.
- **Unlock.** Click `#check` three times (starter fails) → `#show-solution` appears; click it → `#solution` contains `total // 60`.
- **Give up.** On `u3-ex06` click `#give-up` → `dialog[open]`; click `dialog button[value="ok"]` → `#solution`.
- **Proof.** `hints-solution--solution-unlocked.png`, `hints-solution--give-up-dialog.png`.

## Gotchas

- `h` only works when focus is outside the editor/inputs; press `Escape` in the editor first.
