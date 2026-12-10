// All units in course order, plus lazy per-unit loaders and lightweight manifest lookups.
import manifest, { type ExerciseMeta, type UnitMeta } from "virtual:unit-manifest";
import type { Exercise, Unit } from "./types.ts";

export type { ExerciseMeta, UnitMeta };
export const unitMetas: UnitMeta[] = manifest;

const UNIT_LOADERS: Record<string, () => Promise<{ default: Unit }>> = {
  u1: () => import("../content/u1.yaml"),
  u2: () => import("../content/u2.yaml"),
  u3: () => import("../content/u3.yaml"),
  u4: () => import("../content/u4.yaml"),
  u5a: () => import("../content/u5a.yaml"),
  u5b: () => import("../content/u5b.yaml"),
  u5c: () => import("../content/u5c.yaml"),
  u6: () => import("../content/u6.yaml"),
  u7: () => import("../content/u7.yaml"),
  u8: () => import("../content/u8.yaml"),
  u9: () => import("../content/u9.yaml"),
};

export const GROUPS: { key: string; title: string; test: (e: Exercise) => boolean }[] = [
  { key: "drill", title: "Drills", test: (e) => e.kind === "drill" && !e.combined },
  { key: "predict", title: "Predict the output", test: (e) => e.kind === "predict-output" },
  { key: "quiz", title: "Exam-style questions", test: (e) => e.kind === "quiz" },
  { key: "fix", title: "Fix the bug", test: (e) => e.kind === "fix-the-bug" },
  { key: "combined", title: "Combined", test: (e) => !!e.combined },
  { key: "mini-project", title: "Mini projects", test: (e) => e.kind === "mini-project" && !e.combined },
];

const orderedCache = new WeakMap<Unit, Exercise[]>();

/** Exercises in the order the unit page lists them: grouped by kind, easier first within a group. */
export function ordered(unit: Unit): Exercise[] {
  let list = orderedCache.get(unit);
  if (!list) {
    list = GROUPS.flatMap((g) => unit.exercises.filter(g.test).sort((a, b) => a.difficulty - b.difficulty));
    orderedCache.set(unit, list);
  }
  return list;
}

export interface LocatedMeta {
  unit: UnitMeta;
  exercise: ExerciseMeta;
  index: number;
  flatIndex: number;
}

export interface Located {
  unit: Unit;
  exercise: Exercise;
  index: number; // position in ordered(unit)
  list: Exercise[];
}

const flatExercises: LocatedMeta[] = [];
const metaIndex = new Map<string, LocatedMeta>();
for (const unit of unitMetas) {
  unit.exercises.forEach((exercise, i) => {
    const loc: LocatedMeta = { unit, exercise, index: i, flatIndex: flatExercises.length };
    flatExercises.push(loc);
    metaIndex.set(exercise.id, loc);
  });
}

export const findMeta = (id: string) => metaIndex.get(id);
export const nextMetaOf = (id: string): ExerciseMeta | undefined => {
  const at = metaIndex.get(id);
  return at ? flatExercises[at.flatIndex + 1]?.exercise : undefined;
};
export const prevMetaOf = (id: string): ExerciseMeta | undefined => {
  const at = metaIndex.get(id);
  return at && at.flatIndex > 0 ? flatExercises[at.flatIndex - 1]?.exercise : undefined;
};

const unitCache = new Map<string, Unit>();
const unitPromises = new Map<string, Promise<Unit | undefined>>();

export function getCachedUnit(id: string): Unit | undefined {
  return unitCache.get(id);
}

export function loadUnit(id: string): Promise<Unit | undefined> {
  const cached = unitCache.get(id);
  if (cached) return Promise.resolve(cached);
  let p = unitPromises.get(id);
  if (!p) {
    const loader = UNIT_LOADERS[id];
    if (!loader) return Promise.resolve(undefined);
    p = loader().then((m) => {
      unitCache.set(id, m.default);
      return m.default;
    });
    unitPromises.set(id, p);
  }
  return p;
}

export function prefetchUnit(id: string) {
  if (!unitCache.has(id) && !unitPromises.has(id) && UNIT_LOADERS[id]) {
    void loadUnit(id);
  }
}

export async function loadExercise(id: string): Promise<Located | undefined> {
  const meta = metaIndex.get(id);
  if (!meta) return undefined;
  const unit = await loadUnit(meta.unit.id);
  if (!unit) return undefined;
  const list = ordered(unit);
  const index = list.findIndex((e) => e.id === id);
  if (index < 0) return undefined;
  return { unit, exercise: list[index], index, list };
}

export const KIND_LABEL: Record<Exercise["kind"], string> = {
  drill: "Drill",
  "predict-output": "Predict the output",
  "fix-the-bug": "Fix the bug",
  "mini-project": "Mini project",
  quiz: "Exam-style question",
};
