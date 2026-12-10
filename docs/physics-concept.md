# Physics reps: final decision

**Decision:** the **Opus concept**: paper-first problems with honest answer checks, as a second course in this site, amended with the pieces the verdicts agreed to take from Neon and Astra.
**Vote:** 2 for opus (Opus, Neon), 1 for astra (Astra). Proposals: `physics-concept-{opus,neon,astra}.md`.

## What "run and check" means in physics
The main exam (90 min, closed book, one handwritten formula sheet) is won on paper. Joseph loses points by not seeing the approach, missing a force or sign, or slipping on units. So the physics version is:

**Choose the approach, solve on paper, type each part's final answer, get an honest check.**

## The item: a problem
One new item kind: a freshly written word problem in the course's style, optional static diagram, 2–4 parts. Each part's box takes a number with a unit (`19.1 kN`) or an expression in the listed symbols (`v0^2/(2*a0)`).

**The checker** is TypeScript; nothing typed is ever executed.
- **Units first:** converted to SI, dimension compared; a wrong unit gets its own message.
- **Numbers:** per-item tolerance, 1 % by default; constants stated (g = 9.81 m/s²).
- **Expressions:** restricted syntax, listed symbols only, equivalence tested at random points inside declared ranges (masses > 0, angles 0–90°).
- **Named slips:** flipped sign, factor of 2, unconverted km/h, sin/cos swapped, degrees vs radians.
- **Could not verify ≠ wrong:** undecidable input says so and costs no attempt.
- **Live preview** of how the answer was read; syntax errors cost no attempt.
- **Axis and sign labels** on each part ("+x up the slope").

## The core loop
1. **Open a topic** in lecture order (units and vectors … fluids, then thermodynamics).
2. **Setup in one tap:** pick the approach ("energy conservation", "Newton per body"); in dynamics, also tick the forces on the named body and their directions. This is his bottleneck, so it's checked first.
3. **Solve on paper**, as in the exam.
4. **Check** each part; feedback names the mistake, not the value.
5. **Hints, one at a time:** the principle → the system and its forces → the equations, set up but unsolved.
6. **Worked solution** behind the existing gate: FBD, every step, formula-sheet lines used.
7. **New numbers:** same problem, fresh values, on demand.
8. **Review and Mixed set** remove the scaffolding: missed or assisted problems return later with new numbers, **without** the setup step or topic name; a timed Mixed set takes 4 problems across topics. Progress records each solve as **independent**, **assisted** or **needs review**.

## What earns its place

| Idea | Verdict |
|---|---|
| Numbers with units and tolerance | **Core.** This is what the exam marks. |
| Symbolic answers | **Core.** The sheets ask for them; SymPy only at build time. |
| Dimensional analysis | **Built in**, through units-first checking. No separate mode. |
| Randomised numbers | **Core.** Real retries, and every answer is computed. |
| Checking intermediate steps | **Light.** Routes differ: check parts, plus a checkpoint only where every route passes. |
| Force/direction checklist | **Keep.** Ten seconds; targets missing or invented forces. |
| FBD drawing canvas | **Cut.** Costly, and the exam is on paper. |
| Simulations, sliders, "predict then simulate" | **Cut.** Nice to watch, little exam transfer. |
| Spaced formula review | **Cut.** His Anki deck already covers it. Problems get reviewed, formulas don't. |

## Out of scope
FBD or vector editors, simulations, AI grading of handwriting or explanations, live AI tutoring, formula flashcards, accounts. Exercise-sheet problems, tutorial solutions and graded assignments are never copied, closely reworded or renumbered.

## Where it lives
**Same site, second course** ("Python" or "Physics" on Home), reusing about 80 % of the code (progress, sync, hints and gate, Review, quiz shell, mobile layout), with its own answer schema, screen and progress. A separate site would duplicate the shell before the loop is proven; it can split off later.

## Making the content correct
- **Grounded:** each problem cites its lecture note and formula-sheet lines, uses the lecture's notation (F_N, F_R, μ_S), and assumes nothing beyond them. Topics are written only after they're taught.
- **Computed:** problems hold parameter ranges and a solution expression. A build-time SymPy check runs many seeds, confirming dimensions, physical answers, worked steps matching, and slip values distinct from the answer. Failures don't ship.
- **Disagreements** or garbled PDF text are resolved against the original.

## Effort and size
- **Engine:** answer box, TS checker, problem screen, schema, build verifier: about 1,000 lines, 2–3 sessions.
- **Content:** the real work, one lecture batch at a time, ≈ 100 problems.

## Pilot
12 original problems on **Newton and friction** and **work and energy**. After a week, Joseph solves 3 **unseen problems on paper** without hints. Expand only if setup accuracy and unassisted solves improve; otherwise stop.

## The riskiest part
**Trust in the check.** Right answers marked wrong (`19.1kN`, `sqrt(2gh)`, a sign read differently) make him quit; easy scaffolding gives green ticks without exam skill. Guards: preview, sign labels, per-item tolerances, "could not verify", messy-right-answer tests before shipping, and independent-vs-assisted tracking judged by the paper test.
