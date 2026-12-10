import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { friendlyAuthError, isPopupRetryable } from "../src/sync/authRecovery.ts";
import { firebaseSetup } from "../src/sync/config.ts";
import { OfflineError, SyncEngine, type CloudAdapter, type SyncLocalAdapter, type SyncStatus } from "../src/sync/engine.ts";
import {
  MAX_CODE_BYTES,
  chunkWrites,
  compareExercise,
  mergeExercise,
  mergeSettings,
  mergeSync,
  normalizeExercise,
  normalizeSettings,
  type CloudExerciseDoc,
  type CloudSettingsDoc,
  type CloudWrite,
  type DirtyState,
  type SyncedSettings,
  type UidSyncMeta,
} from "../src/sync/merge.ts";
import type { ExerciseProgress, Progress } from "../src/types.ts";

function ex(patch: Partial<ExerciseProgress> = {}): ExerciseProgress {
  return { solved: false, attempts: 0, hintsUsed: 0, updatedAt: 1000, ...patch };
}

function makeProgress(exercises: Record<string, ExerciseProgress> = {}, settingsUpdatedAt = 0): Progress {
  return {
    version: 1,
    exercises,
    settings: { theme: "system", fontSize: 15, homeGradient: true },
    settingsUpdatedAt,
  };
}

describe("firebaseSetup", () => {
  it("returns null when required config vars are missing", () => {
    assert.equal(firebaseSetup({}), null);
    assert.equal(firebaseSetup({ VITE_FIREBASE_API_KEY: "k", VITE_FIREBASE_PROJECT_ID: "p" }), null);
  });

  it("returns production config when required vars are present", () => {
    const setup = firebaseSetup({
      VITE_FIREBASE_API_KEY: " api-key ",
      VITE_FIREBASE_AUTH_DOMAIN: "app.firebaseapp.com",
      VITE_FIREBASE_PROJECT_ID: "proj-1",
      VITE_FIREBASE_STORAGE_BUCKET: "proj-1.appspot.com",
      VITE_FIREBASE_MESSAGING_SENDER_ID: "123",
      VITE_FIREBASE_APP_ID: "1:123:web:abc",
    });
    assert.ok(setup);
    assert.equal(setup.emulator, false);
    assert.equal(setup.config.apiKey, "api-key");
    assert.equal(setup.config.projectId, "proj-1");
  });

  it("uses demo project id when VITE_FIREBASE_EMULATOR=1", () => {
    const setup = firebaseSetup({ VITE_FIREBASE_EMULATOR: "1", VITE_FIREBASE_PROJECT_ID: "real-prod" });
    assert.ok(setup);
    assert.equal(setup.emulator, true);
    assert.equal(setup.config.projectId, "demo-learn-python");
    assert.equal(setup.config.authDomain, "127.0.0.1");
  });
});

describe("authRecovery", () => {
  it("maps popup-blocked and popup-closed errors to clear retry messages", () => {
    const blocked = { code: "auth/popup-blocked" };
    const closed = { code: "auth/popup-closed-by-user" };
    const network = { code: "auth/network-request-failed" };

    assert.equal(isPopupRetryable(blocked), true);
    assert.equal(isPopupRetryable(closed), true);
    assert.equal(isPopupRetryable(network), false);

    assert.match(friendlyAuthError(blocked), /Popup was blocked/i);
    assert.match(friendlyAuthError(closed), /closed/i);
    assert.match(friendlyAuthError(network), /No connection/i);
    assert.match(friendlyAuthError(new Error("boom")), /Sign-in failed/i);
  });
});

