// A small, restricted expression language for typed answers. Nothing typed is ever executed: input is tokenised,
// parsed into a tree by a recursive-descent parser and evaluated by walking that tree. Pure TS, no DOM.
//
//   numbers   19.1  1.91e4  1,91 (decimal comma)  19.1*10^3  1.91×10⁴
//   operators + - * / ^ **, parentheses, implicit multiplication (2 g h, 2gh, 19.1 kN, (a+b)(a-b))
//   functions sqrt √ sin cos tan asin acos atan (arcsin…) exp ln log (base 10) abs
//   constants pi π
//   names     units (quantity answers) or the listed symbols (expression answers), Greek letters as α or alpha
import { ANGLE, NONE, dimMul, dimPow, isDimensionless, lookupUnit, sameDim, siName, sup, type Dim } from "./units.ts";

export class ReadError extends Error {}

// ---------------------------------------------------------------- tokens

type Tok =
  | { t: "num"; v: number; s: string }
  | { t: "id"; v: string }
  | { t: "op"; v: "+" | "-" | "*" | "/" | "^" | "(" | ")" };

const GREEK: Record<string, string> = {
  α: "alpha", β: "beta", γ: "gamma", δ: "delta", Δ: "Delta", ε: "epsilon", θ: "theta", ϑ: "theta", λ: "lambda",
  μ: "mu", ρ: "rho", σ: "sigma", τ: "tau", φ: "phi", ϕ: "phi", ω: "omega", Ω: "Omega", π: "pi",
};
const SUPERS: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+" };

export const FUNCS = new Set(["sqrt", "sin", "cos", "tan", "asin", "acos", "atan", "arcsin", "arccos", "arctan", "exp", "ln", "log", "abs"]);

/** Normalise typography before tokenising: unicode operators, superscripts, decimal commas, "x 10^". */
export function normalise(src: string, opts: { units: boolean }): string {
  let s = src.normalize("NFKC") === src ? src : src; // keep µ/° as typed; NFKC would turn µ into μ and ² into 2
  s = s.replace(/[−–—]/g, "-").replace(/[×⋅·∙]/g, "*").replace(/÷/g, "/").replace(/\*\*/g, "^");
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => "^" + (m.length > 1 ? "(" + [...m].map((c) => SUPERS[c]).join("") + ")" : SUPERS[m]));
  s = s.replace(/√/g, " sqrt ");
  // decimal comma: "1,91" → "1.91" (no answer uses commas otherwise; vectors have one box per component)
  s = s.replace(/(\d),(\d)/g, "$1.$2");
  // "1.91 x 10^4" or "1.91 X 10^4"
  s = s.replace(/(\d)\s*[xX]\s*10\s*\^/g, "$1*10^");
  if (opts.units) s = s.replace(/º/g, "°");
  return s;
}

export function tokenize(src: string, opts: { units: boolean }): Tok[] {
  const s = normalise(src, opts);
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    const num = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));
    if (num) {
      out.push({ t: "num", v: parseFloat(num[0]), s: num[0] });
      i += num[0].length;
      continue;
    }
    if ("+-*/^()".includes(c)) {
      out.push({ t: "op", v: c as "+" });
      i++;
      continue;
    }
    if (c === "[" || c === "{") {
      out.push({ t: "op", v: "(" });
      i++;
      continue;
    }
    if (c === "]" || c === "}") {
      out.push({ t: "op", v: ")" });
      i++;
      continue;
    }
    if (c === "°" || c === "º") {
      out.push({ t: "id", v: "°" });
      i++;
      continue;
    }
    if (c === "%" && opts.units) {
      out.push({ t: "id", v: "%" });
      i++;
      continue;
    }
    if (GREEK[c]) {
      // a Greek letter is a whole name on its own, optionally followed by a subscript (θ_A, ω0)
      const rest = /^[_0-9A-Za-z]*/.exec(s.slice(i + 1))![0];
      out.push({ t: "id", v: GREEK[c] + rest });
      i += 1 + rest.length;
      continue;
    }
    if (c === "µ" || c === "μ") {
      // micro prefix in units (µs) or the letter mu
      const rest = /^[A-Za-z]*/.exec(s.slice(i + 1))![0];
      out.push({ t: "id", v: (opts.units && rest ? "u" : "mu") + rest });
      i += 1 + rest.length;
      continue;
    }
    const id = /^[A-Za-z_][A-Za-z_0-9]*/.exec(s.slice(i));
    if (id) {
      const raw = id[0];
      if (opts.units) {
        // allow compact powers on units such as "kg/m3", "m/s2", "g/cm3", "km/h2"
        const m = /^([A-Za-z]+)(\d+)$/.exec(raw);
        if (m && lookupUnit(m[1])) {
          out.push({ t: "id", v: m[1] }, { t: "op", v: "^" }, { t: "num", v: parseInt(m[2], 10), s: m[2] });
          i += raw.length;
          continue;
        }
      }
      out.push({ t: "id", v: raw });
      i += raw.length;
      continue;
    }
    if (c === "'" || c === '"' || c === "=") throw new ReadError(`“${c}” is not needed here`);
    if (c === ",") throw new ReadError("a comma is only allowed as a decimal comma (1,5)");
    throw new ReadError(`“${c}” is not allowed here`);
  }
  return out;
}

