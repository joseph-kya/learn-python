# Spec: learn-python

## Learner
Joseph, 1st semester BSc Robotics & AI, AAU Klagenfurt, Programming 1 (VO + UE, Python). Knows the theory from the VO notes but writes too little code. Wants to write a lot of code quickly and get instant, honest feedback. Uses it on his Mac in Chrome or Arc, sometimes on a phone-sized window.

## Core loop
1. Pick a unit (VO chapter order, see `course-map.md`).
2. Read a short explanation (a few paragraphs, in plain words, pointing to the matching VO note).
3. Run 2–4 examples in place and change them.
4. Do many small exercises in the in-browser editor. **Run** executes the code; **Check** runs hidden tests.
5. A failed test says what went wrong in plain words: the input, the expected value, what you got, and any traceback, shortened to the learner's own lines.
6. Hints open one at a time. The reference solution unlocks only after 3 checked attempts **and** all hints opened (or a deliberate "give up" with confirmation).
7. Progress (solved, attempts, hints used, last code) is saved in `localStorage`, with export/import as a JSON file so it survives a browser reset.

## Pages
- **Home:** units with progress bars, "continue where I stopped".
- **Unit:** explanation, examples, exercise list grouped by kind and difficulty.
- **Exercise:** prompt, editor, Run / Check / Hint / Reset, test results, output pane, stdin box when the task reads input.
- **Review:** exercises failed before or solved with the solution, mixed for spaced practice.
- **Settings:** export/import progress, reset, theme, font size.

## Data model
One TypeScript or YAML file per unit in `content/`, checked by a schema at build time.

```ts
Unit     { id, number, title, vaultRef, summary, examples: Example[], exercises: Exercise[] }
Example  { title, code, note? }
Exercise {
  id: string            // "u4-ex07", stable forever (progress keys on it)
  kind: "drill" | "predict-output" | "fix-the-bug" | "mini-project"
  difficulty: 1 | 2 | 3
  prompt: string        // markdown
  starter: string
  tests: Test[]         // hidden
  hints: string[]       // 1–3, from nudge to near-answer
  solution: string      // reference solution
  concepts: string[]    // e.g. ["for", "range"], for review and coverage
}
Test = { kind: "call", expr: string, expect: unknown, msg: string }        // call a function
     | { kind: "io", stdin: string, stdout: string, msg: string }           // CodeRunner style, exact output
     | { kind: "assert", code: string, msg: string }                         // free-form checks (classes, mutation)
     | { kind: "uses", require?: string[], forbid?: string[], msg: string }  // AST check: "match", "if", "while", "import math" …
```
`predict-output` exercises compare the learner's typed answer with the real output of `solution`. The `io` kind matters: the UE grades in CodeRunner on exact stdout, so the site should train that habit.

## Build-time check
`npm run check` starts CPython (same minor version as the bundled Pyodide), runs every exercise's tests against its `solution`, and also confirms that `starter` **fails** at least one test (so no exercise is solved from the start). Any mismatch fails the build. It runs before `npm run build`.

## Exercise ramp per unit
About 60 % drills (one concept, 3–8 lines), 15 % predict-output, 15 % fix-the-bug, then 1–3 harder tasks that combine the unit with earlier ones. Difficulty rises within the unit. Mini projects start at chapter 7 (classes): multi-step tasks with several test groups, robotics/AI flavour, e.g. a grid robot that follows commands, a sensor-reading filter, an occupancy-grid class, a battery/state class with invariants, a tiny perceptron with lists, a line-following state machine, grayscale image steps that are **not** the merit-point riddles.

## Exercise style guide
Exercises should read like the UE task sheets and the exam programming tasks, so practice transfers straight to the exam. The rules below come from `vault:materials/exercises/Task Sheet 00–04 …pdf`, the class snippets, and `vault:exercises/Task Sheets 1–2 – Exam Theory.md`. That note summarises the 17 Moodle task-sheet questions and the exam 1 format. The Moodle sample exams are not in the vault, so this guide is based on those sources only. When a sample exam is saved to the vault, check the guide against it.

**Format the site copies.** In both the UE and the exam, answers go into Moodle **CodeRunner**. You write a whole program, Moodle runs it on several hidden inputs and compares stdout **character by character**. The VO exam adds theory questions ("it must be clear from the answer that the topic is sufficiently mastered"). The site uses the same set-up: an editor, hidden test inputs and exact output.

**How a task is posed**
- One short paragraph in plain English, second person or imperative: "Write a program that reads two integers and prints …". It names the input in order, says what to compute, and gives the **exact output text**.
- Always one or two **worked examples** as an input/output table:

  | Input | Output |
  | --- | --- |
  | `290` | `100 Euro: 2`<br>`50 Euro: 1`<br>`20 Euro: 2` |

