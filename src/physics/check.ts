// The answer checker. Units first (convert to SI, compare dimensions), then the number within tolerance, then
// named slips. Expressions are compared numerically at random points. Pure TS, no DOM, nothing typed is executed.
import { ReadError, evaluate, pretty, readExpression, readQuantity, readUnit, type Node, type Q } from "./expr.ts";
import { fmt, unitText } from "./format.ts";
import { hashString, mulberry32 } from "./rng.ts";
import type { ExprPart, ForceOption, ForcesPart, NumberField, P, Part, Slip, UnitPart } from "./types.ts";
import { hasAngle, isDimensionless, quantityName, sameDim, siName, type Dim } from "./units.ts";

export const G = 9.81;
export const DEFAULT_TOL = 0.01;

/** pass/fail count; "empty", "unreadable" (syntax, missing unit) and "unverifiable" never cost an attempt. */
export type Verdict = "pass" | "fail" | "empty" | "unreadable" | "unverifiable";

export interface FieldResult {
  verdict: Verdict;
  message: string;
  slip?: boolean; // the message names a known slip
}

export interface PartResult {
  verdict: Verdict;
  message: string;
  fields?: FieldResult[];
}

export interface Preview {
  ok: boolean;
  text: string; // "read as 19.1 kN = 19 100 N", or the reading problem
}

// ---------------------------------------------------------------- helpers

function unitOf(u: string): { factor: number; dim: Dim } {
  if (u === "") return { factor: 1, dim: [0, 0, 0, 0, 0, 0, 0, 0] };
  const r = readUnit(u);
  return { factor: r.factor, dim: r.dim };
}

function close(got: number, want: number, tol: number, abs: number): boolean {
  if (!Number.isFinite(got)) return false;
  return Math.abs(got - want) <= Math.max(abs, tol * Math.abs(want));
}

function wrapAngle(x: number): number {
  const t = 2 * Math.PI;
  return ((x % t) + t) % t;
}
function closeAngle(got: number, want: number, tol: number, abs: number): boolean {
  const d = Math.abs(wrapAngle(got) - wrapAngle(want));
  const diff = Math.min(d, 2 * Math.PI - d);
  return diff <= Math.max(abs, tol * Math.abs(want), 1e-12);
}

const dimLabel = (dim: Dim) => siName(dim) || "a plain number";

function describeDim(dim: Dim): string {
  const n = quantityName(dim);
  return n ? `${n} (${siName(dim)})` : dimLabel(dim);
}

// ---------------------------------------------------------------- one number (with unit)

export interface FieldOpts {
  /** A bare number is read in this unit; undefined = a unit must be typed. */
  bareUnit?: string;
  /** Absolute tolerance in SI, used when the field has none (vectors: from the largest component). */
  absSI?: number;
}

interface ReadNumber {
  si: number; // SI value
  dim: Dim;
  text: string; // preview
  hasUnit: boolean;
  unitFactor: number;
  unitText: string;
}

export function unitAnswer(part: UnitPart, p: P): string {
  return typeof part.answer === "function" ? part.answer(p) : part.answer;
}

export function forceOptions(part: ForcesPart, p: P): ForceOption[] {
  return typeof part.options === "function" ? part.options(p) : part.options;
}
export function forceAnswer(part: ForcesPart, p: P): string[] {
  return [...(typeof part.answer === "function" ? part.answer(p) : part.answer)].sort();
}
/** A force checklist answer as stored: the ticked ids, sorted, comma-separated. */
export const forceInput = (ids: string[]) => [...new Set(ids)].sort().join(",");

/** Force checklist: the ticked set must equal the forces that act. Extra forces are named; a missing one gets
 *  its own hint (never its name). */
