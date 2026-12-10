import { h } from "../dom.ts";
import * as store from "../store.ts";
import { confirmDialog } from "./dialog.ts";

export function applySettings() {
  const s = store.progress().settings;
  const root = document.documentElement;
  if (s.theme === "system") delete root.dataset.theme;
  else root.dataset.theme = s.theme;
  root.style.setProperty("--code-size", `${s.fontSize}px`);
}

export function settingsPage(): HTMLElement {
  const s = store.progress().settings;
  const notice = h("p", { class: "notice", role: "status" });

  const themeBtns = (["system", "light", "dark"] as const).map((t) =>
    h(
      "button",
      {
        type: "button",
        "aria-pressed": String(s.theme === t),
        onclick: () => {
          store.setSettings({ theme: t });
          applySettings();
          for (const b of themeBtns) b.setAttribute("aria-pressed", String(b.textContent!.toLowerCase().startsWith(t)));
        },
      },
      t === "system" ? "System" : t === "light" ? "Light" : "Dark",
    ),
  );

  const sizeOut = h("output", { "aria-live": "polite" }, `${s.fontSize} px`);
  const setSize = (d: number) => {
    const v = Math.min(22, Math.max(12, store.progress().settings.fontSize + d));
    store.setSettings({ fontSize: v });
    applySettings();
    sizeOut.textContent = `${v} px`;
  };

  const file = h("input", { type: "file", accept: "application/json,.json", class: "visually-hidden", id: "import-file" }) as HTMLInputElement;
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      store.parseProgress(JSON.parse(text)); // validate before asking
      if (await confirmDialog("Replace your progress?", "The imported file replaces the progress saved in this browser.", "Replace")) {
        store.importJson(text);
        applySettings();
        notice.textContent = `Imported ${Object.keys(store.progress().exercises).length} exercise records.`;
      }
    } catch (e) {
      notice.textContent = e instanceof SyntaxError ? "That file is not valid JSON." : (e as Error).message;
    }
    file.value = "";
  });

  const exportBtn = h("button", { class: "btn", type: "button", onclick: () => {
    const blob = new Blob([store.exportJson()], { type: "application/json" });
    const a = h("a", { href: URL.createObjectURL(blob), download: `learn-python-progress-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    notice.textContent = "Progress exported.";
  } }, "Export progress");

  return h(
    "div",
    { class: "narrow settings" },
    h("nav", { class: "crumbs", "aria-label": "Breadcrumb" }, h("a", { href: "#/" }, "Units")),
    h("h1", { tabindex: "-1" }, "Settings"),
    h("div", { class: "field" }, h("h2", null, "Theme"), h("div", { class: "segmented", role: "group", "aria-label": "Theme" }, themeBtns)),
    h(
      "div",
      { class: "field" },
      h("h2", null, "Code size"),
      h("div", { class: "row-gap" }, h("button", { class: "btn", type: "button", "aria-label": "Smaller code", onclick: () => setSize(-1) }, "A−"), sizeOut, h("button", { class: "btn", type: "button", "aria-label": "Larger code", onclick: () => setSize(1) }, "A+")),
    ),
    h(
      "div",
      { class: "field" },
      h("h2", null, "Progress"),
      h("p", null, "Saved in this browser only. Export it as a file to keep it across a browser reset or to move it to another device."),
      h("div", { class: "row-gap" }, exportBtn, h("label", { class: "btn", for: "import-file" }, "Import progress"), file),
      notice,
      h("div", { class: "row-gap" }, h("button", { class: "btn danger", type: "button", onclick: async () => {
        if (await confirmDialog("Reset all progress?", "Solved exercises, attempts, hints and your saved code are deleted. Export first if you want to keep them.", "Reset")) {
          store.resetAll();
          notice.textContent = "Progress reset.";
        }
      } }, "Reset progress")),
    ),
    h(
      "div",
      { class: "field" },
      h("h2", null, "Keyboard"),
      h("p", { class: "keys-list" }, h("kbd", null, "⌘/Ctrl + Enter"), " check, or go to the next exercise once solved"),
      h("p", null, h("kbd", null, "⌘/Ctrl + Shift + Enter"), " run"),
      h("p", null, h("kbd", null, "Esc"), " leave the editor (then Tab moves on)"),
      h("p", null, h("kbd", null, "Alt + ←/→"), " previous or next exercise, outside the editor"),
    ),
  );
}
