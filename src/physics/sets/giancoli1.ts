// Giancoli Practice G1: kinematics in one and two dimensions (Giancoli, Physics for Scientists & Engineers, Ch. 2–3).
// Original problems in the book's style, written for this course: every number is seeded, every answer computed.
import type { P, Twin } from "../types.ts";
import { arrow, circle, dot, hatch, line, path, poly, rect, svgFig, sym, text } from "../svg.ts";
import { ans, deg, distinct, f, g, hyp, n, rad, st, tx, u } from "./kit.ts";

export const CH2 = "Giancoli Ch. 2 · Kinematics in one dimension";
export const CH3 = "Giancoli Ch. 3 · Kinematics in two or three dimensions; vectors";

const r1 = (x: number) => x.toFixed(1);

// ---------------------------------------------------------------- shared graph helper (also used by G3 and G4)

export interface Graph {
  w?: number;
  h?: number;
  x: [number, number];
  y: [number, number];
  xTicks: number[];
  yTicks: number[];
  xLabel: string;
  yLabel: string;
  fmtX?: (v: number) => string;
  fmtY?: (v: number) => string;
  /** Polylines in data coordinates; `dots` marks their corners. */
  lines: { pts: [number, number][]; cls?: string; dash?: boolean; dots?: boolean }[];
  areas?: { pts: [number, number][]; cls: string }[];
  /** Horizontal reference lines (an energy level), labelled at the right end. */
  hlines?: { y: number; label: string }[];
  title: string;
}

/** A graph with axes, dashed grid, tick labels, shaded areas, curves and reference lines. */
export function graph(gs: Graph): string {
  const W = gs.w ?? 330;
  const H = gs.h ?? 200;
  const left = 46;
  const right = 18;
  const top = 18;
  const bottom = 28;
  const [x0, x1] = gs.x;
  const [y0, y1] = gs.y;
  const X = (x: number) => left + ((W - left - right) * (x - x0)) / (x1 - x0);
  const Y = (y: number) => top + ((H - top - bottom) * (y1 - y)) / (y1 - y0);
  const fx = gs.fmtX ?? ((v: number) => n(v, 3));
  const fy = gs.fmtY ?? ((v: number) => n(v, 3));
  const axisY = y0 <= 0 && y1 >= 0 ? Y(0) : Y(y0);
  let body = "";
  for (const a of gs.areas ?? []) body += poly(a.pts.map(([x, y]) => [X(x), Y(y)] as [number, number]), a.cls);
  let grid = "";
  for (const v of gs.yTicks) {
    if (Math.abs(Y(v) - axisY) > 0.5) grid += `M${r1(left)} ${r1(Y(v))}H${r1(X(x1))}`;
    body += line(left - 3, Y(v), left + 3, Y(v), "fig-axis-line");
    body += text(left - 6, Y(v) + 4, fy(v), "end", "fig-small");
  }
  for (const v of gs.xTicks) {
    if (Math.abs(X(v) - left) > 0.5) grid += `M${r1(X(v))} ${r1(Y(y0))}V${r1(Y(y1))}`;
    body += line(X(v), axisY - 3, X(v), axisY + 3, "fig-axis-line");
    body += text(X(v), axisY + 15, fx(v), "middle", "fig-small");
  }
  if (grid) body += path(grid, "fig-grid", true);
  body += arrow(left, axisY, W - 4, axisY, "fig-axis") + arrow(left, H - 6, left, 4, "fig-axis");
  body += text(W - 6, axisY - 7, gs.xLabel, "end", "fig-small") + text(left + 6, 12, gs.yLabel, "start", "fig-small");
  for (const hl of gs.hlines ?? []) {
    body += line(left, Y(hl.y), X(x1), Y(hl.y), "fig-orange", true);
    body += text(X(x1) - 2, Y(hl.y) - 5, hl.label, "end", "fig-label fig-orange");
  }
  for (const l of gs.lines) {
    body += path(l.pts.map(([x, y], i) => `${i ? "L" : "M"}${r1(X(x))} ${r1(Y(y))}`).join(" "), l.cls ?? "fig-curve", l.dash ?? false);
    if (l.dots) for (const [x, y] of l.pts) body += dot(X(x), Y(y), 2.8, "fig-fill fig-accent");
  }
  return svgFig(W, H, body, gs.title);
}

/** The corner list printed under a graph so the values never depend on reading pixels. */
export const corners = (head: string, pts: [number, number][], fx = (v: number) => n(v, 3), fy = (v: number) => n(v, 3)) =>
  `<p class="tw-note fig-coords"><strong>${head}</strong> ${pts.map(([x, y]) => `<span>(${fx(x)}, ${fy(y)})</span>`).join(", ")}</p>`;

// ---------------------------------------------------------------- 1 Crossing a river

const riverFig = (p: P) => {
  const top = 34;
  const bot = 164;
  const x0 = 96;
  const drift = Math.min(150, (130 * p.vc) / p.vb);
  const body =
    hatch(14, top, 306, top, -1) +
    hatch(14, bot, 306, bot, 1) +
    arrow(26, 76, 78, 76, "fig-axis") +
    arrow(26, 122, 78, 122, "fig-axis") +
    text(52, 70, sym("v", "c"), "middle", "fig-label") +
    arrow(x0, bot, x0, top + 2, "fig-accent") +
    text(x0 - 8, 104, sym("v", "b"), "end", "fig-label") +
    line(x0, bot, x0 + drift, top, "fig-grid", true) +
    dot(x0, bot, 4) +
    text(x0, bot + 18, "start", "middle", "fig-small") +
    arrow(284, 99, 284, top + 1, "fig-axis") +
    arrow(284, 99, 284, bot - 1, "fig-axis") +
    text(278, 103, `${f(p.D)} m`, "end", "fig-small");
  return svgFig(320, 190, body, `A river ${f(p.D)} m wide flowing to the right at ${f(p.vc, 1)} m/s; the boat starts on the near bank and heads across at ${f(p.vb, 1)} m/s relative to the water.`);
};

