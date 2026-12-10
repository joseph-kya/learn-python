// Set 00 (Vectors, SI, Centre of Mass), twins of problems 1–12.
// Wording and notation follow the sheet; only numbers (and context where needed) change.
import { arrow, dot, line, path, poly, svgFig, sym, text } from "../svg.ts";
import type { P, Twin } from "../types.ts";
import { ans, ansExpr, ansUnit, deg, distinct, f, g, hyp, n, rad, st, tx, u } from "./kit.ts";

const L1 = "1 Physical Quantities and the SI System";
const L2 = "2 Vectors and Vector Products";
const L3 = "3 Center of Mass";

// ---------------------------------------------------------------- shared helpers

/** All 24 permutations of [0, 1, 2, 3], indexed 0..23. */
const PERMS4: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [];
  const base = [0, 1, 2, 3];
  const gen = (a: number[], k: number) => {
    if (k === a.length) {
      out.push([...a] as [number, number, number, number]);
      return;
    }
    for (let i = k; i < a.length; i++) {
      [a[k], a[i]] = [a[i], a[k]];
      gen(a, k + 1);
      [a[k], a[i]] = [a[i], a[k]];
    }
  };
  gen(base, 0);
  return out;
})();

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

/** Format a positive fraction num/den in math-lite (reduced): 1 → "", 3/2 → "\frac{3}{2}", 2 → "2". */
function fracTex(num: number, den: number, symTex: string): string {
  const d = gcd(num, den);
  const nn = num / d;
  const dd = den / d;
  if (dd === 1) return nn === 1 ? symTex : `${nn}${symTex}`;
  return nn === 1 ? tx`\frac{${symTex}}{${dd}}` : tx`\frac{${nn}${symTex}}{${dd}}`;
}

/** Format a signed rational multiple of L as an expression string: (1, 4) → "L/4", (-3, 2) → "-3*L/2". */
function fracExpr(num: number, den: number, s = "L"): string {
  if (num === 0) return "0";
  const sign = num < 0 ? "-" : "";
  const d = gcd(Math.abs(num), den);
  const nn = Math.abs(num) / d;
  const dd = den / d;
  if (dd === 1) return nn === 1 ? `${sign}${s}` : `${sign}${nn}*${s}`;
  return nn === 1 ? `${sign}${s}/${dd}` : `${sign}${nn}*${s}/${dd}`;
}

/** Format a mass multiple of M (m is integer or half-integer): 1 → "M", 1.5 → "3M/2", 2 → "2M". */
function massLabel(m: number): string {
  const two = Math.round(m * 2);
  if (two % 2 === 0) {
    const k = two / 2;
    return k === 1 ? "M" : `${k}M`;
  }
  return `${two}M/2`;
}

function massTex(m: number): string {
  const two = Math.round(m * 2);
  if (two % 2 === 0) {
    const k = two / 2;
    return k === 1 ? "M" : `${k}M`;
  }
  return tx`\frac{${two}M}{2}`;
}

// ---------------------------------------------------------------- 1: SI Units 1

interface ChoiceItem {
  label: string; // math-lite option body (without "(a) ")
  reason?: string; // shown when this wrong option is chosen
}
interface SiChoiceQ {
  key: string;
  name: string;
  formulaTex: string;
  items: [ChoiceItem, ChoiceItem, ChoiceItem, ChoiceItem]; // index 0 is always the correct one before shuffling
  stepTex: string;
}

const SI_Q_A: SiChoiceQ[] = [
  {
    key: "energy",
    name: "energy",
    formulaTex: tx`W = F * s`,
    items: [
      { label: tx`$[[J]] = [[kg m^2 s^-2]]$` },
      { label: tx`$[[J]] = [[kg m s^-2]]$`, reason: "kg·m·s⁻² is a newton (force); energy multiplies force by distance (m), giving m²." },
      { label: tx`$[[J]] = [[kg m^2 s^-3]]$`, reason: "kg·m²·s⁻³ is a watt (power = energy per second), not energy." },
      { label: tx`$[[J]] = [[kg m s^-1]]$`, reason: "kg·m·s⁻¹ is momentum (m·v); kinetic energy has v², so both m and s are squared." },
    ],
    stepTex: tx`$[E] = [F][s] = [[kg m s^-2]] * [[m]] = [[kg m^2 s^-2]] = [[J]]$.`,
  },
  {
    key: "power",
    name: "power",
    formulaTex: tx`P = \frac{E}{t}`,
    items: [
      { label: tx`$[[W]] = [[kg m^2 s^-3]]$` },
      { label: tx`$[[W]] = [[kg m^2 s^-2]]$`, reason: "kg·m²·s⁻² is a joule (energy); power divides energy by time (s), giving s⁻³." },
      { label: tx`$[[W]] = [[kg m s^-2]]$`, reason: "kg·m·s⁻² is a newton (force), not power." },
      { label: tx`$[[W]] = [[kg m s^-3]]$`, reason: "Missing one power of m: P = F·v = (kg·m·s⁻²)(m·s⁻¹) = kg·m²·s⁻³." },
    ],
    stepTex: tx`$[P] = \frac{[E]}{[t]} = \frac{[[kg m^2 s^-2]]}{[[s]]} = [[kg m^2 s^-3]] = [[W]]$.`,
  },
  {
    key: "momentum",
    name: "linear momentum",
    formulaTex: tx`p = m v`,
    items: [
      { label: tx`$p = [[kg m s^-1]]$` },
      { label: tx`$p = [[kg m s^-2]]$`, reason: "kg·m·s⁻² is force (m·a); momentum is m·v, with s⁻¹." },
      { label: tx`$p = [[kg m^2 s^-2]]$`, reason: "kg·m²·s⁻² is energy (½mv²); momentum is linear in v." },
      { label: tx`$p = [[kg m^2 s^-1]]$`, reason: "kg·m²·s⁻¹ is angular momentum (r × p), not linear momentum m·v." },
    ],
    stepTex: tx`$[p] = [m][v] = [[kg]] * [[m s^-1]] = [[kg m s^-1]]$.`,
  },
  {
    key: "frequency",
    name: "frequency",
    formulaTex: tx`f = \frac{1}{T}`,
    items: [
      { label: tx`$[[Hz]] = [[s^-1]]$` },
      { label: tx`$[[Hz]] = [[s]]$`, reason: "Seconds (s) is the period T; frequency is its reciprocal 1/T = s⁻¹." },
      { label: tx`$[[Hz]] = [[s^-2]]$`, reason: "Frequency is cycles per second (s⁻¹), not s⁻²." },
      { label: tx`$[[Hz]] = [[m s^-1]]$`, reason: "m·s⁻¹ is speed; frequency has no length unit." },
    ],
    stepTex: tx`$[f] = \frac{1}{[T]} = [[s^-1]] = [[Hz]]$.`,
  },
  {
    key: "torque",
    name: "torque",
    formulaTex: tx`\tau = F r`,
    items: [
      { label: tx`$[[N*m]] = [[kg m^2 s^-2]]$` },
      { label: tx`$[[N*m]] = [[kg m s^-2]]$`, reason: "kg·m·s⁻² is force (N); torque multiplies force by lever arm r (m)." },
      { label: tx`$[[N*m]] = [[kg m s^-1]]$`, reason: "kg·m·s⁻¹ is momentum (m·v), not torque (F·r)." },
      { label: tx`$[[N*m]] = [[kg m^2 s^-3]]$`, reason: "kg·m²·s⁻³ is power (W), not torque." },
    ],
    stepTex: tx`$[\tau] = [F][r] = [[kg m s^-2]] * [[m]] = [[kg m^2 s^-2]] = [[N*m]]$.`,
  },
  {
    key: "spring_k",
    name: "spring constant",
    formulaTex: tx`k = \frac{F}{\Delta x}`,
    items: [
      { label: tx`$[[N/m]] = [[kg s^-2]]$` },
      { label: tx`$[[N/m]] = [[kg m s^-2]]$`, reason: "kg·m·s⁻² is force (N); dividing by length Δx cancels the m." },
      { label: tx`$[[N/m]] = [[kg m^2 s^-2]]$`, reason: "kg·m²·s⁻² is energy (N·m), not N/m." },
      { label: tx`$[[N/m]] = [[kg s^-1]]$`, reason: "Force has s⁻², so F/Δx keeps s⁻², not s⁻¹." },
    ],
    stepTex: tx`$[k] = \frac{[F]}{[\Delta x]} = \frac{[[kg m s^-2]]}{[[m]]} = [[kg s^-2]] = [[N/m]]$.`,
  },
];

const SI_Q_B: SiChoiceQ[] = [
  {
    key: "energy",
    name: "energy",
    formulaTex: tx`E = \frac{1}{2} m v^2`,
    items: [
      { label: tx`$E = [[kg m^2 s^-2]]$` },
      { label: tx`$E = [[J]]$`, reason: "J (joule) is a named derived SI unit, not SI base units." },
      { label: tx`$E = \text{cal}$`.replace("\\text{cal}", "[[cal]]"), reason: "cal (calorie) is not an SI unit." },
      { label: tx`$E = [[W]]$`, reason: "W (watt) is power, not energy — and is also a derived unit." },
    ],
    stepTex: tx`$[E] = [m][v]^2 = [[kg]] * ([[m/s]])^2 = [[kg m^2 s^-2]]$ (J is derived, not base units).`,
  },
  {
    key: "power",
    name: "power",
    formulaTex: tx`P = \frac{E}{t}`,
    items: [
      { label: tx`$P = [[kg m^2 s^-3]]$` },
      { label: tx`$P = [[W]]$`, reason: "W (watt) is a named derived SI unit; the question asks for SI base units." },
      { label: tx`$P = [[hp]]$`, reason: "hp (horsepower) is not an SI unit." },
      { label: tx`$P = [[J]]$`, reason: "J is energy, not power — and is a derived unit." },
    ],
    stepTex: tx`$[P] = \frac{[E]}{[t]} = [[kg m^2 s^-3]]$ (W is derived, not base units).`,
  },
  {
    key: "force",
    name: "force",
    formulaTex: tx`F = m a`,
    items: [
      { label: tx`$F = [[kg m s^-2]]$` },
      { label: tx`$F = [[N]]$`, reason: "N (newton) is a named derived SI unit; the question asks for SI base units." },
      { label: tx`$F = [[dyn]]$`, reason: "dyn (dyne) is a CGS unit, not an SI unit." },
      { label: tx`$F = [[J]]$`, reason: "J is energy, not force." },
    ],
    stepTex: tx`$[F] = [m][a] = [[kg m s^-2]]$ (N is derived, not base units).`,
  },
  {
    key: "density",
    name: "density",
    formulaTex: tx`\rho = \frac{m}{V}`,
    items: [
      { label: tx`$\rho = [[kg m^-3]]$` },
      { label: tx`$\rho = [[g/cm^3]]$`, reason: "g and cm are not the SI base units (use kg and m)." },
      { label: tx`$\rho = [[kg/L]]$`, reason: "L (litre) is not an SI base unit (1 L = 10⁻³ m³)." },
      { label: tx`$\rho = [[kg m^-2]]$`, reason: "Density is mass per volume (m³), not mass per area (m²)." },
    ],
    stepTex: tx`$[\rho] = \frac{[m]}{[V]} = [[kg m^-3]]$.`,
  },
  {
    key: "momentum",
    name: "momentum",
    formulaTex: tx`p = m v`,
    items: [
      { label: tx`$p = [[kg m s^-1]]$` },
      { label: tx`$p = [[N*s]]$`, reason: "N·s uses the named derived unit N, not SI base units." },
      { label: tx`$p = [[g cm s^-1]]$`, reason: "g and cm are CGS units, not SI base units (kg and m)." },
      { label: tx`$p = [[N]]$`, reason: "N is force (kg·m·s⁻²), not momentum." },
    ],
    stepTex: tx`$[p] = [m][v] = [[kg m s^-1]]$ (N·s is equivalent but uses the derived unit N).`,
  },
];

