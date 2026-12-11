// Physics progress, kept apart from Python progress (its own localStorage key). Exported and imported together
// with the Python progress file (see src/store.ts). Not synced to Google: sync stays Python-only for now.

export const PHYSICS_KEY = "learn-python:physics:v1";
export const COURSE_KEY = "learn-python:course";
export const PHYSICS_REPLACED = "learn-python:physics-replaced";

export type Outcome = "independent" | "assisted" | "review";

export interface Round {
  seed: number;
  inputs: Record<string, string>; // "part.field" → typed text
  ok: Record<string, boolean>; // part index → passed in this round
  attempts: number; // checks that found a wrong answer
  hintsUsed: number;
  solutionSeen: boolean;
  gaveUp: boolean;
  solved: boolean;
  revealed: number[]; // self-check parts whose model is shown
}

export interface TwinRecord {
  round: Round;
  rounds: number; // finished or abandoned rounds before this one
  solvedEver: boolean;
  independentEver: boolean;
  last?: Outcome; // outcome of the most recent round that ended
  updatedAt: number;
}

export interface PhysicsProgress {
  version: 1;
  twins: Record<string, TwinRecord>;
  last?: string;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

export function emptyRound(seed: number): Round {
  return { seed, inputs: {}, ok: {}, attempts: 0, hintsUsed: 0, solutionSeen: false, gaveUp: false, solved: false, revealed: [] };
}

/** Validates stored or imported physics progress; drops what doesn't fit. */
export function parsePhysics(data: unknown): PhysicsProgress {
  const out: PhysicsProgress = { version: 1, twins: {} };
  if (!isObj(data) || data.version !== 1 || !isObj(data.twins)) return out;
  for (const [id, raw] of Object.entries(data.twins)) {
    if (!isObj(raw) || !isObj(raw.round)) continue;
    const r = raw.round;
    const inputs: Record<string, string> = {};
    if (isObj(r.inputs)) for (const [k, v] of Object.entries(r.inputs)) if (typeof v === "string") inputs[k] = v.slice(0, k.endsWith(".draft") ? 2000 : 500);
    const ok: Record<string, boolean> = {};
    if (isObj(r.ok)) for (const [k, v] of Object.entries(r.ok)) ok[k] = v === true;
    out.twins[id] = {
      round: {
        seed: Number(r.seed) >>> 0,
        inputs,
        ok,
        attempts: Number(r.attempts) || 0,
        hintsUsed: Number(r.hintsUsed) || 0,
        solutionSeen: r.solutionSeen === true,
        gaveUp: r.gaveUp === true,
        solved: r.solved === true,
        revealed: Array.isArray(r.revealed) ? r.revealed.filter((x): x is number => typeof x === "number") : [],
      },
      rounds: Number(raw.rounds) || 0,
      solvedEver: raw.solvedEver === true,
      independentEver: raw.independentEver === true,
      last: raw.last === "independent" || raw.last === "assisted" || raw.last === "review" ? raw.last : undefined,
      updatedAt: Number(raw.updatedAt) || 0,
    };
  }
  if (typeof data.last === "string") out.last = data.last;
  return out;
}

export function readPhysicsRaw(): unknown {
  try {
    const raw = localStorage.getItem(PHYSICS_KEY);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

/** Replace the stored physics progress (import / reset) and tell an open physics store to reload. */
export function writePhysicsRaw(p: PhysicsProgress | null) {
  try {
    if (p) localStorage.setItem(PHYSICS_KEY, JSON.stringify(p));
    else localStorage.removeItem(PHYSICS_KEY);
  } catch {
    /* storage blocked */
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(PHYSICS_REPLACED));
}

export type Course = "python" | "physics";
export function getCourse(): Course {
  try {
    return localStorage.getItem(COURSE_KEY) === "physics" ? "physics" : "python";
  } catch {
    return "python";
  }
}
export function setCourse(c: Course) {
  try {
    localStorage.setItem(COURSE_KEY, c);
  } catch {
    /* storage blocked: the switch still works for this page view */
  }
}
