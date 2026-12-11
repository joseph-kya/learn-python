import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { paramsFor, SHEETS } from "../src/physics/sheets.ts";
import { TRIPLES } from "../src/physics/sets/kit.ts";
import type { P } from "../src/physics/types.ts";

const output = "docs/audit-shots/figures";
const seeds = [101, 202, 303, 404];
mkdirSync(output, { recursive: true });

function points(svg: string): number[][] {
  const d = svg.match(/<path d="([^"]*)" class="fig-curve"/)?.[1];
  assert.ok(d, "expected a plotted curve");
  return [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
}

function within(got: number, expected: number, tolerance: number) {
  assert.ok(Math.abs(got - expected) <= tolerance, `${got} differs from ${expected}`);
}

// Recover dimensions from the actual SVG, including the endpoints of drawn arrows.
function checkGeometry(id: string, svg: string, p: P) {
  const lines = [...svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" class="fig-ink"/g)]
    .map(match => match.slice(1).map(Number));
  const angle = p.th * Math.PI / 180;
  if (id === "p01-t19" || id === "p01-t17" || id === "p01-t18") {
    const curve = svg.match(/<path d="M([^"]+Q[^"]+)" class="fig-curve"/);
    assert.ok(curve);
    const [x, y, cx, cy, endX, endY] = curve[1].split(/[ Q]+/).map(Number);
    within(cx, (x + endX) / 2, 0.01);
    if (id === "p01-t17") {
      within((y - cy) / (cx - x), Math.tan(p.a * Math.PI / 180), 0.001);
      within(endY, y, 0.01);
    } else {
      const [rise, run, length] = TRIPLES[p.tri];
      if (id === "p01-t18") {
        within((cy - y) / (cx - x), run / rise, 0.001);
        within((endY - y) / (x - endX), rise / run, 0.001);
      } else {
        const scale = (endX - x) / (p.L * run / length);
        within((y - cy) / (cx - x), Math.tan(angle), 0.001);
        within((endY - y) / scale, p.h + p.L * rise / length, 0.01);
      }
    }
  }
  if (id === "p02-t10") {
    const [, x, y, r] = svg.match(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/)!.map(Number);
    assert.equal(lines.length, 2);
    for (const [ax, ay, bx, by] of lines) {
      within((ay - by) / (bx - ax), Math.tan(angle), 0.003);
      within(Math.hypot(bx - x, by - y), r, 0.15);
    }
    within(Math.hypot(lines[0][2] - lines[1][2], lines[0][3] - lines[1][3]), 2 * r, 0.15);
  }
  if (id === "p02-t11") {
    const [, x, y, endX, endY] = svg.match(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" class="fig-ground"/)!.map(Number);
    within((y - endY) / (endX - x), Math.tan(angle), 0.001);
    assert.ok(svg.includes(`rotate(${-p.th} ${x} ${y})`));
  }
  if (id === "p02-t14") {
    const [x, y, bx, by] = lines[0];
    within(Math.atan2(x - bx, by - y), angle, 0.001);
    const radius = Number(svg.match(/ a([\d.]+) 14/)![1]);
    within(x - bx, radius, 0.1);
  }
  if (id === "p04-t04") {
    const tops = [...svg.matchAll(/<rect [^>]*y="([\d.]+)" [^>]*height="([\d.]+)"/g)].map(m => Number(m[1]) + Number(m[2]));
    const arrow = svg.match(/<g class="fig-axis"><line [^>]*y1="([\d.]+)"[^>]*\/><polygon points="[\d.]+,([\d.]+)/);
    assert.ok(arrow);
    within(Number(arrow[1]), tops[1], 0.1);
    within(Number(arrow[2]), tops[0], 0.1);
  }
}

function checkGraph(id: string, svg: string, p: P) {
  if (id === "p01-t03") {
    const samples = points(svg);
    for (const [x, y] of samples) {
      const t = (x - 40) * p.t2 / 270;
      const s = (162 - y) * (p.s2 * 1.08) / 142;
      within(s, t <= p.t1 ? p.k * t ** 2 : 2 * p.k * p.t1 * t - p.k * p.t1 ** 2, 0.3);
    }
    within((samples.at(-1)![0] - 40) * p.t2 / 270, p.t2, 0.01);
  }
  if (id === "p04-t02") {
    const end = p.x1 + p.w1 + p.r1 * (1 + p.F2 / p.F1) + p.w2 + p.r3;
    const maxX = Math.ceil(end + 1);
    const top = Math.ceil((p.F1 + 50) / 100) * 100;
    const bottom = -Math.ceil((p.F2 + 50) / 100) * 100;
    const samples = points(svg).map(([x, y]) => [(x - 46) * maxX / 264, top - (y - 14) * (top - bottom) / 202]);
    within(samples.at(-1)![0], end, 0.015);
    within(samples.at(-1)![1], 0, 0.4);
    const area = samples.slice(1).reduce((sum, [x, f], i) => sum + (x - samples[i][0]) * (f + samples[i][1]) / 2, 0);
    const energy = p.F1 * (p.x1 / 2 + p.w1 + p.r1 / 2) - p.F2 * (p.r1 * p.F2 / p.F1 / 2 + p.w2 + p.r3 / 2);
    within(area, energy, 6);
  }
  if (id === "p04-t13") {
    const top = Math.ceil((p.Fm + 30) / 50) * 50;
    const samples = points(svg).map(([x, y]) => [(x - 46) * 0.12 / 242, top * (1 - (y - 26) / 150)]);
    for (const [t, f] of samples) {
      const phase = (t - p.t0) / p.T;
      within(f, phase < 0 || phase > 1 ? 0 : p.Fm * Math.sin(Math.PI * phase) ** 2, 1.1);
    }
    const area = samples.slice(1).reduce((sum, [t, f], i) => sum + (t - samples[i][0]) * (f + samples[i][1]) / 2, 0);
    within(area, p.Fm * p.T / 2, 0.02);
  }
}

function checkModels(id: string, models: string[], p: P) {
  if (id !== "p01-t03" && id !== "p01-t04") return 0;
  const [first, second] = models.join("").match(/<svg[\s\S]*?<\/svg>/g) ?? [];
  assert.ok(first && second, "expected two model graphs");
  const bike = id === "p01-t03";
  const xMax = bike ? p.t2 * 1.05 : p.T * 1.06;
  const end = bike ? p.t2 : p.T;
  const g = 9.81;
  const a = 2 * p.k;
  const check = (svg: string, yMax: number, f: (t: number, piece: number) => number) => {
    const pieces = [...svg.matchAll(/<path d="([^"]*)" class="fig-curve"/g)];
    for (const [piece, match] of pieces.entries()) {
      const samples = points(match[0]);
      for (const [x, y] of samples) {
        const t = (x - 46) * xMax / 260;
        within((140 - y) * yMax / 122, f(t, piece), yMax * 0.003);
      }
      const expectedEnd = bike && piece === 0 ? p.t1 : end;
      within((samples.at(-1)![0] - 46) * xMax / 260, expectedEnd, 0.015);
    }
  };
  if (bike) {
    check(first, p.v * 1.25, (t, piece) => piece === 0 ? a * t : p.v);
    check(second, a * 1.5, (_t, piece) => piece === 0 ? a : 0);
    within(p.v * (p.t2 - p.t1 / 2), p.s2, 0.00001);
  } else {
    check(first, g * end * 1.15, t => g * t);
    check(second, 0.5 * g * end ** 2 * 1.15, t => 0.5 * g * t ** 2);
  }
  return 2;
}

const browser = await chromium.launch();
const evidence: { id: string; seed: number; p: P; count: number; clipped: string[] }[] = [];
let modelsChecked = 0;
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 780 }, colorScheme: "light" });
  const css = ["src/style.css", "src/ui/physics.css"].map(file => readFileSync(file, "utf8")).join("\n");
  for (const twin of SHEETS.flatMap(sheet => sheet.twins)) {
    for (const seed of seeds) {
      const p = paramsFor(twin, seed);
      const prompt = twin.figure?.(p) ?? "";
      if (prompt) {
        checkGraph(twin.id, prompt, p);
        checkGeometry(twin.id, prompt, p);
      }
      const models = twin.parts.flatMap(part => part.kind === "self" ? [part.reveal(p) ?? ""] : []);
      modelsChecked += checkModels(twin.id, models, p);
      const plots = [prompt, ...models].flatMap(html => html.match(/<svg[\s\S]*?<\/svg>/g) ?? []);
      if (!plots.length) continue;
      await page.setContent(`<style>${css}</style><div id="figures" style="padding:16px">${prompt}${models.join("")}</div>`);
      const clipped = await page.locator("svg.fig-svg").evaluateAll(figures => figures.flatMap(figure => {
        // Screen-space bounds include rotations and nested group transforms.
        const frame = figure.getBoundingClientRect();
        return [...figure.querySelectorAll("text, line, circle, path, rect, polygon")].flatMap(el => {
          const box = el.getBoundingClientRect();
          return box.left < frame.left - 1 || box.top < frame.top - 1 || box.right > frame.right + 1 || box.bottom > frame.bottom + 1
            ? [el.textContent || el.outerHTML] : [];
        });
      }));
      evidence.push({ id: twin.id, seed, p, count: plots.length, clipped });
      await page.locator("#figures").screenshot({ path: `${output}/${twin.id}-seed${seed}-360x780.png` });
    }
  }
  writeFileSync(`${output}/measurements.json`, JSON.stringify(evidence, null, 2));
  assert.ok(evidence.every(figure => !figure.clipped.length), "SVG elements extend outside the viewBox; see measurements.json");
  console.log(`Rendered ${evidence.length} figure-bearing twin/seed combinations. Checked ${12 + modelsChecked} analytic plots.`);
} finally {
  await browser.close();
}