export const t01: Twin = {
  id: "g01-t01",
  sheet: 101,
  num: "1",
  title: "Crossing a Flowing River",
  skill: "relative velocity, heading vs. track",
  lecture: CH3,
  params: { D: { min: 60, max: 240, step: 10 }, vb: { min: 1.5, max: 5, step: 0.1 }, vc: { min: 0.5, max: 2.5, step: 0.1 } },
  valid: (p) => p.vb >= 1.3 * p.vc,
  prompt: (p) =>
    tx`A motorboat moves at $v_b$ = ${f(p.vb, 1)} m/s relative to the water. It crosses a straight river $D$ = ${f(p.D)} m wide whose water flows parallel to the banks at $v_c$ = ${f(p.vc, 1)} m/s everywhere. Take $x$ downstream and $y$ straight across.`,
  figure: riverFig,
  parts: [
    {
      kind: "number",
      label: "(a) The boat points straight across (perpendicular to the banks). How long does the crossing take?",
      unit: "s",
      answer: (p) => p.D / p.vb,
      slips: (p) => distinct(p.D / p.vb, [[p.D / hyp(p.vb, p.vc), "You divided by the speed over the ground. Only the across component, v_b, carries the boat from bank to bank."]]),
    },
    {
      kind: "number",
      label: "(b) With that heading, how far downstream of the starting point does it land?",
      unit: "m",
      answer: (p) => (p.vc * p.D) / p.vb,
      slips: (p) => distinct((p.vc * p.D) / p.vb, [[(p.vb * p.D) / p.vc, "Ratio upside down: drift / D = v_c / v_b, since both happen during the same crossing time."]]),
    },
    {
      kind: "number",
      label: "(c) To land directly opposite the start, at what angle upstream of the straight-across direction must the boat point?",
      unit: "deg",
      answer: (p) => deg(Math.asin(p.vc / p.vb)),
      slips: (p) => distinct(deg(Math.asin(p.vc / p.vb)), [[deg(Math.atan(p.vc / p.vb)), "That’s tan θ = v_c / v_b. The boat’s speed relative to the water is the hypotenuse of the velocity triangle, so sin θ = v_c / v_b."]]),
    },
    {
      kind: "number",
      label: "(d) With the heading of (c), how long does the crossing take?",
      unit: "s",
      answer: (p) => p.D / Math.sqrt(p.vb ** 2 - p.vc ** 2),
      slips: (p) =>
        distinct(p.D / Math.sqrt(p.vb ** 2 - p.vc ** 2), [
          [p.D / p.vb, "That’s the time of (a). Pointing upstream leaves only v_b cos θ across, so the crossing is slower."],
          [p.D / hyp(p.vb, p.vc), "The ground speed is √(v_b² − v_c²) here: the current cancels the boat’s upstream component."],
        ]),
    },
  ],
  hints: [
    () => tx`Velocities add as vectors: $\vec{v}_{boat/ground} = \vec{v}_{boat/water} + \vec{v}_{water/ground}$. Only the component across the river moves the boat from bank to bank.`,
    () => tx`Pointing straight across: across component $v_b$, downstream component $v_c$. Pointing upstream at angle $\theta$: across $v_b \cos\theta$, downstream $v_c - v_b \sin\theta$.`,
    () => tx`Set up, unsolved: (a) $t_1 = D / v_b$; (b) $x = v_c t_1$; (c) $v_c - v_b \sin\theta = 0$; (d) $t_2 = D / (v_b \cos\theta)$.`,
  ],
  steps: (p) => {
    const t1 = p.D / p.vb;
    const th = Math.asin(p.vc / p.vb);
    const vy = Math.sqrt(p.vb ** 2 - p.vc ** 2);
    return [
      ans(tx`(a) The across component is $v_b$: $t_1 = D / v_b$ = ${f(p.D)} / ${f(p.vb, 1)} s = ${u(t1, "s")}. (The current does not change it.)`, 0, t1),
      ans(tx`(b) Meanwhile the current carries it downstream: $x = v_c t_1$ = ${f(p.vc, 1)} × ${n(t1, 4)} m = ${u(p.vc * t1, "m")}.`, 1, p.vc * t1),
      ans(tx`(c) No net downstream velocity: $v_b \sin\theta = v_c$, $\theta$ = arcsin(${f(p.vc, 1)} / ${f(p.vb, 1)}) = ${u(deg(th), "deg")} upstream of straight across.`, 2, deg(th)),
      ans(tx`(d) Across component $v_b \cos\theta = \sqrt{v_b^2 - v_c^2}$ = ${u(vy, "m/s")}; $t_2 = D / (v_b \cos\theta)$ = ${u(p.D / vy, "s")}, longer than (a).`, 3, p.D / vy),
    ];
  },
  ranges: { 0: [10, 170], 1: [5, 300], 2: [5, 52], 3: [12, 260] },
};

// ---------------------------------------------------------------- 2 Launch from a cliff

const cliff = (p: P) => {
  const a = rad(p.al);
  const vx = p.v0 * Math.cos(a);
  const vy0 = p.v0 * Math.sin(a);
  const T = (vy0 + Math.sqrt(vy0 ** 2 + 2 * g * p.H)) / g;
  const vyT = vy0 - g * T;
  return { vx, vy0, T, R: vx * T, vimp: Math.sqrt(p.v0 ** 2 + 2 * g * p.H), below: deg(Math.atan2(-vyT, vx)), rise: vy0 ** 2 / (2 * g) };
};

