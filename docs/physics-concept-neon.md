# Physics Reps — Concept (Neon)

## 1. Recommendation

Build **Physics Reps** as a **paper-first, multi-step problem checker** in a separate sibling web app (`learn-physics`), forked from `learn-python`'s UI, progress, and sync shell.

The Physics 1 main exam (90 min, 100 pts, closed book plus one handwritten formula sheet) is won on scratch paper with a calculator. You rarely lose points for forgetting a formula; you lose points by freezing on the first move, missing a force or sign, slipping on units, or running slow. The physics equivalent of "run and auto-check" is **solving on paper and checking each step's checkpoint** — setup/forces, intermediate values, and final numeric or symbolic answers — with instant diagnostics (sign flip, unit factor, degree/radian, trig swap) and a **"New numbers"** button to re-drill weak patterns cleanly.

Keep the browser runtime lightweight: **no Pyodide or SymPy in the browser**. A ~350-line TypeScript checker grades numbers with units, vectors, and symbolic formulas (via randomized numerical equivalence probing), while Python + SymPy runs only at build time to verify content correctness.

## 2. The Core Loop

1. **Pick a unit** aligned to Physics 1 lectures (SI & Vectors through Fluids, then Thermodynamics).
2. **Skim a 1-minute card** listing the unit's problem archetypes, sign conventions, and links to the matching lecture note and formula-sheet lines.
3. **Work on scratch paper** with a calculator and your formula sheet, matching exam conditions.
4. **Check step by step** (2–4 checkpoints per problem):
   - *Setup:* quick structured check — pick the governing law or tick acting forces and directions.
   - *Solve:* enter intermediate and final answers (`value + unit`, vectors, or symbolic expressions) so early mistakes never ruin a 10-minute derivation.
5. **Get diagnostic feedback:** check dimensions first, then `±2%` tolerance (absorbing `g = 9.80` vs `9.81` and 3-sig-fig rounding), then match common traps (sign flip, `km/h` unconverted, `sin`/`cos` swap, degrees vs radians, wrong $F_N$). Hints open one at a time; the worked solution unlocks after 3 failed checks + all hints (or explicit give-up).
6. **Re-drill or review:** hit **New numbers** to repeat a shaky archetype; missed or solution-assisted items return in **Review** with fresh numbers.

## 3. What Earns Its Place vs. What Gets Cut

| Idea | Verdict | Main-Exam ROI |
| --- | --- | --- |
| **Multi-step checkpoints** | **Core** | Matches Sets 00–04; stops cascading errors and trains setup discipline. |
| **Numeric + units + tolerance + traps** | **Core** | Covers ~80% of course problems; builds SI habits and actionable diagnostics. |
| **Randomized number templates** | **Core** | Re-drills weak archetypes without memorizing `40.3 N`. |
| **Dimensional & unit drills** | **Keep** | Tested in Set 00 and catches algebra slips; nearly free on the unit parser. |
| **Symbolic checks (CAS / SymPy)** | **Keep, no browser CAS** | ~15–20% of problems are symbolic (CoM, conic pendulum, loop-the-loop, ballistic pendulum). Pure-TS numerical probing at 6–8 random points checks equivalence in <1 ms without a 20 MB SymPy download. |
| **FBD / vector builder** | **Cut canvas → checklist** | Arrow-drawing UIs break on phones and cost weeks. A 10-second force/direction checklist tests the same physics while you sketch on paper. |
| **Predict, then simulate** | **Cut sim → qualitative step** | Keep short scaling/conceptual questions (Sets 02 & 04); cut animations. |
| **Simulations & sliders** | **Cut** | Pretty, low exam ROI; Walter Lewin videos and lecture figures already build intuition. |
| **Spaced formula review** | **Cut** | Redundant: a formula sheet is allowed and Anki covers concepts. Review *problem methods*, not equations. |

## 4. Separate Site, Shared Shell

Build a **separate static site** (`learn-physics`), not a unit inside `learn-python`. Mixing courses clutters navigation and progress, and Physics does not need CodeMirror or Pyodide. Fork `learn-python`'s Vite + TS shell (routing, `localStorage`, JSON export/import, Firebase sync, hint gating, mobile CSS), remove Pyodide/CodeMirror, and add **KaTeX**, the **pure-TS physics checker**, and **static SVG figures** (inclines, pulleys, loops, U-tubes).

## 5. Content Grounding & Verification

- **Grounded:** Every unit follows `slides/` notes, `Formula sheet – Physics-25.pdf`, and `Formula sheet checklist.md` (same notation, constants, `g = 9.81 m/s²`).
- **Freshly written:** Mirror the problem shapes of Sets 00–04 (and upcoming thermo sets) using original robotics/engineering scenarios; never copy graded sheets, numbers, or solutions.
- **Computed, never hand-typed:** YAML problems hold parameter generators and solver formulas. `npm run check` runs Python + SymPy at build time to verify dimensional homogeneity, symbolic-vs-numeric agreement, valid physics across all seeds, and distinct trap values.

## 6. Out of Scope

- Interactive simulations, physics engines, or drag-and-drop FBD canvases.
- Browser Pyodide/SymPy, AI graders, or free-text essay grading.
- Formula-memorization flashcards or copied graded sheets/past exams.

## 7. Effort, Size & Riskiest Part

- **Size:** 12–14 units (9–10 Mechanics + 3–4 Thermodynamics), ~8–10 problems/unit (~110–130 problems, 3–5 numeric variants each → 400+ reps).
- **Effort:** ~1 day shell fork, ~2–3 days TS checker + KaTeX + SVG helpers, ~1 day Python/SymPy build validator, ~4–6 days incremental content authoring (usable on Unit 1 within days).
- **Riskiest part — input friction ("MasteringPhysics syndrome"):** False negatives from `kg*m/s^2` vs `N`, `mv^2/2` vs `0.5*m*v**2`, or unclear signs kill flow. **Mitigation:** live parsed math/unit preview before submission (syntax errors never burn attempts), flexible unit equivalence, explicit axis/sign badges on every prompt, and `±2%` tolerance.
