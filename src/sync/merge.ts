/**
 * Pure sync core: validation, LWW merge on updatedAt, push planning, and batch chunking.
 * Zero Firebase imports and zero I/O, so every rule is unit-testable in Node.
 */
import type { ExerciseProgress, Progress, Settings } from "../types.ts";

export const MAX_BATCH_WRITES = 500;
export const MAX_CODE_BYTES = 65_536;
export const MAX_ID_LENGTH = 64;
export const DEFAULT_SETTINGS: Settings = { theme: "system", fontSize: 15, homeGradient: true };

export interface SyncedSettings extends Settings {
  last?: string;
  updatedAt: number;
}

export interface CloudExerciseDoc {
  id: string;
  data: ExerciseProgress;
  srv: number;
}

export interface CloudSettingsDoc {
  data: SyncedSettings;
  srv: number;
}

export type CloudWrite =
  | { collection: "progress"; id: string; data: ExerciseProgress }
  | { collection: "meta"; id: "settings"; data: SyncedSettings };

export interface UidSyncMeta {
  initialized: boolean;
  cursorProgress: number;
  lastSyncedAt?: number;
}

export interface DirtyState {
  exercises: Record<string, number>; // exerciseId -> updatedAt when marked dirty
  settings: number; // settingsUpdatedAt when marked dirty (0 if clean)
}

export interface MergeInput {
  local: Progress;
  dirty: DirtyState;
  remoteProgress: readonly CloudExerciseDoc[];
  remoteSettings: CloudSettingsDoc | null;
  full: boolean;
  now: number;
}

export interface MergeOutput {
  next: Progress;
  changed: { exercises: boolean; settings: boolean };
  writes: CloudWrite[];
  /** Exercise ids whose local version was replaced by remote (safe to clear dirty if unchanged). */
  appliedRemoteExercises: { id: string; updatedAt: number }[];
  appliedRemoteSettings: boolean;
}

const VALID_THEMES = new Set<Settings["theme"]>(["system", "light", "dark"]);

function clampInt(n: unknown, min: number, max: number, fallback: number): number {
  const v = typeof n === "number" && Number.isFinite(n) ? Math.floor(n) : fallback;
  return Math.min(max, Math.max(min, v));
}

function clampCode(code: unknown): string | undefined {
  if (typeof code !== "string") return undefined;
  // Ensure UTF-8 byte length stays within Firestore rule limit (65536 bytes).
  const enc = new TextEncoder();
  if (enc.encode(code).byteLength <= MAX_CODE_BYTES) return code;
  let end = Math.min(code.length, MAX_CODE_BYTES);
  while (end > 0 && enc.encode(code.slice(0, end)).byteLength > MAX_CODE_BYTES) {
    end -= Math.max(1, Math.floor(end / 16));
  }
  return code.slice(0, end);
}

/** Normalize an ExerciseProgress record to valid types & bounds matching firestore.rules. */
export function normalizeExercise(raw: unknown): ExerciseProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<ExerciseProgress>;
  const out: ExerciseProgress = {
    solved: Boolean(r.solved),
    attempts: clampInt(r.attempts, 0, 100_000, 0),
    hintsUsed: clampInt(r.hintsUsed, 0, 100, 0),
    updatedAt: clampInt(r.updatedAt, 0, Number.MAX_SAFE_INTEGER, 0),
  };
  const code = clampCode(r.code);
  if (code !== undefined) out.code = code;
  if (r.solutionSeen) out.solutionSeen = true;
  if (r.gaveUp) out.gaveUp = true;
  if (typeof r.solvedAt === "number" && Number.isFinite(r.solvedAt) && r.solvedAt >= 0) {
    out.solvedAt = Math.floor(r.solvedAt);
  }
  return out;
}

/** Normalize a SyncedSettings record to valid types & bounds matching firestore.rules. */
export function normalizeSettings(raw: unknown): SyncedSettings | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<SyncedSettings>;
  const theme = VALID_THEMES.has(r.theme as Settings["theme"])
    ? (r.theme as Settings["theme"])
    : DEFAULT_SETTINGS.theme;
  const out: SyncedSettings = {
    theme,
    fontSize: clampInt(r.fontSize, 12, 22, DEFAULT_SETTINGS.fontSize),
    homeGradient: typeof r.homeGradient === "boolean" ? r.homeGradient : DEFAULT_SETTINGS.homeGradient,
    updatedAt: clampInt(r.updatedAt, 0, Number.MAX_SAFE_INTEGER, 0),
  };
  if (typeof r.last === "string" && r.last.length > 0 && r.last.length <= MAX_ID_LENGTH) {
    out.last = r.last;
  }
  return out;
}