const cliffFig = (p: P) => {
  const c = cliff(p);
  const ground = 176;
  const ox = 58;
  const k = Math.min(230 / c.R, 140 / (p.H + c.rise));
  const oy = ground - p.H * k;
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (c.T * i) / 40;
    pts.push(`${i ? "L" : "M"}${r1(ox + c.vx * t * k)} ${r1(oy - (c.vy0 * t - (g * t * t) / 2) * k)}`);
  }
  const a = rad(p.al);
  const body =
    rect(8, oy, ox - 8, ground - oy, "fig-support") +
    line(8, oy, ox, oy, "fig-ground") +
    line(ox, oy, ox, ground, "fig-ground") +
    hatch(ox, ground, 312, ground, 1) +
    path(pts.join(" "), "fig-curve", true) +
    arrow(ox, oy, ox + 50 * Math.cos(a), oy - 50 * Math.sin(a), "fig-green") +
    text(ox + 50 * Math.cos(a) + 4, oy - 50 * Math.sin(a) - 6, sym("v", "0"), "start", "fig-label") +
    path(`M${r1(ox + 26)} ${r1(oy)} A26 26 0 0 0 ${r1(ox + 26 * Math.cos(a))} ${r1(oy - 26 * Math.sin(a))}`, "fig-axis-line") +
    text(ox + 30, oy + 14, `${f(p.al)}°`, "start", "fig-small") +
    arrow(22, (oy + ground) / 2, 22, oy + 1, "fig-axis") +
    arrow(22, (oy + ground) / 2, 22, ground - 1, "fig-axis") +
    text(28, (oy + ground) / 2 + 4, `${f(p.H)} m`, "start", "fig-small") +
    dot(ox + c.R * k, ground, 3.5, "fig-fill fig-accent");
  return svgFig(320, 196, body, `A stone launched at ${f(p.v0, 1)} m/s, ${f(p.al)}° above the horizontal, from the top of a ${f(p.H)} m cliff onto level ground.`);
};

export const t02: Twin = {
  id: "g01-t02",
  sheet: 101,
  num: "2",
  title: "Launched from a Cliff",
  skill: "projectile from a height, impact speed and angle",
  lecture: CH3,
  usesG: true,
  params: { H: { min: 15, max: 60, step: 1 }, v0: { min: 12, max: 30, step: 0.5 }, al: { min: 20, max: 55, step: 1 } },
  prompt: (p) =>
    tx`From the top of a vertical cliff $H$ = ${f(p.H)} m above level ground, a stone is launched at $v_0$ = ${f(p.v0, 1)} m/s, ${f(p.al)}° above the horizontal. Ignore air resistance. Take $y$ up, with the origin at the launch point.`,
  figure: cliffFig,
  parts: [
    {
      kind: "number",
      label: "(a) How long is the stone in the air?",
      unit: "s",
      answer: (p) => cliff(p).T,
      slips: (p) =>
        distinct(cliff(p).T, [
          [(2 * cliff(p).vy0) / g, "That’s when it is back at the launch height. It still has the whole cliff height to fall."],
          [Math.sqrt((2 * p.H) / g), "That ignores the upward launch component v₀ sin α."],
        ]),
    },
    {
      kind: "number",
      label: "(b) How far from the foot of the cliff does it land?",
      unit: "m",
      answer: (p) => cliff(p).R,
      slips: (p) =>
        distinct(cliff(p).R, [
          [(p.v0 ** 2 * Math.sin(2 * rad(p.al))) / g, "v₀² sin 2α / g is the range on level ground. The landing point is H lower, so the flight lasts longer."],
          [cliff(p).vy0 * cliff(p).T, "Horizontal distance uses the horizontal component v₀ cos α, not v₀ sin α."],
        ]),
    },
    {
      kind: "number",
      label: "(c) With what speed does it hit the ground?",
      unit: "m/s",
      signless: true,
      answer: (p) => cliff(p).vimp,
      slips: (p) =>
        distinct(cliff(p).vimp, [
          [p.v0, "The speed only returns to v₀ at the launch height; the further drop H adds speed."],
          [Math.sqrt(p.v0 ** 2 + g * p.H), "Energy per unit mass: ½v² = ½v₀² + gH, so v² = v₀² + 2gH."],
        ]),
    },
    {
      kind: "number",
      label: "(d) At what angle below the horizontal does it hit the ground?",
      unit: "deg",
      answer: (p) => cliff(p).below,
      slips: (p) =>
        distinct(cliff(p).below, [
          [p.al, "It would land at the launch angle only on level ground. Here it drops further, so it lands more steeply."],
          [90 - cliff(p).below, "That’s measured from the vertical. Use tan θ = |v_y| / v_x for the angle below the horizontal."],
        ]),
    },
  ],
  hints: [
    () => tx`Horizontal and vertical motions are independent: $v_x$ stays $v_0 \cos\alpha$, while $y$ changes with constant acceleration $-g$.`,
    () => tx`With the origin at the launch point, the ground is at $y = -H$. The impact velocity has components $v_x$ and $v_y = v_0 \sin\alpha - g t$.`,
    () => tx`Set up, unsolved: $-H = v_0 \sin\alpha * t - \frac{1}{2} g t^2$ (take the positive root); $x = v_0 \cos\alpha * t$; $v = \sqrt{v_x^2 + v_y^2}$; $\tan\theta = |v_y| / v_x$.`,
  ],
  steps: (p) => {
    const c = cliff(p);
    const vyT = c.vy0 - g * c.T;
    return [
      st(tx`Components: $v_x$ = ${f(p.v0, 1)} cos ${f(p.al)}° = ${u(c.vx, "m/s", 4)}, $v_{0y}$ = ${f(p.v0, 1)} sin ${f(p.al)}° = ${u(c.vy0, "m/s", 4)}.`),
      ans(tx`(a) $\frac{1}{2} g t^2 - v_{0y} t - H = 0$ gives $t = (v_{0y} + \sqrt{v_{0y}^2 + 2 g H}) / g$ = ${u(c.T, "s")} (the other root is negative).`, 0, c.T),
      ans(tx`(b) $x = v_x t$ = ${n(c.vx, 4)} × ${n(c.T, 4)} m = ${u(c.R, "m")}.`, 1, c.R),
      ans(tx`(c) $v_y = v_{0y} - g t$ = ${u(vyT, "m/s", 4)}; $v = \sqrt{v_x^2 + v_y^2}$ = ${u(c.vimp, "m/s")} (the same as $\sqrt{v_0^2 + 2 g H}$).`, 2, c.vimp),
      ans(tx`(d) $\tan\theta = |v_y| / v_x$ = ${n(-vyT, 4)} / ${n(c.vx, 4)}, so $\theta$ = ${u(c.below, "deg")} below the horizontal.`, 3, c.below),
    ];
  },
  ranges: { 0: [1.5, 9], 1: [10, 200], 2: [18, 45], 3: [25, 85] },
};

