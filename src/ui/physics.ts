// The physics course: home (sheet list), a sheet's twins, and the twin page (prompt, parts with live preview,
// Check, hints, gated worked solution, New numbers). Loaded on demand, so the Python pages don't carry it.
import "./physics.css";
import { figure } from "./figure.ts";
import { mathPad } from "./mathPad.ts";
import { append, h, svg } from "../dom.ts";
import { icons } from "../icons.ts";
import { checkPart, previewPart, type PartResult } from "../physics/check.ts";
import { block, inline, plain, unitText } from "../physics/format.ts";
import { prettyName } from "../physics/expr.ts";
import { SHEETS, findTwin, label, newSeed, paramsFor, referenceInputs, sheetHref, twinHref } from "../physics/sheets.ts";
import * as ps from "../physics/store.ts";
import type { P, Part, Sheet, Twin } from "../physics/types.ts";
import * as store from "../store.ts";
import { courseSwitch } from "./course.ts";
import { confirmDialog } from "./dialog.ts";
import { meshCanvas } from "./home.ts";
import { ALT, MOD, bindProblemShortcuts, kbdHint } from "./shortcuts.ts";

const STATUS_TEXT: Record<ps.RowStatus, string> = { todo: "Not tried", tried: "Tried", independent: "Independent", assisted: "Assisted", review: "Needs review" };
const sheetIds = (s: Sheet) => s.twins.map((t) => t.id);

function statusIcon(st: ps.RowStatus): HTMLElement {
  const icon = st === "independent" || st === "assisted" ? icons.solved : st === "todo" ? icons.todo : icons.tried;
  return h("span", { class: "status", "aria-hidden": "true" }, svg(icon));
}

function nextOpen(sheet: Sheet): Twin {
  return sheet.twins.find((t) => !ps.record(t.id)?.solvedEver) ?? sheet.twins[0];
}

function nextOpenOverall(): Twin {
  for (const sheet of SHEETS) {
    const t = sheet.twins.find((tw) => !ps.record(tw.id)?.solvedEver);
    if (t) return t;
  }
  return SHEETS[0].twins[0];
}

// ---------------------------------------------------------------- home

export function physicsHome(cleanups: (() => void)[]): HTMLElement {
  const mesh = store.progress().settings.homeGradient;
  const all = SHEETS.flatMap(sheetIds);
  const { solved, independent } = ps.sheetCounts(all);
  const lastId = ps.physics().last;
  const last = lastId ? findTwin(lastId) : undefined;
  const target = last && !ps.record(last.twin.id)?.round.solved ? last.twin : nextOpenOverall();
  const contHref = twinHref(target);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && (e.target === document.body || e.target === document.documentElement)) location.hash = contHref;
  };
  document.addEventListener("keydown", onKey);
  cleanups.push(() => document.removeEventListener("keydown", onKey));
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
        courseSwitch("physics"),
        h("h1", { tabindex: "-1" }, "Physics reps"),
        h("p", { class: "lede" }, "Twins of the Physics 1 exercise sheets: the same problems with new numbers. Solve on paper, type each final answer with its unit."),
        h("p", { class: "tally" }, h("strong", null, String(solved)), ` of ${all.length} solved, ${independent} without help`),
        h(
          "a",
          { class: "continue", href: contHref },
          h("span", { class: "continue-text" }, h("small", null, last ? `Continue on sheet ${target.sheet}` : `Start with sheet ${target.sheet}`), h("strong", null, `${target.num}. ${target.title}`)),
          h("span", { class: "btn primary" }, last ? "Continue" : "Start", kbdHint("↵")),
        ),
      ),
    ),
    h(
      "section",
      { class: "home-units", "aria-labelledby": "sheets-h" },
      h("h2", { id: "sheets-h" }, "Exercise sheets"),
      h(
        "ol",
        { class: "units" },
        SHEETS.map((s) => {
          const c = ps.sheetCounts(sheetIds(s));
          return h(
            "li",
            null,
            h(
              "a",
              { class: `unit-row${c.independent === s.twins.length ? " is-done" : ""}`, href: sheetHref(s) },
              h("span", { class: "unit-num", "aria-hidden": "true" }, s.n),
              h("span", { class: "unit-main" }, h("span", { class: "unit-title" }, h("span", { class: "visually-hidden" }, `Sheet ${s.n}: `), s.title)),
              h("span", { class: "unit-count" }, `${c.solved} / ${s.twins.length}`),
              h("span", { class: "chev" }, svg(icons.chevron)),
            ),
          );
        }),
      ),
      h("p", { class: "home-foot" }, "Physics progress is saved in this browser and included in the ", h("a", { href: "#/settings" }, "progress file"), "."),
    ),
  );
}

