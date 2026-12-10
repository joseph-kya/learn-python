// The exercise page: prompt, editor, Run / Check / Hint / Reset, test ledger, hints, gated solution.
import type { EditorView } from "@codemirror/view";
import { KIND_LABEL, findMeta, nextMetaOf, prefetchUnit, prevMetaOf, type ExerciseMeta, type Located } from "../content.ts";
import { h, svg } from "../dom.ts";
import { createEditor, setDoc, staticCode } from "../editor.ts";
import { icons } from "../icons.ts";
import { md } from "../md.ts";
import { runner } from "../py/runner.ts";
import * as store from "../store.ts";
import type { Exercise } from "../types.ts";
import { difficulty } from "./common.ts";
import { confirmDialog } from "./dialog.ts";
import { quizForm, quizSolution, type AnswerInput } from "./quiz.ts";
import { renderCheck, renderRun } from "./results.ts";

const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? "⌘" : "Ctrl";

/** First stdin of an io test, to prefill the input box for Run. */
function sampleStdin(ex: Exercise): string | undefined {
  const t = ex.tests.find((t) => t.kind === "io");
  return t && t.kind === "io" ? t.stdin : ex.tests.some((t) => "stdin" in t && t.stdin) ? "" : undefined;
}

export function exercisePage(at: Located | undefined, cleanups: (() => void)[]): HTMLElement {
  if (!at) return h("div", { class: "narrow" }, h("h1", { tabindex: "-1" }, "Exercise not found"), h("p", null, h("a", { href: "#/" }, "All units")));
  const { unit, exercise: ex, index, list } = at;
  const isPredict = ex.kind === "predict-output";
  const isQuiz = ex.kind === "quiz";
  const noRun = isPredict || isQuiz;
  // Exercises whose tests preset variables (CodeRunner's Test column): Run uses the first example's setup.
  const firstIo = ex.tests.find((t) => t.kind === "io");
  const runPre = firstIo?.kind === "io" ? firstIo.pre ?? "" : "";
  const runPost = firstIo?.kind === "io" ? firstIo.post ?? "" : "";
  const prev = prevMetaOf(ex.id);
  const next = nextMetaOf(ex.id);
  if (next) {
    const nextLoc = findMeta(next.id);
    if (nextLoc && nextLoc.unit.id !== unit.id) prefetchUnit(nextLoc.unit.id);
  }
  const saved = store.get(ex.id);

  // ---------- state
  let busy = false;
  let solvedCode: string | null = saved.solved && saved.code !== undefined ? saved.code : null;

  // ---------- results + live region
  const results = h("div", { class: "results", id: "results" });
  const live = h("div", { class: "visually-hidden", "aria-live": "polite", role: "status" });
  const output = h("div");

  // ---------- editor
  const frame = h("div", { class: `editor-frame${isPredict ? " answer-frame" : ""}` });
  const doc = saved.code ?? ex.starter;
  let answer: AnswerInput;

  // ---------- buttons
  const checkBtn = h("button", { class: "btn primary", type: "button", id: "check" }) as HTMLButtonElement;
  const runBtn = h("button", { class: "btn", type: "button", id: "run" }) as HTMLButtonElement;
  const resetBtn = h("button", { class: "btn quiet", type: "button", title: `Back to the starting code (undo with ${MOD}+Z)` }, "Reset") as HTMLButtonElement;

  const isSolvedNow = () => solvedCode !== null && answer.get() === solvedCode;
  function paintButtons() {
    if (busy) {
      runBtn.replaceChildren(svg(icons.stop), "Stop");
      runBtn.classList.add("danger");
      checkBtn.disabled = true;
      return;
    }
    checkBtn.disabled = false;
    runBtn.classList.remove("danger");
    runBtn.replaceChildren(svg(icons.play), "Run");
    if (isSolvedNow() && next) checkBtn.replaceChildren("Next exercise", h("kbd", null, `${MOD}↵`));
    else checkBtn.replaceChildren("Check", h("kbd", null, `${MOD}↵`));
  }

  async function doRun() {
    if (busy) return runner.stop();
    if (noRun) return;
    busy = true;
    paintButtons();
    const res = await runner.run(answer.get(), stdinBox?.value ?? "", runPre, runPost);
    busy = false;
    paintButtons();
    output.replaceChildren(renderRun(res));
    live.textContent = res.error ? `Run finished with ${res.error.type} on line ${res.error.line ?? "?"}.` : res.timedOut ? "Run stopped: time limit." : "Run finished.";
  }

  async function doCheck() {
    if (busy) return;
    if (isSolvedNow() && next) {
      location.hash = `#/e/${next.id}`;
      return;
    }
    busy = true;
    paintButtons();
    const code = answer.get();
    output.replaceChildren();
    const res = await runner.check(ex, code);
    busy = false;
    if (!res.stopped) store.recordCheck(ex.id, code, res.passed);
    if (res.passed) solvedCode = code;
    results.replaceChildren(...renderCheck(res, isPredict, isQuiz));
    if (res.passed && isPredict) results.append(await realOutputBox());
    if (res.passed && isQuiz && ex.explain) results.append(explainBox());
    paintButtons();
    paintHelp();
    paintMeta();
    const failed = res.results.filter((r) => !r.ok).length;
    live.textContent = res.passed ? "All tests passed." : res.timedOut ? "Stopped: time limit." : `${failed} test${failed === 1 ? "" : "s"} failed. ${res.results.find((r) => !r.ok)?.detail ?? ""}`;
    if (window.matchMedia("(max-width: 979px)").matches) results.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  async function realOutputBox(): Promise<HTMLElement> {
    const out = await runner.expectedOutput(ex);
    return h("div", { class: "output" }, h("div", { class: "output-head" }, h("span", null, "Real output")), h("pre", null, out.replace(/\n$/, "")));
  }

  function explainBox(): HTMLElement {
    return h("div", { class: "hint explain" }, h("span", { class: "label" }, "Why"), h("div", { class: "prose", html: md(ex.explain ?? "") }));
  }

  checkBtn.addEventListener("click", doCheck);
  runBtn.addEventListener("click", doRun);
  resetBtn.addEventListener("click", () => {
    answer.set(isQuiz ? "" : ex.starter);
    answer.focus();
  });

  if (isQuiz) {
    answer = quizForm(ex, doc, () => {
      store.saveCode(ex.id, answer.get());
      paintButtons();
    });
    frame.className = "quiz-frame";
    frame.append(answer.el);
    answer.el.addEventListener("keydown", (e) => {
      if ((e as KeyboardEvent).key === "Enter" && ((e as KeyboardEvent).metaKey || (e as KeyboardEvent).ctrlKey)) {
        e.preventDefault();
        e.stopPropagation();
        doCheck();
      }
    });
  } else {
  const view: EditorView = createEditor({
    doc,
    parent: frame,
    label: isPredict ? "Your answer: the exact output" : "Your code",
    plain: isPredict,
    placeholder: isPredict ? "Type the exact output here" : undefined,
    onChange: (d) => {
      store.saveCode(ex.id, d);
      paintButtons();
    },
    onPrimary: doCheck,
    onSecondary: doRun,
  });
  // Esc leaves the editor and lands on Check.
  view.contentDOM.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      checkBtn.focus();
    }
  });
  cleanups.push(() => view.destroy());
  answer = { el: frame, get: () => view.state.doc.toString(), set: (v) => setDoc(view, v), focus: () => view.focus() };
  }

  // ---------- stdin box
  const sample = noRun ? undefined : sampleStdin(ex);
  let stdinBox: HTMLTextAreaElement | undefined;
  const stdinField =
    sample !== undefined
      ? h(
          "div",
          { class: "stdin" },
          h("label", { class: "label", for: "stdin" }, "Input"),
          (stdinBox = h("textarea", { id: "stdin", rows: "3", spellcheck: "false", autocapitalize: "off" }) as HTMLTextAreaElement),
        )
      : null;
  const setupNote = runPre
    ? h("p", { class: "setup-note" }, "Run first sets ", h("code", null, runPre.trim().split("\n").join("; ")), runPost ? [", then runs ", h("code", null, runPost.trim())] : null, ".")
    : null;
  if (stdinBox) stdinBox.value = (sample ?? "").replace(/\n$/, "");

  // ---------- hints + solution
  const help = h("div", { class: "help", "aria-label": "Hints and solution", role: "region" });
  const meta = h("div", { class: "ex-meta" });
  let page: HTMLElement | undefined;

  function paintMeta() {
    const p = store.get(ex.id);
    meta.replaceChildren(h("span", null, KIND_LABEL[ex.kind]), difficulty(ex.difficulty));
    if (p.solved) meta.append(h("span", { class: "solved-badge" }, svg(icons.check), "Solved"));
    page?.classList.toggle("is-solved", p.solved);
  }

  function openNextHint() {
    const shown = Math.min(store.get(ex.id).hintsUsed, ex.hints.length);
    if (shown >= ex.hints.length) return;
    store.openHint(ex.id);
    paintHelp();
    const el = help.querySelectorAll<HTMLElement>(".hint")[shown];
    el?.classList.add("is-new");
    el?.setAttribute("tabindex", "-1");
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest" });
  }

  function paintHelp() {
    const p = store.get(ex.id);
    const shown = Math.min(p.hintsUsed, ex.hints.length);
    const items: HTMLElement[] = ex.hints.slice(0, shown).map((text, i) =>
      h("div", { class: "hint" }, h("span", { class: "hint-label" }, `Hint ${i + 1} of ${ex.hints.length}`), h("div", { class: "prose", html: md(text) })),
    );
    const row = h("div", { class: "help-row" });
    if (shown < ex.hints.length) {
      row.append(h("button", { class: "btn", type: "button", id: "hint", onclick: openNextHint }, shown === 0 ? "Show a hint" : `Show hint ${shown + 1}`, h("kbd", null, "H")));
    }
    if (!p.solutionSeen) {
      if (store.solutionUnlocked(ex)) {
        row.append(h("button", { class: "btn quiet", type: "button", id: "show-solution", onclick: () => reveal(false) }, "Show solution"));
      } else {
        row.append(
          h("button", { class: "btn quiet", type: "button", id: "give-up", onclick: async () => {
            if (await confirmDialog("Show the solution now?", "Seeing it before you've really tried takes away the practice. You can still solve the exercise afterwards.", "Show solution")) reveal(true);
          } }, "Give up"),
        );
        const checks = Math.min(p.attempts, store.HINTS_AND_ATTEMPTS_FOR_SOLUTION);
        items.push(h("p", { class: "lock-note" }, `Solution opens after ${store.HINTS_AND_ATTEMPTS_FOR_SOLUTION} checks and every hint: ${checks}/${store.HINTS_AND_ATTEMPTS_FOR_SOLUTION} checks, ${shown}/${ex.hints.length} hints.`));
      }
    }
    help.replaceChildren(...items, row);
    if (p.solutionSeen) void paintSolution();
  }

  async function paintSolution() {
    const box = h("div", { class: "solution", id: "solution" }, h("div", { class: "box-head" }, h("span", null, isPredict ? "Real output" : isQuiz ? "Answers" : "Reference solution")));
    help.append(box);
    if (isQuiz) {
      box.append(quizSolution(ex, await runner.quizAnswers(ex)));
      if (ex.explain) box.append(h("div", { class: "prose explain-body", html: md(ex.explain) }));
    } else if (isPredict) box.append(h("pre", { style: "margin:0;padding:10px 12px;font-size:13.5px" }, (await runner.expectedOutput(ex)).replace(/\n$/, "")));
    else {
      const holder = h("div");
      box.append(holder);
      const v = staticCode(ex.solution, holder, "Reference solution");
      cleanups.push(() => v.destroy());
    }
  }

  function reveal(gaveUp: boolean) {
    store.seeSolution(ex.id, gaveUp);
    paintHelp();
    document.getElementById("solution")?.scrollIntoView({ block: "nearest" });
  }

  paintMeta();
  paintHelp();
  paintButtons();

  // ---------- keys. In the editor: ⌘↵ check, ⌘⇧↵ run, Esc leaves. Outside: N/P/H/R/E.
  const onKey = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    const typing = target.closest?.(".cm-editor, textarea, input, select");
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      if (typing && target.closest(".cm-editor")) return; // the editor's own keymap handles it
      e.preventDefault();
      if (e.shiftKey) doRun();
      else doCheck();
      return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
    const key = e.key.toLowerCase();
    if (key === "n" && next) location.hash = `#/e/${next.id}`;
    else if (key === "p" && prev) location.hash = `#/e/${prev.id}`;
    else if (key === "h") openNextHint();
    else if (key === "r" && !noRun) doRun();
    else if (key === "e") answer.focus();
    else return;
    e.preventDefault();
  };
  document.addEventListener("keydown", onKey);
  cleanups.push(() => document.removeEventListener("keydown", onKey));

  // ---------- shown code (predict-output)
  let shownBox: HTMLElement | null = null;
  if (isPredict || (isQuiz && ex.show)) {
    shownBox = h("div", { class: "shown" });
    const v = staticCode(ex.show ?? ex.solution, shownBox, ex.showLang === "text" ? "Pseudocode" : "Code to read", ex.showLang ?? "python");
    cleanups.push(() => v.destroy());
  }

  const navBtn = (to: ExerciseMeta | undefined, dir: "prev" | "next") =>
    to
      ? h("a", { class: "icon-btn", href: `#/e/${to.id}`, "aria-label": dir === "prev" ? `Previous: ${to.title}` : `Next: ${to.title}`, title: dir === "prev" ? "Previous (P)" : "Next (N)" }, svg(icons[dir]))
      : h("span", { class: "icon-btn is-off", "aria-hidden": "true" }, svg(icons[dir]));

  const keyRow = (keys: string, what: string) => h("div", { class: "key-row" }, h("dt", null, keys.split(" ").map((k) => h("kbd", null, k))), h("dd", null, what));
  // one key cap per chord; a space separates alternatives
  const empty = h(
    "div",
    { class: "results-empty" },
    h("p", null, isQuiz ? "Answer every part, then check." : isPredict ? "Type the exact output, then check it." : "Write the program, then check it against the hidden tests."),
    h(
      "dl",
      { class: "key-list", "aria-label": "Keyboard shortcuts" },
      keyRow(`${MOD}↵`, "Check, or next exercise once solved"),
      noRun ? null : keyRow(`${MOD}⇧↵`, "Run with the input below"),
      isQuiz ? null : keyRow("Esc", "Leave the editor"),
      keyRow("N P", "Next or previous exercise"),
      keyRow("H", "Next hint"),
      keyRow("E", isQuiz ? "Back to the answers" : "Back to the editor"),
    ),
  );
  results.append(empty);
  const clearEmpty = () => empty.remove();
  runBtn.addEventListener("click", clearEmpty);
  checkBtn.addEventListener("click", clearEmpty);
  document.addEventListener("keydown", clearEmptyOnKey);
  function clearEmptyOnKey(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") clearEmpty();
    if (!(e.target as HTMLElement).closest?.(".cm-editor, textarea, input, select") && e.key.toLowerCase() === "r") clearEmpty();
  }
  cleanups.push(() => document.removeEventListener("keydown", clearEmptyOnKey));

  page = h(
    "div",
    { class: `ex-page${isQuiz ? " is-quiz" : ""}${store.get(ex.id).solved ? " is-solved" : ""}` },
    h(
      "section",
      { class: "pane task-pane", "aria-labelledby": "ex-title" },
      h(
        "div",
        { class: "task-nav" },
        h("a", { class: "crumb", href: `#/u/${unit.id}`, title: `Unit ${unit.number}: ${unit.title}` }, svg(icons.back), h("span", null, `Unit ${unit.number}`)),
        h("div", { class: "pager" }, navBtn(prev, "prev"), h("span", { class: "pos", "aria-label": `Exercise ${index + 1} of ${list.length}` }, `${index + 1} of ${list.length}`), navBtn(next, "next")),
      ),
      meta,
      h("h1", { id: "ex-title", tabindex: "-1" }, ex.title),
      h("div", { class: "prose prompt", html: md(ex.prompt) }),
      shownBox,
      help,
    ),
    h(
      "section",
      { class: "pane editor-pane", "aria-label": isQuiz ? "Your answers" : "Editor" },
      h(
        "div",
        { class: "toolbar" },
        isPredict ? h("span", { class: "toolbar-title", id: "answer-label" }, "Your answer: the exact output") : isQuiz ? h("span", { class: "toolbar-title" }, "Your answers") : h("span", { class: "toolbar-title is-file" }, "main.py"),
        h("span", { class: "spacer" }),
        resetBtn,
        noRun ? null : runBtn,
        checkBtn,
      ),
      frame,
      stdinField ? h("div", { class: "stdin-wrap" }, stdinField, setupNote) : null,
    ),
    h("section", { class: "pane results-pane", "aria-label": "Results" }, live, results, output),
  );
  return page;
}