describe("mergeExercise & mergeSettings", () => {
  it("picks the record with the newer updatedAt (LWW)", () => {
    const older = ex({ solved: true, attempts: 2, code: "print(1)", updatedAt: 1000 });
    const newer = ex({ solved: true, attempts: 3, code: "print(2)", updatedAt: 2000 });
    assert.deepEqual(mergeExercise(older, newer), newer);
    assert.deepEqual(mergeExercise(newer, older), newer);
  });

  it("is commutative, associative, and idempotent on equal updatedAt ties", () => {
    const a = ex({ solved: false, attempts: 2, hintsUsed: 1, code: "a", updatedAt: 5000 });
    const b = ex({ solved: true, attempts: 1, hintsUsed: 0, code: "b", updatedAt: 5000 });
    const c = ex({ solved: true, attempts: 4, hintsUsed: 2, code: "c", updatedAt: 5000 });

    assert.deepEqual(mergeExercise(a, b), mergeExercise(b, a));
    assert.deepEqual(mergeExercise(mergeExercise(a, b), c), mergeExercise(a, mergeExercise(b, c)));
    assert.deepEqual(mergeExercise(b, b), b);
    assert.equal(compareExercise(b, a) > 0, true);
    assert.equal(compareExercise(c, b) > 0, true);
  });

  it("clamps oversized code drafts and out-of-range numbers on normalize", () => {
    const huge = "a".repeat(MAX_CODE_BYTES + 1000);
    const rec = normalizeExercise({ solved: true, attempts: -5, hintsUsed: 999, code: huge, updatedAt: 42.9 });
    assert.ok(rec);
    assert.equal(rec.attempts, 0);
    assert.equal(rec.hintsUsed, 100);
    assert.equal(rec.updatedAt, 42);
    assert.ok(rec.code && new TextEncoder().encode(rec.code).byteLength <= MAX_CODE_BYTES);
  });

  it("normalizes and LWW-merges settings", () => {
    const local: SyncedSettings = { theme: "system", fontSize: 15, homeGradient: true, updatedAt: 0 };
    const remote: SyncedSettings = { theme: "dark", fontSize: 18, homeGradient: false, last: "u2-ex04", updatedAt: 3000 };
    assert.deepEqual(mergeSettings(local, remote), remote);

    const newerLocal: SyncedSettings = { theme: "light", fontSize: 16, homeGradient: true, updatedAt: 4000 };
    assert.deepEqual(mergeSettings(newerLocal, remote), newerLocal);

    const clamped = normalizeSettings({ theme: "invalid" as "dark", fontSize: 99, homeGradient: false, updatedAt: 10 });
    assert.ok(clamped);
    assert.equal(clamped.theme, "system");
    assert.equal(clamped.fontSize, 22);
  });
});

describe("mergeSync", () => {
  it("on first sign-in (full=true): uploads local-only, pulls remote-only, LWW on overlap", () => {
    const local = makeProgress(
      {
        "u1-ex01": ex({ solved: true, attempts: 1, code: "local only", updatedAt: 1000 }),
        "u2-ex01": ex({ solved: false, attempts: 1, code: "local older", updatedAt: 1500 }),
        "u2-ex02": ex({ solved: true, attempts: 2, code: "local newer", updatedAt: 3000 }),
      },
      2500,
    );
    local.settings = { theme: "dark", fontSize: 17, homeGradient: false };

    const remoteProgress: CloudExerciseDoc[] = [
      { id: "u2-ex01", data: ex({ solved: true, attempts: 2, code: "remote newer", updatedAt: 2000 }), srv: 2100 },
      { id: "u2-ex02", data: ex({ solved: false, attempts: 1, code: "remote older", updatedAt: 1000 }), srv: 1100 },
      { id: "u3-ex01", data: ex({ solved: true, attempts: 1, code: "remote only", updatedAt: 1800 }), srv: 1900 },
    ];
    const remoteSettings: CloudSettingsDoc = {
      data: { theme: "light", fontSize: 14, homeGradient: true, updatedAt: 1200 },
      srv: 1300,
    };

    const res = mergeSync({
      local,
      dirty: { exercises: {}, settings: 0 },
      remoteProgress,
      remoteSettings,
      full: true,
      now: 5000,
    });

    assert.equal(res.changed.exercises, true);
    assert.equal(res.changed.settings, false);
    assert.equal(res.next.exercises["u1-ex01"].code, "local only");
    assert.equal(res.next.exercises["u2-ex01"].code, "remote newer");
    assert.equal(res.next.exercises["u2-ex02"].code, "local newer");
    assert.equal(res.next.exercises["u3-ex01"].code, "remote only");
    assert.equal(res.next.settings.theme, "dark");

    const writtenIds = res.writes.map((w) => `${w.collection}/${w.id}`).sort();
    assert.deepEqual(writtenIds, ["meta/settings", "progress/u1-ex01", "progress/u2-ex02"]);
  });

  it("on incremental sync (full=false): only pushes dirty and repair writes", () => {
    const local = makeProgress({
      "u1-ex01": ex({ solved: true, updatedAt: 1000 }),
      "u1-ex02": ex({ solved: true, code: "edited locally", updatedAt: 2000 }),
    });
    const res = mergeSync({
      local,
      dirty: { exercises: { "u1-ex02": 2000 }, settings: 0 },
      remoteProgress: [],
      remoteSettings: null,
      full: false,
      now: 3000,
    });
    assert.equal(res.changed.exercises, false);
    assert.deepEqual(
      res.writes.map((w) => `${w.collection}/${w.id}`),
      ["progress/u1-ex02"],
    );
  });

  it("chunks writes into batches of at most 500", () => {
    const writes: CloudWrite[] = Array.from({ length: 1205 }, (_, i) => ({
      collection: "progress",
      id: `ex-${i}`,
      data: ex({ updatedAt: i + 1 }),
    }));
    const batches = chunkWrites(writes);
    assert.deepEqual(
      batches.map((b) => b.length),
      [500, 500, 205],
    );
  });
});