export function checkForces(part: ForcesPart, input: string, p: P): PartResult {
  const s = input.trim();
  if (!s) return { verdict: "empty", message: "" };
  const opts = forceOptions(part, p);
  const byId = new Map(opts.map((o) => [o.id, o]));
  const got = new Set(s.split(",").map((x) => x.trim()).filter(Boolean));
  for (const id of got) if (!byId.has(id)) return { verdict: "unreadable", message: "Tick the forces in the list." };
  const want = new Set(forceAnswer(part, p));
  const extra = opts.filter((o) => got.has(o.id) && !want.has(o.id));
  const missing = opts.filter((o) => want.has(o.id) && !got.has(o.id));
  if (!extra.length && !missing.length) return { verdict: "pass", message: `Right. These are all the forces on ${part.body}.` };
  const msgs: string[] = [];
  for (const o of extra.slice(0, 2)) msgs.push(o.extra ?? `“${o.label.replace(/_/g, "")}” does not act on ${part.body}.`);
  if (missing.length) {
    const m = missing[0].missing ?? `A force on ${part.body} is missing: go round everything that touches it, then add gravity.`;
    msgs.push(missing.length > 1 ? `${m} (${missing.length} forces are missing.)` : m);
  }
  return { verdict: "fail", message: msgs.join(" ") };
}

export function readNumberField(field: NumberField, input: string, opts: FieldOpts): ReadNumber | { error: string; noUnit?: boolean } {
  const want = unitOf(field.unit);
  let r;
  try {
    r = readQuantity(input);
  } catch (e) {
    if (e instanceof ReadError) return { error: e.message === "empty" ? "" : `Could not read this: ${e.message}.` };
    throw e;
  }
  let si = r.q.v;
  let dim = r.q.dim;
  let text: string;
  let unitFactor = r.unitFactor;
  let uText = r.unitText;
  const typedAngle = hasAngle(dim);
  if (!r.hasUnit) {
    const needsUnit = !isDimensionless(want.dim) || (hasAngle(want.dim) && field.unit !== "rev");
    if (opts.bareUnit !== undefined) {
      const b = unitOf(opts.bareUnit);
      si = r.q.v * b.factor;
      dim = b.dim;
      unitFactor = b.factor;
      uText = opts.bareUnit;
      text = `${r.numText}${opts.bareUnit ? " " + unitText(opts.bareUnit) : ""}`;
    } else if (needsUnit) {
      const hint = hasAngle(want.dim) && isDimensionless(want.dim) ? "rad or °" : unitText(field.unit);
      return { error: `Add the unit, e.g. ${hint}.`, noUnit: true };
    } else {
      text = r.numText;
    }
  } else {
    // "8.5 g" for an acceleration means multiples of g, not grams
    if (r.unitText === "g" && sameDim(want.dim, [1, 0, -2, 0, 0, 0, 0, 0])) {
      si = (r.q.v / r.unitFactor) * G;
      dim = want.dim;
      text = `${r.numText} g = ${fmt(si, 4)} m/s²`;
      return { si, dim, text, hasUnit: true, unitFactor: G, unitText: "g" };
    }
    text = `${r.numText} ${r.unitText}`;
    const siText = siName(dim);
    const shown = Math.abs(r.unitFactor - 1) > 1e-12 || r.unitText.replace(/\s/g, "") !== siText.replace(/\s/g, "");
    if (shown && siText && !typedAngle && !field.requireSI) text += ` = ${fmt(si, 4)} ${siText}`;
    if (typedAngle && isDimensionless(dim) && r.unitText !== "rad") text += ` = ${fmt(si, 4)} rad`;
  }
  if (!Number.isFinite(si)) return { error: "That number is not finite." };
  return { si, dim, text, hasUnit: r.hasUnit, unitFactor, unitText: uText };
}

export function previewNumber(field: NumberField, input: string, opts: FieldOpts): Preview | null {
  if (!input.trim()) return null;
  const r = readNumberField(field, input, opts);
  if ("error" in r) return { ok: false, text: r.error };
  return { ok: true, text: `Read as ${r.text}` };
}