const shuffledChoices = (q: SiChoiceQ, permIdx: number) => {
  const perm = PERMS4[permIdx];
  const letters = "abcd";
  return {
    options: perm.map((orig, pos) => `(${letters[pos]}) ${q.items[orig].label}`),
    reasons: perm.map((orig) => q.items[orig].reason),
    answer: perm.indexOf(0),
  };
};

export const t01: Twin = {
  id: "p00-t01",
  sheet: 0,
  num: "1",
  title: "SI Units 1: Correct SI Representation",
  skill: "SI base units of a quantity",
  lecture: L1,
  params: {
    qA: { min: 0, max: SI_Q_A.length - 1, step: 1 },
    qB: { min: 0, max: SI_Q_B.length - 1, step: 1 },
    permA: { min: 0, max: 23, step: 1 },
    permB: { min: 0, max: 23, step: 1 },
  },
  valid: (p) => SI_Q_A[p.qA].key !== SI_Q_B[p.qB].key,
  prompt: () => tx`Choose the correct SI representation for each of the two physical quantities below.`,
  parts: [
    {
      kind: "choice",
      label: (p) => tx`a) Choose the correct SI representation of ${SI_Q_A[p.qA].name}.`,
      options: (p) => shuffledChoices(SI_Q_A[p.qA], p.permA).options,
      reasons: (p) => shuffledChoices(SI_Q_A[p.qA], p.permA).reasons,
      answer: (p) => shuffledChoices(SI_Q_A[p.qA], p.permA).answer,
    },
    {
      kind: "choice",
      label: (p) => tx`b) Choose the correct SI representation of ${SI_Q_B[p.qB].name} in SI base units.`,
      options: (p) => shuffledChoices(SI_Q_B[p.qB], p.permB).options,
      reasons: (p) => shuffledChoices(SI_Q_B[p.qB], p.permB).reasons,
      answer: (p) => shuffledChoices(SI_Q_B[p.qB], p.permB).answer,
    },
  ],
  hints: [
    () => tx`Start from the defining formula of each quantity and replace every symbol by its SI base unit ($[[kg]]$, $[[m]]$, $[[s]]$).`,
    (p) => tx`For (a) use $${SI_Q_A[p.qA].formulaTex}$ and for (b) use $${SI_Q_B[p.qB].formulaTex}$. Pure numbers like $\frac{1}{2}$ carry no unit.`,
    () => tx`Remember the difference between **SI base units** (only $[[kg]]$, $[[m]]$, $[[s]]$, …) and named derived units ($[[N]]$, $[[J]]$, $[[W]]$, $[[Pa]]$) or non-SI units.`,
  ],
  steps: (p) => {
    const qa = SI_Q_A[p.qA];
    const qb = SI_Q_B[p.qB];
    const ca = shuffledChoices(qa, p.permA);
    const cb = shuffledChoices(qb, p.permB);
    return [
      ans(tx`a) ${qa.stepTex} → (${"abcd"[ca.answer]}).`, 0, ca.answer),
      ans(tx`b) ${qb.stepTex} → (${"abcd"[cb.answer]}).`, 1, cb.answer),
    ];
  },
};

// ---------------------------------------------------------------- 2: SI Units 2

export const t02: Twin = {
  id: "p00-t02",
  sheet: 0,
  num: "2",
  title: "SI Units 2: Unit Conversion",
  skill: "unit conversion to SI",
  lecture: L1,
  params: {
    v: { min: 36, max: 180, step: 4 },
    rho: { min: 0.85, max: 11.4, step: 0.05 },
    len: { min: 45, max: 950, step: 5 },
    acc: { min: 18, max: 180, step: 9 },
  },
  sheetValues: { v: 100, rho: 7.85, len: 250, acc: 72 },
  prompt: () => tx`Convert the following quantities to SI units.`,
  parts: [
    {
      kind: "number",
      label: (p) => tx`a) ${f(p.v)} km/h`,
      unit: "m/s",
      requireSI: true,
      answer: (p) => p.v / 3.6,
      slips: (p) => [
        [p.v * 3.6, "Wrong direction: 1 km/h = 1000 m / 3600 s = 1/3.6 m/s, so divide by 3.6."],
        [p.v, "You kept the km/h number: divide by 3.6 to get m/s."],
      ],
    },
    {
      kind: "number",
      label: (p) => tx`b) ${f(p.rho, 2)} g/cm³`,
      unit: "kg/m^3",
      requireSI: true,
      answer: (p) => p.rho * 1000,
      slips: (p) => [
        [p.rho * 0.1, "1 cm³ = (10⁻² m)³ = 10⁻⁶ m³, not 10⁻² m³ — cube the prefix factor too."],
        [p.rho * 10, "1 cm³ = (10⁻² m)³ = 10⁻⁶ m³, not 10⁻⁴ m³ — cube the prefix factor."],
        [p.rho / 1000, "Wrong direction: 1 g/cm³ = 1000 kg/m³ (multiply by 10³)."],
        [p.rho, "1 g/cm³ is 1000 kg/m³, not 1 kg/m³."],
      ],
    },
    {
      kind: "number",
      label: (p) => tx`c) ${f(p.len)} mm`,
      unit: "m",
      requireSI: true,
      answer: (p) => p.len / 1000,
      slips: (p) => [
        [p.len / 100, "That divides by 100 (cm → m); milli means 10⁻³, so divide by 1000."],
        [p.len * 1000, "Wrong direction: 1 mm = 10⁻³ m, so divide by 1000."],
      ],
    },
    {
      kind: "number",
      label: (p) => tx`d) ${f(p.acc)} km/h²`,
      unit: "m/s^2",
      requireSI: true,
      answer: (p) => (p.acc * 1000) / (3600 * 3600),
      slips: (p) => [
        [p.acc / 3.6, "The hour is squared: divide by 3600², not by 3600 (÷3.6 is for km/h)."],
        [(p.acc * 1000) / 3600, "The hour is squared: divide by 3600², not 3600."],
        [p.acc / 3600, "Convert km to m (×1000) and square 3600 s in the denominator."],
      ],
    },
  ],
  hints: [
    () => tx`Multiply by conversion fractions equal to 1 (like $\frac{1000~[[m]]}{1~[[km]]}$ and $\frac{1~[[h]]}{3600~[[s]]}$) until only coherent SI units ($[[m]]$, $[[kg]]$, $[[s]]$) remain.`,
    () => tx`When a unit carries a power, its conversion factor carries the same power: $1~[[cm]]^3 = (10^{-2}~[[m]])^3 = 10^{-6}~[[m]]^3$, and $1~[[h]]^2 = (3600~[[s]])^2$.`,
    (p) => tx`Set up, unsolved: (a) $${f(p.v)} * \frac{1000}{3600}~[[m/s]]$; (b) $${f(p.rho, 2)} * \frac{10^{-3}}{10^{-6}}~[[kg/m^3]]$; (c) $${f(p.len)} * 10^{-3}~[[m]]$; (d) $${f(p.acc)} * \frac{1000}{3600^2}~[[m/s^2]]$.`,
  ],
  steps: (p) => {
    const a = p.v / 3.6;
    const b = p.rho * 1000;
    const c = p.len / 1000;
    const d = (p.acc * 1000) / (3600 * 3600);
    return [
      ans(tx`a) $${f(p.v)}~[[km/h]] * \frac{1000~[[m]]}{1~[[km]]} * \frac{1~[[h]]}{3600~[[s]]} = \frac{${f(p.v)}}{3.6}~[[m/s]]$ = ${u(a, "m/s", 4)}.`, 0, a),
      ans(tx`b) $${f(p.rho, 2)}~[[g/cm^3]] = ${f(p.rho, 2)} * \frac{10^{-3}~[[kg]]}{(10^{-2}~[[m]])^3} = ${f(p.rho, 2)} * 10^3~[[kg/m^3]]$ = ${u(b, "kg/m^3", 4)}.`, 1, b),
      ans(tx`c) $${f(p.len)}~[[mm]] = ${f(p.len)} * 10^{-3}~[[m]]$ = ${u(c, "m", 4)}.`, 2, c),
      ans(tx`d) $${f(p.acc)}~[[km/h^2]] = \frac{${f(p.acc)} * 1000~[[m]]}{(3600~[[s]])^2}$ = ${u(d, "m/s^2", 3)}.`, 3, d),
    ];
  },
  ranges: { 0: [5, 60], 1: [500, 15000], 2: [0.02, 1.5], 3: [1e-4, 0.05] },
};

// ---------------------------------------------------------------- 3: SI Units 3

interface DimFormula {
  key: string;
  dimKey: string; // unique dimension tag so a draw never repeats two quantities with identical units
  labelTex: string;
  unit: string; // canonical SI unit string
  displayUnit: string; // readable SI unit for steps
  subTex: string; // units inserted
}

const DIM_FORMULAS: DimFormula[] = [
  { key: "momentum", dimKey: "M1L1T-1", labelTex: tx`Momentum: $p = m v$`, unit: "kg*m/s", displayUnit: "kg·m/s", subTex: tx`$[[kg]] * [[m/s]]$` },
  { key: "pressure", dimKey: "M1L-1T-2", labelTex: tx`Pressure: $p = \frac{F}{A}$`, unit: "kg/(m*s^2)", displayUnit: "Pa = kg/(m·s²)", subTex: tx`$\frac{[[kg m/s^2]]}{[[m^2]]}$` },
  { key: "work", dimKey: "M1L2T-2", labelTex: tx`Work: $W = F * s$`, unit: "kg*m^2/s^2", displayUnit: "J = kg·m²/s²", subTex: tx`$[[kg m/s^2]] * [[m]]$` },
  { key: "power", dimKey: "M1L2T-3", labelTex: tx`Power: $P = \frac{E}{t}$`, unit: "kg*m^2/s^3", displayUnit: "W = kg·m²/s³", subTex: tx`$\frac{[[kg m^2/s^2]]}{[[s]]}$` },
  { key: "density", dimKey: "M1L-3T0", labelTex: tx`Density: $\rho = \frac{m}{V}$`, unit: "kg/m^3", displayUnit: "kg/m³", subTex: tx`$\frac{[[kg]]}{[[m^3]]}$` },
  { key: "frequency", dimKey: "M0L0T-1", labelTex: tx`Frequency: $f = \frac{1}{T}$`, unit: "1/s", displayUnit: "Hz = 1/s", subTex: tx`$\frac{1}{[[s]]}$` },
  { key: "torque", dimKey: "M1L2T-2", labelTex: tx`Torque: $\tau = F r$`, unit: "N*m", displayUnit: "N·m = kg·m²/s²", subTex: tx`$[[N]] * [[m]] = [[kg m/s^2]] * [[m]]$` },
  { key: "spring_k", dimKey: "M1L0T-2", labelTex: tx`Spring constant: $k = \frac{F}{\Delta x}$`, unit: "kg/s^2", displayUnit: "N/m = kg/s²", subTex: tx`$\frac{[[kg m/s^2]]}{[[m]]}$` },
  { key: "epot", dimKey: "M1L2T-2", labelTex: tx`Gravitational potential energy: $E_{pot} = m g h$`, unit: "kg*m^2/s^2", displayUnit: "J = kg·m²/s²", subTex: tx`$[[kg]] * [[m/s^2]] * [[m]]$` },
  { key: "inertia", dimKey: "M1L2T0", labelTex: tx`Moment of inertia of a sphere: $I = \frac{2}{5} m r^2$`, unit: "kg*m^2", displayUnit: "kg·m²", subTex: tx`$[[kg]] * [[m^2]]$` },
  { key: "flow", dimKey: "M0L3T-1", labelTex: tx`Volume flow rate: $Q = v A$`, unit: "m^3/s", displayUnit: "m³/s", subTex: tx`$[[m/s]] * [[m^2]]$` },
  { key: "ac", dimKey: "M0L1T-2", labelTex: tx`Centripetal acceleration: $a_c = \frac{v^2}{r}$`, unit: "m/s^2", displayUnit: "m/s²", subTex: tx`$\frac{([[m/s]])^2}{[[m]]}$` },
];

