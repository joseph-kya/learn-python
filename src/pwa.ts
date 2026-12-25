import { flushSave } from "./store.ts";
import { hideUpdatePrompt, showUpdatePrompt } from "./ui/updatePrompt.ts";

declare global {
  interface Window {
    __triggerAppUpdate?: () => void;
  }
}

export type ApplePlatform = "iphone" | "ipad" | "mac" | "other";

export interface InstallStep {
  platform: "iphone" | "ipad" | "mac";
  label: string;
  steps: string;
}

export const APPLE_INSTALL_STEPS: readonly InstallStep[] = [
  { platform: "iphone", label: "iPhone Safari", steps: "Share → Add to Home Screen" },
  { platform: "ipad", label: "iPad Safari", steps: "Share → Add to Home Screen" },
  { platform: "mac", label: "Mac Safari", steps: "File → Add to Dock" },
];

export interface StandaloneEnv {
  matchMedia?: (query: string) => { matches: boolean };
  navigator?: { standalone?: boolean };
}

/** True when launched as an installed standalone app (iOS/iPadOS Home Screen, macOS Dock, or PWA window). */
export function isStandalone(env?: StandaloneEnv): boolean {
  const target = env ?? (typeof window !== "undefined" ? (window as StandaloneEnv) : undefined);
  if (!target) return false;
  try {
    if (target.navigator?.standalone === true) return true;
    return target.matchMedia?.("(display-mode: standalone)").matches === true;
  } catch {
    return false;
  }
}

export interface PlatformEnv {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
}

/** Detect Apple device class so Settings can highlight the matching Safari install path. */
export function detectApplePlatform(nav?: PlatformEnv): ApplePlatform {
  const source = nav ?? (typeof navigator !== "undefined" ? navigator : undefined);
  if (!source) return "other";
  const ua = source.userAgent ?? "";
  const platform = source.platform ?? "";
  const touch = source.maxTouchPoints ?? 0;
  if (/iPhone|iPod/i.test(ua)) return "iphone";
  if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && touch > 1) || (platform === "MacIntel" && touch > 1)) return "ipad";
  if (/Macintosh|Mac OS X/i.test(ua) || /^Mac/i.test(platform)) return "mac";
  return "other";
}

export interface CacheLike {
  keys(): Promise<readonly { url: string }[]>;
}

export interface CacheStorageLike {
  keys(): Promise<string[]>;
  open(cacheName: string): Promise<CacheLike>;
}

export interface OfflineStatus {
  supported: boolean;
  appShellReady: boolean;
  physicsReady: boolean;
  pythonReady: boolean;
  shellCacheName: string | null;
  pyodideCacheName: string | null;
}

/** Inspect browser Cache Storage to report whether the app shell (including Physics) and Pyodide are cached offline. */
export async function getOfflineStatus(storage?: CacheStorageLike | null): Promise<OfflineStatus> {
  const cacheStorage = storage !== undefined ? storage : typeof caches !== "undefined" ? caches : null;
  if (!cacheStorage) {
    return {
      supported: false,
      appShellReady: false,
      physicsReady: false,
      pythonReady: false,
      shellCacheName: null,
      pyodideCacheName: null,
    };
  }

  try {
    const names = await cacheStorage.keys();
    const shellNames = names.filter((n) => n.startsWith("shell-"));
    const pyodideNames = names.filter((n) => n.startsWith("pyodide-"));
    const shellCacheName = shellNames.at(-1) ?? null;
    const pyodideCacheName = pyodideNames.at(-1) ?? null;

    let appShellReady = false;
    let physicsReady = false;
    if (shellCacheName) {
      const shellCache = await cacheStorage.open(shellCacheName);
      const entries = await shellCache.keys();
      appShellReady = entries.length > 0;
      // Physics chunks are precached atomically in the app shell cache alongside index.html.
      physicsReady = appShellReady;
    }

    let pyodideCached = false;
    if (pyodideCacheName) {
      const pyCache = await cacheStorage.open(pyodideCacheName);
      const entries = await pyCache.keys();
      pyodideCached = entries.length > 0;
    }

    return {
      supported: true,
      appShellReady,
      physicsReady,
      pythonReady: appShellReady && pyodideCached,
      shellCacheName,
      pyodideCacheName,
    };
  } catch {
    return {
      supported: false,
      appShellReady: false,
      physicsReady: false,
      pythonReady: false,
      shellCacheName: null,
      pyodideCacheName: null,
    };
  }
}

