import { find, ordered, units } from "../content.ts";
import { h, svg } from "../dom.ts";
import { icons } from "../icons.ts";
import * as store from "../store.ts";
import { solvedCount, strip } from "./common.ts";

export function homePage(cleanups: (() => void)[]): HTMLElement {
  const total = units.reduce((n, u) => n + u.exercises.length, 0);
  const solved = units.reduce((n, u) => n + solvedCount(u), 0);
  const last = store.progress().last;
  const at = last ? find(last) : undefined;
  const firstOpen = units.flatMap(ordered).find((e) => !store.get(e.id).solved);
  const mesh = store.progress().settings.homeGradient;

  const target = at ?? (firstOpen ? find(firstOpen.id) : undefined);
  const cont = target
    ? h(
        "a",
        { class: "continue", href: `#/e/${target.exercise.id}` },
        h("span", { class: "continue-text" }, h("small", null, at ? `Continue in unit ${target.unit.number}` : "Start with unit 1"), h("strong", null, target.exercise.title)),
        h("span", { class: "btn primary" }, at ? "Continue" : "Start", h("kbd", null, "↵")),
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
      mesh ? h("div", { class: "mesh", "aria-hidden": "true" }) : null,
      h(
        "div",
        { class: "home-band-inner" },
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
        units.map((u) => {
          const done = solvedCount(u);
          return h(
            "li",
            null,
            h(
              "a",
              { class: `unit-row${done === u.exercises.length ? " is-done" : ""}`, href: `#/u/${u.id}` },
              h("span", { class: "unit-num", "aria-hidden": "true" }, u.number),
              h("span", { class: "unit-main" }, h("span", { class: "unit-title" }, h("span", { class: "visually-hidden" }, `Unit ${u.number}: `), u.title), strip(ordered(u))),
              h("span", { class: "unit-count" }, `${done} / ${u.exercises.length}`),
              h("span", { class: "chev" }, svg(icons.chevron)),
            ),
          );
        }),
      ),
      h("p", { class: "home-foot" }, "Progress stays in this browser. ", h("a", { href: "#/settings" }, "Export it"), " to keep a copy."),
    ),
  );
}
