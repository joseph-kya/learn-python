// Drives learn-python ("Python reps") like a user, in a real Chromium, against its own server.
//
//   node .claude/skills/verify-learn-python/scripts/e2e.ts [--no-build] [--port 4317] [--only a,b] [--keep]
//   node .claude/skills/verify-learn-python/scripts/e2e.ts doctor [--port 4317]
//
// It builds (unless --no-build), starts `vite preview` on a private port it owns, runs the journeys
// in a fresh browser context (empty localStorage), saves evidence to verify-artifacts/<run-id>/,
// then stops only the server it started. Exit code 0 = every journey passed.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";

const ROOT = resolve(import.meta.dirname, "../../../..");
const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
let PORT = Number(opt("--port") ?? 0); // 0 = first free port from 4317 up
let BASE = "";
const MOD = process.platform === "darwin" ? "Meta" : "Control";
const PROGRESS_KEY = "learn-python:progress:v1";

// ---------------------------------------------------------------- doctor

async function portFree(port: number): Promise<boolean> {
  return new Promise((ok) => {
    const s = createServer().once("error", () => ok(false)).once("listening", () => s.close(() => ok(true)));
    s.listen(port, "127.0.0.1");
  });
}

async function doctor(expectServer: boolean): Promise<string[]> {
  const problems: string[] = [];
  for (const f of ["dist/index.html", "dist/pyodide/pyodide.asm.wasm", "dist/pyodide/python_stdlib.zip", "dist/pyodide/pyodide.mjs"]) {
    if (!existsSync(join(ROOT, f))) problems.push(`missing ${f} (run npm run build)`);
  }
  if (expectServer) {
    try {
      const html = await (await fetch(BASE)).text();
      if (!html.includes("<title>Python reps</title>")) problems.push(`${BASE} is not Python reps (another app owns port ${PORT}?)`);
      const wasm = await fetch(BASE + "pyodide/pyodide.asm.wasm", { method: "HEAD" });
      if (!wasm.ok) problems.push(`Pyodide wasm not served (${wasm.status})`);
    } catch (e) {
      problems.push(`no server at ${BASE}: ${(e as Error).message}`);
    }
  } else if (!(await portFree(PORT))) {
    problems.push(`port ${PORT} is already in use; pass --port <free port>. Never drive an instance this run did not start.`);
  }
  return problems;
}

// ---------------------------------------------------------------- server

async function startServer(): Promise<ChildProcess> {
  const child = spawn(join(ROOT, "node_modules/.bin/vite"), ["preview", "--port", String(PORT), "--strictPort", "--host", "127.0.0.1"], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(BASE)).ok) return child;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  child.kill();
  throw new Error(`vite preview did not answer on ${BASE} within 20 s`);
}

// ---------------------------------------------------------------- journeys

interface Ctx {
  browser: Browser;
  context: BrowserContext;
  page: Page;
  dir: string;
  shot: (name: string) => Promise<void>;
  note: (line: string) => void;
}
type Journey = { id: string; title: string; run: (c: Ctx) => Promise<void> };

function expect(cond: unknown, what: string): asserts cond {
  if (!cond) throw new Error(`expected: ${what}`);
}

async function ready(page: Page) {
  await page.waitForSelector('.py-status[data-state="ready"]', { timeout: 60000 });
}

async function typeCode(page: Page, code: string) {
  await page.click(".editor-pane .cm-content");
  await page.keyboard.press(`${MOD}+A`);
  await page.keyboard.insertText(code);
}

/** Horizontal overflow on a phone: the page itself must not scroll sideways, and no element may stick out of
 *  the viewport unless it sits inside a scroll box (code block, table, editor) that itself fits. The second
 *  check matters because html/body use overflow-x: clip, which hides overflow from scrollWidth. */
