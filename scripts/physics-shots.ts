// Screenshots of the physics screens (phone 390 px and desktop 1440×900) into shots/physics/.
//   node scripts/physics-shots.ts [base-url]
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";

const BASE = process.argv[2] ?? "http://127.0.0.1:5288/";
const OUT = process.argv[3] ?? "shots/physics";
mkdirSync(OUT, { recursive: true });

type Hook = { p: Record<string, number>; answers: string[][] };
const hook = (page: Page) => page.evaluate(() => (window as unknown as { __physics: Hook }).__physics);

const browser = await chromium.launch();
try {
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await phone.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + "#/p");
  await page.waitForSelector(".course-switch");
  await page.screenshot({ path: `${OUT}/phone-home.png` });
  await page.goto(BASE + "#/p/sheet0");
  await page.waitForSelector(".tw-row");
  await page.screenshot({ path: `${OUT}/set00-phone-sheet.png`, fullPage: true });
  await page.goto(BASE + "#/p/sheet0/t02");
  await page.waitForSelector(".tw-part");
  const h0 = await hook(page);
  // wrong answer showing a named slip (unconverted non-SI unit) + an opened hint
  await page.fill("#in-1-0", `${h0.p.rho.toFixed(2)} g/cm3`);
  await page.tap("#check");
  await page.waitForSelector('[data-part="1"] .tw-result:not(:empty)');
  await page.tap("#hint");
  await page.waitForSelector(".hint");
  await page.waitForTimeout(150);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(50);
  await page.screenshot({ path: `${OUT}/set00-phone-twin.png`, fullPage: true });
  await page.goto(BASE + "#/p/sheet1");
  await page.waitForSelector(".tw-row");
  await page.screenshot({ path: `${OUT}/phone-sheet.png`, fullPage: true });
  await page.goto(BASE + "#/p/sheet1/t05");
  await page.waitForSelector(".tw-part");
  const h1 = await hook(page);
  await page.fill("#in-0-0", h1.answers[0][0].replace(" m", "m").replace(/(\d)\.(\d)/, "$1,$2"));
  await page.screenshot({ path: `${OUT}/phone-twin-preview.png` });
  // a slip: forget the 2 in v0²/2g, and a distance with a speed unit in c)
  const ymax = h1.p.v0 ** 2 / (2 * 9.81);
  await page.fill("#in-0-0", `${(2 * ymax).toFixed(2)} m`);
  await page.fill("#in-2-0", `${(ymax * 2 + h1.p.H).toFixed(1)} m/s`);
  await page.tap("#check");
  await page.waitForSelector(".tw-result:not(:empty)");
  await page.locator('[data-part="0"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${OUT}/phone-twin-slip.png` });
  await page.tap("#hint");
  await page.waitForSelector(".hint");
  await page.locator(".hint").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${OUT}/phone-twin-hint.png` });
  await page.goto(BASE + "#/p/sheet1/t03");
  await page.waitForSelector(".tw-part");
  await page.screenshot({ path: `${OUT}/phone-twin-graph.png`, fullPage: true });
  await phone.close();

  const desk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const d = await desk.newPage();
  await d.goto(BASE + "#/p/sheet1/t16");
  await d.waitForSelector(".tw-part");
  const h2 = await hook(d);
  await d.fill("#in-0-0", h2.answers[0][0]);
  await d.fill("#in-1-0", "7.3s");
  await d.click("#check");
  await d.waitForSelector(".tw-result:not(:empty)");
  await d.screenshot({ path: `${OUT}/desktop-twin.png` });
  await d.goto(BASE + "#/p");
  await d.waitForSelector(".course-switch");
  await d.screenshot({ path: `${OUT}/set00-desktop-home.png` });
  await d.goto(BASE + "#/");
  await d.waitForSelector(".course-switch");
  await d.screenshot({ path: `${OUT}/desktop-home.png` });
  await desk.close();
} finally {
  await browser.close();
}
console.log("shots in", OUT);