export const t03: Twin = {
  id: "p00-t03",
  sheet: 0,
  num: "3",
  title: "SI Units 3: Dimensional Analysis",
  skill: "units of a formula",
  lecture: L1,
  params: {
    f0: { min: 0, max: DIM_FORMULAS.length - 1, step: 1 },
    f1: { min: 0, max: DIM_FORMULAS.length - 1, step: 1 },
    f2: { min: 0, max: DIM_FORMULAS.length - 1, step: 1 },
    f3: { min: 0, max: DIM_FORMULAS.length - 1, step: 1 },
  },
  valid: (p) => {
    const idx = [p.f0, p.f1, p.f2, p.f3];
    if (new Set(idx).size !== 4) return false;
    return new Set(idx.map((i) => DIM_FORMULAS[i].dimKey)).size === 4;
  },
  prompt: () => tx`Determine the SI units of the following quantities. (Either base units like kg·m/s² or coherent SI derived units like N, J, W, Pa, Hz are accepted.)`,
  parts: [0, 1, 2, 3].map((k) => {
    const key = `f${k}`;
    const letter = "abcd"[k];
    return {
      kind: "unit" as const,
      label: (p: P) => tx`(${letter}) ${DIM_FORMULAS[p[key]].labelTex}`,
      answer: (p: P) => DIM_FORMULAS[p[key]].unit,
    };
  }),
  hints: [
    () => tx`Substitute the SI unit of each symbol into the formula and simplify the powers of $[[kg]]$, $[[m]]$, and $[[s]]$.`,
    () => tx`A difference like $\Delta x$ has the same unit as $x$. Pure numbers like $\frac{2}{5}$ have no unit.`,
    (p) => {
      const fs = [p.f0, p.f1, p.f2, p.f3].map((i) => DIM_FORMULAS[i]);
      return tx`Units inserted, unsimplified: (a) ${fs[0].subTex}; (b) ${fs[1].subTex}; (c) ${fs[2].subTex}; (d) ${fs[3].subTex}.`;
    },
  ],
  steps: (p) =>
    [p.f0, p.f1, p.f2, p.f3].map((idx, k) => {
      const df = DIM_FORMULAS[idx];
      return ansUnit(tx`(${"abcd"[k]}) ${df.labelTex}: ${df.subTex} = ${df.displayUnit}.`, k, df.unit);
    }),
};

// ---------------------------------------------------------------- 4: SI Units 4

interface Body {
  name: string;
  sym: string;
  g: number;
}
const BODIES: Body[] = [
  { name: "Mars", sym: "g_M", g: 3.72 },
  { name: "Mercury", sym: "g_M", g: 3.7 },
  { name: "Io", sym: "g_I", g: 1.8 },
  { name: "Ganymede", sym: "g_G", g: 1.43 },
  { name: "Titan", sym: "g_T", g: 1.35 },
  { name: "Europa", sym: "g_E", g: 1.31 },
  { name: "Pluto", sym: "g_P", g: 0.62 },
];

export const t04: Twin = {
  id: "p00-t04",
  sheet: 0,
  num: "4",
  title: "SI Units 4",
  skill: "mass vs weight elsewhere",
  lecture: L1,
  usesG: true,
  params: {
    mG: { min: 1.25, max: 6.85, step: 0.05 }, // mass in 10^9 g
    body: { min: 0, max: BODIES.length - 1, step: 1 },
  },
  sheetValues: { mG: 3.529 },
  prompt: (p) => {
    const b = BODIES[p.body];
    return tx`A rocket has a mass $${f(p.mG, 2)} \times 10^9~[[g]]$ on Earth. Specify (a) its mass in SI units, and (b) its weight in SI units. If the rocket is on ${b.name}, where the acceleration due to gravity is $${b.sym} = ${f(b.g, 2)}~[[m/s^2]]$, determine to three significant figures (c) its weight in SI units, and (d) by what percentage is the rocket's weight reduced on ${b.name}.`;
  },
  parts: [
    {
      kind: "number",
      label: "a) Its mass in SI units.",
      unit: "kg",
      requireSI: true,
      answer: (p) => p.mG * 1e6,
      slips: (p) => [
        [p.mG * 1e9, "That's still the value in grams: 1 kg = 10³ g, so divide by 1000."],
        [p.mG * 1e12, "Wrong direction: 1 g = 10⁻³ kg, so 10⁹ g becomes 10⁶ kg."],
      ],
    },
    {
      kind: "number",
      label: "b) Its weight on Earth in SI units.",
      unit: "N",
      answer: (p) => p.mG * 1e6 * g,
      slips: (p) => [
        [p.mG * 1e9 * g, "Convert mass from g to kg (÷1000) before multiplying by g."],
        [p.mG * 1e6, "Weight is the gravitational force F_G = m·g, not the mass m."],
      ],
    },
    {
      kind: "number",
      label: (p) => tx`c) Its weight on ${BODIES[p.body].name} in SI units.`,
      unit: "N",
      answer: (p) => p.mG * 1e6 * BODIES[p.body].g,
      slips: (p) => [
        [p.mG * 1e9 * BODIES[p.body].g, "Convert mass from g to kg (÷1000) before multiplying by local gravity."],
        [p.mG * 1e6 * g, `Use the local gravity on ${BODIES[p.body].name}, not Earth's g = 9.81 m/s².`],
      ],
    },
    {
      kind: "number",
      label: (p) => tx`d) By what percentage is the rocket's weight reduced on ${BODIES[p.body].name}?`,
      unit: "%",
      bareUnit: "%",
      answer: (p) => 100 * (1 - BODIES[p.body].g / g),
      slips: (p) => [
        [100 * (BODIES[p.body].g / g), "That's the percentage of Earth weight that remains; the reduction is 100 % minus that."],
        [1 - BODIES[p.body].g / g, "Multiply the fraction by 100 to give a percentage."],
      ],
    },
  ],
  hints: [
    () => tx`Mass (in $[[kg]]$) is the same everywhere. Weight is a force, $F_G = m g$ (in $[[N]]$), and depends on the local gravity.`,
    (p) => tx`Convert $10^9~[[g]]$ to $[[kg]]$ by dividing by $10^3$. For the percentage reduction, mass cancels: $\frac{F_G - F_{G,\text{local}}}{F_G} = 1 - \frac{${BODIES[p.body].sym}}{g}$.`.replace("\\text{local}", "local"),
    (p) => {
      const b = BODIES[p.body];
      return tx`Set up, unsolved: $m = ${f(p.mG, 2)} \times 10^6~[[kg]]$; $F_G = m * 9.81~[[N]]$; $F_{G,b} = m * ${f(b.g, 2)}~[[N]]$; reduction $= \left(1 - \frac{${f(b.g, 2)}}{9.81}\right) \times 100\%$.`.replace("\\left(", "(").replace("\\right)", ")");
    },
  ],
  steps: (p) => {
    const b = BODIES[p.body];
    const m = p.mG * 1e6;
    const wE = m * g;
    const wB = m * b.g;
    const pct = 100 * (1 - b.g / g);
    return [
      ans(tx`a) $m = ${f(p.mG, 2)} \times 10^9~[[g]] = ${f(p.mG, 2)} \times 10^6~[[kg]]$ = ${u(m, "kg")}.`, 0, m),
      ans(tx`b) $F_G = m g = ${n(m, 4)}~[[kg]] * 9.81~[[m/s^2]]$ = ${u(wE, "N")}.`, 1, wE),
      ans(tx`c) Mass is unchanged; $F_{G,${b.name[0]}} = m ${b.sym} = ${n(m, 4)}~[[kg]] * ${f(b.g, 2)}~[[m/s^2]]$ = ${u(wB, "N")}.`, 2, wB),
      ans(tx`d) $\frac{F_G - F_{G,${b.name[0]}}}{F_G} = 1 - \frac{${f(b.g, 2)}}{9.81} = ${n(pct / 100, 3)}$ = ${n(pct, 3)} %.`, 3, pct),
    ];
  },
  ranges: { 0: [1e6, 8e6], 1: [1e7, 8e7], 2: [5e5, 3e7], 3: [50, 96] },
};

// ---------------------------------------------------------------- 5: Vectors 1

const v5 = (p: P) => {
  const s1: [number, number, number] = [p.x1, p.y1, p.z1];
  const s2: [number, number, number] = [p.x2, p.y2, p.z2];
  const s3: [number, number, number] = [s1[0] + s2[0], s1[1] + s2[1], s1[2] + s2[2]];
  const s4: [number, number, number] = [s2[0] - s1[0], s2[1] - s1[1], s2[2] - s1[2]];
  const m1 = Math.hypot(...s1);
  const m2 = Math.hypot(...s2);
  const dot12 = s1[0] * s2[0] + s1[1] * s2[1] + s1[2] * s2[2];
  const ang12 = deg(Math.acos(Math.max(-1, Math.min(1, dot12 / (m1 * m2)))));
  const ang1x = deg(Math.acos(Math.max(-1, Math.min(1, s1[0] / m1))));
  // S6 = S2 x S1
  const s6: [number, number, number] = [
    s2[1] * s1[2] - s2[2] * s1[1],
    s2[2] * s1[0] - s2[0] * s1[2],
    s2[0] * s1[1] - s2[1] * s1[0],
  ];
  // S2 x S4
  const c24: [number, number, number] = [
    s2[1] * s4[2] - s2[2] * s4[1],
    s2[2] * s4[0] - s2[0] * s4[2],
    s2[0] * s4[1] - s2[1] * s4[0],
  ];
  const vol = Math.abs(s6[0] * c24[0] + s6[1] * c24[1] + s6[2] * c24[2]);
  return { s1, s2, s3, s4, m1, m2, dot12, ang12, ang1x, s6, c24, vol };
};

const COMP_PICK = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7];

