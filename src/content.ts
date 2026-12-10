// All units in course order, plus lookups. Units are compiled from content/*.yaml at build time.
import type { Exercise, Unit } from "./types.ts";
import u1 from "../content/u1.yaml";
import u2 from "../content/u2.yaml";
import u3 from "../content/u3.yaml";
import u4 from "../content/u4.yaml";
import u5a from "../content/u5a.yaml";
import u5b from "../content/u5b.yaml";
import u5c from "../content/u5c.yaml";
import u9 from "../content/u9.yaml";

export const units: Unit[] = [u1, u2, u3, u4, u5a, u5b, u5c, u9];

export const GROUPS: { key: string; title: string; test: (e: Exercise) => boolean }[] = [
  { key: "drill", title: "Drills", test: (e) => e.kind === "drill" && !e.combined },
  { key: "predict", title: "Predict the output", test: (e) => e.kind === "predict-output" },
  { key: "quiz", title: "Exam-style questions", test: (e) => e.kind === "quiz" },
  { key: "fix", title: "Fix the bug", test: (e) => e.kind === "fix-the-bug" },
  { key: "combined", title: "Combined", test: (e) => !!e.combined },
];

/** Exercises in the order the unit page lists them: grouped by kind, easier first within a group. */
export function ordered(unit: Unit): Exercise[] {
  return GROUPS.flatMap((g) => unit.exercises.filter(g.test).sort((a, b) => a.difficulty - b.difficulty));
}

export interface Located {
  unit: Unit;
  exercise: Exercise;
  index: number; // position in ordered(unit)
  list: Exercise[];
}

const index = new Map<string, Located>();
for (const unit of units) {
  const list = ordered(unit);
  list.forEach((exercise, i) => index.set(exercise.id, { unit, exercise, index: i, list }));
}

export const find = (id: string) => index.get(id);
export const unitById = (id: string) => units.find((u) => u.id === id);

/** The exercise after `id`: next in the unit, then the next unit's first. */
export function nextOf(id: string): Exercise | undefined {
  const at = index.get(id);
  if (!at) return undefined;
  if (at.index + 1 < at.list.length) return at.list[at.index + 1];
  const u = units[units.indexOf(at.unit) + 1];
  return u ? ordered(u)[0] : undefined;
}

export function prevOf(id: string): Exercise | undefined {
  const at = index.get(id);
  if (!at) return undefined;
  if (at.index > 0) return at.list[at.index - 1];
  const u = units[units.indexOf(at.unit) - 1];
  return u ? ordered(u).at(-1) : undefined;
}

export const KIND_LABEL: Record<Exercise["kind"], string> = {
  drill: "Drill",
  "predict-output": "Predict the output",
  "fix-the-bug": "Fix the bug",
  "mini-project": "Mini project",
  quiz: "Exam-style question",
};
