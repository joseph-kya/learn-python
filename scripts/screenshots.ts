// Saves screenshots of the main pages at phone and desktop size.
// Usage: node scripts/screenshots.ts <prefix> [baseUrl]   (needs `npm run preview` running)
import { chromium, type Page } from "playwright";

const prefix = process.argv[2] ?? "after";
const base = process.argv[3] ?? "http://localhost:4173/learn-python/";
const out = "docs/screenshots";
const SOLVE = 'name = input()  # read the name from the console\nprint("Hello, " + name + "!")';

async function shoot(page: Page, name: string, size: string) {
  await page.waitForTimeout(350); // let motion settle
  await page.screenshot({ path: `${out}/${prefix}-${name}-${size}.png`, fullPage: false });
}

const browser = await chromium.launch();
const sizes = (process.env.SIZES ?? "1440x900,1280x800").split(",").map((s) => s.split("x").map(Number));
for (const [w, hgt] of sizes) {
  const size = `${w}x${hgt}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(base);
  await page.evaluate(() => localStorage.clear());
  await page.goto(base + "#/u/u2");
  await page.waitForSelector('[data-state="ready"]', { timeout: 60000 });
  // some progress so the home page shows state
  await page.goto(base + "#/");
  await page.reload();
  await page.waitForSelector('[data-state="ready"]', { timeout: 60000 });
  await shoot(page, "home", size);
  await page.goto(base + "#/u/u2");
  await shoot(page, "unit", size);
  await page.goto(base + "#/e/u2-ex04");
  await page.click("#check");
  await page.waitForSelector(".verdict");
  if (w < 600) await page.evaluate(() => document.querySelector(".verdict")?.scrollIntoView({ block: "start" }));
  await shoot(page, "exercise-fail", size);
  await page.click(".cm-content");
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText(SOLVE);
  await page.click("#check");
  await page.waitForSelector(".verdict.pass");
  if (w < 600) await page.evaluate(() => document.querySelector(".verdict")?.scrollIntoView({ block: "center" }));
  await shoot(page, "exercise-pass", size);
  await page.goto(base + "#/e/u3-ex25");
  await shoot(page, "quiz", size);
  await page.goto(base + "#/settings");
  await shoot(page, "settings", size);
  await ctx.close();
}
await browser.close();
console.log(`saved ${prefix}-* to ${out}/`);
