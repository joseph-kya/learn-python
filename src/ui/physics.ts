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
import { referenceFor } from "../physics/constants.ts";
import { classifySlip, type SlipKind } from "../physics/progress.ts";
import { SHEETS, findTwin, label, newSeed, paramsFor, referenceInputs, sheetHref, twinHref, twinSlug } from "../physics/sheets.ts";
import * as ps from "../physics/store.ts";
import { PRINCIPLES, PRINCIPLE_ORDER, isPrinciple, judgeStrategy, strategyFor, type Principle } from "../physics/strategy.ts";
import type { P, Part, Sheet, Twin } from "../physics/types.ts";
import * as store from "../store.ts";
import { courseSwitch } from "./course.ts";
import { confirmDialog } from "./dialog.ts";
import { meshCanvas } from "./home.ts";

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? "⌘" : "Ctrl";

const STATUS_TEXT: Record<ps.RowStatus, string> = { todo: "Not tried", tried: "Tried", independent: "Independent", assisted: "Assisted", review: "Needs review" };
const sheetIds = (s: Sheet) => s.twins.map((t) => t.id);

// Small line icons used only here (stroke follows currentColor).
const lineIcon = (d: string, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON_REF = lineIcon('<path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v12.5H7.5A2.5 2.5 0 0 1 5 17z"/><path d="M5 17a2.5 2.5 0 0 1 2.5-2.5H19M9 8.5h6"/>');
const ICON_COMPASS = lineIcon('<circle cx="12" cy="12" r="8.5"/><path d="m15.2 8.8-2 4.4-4.4 2 2-4.4z"/>');
const ICON_SLIP = lineIcon('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.8v4.9M12 16.2h.01"/>', 20);
const ICON_SOLO = lineIcon('<path d="M5 12.5 9.5 17 19 7.5"/>', 20);
const ICON_OPEN = lineIcon('<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4.5V9h-4.5"/>', 20);

/** Giancoli practice sheets have ids "g1", "g2", …; the AAU exercise sheets are "sheet0", "sheet1", …. */
export const isGiancoli = (s: Sheet) => s.id.startsWith("g");
const sheetName = (s: Sheet) => (isGiancoli(s) ? s.title : `Sheet ${s.n}`);
const sheetOf = (t: Twin) => SHEETS.find((s) => s.twins.includes(t));

/** Route of a twin inside the sheet that holds it: "#/p/sheet1/t05", "#/p/g1/t01". */
function hrefTwin(t: Twin): string {
  const s = sheetOf(t);
  return s ? `#/p/${s.id}/${twinSlug(t) ?? t.id}` : twinHref(t);
}

export type PhysicsRoute = { kind: "home" } | { kind: "sheet"; sheet: Sheet } | { kind: "twin"; sheet: Sheet; twin: Twin } | { kind: "missing" };

/** "#/p" → home, "#/p/sheet1" or "#/p/g1" → a sheet, "#/p/sheet1/t05" or "#/p/g1/t01" → a twin of that sheet. */
export function parsePhysicsRoute(path: string): PhysicsRoute {
  const clean = path.replace(/^#/, "").replace(/\/+$/, "");
  if (clean === "/p" || clean === "" || clean === "/") return { kind: "home" };
  const m = /^\/p\/([a-z]+\d+)(?:\/(t\w+))?$/i.exec(clean);
  const sheet = m ? sheetById(m[1]) : undefined;
  if (!m || !sheet) return { kind: "missing" };
  if (!m[2]) return { kind: "sheet", sheet };
  const twin = sheet.twins.find((t) => twinSlug(t) === m[2]);
  return twin ? { kind: "twin", sheet, twin } : { kind: "missing" };
}

/** One physics page for a route, with the body page kind it needs. */
export function physicsRoutePage(path: string, cleanups: (() => void)[]): { page: HTMLElement; kind: "p-home" | "p-sheet" | "p-twin" } {
  const r = parsePhysicsRoute(path);
  if (r.kind === "home") return { page: physicsHome(cleanups), kind: "p-home" };
  if (r.kind === "twin") return { page: twinPage(r.twin.id, cleanups), kind: "p-twin" };
  return { page: sheetPage(r.kind === "sheet" ? r.sheet : undefined), kind: "p-sheet" };
}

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
  const targetSheet = sheetOf(target);
  const where = targetSheet && isGiancoli(targetSheet) ? `in ${targetSheet.title}` : `on sheet ${target.sheet}`;
  const contHref = hrefTwin(target);
  const exercise = SHEETS.filter((s) => !isGiancoli(s));
  const giancoli = SHEETS.filter(isGiancoli);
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
          h("span", { class: "continue-text" }, h("small", null, last ? `Continue ${where}` : `Start ${where.replace(/^on /, "with ")}`), h("strong", null, `${target.num}. ${target.title}`)),
          h("span", { class: "btn primary" }, last ? "Continue" : "Start", h("kbd", null, "↵")),
        ),
      ),
    ),
    h(
      "div",
      { class: "home-units" },
      readiness(target.id),
      sheetSection("sheets-h", "Exercise sheets", exercise),
      giancoli.length ? sheetSection("giancoli-h", "Giancoli practice", giancoli) : null,
      h("p", { class: "home-foot" }, "Physics progress is saved in this browser and included in the ", h("a", { href: "#/settings" }, "progress file"), "."),
    ),
  );
}

