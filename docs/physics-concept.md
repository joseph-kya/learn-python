# Physics reps: final decision

**Decision:** the **Opus concept** (paper-first problems, honest checks, second course in this site), amended with the verdicts' steals from Neon and Astra.
**Vote:** 2 for opus (Opus, Neon), 1 for astra (Astra). Proposals: `physics-concept-{opus,neon,astra}.md`.
**Revision (Joseph):** the site first covers the exercise sheets completely (Phase 1). The exam-style extras come after (Phase 2).

## What "run and check" means in physics
The main exam is won on paper. Joseph loses points by not seeing the approach, missing a force or sign, or slipping on units. So:

**Choose the approach, solve on paper, type each part's final answer, get an honest check.**

## The item: a twin
A **twin** keeps its sheet problem's **structure, phrasing and notation** and changes **only the numbers**. The setting changes only where the new numbers need it to stay plausible. The exam probably uses the sheets' style, so twins train exactly that. Each part has one answer box:
- a number with a unit (`19.1 kN`)
- an expression in the listed symbols (`v0^2/(2*a0)`)
- a vector in components
- a unit (`kg m^-1 s^-2`)
- a one-tap choice (for "explain why" parts)
- a **force checklist**: tick the forces on the named body and their directions (for "draw a free-body diagram" parts)

**The checker** is TypeScript; nothing typed is ever executed.
- **Units first:** converted to SI, dimension compared; a wrong unit gets its own message.
- **Numbers:** per-item tolerance, 1 % by default, wider for graph readings; constants stated.
- **Expressions:** restricted syntax, listed symbols only, equivalence tested at random points inside declared ranges.
- **Named slips:** sign, factor of 2, km/h, sin/cos, degrees vs radians.
- **Could not verify ≠ wrong:** undecidable input says so and costs no attempt.
- **Live preview** of how the answer was read; syntax errors cost no attempt.
- **Axis and sign labels** on each part.

**Self-check parts:** a sketch (v–t graph, vector drawing) or a written set of equations can't be auto-checked. Joseph does it on paper, reveals the model, and marks himself. The values around it (slopes, components) stay auto-checked.

## Phase 1: cover every exercise sheet
**What's been released:** 4 sheets with **76 problems**, all in the vault.

| Sheet | Topic | Problems |
|---|---|---|
| Set 00 | units, vectors, centre of mass | 12 (incl. 2 extra) |
| Set 01 | kinematics | 27 (incl. 2 extra) |
| Set 02 | linear dynamics | 15 |
| Set 04 | work, energy, momentum | 22 |

Moodle calls Set 04 "sheet 3"; there is no separate Set 03. New sheets are added when they're released.

**Grading:** the sheets are **practice, not graded**:
- The grade is 10 midterm + 100 main-exam points.
- The Moodle self-assessment quiz is a threshold, "not graded".
- The sheets print their own final answers.
- Set 04 marks some problems for class (Class) or video (V).

Twins still never show a sheet's answers or solutions; a twin's worked solution is for the twin's own numbers only.

**In the site**, twins are grouped by sheet ("Sheet 1: 18/27 twins solved, 12 independent"). Each names the problem it mirrors ("twin of Set 01 / 16"), so he can try the original on paper next. Plan: **one twin per problem, 76 in all.** 72 are fully auto-checked; 4 have a self-check part.

## The core loop
1. **Open a sheet** and pick the next unsolved twin.
2. **Setup in one tap:** pick the approach ("energy conservation", "Newton per body"). This is his bottleneck, so it's checked first.
3. **Solve on paper**, as in the exam.
4. **Check** each part; feedback names the mistake, not the value.
5. **Hints, one at a time:** principle → system and forces → equations set up, unsolved.
6. **Worked solution** behind the existing gate: FBD, every step, formula-sheet lines used.
7. **New numbers:** same twin, fresh values, on demand.
8. Progress records each solve as **independent**, **assisted** or **needs review**. A sheet counts as covered when every twin has been solved independently once.