- Every message is spelled out in full, punctuation included (`Input is invalid!`, `The three sides form a right triangle!`). Output strings often end in `!` or `?` and often mix fixed text with a value: `f"Value of variable {number} is odd!"`, `print("Is it hot?", is_hot)`.
- Wording is precise, and the precision is part of the test: "subtract num1 **from** 3·num2", "inclusive", "quotient without remainder", "cut off the decimals". The site keeps these phrasings in some tasks on purpose.
- Construct rules appear in the prompt, e.g. "The use of the match statement is necessary." The site enforces them with a `uses` test, so a correct output built with `if` still fails that check, as in Moodle.
- Variable names come from the task (`num1`, `num2`, `first_variable`, `money`, `age`, `is_cold`), in snake_case.
- Sometimes the starter code is given and you only fill in a part (e.g. variables already set, "print the results").

**Input/output conventions**
- Input comes from `input()`, one value per line, in the stated order. Convert explicitly: `int(input())`, `float(input())`, booleans via `bool(int(input()))` (0/1).
- **No prompt text** in `input()` unless the expected output shows it. The class snippets use prompts (`input("Enter a number: ")`); the graded tasks don't. Each prompt says which applies.
- Number type matters in output: `9.0` vs `9`; `/` and `math.pow` give floats. The prompt says which one is expected, or the example shows it.
- No extra or debug prints. Several results go on separate lines, in the given order.
- For loops and lists, the expected output is often `print(i, j)` pairs, a printed list (`[1, 2, 3]`), or a `" ".join(...)` sentence.

**Question types (map to `kind`)**
| Type in the UE / exam | Site `kind` | Example shape (original, not from the course) |
| --- | --- | --- |
| Read values → calculate → print several results | drill (`io`) | read 3 numbers, print sum, integer quotient, remainder, power |
| Classify an input into ranges or categories, invalid case last | drill (`io`) | battery level 0–100 → `Low`/`Medium`/`Full`, else `Input is invalid!` |
| Choose by value with `match`, often with "match required" | drill (`io` + `uses`) | robot command `"F"`, `"B"`, `"L"`, `"R"` → action text, `case _` → error |
| Split an amount greedily with `//` and `%` | drill (`io`) | seconds → hours, minutes, seconds; skip zero lines |
| Check a geometric/logic condition, most specific case first | drill (`io`) | three angles → triangle type |
| Booleans and logic operators, print `Question? True/False` lines | drill (`io`) | sensor flags → `Is the path clear? False` |
| What does this code print? (class-slide style snippets with `zip`, `enumerate`, `while` over a string, aliasing) | predict-output | given snippet → type the exact output |
| Code that almost works (wrong type cast, `x == 1 or 2`, `<` vs `<=`, wrong `elif` order, prompt text in output) | fix-the-bug | make it pass the tests |
| Rewrite `match` ↔ `if/elif/else` | drill (`uses`) | same behaviour, other construct |
| Write a function / class with given name and signature (from ch. 6 on; UE test 3 covers functions and classes) | drill (`call`/`assert`) | `def clamp(value: float, low: float, high: float) -> float:` |
| Short theory question (VO exam) | predict-output or a small multiple-choice in the prompt | "Why does `a, b = b, a` need no helper variable?" (answer checked as a choice) |

**Difficulty**
- **1:** one concept, 1–2 inputs, single output line. Reads like a class snippet with one change.
- **2:** task-sheet level. 2–4 inputs or branches, an invalid-input case, boundary values tested (e.g. 12/13, 0, negative). Most exercises sit here.
- **3:** exam level. Combines two or three ideas (loop + branch + string formatting), several output lines, a construct rule, and test inputs chosen to catch the classic traps from the Exam Theory note (part 4).
- Hidden tests always include the examples shown, the boundaries, and one invalid or edge input.

**Originality.** Take the shape of the course tasks (ATM, age ranges, triangle, weather flags) but change the story, numbers, messages and structure. Never reproduce a Moodle question, its wording or its author solution. Prefer robotics/AI settings (sensors, motors, commands, grids) where they fit naturally.

## Content rules
Exercises are written fresh, grounded in the VO notes, in the lecturer's conventions (PEP 8 names, type hints where they help, private `__attrs` in classes). No copying of graded material, quiz questions or merit-point riddles. No invented course facts (dates, grading). Reference docs: docs.python.org.

## Stack
- **Vite + TypeScript, no framework at first.** A few pages and one editor do not need React; plain TS keeps the build small and fast. Can add Preact later if state gets messy.
- **CodeMirror 6** for the editor: light, good on mobile, Python mode, accessible.
- **Pyodide**, self-hosted under `public/pyodide/` so it works offline; runs in a **Web Worker** so an endless loop can be stopped (terminate and restart the worker, with a time limit per run).
- **No backend, no accounts.** Static files served by `vite preview` on localhost. Progress in `localStorage`.
- Tests are run by a small Python harness inside the worker; the same harness runs under CPython for the build check.

## UI and access
Mobile-first, designed at 390 px wide first, then wider. Touch targets at least 44 × 44 px. Honour `prefers-reduced-motion` and `prefers-color-scheme`. Keyboard-only use works (Ctrl/Cmd+Enter runs, Esc leaves the editor). Test results announced via `aria-live`. Colour is never the only signal (pass/fail also has an icon and text). Tested in Chrome and Arc.

## Out of scope
Backend, login, sync between devices, AI tutor, grading or exam simulation with real exam questions, `tkinter`/`Graph.py` graphics (maybe a canvas shim later), packages beyond the standard library and Pillow, other courses.