// ---------------------------------------------------------------- tree

export type Node =
  | { k: "num"; v: number; s: string }
  | { k: "sym"; name: string }
  | { k: "unit"; name: string }
  | { k: "const"; name: "pi" }
  | { k: "fn"; name: string; arg: Node }
  | { k: "neg"; a: Node }
  | { k: "bin"; op: "+" | "-" | "*" | "/" | "^"; a: Node; b: Node; implicit?: boolean };

export interface NameResolver {
  /** Classify a name, or return a list of names it splits into ("gh" → ["g","h"]), or throw ReadError. */
  (name: string): { kind: "sym" | "unit" | "pi" | "fn"; name: string } | { kind: "split"; parts: string[] };
}

class Parser {
  i = 0;
  toks: Tok[];
  resolve: NameResolver;
  constructor(toks: Tok[], resolve: NameResolver) {
    this.toks = toks;
    this.resolve = resolve;
  }
  peek() {
    return this.toks[this.i];
  }
  next() {
    return this.toks[this.i++];
  }
  isOp(v: string) {
    const t = this.peek();
    return t !== undefined && t.t === "op" && t.v === v;
  }
  parse(): Node {
    if (this.toks.length === 0) throw new ReadError("empty");
    const n = this.expr();
    if (this.i < this.toks.length) {
      const t = this.peek();
      throw new ReadError(t.t === "op" && t.v === ")" ? "one “)” too many" : `unexpected “${t.t === "num" ? t.s : t.v}”`);
    }
    return n;
  }
  expr(): Node {
    let a = this.term();
    while (this.isOp("+") || this.isOp("-")) {
      const op = (this.next() as { v: "+" | "-" }).v;
      a = { k: "bin", op, a, b: this.term() };
    }
    return a;
  }
  startsFactor(): boolean {
    const t = this.peek();
    if (!t) return false;
    if (t.t === "num" || t.t === "id") return true;
    return t.t === "op" && t.v === "(";
  }
  term(): Node {
    let a = this.unary();
    for (;;) {
      if (this.isOp("*") || this.isOp("/")) {
        const op = (this.next() as { v: "*" | "/" }).v;
        if (!this.peek()) throw new ReadError(`something is missing after “${op}”`);
        a = { k: "bin", op, a, b: this.unary() };
      } else if (this.startsFactor()) {
        const t = this.peek();
        if (t.t === "num" && endsInNumber(a)) throw new ReadError(`two numbers in a row (“${t.s}”): put a * or an operator between them`);
        a = { k: "bin", op: "*", a, b: this.power(), implicit: true };
      } else return a;
    }
  }
  unary(): Node {
    if (this.isOp("-")) {
      this.next();
      return { k: "neg", a: this.unary() };
    }
    if (this.isOp("+")) {
      this.next();
      return this.unary();
    }
    return this.power();
  }
  power(): Node {
    const base = this.primary();
    if (this.isOp("^")) {
      this.next();
      if (!this.peek()) throw new ReadError("the power after “^” is missing");
      return { k: "bin", op: "^", a: base, b: this.unary() };
    }
    return base;
  }
  primary(): Node {
    const t = this.next();
    if (!t) throw new ReadError("something is missing at the end");
    if (t.t === "num") return { k: "num", v: t.v, s: t.s };
    if (t.t === "op") {
      if (t.v === "(") {
        if (this.isOp(")")) throw new ReadError("empty brackets “()”");
        const e = this.expr();
        if (!this.isOp(")")) throw new ReadError("a “)” is missing");
        this.next();
        return e;
      }
      throw new ReadError(t.v === ")" ? "one “)” too many" : `“${t.v}” needs something before it`);
    }
    return this.name(t.v);
  }
  name(raw: string): Node {
    const r = this.resolve(raw);
    if (r.kind === "split") {
      let n: Node = this.name(r.parts[0]);
      for (const p of r.parts.slice(1)) n = { k: "bin", op: "*", a: n, b: this.name(p), implicit: true };
      return n;
    }
    if (r.kind === "pi") return { k: "const", name: "pi" };
    if (r.kind === "unit") return { k: "unit", name: r.name };
    if (r.kind === "sym") return { k: "sym", name: r.name };
    // function: f(x), or f x for a single factor (sqrt 2, sin alpha)
    if (this.isOp("(")) {
      this.next();
      if (this.isOp(")")) throw new ReadError(`${r.name}() needs something inside`);
      const arg = this.expr();
      if (!this.isOp(")")) throw new ReadError("a “)” is missing");
      this.next();
      return { k: "fn", name: r.name, arg };
    }
    if (!this.startsFactor()) throw new ReadError(`${r.name} needs brackets: ${r.name}(…)`);
    return { k: "fn", name: r.name, arg: this.power() };
  }
}

