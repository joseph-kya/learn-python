# Concept: Physics reps

*Idea, not built. Physics for Engineers (700.150); main exam 90 min, closed book, one handwritten formula sheet.*

## What the exam asks for
The exercise sheets (Sets 00–04) use multi-part word problems with a final answer per part. Most answers are **numbers with units** ("19100 N, 1.18 m, 0.09 s"). Some are **symbolic** ("in terms of v₀ and a₀"), a few are **unit** questions, and some ask for a free-body diagram or a short explanation. The hard part isn't the arithmetic. It's **seeing the approach**: which body, which law, which equations. That's where Joseph gets stuck today.

So the physics version of "run and check" is: **pick the approach, solve on paper, type the final answer for each part, get an honest check.**

## Recommendation
One new item kind, the **problem**: a word problem in the sheets' style with 2–4 parts. Each part has one box that takes a number with a unit (`19.1 kN`) or an expression in the given symbols (`v0^2/(2*a0)`). SymPy in the existing Pyodide worker checks it:
- **Numbers:** converted to SI and compared within 1 % (2 % where the sheet rounds g).
- **Units:** the dimension has to match, and a wrong unit gets its own message ("you gave m/s, a distance is in m").
- **Symbols:** equivalent to the reference expression (simplify, then compare at random values).
- **Common slips** get a named message: sign flipped, off by a factor of 2, degrees vs radians, g dropped.

Each problem has **randomised numbers**: the solution is a SymPy expression, and every attempt draws new values. Seeing the solution doesn't spend the problem, and every answer is computed, never typed by hand.

## The core loop
1. Open a topic (same order as the lecture notes: kinematics, projectiles and circles, Newton and friction, work and energy, momentum and collisions, rotation, statics and elasticity, fluids, later thermodynamics).
2. **Choose the approach** in one tap ("energy conservation", "Newton per body"). This is the step he can't do on his own yet, so it's checked first, with a one-line reason.
3. Solve on paper, with diagram and working, as in the exam.
4. Type each part's answer and **Check**.
5. Hints, one at a time: (1) the principle, (2) the system and its forces, (3) the equations, set up but unsolved.
6. The worked solution unlocks behind the existing gate. It shows the FBD, every step, and the formula-sheet lines used.
7. Missed problems return in **Review** with new numbers. Before the exam, a timed **Mixed set** draws 4 problems across topics.

## What earns its place, and what doesn't

| Idea | Verdict | Why |
|---|---|---|
| Numeric answers with units and tolerance | **Core** | This is what the exam marks. |
| Symbolic answers checked by SymPy | **Core** | The sheets ask for them, and Pyodide is already there. |
| Dimensional analysis | **Core, built in** | Comes free with unit checking. Gets no separate mode. |
| Randomised numbers | **Core** | Real retries and computed answers. |
| Checking every intermediate step | **Light** | Valid routes differ, so forcing one path marks right work wrong. Check the parts (a, b, c), plus a checkpoint (say the normal force) only where every route passes through it. |
| Free-body-diagram builder | **Cut** | Costly, and the exam is on paper. Draw it there and compare with the solution. |
| Simulations, sliders, "predict then simulate" | **Cut** | Nice to watch; doesn't train setting up equations under time pressure. |
| Spaced review of formulas | **Cut** | His Anki deck already does it. Review of *problems* stays. |

## Out of scope
FBD drawing, simulations, grading handwriting or explanations, formula flashcards, accounts. Sheet problems, tutorial solutions and graded assignments are never copied or closely reworded. Every problem is freshly written in the course's style.

## Where it lives
**Same site, second course** ("Python" or "Physics" on Home). It shares the Pyodide worker, hints and gate, progress, sync, Review and the quiz shell. A separate site would duplicate about 80 % of the code. New: an `answer` part type in the schema, the answer box with a live preview, and a small Python checker. SymPy loads only on physics pages.

## Getting the content right
- **Grounded:** each problem cites its lecture note and the formula-sheet lines it needs, and uses the lecture's notation (F_N, F_R, μ_S) and constants (g = 9.81 m/s²). Nothing outside the notes and formula sheet is assumed.
- **Verified by computation:** a build-time test runs every SymPy solution on sampled values and checks that answers are physical (no negative times) and correctly dimensioned, and that the worked steps reach the same number. Failures don't ship.
- **Reviewed by use:** one batch per lecture, written after he has studied it, fixed after a week of use.

## Effort and size
- **Engine:** about 800 lines of TS and 200 of Python with tests, 2–3 sessions.
- **Content:** the real work. About 8 problems × 10 topics ≈ 80 problems.
- **Pilot first:** Work and Energy, 10 problems. If he doesn't use it for a week, stop.

## The riskiest part
**Answer entry.** If right answers get marked wrong (`19.1kN`, `1.9e4 N`, `sqrt(2gh)`, `v_0`, a sign convention read differently), he stops trusting the check, and the site is worthless. Mitigations: each part states its sign convention and allowed symbols, the box previews how it read the answer, the parser accepts every reasonable spelling, and each pilot problem is tested with deliberately messy right answers.
