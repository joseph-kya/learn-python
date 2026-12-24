// The physics course: sheets and their twins, plus turning a twin + seed into concrete numbers.
import { unitAnswer } from "./check.ts";
import { fmtPlain } from "./format.ts";
import { sampleParams } from "./rng.ts";
import { set00 } from "./sets/set00.ts";
import { set01a } from "./sets/set01a.ts";
import { set01b } from "./sets/set01b.ts";
import { set01c } from "./sets/set01c.ts";
import { set02a } from "./sets/set02a.ts";
import { set02b } from "./sets/set02b.ts";
import { set04a } from "./sets/set04a.ts";
import { set04b } from "./sets/set04b.ts";
import { GIANCOLI_SHEETS } from "./giancoli.ts";
import type { Label, P, Part, Sheet, Twin } from "./types.ts";

/** The AAU exercise sheets: one twin for every problem, same wording, new numbers. */
export const EXERCISE_SHEETS: Sheet[] = [
  { n: 0, id: "sheet0", title: "Vectors, SI, Centre of Mass", source: "Set 00 – Vectors, SI, Centre of Mass", twins: set00 },
  { n: 1, id: "sheet1", title: "Kinematics", source: "Set 01 – Kinematics", twins: [...set01a, ...set01b, ...set01c] },
  { n: 2, id: "sheet2", title: "Linear Dynamics", source: "Set 02 – Linear Dynamics", twins: [...set02a, ...set02b] },
  { n: 4, id: "sheet4", title: "Work, Energy and Momentum", source: "Set 04 – Work, Energy and Momentum", note: "Moodle calls it sheet 3", twins: [...set04a, ...set04b] },
];

export { GIANCOLI_SHEETS };

/** Every sheet: the exercise sheets first, then the Giancoli Practice sheets (n ≥ 101, ids g1 … g5). */
export const SHEETS: Sheet[] = [...EXERCISE_SHEETS, ...GIANCOLI_SHEETS];

export function findTwin(id: string): { sheet: Sheet; twin: Twin; index: number } | undefined {
  for (const sheet of SHEETS) {
    const index = sheet.twins.findIndex((t) => t.id === id);
    if (index >= 0) return { sheet, twin: sheet.twins[index], index };
  }
  return undefined;
}

/** Route slug of a twin inside its sheet: "p01-t05" → "t05". */
export const twinSlug = (t: Twin) => t.id.split("-")[1];
/** Route of a twin: its sheet's id, then its slug ("#/p/sheet1/t05", "#/p/g1/t01"). */
export const twinHref = (t: Twin) => {
  const id = SHEETS.find((s) => s.n === t.sheet)?.id ?? (t.sheet >= 100 ? `g${t.sheet - 100}` : `sheet${t.sheet}`);
  return `#/p/${id}/${twinSlug(t)}`;
};
export const sheetHref = (s: Sheet) => `#/p/${s.id}`;

export function label(l: Label, p: P): string {
  return typeof l === "function" ? l(p) : l;
}

/** True when no parameter repeats one of the sheet's own numbers. */
export function avoidsSheet(twin: Twin, p: P): boolean {
  if (!twin.sheetValues) return true;
  for (const [k, v] of Object.entries(twin.sheetValues)) if (k in p && Math.abs(p[k] - v) < 1e-9) return false;
  return true;
}

export function paramsFor(twin: Twin, seed: number): P {
  return sampleParams(twin.params, seed, (p) => avoidsSheet(twin, p) && (twin.valid?.(p) ?? true), twin.derived).p;
}

/** Reference answers typed the way a learner would (value + unit), one string per input box. */
export function referenceInputs(part: Part, p: P): string[] {
  switch (part.kind) {
    case "number":
      return [`${fmtPlain(part.answer(p))} ${part.unit === "deg" ? "°" : part.unit}`.trim()];
    case "vector":
      return part.fields.map((f) => `${fmtPlain(f.answer(p))} ${f.unit === "deg" ? "°" : f.unit}`.trim());
    case "expr":
      return [part.answer(p)];
    case "unit":
      return [unitAnswer(part, p)];
    case "choice":
      return [String(part.answer(p))];
    case "self":
      return ["yes"];
  }
}

export function newSeed(): number {
  return (Math.random() * 2 ** 31) >>> 0;
}
