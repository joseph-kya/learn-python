// npm run check:physics: every twin over many seeds. For each draw it checks that the numbers avoid the sheet's own,
// every answer evaluates to a finite value in its declared range, units parse and fit, the worked steps give the same
// answers, named slips differ from the answer, the reference answer passes the checker and an empty or a 30 %-off
// answer does not. Then CPython + SymPy recomputes every answer independently (scripts/physics_ref.py).
import { spawnSync } from "node:child_process";
import { checkPart, compareExpressions, forceAnswer, forceInput, forceOptions, unitAnswer } from "../src/physics/check.ts";
import { readExpression, readUnit } from "../src/physics/expr.ts";
import { block, plain } from "../src/physics/format.ts";
import { SHEETS, avoidsSheet, label, paramsFor, referenceInputs } from "../src/physics/sheets.ts";
import type { NumberField, P, Part, Twin } from "../src/physics/types.ts";
import { sameDim } from "../src/physics/units.ts";

const SEEDS = Number(process.env.PHYSICS_SEEDS ?? 200);
const PYTHON = process.env.PYTHON ?? "python3.13";
const started = Date.now();
const problems: string[] = [];
const fail = (twin: Twin, seed: number, msg: string) => {
  if (problems.length < 200) problems.push(`${twin.id} seed ${seed}: ${msg}`);
};

type Answer = number[] | string | { unit: string } | { forces: string[] } | null; // numbers per field, an expression, a unit, a force set, or null (self)
const records: { id: string; seed: number; p: P; answers: Answer[]; options?: (number[] | null)[]; choiceTexts?: (string | null)[] }[] = [];

const ids = new Set<string>();
function fields(part: Part): NumberField[] {
  return part.kind === "number" ? [part] : part.kind === "vector" ? part.fields : [];
}