export const t05: Twin = {
  id: "p00-t05",
  sheet: 0,
  num: "5",
  title: "Vectors 1: Operations with vectors",
  skill: "vector ops: sum, dot, cross, angle, volume",
  lecture: L2,
  params: {
    x1: { pick: COMP_PICK },
    y1: { pick: COMP_PICK },
    z1: { pick: COMP_PICK },
    x2: { pick: COMP_PICK },
    y2: { pick: COMP_PICK },
    z2: { pick: COMP_PICK },
  },
  sheetValues: { x1: 4, y1: 5, z1: 6, x2: 3, y2: 4, z2: 2 },
  valid: (p) => {
    const r = v5(p);
    if (r.s3.some((c) => c === 0) || r.s4.some((c) => c === 0) || r.s6.some((c) => c === 0)) return false;
    if (Math.abs(r.dot12) < 4) return false;
    if (r.ang12 < 15 || r.ang12 > 165) return false;
    if (r.ang1x < 15 || r.ang1x > 165) return false;
    return r.vol >= 25 && r.vol <= 4000;
  },
  prompt: (p) =>
    tx`The following displacement vectors are given:

$$\vec{S}_1 = (${f(p.x1)}, ${f(p.y1)}, ${f(p.z1)})^T~[[m]], \quad \vec{S}_2 = (${f(p.x2)}, ${f(p.y2)}, ${f(p.z2)})^T~[[m]]$$`.replace("\\quad ", "   "),
  parts: [
    {
      kind: "vector",
      label: tx`a) Compute the sum $\vec{S}_3 = \vec{S}_1 + \vec{S}_2$ and describe $\vec{S}_3$ by unit vectors ($\hat{x}, \hat{y}, \hat{z}$).`,
      fields: [
        { label: "x̂", unit: "m", answer: (p) => v5(p).s3[0] },
        { label: "ŷ", unit: "m", answer: (p) => v5(p).s3[1] },
        { label: "ẑ", unit: "m", answer: (p) => v5(p).s3[2] },
      ],
    },
    {
      kind: "vector",
      label: tx`b) Compute the difference $\vec{S}_4 = \vec{S}_2 - \vec{S}_1$.`,
      fields: [
        { label: "x", unit: "m", answer: (p) => v5(p).s4[0], slips: (p) => distinct(v5(p).s4[0], [[-v5(p).s4[0], "Order matters: this is S₂ − S₁, not S₁ − S₂."]]) },
        { label: "y", unit: "m", answer: (p) => v5(p).s4[1], slips: (p) => distinct(v5(p).s4[1], [[-v5(p).s4[1], "Order matters: this is S₂ − S₁, not S₁ − S₂."]]) },
        { label: "z", unit: "m", answer: (p) => v5(p).s4[2], slips: (p) => distinct(v5(p).s4[2], [[-v5(p).s4[2], "Order matters: this is S₂ − S₁, not S₁ − S₂."]]) },
      ],
    },
    {
      kind: "vector",
      label: tx`c) What is the magnitude of $\vec{S}_1$ and $\vec{S}_2$?`,
      fields: [
        { label: "|S₁|", unit: "m", answer: (p) => v5(p).m1, slips: (p) => [[v5(p).m1 ** 2, "Take the square root: |S₁| = √(x² + y² + z²)."]] },
        { label: "|S₂|", unit: "m", answer: (p) => v5(p).m2, slips: (p) => [[v5(p).m2 ** 2, "Take the square root: |S₂| = √(x² + y² + z²)."]] },
      ],
    },
    {
      kind: "number",
      label: tx`d) What is their scalar product $S_5 = \vec{S}_1 \cdot \vec{S}_2$?`,
      unit: "m^2",
      answer: (p) => v5(p).dot12,
    },
    {
      kind: "vector",
      label: tx`e) Compute the angle between both vectors and also between the x-axis and $\vec{S}_1$.`,
      fields: [
        { label: "∠(S₁, S₂)", unit: "deg", answer: (p) => v5(p).ang12 },
        { label: "∠(S₁, x-axis)", unit: "deg", answer: (p) => v5(p).ang1x },
      ],
    },
    {
      kind: "vector",
      label: tx`f) Compute the cross product $\vec{S}_6 = \vec{S}_2 \times \vec{S}_1$.`,
      fields: [
        { label: "x", unit: "m^2", answer: (p) => v5(p).s6[0], slips: (p) => distinct(v5(p).s6[0], [[-v5(p).s6[0], "Opposite sign: check the order S₂ × S₁ (not S₁ × S₂)."]]) },
        { label: "y", unit: "m^2", answer: (p) => v5(p).s6[1], slips: (p) => distinct(v5(p).s6[1], [[-v5(p).s6[1], "Opposite sign: check the order S₂ × S₁ (not S₁ × S₂)."]]) },
        { label: "z", unit: "m^2", answer: (p) => v5(p).s6[2], slips: (p) => distinct(v5(p).s6[2], [[-v5(p).s6[2], "Opposite sign: check the order S₂ × S₁ (not S₁ × S₂)."]]) },
      ],
    },
    {
      kind: "number",
      label: tx`g) What is the volume that is spanned by the vectors $\vec{S}_6$, $\vec{S}_2$, and $\vec{S}_4$?`,
      axis: "enter the numerical value |S₆ · (S₂ × S₄)| (treating components as lengths; dimensionally the product is m⁴)",
      unit: "",
      answer: (p) => v5(p).vol,
    },
  ],
  hints: [
    () => tx`Add/subtract component by component; magnitude is 3D Pythagoras; dot product sums products of matching components; cross product is perpendicular to both vectors; parallelepiped volume is the scalar triple product $|\vec{a} \cdot (\vec{b} \times \vec{c})|$.`,
    () => tx`Watch the order in non-commutative operations: $\vec{S}_4 = \vec{S}_2 - \vec{S}_1$ and $\vec{S}_6 = \vec{S}_2 \times \vec{S}_1$. For the angle with the $x$-axis, dot $\vec{S}_1$ with $\hat{x} = (1, 0, 0)^T$.`,
    () => tx`Set up, unsolved: $|\vec{S}| = \sqrt{s_x^2 + s_y^2 + s_z^2}$; $\cos\varphi = \frac{\vec{S}_1 \cdot \vec{S}_2}{|\vec{S}_1| |\vec{S}_2|}$; $\cos\varphi_x = \frac{s_{1x}}{|\vec{S}_1|}$; $V = |\vec{S}_6 \cdot (\vec{S}_2 \times \vec{S}_4)|$.`,
  ],
  steps: (p) => {
    const r = v5(p);
    return [
      ans(tx`a) $\vec{S}_3 = (${f(r.s3[0])} \hat{x} + ${f(r.s3[1])} \hat{y} + ${f(r.s3[2])} \hat{z})~[[m]]$.`, 0, r.s3[0], 0),
      ans(tx`b) $\vec{S}_4 = \vec{S}_2 - \vec{S}_1 = (${f(r.s4[0])}, ${f(r.s4[1])}, ${f(r.s4[2])})^T~[[m]]$.`, 1, r.s4[0], 0),
      ans(tx`c) $|\vec{S}_1| = \sqrt{${p.x1 ** 2} + ${p.y1 ** 2} + ${p.z1 ** 2}}~[[m]]$ = ${u(r.m1, "m")}, $|\vec{S}_2| = \sqrt{${p.x2 ** 2} + ${p.y2 ** 2} + ${p.z2 ** 2}}~[[m]]$ = ${u(r.m2, "m")}.`, 2, r.m1, 0),
      ans(tx`d) $S_5 = (${f(p.x1)})(${f(p.x2)}) + (${f(p.y1)})(${f(p.y2)}) + (${f(p.z1)})(${f(p.z2)})$ = ${u(r.dot12, "m^2")}.`, 3, r.dot12),
      ans(tx`e) $\cos\varphi = \frac{${f(r.dot12)}}{${n(r.m1, 4)} * ${n(r.m2, 4)}}$ → $\angle(\vec{S}_1, \vec{S}_2)$ = ${u(r.ang12, "deg")}; $\cos\varphi_x = \frac{${f(p.x1)}}{${n(r.m1, 4)}}$ → $\angle(\vec{S}_1, x)$ = ${u(r.ang1x, "deg")}.`, 4, r.ang12, 0),
      ans(tx`f) $\vec{S}_6 = \vec{S}_2 \times \vec{S}_1 = (${f(r.s6[0])}, ${f(r.s6[1])}, ${f(r.s6[2])})^T~[[m^2]]$ (check: $\vec{S}_6 \cdot \vec{S}_1 = 0$, $\vec{S}_6 \cdot \vec{S}_2 = 0$).`, 5, r.s6[0], 0),
      ans(tx`g) $\vec{S}_2 \times \vec{S}_4 = (${f(r.c24[0])}, ${f(r.c24[1])}, ${f(r.c24[2])})^T = -\vec{S}_6$, so $V = |\vec{S}_6 \cdot (\vec{S}_2 \times \vec{S}_4)| = |\vec{S}_6|^2$ = ${f(r.vol)} (dimensionally $[[m^4]]$ since $\vec{S}_6$ is in $[[m^2]]$).`, 6, r.vol),
    ];
  },
  ranges: { 3: [4, 200], 6: [25, 4000] },
};

// ---------------------------------------------------------------- 6: Vectors 2

export const t06: Twin = {
  id: "p00-t06",
  sheet: 0,
  num: "6",
  title: "Vectors 2",
  skill: "resultant of displacement legs",
  lecture: L2,
  params: {
    d1: { min: 150, max: 850, step: 25 },
    d2: { min: 150, max: 850, step: 25 },
  },
  sheetValues: { d1: 500, d2: 600 },
  valid: (p) => Math.abs(p.d1 - p.d2) >= 75,
  prompt: (p) => tx`An aircraft flies ${f(p.d1)} km due south and then ${f(p.d2)} km due west because the pilot is lost. Calculate the resultant displacement of the aircraft.`,
  parts: [
    {
      kind: "vector",
      label: "a) Resultant displacement of the aircraft (magnitude and direction).",
      axis: "east = +x, north = +y; angle counter-clockwise from due east",
      fields: [
        {
          label: "|d|",
          unit: "km",
          answer: (p) => hyp(p.d1, p.d2),
          slips: (p) =>
            distinct(hyp(p.d1, p.d2), [
              [p.d1 + p.d2, "That's the total distance flown, not the resultant displacement (use Pythagoras)."],
              [Math.abs(p.d1 - p.d2), "The two legs are perpendicular, not along the same line — use Pythagoras."],
            ]),
        },
        {
          label: "θ",
          unit: "deg",
          angle: true,
          answer: (p) => 180 + deg(Math.atan2(p.d1, p.d2)),
          slips: (p) => {
            const beta = deg(Math.atan2(p.d1, p.d2));
            return distinct(180 + beta, [
              [beta, "Wrong quadrant: arctan(−d_south / −d_west) gives a first-quadrant angle (north-east); the aircraft is south-west, so add 180°."],
              [180 - beta, "That's north of west (2nd quadrant); the aircraft flew south and west (3rd quadrant)."],
              [270 - beta, "Check which leg is y (south) and which is x (west): tan β = d_south / d_west."],
            ]);
          },
        },
      ],
    },
  ],
  hints: [
    () => tx`Put east $= +x$ and north $= +y$. Write each leg as a 2D vector, add components, then find the magnitude and direction.`,
    (p) => tx`Leg 1 (south): $(0, -${f(p.d1)})~[[km]]$. Leg 2 (west): $(-${f(p.d2)}, 0)~[[km]]$. Both resultant components are negative (3rd quadrant: south-west).`,
    (p) => tx`Set up, unsolved: $|\vec{d}| = \sqrt{(-${f(p.d2)})^2 + (-${f(p.d1)})^2}~[[km]]$; $\tan\beta = \frac{${f(p.d1)}}{${f(p.d2)}}$ south of west, so $\theta = 180° + \beta$ counter-clockwise from due east.`,
  ],
  steps: (p) => {
    const mag = hyp(p.d1, p.d2);
    const beta = deg(Math.atan2(p.d1, p.d2));
    const th = 180 + beta;
    return [
      st(tx`Axes: $+x$ east, $+y$ north. $\vec{d} = (0, -${f(p.d1)}) + (-${f(p.d2)}, 0) = (-${f(p.d2)}, -${f(p.d1)})~[[km]]$.`),
      ans(tx`Magnitude: $|\vec{d}| = \sqrt{${f(p.d2)}^2 + ${f(p.d1)}^2}~[[km]]$ = ${u(mag, "km")}.`, 0, mag, 0),
      ans(tx`Direction (3rd quadrant, south-west): $\beta = \arctan\frac{${f(p.d1)}}{${f(p.d2)}}$ = ${u(beta, "deg")} south of west, i.e. $\theta = 180° + ${n(beta, 3)}°$ = ${u(th, "deg", 4)} counter-clockwise from due east.`, 0, th, 1),
    ];
  },
  ranges: { 0: [200, 1250] },
};

