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
  kind: "drill" | "predict-output" | "fix-the-bug" | "mini-project" | "quiz"
  difficulty: 1 | 2 | 3
  prompt: string        // markdown
  starter: string
  tests: Test[]         // hidden
  hints: string[]       // 1–3, from nudge to near-answer
  solution: string      // reference solution
  concepts: string[]    // e.g. ["for", "range"], for review and coverage
}
Test = { kind: "call", expr: string, expect: unknown, msg: string }        // call a function
     | { kind: "io", stdin: string, stdout: string, msg: string,
         pre?: string, post?: string,   // CodeRunner style, exact output; pre = preset variables (Test column), post = e.g. print(new_numbers)
         raises?: string }              // program must then stop with this uncaught exception ("ValueError" or "ValueError: msg"), e.g. after a re-raise
     | { kind: "assert", code: string, msg: string }                         // free-form checks (classes, mutation)
     | { kind: "uses", require?: string[], forbid?: string[], msg: string }  // AST check: "match", "if", "while", "import math", "try", "raise", "except:IndexError" …
```
`quiz` exercises (VO exam theory formats) have no tests but `parts: QuizPart[]`: `choice` (one, or `multi` = select all that apply), `blank` (free text or dropdown `options`, several accepted answers) and `output` (the console output of a statement, computed by running the exercise's code, so it cannot be wrong). An optional `explain` is shown after solving. `call` tests take `expect` as a Python literal string (so `9` and `9.0`, lists and tuples stay distinct).

`predict-output` exercises compare the learner's typed answer with the real output of `solution`. The `io` kind matters: the UE grades in CodeRunner on exact stdout, so the site should train that habit.

## Build-time check
`npm run check` starts CPython (same minor version as the bundled Pyodide), runs every exercise's tests against its `solution`, and also confirms that `starter` **fails** at least one test (so no exercise is solved from the start). Any mismatch fails the build. It runs before `npm run build`.

## Exercise ramp per unit
About 60 % drills (one concept, 3–8 lines), 15 % predict-output, 15 % fix-the-bug, then 1–3 harder tasks that combine the unit with earlier ones. Difficulty rises within the unit. Mini projects start at chapter 7 (classes): multi-step tasks with several test groups, robotics/AI flavour, e.g. a grid robot that follows commands, a sensor-reading filter, an occupancy-grid class, a battery/state class with invariants, a tiny perceptron with lists, a line-following state machine, grayscale image steps that are **not** the merit-point riddles.

## Exercise style guide
Exercises should read like the UE task sheets and the VO exams, so practice transfers straight to the exam. The rules below come from the Moodle task-sheet questions (`vault:exercises/Task Sheet 01–06 – questions.md`), three VO example exams (`vault:exercises/Example Exam 2025-07-09 / 2025-10-16 / 2026-02-03 – questions.md`), the class snippets, and `vault:exercises/Task Sheets 1–2 – Exam Theory.md`. Those files are copies of graded material: read them for **form**, never reuse their wording, stories, numbers or messages.

**Two exam formats the site copies.**
- **UE (task sheets and UE tests):** every question is a CodeRunner program. You get a short prompt, sometimes a preloaded first line, and a table of examples; Moodle runs hidden tests and compares stdout.
- **VO exam (100 min, ~7–11 questions, ~100 points):** a mix of CodeRunner programs (about half the points: input loops, small classes, list-building functions) and theory questions in Moodle quiz formats: *select all that apply*, *dropdown gaps* in a sentence, *type the value / console output* of given statements, *assign a type or term to each item*, and occasional free-text explanations ("explain the difference between a compiler and an interpreter").

**How a programming task is posed**
- One short paragraph in plain English, imperative or second person: "Write a program that reads …", "Write a for-loop that …". It names the inputs in order, what to compute, and gives the **exact output text**.
- Always a table of worked examples. Three table shapes occur, and the site uses all three:

  | Shape | When | Example (original) |
  | --- | --- | --- |
  | `Input \| Result` | program reads stdin | `290` → `100 Euro: 2` … |
  | `Test \| Input \| Result` | variables are **preset by the test** ("`numbers` is already defined in the test cases, do not read it") and the result variable "is printed automatically" | `readings = [4, 9, 1]` + input `1` → `[9, 1]` |
  | `Test \| Result` | functions and classes (from ch. 6): the test calls `print(f(…))` | `print(clamp(12, 0, 10))` → `10` |
- The prompt often states the type of each value ("int variables `num1` and `num2` and the float variable `num3`") and the **construct to use** ("Use the match statement", "Write a while-loop", "Use list slicing").
- **Construct rules** are explicit and enforced: "The use of the match statement is necessary, we do not allow other branching structures", "Do not use loops (for or while)", "Do not use loops outside of list comprehension", "Do not use `reverse()` or `reversed()`", "You must use one list comprehension only", "Do not check the index using if or len() — catch the exception". The site enforces them with `uses` tests (`require` / `forbid`, AST-based, so a `for` inside a comprehension does not count as a loop).
- **Preloaded first line:** the answer box often starts with the read and a comment, e.g. `n = int(input()) # Read the value of n from the console`, or a comment like `# numbers is read from the input (no need to write anything here)`. The site's `starter` does the same.
- Every message is spelled out in full, punctuation included: `Input is invalid!`, `Invalid input!`, `Empty list!`, `Index out of range!`, `Error: Unequal lengths!`, `Character not found.`. Fixed text often mixes with values: `"<n> occurs <k> time(s)"`, `"You entered <n> numbers …"`. Error and edge cases are part of nearly every task.
- Wording is precise and the precision is tested: "subtract num1 **from** …", "inclusive", "quotient without/with remainder", "cut off the decimals", "start (inclusive index), end (exclusive index)", "in ascending order", "from 9 to 0".
- Variable names come from the task (`num1`, `first_variable`, `random_index`, `new_numbers`, `flipped_list`, `day_of_week`), snake_case.
- Notes and tips are added under the prompt ("Tip: use the operators // and %", "Hint: iterate with a step of 2", "Note: assume n > 0"). The site keeps such notes short and puts real help into the hints.