function canonicalExercise(p: ExerciseProgress): string {
  return JSON.stringify([
    p.updatedAt,
    p.solved ? 1 : 0,
    p.attempts,
    p.hintsUsed,
    p.solutionSeen ? 1 : 0,
    p.gaveUp ? 1 : 0,
    p.solvedAt ?? null,
    p.code ?? null,
  ]);
}

function canonicalSettings(s: SyncedSettings): string {
  return JSON.stringify([s.updatedAt, s.theme, s.fontSize, s.homeGradient ? 1 : 0, s.last ?? null]);
}

export function equalExercise(a: ExerciseProgress, b: ExerciseProgress): boolean {
  return canonicalExercise(a) === canonicalExercise(b);
}

export function equalSettings(a: SyncedSettings, b: SyncedSettings): boolean {
  return canonicalSettings(a) === canonicalSettings(b);
}

/**
 * Strict total order on normalized ExerciseProgress records.
 * Returns > 0 if `a` wins over `b`, < 0 if `b` wins over `a`, 0 if identical.
 * Primary key: `updatedAt` (LWW). Deterministic tie-break guarantees convergence.
 */
export function compareExercise(a: ExerciseProgress, b: ExerciseProgress): number {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt - b.updatedAt;
  const ca = canonicalExercise(a);
  const cb = canonicalExercise(b);
  if (ca === cb) return 0;
  if (a.solved !== b.solved) return a.solved ? 1 : -1;
  if (a.attempts !== b.attempts) return a.attempts - b.attempts;
  if (a.hintsUsed !== b.hintsUsed) return a.hintsUsed - b.hintsUsed;
  if (Boolean(a.solutionSeen) !== Boolean(b.solutionSeen)) return a.solutionSeen ? 1 : -1;
  return ca < cb ? -1 : 1;
}

/** Merge two ExerciseProgress records per LWW on updatedAt. Commutative, associative, idempotent. */
export function mergeExercise(local: ExerciseProgress | undefined, remote: ExerciseProgress | undefined): ExerciseProgress {
  if (!local && !remote) throw new Error("mergeExercise requires at least one record");
  const a = local ? normalizeExercise(local)! : null;
  const b = remote ? normalizeExercise(remote)! : null;
  if (!a) return b!;
  if (!b) return a;
  return compareExercise(a, b) >= 0 ? a : b;
}

/**
 * Strict total order on normalized SyncedSettings records.
 * Returns > 0 if `a` wins over `b`, < 0 if `b` wins over `a`, 0 if identical.
 */
export function compareSettings(a: SyncedSettings, b: SyncedSettings): number {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt - b.updatedAt;
  const ca = canonicalSettings(a);
  const cb = canonicalSettings(b);
  if (ca === cb) return 0;
  return ca < cb ? -1 : 1;
}

export function mergeSettings(local: SyncedSettings, remote: SyncedSettings | null): SyncedSettings {
  const a = normalizeSettings(local)!;
  const b = remote ? normalizeSettings(remote) : null;
  if (!b) return a;
  return compareSettings(a, b) >= 0 ? a : b;
}

/**
 * Merge pulled remote documents with current local state and plan batched cloud writes.
 * - Full sync (first sign-in on this device): compares all local vs all remote records; uploads local-only and local-newer records.
 * - Incremental sync: merges pulled remote deltas, pushes dirty local records, and repairs cloud if a pulled doc lost to local.
 */