/** Built-in slips (cheap and reliable): sign, factor 2, km/h not converted, degrees vs radians, g dropped, g = 10. */
function builtinSlips(field: NumberField, wantSI: number, wantDim: Dim, isSpeed: boolean): Slip[] {
  const s: Slip[] = [];
  if (!field.signless) s.push([-wantSI, "Right size, wrong sign. Check which way your axis points."]);
  s.push([2 * wantSI, "Off by a factor of 2: yours is twice the answer. Check for a ½ or a 2 (e.g. ½at², v²/(2a), 2v₀/g)."]);
  s.push([wantSI / 2, "Off by a factor of 2: yours is half the answer. Check for a ½ or a 2 (e.g. ½at², v²/(2a), 2v₀/g)."]);
  if (isSpeed || sameDim(wantDim, [0, 0, 1, 0, 0, 0, 0, 0]) || sameDim(wantDim, [1, 0, 0, 0, 0, 0, 0, 0]) || sameDim(wantDim, [1, 0, -2, 0, 0, 0, 0, 0])) {
    s.push([wantSI * 3.6, "Looks like a km/h value used as m/s: divide km/h by 3.6 first."]);
    s.push([wantSI / 3.6, "Looks like a km/h value used as m/s: divide km/h by 3.6 first."]);
    s.push([wantSI * 3.6 * 3.6, "Looks like a km/h value used as m/s: divide km/h by 3.6 first."]);
    s.push([wantSI / 12.96, "Looks like a km/h value used as m/s: divide km/h by 3.6 first."]);
  }
  if (hasAngle(wantDim) || field.angle) {
    s.push([(wantSI * 180) / Math.PI, "That's the angle in degrees with a radian unit (or the other way round): 180° = π rad."]);
    s.push([(wantSI * Math.PI) / 180, "That's the angle in degrees with a radian unit (or the other way round): 180° = π rad."]);
  }
  s.push([wantSI / G, "Off by a factor of g = 9.81: was g left out, or put in twice?"]);
  s.push([wantSI * G, "Off by a factor of g = 9.81: was g left out, or put in twice?"]);
  s.push([(wantSI * 10) / G, "Close: that's what g = 10 m/s² gives. Use g = 9.81 m/s²."]);
  s.push([(wantSI * G) / 10, "Close: that's what g = 10 m/s² gives. Use g = 9.81 m/s²."]);
  if (!hasAngle(wantDim) && !field.angle && Math.abs(wantSI) > 1e-12) {
    s.push([wantSI * 1000, "Off by a factor of 1000 (10³): check unit prefixes (g ↔ kg, mm ↔ m, km ↔ m)."]);
    s.push([wantSI / 1000, "Off by a factor of 1000 (10³): check unit prefixes (g ↔ kg, mm ↔ m, km ↔ m)."]);
  }
  return s;
}

export function checkNumberField(field: NumberField, input: string, p: P, opts: FieldOpts = {}): FieldResult {
  if (!input.trim()) return { verdict: "empty", message: "" };
  const want = unitOf(field.unit);
  const wantVal = field.answer(p);
  const wantSI = wantVal * want.factor;
  const r = readNumberField(field, input, opts);
  if ("error" in r) return { verdict: r.error ? "unreadable" : "empty", message: r.error };
  if (!sameDim(r.dim, want.dim)) {
    const what = quantityName(want.dim) ?? "this answer";
    return {
      verdict: "fail",
      message: `Wrong unit: you gave ${dimLabel(r.dim)}, but ${what} is in ${unitText(field.unit) || siName(want.dim)}.`,
      slip: true,
    };
  }
  if (field.requireSI && r.hasUnit && Math.abs(r.unitFactor - 1) > 1e-9) {
    return {
      verdict: "fail",
      message: `That's still in ${r.unitText}, not SI units. Convert it to ${unitText(field.unit) || siName(want.dim)}.`,
      slip: true,
    };
  }
  const tol = field.tol ?? DEFAULT_TOL;
  const absSI = field.abs !== undefined ? field.abs * want.factor : (opts.absSI ?? 1e-9 * Math.max(1, Math.abs(wantSI)));
  const isAngle = field.angle === true;
  const same = (got: number, target: number) => (isAngle ? closeAngle(got, target, tol, absSI) : close(got, target, tol, absSI));
  const got = r.si;
  if (same(got, wantSI) || (field.signless && same(Math.abs(got), Math.abs(wantSI)))) return { verdict: "pass", message: "Right." };
  // named slips: the twin's own first (more specific), then the built-in ones; never one equal to the answer
  const own = (field.slips?.(p) ?? []).map(([v, m]) => [v * want.factor, m] as Slip);
  const isSpeed = sameDim(want.dim, [1, 0, -1, 0, 0, 0, 0, 0]);
  for (const [v, msg] of [...own, ...builtinSlips(field, wantSI, want.dim, isSpeed)]) {
    if (same(v, wantSI)) continue;
    if (same(got, v) || (field.signless && same(Math.abs(got), Math.abs(v)))) return { verdict: "fail", message: msg, slip: true };
  }
  const ratio = got / wantSI;
  const near = Number.isFinite(ratio) && ratio > 0.9 && ratio < 1.1;
  return {
    verdict: "fail",
    message: near ? `Close, but outside the ${Math.round(tol * 100)} % tolerance. Keep more digits in the steps.` : "Check the set-up and the numbers you put in.",
  };
}