function sheetSection(headingId: string, title: string, sheets: Sheet[]): HTMLElement {
  return h(
    "section",
    { class: "home-section", "aria-labelledby": headingId },
    h("h2", { id: headingId }, title),
    h(
      "ol",
      { class: "units" },
      sheets.map((s) => {
        const c = ps.sheetCounts(sheetIds(s));
        return h(
          "li",
          null,
          h(
            "a",
            { class: `unit-row${c.independent === s.twins.length ? " is-done" : ""}`, href: sheetHref(s) },
            h("span", { class: "unit-num", "aria-hidden": "true" }, s.n),
            h("span", { class: "unit-main" }, h("span", { class: "unit-title" }, h("span", { class: "visually-hidden" }, isGiancoli(s) ? `${title} ${s.n}: ` : `Sheet ${s.n}: `), s.title)),
            h("span", { class: "unit-count" }, `${c.solved} / ${s.twins.length}`),
            h("span", { class: "chev" }, svg(icons.chevron)),
          ),
        );
      }),
    ),
  );
}

const SLIP_ADVICE: Record<Exclude<SlipKind, "other">, { title: string; tip: string }> = {
  units: { title: "Watch your units", tip: "Convert every given value to SI before you substitute, and carry the unit through each line." },
  sign: { title: "Watch your signs", tip: "Fix an axis direction first: every velocity, acceleration and force takes its sign from it." },
  trig: { title: "Watch your angles", tip: "Check whether the angle is measured from the horizontal or the vertical, and that the calculator is in DEG or RAD to match." },
  factor: { title: "Watch factors and missing terms", tip: "Recheck each ½, 2, square and square root, and that every force or energy term made it into the equation." },
  concept: { title: "Name the law first", tip: "Before computing, say which principle applies and why. “Strategy first” on a problem page practises exactly that." },
};