async function phoneOverflow(page: Page): Promise<{ scrollWidth: number; clientWidth: number; bad: string[] }> {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const bad: string[] = [];
    const scrollBox = (el: Element) => ["auto", "scroll", "hidden", "clip"].includes(getComputedStyle(el).overflowX);
    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.right <= vw + 1) continue;
      let p = el.parentElement;
      let contained = false;
      for (; p && p !== document.body; p = p.parentElement) {
        if (scrollBox(p) && p.getBoundingClientRect().right <= vw + 1) {
          contained = true;
          break;
        }
      }
      if (!contained) bad.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""} (right ${Math.round(r.right)})`);
    }
    return { scrollWidth: document.documentElement.scrollWidth, clientWidth: vw, bad: bad.slice(0, 6) };
  });
}

async function expectNoOverflow(page: Page, where: string, note: (l: string) => void) {
  const o = await phoneOverflow(page);
  note(`${where}: scrollWidth ${o.scrollWidth} <= clientWidth ${o.clientWidth}${o.bad.length ? "; sticking out: " + o.bad.join(", ") : ""}`);
  expect(o.scrollWidth <= o.clientWidth, `${where}: no horizontal page scroll (${o.scrollWidth} > ${o.clientWidth})`);
  expect(o.bad.length === 0, `${where}: nothing clipped at the right edge (${o.bad.join(", ")})`);
}

const px = (page: Page, sel: string, prop: string) => page.locator(sel).first().evaluate((el, p) => parseFloat(getComputedStyle(el).getPropertyValue(p)), prop);

const journeys: Journey[] = [
  {
    id: "open-unit",
    title: "Home → unit → read explanation → run an example",
    async run({ page, shot, note }) {
      await page.goto(BASE);
      await ready(page);
      expect((await page.textContent("h1"))?.includes("Python reps"), "home heading");
      expect((await page.locator("a.unit-row").count()) === 11, "11 unit rows on home");
      await shot("home");
      await page.click('a.unit-row:has-text("A first contact with Python")');
      await page.waitForSelector(".unit-head h1");
      expect((await page.textContent(".unit-head h1")) === "A first contact with Python", "unit 2 heading");
      expect((await page.locator(".summary p").count()) >= 2, "explanation paragraphs");
      await page.locator(".example").first().locator("button:has-text('Run')").click();
      const out = page.locator(".example").first().locator(".output pre");
      await out.waitFor();
      const text = await out.textContent();
      note(`example 1 output: ${JSON.stringify(text)}`);
      expect(text?.includes("Rover is ready") && text.includes("10:45:30"), "example output printed");
      await shot("unit-example-run");
    },
  },
  {
    id: "solve-exercise",
    title: "Wrong answer shows a diff; right answer passes; ⌘↵ goes to the next exercise",
    async run({ page, shot, note }) {
      await page.goto(BASE + "#/e/u2-ex04");
      await ready(page);
      await typeCode(page, 'name = input()\nprint("Hello " + name)');
      await page.keyboard.press(`${MOD}+Enter`);
      await page.waitForSelector(".verdict.fail");
      const verdict = await page.textContent(".verdict");
      const detail = await page.locator(".ledger details[open] .detail").textContent();
      note(`fail verdict: ${verdict}; detail: ${detail}`);
      expect(verdict?.includes("0 of 3 tests passed"), "0 of 3 tests passed");
      expect(detail?.includes("expected 'Hello, Mia!'"), "plain-words diff names the expected line");
      expect((await page.locator(".ledger details[open] mark.e").count()) > 0 && (await page.locator(".ledger details[open] mark.d").count()) > 0, "diff marks on expected and actual");
      await shot("check-fail-diff");
      await typeCode(page, 'name = input()\nprint("Hello, " + name + "!")');
      const t0 = Date.now();
      await page.keyboard.press(`${MOD}+Enter`);
      await page.waitForSelector(".verdict.pass");
      note(`pass verdict after ${Date.now() - t0} ms: ${await page.textContent(".verdict")}`);
      expect((await page.textContent("#check"))?.includes("Next exercise"), "Check turns into Next exercise");
      expect(await page.locator(".solved-badge").isVisible(), "Solved badge next to the title");
      await shot("check-pass");
      await page.keyboard.press(`${MOD}+Enter`);
      await page.waitForFunction(() => location.hash !== "#/e/u2-ex04");
      await page.waitForSelector('.pos:has-text("5 of 17")');
      note(`⌘↵ after solving moved to ${await page.evaluate(() => location.hash)} (5 of 17)`);
    },
  },
  {
    id: "hints-solution",
    title: "Hints open one by one; the solution is gated until 3 checks + all hints, or a confirmed give-up",
    async run({ page, shot, note }) {
      await page.goto(BASE + "#/e/u3-ex05");
      await ready(page);
      expect((await page.locator(".hint").count()) === 0, "no hint before asking");
      expect(await page.locator("#give-up").isVisible(), "Give up shown while locked");
      expect((await page.locator("#show-solution").count()) === 0, "no Show solution while locked");
      await page.click("#hint");
      await page.waitForSelector(".hint");
      expect((await page.locator(".hint").count()) === 1, "one hint after one click");
      await page.locator("body").click({ position: { x: 5, y: 5 } });
      await page.keyboard.press("h"); // keyboard shortcut outside the editor
      await page.waitForFunction(() => document.querySelectorAll(".hint").length === 2);
      expect((await page.locator("#hint").count()) === 0, "hint button gone after the last hint");
      for (let i = 0; i < 3; i++) {
        await page.click("#check");
        await page.waitForSelector(".verdict");
      }
      await page.waitForSelector("#show-solution");
      note("after 3 checks and 2/2 hints, Show solution unlocked");
      await page.click("#show-solution");
      await page.waitForSelector("#solution .cm-content");
      expect((await page.textContent("#solution"))?.includes("total // 60"), "reference solution shown");
      await shot("solution-unlocked");
      // give-up path on another exercise, with confirmation
      await page.goto(BASE + "#/e/u3-ex06");
      await page.click("#give-up");
      await page.waitForSelector("dialog[open]");
      await shot("give-up-dialog");
      await page.click('dialog button[value="ok"]');
      await page.waitForSelector("#solution");
      note("give-up dialog confirmed, solution shown");
    },
  },
  {
    id: "progress-persists",
    title: "Progress survives a reload and round-trips through export/import",
    async run({ page, shot, note, dir }) {
      // u2-ex04 was solved in solve-exercise (same context)
      await page.goto(BASE + "#/u/u2");
      await page.reload();
      await page.waitForSelector(".ex-aside");
      const stored = await page.evaluate((k) => localStorage.getItem(k), PROGRESS_KEY);
      writeFileSync(join(dir, "localStorage.json"), stored ?? "null");
      const data = JSON.parse(stored ?? "{}");
      expect(data.exercises?.["u2-ex04"]?.solved === true, "localStorage marks u2-ex04 solved");
      expect(data.exercises?.["u3-ex05"]?.hintsUsed === 2, "localStorage records 2 hints for u3-ex05");
      expect((await page.locator('a.ex-row.is-solved:has-text("Greet the operator")').count()) === 1, "solved row tinted after reload");
      expect((await page.textContent(".aside-count"))?.startsWith("1 of"), "unit count shows 1 solved");
      await shot("unit-after-reload");
      await page.goto(BASE + "#/e/u2-ex04");
      await page.waitForSelector(".solved-badge");
      expect((await page.locator(".editor-pane .cm-content").textContent())?.includes('"Hello, "'), "last code restored in the editor");
      // export
      await page.goto(BASE + "#/settings");
      const [download] = await Promise.all([page.waitForEvent("download"), page.click('button:has-text("Download file")')]);
      const file = join(dir, "export.json");
      await download.saveAs(file);
      const exported = JSON.parse(readFileSync(file, "utf8"));
      expect(exported.exercises["u2-ex04"].solved === true, "export contains the solved exercise");
      // reset, then import the file
      await page.click('button:has-text("Reset progress")');
      await page.click('dialog button[value="ok"]');
      await page.waitForSelector('.notice:has-text("Progress reset.")');
      expect((await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).exercises, PROGRESS_KEY))["u2-ex04"] === undefined, "reset cleared progress");
      await page.setInputFiles("#import-file", file);
      await page.click('dialog button[value="ok"]');
      await page.waitForSelector('.notice:has-text("Imported")');
      const after = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).exercises, PROGRESS_KEY);
      expect(after["u2-ex04"]?.solved === true, "import restored the solved exercise");
      note(`export/import round trip ok (${Object.keys(after).length} records)`);
      await shot("settings-after-import");
    },
  },
  {
    id: "endless-loop",
    title: "An endless loop can be stopped (button) and is cut off by the 5 s limit (Check), without reloading",
    async run({ page, shot, note }) {
      await page.goto(BASE + "#/e/u4-ex23");
      await ready(page);
      // starter: while i <= n: total += i  (i never changes)
      await page.click("#run");
      await page.waitForFunction(() => document.querySelector("#run")?.textContent?.includes("Stop"));
      await shot("running-endless");
      const t0 = Date.now();
      await page.click("#run");
      await page.waitForSelector('.output pre:has-text("Stopped.")');
      note(`Stop took ${Date.now() - t0} ms`);
      await ready(page);
      await page.click("#check");
      await page.waitForSelector(".verdict.fail", { timeout: 15000 });
      const v = await page.textContent(".verdict");
      note(`check on endless loop: ${v}`);
      expect(v?.includes("Stopped after 5 s"), "time limit message");
      await shot("timeout");
      await ready(page);
      await typeCode(page, "n = int(input())\ni = 1\ntotal = 0\nwhile i <= n:\n    total += i\n    i += 1\nprint(total)");
      await page.click("#check");
      await page.waitForSelector(".verdict.pass");
      note("fresh interpreter passes the fixed program, no reload");
    },
  },
  {
    id: "offline",
    title: "The app loads and checks code with every non-local request blocked, and keeps working fully offline",
    async run({ browser, dir, note }) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const external: string[] = [];
      await context.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.hostname === "127.0.0.1" || url.hostname === "localhost" || url.protocol === "data:" || url.protocol === "blob:") return route.continue();
        external.push(url.href);
        return route.abort();
      });
      const page = await context.newPage();
      await page.goto(BASE + "#/e/u2-ex04");
      await ready(page);
      await context.setOffline(true);
      await typeCode(page, 'name = input()\nprint("Hello, " + name + "!")');
      await page.click("#check");
      await page.waitForSelector(".verdict.pass");
      await page.screenshot({ path: join(dir, "offline-pass.png") });
      writeFileSync(join(dir, "offline-external-requests.json"), JSON.stringify(external, null, 2));
      note(`external requests attempted: ${external.length}`);
      expect(external.length === 0, `no external requests (got ${external.join(", ")})`);
      await context.close();
    },
  },
  {
    id: "exception",
    title: "Exception unit: a re-raise exercise fails while the error is swallowed, passes once it is re-raised",
    async run({ page, shot, note }) {
      await page.goto(BASE + "#/u/u9");
      await ready(page);
      expect((await page.textContent(".unit-head h1")) === "Exception handling", "unit 9 heading");
      await shot("unit-9");
      await page.goto(BASE + "#/e/u9-ex13");
      await ready(page);
      // the starter catches the ValueError but never re-raises it
      await page.click("#check");
      await page.waitForSelector(".verdict.fail");
      const detail = await page.locator(".ledger details[open] .detail").textContent();
      note(`starter: ${await page.textContent(".verdict")}; detail: ${detail}`);
      expect(detail?.includes("should then stop with ValueError"), "plain-words line asks for the uncaught ValueError");
      await shot("reraise-fail");
      await typeCode(page, 'text = input()\ntry:\n    volts = float(text)\n    print(f"Voltage: {volts} V")\nexcept ValueError:\n    print(f"Bad voltage reading: {text}")\n    raise');
      await page.click("#check");
      await page.waitForSelector(".verdict.pass");
      note(`with raise: ${await page.textContent(".verdict")}`);
      await shot("reraise-pass");
    },
  },
  {
    id: "quiz",
    title: "An exam-style question: wrong parts are marked, all-right passes",
    async run({ page, shot, note }) {
      await page.goto(BASE + "#/e/u3-ex25");
      await ready(page);
      expect((await page.textContent(".shown"))?.includes("MAX_SPEED = 2.5"), "quiz shows its code");
      await page.fill("#q0", "1");
      await page.click("#check");
      await page.waitForSelector(".verdict.fail");
      note(`quiz first try: ${await page.textContent(".verdict")}`);
      await page.fill("#q0", "2");
      await page.selectOption("#q1", "float");
      await page.fill("#q2", "2.5");
      await page.fill("#q3", "True");
      await page.selectOption("#q4", "constant");
      await page.click("#check");
      await page.waitForSelector(".verdict.pass");
      await shot("quiz-pass");
    },
  },
  {
    id: "class-mini-project",
    title: "Unit 7: open a Mini project from the unit page, solve a class exercise with invariants and __str__, and pass",
    async run({ page, shot, note }) {
      await page.goto(BASE + "#/u/u7");
      await ready(page);
      expect((await page.textContent(".unit-head h1")) === "Classes and objects", "unit 7 heading");
      expect((await page.locator('.group h3:has-text("Mini projects")').count()) === 1, "Mini projects group visible on unit 7");
      await page.click('a.ex-row:has-text("Rover battery pack with invariants")');
      await page.waitForSelector("#ex-title");
      expect((await page.textContent("#ex-title")) === "Rover battery pack with invariants", "mini project opened");
      expect((await page.textContent(".ex-meta"))?.includes("Mini project"), "Mini project kind label shown");
      await page.click("#check");
      await page.waitForSelector(".verdict.fail");
      note(`starter check: ${await page.textContent(".verdict")}`);
      const solution = [
        "class Battery:",
        "    MIN_LEVEL = 0",
        "    MAX_LEVEL = 100",
        "",
        "    def __init__(self, capacity_wh: float, level: int = 100) -> None:",
        '        assert capacity_wh > 0, "Capacity must be positive"',
        '        assert Battery.MIN_LEVEL <= level <= Battery.MAX_LEVEL, "Level out of range"',
        "        self.__capacity_wh = float(capacity_wh)",
        "        self.__level = level",
        "        self.__cycles = 0",
        "",
        "    def get_level(self) -> int:",
        "        return self.__level",
        "",
        "    def get_cycles(self) -> int:",
        "        return self.__cycles",
        "",
        "    def remaining_wh(self) -> float:",
        "        return self.__capacity_wh * self.__level / 100",
        "",
        "    def is_low(self, threshold: int = 20) -> bool:",
        "        return self.__level <= threshold",
        "",
        "    def drain(self, percent: int) -> None:",
        '        assert percent >= 0, "Drain must not be negative"',
        "        self.__level = max(Battery.MIN_LEVEL, self.__level - percent)",
        "",
        "    def charge(self, percent: int) -> None:",
        '        assert percent >= 0, "Charge must not be negative"',
        "        was_full = self.__level == Battery.MAX_LEVEL",
        "        self.__level = min(Battery.MAX_LEVEL, self.__level + percent)",
        "        if not was_full and self.__level == Battery.MAX_LEVEL:",
        "            self.__cycles += 1",
        "",
        "    def __str__(self) -> str:",
        '        return f"Battery({self.__level}%, {self.remaining_wh():.1f}/{self.__capacity_wh:.1f} Wh)"',
      ].join("\n");
      await typeCode(page, solution);
      await page.click("#check");
      await page.waitForSelector(".verdict.pass");
      note(`class mini-project pass: ${await page.textContent(".verdict")}`);
      await shot("class-mini-project-pass");
    },
  },
  {
    id: "phone",
    title: "On a 390 px phone: no screen scrolls sideways, inputs are 16 px, Run/Check sit in a bottom bar, and an exercise is solved by tapping Check",
    async run({ browser, dir, note }) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      });
      const page = await context.newPage();
      const shot = (name: string) => page.screenshot({ path: join(dir, `phone--${name}.png`) });
      try {
        // home
        await page.goto(BASE);
        await ready(page);
        await expectNoOverflow(page, "home", note);
        expect((await page.locator(".unit-row .strip").count()) === 0, "no progress dashes under unit titles");
        await shot("home");
        // unit + the long unit 7 lesson that used to be clipped
        await page.goto(BASE + "#/u/u2");
        await page.waitForSelector(".unit-head h1");
        await expectNoOverflow(page, "unit 2", note);
        expect((await page.locator(".unit-head .crumb").boundingBox())!.height >= 44, "Units crumb is a 44 px target");
        await page.goto(BASE + "#/u/u7");
        await page.waitForSelector(".unit-head h1");
        const readingW = await page.locator(".reading").evaluate((el) => el.getBoundingClientRect().width);
        note(`unit 7 reading column: ${Math.round(readingW)} px wide`);
        expect(readingW <= 390, "unit 7 reading column fits the phone");
        await expectNoOverflow(page, "unit 7 lesson", note);
        // the detector must catch the old bug: restore the old grid and expect clipping to be reported
        await page.addStyleTag({ content: ".unit-grid{grid-template-columns:none!important}.reading{min-width:auto!important}" });
        expect((await phoneOverflow(page)).bad.length > 0, "overflow check detects the old unit 7 clipping when the fix is undone");
        await page.reload();
        await page.waitForSelector(".unit-head h1");
        await page.locator('.summary h2:has-text("Cheat-sheet")').scrollIntoViewIfNeeded();
        await shot("unit7-cheat-sheet");
        // exercise: bottom bar, 16 px editor and input, solve by tapping
        await page.goto(BASE + "#/e/u2-ex04");
        await page.waitForSelector(".editor-pane .cm-content");
        await ready(page);
        await expectNoOverflow(page, "exercise", note);
        const bar = await page.locator(".toolbar").evaluate((el) => ({ pos: getComputedStyle(el).position, bottom: el.getBoundingClientRect().bottom }));
        expect(bar.pos === "fixed" && Math.abs(bar.bottom - 844) <= 1, `Run/Check bar pinned to the bottom (${bar.pos}, bottom ${bar.bottom})`);
        expect((await px(page, ".editor-pane .cm-editor", "font-size")) >= 16, "editor text is at least 16 px (no iOS zoom on focus)");
        expect((await px(page, "#stdin", "font-size")) >= 16, "input box text is at least 16 px");
        for (const sel of [".task-nav .crumb", ".pager .icon-btn", "#check", "#run"]) {
          const b = (await page.locator(sel).first().boundingBox())!;
          expect(b.height >= 44 && b.width >= 44, `${sel} is at least 44 x 44 (got ${Math.round(b.width)} x ${Math.round(b.height)})`);
        }
        expect(!(await page.locator(".results-empty .key-list").isVisible()), "no keyboard-shortcut card on a phone");
        expect((await page.locator(".help-pane #hint").count()) === 1, "hints sit in their own card below the editor on a phone");
        for (const [w, hgt] of [[360, 780], [430, 932], [390, 844]] as const) {
          await page.setViewportSize({ width: w, height: hgt });
          await page.evaluate(() => window.scrollTo(0, 0));
          const gap = await page.evaluate(() => document.querySelector(".toolbar")!.getBoundingClientRect().top - document.querySelector("#stdin")!.getBoundingClientRect().bottom);
          note(`${w}x${hgt}: Input box ends ${Math.round(gap)} px above the bottom bar on load`);
          expect(gap >= 0, `${w}x${hgt}: the whole Input box is above the bottom bar on load`);
        }
        const pill = await page.locator(".py-status").evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color }));
        expect(pill.bg !== "rgba(0, 0, 0, 0)" && pill.bg !== "transparent", `Python status is a visible pill on the plain bar (${pill.bg})`);
        await page.tap(".editor-pane .cm-content");
        await page.keyboard.press(`${MOD}+A`);
        await page.keyboard.insertText('name = input()  # read the name from the console, then greet\nprint("Hello, " + name + "!")');
        const wrapped = await page.locator(".editor-pane .cm-scroller").evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
        expect(wrapped, "long code lines wrap inside the editor instead of running off the right edge");
        // leftmost x of each visual row of the wrapped first line: continuation rows start further right
        const rowLefts = await page.locator(".editor-pane .cm-line").first().evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const rows = new Map<number, number>();
          for (const r of range.getClientRects()) {
            if (r.width === 0) continue;
            const top = Math.round(r.top);
            rows.set(top, Math.min(rows.get(top) ?? Infinity, Math.round(r.left)));
          }
          return [...rows.entries()].sort((x, y) => x[0] - y[0]).map(([, left]) => left);
        });
        note(`wrapped line 1: row starts at x = ${rowLefts.join(", ")}`);
        expect(rowLefts.length >= 2 && rowLefts.slice(1).every((x) => x > rowLefts[0]), "wrapped continuation rows are indented (hanging indent)");
        await page.tap("#check");
        await page.waitForSelector(".verdict.pass");
        await page.waitForTimeout(500);
        note(`tapped Check: ${await page.textContent(".verdict")}`);
        expect((await page.textContent("#check"))?.includes("Next exercise"), "Check turns into Next exercise");
        await expectNoOverflow(page, "exercise after Check", note);
        await shot("exercise-pass");
        // quiz
        await page.goto(BASE + "#/e/u3-ex25");
        await page.waitForSelector(".quiz");
        await expectNoOverflow(page, "quiz", note);
        expect((await px(page, "#q0", "font-size")) >= 16, "quiz text field is at least 16 px");
        expect((await px(page, "#q1", "font-size")) >= 16, "quiz select is at least 16 px");
        // settings (and the account section when this build has sync)
        await page.goto(BASE + "#/settings");
        await page.waitForSelector(".settings h1");
        await expectNoOverflow(page, "settings", note);
        expect((await page.locator(".segmented button").first().boundingBox())!.height >= 44, "segmented buttons are 44 px tall");
        expect(!(await page.locator(".keys-group").isVisible()), "Keyboard shortcut list hidden on a touch screen");
        note((await page.locator("#acct-h").count()) ? "account section present and covered by the settings check" : "account section not in this build (no Firebase config); popover not reachable");
        await shot("settings");
      } finally {
        await context.close();
      }
    },
  },
  {
    id: "physics",
    title: "Physics at 390 px: course switch → Sheets 0, 1, 2, 4 & Giancoli G1–G5 → unit-answer twins pass & New numbers resets; paper diagrams and written explanations; all 120 twins fit at 360 and 430 px",
    async run({ browser, dir, note }) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const shot = (name: string) => page.screenshot({ path: join(dir, `physics--${name}.png`) });
      type Hook = { id: string; seed: number; p: Record<string, number>; answers: string[][] };
      const hook = () => page.evaluate(() => (window as unknown as { __physics: Hook }).__physics);
      try {
        await page.goto(BASE);
        await page.waitForSelector(".course-switch");
        expect((await page.textContent("h1"))?.includes("Python reps"), "Python home first");
        await page.tap('.course-switch button:has-text("Physics")');
        await page.waitForSelector('h1:has-text("Physics reps")');
        expect((await page.locator('.course-switch button[aria-pressed="true"]').textContent()) === "Physics", "Physics is selected");
        expect((await page.textContent(".tally"))?.includes("0 of 120 solved"), "home tally covers all nine sheets (0 of 120 solved)");
        expect((await page.locator("a.unit-row").count()) === 9, "nine sheets on Physics home (4 exercise + 5 Giancoli)");
        const sheetTitles = await page.locator("a.unit-row .unit-title").allTextContents();
        expect(sheetTitles.join("|").includes("Kinematics") && sheetTitles[2].includes("Linear Dynamics") && sheetTitles[3].includes("Work, Energy and Momentum") && sheetTitles[8].includes("Conceptual Traps"), `sheets in course order (${sheetTitles.join(" | ")})`);
        expect((await page.locator("a.unit-row").first().textContent())?.includes("Vectors, SI, Centre of Mass"), "Sheet 0 is listed before Kinematics");
        expect((await page.textContent(".continue"))?.includes("Start with sheet 0"), "Start suggestion points to Sheet 0");
        await expectNoOverflow(page, "physics home", note);
        expect((await page.locator(".course-switch button").first().boundingBox())!.height >= 44, "course switch buttons are 44 px tall");
        await shot("home");
        // the choice is remembered
        await page.reload();
        await page.waitForSelector('h1:has-text("Physics reps")');
        note("course choice survives a reload");

        // Sheet 0 journey: list → Twin 2 (unit conversion) → Check passes → New numbers resets
        await page.tap('a.unit-row:has-text("Vectors, SI, Centre of Mass")');
        await page.waitForSelector(".tw-row");
        expect((await page.locator(".tw-row").count()) === 12, "12 twins on sheet 0");
        expect((await page.textContent(".aside-head h2"))?.includes("Sheet 0: 0/12"), "progress reads Sheet 0: 0/12");
        await expectNoOverflow(page, "sheet 0", note);
        await shot("sheet0");
        await page.tap('.tw-row:has-text("SI Units 2: Unit Conversion")');
        await page.waitForSelector(".tw-part");
        expect((await page.textContent(".ex-meta"))?.includes("Twin of Set 00 / 2"), "header names Set 00 / 2");
        const s0Before = await hook();
        expect(s0Before.id === "p00-t02", "hook is on p00-t02");
        const rhoSi = `${Math.round(s0Before.p.rho * 1000)} kg/m3`;
        await page.tap("#in-1-0");
        await page.keyboard.insertText(rhoSi);
        await page.tap("#check");
        await page.waitForSelector('[data-part="1"][data-state="pass"]');
        note(`Set 00 / 2 part b (${rhoSi}): ${await page.textContent('[data-part="1"] .tw-result')}`);
        await expectNoOverflow(page, "set00 twin after Check", note);
        await shot("set00-twin-pass");
        const s0Prompt1 = await page.textContent('[data-part="1"] legend');
        await page.tap("#new-numbers");
        await page.waitForFunction((seed) => (window as unknown as { __physics: { seed: number } }).__physics.seed !== seed, s0Before.seed);
        const s0After = await hook();
        expect(JSON.stringify(s0After.p) !== JSON.stringify(s0Before.p), "Set 00 New numbers changed parameters");
        expect((await page.inputValue("#in-1-0")) === "", "Set 00 answer box was cleared");
        note(`Set 00 New numbers: rho ${s0Before.p.rho} → ${s0After.p.rho} (${s0Prompt1} → ${await page.textContent('[data-part="1"] legend')})`);

        // Sheet 1 journey (existing pilot must keep working unchanged)
        await page.goto(BASE + "#/p");
        await page.waitForSelector('a.unit-row:has-text("Kinematics")');
        await page.tap('a.unit-row:has-text("Kinematics")');
        await page.waitForSelector(".tw-row");
        expect((await page.locator(".tw-row").count()) === 27, "27 twins on sheet 1");
        expect((await page.textContent(".aside-head h2"))?.includes("Sheet 1: 0/27"), "progress reads Sheet 1: 0/27");
        await expectNoOverflow(page, "sheet 1", note);
        await shot("sheet");
        await page.tap('.tw-row:has-text("Vertical Motion")');
        await page.waitForSelector(".tw-part");
        expect((await page.textContent(".ex-meta"))?.includes("Twin of Set 01 / 5"), "header names the sheet problem");
        const before = await hook();
        expect(before.id === "p01-t05", "hook is on twin 5");
        const ymax = (before.p.v0 * before.p.v0) / (2 * 9.81);
        const typed = `${ymax.toFixed(3).replace(".", ",")}m`;
        await page.tap("#in-0-0");
        await page.keyboard.insertText(typed);
        const preview = await page.textContent("#pv-0-0");
        note(`typed ${JSON.stringify(typed)}; preview: ${preview}`);
        expect(preview?.startsWith("Read as") && preview.includes(" m"), "live preview reads the number and unit");
        expect((await px(page, "#in-0-0", "font-size")) >= 16, "answer box is at least 16 px");
        const bar = await page.locator(".tw-answers .toolbar").evaluate((el) => ({ pos: getComputedStyle(el).position, bottom: Math.round(el.getBoundingClientRect().bottom) }));
        expect(bar.pos === "fixed" && bar.bottom >= 844 - 2, `New numbers / Check sit in a bottom bar (${bar.pos}, bottom ${bar.bottom})`);
        await page.tap("#check");
        await page.waitForSelector('[data-part="0"][data-state="pass"]');
        note(`after Check: part a ${await page.textContent('[data-part="0"] .tw-result')}; summary: ${await page.textContent(".tw-summary")}`);
        await expectNoOverflow(page, "twin after Check", note);
        await shot("twin-pass");
        const prompt1 = await page.textContent(".tw-prompt");
        await page.tap("#new-numbers");
        await page.waitForFunction((seed) => (window as unknown as { __physics: { seed: number } }).__physics.seed !== seed, before.seed);
        const after = await hook();
        const prompt2 = await page.textContent(".tw-prompt");
        note(`new numbers: v0 ${before.p.v0} → ${after.p.v0}, H ${before.p.H} → ${after.p.H}`);
        expect(JSON.stringify(after.p) !== JSON.stringify(before.p) && prompt1 !== prompt2, "the numbers in the prompt changed");
        expect((await page.inputValue("#in-0-0")) === "", "the answer box was reset");
        expect((await page.locator('[data-part="0"][data-state="pass"]').count()) === 0, "the old verdict is gone");
        await expectNoOverflow(page, "twin after New numbers", note);
        await shot("twin-new-numbers");
        // Sheet 4 journey: list → Twin 8 (work, J) → Check passes with kJ → New numbers resets
        await page.goto(BASE + "#/p");
        await page.waitForSelector('a.unit-row:has-text("Work, Energy and Momentum")');
        await page.tap('a.unit-row:has-text("Work, Energy and Momentum")');
        await page.waitForSelector(".tw-row");
        expect((await page.locator(".tw-row").count()) === 22, "22 twins on sheet 4");
        expect((await page.textContent(".aside-head h2"))?.includes("Sheet 4: 0/22"), "progress reads Sheet 4: 0/22");
        expect((await page.textContent(".unit-head .vault"))?.includes("Moodle calls it sheet 3"), "sheet 4 intro mentions the Moodle name once");
        await expectNoOverflow(page, "sheet 4", note);
        await shot("sheet4");
        await page.tap('.tw-row:has-text("Drone dropping a rescue kit")');
        await page.waitForSelector(".tw-part");
        expect((await page.textContent(".ex-meta"))?.includes("Twin of Set 04 / 8"), "header names Set 04 / 8");
        const s4 = await hook();
        expect(s4.id === "p04-t08", "hook is on p04-t08");
        const wg = (s4.p.m * 9.81 * (s4.p.D - s4.p.d)) / 1000;
        await page.tap("#in-0-0");
        await page.keyboard.insertText(`${wg.toFixed(4)} kJ`);
        expect((await page.textContent("#pv-0-0"))?.includes("J"), "preview reads kJ as joules");
        await page.tap("#check");
        await page.waitForSelector('[data-part="0"][data-state="pass"]');
        note(`Set 04 / 8 part a (${wg.toFixed(4)} kJ): ${await page.textContent('[data-part="0"] .tw-result')}`);
        await expectNoOverflow(page, "set04 twin after Check", note);
        await shot("set04-twin-pass");
        await page.tap("#new-numbers");
        await page.waitForFunction((seed) => (window as unknown as { __physics: { seed: number } }).__physics.seed !== seed, s4.seed);
        expect(JSON.stringify((await hook()).p) !== JSON.stringify(s4.p), "Set 04 New numbers changed parameters");
        expect((await page.inputValue("#in-0-0")) === "", "Set 04 answer box was cleared");

        // Paper first. No answer choices or force names before revealing a model.
        await page.goto(BASE + "#/p/sheet2");
        await page.waitForSelector(".tw-row");
        expect((await page.locator(".tw-row").count()) === 15, "15 twins on sheet 2");
        await expectNoOverflow(page, "sheet 2", note);
        await shot("sheet2");
        await page.tap('.tw-row:has-text("2D Blocks")');
        const fbd = page.locator('[data-part="0"]');
        await fbd.locator(".tw-self").waitFor();
        expect(await page.locator('.tw-part input[type="checkbox"], .tw-model').count() === 0, "no force suggestions before drawing");
        await fbd.getByText("Show the model").tap();
        expect(await fbd.locator(".tw-force-key li").count() === 3, "block 1 has three labelled arrows");
        expect(await page.locator('[data-part="1"] .tw-model').count() === 0, "block 2 stays hidden");
        await fbd.getByText("Mine matches").tap();
        await page.tap("#check");
        await page.waitForSelector('[data-part="0"][data-state="pass"]');
        await expectNoOverflow(page, "free-body model", note);
        await shot("set02-forces");
        await page.reload();
        await page.waitForSelector('[data-part="0"][data-state="pass"]');
        expect(await fbd.locator(".tw-model svg.fig-svg").count() === 1, "model and self-check survive reload");

        await page.goto(BASE + "#/p/sheet1/t10");
        const draft = page.locator(".tw-draft");
        await draft.waitFor();
        await page.evaluate(() => {
          const key = "learn-python:physics:v1";
          const progress = JSON.parse(localStorage.getItem(key)!);
          const round = progress.twins["p01-t10"].round;
          round.inputs["1.0"] = "2";
          round.ok[1] = true;
          localStorage.setItem(key, JSON.stringify(progress));
          window.dispatchEvent(new Event("learn-python:physics-replaced"));
        });
        await page.reload();
        await page.getByText("Completed in the previous format.").waitFor();
        expect(await draft.inputValue() === "", "old choice earns credit without becoming a draft");
        const show = page.getByText("Show the model");
        await draft.fill("   ");
        expect(await show.isDisabled(), "cannot reveal with whitespace");
        const answer = "Velocity changes because the derivative contains a quadratic term.";
        await draft.fill(answer);
        await show.tap();
        await page.getByText("Mine matches").tap();
        await page.fill("#in-0-0", (await hook()).answers[0][0]);
        await page.tap("#check");
        await page.waitForSelector(".tw-page.is-solved");
        await page.reload();
        await draft.waitFor();
        expect(await draft.inputValue() === answer, "written answer persisted");
        expect(await page.locator(".tw-explanation").count() === 1, "model is still visible alongside the answer");
        await draft.fill("My revision");
        expect(await page.locator('.tw-mark [aria-pressed=true]').count() === 0, "an edit clears the self-check");
        expect(await page.locator(".tw-page.is-solved").count() === 0, "recheck after an edit");
        await page.tap("#new-numbers");
        expect(await draft.inputValue() === "" && await show.isDisabled(), "new round clears draft and hides model");

        // Giancoli G5 conceptual drill + Constants & SI sheet + Strategy first
        await page.goto(BASE + "#/p/g5");
        await page.waitForSelector(".tw-row");
        expect((await page.locator(".tw-row").count()) === 14, "14 drills on Giancoli G5");
        await page.tap('.tw-row:has-text("Truck Meets Car")');
        await page.waitForSelector(".tw-part");
        expect((await page.textContent(".ex-meta"))?.includes("Giancoli Practice G5"), "header names Giancoli G5");
        await page.tap("#strategy-first");
        await page.waitForSelector("#strategy .strat-opt");
        await page.locator("#strategy .strat-opt").first().tap();
        await page.waitForSelector(".strat-feedback");
        await page.tap("#constants");
        await page.waitForSelector("dialog.ref-drawer[open]");
        await page.locator("dialog.ref-drawer .ref-close").tap();
        await page.waitForSelector("dialog.ref-drawer", { state: "detached" });
        await page.tap("#strategy-first");
        note("Giancoli G5, Strategy first, and Constants & SI sheet verified");

        // every sheet list & twin (Set 00, 01, 02, 04 + Giancoli G1–G5) fits at the narrowest and widest phone
        const slugs0 = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
        const slugs1 = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21", "22", "23", "24", "25", "E1", "E2"];
        const slugs2 = Array.from({ length: 15 }, (_, i) => String(i + 1).padStart(2, "0"));
        const slugs4 = Array.from({ length: 22 }, (_, i) => String(i + 1).padStart(2, "0"));
        const giancoliSlugs: [string, string[]][] = [
          ["g1", Array.from({ length: 7 }, (_, i) => String(i + 1).padStart(2, "0"))],
          ["g2", Array.from({ length: 8 }, (_, i) => String(i + 1).padStart(2, "0"))],
          ["g3", Array.from({ length: 7 }, (_, i) => String(i + 1).padStart(2, "0"))],
          ["g4", Array.from({ length: 8 }, (_, i) => String(i + 1).padStart(2, "0"))],
          ["g5", Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, "0"))],
        ];
        for (const [w, hgt] of [[360, 780], [430, 932]]) {
          await page.setViewportSize({ width: w, height: hgt });
          await page.goto(BASE + "#/p");
          await page.waitForSelector("a.unit-row");
          const oh = await phoneOverflow(page);
          expect(oh.scrollWidth <= oh.clientWidth && oh.bad.length === 0, `${w} px, physics home: nothing sticks out (${oh.bad.join(", ")})`);
          for (const sh of ["sheet0", "sheet2", "sheet4", "g1", "g2", "g3", "g4", "g5"]) {
            await page.goto(BASE + `#/p/${sh}`);
            await page.waitForSelector(".tw-row");
            const o0 = await phoneOverflow(page);
            expect(o0.scrollWidth <= o0.clientWidth && o0.bad.length === 0, `${w} px, ${sh} list: nothing sticks out (${o0.bad.join(", ")})`);
          }
          for (const [sh, slugs] of [["sheet2", slugs2], ["sheet4", slugs4], ...giancoliSlugs] as const) {
            for (const slug of slugs) {
              await page.goto(BASE + `#/p/${sh}/t${slug}`);
              await page.waitForSelector(".tw-part");
              const o = await phoneOverflow(page);
              expect(o.scrollWidth <= o.clientWidth && o.bad.length === 0, `${w} px, ${sh} twin ${slug}: nothing sticks out (${o.bad.join(", ")})`);
            }
          }
          for (const slug of slugs0) {
            await page.goto(BASE + `#/p/sheet0/t${slug}`);
            await page.waitForSelector(".tw-part");
            const o = await phoneOverflow(page);
            expect(o.scrollWidth <= o.clientWidth && o.bad.length === 0, `${w} px, sheet 0 twin ${slug}: nothing sticks out (${o.bad.join(", ")})`);
          }
          for (const slug of slugs1) {
            await page.goto(BASE + `#/p/sheet1/t${slug}`);
            await page.waitForSelector(".tw-part");
            const o = await phoneOverflow(page);
            expect(o.scrollWidth <= o.clientWidth && o.bad.length === 0, `${w} px, sheet 1 twin ${slug}: nothing sticks out (${o.bad.join(", ")})`);
          }
          note(`${w}x${hgt}: home, all 9 sheet lists + all 120 twin pages (76 AAU + 44 Giancoli) fit without sideways overflow`);
        }
        expect(errors.length === 0, `no page errors (${errors.join(" | ")})`);
      } finally {
        await context.close();
      }
    },
  },
  {
    id: "pwa-update",
    title: "Apple PWA meta/manifest/icon + simulated update prompt (role=status, >= 44px targets, dismiss & reload)",
    async run({ browser, dir, note }) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      try {
        await page.goto(BASE);
        await page.waitForSelector(".course-switch");

        // 1. Apple PWA meta tags, manifest, and apple-touch-icon
        const meta = await page.evaluate(() => ({
          manifestHref: document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.href ?? "",
          appleIconHref: document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')?.href ?? "",
          capable: document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-capable"]')?.content ?? "",
          statusBar: document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-status-bar-style"]')?.content ?? "",
        }));
        expect(Boolean(meta.manifestHref), "manifest link present");
        expect(Boolean(meta.appleIconHref), "apple-touch-icon link present");
        expect(meta.capable === "yes", `apple-mobile-web-app-capable="yes" (got ${meta.capable})`);
        expect(meta.statusBar === "black-translucent", `apple-mobile-web-app-status-bar-style="black-translucent" (got ${meta.statusBar})`);

        const manifestRes = await page.request.get(meta.manifestHref);
        expect(manifestRes.ok(), `manifest served (${manifestRes.status()})`);
        const manifest = await manifestRes.json();
        expect(manifest.display === "standalone", `manifest display=standalone (got ${manifest.display})`);
        const iconRes = await page.request.get(meta.appleIconHref);
        expect(iconRes.ok(), `apple-touch-icon served (${iconRes.status()})`);
        note(`PWA metadata ok (manifest display=${manifest.display}, status-bar=${meta.statusBar})`);

        // 2. Simulated waiting SW update on Physics twin page (checks zero overlap with bottom bar + 44px touch targets)
        await page.goto(BASE + "#/p/sheet1/t05");
        await page.waitForSelector(".tw-part");
        const hasTrigger = await page.evaluate(() => typeof window.__triggerAppUpdate === "function");
        expect(hasTrigger, "window.__triggerAppUpdate is exposed");
        await page.evaluate(() => window.__triggerAppUpdate?.());

        const prompt = page.locator(".update-prompt");
        await prompt.waitFor({ state: "visible" });
        await prompt.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
        expect((await prompt.getAttribute("role")) === "status", 'update pill has role="status"');
        expect((await prompt.textContent())?.includes("New version ready"), 'update pill says "New version ready"');
        const reloadBtn = prompt.locator(".update-prompt-reload");
        const dismissBtn = prompt.locator(".update-prompt-dismiss");
        expect((await reloadBtn.textContent())?.trim() === "Reload", 'Reload button labeled "Reload"');
        const reloadBox = (await reloadBtn.boundingBox())!;
        const dismissBox = (await dismissBtn.boundingBox())!;
        expect(reloadBox.width >= 44 && reloadBox.height >= 44, `Reload target >= 44px (${Math.round(reloadBox.width)}x${Math.round(reloadBox.height)})`);
        expect(dismissBox.width >= 44 && dismissBox.height >= 44, `Dismiss target >= 44px (${Math.round(dismissBox.width)}x${Math.round(dismissBox.height)})`);

        const promptBox = (await prompt.boundingBox())!;
        const topbarBox = (await page.locator(".topbar").boundingBox())!;
        const barBox = (await page.locator(".tw-answers .toolbar").boundingBox())!;
        expect(promptBox.y >= topbarBox.y + topbarBox.height - 1, `update toast sits below glass topbar (toast top ${Math.round(promptBox.y)} >= topbar bottom ${Math.round(topbarBox.y + topbarBox.height)})`);
        expect(promptBox.y + promptBox.height <= barBox.y + 1, `update pill clears bottom bar (pill bottom ${Math.round(promptBox.y + promptBox.height)} <= bar top ${Math.round(barBox.y)})`);
        const overlaps = await page.evaluate(() => {
          const pr = document.querySelector(".update-prompt")!.getBoundingClientRect();
          const hits: string[] = [];
          for (const sel of [".task-nav", "#ex-title", ".tw-prompt", ".tw-part"]) {
            for (const el of document.querySelectorAll(sel)) {
              const r = el.getBoundingClientRect();
              const xOverlap = pr.left < r.right && pr.right > r.left;
              const yOverlap = pr.top < r.bottom && pr.bottom > r.top;
              if (xOverlap && yOverlap) hits.push(`${sel} (toast ${Math.round(pr.top)}..${Math.round(pr.bottom)} vs ${Math.round(r.top)}..${Math.round(r.bottom)})`);
            }
          }
          return hits;
        });
        expect(overlaps.length === 0, `update toast never overlaps nav or question text (${overlaps.join("; ")})`);
        await expectNoOverflow(page, "iphone physics twin with update pill", note);
        await page.screenshot({ path: join(dir, "pwa-update--pill.png") });

        // Dismiss removes the pill cleanly
        await dismissBtn.tap();
        await prompt.waitFor({ state: "detached" });
        note("update pill dismissed cleanly");

        // Trigger again and verify Reload reloads the page cleanly
        await page.evaluate(() => window.__triggerAppUpdate?.());
        await prompt.waitFor({ state: "visible" });
        await Promise.all([page.waitForEvent("load"), reloadBtn.tap()]);
        await page.waitForSelector(".tw-part");
        expect((await page.locator(".update-prompt").count()) === 0, "update pill gone after reload");
        note("update pill Reload triggered clean reload");

        expect(errors.length === 0, `no page errors (${errors.join(" | ")})`);
      } finally {
        await context.close();
      }
    },
  },
  {
    id: "multi-device",
    title: "Multi-device viewports (iPhone 390x844, iPad portrait 820x1180, iPad landscape 1180x820 split-pane, macOS 1440x900) have zero horizontal overflow and zero page errors",
    async run({ browser, note }) {
      const devices = [
        {
          name: "iPhone 390x844",
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
          expectSplit: false,
          checkHeroWrap: true,
        },
        {
          name: "iPad portrait 820x1180",
          viewport: { width: 820, height: 1180 },
          isMobile: false,
          hasTouch: true,
          expectSplit: false,
          checkHeroWrap: false,
        },
        {
          name: "iPad landscape 1180x820",
          viewport: { width: 1180, height: 820 },
          isMobile: false,
          hasTouch: true,
          expectSplit: true,
          checkHeroWrap: false,
        },
        {
          name: "macOS desktop 1440x900",
          viewport: { width: 1440, height: 900 },
          isMobile: false,
          hasTouch: false,
          expectSplit: true,
          checkHeroWrap: false,
        },
      ] as const;

      const routes: [string, string, string][] = [
        ["#/", "home", "a.unit-row"],
        ["#/p", "physics home", "a.unit-row"],
        ["#/e/u2-ex04", "python exercise", ".editor-pane .cm-content"],
        ["#/p/sheet1/t05", "physics twin", ".tw-part"],
        ["#/settings", "settings", ".settings h1"],
      ];

      for (const dev of devices) {
        const context = await browser.newContext({
          viewport: dev.viewport,
          isMobile: dev.isMobile,
          hasTouch: dev.hasTouch,
        });
        const page = await context.newPage();
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        try {
          for (const [hash, label, waitSel] of routes) {
            await page.goto(BASE + hash);
            await page.waitForSelector(waitSel);
            const dims = await page.evaluate(() => ({
              scrollWidth: document.documentElement.scrollWidth,
              innerWidth: window.innerWidth,
            }));
            expect(dims.scrollWidth <= dims.innerWidth, `${dev.name} ${label}: scrollWidth ${dims.scrollWidth} <= innerWidth ${dims.innerWidth}`);
            await expectNoOverflow(page, `${dev.name} ${label}`, note);

            if (dev.checkHeroWrap && (hash === "#/" || hash === "#/p")) {
              const hero = await page.locator(".continue-text strong").evaluate((el) => {
                const cs = getComputedStyle(el);
                return { whiteSpace: cs.whiteSpace, textOverflow: cs.textOverflow, scrollW: el.scrollWidth, clientW: el.clientWidth };
              });
              expect(hero.whiteSpace !== "nowrap" && hero.textOverflow !== "ellipsis" && hero.scrollW <= hero.clientW + 1, `${dev.name} ${label}: hero card wraps cleanly without truncation (${JSON.stringify(hero)})`);
            }

            if (dev.expectSplit && hash === "#/e/u2-ex04") {
              const split = await page.evaluate(() => {
                const task = document.querySelector<HTMLElement>(".ex-page .task-pane");
                const work = document.querySelector<HTMLElement>(".ex-page .work-pane");
                const res = document.querySelector<HTMLElement>(".ex-page .work-pane .results-pane");
                const head = document.querySelector<HTMLElement>(".ex-page .work-pane .results-pane .console-head");
                if (!task || !work || !res) return null;
                const tr = task.getBoundingClientRect();
                const wr = work.getBoundingClientRect();
                const rr = res.getBoundingClientRect();
                return {
                  sideBySide: wr.left >= tr.right - 2 && Math.abs(wr.top - tr.top) < 20,
                  taskOverflowY: getComputedStyle(task).overflowY,
                  workOverflowY: getComputedStyle(work).overflowY,
                  unifiedConsole: rr.left >= wr.left - 1 && rr.right <= wr.right + 1 && Boolean(head?.textContent?.includes("Output & Tests")),
                };
              });
              expect(split && split.sideBySide, `${dev.name}: Python exercise renders two-pane split workspace (${JSON.stringify(split)})`);
              expect(["auto", "scroll"].includes(split!.taskOverflowY) && ["auto", "scroll"].includes(split!.workOverflowY), `${dev.name}: Python split panes scroll independently (${JSON.stringify(split)})`);
              expect(split!.unifiedConsole, `${dev.name}: Python results console is unified inside right IDE card (${JSON.stringify(split)})`);
            }

            if (dev.expectSplit && hash === "#/p/sheet1/t05") {
              const split = await page.evaluate(() => {
                const task = document.querySelector<HTMLElement>(".tw-page .task-pane");
                const ans = document.querySelector<HTMLElement>(".tw-page .tw-answers");
                const parts = document.querySelector<HTMLElement>(".tw-page .tw-parts");
                if (!task || !ans || !parts) return null;
                const tr = task.getBoundingClientRect();
                const ar = ans.getBoundingClientRect();
                return {
                  sideBySide: ar.left >= tr.right - 2 && Math.abs(ar.top - tr.top) < 20,
                  taskOverflowY: getComputedStyle(task).overflowY,
                  partsOverflowY: getComputedStyle(parts).overflowY,
                };
              });
              expect(split && split.sideBySide, `${dev.name}: Physics twin renders two-pane split workspace (${JSON.stringify(split)})`);
              expect(["auto", "scroll"].includes(split!.taskOverflowY) && ["auto", "scroll"].includes(split!.partsOverflowY), `${dev.name}: Physics split panes scroll independently (${JSON.stringify(split)})`);
            }
          }
          expect(errors.length === 0, `${dev.name}: zero uncaught page errors (${errors.join(" | ")})`);
          note(`${dev.name}: all 5 routes verified (zero overflow, zero page errors${dev.expectSplit ? ", two-pane split ok" : ""})`);
        } finally {
          await context.close();
        }
      }
    },
  },
];