// ---------------------------------------------------------------- 3 Station to station

const metro = (p: P) => {
  const v = p.a1 * p.t1;
  const d1 = 0.5 * p.a1 * p.t1 ** 2;
  const d2 = v * p.t2;
  const t3 = v / p.a2;
  const d3 = v ** 2 / (2 * p.a2);
  const D = d1 + d2 + d3;
  const T = p.t1 + p.t2 + t3;
  return { v, d1, d2, t3, d3, D, T, avg: D / T };
};

const metroFig = (p: P) => {
  const m = metro(p);
  const x0 = 24;
  const x3 = 296;
  const k = (x3 - x0) / m.D;
  const xa = x0 + m.d1 * k;
  const xb = xa + m.d2 * k;
  const y = 96;
  const seg = (a: number, b: number, label: string) =>
    path(`M${r1(a + 2)} ${y - 26}V${y - 32}H${r1(b - 2)}V${y - 26}`, "fig-axis-line") + text((a + b) / 2, y - 38, label, "middle", "fig-small");
  const body =
    line(x0, y, x3, y, "fig-ink") +
    rect(x0 - 10, y + 2, 20, 26, "fig-support") +
    rect(x3 - 10, y + 2, 20, 26, "fig-support") +
    text(x0, y + 44, "A", "middle", "fig-label") +
    text(x3, y + 44, "B", "middle", "fig-label") +
    line(xa, y - 6, xa, y + 6, "fig-axis-line") +
    line(xb, y - 6, xb, y + 6, "fig-axis-line") +
    seg(x0, xa, "speeds up") +
    seg(xa, xb, "constant speed") +
    seg(xb, x3, "brakes") +
    rect(x0 + 2, y - 14, 30, 12, "fig-box");
  return svgFig(320, 150, body, "A metro train runs from station A to station B: it speeds up, runs at constant speed, then brakes to a stop.");
};

export const t03: Twin = {
  id: "g01-t03",
  sheet: 101,
  num: "3",
  title: "Station to Station",
  skill: "multi-stage constant acceleration, average velocity",
  lecture: CH2,
  params: { a1: { min: 0.8, max: 1.6, step: 0.05 }, t1: { min: 12, max: 30, step: 1 }, t2: { min: 20, max: 90, step: 5 }, a2: { min: 1, max: 2, step: 0.05 } },
  valid: (p) => p.a1 * p.t1 >= 12 && p.a1 * p.t1 <= 30,
  prompt: (p) =>
    tx`A metro train leaves station A from rest with constant acceleration ${u(p.a1, "m/s^2")} for ${f(p.t1)} s. It then runs at constant speed for ${f(p.t2)} s and finally brakes with a constant deceleration of ${u(p.a2, "m/s^2")}, stopping exactly at station B. The track is straight.`,
  figure: metroFig,
  parts: [
    { kind: "number", label: "(a) What is the train’s constant cruising speed?", unit: "m/s", answer: (p) => metro(p).v, slips: (p) => distinct(metro(p).v, [[0.5 * p.a1 * p.t1 ** 2, "That’s the distance covered while speeding up; the speed is v = a₁t₁."]]) },
    {
      kind: "number",
      label: "(b) How far apart are the two stations?",
      unit: "m",
      answer: (p) => metro(p).D,
      slips: (p) =>
        distinct(metro(p).D, [
          [metro(p).d1 + metro(p).d2, "The braking stage covers distance too: v² / (2a₂)."],
          [metro(p).v * (p.t1 + p.t2 + metro(p).t3), "During speeding up and braking the train is slower than v: those stages cover only ½ v t each."],
        ]),
    },
    { kind: "number", label: "(c) How long does the trip take?", unit: "s", answer: (p) => metro(p).T, slips: (p) => distinct(metro(p).T, [[p.t1 + p.t2, "Add the braking time v / a₂."]]) },
    {
      kind: "number",
      label: "(d) What is the train’s average velocity between the stations?",
      unit: "m/s",
      answer: (p) => metro(p).avg,
      slips: (p) =>
        distinct(metro(p).avg, [
          [metro(p).v / 2, "(0 + v)/2 is the average only for a single stage of constant acceleration. Use total displacement ÷ total time."],
          [(2 * metro(p).v) / 3, "Averaging the three stage averages ignores how long each stage lasts. Use total displacement ÷ total time."],
        ]),
    },
  ],
  hints: [
    () => tx`Treat each stage with constant acceleration on its own; the end of one stage is the start of the next. Average velocity is total displacement over total time.`,
    () => tx`Stage 1 starts from rest; stage 2 has $a = 0$; stage 3 ends at rest. The speed at the end of stage 1 is the cruising speed.`,
    () => tx`Set up, unsolved: $v = a_1 t_1$; $d_1 = \frac{1}{2} a_1 t_1^2$, $d_2 = v t_2$, $0 = v^2 - 2 a_2 d_3$, $0 = v - a_2 t_3$; $\bar{v} = (d_1 + d_2 + d_3)/(t_1 + t_2 + t_3)$.`,
  ],
  steps: (p) => {
    const m = metro(p);
    return [
      ans(tx`(a) $v = a_1 t_1$ = ${n(p.a1)} × ${f(p.t1)} m/s = ${u(m.v, "m/s")}.`, 0, m.v),
      st(tx`Stage distances: $d_1 = \frac{1}{2} a_1 t_1^2$ = ${u(m.d1, "m", 4)}, $d_2 = v t_2$ = ${u(m.d2, "m", 4)}, $d_3 = v^2 / (2 a_2)$ = ${u(m.d3, "m", 4)}.`),
      ans(tx`(b) $D = d_1 + d_2 + d_3$ = ${u(m.D, "m", 4)}.`, 1, m.D),
      ans(tx`(c) Braking time $t_3 = v / a_2$ = ${u(m.t3, "s", 4)}; total $T$ = ${f(p.t1)} + ${f(p.t2)} + ${n(m.t3, 4)} s = ${u(m.T, "s", 4)}.`, 2, m.T),
      ans(tx`(d) $\bar{v} = D / T$ = ${n(m.D, 4)} / ${n(m.T, 4)} m/s = ${u(m.avg, "m/s")}, towards B.`, 3, m.avg),
    ];
  },
  ranges: { 0: [12, 30], 1: [300, 4000], 2: [40, 160], 3: [6, 30] },
};

