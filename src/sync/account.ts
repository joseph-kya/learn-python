/**
 * Account + sync lifecycle controller. Lives in the main bundle with ZERO Firebase imports:
 * Firebase (`./client.ts`) and the sync engine (`./engine.ts`) are dynamically imported ONLY
 * when the user clicks "Sign in with Google" or already has a signed-in session hint.
 */
import * as store from "../store.ts";
import { readAccountHint, writeAccountHint } from "./authRecovery.ts";
import type { AccountUser, FirebaseClient } from "./client.ts";
import { firebaseSetup, type FirebaseSetup } from "./config.ts";
import type { BrowserSyncLocal, SyncEngine, SyncStatus } from "./engine.ts";

export type AccountPhase = "unavailable" | "signedOut" | "loading" | "signingIn" | "signedIn";

export interface AccountSnapshot {
  phase: AccountPhase;
  user: AccountUser | null;
  status: SyncStatus;
  error: string;
}

const DEBOUNCE_MS = 10_000;
const MAX_WAIT_MS = 45_000;
const FOCUS_THROTTLE_MS = 5_000;

export class AccountController {
  private readonly setup: FirebaseSetup | null;
  private snap: AccountSnapshot;
  private listeners = new Set<() => void>();
  private client: FirebaseClient | null = null;
  private loading: Promise<FirebaseClient> | null = null;
  private engine: SyncEngine | null = null;
  private syncLocal: BrowserSyncLocal | null = null;
  private uid: string | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private firstDirtyAt = 0;
  private lastSyncAttemptAt = 0;
  private pendingMutations: store.StoreMutation[] = [];
  private cleanups: (() => void)[] = [];
  private started = false;
  private disposed = false;
  private authSeq = 0;

  constructor(setup: FirebaseSetup | null = firebaseSetup()) {
    this.setup = setup;
    const hasHint = Boolean(setup && readAccountHint());
    this.snap = {
      phase: !setup ? "unavailable" : hasHint ? "loading" : "signedOut",
      user: null,
      status: { kind: "idle" },
      error: "",
    };
  }

  get available(): boolean {
    return this.setup !== null;
  }

  getSnapshot = (): AccountSnapshot => this.snap;

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  private set(patch: Partial<AccountSnapshot>) {
    this.snap = { ...this.snap, ...patch };
    for (const fn of this.listeners) fn();
  }

