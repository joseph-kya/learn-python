// Run against a local Vite instance with node scripts/check-math-pad.ts [base-url].
import assert from "node:assert/strict";
import { chromium, type Locator } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:5173/";
const browser = await chromium.launch();
try {
  for (const width of [320, 390, 940, 1440]) {
    const mobile = width < 600;
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 568 : 800 },
      isMobile: mobile, hasTouch: mobile, colorScheme: width === 390 ? "dark" : "light",
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
    page.setDefaultTimeout(5000);
    const press = (loc: Locator) => mobile ? loc.tap() : loc.click();
    const pad = page.locator("#math-pad");
    const open = () => press(page.locator(".pad-toggle"));
    const type = async (...keys: string[]) => {
      for (const key of keys) await press(pad.getByText(key, { exact: true }));
    };
    const input = page.locator(".tw-input").first();
    await page.goto(base + "#/p/sheet2/t14");
    await open();
    assert.equal(await input.getAttribute("inputmode"), "none");
    if (width === 320) assert.equal(await pad.evaluate(el => getComputedStyle(el).animationName), "none");
    await type("√", "g", "×", "l", "×", "ƒ(x)", "sin", "θ", "→", "×", "tan", "θ", "→", "→");
    assert.equal(await input.inputValue(), "√(g×l×sin(θ)×tan(θ))");
    assert.ok((await input.boundingBox())!.y + (await input.boundingBox())!.height < (await pad.boundingBox())!.y);
    await type("Next", "2", "Done");
    assert.equal(await page.locator(".tw-input").nth(1).inputValue(), "2");
    assert.equal(await input.getAttribute("inputmode"), null);
    await press(page.locator("#check"));
    assert.equal(await page.locator(".tw-part").first().getAttribute("data-state"), "pass");

    await page.goto(base + "#/p/sheet1/t05");
    await page.waitForSelector('.tw-input[placeholder="number and unit"]');
    await open();
    await type("9", ".", "8", "2", "⌫", "1", "␣", "Units", "m/s²");
    assert.equal(await input.inputValue(), "9.81 m/s²");
    assert.match(await page.locator(".tw-preview").first().innerText(), /Read as/);
    await input.evaluate(el => (el as HTMLInputElement).setSelectionRange(0, 4));
    await type("123", "4", "×10ⁿ", "−", "2");
    assert.equal(await input.inputValue(), "4×10^−2 m/s²");
    await page.keyboard.press("Escape");
    assert.ok(await pad.isHidden());
    await page.reload();
    assert.equal(await input.inputValue(), "4×10^−2 m/s²");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.close();
    console.log(`Math keyboard passed at ${width}px`);
  }
} finally {
  await browser.close();
}
