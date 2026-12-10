// Units and dimensions for the physics checker. Pure TypeScript, no DOM (runs under Node for tests and the verifier).
//
// A dimension is a vector of exponents over [length, mass, time, current, temperature, amount, luminosity, angle].
// Angles are dimensionless in SI; the eighth slot only remembers that an angle unit was written, so a missing
// "rad" or "°" can be pointed out. Comparisons ignore that slot (see sameDim).

export type Dim = readonly number[];
export const DIMS = 8;
export const ANGLE = 7;
export const NONE: Dim = [0, 0, 0, 0, 0, 0, 0, 0];

export interface UnitDef {
  factor: number; // SI value of one unit
  dim: Dim;
  name: string; // how the preview shows it
}

const d = (L = 0, M = 0, T = 0, I = 0, K = 0, N = 0, J = 0, A = 0): Dim => [L, M, T, I, K, N, J, A];

/** Units that take SI prefixes. */
const PREFIXABLE: Record<string, UnitDef> = {
  m: { factor: 1, dim: d(1), name: "m" },
  g: { factor: 1e-3, dim: d(0, 1), name: "g" },
  s: { factor: 1, dim: d(0, 0, 1), name: "s" },
  N: { factor: 1, dim: d(1, 1, -2), name: "N" },
  J: { factor: 1, dim: d(2, 1, -2), name: "J" },
  W: { factor: 1, dim: d(2, 1, -3), name: "W" },
  Pa: { factor: 1, dim: d(-1, 1, -2), name: "Pa" },
  Hz: { factor: 1, dim: d(0, 0, -1), name: "Hz" },
  A: { factor: 1, dim: d(0, 0, 0, 1), name: "A" },
  K: { factor: 1, dim: d(0, 0, 0, 0, 1), name: "K" },
  mol: { factor: 1, dim: d(0, 0, 0, 0, 0, 1), name: "mol" },
  cd: { factor: 1, dim: d(0, 0, 0, 0, 0, 0, 1), name: "cd" },
  rad: { factor: 1, dim: d(0, 0, 0, 0, 0, 0, 0, 1), name: "rad" },
  L: { factor: 1e-3, dim: d(3), name: "L" },
};

/** Units without prefixes (matched exactly, before any prefix is tried). */
const PLAIN: Record<string, UnitDef> = {
  min: { factor: 60, dim: d(0, 0, 1), name: "min" },
  h: { factor: 3600, dim: d(0, 0, 1), name: "h" },
  hr: { factor: 3600, dim: d(0, 0, 1), name: "h" },
  d: { factor: 86400, dim: d(0, 0, 1), name: "d" },
  day: { factor: 86400, dim: d(0, 0, 1), name: "d" },
  days: { factor: 86400, dim: d(0, 0, 1), name: "d" },
  sec: { factor: 1, dim: d(0, 0, 1), name: "s" },
  kph: { factor: 1 / 3.6, dim: d(1, 0, -1), name: "km/h" },
  kmh: { factor: 1 / 3.6, dim: d(1, 0, -1), name: "km/h" },
  deg: { factor: Math.PI / 180, dim: d(0, 0, 0, 0, 0, 0, 0, 1), name: "°" },
  "°": { factor: Math.PI / 180, dim: d(0, 0, 0, 0, 0, 0, 0, 1), name: "°" },
  rev: { factor: 2 * Math.PI, dim: d(0, 0, 0, 0, 0, 0, 0, 1), name: "rev" },
  rot: { factor: 2 * Math.PI, dim: d(0, 0, 0, 0, 0, 0, 0, 1), name: "rev" },
  turn: { factor: 2 * Math.PI, dim: d(0, 0, 0, 0, 0, 0, 0, 1), name: "rev" },
  turns: { factor: 2 * Math.PI, dim: d(0, 0, 0, 0, 0, 0, 0, 1), name: "rev" },
  rotations: { factor: 2 * Math.PI, dim: d(0, 0, 0, 0, 0, 0, 0, 1), name: "rev" },
  rpm: { factor: (2 * Math.PI) / 60, dim: d(0, 0, -1, 0, 0, 0, 0, 1), name: "rpm" },
  t: { factor: 1000, dim: d(0, 1), name: "t" },
  bar: { factor: 1e5, dim: d(-1, 1, -2), name: "bar" },
  atm: { factor: 101325, dim: d(-1, 1, -2), name: "atm" },
  "%": { factor: 0.01, dim: NONE, name: "%" },
  percent: { factor: 0.01, dim: NONE, name: "%" },
};

const PREFIXES: Record<string, number> = {
  Y: 1e24, Z: 1e21, E: 1e18, P: 1e15, T: 1e12, G: 1e9, M: 1e6, k: 1e3, h: 1e2, da: 1e1,
  d: 1e-1, c: 1e-2, m: 1e-3, u: 1e-6, µ: 1e-6, μ: 1e-6, n: 1e-9, p: 1e-12, f: 1e-15,
};