export function mergeSync(input: MergeInput): MergeOutput {
  const { local, dirty, remoteProgress, remoteSettings, full, now } = input;
  const nextExercises: Record<string, ExerciseProgress> = { ...local.exercises };
  let exercisesChanged = false;
  let settingsChanged = false;

  const writesMap = new Map<string, ExerciseProgress>();
  const appliedRemoteExercises: { id: string; updatedAt: number }[] = [];
  const seenRemote = new Set<string>();

  // 1. Merge each pulled remote exercise doc against local.
  for (const doc of remoteProgress) {
    if (!doc.id || doc.id.length > MAX_ID_LENGTH) continue;
    const remoteRec = normalizeExercise(doc.data);
    if (!remoteRec) continue;
    seenRemote.add(doc.id);

    const localRaw = local.exercises[doc.id];
    const localRec = localRaw ? normalizeExercise(localRaw) : null;

    if (!localRec) {
      nextExercises[doc.id] = remoteRec;
      exercisesChanged = true;
      appliedRemoteExercises.push({ id: doc.id, updatedAt: remoteRec.updatedAt });
      continue;
    }

    const cmp = compareExercise(localRec, remoteRec);
    if (cmp < 0) {
      nextExercises[doc.id] = remoteRec;
      exercisesChanged = true;
      appliedRemoteExercises.push({ id: doc.id, updatedAt: remoteRec.updatedAt });
    } else if (cmp > 0) {
      // Local wins (repair cloud so it converges to the newer local record).
      writesMap.set(doc.id, localRec);
    }
    // cmp === 0: identical, no change and no write needed.
  }

  // 2. Plan uploads for local-only (on full sync) and dirty local records.
  for (const [id, raw] of Object.entries(local.exercises)) {
    if (!id || id.length > MAX_ID_LENGTH) continue;
    const localRec = normalizeExercise(raw);
    if (!localRec) continue;
    const wasReplaced = appliedRemoteExercises.some((a) => a.id === id);
    if (wasReplaced) continue;

    if (full && !seenRemote.has(id)) {
      writesMap.set(id, localRec);
    } else if (id in dirty.exercises) {
      // Only push if not already identical to a pulled remote doc.
      if (!seenRemote.has(id) || writesMap.has(id)) {
        writesMap.set(id, localRec);
      }
    }
  }

  // 3. Merge settings (users/{uid}/meta/settings).
  const localSettings: SyncedSettings = normalizeSettings({
    ...local.settings,
    last: local.last,
    updatedAt: local.settingsUpdatedAt ?? 0,
  })!;
  const remoteSettingsRec = remoteSettings ? normalizeSettings(remoteSettings.data) : null;
  let nextSettings = local.settings;
  let nextSettingsUpdatedAt = localSettings.updatedAt;
  let nextLast = local.last;
  let settingsWrite: SyncedSettings | null = null;
  let appliedRemoteSettings = false;

  if (remoteSettingsRec) {
    const cmp = compareSettings(localSettings, remoteSettingsRec);
    if (cmp < 0) {
      nextSettings = {
        theme: remoteSettingsRec.theme,
        fontSize: remoteSettingsRec.fontSize,
        homeGradient: remoteSettingsRec.homeGradient,
      };
      nextSettingsUpdatedAt = remoteSettingsRec.updatedAt;
      nextLast = remoteSettingsRec.last ?? nextLast;
      settingsChanged = true;
      appliedRemoteSettings = true;
    } else if (cmp > 0) {
      settingsWrite = localSettings;
    }
  } else if (full || dirty.settings > 0) {
    // Cloud has no settings doc yet; upload local settings if modified or during initial sync with any data.
    const hasLocalActivity =
      localSettings.updatedAt > 0 ||
      Boolean(local.last) ||
      Object.keys(local.exercises).length > 0;
    if (hasLocalActivity) {
      const stamped = localSettings.updatedAt > 0 ? localSettings : { ...localSettings, updatedAt: Math.max(1, now) };
      settingsWrite = stamped;
      if (localSettings.updatedAt === 0) {
        nextSettingsUpdatedAt = stamped.updatedAt;
      }
    }
  }

  // Keep `last` pointing to the most recently updated exercise if not explicitly set.
  if (!nextLast) {
    let newestId: string | undefined;
    let newestAt = 0;
    for (const [id, rec] of Object.entries(nextExercises)) {
      if (rec.updatedAt > newestAt) {
        newestAt = rec.updatedAt;
        newestId = id;
      }
    }
    if (newestId) nextLast = newestId;
  }

  const writes: CloudWrite[] = [];
  for (const [id, data] of writesMap) {
    writes.push({ collection: "progress", id, data });
  }
  if (settingsWrite) {
    writes.push({ collection: "meta", id: "settings", data: settingsWrite });
  }

  const next: Progress = {
    version: 1,
    exercises: nextExercises,
    ...(nextLast ? { last: nextLast } : {}),
    settings: nextSettings,
    settingsUpdatedAt: nextSettingsUpdatedAt,
  };

  return {
    next,
    changed: { exercises: exercisesChanged, settings: settingsChanged },
    writes,
    appliedRemoteExercises,
    appliedRemoteSettings,
  };
}

/** Split cloud writes into Firestore batches of at most MAX_BATCH_WRITES (500). */
export function chunkWrites(writes: readonly CloudWrite[], size = MAX_BATCH_WRITES): CloudWrite[][] {
  const out: CloudWrite[][] = [];
  for (let i = 0; i < writes.length; i += size) {
    out.push(writes.slice(i, i + size));
  }
  return out;
}
