# Physics reps — Astra’s concept

## Recommendation: practise choosing the physics

Build **Physics reps: paper-first problems with honest checkpoints**. Joseph’s bottleneck is seeing an approach. A numeric answer checker alone would reward calculator work while missing that bottleneck. The physics equivalent of “run” is **test your model**: identify the system, choose a law, then check whether the resulting quantity makes physical sense.

One quiet screen: problem and diagram, answer fields, **Check**, **Hint**. Joseph does the derivation on paper. No code editor. Start with a small mechanics pilot; earn expansion through better unaided problem solving.

## Core loop

1. After studying a lecture, open its newly relevant practice problems. Begin with one short setup rep, then one complete problem.
2. Before calculating, commit to a system, axis or governing relation. Use a short structured response, not an essay scored by AI.
3. Solve on paper; submit a symbolic expression or number with units. Feedback distinguishes units, sign, physical admissibility and numerical mismatch. Do not reveal the correct value immediately.
4. If stuck, reveal one hint: physical principle → useful equation → worked solution. Optional intermediate checks help locate the difficulty; they never force everyone through one derivation.
5. Retry a fresh related problem later with setup prompts and hints removed. Track **independent**, **assisted**, and **needs review**, not just green completion ticks. Mix topics so the chapter title stops giving away the method.

Success means Joseph can select a method and finish unfamiliar problems on paper with his formula sheet. Faster field entry is not success.

## What earns its place

| Mechanism | Exam value and decision |
| --- | --- |
| Numbers, units, tolerances | **Ship.** Convert compatible units; check dimensions before magnitude. Use item-specific absolute/relative tolerances, including near zero; state rounding and constants. Accept equivalent units. |
| Symbolic answers through SymPy in Pyodide | **Ship narrowly.** Essential for parameter-based questions. Restrict symbols and expression syntax; check equivalence under explicit domains and physical roots. A timeout or inconclusive result means “could not verify”, not “wrong”. Never execute submitted expressions as arbitrary Python. |
| Checked intermediate steps | **Optional help.** Valuable for finding a wrong force balance or energy term. Mandatory micro-steps teach following instructions; remove scaffolding on review and permit alternative methods. |
| Free-body/vector builder | **Defer the drawing editor.** Initially select forces acting on a named body and their directions, then enter components. This targets missing forces and invented “centripetal forces”. Paper sketches remain necessary; choice questions cannot prove drawing competence. |
| Simulations and sliders | **Cut the playground.** Attractive motion alone does little for exam transfer. Add only where a documented misconception survives ordinary feedback. |
| Predict, then simulate | **Small later experiment.** Commit to a sign, trend or qualitative outcome before revealing a computed graph; explain the discrepancy, then solve a fresh problem. No passive watching. |
| Dimensional analysis | **Ship.** Both dedicated short reps and automatic checks. A dimensionally valid equation can still be physically wrong; never label it fully correct on dimensions alone. |
| Spaced formula review | **Review applicability, not transcription.** Ask when a relation applies and what its terms mean. The course notes permit a handwritten formula page; duplicating Joseph’s formula checklist or Anki deck adds little. |
| Randomized exam-style generators | **Bounded, reviewed families.** Fresh contexts and structures, with valid parameter ranges. Random numbers alone teach template recognition. Mix families and include qualitative changes; avoid claiming authentic exam coverage. |

## Course grounding and content production

Read: `docs/spec.md`; course-organisation notes; formula checklist; excerpts from lecture notes 9 and 15; the two-page Physics-25 formula PDF; exercise PDFs 00, 01, 02 and 04. These include unit conversions, vector components, symbolic results, multi-part calculations, graph construction, free-body diagrams and explanations. Set 03 was absent from the listed exercise folder; the tutorial-solution PDF yielded no text.

The available notes reach fluids; the course overview also names thermodynamics. The formula PDF spans mechanics, elasticity, fluids and thermodynamics, including continuity, Bernoulli, heat, ideal gases and the first law. Its presence does not establish that every topic has already been taught.

Author original problems from lecture concepts, recording source section, assumptions, conventions, accepted answers and hint rationale. Never copy graded prompts, diagrams or solutions, or merely replace their numbers. Independently derive and computationally verify answers, boundary cases and generator seeds. Check dimensions and conservation laws separately. Resolve suspicious PDF extraction or source disagreements against the original before publishing; do not make an answer key authoritative by default.

## Scope, effort and risk

Use a **separate Physics site sharing the existing engine** for progress, hints and worker infrastructure. Physics needs its own answer schema and interface; it is not another Python unit. Avoid a general learning-platform rewrite.

Pilot: 12–16 original problems across units/vectors, kinematics and forces, with numeric, restricted symbolic and setup checks. Estimate 2–3 focused developer-weeks including content verification; broader coverage is a separate, ongoing authoring effort. Exclude handwriting recognition, automatic essay grading, live AI tutoring and unrestricted diagram editors.

The greatest risk is **false mastery from scaffolding**. Validate the pilot with delayed, unseen paper problems; record setup accuracy and hints needed. Expand only if that improves.
