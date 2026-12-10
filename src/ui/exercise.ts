// The exercise page: prompt, editor, Run / Check / Hint / Reset, test ledger, hints, gated solution.
import { KIND_LABEL, findMeta, nextMetaOf, prefetchUnit, prevMetaOf, type ExerciseMeta, type Located } from "../content.ts";
import { h, svg } from "../dom.ts";
import { acquireEditor, setDoc, staticCode } from "../editor.ts";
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
  if (!at) return h("div", { class: "narrow" }, h("h1", { tabindex: "-1" }, "Exercise not found"), h("p", null, h("a", { class: "btn small", href: "#/" }, "All units")));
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

  const isSolvedNow = (docVal?: string) => solvedCode !== null && (docVal !== undefined ? docVal : answer.get()) === solvedCode;
  let lastBusy: boolean | null = null;
  let lastNextMode: boolean | null = null;
  function paintButtons(docVal?: string) {
    if (busy) {
      if (lastBusy !== true) {
        lastBusy = true;
        runBtn.replaceChildren(svg(icons.stop), "Stop");
        runBtn.classList.add("danger");
        checkBtn.disabled = true;
      }
      return;
    }
    if (lastBusy !== false) {
      lastBusy = false;
      checkBtn.disabled = false;
      runBtn.classList.remove("danger");
      runBtn.replaceChildren(svg(icons.play), "Run");
    }
    const nextMode = Boolean(isSolvedNow(docVal) && next);
    if (nextMode !== lastNextMode) {
      lastNextMode = nextMode;
      if (nextMode) checkBtn.replaceChildren("Next exercise", h("kbd", null, `${MOD}↵`));
      else checkBtn.replaceChildren("Check", h("kbd", null, `${MOD}↵`));
    }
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
  const { view, release } = acquireEditor({
    doc,
    parent: frame,
    label: isPredict ? "Your answer: the exact output" : "Your code",
    plain: isPredict,
    placeholder: isPredict ? "Type the exact output here" : undefined,
    onChange: (d) => {
      store.saveCode(ex.id, d);
      paintButtons(d);
    },
    onPrimary: doCheck,
    onSecondary: doRun,
    onEscape: () => checkBtn.focus(),
  });
  cleanups.push(release);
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
  if (stdinBox) {
    stdinBox.value = (sample ?? "").replace(/\n$/, "");
    // as many rows as the sample input has lines (desktop keeps its 64px minimum)
    stdinBox.rows = Math.min(6, Math.max(1, stdinBox.value.split("\n").length));
  }

  // ---------- hints + solution (incremental DOM updates; no full rebuild on hint click or check)
  const help = h("div", { class: "help", "aria-label": "Hints and solution", role: "region" });
  const meta = h("div", { class: "ex-meta" }, h("span", null, KIND_LABEL[ex.kind]), difficulty(ex.difficulty));
  let solvedBadge: HTMLElement | null = null;
  let page: HTMLElement | undefined;

  function paintMeta() {
    const solved = store.get(ex.id).solved;
    if (solved && !solvedBadge) {
      solvedBadge = h("span", { class: "solved-badge" }, svg(icons.check), "Solved");
      meta.append(solvedBadge);
    }
    page?.classList.toggle("is-solved", solved);
  }

  let renderedHints = 0;
  let solutionRendered = false;
  const helpRow = h("div", { class: "help-row" });
  let lockNote: HTMLParagraphElement | null = null;
  let hintBtn: HTMLButtonElement | null = null;
  let hintBtnText: Text | null = null;
  let unlockBtn: HTMLButtonElement | null = null;
  let unlockMode: "none" | "show" | "give-up" = "none";
  help.append(helpRow);

  function makeHintEl(i: number, isNew: boolean): HTMLElement {
    return h(
      "div",
      { class: isNew ? "hint is-new" : "hint" },
      h("span", { class: "hint-label" }, `Hint ${i + 1} of ${ex.hints.length}`),
      h("div", { class: "prose", html: md(ex.hints[i]) }),
    );
  }

  function paintHelp(animateNew = false): HTMLElement | null {
    const p = store.get(ex.id);
    const shown = Math.min(p.hintsUsed, ex.hints.length);
    let newest: HTMLElement | null = null;
    while (renderedHints < shown) {
      const el = makeHintEl(renderedHints, animateNew);
      help.insertBefore(el, lockNote ?? helpRow);
      newest = el;
      renderedHints++;
    }

    // Update or remove the Show hint button in-place (never tearing it down under the pointer while clicking).
    if (shown < ex.hints.length) {
      const label = shown === 0 ? "Show a hint" : `Show hint ${shown + 1}`;
      if (!hintBtn) {
        hintBtnText = document.createTextNode(label);
        hintBtn = h("button", { class: "btn", type: "button", id: "hint", onclick: openNextHint }, hintBtnText, h("kbd", null, "H")) as HTMLButtonElement;
        helpRow.prepend(hintBtn);
      } else if (hintBtnText && hintBtnText.data !== label) {
        hintBtnText.data = label;
      }
    } else if (hintBtn) {
      hintBtn.remove();
      hintBtn = null;
      hintBtnText = null;
    }

    // Update lock note & solution/give-up button in-place.
    const wantMode: "none" | "show" | "give-up" = p.solutionSeen ? "none" : store.solutionUnlocked(ex) ? "show" : "give-up";
    if (wantMode === "give-up") {
      const checks = Math.min(p.attempts, store.HINTS_AND_ATTEMPTS_FOR_SOLUTION);
      const noteText = `Solution opens after ${store.HINTS_AND_ATTEMPTS_FOR_SOLUTION} checks and every hint: ${checks}/${store.HINTS_AND_ATTEMPTS_FOR_SOLUTION} checks, ${shown}/${ex.hints.length} hints.`;
      if (!lockNote) {
        lockNote = h("p", { class: "lock-note" }, noteText) as HTMLParagraphElement;
        help.insertBefore(lockNote, helpRow);
      } else if (lockNote.textContent !== noteText) {
        lockNote.textContent = noteText;
      }
    } else if (lockNote) {
      lockNote.remove();
      lockNote = null;
    }

    if (wantMode !== unlockMode) {
      unlockBtn?.remove();
      unlockBtn = null;
      unlockMode = wantMode;
      if (wantMode === "show") {
        unlockBtn = h("button", { class: "btn quiet", type: "button", id: "show-solution", onclick: () => reveal(false) }, "Show solution") as HTMLButtonElement;
        helpRow.append(unlockBtn);
      } else if (wantMode === "give-up") {
        unlockBtn = h("button", { class: "btn quiet", type: "button", id: "give-up", onclick: async () => {
          if (await confirmDialog("Show the solution now?", "Seeing it before you've really tried takes away the practice. You can still solve the exercise afterwards.", "Show solution")) reveal(true);
        } }, "Give up") as HTMLButtonElement;
        helpRow.append(unlockBtn);
      }
    }

    if (p.solutionSeen && !solutionRendered) {
      solutionRendered = true;
      void paintSolution();
    }
    return newest;
  }

  function openNextHint() {
    const shown = Math.min(store.get(ex.id).hintsUsed, ex.hints.length);
    if (shown >= ex.hints.length) return;
    store.openHint(ex.id);
    const el = paintHelp(true);
    if (el) {
      el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
      requestAnimationFrame(() => el.scrollIntoView({ block: "nearest" }));
    }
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
  cleanups.push(
    store.onRemoteSync((changed) => {
      if (!changed.exercises) return;
      paintMeta();
      paintHelp();
      paintButtons();
    }),
  );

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

  const helpPane = h("section", { class: "pane help-pane", "aria-label": "Hints and solution" });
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
    helpPane,
  );

  // ---------- phones: hints and the solution move below the editor and results, so the task card stays
  // short and the code and its Input box are on screen on first view
  const phone = matchMedia("(max-width: 699px)");
  const placeHelp = () => {
    if (phone.matches) helpPane.append(help);
    else page!.querySelector(".task-pane")!.append(help);
  };
  placeHelp();
  phone.addEventListener("change", placeHelp);
  cleanups.push(() => phone.removeEventListener("change", placeHelp));

  // ---------- phones: the toolbar is a bar pinned to the bottom; lift it above the on-screen keyboard
  const toolbar = page.querySelector<HTMLElement>(".toolbar");
  const vv = window.visualViewport;
  if (toolbar && vv) {
    let raf = 0;
    const place = () => {
      raf = 0;
      const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      if (kb > 0) {
        page.style.setProperty("--kb", `${kb}px`);
        toolbar.dataset.kb = "";
      } else if ("kb" in toolbar.dataset) {
        page.style.removeProperty("--kb");
        delete toolbar.dataset.kb;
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
