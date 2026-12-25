import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import vm from "node:vm";
import {
  APPLE_INSTALL_STEPS,
  createPwaController,
  detectApplePlatform,
  getOfflineStatus,
  isStandalone,
  type CacheStorageLike,
  type SwRegistrationLike,
  type SwWorkerLike,
} from "../src/pwa.ts";

const ROOT = resolve(import.meta.dirname, "..");

function readPngSize(filePath: string): { valid: boolean; width: number; height: number } {
  const buf = readFileSync(filePath);
  const sig = buf.subarray(0, 8).toString("hex");
  return {
    valid: sig === "89504e470d0a1a0a",
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe("PWA manifest and icons", () => {
  it("declares standalone app metadata and valid crisp icons", () => {
    const manifest = JSON.parse(readFileSync(resolve(ROOT, "public/manifest.webmanifest"), "utf8")) as {
      id: string;
      name: string;
      short_name: string;
      description: string;
      start_url: string;
      scope: string;
      display: string;
      background_color: string;
      theme_color: string;
      icons: { src: string; sizes: string; type: string; purpose?: string }[];
    };

    assert.equal(manifest.display, "standalone");
    assert.equal(manifest.short_name, "Reps");
    assert.match(manifest.name, /Python/i);
    assert.match(manifest.name, /Physics/i);
    assert.match(manifest.description, /Python/i);
    assert.match(manifest.description, /Physics/i);
    assert.equal(manifest.start_url, "./");
    assert.equal(manifest.scope, "./");
    assert.equal(manifest.background_color, "#f3f3f5");
    assert.equal(manifest.theme_color, "#f3f3f5");

    const bySrc = new Map(manifest.icons.map((i) => [i.src, i]));
    assert.equal(bySrc.get("icons/apple-touch-icon.png")?.sizes, "180x180");
    assert.equal(bySrc.get("icons/icon-192.png")?.sizes, "192x192");
    assert.equal(bySrc.get("icons/icon-512.png")?.sizes, "512x512");
    assert.equal(bySrc.get("icons/maskable-512.png")?.purpose, "maskable");
    assert.equal(bySrc.get("icons/icon.svg")?.type, "image/svg+xml");

    for (const [file, dim] of [
      ["public/icons/apple-touch-icon.png", 180],
      ["public/icons/icon-192.png", 192],
      ["public/icons/icon-512.png", 512],
      ["public/icons/maskable-512.png", 512],
    ] as const) {
      const info = readPngSize(resolve(ROOT, file));
      assert.equal(info.valid, true, `${file} should be a valid PNG`);
      assert.equal(info.width, dim, `${file} width`);
      assert.equal(info.height, dim, `${file} height`);
    }

    const svgText = readFileSync(resolve(ROOT, "public/icons/icon.svg"), "utf8");
    assert.match(svgText, /<svg\b[^>]*viewBox="0 0 24 24"/);
  });
});

describe("index.html Apple PWA metadata", () => {
  it("includes Apple web app meta tags, dual theme-color, viewport-fit=cover, and Python & Physics description", () => {
    const html = readFileSync(resolve(ROOT, "index.html"), "utf8");

    assert.match(html, /name="viewport"[^>]*viewport-fit=cover/);
    assert.match(html, /name="apple-mobile-web-app-capable"[^>]*content="yes"/);
    assert.match(html, /name="mobile-web-app-capable"[^>]*content="yes"/);
    assert.match(html, /name="apple-mobile-web-app-status-bar-style"[^>]*content="black-translucent"/);
    assert.match(html, /name="apple-mobile-web-app-title"[^>]*content="Reps"/);
    assert.match(html, /name="theme-color"[^>]*content="#f3f3f5"[^>]*prefers-color-scheme:\s*light/);
    assert.match(html, /name="theme-color"[^>]*content="#0f0f11"[^>]*prefers-color-scheme:\s*dark/);
    assert.match(html, /name="description"[^>]*Python[^"]*Physics/i);
    assert.match(html, /rel="manifest"[^>]*href="\/manifest\.webmanifest"/);
    assert.match(html, /rel="apple-touch-icon"[^>]*href="\/icons\/apple-touch-icon\.png"/);
    assert.match(html, /<title>Python reps<\/title>/);
  });
});

describe("sw.template.js SKIP_WAITING lifecycle", () => {
  function loadSw(activeWorker: object | null) {
    const template = readFileSync(resolve(ROOT, "scripts/sw.template.js"), "utf8")
      .replace("__VERSION__", "v2test")
      .replace("__PRECACHE__", JSON.stringify(["index.html", "assets/physics-abc.js", "manifest.webmanifest"]))
      .replace("__PYODIDE__", "py1");

    const listeners = new Map<string, ((event: unknown) => void)[]>();
    const cachedUrls: string[] = [];
    let skipWaitingCalls = 0;
    let claimCalls = 0;

    const fakeCaches = {
      open: async (_name: string) => ({
        addAll: async (reqs: { url: string }[]) => {
          for (const r of reqs) cachedUrls.push(r.url);
        },
        match: async () => undefined,
        put: async () => {},
      }),
      keys: async () => ["shell-v1", "shell-v2test"],
      delete: async () => true,
      match: async () => undefined,
    };

    const selfObj = {
      registration: {
        scope: "https://example.com/learn-python/",
        active: activeWorker,
      },
      clients: {
        claim: async () => {
          claimCalls++;
        },
      },
      skipWaiting: async () => {
        skipWaitingCalls++;
      },
      addEventListener: (type: string, fn: (event: unknown) => void) => {
        const list = listeners.get(type) ?? [];
        list.push(fn);
        listeners.set(type, list);
      },
    };

    const context = vm.createContext({
      self: selfObj,
      caches: fakeCaches,
      URL,
      Request: class MockRequest {
        url: string;
        constructor(input: URL | string) {
          this.url = String(input);
        }
      },
      fetch: async () => ({ ok: true, clone: () => ({}) }),
      setTimeout,
      clearTimeout,
    });

    vm.runInContext(template, context);

    const dispatch = async (type: string, event: Record<string, unknown> = {}) => {
      const promises: Promise<unknown>[] = [];
      const wrapped = {
        ...event,
        waitUntil: (p: Promise<unknown>) => promises.push(p),
      };
      for (const fn of listeners.get(type) ?? []) fn(wrapped);
      await Promise.all(promises);
    };

    return {
      dispatch,
      cachedUrls,
      getSkipWaitingCalls: () => skipWaitingCalls,
      getClaimCalls: () => claimCalls,
    };
  }

  it("activates cleanly on a fresh first-time install with no active worker", async () => {
    const sw = loadSw(null);
    await sw.dispatch("install");
    assert.equal(sw.cachedUrls.length, 3);
    assert.ok(sw.cachedUrls.some((u) => u.endsWith("/learn-python/assets/physics-abc.js")));
    assert.equal(sw.getSkipWaitingCalls(), 1);
  });

  it("stays waiting on update when an active worker already controls clients, until SKIP_WAITING is posted", async () => {
    const sw = loadSw({ state: "activated" });
    await sw.dispatch("install");
    assert.equal(sw.cachedUrls.length, 3);
    assert.equal(sw.getSkipWaitingCalls(), 0, "must NOT blindly skipWaiting when active worker exists");

    await sw.dispatch("message", { data: null });
    await sw.dispatch("message", { data: { type: "OTHER" } });
    assert.equal(sw.getSkipWaitingCalls(), 0);

    await sw.dispatch("message", { data: { type: "SKIP_WAITING" } });
    assert.equal(sw.getSkipWaitingCalls(), 1);
  });
});

describe("PWA standalone, platform, and offline readiness helpers", () => {
  it("detects standalone mode from display-mode media query or navigator.standalone", () => {
    assert.equal(isStandalone({ navigator: { standalone: true } }), true);
    assert.equal(isStandalone({ matchMedia: (q) => ({ matches: q === "(display-mode: standalone)" }) }), true);
    assert.equal(isStandalone({ navigator: { standalone: false }, matchMedia: () => ({ matches: false }) }), false);
  });

  it("detects Apple platforms and exposes tailored Safari install instructions", () => {
    assert.equal(detectApplePlatform({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" }), "iphone");
    assert.equal(detectApplePlatform({ userAgent: "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)" }), "ipad");
    assert.equal(
      detectApplePlatform({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", platform: "MacIntel", maxTouchPoints: 5 }),
      "ipad",
    );
    assert.equal(
      detectApplePlatform({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5)", platform: "MacIntel", maxTouchPoints: 0 }),
      "mac",
    );
    assert.equal(detectApplePlatform({ userAgent: "Mozilla/5.0 (X11; Linux x86_64)", platform: "Linux x86_64" }), "other");

    const map = new Map(APPLE_INSTALL_STEPS.map((s) => [s.platform, s.steps]));
    assert.equal(map.get("iphone"), "Share → Add to Home Screen");
    assert.equal(map.get("ipad"), "Share → Add to Home Screen");
    assert.equal(map.get("mac"), "File → Add to Dock");
  });

  it("reports offline cache readiness for app shell/Physics and Pyodide", async () => {
    const unsupported = await getOfflineStatus(null);
    assert.equal(unsupported.supported, false);
    assert.equal(unsupported.appShellReady, false);
    assert.equal(unsupported.physicsReady, false);
    assert.equal(unsupported.pythonReady, false);

    const makeStorage = (entries: Record<string, string[]>): CacheStorageLike => ({
      keys: async () => Object.keys(entries),
      open: async (name) => ({
        keys: async () => (entries[name] ?? []).map((url) => ({ url })),
      }),
    });

    const empty = await getOfflineStatus(makeStorage({}));
    assert.equal(empty.supported, true);
    assert.equal(empty.appShellReady, false);
    assert.equal(empty.physicsReady, false);
    assert.equal(empty.pythonReady, false);

    const shellOnly = await getOfflineStatus(
      makeStorage({
        "shell-abc123": ["https://example.com/learn-python/index.html", "https://example.com/learn-python/assets/physics-1.js"],
      }),
    );
    assert.equal(shellOnly.appShellReady, true);
    assert.equal(shellOnly.physicsReady, true);
    assert.equal(shellOnly.pythonReady, false);
    assert.equal(shellOnly.shellCacheName, "shell-abc123");

    const fullOffline = await getOfflineStatus(
      makeStorage({
        "shell-abc123": ["https://example.com/learn-python/index.html"],
        "pyodide-def456": ["https://example.com/learn-python/pyodide/pyodide.mjs"],
      }),
    );
    assert.equal(fullOffline.appShellReady, true);
    assert.equal(fullOffline.physicsReady, true);
    assert.equal(fullOffline.pythonReady, true);
    assert.equal(fullOffline.pyodideCacheName, "pyodide-def456");
  });
});

describe("createPwaController update-available flow", () => {
  function makeWorker(): SwWorkerLike & { messages: unknown[]; setState: (s: string) => void } {
    const listeners: (() => void)[] = [];
    const worker = {
      state: "installing",
      messages: [] as unknown[],
      postMessage(msg: unknown) {
        this.messages.push(msg);
      },
      addEventListener(_type: "statechange", fn: () => void) {
        listeners.push(fn);
      },
      setState(s: string) {
        this.state = s;
        for (const fn of listeners) fn();
      },
    };
    return worker;
  }

  function makeReg(): SwRegistrationLike & { fireUpdateFound: (w: SwWorkerLike) => void } {
    const listeners: (() => void)[] = [];
    const reg: SwRegistrationLike & { fireUpdateFound: (w: SwWorkerLike) => void } = {
      waiting: null,
      installing: null,
      addEventListener(_type: "updatefound", fn: () => void) {
        listeners.push(fn);
      },
      fireUpdateFound(w: SwWorkerLike) {
        this.installing = w;
        for (const fn of listeners) fn();
      },
    };
    return reg;
  }

  it("never auto-reloads on first install or unsolicited controllerchange", () => {
    let controlled = false;
    let promptCount = 0;
    let reloadCount = 0;

    const ctrl = createPwaController({
      hasController: () => controlled,
      showPrompt: () => promptCount++,
      hidePrompt: () => {},
      persist: () => {},
      reload: () => reloadCount++,
    });

    const reg = makeReg();
    ctrl.attachRegistration(reg);

    const w1 = makeWorker();
    reg.fireUpdateFound(w1);
    w1.setState("installed");
    assert.equal(promptCount, 0, "fresh install with no controller must not show update prompt");

    controlled = true;
    ctrl.onControllerChange();
    assert.equal(reloadCount, 0, "must never auto-reload without user confirmation");
  });

  it("shows prompt on update, supports dismiss, persists drafts before SKIP_WAITING, and reloads once on controllerchange", () => {
    const events: string[] = [];
    let handlers: { onReload: () => void; onDismiss: () => void } | null = null;

    const ctrl = createPwaController({
      hasController: () => true,
      showPrompt: (h) => {
        handlers = h;
        events.push("show");
      },
      hidePrompt: () => events.push("hide"),
      persist: () => events.push("persist"),
      reload: () => events.push("reload"),
      reloadFallbackMs: 60_000,
    });

    const reg = makeReg();
    ctrl.attachRegistration(reg);

    const w2 = makeWorker();
    reg.fireUpdateFound(w2);
    reg.waiting = w2;
    w2.setState("installed");

    assert.equal(ctrl.isPromptVisible(), true);
    assert.deepEqual(events, ["show"]);

    // Dismiss hides prompt and keeps it dismissed for the same waiting worker.
    handlers!.onDismiss();
    assert.equal(ctrl.isPromptVisible(), false);
    assert.deepEqual(events, ["show", "hide"]);

    // Test hook (window.__triggerAppUpdate) forces prompt open again.
    ctrl.triggerUpdate();
    assert.equal(ctrl.isPromptVisible(), true);
    assert.deepEqual(events, ["show", "hide", "show"]);

    // Confirming reload persists first, then posts SKIP_WAITING, and waits for controllerchange.
    handlers!.onReload();
    assert.deepEqual(events, ["show", "hide", "show", "persist"]);
    assert.deepEqual(w2.messages, [{ type: "SKIP_WAITING" }]);

    // controllerchange triggers reload exactly once.
    ctrl.onControllerChange();
    ctrl.onControllerChange();
    assert.deepEqual(events, ["show", "hide", "show", "persist", "reload"]);
  });

  it("reloads cleanly when triggered via __triggerAppUpdate without a waiting worker", () => {
    const events: string[] = [];
    let handlers: { onReload: () => void; onDismiss: () => void } | null = null;

    const ctrl = createPwaController({
      hasController: () => false,
      showPrompt: (h) => {
        handlers = h;
        events.push("show");
      },
      hidePrompt: () => events.push("hide"),
      persist: () => events.push("persist"),
      reload: () => events.push("reload"),
    });

    ctrl.triggerUpdate();
    assert.equal(ctrl.isPromptVisible(), true);
    handlers!.onReload();
    assert.deepEqual(events, ["show", "persist", "reload"]);
  });
});

describe("updatePrompt.css Apple Liquid Glass and safe-area guarantees", () => {
  it("uses top-center Dynamic-Island Liquid Glass blur, reduced-transparency fallback, safe-area top offset, and >=44px targets", () => {
    const css = readFileSync(resolve(ROOT, "src/ui/updatePrompt.css"), "utf8");
    assert.match(css, /backdrop-filter:\s*blur\(22px\)\s*saturate\(190%\)/);
    assert.match(css, /prefers-reduced-transparency:\s*reduce/);
    assert.match(css, /top:\s*calc\(var\(--bar-h\)\s*\+\s*env\(safe-area-inset-top\)/);
    assert.match(css, /bottom:\s*auto/);
    assert.match(css, /\.update-prompt-reload[\s\S]*min-height:\s*44px/);
    assert.match(css, /\.update-prompt-dismiss[\s\S]*min-height:\s*44px/);
  });
});