// ---------------------------------------------------------------- sheet

export function sheetById(id: string): Sheet | undefined {
  return SHEETS.find((s) => s.id === id);
}

export function sheetPage(sheet: Sheet | undefined): HTMLElement {
  if (!sheet) return h("div", { class: "unit-page" }, h("h1", { tabindex: "-1" }, "Sheet not found"), h("p", null, h("a", { class: "btn small", href: "#/p" }, "All sheets")));
  const c = ps.sheetCounts(sheetIds(sheet));
  const open = nextOpen(sheet);
  return h(
    "div",
    { class: "unit-page sheet-page" },
    h(
      "header",
      { class: "unit-head" },
      h("a", { class: "crumb", href: "#/p" }, svg(icons.back), h("span", null, "Physics")),
      h("div", { class: "num" }, `Sheet ${sheet.n}`),
      h("h1", { tabindex: "-1" }, sheet.title),
      h("p", { class: "vault" }, `One twin for every problem of “${sheet.source}”${sheet.note ? ` (${sheet.note})` : ""}. Same wording, new numbers.`),
    ),
    h(
      "section",
      { class: "ex-aside sheet-list", "aria-labelledby": "twins-h" },
      h(
        "div",
        { class: "aside-head" },
        h("div", null, h("h2", { id: "twins-h" }, `Sheet ${sheet.n}: ${c.solved}/${sheet.twins.length} solved`), h("p", { class: "aside-count" }, `${c.independent} without help`)),
        h("a", { class: "btn primary", href: twinHref(open) }, c.solved === 0 ? "Start" : c.solved === sheet.twins.length ? "Review" : "Next unsolved"),
      ),
      h(
        "ol",
        { class: "ex-list" },
        sheet.twins.map((t) => {
          const st = ps.rowStatus(t.id);
          return h(
            "li",
            null,
            h(
              "a",
              { class: `ex-row tw-row is-${st}`, href: twinHref(t) },
              statusIcon(st),
              h("span", { class: "tw-num" }, t.num),
              h("span", { class: "title" }, h("span", { class: "tw-title" }, t.title), h("span", { class: "tw-skill" }, t.skill, st === "todo" ? null : h("span", { class: `tw-state-inline is-${st}` }, ` · ${STATUS_TEXT[st]}`))),
              h("span", { class: `tw-state is-${st}` }, STATUS_TEXT[st]),
            ),
          );
        }),
      ),
    ),
  );
}

// ---------------------------------------------------------------- twin

interface PartView {
  part: Part;
  el: HTMLElement;
  inputs: HTMLInputElement[]; // text boxes (number, vector, expr, unit)
  previews: HTMLElement[];
  result: HTMLElement;
  value: () => string[];
  set: (vals: string[]) => void;
}

const VERDICT_TEXT: Record<string, string> = { pass: "Right", fail: "Not yet", unreadable: "Could not read", unverifiable: "Could not verify", empty: "" };

function partKey(i: number, j = 0) {
  return `${i}.${j}`;
}

