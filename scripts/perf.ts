// Repeatable performance benchmark for learn-python using Playwright + Chrome CDP / Tracing.
//
//   npm run perf [-- --no-build --runs 5 --json path.json --compare baseline.json]
//
// Builds (unless --no-build), serves dist/ via `vite preview` on a free local port, runs N
// iterations (default 5) in fresh Chromium contexts (1440x900 @2x Retina), and prints medians.
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { chromium, type Browser, type CDPSession, type Page } from "playwright";

const ROOT = resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const RUNS = Number(opt("--runs") ?? 5);
const JSON_OUT = opt("--json");
const COMPARE_PATH = opt("--compare");
const PROGRESS_KEY = "learn-python:progress:v1";

const U5B_EX26_SOLUTION = [
  "commands = input()",
  "x, y = 0, 0",
  "path = [(x, y)]",
  "blocked = 0",
  "for c in commands:",
  "    match c:",
  '        case "N":',
  "            nx, ny = x, y + 1",
  '        case "S":',
  "            nx, ny = x, y - 1",
  '        case "E":',
  "            nx, ny = x + 1, y",
  '        case "W":',
  "            nx, ny = x - 1, y",
  "        case _:",
  '            print("Unknown command:", c)',
  "            continue",
  "    if 0 <= nx <= 4 and 0 <= ny <= 4:",
  "        x, y = nx, ny",
  "        path.append((x, y))",
  "    else:",
  "        blocked += 1",
  'print("Path:", path)',
  'print("End:", (x, y))',
  'print("Blocked:", blocked)',
].join("\n");

interface RunMetrics {
  initialJsBytes: number;
  initialCssBytes: number;
  distJsBytes: number;
  distCssBytes: number;
  homeFcpMs: number;
  pyReadyColdMs: number;
  pyReadyWarmMs: number;
  homeGradientPaintMs: number;
  homeScrollFrameP95Ms: number;
  navUnitMs: number;
  navExerciseMs: number;
  navNextExerciseMs: number;
  navInpMs: number;
  runLatencyMs: number;
  checkLatencyMs: number;
  hintExpandMs: number;
  transitionFrameP95Ms: number;
  droppedFrames: number;
  typingLatencyMs: number;
  typingP95Ms: number;
  longTaskCount: number;
  tbtMs: number;
  maxLongTaskMs: number;
}

type MetricKey = keyof RunMetrics;

const METRIC_META: Record<MetricKey, { label: string; unit: string; decimals: number }> = {
  pyReadyColdMs: { label: "Python ready (cold)", unit: "ms", decimals: 0 },
  pyReadyWarmMs: { label: "Python ready (warm)", unit: "ms", decimals: 0 },
  homeFcpMs: { label: "Home FCP", unit: "ms", decimals: 1 },
  runLatencyMs: { label: "Run latency", unit: "ms", decimals: 1 },
  checkLatencyMs: { label: "Check latency", unit: "ms", decimals: 1 },
  navUnitMs: { label: "Nav: Home → Unit 5b", unit: "ms", decimals: 1 },
  navExerciseMs: { label: "Nav: Unit → Exercise", unit: "ms", decimals: 1 },
  navNextExerciseMs: { label: "Nav: Exercise → Next", unit: "ms", decimals: 1 },
  navInpMs: { label: "Navigation INP (worst)", unit: "ms", decimals: 1 },
  hintExpandMs: { label: "Hint expand", unit: "ms", decimals: 1 },
  homeGradientPaintMs: { label: "Home gradient paint+raster", unit: "ms", decimals: 1 },
  homeScrollFrameP95Ms: { label: "Home scroll frame p95", unit: "ms", decimals: 1 },
  transitionFrameP95Ms: { label: "Transition frame p95", unit: "ms", decimals: 1 },
  droppedFrames: { label: "Dropped frames (>20ms)", unit: "", decimals: 0 },
  typingLatencyMs: { label: "Editor typing (median)", unit: "ms", decimals: 1 },
  typingP95Ms: { label: "Editor typing (p95)", unit: "ms", decimals: 1 },
  longTaskCount: { label: "Long tasks (>50ms)", unit: "", decimals: 0 },
  tbtMs: { label: "Total Blocking Time", unit: "ms", decimals: 1 },
  maxLongTaskMs: { label: "Max long task", unit: "ms", decimals: 1 },
  initialJsBytes: { label: "Initial JS (Home)", unit: "KB", decimals: 1 },
  initialCssBytes: { label: "Initial CSS (Home)", unit: "KB", decimals: 1 },
  distJsBytes: { label: "Total dist JS", unit: "KB", decimals: 1 },
  distCssBytes: { label: "Total dist CSS", unit: "KB", decimals: 1 },
};