/** Weak spots: the slip pattern seen most often, and the next problem worth another rep. Hidden until there is one. */
function readiness(continueId: string): HTMLElement | null {
  const top = ps.topSlipKind();
  const weak = ps.weakSpot(SHEETS.flatMap(sheetIds));
  const weakAt = weak && weak.id !== continueId ? findTwin(weak.id) : undefined;
  const rows: HTMLElement[] = [];
  if (top && top.kind !== "other") {
    const advice = SLIP_ADVICE[top.kind];
    rows.push(
      h(
        "li",
        { class: "ready-row is-slip" },
        h("span", { class: "ready-icon" }, svg(ICON_SLIP)),
        h("span", { class: "ready-main" }, h("span", { class: "ready-title" }, advice.title), h("span", { class: "ready-sub" }, advice.tip)),
        h("span", { class: "ready-count" }, `${top.count}×`, h("span", { class: "visually-hidden" }, ` ${top.count === 1 ? "slip" : "slips"} of this kind`)),
      ),
    );
  }
  if (weak && weakAt) {
    rows.push(
      h(
        "li",
        null,
        h(
          "a",
          { class: `ready-row is-action is-${weak.reason}`, href: hrefTwin(weakAt.twin) },
          h("span", { class: "ready-icon" }, svg(weak.reason === "helped" ? ICON_SOLO : ICON_OPEN)),
          h(
            "span",
            { class: "ready-main" },
            h("span", { class: "ready-title" }, weak.reason === "helped" ? "Solve without help" : "Finish an open problem"),
            h("span", { class: "ready-sub" }, `${sheetName(weakAt.sheet)} · ${weakAt.twin.num}. ${weakAt.twin.title}`),
          ),
          h("span", { class: "chev" }, svg(icons.chevron)),
        ),
      ),
    );
  }
  if (!rows.length) return null;
  return h("section", { class: "home-section", "aria-labelledby": "ready-h" }, h("h2", { id: "ready-h" }, "Weak spots"), h("ul", { class: "units ready-list" }, rows));
}

// ---------------------------------------------------------------- sheet

export function sheetById(id: string): Sheet | undefined {
  return SHEETS.find((s) => s.id === id);
}

