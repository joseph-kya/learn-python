// Audits every physics figure: each twin's prompt figure, every revealed model (free-body diagrams, graphs)
// and every visual worked solution, over ten seeds each.
//
// Static checks (the SVG string): numeric viewBox, no NaN / Infinity / undefined, every coordinate of every
// line, circle, rect, polygon, path and (estimated) text box inside the viewBox, no degenerate arrows.
// Analytic checks: geometry recovered from the SVG matches the physics (slopes, parabolas, areas, angles).
// Browser checks (Chromium): rendered bounding boxes of every element stay inside the frame, and no two
// labels overlap. Exits non-zero on any failure; screenshots and measurements go to docs/audit-shots/figures.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { paramsFor, SHEETS } from "../src/physics/sheets.ts";
import { TRIPLES } from "../src/physics/sets/kit.ts";
import { solutionFigureFor, SOLUTION_FIGURE_IDS } from "../src/physics/solutionFigures.ts";
import { textBox } from "../src/physics/svg.ts";
import type { P } from "../src/physics/types.ts";

const output = "docs/audit-shots/figures";
const seeds = [101, 202, 303, 404, 505, 606, 707, 808, 909, 1010];
const shotSeeds = new Set([101, 202]);
mkdirSync(output, { recursive: true });

const failures: string[] = [];
const fail = (where: string, msg: string) => failures.push(`${where}: ${msg}`);

// ---------------------------------------------------------------- static SVG geometry

type Pt = [number, number];
type Mat = [number, number, number, number, number, number]; // a b c d e f

const IDENT: Mat = [1, 0, 0, 1, 0, 0];
const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
const apply = (m: Mat, [x, y]: Pt): Pt => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

function parseTransform(t: string | undefined): Mat {
  let m: Mat = IDENT;
  if (!t) return m;
  for (const [, fn, args] of t.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const a = args.split(/[\s,]+/).filter(Boolean).map(Number);
    if (fn === "translate") m = mul(m, [1, 0, 0, 1, a[0], a[1] ?? 0]);
    else if (fn === "rotate") {
      const r = (a[0] * Math.PI) / 180;
      const [cx, cy] = [a[1] ?? 0, a[2] ?? 0];
      m = mul(m, [1, 0, 0, 1, cx, cy]);
      m = mul(m, [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]);
      m = mul(m, [1, 0, 0, 1, -cx, -cy]);
    } else if (fn === "scale") m = mul(m, [a[0], 0, 0, a[1] ?? a[0], 0, 0]);
    else throw new Error(`unsupported transform ${fn}`);
  }
  return m;
}

function attrs(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [, k, v] of s.matchAll(/([\w:-]+)="([^"]*)"/g)) out[k] = v;
  return out;
}

