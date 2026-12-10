# Physics reps: how the course is built

The concept and the decisions behind it are in `physics-concept.md`. This file says where things are.

## Content
- `src/physics/sets/set00.ts`: the 12 twins of Set 00 (problems 1–12), ids `p00-t01` … `p00-t12`, listed first as Sheet 0 (`#/p/sheet0`, "Vectors, SI, Centre of Mass"). All 12 are auto-checked.
- `src/physics/sets/set01{a,b,c}.ts`: the 27 twins of Set 01 (problems 1–25, E1, E2), ids `p01-t01` … `p01-tE2`, Sheet 1 (`#/p/sheet1`, "Kinematics").
- Each twin keeps its sheet problem's wording and notation; only the numbers change (and the setting where a new number would be implausible: Set 00 twin 4 varies the celestial body instead of the Moon; Set 01 twin 8 is a generic waterfall, twin 21 a satellite whose period follows from its radius, twin 18/19 use other slope triangles than 3-4-5, twin 23 other positions of B than 3π/2).
- Parameters are drawn from declared ranges with a seeded RNG; a draw that repeats any of the sheet's own numbers is rejected (`sheetValues` / `valid`). Every answer, slip and worked step is a function of the parameters.
- Minimal wording/structure adjustments where a sheet problem is fixed, purely symbolic, or dimensionally inconsistent:
  - Set 00 / 1 (`p00-t01`): varies the two physical quantities across Physics 1 quantities (energy, power, momentum, frequency, torque, spring constant, force, density) and shuffles the four options per seed (excluding the sheet's exact force/pressure questions) so New numbers changes both questions and correct positions.
  - Set 00 / 3 (`p00-t03`): draws four distinct formulas with distinct dimensions from a 12-formula Physics 1 pool (excluding the sheet's four formulas v, a, F, T) so New numbers varies the dimensional analysis.
  - Set 00 / 4 (`p00-t04`): varies the celestial body (Mars, Mercury, Io, Ganymede, Titan, Europa, Pluto) rather than the Moon so local gravity varies plausibly without repeating the sheet's numbers.
  - Set 00 / 5g (`p00-t05`): the sheet's printed answer writes m³ for $|S_6 \cdot (S_2 \times S_4)|$ even though $S_6 = S_2 \times S_1$ is in m² (giving m⁴ dimensionally); the twin asks for the plain numerical value and explains the dimensional quirk in the axis note and worked solution.
  - Set 00 / 8 (`p00-t08`): varies the origin offset in all three coordinate systems (a: along the rod, b: to the right of the rod, c: to the left, excluding 3L/2) so New numbers changes the symbolic shifts and never repeats the sheet's `(L/2, 0), (0, 0), (2L, 0)`, and asks for `y_CM` in part (d).
  - Set 00 / 11 (`p00-t11`): keeps the exact symbolic integration of the triangular plate (`ȳ = h/3`) and adds numeric part (b) with seeded `b`, `h`, and area density `σ` (same convention as Set 01 twins 1 and 17) so New numbers always gives fresh values to compute.
  - Set 00 / 12 (`p00-t12`): parameterizes the parabolic arc as $x = k y^2$ over $0 \le y \le H$ ($k \ne 1, H \ne 1$) instead of fixed $x = y^2$ on $[0, 1]$ so New numbers generates fresh parabolic arcs.
  - Set 01 / 15: asks for the nose's angle south of east, its wind is "south-westerly"; Set 01 / 1 and 17 add a final numeric part (e) so New numbers has something to change.

## Engine
- `units.ts` SI units with prefixes, km/h, °, rad, rev, rpm, bar, atm, `%`; dimensions as exponent vectors.
- `expr.ts` tokenizer + recursive-descent parser + tree evaluator (no `eval`, no `Function`). Implicit multiplication (`2 g h`, `2gh`, `19.1 kN`, `2L/3`), compact unit powers (`kg/m3`, `m/s2`, `g/cm3`), `^`/`**`, decimal comma, unicode (×, ·, ², √, Greek).
- `check.ts` units first, optional `requireSI` (rejects unconverted non-SI units on unit-conversion problems), tolerance (1 % default), named slips (sign, factor 2, factor 10³, km/h, deg/rad, g dropped, g = 10, plus each twin's own). Vector parts accept either separate component boxes or a single tuple like `(2, -1, 3) m`. Choice parts support per-option `reasons`. Expressions: equivalence at 16 random points (including identically-zero expressions); too few evaluable points or a 0.1 % near-miss is "could not verify", which never costs an attempt. Missing units and unreadable input cost nothing.
- Answer kinds: number+unit, vector/list (one box per component, the unit next to the box may be left out), expression, unit (static or seeded), one-tap choice (with shuffled options and wrong-choice reasons), self-check with reveal (Set 01 twins 3, 4, 15). No force checklist yet.
- `store.ts` / `progress.ts` physics progress under `learn-python:physics:v1`; included in the export file and restored by import; cleared by Reset. **Not synced** to Google (sync stays Python-only for now).

## Verification
- `npm run check:physics` (part of `npm run check`): every twin (39 across Sheet 0 and Sheet 1) × 200 seeds: fresh numbers, finite answers in a plausible range, units parse, worked steps equal the answers, slips differ from the answer, the reference answer typed as text passes the checker, empty and 30 %-off / wrong answers fail; then `scripts/physics_ref.py` re-derives every answer with SymPy (unit monomials, matrix dot/cross/triple products, solve/diff/integrate; RK4 for the drag law in Set 01 twin 12) and compares.
- `npm test`: `tests/physics-answers.test.ts`, messy-but-right and wrong answers (including density, compact powers, SI-required conversions, `%`, tuple vectors, symbolic CoM, choice reasons, and dynamic unit parts).
- `npm run e2e`: journey `physics` (390 px, covering both Sheet 0 and Sheet 1) plus overflow checks of Sheet 0 and all 39 twins at 360 and 430 px.
- `node scripts/physics-shots.ts [url]` writes screenshots to `shots/physics/` (not committed).