// ---------------------------------------------------------------- 4 The speeder and the patrol car

const chase = (p: P) => {
  const vs = p.vk / 3.6;
  const tau = (vs + Math.sqrt(vs ** 2 + 2 * p.a * vs * p.td)) / p.a;
  const T = p.td + tau;
  return { vs, tau, T, d: vs * T, vp: p.a * tau };
};

const chaseFig = (p: P) => {
  const y = 112;
  const body =
    hatch(14, y + 14, 306, y + 14, 1) +
    rect(40, y - 8, 34, 18, "fig-box") +
    text(57, y - 16, "speeder", "middle", "fig-small") +
    arrow(78, y + 1, 128, y + 1, "fig-accent") +
    text(103, y - 8, `${f(p.vk)} km/h`, "middle", "fig-small") +
    rect(40, y - 44, 34, 18, "fig-support") +
    text(57, y - 52, "patrol car (at rest)", "start", "fig-small") +
    line(57, y - 24, 57, y - 10, "fig-grid", true) +
    text(176, y - 28, `starts after ${f(p.td, 1)} s`, "start", "fig-small") +
    arrow(80, y - 35, 160, y - 35, "fig-orange") +
    text(166, y - 40, sym("a"), "start", "fig-label");
  return svgFig(320, 140, body, `A speeder at ${f(p.vk)} km/h passes a patrol car at rest; the patrol car starts ${f(p.td, 1)} s later with constant acceleration.`);
};

export const t04: Twin = {
  id: "g01-t04",
  sheet: 101,
  num: "4",
  title: "The Speeder and the Patrol Car",
  skill: "catching up, reaction delay",
  lecture: CH2,
  params: { vk: { min: 70, max: 120, step: 5 }, a: { min: 3, max: 6, step: 0.1 }, td: { min: 1, max: 3, step: 0.5 } },
  valid: (p) => chase(p).vp <= 75,
  prompt: (p) =>
    tx`A car speeding at a constant ${f(p.vk)} km/h passes a patrol car parked at the roadside. ${f(p.td, 1)} s after the car passes, the patrol car sets off from rest with a constant acceleration of ${u(p.a, "m/s^2")} along the same straight road. Measure time from the moment the speeder passes.`,
  figure: chaseFig,
  parts: [
    {
      kind: "number",
      label: "(a) When does the patrol car draw level with the speeder?",
      unit: "s",
      answer: (p) => chase(p).T,
      slips: (p) =>
        distinct(chase(p).T, [
          [(2 * chase(p).vs) / p.a, "That leaves out the reaction delay: the patrol car accelerates only for t − t_d."],
          [(2 * chase(p).vs) / p.a + p.td, "Adding the delay afterwards is not enough: during the delay the speeder pulls further ahead."],
        ]),
    },
    { kind: "number", label: "(b) How far from the parking spot does that happen?", unit: "m", answer: (p) => chase(p).d, slips: (p) => distinct(chase(p).d, [[0.5 * p.a * chase(p).T ** 2, "The patrol car accelerates only after the delay: x = ½a(t − t_d)²."]]) },
    { kind: "number", label: "(c) How fast is the patrol car going at that moment?", unit: "m/s", answer: (p) => chase(p).vp, slips: (p) => distinct(chase(p).vp, [[2 * chase(p).vs, "v = 2v_s holds only without a delay; with the delay it must be faster."]]) },
  ],
  hints: [
    () => tx`They meet when both have the same position at the same time. Write $x(t)$ for each car with the same origin (the parking spot) and the same clock.`,
    () => tx`Speeder: constant velocity from $t = 0$. Patrol car: at rest until $t_d$, then constant acceleration, so its clock for the motion is $t - t_d$. Convert km/h to m/s first.`,
    () => tx`Set up, unsolved: $v_s t = \frac{1}{2} a (t - t_d)^2$ with $t > t_d$; then $x = v_s t$ and $v_p = a (t - t_d)$.`,
  ],
  steps: (p) => {
    const c = chase(p);
    return [
      st(tx`$v_s$ = ${f(p.vk)} / 3.6 m/s = ${u(c.vs, "m/s", 4)}. Let $\tau = t - t_d$: $\frac{1}{2} a \tau^2 - v_s \tau - v_s t_d = 0$.`),
      ans(tx`(a) $\tau = (v_s + \sqrt{v_s^2 + 2 a v_s t_d}) / a$ = ${u(c.tau, "s", 4)}, so $t = t_d + \tau$ = ${u(c.T, "s")}.`, 0, c.T),
      ans(tx`(b) $x = v_s t$ = ${n(c.vs, 4)} × ${n(c.T, 4)} m = ${u(c.d, "m")}.`, 1, c.d),
      ans(tx`(c) $v_p = a \tau$ = ${n(p.a)} × ${n(c.tau, 4)} m/s = ${u(c.vp, "m/s")} (${u(c.vp * 3.6, "km/h")}).`, 2, c.vp),
    ];
  },
  ranges: { 0: [5, 60], 1: [100, 1500], 2: [35, 75] },
};

// ---------------------------------------------------------------- 5 Reading a velocity graph

const vg = (p: P) => {
  const t2 = p.t1 + p.w;
  const t3 = t2 + p.r;
  const a1 = (p.vA - p.v0) / p.t1;
  const a3 = (p.vB - p.vA) / p.r;
  const tz = t2 + (p.r * p.vA) / (p.vA - p.vB);
  const A1 = ((p.v0 + p.vA) / 2) * p.t1;
  const A2 = p.vA * p.w;
  const Apos = (p.vA * (tz - t2)) / 2;
  const Aneg = (-p.vB * (t3 - tz)) / 2;
  return { t2, t3, a1, a3, tz, A1, A2, Apos, Aneg, disp: A1 + A2 + Apos - Aneg, dist: A1 + A2 + Apos + Aneg };
};