**Input/output conventions**
- Input comes from `input()`, one value per line, in the stated order. Convert explicitly: `int(input())`, `float(input())`, booleans via `bool(int(input()))` (0/1) or by comparing the text (`input() == "True"`).
- **Lists come in on one line**, separated by `", "` (comma and space) and read with `input().split(", ")`; an **empty line** means an empty list. Space-separated lines use `split()`.
- **Input loops end on an empty line** (`while (line := input()) != "":`), a common exam task.
- **No prompt text** in `input()` unless the expected output shows it. When it does, the prompt appears in the output without the typed value (`Enter a number: 2*4711 = 9422`).
- Number type matters in output: `9.0` vs `9`; `/` and `math.pow` give floats.
- **Comparison is exact per character, except trailing spaces on a line** ("Do not worry about the space after the last number"). The site's checker ignores trailing whitespace at line ends and trailing empty lines, nothing else. The diff still shows them as `·` so the learner sees them.
- No extra or debug prints. Several results go on separate lines, in the given order. Lists and tuples are printed with `print(the_list)` (`[1, 2, 3]`, `(1, 2, 3)`, `(100,)`).

**Question types (map to `kind`)**
| Type in the UE / exam | Site `kind` | Example shape (original, not from the course) |
| --- | --- | --- |
| Read values → calculate → print several results | drill (`io`) | read 3 numbers, print sum, integer quotient, remainder, power |
| Classify an input into ranges or categories, invalid case last | drill (`io`) | battery level 0–100 → `Low`/`Medium`/`Full`, else `Input is invalid!` |
| Choose by value with `match`, "match required" | drill (`io` + `uses`) | robot command `"F"`, `"B"`, `"L"`, `"R"` → action text, `case _` → error |
| Split an amount greedily with `//` and `%` | drill (`io`) | seconds → hours, minutes, seconds |
| Loop over digits with `% 10` and `// 10`, or a counting/accumulating loop with one-line output | drill (`io` + `uses: for/while`) | digit sum and digit count of a serial number |
| Read until an empty line, then summarise | drill (`io`) | log of charge values → count, total, maximum |
| Preset list or string (Test column), slice / comprehension / method, result printed automatically | drill (`io` with `pre` and `post`, `uses`/`forbid`) | `readings` preset, keep the last `k` with a slice, no loops |
| Step-by-step list changes, print after each step | drill (`io`) | task queue: insert, remove, pop, print each state |
| What does this code print? | predict-output | snippet with `zip`, `enumerate`, slicing, aliasing |
| Code that almost works | fix-the-bug | `x == 1 or 2`, `<` vs `<=`, wrong `elif` order, prompt text in output, `list.append` returning `None` |
| Rewrite `match` ↔ `if/elif/else` | drill (`uses`) | same behaviour, other construct |
| Select all that apply (properties, equivalent expressions, required statement kinds, terminology) | **quiz** (`choice`, `multi`) | which conditions are equivalent to `not (a or b)`? |
| Fill a gap / choose from a dropdown (memory-model cells, naming conventions, feature names, a type per variable) | **quiz** (`blank`, optional `options`) | "`MAX_SPEED` is upper case because it is meant as a [constant]" |
| Type the value or console output of given statements | **quiz** (`output`, computed by running the code) | after `first, *rest = 7, 8, 9`: output of `print(rest)` |
| Free-text explanation (VO) | **quiz** with statements to judge (`choice`) plus an `explain` model answer shown after solving | "which statements about interpreters are true?" |
| Write a function / class with given name and signature (from ch. 6) | drill (`io` with `post`, `assert`) | `def clamp(value: float, low: float, high: float) -> float:` |

