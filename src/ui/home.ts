import { find, ordered, units } from "../content.ts";
import { h } from "../dom.ts";
import * as store from "../store.ts";
import { solvedCount, strip } from "./common.ts";

export function homePage(): HTMLElement {
  const total = units.reduce((n, u) => n + u.exercises.length, 0);
  const solved = units.reduce((n, u) => n + solvedCount(u), 0);
  const last = store.progress().last;
  const at = last ? find(last) : undefined;
  const firstOpen = units.flatMap(ordered).find((e) => !store.get(e.id).solved);

  const cont = at
    ? h(
        "div",
        { class: "continue" },
        h("div", { class: "continue-text" }, h("small", null, `Continue in unit ${at.unit.number}`), h("strong", null, at.exercise.title)),
        h("a", { class: "btn primary", href: `#/e/${at.exercise.id}` }, "Continue"),
      )
    : h(
        "div",
        { class: "continue" },
        h("div", { class: "continue-text" }, h("small", null, "Start here"), h("strong", null, firstOpen ? firstOpen.title : "")),
        h("a", { class: "btn primary", href: `#/u/${units[0].id}` }, "Open unit 1"),
      );

  return h(
    "div",
    { class: "narrow" },
    h(
      "header",
      { class: "home-head" },
      h("h1", { tabindex: "-1" }, "Python reps"),
      h(
        "p",
        { class: "lede" },
        "Small programs in the style of the Programming 1 task sheets. Hidden tests compare your output character by character, like CodeRunner.",
      ),
      h("p", { class: "lede" }, `${solved} of ${total} solved.`),
    ),
    cont,
    h(
      "ol",
      { class: "units", "aria-label": "Units" },
      units.map((u) =>
        h(
          "li",
          null,
          h(
            "a",
            { class: "unit-row", href: `#/u/${u.id}` },
            h("span", { class: "unit-num", "aria-hidden": "true" }, u.number),
            h("span", { class: "unit-title" }, h("span", { class: "visually-hidden" }, `Unit ${u.number}: `), u.title),
            h("span", { class: "unit-count" }, `${solvedCount(u)} / ${u.exercises.length}`),
            strip(ordered(u)),
          ),
        ),
      ),
    ),
    h("p", { class: "home-foot" }, "Progress is saved in this browser. ", h("a", { href: "#/settings" }, "Export or import it"), " to keep it safe."),
  );
}