const KEY_ORDER: MetricKey[] = [
  "pyReadyColdMs",
  "pyReadyWarmMs",
  "homeFcpMs",
  "runLatencyMs",
  "checkLatencyMs",
  "navUnitMs",
  "navExerciseMs",
  "navNextExerciseMs",
  "navInpMs",
  "hintExpandMs",
  "homeGradientPaintMs",
  "homeScrollFrameP95Ms",
  "transitionFrameP95Ms",
  "droppedFrames",
  "typingLatencyMs",
  "typingP95Ms",
  "longTaskCount",
  "tbtMs",
  "maxLongTaskMs",
  "initialJsBytes",
  "initialCssBytes",
  "distJsBytes",
  "distCssBytes",
];

function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function percentile(values: number[], p: number): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1));
  return s[idx];
}

async function findFreePort(start = 4417): Promise<number> {
  let port = start;
  while (true) {
    const free = await new Promise<boolean>((ok) => {
      const s = createServer().once("error", () => ok(false)).once("listening", () => s.close(() => ok(true)));
      s.listen(port, "127.0.0.1");
    });
    if (free) return port;
    port++;
  }
}

async function startServer(port: number): Promise<ChildProcess> {
  const base = `http://127.0.0.1:${port}/learn-python/`;
  const child = spawn(join(ROOT, "node_modules/.bin/vite"), ["preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(base)).ok) return child;
    } catch {
      /* waiting */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  child.kill();
  throw new Error(`vite preview did not start on ${base}`);
}

function measureDistBytes(): { distJsBytes: number; distCssBytes: number } {
  const dir = join(ROOT, "dist", "assets");
  let distJsBytes = 0;
  let distCssBytes = 0;
  if (!existsSync(dir)) return { distJsBytes, distCssBytes };
  for (const f of readdirSync(dir)) {
    const sz = statSync(join(dir, f)).size;
    if (f.endsWith(".js") || f.endsWith(".mjs")) distJsBytes += sz;
    else if (f.endsWith(".css")) distCssBytes += sz;
  }
  return { distJsBytes, distCssBytes };
}

interface TraceEvent {
  name?: string;
  cat?: string;
  ph?: string;
  ts?: number;
  dur?: number;
}

async function recordTrace(cdp: CDPSession, fn: () => Promise<void>): Promise<TraceEvent[]> {
  const events: TraceEvent[] = [];
  const onChunk = (params: { value: TraceEvent[] }) => {
    events.push(...params.value);
  };
  cdp.on("Tracing.dataCollected", onChunk);
  await cdp.send("Tracing.start", {
    categories: [
      "devtools.timeline",
      "disabled-by-default-devtools.timeline.frame",
      "cc",
      "blink.user_timing",
      "v8.execute",
    ].join(","),
    transferMode: "ReportEvents",
  });
  try {
    await fn();
  } finally {
    const done = new Promise<void>((resolve) => {
      cdp.once("Tracing.tracingComplete", () => resolve());
    });
    await cdp.send("Tracing.end");
    await done;
    cdp.off("Tracing.dataCollected", onChunk);
  }
  return events;
}

function sumTracePaintRasterMs(events: TraceEvent[]): number {
  const NAMES = new Set(["Paint", "RasterTask", "CompositeLayers", "UpdateLayerTree", "Layerize", "PaintImage"]);
  let us = 0;
  for (const e of events) {
    if (e.ph === "X" && e.dur && e.name && NAMES.has(e.name)) {
      us += e.dur;
    }
  }
  return us / 1000;
}

/** Realistic progress snapshot (~80 exercises with saved code) to reflect daily usage. */
function makeSeedProgress(): string {
  const exercises: Record<string, unknown> = {};
  const sampleCode =
    "# Sample learner solution for realistic localStorage size\n" +
    "values = [int(input()) for _ in range(5)]\n" +
    "total = sum(v for v in values if v > 0)\n" +
    'print(f"Total: {total}")\n';
  for (let i = 1; i <= 80; i++) {
    const id = `seed-ex${String(i).padStart(2, "0")}`;
    exercises[id] = {
      solved: i <= 60,
      attempts: (i % 4) + 1,
      hintsUsed: i % 3,
      code: sampleCode,
      updatedAt: 1700000000000 + i * 1000,
    };
  }
  return JSON.stringify({
    version: 1,
    exercises,
    last: "u2-ex04",
    settings: { theme: "system", fontSize: 15, homeGradient: true },
  });
}

/** Inject performance observers before any page script executes. */
const OBSERVER_INIT_SCRIPT = `
(() => {
  window.__perf = {
    longTasks: [],
    eventDurations: [],
    fcp: 0,
    pyReadyAt: 0,
    frames: [],
    samplingFrames: false,
    lastFrameTs: 0,
  };
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        window.__perf.longTasks.push(e.duration);
      }
    }).observe({ type: "longtask", buffered: true });
  } catch {}
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.interactionId || e.name === "click" || e.name === "keydown" || e.name === "pointerdown") {
          window.__perf.eventDurations.push({ name: e.name, duration: e.duration });
        }
      }
    }).observe({ type: "event", buffered: true, durationThreshold: 0 });
  } catch {}
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.name === "first-contentful-paint" && !window.__perf.fcp) {
          window.__perf.fcp = e.startTime;
        }
      }
    }).observe({ type: "paint", buffered: true });
  } catch {}

  const watchStatus = () => {
    const el = document.querySelector(".py-status");
    if (!el) return false;
    const check = () => {
      if (el.getAttribute("data-state") === "ready" && !window.__perf.pyReadyAt) {
        window.__perf.pyReadyAt = performance.now();
      }
    };
    check();
    new MutationObserver(check).observe(el, { attributes: true, attributeFilter: ["data-state"] });
    return true;
  };
  if (!watchStatus()) {
    const mo = new MutationObserver(() => {
      if (watchStatus()) mo.disconnect();
    });
    mo.observe(document, { childList: true, subtree: true });
  }

  window.__startFrames = () => {
    window.__perf.frames = [];
    window.__perf.samplingFrames = true;
    window.__perf.lastFrameTs = performance.now();
    const tick = (ts) => {
      if (!window.__perf.samplingFrames) return;
      const dt = ts - window.__perf.lastFrameTs;
      window.__perf.lastFrameTs = ts;
      if (dt > 0 && dt < 5000) window.__perf.frames.push(dt);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  window.__stopFrames = () => {
    window.__perf.samplingFrames = false;
    return window.__perf.frames.slice();
  };
  window.__nextPaint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(performance.now()))));
})();
`;

async function measureActionToPaint(page: Page, action: () => Promise<void>, waitFor?: () => Promise<void>): Promise<number> {
  const t0 = await page.evaluate(() => performance.now());
  await action();
  if (waitFor) await waitFor();
  const t1 = await page.evaluate(() => (window as unknown as { __nextPaint: () => Promise<number> }).__nextPaint());
  return Math.max(0, t1 - t0);
}

async function runSingleIteration(browser: Browser, base: string, distBytes: { distJsBytes: number; distCssBytes: number }): Promise<RunMetrics> {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  await context.addInitScript(OBSERVER_INIT_SCRIPT);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);

  // 1. Cold load: measure initial JS/CSS bytes, Home FCP, Python ready (cold)
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });

  let initialJsBytes = 0;
  let initialCssBytes = 0;
  let trackingInitial = true;
  const reqKinds = new Map<string, "js" | "css">();

  cdp.on("Network.responseReceived", (p) => {
    if (!trackingInitial) return;
    const url = p.response.url;
    if (url.includes("/pyodide/") || url.includes("worker")) return;
    const mime = (p.response.mimeType || "").toLowerCase();
    if (mime.includes("javascript") || url.endsWith(".js") || url.endsWith(".mjs")) {
      reqKinds.set(p.requestId, "js");
    } else if (mime.includes("css") || url.endsWith(".css")) {
      reqKinds.set(p.requestId, "css");
    }
  });
  cdp.on("Network.loadingFinished", async (p) => {
    const kind = reqKinds.get(p.requestId);
    if (!kind) return;
    reqKinds.delete(p.requestId);
    // Use actual decoded response body length if available, else encodedDataLength
    let bytes = p.encodedDataLength;
    try {
      const body = await cdp.send("Network.getResponseBody", { requestId: p.requestId });
      bytes = body.base64Encoded ? Buffer.from(body.body, "base64").length : Buffer.byteLength(body.body, "utf8");
    } catch {
      /* fallback to encodedDataLength */
    }
    if (kind === "js") initialJsBytes += bytes;
    else initialCssBytes += bytes;
  });

  await page.goto(base, { waitUntil: "load" });
  await page.waitForSelector(".unit-row");
  await page.waitForTimeout(150);
  trackingInitial = false;

  await page.waitForSelector('.py-status[data-state="ready"]', { timeout: 60000 });
  const coldData = await page.evaluate(() => {
    const p = (window as unknown as { __perf: { fcp: number; pyReadyAt: number } }).__perf;
    return { fcp: p.fcp, pyReadyAt: p.pyReadyAt || performance.now() };
  });
  const homeFcpMs = coldData.fcp;
  const pyReadyColdMs = coldData.pyReadyAt;

  // 2. Warm reload: enable cache, seed realistic progress, reload, measure Python ready (warm)
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: false });
  const seed = makeSeedProgress();
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [PROGRESS_KEY, seed]);
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector('.py-status[data-state="ready"]', { timeout: 60000 });
  const pyReadyWarmMs = await page.evaluate(() => {
    const p = (window as unknown as { __perf: { pyReadyAt: number } }).__perf;
    return p.pyReadyAt || performance.now();
  });

  // 3. Home gradient paint+raster & scroll smoothness
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  let homeScrollFrames: number[] = [];
  const homeTrace = await recordTrace(cdp, async () => {
    await page.evaluate(() => (window as unknown as { __startFrames: () => void }).__startFrames());
    // Trigger scroll across the mesh hero + unit rows, plus subtle resize repaint
    for (let i = 0; i < 20; i++) {
      await page.mouse.wheel(0, 45);
      await page.waitForTimeout(16);
    }
    for (let i = 0; i < 20; i++) {
      await page.mouse.wheel(0, -45);
      await page.waitForTimeout(16);
    }
    // Toggle viewport slightly and back to trigger mesh gradient repaint/raster
    await page.setViewportSize({ width: 1360, height: 900 });
    await page.waitForTimeout(50);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(80);
    homeScrollFrames = await page.evaluate(() => (window as unknown as { __stopFrames: () => number[] }).__stopFrames());
  });
  const homeGradientPaintMs = sumTracePaintRasterMs(homeTrace);
  const homeScrollFrameP95Ms = percentile(homeScrollFrames, 95);

  // Reset longtask/event buffers before interactive session metrics? Keep full warm session!
  // Let's measure interactive session from warm reload onward.

  // 4. Navigation: Home -> Unit 5b (4 examples, 28 exercises)
  const navUnitMs = await measureActionToPaint(
    page,
    () => page.click('a.unit-row[href="#/u/u5b"]'),
    async () => {
      await page.waitForSelector(".unit-head h1");
      await page.waitForSelector(".example");
    },
  );

  // 5. Navigation: Unit 5b -> Exercise u5b-ex26
  const navExerciseMs = await measureActionToPaint(
    page,
    () => page.click('a.ex-row[href="#/e/u5b-ex26"]'),
    async () => {
      await page.waitForSelector(".editor-pane .cm-content");
    },
  );

  // 6. Navigation: Exercise -> Next (3 hops, median)
  const nextHops: number[] = [];
  for (let i = 0; i < 3; i++) {
    const prevHash = await page.evaluate(() => location.hash);
    const ms = await measureActionToPaint(
      page,
      () => page.click('.pager a.icon-btn[title^="Next"]'),
      async () => {
        await page.waitForFunction((h) => location.hash !== h, prevHash);
        await page.waitForSelector(".task-pane h1");
      },
    );
    nextHops.push(ms);
  }
  const navNextExerciseMs = median(nextHops);

  // Return to u5b-ex26 for Run, Check, Hints, Transitions, Typing
  await page.evaluate(() => {
    location.hash = "#/e/u5b-ex26";
  });
  await page.waitForSelector(".editor-pane .cm-content");
  await page.waitForTimeout(100);

  // 7. Hint expand (3 hints on u5b-ex26) + transition frames
  const transitionFrames: number[] = [];
  await page.evaluate(() => (window as unknown as { __startFrames: () => void }).__startFrames());
  const hintTimes: number[] = [];
  for (let i = 1; i <= 3; i++) {
    const ms = await measureActionToPaint(
      page,
      () => page.click("#hint"),
      async () => {
        await page.waitForFunction((n) => document.querySelectorAll(".hint").length >= n, i);
      },
    );
    hintTimes.push(ms);
    await page.waitForTimeout(260); // capture the 240ms hint reveal animation frames
  }
  const hintExpandMs = median(hintTimes);

  // 8. Check latency (failing starter first -> ledger + open details)
  const failCheckMs = await measureActionToPaint(
    page,
    () => page.click("#check"),
    async () => {
      await page.waitForSelector(".verdict.fail");
    },
  );
  await page.waitForTimeout(350); // capture verdict + staggered ledger animation frames

  // Toggle failing <details> collapse & expand twice to capture spring transition frames
  const summarySel = ".ledger details summary";
  for (let i = 0; i < 2; i++) {
    await page.locator(summarySel).first().click();
    await page.waitForTimeout(360);
    await page.locator(summarySel).first().click();
    await page.waitForTimeout(360);
  }

  // Open & cancel Give up dialog to capture dialog transition frames
  await page.click("#give-up");
  await page.waitForSelector("dialog[open]");
  await page.waitForTimeout(260);
  await page.click('dialog button[value="cancel"]');
  await page.waitForTimeout(100);

  const collectedTransitionFrames = await page.evaluate(() => (window as unknown as { __stopFrames: () => number[] }).__stopFrames());
  transitionFrames.push(...collectedTransitionFrames);

  // 9. Typing latency in the editor (30 characters into CodeMirror with realistic localStorage)
  await page.click(".editor-pane .cm-content");
  await page.keyboard.press("Meta+A");
  await page.keyboard.press("Backspace");
  await page.waitForTimeout(50);

  const typingLatencies: number[] = [];
  const sampleChars = 'print("hello world", 12345)\n  ';
  for (const ch of sampleChars) {
    const ms = await measureActionToPaint(page, async () => {
      if (ch === "\n") await page.keyboard.press("Enter");
      else await page.keyboard.type(ch, { delay: 0 });
    });
    typingLatencies.push(ms);
  }
  const typingLatencyMs = median(typingLatencies);
  const typingP95Ms = percentile(typingLatencies, 95);

  // 10. Set full solution, measure Run (3x median) and Check (pass + fail median)
  await page.click(".editor-pane .cm-content");
  await page.keyboard.press("Meta+A");
  await page.keyboard.insertText(U5B_EX26_SOLUTION);
  await page.waitForTimeout(50);

  const runTimes: number[] = [];
  for (let i = 0; i < 3; i++) {
    const ms = await measureActionToPaint(
      page,
      () => page.click("#run"),
      async () => {
        await page.waitForSelector(".output pre");
        await page.waitForFunction(() => document.querySelector("#run")?.textContent?.includes("Run"));
      },
    );
    runTimes.push(ms);
  }
  const runLatencyMs = median(runTimes);

  const passCheckMs = await measureActionToPaint(
    page,
    () => page.click("#check"),
    async () => {
      await page.waitForSelector(".verdict.pass");
    },
  );
  const checkLatencyMs = median([failCheckMs, passCheckMs]);

  // 11. Collect Long Tasks, TBT, INP
  await page.waitForTimeout(100);
  const perfSummary = await page.evaluate(() => {
    const p = (window as unknown as {
      __perf: { longTasks: number[]; eventDurations: { name: string; duration: number }[] };
    }).__perf;
    const longTasks = p.longTasks;
    const tbt = longTasks.reduce((acc, d) => acc + Math.max(0, d - 50), 0);
    const maxLongTask = longTasks.length ? Math.max(...longTasks) : 0;
    const navEvents = p.eventDurations.filter((e) => e.name === "click" || e.name === "pointerdown").map((e) => e.duration);
    const worstInp = navEvents.length ? Math.max(...navEvents) : 0;
    return { longTaskCount: longTasks.length, tbtMs: tbt, maxLongTaskMs: maxLongTask, navInpMs: worstInp };
  });

  const allFrames = [...homeScrollFrames, ...transitionFrames];
  const droppedFrames = allFrames.filter((f) => f > 20).length;
  const transitionFrameP95Ms = percentile(transitionFrames, 95);

  await cdp.detach();
  await context.close();

  return {
    initialJsBytes,
    initialCssBytes,
    distJsBytes: distBytes.distJsBytes,
    distCssBytes: distBytes.distCssBytes,
    homeFcpMs,
    pyReadyColdMs,
    pyReadyWarmMs,
    homeGradientPaintMs,
    homeScrollFrameP95Ms,
    navUnitMs,
    navExerciseMs,
    navNextExerciseMs,
    navInpMs: perfSummary.navInpMs,
    runLatencyMs,
    checkLatencyMs,
    hintExpandMs,
    transitionFrameP95Ms,
    droppedFrames,
    typingLatencyMs,
    typingP95Ms,
    longTaskCount: perfSummary.longTaskCount,
    tbtMs: perfSummary.tbtMs,
    maxLongTaskMs: perfSummary.maxLongTaskMs,
  };
}