export function twinPage(id: string, cleanups: (() => void)[]): HTMLElement {
  const found = findTwin(id);
  if (!found) return h("div", { class: "unit-page" }, h("h1", { tabindex: "-1" }, "Twin not found"), h("p", null, h("a", { class: "btn small", href: "#/p" }, "All sheets")));
  const { sheet, twin, index } = found;
  const prev = sheet.twins[index - 1];
  const next = sheet.twins[index + 1];
  const page = h("div", { class: "ex-page tw-page split-workspace" });
  const pad = mathPad(page);
  cleanups.push(pad.destroy);
  let p: P = paramsFor(twin, ps.round(id).seed);
  let views: PartView[] = [];
  const live = h("div", { class: "visually-hidden", "aria-live": "polite", role: "status" });

  const checkBtn = h("button", { class: "btn primary", type: "button", id: "check" }) as HTMLButtonElement;
  const newBtn = h("button", { class: "btn", type: "button", id: "new-numbers", title: "Same problem, fresh numbers" }, "New numbers") as HTMLButtonElement;
  const summary = h("p", { class: "tw-summary", role: "status" });
  const help = h("div", { class: "help", role: "region", "aria-label": "Hints and solution" });
  const helpPane = h("section", { class: "pane help-pane", "aria-label": "Hints and solution" });

  function exposeForTests() {
    (window as unknown as { __physics: unknown }).__physics = { id, seed: ps.round(id).seed, p: { ...p }, answers: twin.parts.map((part) => referenceInputs(part, p)) };
  }

  function paintCheck() {
    const solved = ps.round(id).solved;
    checkBtn.replaceChildren(solved && next ? "Next twin" : "Check", kbdHint(`${MOD}↵`));
    page.classList.toggle("is-solved", solved);
  }

  // ---------- parts
  function partView(part: Part, i: number): PartView {
    const r = ps.round(id);
    const result = h("p", { class: "tw-result", "aria-live": "polite" });
    const previews: HTMLElement[] = [];
    const inputs: HTMLInputElement[] = [];
    const legend = h("legend", null, h("span", { html: inline(label(part.label, p)) }));
    const el = h("fieldset", { class: `part tw-part kind-${part.kind}`, "data-part": String(i) }, legend);
    if (part.axis) el.append(h("p", { class: "tw-axis" }, part.axis));
    const onEdit = () => {
      if (r.ok[i]) {
        delete r.ok[i];
        r.solved = false;
        summary.replaceChildren();
        paintCheck();
      }
      el.dataset.state = "";
      result.replaceChildren();
    };
    const textBox = (key: string, placeholder: string, aria: string) => {
      const inp = h("input", {
        type: "text",
        class: "tw-input",
        id: `in-${key.replace(".", "-")}`,
        autocomplete: "off",
        autocapitalize: "off",
        autocorrect: "off",
        spellcheck: "false",
        enterkeyhint: "done",
        placeholder,
        "aria-label": aria,
      }) as HTMLInputElement;
      inp.value = r.inputs[key] ?? "";
      const pv = h("p", { class: "tw-preview", id: `pv-${key.replace(".", "-")}` });
      inp.setAttribute("aria-describedby", pv.id);
      pad.register(inp, part);
      inputs.push(inp);
      previews.push(pv);
      return { inp, pv };
    };
    const paintPreview = (j: number) => {
      const pr = previewPart(part, j, inputs[j].value);
      const pv = previews[j];
      pv.textContent = pr?.text ?? "";
      pv.classList.toggle("is-bad", !!pr && !pr.ok);
    };

    if (part.kind === "number" || part.kind === "unit") {
      const { inp, pv } = textBox(partKey(i), part.kind === "unit" ? "unit" : "number and unit", plain(label(part.label, p)));
      const row = h("div", { class: "tw-field" }, inp);
      el.append(row, pv);
    } else if (part.kind === "expr") {
      const { inp, pv } = textBox(partKey(i), "expression", plain(label(part.label, p)));
      const syms = Object.keys(part.symbols).map(prettyName).join(", ");
      const lhsHtml = part.lhs
        ? part.lhs
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/\b([A-Za-z]+)_([A-Za-z0-9]+)\b/g, "$1<sub>$2</sub>")
            .replace(/\b([A-Za-z]+)(\d+)\b/g, (_, a: string, d: string) => prettyName(a + d))
        : "";
      el.append(
        h("div", { class: "tw-field" }, part.lhs ? h("span", { class: "tw-lhs", html: lhsHtml }) : null, inp),
        h("p", { class: "tw-symbols" }, `In ${syms}${Object.keys(part.symbols).length ? "" : ""}; write ^ for powers, sqrt(…), sin(…).`),
        pv,
      );
    } else if (part.kind === "vector") {
      const grid = h("div", { class: "tw-vector" });
      part.fields.forEach((f, j) => {
        const lab = label(f.label, p);
        const { inp, pv } = textBox(partKey(i, j), "", `${plain(label(part.label, p))}: ${lab}`);
        grid.append(h("label", { class: "tw-comp", for: inp.id }, h("span", { class: "tw-comp-label" }, lab), h("span", { class: "tw-comp-box" }, inp, h("span", { class: "tw-unit" }, unitText(f.unit))), pv));
      });
      el.append(grid);
    } else if (part.kind === "choice") {
      const name = `opt-${i}`;
      const opts = part.options(p);
      el.append(
        h(
          "div",
          { class: "options" },
          opts.map((o, k) => {
            const radio = h("input", { type: "radio", name, value: String(k) }) as HTMLInputElement;
            if (r.inputs[partKey(i)] === String(k)) radio.checked = true;
            radio.addEventListener("change", () => {
              ps.setInput(id, partKey(i), String(k));
              delete r.ok[i];
              el.dataset.state = "";
              result.replaceChildren();
            });
            return h("label", { class: "option" }, radio, h("span", { html: inline(o) }));
          }),
        ),
      );
    } else if (part.kind === "self") {
      const box = h("div", { class: "tw-self" });
      const draftKey = `${i}.draft`;
      const draft = part.explanation ? h("textarea", {
        class: "tw-draft", rows: 3, maxlength: 2000, placeholder: "Explain in your own words…",
        "aria-label": plain(label(part.label, p)),
      }) : null;
      const show = h("button", { class: "btn", type: "button" }, "Show the model");
      const comparison = h("div", { class: "tw-comparison" });
      const markRow = h("div", { class: "segmented tw-mark", role: "group", "aria-label": "Does your work match the model?" });
      const paintMark = () => {
        for (const b of markRow.querySelectorAll("button")) {
          b.setAttribute("aria-pressed", String(r.inputs[partKey(i)] === b.dataset.v));
          b.disabled = !!draft && !draft.value.trim();
        }
      };
      const mark = (v: string) => {
        ps.setInput(id, partKey(i), v);
        onEdit();
        paintMark();
      };
      for (const [value, title] of [["yes", "Mine matches"], ["no", "Not yet"]]) {
        markRow.append(h("button", { type: "button", "data-v": value, onclick: () => mark(value) }, title));
      }
      const reveal = () => {
        show.hidden = true;
        const model = part.explanation
          ? h("div", { class: "tw-explanation prose" }, h("strong", null, "Model answer"), h("div", { html: part.reveal(p) }))
          : figure(part.reveal(p), true);
        comparison.replaceChildren(model, h("p", { class: "tw-axis" }, draft ? "Compare the reasoning, even if your wording differs." : "Compare your work with the model."), markRow);
        paintMark();
      };
      show.addEventListener("click", () => {
        ps.revealSelf(id, i);
        reveal();
        comparison.tabIndex = -1;
        comparison.focus({ preventScroll: true });
        comparison.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
      if (draft) {
        draft.value = r.inputs[draftKey] ?? "";
        show.disabled = !draft.value.trim();
        draft.addEventListener("focus", () => pad.close(false));
        draft.addEventListener("input", () => {
          ps.setInput(id, draftKey, draft.value);
          show.disabled = !draft.value.trim();
          mark("");
        });
        box.append(draft);
      }
      const instruction = draft ? "Write your answer first, then compare it yourself." :
        part.forceIds ? "Draw and label the forces on paper before revealing the diagram." : "Do it on paper first.";
      box.append(h("p", { class: "tw-axis" }, instruction), show, comparison);
      if (r.revealed.includes(i)) reveal();
      el.append(box);
    }
    inputs.forEach((inp, j) => {
      inp.addEventListener("input", () => {
        ps.setInput(id, partKey(i, j), inp.value);
        paintPreview(j);
        onEdit();
      });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          doCheck();
        }
      });
      if (inp.value) paintPreview(j);
    });
    el.append(result);
    if (r.ok[i]) {
      el.dataset.state = "pass";
      const message = part.kind !== "self" ? "Right." : r.inputs[partKey(i)] === "yes" ? "Self-checked." : "Completed in the previous format.";
      result.replaceChildren(svg(icons.check), h("span", null, message));
    }
    const value = () => {
      if (part.kind === "choice" || part.kind === "self") return [r.inputs[partKey(i)] ?? ""];
      return inputs.map((x) => x.value);
    };
    const set = (vals: string[]) => vals.forEach((v, j) => inputs[j] && (inputs[j].value = v));
    return { part, el, inputs, previews, result, value, set };
  }

  function showResult(v: PartView, res: PartResult) {
    v.el.dataset.state = res.verdict;
    if (v.part.kind === "self" && res.verdict === "pass") {
      v.result.replaceChildren(svg(icons.check), "Self-checked.");
      return;
    }
    if (res.verdict === "empty" && v.part.kind === "self") {
      v.result.textContent = v.el.querySelector(".tw-mark") ? "Mark whether your work matches." : "Compare with the model to finish this part.";
      return;
    }
    if (res.verdict === "empty" && !res.message) {
      v.result.replaceChildren();
      return;
    }
    const icon = res.verdict === "pass" ? icons.check : res.verdict === "fail" ? icons.cross : null;
    v.result.replaceChildren(icon ? svg(icon) : h("span", { class: "tw-dot", "aria-hidden": "true" }), h("span", null, h("strong", null, `${VERDICT_TEXT[res.verdict] || "Missing"}. `), res.message.replace(/^Right\.?\s*/, "")));
    if (res.fields && v.part.kind === "vector") {
      res.fields.forEach((f, j) => {
        const box = v.inputs[j].closest(".tw-comp");
        if (box) (box as HTMLElement).dataset.state = f.verdict;
      });
    }
  }

  function doCheck() {
    pad.close();
    if (ps.round(id).solved && next) {
      location.hash = twinHref(next);
      return;
    }
    const r = ps.round(id);
    const ok: Record<string, boolean> = {};
    let wrong = false;
    let filled = 0;
    let passed = 0;
    let firstBad: PartView | undefined;
    for (const [i, v] of views.entries()) {
      if (r.ok[i]) {
        passed++;
        filled++;
        continue;
      }
      const res = checkPart(v.part, v.value(), p);
      showResult(v, res);
      if (res.verdict !== "empty") filled++;
      if (res.verdict === "pass") {
        ok[i] = true;
        passed++;
      } else {
        if (res.verdict === "fail" && v.part.kind !== "self") wrong = true;
        firstBad ??= v;
      }
    }
    const all = passed === views.length;
    const outcome = ps.recordCheck(id, ok, wrong, all);
    const total = views.length;
    if (all) {
      const text = outcome === "independent" ? "Solved without help." : outcome === "assisted" ? "Solved with hints." : outcome === "review" ? "Solved after the solution: worth another try with new numbers." : "Solved.";
      summary.className = "tw-summary is-pass";
      summary.replaceChildren(svg(icons.check), h("span", null, text));
    } else {
      summary.className = `tw-summary${wrong ? " is-fail" : ""}`;
      summary.replaceChildren(h("span", null, filled === 0 ? "Complete a part first." : `${passed} of ${total} parts complete.`));
    }
    live.textContent = summary.textContent ?? "";
    paintCheck();
    paintHelp();
    if (firstBad && !all) {
      const target = firstBad.inputs.find((x) => x.closest("[data-state]")?.getAttribute("data-state") !== "pass") ?? firstBad.inputs[0]
        ?? firstBad.el.querySelector<HTMLElement>(".tw-mark button:enabled, .tw-self > button:enabled:not([hidden])")
        ?? firstBad.el.querySelector<HTMLElement>("textarea, input");
      if (matchMedia("(max-width: 699px)").matches) firstBad.el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      target?.focus({ preventScroll: true });
    }
  }

  // ---------- hints and solution
  let hintBtn: HTMLButtonElement | null = null;
  function paintHelp(animateNew = false): HTMLElement | null {
    const r = ps.round(id);
    help.replaceChildren();
    let newest: HTMLElement | null = null;
    const shown = Math.min(r.hintsUsed, twin.hints.length);
    const names = ["The idea", "The relations", "Equations set up"];
    for (let i = 0; i < shown; i++) {
      const el = h("div", { class: `hint${animateNew && i === shown - 1 ? " is-new" : ""}` }, h("span", { class: "hint-label" }, `Hint ${i + 1} of ${twin.hints.length}: ${names[i] ?? ""}`), h("div", { class: "prose", html: block(twin.hints[i](p)) }));
      help.append(el);
      newest = el;
    }
    const row = h("div", { class: "help-row" });
    hintBtn = null;
    if (shown < twin.hints.length) {
      hintBtn = h("button", { class: "btn", type: "button", id: "hint", onclick: openHint }, shown === 0 ? "Show a hint" : `Show hint ${shown + 1}`, kbdHint("H")) as HTMLButtonElement;
      row.append(hintBtn);
    }
    if (!r.solutionSeen) {
      if (ps.solutionUnlocked(id, twin.hints.length)) row.append(h("button", { class: "btn quiet", type: "button", id: "show-solution", onclick: () => reveal(false) }, "Show solution"));
      else {
        help.append(h("p", { class: "lock-note" }, `Solution opens after ${ps.CHECKS_AND_HINTS_FOR_SOLUTION} checks with a wrong answer and every hint: ${Math.min(r.attempts, 3)}/3 checks, ${shown}/${twin.hints.length} hints.`));
        row.append(
          h("button", {
            class: "btn quiet",
            type: "button",
            id: "give-up",
            onclick: async () => {
              if (await confirmDialog("Show the solution now?", "Seeing it before you've really tried takes away the practice. Afterwards, try the twin again with new numbers.", "Show solution")) reveal(true);
            },
          }, "Give up"),
        );
      }
    }
    help.append(row);
    if (r.solutionSeen) help.append(solutionBox());
    return newest;
  }

  function solutionBox(): HTMLElement {
    return h(
      "div",
      { class: "solution tw-solution", id: "solution" },
      h("div", { class: "box-head" }, h("span", null, "Worked solution for these numbers")),
      h("ol", { class: "tw-steps" }, twin.steps(p).map((s) => h("li", { class: "prose", html: block(s.text) }))),
    );
  }

  function openHint() {
    if (ps.round(id).hintsUsed >= twin.hints.length) return;
    ps.openHint(id);
    const el = paintHelp(true);
    if (el) {
      el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
      requestAnimationFrame(() => el.scrollIntoView({ block: "nearest" }));
    }
  }

  function reveal(gaveUp: boolean) {
    ps.seeSolution(id, gaveUp);
    paintHelp();
    document.getElementById("solution")?.scrollIntoView({ block: "nearest" });
  }

  // ---------- layout
  const answersPane = h("section", { class: "pane tw-answers", "aria-label": "Your answers" });
  const taskPane = h("section", { class: "pane task-pane", "aria-labelledby": "ex-title" });

  function build() {
    pad.reset();
    p = paramsFor(twin, ps.round(id).seed);
    views = twin.parts.map(partView);
    const r = ps.round(id);
    summary.className = "tw-summary";
    summary.replaceChildren();
    if (r.solved) {
      summary.className = "tw-summary is-pass";
      summary.replaceChildren(svg(icons.check), h("span", null, "Solved. Try it again with new numbers, or go on."));
    }
    const navBtn = (to: Twin | undefined, dir: "prev" | "next") =>
      to
        ? h("a", { class: "icon-btn", href: twinHref(to), "aria-label": `${dir === "prev" ? "Previous" : "Next"}: ${to.title}`, title: dir === "prev" ? `Previous (${ALT}+[ or P)` : `Next (${ALT}+] or N)` }, svg(icons[dir]))
        : h("span", { class: "icon-btn is-off", "aria-hidden": "true" }, svg(icons[dir]));
    taskPane.replaceChildren();
    append(taskPane, [
      h(
        "div",
        { class: "task-nav" },
        h("a", { class: "crumb", href: sheetHref(sheet) }, svg(icons.back), h("span", null, `Sheet ${sheet.n}`)),
        h("div", { class: "pager" }, navBtn(prev, "prev"), h("span", { class: "pos", "aria-label": `Twin ${index + 1} of ${sheet.twins.length}` }, `${index + 1} of ${sheet.twins.length}`), navBtn(next, "next")),
      ),
      h("div", { class: "ex-meta" }, h("span", null, `Twin of Set ${String(sheet.n).padStart(2, "0")} / ${twin.num}`), r.solved ? h("span", { class: "solved-badge" }, svg(icons.check), "Solved") : null),
      h("h1", { id: "ex-title", tabindex: "-1" }, twin.title),
      h("div", { class: "prose prompt tw-prompt", html: block(twin.prompt(p)) }),
      twin.figure ? figure(twin.figure(p)) : null,
      twin.usesG ? h("p", { class: "tw-note" }, "Use g = 9.81 m/s².") : null,
    ]);
    answersPane.replaceChildren(
      h("div", { class: "toolbar" }, h("span", { class: "toolbar-title" }, "Your answers"), h("span", { class: "spacer" }), views.some(v => v.inputs.length) ? pad.toggle : null, newBtn, checkBtn),
      h("div", { class: "tw-parts" }, summary, views.map((v) => v.el)),
    );
    paintCheck();
    paintHelp();
    exposeForTests();
  }

  checkBtn.addEventListener("click", doCheck);
  newBtn.addEventListener("click", () => {
    const before = JSON.stringify(p);
    let seed = newSeed();
    for (let k = 0; k < 50 && JSON.stringify(paramsFor(twin, seed)) === before; k++) seed = newSeed();
    ps.newRound(id, seed);
    build();
    placeHelp();
    live.textContent = "New numbers. Your answers were cleared.";
    newBtn.focus();
  });

  page.prepend(taskPane, answersPane, helpPane, live);
  build();

  // phones: hints and the solution go below the answers
  const phone = matchMedia("(max-width: 699px)");
  const placeHelp = () => {
    if (phone.matches) helpPane.append(help);
    else taskPane.append(help);
  };
  placeHelp();
  phone.addEventListener("change", placeHelp);
  cleanups.push(() => phone.removeEventListener("change", placeHelp));

  // Keep focused answer inputs visible above the math pad inside the independent right-pane scroller.
  const onFocusIn = (e: FocusEvent) => {
    const padEl = page.querySelector<HTMLElement>("#math-pad");
    if (!padEl || padEl.hidden) return;
    const target = e.target;
    if (!(target instanceof HTMLElement)) return;
    requestAnimationFrame(() => {
      const padRect = padEl.getBoundingClientRect();
      const elRect = target.getBoundingClientRect();
      if (elRect.bottom > padRect.top - 16) {
        target.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
    });
  };
  answersPane.addEventListener("focusin", onFocusIn);
  cleanups.push(() => answersPane.removeEventListener("focusin", onFocusIn));

  cleanups.push(
    bindProblemShortcuts({
      onCheck: doCheck,
      onHint: openHint,
      onPrev: prev ? () => { location.hash = twinHref(prev); } : undefined,
      onNext: next ? () => { location.hash = twinHref(next); } : undefined,
      onFocusEditor: () => views.find((v) => v.inputs.length)?.inputs[0]?.focus(),
      onEscape: () => {
        const padEl = page.querySelector<HTMLElement>("#math-pad");
        if (padEl && !padEl.hidden) {
          pad.close();
          return true;
        }
        return false;
      },
    }),
  );

  // phones: the toolbar is pinned to the bottom; lift it above the on-screen keyboard
  const vv = window.visualViewport;
  if (vv) {
    let raf = 0;
    const place = () => {
      raf = 0;
      const bar = answersPane.querySelector<HTMLElement>(".toolbar");
      if (!bar) return;
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      if (kb > 0) {
        page.style.setProperty("--kb", `${kb}px`);
        bar.dataset.kb = "";
      } else if ("kb" in bar.dataset) {
        page.style.removeProperty("--kb");
        delete bar.dataset.kb;
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };
    vv.addEventListener("resize", schedule);
    vv.addEventListener("scroll", schedule);
    cleanups.push(() => {
      cancelAnimationFrame(raf);
      vv.removeEventListener("resize", schedule);
      vv.removeEventListener("scroll", schedule);
    });
  }
  return page;
}