// ---------------------------------------------------------------- 7: Vectors 3

const v7 = (p: P) => {
  const L2 = p.L2mm / 1000;
  const rx = p.L1 * Math.cos(rad(p.th1)) + L2 * Math.cos(rad(p.th2)) + p.L3 * Math.cos(rad(p.th3));
  const ry = p.L1 * Math.sin(rad(p.th1)) + L2 * Math.sin(rad(p.th2)) + p.L3 * Math.sin(rad(p.th3));
  const mag = hyp(rx, ry);
  const th = ((deg(Math.atan2(ry, rx)) % 360) + 360) % 360;
  const rxNoConv = p.L1 * Math.cos(rad(p.th1)) + p.L2mm * Math.cos(rad(p.th2)) + p.L3 * Math.cos(rad(p.th3));
  const ryNoConv = p.L1 * Math.sin(rad(p.th1)) + p.L2mm * Math.sin(rad(p.th2)) + p.L3 * Math.sin(rad(p.th3));
  return { L2, rx, ry, mag, th, magNoConv: hyp(rxNoConv, ryNoConv) };
};

export const t07: Twin = {
  id: "p00-t07",
  sheet: 0,
  num: "7",
  title: "Vectors 3",
  skill: "resultant of displacement legs",
  lecture: L2,
  params: {
    L1: { min: 0.6, max: 2.0, step: 0.1 },
    L2mm: { min: 400, max: 1400, step: 50 },
    L3: { min: 0.8, max: 2.4, step: 0.1 },
    th1: { pick: [15, 20, 25, 35, 40, 45, 50, 60] },
    th2: { pick: [100, 110, 115, 125, 130, 135, 140, 150] },
    th3: { pick: [195, 200, 215, 220, 225, 230, 240, 250] },
  },
  sheetValues: { L1: 1, L2mm: 800, L3: 1.6, th1: 30, th2: 120, th3: 210 },
  valid: (p) => {
    const r = v7(p);
    return r.mag >= 0.4 && Math.abs(r.rx) >= 0.15 && Math.abs(r.ry) >= 0.15 && Math.abs(Math.abs(r.rx) - Math.abs(r.ry)) >= 0.08;
  },
  prompt: (p) =>
    tx`An assembly robot moves ${f(p.L1, 1)} m in a direction ${f(p.th1)}°, followed by ${f(p.L2mm)} mm in a direction ${f(p.th2)}°, and then ${f(p.L3, 1)} m in a direction ${f(p.th3)}°. Calculate the resultant displacement of the robot.`,
  parts: [
    {
      kind: "vector",
      label: "a) Resultant displacement of the robot (magnitude and direction).",
      axis: "angles measured counter-clockwise from +x (east)",
      fields: [
        {
          label: "|d|",
          unit: "m",
          answer: (p) => v7(p).mag,
          slips: (p) => {
            const r = v7(p);
            return distinct(r.mag, [
              [p.L1 + r.L2 + p.L3, "That's the total path length; add the displacement vectors component by component."],
              [r.magNoConv, "Convert the second leg from mm to m (÷1000) before adding."],
            ]);
          },
        },
        {
          label: "θ",
          unit: "deg",
          angle: true,
          answer: (p) => v7(p).th,
          slips: (p) => {
            const r = v7(p);
            const opp = (r.th + 180) % 360;
            return distinct(r.th, [[opp, "Off by 180° (opposite quadrant): check the signs of d_x and d_y."]]);
          },
        },
      ],
    },
  ],
  hints: [
    () => tx`Convert every leg to metres first, split each leg into $L(\cos\theta, \sin\theta)$, and sum $x$ and $y$ separately.`,
    (p) => tx`Watch the unit on leg 2: ${f(p.L2mm)} mm $= ${f(p.L2mm / 1000, 2)}$ m. Check the signs of $d_x$ and $d_y$ to put the resultant angle in the right quadrant.`,
    (p) =>
      tx`Set up, unsolved: $d_x = ${f(p.L1, 1)}\cos ${f(p.th1)}° + ${f(p.L2mm / 1000, 2)}\cos ${f(p.th2)}° + ${f(p.L3, 1)}\cos ${f(p.th3)}°$, $d_y = ${f(p.L1, 1)}\sin ${f(p.th1)}° + ${f(p.L2mm / 1000, 2)}\sin ${f(p.th2)}° + ${f(p.L3, 1)}\sin ${f(p.th3)}°$.`,
  ],
  steps: (p) => {
    const r = v7(p);
    return [
      st(tx`Convert leg 2: ${f(p.L2mm)} mm = ${f(r.L2, 2)} m.`),
      st(tx`Sum components: $d_x$ = ${u(r.rx, "m", 4)}, $d_y$ = ${u(r.ry, "m", 4)}.`),
      ans(tx`Magnitude: $|\vec{d}| = \sqrt{d_x^2 + d_y^2}$ = ${u(r.mag, "m")}.`, 0, r.mag, 0),
      ans(tx`Direction: $\theta = \operatorname{atan2}(d_y, d_x)$ = ${u(r.th, "deg", 4)} counter-clockwise from east.`.replace("\\operatorname{atan2}", "atan2"), 0, r.th, 1),
    ];
  },
  ranges: { 0: [0.35, 5] },
};

// ---------------------------------------------------------------- 8: Center of Mass: Rod

interface RodCase {
  desc: string; // wording in prompt/part
  /** Position of the rod's left end relative to O, as num/den of L. */
  leftNum: number;
  leftDen: number;
  /** Gap label shown in Fig. 1 (for cases where O is outside the rod or inside). */
  figLabel: string;
}

// Case (a): origin is on the rod (never left end 0 or centre 1/2, avoiding sheet answers L/2 and 0)
const ROD_A: RodCase[] = [
  { desc: tx`The origin is at the right end of the rod.`, leftNum: -1, leftDen: 1, figLabel: "" },
  { desc: tx`The origin is a distance $L/4$ to the right of the left end of the rod.`, leftNum: -1, leftDen: 4, figLabel: "L/4" },
  { desc: tx`The origin is a distance $L/3$ to the right of the left end of the rod.`, leftNum: -1, leftDen: 3, figLabel: "L/3" },
  { desc: tx`The origin is a distance $L/4$ to the left of the right end of the rod.`, leftNum: -3, leftDen: 4, figLabel: "L/4" },
  { desc: tx`The origin is a distance $L/3$ to the left of the right end of the rod.`, leftNum: -2, leftDen: 3, figLabel: "L/3" },
];

// Case (b): origin is to the right of the right end of the rod
const ROD_B: RodCase[] = [
  { desc: tx`The origin is a distance $L/2$ to the right of the right end of the rod.`, leftNum: -3, leftDen: 2, figLabel: "L/2" },
  { desc: tx`The origin is a distance $L$ to the right of the right end of the rod.`, leftNum: -2, leftDen: 1, figLabel: "L" },
  { desc: tx`The origin is a distance $3L/2$ to the right of the right end of the rod.`, leftNum: -5, leftDen: 2, figLabel: "3L/2" },
  { desc: tx`The origin is a distance $2L$ to the right of the right end of the rod.`, leftNum: -3, leftDen: 1, figLabel: "2L" },
];

// Case (c): origin is to the left of the left end of the rod (never 3L/2, avoiding sheet answer 2L)
const ROD_C: RodCase[] = [
  { desc: tx`The origin is a distance $L/2$ to the left of the left end of the rod.`, leftNum: 1, leftDen: 2, figLabel: "L/2" },
  { desc: tx`The origin is a distance $L$ to the left of the left end of the rod.`, leftNum: 1, leftDen: 1, figLabel: "L" },
  { desc: tx`The origin is a distance $2L$ to the left of the left end of the rod.`, leftNum: 2, leftDen: 1, figLabel: "2L" },
  { desc: tx`The origin is a distance $5L/2$ to the left of the left end of the rod.`, leftNum: 5, leftDen: 2, figLabel: "5L/2" },
  { desc: tx`The origin is a distance $3L$ to the left of the left end of the rod.`, leftNum: 3, leftDen: 1, figLabel: "3L" },
];

/** x_CM = x_left + L/2 as reduced fraction of L. */
function rodXcm(c: RodCase): [number, number] {
  const num = 2 * c.leftNum + c.leftDen;
  const den = 2 * c.leftDen;
  const d = gcd(num, den);
  return [num / d, den / d];
}

const rodFig = (p: P) => {
  const W = 330;
  const H = 225;
  const ca = ROD_A[p.a];
  const cb = ROD_B[p.b];
  const cc = ROD_C[p.c];
  const row = (y: number, tag: string, ox: number, rodL: number, rodR: number, extra: string) => {
    let s = "";
    s += text(12, y - 8, tag, "start", "fig-label");
    // axes
    s += arrow(36, y, W - 18, y, "fig-axis");
    s += arrow(ox, y + 14, ox, y - 30, "fig-axis");
    s += text(W - 14, y + 4, sym("x"), "start", "fig-small");
    s += text(ox - 10, y - 24, sym("y"), "end", "fig-small");
    s += text(ox - 6, y + 14, sym("O"), "end", "fig-small");
    // thick rod
    s += `<rect x="${rodL}" y="${y - 3}" width="${rodR - rodL}" height="6" rx="2" class="fig-rod"/>`;
    // L dimension below rod
    s += line(rodL, y + 18, rodR, y + 18, "fig-axis-line");
    s += line(rodL, y + 12, rodL, y + 22, "fig-axis-line");
    s += line(rodR, y + 12, rodR, y + 22, "fig-axis-line");
    s += text((rodL + rodR) / 2, y + 31, sym("L"), "middle", "fig-small");
    s += extra;
    return s;
  };
  // row a: origin on the rod at fraction -leftNum/leftDen from left end
  const rodLa = 80;
  const rodRa = 200;
  const fA = -ca.leftNum / ca.leftDen;
  const oxA = rodLa + fA * (rodRa - rodLa);
  const extraA =
    ca.figLabel === ""
      ? ""
      : fA <= 0.5
        ? line(rodLa, 48 - 10, oxA, 48 - 10, "fig-axis-line") + text((rodLa + oxA) / 2, 48 - 14, ca.figLabel, "middle", "fig-small")
        : line(oxA, 48 - 10, rodRa, 48 - 10, "fig-axis-line") + text((oxA + rodRa) / 2, 48 - 14, ca.figLabel, "middle", "fig-small");
  // row b: rod on left, origin to the right of right end
  const rodLb = 54;
  const rodRb = 148;
  const oxB = 248;
  const extraB =
    line(rodRb, 118 + 18, oxB, 118 + 18, "fig-axis-line") +
    line(oxB, 118 + 12, oxB, 118 + 22, "fig-axis-line") +
    text((rodRb + oxB) / 2, 118 + 31, cb.figLabel, "middle", "fig-small");
  // row c: origin on left, rod to the right
  const oxC = 64;
  const rodLc = 166;
  const rodRc = 266;
  const extraC =
    line(oxC, 188 + 18, rodLc, 188 + 18, "fig-axis-line") +
    line(oxC, 188 + 12, oxC, 188 + 22, "fig-axis-line") +
    text((oxC + rodLc) / 2, 188 + 31, cc.figLabel, "middle", "fig-small");
  const body = row(48, "a)", oxA, rodLa, rodRa, extraA) + row(118, "b)", oxB, rodLb, rodRb, extraB) + row(188, "c)", oxC, rodLc, rodRc, extraC);
  return svgFig(W, H, body, "Three coordinate systems for a thin uniform rod of length L along the x-axis");
};