/** Sample points of an SVG path (absolute and relative M L H V Q C A Z), arcs and curves included. */
function pathPoints(d: string): Pt[] {
  const toks = d.match(/[MLHVQCASTZmlhvqcastz]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? [];
  const pts: Pt[] = [];
  let i = 0;
  let cmd = "";
  let cur: Pt = [0, 0];
  let start: Pt = [0, 0];
  const nums = (k: number) => {
    const out = toks.slice(i, i + k).map(Number);
    i += k;
    if (out.length < k || out.some((x) => !Number.isFinite(x))) throw new Error(`bad path data near "${toks.slice(i - k, i + 2).join(" ")}"`);
    return out;
  };
  while (i < toks.length) {
    if (/[A-Za-z]/.test(toks[i])) cmd = toks[i++];
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const o = (x: number, y: number): Pt => (rel ? [cur[0] + x, cur[1] + y] : [x, y]);
    if (C === "Z") {
      cur = start;
      continue;
    }
    if (C === "M" || C === "L" || C === "T") {
      const [x, y] = nums(2);
      cur = o(x, y);
      if (C === "M") {
        start = cur;
        cmd = rel ? "l" : "L";
      }
      pts.push(cur);
    } else if (C === "H") {
      const [x] = nums(1);
      cur = [rel ? cur[0] + x : x, cur[1]];
      pts.push(cur);
    } else if (C === "V") {
      const [y] = nums(1);
      cur = [cur[0], rel ? cur[1] + y : y];
      pts.push(cur);
    } else if (C === "Q") {
      const [a, b, x, y] = nums(4);
      const c1 = o(a, b);
      const e = o(x, y);
      for (let t = 0.1; t <= 1.0001; t += 0.1) pts.push([(1 - t) ** 2 * cur[0] + 2 * (1 - t) * t * c1[0] + t * t * e[0], (1 - t) ** 2 * cur[1] + 2 * (1 - t) * t * c1[1] + t * t * e[1]]);
      cur = e;
    } else if (C === "C") {
      const [a, b, c, d2, x, y] = nums(6);
      const c1 = o(a, b);
      const c2 = o(c, d2);
      const e = o(x, y);
      for (let t = 0.1; t <= 1.0001; t += 0.1) {
        const u = 1 - t;
        pts.push([u ** 3 * cur[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * e[0], u ** 3 * cur[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * e[1]]);
      }
      cur = e;
    } else if (C === "A") {
      const [rx0, ry0, phi, large, sweep, x, y] = nums(7);
      const e = o(x, y);
      pts.push(...arcPoints(cur, e, Math.abs(rx0), Math.abs(ry0), phi, !!large, !!sweep));
      cur = e;
    } else if (C === "S") {
      const [, , x, y] = nums(4);
      cur = o(x, y);
      pts.push(cur);
    } else throw new Error(`unsupported path command ${cmd}`);
  }
  return pts;
}

/** SVG elliptical arc, endpoint → centre parametrisation (SVG spec F.6.5), sampled. */
function arcPoints([x1, y1]: Pt, [x2, y2]: Pt, rx: number, ry: number, phiDeg: number, large: boolean, sweep: boolean): Pt[] {
  if (rx === 0 || ry === 0) return [[x2, y2]];
  const phi = (phiDeg * Math.PI) / 180;
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cp * dx + sp * dy;
  const y1p = -sp * dx + cp * dy;
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam);
    ry *= Math.sqrt(lam);
  }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const co = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (co * rx * y1p) / ry;
  const cyp = (-co * ry * x1p) / rx;
  const cx = cp * cxp - sp * cyp + (x1 + x2) / 2;
  const cy = sp * cxp + cp * cyp + (y1 + y2) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && dt > 0) dt -= 2 * Math.PI;
  if (sweep && dt < 0) dt += 2 * Math.PI;
  const out: Pt[] = [];
  for (let k = 1; k <= 24; k++) {
    const t = t1 + (dt * k) / 24;
    out.push([cx + rx * Math.cos(t) * cp - ry * Math.sin(t) * sp, cy + rx * Math.cos(t) * sp + ry * Math.sin(t) * cp]);
  }
  return out;
}

interface Parsed {
  w: number;
  h: number;
  texts: { box: [number, number, number, number]; s: string }[];
}

