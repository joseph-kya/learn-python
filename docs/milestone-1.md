# Milestone 1

**Goal:** a working site with the core loop and enough exercises to practise the basics daily. Focus on chapters 2–5: they are the base for everything later, and the UE's second test (lists, tuples, slicing, list comprehensions, strings) draws on them.

## Units and exercise counts

| Unit | Drills | Predict-output | Fix-the-bug | Combined | Total |
| --- | --- | --- | --- | --- | --- |
| 1 Foundations (trace algorithms, structogram → result) | 0 | 8 | 0 | 0 | 8 |
| 2 First contact (`print`, `input`, indentation, swap) | 8 | 3 | 4 | 0 | 15 |
| 3 Variables, types, expressions | 14 | 5 | 3 | 2 | 24 |
| 4 Control structures I (`if`/`elif`/`match`, `while`, `for`, `break`/`continue`) | 15 | 4 | 4 | 2 | 25 |
| 5 Sequence types: strings | 10 | 3 | 3 | 2 | 18 |
| 5 Sequence types: lists, tuples, comprehensions, aliasing | 14 | 4 | 4 | 3 | 25 |
| **Total** | | | | | **115** |

About a third of drills in units 2–4 use the `io` test kind (stdin → exact stdout), like CodeRunner.

## Done when
- Core loop works end to end: explanation, runnable examples, editor, Check with clear messages, step-by-step hints, gated solution, progress saved and exportable.
- Pyodide loads from local files, with the network off.
- An endless loop can be stopped without reloading the page.
- `npm run check` passes for all 115 exercises (solution passes, starter fails).
- Works at 390 px in Chrome and Arc, keyboard-only, with reduced motion.

## Next (milestone 2+)
Unit 6 Functions, 8 Dictionaries and sets, 9 Exceptions as drills; unit 7 Classes plus the first mini projects; Review page with spaced practice. Recursion, inheritance and UML wait for VO notes.