// ---------------------------------------------------------------- expressions

export function previewExpr(part: ExprPart, input: string): Preview | null {
  if (!input.trim()) return null;
  try {
    const node = readExpression(input, Object.keys(part.symbols));
    return { ok: true, text: `Read as ${pretty(node)}` };
  } catch (e) {
    if (e instanceof ReadError) return { ok: false, text: e.message === "empty" ? "" : `Could not read this: ${e.message}.` };
    throw e;
  }
}

interface Sample {
  env: Record<string, Q>;
}

function sampleSymbols(part: ExprPart, n: number, seed: number): Sample[] {
  const rnd = mulberry32(seed);
  const out: Sample[] = [];
  for (let i = 0; i < n; i++) {
    const env: Record<string, Q> = {};
    for (const [name, s] of Object.entries(part.symbols)) {
      const [lo, hi] = s.range;
      const u = unitOf(s.unit);
      env[name] = { v: (lo + (hi - lo) * rnd()) * u.factor, dim: u.dim };
    }
    out.push({ env });
  }
  return out;
}

function evalAt(node: Node, env: Record<string, Q>, trigDeg = false): Q | null {
  try {
    const r = evaluate(node, { sym: (n) => env[n], trigDeg });
    return Number.isFinite(r.v) ? r : null;
  } catch {
    return null;
  }
}

/** Compare two expressions at random points: "same", "different", or "unknown" (too few points could be evaluated). */
export function compareExpressions(a: Node, b: Node, part: ExprPart, seed: number, tolRel = 1e-6): { result: "same" | "different" | "unknown" | "near"; checked: number } {
  const pts = sampleSymbols(part, 16, seed);
  let checked = 0;
  let near = 0;
  let different = 0;
  for (const { env } of pts) {
    const x = evalAt(a, env);
    const y = evalAt(b, env);
    if (!x || !y) continue;
    checked++;
    const scale = Math.max(Math.abs(x.v), Math.abs(y.v), 1e-12);
    const rel = Math.abs(x.v - y.v) / scale;
    if (rel <= tolRel || Math.abs(x.v - y.v) < 1e-12) continue;
    if (rel <= 1e-3) near++;
    else different++;
  }
  if (checked < 5) return { result: "unknown", checked };
  if (different > 0) return { result: "different", checked };
  if (near > 0) return { result: "near", checked };
  return { result: "same", checked };
}

