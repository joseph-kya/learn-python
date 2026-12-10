# Course map: Programming 1 (ISOP, WS 2026-27)

"Introduction to Structured and Object-Based Programming", AAU Klagenfurt. VO by Martin Hitz, UE (task sheets) by Diego Correa da Silva.
This file says what the course covers so the site's exercises can follow it. It is not a copy of the course.

**Paths.** `vault:` means
`~/Library/Mobile Documents/iCloud~md~obsidian/Documents/Vault/University/Robotics and AI/Semester 1/Programming 1/`.
VO notes are in `vault:slides/`, slide PDFs and example code in `vault:materials/`, UE sheets in `vault:materials/exercises/`.
The vault is read-only for this project.

---

## Lecturer's conventions (apply to every exercise)

| Topic | What the course does | Source |
| --- | --- | --- |
| Python version | The VO demo runs Python 3.12.4 on macOS. The UE says to install 3.13. `match` needs 3.10 or newer. | `slides/2 …md` "Using Python"; TS00 p. "Python Tools" |
| Naming | PEP 8: `lower_case_with_underscores` for variables and functions (`max_take`, `comp_turn`), `UPPER_CASE` for constants (`PI`, `ABSOLUTE_ZERO`), `CapWords` for classes (`Fraction`, `GrayScaleImage`). | `slides/3 …md` "valid names", "Constants" |
| Type hints | Used often and encouraged ("use type annotations wherever they clarify matters"): `x: int = 7`, `def scale (x:float, y:float) -> tuple[int, int]:`, `str \| tuple[int, int]`, `from __future__ import annotations` for class names. Checked with mypy, ignored at run time. | `slides/3 …md` "Data type annotations"; `materials/Graph.py`, `UBOLive.py` |
| Code style | Lecturer writes `def name (params)` with a space before `(`, indents with tabs, puts short comments at line ends, and writes `# GLOBAL VARIABLES` / `# FUNCTIONS` section headers. The UE uses 4 spaces. **Site choice: 4 spaces, PEP 8.** | `materials/*.py`; `exercises/Task Sheets 1–2 – Exam Theory.md` part 4 |
| Classes | Instance variables are private with a double underscore (`self.__num`), read through getters (`get_num()`). Class constants as class variables (`BLACK, WHITE = 0, 0xFF`). Class invariants checked with `assert`. | `slides/7 …md`; `materials/GrayScaleImage_two_more_methods.py` |
| Output | VO uses `print(a, b, c)` and f-strings (`str.format` called "rather obsolete"). UE uses f-strings. | `slides/5 …md` "Formatting" |
| Input | Programs read with `input()` and convert (`float(input("Radius: "))`). UE answers are graded in **CodeRunner** on exact stdout: no extra prompts, exact spelling. | `materials/CircleAreaInput.py`; Exam Theory part 4 |
| Libraries | Standard library only in early chapters: `math`, `random`, `time`, `sys`. Course helper `Graph.py` (tkinter) for drawing; `Nonblocking.py` for live input; Pillow (`PIL.Image`) for grayscale images. | `slides/4 …md` "Simple graphics"; `materials/*.zip` |
| Notation | Structograms (Nassi–Shneiderman) and flowcharts for algorithms. | `slides/1 …md`, `slides/4 …md` |
| Example domains | Nim matchstick game (runs through ch. 1, 4, 6), circle area, factorial, binomial coefficient, Austrian grades 1–5, random walk, bouncing ball, Sudoku, class `Fraction`, `Stack`, grayscale images, bouncing-ball simulation `UBO`, numerical differentiation, counting characters. | per chapter below |
| On AI | Preamble: do the programming yourself; use AI as a tutor for explanations. The site should support this (hints, not answers). | `slides/0 …md` "Objectives" |

**Browser limits (Pyodide).** `tkinter` (so `Graph.py`) and `Nonblocking.py` do not run in the browser. Pillow does. `input()` works if the site feeds stdin.

---

## Units in VO order

### 0 Course organisation
`slides/0 Course Organisation – Programming 1.md`. Admin only, no exercises. Objectives list includes topics without slides yet (see "Known gaps").

