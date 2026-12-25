import type { EditorView } from "@codemirror/view";
import { GROUPS, ordered } from "../content.ts";
import { h, svg } from "../dom.ts";
import { createEditor, staticCode } from "../editor.ts";
import { icons } from "../icons.ts";
import { md } from "../md.ts";
import { runner } from "../py/runner.ts";
import * as store from "../store.ts";
import type { Example, Unit } from "../types.ts";
import { difficulty, solvedCount, statusIcon, statusOf } from "./common.ts";
import { renderRun } from "./results.ts";
import "./shortcuts.ts";

function exampleBlock(ex: Example, i: number, cleanups: (() => void)[]): HTMLElement {
  const out = h("div", { "aria-live": "polite" });
  const frame = h("div", { class: "editor-frame" });
  const initialDoc = ex.code.replace(/\n$/, "");
  let view: EditorView | null = null;
  let busy = false;
  const btn = h("button", { class: "btn small", type: "button" }, svg(icons.play), "Run") as HTMLButtonElement;
  const run = async () => {
    if (busy) {
      runner.stop();
      return;
    }
    busy = true;
    btn.replaceChildren(svg(icons.stop), "Stop");
    const code = view ? view.state.doc.toString() : initialDoc;
    const res = await runner.run(code, ex.stdin ?? "");
    out.replaceChildren(renderRun(res));
    busy = false;
    btn.replaceChildren(svg(icons.play), "Run");
  };
  btn.addEventListener("click", run);

  // Render a lightweight syntax-highlighted preview immediately; upgrade to live CodeMirror on
  // first pointerdown or focus so unit navigation mounts zero EditorViews.
  const preview = staticCode(initialDoc, frame, `Example ${i + 1} code, editable`, "python", true);
  let destroyed = false;
  const mountLive = (focusAfter = false) => {
    if (view || destroyed) return;
    preview.destroy();
    view = createEditor({ doc: initialDoc, parent: frame, label: `Example ${i + 1} code, editable`, onPrimary: run, onSecondary: run });
    if (focusAfter) view.focus();
  };
  frame.addEventListener("pointerdown", () => mountLive(true), { once: true });
  frame.addEventListener("focusin", () => mountLive(true), { once: true });

  const article = h(
    "article",
    { class: "example" },
    h("div", { class: "example-head" }, h("h3", null, ex.title), btn),
    frame,
    ex.stdin ? h("p", { class: "example-note" }, "Input fed to the program: ", h("code", null, ex.stdin.trim().split("\n").join(" ⏎ "))) : null,
    ex.note ? h("div", { class: "example-note prose", html: md(ex.note) }) : null,
    out,
  );

  cleanups.push(() => {
    destroyed = true;
    view?.destroy();
  });
  return article;
}

export function unitPage(unit: Unit | undefined, cleanups: (() => void)[], prefetch?: (href: string) => void): HTMLElement {
  if (!unit) return h("div", { class: "unit-page" }, h("h1", { tabindex: "-1" }, "Unit not found"), h("p", null, h("a", { class: "btn small", href: "#/" }, "All units")));
  const list = ordered(unit);
  const firstOpen = list.find((e) => !store.get(e.id).solved) ?? list[0];
  if (prefetch) prefetch(`#/e/${firstOpen.id}`);

  const done = solvedCount(unit);
  return h(
    "div",
    { class: "unit-page" },
    h(
      "header",
      { class: "unit-head" },
      h("a", { class: "crumb", href: "#/" }, svg(icons.back), h("span", null, "Units")),
      h("div", { class: "num" }, `Unit ${unit.number}`),
      h("h1", { tabindex: "-1" }, unit.title),
      h("p", { class: "vault" }, `Follows the VO note “${unit.vaultRef}”.`),
    ),
    h(
      "div",
      { class: "unit-grid" },
      h(
        "article",
        { class: "reading" },
        h("section", { class: "prose summary", "aria-label": "Explanation", html: md(unit.summary) }),
        h("section", { class: "examples", "aria-labelledby": "ex-h" }, h("h2", { id: "ex-h" }, "Try it"), unit.examples.map((e, i) => exampleBlock(e, i, cleanups))),
      ),
      h(
        "aside",
        { class: "ex-aside", "aria-labelledby": "list-h" },
        h(
          "div",
          { class: "aside-head" },
          h("div", null, h("h2", { id: "list-h" }, "Exercises"), h("p", { class: "aside-count" }, `${done} of ${list.length} solved`)),
          h("a", { class: "btn primary", href: `#/e/${firstOpen.id}` }, done === 0 ? "Start" : done === list.length ? "Review" : "Next unsolved"),
        ),
        GROUPS.map((g) => {
          const exs = list.filter(g.test);
          if (!exs.length) return null;
          return h(
            "div",
            { class: "group" },
            h("h3", null, g.title),
            h(
              "ol",
              { class: "ex-list" },
              exs.map((e) =>
                h(
                  "li",
                  null,
                  h(
                    "a",
                    { class: `ex-row is-${statusOf(e.id)}`, href: `#/e/${e.id}` },
                    statusIcon(e.id),
                    h("span", { class: "title" }, e.title),
                    difficulty(e.difficulty),
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    ),
  );
}