for (const sheet of SHEETS) {
  for (const twin of sheet.twins) {
    if (ids.has(twin.id)) problems.push(`duplicate id ${twin.id}`);
    ids.add(twin.id);
    if (twin.hints.length !== 3) problems.push(`${twin.id}: needs 3 hints (principle, relations, equations set up)`);
    for (const part of twin.parts) {
      for (const f of fields(part)) {
        try {
          readUnit(f.unit === "" ? "m/m" : f.unit);
        } catch (e) {
          problems.push(`${twin.id}: unit "${f.unit}" does not parse: ${(e as Error).message}`);
        }
      }
    }
    const seen = new Set<string>();
    for (let s = 1; s <= SEEDS; s++) {
      const seed = (s * 2654435761) >>> 0;
      let p: P;
      try {
        p = paramsFor(twin, seed);
      } catch (e) {
        fail(twin, seed, `no parameters: ${(e as Error).message}`);
        continue;
      }
      seen.add(JSON.stringify(p));
      if (!avoidsSheet(twin, p)) fail(twin, seed, "repeats a sheet value");
      // prompt, labels, hints, steps, figure must render without throwing or NaN
      const texts = [twin.prompt(p), ...twin.parts.map((x) => label(x.label, p)), ...twin.hints.map((h) => h(p)), twin.figure?.(p) ?? ""];
      const steps = twin.steps(p);
      texts.push(...steps.map((x) => x.text));
      for (const t of texts) if (/NaN|undefined|Infinity/.test(t)) fail(twin, seed, `text shows NaN/undefined: ${t.slice(0, 120)}`);
      if (s === 1) for (const t of [twin.prompt(p), ...steps.map((x) => x.text)]) block(t);
      const answers: Answer[] = [];
      const options: (number[] | null)[] = [];
      const choiceTexts: (string | null)[] = [];
      twin.parts.forEach((part, i) => {
        const fs = fields(part);
        if (fs.length) {
          const vals = fs.map((f) => f.answer(p));
          answers.push(vals);
          vals.forEach((v, j) => {
            if (!Number.isFinite(v)) fail(twin, seed, `part ${i} field ${j} answer is not finite`);
          });
          const range = twin.ranges?.[i];
          if (range && !(Math.abs(vals[0]) >= range[0] && Math.abs(vals[0]) <= range[1])) fail(twin, seed, `part ${i} answer ${vals[0]} outside the plausible range [${range}]`);
          // named slips must differ from the answer by more than the tolerance
          fs.forEach((f, j) => {
            const tol = Math.max(f.tol ?? 0.01, 0.01);
            for (const [sv, msg] of f.slips?.(p) ?? []) {
              if (!Number.isFinite(sv)) fail(twin, seed, `part ${i} slip "${msg}" is not finite`);
              else if (Math.abs(sv - vals[j]) <= 2.5 * tol * Math.abs(vals[j]) + (f.abs ?? 0)) fail(twin, seed, `part ${i} slip "${msg}" is too close to the answer (${sv} vs ${vals[j]})`);
            }
          });
        } else if (part.kind === "expr") {
          answers.push(part.answer(p));
          const names = Object.keys(part.symbols);
          const ref = readExpression(part.answer(p), names);
          for (const [src, msg] of part.slips?.(p) ?? []) {
            const r = compareExpressions(readExpression(src, names), ref, part, seed);
            if (r.result !== "different") fail(twin, seed, `part ${i} expression slip "${msg}" is not different from the answer`);
          }
        } else if (part.kind === "unit") {
          const uAns = unitAnswer(part, p);
          try {
            readUnit(uAns);
          } catch (e) {
            fail(twin, seed, `part ${i} unit "${uAns}" does not parse: ${(e as Error).message}`);
          }
          answers.push({ unit: uAns });
        } else if (part.kind === "choice") {
          const opts = part.options(p);
          const a = part.answer(p);
          if (!(a >= 0 && a < opts.length)) fail(twin, seed, `part ${i} choice answer ${a} out of range`);
          if (new Set(opts).size !== opts.length) fail(twin, seed, `part ${i} has duplicate options`);
          if (part.reasons && part.reasons(p).length !== opts.length) fail(twin, seed, `part ${i} reasons length mismatch`);
          answers.push([a]);
          options.push(part.optionValues?.(p) ?? null);
          choiceTexts.push(plain(opts[a] ?? ""));
          return;
        } else if (part.kind === "forces") {
          const opts = forceOptions(part, p);
          const want = forceAnswer(part, p);
          const ids = opts.map((o) => o.id);
          if (new Set(ids).size !== ids.length) fail(twin, seed, `part ${i} has duplicate force ids`);
          if (!want.length || want.some((w) => !ids.includes(w))) fail(twin, seed, `part ${i} force answer ${want} is not in the options`);
          if (want.length === ids.length) fail(twin, seed, `part ${i} force checklist has no distractor`);
          answers.push({ forces: want });
        } else answers.push(null);
        options.push(null);
        choiceTexts.push(null);
      });
      // worked steps give the same answers
      for (const step of steps) {
        if (step.part === undefined) continue;
        const part = twin.parts[step.part];
        if (step.expr !== undefined && part.kind === "expr") {
          const names = Object.keys(part.symbols);
          const r = compareExpressions(readExpression(step.expr, names), readExpression(part.answer(p), names), part, seed);
          if (r.result !== "same") fail(twin, seed, `step for part ${step.part} gives a different expression (${step.expr})`);
        } else if (step.unit !== undefined && part.kind === "unit") {
          const gotU = readUnit(step.unit);
          const wantU = readUnit(unitAnswer(part, p));
          if (!sameDim(gotU.dim, wantU.dim) || Math.abs(gotU.factor / wantU.factor - 1) > 1e-9) {
            fail(twin, seed, `step for part ${step.part} gives unit ${step.unit}, answer is ${unitAnswer(part, p)}`);
          }
        } else if (step.value !== undefined) {
          const fs = fields(part);
          const want = fs.length ? fs[step.field ?? 0].answer(p) : part.kind === "choice" ? part.answer(p) : NaN;
          if (!(Math.abs(step.value - want) <= 1e-6 * Math.max(1, Math.abs(want)))) fail(twin, seed, `step for part ${step.part} computes ${step.value}, the answer is ${want}`);
        }
      }
      const covered = new Set(steps.filter((x) => x.part !== undefined).map((x) => x.part));
      twin.parts.forEach((part, i) => {
        if (part.kind !== "self" && part.kind !== "forces" && !covered.has(i)) fail(twin, seed, `no worked step gives part ${i}`);
      });
      // the reference answer passes the checker; empty and 30 %-off answers do not
      twin.parts.forEach((part, i) => {
        const ref = referenceInputs(part, p);
        const r = checkPart(part, ref, p);
        if (r.verdict !== "pass") fail(twin, seed, `reference answer ${JSON.stringify(ref)} for part ${i} is not accepted: ${r.verdict} ${r.message}`);
        const empty = checkPart(part, ref.map(() => ""), p);
        if (empty.verdict === "pass") fail(twin, seed, `empty answer passes part ${i}`);
        if (part.kind === "number" || part.kind === "vector") {
          const off = fields(part).map((f) => `${f.answer(p) * 1.3 + (Math.abs(f.answer(p)) < 1e-9 ? 1 : 0)} ${f.unit === "deg" ? "°" : f.unit}`.trim());
          const r2 = checkPart(part, off, p);
          if (r2.verdict === "pass") fail(twin, seed, `a 30 %-off answer passes part ${i}`);
        }
        if (part.kind === "expr") {
          const src = part.answer(p).trim();
          const wrongExpr = src === "0" ? Object.keys(part.symbols)[0] || "1" : `1.3*(${src})`;
          const r3 = checkPart(part, [wrongExpr], p);
          if (r3.verdict === "pass") fail(twin, seed, `a 30 %-off expression passes part ${i}`);
        }
        if (part.kind === "unit") {
          const wantU = readUnit(unitAnswer(part, p));
          const wrongUnit = sameDim(wantU.dim, readUnit("kg").dim) ? "s" : "kg";
          if (checkPart(part, [wrongUnit], p).verdict === "pass") fail(twin, seed, `a wrong unit (${wrongUnit}) passes part ${i}`);
        }
        if (part.kind === "forces") {
          const want = forceAnswer(part, p);
          for (const w of want) {
            const r4 = checkPart(part, [forceInput(want.filter((x) => x !== w))], p);
            if (r4.verdict === "pass" || (want.length > 1 && r4.verdict !== "fail")) fail(twin, seed, `part ${i}: leaving out the force ${w} is not marked wrong`);
          }
          for (const o of forceOptions(part, p)) {
            if (want.includes(o.id)) continue;
            const r5 = checkPart(part, [forceInput([...want, o.id])], p);
            if (r5.verdict !== "fail") fail(twin, seed, `part ${i}: the extra force ${o.id} is not marked wrong`);
            else if (!r5.message.length) fail(twin, seed, `part ${i}: the extra force ${o.id} has no message`);
          }
        }
        if (part.kind === "choice") {
          const wrong = (part.answer(p) + 1) % part.options(p).length;
          if (checkPart(part, [String(wrong)], p).verdict === "pass") fail(twin, seed, `a wrong option passes part ${i}`);
        }
      });
      records.push({ id: twin.id, seed, p, answers, options, choiceTexts });
    }
    if (seen.size < Math.min(20, SEEDS / 4) && Object.keys(twin.params).length > 1) problems.push(`${twin.id}: only ${seen.size} different number sets over ${SEEDS} seeds`);
  }
}

// independent recomputation with SymPy
const proc = spawnSync(PYTHON, ["scripts/physics_ref.py"], { input: JSON.stringify(records), encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
if (proc.status !== 0) {
  problems.push(`SymPy reference failed:\n${proc.stderr || proc.error}`);
} else {
  const out = JSON.parse(proc.stdout) as { mismatches: string[]; checked: number; twins: number };
  problems.push(...out.mismatches.slice(0, 100));
  console.log(`SymPy recomputed ${out.checked} answers across ${out.twins} twins`);
}

const twins = SHEETS.reduce((n, s) => n + s.twins.length, 0);
for (const s of SHEETS) console.log(`${s.id}: ${s.twins.length} twins (${s.twins.map((t) => t.num).join(", ")})`);
console.log(`${twins} twins × ${SEEDS} seeds = ${records.length} draws, ${Date.now() - started} ms`);
if (problems.length) {
  console.error(`\n✗ ${problems.length} problem(s):\n` + problems.map((p) => "  " + p).join("\n"));
  process.exit(1);
}
console.log("✓ every twin: numbers fresh, answers finite and plausible, steps agree, slips distinct, reference passes, SymPy agrees");