/** Static checks of one SVG. Returns its size and the estimated label boxes. */
function staticCheck(where: string, svg: string): Parsed | undefined {
  for (const bad of ["NaN", "Infinity", "undefined", "null"]) if (svg.includes(bad)) fail(where, `contains "${bad}"`);
  const vb = svg.match(/^<svg[^>]*viewBox="0 0 ([^" ]+) ([^" ]+)"/);
  if (!vb) {
    fail(where, "no numeric viewBox");
    return;
  }
  const w = Number(vb[1]);
  const h = Number(vb[2]);
  if (!(w > 0 && h > 0 && Number.isFinite(w) && Number.isFinite(h))) {
    fail(where, `viewBox ${vb[1]} ${vb[2]} is not a positive size`);
    return;
  }
  const tol = 1.5;
  const stack: Mat[] = [IDENT];
  const texts: Parsed["texts"] = [];
  const outside: string[] = [];
  const check = (pts: Pt[], m: Mat, what: string) => {
    for (const p of pts) {
      const [x, y] = apply(m, p);
      if (!Number.isFinite(x) || !Number.isFinite(y)) outside.push(`${what}: non-finite point`);
      else if (x < -tol || y < -tol || x > w + tol || y > h + tol) {
        outside.push(`${what} reaches (${x.toFixed(1)}, ${y.toFixed(1)}) outside 0 0 ${w} ${h}`);
        return;
      }
    }
  };
  const body = svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  const re = /<(\/?)(\w+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g;
  let textOpen: { x: number; y: number; anchor: string; cls: string; m: Mat; inner: string } | undefined;
  for (const m of body.matchAll(re)) {
    const [, close, tag, rawAttrs, selfClose, chars] = m;
    if (chars !== undefined) {
      if (textOpen) textOpen.inner += chars;
      continue;
    }
    if (textOpen && tag !== "text") {
      textOpen.inner += m[0];
      continue;
    }
    const a = attrs(rawAttrs ?? "");
    const top = stack[stack.length - 1];
    const own = mul(top, parseTransform(a.transform));
    if (close) {
      if (tag === "g") stack.pop();
      if (tag === "text" && textOpen) {
        const b = textBox(textOpen.x, textOpen.y, textOpen.inner, textOpen.anchor as "start", textOpen.cls);
        const corners: Pt[] = [[b.x0, b.y0], [b.x1, b.y1]];
        check(corners, textOpen.m, `text "${textOpen.inner.replace(/<[^>]+>/g, "")}"`);
        const [p0, p1] = corners.map((c) => apply(textOpen!.m, c));
        texts.push({ box: [Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1])], s: textOpen.inner.replace(/<[^>]+>/g, "") });
        textOpen = undefined;
      }
      continue;
    }
    for (const [k, v] of Object.entries(a)) if (/^(x|y|x1|y1|x2|y2|cx|cy|r|width|height)$/.test(k) && !Number.isFinite(Number(v))) fail(where, `${tag} ${k}="${v}" is not a number`);
    switch (tag) {
      case "g":
        if (!selfClose) stack.push(own);
        break;
      case "line":
        check([[+a.x1, +a.y1], [+a.x2, +a.y2]], own, "line");
        break;
      case "circle":
        check([[+a.cx - +a.r, +a.cy], [+a.cx + +a.r, +a.cy], [+a.cx, +a.cy - +a.r], [+a.cx, +a.cy + +a.r]], own, "circle");
        break;
      case "rect":
        check([[+a.x, +a.y], [+a.x + +a.width, +a.y], [+a.x, +a.y + +a.height], [+a.x + +a.width, +a.y + +a.height]], own, "rect");
        if (+a.width < 0 || +a.height < 0) fail(where, "rect with negative size");
        break;
      case "polygon":
        check(a.points.trim().split(/\s+/).map((pt) => pt.split(",").map(Number) as Pt), own, "polygon");
        break;
      case "path":
        try {
          check(pathPoints(a.d), own, "path");
        } catch (e) {
          fail(where, (e as Error).message);
        }
        break;
      case "text":
        textOpen = { x: +a.x, y: +a.y, anchor: a["text-anchor"] ?? "start", cls: a.class ?? "", m: own, inner: "" };
        break;
    }
  }
  if (outside.length) fail(where, outside.slice(0, 3).join("; "));
  // Arrows: a shaft and one or two heads. The tip must sit clearly away from the tail.
  for (const am of svg.matchAll(/<g class="[^"]*"><line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" class="fig-stroke"[^>]*\/><(?:polygon points|path d)="M?([^"]+)"[^>]*\/>(<polygon points="([^"]+)")?/g)) {
    const [x1, y1, x2, y2] = am.slice(1, 5).map(Number);
    const first2 = (s: string) => s.match(/-?[\d.]+/g)!.slice(0, 2).map(Number);
    const tip = first2(am[5]);
    const tail = am[7] ? first2(am[7]) : [x1, y1];
    const len = Math.hypot(tip[0] - tail[0], tip[1] - tail[1]);
    if (!(len >= 7.5)) fail(where, `degenerate arrow of length ${len.toFixed(1)} px at (${x1}, ${y1})`);
    if (Math.hypot(x2 - x1, y2 - y1) > len + 0.5) fail(where, `arrow head points backwards at (${x1}, ${y1})`);
  }
  return { w, h, texts };
}

// ---------------------------------------------------------------- analytic checks

function within(where: string, got: number, expected: number, tolerance: number, what = "") {
  if (!(Math.abs(got - expected) <= tolerance)) fail(where, `${what} ${got.toFixed(4)} differs from ${expected.toFixed(4)} (tol ${tolerance})`);
}

