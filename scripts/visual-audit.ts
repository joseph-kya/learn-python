import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { loadUnits } from "./load-content.ts";
import { paramsFor, referenceInputs, SHEETS, twinHref } from "../src/physics/sheets.ts";
import { checkPart, forceAnswer, forceOptions } from "../src/physics/check.ts";
import { emptyRound, PHYSICS_KEY } from "../src/physics/progress.ts";

const [phase, base] = process.argv.slice(2);
if (!["before", "after"].includes(phase) || !base) throw new Error("Usage: node scripts/visual-audit.ts before|after BASE");
const out = `docs/audit-shots/${phase}`;
mkdirSync(out, { recursive: true });
const units = loadUnits();
const seed = 101;
const twins = SHEETS.flatMap(sheet => sheet.twins);
const storage = {
  version: 1,
  twins: Object.fromEntries(twins.map(twin => [twin.id, { round: emptyRound(seed), rounds: 0 }])),
};
const browser = await chromium.launch();
try {
  for (const [width, height] of [[390, 844], [360, 780], [1440, 900]]) {
    const size = `${width}x${height}`;
    if (process.env.AUDIT_VIEWPORT && process.env.AUDIT_VIEWPORT !== size) continue;
    const phone = width < 600;
    const context = await browser.newContext({
      viewport: { width, height }, isMobile: phone, hasTouch: phone, deviceScaleFactor: width === 390 ? 2 : 1,
      colorScheme: width === 360 ? "light" : "dark", reducedMotion: "reduce",
    });
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    const measurements: unknown[] = [];
    const go = async (route: string) => {
      const previous = await page.locator("main > *").first().elementHandle({ timeout: 500 }).catch(() => null);
      const same = page.url() === base + route;
      await page.goto(base + route);
      if (previous && !same) await page.waitForFunction(old => !old.isConnected, previous, { timeout: 2000 }).catch(() => {});
      await previous?.dispose();
      await page.locator("main h1").waitFor();
    };
    const shot = async (route: string, state: string, fullPage = false) => {
      const file = `${route.slice(2).replaceAll("/", "-") || "python-home"}-${state}-${size}`;
      const metrics = await page.evaluate(() => {
        const small = new Set<string>();
        const font = new Set<string>();
        for (const el of document.querySelectorAll("button, a[href], input, textarea, select, summary, [role=button], .cm-content[contenteditable=true]")) {
          const target = el.matches("input[type=checkbox], input[type=radio]") ? el.closest("label") ?? el : el;
          const box = target.getBoundingClientRect();
          if (!box.width || !box.height || el.matches(".visually-hidden, .skip")) continue;
          if (box.width < 44 || box.height < 44) small.add(target.className.toString() || target.tagName);
          if (el.matches("input:not([type=checkbox],[type=radio]), textarea, .cm-content") && parseFloat(getComputedStyle(el).fontSize) < 16) font.add(el.className.toString() || el.tagName);
        }
        const bar = document.querySelector<HTMLElement>(".toolbar");
        const last = document.querySelector<HTMLElement>(".tw-solution, .results-pane");
        return { overflow: document.documentElement.scrollWidth - innerWidth, small: [...small], font: [...font],
          kb: bar ? getComputedStyle(bar).getPropertyValue("--kb") : undefined,
          barTop: bar?.getBoundingClientRect().top, contentBottom: last?.getBoundingClientRect().bottom };
      });
      measurements.push({ file, ...metrics });
      await page.screenshot({ path: `${out}/${file}.png`, fullPage, animations: "disabled" });
    };
    const stage = async (route: string, name: string, action: () => Promise<void>) => {
      try { await action(); } catch (error) {
        measurements.push({ route, name, error: String(error).split("\n")[0] });
      }
    };
    const pythonRoutes = ["#/", "#/settings", "#/missing", "#/e/missing", "#/u/missing",
      ...units.map(unit => `#/u/${unit.id}`), ...units.flatMap(unit => unit.exercises.map(ex => `#/e/${ex.id}`))];
    if (!process.env.PHYSICS_ONLY) for (const route of process.env.EXTRA_ONLY ? pythonRoutes.slice(0, 5) : pythonRoutes) {
      await stage(route, "default", async () => {
        await go(route);
        await shot(route, "default", route.startsWith("#/u/") || route.startsWith("#/e/"));
      });
    }
    if (!process.env.PHYSICS_ONLY || process.env.EXTRA_ONLY) await stage("#/e/u2-ex04", "run", async () => {
      await go("#/e/u2-ex04");
      for (const [name, code] of [["output", "print(2 + 3)"], ["traceback", "raise ValueError('example')"]]) {
        await page.locator(".cm-content").fill(code);
        await page.locator("#run").click();
        await page.locator(`pre:has-text("${name === "output" ? "5" : "ValueError"}")`).last().scrollIntoViewIfNeeded();
        await shot("#/e/u2-ex04", name);
      }
    });
    await page.goto("about:blank");
    await go("#/p");
    await shot("#/p", "empty");
    await page.addInitScript(({ key, storage }) => {
      localStorage.setItem(key, JSON.stringify(storage));
    }, { key: PHYSICS_KEY, storage });
    await page.reload();
    if (!process.env.EXTRA_ONLY) for (const sheet of SHEETS) {
      const sheetRoute = `#/p/${sheet.id}`;
      await go(sheetRoute);
      await shot(sheetRoute, "default", true);
      for (const twin of sheet.twins) {
        if (process.env.AUDIT_TWINS && !process.env.AUDIT_TWINS.split(",").includes(twin.id)) continue;
        const route = twinHref(twin);
        await stage(route, "default", async () => {
          await go(route);
          await page.locator(".tw-part").first().waitFor();
          const generated = await page.evaluate(() => (window as unknown as { __physics: { id: string; seed: number } }).__physics);
          if (generated.id !== twin.id || generated.seed !== seed) {
            throw new Error(`Expected ${twin.id} at seed ${seed}, got ${generated.id} at seed ${generated.seed}`);
          }
          const p = paramsFor(twin, seed);
          if (!process.env.CONTROLS_ONLY && !process.env.WRONG_ONLY) {
            await shot(route, "default");
            await shot(route, "full", true);
          }
          for (const [index, part] of twin.parts.entries()) {
            const section = page.locator(`[data-part="${index}"]`);
            if (part.kind === "forces" || part.kind === "choice") {
              const option = part.kind === "choice"
                ? section.locator(".option").nth((part.answer(p) + 1) % part.options(p).length)
                : section.locator(".option").nth(Math.max(0, forceOptions(part, p).findIndex(item => !forceAnswer(part, p).includes(item.id))));
              if (!process.env.WRONG_ONLY || !(await option.locator("input").isChecked())) await option.click();
              if (!process.env.WRONG_ONLY) await shot(route, part.kind === "forces" ? "force-checklist" : "one-tap-choice");
              continue;
            }
            if (part.kind === "self") {
              await section.getByRole("button", { name: "Show the model", exact: true }).click();
              if (!process.env.WRONG_ONLY) await shot(route, "model");
              await section.getByRole("button", { name: "Not yet", exact: true }).click();
              continue;
            }
            if (process.env.CONTROLS_ONLY) continue;
            const refs = referenceInputs(part, p);
            const field = part.kind === "vector" ? part.fields[0] : part;
            const candidates = part.kind === "expr" ? [...(part.slips?.(p).map(([value]) => value) ?? []), `2*(${refs[0]})`, `-(${refs[0]})`]
              : "answer" in field && "unit" in field ? [
                ...(field.slips?.(p).map(([value]) => `${value} ${field.unit}`) ?? []),
                ...[2, -1, 0.5, 1.5].map(factor => `${factor * Number(refs[0].split(" ")[0])} ${field.unit}`),
              ] : ["kg"];
            const wrong = candidates.find(value => checkPart(part, [value, ...refs.slice(1)], p).verdict === "fail") ?? "???";
            for (const [component, value] of [wrong, ...refs.slice(1)].entries()) {
              await page.locator(`#in-${index}-${component}`).fill(value);
            }
          }
          if (process.env.CONTROLS_ONLY) return;
          await page.locator("#check").click();
          await shot(route, "wrong", true);
          if (process.env.WRONG_ONLY) return;
          await page.locator("#hint").click();
          await page.locator(".hint").first().scrollIntoViewIfNeeded();
          await shot(route, "hint");
          await page.locator("#give-up").click();
          await page.getByRole("button", { name: "Show solution", exact: true }).click();
          await shot(route, "solution", true);
          if (phone) {
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await shot(route, "bottom");
          }
        });
      }
    }
    if (!process.env.AUDIT_TWINS) await stage("#/p/sheet1/t03", "errors", async () => {
      const route = "#/p/sheet1/t03";
      await go(route);
      for (const [name, value] of [["unparseable", "???"], ["unverifiable", "sqrt(-1)*t"]]) {
        await page.locator("#in-0-0").fill(value);
        await page.locator("#check").click();
        const result = page.locator(name === "unparseable" ? '[data-state="unreadable"] .tw-result' : '[data-state="unverifiable"] .tw-result').first();
        await result.scrollIntoViewIfNeeded();
        await shot(route, name);
      }
    });
    if (phone) await stage("#/p/sheet1/t05", "keyboard", async () => {
      await go("#/p/sheet1/t05");
      await page.locator("input[id^=in-]").first().focus();
      await page.evaluate(() => {
        const vv = window.visualViewport!;
        Object.defineProperty(vv, "height", { configurable: true, value: innerHeight - 300 });
        vv.dispatchEvent(new Event("resize"));
      });
      await page.waitForSelector(".toolbar[data-kb]");
      await shot("#/p/sheet1/t05", "keyboard");
    });
    writeFileSync(`${out}/measurements-${process.env.EXTRA_ONLY ? "extra-" : process.env.CONTROLS_ONLY ? "controls-" : process.env.WRONG_ONLY ? "wrong-" : process.env.AUDIT_TWINS ? "fixed-" : ""}${size}.json`, JSON.stringify(measurements, null, 2));
    await context.close();
  }
} finally {
  await browser.close();
}