  /** Attach store & browser lifecycle listeners (idempotent). Never downloads Firebase unless already signed in. */
  start() {
    if (!this.setup || this.started || this.disposed) return;
    this.started = true;

    this.cleanups.push(
      store.onMutation((m) => this.onLocalMutation(m)),
    );

    const onFocusOrVisible = () => {
      if (!this.engine) return;
      if (document.visibilityState === "hidden") {
        if (this.timer || this.syncLocal?.hasDirty()) void this.syncNow();
        return;
      }
      const elapsed = Date.now() - this.lastSyncAttemptAt;
      if (elapsed >= FOCUS_THROTTLE_MS || this.syncLocal?.hasDirty()) {
        void this.syncNow();
      }
    };
    const onOnline = () => {
      if (this.engine) void this.syncNow();
    };
    const onOffline = () => {
      if (this.engine) this.set({ status: { kind: "offline" } });
    };

    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    window.addEventListener("pagehide", onFocusOrVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    this.cleanups.push(() => {
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      window.removeEventListener("pagehide", onFocusOrVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    });

    // Lazy-load Firebase on startup ONLY if this browser was already signed in.
    if (readAccountHint()) {
      void this.load().catch(() => {
        if (!this.disposed) this.set({ phase: "signedOut", error: "" });
      });
    }
  }

  dispose() {
    this.disposed = true;
    for (const fn of this.cleanups.splice(0)) fn();
    this.stopEngine();
  }

  private load(): Promise<FirebaseClient> {
    if (this.loading) return this.loading;
    const setup = this.setup!;
    this.loading = import("./client.ts")
      .then(({ createFirebaseClient }) => {
        const client = createFirebaseClient(setup);
        if (this.disposed) return client;
        this.client = client;
        const unsub = client.onUser((user) => {
          if (!this.disposed) void this.onUser(user);
        });
        this.cleanups.push(unsub);
        return client;
      })
      .catch(() => {
        this.loading = null;
        throw new Error("Couldn’t load sign-in. Check your connection and try again.");
      });
    return this.loading;
  }

  private async onUser(user: AccountUser | null) {
    if (user && this.uid === user.uid) {
      this.set({ phase: "signedIn", user });
      return;
    }
    const seq = ++this.authSeq;
    if (!user) {
      this.stopEngine();
      writeAccountHint(false);
      this.set({
        phase: "signedOut",
        user: null,
        status: { kind: "idle" },
      });
      return;
    }

    writeAccountHint(true);
    this.stopEngine();

    const { SyncEngine, createBrowserSyncLocal } = await import("./engine.ts");
    if (this.disposed || this.authSeq !== seq) return;

    const syncLocal = createBrowserSyncLocal(
      () => store.progress(),
      (next, changed) => store.applySyncedProgress(next, changed),
    );
    // Replay any mutations that occurred while the engine module was loading.
    for (const m of this.pendingMutations.splice(0)) {
      this.recordDirty(syncLocal, m);
    }

    const uidMeta = syncLocal.getUidMeta(user.uid);
    const engine = new SyncEngine({
      local: syncLocal,
      cloud: this.client!.cloud,
      uid: user.uid,
      isOnline: () => typeof navigator === "undefined" || navigator.onLine !== false,
      onStatus: (status) => {
        if (this.engine === engine && !this.disposed) this.set({ status });
      },
    });

    this.uid = user.uid;
    this.syncLocal = syncLocal;
    this.engine = engine;
    this.set({
      phase: "signedIn",
      user,
      error: "",
      status: uidMeta?.lastSyncedAt ? { kind: "synced", at: uidMeta.lastSyncedAt } : { kind: "idle" },
    });

    // Immediately sync on sign-in (uploads local then merges per record).
    void this.syncNow();
  }

  private stopEngine() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.firstDirtyAt = 0;
    this.engine = null;
    this.syncLocal = null;
    this.uid = null;
  }

  private recordDirty(syncLocal: BrowserSyncLocal, m: store.StoreMutation) {
    if (m.kind === "exercise") syncLocal.markExerciseDirty(m.id, m.updatedAt);
    else if (m.kind === "settings") syncLocal.markSettingsDirty(m.updatedAt);
    else if (m.kind === "import") syncLocal.markAllDirty(store.progress());
    else if (m.kind === "reset") syncLocal.markReset(Date.now(), store.progress().settingsUpdatedAt ?? 0);
  }

  private onLocalMutation(m: store.StoreMutation) {
    if (this.syncLocal) {
      this.recordDirty(this.syncLocal, m);
    } else if (this.snap.phase === "loading" || this.snap.phase === "signingIn") {
      this.pendingMutations.push(m);
    }
    if (!this.engine) return;

    // After Check, import, or reset, sync promptly (after current paint).
    if ((m.kind === "exercise" && m.immediate) || m.kind === "import" || m.kind === "reset") {
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
      this.firstDirtyAt = 0;
      setTimeout(() => void this.syncNow(), 100);
      return;
    }

    // Debounced writes for typing, hints, settings — never per keystroke.
    const now = Date.now();
    if (!this.timer) this.firstDirtyAt = now;
    else clearTimeout(this.timer);
    const wait = Math.max(0, Math.min(DEBOUNCE_MS, this.firstDirtyAt + MAX_WAIT_MS - now));
    this.timer = setTimeout(() => void this.syncNow(), wait);
  }

  async syncNow() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.firstDirtyAt = 0;
    const engine = this.engine;
    if (!engine) return;
    this.lastSyncAttemptAt = Date.now();
    const run = () => engine.sync();
    try {
      const locks = (
        navigator as Navigator & {
          locks?: { request: (name: string, fn: () => Promise<unknown>) => Promise<unknown> };
        }
      ).locks;
      await (locks ? locks.request("learn-python-sync", run) : run());
    } catch {
      /* status already updated by SyncEngine; next trigger retries */
    }
  }

  async signIn() {
    if (!this.setup || this.snap.phase === "signingIn") return;
    this.set({ error: "", phase: "signingIn" });
    try {
      // If client is already loaded (e.g. retry after popup-blocked), call signIn() immediately
      // with no await beforehand so the popup opens synchronously in the click call stack.
      const client = this.client ?? (await this.load());
      await client.signIn();
      // onAuthStateChanged handles transitioning to signedIn + initial sync.
    } catch (e) {
      if (this.disposed) return;
      const msg = e instanceof Error ? e.message : "Sign-in failed. Please try again.";
      this.set({
        phase: this.uid ? "signedIn" : "signedOut",
        error: msg,
      });
    }
  }

  async signOut() {
    if (!this.client) return;
    // Best-effort flush of pending changes before signing out (cap wait at 4 s so offline sign-out is snappy).
    if (this.engine && this.syncLocal?.hasDirty()) {
      await Promise.race([this.syncNow(), new Promise((r) => setTimeout(r, 4_000))]);
    }
    writeAccountHint(false);
    await this.client.signOut();
  }
}

export const account = new AccountController();