/** Flush any debounced Python and Physics drafts before reloading into a new app version. */
export function persistBeforeReload() {
  flushSave();
  if (typeof window !== "undefined") {
    try {
      window.dispatchEvent(new Event("pagehide"));
    } catch {
      /* ignore */
    }
  }
}

export interface SwWorkerLike {
  state?: string;
  postMessage(message: unknown): void;
  addEventListener(type: "statechange", listener: () => void): void;
}

export interface SwRegistrationLike {
  waiting: SwWorkerLike | null;
  installing: SwWorkerLike | null;
  addEventListener(type: "updatefound", listener: () => void): void;
  update?(): Promise<unknown>;
}

export interface PwaControllerDeps {
  hasController: () => boolean;
  showPrompt: (handlers: { onReload: () => void; onDismiss: () => void }) => void;
  hidePrompt: () => void;
  persist: () => void;
  reload: () => void;
  reloadFallbackMs?: number;
}

export interface PwaController {
  attachRegistration: (reg: SwRegistrationLike) => void;
  onControllerChange: () => void;
  triggerUpdate: (worker?: SwWorkerLike | null) => void;
  confirmReload: () => void;
  dismiss: () => void;
  isPromptVisible: () => boolean;
}

/** Stateful service-worker update controller. Never auto-reloads; only activates on explicit user confirmation. */
export function createPwaController(deps: PwaControllerDeps): PwaController {
  let waitingWorker: SwWorkerLike | null = null;
  let dismissedWorker: SwWorkerLike | null = null;
  let pendingReload = false;
  let reloading = false;
  let promptVisible = false;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
  const fallbackMs = deps.reloadFallbackMs ?? 2500;

  const doReload = () => {
    if (reloading) return;
    reloading = true;
    if (fallbackTimer !== null) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    deps.reload();
  };

  const show = (worker: SwWorkerLike | null, force = false) => {
    if (worker) waitingWorker = worker;
    if (!force && worker && worker === dismissedWorker) return;
    if (force) dismissedWorker = null;
    promptVisible = true;
    deps.showPrompt({
      onReload: () => confirmReload(),
      onDismiss: () => dismiss(),
    });
  };

  const confirmReload = () => {
    if (pendingReload) return;
    pendingReload = true;
    deps.persist();
    if (waitingWorker) {
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
      fallbackTimer = setTimeout(doReload, fallbackMs);
    } else {
      doReload();
    }
  };

  const dismiss = () => {
    dismissedWorker = waitingWorker;
    promptVisible = false;
    deps.hidePrompt();
  };

  const onControllerChange = () => {
    if (!pendingReload) return;
    doReload();
  };

  const attachRegistration = (reg: SwRegistrationLike) => {
    if (reg.waiting && deps.hasController()) {
      show(reg.waiting);
    }
    reg.addEventListener("updatefound", () => {
      const installing = reg.installing;
      if (!installing) return;
      installing.addEventListener("statechange", () => {
        if (installing.state === "installed" && deps.hasController()) {
          show(reg.waiting ?? installing);
        }
      });
    });
  };

  const triggerUpdate = (worker?: SwWorkerLike | null) => {
    show(worker ?? waitingWorker, true);
  };

  return {
    attachRegistration,
    onControllerChange,
    triggerUpdate,
    confirmReload,
    dismiss,
    isPromptVisible: () => promptVisible,
  };
}

const UPDATE_CHECK_INTERVAL_MS = 15 * 60_000;

/** Register the service worker (in prod), wire the update-available prompt, and expose window.__triggerAppUpdate. */
export function initPwa() {
  if (typeof window === "undefined") return;

  const controller = createPwaController({
    hasController: () => Boolean(navigator.serviceWorker?.controller),
    showPrompt: (handlers) => {
      showUpdatePrompt(handlers);
    },
    hidePrompt: () => {
      hideUpdatePrompt();
    },
    persist: persistBeforeReload,
    reload: () => window.location.reload(),
  });

  window.__triggerAppUpdate = () => controller.triggerUpdate();

  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;

  navigator.serviceWorker.addEventListener("controllerchange", () => controller.onControllerChange());

  const register = () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .then((reg) => {
        controller.attachRegistration(reg);
        let lastCheck = Date.now();
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState !== "visible") return;
          const now = Date.now();
          if (now - lastCheck < UPDATE_CHECK_INTERVAL_MS) return;
          lastCheck = now;
          reg.update().catch(() => {});
        });
      })
      .catch(() => {});
  };

  if (document.readyState === "complete") register();
  else window.addEventListener("load", register, { once: true });
}
