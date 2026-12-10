# Check an exercise

The core loop: type a program, Check runs the hidden tests in Pyodide and shows a ledger with an exact-output diff; a pass turns Check into "Next exercise". Exam-style questions (quiz) check per part.

## Sub-features

- `check-fail` verdict "k of n tests passed", first failing test open with input, expected vs your output (marked), and a plain-words line.
- `check-pass` "All n tests passed", Solved badge, button becomes "Next exercise".
- `next` `Meta+Enter` again (or `n` outside the editor) moves to the next exercise in list order.
- `uses-rule` construct rules (e.g. "match required") fail with "Your code must use …".
- `quiz` parts (`#q0…`) are marked right/wrong; all right passes.
- `raises` an `io` test may expect the program to stop with an uncaught exception (re-raise); a program that swallows it fails with "should then stop with ValueError …".
- `trailing-space` trailing spaces at line ends are ignored, as in CodeRunner.

## How to get to it (user POV)

- Unit page → exercise row, or `#/e/<id>`.
- `Meta+Enter` in the editor, or the Check button.

## Driving it with e2e.ts

Preconditions: Python ready; `#/e/u2-ex04` not solved yet.

- **Wrong answer.** Insert `name = input()\nprint("Hello " + name)`, press `Meta+Enter`. `.verdict.fail` reads `0 of 3 tests passed`; open `.detail` says `expected 'Hello, Mia!'`; `mark.e` and `mark.d` exist.
- **Right answer.** Insert `name = input()\nprint("Hello, " + name + "!")`, `Meta+Enter`. `.verdict.pass`, `#check` text includes "Next exercise", `.solved-badge` visible.
- **Next.** `Meta+Enter`. `.pos` reads `5 of 17` (list order is kind, then difficulty: the next one is `u2-ex06`).
- **Quiz.** `#/e/u3-ex25`: `.shown` contains `MAX_SPEED = 2.5`; `#q0=1` → fail; `#q0=2`, `#q1=float`, `#q2=2.5`, `#q3=True`, `#q4=constant` → pass.
- **Exception (re-raise).** `#/u/u9` heading is "Exception handling". `#/e/u9-ex13`: Check the starter → `.verdict.fail`, open `.detail` includes "should then stop with ValueError"; add a bare `raise` to the handler → `.verdict.pass`.
- **Proof.** `exception--reraise-fail.png`, `exception--reraise-pass.png`, `solve-exercise--check-fail-diff.png`, `solve-exercise--check-pass.png`, `quiz--quiz-pass.png`.

## Gotchas

- The verdict text includes the timing (`… passed.1 ms`); match with `includes`.
- "Next" follows the displayed order, not id order.
