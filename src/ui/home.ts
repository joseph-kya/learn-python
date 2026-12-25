import { findMeta, unitMetas } from "../content.ts";
import { h, svg } from "../dom.ts";
import { icons } from "../icons.ts";
import * as store from "../store.ts";
import { solvedCount } from "./common.ts";
import { courseSwitch } from "./course.ts";
import { kbdHint } from "./shortcuts.ts";

let cachedMesh: HTMLCanvasElement | null = null;

/** Render the 5-blob grainy mesh once onto a low-res canvas and reuse it (GPU texture scale on scroll/resize). */
export function meshCanvas(): HTMLCanvasElement {
  if (cachedMesh) return cachedMesh;
  const w = 480;
  const hgt = 200;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = hgt;
  c.className = "mesh";
  c.setAttribute("aria-hidden", "true");
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0c1a4b";
    ctx.fillRect(0, 0, w, hgt);
    // Painted bottom-to-top for deep, luminous Apple-grade atmospheric depth.
    const blobs: [number, number, number, number, string, string, number][] = [
      [0.6, 0.56, 0.34, 0.52, "#4688ff", "rgba(70, 136, 255, 0)", 0.72],
      [0.98, 1.0, 0.38, 0.64, "#f27c54", "rgba(242, 124, 84, 0)", 0.74],
      [0.79, 0.1, 0.44, 0.72, "#0f9c92", "rgba(15, 156, 146, 0)", 0.72],
      [0.36, 1.04, 0.52, 0.74, "#2059eb", "rgba(32, 89, 235, 0)", 0.72],
      [0.06, 0.16, 0.6, 0.88, "#081234", "rgba(8, 18, 52, 0)", 0.74],
    ];
    for (const [cx, cy, rx, ry, c0, c1, stop] of blobs) {
      ctx.save();
      ctx.translate(cx * w, cy * hgt);
      ctx.scale(rx * w, ry * hgt);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, c0);
      g.addColorStop(stop, c1);
      ctx.fillStyle = g;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    // Bake subtle overlay grain once so scrolling/resizing never triggers SVG feTurbulence or mix-blend-mode.
    const img = ctx.getImageData(0, 0, w, hgt);
    const d = img.data;
    let seed = 0x9e3779b9;
    for (let i = 0; i < d.length; i += 4) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const a = (seed >>> 24) * 0.2; // 0..51, ~0.20 overlay alpha
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      d[i] = r + (((r < 128 ? r : 255 - r) * a) >> 8);
      d[i + 1] = g + (((g < 128 ? g : 255 - g) * a) >> 8);
      d[i + 2] = b + (((b < 128 ? b : 255 - b) * a) >> 8);
    }
    ctx.putImageData(img, 0, 0);
  }
  cachedMesh = c;
  return c;
}

/** Compact circular progress ring rendered inside tabular count pills. */
export function progressRing(done: number, total: number): Element {
  const r = 5.5;
  const circ = 2 * Math.PI * r;
  const frac = total > 0 ? Math.max(0, Math.min(1, done / total)) : 0;
  const fill =
    frac > 0
      ? `<circle class="ring-fill" cx="7" cy="7" r="${r}" stroke-dasharray="${(circ * frac).toFixed(2)} ${circ.toFixed(2)}"/>`
      : "";
  return svg(
    `<svg class="unit-ring" viewBox="0 0 14 14" aria-hidden="true"><circle class="ring-track" cx="7" cy="7" r="${r}"/>${fill}</svg>`,
  );
}

export function homePage(cleanups: (() => void)[], prefetch?: (href: string) => void): HTMLElement {
  const total = unitMetas.reduce((n, u) => n + u.exercises.length, 0);
  const solved = unitMetas.reduce((n, u) => n + solvedCount(u), 0);
  const last = store.progress().last;
  const at = last ? findMeta(last) : undefined;
  let firstOpenId: string | undefined;
  for (const u of unitMetas) {
    const found = u.exercises.find((e) => !store.get(e.id).solved);
    if (found) {
      firstOpenId = found.id;
      break;
    }
  }
  const mesh = store.progress().settings.homeGradient;

  const target = at ?? (firstOpenId ? findMeta(firstOpenId) : undefined);
  const contHref = target ? `#/e/${target.exercise.id}` : "";
  const cont = target
    ? h(
        "a",
        {
          class: "continue",
          href: contHref,
          onpointerenter: prefetch ? () => prefetch(contHref) : undefined,
          onfocus: prefetch ? () => prefetch(contHref) : undefined,
        },
        h("span", { class: "continue-text" }, h("small", null, at ? `Continue in unit ${target.unit.number}` : "Start with unit 1"), h("strong", null, target.exercise.title)),
        h("span", { class: "btn primary" }, at ? "Continue" : "Start", kbdHint("↵")),
      )
    : null;

  if (target) {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && (e.target === document.body || e.target === document.documentElement)) location.hash = `#/e/${target.exercise.id}`;
    };
    document.addEventListener("keydown", onKey);
    cleanups.push(() => document.removeEventListener("keydown", onKey));
  }

  return h(
    "div",
    { class: `home${mesh ? " has-mesh" : ""}` },
    h(
      "header",
      { class: "home-band" },
      mesh ? meshCanvas() : null,
      h(
        "div",
        { class: "home-band-inner" },
        courseSwitch("python"),
        h("h1", { tabindex: "-1" }, "Python reps"),
        h("p", { class: "lede" }, "Small programs in the style of the Programming 1 task sheets. Hidden tests check your output character by character, like CodeRunner."),
        h("p", { class: "tally" }, h("strong", null, String(solved)), ` of ${total} solved`),
        cont,
      ),
    ),
    h(
      "section",
      { class: "home-units", "aria-labelledby": "units-h" },
      h("h2", { id: "units-h" }, "Units"),
      h(
        "ol",
        { class: "units" },
        unitMetas.map((u) => {
          const done = solvedCount(u);
          const href = `#/u/${u.id}`;
          return h(
            "li",
            null,
            h(
              "a",
              {
                class: `unit-row${done === u.exercises.length ? " is-done" : ""}`,
                href,
                onpointerenter: prefetch ? () => prefetch(href) : undefined,
                onfocus: prefetch ? () => prefetch(href) : undefined,
              },
              h("span", { class: "unit-num", "aria-hidden": "true" }, u.number),
              h("span", { class: "unit-main" }, h("span", { class: "unit-title" }, h("span", { class: "visually-hidden" }, `Unit ${u.number}: `), u.title)),
              h("span", { class: `unit-count${done > 0 ? " has-progress" : ""}` }, progressRing(done, u.exercises.length), `${done} / ${u.exercises.length}`),
              h("span", { class: "chev" }, svg(icons.chevron)),
            ),
          );
        }),
      ),
      h("p", { class: "home-foot" }, "Progress stays in this browser. ", h("a", { href: "#/settings" }, "Export it"), " to keep a copy."),
    ),
  );
}
