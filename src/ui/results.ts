// Renders a Check (the ledger of hidden tests with a character-exact diff) and a Run (output pane).
import { h, svg } from "../dom.ts";
import { icons } from "../icons.ts";
import type { CheckResult, PyError, RunResult, TestResult } from "../types.ts";
import { TIME_LIMIT_MS } from "../py/runner.ts";

const seconds = `${TIME_LIMIT_MS / 1000} s`;

/** Shows trailing spaces as · and an empty line as a faint marker, so invisible differences become visible. */
function visible(line: string, mark: boolean): (Node | string)[] {
  if (!mark) return [line];
  if (line === "") return [h("span", { class: "missing" }, "(empty line)")];
  const m = /( +)$/.exec(line);
  if (!m) return [line];
  return [line.slice(0, m.index), h("span", { class: "ws", title: "trailing spaces" }, "·".repeat(m[1].length))];
}

/** Two aligned outputs; differing middle parts of a line are marked. */
export function diffBoxes(expected: string, got: string): HTMLElement {
  const e = expected.replace(/\s+$/, "").split("\n");
  const g = got.replace(/\s+$/, "").split("\n");
  if (got.trim() === "") g.length = 0;
  const exp = h("pre", null);
  const you = h("pre", null);
  const n = Math.max(e.length, g.length);
  for (let i = 0; i < n; i++) {
    const a = e[i];
    const b = g[i];
    const nl = i < n - 1 ? "\n" : "";
    if (a === b) {
      exp.append(a + nl);
      you.append(b + nl);
      continue;
    }
    if (a === undefined) {
      you.append(h("mark", { class: "d" }, ...visible(b, true)), nl);
      continue;
    }
    if (b === undefined) {
      exp.append(h("mark", { class: "e" }, ...visible(a, true)), nl);
      continue;
    }
    let p = 0;
    while (p < a.length && p < b.length && a[p] === b[p]) p++;
    let s = 0;
    while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
    const part = (str: string, cls: string) => {
      const mid = str.slice(p, str.length - s);
      return [str.slice(0, p), mid ? h("mark", { class: cls }, ...visible(mid, mid.trim() === "" || / $/.test(mid))) : h("mark", { class: cls }, "‸"), str.slice(str.length - s)];
    };
    exp.append(...part(a, "e"), nl);
    you.append(...part(b, "d"), nl);
  }
  if (g.length === 0) you.append(h("span", { class: "missing" }, "(no output)"));
  return h(
    "div",
    { class: "io-pair" },
    h("div", { class: "io-box" }, h("span", { class: "label" }, "Expected output"), exp),
    h("div", { class: "io-box" }, h("span", { class: "label" }, "Your output"), you),
  );
}

export function traceBox(err: PyError): HTMLElement {
  const where = err.line ? `Error on line ${err.line}` : "Error";
  return h("div", { class: "io-box" }, h("span", { class: "label" }, where), h("pre", { class: "trace" }, err.traceback));
}

function testBody(r: TestResult): HTMLElement {
  const body = h("div", { class: "fail-body" });
  if (r.detail) body.append(h("p", { class: "detail" }, r.detail));
  if (r.pre) body.append(h("div", { class: "io-box" }, h("span", { class: "label" }, "Test (runs before your code)"), h("pre", null, r.pre.replace(/\n$/, ""))));
  if (r.stdin !== undefined && r.stdin !== "") {
    body.append(h("div", { class: "io-box" }, h("span", { class: "label" }, "Input (stdin)"), h("pre", null, r.stdin.replace(/\n$/, ""))));
  }
  if ((r.kind === "io" || r.kind === "predict") && r.expected !== undefined) body.append(diffBoxes(r.expected, r.got ?? ""));
  if (r.error) body.append(traceBox(r.error));
  return body;
}

export function renderCheck(res: CheckResult & { stopped?: boolean }, isPredict: boolean, isQuiz = false): HTMLElement[] {
  if (res.timedOut || res.stopped) {
    return [
      h(
        "div",
        { class: "verdict fail", role: "status" },
        svg(icons.cross),
        h("span", null, res.stopped ? "Stopped." : `Stopped after ${seconds}: the program did not finish.`),
      ),
      h("p", { class: "detail" }, "An endless loop is the usual cause: check that the loop condition can become False, or that the loop reaches a break."),
    ];
  }
  const total = res.results.length;
  const passed = res.results.filter((r) => r.ok).length;
  const ms = h("small", null, `${Math.round(res.ms)} ms`);
  if (isPredict) {
    const r = res.results[0];
    const out: HTMLElement[] = [
      h("div", { class: `verdict ${res.passed ? "pass" : "fail"}` }, svg(res.passed ? icons.check : icons.cross), h("span", null, res.passed ? "Correct, that is the exact output." : "Not quite."), ms),
    ];
    if (!res.passed && r?.detail) out.push(h("p", { class: "detail" }, r.detail));
    return out;
  }
  const verdict = h(
    "div",
    { class: `verdict ${res.passed ? "pass" : "fail"}` },
    svg(res.passed ? icons.check : icons.cross),
    h("span", null, isQuiz ? (res.passed ? `All ${total} parts right.` : `${passed} of ${total} parts right.`) : res.passed ? `All ${total} tests passed.` : `${passed} of ${total} tests passed.`),
    ms,
  );
  const ledger = h("ol", { class: "ledger", "aria-label": isQuiz ? "Results per part" : "Test results" });
  let firstFail = true;
  for (const [i, r] of res.results.entries()) {
    const icon = h("span", { class: r.ok ? "ok" : "bad" }, svg(r.ok ? icons.check : icons.cross), h("span", { class: "visually-hidden" }, r.ok ? "Passed: " : "Failed: "));
    if (r.ok) {
      ledger.append(h("li", { style: `--i: ${i}` }, h("div", { class: "row" }, icon, h("span", { class: "msg" }, r.msg))));
    } else {
      const d = h("details", { open: firstFail }, h("summary", null, icon, h("span", { class: "msg" }, r.msg), h("span", { class: "chev" }, svg(icons.chevron))), testBody(r));
      firstFail = false;
      ledger.append(h("li", { class: "is-bad", style: `--i: ${i}` }, d));
    }
  }
  return [verdict, ledger];
}

export function renderRun(res: RunResult & { stopped?: boolean }): HTMLElement {
  const head = h("div", { class: "output-head" }, h("span", null, "Output"), h("span", null, res.timedOut || res.stopped ? "" : `${Math.round(res.ms)} ms`));
  const box = h("div", { class: "output", role: "region", "aria-label": "Program output" }, head);
  if (res.timedOut || res.stopped) {
    box.append(
      h("pre", { class: "trace" }, res.stopped ? "Stopped." : `Stopped after ${seconds}: the program did not finish. An endless loop is the usual cause.`),
    );
    return box;
  }
  if (res.stdout !== "" || !res.error) box.append(h("pre", null, res.stdout === "" ? h("span", { class: "missing" }, "(no output)") : res.stdout));
  if (res.error) {
    const friendly =
      res.error.type === "EOFError" ? "\n\nYour program asked for more input lines than the input box has." : "";
    box.append(h("pre", { class: "trace" }, (res.error.line ? `Error on line ${res.error.line}\n` : "") + res.error.traceback + friendly));
  }
  return box;
}
