import { h, svg } from "../dom.ts";
import { icons } from "../icons.ts";
import { APPLE_INSTALL_STEPS, detectApplePlatform, getOfflineStatus, isStandalone } from "../pwa.ts";
import * as store from "../store.ts";
import { account } from "../sync/account.ts";
import type { Settings } from "../types.ts";
import { accountSettingsSection } from "./account.ts";
import { confirmDialog } from "./dialog.ts";

const { applySettings } = store;

/** A pill segmented control. */
function segmented<T extends string>(label: string, options: [T, string][], value: T, onPick: (v: T) => void): HTMLElement {
  const buttons = options.map(([v, text]) =>
    h("button", { type: "button", "aria-pressed": String(v === value), onclick: () => {
      for (const b of buttons) b.setAttribute("aria-pressed", String(b === btnOf(v)));
      onPick(v);
    } }, text),
  );
  const btnOf = (v: T) => buttons[options.findIndex(([o]) => o === v)];
  return h("div", { class: "segmented", role: "group", "aria-label": label }, buttons);
}

function row(title: string, control: HTMLElement, note?: string): HTMLElement {
  return h("div", { class: "set-row" }, h("div", { class: "set-text" }, h("span", { class: "set-title" }, title), note ? h("span", { class: "set-note" }, note) : null), control);
}

function appOfflineSection(cleanups: (() => void)[]): HTMLElement {
  const standalone = isStandalone();
  const platform = detectApplePlatform();

  const shellNote = h("span", { class: "set-note" }, "Checking browser cache…");
  const shellState = h("span", { class: "sync-state", dataset: { tone: "idle" }, role: "status" }, "Checking…");
  const pyNote = h("span", { class: "set-note" }, "Checking browser cache…");
  const pyState = h("span", { class: "sync-state", dataset: { tone: "idle" }, role: "status" }, "Checking…");

  let disposed = false;
  const refresh = () => {
    void getOfflineStatus().then((status) => {
      if (disposed) return;
      if (!status.supported) {
        shellNote.textContent = "Cache storage is unavailable in this browser.";
        shellState.textContent = "Unavailable";
        shellState.dataset.tone = "idle";
        pyNote.textContent = "Cache storage is unavailable in this browser.";
        pyState.textContent = "Unavailable";
        pyState.dataset.tone = "idle";
        return;
      }

      if (status.appShellReady && status.physicsReady) {
        shellNote.textContent = "App shell and Physics reps are cached for offline use.";
        shellState.textContent = "Ready offline";
        shellState.dataset.tone = "synced";
      } else {
        shellNote.textContent = "Caches automatically after the app loads in production.";
        shellState.textContent = "Not cached";
        shellState.dataset.tone = "idle";
      }

      if (status.pythonReady) {
        pyNote.textContent = "Pyodide runtime is cached for offline Python execution.";
        pyState.textContent = "Ready offline";
        pyState.dataset.tone = "synced";
      } else if (status.appShellReady) {
        pyNote.textContent = "Caches on demand the first time Python runs.";
        pyState.textContent = "On demand";
        pyState.dataset.tone = "idle";
      } else {
        pyNote.textContent = "Caches automatically after the first Python run.";
        pyState.textContent = "Not cached";
        pyState.dataset.tone = "idle";
      }
    });
  };

  refresh();
  const onUpdate = () => refresh();
  window.addEventListener("online", onUpdate);
  window.addEventListener("offline", onUpdate);
  const sw = "serviceWorker" in navigator ? navigator.serviceWorker : undefined;
  sw?.addEventListener("controllerchange", onUpdate);
  cleanups.push(() => {
    disposed = true;
    window.removeEventListener("online", onUpdate);
    window.removeEventListener("offline", onUpdate);
    sw?.removeEventListener("controllerchange", onUpdate);
  });

  const installList = h(
    "dl",
    { class: "pwa-steps" },
    APPLE_INSTALL_STEPS.map((step) => {
      const current = !standalone && step.platform === platform;
      return h(
        "div",
        { class: current ? "pwa-step is-current" : "pwa-step" },
        h("dt", null, step.label, current ? h("span", { class: "pwa-device-tag" }, "This device") : null),
        h("dd", null, step.steps),
      );
    }),
  );

  return h(
    "section",
    { class: "set-group", "aria-labelledby": "app-h" },
    h("h2", { id: "app-h" }, "App & Offline"),
    h(
      "div",
      { class: "set-card" },
      standalone
        ? row("App mode", h("span", { class: "pwa-badge", role: "status" }, "Standalone"), "Running as an installed app.")
        : null,
      h(
        "div",
        { class: "pwa-install-row" },
        h(
          "div",
          { class: "set-text" },
          h("span", { class: "set-title" }, standalone ? "Install on another device" : "Install as an app"),
          h(
            "span",
            { class: "set-note" },
            standalone
              ? "Add Python & Physics reps on your other Apple devices."
              : "Add Python & Physics reps to your Home Screen or Dock.",
          ),
        ),
        installList,
      ),
      h("div", { class: "set-row" }, h("div", { class: "set-text" }, h("span", { class: "set-title" }, "App & Physics"), shellNote), shellState),
      h("div", { class: "set-row" }, h("div", { class: "set-text" }, h("span", { class: "set-title" }, "Python runtime"), pyNote), pyState),
    ),
  );
}

