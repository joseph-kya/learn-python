// npm run check: schema + milestone counts, then every exercise under CPython:
// the solution must pass all tests, the starter must fail at least one.
import { spawnSync } from "node:child_process";
import { validate } from "../src/content-schema.ts";
import { loadUnits } from "./load-content.ts";

const PYTHON = process.env.PYTHON ?? "python3.13";
const started = Date.now();
const units = loadUnits();
const problems = validate(units);

const exercises = units.flatMap((u) => u.exercises);
const proc = spawnSync(PYTHON, ["src/harness/harness.py", "--check-all"], {
  input: JSON.stringify(exercises),
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
});
if (proc.status !== 0) {
  console.error(proc.stderr || proc.error);
  process.exit(1);
}

type Side = { passed: boolean; timedOut?: boolean; failed: { msg: string; detail?: string; error?: string }[] };
const report = JSON.parse(proc.stdout) as { id: string; solution: Side; starter: Side }[];
for (const r of report) {
  if (!r.solution.passed) {
    const f = r.solution.failed.map((x) => `    - ${x.msg}: ${x.detail ?? ""}${x.error ? `\n      ${x.error.replaceAll("\n", "\n      ")}` : ""}`).join("\n");
    problems.push(`${r.id}: solution fails\n${f}`);
  }
  if (r.starter.passed) problems.push(`${r.id}: starter already passes every test`);
  if (r.starter.timedOut) console.log(`  (${r.id}: starter runs into the time limit, as intended for an endless-loop bug)`);
}

for (const u of units) {
  const c = (k: string) => u.exercises.filter((e) => e.kind === k).length;
  console.log(`${u.id.padEnd(4)} ${String(u.exercises.length).padStart(3)} exercises  (drill ${u.exercises.filter((e) => e.kind === "drill" && !e.combined).length}, predict ${c("predict-output")}, fix ${c("fix-the-bug")}; combined ${u.exercises.filter((e) => e.combined).length}, quiz ${c("quiz")}, mini ${c("mini-project")})`);
}
console.log(`total ${exercises.length} exercises, ${exercises.reduce((n, e) => n + e.tests.length, 0)} tests, ${Date.now() - started} ms`);

if (problems.length) {
  console.error(`\n✗ ${problems.length} problem(s):\n` + problems.map((p) => "  " + p).join("\n"));
  process.exit(1);
}
console.log("✓ every solution passes, every starter fails");
