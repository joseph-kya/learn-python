/**
 * Integration test against local Firebase Auth + Firestore emulators (NEVER touches a real project):
 *   npm run test:emulator
 *
 * Tests:
 *  1. Two separate devices signed in as the same emulator user upload local progress, merge per record
 *     with LWW on updatedAt, converge after offline conflicting edits, and stay idempotent.
 *  2. firestore.rules ownership enforcement (signed-out, stranger uid, own uid, unknown collections).
 *  3. firestore.rules field type and size validation for progress/{exerciseId} and meta/settings.
 */
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  getDoc,
  initializeFirestore,
  serverTimestamp,
  setDoc,
  type Firestore,
} from "firebase/firestore/lite";
import { SyncEngine, type SyncLocalAdapter } from "../src/sync/engine.ts";
import { firestoreAdapter } from "../src/sync/firestoreAdapter.ts";
import type { DirtyState, UidSyncMeta } from "../src/sync/merge.ts";
import type { ExerciseProgress, Progress } from "../src/types.ts";

const PROJECT = "demo-learn-python";
const run = Date.now().toString(36);
const apps: FirebaseApp[] = [];

function makeClient(name: string): { app: FirebaseApp; auth: ReturnType<typeof getAuth>; db: Firestore } {
  const app = initializeApp(
    { apiKey: "demo-key", authDomain: "127.0.0.1", projectId: PROJECT, appId: "demo-app" },
    `${name}-${run}`,
  );
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  return { app, auth, db };
}

function makeDevice(initial: Progress) {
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
    state: () => state,
    editExercise(id: string, rec: ExerciseProgress) {
      state.exercises[id] = rec;
      state.last = id;
      dirty.exercises[id] = rec.updatedAt;
    },
    editSettings(patch: Partial<Progress["settings"]>, updatedAt: number) {
      state.settings = { ...state.settings, ...patch };
      state.settingsUpdatedAt = updatedAt;
      dirty.settings = updatedAt;
    },
    resetAll(at: number) {
      state = { version: 1, exercises: {}, settings: state.settings, settingsUpdatedAt: at };
      dirty.exercises = {};
      dirty.settings = at;
      resetPendingAt = at;
    },
  };
}

async function expectPermissionDenied(p: Promise<unknown>, label: string) {
  await assert.rejects(
    p,
    (err: unknown) => {
      const code = (err as { code?: string } | null)?.code;
      assert.equal(code, "permission-denied", `${label}: expected permission-denied, got ${String(code)}`);
      return true;
    },
    `${label}: should have been rejected`,
  );
}

after(async () => {
  for (const app of apps) {
    await signOut(getAuth(app)).catch(() => undefined);
  }
});