describe("SyncEngine (in-memory cloud)", () => {
  function makeMemoryCloud() {
    let serverClock = 100;
    const progressDocs = new Map<string, Map<string, CloudExerciseDoc>>();
    const settingsDocs = new Map<string, CloudSettingsDoc>();
    const commits: CloudWrite[][] = [];
    const deleteBatches: string[][] = [];

    const cloud: CloudAdapter = {
      async pullProgress(uid, sinceMs) {
        const docs = progressDocs.get(uid);
        if (!docs) return [];
        return [...docs.values()].filter((d) => sinceMs <= 0 || d.srv > sinceMs);
      },
      async pullSettings(uid) {
        return settingsDocs.get(uid) ?? null;
      },
      async commit(uid, writes) {
        commits.push([...writes]);
        serverClock += 100;
        let map = progressDocs.get(uid);
        if (!map) {
          map = new Map();
          progressDocs.set(uid, map);
        }
        for (const w of writes) {
          if (w.collection === "progress") {
            map.set(w.id, { id: w.id, data: w.data, srv: serverClock });
          } else {
            settingsDocs.set(uid, { data: w.data, srv: serverClock });
          }
        }
      },
      async deleteProgress(uid, ids) {
        deleteBatches.push([...ids]);
        const map = progressDocs.get(uid);
        if (!map) return;
        for (const id of ids) map.delete(id);
      },
    };
    return { cloud, commits, deleteBatches };
  }

  function makeMemoryLocal(initial: Progress) {
    let state = structuredClone(initial);
    const dirty: DirtyState = { exercises: {}, settings: 0 };
    let resetPendingAt = 0;
    const uids = new Map<string, UidSyncMeta>();

    const local: SyncLocalAdapter = {
      readProgress: () => state,
      applyProgress(next) {
        state = structuredClone(next);
      },
      readDirty: () => ({ exercises: { ...dirty.exercises }, settings: dirty.settings }),
      clearDirty(clearedExercises, clearedSettingsAt) {
        for (const item of clearedExercises) {
          if ((state.exercises[item.id]?.updatedAt ?? 0) <= item.updatedAt) {
            delete dirty.exercises[item.id];
          }
        }
        if (clearedSettingsAt !== null && (state.settingsUpdatedAt ?? 0) <= clearedSettingsAt) {
          dirty.settings = 0;
        }
      },
      readResetPending: () => resetPendingAt,
      clearResetPending(at) {
        if (resetPendingAt > 0 && resetPendingAt <= at) resetPendingAt = 0;
      },
      getUidMeta: (uid) => uids.get(uid) ?? null,
      setUidMeta: (uid, meta) => {
        uids.set(uid, meta);
      },
    };
    return {
      local,
      getState: () => state,
      editExercise(id: string, rec: ExerciseProgress) {
        state.exercises[id] = rec;
        dirty.exercises[id] = rec.updatedAt;
      },
      resetAll(at: number) {
        state = { version: 1, exercises: {}, settings: state.settings, settingsUpdatedAt: at };
        dirty.exercises = {};
        dirty.settings = at;
        resetPendingAt = at;
      },
      readDirty: () => local.readDirty(),
    };
  }

  it("converges two devices across offline edits and stays idempotent", async () => {
    const { cloud } = makeMemoryCloud();
    const devA = makeMemoryLocal(makeProgress({ "u2-ex04": ex({ solved: true, attempts: 1, code: "a1", updatedAt: 1000 }) }));
    const devB = makeMemoryLocal(makeProgress({ "u3-ex05": ex({ solved: false, hintsUsed: 2, code: "b1", updatedAt: 1500 }) }));

    const statuses: SyncStatus["kind"][] = [];
    const engA = new SyncEngine({ local: devA.local, cloud, uid: "u1", onStatus: (s) => statuses.push(s.kind) });
    const engB = new SyncEngine({ local: devB.local, cloud, uid: "u1" });

    const r1 = await engA.sync();
    assert.equal(r1.pushedWrites, 2); // u2-ex04 + meta/settings
    assert.deepEqual(statuses, ["syncing", "synced"]);

    const r2 = await engB.sync();
    assert.equal(r2.changed.exercises, true);
    assert.equal(devB.getState().exercises["u2-ex04"].solved, true);
    assert.equal(r2.pushedWrites, 1); // u3-ex05

    const r3 = await engA.sync();
    assert.equal(r3.changed.exercises, true);
    assert.equal(devA.getState().exercises["u3-ex05"].hintsUsed, 2);
    assert.equal(r3.pushedWrites, 0);

    // Offline conflict on u2-ex04: B edits later -> B wins on both devices.
    devA.editExercise("u2-ex04", ex({ solved: true, attempts: 2, code: "a-later", updatedAt: 2000 }));
    devB.editExercise("u2-ex04", ex({ solved: true, attempts: 3, code: "b-newest", updatedAt: 3000 }));

    await engA.sync();
    await engB.sync();
    await engA.sync();

    assert.equal(devA.getState().exercises["u2-ex04"].code, "b-newest");
    assert.equal(devB.getState().exercises["u2-ex04"].code, "b-newest");

    // Idempotent: nothing left to push.
    const r4 = await engA.sync();
    assert.equal(r4.pushedWrites, 0);
  });

  it("reports offline status and throws OfflineError when offline", async () => {
    const { cloud } = makeMemoryCloud();
    const dev = makeMemoryLocal(makeProgress());
    const statuses: SyncStatus["kind"][] = [];
    const eng = new SyncEngine({
      local: dev.local,
      cloud,
      uid: "u1",
      isOnline: () => false,
      onStatus: (s) => statuses.push(s.kind),
    });
    await assert.rejects(() => eng.sync(), OfflineError);
    assert.deepEqual(statuses, ["offline"]);
  });

  it("preserves dirty flag if local exercise changes while commit is in flight", async () => {
    const dev = makeMemoryLocal(makeProgress({ "u2-ex04": ex({ code: "v1", updatedAt: 1000 }) }));
    let resolveCommit!: () => void;
    const cloud: CloudAdapter = {
      async pullProgress() {
        return [];
      },
      async pullSettings() {
        return null;
      },
      async commit() {
        await new Promise<void>((r) => {
          resolveCommit = r;
        });
      },
      async deleteProgress() {},
    };
    const eng = new SyncEngine({ local: dev.local, cloud, uid: "u1" });
    const p = eng.sync();
    // Wait a tick for pull to finish and commit to start.
    await new Promise((r) => setTimeout(r, 10));
    dev.editExercise("u2-ex04", ex({ code: "v2-during-commit", updatedAt: 2000 }));
    resolveCommit();
    await p;

    assert.equal(dev.readDirty().exercises["u2-ex04"], 2000);
  });

  it("clears all cloud progress docs in <=500 batches on reset so solved exercises stay cleared", async () => {
    const { cloud, deleteBatches } = makeMemoryCloud();
    const initial: Record<string, ExerciseProgress> = {};
    for (let i = 0; i < 505; i++) {
      initial[`ex-${i}`] = ex({ solved: true, attempts: 1, updatedAt: 1000 + i });
    }
    const dev = makeMemoryLocal(makeProgress(initial, 2000));
    const eng = new SyncEngine({ local: dev.local, cloud, uid: "u1" });

    await eng.sync();
    assert.equal((await cloud.pullProgress("u1", 0)).length, 505);

    dev.resetAll(5000);
    await eng.sync();

    assert.deepEqual(
      deleteBatches.map((b) => b.length),
      [500, 5],
    );
    assert.deepEqual(await cloud.pullProgress("u1", 0), []);
    assert.deepEqual(dev.getState().exercises, {});

    // Subsequent sync does not bring solved exercises back.
    await eng.sync();
    assert.deepEqual(dev.getState().exercises, {});
  });
});