## Phase 2: exam-style practice and review
- **Review:** missed or assisted twins return with new numbers, **without** the setup step or the sheet name.
- **Mixed set:** 4 problems across sheets, timed.
- **New exam-style problems** for skills that no sheet exercises yet (rotation, statics, fluids, thermodynamics) once those lectures are taught.

## Kept, cut, out of scope
- **Kept:** numbers with units, expressions, vectors, units-first checks, randomised numbers, the force checklist. Intermediate steps are checked only per part, since routes differ.
- **Cut:** an FBD canvas, simulations and sliders, spaced formula review (Anki covers it).
- **Out of scope:** AI grading or tutoring, accounts, and showing a sheet's own numbers, answers or tutorial solutions. Twins mirror the wording, never the results. The table below describes skills only.

## Where it lives
**Same site, second course**, reusing about 80 % of the code (progress, sync, hints and gate, Review, mobile layout), with its own answer schema, screen and per-sheet progress.

## Making the content correct
- **Grounded:** each twin cites its sheet problem, lecture note and formula-sheet lines, in the lecture's notation; nothing beyond them is assumed.
- **Computed:** a build-time SymPy check runs every twin over many seeds: dimensions, physical answers, steps matching, slips distinct. Failures don't ship. Garbled PDF text is resolved against the original.

## Effort and size
- **Engine:** answer kinds, TS checker, twin screen, sheet progress, build verifier: about 1,200 lines, 3 sessions.
- **Content:** 76 twins, written sheet by sheet. That's the real work.

## Pilot
**Set 01's 27 twins.** Kinematics is core exam material and uses every answer kind but the force checklist. Set 00 (12 twins) follows. After a week, Joseph solves 3 **unseen kinematics problems on paper** without hints; continue only if setup accuracy and unassisted solves improve.

## The riskiest part
**Trust in the check.** Right answers marked wrong (`19.1kN`, `sqrt(2gh)`, a sign read differently) make him quit; easy scaffolding gives green ticks without exam skill. Guards: preview, sign labels, per-item tolerances, "could not verify", messy-right-answer tests before shipping, and independent-vs-assisted tracking judged by the paper test.

## Coverage table (one twin per problem)
"Auto" = every part is auto-checked. "Self" = one part is a self-check with a reveal. "FBD" = a free-body-diagram part, checked as a force checklist. "Why" = an explanation part, checked as a one-tap choice.