/** Resolve a unit symbol such as "km", "ms", "kN", "°". Case-sensitive (mN is not MN). */
export function lookupUnit(sym: string): UnitDef | undefined {
  if (PLAIN[sym]) return PLAIN[sym];
  if (PREFIXABLE[sym]) return PREFIXABLE[sym];
  for (const [p, f] of Object.entries(PREFIXES)) {
    if (sym.length > p.length && sym.startsWith(p)) {
      const base = PREFIXABLE[sym.slice(p.length)];
      if (base) return { factor: f * base.factor, dim: base.dim, name: sym };
    }
  }
  return undefined;
}

export function isUnit(sym: string): boolean {
  return lookupUnit(sym) !== undefined;
}

export function dimMul(a: Dim, b: Dim, sign = 1): Dim {
  return a.map((x, i) => x + sign * b[i]);
}
export function dimPow(a: Dim, p: number): Dim {
  return a.map((x) => x * p);
}
export function sameDim(a: Dim, b: Dim): boolean {
  for (let i = 0; i < ANGLE; i++) if (Math.abs(a[i] - b[i]) > 1e-9) return false;
  return true;
}
export function isDimensionless(a: Dim): boolean {
  return sameDim(a, NONE);
}
export function hasAngle(a: Dim): boolean {
  return Math.abs(a[ANGLE]) > 1e-9;
}

const SI_SYMBOLS = ["m", "kg", "s", "A", "K", "mol", "cd"];
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", ".": "·" };
export const sup = (n: number) => String(n).split("").map((c) => SUP[c] ?? c).join("");

const NAMED: [Dim, string][] = [
  [d(1, 1, -2), "N"],
  [d(2, 1, -2), "J"],
  [d(2, 1, -3), "W"],
  [d(-1, 1, -2), "Pa"],
  [d(1, 0, -1), "m/s"],
  [d(1, 0, -2), "m/s²"],
  [d(0, 0, -1), "1/s"],
  [d(0, 0, -2), "1/s²"],
];

/** The SI unit of a dimension in readable form: "m/s²", "kg·m⁻¹·s⁻²", "rad/s". */
export function siName(dim: Dim): string {
  const ang = hasAngle(dim);
  if (!ang) for (const [nd, n] of NAMED) if (sameDim(nd, dim)) return n;
  if (ang && sameDim(dim, d(0, 0, -1))) return "rad/s";
  if (ang && sameDim(dim, d(0, 0, -2))) return "rad/s²";
  const num: string[] = [];
  const den: string[] = [];
  for (let i = 0; i < ANGLE; i++) {
    const e = Math.round(dim[i] * 1000) / 1000;
    if (e > 0) num.push(SI_SYMBOLS[i] + (e === 1 ? "" : sup(e)));
    if (e < 0) den.push(SI_SYMBOLS[i] + (e === -1 ? "" : sup(-e)));
  }
  if (ang && num.length === 0 && den.length === 0) return "rad";
  if (num.length === 0 && den.length === 0) return "";
  if (num.length === 0) return "1/" + (den.length > 1 ? `(${den.join("·")})` : den[0]);
  return num.join("·") + (den.length ? "/" + (den.length > 1 ? `(${den.join("·")})` : den[0]) : "");
}

const QUANTITY_NAMES: [Dim, string, string][] = [
  [d(1), "a distance", "m"],
  [d(2), "an area", "m²"],
  [d(3), "a volume", "m³"],
  [d(0, 0, 1), "a time", "s"],
  [d(0, 1), "a mass", "kg"],
  [d(-3, 1), "a density", "kg/m³"],
  [d(1, 0, -1), "a speed", "m/s"],
  [d(1, 0, -2), "an acceleration", "m/s²"],
  [d(0, 0, -1), "an angular velocity", "rad/s"],
  [d(0, 0, -2), "an angular acceleration", "rad/s²"],
  [d(1, 1, -2), "a force", "N"],
  [d(-1, 1, -2), "a pressure", "Pa"],
  [d(2, 1, -2), "an energy", "J"],
  [d(2, 1, -3), "a power", "W"],
  [d(1, 1, -1), "a momentum", "kg·m/s"],
  [d(0, 1, -2), "a spring constant", "N/m"],
  [d(2, 1), "a moment of inertia", "kg·m²"],
];

/** "a distance" for [1,0,0…]; undefined when there is no everyday name. */
export function quantityName(dim: Dim): string | undefined {
  for (const [qd, n] of QUANTITY_NAMES) if (sameDim(qd, dim)) return n;
  return undefined;
}