// ---------------------------------------------------------------- main

async function main() {
  if (!PORT) {
    PORT = 4317;
    while (!(await portFree(PORT))) PORT++;
    if (args[0] === "doctor") PORT = 4317;
  }
  BASE = `http://127.0.0.1:${PORT}/learn-python/`;
  if (args[0] === "doctor") {
    const p = await doctor(true);
    console.log(p.length ? "✗ " + p.join("\n✗ ") : `✓ Python reps is served at ${BASE} with Pyodide`);
    process.exit(p.length ? 1 : 0);
  }
  if (!flag("--no-build")) {
    const b = spawnSync("npm", ["run", "build"], { cwd: ROOT, stdio: "inherit" });
    if (b.status !== 0) process.exit(b.status ?? 1);
  }
  const pre = await doctor(false);
  if (pre.length) {
    console.error("✗ " + pre.join("\n✗ "));
    process.exit(1);
  }
  const runId = new Date().toISOString().replace(/[:.]/g, "-");
  const dir = join(ROOT, "verify-artifacts", runId);
  mkdirSync(dir, { recursive: true });

  const server = await startServer();
  const post = await doctor(true);
  const results: { id: string; title: string; ok: boolean; ms: number; notes: string[]; error?: string }[] = [];
  const browser = await chromium.launch();
  try {
    if (post.length) throw new Error(post.join("; "));
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const only = opt("--only")?.split(",");
    for (const j of journeys) {
      if (only && !only.includes(j.id)) continue;
      const notes: string[] = [];
      const t0 = Date.now();
      const ctx: Ctx = {
        browser,
        context,
        page,
        dir,
        note: (l) => notes.push(l),
        shot: (name) => page.screenshot({ path: join(dir, `${j.id}--${name}.png`) }).then(() => {}),
      };
      try {
        await j.run(ctx);
        results.push({ id: j.id, title: j.title, ok: true, ms: Date.now() - t0, notes });
        console.log(`✓ ${j.id}  ${j.title}`);
      } catch (e) {
        await page.screenshot({ path: join(dir, `${j.id}--FAILED.png`) }).catch(() => {});
        results.push({ id: j.id, title: j.title, ok: false, ms: Date.now() - t0, notes, error: String(e) });
        console.log(`✗ ${j.id}  ${String(e).split("\n")[0]}`);
      }
      for (const n of notes) console.log(`    ${n}`);
    }
    if (errors.length) console.log(`page errors: ${errors.join(" | ")}`);
    writeFileSync(join(dir, "report.json"), JSON.stringify({ base: BASE, runId, results, pageErrors: errors }, null, 2));
  } finally {
    await browser.close();
    if (!flag("--keep")) server.kill(); // only the server this run started
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} journeys passed. Evidence: verify-artifacts/${runId}/`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