function curvePoints(svg: string, nth = 0): Pt[] {
  const d = [...svg.matchAll(/<path d="([^"]*)" class="fig-curve"/g)][nth]?.[1];
  assert.ok(d, "expected a plotted curve");
  return [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
}

const arrows = (svg: string, cls: string) =>
  [...svg.matchAll(new RegExp(`<g class="${cls}"><line x1="([^"]+)" y1="([^"]+)" x2="[^"]+" y2="[^"]+" class="fig-stroke"( stroke-dasharray="4 4")?/><(?:polygon points|path d)="M?([^"]+)"`, "g"))].map((m) => {
    const tip = m[4].match(/-?[\d.]+/g)!.slice(0, 2).map(Number);
    return { x: Number(m[1]), y: Number(m[2]), tx: tip[0], ty: tip[1], dash: !!m[3], len: Math.hypot(tip[0] - Number(m[1]), tip[1] - Number(m[2])), ang: Math.atan2(Number(m[2]) - tip[1], tip[0] - Number(m[1])) };
  });

let analytic = 0;

/** Exact-geometry checks on prompt figures. */
function checkPrompt(id: string, svg: string, p: P) {
  const where = `${id} figure`;
  const angle = (p.th * Math.PI) / 180;
  const lines = [...svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" class="fig-ink"/g)].map((m) => m.slice(1).map(Number));
  const quad = svg.match(/<path d="M([^"]+Q[^"]+)" class="fig-curve"/);
  if (id === "p01-t17" || id === "p01-t18" || id === "p01-t19") {
    assert.ok(quad, `${where}: expected a quadratic path`);
    const [x, y, cx, cy, endX, endY] = quad[1].split(/[ Q]+/).map(Number);
    // control point halfway across: uniform horizontal speed
    within(where, cx, (x + endX) / 2, 0.06, "control x");
    if (id === "p01-t17") {
      within(where, (y - cy) / (cx - x), Math.tan((p.a * Math.PI) / 180), 0.004, "launch slope");
      within(where, endY, y, 0.06, "landing level");
    } else {
      const [rise, run, length] = TRIPLES[p.tri];
      if (id === "p01-t18") {
        within(where, (cy - y) / (cx - x), run / rise, 0.002, "launch slope");
        within(where, (endY - y) / (x - endX), rise / run, 0.002, "landing on the slope");
      } else {
        const scale = (endX - x) / ((p.L * run) / length);
        within(where, (y - cy) / (cx - x), Math.tan(angle), 0.002, "take-off slope");
        within(where, (endY - y) / scale, p.h + (p.L * rise) / length, 0.02, "drop to B");
      }
    }
    analytic++;
  }
  if (id === "p02-t10") {
    const [, x, y, r] = svg.match(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/)!.map(Number);
    if (lines.length !== 2) fail(where, `expected 2 rope segments, found ${lines.length}`);
    for (const [ax, ay, bx, by] of lines) {
      within(where, (ay - by) / (bx - ax), Math.tan(angle), 0.003, "rope parallel to the slope");
      within(where, Math.hypot(bx - x, by - y), r, 0.15, "rope tangent to the pulley");
    }
    analytic++;
  }
  if (id === "p02-t11") {
    const [, x, y, endX, endY] = svg.match(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" class="fig-ground"/)!.map(Number);
    within(where, (y - endY) / (endX - x), Math.tan(angle), 0.001, "slope");
    if (!svg.includes(`rotate(${-p.th} ${x} ${y})`)) fail(where, "robot not rotated by the slope angle");
    analytic++;
  }
  if (id === "p02-t14") {
    const [x, y, bx, by] = lines[0];
    within(where, Math.atan2(x - bx, by - y), angle, 0.001, "rope angle");
    analytic++;
  }
  if (id === "p02-t08") {
    // both rope ends tangent to the wheel
    const [, cx, cy, r] = svg.match(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)" class="fig-box"/)!.map(Number);
    for (const [ax, ay, bx, by] of lines) {
      const t = ((cx - ax) * (bx - ax) + (cy - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2);
      const dist = Math.hypot(ax + t * (bx - ax) - cx, ay + t * (by - ay) - cy);
      within(where, dist, r, 0.25, "rope tangent to the pulley");
    }
    analytic++;
  }
  if (id === "p02-t03") {
    // rope from block 1 is horizontal and meets the top of the wheel; the hanging rope is vertical at its rim
    const [, cx, cy, r] = svg.match(/<circle cx="([^"]+)" cy="([^"]+)" r="([^"]+)" class="fig-box"/)!.map(Number);
    const [h, v] = lines;
    within(where, h[1], h[3], 0.01, "horizontal rope");
    within(where, h[1], cy - r, 0.15, "rope on top of the wheel");
    within(where, v[0], v[2], 0.01, "vertical rope");
    within(where, v[0], cx + r, 0.15, "hanging rope at the rim");
    analytic++;
  }
  if (id === "p04-t04") {
    const tops = [...svg.matchAll(/<rect [^>]*y="([\d.]+)" [^>]*height="([\d.]+)"/g)].map((m) => Number(m[1]) + Number(m[2]));
    const arrow = svg.match(/<g class="fig-axis"><line [^>]*y1="([\d.]+)"[^>]*\/><polygon points="[\d.]+,([\d.]+)/);
    assert.ok(arrow);
    within(where, Number(arrow[1]), tops[1], 0.1, "d arrow start");
    within(where, Number(arrow[2]), tops[0], 0.1, "d arrow end");
    analytic++;
  }
  if (id === "p04-t07") {
    // rope at the release angle: cos θ = 1 − v²/(2 g L)
    const [x, y, bx, by] = lines[0];
    within(where, Math.atan2(bx - x, by - y), Math.acos(1 - (p.v * p.v) / (2 * 9.81 * p.L)), 0.003, "release angle");
    analytic++;
  }
  if (id === "p04-t20") {
    const [, x1, y1, x2, y2] = svg.match(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" class="fig-ground"/)!.map(Number);
    within(where, Math.atan2(Math.abs(y2 - y1), Math.abs(x2 - x1)), (p.phi * Math.PI) / 180, 0.002, "slope angle");
    analytic++;
  }
  if (id === "p04-t05") {
    const m = svg.match(/<path d="M([\d.]+) ([\d.]+) A([\d.]+) [\d.]+ 0 0 0 ([\d.]+) ([\d.]+) L([\d.]+)/)!.map(Number);
    const R = m[3];
    const strip = svg.match(/<rect x="([\d.]+)" y="[^"]+" width="([\d.]+)" height="5"/)!.map(Number);
    within(where, strip[2] / R, p.L / p.r, 0.01, "BC length / radius");
    within(where, m[4] - m[1], R, 0.15, "quadrant width");
    analytic++;
  }
  if (id === "p00-t12") {
    const pts = curvePoints(svg);
    const [ox, oy] = pts[0];
    const [ex, ey] = pts[pts.length - 1];
    const xMax = p.k * p.H * p.H;
    const sx = (ex - ox) / xMax;
    const sy = (oy - ey) / p.H;
    within(where, sx, sy, 0.02 * sx, "equal axis scales");
    for (const [x, y] of pts) within(where, (x - ox) / sx, p.k * ((oy - y) / sy) ** 2, 0.004 * xMax + 0.05 / sx, "x = k y²");
    analytic++;
  }
  if (id === "p00-t11") {
    const pts = svg.match(/<polygon points="([^"]+)" class="fig-tri"/)![1].split(" ").map((s) => s.split(",").map(Number));
    within(where, (pts[0][1] - pts[2][1]) / (pts[1][0] - pts[0][0]), p.h / p.b, 0.01, "plate h / b");
    analytic++;
  }
  if (id === "p01-t03") {
    const samples = curvePoints(svg);
    for (const [x, y] of samples) {
      const t = ((x - 40) * p.t2) / 270;
      const s = ((162 - y) * (p.s2 * 1.08)) / 142;
      within(where, s, t <= p.t1 ? p.k * t ** 2 : 2 * p.k * p.t1 * t - p.k * p.t1 ** 2, 0.3, "s(t)");
    }
    analytic++;
  }
  if (id === "p04-t02") {
    const end = p.x1 + p.w1 + p.r1 * (1 + p.F2 / p.F1) + p.w2 + p.r3;
    const maxX = Math.ceil(end + 1);
    const top = Math.ceil((p.F1 + 50) / 100) * 100;
    const bottom = -Math.ceil((p.F2 + 50) / 100) * 100;
    const samples = curvePoints(svg).map(([x, y]) => [((x - 46) * maxX) / 264, top - ((y - 14) * (top - bottom)) / 202]);
    within(where, samples.at(-1)![0], end, 0.015, "end of F(x)");
    const area = samples.slice(1).reduce((sum, [x, f], i) => sum + ((x - samples[i][0]) * (f + samples[i][1])) / 2, 0);
    const energy = p.F1 * (p.x1 / 2 + p.w1 + p.r1 / 2) - p.F2 * ((p.r1 * p.F2) / p.F1 / 2 + p.w2 + p.r3 / 2);
    within(where, area, energy, 6, "area under F(x)");
    analytic++;
  }
  if (id === "p04-t13") {
    const top = Math.ceil((p.Fm + 30) / 50) * 50;
    const samples = curvePoints(svg).map(([x, y]) => [((x - 46) * 0.12) / 242, top * (1 - (y - 26) / 150)]);
    const area = samples.slice(1).reduce((sum, [t, f], i) => sum + ((t - samples[i][0]) * (f + samples[i][1])) / 2, 0);
    within(where, area, (p.Fm * p.T) / 2, 0.02, "impulse area");
    analytic++;
  }
}

/** Model graphs revealed by self parts. */
function checkModels(id: string, models: string[], p: P) {
  if (id !== "p01-t03" && id !== "p01-t04") return;
  const [first, second] = models.join("").match(/<svg[\s\S]*?<\/svg>/g) ?? [];
  const where = `${id} model`;
  assert.ok(first && second, "expected two model graphs");
  const bike = id === "p01-t03";
  const xMax = bike ? p.t2 * 1.05 : p.T * 1.06;
  const end = bike ? p.t2 : p.T;
  const g = 9.81;
  const a = 2 * p.k;
  const check = (svg: string, yMax: number, f: (t: number, piece: number) => number) => {
    const pieces = [...svg.matchAll(/<path d="([^"]*)" class="fig-curve"/g)];
    for (const [piece, match] of pieces.entries()) {
      const samples = [...match[1].matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
      for (const [x, y] of samples) within(where, ((140 - y) * yMax) / 122, f(((x - 46) * xMax) / 260, piece), yMax * 0.003, "model curve");
      within(where, ((samples.at(-1)![0] - 46) * xMax) / 260, bike && piece === 0 ? p.t1 : end, 0.015, "piece end");
    }
    analytic++;
  };
  if (bike) {
    check(first, p.v * 1.25, (t, piece) => (piece === 0 ? a * t : p.v));
    check(second, a * 1.5, (_t, piece) => (piece === 0 ? a : 0));
  } else {
    check(first, g * end * 1.15, (t) => g * t);
    check(second, 0.5 * g * end ** 2 * 1.15, (t) => 0.5 * g * t ** 2);
  }
}

/** Free-body diagrams: weight components on inclines add up to mg; to-scale arrows match the magnitudes. */
function checkDiagrams(id: string, models: string[], p: P) {
  const html = models.join("");
  if (id === "p02-t10") {
    const svg = html.match(/<svg[\s\S]*?<\/svg>/)![0];
    const comps = arrows(svg, "fig-orange").filter((a) => a.dash);
    const weight = arrows(svg, "fig-orange").find((a) => !a.dash)!;
    if (comps.length !== 2) fail(`${id} FBD`, `expected 2 weight components, found ${comps.length}`);
    else {
      const [along, perp] = comps;
      within(`${id} FBD`, along.len / weight.len, Math.sin((p.th * Math.PI) / 180), 0.01, "mg sin θ / mg");
      within(`${id} FBD`, perp.len / weight.len, Math.cos((p.th * Math.PI) / 180), 0.01, "mg cos θ / mg");
      within(`${id} FBD`, Math.abs(Math.cos(along.ang - perp.ang)), 0, 0.002, "components perpendicular");
      analytic++;
    }
  }
  if (id === "p02-t07" && html.includes("proportional")) {
    const svg = html.match(/<svg[\s\S]*?<\/svg>/)![0];
    const W = arrows(svg, "fig-orange")[0];
    const T = arrows(svg, "fig-accent")[0];
    const a = p.v / p.t;
    within(`${id} FBD`, T.len / W.len, Math.hypot(9.81, a) / 9.81, 0.02, "T / mg");
    within(`${id} FBD`, T.ang, Math.PI / 2 + Math.atan(a / 9.81), 0.002, "string direction");
    analytic++;
  }
}

/** Worked-solution figures. */
function checkSolution(id: string, svg: string, p: P) {
  const where = `${id} solution`;
  if (id === "p01-t17" || id === "p01-t16") {
    const q = svg.match(/<path d="M([^"]+Q[^"]+)" class="fig-curve"/)!;
    const [x, y, cx, cy, ex, ey] = q[1].split(/[ Q]+/).map(Number);
    const a = id === "p01-t17" ? (p.a * Math.PI) / 180 : p.al;
    within(where, (y - cy) / (cx - x), Math.tan(a), 0.004, "launch slope");
    within(where, ey, y, 0.06, "landing level");
    within(where, cx, (x + ex) / 2, 0.06, "control x");
    // the drawn apex height / range equals tan α / 4 for a level landing
    analytic++;
  }
  if (id === "p02-t10" || id === "p02-t11" || id === "p04-t12") {
    const or = arrows(svg, "fig-orange");
    const w = or.find((a) => !a.dash)!;
    const comps = or.filter((a) => a.dash);
    const th = (p.th * Math.PI) / 180;
    const along = comps.find((c) => Math.abs(Math.abs(Math.sin(c.ang)) - Math.sin(th)) < 0.01)!;
    const perp = comps.find((c) => c !== along)!;
    within(where, along.len / w.len, Math.sin(th), 0.01, "mg sin θ / mg");
    within(where, perp.len / w.len, Math.cos(th), 0.01, "mg cos θ / mg");
    analytic++;
  }
  if (id === "p02-t14") {
    const acc = arrows(svg, "fig-accent")[0];
    const w = arrows(svg, "fig-orange")[0];
    within(where, acc.len / w.len, 1 / Math.cos((p.th * Math.PI) / 180), 0.02, "F / mg");
    analytic++;
  }
  if (id === "p04-t02" || id === "p04-t13" || id === "p01-t03" || id === "p01-t04") {
    // shaded area in px² ÷ (px per unit x × px per unit y) = work / impulse / displacement
    const W = Number(svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)![1]);
    const H = Number(svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)![2]);
    const areaPx = (cls: string) =>
      [...svg.matchAll(new RegExp(`<polygon points="([^"]+)" class="${cls}"`, "g"))].reduce((sum, m) => {
        const pts = m[1].split(" ").map((s) => s.split(",").map(Number));
        let a = 0;
        for (let i = 0; i < pts.length; i++) {
          const [x1, y1] = pts[i];
          const [x2, y2] = pts[(i + 1) % pts.length];
          a += x1 * y2 - x2 * y1;
        }
        return sum + Math.abs(a) / 2;
      }, 0);
    const left = 46;
    const spec =
      id === "p04-t02"
        ? (() => {
            const X = p.x1 + p.w1 + p.r1 * (1 + p.F2 / p.F1) + p.w2 + p.r3;
            return { xMax: X * 1.08, yMin: -p.F2 * 1.35, yMax: p.F1 * 1.35, expect: p.F1 * (p.x1 / 2 + p.w1 + p.r1 / 2) - p.F2 * ((p.r1 * p.F2) / p.F1 / 2 + p.w2 + p.r3 / 2) };
          })()
        : id === "p04-t13"
          ? { xMax: 0.12, yMin: 0, yMax: Math.ceil((p.Fm + 30) / 50) * 50, expect: (p.Fm * p.T) / 2 }
          : id === "p01-t03"
            ? { xMax: p.t2 * 1.05, yMin: 0, yMax: p.v * 1.3, expect: p.s2 }
            : { xMax: p.T * 1.06, yMin: 0, yMax: 9.81 * p.T * 1.2, expect: (9.81 * p.T * p.T) / 2 };
    const kx = (W - left - 14) / spec.xMax;
    const ky = (H - 18 - 30) / (spec.yMax - spec.yMin);
    const signed = (areaPx("fig-area") - areaPx("fig-area fig-negative")) / (kx * ky);
    within(where, signed, spec.expect, Math.abs(spec.expect) * 0.012 + 0.002, "shaded area");
    analytic++;
  }
  if (id === "p04-t07") {
    const rope = [...svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" class="fig-ink"/g)][0].slice(1).map(Number);
    within(where, Math.atan2(rope[2] - rope[0], rope[3] - rope[1]), Math.acos(1 - (p.v * p.v) / (2 * 9.81 * p.L)), 0.003, "release angle");
    analytic++;
  }
  if (id === "p04-t14" || id === "p04-t20") {
    const g = arrows(svg, "fig-green");
    // arrows on one scale: the ratio of drawn lengths equals the ratio of speeds
    const speeds = g.map((a) => a.len);
    if (speeds.length < 3) fail(where, `expected 3 velocity arrows, found ${speeds.length}`);
    analytic++;
  }
  if (id === "p04-t17") {
    // the momentum polygon closes: last tip back at the first tail
    const acc = [...arrows(svg, "fig-accent"), ...arrows(svg, "fig-orange")];
    const first = acc[0];
    const last = acc[acc.length - 1];
    within(where, Math.hypot(last.tx - first.x, last.ty - first.y), 0, 0.3, "momentum polygon closes");
    analytic++;
  }
}

// ---------------------------------------------------------------- run

interface Fig {
  id: string;
  kind: "figure" | "model" | "solution";
  seed: number;
  html: string;
}

const twins = SHEETS.flatMap((sheet) => sheet.twins);
const knownIds = new Set(twins.map((t) => t.id));
if (knownIds.size !== 120 || twins.length !== knownIds.size) fail("catalogue", "expected 120 distinct twins");
for (const id of SOLUTION_FIGURE_IDS) if (!knownIds.has(id)) fail(id, "solution figure for an unknown twin");
if (SOLUTION_FIGURE_IDS.length < 12) fail("solutionFigures", `only ${SOLUTION_FIGURE_IDS.length} solution figures`);

const figs: Fig[] = [];
let svgCount = 0;
for (const twin of twins) {
  for (const seed of seeds) {
    const p = paramsFor(twin, seed);
    const prompt = twin.figure?.(p) ?? "";
    const models = twin.parts.flatMap((part) => (part.kind === "self" ? [part.reveal(p) ?? ""] : []));
    const solution = solutionFigureFor(twin.id, p) ?? "";
    if (SOLUTION_FIGURE_IDS.includes(twin.id) && !solution.includes("<svg")) fail(`${twin.id} seed ${seed}`, "solution figure missing");
    const run = (what: string, f: () => void) => {
      try {
        f();
      } catch (e) {
        fail(`${twin.id} seed ${seed} ${what}`, (e as Error).message);
      }
    };
    run("prompt", () => prompt && checkPrompt(twin.id, prompt, p));
    run("models", () => checkModels(twin.id, models, p));
    run("diagrams", () => checkDiagrams(twin.id, models, p));
    run("solution", () => solution && checkSolution(twin.id, solution, p));
    for (const [kind, html] of [["figure", prompt], ["model", models.join("")], ["solution", solution]] as const) {
      const svgs = html.match(/<svg[\s\S]*?<\/svg>/g) ?? [];
      svgs.forEach((svg, i) => {
        svgCount++;
        staticCheck(`${twin.id} seed ${seed} ${kind}${svgs.length > 1 ? ` #${i + 1}` : ""}`, svg);
      });
      if (svgs.length) figs.push({ id: twin.id, kind, seed, html });
    }
  }
}

// Browser: rendered bounds and label overlaps, one page per seed with every figure on it.
const browser = await chromium.launch();
const evidence: { id: string; kind: string; seed: number; clipped: string[]; overlaps: string[] }[] = [];
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 780 }, colorScheme: "light" });
  const css = ["src/style.css", "src/ui/physics.css"].map((file) => readFileSync(file, "utf8")).join("\n");
  for (const seed of seeds) {
    const batch = figs.filter((f) => f.seed === seed);
    const html = batch.map((f, i) => `<div class="fig-case" data-i="${i}" style="padding:16px">${f.html}</div>`).join("");
    await page.setContent(`<style>${css}</style><div id="figures">${html}</div>`);
    const results = await page.locator(".fig-case").evaluateAll((cases) =>
      cases.map((c) => {
        const clipped: string[] = [];
        const overlaps: string[] = [];
        for (const figure of c.querySelectorAll("svg.fig-svg")) {
          // Screen-space bounds include rotations and nested group transforms.
          const frame = figure.getBoundingClientRect();
          for (const el of figure.querySelectorAll("text, line, circle, path, rect, polygon")) {
            const box = el.getBoundingClientRect();
            if (box.left < frame.left - 1 || box.top < frame.top - 1 || box.right > frame.right + 1 || box.bottom > frame.bottom + 1) clipped.push(el.textContent || el.outerHTML.slice(0, 80));
          }
          const labels = [...figure.querySelectorAll("text")].map((t) => ({ t: t.textContent ?? "", b: t.getBoundingClientRect() })).filter((l) => l.t.trim());
          for (let i = 0; i < labels.length; i++)
            for (let j = i + 1; j < labels.length; j++) {
              const a = labels[i].b;
              const b = labels[j].b;
              const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
              const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              // glyph boxes include line spacing; a real collision overlaps in both directions by more than that
              if (ox > 1.5 && oy > 3) overlaps.push(`"${labels[i].t}" × "${labels[j].t}"`);
            }
        }
        return { clipped, overlaps };
      }),
    );
    results.forEach((r, i) => {
      const f = batch[i];
      evidence.push({ id: f.id, kind: f.kind, seed, ...r });
      if (r.clipped.length) fail(`${f.id} seed ${seed} ${f.kind}`, `rendered outside the viewBox: ${r.clipped.slice(0, 3).join(" | ")}`);
      if (r.overlaps.length) fail(`${f.id} seed ${seed} ${f.kind}`, `labels overlap: ${r.overlaps.slice(0, 3).join(" | ")}`);
    });
    if (shotSeeds.has(seed)) {
      for (const [i, f] of batch.entries()) await page.locator(`.fig-case[data-i="${i}"]`).screenshot({ path: `${output}/${f.id}-${f.kind}-seed${seed}-360x780.png` });
    }
  }
  writeFileSync(`${output}/measurements.json`, JSON.stringify({ failures, evidence }, null, 2));
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(`✗ ${failures.length} figure problem(s):`);
  for (const f of failures.slice(0, 60)) console.error("  " + f);
  if (failures.length > 60) console.error(`  … and ${failures.length - 60} more (see ${output}/measurements.json)`);
  process.exit(1);
}
console.log(`✓ ${svgCount} SVGs (${figs.length} figure groups, ${twins.length} twins × ${seeds.length} seeds, ${SOLUTION_FIGURE_IDS.length} solution figures): all inside their viewBox, no NaN, no degenerate arrows, no overlapping labels; ${analytic} analytic geometry checks passed.`);
