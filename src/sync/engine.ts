/**
 * Sync orchestration: pull -> merge (LWW per record) -> apply locally -> batched push.
 * Zero Firebase imports so unit tests and emulator tests can drive full sync cycles cleanly.
 */
import type { Progress } from "../types.ts";
import {
  MAX_BATCH_WRITES,
  chunkWrites,
  mergeSync,
  type CloudExerciseDoc,
  type CloudSettingsDoc,
  type CloudWrite,
  type DirtyState,
  type UidSyncMeta,
} from "./merge.ts";

export const SKEW_WINDOW_MS = 2 * 60_000;

export interface CloudAdapter {
  /** Docs in users/{uid}/progress with server time > sinceMs (or all docs when sinceMs <= 0). */
  pullProgress(uid: string, sinceMs: number): Promise<CloudExerciseDoc[]>;
  /** Single doc at users/{uid}/meta/settings, or null if absent. */
  pullSettings(uid: string): Promise<CloudSettingsDoc | null>;
  /** One atomic batch (<= 500 writes). Adapter stamps server time `srv`. */
  commit(uid: string, writes: readonly CloudWrite[]): Promise<void>;
  /** One atomic batch of deletes (<= 500 ids) in users/{uid}/progress. */
  deleteProgress(uid: string, ids: readonly string[]): Promise<void>;
}

export interface SyncLocalAdapter {
  readProgress(): Progress;
  applyProgress(next: Progress, changed: { exercises: boolean; settings: boolean }): void;
  readDirty(): DirtyState;
  clearDirty(clearedExercises: readonly { id: string; updatedAt: number }[], clearedSettingsAt: number | null): void;
  readResetPending?(): number;
  clearResetPending?(resetAt: number): void;
  getUidMeta(uid: string): UidSyncMeta | null;
  setUidMeta(uid: string, meta: UidSyncMeta): void;
}

export type SyncStatus =
  | { kind: "idle" }
  | { kind: "syncing" }
  | { kind: "synced"; at: number }
  | { kind: "offline" }
  | { kind: "error"; message: string };

export interface SyncReport {
  pulledProgress: number;
  pulledSettings: boolean;
  pushedWrites: number;
  batches: number;
  changed: { exercises: boolean; settings: boolean };
}

export class OfflineError extends Error {
  constructor(message = "Offline") {
    super(message);
    this.name = "OfflineError";
  }
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  if (ms <= 0) return p;
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new OfflineError("Timed out")), ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

export function isUnavailable(e: unknown): boolean {
  const code = (e as { code?: string } | null)?.code;
  return code === "unavailable" || code === "deadline-exceeded" || code === "auth/network-request-failed";
}

export function syncErrorMessage(e: unknown): string {
  const code = (e as { code?: string } | null)?.code;
  if (code === "permission-denied") return "Permission denied by the server.";
  if (code === "resource-exhausted") return "Daily sync quota reached; will retry later.";
  return e instanceof Error ? e.message : String(e);
}

export interface EngineOptions {
  local: SyncLocalAdapter;
  cloud: CloudAdapter;
  uid: string;
  now?: () => number;
  timeoutMs?: number;
  isOnline?: () => boolean;
  onApplied?: (changed: { exercises: boolean; settings: boolean }) => void;
  onStatus?: (status: SyncStatus) => void;
}

export class SyncEngine {
  status: SyncStatus = { kind: "idle" };
  private readonly o: EngineOptions;
  private running: Promise<SyncReport> | null = null;
  private again = false;

  constructor(options: EngineOptions) {
    this.o = options;
  }

  private setStatus(status: SyncStatus) {
    this.status = status;
    this.o.onStatus?.(status);
  }

