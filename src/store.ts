// Progress in localStorage, with export/import as a JSON file.
import { parsePhysics, readPhysicsRaw, writePhysicsRaw } from "./physics/progress.ts";
import type { Exercise, ExerciseProgress, Progress, Settings } from "./types.ts";

export type StoreMutation =
  | { kind: "exercise"; id: string; updatedAt: number; immediate: boolean }
  | { kind: "settings"; updatedAt: number }
  | { kind: "import" }
  | { kind: "reset" };

const KEY = "learn-python:progress:v1";
export const HINTS_AND_ATTEMPTS_FOR_SOLUTION = 3;

export const DEFAULT_SETTINGS: Settings = { theme: "system", fontSize: 15, homeGradient: false };

function empty(): Progress {
  return { version: 1, exercises: {}, settings: { ...DEFAULT_SETTINGS }, settingsUpdatedAt: 0 };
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
const mutationListeners = new Set<(m: StoreMutation) => void>();
const remoteListeners = new Set<(changed: { exercises: boolean; settings: boolean }) => void>();
let dirty = false;
let flushTimer = 0;

function emitMutation(m: StoreMutation) {
  for (const fn of mutationListeners) fn(m);
}

function writeStorage() {
  if (!dirty) return;
  dirty = false;
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = 0;
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: progress stays in memory for this session */
  }
}

/** Synchronously flush any debounced/deferred progress write to localStorage. */
export function flushSave() {
  writeStorage();
}

function scheduleSave(delayMs: number) {
  dirty = true;
  if (delayMs === 0) {
    if (!flushTimer) flushTimer = window.setTimeout(writeStorage, 0);
    return;
  }
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = window.setTimeout(writeStorage, delayMs);
}

function saveSync() {
  dirty = true;
  writeStorage();
  for (const fn of listeners) fn();
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", writeStorage);
  window.addEventListener("beforeunload", writeStorage);
  window.addEventListener("hashchange", writeStorage);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") writeStorage();
  });
}

export function onChange(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function onMutation(fn: (m: StoreMutation) => void) {
  mutationListeners.add(fn);
  return () => mutationListeners.delete(fn);
}

export function onRemoteSync(fn: (changed: { exercises: boolean; settings: boolean }) => void) {
  remoteListeners.add(fn);
  return () => remoteListeners.delete(fn);
}

export function progress(): Progress {
  return state;
}

export function get(id: string): ExerciseProgress {
  return state.exercises[id] ?? { solved: false, attempts: 0, hintsUsed: 0, updatedAt: 0 };
}

function update(id: string, patch: Partial<ExerciseProgress>, delayMs: number, notify = true, immediate = false) {
  const prev = get(id);
  const updatedAt = Math.max(Date.now(), prev.updatedAt + 1);
  state.exercises[id] = { ...prev, ...patch, updatedAt };
  state.last = id;
  scheduleSave(delayMs);
  emitMutation({ kind: "exercise", id, updatedAt, immediate });
  if (notify) for (const fn of listeners) fn();
}

// Debounce keystroke saves (300 ms) so typing never blocks on JSON.stringify + localStorage.
export const saveCode = (id: string, code: string) => update(id, { code }, 300, false, false);
// Defer hint/check/solution writes to next macrotask (after paint); lifecycle hooks flush immediately on reload/nav.
export const openHint = (id: string) => update(id, { hintsUsed: get(id).hintsUsed + 1 }, 0, true, false);
export const seeSolution = (id: string, gaveUp: boolean) => update(id, { solutionSeen: true, gaveUp: get(id).gaveUp || gaveUp }, 0, true, false);

export function recordCheck(id: string, code: string, passed: boolean) {
  const p = get(id);
  update(
    id,
    {
      code,
      attempts: p.attempts + 1,
      solved: p.solved || passed,
      solvedAt: p.solvedAt ?? (passed ? Date.now() : undefined),
    },
    0,
    true,
    true,
  );
}

/** The solution unlocks after 3 checked attempts and every hint opened, or a confirmed give-up. */
export function solutionUnlocked(ex: Exercise): boolean {
  const p = get(ex.id);
  return p.solved || !!p.solutionSeen || (p.attempts >= HINTS_AND_ATTEMPTS_FOR_SOLUTION && p.hintsUsed >= ex.hints.length);
}

export function setSettings(patch: Partial<Settings>) {
  const updatedAt = Math.max(Date.now(), (state.settingsUpdatedAt ?? 0) + 1);
  state.settings = { ...state.settings, ...patch };
  state.settingsUpdatedAt = updatedAt;
  saveSync();
  emitMutation({ kind: "settings", updatedAt });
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
  const settingsUpdatedAt = Math.max(Date.now(), (state.settingsUpdatedAt ?? 0) + 1);
  state = empty();
  state.settings = settings;
  state.settingsUpdatedAt = settingsUpdatedAt;
  saveSync();
  writePhysicsRaw(null);
  emitMutation({ kind: "reset" });
}

/** Apply merged remote state to localStorage without emitting local mutation events. */
export function applySyncedProgress(next: Progress, changed: { exercises: boolean; settings: boolean }) {
  state = next;
  dirty = true;
  writeStorage();
  if (changed.settings && typeof document !== "undefined") applySettings();
  for (const fn of listeners) fn();
  for (const fn of remoteListeners) fn(changed);
}

export function exportJson(): string {
  flushSave();
  const physics = readPhysicsRaw();
  return JSON.stringify({ app: "learn-python", exportedAt: new Date().toISOString(), ...state, ...(physics ? { physics: parsePhysics(physics) } : {}) }, null, 2);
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
    settingsUpdatedAt: typeof d.settingsUpdatedAt === "number" && Number.isFinite(d.settingsUpdatedAt) ? Math.max(0, Math.floor(d.settingsUpdatedAt)) : 0,
  };
}

export function importJson(text: string) {
  const data = JSON.parse(text);
  state = parseProgress(data);
  saveSync();
  // physics progress travels in the same file (older files have none: physics stays as it is)
  if (data && typeof data === "object" && "physics" in data) writePhysicsRaw(parsePhysics((data as { physics: unknown }).physics));
  emitMutation({ kind: "import" });
}