| Sheet | # | Topic and skill | Twin |
|---|---|---|---|
| 00 | 1 | SI base units of a quantity | yes, auto (choice) |
| 00 | 2 | unit conversion to SI | yes, auto |
| 00 | 3 | units of a formula | yes, auto (unit) |
| 00 | 4 | mass vs weight elsewhere | yes, auto |
| 00 | 5 | vector ops: sum, dot, cross, angle, volume | yes, auto (vector) |
| 00 | 6 | resultant of displacement legs | yes, auto |
| 00 | 7 | resultant of displacement legs | yes, auto |
| 00 | 8 | CoM by symmetry | yes, auto (symbolic) |
| 00 | 9 | CoM of point masses | yes, auto (symbolic) |
| 00 | 10 | CoM, non-uniform rod (integral) | yes, auto |
| 00 | 11 | CoM, plate (integral) | yes, auto (symbolic) |
| 00 | 12 | CoM, curved rod (integral) | yes, auto |
| 01 | 1 | constant acceleration, symbolic | yes, auto (symbolic) |
| 01 | 2 | two bodies on a line, meeting | yes, auto |
| 01 | 3 | s–t graph → v–t, a–t | yes, values auto; **self** (sketch) |
| 01 | 4 | free fall graphs | yes, values auto; **self** (sketch) |
| 01 | 5 | vertical throw, cliff | yes, auto |
| 01 | 6 | stopping deceleration | yes, auto |
| 01 | 7 | drop timing (UALM) | yes, auto |
| 01 | 8 | free-fall table, can it be felt | yes, auto (why) |
| 01 | 9 | derivatives of a time law | yes, auto |
| 01 | 10 | non-constant acceleration | yes, auto (why) |
| 01 | 11 | 2D position law → v, a vectors | yes, auto (vector) |
| 01 | 12 | a(v): separate and integrate | yes, auto |
| 01 | 13 | relative motion 1D, gap, overtaking | yes, auto (why) |
| 01 | 14 | relative velocity (rain, car) | yes, auto (vector) |
| 01 | 15 | velocity addition, wind | yes, numbers auto; **self** (vector sketch) |
| 01 | 16 | projectile from a height | yes, auto |
| 01 | 17 | projectile, general formulas | yes, auto (symbolic) |
| 01 | 18 | projectile onto a slope | yes, auto |
| 01 | 19 | projectile to a given point | yes, auto |
| 01 | 20 | centripetal acceleration in g | yes, auto (why) |
| 01 | 21 | centripetal acceleration, orbit | yes, auto |
| 01 | 22 | tangential acceleration on a path | yes, auto |
| 01 | 23 | circular kinematics | yes, auto |
| 01 | 24 | uniformly accelerated circle | yes, auto |
| 01 | 25 | angular kinematics, disc | yes, auto |
| 01 | E1 | path y(x) → v, a | yes, auto |
| 01 | E2 | tangential and normal acceleration | yes, auto |
| 02 | 1 | net force, slanted force | yes, auto (FBD) |
| 02 | 2 | braking: Newton + kinematics | yes, auto (FBD, why) |
| 02 | 3 | two blocks, rope, pulley | yes, auto (FBD) |
| 02 | 4 | 2D equilibrium of three forces | yes, auto (vector, why) |
| 02 | 5 | equilibrium, strings over pulleys | yes, auto (choice, why) |
| 02 | 6 | landing: support force | yes, auto (FBD, why) |
| 02 | 7 | hanging mass, accelerating frame | yes, auto (FBD, symbolic) |
| 02 | 8 | lowering on a rope, tension | yes, auto (FBD) |
| 02 | 9 | push at an angle, friction | yes, auto (FBD, why) |
| 02 | 10 | linked bodies on an incline | yes, auto (FBD) |
| 02 | 11 | incline: hold, μ_S, power | yes, auto |
| 02 | 12 | spring and friction | yes, auto |
| 02 | 13 | friction as centripetal force | yes, auto (FBD, why) |
| 02 | 14 | conic pendulum | yes, auto (symbolic) |
| 02 | 15 | rotating station; orbit | yes, auto (FBD, symbolic) |
| 04 | 1 | work of constant forces, incline | yes, auto |
| 04 | 2 | work = area under F(x) | yes, auto (graph) |
| 04 | 3 | energy conservation, track | yes, auto |
| 04 | 4 | mass dropped on spring | yes, auto (symbolic, why) |
| 04 | 5 | spring + friction energy | yes, auto |
| 04 | 6 | loop: energy + radial Newton | yes, auto (symbolic) |
| 04 | 7 | swing: energy + tension | yes, auto |
| 04 | 8 | work by each force, lifting | yes, auto |
| 04 | 9 | energy with friction, slope | yes, auto |
| 04 | 10 | spring constant, launch | yes, auto |
| 04 | 11 | spring + gravity launch | yes, auto |
| 04 | 12 | μ from energy loss | yes, auto |
| 04 | 13 | impulse = area under F(t) | yes, auto (graph) |
| 04 | 14 | collision with spring, elastic? | yes, auto (why) |
| 04 | 15 | rocket thrust | yes, auto |
| 04 | 16 | 2D momentum change | yes, auto (vector) |
| 04 | 17 | explosion in 2D | yes, auto (symbolic) |
| 04 | 18 | spring-released blocks | yes, auto (symbolic) |
| 04 | 19 | work, mean force, impact time | yes, auto |
| 04 | 20 | collision, then rise on a slope | yes, auto |
| 04 | 21 | 2D partially inelastic collision | yes, numbers auto; **self** (write equations) |
| 04 | 22 | bullet into rod pendulum | yes, auto (symbolic) |