function endsInNumber(n: Node): boolean {
  if (n.k === "num") return true;
  if (n.k === "bin" && n.op !== "^") return endsInNumber(n.b);
  if (n.k === "neg") return endsInNumber(n.a);
  return false;
}

export function parse(toks: Tok[], resolve: NameResolver): Node {
  return new Parser(toks, resolve).parse();
}

// ---------------------------------------------------------------- values

export interface Q {
  v: number;
  dim: Dim;
}

export interface EvalEnv {
  sym?: (name: string) => Q;
  /** Read trig arguments as degrees (used only to detect a calculator left in DEG mode). */
  trigDeg?: boolean;
}

function canonFn(name: string): string {
  return name === "arcsin" ? "asin" : name === "arccos" ? "acos" : name === "arctan" ? "atan" : name;
}

export function evaluate(n: Node, env: EvalEnv = {}): Q {
  switch (n.k) {
    case "num":
      return { v: n.v, dim: NONE };
    case "const":
      return { v: Math.PI, dim: NONE };
    case "unit": {
      const u = lookupUnit(n.name)!;
      return { v: u.factor, dim: u.dim };
    }
    case "sym":
      if (!env.sym) throw new ReadError(`unknown name “${n.name}”`);
      return env.sym(n.name);
    case "neg": {
      const a = evaluate(n.a, env);
      return { v: -a.v, dim: a.dim };
    }
    case "fn": {
      const a = evaluate(n.arg, env);
      const f = canonFn(n.name);
      const trig = f === "sin" || f === "cos" || f === "tan";
      if (trig || f === "exp" || f === "ln" || f === "log" || f === "asin" || f === "acos" || f === "atan") {
        if (!isDimensionless(a.dim)) throw new ReadError(`${f}(…) needs a plain number or an angle inside, not ${siName(a.dim)}`);
      }
      let x = a.v;
      if (trig && env.trigDeg && a.dim[ANGLE] === 0) x = (x * Math.PI) / 180;
      const ang: Dim = [0, 0, 0, 0, 0, 0, 0, 1];
      switch (f) {
        case "sqrt":
          return { v: Math.sqrt(x), dim: dimPow(a.dim, 0.5) };
        case "abs":
          return { v: Math.abs(x), dim: a.dim };
        case "sin":
          return { v: Math.sin(x), dim: NONE };
        case "cos":
          return { v: Math.cos(x), dim: NONE };
        case "tan":
          return { v: Math.tan(x), dim: NONE };
        case "asin":
          return { v: Math.asin(x), dim: ang };
        case "acos":
          return { v: Math.acos(x), dim: ang };
        case "atan":
          return { v: Math.atan(x), dim: ang };
        case "exp":
          return { v: Math.exp(x), dim: NONE };
        case "ln":
          return { v: Math.log(x), dim: NONE };
        case "log":
          return { v: Math.log10(x), dim: NONE };
      }
      throw new ReadError(`unknown function ${n.name}`);
    }
    case "bin": {
      const a = evaluate(n.a, env);
      const b = evaluate(n.b, env);
      switch (n.op) {
        case "+":
        case "-": {
          if (!sameDim(a.dim, b.dim)) throw new ReadError(`can't ${n.op === "+" ? "add" : "subtract"} ${siName(b.dim) || "a plain number"} ${n.op === "+" ? "to" : "from"} ${siName(a.dim) || "a plain number"}`);
          const dim = a.dim[ANGLE] !== 0 ? a.dim : b.dim;
          return { v: n.op === "+" ? a.v + b.v : a.v - b.v, dim };
        }
        case "*":
          return { v: a.v * b.v, dim: dimMul(a.dim, b.dim) };
        case "/":
          return { v: a.v / b.v, dim: dimMul(a.dim, b.dim, -1) };
        case "^":
          if (!isDimensionless(b.dim)) throw new ReadError("a power must be a plain number");
          return { v: Math.pow(a.v, b.v), dim: dimPow(a.dim, b.v) };
      }
    }
  }
}