  /** Run one cycle; concurrent callers share it and schedule one follow-up cycle. */
  sync(): Promise<SyncReport> {
    if (this.running) {
      this.again = true;
      return this.running;
    }
    const run = async (): Promise<SyncReport> => {
      let report: SyncReport;
      do {
        this.again = false;
        report = await this.cycle();
      } while (this.again);
      return report;
    };
    this.running = run().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async cycle(): Promise<SyncReport> {
    const { local, cloud, uid } = this.o;
    const now = this.o.now ?? Date.now;
    const timeout = this.o.timeoutMs ?? 30_000;

    if (this.o.isOnline && !this.o.isOnline()) {
      this.setStatus({ kind: "offline" });
      throw new OfflineError();
    }

    this.setStatus({ kind: "syncing" });
    try {
      const resetAt = local.readResetPending?.() ?? 0;
      if (resetAt > 0) {
        const existing = await withTimeout(cloud.pullProgress(uid, 0), timeout);
        const ids = existing.map((d) => d.id);
        for (let i = 0; i < ids.length; i += MAX_BATCH_WRITES) {
          await withTimeout(cloud.deleteProgress(uid, ids.slice(i, i + MAX_BATCH_WRITES)), timeout);
        }
        local.clearResetPending?.(resetAt);
        local.setUidMeta(uid, { initialized: false, cursorProgress: 0 });
      }

      const uidMeta: UidSyncMeta = local.getUidMeta(uid) ?? { initialized: false, cursorProgress: 0 };
      const full = !uidMeta.initialized;
      const sinceMs = full ? 0 : Math.max(0, uidMeta.cursorProgress - SKEW_WINDOW_MS);

      const [remoteProgress, remoteSettings] = await Promise.all([
        withTimeout(cloud.pullProgress(uid, sinceMs), timeout),
        withTimeout(cloud.pullSettings(uid), timeout),
      ]);

      // Read fresh local progress right before merging so edits during network pull are preserved.
      const merged = mergeSync({
        local: local.readProgress(),
        dirty: local.readDirty(),
        remoteProgress,
        remoteSettings,
        full,
        now: now(),
      });

      if (merged.changed.exercises || merged.changed.settings) {
        local.applyProgress(merged.next, merged.changed);
        this.o.onApplied?.(merged.changed);
      }
      if (merged.appliedRemoteExercises.length || merged.appliedRemoteSettings) {
        local.clearDirty(
          merged.appliedRemoteExercises,
          merged.appliedRemoteSettings ? (merged.next.settingsUpdatedAt ?? 0) : null,
        );
      }

      // Push local-only / local-newer / dirty writes in batches of <= 500.
      const batches = chunkWrites(merged.writes);
      let pushedWrites = 0;
      for (const batch of batches) {
        await withTimeout(cloud.commit(uid, batch), timeout);
        const clearedExercises: { id: string; updatedAt: number }[] = [];
        let clearedSettingsAt: number | null = null;
        for (const w of batch) {
          if (w.collection === "progress") clearedExercises.push({ id: w.id, updatedAt: w.data.updatedAt });
          else clearedSettingsAt = w.data.updatedAt;
        }
        local.clearDirty(clearedExercises, clearedSettingsAt);
        pushedWrites += batch.length;
      }

      const maxSrv = remoteProgress.reduce((m, d) => Math.max(m, d.srv), full ? 0 : uidMeta.cursorProgress);
      const syncedAt = now();
      local.setUidMeta(uid, {
        initialized: true,
        cursorProgress: maxSrv,
        lastSyncedAt: syncedAt,
      });

      this.setStatus({ kind: "synced", at: syncedAt });
      return {
        pulledProgress: remoteProgress.length,
        pulledSettings: remoteSettings !== null,
        pushedWrites,
        batches: batches.length,
        changed: merged.changed,
      };
    } catch (e) {
      const offline = e instanceof OfflineError || isUnavailable(e) || (this.o.isOnline ? !this.o.isOnline() : false);
      this.setStatus(offline ? { kind: "offline" } : { kind: "error", message: syncErrorMessage(e) });
      throw e;
    }
  }
}

// ---------------------------------------------------------------------------
// localStorage-backed SyncLocalAdapter for browser usage

const SYNC_META_KEY = "learn-python:sync-meta:v1";

interface StoredSyncMeta {
  dirty: DirtyState;
  resetPendingAt: number;
  uids: Record<string, UidSyncMeta>;
}

function loadStoredMeta(): StoredSyncMeta {
  try {
    const raw = localStorage.getItem(SYNC_META_KEY);
    if (!raw) return { dirty: { exercises: {}, settings: 0 }, resetPendingAt: 0, uids: {} };
    const parsed = JSON.parse(raw) as Partial<StoredSyncMeta>;
    return {
      dirty: {
        exercises: parsed.dirty?.exercises && typeof parsed.dirty.exercises === "object" ? { ...parsed.dirty.exercises } : {},
        settings: typeof parsed.dirty?.settings === "number" ? parsed.dirty.settings : 0,
      },
      resetPendingAt: typeof parsed.resetPendingAt === "number" ? parsed.resetPendingAt : 0,
      uids: parsed.uids && typeof parsed.uids === "object" ? { ...parsed.uids } : {},
    };
  } catch {
    return { dirty: { exercises: {}, settings: 0 }, resetPendingAt: 0, uids: {} };
  }
}

function saveStoredMeta(meta: StoredSyncMeta) {
  try {
    localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    /* storage full or blocked */
  }
}

export interface BrowserSyncLocal extends SyncLocalAdapter {
  markExerciseDirty(id: string, updatedAt: number): void;
  markSettingsDirty(updatedAt: number): void;
  markAllDirty(progress: Progress): void;
  markReset(at: number, settingsUpdatedAt: number): void;
  hasDirty(): boolean;
}

export function createBrowserSyncLocal(
  readProgress: () => Progress,
  applyProgress: (next: Progress, changed: { exercises: boolean; settings: boolean }) => void,
): BrowserSyncLocal {
  const meta = loadStoredMeta();

  return {
    readProgress,
    applyProgress,
    readDirty(): DirtyState {
      return {
        exercises: { ...meta.dirty.exercises },
        settings: meta.dirty.settings,
      };
    },
    clearDirty(clearedExercises, clearedSettingsAt) {
      const current = readProgress();
      let changed = false;
      for (const item of clearedExercises) {
        const curUpdated = current.exercises[item.id]?.updatedAt ?? 0;
        const dirtyAt = meta.dirty.exercises[item.id];
        // Only clear if local did not advance while the network write was in flight.
        if (dirtyAt !== undefined && curUpdated <= item.updatedAt && dirtyAt <= item.updatedAt) {
          delete meta.dirty.exercises[item.id];
          changed = true;
        }
      }
      if (clearedSettingsAt !== null && meta.dirty.settings > 0) {
        const curSet = current.settingsUpdatedAt ?? 0;
        if (curSet <= clearedSettingsAt && meta.dirty.settings <= clearedSettingsAt) {
          meta.dirty.settings = 0;
          changed = true;
        }
      }
      if (changed) saveStoredMeta(meta);
    },
    readResetPending() {
      return meta.resetPendingAt;
    },
    clearResetPending(resetAt) {
      if (meta.resetPendingAt > 0 && meta.resetPendingAt <= resetAt) {
        meta.resetPendingAt = 0;
        saveStoredMeta(meta);
      }
    },
    getUidMeta(uid) {
      return meta.uids[uid] ?? null;
    },
    setUidMeta(uid, next) {
      meta.uids[uid] = next;
      saveStoredMeta(meta);
    },
    markExerciseDirty(id, updatedAt) {
      meta.dirty.exercises[id] = updatedAt;
      saveStoredMeta(meta);
    },
    markSettingsDirty(updatedAt) {
      meta.dirty.settings = updatedAt;
      saveStoredMeta(meta);
    },
    markAllDirty(progress) {
      for (const [id, rec] of Object.entries(progress.exercises)) {
        meta.dirty.exercises[id] = rec.updatedAt;
      }
      if ((progress.settingsUpdatedAt ?? 0) > 0) {
        meta.dirty.settings = progress.settingsUpdatedAt!;
      }
      saveStoredMeta(meta);
    },
    markReset(at, settingsUpdatedAt) {
      meta.dirty.exercises = {};
      meta.dirty.settings = settingsUpdatedAt;
      meta.resetPendingAt = Math.max(at, meta.resetPendingAt + 1);
      saveStoredMeta(meta);
    },
    hasDirty() {
      return meta.resetPendingAt > 0 || meta.dirty.settings > 0 || Object.keys(meta.dirty.exercises).length > 0;
    },
  };
}