function fmt(key: MetricKey, val: number): string {
  const m = METRIC_META[key];
  const scaled = m.unit === "KB" ? val / 1024 : val;
  const num = scaled.toFixed(m.decimals);
  return m.unit ? `${num} ${m.unit}` : num;
}

async function main() {
  if (!flag("--no-build")) {
    const b = spawnSync("npm", ["run", "build"], { cwd: ROOT, stdio: "inherit" });
    if (b.status !== 0) process.exit(b.status ?? 1);
  }
  const distBytes = measureDistBytes();
  const port = await findFreePort(4417);
  const base = `http://127.0.0.1:${port}/learn-python/`;
  const server = await startServer(port);
  const browser = await chromium.launch();

  const runs: RunMetrics[] = [];
  try {
    for (let i = 0; i < RUNS; i++) {
      process.stdout.write(`  run ${i + 1}/${RUNS}...`);
      const t0 = Date.now();
      const r = await runSingleIteration(browser, base, distBytes);
      runs.push(r);
      console.log(` done (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
  } finally {
    await browser.close();
    server.kill();
  }

  const medians = {} as RunMetrics;
  for (const k of KEY_ORDER) {
    medians[k] = median(runs.map((r) => r[k]));
  }

  let baseline: RunMetrics | null = null;
  if (COMPARE_PATH && existsSync(COMPARE_PATH)) {
    const parsed = JSON.parse(readFileSync(COMPARE_PATH, "utf8")) as { medians?: RunMetrics };
    baseline = parsed.medians ?? null;
  }

  console.log(`\nPerformance medians across ${RUNS} runs (1440x900 @2x):`);
  console.log("─".repeat(baseline ? 82 : 52));
  for (const k of KEY_ORDER) {
    const label = METRIC_META[k].label.padEnd(30);
    const cur = fmt(k, medians[k]).padStart(14);
    if (baseline) {
      const baseVal = baseline[k];
      const baseStr = fmt(k, baseVal).padStart(14);
      const ratio = medians[k] > 0 && baseVal > 0 ? `${(baseVal / medians[k]).toFixed(2)}x` : baseVal === 0 && medians[k] === 0 ? "1.00x" : baseVal > 0 && medians[k] === 0 ? "∞" : "-";
      console.log(`${label} ${baseStr} -> ${cur}  (${ratio.padStart(6)})`);
    } else {
      console.log(`${label} ${cur}`);
    }
  }
  console.log("─".repeat(baseline ? 82 : 52));

  if (JSON_OUT) {
    mkdirSync(dirname(JSON_OUT), { recursive: true });
    writeFileSync(JSON_OUT, JSON.stringify({ timestamp: new Date().toISOString(), runsCount: RUNS, medians, runs }, null, 2));
    console.log(`Saved JSON report to ${JSON_OUT}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