const L_SYM = { L: { unit: "m", range: [0.5, 10] as [number, number] } };

export const t08: Twin = {
  id: "p00-t08",
  sheet: 0,
  num: "8",
  title: "Center of Mass: Rod",
  skill: "CoM by symmetry",
  lecture: L3,
  params: {
    a: { min: 0, max: ROD_A.length - 1, step: 1 },
    b: { min: 0, max: ROD_B.length - 1, step: 1 },
    c: { min: 0, max: ROD_C.length - 1, step: 1 },
  },
  prompt: () =>
    tx`A thin, uniform rod of length $L$ lies along the $x$-axis. Calculate the coordinates $(x_{CM}, y_{CM})$ of its centre of mass for each of the following coordinate systems. In all three cases, the positive $x$-direction points to the right and the positive $y$-direction points upwards.`,
  figure: rodFig,
  parts: [
    {
      kind: "expr",
      label: (p) => tx`a) ${ROD_A[p.a].desc} Give $x_{CM}$.`,
      lhs: "x_CM =",
      unit: "m",
      symbols: L_SYM,
      answer: (p) => fracExpr(...rodXcm(ROD_A[p.a])),
      slips: (p) => {
        const c = ROD_A[p.a];
        const left = fracExpr(c.leftNum, c.leftDen);
        return [[left, "That's the coordinate of the rod's left end, not its midpoint (add L/2)."]];
      },
    },
    {
      kind: "expr",
      label: (p) => tx`b) ${ROD_B[p.b].desc} Give $x_{CM}$.`,
      lhs: "x_CM =",
      unit: "m",
      symbols: L_SYM,
      answer: (p) => fracExpr(...rodXcm(ROD_B[p.b])),
      slips: (p) => {
        const [num, den] = rodXcm(ROD_B[p.b]);
        return [[fracExpr(-num, den), "The rod lies to the left of O, so x_CM is negative."]];
      },
    },
    {
      kind: "expr",
      label: (p) => tx`c) ${ROD_C[p.c].desc} Give $x_{CM}$.`,
      lhs: "x_CM =",
      unit: "m",
      symbols: L_SYM,
      answer: (p) => fracExpr(...rodXcm(ROD_C[p.c])),
      slips: (p) => {
        const c = ROD_C[p.c];
        return [[fracExpr(c.leftNum, c.leftDen), "That's the left end of the rod; add L/2 to reach its midpoint."]];
      },
    },
    {
      kind: "expr",
      label: tx`d) What is $y_{CM}$ in all three cases?`,
      lhs: "y_CM =",
      unit: "m",
      symbols: L_SYM,
      answer: () => "0",
    },
  ],
  hints: [
    () => tx`By symmetry, a uniform rod balances at its geometric midpoint — always the same physical point; only its coordinates change when you move the origin $O$.`,
    () => tx`Find the coordinates $x_1$ (left end) and $x_2 = x_1 + L$ (right end) in each coordinate system, then take $x_{CM} = \frac{x_1 + x_2}{2} = x_1 + \frac{L}{2}$.`,
    (p) => {
      const ca = ROD_A[p.a];
      const cb = ROD_B[p.b];
      const cc = ROD_C[p.c];
      return tx`Left-end positions: (a) $x_1 = ${fracExpr(ca.leftNum, ca.leftDen)}$; (b) $x_1 = ${fracExpr(cb.leftNum, cb.leftDen)}$; (c) $x_1 = ${fracExpr(cc.leftNum, cc.leftDen)}$. Add $\frac{L}{2}$ to each.`;
    },
  ],
  steps: (p) => {
    const ca = ROD_A[p.a];
    const cb = ROD_B[p.b];
    const cc = ROD_C[p.c];
    const xa = fracExpr(...rodXcm(ca));
    const xb = fracExpr(...rodXcm(cb));
    const xc = fracExpr(...rodXcm(cc));
    return [
      st(tx`For a uniform rod from $x_1$ to $x_1 + L$ along the $x$-axis, $x_{CM} = x_1 + \frac{L}{2}$ and $y_{CM} = 0$.`),
      ansExpr(tx`a) Left end at $x_1 = ${fracExpr(ca.leftNum, ca.leftDen)}$, so $x_{CM} = ${xa}$.`, 0, xa),
      ansExpr(tx`b) Right end at $x_2 = ${fracExpr(cb.leftNum + cb.leftDen, cb.leftDen)}$, left end at $x_1 = ${fracExpr(cb.leftNum, cb.leftDen)}$, so $x_{CM} = ${xb}$.`, 1, xb),
      ansExpr(tx`c) Left end at $x_1 = ${fracExpr(cc.leftNum, cc.leftDen)}$, so $x_{CM} = ${xc}$.`, 2, xc),
      ansExpr(tx`d) The rod lies along the $x$-axis in all three cases, so $y_{CM} = 0$.`, 3, "0"),
    ];
  },
};

// ---------------------------------------------------------------- 9: Three Spheres

function spheresAns(p: P) {
  // Multiply masses by 2 so everything is an exact integer
  const w1 = Math.round(2 * p.m1);
  const w2 = Math.round(2 * p.m2);
  const w3 = Math.round(2 * p.m3);
  const tot = w1 + w2 + w3;
  // x_CM = R + (w2*a + w3*a/2)/tot = R + (2*w2 + w3)*a / (2*tot)
  const xn = 2 * w2 + w3;
  const xd = 2 * tot;
  const gx = gcd(xn, xd);
  const xNum = xn / gx;
  const xDen = xd / gx;
  // y_CM = R + (w3 * sqrt(3)*a/2) / tot = R + w3*sqrt(3)*a / (2*tot)
  const yn = w3;
  const yd = 2 * tot;
  const gy = gcd(yn, yd);
  const yNum = yn / gy;
  const yDen = yd / gy;
  const xExpr = `R + ${fracExpr(xNum, xDen, "a")}`;
  const yExpr = yNum === 1 ? `R + sqrt(3)*a/${yDen}` : `R + ${yNum}*sqrt(3)*a/${yDen}`;
  const xTex = tx`R + ${fracTex(xNum, xDen, "a")}`;
  const yTex = yNum === 1 ? tx`R + \frac{\sqrt{3}a}{${yDen}}` : tx`R + \frac{${yNum}\sqrt{3}a}{${yDen}}`;
  return { xNum, xDen, yNum, yDen, tot, xExpr, yExpr, xTex, yTex };
}

const spheresFig = (p: P) => {
  const W = 290;
  const H = 240;
  const ox = 48;
  const oy = 205;
  const R = 24;
  const a = 128;
  const c1x = ox + R;
  const c1y = oy - R;
  const c2x = c1x + a;
  const c2y = c1y;
  const c3x = c1x + a / 2;
  const c3y = c1y - (Math.sqrt(3) / 2) * a;
  let body = "";
  // axes
  body += arrow(ox, oy, ox + 215, oy, "fig-axis");
  body += arrow(ox, oy, ox, 18, "fig-axis");
  body += text(ox + 218, oy + 4, sym("x"), "start", "fig-small");
  body += text(ox - 10, 22, sym("y"), "end", "fig-small");
  body += text(ox - 6, oy + 16, sym("O"), "end", "fig-small");
  // three spheres
  for (const [cx, cy] of [
    [c1x, c1y],
    [c2x, c2y],
    [c3x, c3y],
  ]) {
    body += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${R}" class="fig-tri"/>`;
    body += dot(cx, cy, 2.5, "fig-fill-ink");
  }
  // dashed equilateral triangle
  body += line(c1x, c1y, c2x, c2y, "fig-axis-line", true);
  body += line(c1x, c1y, c3x, c3y, "fig-axis-line", true);
  body += line(c2x, c2y, c3x, c3y, "fig-axis-line", true);
  // R offsets on sphere 1 and radius on top sphere
  body += line(ox, c1y, c1x, c1y, "fig-grid", true);
  body += line(c1x, oy, c1x, c1y, "fig-grid", true);
  body += text(ox - 6, (oy + c1y) / 2 + 4, sym("R"), "end", "fig-small");
  body += text((ox + c1x) / 2, oy + 15, sym("R"), "middle", "fig-small");
  body += arrow(c3x, c3y, c3x + R * 0.72, c3y - R * 0.68, "fig-axis");
  body += text(c3x + 2, c3y - 10, sym("R"), "start", "fig-small");
  // side labels a
  body += text((c1x + c2x) / 2, c1y - 7, sym("a"), "middle", "fig-small");
  body += text((c1x + c3x) / 2 - 12, (c1y + c3y) / 2, sym("a"), "end", "fig-small");
  body += text((c2x + c3x) / 2 + 12, (c2y + c3y) / 2, sym("a"), "start", "fig-small");
  // mass labels
  body += text(c1x, c1y - R - 7, massLabel(p.m1), "middle", "fig-label");
  body += text(c2x, c2y - R - 7, massLabel(p.m2), "middle", "fig-label");
  body += text(c3x, c3y - R - 8, massLabel(p.m3), "middle", "fig-label");
  return svgFig(W, H, body, "Three homogeneous spheres at the vertices of an equilateral triangle of side a");
};

const RA_SYMS = { R: { unit: "m", range: [0.2, 2] as [number, number] }, a: { unit: "m", range: [4, 20] as [number, number] } };

