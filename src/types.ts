// Domain model. Content files in content/ are typed against these.

export type Kind = "drill" | "predict-output" | "fix-the-bug" | "mini-project";
export type Difficulty = 1 | 2 | 3;

/** A construct the `uses` test can require or forbid. See harness.py `CONSTRUCTS`. */
export type Construct =
  | "if" | "elif" | "else" | "match" | "while" | "for" | "break" | "continue"
  | "f-string" | "list-comprehension" | "slice" | "augmented-assign" | "conditional-expr"
  | "walrus" | "tuple-unpack" | "input" | "import math" | "print" | "def" | "pass" | "assert"
  | "with-step-slice" | "while-else" | "for-else" | "or-pattern" | "chained-comparison"
  | `call:${string}` | `method:${string}`;

export type Test =
  /** Evaluate `expr` after the program ran; compare with `expect` (floats with tolerance). */
  | { kind: "call"; expr: string; expect: string /* Python literal, e.g. "(1, 2.0)" */; msg: string; stdin?: string }
  /** Feed `stdin`, compare stdout exactly (trailing whitespace at the very end is ignored). */
  | { kind: "io"; stdin: string; stdout: string; msg: string }
  /** Free-form Python run after the program in the same namespace. */
  | { kind: "assert"; code: string; msg: string; stdin?: string }
  /** AST check of the source. */
  | { kind: "uses"; require?: Construct[]; forbid?: Construct[]; msg: string };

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
  kind: Test["kind"] | "predict";
  msg: string;
  stdin?: string;
  expected?: string;
  got?: string;
  error?: PyError;
  detail?: string; // plain-words explanation of the failure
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
}

export interface Progress {
  version: 1;
  exercises: Record<string, ExerciseProgress>;
  last?: string; // exercise id
  settings: Settings;
}