describe("Firebase emulator sync and Firestore rules", () => {
  const email = `learner-${run}@example.test`;
  const password = "emulator-only-password";

  it("syncs and LWW-merges progress + settings between two devices", async () => {
    assert.ok(
      (process.env.FIRESTORE_EMULATOR_HOST ?? "").includes("8080"),
      "must run under firebase emulators:exec",
    );

    const mac = makeClient("mac");
    const ipad = makeClient("ipad");
    const { user } = await createUserWithEmailAndPassword(mac.auth, email, password);
    await signInWithEmailAndPassword(ipad.auth, email, password);
    assert.equal(ipad.auth.currentUser?.uid, user.uid);
    const uid = user.uid;

    // Device 1 starts with local progress + dark theme.
    const macDev = makeDevice({
      version: 1,
      exercises: {
        "u2-ex04": {
          solved: true,
          attempts: 2,
          hintsUsed: 1,
          code: 'name = input()\nprint("Hello, " + name + "!")',
          solvedAt: 10_000,
          updatedAt: 10_000,
        },
        "u3-ex05": {
          solved: false,
          attempts: 1,
          hintsUsed: 2,
          code: "# wip on mac",
          updatedAt: 11_000,
        },
      },
      last: "u3-ex05",
      settings: { theme: "dark", fontSize: 17, homeGradient: false },
      settingsUpdatedAt: 12_000,
    });

    // Device 2 has older u2-ex04 and a local-only solved u4-ex01.
    const ipadDev = makeDevice({
      version: 1,
      exercises: {
        "u2-ex04": {
          solved: false,
          attempts: 1,
          hintsUsed: 0,
          code: "# older ipad draft",
          updatedAt: 5_000,
        },
        "u4-ex01": {
          solved: true,
          attempts: 1,
          hintsUsed: 0,
          code: "print(42)",
          solvedAt: 15_000,
          updatedAt: 15_000,
        },
      },
      last: "u4-ex01",
      settings: { theme: "system", fontSize: 15, homeGradient: true },
      settingsUpdatedAt: 0,
    });

    const macEngine = new SyncEngine({ local: macDev.local, cloud: firestoreAdapter(mac.db), uid });
    const ipadEngine = new SyncEngine({ local: ipadDev.local, cloud: firestoreAdapter(ipad.db), uid });

    // 1. Mac signs in and uploads local progress + settings.
    const r1 = await macEngine.sync();
    assert.equal(r1.pushedWrites, 3); // u2-ex04, u3-ex05, meta/settings

    // 2. iPad signs in: pulls Mac's newer u2-ex04, u3-ex05, dark settings; uploads iPad's u4-ex01.
    const r2 = await ipadEngine.sync();
    assert.equal(r2.changed.exercises, true);
    assert.equal(r2.changed.settings, true);
    assert.equal(r2.pushedWrites, 1); // u4-ex01
    assert.equal(ipadDev.state().exercises["u2-ex04"].solved, true);
    assert.equal(ipadDev.state().exercises["u3-ex05"].hintsUsed, 2);
    assert.equal(ipadDev.state().exercises["u4-ex01"].solved, true);
    assert.equal(ipadDev.state().settings.theme, "dark");
    assert.equal(ipadDev.state().settings.fontSize, 17);
    assert.equal(ipadDev.state().settings.homeGradient, false);

    // 3. Mac syncs again and receives iPad's u4-ex01.
    const r3 = await macEngine.sync();
    assert.equal(r3.changed.exercises, true);
    assert.equal(macDev.state().exercises["u4-ex01"].solved, true);
    assert.equal(r3.pushedWrites, 0);

    // 4. Both edit u3-ex05 offline; iPad's edit is later -> LWW converges both to iPad.
    macDev.editExercise("u3-ex05", {
      solved: false,
      attempts: 2,
      hintsUsed: 2,
      code: "# mac offline edit",
      updatedAt: 20_000,
    });
    ipadDev.editExercise("u3-ex05", {
      solved: true,
      attempts: 3,
      hintsUsed: 2,
      code: "# ipad solved it",
      solvedAt: 30_000,
      updatedAt: 30_000,
    });
    ipadDev.editSettings({ fontSize: 19 }, 31_000);

    await macEngine.sync();
    await ipadEngine.sync();
    await macEngine.sync();

    assert.equal(macDev.state().exercises["u3-ex05"].solved, true);
    assert.equal(macDev.state().exercises["u3-ex05"].code, "# ipad solved it");
    assert.equal(ipadDev.state().exercises["u3-ex05"].code, "# ipad solved it");
    assert.equal(macDev.state().settings.fontSize, 19);

    // 5. Idempotency: another sync writes nothing.
    const rIdle = await macEngine.sync();
    assert.equal(rIdle.pushedWrites, 0);

    // 6. Reset progress while signed in clears all cloud progress docs so they do not come back.
    macDev.resetAll(50_000);
    await macEngine.sync();
    assert.deepEqual(await firestoreAdapter(mac.db).pullProgress(uid, 0), []);
    assert.deepEqual(macDev.state().exercises, {});

    // Syncing again does not resurrect cleared exercises.
    await macEngine.sync();
    assert.deepEqual(macDev.state().exercises, {});
  });

  it("enforces ownership and field type/size validation in firestore.rules", async () => {
    const owner = makeClient("owner");
    const stranger = makeClient("stranger");
    const { user: ownerUser } = await createUserWithEmailAndPassword(
      owner.auth,
      `owner-${run}@example.test`,
      password,
    );
    const { user: strangerUser } = await createUserWithEmailAndPassword(
      stranger.auth,
      `stranger-${run}@example.test`,
      password,
    );
    const uid = ownerUser.uid;
    const ownerCloud = firestoreAdapter(owner.db);
    const strangerCloud = firestoreAdapter(stranger.db);

    // Owner can write valid progress and settings (both with and without optional fields).
    await ownerCloud.commit(uid, [
      {
        collection: "progress",
        id: "u1-ex01",
        data: { solved: true, attempts: 1, hintsUsed: 0, code: "print(1)", updatedAt: 1000 },
      },
      {
        collection: "progress",
        id: "u1-ex02",
        data: { solved: false, attempts: 0, hintsUsed: 1, updatedAt: 1000 },
      },
      {
        collection: "meta",
        id: "settings",
        data: { theme: "light", fontSize: 16, homeGradient: true, updatedAt: 1000 },
      },
    ]);
    await ownerCloud.commit(uid, [
      {
        collection: "meta",
        id: "settings",
        data: { theme: "light", fontSize: 16, homeGradient: true, last: "u1-ex01", updatedAt: 1001 },
      },
    ]);

    // Stranger cannot read or write owner's tree.
    await expectPermissionDenied(strangerCloud.pullProgress(uid, 0), "stranger pullProgress");
    await expectPermissionDenied(strangerCloud.pullSettings(uid), "stranger pullSettings");
    await expectPermissionDenied(
      getDoc(doc(stranger.db, "users", uid, "progress", "u1-ex01")),
      "stranger getDoc progress",
    );
    await expectPermissionDenied(
      strangerCloud.commit(uid, [
        { collection: "progress", id: "u1-ex01", data: { solved: false, attempts: 0, hintsUsed: 0, updatedAt: 9999 } },
      ]),
      "stranger write progress",
    );

    // Stranger CAN read its own empty tree.
    assert.deepEqual(await strangerCloud.pullProgress(strangerUser.uid, 0), []);

    // Arbitrary unknown subcollections are denied even for owner.
    await expectPermissionDenied(
      setDoc(doc(owner.db, "users", uid, "other", "doc1"), { foo: "bar" }),
      "unknown subcollection",
    );

    // Progress field type & size validation.
    await expectPermissionDenied(
      setDoc(doc(owner.db, "users", uid, "progress", "bad-type"), {
        solved: "yes",
        attempts: 1,
        hintsUsed: 0,
        updatedAt: 1000,
      }),
      "solved must be bool",
    );
    await expectPermissionDenied(
      setDoc(doc(owner.db, "users", uid, "progress", "neg-attempts"), {
        solved: false,
        attempts: -1,
        hintsUsed: 0,
        updatedAt: 1000,
      }),
      "attempts must be >= 0",
    );
    await expectPermissionDenied(
      setDoc(doc(owner.db, "users", uid, "progress", "extra-field"), {
        solved: false,
        attempts: 0,
        hintsUsed: 0,
        updatedAt: 1000,
        injected: true,
      }),
      "progress extra field rejected",
    );
    await expectPermissionDenied(
      setDoc(doc(owner.db, "users", uid, "progress", "oversized-code"), {
        solved: false,
        attempts: 0,
        hintsUsed: 0,
        code: "x".repeat(65_537),
        updatedAt: 1000,
      }),
      "code > 65536 bytes rejected",
    );
    await expectPermissionDenied(
      setDoc(doc(owner.db, "users", uid, "progress", "x".repeat(65)), {
        solved: false,
        attempts: 0,
        hintsUsed: 0,
        updatedAt: 1000,
      }),
      "exerciseId > 64 chars rejected",
    );

    // Settings field type & size validation.
    await expectPermissionDenied(
      setDoc(doc(owner.db, "users", uid, "meta", "settings"), {
        theme: "neon",
        fontSize: 15,
        homeGradient: true,
        updatedAt: 1000,
        srv: serverTimestamp(),
      }),
      "invalid theme rejected",
    );
    await expectPermissionDenied(
      setDoc(doc(owner.db, "users", uid, "meta", "settings"), {
        theme: "dark",
        fontSize: 40,
        homeGradient: true,
        updatedAt: 1000,
        srv: serverTimestamp(),
      }),
      "fontSize > 22 rejected",
    );
    await expectPermissionDenied(
      setDoc(doc(owner.db, "users", uid, "meta", "settings"), {
        theme: "dark",
        fontSize: 15,
        homeGradient: true,
        last: "x".repeat(65),
        updatedAt: 1000,
        srv: serverTimestamp(),
      }),
      "last > 64 chars rejected",
    );

    // Signed-out client is denied.
    await signOut(owner.auth);
    await expectPermissionDenied(ownerCloud.pullProgress(uid, 0), "signed-out pullProgress");
    await expectPermissionDenied(ownerCloud.pullSettings(uid), "signed-out pullSettings");
  });
});