### 1 Foundations of programming
`slides/1 Foundations of Programming.md`, `materials/01 … slides.pdf`
- What programming is; compiled vs interpreted vs hybrid (bytecode); data, bits, data types.
- Variables (classical model), algorithms and their properties.
- Statements: assignment, sequence, branching, repetition (head- and foot-controlled loops), subroutines.
- Structograms and flowcharts; Nim as an algorithm.
- **Exercise fit:** language-free. Best as predict-the-result and trace-the-algorithm questions, not coding.

### 2 A first contact with Python
`slides/2 A First Contact with Python.md`, `materials/First.py`, `CircleAreaInput.py`
- Interactive vs script use, `print`, `input`, `float()`.
- What happens on `python3 file.py` (tokenize, parse, bytecode, `__pycache__`).
- Comments, docstrings, mandatory indentation, `IndentationError`/`TabError`, joining lines with `;`, splitting with `\` and brackets.
- Swap with a helper variable.

### 3 Variables, data types and expressions
`slides/3 Variables, Data Types and Expressions.md`
- Names refer to objects; type belongs to the value; type annotations; `NameError`; identifier rules; PEP 8 names.
- Parallel assignment, `+=` and friends, constants by convention.
- Memory model: heap objects, references, `id()`, reference counts.
- `int` (unbounded, bases, bit ops `& | ^ ~ << >>`), `float` (inexactness), `complex`, `bool`, `None`, `str` basics.
- Precedence and associativity, implicit promotion `bool → int → float → complex`, casting, left-to-right and lazy `and`/`or`, walrus `:=`.

### 4 Control structures I
`slides/4 Control Structures I.md`
- `if`/`else`, nested ifs, `if`/`elif`/`else`, `match`/`case`, conditional expression.
- `while`, `for` over `range`, factorial both ways, input loops that end on empty input.
- Nim game program, `break`, `continue`, `while … else`/`for … else`, `assert`, `pass`.
- Simple graphics with `Graph.py`: random walk, circle and spiral approximation, bouncing ball.

### 5 Sequence types (+ 5.1 Loops, 5.2 Lists tutorials)
`slides/5 Sequence Types.md`, `slides/5.1 Loops (Task Sheet 3).md`, `slides/5.2 Lists (Task Sheet 4).md`, `materials/exercises/class4.zip`
- `str`, `list`, `tuple`, `range`, `bytes`, `bytearray`; memory model of sequences; arrays vs lists.
- Common operations: indexing, negative indices, slicing with step, `in`, `+`, `*`, `len`, `min`, `max`, `count`, `index`.
- `for` over sequences, `enumerate`, `zip`, changing a list while iterating.
- Mutable vs immutable, aliasing (`b = a`), shallow copies, nested lists.
- List methods (`append`, `extend`, `insert`, `remove`, `pop`, `sort`, `reverse`, …), list comprehensions.
- Tuples, packing and unpacking.
- String methods: `split`, `join`, `find`, `index`, `rfind`, `partition`, `replace`, `upper`/`lower`/`title`, `startswith`, `isdigit`/`isalpha` …; f-strings with format specs (`:.3f`, widths, alignment).

### 6 Functions — built (`content/u6.yaml`)
`slides/6 Functions.md`
- Defining and calling functions, `return`, `None`-returning procedures, useful built-ins.
- Binomial coefficient; Nim restructured with subroutines; modules and `import`.
- Sudoku as a running example (checking; desktop tkinter drawing omitted in the browser).
- Scopes: global, function, block; `global`, `nonlocal`, local functions.
- Positional, optional (default), keyword, `*args`/`**kwargs`, argument unpacking.
- Parameter passing in Python (object references; mutable arguments).
- Functions as objects, `lambda`, numerical differentiation (`Graph.py` plotting omitted in the browser).

### 7 Classes and objects — built (`content/u7.yaml`)
`slides/7 Classes and Objects.md`, `materials/GrayScaleImage_two_more_methods.py`, `materials/UBOLive.py`
- Classes as user-defined types; `Fraction` from version 0.1 to 1.2.
- Instance variables (private `__x`), methods, `self`, constructors with optional parameters, getters, mutators.
- Class invariants with `assert`; `Stack` on top of a list.
- Class variables, class methods (`@classmethod`), summary of method kinds.
- Special methods: `__str__`, `__float__`, `__eq__`/`__lt__`/…, `__add__`/`__mul__`/…, mixed operands with `isinstance` and `NotImplemented`.
- Sudoku as a class; grayscale pixel grids (negative, binarize — **not** the merit-point riddles); bouncing-ball simulation (`UBO`) described conceptually without tkinter.
- **Note:** the "Ideas for exercises (riddles for merit points)" in this chapter (blur, flip, spread, solarize, histogram) earn merit points. The site does not offer them or their solutions.

### 8 Dictionaries and sets — built (`content/u8.yaml`)
`slides/8 Dictionaries and Sets.md`
- `dict`: creation, keys must be hashable, access, `get`, `setdefault`, `pop`, `popitem`, `update`, `|`, views, iteration, insertion order.
- Counting characters (case-insensitive, sorted output).
- `globals()`, `locals()`, `vars()`; dictionary comprehensions.
- `set`/`frozenset`: creation, set comprehensions, `| & - ^`, subset tests, iteration (no order), mutating methods.

### 9 Exception handling — built (`content/u9.yaml`)
`slides/9 Exception Handling.md`, `materials/exercises/Tutorial slides – Error Handling.pdf`
- Why exceptions; error codes vs exceptions; `try`/`except`, specific handlers, `as`, `else`, `finally`.
- `ask_user()` input loop; common built-in exceptions.
- UBO command processing; `raise`; `Fraction` revisited; custom exception classes (`class MyError(Exception)`).

### Known gaps
The course objectives (`slides/0 …md`) list **recursion**, **derived classes (inheritance)** and **reading UML class diagrams**. No VO slides cover them yet, and units 6–8 deliberately leave inheritance/derived classes out until notes exist. (On Moodle, chapter 9's PDF is named "Control Structures IV", so a Control Structures II/III may still come.)

---

## What the UE task sheets drill (topics only)

Task sheets have no points; they are practice. Answers are checked in CodeRunner (exact output).

| Sheet | Topics | Source |
| --- | --- | --- |
| TS0 Introduction | Organisation, tools (Python 3.13, PyCharm/VS Code), UE test contents. | `materials/exercises/Task Sheet 00 – Introduction.pdf` |
| TS1 Variables and logic operators | `print`, data types, `input`, f-strings, string repetition/concat, type casts, `import math` forms, arithmetic (`//`, `%`, `**`), augmented assignment, comparisons, `not`/`and`/`or`, swapping. | `Task Sheet 01 …pdf`, `Task Sheet 01 – snippets/`, `exercises/Task Sheets 1–2 – Exam Theory.md` |
| TS2 if, else and match | `if`, `if/else`, `if/elif/else`, nested ifs, booleans from input, `match`/`case` incl. `_` and `\|`, converting match ↔ if. Patterns: ranges, even/odd, ATM change with `//` and `%`, triangle check. | `Task Sheet 02 …pdf`, snippets, Exam Theory note |
| TS3 Loops | `for` over lists and `range`, `if`/`match` inside loops, `zip`, `enumerate`, `while True`, counting `while`, walking a string with `while`. | `Task Sheet 03 – Loops.pdf`, snippets, `slides/5.1 …md` |
| TS4 Lists | Creating lists, `len`, indexing (incl. `-1`), changing elements and aliasing, loops over lists, `append`, `join`, `sort`, `index`, `reverse`, tuples and unpacking. | `Task Sheet 04 – Lists.pdf`, `class4.zip`, `slides/5.2 …md` |
| Tutorial: Strings | Creating strings, indexing, `join`/`split`, `lower`/`upper`/`swapcase`, `index`/`find`/`replace`. | `Tutorial slides – Strings.pdf` |
| Tutorial: Error handling | `try`/`except` with named errors, `as e`, `else`, `finally`. (The slide catches `"Hi"/10` as `ValueError`; it raises `TypeError`. Don't repeat that in exercises.) | `Tutorial slides – Error Handling.pdf` |

UE test topics listed in TS0: test 1 = basics, I/O, operators, code blocks, loops; test 2 = arrays, tuples, sets, slicing, sort/insert/append, list comprehensions, strings; test 3 = matrices, dictionaries, mixed structures, functions, classes and methods.

## Secondary: prep course
`…/Preparatory Courses/Programming Prep/` (slides 0–6, Jupyter notebooks: guessing game, planet game, `Bear` class). Same basics at a gentler pace. Use only for extra warm-up ideas.