// ---------------------------------------------------------------- pretty printing (for the live preview)

const GREEK_OUT: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", Delta: "Δ", theta: "θ", phi: "φ", omega: "ω", tau: "τ", lambda: "λ", mu: "μ", rho: "ρ", sigma: "σ", epsilon: "ε",
};
const SUB: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉" };
function subscript(s: string): string {
  return /^[0-9]+$/.test(s) ? s.split("").map((c) => SUB[c]).join("") : "_" + s;
}

/** "v0" → "v₀", "alpha" → "α", "theta_A" → "θ_A". */
export function prettyName(name: string): string {
  if (GREEK_OUT[name]) return GREEK_OUT[name];
  for (const [g, out] of Object.entries(GREEK_OUT)) if (name.startsWith(g) && name.length > g.length) return out + subscript(name.slice(g.length).replace(/^_/, ""));
  const m = /^([A-Za-z]+?)_?([0-9]+)$/.exec(name);
  if (m) return m[1] + subscript(m[2]);
  return name;
}

const atomic = (n: Node) => n.k === "num" || n.k === "sym" || n.k === "unit" || n.k === "const" || n.k === "fn";

/** The tree as readable text with as few brackets as possible: "v₀²/(2·a₀)". */
export function pretty(n: Node, parentOp: string = "", side: "l" | "r" = "l"): string {
  let s: string;
  let self = "";
  switch (n.k) {
    case "num":
      return n.s;
    case "const":
      return "π";
    case "unit":
      return lookupUnit(n.name)!.name;
    case "sym":
      return prettyName(n.name);
    case "fn": {
      const f = canonFn(n.name);
      return (f === "sqrt" ? "√" : f) + "(" + pretty(n.arg) + ")";
    }
    case "neg":
      self = "neg";
      s = "−" + pretty(n.a, "neg", "r");
      break;
    case "bin": {
      self = n.op;
      if (n.op === "^") {
        const base = pretty(n.a, "^", "l");
        if (n.b.k === "num" && Number.isInteger(n.b.v) && n.b.v >= 0 && n.b.v < 10) s = base + sup(n.b.v);
        else if (n.b.k === "neg" && n.b.a.k === "num" && Number.isInteger(n.b.a.v) && n.b.a.v < 10) s = base + sup(-n.b.a.v);
        else s = base + "^" + pretty(n.b, "^", "r");
        break;
      }
      const a = pretty(n.a, n.op, "l");
      const b = pretty(n.b, n.op, "r");
      const op = n.op === "*" ? (n.implicit && n.b.k === "unit" ? " " : "·") : n.op === "-" ? " − " : n.op === "+" ? " + " : "/";
      s = a + op + b;
      break;
    }
  }
  if (!parentOp) return s;
  const additive = self === "+" || self === "-";
  let wrap = false;
  if (parentOp === "^") wrap = !atomic(n);
  else if (parentOp === "neg") wrap = additive;
  else if (parentOp === "*") wrap = additive || (side === "r" && self === "neg");
  else if (parentOp === "/") wrap = additive || (side === "r" && (self === "*" || self === "/" || self === "neg"));
  else if (parentOp === "-") wrap = side === "r" && (additive || self === "neg");
  else if (parentOp === "+") wrap = side === "r" && self === "neg";
  return wrap ? `(${s})` : s;
}