export function sheetPage(sheet: Sheet | undefined): HTMLElement {
  // The app router only knows "sheetN" routes; resolve the others ("#/p/g1", "#/p/g1/t01") here.
  if (!sheet && typeof location !== "undefined") {
    const r = parsePhysicsRoute(location.hash);
    if (r.kind === "sheet") sheet = r.sheet;
    else if (r.kind === "twin") return routedTwin(r.twin.id);
  }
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
      h("div", { class: "num" }, isGiancoli(sheet) ? "Giancoli practice" : `Sheet ${sheet.n}`),
      h("h1", { tabindex: "-1" }, sheet.title),
      h(
        "p",
        { class: "vault" },
        isGiancoli(sheet) ? `Problems from “${sheet.source}”${sheet.note ? ` (${sheet.note})` : ""}, with new numbers each round.` : `One twin for every problem of “${sheet.source}”${sheet.note ? ` (${sheet.note})` : ""}. Same wording, new numbers.`,
      ),
    ),
    h(
      "section",
      { class: "ex-aside sheet-list", "aria-labelledby": "twins-h" },
      h(
        "div",
        { class: "aside-head" },
        h("div", null, h("h2", { id: "twins-h" }, isGiancoli(sheet) ? `${c.solved}/${sheet.twins.length} solved` : `Sheet ${sheet.n}: ${c.solved}/${sheet.twins.length} solved`), h("p", { class: "aside-count" }, `${c.independent} without help`)),
        h("a", { class: "btn primary", href: hrefTwin(open) }, c.solved === 0 ? "Start" : c.solved === sheet.twins.length ? "Review" : "Next unsolved"),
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
              { class: `ex-row tw-row is-${st}`, href: hrefTwin(t) },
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

/** A twin reached through sheetPage's fallback: its listeners are released on the next route change. */
function routedTwin(id: string): HTMLElement {
  const own: (() => void)[] = [];
  const page = twinPage(id, own);
  const release = () => {
    window.removeEventListener("hashchange", release);
    for (const fn of own) fn();
  };
  window.addEventListener("hashchange", release);
  // the router marks this as a sheet page; the twin layout (pinned toolbar, full-width bar) needs "p-twin"
  queueMicrotask(() => {
    if (page.isConnected) document.body.dataset.page = "p-twin";
  });
  return page;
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
  const page = h("div", { class: "ex-page tw-page" });
  const pad = mathPad(page);
  cleanups.push(pad.destroy);
  let p: P = paramsFor(twin, ps.round(id).seed);
  let views: PartView[] = [];
  const live = h("div", { class: "visually-hidden", "aria-live": "polite", role: "status" });

  const lastSlip = new Map<number, string>(); // part → the wrong input already counted as a slip

  // ---------- "Which law first?"
  const strategy = strategyFor(twin);
  const strategyBox = h("section", { class: "tw-strategy", id: "strategy", "aria-labelledby": "strategy-h" });
  const strategyToggle = h(
    "button",
    { class: "btn tool-pill", type: "button", id: "strategy-first", "aria-pressed": String(ps.strategyFirst()), "aria-controls": "strategy" },
    svg(ICON_COMPASS),
    "Strategy first",
  ) as HTMLButtonElement;
  function paintStrategy() {
    const r = ps.round(id);
    const picked = isPrinciple(r.strategy) ? r.strategy : undefined;
    strategyToggle.setAttribute("aria-pressed", String(ps.strategyFirst()));
    strategyBox.hidden = !ps.strategyFirst() || (!picked && r.solved);
    if (strategyBox.hidden) {
      strategyBox.replaceChildren();
      return;
    }
    const fb = picked ? judgeStrategy(strategy, picked) : undefined;
    strategyBox.dataset.state = fb?.verdict ?? "";
    const option = (k: Principle) => {
      const state = !picked ? "" : k === picked ? (fb!.verdict === "right" ? "is-right" : fb!.verdict === "also" ? "is-also" : "is-wrong") : k === strategy.primary ? "is-best" : "is-dim";
      const mark = state === "is-right" || state === "is-best" ? svg(icons.check) : state === "is-wrong" ? svg(icons.cross) : null;
      return h(
        "button",
        { type: "button", class: `strat-opt ${state}`.trim(), "aria-pressed": String(k === picked), disabled: picked ? true : undefined, onclick: () => pickStrategy(k) },
        h("span", null, PRINCIPLES[k].label),
        mark,
      );
    };
    const feedback = fb ? h("p", { class: `strat-feedback is-${fb.verdict}`, tabindex: "-1" }, h("strong", null, fb.title), " ", fb.text) : null;
    strategyBox.replaceChildren();
    append(strategyBox, [
      h("h2", { class: "strat-q", id: "strategy-h" }, "Which principle starts this problem?"),
      h("div", { class: "strat-options", role: "group", "aria-labelledby": "strategy-h" }, PRINCIPLE_ORDER.map(option)),
      feedback,
    ]);
  }
  function pickStrategy(k: Principle) {
    if (isPrinciple(ps.round(id).strategy)) return;
    ps.setStrategy(id, k);
    const fb = judgeStrategy(strategy, k);
    if (fb.verdict === "wrong") ps.recordSlips(["concept"]);
    paintStrategy();
    live.textContent = `${fb.title} ${fb.text}`;
    const fbEl = strategyBox.querySelector<HTMLElement>(".strat-feedback");
    fbEl?.focus({ preventScroll: true });
    fbEl?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  strategyToggle.addEventListener("click", () => {
    const on = !ps.strategyFirst();
    ps.setStrategyFirst(on);
    paintStrategy();
    live.textContent = on ? "Strategy first is on." : "Strategy first is off.";
    if (on && !strategyBox.hidden && matchMedia("(max-width: 899px)").matches)
      strategyBox.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });

  // ---------- Constants & SI
  const refBtn = h(
    "button",
    { class: "btn tool-pill", type: "button", id: "constants", "aria-haspopup": "dialog", onclick: () => openReference(refBtn, id, page) },
    svg(ICON_REF),
    "Constants & SI",
  ) as HTMLButtonElement;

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
    checkBtn.replaceChildren(solved && next ? "Next twin" : "Check", h("kbd", null, `${MOD}↵`));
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
      location.hash = hrefTwin(next);
      return;
    }
    const r = ps.round(id);
    const ok: Record<string, boolean> = {};
    let wrong = false;
    let filled = 0;
    let passed = 0;
    let firstBad: PartView | undefined;
    const slips: SlipKind[] = [];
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
        if (res.verdict === "fail" && v.part.kind !== "self") {
          wrong = true;
          // one slip per wrong answer: checking the same wrong input again doesn't count twice
          const typed = v.value().join("\u241f");
          if (lastSlip.get(i) !== typed) {
            lastSlip.set(i, typed);
            slips.push(classifySlip(res.message, v.part.kind));
          }
        }
        firstBad ??= v;
      }
    }
    const all = passed === views.length;
    ps.recordSlips(slips);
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
      hintBtn = h("button", { class: "btn", type: "button", id: "hint", onclick: openHint }, shown === 0 ? "Show a hint" : `Show hint ${shown + 1}`, h("kbd", null, "H")) as HTMLButtonElement;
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
      solutionVisual(),
    );
  }

  /** The optional drawing of the worked solution, zoomable like every other figure. */
  function solutionVisual(): HTMLElement | null {
    const draw = solutionVisuals.get(twin.id) ?? (twin as Twin & { solutionFigure?: SolutionVisual }).solutionFigure;
    if (!draw) return null;
    let markup = "";
    try {
      markup = draw(p);
    } catch {
      return null; // a broken drawing never hides the written steps
    }
    return markup.trim() ? h("div", { class: "tw-solution-visual" }, figure(markup)) : null;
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
        ? h("a", { class: "icon-btn", href: hrefTwin(to), "aria-label": `${dir === "prev" ? "Previous" : "Next"}: ${to.title}`, title: dir === "prev" ? "Previous (P)" : "Next (N)" }, svg(icons[dir]))
        : h("span", { class: "icon-btn is-off", "aria-hidden": "true" }, svg(icons[dir]));
    taskPane.replaceChildren();
    append(taskPane, [
      h(
        "div",
        { class: "task-nav" },
        h("a", { class: "crumb", href: sheetHref(sheet) }, svg(icons.back), h("span", null, sheetName(sheet))),
        h("div", { class: "pager" }, navBtn(prev, "prev"), h("span", { class: "pos", "aria-label": `Twin ${index + 1} of ${sheet.twins.length}` }, `${index + 1} of ${sheet.twins.length}`), navBtn(next, "next")),
      ),
      h("div", { class: "ex-meta" }, h("span", null, isGiancoli(sheet) ? `${sheet.source} / ${twin.num}` : `Twin of Set ${String(sheet.n).padStart(2, "0")} / ${twin.num}`), r.solved ? h("span", { class: "solved-badge" }, svg(icons.check), "Solved") : null),
      h("h1", { id: "ex-title", tabindex: "-1" }, twin.title),
      h("div", { class: "prose prompt tw-prompt", html: block(twin.prompt(p)) }),
      twin.figure ? figure(twin.figure(p)) : null,
      twin.usesG ? h("p", { class: "tw-note" }, "Use g = 9.81 m/s².") : null,
      h("div", { class: "tw-tools" }, refBtn, strategyToggle),
    ]);
    answersPane.replaceChildren(
      h("div", { class: "toolbar" }, h("span", { class: "toolbar-title" }, "Your answers"), h("span", { class: "spacer" }), views.some(v => v.inputs.length) ? pad.toggle : null, newBtn, checkBtn),
      h("div", { class: "tw-parts" }, strategyBox, summary, views.map((v) => v.el)),
    );
    lastSlip.clear();
    paintStrategy();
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

  const onKey = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (document.querySelector("dialog[open]")) return;
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      doCheck();
      return;
    }
    if (target.closest?.("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === "n" && next) location.hash = hrefTwin(next);
    else if (key === "p" && prev) location.hash = hrefTwin(prev);
    else if (key === "h") openHint();
    else if (key === "e") views.find((v) => v.inputs.length)?.inputs[0]?.focus();
    else return;
    e.preventDefault();
  };
  document.addEventListener("keydown", onKey);
  cleanups.push(() => document.removeEventListener("keydown", onKey));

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

// ---------------------------------------------------------------- worked-solution drawings

/** Draws the worked solution for one set of numbers: an inline SVG string whose <svg> has class "fig-svg". */
export type SolutionVisual = (p: P) => string;
const solutionVisuals = new Map<string, SolutionVisual>();

/** Add a drawing to a twin's worked solution. It shows under the written steps once the solution is open. */
export function registerSolutionVisual(twinId: string, draw: SolutionVisual) {
  solutionVisuals.set(twinId, draw);
}

// ---------------------------------------------------------------- Constants & SI sheet

/** A bottom sheet on phones, a side panel on wide screens. Closes on Escape, the close button, a tap outside,
 *  or (phones) a downward drag on its header. */
function openReference(trigger: HTMLElement, twinId: string, host: HTMLElement) {
  const dialog = h("dialog", { class: "ref-drawer", "aria-labelledby": "ref-h" });
  let closing = false;
  const finish = () => {
    if (dialog.open) dialog.close();
  };
  const close = () => {
    if (closing) return;
    closing = true;
    dialog.classList.add("is-closing");
    dialog.addEventListener("animationend", (e) => e.target === dialog && finish());
    window.setTimeout(finish, 320); // in case no animation runs
  };
  const closeBtn = h("button", { type: "button", class: "icon-btn ref-close", "aria-label": "Close constants and SI units", onclick: close }, svg(icons.cross));
  const head = h("div", { class: "ref-head" }, h("span", { class: "ref-grabber", "aria-hidden": "true" }), h("h2", { id: "ref-h" }, "Constants & SI"), closeBtn);
  const body = h(
    "div",
    { class: "ref-body" },
    referenceFor(twinId).map(({ section, withheld }) =>
      h(
        "section",
        { class: `ref-section is-${section.id}`, "aria-labelledby": `ref-${section.id}` },
        h("h3", { id: `ref-${section.id}` }, section.title),
        withheld
          ? h("p", { class: "ref-withheld" }, "Hidden on this problem: it asks for exactly these.")
          : h(
              "ul",
              { class: "ref-list" },
              section.items.map((it) => h("li", { class: "ref-row" }, h("span", { class: "ref-expr", html: inline(it.expr) }), it.name ? h("span", { class: "ref-name" }, it.name) : null)),
            ),
      ),
    ),
  );
  dialog.append(head, body);
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) close();
  });
  dialog.addEventListener("close", () => {
    dialog.remove();
    trigger.focus({ preventScroll: true });
  });

  // drag the header down to dismiss (bottom-sheet layout only); the sheet follows the finger 1:1
  const sheetLayout = matchMedia("(max-width: 899px)");
  let drag: { id: number; y: number; t: number; dy: number; v: number } | null = null;
  head.addEventListener("pointerdown", (e) => {
    if (!sheetLayout.matches || closing || (e.target as Element).closest("button")) return;
    drag = { id: e.pointerId, y: e.clientY, t: e.timeStamp, dy: 0, v: 0 };
    head.setPointerCapture(e.pointerId);
    dialog.style.transition = "none";
  });
  head.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = Math.max(0, e.clientY - drag.y);
    const dt = Math.max(1, e.timeStamp - drag.t);
    drag.v = (dy - drag.dy) / dt;
    drag.dy = dy;
    drag.t = e.timeStamp;
    dialog.style.transform = `translate3d(0, ${dy}px, 0)`;
  });
  const release = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dy, v } = drag;
    drag = null;
    if (dy > Math.min(140, dialog.offsetHeight * 0.3) || v > 0.5) {
      closing = true;
      dialog.style.transition = "transform 220ms cubic-bezier(0.32, 0.72, 0, 1)";
      dialog.style.transform = "translate3d(0, 100%, 0)";
      dialog.addEventListener("transitionend", finish, { once: true });
      window.setTimeout(finish, 300);
    } else {
      dialog.style.transition = "transform 320ms var(--spring)";
      dialog.style.transform = "";
    }
  };
  head.addEventListener("pointerup", release);
  head.addEventListener("pointercancel", release);

  host.append(dialog);
  dialog.showModal();
  body.scrollTop = 0;
}
