# Milestone 1

**Goal:** a working site with the core loop and enough exercises to practise the basics daily. Focus on chapters 2–5: they are the base for everything later, and the UE's second test (lists, tuples, slicing, list comprehensions, strings) draws on them.

## Units and exercise counts

| Unit | Drills | Predict-output | Fix-the-bug | Combined | Exam-style quiz | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 1 Foundations (trace algorithms, structogram → result) | 0 | 8 | 0 | 0 | 4 | 12 |
| 2 First contact (`print`, `input`, indentation, swap) | 8 | 3 | 4 | 0 | 2 | 17 |
| 3 Variables, types, expressions | 14 | 5 | 3 | 2 | 3 | 27 |
| 4 Control structures I (`if`/`elif`/`match`, `while`, `for`, `break`/`continue`) | 15 | 4 | 4 | 2 | 2 | 27 |
| 5 Sequence types: strings | 10 | 3 | 3 | 2 | 2 | 20 |
| 5 Sequence types: lists, tuples, comprehensions, aliasing | 14 | 4 | 4 | 3 | 3 | 28 |
| **Total** | | | | | **16** | **131** |

The quiz column was added after the VO example exams were saved to the vault (Dec 2026): the exams mix CodeRunner programs with select-all-that-apply, dropdown gaps and "type the output" questions, which the original 115 did not train.

About a third of drills in units 2–4 use the `io` test kind (stdin → exact stdout), like CodeRunner.

## Done when
- Core loop works end to end: explanation, runnable examples, editor, Check with clear messages, step-by-step hints, gated solution, progress saved and exportable.
- Pyodide loads from local files, with the network off.
- An endless loop can be stopped without reloading the page.
- `npm run check` passes for all 131 exercises (solution passes, starter fails; quiz answers are consistent and computed outputs are non-empty).
- Works at 390 px in Chrome and Arc, keyboard-only, with reduced motion.

## Next (milestone 2+)
Unit 6 Functions, 8 Dictionaries and sets, 9 Exceptions as drills; unit 7 Classes plus the first mini projects; Review page with spaced practice. Recursion, inheritance and UML wait for VO notes.
