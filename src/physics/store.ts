// The physics store: per-twin rounds (seed, typed answers, attempts, hints) and outcomes.
import {
  PHYSICS_KEY,
  PHYSICS_REPLACED,
  emptyRound,
  parsePhysics,
  pickWeakSpot,
  readPhysicsRaw,
  topSlip,
  type Outcome,
  type PhysicsProgress,
  type Round,
  type SlipKind,
  type TwinRecord,
  type WeakReason,
} from "./progress.ts";
import { newSeed } from "./sheets.ts";

export const CHECKS_AND_HINTS_FOR_SOLUTION = 3;

let state: PhysicsProgress = parsePhysics(readPhysicsRaw());
let timer = 0;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  window.addEventListener(PHYSICS_REPLACED, () => {
    state = parsePhysics(readPhysicsRaw());
    for (const fn of listeners) fn();
  });
  const flush = () => save(0);
  window.addEventListener("pagehide", flush);
  window.addEventListener("hashchange", flush);
}

function write() {
  timer = 0;
  try {
    localStorage.setItem(PHYSICS_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: progress stays in memory for this session */
  }
}
function save(delay = 0) {
  if (timer) clearTimeout(timer);
  if (delay === 0) write();
  else timer = window.setTimeout(write, delay);
}

export function onPhysicsChange(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function physics(): PhysicsProgress {
  return state;
}

export function record(id: string): TwinRecord | undefined {
  return state.twins[id];
}

/** The current round of a twin, started (with a fresh seed) on first open. */
export function round(id: string): Round {
  let r = state.twins[id];
  if (!r) {
    r = { round: emptyRound(newSeed()), rounds: 0, solvedEver: false, independentEver: false, updatedAt: Date.now() };
    state.twins[id] = r;
    save();
  }
  return r.round;
}

function touch(id: string, delay = 0) {
  state.twins[id].updatedAt = Date.now();
  state.last = id;
  save(delay);
}

export function setInput(id: string, key: string, value: string) {
  const r = round(id);
  r.inputs[key] = value;
  touch(id, 300);
}

export function revealSelf(id: string, part: number) {
  const r = round(id);
  if (!r.revealed.includes(part)) r.revealed.push(part);
  touch(id);
}

/** Record one Check: which parts passed, whether it cost an attempt. Returns the round's outcome once solved. */
export function recordCheck(id: string, ok: Record<string, boolean>, wrong: boolean, allPassed: boolean): Outcome | undefined {
  const rec = state.twins[id];
  const r = rec.round;
  r.ok = { ...r.ok, ...ok };
  if (wrong) r.attempts++;
  let outcome: Outcome | undefined;
  if (allPassed && !r.solved) {
    r.solved = true;
    outcome = r.solutionSeen ? "review" : r.hintsUsed === 0 ? "independent" : "assisted";
    rec.last = outcome;
    rec.solvedEver = true;
    if (outcome === "independent") rec.independentEver = true;
  }
  touch(id);
  for (const fn of listeners) fn();
  return outcome;
}

export function openHint(id: string) {
  round(id).hintsUsed++;
  touch(id);
}

export function seeSolution(id: string, gaveUp: boolean) {
  const rec = state.twins[id];
  rec.round.solutionSeen = true;
  rec.round.gaveUp ||= gaveUp;
  if (!rec.round.solved) rec.last = "review";
  touch(id);
}

export function solutionUnlocked(id: string, hints: number): boolean {
  const r = round(id);
  return r.solved || r.solutionSeen || (r.attempts >= CHECKS_AND_HINTS_FOR_SOLUTION && r.hintsUsed >= hints);
}

/** New numbers: a fresh seed and an empty round. The outcome of the round that ends is kept. */
export function newRound(id: string, seed: number) {
  const rec = state.twins[id];
  rec.rounds++;
  rec.round = emptyRound(seed);
  touch(id);
}

export type RowStatus = "todo" | "tried" | Outcome;

export function rowStatus(id: string): RowStatus {
  const rec = state.twins[id];
  if (!rec) return "todo";
  if (rec.last) return rec.last;
  const r = rec.round;
  return r.attempts > 0 || Object.keys(r.ok).length > 0 || r.hintsUsed > 0 ? "tried" : "todo";
}

export function sheetCounts(ids: string[]): { solved: number; independent: number } {
  let solved = 0;
  let independent = 0;
  for (const id of ids) {
    const rec = state.twins[id];
    if (rec?.solvedEver) solved++;
    if (rec?.independentEver) independent++;
  }
  return { solved, independent };
}

// ---------------------------------------------------------------- slips, weak spots, preferences

/** Count wrong answers by kind (one per wrong part per check; the caller skips unchanged re-checks). */
export function recordSlips(kinds: SlipKind[]) {
  if (!kinds.length) return;
  const slips = (state.slips ??= {});
  for (const k of kinds) slips[k] = (slips[k] ?? 0) + 1;
  save();
}

export function slipCounts(): Partial<Record<SlipKind, number>> {
  return { ...state.slips };
}

export function topSlipKind(): { kind: SlipKind; count: number } | undefined {
  return topSlip(state.slips);
}

/** The next problem worth another rep, among `order` (course order). */
export function weakSpot(order: string[]): { id: string; reason: WeakReason } | undefined {
  return pickWeakSpot(order, state.twins);
}

export function strategyFirst(): boolean {
  return state.prefs?.strategyFirst === true;
}

export function setStrategyFirst(on: boolean) {
  state.prefs = { ...state.prefs, strategyFirst: on };
  save();
}

/** Keep the principle picked for this round ("Which law first?"). New numbers start without one. */
export function setStrategy(id: string, principle: string) {
  round(id).strategy = principle;
  touch(id);
}
