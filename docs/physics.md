# Physics reps: how the course is built

The concept and the decisions behind it are in `physics-concept.md`. This file says where things are.

## Content
- `src/physics/sets/set00.ts`: the 12 twins of Set 00 (problems 1–12), ids `p00-t01` … `p00-t12`, listed first as Sheet 0 (`#/p/sheet0`, "Vectors, SI, Centre of Mass"). All 12 are auto-checked.
- `src/physics/sets/set01{a,b,c}.ts`: the 27 twins of Set 01 (problems 1–25, E1, E2), ids `p01-t01` … `p01-tE2`, Sheet 1 (`#/p/sheet1`, "Kinematics").
- `src/physics/sets/set02{a,b}.ts`: the 15 twins of Set 02 (problems 1–15), ids `p02-t01` … `p02-t15`, Sheet 2 (`#/p/sheet2`, "Linear Dynamics"). Students draw free-body diagrams on paper and compare them with labeled models.
- `src/physics/sets/set04{a,b}.ts`: the 22 twins of Set 04 (problems 1–22), ids `p04-t01` … `p04-t22`, Sheet 4 (`#/p/sheet4`, "Work, Energy and Momentum"). Labelled like the PDF ("Exercise Set 4") and the existing Sheet N = Set 0N scheme; Moodle calls it "sheet 3", which the sheet's intro line mentions once (`Sheet.note`).
- Course order on Physics home: Sheet 0, 1, 2, 4 (76 twins); "Start with …" picks the first unsolved twin in that order.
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
  - Set 02 / 1 asks for a free-body diagram for case c), the case with the slanted force.
  - Set 02 / 4 and 5: the sheet has no part letters; the twin labels its questions a), b). Set 02 / 5 has no number but the 30° limit, so the twin varies that limit (14.5°, 19.5°, 36.9°, 41.8°, with sin θ stated) and the four option formulas follow from it; options are rotated per seed.
  - Set 02 explanation parts require a written response before the model appears. The worked solution includes the interpretation for 6 e).
  - Set 02 / 13: the sheet's typo "coefficient of static 2 μs" reads "coefficient of static friction μs"; a) and b) stay in the prompt as the two road conditions.
  - Set 02 / 14 (symbolic, no numbers): labels v, ω, F as a)–c) and adds a numeric part d) with seeded m, l, θ.
  - Set 02 / 15: b) asks for ω in terms of the station radius R; f) states R_E = 6371 km; the same seeded fraction of g is used for the station and the orbit (the sheet uses 0.90 g for both).
  - Set 04 / 2: same graph shape (ramp, plateau, straight drop through zero, negative plateau, rise); the corners are seeded on a 0.5 m grid with forces readable on the 100 N grid; (a) and (b) end at the zero crossings, as on the sheet.
  - Set 04 / 4, 22 (symbolic): add a numeric part with seeded values. Set 04 / 6: the release height factor (2h on the sheet) is seeded (1.2h … 3h). Set 04 / 18: the heavier block is q·m (q = 2, 4, 5, 6) instead of 3m. Set 04 / 17: the chunk masses and velocity multiples are seeded; the answer is typed as two components in v.
  - Set 04 / 10 and 12: the web links in the sheet's text are left out. Set 04 / 9: the sheet's bullet questions are unlabelled parts.
  - Set 04 / 13: the force pulse is a smooth sin² bump on a grid of 0.01 s × 50 N squares; answers have an 8 % tolerance ("estimate by counting squares").
  - Set 04 / 19: the work is accepted as a size (either sign); the worked solution says it is negative. The small bounce is neglected.
  - Set 04 / 21 splits the momentum equations (on paper) and the collision classification (written) into separate self-checks.

## Engine
- `units.ts` SI units with prefixes, km/h, °, rad, rev, rpm, bar, atm, `%`; dimensions as exponent vectors.
- `expr.ts` tokenizer + recursive-descent parser + tree evaluator (no `eval`, no `Function`). Implicit multiplication (`2 g h`, `2gh`, `19.1 kN`, `2L/3`), compact unit powers (`kg/m3`, `m/s2`, `g/cm3`), `^`/`**`, decimal comma, unicode (×, ·, ², √, Greek).
- `check.ts` units first, optional `requireSI` (rejects unconverted non-SI units on unit-conversion problems), tolerance (1 % default), named slips (sign, factor 2, factor 10³, km/h, deg/rad, g dropped, g = 10, plus each twin's own). Vector parts accept either separate component boxes or a single tuple like `(2, -1, 3) m`. Choice parts support per-option `reasons`. Expressions: equivalence at 16 random points (including identically-zero expressions); too few evaluable points or a 0.1 % near-miss is "could not verify", which never costs an attempt. Missing units and unreadable input cost nothing.
- Number, vector, symbolic, unit and choice answers are automatically checked. Only four parts retain printed choices from the original sheets (Set 00 problem 1 a and b, Set 01 problem 20 and the first question of Set 02 problem 5). Values and option order can vary.
- The 20 written explanations require a nonblank draft before comparison. The 12 free-body parts and other paper tasks show a model on request. Students mark the comparison themselves. Editing a draft clears its mark. Previous passes still count, and old choice or checklist values never populate drafts. Drafts use the separate `part.draft` key in the round inputs.
- `sets/kit.ts` provides `choice()` and `written()`. The `diagram()` helper in `freeBody.ts` draws force directions for the current parameters. Arrow lengths are schematic.
- `store.ts` / `progress.ts` physics progress under `learn-python:physics:v1`; included in the export file and restored by import; cleared by Reset. **Not synced** to Google (sync stays Python-only for now).

## Verification
- `npm run check:physics` checks all 76 exercises across 200 seeds for fresh numbers, plausible answers, worked steps, slips and checker behavior. The independent Python reference checks calculations, key concepts in models, and force sets. It does not grade student prose or drawings.
- `npm test`: `tests/physics-answers.test.ts`, messy-but-right and wrong answers (including density, compact powers, SI-required conversions, `%`, tuple vectors, symbolic CoM, choice reasons, dynamic unit parts, kN/kJ/W/N·s/kg·m/s/N/m/rev per day, μ as a plain number, Set 02/04 slips, answer formats and diagram models).
- `npm run e2e` includes the physics journey at 390 px, checking typed answers, paper diagrams, written drafts, previous credit, edits, reloads and new rounds. It also checks all 76 exercises for horizontal overflow at 360 and 430 px.
- `node scripts/physics-shots.ts [url]` writes screenshots to `shots/physics/` (not committed).