const vgFig = (p: P) => {
  const v = vg(p);
  const pts: [number, number][] = [[0, p.v0], [p.t1, p.vA], [v.t2, p.vA], [v.t3, p.vB]];
  const xs: number[] = [];
  for (let t = 0; t <= Math.ceil(v.t3); t++) xs.push(t);
  const ys: number[] = [];
  for (let y = -8; y <= 16; y += 2) if (y >= p.vB - 1 && y <= p.vA + 1) ys.push(y);
  return (
    graph({
      w: 340,
      h: 220,
      x: [0, Math.ceil(v.t3) + 1],
      y: [p.vB - 2, p.vA + 2],
      xTicks: xs.filter((t) => t % 2 === 0 || v.t3 <= 10),
      yTicks: ys,
      xLabel: "t (s)",
      yLabel: "v (m/s)",
      areas: [
        { pts: [[0, 0], [0, p.v0], [p.t1, p.vA], [v.t2, p.vA], [v.tz, 0]], cls: "fig-area" },
        { pts: [[v.tz, 0], [v.t3, p.vB], [v.t3, 0]], cls: "fig-area fig-negative" },
      ],
      lines: [{ pts, dots: true }],
      title: "Velocity against time: straight segments between the marked points.",
    }) + corners("Points (s, m/s)", pts)
  );
};

export const t05: Twin = {
  id: "g01-t05",
  sheet: 101,
  num: "5",
  title: "Reading a Velocity Graph",
  skill: "slope = acceleration, signed area = displacement",
  lecture: CH2,
  params: {
    v0: { pick: [0, 2, 4] },
    vA: { min: 8, max: 16, step: 2 },
    vB: { min: -8, max: -2, step: 2 },
    t1: { min: 2, max: 5, step: 1 },
    w: { min: 2, max: 5, step: 1 },
    r: { min: 3, max: 8, step: 1 },
  },
  valid: (p) => p.vA >= p.v0 + 4,
  prompt: (p) =>
    tx`A cart moves along a straight track; its velocity $v_x(t)$ is shown in the graph, made of straight segments between the marked points. It starts at $t$ = 0 and the graph ends at $t$ = ${f(vg(p).t3)} s.`,
  figure: vgFig,
  parts: [
    { kind: "number", label: (p) => tx`(a) The acceleration between $t$ = 0 and $t$ = ${f(p.t1)} s.`, unit: "m/s^2", answer: (p) => vg(p).a1 },
    {
      kind: "number",
      label: (p) => tx`(b) The acceleration between $t$ = ${f(vg(p).t2)} s and $t$ = ${f(vg(p).t3)} s.`,
      unit: "m/s^2",
      answer: (p) => vg(p).a3,
      slips: (p) => distinct(vg(p).a3, [[-p.vA / p.r, "Use the full change of velocity on the segment, from v_A down to the negative final value v_B."]]),
    },
    {
      kind: "number",
      label: (p) => tx`(c) The cart’s displacement from $t$ = 0 to $t$ = ${f(vg(p).t3)} s.`,
      unit: "m",
      answer: (p) => vg(p).disp,
      slips: (p) => distinct(vg(p).disp, [[vg(p).dist, "That’s the distance. For displacement the area below the t axis (moving backwards) counts negative."]]),
    },
    {
      kind: "number",
      label: (p) => tx`(d) The total distance it travels in the same time.`,
      unit: "m",
      answer: (p) => vg(p).dist,
      slips: (p) => distinct(vg(p).dist, [[vg(p).disp, "That’s the displacement. Distance adds the size of every area, also the part below the axis."]]),
    },
  ],
  hints: [
    () => tx`On a $v$–$t$ graph the slope is the acceleration and the signed area between the graph and the $t$ axis is the displacement.`,
    () => tx`Find where the last segment crosses $v = 0$: before it the cart moves forwards, after it backwards. Split the area there into triangles, a rectangle and a trapezoid.`,
    () => tx`Set up, unsolved: $a = \Delta v / \Delta t$ on each segment; $\Delta x$ = (area above the axis) − (area below); distance = (area above) + (area below).`,
  ],
  steps: (p) => {
    const v = vg(p);
    return [
      ans(tx`(a) $a_1 = (${f(p.vA)} - ${f(p.v0)}) / ${f(p.t1)}$ m/s² = ${u(v.a1, "m/s^2")}.`, 0, v.a1),
      ans(tx`(b) $a_3 = (${f(p.vB)} - ${f(p.vA)}) / ${f(p.r)}$ m/s² = ${u(v.a3, "m/s^2")}.`, 1, v.a3),
      st(tx`The last segment crosses zero at $t = ${f(v.t2)} + ${f(p.r)} * ${f(p.vA)} / ${f(p.vA - p.vB)}$ = ${u(v.tz, "s", 4)}. Areas: trapezoid ${u(v.A1, "m", 4)}, rectangle ${u(v.A2, "m", 4)}, triangle above ${u(v.Apos, "m", 4)}, triangle below ${u(v.Aneg, "m", 4)}.`),
      ans(tx`(c) $\Delta x$ = ${n(v.A1, 4)} + ${n(v.A2, 4)} + ${n(v.Apos, 4)} − ${n(v.Aneg, 4)} m = ${u(v.disp, "m", 4)}.`, 2, v.disp),
      ans(tx`(d) Distance = ${n(v.A1, 4)} + ${n(v.A2, 4)} + ${n(v.Apos, 4)} + ${n(v.Aneg, 4)} m = ${u(v.dist, "m", 4)}.`, 3, v.dist),
    ];
  },
  ranges: { 0: [0.5, 8], 1: [0.8, 8], 2: [20, 250], 3: [20, 260] },
};

// ---------------------------------------------------------------- 6 Over the wall

const wall = (p: P) => {
  const a = rad(p.al);
  const c = Math.cos(a);
  const tw = p.d / (p.v0 * c);
  const yw = p.d * Math.tan(a) - (g * p.d ** 2) / (2 * p.v0 ** 2 * c ** 2);
  const vmin = (p.d / c) * Math.sqrt(g / (2 * (p.d * Math.tan(a) - p.hw)));
  return { tw, yw, clear: yw - p.hw, vmin };
};

