// Progress in localStorage, with export/import as a JSON file.
import type { Exercise, ExerciseProgress, Progress, Settings } from "./types.ts";

const KEY = "learn-python:progress:v1";
export const HINTS_AND_ATTEMPTS_FOR_SOLUTION = 3;

const DEFAULT_SETTINGS: Settings = { theme: "system", fontSize: 15, homeGradient: true };

function empty(): Progress {
  return { version: 1, exercises: {}, settings: { ...DEFAULT_SETTINGS } };
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    return parseProgress(JSON.parse(raw));
  } catch {
    return empty();
  }
}

let state: Progress = load();
const listeners = new Set<() => void>();

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: progress stays in memory for this session */
  }
  for (const fn of listeners) fn();
}

export function onChange(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function progress(): Progress {
  return state;
}

export function get(id: string): ExerciseProgress {
  return state.exercises[id] ?? { solved: false, attempts: 0, hintsUsed: 0, updatedAt: 0 };
}

function update(id: string, patch: Partial<ExerciseProgress>, notify = true) {
  state.exercises[id] = { ...get(id), ...patch, updatedAt: Date.now() };
  state.last = id;
  if (notify) save();
  else
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
}

export const saveCode = (id: string, code: string) => update(id, { code }, false);
export const openHint = (id: string) => update(id, { hintsUsed: get(id).hintsUsed + 1 });
export const seeSolution = (id: string, gaveUp: boolean) => update(id, { solutionSeen: true, gaveUp: get(id).gaveUp || gaveUp });

export function recordCheck(id: string, code: string, passed: boolean) {
  const p = get(id);
  update(id, {
    code,
    attempts: p.attempts + 1,
    solved: p.solved || passed,
    solvedAt: p.solvedAt ?? (passed ? Date.now() : undefined),
  });
}

/** The solution unlocks after 3 checked attempts and every hint opened, or a confirmed give-up. */
export function solutionUnlocked(ex: Exercise): boolean {
  const p = get(ex.id);
  return p.solved || !!p.solutionSeen || (p.attempts >= HINTS_AND_ATTEMPTS_FOR_SOLUTION && p.hintsUsed >= ex.hints.length);
}

export function setSettings(patch: Partial<Settings>) {
  state.settings = { ...state.settings, ...patch };
  save();
}

export function applySettings() {
  const s = state.settings;
  const root = document.documentElement;
  if (s.theme === "system") delete root.dataset.theme;
  else root.dataset.theme = s.theme;
  root.style.setProperty("--code-size", `${s.fontSize}px`);
}

export function resetAll() {
  const settings = state.settings;
  state = empty();
  state.settings = settings;
  save();
}

export function exportJson(): string {
  return JSON.stringify({ app: "learn-python", exportedAt: new Date().toISOString(), ...state }, null, 2);
}

/** Validates an imported file. Throws an Error with a plain message on bad input. */
export function parseProgress(data: unknown): Progress {
  if (!data || typeof data !== "object") throw new Error("This file is not a progress export.");
  const d = data as Partial<Progress>;
  if (d.version !== 1 || typeof d.exercises !== "object" || d.exercises === null) throw new Error("This file is not a learn-python progress export (version 1).");
  const exercises: Record<string, ExerciseProgress> = {};
  for (const [id, raw] of Object.entries(d.exercises)) {
    const p = raw as Partial<ExerciseProgress>;
    if (typeof p !== "object" || p === null) continue;
    exercises[id] = {
      solved: !!p.solved,
      attempts: Number(p.attempts) || 0,
      hintsUsed: Number(p.hintsUsed) || 0,
      code: typeof p.code === "string" ? p.code : undefined,
      solutionSeen: !!p.solutionSeen,
      gaveUp: !!p.gaveUp,
      solvedAt: typeof p.solvedAt === "number" ? p.solvedAt : undefined,
      updatedAt: Number(p.updatedAt) || 0,
    };
  }
  return {
    version: 1,
    exercises,
    last: typeof d.last === "string" ? d.last : undefined,
    settings: { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) },
  };
}

export function importJson(text: string) {
  state = parseProgress(JSON.parse(text));
  save();
}