**Difficulty**
- **1:** one concept, 1–2 inputs, a single output line or a single gap. Reads like a class snippet with one change.
- **2:** task-sheet level. 2–4 inputs or branches, an invalid or empty case, boundaries tested (12/13, 0, negative, empty list, index just out of range). Most exercises sit here.
- **3:** exam level. Combines two or three ideas (loop + branch + formatting, or list building + validation), several output lines, a construct rule, and test inputs chosen to catch the classic traps (Exam Theory note, part 4).
- Hidden tests always include the examples shown, the boundaries, and one invalid, empty or edge input.

**Originality.** Take the shape of the course tasks (ranges, ATM split, triangle, digit loops, list edits, slicing with preset lists, exam theory formats) but change the story, numbers, messages and structure. Never reproduce a Moodle or exam question, its wording, its data or its author solution; a task that matches a graded question in shape *and* story is rewritten. Prefer robotics/AI settings (sensors, motors, commands, grids) where they fit naturally.

## Content rules
Exercises are written fresh, grounded in the VO notes, in the lecturer's conventions (PEP 8 names, type hints where they help, private `__attrs` in classes). No copying of graded material, quiz questions or merit-point riddles. No invented course facts (dates, grading). Reference docs: docs.python.org.

## Stack
- **Vite + TypeScript, no framework at first.** A few pages and one editor do not need React; plain TS keeps the build small and fast. Can add Preact later if state gets messy.
- **CodeMirror 6** for the editor: light, good on mobile, Python mode, accessible.
- **Installable app (PWA)**: `public/manifest.webmanifest` plus a build-generated service worker (`scripts/sw.template.js`) that precaches the app shell and caches Pyodide on first use, so the installed app opens offline on macOS, Windows, iOS and Android.
- **Pyodide**, self-hosted under `public/pyodide/` so it works offline; runs in a **Web Worker** so an endless loop can be stopped (terminate and restart the worker, with a time limit per run).
- **No backend, no accounts.** Static files served by `vite preview` on localhost. Progress in `localStorage`.
- Tests are run by a small Python harness inside the worker; the same harness runs under CPython for the build check.

## UI and access
Mobile-first, designed at 390 px wide first, then wider. Touch targets at least 44 × 44 px. Honour `prefers-reduced-motion` and `prefers-color-scheme`. Keyboard-only use works (Ctrl/Cmd+Enter runs, Esc leaves the editor). Test results announced via `aria-live`. Colour is never the only signal (pass/fail also has an icon and text). Tested in Chrome and Arc.

## Out of scope
Backend, login, sync between devices, AI tutor, grading or exam simulation with real exam questions, `tkinter`/`Graph.py` graphics (maybe a canvas shim later), packages beyond the standard library and Pillow, other courses.
