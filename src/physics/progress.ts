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
  /** "Which law first?": the principle picked before the numbers (see strategy.ts). Absent until picked. */
  strategy?: string;
}

export interface TwinRecord {
  round: Round;
  rounds: number; // finished or abandoned rounds before this one
  solvedEver: boolean;
  independentEver: boolean;
  last?: Outcome; // outcome of the most recent round that ended
  updatedAt: number;
}

/** Buckets for wrong answers, so the home page can name the pattern behind them. */
export type SlipKind = "units" | "sign" | "trig" | "factor" | "concept" | "other";
export const SLIP_KINDS: readonly SlipKind[] = ["units", "sign", "trig", "factor", "concept", "other"];

export interface PhysicsPrefs {
  /** Ask "Which principle starts this problem?" before the numbers. */
  strategyFirst: boolean;
}

// Fields added after version 1 shipped are optional, so older files still parse and older builds ignore them.
export interface PhysicsProgress {
  version: 1;
  twins: Record<string, TwinRecord>;
  last?: string;
  /** Wrong checks by kind, across all twins. */
  slips?: Partial<Record<SlipKind, number>>;
  prefs?: PhysicsPrefs;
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
        ...(typeof r.strategy === "string" && r.strategy.length <= 40 ? { strategy: r.strategy } : {}),
      },
      rounds: Number(raw.rounds) || 0,
      solvedEver: raw.solvedEver === true,
      independentEver: raw.independentEver === true,
      last: raw.last === "independent" || raw.last === "assisted" || raw.last === "review" ? raw.last : undefined,
      updatedAt: Number(raw.updatedAt) || 0,
    };
  }
  if (typeof data.last === "string") out.last = data.last;
  if (isObj(data.slips)) {
    const slips: Partial<Record<SlipKind, number>> = {};
    for (const k of SLIP_KINDS) {
      const n = Math.floor(Number(data.slips[k]));
      if (Number.isFinite(n) && n > 0) slips[k] = Math.min(n, 1e6);
    }
    if (Object.keys(slips).length) out.slips = slips;
  }
  if (isObj(data.prefs)) out.prefs = { strategyFirst: data.prefs.strategyFirst === true };
  return out;
}

// ---------------------------------------------------------------- slips

// Read from the checker's messages (built-in and per-twin slips). Order matters: degrees vs radians is a trig slip
// even though it mentions a unit; a prefix or km/h slip is a unit slip even when it says "factor of 1000".
/** The checker's catch-all messages: no named slip behind them. */
const GENERIC_RE = /^(check the set-up|close, but outside|not equal to the expected expression|fill in every box|pick one of the options|not this one)/i;
const ANGLE_UNIT_RE = /\bdegrees?\b|\bradians?\b|\bDEG mode\b|180° = π/i;
const UNIT_RE = /\bunits?\b|\bSI\b|km\/h|3600|prefix|10³|\brpm\b|g\/cm|\bmm\b|wrong direction: 1 /i;
const TRIG_RE = /\bsin and cos\b|\bswapped\b|quadrant|arctan|angle with the|angle east|\buse tan\b|measured from the (horizontal|vertical)/i;
const SIGN_RE = /wrong sign|opposite sign|minus sign|\bnegative\b|order matters|opposite (way|direction)/i;
const FACTOR_RE = /factor of|\btwice\b|\bhalf\b|square root|\bsquared?\b|½|g = 10\b|left out|\bforgot|\bmissing\b|\balso\b|\bsubtract\b|multiply by g\b|\bonly the\b/i;

/** The bucket of one wrong answer, from the checker's message. A wrong choice with no named reason is a concept slip. */
export function classifySlip(message: string, kind?: string): SlipKind {
  const m = message.trim();
  if (!m || GENERIC_RE.test(m)) return kind === "choice" ? "concept" : "other";
  if (ANGLE_UNIT_RE.test(m)) return "trig";
  if (UNIT_RE.test(m)) return "units";
  if (TRIG_RE.test(m)) return "trig";
  if (SIGN_RE.test(m)) return "sign";
  if (FACTOR_RE.test(m)) return "factor";
  return "concept";
}

/** The most frequent named slip (never "other"), with its count; undefined while there is none. Ties keep SLIP_KINDS order. */
export function topSlip(slips: Partial<Record<SlipKind, number>> | undefined): { kind: SlipKind; count: number } | undefined {
  let best: { kind: SlipKind; count: number } | undefined;
  for (const k of SLIP_KINDS) {
    const n = slips?.[k] ?? 0;
    if (k !== "other" && n > 0 && (!best || n > best.count)) best = { kind: k, count: n };
  }
  return best;
}

export type WeakReason = "helped" | "open";

/** The next problem worth a rep, in course order: first one solved only with hints or the solution (solve it
 *  without help), then one tried but not solved yet. Untouched problems are left to "Continue". */
export function pickWeakSpot(order: string[], twins: Record<string, TwinRecord>): { id: string; reason: WeakReason } | undefined {
  for (const id of order) {
    const t = twins[id];
    if (t?.solvedEver && !t.independentEver) return { id, reason: "helped" };
  }
  for (const id of order) {
    const t = twins[id];
    if (!t || t.solvedEver) continue;
    const r = t.round;
    if (r.attempts > 0 || r.hintsUsed > 0 || r.solutionSeen || t.rounds > 0) return { id, reason: "open" };
  }
  return undefined;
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