const wallFig = (p: P) => {
  const a = rad(p.al);
  const vx = p.v0 * Math.cos(a);
  const vy = p.v0 * Math.sin(a);
  const T = (2 * vy) / g;
  const R = vx * T;
  const ymax = vy ** 2 / (2 * g);
  const ground = 170;
  const ox = 30;
  const k = Math.min(270 / Math.max(R, p.d + 3), 130 / Math.max(ymax, p.hw + 1));
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (T * i) / 40;
    pts.push(`${i ? "L" : "M"}${r1(ox + vx * t * k)} ${r1(ground - (vy * t - (g * t * t) / 2) * k)}`);
  }
  const wx = ox + p.d * k;
  const body =
    hatch(10, ground, 312, ground, 1) +
    rect(wx, ground - p.hw * k, 7, p.hw * k, "fig-support") +
    path(pts.join(" "), "fig-curve", true) +
    arrow(ox, ground, ox + 46 * Math.cos(a), ground - 46 * Math.sin(a), "fig-green") +
    text(ox + 46 * Math.cos(a) + 4, ground - 46 * Math.sin(a) - 4, sym("v", "0"), "start", "fig-label") +
    text(ox + 30, ground - 6, `${f(p.al)}°`, "start", "fig-small") +
    arrow((ox + wx) / 2, ground + 14, ox, ground + 14, "fig-axis") +
    arrow((ox + wx) / 2, ground + 14, wx, ground + 14, "fig-axis") +
    text((ox + wx) / 2, ground + 28, `${f(p.d)} m`, "middle", "fig-small") +
    text(wx + 11, ground - p.hw * k / 2 + 4, `${f(p.hw, 1)} m`, "start", "fig-small");
  return svgFig(320, 204, body, `A ball kicked at ${f(p.v0, 1)} m/s, ${f(p.al)}° above the horizontal, towards a ${f(p.hw, 1)} m wall ${f(p.d)} m away. The path is schematic.`);
};

export const t06: Twin = {
  id: "g01-t06",
  sheet: 101,
  num: "6",
  title: "Over the Wall",
  skill: "projectile height at a given distance",
  lecture: CH3,
  usesG: true,
  params: { v0: { min: 14, max: 26, step: 0.5 }, al: { min: 28, max: 55, step: 1 }, d: { min: 12, max: 36, step: 1 }, hw: { min: 2, max: 6, step: 0.5 } },
  valid: (p) => {
    const w = wall(p);
    return w.yw > 0.5 && Math.abs(w.clear) >= 0.4 && p.d * Math.tan(rad(p.al)) > p.hw + 0.5;
  },
  prompt: (p) =>
    tx`A ball is kicked from level ground at $v_0$ = ${f(p.v0, 1)} m/s, ${f(p.al)}° above the horizontal, straight towards a wall ${f(p.hw, 1)} m high whose near face is ${f(p.d)} m away. Treat the ball as a point and ignore air resistance. Take $y$ up from the kicking point.`,
  figure: wallFig,
  parts: [
    { kind: "number", label: "(a) How long after the kick does the ball reach the wall?", unit: "s", answer: (p) => wall(p).tw, slips: (p) => distinct(wall(p).tw, [[p.d / (p.v0 * Math.sin(rad(p.al))), "Horizontal motion uses v₀ cos α, not v₀ sin α."]]) },
    {
      kind: "number",
      label: "(b) How high is the ball when it reaches the wall?",
      unit: "m",
      answer: (p) => wall(p).yw,
      slips: (p) =>
        distinct(wall(p).yw, [
          [p.d * Math.tan(rad(p.al)), "That’s the straight line along the launch direction; gravity pulls the ball below it by ½g t²."],
          [p.d * Math.tan(rad(p.al)) - (g * p.d ** 2) / (2 * p.v0 ** 2), "The time to the wall is d / (v₀ cos α), so the drop is g d² / (2 v₀² cos² α)."],
        ]),
    },
    {
      kind: "number",
      label: "(c) By how much does it pass above the top of the wall? (Negative: it strikes the wall that far below the top.)",
      unit: "m",
      abs: 0.03,
      answer: (p) => wall(p).clear,
    },
    {
      kind: "number",
      label: "(d) At the same launch angle, what is the smallest launch speed that just clears the wall?",
      unit: "m/s",
      answer: (p) => wall(p).vmin,
      slips: (p) => distinct(wall(p).vmin, [[(p.d / Math.cos(rad(p.al))) * Math.sqrt(g / (2 * p.d * Math.tan(rad(p.al)))), "That speed brings the ball back to the ground at the wall. Set y(d) equal to the wall height instead."]]),
    },
  ],
  hints: [
    () => tx`At the wall the horizontal distance is known, so the horizontal motion gives the time, and the vertical motion at that time gives the height.`,
    () => tx`$x = v_0 \cos\alpha * t$, $y = v_0 \sin\alpha * t - \frac{1}{2} g t^2$. Eliminating $t$ gives the path $y(x)$. For (d) keep $\alpha$ and the point ($d$, wall height) and solve for $v_0$.`,
    () => tx`Set up, unsolved: $t_w = d / (v_0 \cos\alpha)$; $y_w = d \tan\alpha - \frac{g d^2}{2 v_0^2 \cos^2\alpha}$; clearance $= y_w - h$; for (d): $h = d \tan\alpha - \frac{g d^2}{2 v^2 \cos^2\alpha}$.`,
  ],
  steps: (p) => {
    const w = wall(p);
    const a = rad(p.al);
    return [
      ans(tx`(a) $t_w = d / (v_0 \cos\alpha)$ = ${f(p.d)} / (${f(p.v0, 1)} cos ${f(p.al)}°) s = ${u(w.tw, "s")}.`, 0, w.tw),
      ans(tx`(b) $y_w = v_0 \sin\alpha * t_w - \frac{1}{2} g t_w^2$ = ${n(p.v0 * Math.sin(a) * w.tw, 4)} − ${n(0.5 * g * w.tw ** 2, 4)} m = ${u(w.yw, "m")}.`, 1, w.yw),
      ans(tx`(c) Clearance $= y_w - h$ = ${n(w.yw, 4)} − ${f(p.hw, 1)} m = ${u(w.clear, "m")}: ${w.clear > 0 ? "it clears the wall." : "it hits the wall below the top."}`, 2, w.clear),
      ans(tx`(d) $v^2 = \frac{g d^2}{2 \cos^2\alpha (d \tan\alpha - h)}$, $v$ = ${u(w.vmin, "m/s")}.`, 3, w.vmin),
    ];
  },
  ranges: { 0: [0.4, 4], 1: [0.5, 25], 3: [8, 30] },
};