export const t09: Twin = {
  id: "p00-t09",
  sheet: 0,
  num: "9",
  title: "Center of Mass: Three Spheres",
  skill: "CoM of point masses",
  lecture: L3,
  params: {
    m1: { pick: [1, 1.5, 2, 2.5, 3, 4] },
    m2: { pick: [1, 1.5, 2, 2.5, 3, 4] },
    m3: { pick: [1, 1.5, 2, 2.5, 3, 4] },
  },
  valid: (p) => {
    if (p.m1 === p.m2) return false;
    // exclude any multiple of the sheet's (1, 2, 3/2)
    if (Math.abs(p.m2 / p.m1 - 2) < 1e-9 && Math.abs(p.m3 / p.m1 - 1.5) < 1e-9) return false;
    const s = spheresAns(p);
    // keep geometric-centre slip R + a/2 distinct from x_CM
    return Math.abs(s.xNum / s.xDen - 0.5) > 0.03;
  },
  prompt: (p) =>
    tx`Three homogeneous spheres of equal radius $R$ have masses $${massTex(p.m1)}$, $${massTex(p.m2)}$, and $${massTex(p.m3)}$. Their centres lie at the vertices of an equilateral triangle with side length $a$ ($a >= 2R$), as shown below. The sphere of mass $${massTex(p.m1)}$ is at the lower left, the sphere of mass $${massTex(p.m2)}$ is at the lower right, and the sphere of mass $${massTex(p.m3)}$ is at the top.

The origin $O$ is at the lower-left corner of the bounding square of the first sphere: its centre is a distance $R$ to the right and $R$ above $O$. The $x$-axis points to the right and the $y$-axis points upwards. Calculate the coordinates $(x_{CM}, y_{CM})$ of the centre of mass of this three-body system.`,
  figure: spheresFig,
  parts: [
    {
      kind: "expr",
      label: tx`a) Calculate $x_{CM}$ (in terms of $R$ and $a$).`,
      lhs: "x_CM =",
      unit: "m",
      symbols: RA_SYMS,
      answer: (p) => spheresAns(p).xExpr,
      slips: (p) => {
        const s = spheresAns(p);
        return [
          [fracExpr(s.xNum, s.xDen, "a"), "Don't forget the offset R: the origin O is at the corner of the bounding square, not at the first sphere's centre."],
          ["R + a/2", "That's the geometric centre; weight each sphere by its mass."],
        ];
      },
    },
    {
      kind: "expr",
      label: tx`b) Calculate $y_{CM}$ (in terms of $R$ and $a$).`,
      lhs: "y_CM =",
      unit: "m",
      symbols: RA_SYMS,
      answer: (p) => spheresAns(p).yExpr,
      slips: (p) => {
        const s = spheresAns(p);
        const noR = s.yNum === 1 ? `sqrt(3)*a/${s.yDen}` : `${s.yNum}*sqrt(3)*a/${s.yDen}`;
        return [
          [noR, "Don't forget the offset R: the bottom spheres' centres sit R above the x-axis."],
          [`R + ${fracExpr(s.yNum * 2, s.yDen, "a")}`, "The height of an equilateral triangle of side a is (√3/2)a, not a."],
        ];
      },
    },
  ],
  hints: [
    () => tx`Each homogeneous sphere acts like a point mass at its centre. Take the mass-weighted average of the three centres; $M$ cancels out.`,
    () => tx`The three centres sit at $(R, R)$, $(R + a, R)$, and $(R + \frac{a}{2}, R + \frac{\sqrt{3}}{2} a)$.`,
    (p) =>
      tx`Set up, unsolved: $M_{tot} = (${massTex(p.m1)} + ${massTex(p.m2)} + ${massTex(p.m3)})$; $x_{CM} = R + \frac{${massTex(p.m2)} * a + ${massTex(p.m3)} * \frac{a}{2}}{M_{tot}}$; $y_{CM} = R + \frac{${massTex(p.m3)} * \frac{\sqrt{3}}{2} a}{M_{tot}}$.`,
  ],
  steps: (p) => {
    const s = spheresAns(p);
    return [
      st(tx`Centres: $(R, R)$, $(R + a, R)$, $(R + \frac{a}{2}, R + \frac{\sqrt{3}}{2}a)$. Total mass: $M_{tot} = ${massTex(s.tot / 2)}$.`),
      ansExpr(tx`a) $x_{CM} = R + \frac{${massTex(p.m2)} a + ${massTex(p.m3)} \frac{a}{2}}{${massTex(s.tot / 2)}} = ${s.xTex}$.`, 0, s.xExpr),
      ansExpr(tx`b) $y_{CM} = R + \frac{${massTex(p.m3)} \frac{\sqrt{3}}{2} a}{${massTex(s.tot / 2)}} = ${s.yTex}$.`, 1, s.yExpr),
    ];
  },
};

// ---------------------------------------------------------------- 10: Non-uniform rod

const rod10 = (p: P) => {
  const xEnd = p.L1 + p.L2;
  const m1 = p.lam1 * p.L1;
  const x1 = p.L1 / 2;
  const m2 = p.a * (xEnd - p.L1) + 0.5 * p.b * (xEnd * xEnd - p.L1 * p.L1);
  const M2 = 0.5 * p.a * (xEnd * xEnd - p.L1 * p.L1) + (p.b / 3) * (xEnd ** 3 - p.L1 ** 3);
  const x2 = M2 / m2;
  const xcm = (m1 * x1 + m2 * x2) / (m1 + m2);
  return { xEnd, m1, x1, m2, M2, x2, xcm };
};

export const t10: Twin = {
  id: "p00-t10",
  sheet: 0,
  num: "10",
  title: "Center of mass of a non-uniform rod",
  skill: "CoM, non-uniform rod (integral)",
  lecture: L3,
  params: {
    L1: { min: 1, max: 4, step: 0.5 },
    L2: { min: 1, max: 3, step: 0.5 },
    lam1: { min: 1, max: 6, step: 0.5 },
    a: { min: 1, max: 7, step: 0.5 },
    b: { min: 0.5, max: 3, step: 0.5 },
  },
  sheetValues: { L1: 2, L2: 1, lam1: 2, a: 4, b: 1 },
  prompt: (p) => {
    const xEnd = p.L1 + p.L2;
    const bx = p.b === 1 ? "x" : `${n(p.b, 3)} x`;
    return tx`A thin rod lies along the $x$ axis from $x = 0$ to $x = ${n(xEnd, 3)}$ m and consists of two segments:

- Segment 1: $0 <= x <= ${n(p.L1, 3)}~[[m]]$ ($L_1 = ${n(p.L1, 3)}~[[m]]$), with constant linear density $\lambda_1(x) = ${n(p.lam1, 3)}~[[kg/m]]$.
- Segment 2: $${n(p.L1, 3)} <= x <= ${n(xEnd, 3)}~[[m]]$ ($L_2 = ${n(p.L2, 3)}~[[m]]$), with varying linear density $\lambda_2(x) = ${n(p.a, 3)} + ${bx}~[[kg/m]]$.`;
  },
  parts: [
    {
      kind: "vector",
      label: "a) Find the mass and the center of mass for each segment, separately.",
      fields: [
        { label: "m₁", unit: "kg", answer: (p) => rod10(p).m1 },
        { label: "x₁,CM", unit: "m", answer: (p) => rod10(p).x1 },
        {
          label: "m₂",
          unit: "kg",
          answer: (p) => rod10(p).m2,
          slips: (p) => distinct(rod10(p).m2, [[(p.a + p.b * p.L1) * p.L2, "Segment 2 is non-uniform: integrate λ₂(x) over the segment rather than using λ₂(L₁)."]]),
        },
        {
          label: "x₂,CM",
          unit: "m",
          answer: (p) => rod10(p).x2,
          slips: (p) => {
            const r = rod10(p);
            return distinct(r.x2, [
              [r.x2 - p.L1, "Measure x₂,CM from the origin x = 0, not from the joint x = L₁."],
              [p.L1 + p.L2 / 2, "Segment 2 is heavier towards the right end, so its CoM sits past the midpoint."],
            ]);
          },
        },
      ],
    },
    {
      kind: "number",
      label: tx`b) Find the position $x_{cm}$ of the center of mass of the entire rod.`,
      unit: "m",
      answer: (p) => rod10(p).xcm,
      slips: (p) => {
        const r = rod10(p);
        return distinct(r.xcm, [
          [(r.x1 + r.x2) / 2, "Weight each segment by its mass: x_cm = (m₁x₁ + m₂x₂)/(m₁ + m₂), not (x₁ + x₂)/2."],
          [r.xEnd / 2, "The rod is non-uniform, so x_cm is not at the geometric midpoint."],
        ]);
      },
    },
  ],
  hints: [
    () => tx`For a continuous rod with linear density $\lambda(x)$, $m = \int \lambda(x)\,dx$ and $x_{CM} = \frac{\int x\,\lambda(x)\,dx}{m}$. Once each segment's mass and CoM are known, combine them like two point masses.`,
    (p) => tx`Segment 1 is uniform on $[0, ${n(p.L1, 3)}]$, so $m_1 = \lambda_1 L_1$ and $x_{1,CM} = \frac{L_1}{2}$. For segment 2, integrate $\lambda_2(x)$ and $x\,\lambda_2(x)$ from $x = ${n(p.L1, 3)}$ to $x = ${n(p.L1 + p.L2, 3)}$.`,
    (p) => {
      const bx = p.b === 1 ? "x" : `${n(p.b, 3)} x`;
      return tx`Set up, unsolved: $m_2 = \int_{${n(p.L1, 3)}}^{${n(p.L1 + p.L2, 3)}} (${n(p.a, 3)} + ${bx})\,dx$; $x_{2,CM} = \frac{1}{m_2}\int_{${n(p.L1, 3)}}^{${n(p.L1 + p.L2, 3)}} x(${n(p.a, 3)} + ${bx})\,dx$; $x_{cm} = \frac{m_1 x_{1,CM} + m_2 x_{2,CM}}{m_1 + m_2}$.`;
    },
  ],
  steps: (p) => {
    const r = rod10(p);
    return [
      ans(tx`a) Segment 1 (uniform): $m_1 = ${n(p.lam1, 3)} * ${n(p.L1, 3)}$ = ${u(r.m1, "kg")}, $x_{1,CM} = \frac{${n(p.L1, 3)}}{2}$ = ${u(r.x1, "m")}.`, 0, r.m1, 0),
      ans(tx`Segment 2: $m_2 = \left[${n(p.a, 3)} x + ${n(p.b / 2, 3)} x^2\right]_{${n(p.L1, 3)}}^{${n(r.xEnd, 3)}}$ = ${u(r.m2, "kg", 4)}.`.replace("\\left[", "[").replace("\\right]", "]"), 0, r.m2, 2),
      ans(tx`Moment of segment 2: $\int_{${n(p.L1, 3)}}^{${n(r.xEnd, 3)}} x\,\lambda_2(x)\,dx$ = ${u(r.M2, "kg*m", 4)}, so $x_{2,CM} = \frac{${n(r.M2, 4)}}{${n(r.m2, 4)}}$ = ${u(r.x2, "m", 4)}.`, 0, r.x2, 3),
      ans(tx`b) Whole rod: $x_{cm} = \frac{${n(r.m1, 4)} * ${n(r.x1, 4)} + ${n(r.m2, 4)} * ${n(r.x2, 4)}}{${n(r.m1 + r.m2, 4)}}$ = ${u(r.xcm, "m", 4)}.`, 1, r.xcm),
    ];
  },
  ranges: { 0: [1, 30], 1: [0.5, 6] },
};

// ---------------------------------------------------------------- 11: Triangular plate

const triFig = () => {
  const W = 300;
  const H = 200;
  const ox = 52;
  const oy = 166;
  const bx = 230;
  const hy = 34;
  // horizontal strip at y = 0.35 of height
  const sy = oy - 0.35 * (oy - hy);
  const sx = ox + (1 - 0.35) * (bx - ox);
  let body = "";
  body += poly(
    [
      [ox, oy],
      [bx, oy],
      [ox, hy],
    ],
    "fig-tri",
  );
  // axes
  body += arrow(ox, oy, W - 18, oy, "fig-axis");
  body += arrow(ox, oy, ox, 14, "fig-axis");
  body += text(W - 14, oy + 4, sym("x"), "start", "fig-small");
  body += text(ox - 10, 18, sym("y"), "end", "fig-small");
  // hypotenuse accent
  body += line(ox, hy, bx, oy, "fig-curve");
  // horizontal strip dy
  body += `<rect x="${ox}" y="${(sy - 3).toFixed(1)}" width="${(sx - ox).toFixed(1)}" height="6" class="fig-strip"/>`;
  body += dot((ox + sx) / 2, sy, 2.5, "fig-fill-ink");
  // dimension labels
  body += text(ox - 12, (oy + hy) / 2 + 4, sym("h"), "end", "fig-label");
  body += text((ox + bx) / 2, oy + 18, sym("b"), "middle", "fig-label");
  body += text(ox - 6, sy + 3, "dy", "end", "fig-small");
  body += text(sx + 6, sy - 4, "(x, y)", "start", "fig-small");
  body += text((ox + sx) / 2, sy + 16, sym("x"), "middle", "fig-small");
  body += text(ox + 72, hy + 20, "y = (h/b)(b − x)", "start", "fig-label");
  return svgFig(W, H, body, "Right triangular plate of base b and height h with horizontal strip dy at height y");
};