// ---------------------------------------------------------------- quantity answers: "19.1 kN", "36 km/h", "pi/2 rad"

export interface ReadQuantity {
  q: Q; // SI value and dimension
  numText: string; // how the number part was read
  unitText: string; // how the unit part was read ("" when there is none)
  hasUnit: boolean;
  unitFactor: number; // SI value of the unit part
  unitDim: Dim;
}

const quantityResolver: NameResolver = (name) => {
  if (name === "pi" || name === "Pi" || name === "PI") return { kind: "pi", name: "pi" };
  if (FUNCS.has(name.toLowerCase())) return { kind: "fn", name: name.toLowerCase() };
  if (lookupUnit(name)) return { kind: "unit", name };
  if (name === "degrees" || name === "degree") return { kind: "unit", name: "deg" };
  if (name === "secs" || name === "seconds" || name === "second") return { kind: "unit", name: "s" };
  if (name === "meters" || name === "metres" || name === "meter" || name === "metre") return { kind: "unit", name: "m" };
  if (name === "Rad" || name === "RAD") return { kind: "unit", name: "rad" };
  if (name === "S") return { kind: "unit", name: "s" };
  throw new ReadError(`“${name}” is not a unit I know`);
};

/** Read "19.1 kN" as number part × unit part. The unit part starts at the first unit name outside brackets. */
export function readQuantity(src: string): ReadQuantity {
  const toks = tokenize(src, { units: true });
  if (toks.length === 0) throw new ReadError("empty");
  let depth = 0;
  let cut = toks.length;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t.t === "op" && t.v === "(") depth++;
    else if (t.t === "op" && t.v === ")") depth--;
    else if (t.t === "id" && depth === 0) {
      let kind = "";
      try {
        kind = quantityResolver(t.v).kind;
      } catch {
        kind = "unknown";
      }
      if (kind === "unit" || kind === "unknown") {
        cut = i;
        break;
      }
    }
  }
  let numToks = toks.slice(0, cut);
  const unitToks = toks.slice(cut);
  let invert = false;
  const last = numToks[numToks.length - 1];
  if (last && last.t === "op" && (last.v === "*" || last.v === "/") && unitToks.length) {
    invert = last.v === "/";
    numToks = numToks.slice(0, -1);
  }
  if (numToks.length === 0) throw new ReadError(unitToks.length ? "start with the number, then the unit" : "empty");
  for (let i = 0; i < unitToks.length; i++) {
    const t = unitToks[i];
    const prev = unitToks[i - 1];
    const prev2 = unitToks[i - 2];
    const afterCaret = prev && prev.t === "op" && prev.v === "^";
    const afterCaretMinus = prev && prev.t === "op" && prev.v === "-" && prev2 && prev2.t === "op" && prev2.v === "^";
    const inCaretBracket = (() => {
      // ^(-1) style exponents
      let j = i - 1;
      while (j >= 0 && !(unitToks[j].t === "op" && (unitToks[j] as { v: string }).v === "(")) j--;
      return j > 0 && unitToks[j - 1].t === "op" && (unitToks[j - 1] as { v: string }).v === "^";
    })();
    if (t.t === "num" && !afterCaret && !afterCaretMinus && !inCaretBracket && !(t.v === 1 && unitToks[i + 1]?.t === "op" && (unitToks[i + 1] as { v: string }).v === "/")) {
      throw new ReadError("put the whole number first and the unit after it, like 12.5 m/s");
    }
    if (t.t === "id" && quantityResolver(t.v).kind !== "unit") throw new ReadError(`“${t.v}” can't be part of a unit`);
    if (t.t === "op" && (t.v === "+" || (t.v === "-" && !(prev && prev.t === "op" && (prev.v === "^" || prev.v === "("))))) {
      throw new ReadError("a unit can't contain + or −");
    }
  }
  const numNode = parse(numToks, (name) => {
    const r = quantityResolver(name);
    if (r.kind === "unit") throw new ReadError(`“${name}” is a unit: put it after the number`);
    return r;
  });
  const num = evaluate(numNode);
  if (!isDimensionless(num.dim) && num.dim[ANGLE] === 0) throw new ReadError("the number part has a unit inside");
  let unitFactor = 1;
  let unitDim: Dim = NONE;
  let unitText = "";
  if (unitToks.length) {
    const unitNode = parse(unitToks, quantityResolver);
    const u = evaluate(unitNode);
    unitFactor = invert ? 1 / u.v : u.v;
    unitDim = invert ? dimPow(u.dim, -1) : u.dim;
    unitText = (invert ? "1/" : "") + pretty(unitNode);
  }
  const numText = pretty(numNode);
  return {
    q: { v: num.v * unitFactor, dim: dimMul(num.dim, unitDim) },
    numText,
    unitText,
    hasUnit: unitToks.length > 0,
    unitFactor,
    unitDim,
  };
}