// ---------------------------------------------------------------- 7 Speeding up on a curve

const curve = (p: P) => {
  const v = p.at * p.t;
  const ac = v ** 2 / p.R;
  return { v, ac, a: hyp(ac, p.at), phi: deg(Math.atan2(ac, p.at)), s: 0.5 * p.at * p.t ** 2 };
};

const curveFig = (p: P) => {
  const cx = 150;
  const cy = 112;
  const R = 78;
  const th = rad(35);
  const x = cx + R * Math.cos(th);
  const y = cy - R * Math.sin(th);
  const tx_ = -Math.sin(th);
  const ty = -Math.cos(th);
  const body =
    circle(cx, cy, R, "fig-grid") +
    dot(cx, cy, 2.5) +
    line(cx, cy, x, y, "fig-axis-line", true) +
    text((cx + x) / 2 + 8, (cy + y) / 2 + 12, sym("R"), "start", "fig-label") +
    circle(x, y, 7, "fig-fill fig-accent") +
    arrow(x, y, x + 60 * tx_, y + 60 * ty, "fig-green") +
    text(x + 62 * tx_ - 6, y + 62 * ty - 6, sym("v"), "end", "fig-label") +
    arrow(x, y, x + 40 * (cx - x) / R, y + 40 * (cy - y) / R, "fig-orange") +
    text(x + 46 * (cx - x) / R, y + 46 * (cy - y) / R + 14, sym("a", "c"), "middle", "fig-label") +
    arrow(x + 3 * tx_, y + 3 * ty, x + 34 * tx_, y + 34 * ty, "fig-orange") +
    text(x + 30 * tx_ + 12, y + 30 * ty - 4, sym("a", "t"), "start", "fig-label");
  return svgFig(300, 210, body, "A car on a circular track of radius R, moving counterclockwise and speeding up: velocity along the tangent, tangential acceleration along it, centripetal acceleration towards the centre.");
};

export const t07: Twin = {
  id: "g01-t07",
  sheet: 101,
  num: "7",
  title: "Speeding Up on a Curve",
  skill: "tangential and centripetal acceleration",
  lecture: CH3,
  params: { R: { min: 40, max: 200, step: 5 }, at: { min: 0.8, max: 3, step: 0.1 }, t: { min: 4, max: 15, step: 0.5 } },
  valid: (p) => {
    const c = curve(p);
    return c.v >= 6 && c.v <= 40 && c.ac <= 12 && c.ac >= 0.3 && Math.abs(c.ac - p.at) > 0.1;
  },
  prompt: (p) =>
    tx`A car starts from rest on a flat circular track of radius $R$ = ${f(p.R)} m and speeds up with a constant tangential acceleration $a_t$ = ${u(p.at, "m/s^2")}. Consider the moment $t$ = ${f(p.t, 1)} s after the start.`,
  figure: curveFig,
  parts: [
    { kind: "number", label: "(a) The car’s speed at that moment.", unit: "m/s", answer: (p) => curve(p).v },
    { kind: "number", label: "(b) The centripetal (radial) acceleration at that moment.", unit: "m/s^2", answer: (p) => curve(p).ac, slips: (p) => distinct(curve(p).ac, [[curve(p).v / p.R, "That’s the angular speed ω = v/R; the centripetal acceleration is v²/R = ω²R."]]) },
    {
      kind: "number",
      label: "(c) The magnitude of the car’s total acceleration.",
      unit: "m/s^2",
      answer: (p) => curve(p).a,
      slips: (p) => distinct(curve(p).a, [[curve(p).ac + p.at, "The two components are perpendicular: add them as vectors, √(a_t² + a_c²)."]]),
    },
    {
      kind: "number",
      label: "(d) The angle between the total acceleration and the car’s velocity.",
      unit: "deg",
      answer: (p) => curve(p).phi,
      slips: (p) => distinct(curve(p).phi, [[90 - curve(p).phi, "That’s the angle from the radius (towards the centre). The velocity points along the tangent, like a_t."]]),
    },
  ],
  hints: [
    () => tx`On a curved path the acceleration has a tangential part (changes the speed) and a radial part $v^2/R$ towards the centre (changes the direction). They are perpendicular.`,
    () => tx`The tangential acceleration is constant, so the speed grows like in one-dimensional motion from rest. The velocity is along the tangent, the same line as $a_t$.`,
    () => tx`Set up, unsolved: $v = a_t t$; $a_c = v^2 / R$; $a = \sqrt{a_t^2 + a_c^2}$; $\tan\varphi = a_c / a_t$.`,
  ],
  steps: (p) => {
    const c = curve(p);
    return [
      ans(tx`(a) $v = a_t t$ = ${n(p.at)} × ${f(p.t, 1)} m/s = ${u(c.v, "m/s")}.`, 0, c.v),
      ans(tx`(b) $a_c = v^2 / R$ = ${n(c.v, 4)}² / ${f(p.R)} m/s² = ${u(c.ac, "m/s^2")}.`, 1, c.ac),
      ans(tx`(c) $a = \sqrt{a_t^2 + a_c^2}$ = ${u(c.a, "m/s^2")}.`, 2, c.a),
      ans(tx`(d) $\tan\varphi = a_c / a_t$ = ${n(c.ac, 4)} / ${n(p.at)}, $\varphi$ = ${u(c.phi, "deg")}, tilted from the velocity towards the centre.`, 3, c.phi),
    ];
  },
  ranges: { 0: [6, 40], 1: [0.3, 12], 2: [0.8, 13], 3: [5, 85] },
};

export const giancoli1: Twin[] = [t01, t02, t03, t04, t05, t06, t07];