const HB_SYMS = { h: { unit: "m", range: [1, 10] as [number, number] }, b: { unit: "m", range: [1, 10] as [number, number] } };

export const t11: Twin = {
  id: "p00-t11",
  sheet: 0,
  num: "11",
  title: "Center of mass triangular plate",
  skill: "CoM, plate (integral)",
  lecture: L3,
  params: {
    b: { min: 0.6, max: 3.0, step: 0.2 },
    h: { min: 0.6, max: 3.0, step: 0.3 },
    sig: { min: 1.5, max: 6.0, step: 0.5 },
  },
  sheetValues: { sig: 1 },
  prompt: () =>
    tx`Determine the distance $\bar{y}$ measured from the $x$ axis to the center of mass of the triangular plate shown in Fig., which has a uniform area density $\sigma$ (mass per unit area).`,
  figure: triFig,
  parts: [
    {
      kind: "expr",
      label: tx`a) Determine the symbolic distance $\bar{y}$ in terms of $h$ (and $b$ if needed).`,
      lhs: "ȳ =",
      unit: "m",
      symbols: HB_SYMS,
      answer: () => "h/3",
      slips: () => [
        ["h/2", "A triangle is wider at the bottom than at the top, so its centre of mass sits below h/2."],
        ["2*h/3", "2h/3 is measured down from the top vertex; measured up from the x-axis it is h/3."],
      ],
    },
    {
      kind: "vector",
      label: (p) => tx`b) For a plate with $b = ${f(p.b, 1)}~[[m]]$, $h = ${f(p.h, 1)}~[[m]]$, and $\sigma = ${f(p.sig, 1)}~[[kg/m^2]]$, find its mass $m$ and $\bar{y}$.`,
      fields: [
        { label: "m", unit: "kg", answer: (p) => 0.5 * p.b * p.h * p.sig, slips: (p) => [[p.b * p.h * p.sig, "Area of a triangle is ½ b h, not b h."]] },
        { label: "ȳ", unit: "m", answer: (p) => p.h / 3, slips: (p) => [[p.h / 2, "The triangular plate's CoM is at h/3, not h/2."]] },
      ],
    },
  ],
  hints: [
    () => tx`Slice the triangle into horizontal strips of height $dy$ parallel to the $x$-axis. Every point on a strip sits at the same height $y$.`,
    () => tx`From $y = \frac{h}{b}(b - x)$, the strip width at height $y$ is $x(y) = b\left(1 - \frac{y}{h}\right)$, so $dA = x(y)\,dy$. Uniform $\sigma$ cancels in $\bar{y}$.`.replace("\\left(", "(").replace("\\right)", ")"),
    () => tx`Set up, unsolved: $A = \int_0^h b(1 - \frac{y}{h})\,dy$, $\bar{y} = \frac{1}{A}\int_0^h y\,b(1 - \frac{y}{h})\,dy$, and $m = \sigma A$.`,
  ],
  steps: (p) => {
    const area = 0.5 * p.b * p.h;
    const mass = p.sig * area;
    const ybar = p.h / 3;
    return [
      st(tx`Horizontal strip at height $y$: width $x = b(1 - \frac{y}{h})$, area $dA = b(1 - \frac{y}{h})\,dy$, mass $dm = \sigma\,dA$.`),
      st(tx`$A = \int_0^h b(1 - \frac{y}{h})\,dy = \frac{b h}{2}$ and $\int_0^h y\,b(1 - \frac{y}{h})\,dy = b(\frac{h^2}{2} - \frac{h^2}{3}) = \frac{b h^2}{6}$.`),
      ansExpr(tx`a) $\sigma$ cancels: $\bar{y} = \frac{b h^2 / 6}{b h / 2} = \frac{h}{3}$.`, 0, "h/3"),
      ans(tx`b) $m = \sigma \frac{b h}{2} = ${f(p.sig, 1)} * \frac{${f(p.b, 1)} * ${f(p.h, 1)}}{2}$ = ${u(mass, "kg")}, $\bar{y} = \frac{${f(p.h, 1)}}{3}$ = ${u(ybar, "m")}.`, 1, mass, 0),
    ];
  },
  ranges: { 1: [0.2, 30] },
};

// ---------------------------------------------------------------- 12: Parabolic rod

const arc12 = (p: P) => {
  const a = 2 * p.k;
  const U = a * p.H;
  const sq = Math.sqrt(1 + U * U);
  const ash = Math.asinh(U);
  const L = (U * sq + ash) / (2 * a);
  const Iy = (Math.pow(1 + U * U, 1.5) - 1) / (3 * a * a);
  const Ix = (p.k * (U * (1 + 2 * U * U) * sq - ash)) / (8 * a * a * a);
  return { xMax: p.k * p.H * p.H, L, Ix, Iy, xbar: Ix / L, ybar: Iy / L };
};

const arcFig = (p: P) => {
  const r = arc12(p);
  const W = 290;
  const H = 225;
  const ox = 56;
  const oy = 185;
  const spanX = 165;
  const spanY = 135;
  const X = (x: number) => ox + (spanX * x) / r.xMax;
  const Y = (y: number) => oy - (spanY * y) / p.H;
  let d = `M${X(0).toFixed(1)} ${Y(0).toFixed(1)}`;
  for (let i = 1; i <= 32; i++) {
    const yy = (p.H * i) / 32;
    d += ` L${X(p.k * yy * yy).toFixed(1)} ${Y(yy).toFixed(1)}`;
  }
  const ex = X(r.xMax);
  const ey = Y(p.H);
  const cx = X(r.xbar);
  const cy = Y(r.ybar);
  let body = "";
  body += arrow(ox, oy, W - 20, oy, "fig-axis");
  body += arrow(ox, oy, ox, 16, "fig-axis");
  body += text(W - 16, oy + 4, sym("x"), "start", "fig-small");
  body += text(ox - 10, 20, sym("y"), "end", "fig-small");
  body += text(ox - 6, oy + 15, sym("O"), "end", "fig-small");
  // parabolic arc
  body += path(d, "fig-curve");
  // dimension lines for xMax and H
  body += line(ox, ey - 14, ex, ey - 14, "fig-axis-line");
  body += line(ex, ey - 19, ex, ey, "fig-grid", true);
  body += text((ox + ex) / 2, ey - 19, `${n(r.xMax, 3)} m`, "middle", "fig-small");
  body += line(ex + 16, oy, ex + 16, ey, "fig-axis-line");
  body += line(ex, ey, ex + 21, ey, "fig-grid", true);
  body += text(ex + 22, (oy + ey) / 2 + 4, `${f(p.H, 1)} m`, "start", "fig-small");
  // curve equation & CoM dot
  body += text(ox + 16, ey + 26, `x = ${n(p.k, 2)} y²`, "start", "fig-label");
  body += dot(cx, cy, 3.5, "fig-accent fig-fill");
  body += text(cx + 8, cy + 4, "C(x̄, ȳ)", "start", "fig-small");
  return svgFig(W, H, body, `Parabolic rod x = ${n(p.k, 2)} y² from (0, 0) to (${n(r.xMax, 3)} m, ${f(p.H, 1)} m)`);
};

export const t12: Twin = {
  id: "p00-t12",
  sheet: 0,
  num: "12",
  title: "Center of mass",
  skill: "CoM, curved rod (integral)",
  lecture: L3,
  params: {
    k: { min: 0.4, max: 2.0, step: 0.2 },
    H: { min: 0.6, max: 2.0, step: 0.2 },
  },
  sheetValues: { k: 1, H: 1 },
  valid: (p) => {
    const xMax = p.k * p.H * p.H;
    return xMax >= 0.4 && xMax <= 3.6;
  },
  prompt: (p) => {
    const r = arc12(p);
    return tx`Locate the center of mass of the rod bent into the shape of a parabolic arc $x = ${n(p.k, 2)} y^2$ (with $x, y$ in $[[m]]$) from $(0, 0)$ to $(${n(r.xMax, 3)}~[[m]], ${f(p.H, 1)}~[[m]])$, as shown in Fig. below. The rod has a uniform linear density $\lambda = 1$ (mass per unit length).`;
  },
  figure: arcFig,
  parts: [
    {
      kind: "vector",
      label: tx`a) Coordinates $(\bar{x}, \bar{y})$ of the center of mass of the parabolic rod.`,
      fields: [
        {
          label: "x̄",
          unit: "m",
          answer: (p) => arc12(p).xbar,
          slips: (p) => {
            const r = arc12(p);
            return distinct(r.xbar, [
              [r.xMax / 3, "Don't integrate with respect to dy alone: weight each piece by arc length dL = √(1 + (dx/dy)²) dy."],
              [r.xMax / 2, "The rod is curved along x = k y², not straight: integrate x dL / L."],
            ]);
          },
        },
        {
          label: "ȳ",
          unit: "m",
          answer: (p) => arc12(p).ybar,
          slips: (p) => {
            const r = arc12(p);
            return distinct(r.ybar, [
              [p.H / 2, "ȳ = H/2 treats the rod as uniform in y (ignoring dL); the flatter upper part is longer per dy, pulling ȳ above H/2."],
            ]);
          },
        },
      ],
    },
  ],
  hints: [
    () => tx`Mass sits along the curve, so each element has mass $dm = \lambda\,dL$, where $dL = \sqrt{dx^2 + dy^2} = \sqrt{1 + (\frac{dx}{dy})^2}\,dy$. Uniform $\lambda$ cancels.`,
    (p) => tx`For $x = ${n(p.k, 2)} y^2$, $\frac{dx}{dy} = ${n(2 * p.k, 3)} y$, so $dL = \sqrt{1 + ${n(4 * p.k * p.k, 3)} y^2}\,dy$ over $0 <= y <= ${f(p.H, 1)}~[[m]]$.`,
    (p) => tx`Set up, unsolved: $L = \int_0^{${f(p.H, 1)}} \sqrt{1 + ${n(4 * p.k * p.k, 3)} y^2}\,dy$, $\bar{x} = \frac{1}{L}\int_0^{${f(p.H, 1)}} ${n(p.k, 2)} y^2\,dL$, $\bar{y} = \frac{1}{L}\int_0^{${f(p.H, 1)}} y\,dL$.`,
  ],
  steps: (p) => {
    const r = arc12(p);
    const a2 = 4 * p.k * p.k;
    return [
      st(tx`$\frac{dx}{dy} = ${n(2 * p.k, 3)} y$, so $dL = \sqrt{1 + ${n(a2, 3)} y^2}\,dy$.`),
      st(tx`Arc length: $L = \int_0^{${f(p.H, 1)}} \sqrt{1 + ${n(a2, 3)} y^2}\,dy$ = ${u(r.L, "m", 4)}.`),
      st(tx`Moments: $\int x\,dL$ = ${u(r.Ix, "m^2", 4)}, $\int y\,dL$ = ${u(r.Iy, "m^2", 4)}.`),
      ans(tx`$\bar{x} = \frac{${n(r.Ix, 4)}}{${n(r.L, 4)}}$ = ${u(r.xbar, "m")}, $\bar{y} = \frac{${n(r.Iy, 4)}}{${n(r.L, 4)}}$ = ${u(r.ybar, "m")}.`, 0, r.xbar, 0),
    ];
  },
  ranges: { 0: [0.1, 2.5] },
};

export const set00: Twin[] = [t01, t02, t03, t04, t05, t06, t07, t08, t09, t10, t11, t12];
