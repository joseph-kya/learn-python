// Run with node scripts/check-figure-viewer.ts [base-url] against Vite or a production preview.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:5173/";
const browser = await chromium.launch();
try {
  for (const width of [320, 390, 1280]) {
    const mobile = width < 600;
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 850 },
      colorScheme: width === 390 ? "dark" : "light", isMobile: mobile, hasTouch: mobile,
    });
    let runtimeRequests = 0;
    page.on("request", req => { if (req.url().includes("/pyodide/")) runtimeRequests++; });
    await page.goto(base + "#/p/sheet4/t02");
    const frame = page.locator(".fig-frame").first();
    await frame.waitFor();
    if (mobile) await frame.tap();
    else await frame.getByRole("button").press("Enter");
    const viewer = page.getByRole("dialog");
    await viewer.waitFor();
    assert.equal(await viewer.locator(".fig-coords").innerText(), await page.locator(".task-pane > .fig > .fig-coords").innerText());
    const zoom = viewer.getByText("2×");
    await zoom.click();
    assert.ok(await viewer.locator(".fig-viewport").evaluate(el => el.scrollWidth > el.clientWidth));
    await zoom.click();
    assert.ok(await viewer.locator(".fig-viewport").evaluate(el => el.scrollWidth <= el.clientWidth));
    await page.keyboard.press("Escape");
    await viewer.waitFor({ state: "detached" });
    await page.goto(base + "#/p/sheet1/t03");
    await page.getByText("Show the model", { exact: true }).click();
    await page.locator(".tw-model .fig-expand").last().click();
    assert.equal(await viewer.locator("svg.fig-svg").getAttribute("aria-label"), "a–t graph: a step down to zero");
    await viewer.getByRole("button", { name: "Close diagram" }).click();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.equal(runtimeRequests, 0);
    if (!mobile) {
      await page.goto(base + "#/p");
      await page.getByRole("button", { name: "Python", exact: true }).click();
      await page.waitForSelector('.py-status[data-state="ready"]');
      assert.ok(runtimeRequests > 0);
    }
    await page.close();
    console.log(`Figure viewer passed at ${width}px`);
  }
} finally {
  await browser.close();
}