/** The SI value and dimension of a unit expression alone ("km/h", "kg m^-1 s^-2"). */
export function readUnit(src: string): { factor: number; dim: Dim; text: string } {
  const toks = tokenize(src, { units: true });
  if (toks.length === 0) throw new ReadError("empty");
  if (toks.some((t, i) => t.t === "num" && !(toks[i - 1]?.t === "op" && ["^", "-", "("].includes((toks[i - 1] as { v: string }).v)) && !(t.v === 1 && toks[i + 1]?.t === "op" && (toks[i + 1] as { v: string }).v === "/"))) {
    throw new ReadError("type only the unit, without a number");
  }
  const node = parse(toks, (name) => {
    const r = quantityResolver(name);
    if (r.kind !== "unit") throw new ReadError(`“${name}” is not a unit`);
    return r;
  });
  const u = evaluate(node);
  return { factor: u.v, dim: u.dim, text: pretty(node) };
}

// ---------------------------------------------------------------- expression answers in listed symbols

export interface SymbolSpec {
  unit: string; // the symbol's unit ("m/s"), or "" when it is a plain number
  range: [number, number]; // where equivalence is tested
}

/** A resolver for expression answers: listed symbols (exact, then without "_", then case-insensitive), functions,
 *  pi; an unknown run of letters is split into listed symbols when it can be ("gh" → g·h, "v0t" → v0·t). */
export function symbolResolver(symbols: string[]): NameResolver {
  const norm = (s: string) => s.replace(/_/g, "");
  const byNorm = new Map(symbols.map((s) => [norm(s), s]));
  const byLower = new Map<string, string[]>();
  for (const s of symbols) {
    const k = norm(s).toLowerCase();
    byLower.set(k, [...(byLower.get(k) ?? []), s]);
  }
  const single = (name: string): string | undefined => {
    const n = norm(name);
    if (byNorm.has(n)) return byNorm.get(n);
    const l = byLower.get(n.toLowerCase());
    return l && l.length === 1 ? l[0] : undefined;
  };
  const split = (name: string): string[] | undefined => {
    if (name === "") return [];
    // longest symbol first, so "v0" wins over "v"
    const cands = [...byNorm.keys()].sort((a, b) => b.length - a.length);
    for (const c of cands) {
      if (name.startsWith(c)) {
        const rest = split(name.slice(c.length));
        if (rest) return [byNorm.get(c)!, ...rest];
      }
    }
    for (const f of ["pi"]) {
      if (name.startsWith(f)) {
        const rest = split(name.slice(f.length));
        if (rest) return ["pi", ...rest];
      }
    }
    return undefined;
  };
  return (name) => {
    const lower = name.toLowerCase();
    if (lower === "pi") return { kind: "pi", name: "pi" };
    const s = single(name);
    if (s) return { kind: "sym", name: s };
    if (FUNCS.has(lower)) return { kind: "fn", name: lower };
    const parts = split(norm(name));
    if (parts && parts.length > 1) return { kind: "split", parts };
    const list = symbols.map(prettyName).join(", ");
    throw new ReadError(`“${name}” is not one of the symbols here (${list})`);
  };
}

export function readExpression(src: string, symbols: string[]): Node {
  return parse(tokenize(src, { units: false }), symbolResolver(symbols));
}
