// Shared helpers for writing twins.
import { fixed, fmt, q } from "../format.ts";
import type { Step } from "../types.ts";

export const g = 9.81;
/** Raw template tag: keeps backslashes (\frac, \vec) and interpolates numbers. */
export const tx = String.raw;
/** A computed number, 3 significant figures (4 with sig = 4). */
export const n = (x: number, sig = 3) => fmt(x, sig);
/** A computed quantity with its unit: "19.1 m/s²". */
export const u = (x: number, unit: string, sig = 3) => q(x, unit, sig);
/** A given parameter with fixed decimals: 18.0. */
export const f = (x: number, dp = 0) => fixed(x, dp);
export const deg = (r: number) => (r * 180) / Math.PI;
export const rad = (d: number) => (d * Math.PI) / 180;
export const hyp = (a: number, b: number) => Math.sqrt(a * a + b * b);

export const st = (text: string): Step => ({ text });
/** A step that yields the answer of part `part` (field `field` for vectors), value in the part's unit. */
export const ans = (text: string, part: number, value: number, field?: number): Step => ({ text, part, value, field });
export const ansExpr = (text: string, part: number, expr: string): Step => ({ text, part, expr });
export const ansUnit = (text: string, part: number, unit: string): Step => ({ text, part, unit });

/** Pythagorean triples used for slopes (rise, run, hypotenuse); the sheet's 3-4-5 is never used. */
export const TRIPLES: [number, number, number][] = [
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
  [9, 40, 41],
];

/** Keep only slips that are clearly different from the answer (> 3 %), so a slip never names a right answer. */
export const distinct = (answer: number, slips: [number, string][]): [number, string][] =>
  slips.filter(([v]) => Math.abs(v - answer) > 0.03 * Math.abs(answer));

import type { ChoicePart, ForceOption, ForcesPart, Label, P } from "../types.ts";

/** Rotate a list so that its first item (the right one) lands at position k. */
export function rot<T>(items: T[], k: number): T[] {
  const n = items.length;
  const s = ((k % n) + n) % n;
  return items.map((_, i) => items[(i - s + n) % n]);
}

/** A one-tap choice whose first item is the right one; `k(p)` (a seeded parameter) moves it to another position.
 *  Each item is [option text, reason shown when this wrong option is picked]. */
export function choice(label: Label, k: (p: P) => number, items: (p: P) => [string, string?][], axis?: string): ChoicePart {
  return {
    kind: "choice",
    label,
    axis,
    options: (p) => rot(items(p), k(p)).map((x) => x[0]),
    reasons: (p) => rot(items(p), k(p)).map((x) => x[1]),
    answer: (p) => ((k(p) % items(p).length) + items(p).length) % items(p).length,
  };
}

/** A force for a checklist. `extra`: message when ticked but not acting; `missing`: hint when it acts but is not ticked. */
export const force = (id: string, label: string, extra?: string, missing?: string): ForceOption => ({ id, label, extra, missing });

/** A force checklist on `body`; `acts` lists the ids of the forces that really act. */
export function forces(label: Label, body: string, options: ForceOption[], acts: string[]): ForcesPart {
  return { kind: "forces", label, body, options, answer: acts };
}

/** Distractors that come up again and again. */
export const NO_MOTION_FORCE = "There is no “force of motion”: a moving body needs no force to keep moving (Newton’s first law).";
export const NO_MA_FORCE = "m·a is not a force on the body: it is what the real forces add up to (Newton’s second law).";
export const NO_CENTRIFUGAL = "In the ground (inertial) frame there is no centrifugal force; the body only tends to move straight on.";
export const NO_CENTRIPETAL = "The centripetal force is not one more force: it is the name for the net inward force, provided here by a real force.";
