// Turns a unit YAML file into a typed Unit and checks it against the schema.
// Used by the Vite plugin (build/dev) and by scripts/check.ts. Plain, erasable TS so Node can run it.

import type { Construct, Example, Exercise, Kind, Test, Unit } from "./types.ts";

const KINDS: Kind[] = ["drill", "predict-output", "fix-the-bug", "mini-project"];
const CONSTRUCTS = new Set<string>([
  "if", "elif", "else", "match", "while", "for", "break", "continue", "f-string",
  "list-comprehension", "slice", "augmented-assign", "conditional-expr", "walrus", "tuple-unpack",
  "input", "import math", "print", "def", "pass", "assert", "with-step-slice", "while-else",
  "for-else", "or-pattern", "chained-comparison",
]);

/** Milestone 1 table: drills / predict / fix / combined per unit. */
export const MILESTONE_COUNTS: Record<string, [number, number, number, number]> = {
  u1: [0, 8, 0, 0],
  u2: [8, 3, 4, 0],
  u3: [14, 5, 3, 2],
  u4: [15, 4, 4, 2],
  u5a: [10, 3, 3, 2],
  u5b: [14, 4, 4, 3],
};

export class ContentError extends Error {}

type Raw = Record<string, unknown>;

function lines(v: unknown): string {
  // `in: [3, 4]` → "3\n4\n"; strings are kept (a missing final newline is added).
  if (v === undefined || v === null) return "";
  if (Array.isArray(v)) return v.map(String).join("\n") + "\n";
  const s = String(v);
  return s === "" || s.endsWith("\n") ? s : s + "\n";
}

function normalizeTest(raw: Raw, where: string): Test {
  const msg = typeof raw.msg === "string" ? raw.msg : "";
  if ("out" in raw) {
    const stdin = lines(raw.in);
    const shown = stdin.trim() ? stdin.trim().split("\n").join(", ") : "no input";
    return { kind: "io", stdin, stdout: lines(raw.out), msg: msg || `Input: ${shown}` };
  }
  if ("expr" in raw) {
    const t: Test = { kind: "call", expr: String(raw.expr), expect: String(raw.expect), msg: msg || `${raw.expr} == ${raw.expect}` };
    if (raw.in !== undefined) t.stdin = lines(raw.in);
    return t;
  }
  if ("assert" in raw) {
    const t: Test = { kind: "assert", code: String(raw.assert), msg: msg || "Result check" };
    if (raw.in !== undefined) t.stdin = lines(raw.in);
    return t;
  }
  if ("uses" in raw || "forbid" in raw) {
    const req = (raw.uses ?? []) as string[];
    const forb = (raw.forbid ?? []) as string[];
    for (const c of [...req, ...forb]) {
      if (!CONSTRUCTS.has(c) && !/^(call|method):\w+$/.test(c)) throw new ContentError(`${where}: unknown construct "${c}"`);
    }
    const t: Test = { kind: "uses", msg: msg || "Uses the required constructs" };
    if (req.length) t.require = req as Construct[];
    if (forb.length) t.forbid = forb as Construct[];
    return t;
  }
  throw new ContentError(`${where}: a test needs one of out / expr / assert / uses`);
}

function str(raw: Raw, key: string, where: string, optional = false): string {
  const v = raw[key];
  if (v === undefined || v === null) {
    if (optional) return "";
    throw new ContentError(`${where}: missing "${key}"`);
  }
  return String(v);
}

export function normalizeUnit(raw: Raw, file: string): Unit {
  const exercises = ((raw.exercises ?? []) as Raw[]).map((e, i): Exercise => {
    const where = `${file} exercise #${i + 1} (${e.id ?? "no id"})`;
    const kind = e.kind as Kind;
    if (!KINDS.includes(kind)) throw new ContentError(`${where}: bad kind "${e.kind}"`);
    const ex: Exercise = {
      id: str(e, "id", where),
      kind,
      difficulty: Number(e.difficulty) as 1 | 2 | 3,
      title: str(e, "title", where),
      prompt: str(e, "prompt", where),
      starter: str(e, "starter", where, true),
      tests: ((e.tests ?? []) as Raw[]).map((t, k) => normalizeTest(t, `${where} test #${k + 1}`)),
      hints: ((e.hints ?? []) as unknown[]).map(String),
      solution: str(e, "solution", where),
      concepts: ((e.concepts ?? []) as unknown[]).map(String),
    };
    if (e.combined) ex.combined = true;
    if (e.show !== undefined) ex.show = String(e.show);
    if (e.showLang !== undefined) ex.showLang = e.showLang as "python" | "text";
    if (e.stdin !== undefined) ex.stdin = lines(e.stdin);
    return ex;
  });
  return {
    id: str(raw, "id", file),
    number: str(raw, "number", file),
    title: str(raw, "title", file),
    short: str(raw, "short", file),
    vaultRef: str(raw, "vaultRef", file),
    summary: str(raw, "summary", file),
    examples: ((raw.examples ?? []) as Raw[]).map((x): Example => {
      const ex: Example = { title: String(x.title), code: String(x.code) };
      if (x.note) ex.note = String(x.note);
      if (x.stdin !== undefined) ex.stdin = lines(x.stdin);
      return ex;
    }),
    exercises,
  };
}

/** Schema and milestone checks that need no Python. Returns a list of problems. */
export function validate(units: Unit[]): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const u of units) {
    if (u.examples.length < 2 || u.examples.length > 4) problems.push(`${u.id}: needs 2–4 examples, has ${u.examples.length}`);
    for (const e of u.exercises) {
      const at = `${e.id}`;
      if (ids.has(e.id)) problems.push(`${at}: duplicate id`);
      ids.add(e.id);
      if (!new RegExp(`^${u.id}-ex\\d{2}$`).test(e.id)) problems.push(`${at}: id must look like ${u.id}-ex07`);
      if (![1, 2, 3].includes(e.difficulty)) problems.push(`${at}: difficulty must be 1–3`);
      if (e.hints.length < 1 || e.hints.length > 3) problems.push(`${at}: needs 1–3 hints`);
      if (e.concepts.length === 0) problems.push(`${at}: needs concepts`);
      if (e.kind === "predict-output") {
        if (e.tests.length) problems.push(`${at}: predict-output exercises have no tests`);
      } else if (e.tests.length === 0) problems.push(`${at}: needs tests`);
      if (e.kind === "fix-the-bug" && !e.starter.trim()) problems.push(`${at}: fix-the-bug needs buggy starter code`);
    }
    const want = MILESTONE_COUNTS[u.id];
    if (want) {
      const got = [
        u.exercises.filter((e) => e.kind === "drill" && !e.combined).length,
        u.exercises.filter((e) => e.kind === "predict-output").length,
        u.exercises.filter((e) => e.kind === "fix-the-bug").length,
        u.exercises.filter((e) => e.combined).length,
      ];
      if (got.join() !== want.join()) problems.push(`${u.id}: counts drill/predict/fix/combined are ${got.join("/")}, milestone wants ${want.join("/")}`);
    }
  }
  return problems;
}
