// Domain model. Content files in content/ are typed against these.

export type Kind = "drill" | "predict-output" | "fix-the-bug" | "mini-project" | "quiz";
export type Difficulty = 1 | 2 | 3;

/** A construct the `uses` test can require or forbid. See harness.py `CONSTRUCTS`. */
export type Construct =
  | "if" | "elif" | "else" | "match" | "while" | "for" | "break" | "continue"
  | "f-string" | "list-comprehension" | "slice" | "augmented-assign" | "conditional-expr"
  | "walrus" | "tuple-unpack" | "input" | "import math" | "print" | "def" | "pass" | "assert"
  | "with-step-slice" | "while-else" | "for-else" | "or-pattern" | "chained-comparison"
  | "try" | "try-else" | "finally" | "raise" | "bare-except"
  | "class" | "classmethod" | "lambda" | "return" | "global" | "nonlocal"
  | "dict-comprehension" | "set-comprehension" | "dict-literal" | "set-literal"
  | "varargs" | "kwargs"
  | `call:${string}` | `method:${string}` | `except:${string}` | `dunder:${string}`;

export type Test =
  /** Evaluate `expr` after the program ran; compare with `expect` (floats with tolerance). */
  | { kind: "call"; expr: string; expect: string /* Python literal, e.g. "(1, 2.0)" */; msg: string; stdin?: string }
  /** Feed `stdin`, compare stdout exactly, CodeRunner-style: trailing spaces on a line and trailing
   *  empty lines don't count. `pre` runs before the program (preset variables, CodeRunner's "Test"
   *  column), `post` after it (e.g. `print(new_numbers)` for "the result is printed automatically"). */
  | { kind: "io"; stdin: string; stdout: string; msg: string; pre?: string; post?: string;
      /** The program must then stop with this uncaught exception: "ValueError" (any message) or
       *  "ValueError: text" (the exact last traceback line). It counts as one more output line. */
      raises?: string }
  /** Free-form Python run after the program in the same namespace. */
  | { kind: "assert"; code: string; msg: string; stdin?: string }
  /** AST check of the source. */
  | { kind: "uses"; require?: Construct[]; forbid?: Construct[]; msg: string };

/** One part of an exam-style quiz question (VO exam formats). */
export type QuizPart =
  /** Select one (or, with multi, all that apply). `answer` holds the indexes of the right options. */
  | { choice: string; options: string[]; answer: number[]; multi?: boolean; label?: string }
  /** A gap: free text, or a dropdown when `options` is given. Any of `answer` is accepted (case-insensitive). */
  | { blank: string; answer: string[]; options?: string[]; label?: string }
  /** "Enter the console output of …": the answer is computed by running the exercise's `show` code, then this statement. */
  | { output: string; label?: string };

export interface Example {
  title: string;
  code: string;
  note?: string;
  stdin?: string;
}

export interface Exercise {
  id: string; // "u4-ex07", stable forever (progress keys on it)
  kind: Kind;
  difficulty: Difficulty;
  title: string;
  prompt: string; // markdown
  starter: string;
  tests: Test[]; // hidden; predict-output exercises have none (the answer is compared with the solution's output)
  hints: string[]; // 1–3, nudge to near-answer
  solution: string;
  concepts: string[];
  /** Combines this unit with earlier ones (the "Combined" column of the milestone). */
  combined?: boolean;
  /** predict-output: code shown to the learner. Defaults to `solution`. Unit 1 shows pseudocode here. */
  show?: string;
  /** predict-output: language of `show` (python or pseudocode). */
  showLang?: "python" | "text";
  /** predict-output: stdin fed to the solution when computing the real output. */
  stdin?: string;
  /** quiz: the parts to answer. The submission is a JSON object {partIndex: answer}. */
  parts?: QuizPart[];
  /** quiz: a short model explanation shown once the question is solved or the solution is open. */
  explain?: string;
}

export interface Unit {
  id: string; // "u4"
  number: string; // "4", "5a"
  title: string;
  short: string; // short title for lists
  vaultRef: string; // VO note this unit follows
  summary: string; // markdown, a few paragraphs
  examples: Example[];
  exercises: Exercise[];
}

// ---------- Results (what the harness returns) ----------

export interface PyError {
  type: string; // "NameError"
  message: string;
  traceback: string; // shortened to the learner's lines
  line?: number;
}

export interface RunResult {
  stdout: string;
  error?: PyError;
  timedOut?: boolean;
  ms: number;
}

export interface TestResult {
  ok: boolean;
  kind: Test["kind"] | "predict" | "quiz";
  msg: string;
  stdin?: string;
  expected?: string;
  got?: string;
  error?: PyError;
  detail?: string; // plain-words explanation of the failure
  pre?: string; // the test's preset code, shown with a failure
}

export interface CheckResult {
  passed: boolean;
  results: TestResult[];
  timedOut?: boolean;
  ms: number;
}

// ---------- Progress (localStorage) ----------

export interface ExerciseProgress {
  solved: boolean;
  attempts: number; // number of Checks
  hintsUsed: number; // hints opened
  code?: string; // last code (or typed answer)
  solutionSeen?: boolean;
  gaveUp?: boolean;
  solvedAt?: number;
  updatedAt: number;
}

export interface Settings {
  theme: "system" | "light" | "dark";
  fontSize: number; // editor font px
  homeGradient: boolean; // the mesh gradient on the home page
}

export interface Progress {
  version: 1;
  exercises: Record<string, ExerciseProgress>;
  last?: string; // exercise id
  settings: Settings;
  settingsUpdatedAt?: number;
}