export function checkExpr(part: ExprPart, input: string, p: P): PartResult {
  if (!input.trim()) return { verdict: "empty", message: "" };
  const names = Object.keys(part.symbols);
  let node: Node;
  try {
    node = readExpression(input, names);
  } catch (e) {
    if (e instanceof ReadError) return { verdict: e.message === "empty" ? "empty" : "unreadable", message: e.message === "empty" ? "" : `Could not read this: ${e.message}.` };
    throw e;
  }
  const ref = readExpression(part.answer(p), names);
  const seed = hashString(input + "|" + part.answer(p));
  // units of the typed expression, when the symbols carry units
  if (part.unit !== "") {
    const env = sampleSymbols(part, 1, seed)[0].env;
    let got: Q | null = null;
    try {
      got = evaluate(node, { sym: (n) => env[n] });
    } catch (e) {
      if (e instanceof ReadError) return { verdict: "fail", message: `The units don't fit together: ${e.message}.`, };
      throw e;
    }
    const want = unitOf(part.unit);
    const isZero = got !== null && Math.abs(got.v) < 1e-12 && Math.abs(evalAt(node, sampleSymbols(part, 1, seed + 1)[0].env)?.v ?? 1) < 1e-12;
    if (got && !isZero && !sameDim(got.dim, want.dim)) {
      const what = quantityName(want.dim) ?? "the answer";
      return { verdict: "fail", message: `Your expression has the unit ${dimLabel(got.dim)}, but ${what} is in ${unitText(part.unit)}.` };
    }
  }
  const cmp = compareExpressions(node, ref, part, seed);
  if (cmp.result === "same") return { verdict: "pass", message: `Right (same value as the reference at ${cmp.checked} random points).` };
  if (cmp.result === "unknown") return { verdict: "unverifiable", message: "Could not verify this expression (it can't be evaluated at enough test points). This does not count as wrong." };
  if (cmp.result === "near") return { verdict: "unverifiable", message: "Could not verify: it matches to about 0.1 % but not exactly. Did you put in a rounded number? This does not count as wrong." };
  // slips: sign, factor 2, the part's own; degrees mode is not an issue for symbolic angles
  const slips: [string, string][] = [
    [`-(${part.answer(p)})`, "Right size, wrong sign. Check the direction of your axis."],
    [`2*(${part.answer(p)})`, "Off by a factor of 2: yours is twice the answer."],
    [`(${part.answer(p)})/2`, "Off by a factor of 2: yours is half the answer."],
    ...(part.slips?.(p) ?? []),
  ];
  for (const [src, msg] of slips) {
    try {
      const s = readExpression(src, names);
      if (compareExpressions(node, s, part, seed).result === "same") return { verdict: "fail", message: msg };
    } catch {
      /* a slip that can't be read is skipped (the verifier reports it) */
    }
  }
  return { verdict: "fail", message: `Not equal to the expected expression (compared at ${cmp.checked} random points).` };
}

// ---------------------------------------------------------------- whole parts

function parseVectorTuple(raw: string, n: number): { parts: string[] } | { error: string } | null {
  const m = /^\s*[\(\[]\s*([^\)\]]+?)\s*[\)\]]\s*(.*?)\s*$/.exec(raw);
  if (!m || !m[1].includes(",")) return null;
  const items = m[1].split(",").map((s) => s.trim());
  if (items.length !== n) return { error: `Expected ${n} components, got ${items.length}.` };
  const tail = m[2].trim();
  const parts = items.map((item) => (tail && !/[A-Za-z°%]/.test(item) ? `${item} ${tail}` : item));
  return { parts };
}

/** Inputs: one string per field (vector, or a single tuple "(2, -1, 3) m"), one string (number, expr, unit),
 *  the option index as a string (choice), "yes"/"no" (self). */
