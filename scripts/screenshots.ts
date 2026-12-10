// Saves screenshots of the main pages at phone and desktop size, or per-unit pages when UNITS=u6,u7,u8 is set.
// Usage: node scripts/screenshots.ts <prefix> [baseUrl]   (needs `npm run preview` running, or auto-starts one for UNITS)
import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import { chromium, type Page } from "playwright";

const prefix = process.argv[2] ?? "after";
const baseArg = process.argv[3];
const unitsEnv = process.env.UNITS?.split(",").map((s) => s.trim()).filter(Boolean);
const out = "docs/screenshots";
const SOLVE = 'name = input()  # read the name from the console\nprint("Hello, " + name + "!")';

async function freePort(start = 4325): Promise<number> {
  let port = start;
  while (true) {
    const ok = await new Promise<boolean>((resolve) => {
      const s = createServer().once("error", () => resolve(false)).once("listening", () => s.close(() => resolve(true)));
      s.listen(port, "127.0.0.1");
    });
    if (ok) return port;
    port++;
  }
}

async function startPreview(): Promise<{ base: string; proc: ChildProcess }> {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}/learn-python/`;
  const proc = spawn("./node_modules/.bin/vite", ["preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"], { stdio: "ignore" });
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(base)).ok) return { base, proc };
    } catch {
      /* waiting */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  proc.kill();
  throw new Error(`vite preview did not start at ${base}`);
}

async function shoot(page: Page, filename: string) {
  await page.waitForTimeout(350); // let motion settle
  await page.screenshot({ path: `${out}/${filename}`, fullPage: false });
}

let serverProc: ChildProcess | undefined;
let base = baseArg ?? "http://localhost:4173/learn-python/";
if (unitsEnv?.length && !baseArg) {
  const started = await startPreview();
  base = started.base;
  serverProc = started.proc;
}

const browser = await chromium.launch();
try {
  const sizes = (process.env.SIZES ?? (unitsEnv?.length ? "1440x900" : "1440x900,1280x800")).split(",").map((s) => s.split("x").map(Number));
  for (const [w, hgt] of sizes) {
    const size = `${w}x${hgt}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto(base);
    await page.evaluate(() => localStorage.clear());
    if (unitsEnv?.length) {
      await page.waitForSelector('[data-state="ready"]', { timeout: 60000 });
      for (const uid of unitsEnv) {
        await page.goto(`${base}#/u/${uid}`);
        await page.waitForSelector(".unit-head h1");
        await shoot(page, `${uid}-unit-${size}.png`);
        await page.goto(`${base}#/e/${uid}-ex01`);
        await page.waitForSelector("#ex-title");
        await shoot(page, `${uid}-exercise-${size}.png`);
      }
    } else {
      await page.goto(base + "#/u/u2");
      await page.waitForSelector('[data-state="ready"]', { timeout: 60000 });
      // some progress so the home page shows state
      await page.goto(base + "#/");
      await page.reload();
      await page.waitForSelector('[data-state="ready"]', { timeout: 60000 });
      await shoot(page, `${prefix}-home-${size}.png`);
      await page.goto(base + "#/u/u2");
      await shoot(page, `${prefix}-unit-${size}.png`);
      await page.goto(base + "#/e/u2-ex04");
      await page.click("#check");
      await page.waitForSelector(".verdict");
      if (w < 600) await page.evaluate(() => document.querySelector(".verdict")?.scrollIntoView({ block: "start" }));
      await shoot(page, `${prefix}-exercise-fail-${size}.png`);
      await page.click(".cm-content");
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.insertText(SOLVE);
      await page.click("#check");
      await page.waitForSelector(".verdict.pass");
      if (w < 600) await page.evaluate(() => document.querySelector(".verdict")?.scrollIntoView({ block: "center" }));
      await shoot(page, `${prefix}-exercise-pass-${size}.png`);
      await page.goto(base + "#/e/u3-ex25");
      await shoot(page, `${prefix}-quiz-${size}.png`);
      await page.goto(base + "#/settings");
      await shoot(page, `${prefix}-settings-${size}.png`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  serverProc?.kill();
}
console.log(unitsEnv?.length ? `saved ${unitsEnv.join(", ")} screenshots to ${out}/` : `saved ${prefix}-* to ${out}/`);
