# Physics reps: how the pilot is built

The concept and the decisions behind it are in `physics-concept.md`. This file says where things are.

## Content
- `src/physics/sets/set01{a,b,c}.ts`: the 27 twins of Set 01 (problems 1–25, E1, E2), ids `p01-t01` … `p01-tE2`.
  Each twin keeps its sheet problem's wording and notation; only the numbers change (and the setting where a new
  number would be implausible: twin 8 is a generic waterfall, twin 21 a satellite whose period follows from its
  radius, twin 18/19 use other slope triangles than 3-4-5, twin 23 other positions of B than 3π/2).
- Parameters are drawn from declared ranges with a seeded RNG; a draw that repeats any of the sheet's own numbers
  is rejected (`sheetValues`). Every answer, slip and worked step is a function of the parameters.
- Sheet wording that was wrong or garbled was made correct, not copied: twin 15 asks for the nose's angle south
  of east, its wind is "south-westerly"; twin 17 adds a numeric part (e) so New numbers has something to change;
  twin 1 adds part (e) for the same reason.

## Engine
- `units.ts` SI units with prefixes, km/h, °, rad, rev, rpm; dimensions as exponent vectors.
- `expr.ts` tokenizer + recursive-descent parser + tree evaluator (no `eval`, no `Function`). Implicit
  multiplication (`2 g h`, `2gh`, `19.1 kN`), `^`/`**`, decimal comma, unicode (×, ·, ², √, Greek).
- `check.ts` units first, then tolerance (1 % default), then named slips (sign, factor 2, km/h, deg/rad, g dropped,
  g = 10, plus each twin's own). Expressions: equivalence at 16 random points; too few evaluable points or a 0.1 %
  near-miss is "could not verify", which never costs an attempt. Missing units and unreadable input cost nothing.
- Answer kinds: number+unit, vector/list (one box per component, the unit next to the box may be left out),
  expression, unit, one-tap choice, self-check with reveal (twins 3, 4, 15). No force checklist: Set 01 has no FBD part.
- `store.ts` / `progress.ts` physics progress under `learn-python:physics:v1`; included in the export file and
  restored by import; cleared by Reset. **Not synced** to Google (sync stays Python-only for now).

## Verification
- `npm run check:physics` (part of `npm run check`): every twin × 200 seeds: fresh numbers, finite answers in a
  plausible range, units parse, worked steps equal the answers, slips differ from the answer, the reference
  answer typed as text passes the checker, empty and 30 %-off answers fail; then `scripts/physics_ref.py`
  re-derives every answer with SymPy (solve/diff/integrate; RK4 for the drag law in twin 12) and compares.
- `npm test`: `tests/physics-answers.test.ts`, messy-but-right and wrong answers.
- `npm run e2e`: journey `physics` (390 px) plus overflow checks of all 27 twins at 360 and 430 px.
- `node scripts/physics-shots.ts [url]` writes screenshots to `shots/physics/` (not committed).