export function checkPart(part: Part, inputs: string[], p: P): PartResult {
  switch (part.kind) {
    case "number": {
      const r = checkNumberField(part, inputs[0] ?? "", p, { bareUnit: part.bareUnit });
      return { verdict: r.verdict, message: r.message };
    }
    case "vector": {
      let rawInputs = inputs;
      if ((inputs.length === 1 || inputs.slice(1).every((x) => !(x ?? "").trim())) && (inputs[0] ?? "").trim()) {
        const tup = parseVectorTuple(inputs[0], part.fields.length);
        if (tup) {
          if ("error" in tup) return { verdict: "unreadable", message: tup.error };
          rawInputs = tup.parts;
        }
      }
      const wantAbs = part.fields.map((f) => Math.abs(f.answer(p) * unitOf(f.unit).factor));
      const fields = part.fields.map((f, i) => {
        const fu = unitOf(f.unit);
        // components near zero: 0.5 % of the largest component with the same unit
        const sameUnit = part.fields.map((g, j) => (unitOf(g.unit).factor === fu.factor && sameDim(unitOf(g.unit).dim, fu.dim) ? wantAbs[j] : 0));
        const absSI = 0.005 * Math.max(...sameUnit);
        return checkNumberField(f, rawInputs[i] ?? "", p, { bareUnit: f.unit, absSI });
      });
      return { ...summarise(fields), fields };
    }
    case "expr":
      return checkExpr(part, inputs[0] ?? "", p);
    case "unit": {
      const s = (inputs[0] ?? "").trim();
      if (!s) return { verdict: "empty", message: "" };
      let got;
      try {
        got = readUnit(s);
      } catch (e) {
        if (e instanceof ReadError) return { verdict: "unreadable", message: `Could not read this: ${e.message}.` };
        throw e;
      }
      const wantSrc = unitAnswer(part, p);
      const want = readUnit(wantSrc);
      if (!sameDim(got.dim, want.dim)) return { verdict: "fail", message: `That unit is ${describeDim(got.dim)}; the answer is ${describeDim(want.dim)}.` };
      if (Math.abs(got.factor / want.factor - 1) > 1e-9) return { verdict: "fail", message: `Right kind of unit, but not the SI unit: 1 ${got.text} = ${fmt(got.factor / want.factor, 4)} ${unitText(wantSrc)}.` };
      return { verdict: "pass", message: "Right." };
    }
    case "choice": {
      const s = (inputs[0] ?? "").trim();
      if (s === "") return { verdict: "empty", message: "" };
      const idx = Number(s);
      const opts = part.options(p);
      if (!Number.isInteger(idx) || idx < 0 || idx >= opts.length) return { verdict: "unreadable", message: "Pick one of the options." };
      if (idx === part.answer(p)) return { verdict: "pass", message: "Right." };
      const reason = part.reasons?.(p)?.[idx];
      return { verdict: "fail", message: reason ?? "Not this one. Work it out on paper first, then compare." };
    }
    case "forces":
      return checkForces(part, inputs[0] ?? "", p);
    case "self": {
      const s = inputs[0] ?? "";
      if (s === "yes") return { verdict: "pass", message: "Marked as done." };
      if (s === "no") return { verdict: "fail", message: "Marked as not yet. Compare with the model, redo it on paper, then mark it again." };
      return { verdict: "empty", message: "" };
    }
  }
}

function summarise(fields: FieldResult[]): PartResult {
  const order: Verdict[] = ["fail", "unreadable", "unverifiable", "empty", "pass"];
  for (const v of order) {
    const f = fields.find((x) => x.verdict === v);
    if (f && v !== "pass") {
      if (v === "empty" && fields.every((x) => x.verdict === "empty")) return { verdict: "empty", message: "" };
      if (v === "empty") return { verdict: "empty", message: "Fill in every box." };
      return { verdict: v, message: f.message };
    }
  }
  return { verdict: "pass", message: "Right." };
}

/** Live preview for one input box. */
export function previewPart(part: Part, field: number, input: string): Preview | null {
  if (part.kind === "number") return previewNumber(part, input, { bareUnit: part.bareUnit });
  if (part.kind === "vector") return previewNumber(part.fields[field], input, { bareUnit: part.fields[field].unit });
  if (part.kind === "expr") return previewExpr(part, input);
  if (part.kind === "unit") {
    if (!input.trim()) return null;
    try {
      const u = readUnit(input);
      return { ok: true, text: `Read as ${u.text}${siName(u.dim) && Math.abs(u.factor - 1) > 1e-12 ? ` = ${fmt(u.factor, 4)} ${siName(u.dim)}` : ""}` };
    } catch (e) {
      if (e instanceof ReadError) return { ok: false, text: e.message === "empty" ? "" : `Could not read this: ${e.message}.` };
      throw e;
    }
  }
  return null;
}