export function settingsPage(cleanups: (() => void)[] = []): HTMLElement {
  account.start();
  const s = store.progress().settings;
  const notice = h("p", { class: "notice", role: "status" });
  const set = (patch: Partial<Settings>) => {
    store.setSettings(patch);
    applySettings();
  };

  const sizeOut = h("output", { class: "size-out", "aria-live": "polite" }, `${s.fontSize}`);
  const setSize = (d: number) => {
    const v = Math.min(22, Math.max(12, store.progress().settings.fontSize + d));
    set({ fontSize: v });
    sizeOut.textContent = `${v}`;
  };

  const file = h("input", { type: "file", accept: "application/json,.json", class: "visually-hidden", id: "import-file" }) as HTMLInputElement;
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      store.parseProgress(JSON.parse(text)); // validate before asking
      if (await confirmDialog("Replace your progress?", "The file replaces the progress saved in this browser.", "Replace")) {
        store.importJson(text);
        applySettings();
        notice.textContent = `Imported ${Object.keys(store.progress().exercises).length} exercise records.`;
      }
    } catch (e) {
      notice.textContent = e instanceof SyntaxError ? "That file is not valid JSON." : (e as Error).message;
    }
    file.value = "";
  });

  const exportProgress = () => {
    const blob = new Blob([store.exportJson()], { type: "application/json" });
    const a = h("a", { href: URL.createObjectURL(blob), download: `learn-python-progress-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    notice.textContent = "Progress exported.";
  };

  return h(
    "div",
    { class: "settings" },
    h("a", { class: "crumb", href: "#/" }, svg(icons.back), h("span", null, "Units")),
    h("h1", { tabindex: "-1" }, "Settings"),
    accountSettingsSection(account, cleanups),
    h(
      "section",
      { class: "set-group", "aria-labelledby": "look-h" },
      h("h2", { id: "look-h" }, "Look"),
      h(
        "div",
        { class: "set-card" },
        row("Theme", segmented("Theme", [["system", "System"], ["light", "Light"], ["dark", "Dark"]], s.theme, (v) => set({ theme: v }))),
        row("Home background", segmented("Home background", [["on", "Gradient"], ["off", "Plain"]], s.homeGradient ? "on" : "off", (v) => set({ homeGradient: v === "on" }))),
        row(
          "Code size",
          h("div", { class: "stepper" }, h("button", { class: "btn round", type: "button", "aria-label": "Smaller code", onclick: () => setSize(-1) }, "−"), sizeOut, h("button", { class: "btn round", type: "button", "aria-label": "Larger code", onclick: () => setSize(1) }, "+")),
        ),
      ),
    ),
    appOfflineSection(cleanups),
    h(
      "section",
      { class: "set-group", "aria-labelledby": "prog-h" },
      h("h2", { id: "prog-h" }, "Progress"),
      h(
        "div",
        { class: "set-card" },
        row("Export", h("button", { class: "btn", type: "button", onclick: exportProgress }, "Download file"), "Saved in this browser only. A file survives a browser reset."),
        row("Import", h("label", { class: "btn", for: "import-file" }, "Choose file", file), "Replaces the progress in this browser."),
        row("Reset", h("button", { class: "btn danger", type: "button", onclick: async () => {
          if (await confirmDialog("Reset all progress?", "Solved exercises, attempts, hints and your saved code are deleted. Export first if you want to keep them.", "Reset")) {
            store.resetAll();
            notice.textContent = "Progress reset.";
          }
        } }, "Reset progress")),
      ),
      notice,
    ),
    h(
      "section",
      { class: "set-group keys-group", "aria-labelledby": "keys-h" },
      h("h2", { id: "keys-h" }, "Keyboard"),
      h(
        "dl",
        { class: "set-card key-list wide" },
        [
          ["⌘↵", "Check, or next exercise once solved"],
          ["⌘⇧↵", "Run"],
          ["Esc", "Leave the editor"],
          ["N P", "Next or previous exercise (outside the editor)"],
          ["H", "Next hint"],
          ["R", "Run"],
          ["E", "Back to the editor"],
        ].map(([k, w]) => h("div", { class: "key-row" }, h("dt", null, k.split(" ").map((x) => h("kbd", null, x))), h("dd", null, w))),
      ),
    ),
  );
}
