# Units and examples

The home page lists eight units with progress; a unit page shows a short explanation, editable examples that run in place, and the exercise list grouped by kind.

## Sub-features

- `home-list` eight unit rows with solved counts and a strip of exercise states.
- `continue` the card on home jumps to the last exercise (Enter works too).
- `unit-read` explanation paragraphs and the VO note reference.
- `example-run` an example's Run button executes its (editable) code and shows output.

## How to get to it (user POV)

- Open `#/`, choose a unit row.
- From an exercise, the crumb "Unit N" goes back to the unit.

## Driving it with e2e.ts

Preconditions: Python ready.

- **Open unit.** Click `a.unit-row:has-text("A first contact with Python")`. `.unit-head h1` reads the unit title; `.summary p` count ≥ 2.
- **Run an example.** Click the first `.example` `button:has-text('Run')`. `.example .output pre` contains `Rover is ready` and `10:45:30`.
- **Proof.** `open-unit--home.png`, `open-unit--unit-example-run.png`.

## Gotchas

- The home band is a mesh gradient by default; Settings → Home background → Plain turns it off (screenshots differ).
- Example buttons become "Stop" while running; a second click stops the program.
