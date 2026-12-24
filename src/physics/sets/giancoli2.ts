// Giancoli Practice G2: Newton's laws, friction and circular motion (Giancoli, Physics for Scientists & Engineers, Ch. 4–5).
// Original problems in the book's style, written for this course: every number is seeded, every answer computed.
import type { P, Twin } from "../types.ts";
import { arrow, circle, dot, hatch, line, path, poly, rect, svgFig, sym, text } from "../svg.ts";
import { ans, deg, distinct, f, g, n, rad, st, tx, u } from "./kit.ts";

export const CH4 = "Giancoli Ch. 4 · Dynamics: Newton’s laws of motion";
export const CH5 = "Giancoli Ch. 5 · Using Newton’s laws: friction, circular motion";

const r1 = (x: number) => x.toFixed(1);

/** A block on a fixed incline of `angle` degrees (drawn at that angle). `extra` draws on top, given the block's centre
 *  and the unit vector up the slope (SVG coordinates). */
export function inclineFig(angle: number, label: string, alt: string, extra?: (cx: number, cy: number, ux: number, uy: number) => string): string {
  const a = rad(angle);
  const x0 = 30;
  const y0 = 170;
  const run = 240;
  const rise = Math.min(run * Math.tan(a), 140);
  const L = Math.hypot(run, rise);
  const ux = run / L;
  const uy = rise / L;
  const s = 0.55 * L;
  const bx = x0 + s * ux;
  const by = y0 - s * uy;
  const nx = -uy;
  const ny = -ux; // outward normal in SVG coordinates
  const cx = bx + 17 * nx;
  const cy = by + 17 * ny;
  const body =
    poly([[x0, y0], [x0 + run, y0], [x0 + run, y0 - rise]], "fig-tri") +
    hatch(x0 - 10, y0, x0 + run + 14, y0, 1) +
    rect(cx - 16, cy - 16, 32, 32, "fig-box", { deg: -deg(Math.atan2(rise, run)), cx, cy }) +
    path(`M${r1(x0 + 42)} ${y0} A42 42 0 0 0 ${r1(x0 + 42 * ux)} ${r1(y0 - 42 * uy)}`, "fig-axis-line") +
    text(x0 + 48, y0 - 8, label, "start", "fig-small") +
    (extra?.(cx, cy, ux, -uy) ?? "");
  return svgFig(310, 190, body, alt);
}

// ---------------------------------------------------------------- 1 When does it slip?

const mk = (p: P) => Math.round((p.mus - p.dmu) * 100) / 100;
const slope = (p: P) => {
  const th = Math.atan(p.mus);
  const a = g * (Math.sin(th) - mk(p) * Math.cos(th));
  const b = rad(p.be);
  return { thc: deg(th), a, v: Math.sqrt(2 * a * p.d), F: p.m * g * (Math.sin(b) + p.mus * Math.cos(b)) };
};

export const t01: Twin = {
  id: "g02-t01",
  sheet: 102,
  num: "1",
  title: "When Does It Slip?",
  skill: "static vs. kinetic friction on an incline",
  lecture: CH5,
  usesG: true,
  params: { mus: { min: 0.3, max: 0.8, step: 0.01 }, dmu: { min: 0.05, max: 0.25, step: 0.01 }, d: { min: 0.5, max: 3, step: 0.1 }, m: { min: 2, max: 12, step: 0.5 }, be: { min: 8, max: 25, step: 1 } },
  valid: (p) => mk(p) >= 0.1 && p.be <= slope(p).thc - 3,
  prompt: (p) =>
    tx`A crate of mass ${f(p.m, 1)} kg rests on a plank whose tilt can be adjusted. Between crate and plank $\mu_s$ = ${f(p.mus, 2)} and $\mu_k$ = ${f(mk(p), 2)}. The plank is slowly tilted up from horizontal until the crate just starts to slide; from then on the angle is held fixed.`,
  figure: () => inclineFig(28, "θ", "A crate on a plank tilted by the angle θ."),
  parts: [
    {
      kind: "number",
      label: "(a) At what angle does the crate start to slide?",
      unit: "deg",
      answer: (p) => slope(p).thc,
      slips: (p) => distinct(slope(p).thc, [[deg(Math.asin(p.mus)), "At the slipping point m g sin θ = μ_s m g cos θ, so tan θ = μ_s (not sin θ)."]]),
    },
    {
      kind: "number",
      label: "(b) What is the crate’s acceleration once it slides at that angle?",
      unit: "m/s^2",
      answer: (p) => slope(p).a,
      slips: (p) =>
        distinct(slope(p).a, [
          [g * (Math.sin(Math.atan(p.mus)) + mk(p) * Math.cos(Math.atan(p.mus))), "Kinetic friction acts up the slope, against the sliding: subtract it."],
          [g * Math.sin(Math.atan(p.mus)), "Friction does not vanish when the crate slides; kinetic friction μ_k N remains."],
        ]),
    },
    {
      kind: "number",
      label: (p) => tx`(c) How fast is it moving after sliding ${f(p.d, 1)} m from rest?`,
      unit: "m/s",
      answer: (p) => slope(p).v,
      slips: (p) => distinct(slope(p).v, [[Math.sqrt(2 * g * p.d * Math.sin(Math.atan(p.mus))), "That’s the frictionless speed. Use the net acceleration from (b)."]]),
    },
    {
      kind: "number",
      label: (p) => tx`(d) On a second plank fixed at ${f(p.be)}° (same surfaces), what is the smallest push parallel to the plank that starts the crate moving up the slope?`,
      unit: "N",
      answer: (p) => slope(p).F,
      slips: (p) =>
        distinct(slope(p).F, [
          [p.m * g * (Math.sin(rad(p.be)) - p.mus * Math.cos(rad(p.be))), "Moving up the slope, static friction points down the slope: it adds to m g sin β."],
          [p.m * g * (Math.sin(rad(p.be)) + mk(p) * Math.cos(rad(p.be))), "To start it moving you must beat the maximum static friction, μ_s N."],
        ]),
    },
  ],
  hints: [
    () => tx`Static friction adjusts up to $\mu_s N$; the crate slips when the needed friction would exceed that. Once sliding, friction is $\mu_k N$ and opposes the motion.`,
    () => tx`Axes along and perpendicular to the plank: $N = m g \cos\theta$, the pull down the slope is $m g \sin\theta$. Pushing up the slope, the impending motion is upwards, so friction points down.`,
    () => tx`Set up, unsolved: (a) $m g \sin\theta_c = \mu_s m g \cos\theta_c$; (b) $m a = m g \sin\theta_c - \mu_k m g \cos\theta_c$; (c) $v^2 = 2 a d$; (d) $F = m g \sin\beta + \mu_s m g \cos\beta$.`,
  ],
  steps: (p) => {
    const s = slope(p);
    const th = rad(s.thc);
    return [
      ans(tx`(a) $\tan\theta_c = \mu_s$ = ${f(p.mus, 2)}, $\theta_c$ = ${u(s.thc, "deg")}.`, 0, s.thc),
      ans(tx`(b) $a = g (\sin\theta_c - \mu_k \cos\theta_c)$ = 9.81 × (${n(Math.sin(th), 4)} − ${f(mk(p), 2)} × ${n(Math.cos(th), 4)}) m/s² = ${u(s.a, "m/s^2")}.`, 1, s.a),
      ans(tx`(c) $v = \sqrt{2 a d}$ = √(2 × ${n(s.a, 4)} × ${f(p.d, 1)}) m/s = ${u(s.v, "m/s")}.`, 2, s.v),
      ans(tx`(d) $F = m g (\sin\beta + \mu_s \cos\beta)$ = ${f(p.m, 1)} × 9.81 × (${n(Math.sin(rad(p.be)), 4)} + ${f(p.mus, 2)} × ${n(Math.cos(rad(p.be)), 4)}) N = ${u(s.F, "N")}.`, 3, s.F),
    ];
  },
  ranges: { 0: [16, 39], 1: [0.3, 2.5], 2: [0.5, 4], 3: [5, 150] },
};

// ---------------------------------------------------------------- 2 Atwood machine

const atw = (p: P) => {
  const a = ((p.m2 - p.m1) * g) / (p.m1 + p.m2);
  return { a, T: (2 * p.m1 * p.m2 * g) / (p.m1 + p.m2), v: Math.sqrt(2 * a * p.h) };
};

const atwoodFig = (p: P) => {
  const cx = 160;
  const cy = 40;
  const R = 22;
  const y1 = 120;
  const y2 = 150;
  const body =
    hatch(110, 12, 210, 12, -1) +
    line(cx, 12, cx, cy, "fig-ink") +
    circle(cx, cy, R, "fig-box") +
    dot(cx, cy, 2.5) +
    line(cx - R, cy, cx - R, y1, "fig-ink") +
    line(cx + R, cy, cx + R, y2, "fig-ink") +
    rect(cx - R - 17, y1, 34, 30, "fig-box") +
    rect(cx + R - 20, y2, 40, 36, "fig-box") +
    text(cx - R, y1 + 20, sym("m", "1"), "middle", "fig-label") +
    text(cx + R, y2 + 23, sym("m", "2"), "middle", "fig-label") +
    text(cx - R - 26, y1 + 20, `${f(p.m1, 1)} kg`, "end", "fig-small") +
    text(cx + R + 26, y2 + 23, `${f(p.m2, 1)} kg`, "start", "fig-small");
  return svgFig(320, 200, body, `An Atwood machine: ${f(p.m1, 1)} kg and ${f(p.m2, 1)} kg hang on either side of a light pulley.`);
};

export const t02: Twin = {
  id: "g02-t02",
  sheet: 102,
  num: "2",
  title: "Atwood Machine",
  skill: "connected masses over a pulley",
  lecture: CH4,
  usesG: true,
  params: { m1: { min: 1, max: 6, step: 0.1 }, dm: { min: 0.2, max: 3, step: 0.1 }, h: { min: 0.5, max: 2, step: 0.1 } },
  derived: (p) => ({ m2: Math.round((p.m1 + p.dm) * 10) / 10 }),
  prompt: (p) =>
    tx`Two blocks, $m_1$ = ${f(p.m1, 1)} kg and $m_2$ = ${f(p.m2, 1)} kg, hang from the ends of a light cord over a light, frictionless pulley. They are released from rest.`,
  figure: atwoodFig,
  parts: [
    { kind: "number", label: "(a) The magnitude of each block’s acceleration.", unit: "m/s^2", answer: (p) => atw(p).a, slips: (p) => distinct(atw(p).a, [[((p.m2 - p.m1) * g) / p.m2, "The net force (m₂ − m₁)g accelerates both blocks: divide by m₁ + m₂."]]) },
    {
      kind: "number",
      label: "(b) The tension in the cord.",
      unit: "N",
      answer: (p) => atw(p).T,
      slips: (p) =>
        distinct(atw(p).T, [
          [p.m2 * g, "T = m₂g only if nothing accelerates. The heavier block accelerates down, so T < m₂g."],
          [p.m1 * g, "The lighter block accelerates up, so T > m₁g."],
        ]),
    },
    {
      kind: "number",
      label: (p) => tx`(c) How fast are the blocks moving when $m_2$ has descended ${f(p.h, 1)} m?`,
      unit: "m/s",
      answer: (p) => atw(p).v,
      slips: (p) => distinct(atw(p).v, [[Math.sqrt(2 * g * p.h), "That’s free fall. The blocks move with the smaller acceleration a from (a)."]]),
    },
  ],
  hints: [
    () => tx`Apply Newton’s second law to each block separately. A light cord over a frictionless pulley has the same tension on both sides, and both blocks share the size of the acceleration.`,
    () => tx`Take the positive direction as the way each block moves: down for $m_2$, up for $m_1$.`,
    () => tx`Set up, unsolved: $m_2 g - T = m_2 a$; $T - m_1 g = m_1 a$; then $v^2 = 2 a h$.`,
  ],
  steps: (p) => {
    const r = atw(p);
    return [
      ans(tx`(a) Adding the two equations: $a = \frac{(m_2 - m_1) g}{m_1 + m_2}$ = ${f(p.m2 - p.m1, 1)} × 9.81 / ${f(p.m1 + p.m2, 1)} m/s² = ${u(r.a, "m/s^2")}.`, 0, r.a),
      ans(tx`(b) $T = m_1 (g + a) = \frac{2 m_1 m_2 g}{m_1 + m_2}$ = ${u(r.T, "N")}.`, 1, r.T),
      ans(tx`(c) $v = \sqrt{2 a h}$ = √(2 × ${n(r.a, 4)} × ${f(p.h, 1)}) m/s = ${u(r.v, "m/s")}.`, 2, r.v),
    ];
  },
  ranges: { 0: [0.15, 6.5], 1: [10, 120], 2: [0.3, 5] },
};

// ---------------------------------------------------------------- 3 Block on a table, hanging weight

const tbl = (p: P) => {
  const a = ((p.m - p.muk * p.M) * g) / (p.M + p.m);
  return { a, T: p.m * (g - a), t: Math.sqrt((2 * p.d) / a) };
};

const tableFig = (p: P) => {
  const top = 70;
  const edge = 220;
  const R = 12;
  const body =
    rect(20, top, edge - 20, 12, "fig-support") +
    line(20, top, edge, top, "fig-ground") +
    rect(90, top - 34, 48, 34, "fig-box") +
    text(114, top - 13, sym("M"), "middle", "fig-label") +
    line(138, top - 17, edge + 2, top - 17, "fig-ink") +
    circle(edge + 2, top - 17 + R, R, "fig-box") +
    dot(edge + 2, top - 17 + R, 2) +
    line(edge + 2 + R, top - 17 + R, edge + 2 + R, 140, "fig-ink") +
    rect(edge + R - 14, 140, 32, 30, "fig-box") +
    text(edge + R + 2, 160, sym("m"), "middle", "fig-label") +
    text(114, top + 28, `μk = ${f(p.muk, 2)}`, "middle", "fig-small");
  return svgFig(310, 190, body, `A ${f(p.M, 1)} kg block on a horizontal table is tied over a pulley at the edge to a hanging ${f(p.m, 1)} kg block.`);
};

export const t03: Twin = {
  id: "g02-t03",
  sheet: 102,
  num: "3",
  title: "Table and Hanging Weight",
  skill: "pulley system with kinetic friction",
  lecture: CH5,
  usesG: true,
  params: { M: { min: 2, max: 10, step: 0.5 }, m: { min: 1, max: 6, step: 0.5 }, muk: { min: 0.1, max: 0.5, step: 0.02 }, d: { min: 0.5, max: 2, step: 0.1 } },
  valid: (p) => p.m - p.muk * p.M >= 0.4,
  prompt: (p) =>
    tx`A block of mass $M$ = ${f(p.M, 1)} kg on a horizontal table is tied by a light cord, over a light frictionless pulley at the table’s edge, to a hanging block of mass $m$ = ${f(p.m, 1)} kg. The coefficient of kinetic friction between $M$ and the table is ${f(p.muk, 2)}. The system is released and the blocks start to move.`,
  figure: tableFig,
  parts: [
    { kind: "number", label: "(a) The acceleration of the blocks.", unit: "m/s^2", answer: (p) => tbl(p).a, slips: (p) => distinct(tbl(p).a, [[(p.m * g) / (p.M + p.m), "Friction μ_k M g on the table block also acts against the motion."]]) },
    { kind: "number", label: "(b) The tension in the cord.", unit: "N", answer: (p) => tbl(p).T, slips: (p) => distinct(tbl(p).T, [[p.m * g, "The hanging block accelerates downwards, so the cord pulls up with less than m g."]]) },
    { kind: "number", label: (p) => tx`(c) How long does it take the blocks to move ${f(p.d, 1)} m from rest?`, unit: "s", answer: (p) => tbl(p).t },
  ],
  hints: [
    () => tx`One cord, one tension, one size of acceleration. Write Newton’s second law for each block along its own direction of motion.`,
    () => tx`Table block: tension forward, friction $\mu_k N$ backward with $N = M g$. Hanging block: weight down, tension up.`,
    () => tx`Set up, unsolved: $T - \mu_k M g = M a$; $m g - T = m a$; $d = \frac{1}{2} a t^2$.`,
  ],
  steps: (p) => {
    const r = tbl(p);
    return [
      ans(tx`(a) Adding: $a = \frac{(m - \mu_k M) g}{M + m}$ = (${f(p.m, 1)} − ${f(p.muk, 2)} × ${f(p.M, 1)}) × 9.81 / ${f(p.M + p.m, 1)} m/s² = ${u(r.a, "m/s^2")}.`, 0, r.a),
      ans(tx`(b) $T = m (g - a)$ = ${f(p.m, 1)} × (9.81 − ${n(r.a, 4)}) N = ${u(r.T, "N")}.`, 1, r.T),
      ans(tx`(c) $t = \sqrt{2 d / a}$ = √(2 × ${f(p.d, 1)} / ${n(r.a, 4)}) s = ${u(r.t, "s")}.`, 2, r.t),
    ];
  },
  ranges: { 0: [0.2, 8], 1: [5, 60], 2: [0.3, 5] },
};

// ---------------------------------------------------------------- 4 Banked curve, no friction

const bankFig = (angle: number, label: string, alt: string, extra = "") => {
  const a = rad(angle);
  const x0 = 50;
  const y0 = 160;
  const run = 220;
  const rise = run * Math.tan(a);
  const L = Math.hypot(run, rise);
  const ux = run / L;
  const uy = rise / L;
  const bx = x0 + 0.5 * L * ux;
  const by = y0 - 0.5 * L * uy;
  const cx = bx - uy * 15;
  const cy = by - ux * 15;
  const body =
    poly([[x0, y0], [x0 + run, y0], [x0 + run, y0 - rise]], "fig-tri") +
    rect(cx - 24, cy - 13, 48, 26, "fig-box", { deg: -angle, cx, cy }) +
    path(`M${r1(x0 + 44)} ${y0} A44 44 0 0 0 ${r1(x0 + 44 * ux)} ${r1(y0 - 44 * uy)}`, "fig-axis-line") +
    text(x0 + 50, y0 - 6, label, "start", "fig-small") +
    arrow(x0 + 30, y0 + 20, x0 - 20, y0 + 20, "fig-axis") +
    text(x0 + 36, y0 + 24, "to the centre of the curve", "start", "fig-small") +
    extra;
  return svgFig(310, 196, body, alt);
};

const bank = (p: P) => {
  const v = p.vk / 3.6;
  const th = Math.atan(v ** 2 / (p.R * g));
  return { v, th: deg(th), N: (p.m * g) / Math.cos(th), v2: Math.sqrt(p.R2 * g * Math.tan(th)) * 3.6 };
};

export const t04: Twin = {
  id: "g02-t04",
  sheet: 102,
  num: "4",
  title: "Banking a Highway Curve",
  skill: "banked curve without friction",
  lecture: CH5,
  usesG: true,
  params: { vk: { min: 60, max: 110, step: 5 }, R: { min: 80, max: 400, step: 10 }, m: { min: 900, max: 1900, step: 50 }, R2: { min: 60, max: 500, step: 10 } },
  valid: (p) => bank(p).th >= 8 && bank(p).th <= 35 && Math.abs(p.R2 - p.R) >= 40,
  prompt: (p) =>
    tx`A curve of radius ${f(p.R)} m on a highway is to be banked so that a car rounding it at ${f(p.vk)} km/h needs no friction at all (icy road). Consider a car of mass ${f(p.m)} kg.`,
  figure: () => bankFig(18, "θ", "Cross-section of a banked road: a car on a slope at angle θ; the centre of the curve is to the left."),
  parts: [
    {
      kind: "number",
      label: "(a) At what angle must the road be banked?",
      unit: "deg",
      answer: (p) => bank(p).th,
      slips: (p) =>
        distinct(bank(p).th, [
          [deg(Math.atan((p.R * g) / bank(p).v ** 2)), "Ratio upside down: tan θ = v² / (R g)."],
          [deg(Math.atan(p.vk ** 2 / (p.R * g))), "Convert km/h to m/s first (÷ 3.6)."],
        ]),
    },
    {
      kind: "number",
      label: "(b) How large is the normal force on the car at that speed?",
      unit: "N",
      answer: (p) => bank(p).N,
      slips: (p) => distinct(bank(p).N, [[p.m * g * Math.cos(rad(bank(p).th)), "m g cos θ is right on an incline at rest, not here: the car accelerates horizontally, and N cos θ = m g gives N = m g / cos θ."]]),
    },
    {
      kind: "number",
      label: (p) => tx`(c) A second curve has the same banking angle but a radius of ${f(p.R2)} m. What speed needs no friction there?`,
      unit: "km/h",
      answer: (p) => bank(p).v2,
      slips: (p) => distinct(bank(p).v2, [[(p.vk * p.R2) / p.R, "v² ∝ R at a fixed angle, so the speed scales as √(R₂/R), not R₂/R."]]),
    },
  ],
  hints: [
    () => tx`With no friction only gravity and the normal force act. Their sum must be the centripetal force $m v^2 / R$, horizontal and towards the centre (the car does not accelerate up or down the bank).`,
    () => tx`Use horizontal and vertical axes, not axes along the slope. The normal force is tilted by $\theta$ from the vertical.`,
    () => tx`Set up, unsolved: $N \cos\theta = m g$; $N \sin\theta = m v^2 / R$; dividing, $\tan\theta = v^2 / (R g)$.`,
  ],
  steps: (p) => {
    const b = bank(p);
    return [
      st(tx`$v$ = ${f(p.vk)} / 3.6 m/s = ${u(b.v, "m/s", 4)}.`),
      ans(tx`(a) $\tan\theta = v^2 / (R g)$ = ${n(b.v, 4)}² / (${f(p.R)} × 9.81) = ${n(Math.tan(rad(b.th)), 4)}, $\theta$ = ${u(b.th, "deg")}.`, 0, b.th),
      ans(tx`(b) $N = m g / \cos\theta$ = ${f(p.m)} × 9.81 / ${n(Math.cos(rad(b.th)), 4)} N = ${u(b.N, "N")}, more than $m g$.`, 1, b.N),
      ans(tx`(c) Same $\theta$: $v_2 = \sqrt{R_2 g \tan\theta} = v \sqrt{R_2 / R}$ = ${u(b.v2, "km/h")}.`, 2, b.v2),
    ];
  },
  ranges: { 0: [8, 35], 1: [8000, 25000], 2: [25, 220] },
};

// ---------------------------------------------------------------- 5 Banked curve with friction

const fric = (p: P) => {
  const th = rad(p.th);
  const s = Math.sin(th);
  const c = Math.cos(th);
  const vmax = Math.sqrt((p.R * g * (s + p.mus * c)) / (c - p.mus * s));
  const vmin = Math.sqrt((p.R * g * (s - p.mus * c)) / (c + p.mus * s));
  const N = (p.m * g) / (c - p.mus * s);
  return { vmax, vmin, N, fs: p.mus * N, v0: Math.sqrt(p.R * g * Math.tan(th)) };
};

export const t05: Twin = {
  id: "g02-t05",
  sheet: 102,
  num: "5",
  title: "Banked Curve with Friction",
  skill: "speed window on a banked curve",
  lecture: CH5,
  usesG: true,
  params: { R: { min: 60, max: 300, step: 10 }, th: { min: 14, max: 35, step: 1 }, mus: { min: 0.1, max: 0.45, step: 0.01 }, m: { min: 900, max: 1800, step: 50 } },
  valid: (p) => Math.tan(rad(p.th)) > p.mus + 0.05 && Math.cos(rad(p.th)) - p.mus * Math.sin(rad(p.th)) > 0.3,
  prompt: (p) =>
    tx`A curve of radius ${f(p.R)} m is banked at ${f(p.th)}°. The coefficient of static friction between the tyres and the road is ${f(p.mus, 2)}. Consider a car of mass ${f(p.m)} kg.`,
  figure: (p) => bankFig(p.th, `${f(p.th)}°`, `Cross-section of a road banked at ${f(p.th)}°; the centre of the curve is to the left.`),
  parts: [
    {
      kind: "number",
      label: "(a) What is the highest speed at which the car can take the curve without skidding outwards?",
      unit: "m/s",
      answer: (p) => fric(p).vmax,
      slips: (p) =>
        distinct(fric(p).vmax, [
          [fric(p).v0, "That’s the speed that needs no friction. Above it, friction points down the slope and allows more speed."],
          [Math.sqrt(p.R * g * p.mus), "That’s a flat road. Here the bank tilts the normal force towards the centre too."],
        ]),
    },
    {
      kind: "number",
      label: "(b) What is the lowest speed at which it can take the curve without sliding down the bank?",
      unit: "m/s",
      answer: (p) => fric(p).vmin,
      slips: (p) => distinct(fric(p).vmin, [[fric(p).v0, "Below the no-friction speed the car tends to slide inwards: friction then points up the slope."]]),
    },
    {
      kind: "number",
      label: "(c) How large is the friction force on the car at the highest speed?",
      unit: "N",
      answer: (p) => fric(p).fs,
      slips: (p) => distinct(fric(p).fs, [[p.mus * p.m * g, "On a banked curve at speed, N is not m g: solve both force equations for N first."]]),
    },
  ],
  hints: [
    () => tx`At the limiting speed, static friction has its maximum size $\mu_s N$ and points along the slope: down the slope at the highest speed (the car tends to slide outwards), up the slope at the lowest.`,
    () => tx`Use horizontal (towards the centre) and vertical axes. Resolve both $N$ (tilted $\theta$ from vertical) and the friction (along the slope) into these directions.`,
    () => tx`Set up, unsolved (highest speed): $N \cos\theta - \mu_s N \sin\theta = m g$; $N \sin\theta + \mu_s N \cos\theta = m v^2 / R$. Lowest speed: flip the sign of every $\mu_s$ term.`,
  ],
  steps: (p) => {
    const r = fric(p);
    return [
      ans(tx`(a) Dividing the equations: $v_{max}^2 = R g \frac{\sin\theta + \mu_s \cos\theta}{\cos\theta - \mu_s \sin\theta}$, $v_{max}$ = ${u(r.vmax, "m/s")} (${u(r.vmax * 3.6, "km/h")}).`, 0, r.vmax),
      ans(tx`(b) $v_{min}^2 = R g \frac{\sin\theta - \mu_s \cos\theta}{\cos\theta + \mu_s \sin\theta}$, $v_{min}$ = ${u(r.vmin, "m/s")} (${u(r.vmin * 3.6, "km/h")}).`, 1, r.vmin),
      ans(tx`(c) From the vertical equation, $N = m g / (\cos\theta - \mu_s \sin\theta)$ = ${u(r.N, "N")}; $f_s = \mu_s N$ = ${u(r.fs, "N")}.`, 2, r.fs),
    ];
  },
  ranges: { 0: [12, 80], 1: [3, 40], 2: [800, 16000] },
};

// ---------------------------------------------------------------- 6 Conical pendulum

const conic = (p: P) => {
  const th = rad(p.th);
  return { T: (p.m * g) / Math.cos(th), v: Math.sqrt(g * p.L * Math.sin(th) * Math.tan(th)), P: 2 * Math.PI * Math.sqrt((p.L * Math.cos(th)) / g) };
};

const coneFig = (p: P) => {
  const a = rad(p.th);
  const x = 160;
  const y = 24;
  const len = 125;
  const radius = len * Math.sin(a);
  const level = y + len * Math.cos(a);
  const bob = x + radius;
  const body =
    hatch(110, y, 210, y, -1) +
    line(x, y, bob, level, "fig-ink") +
    line(x, y, x, level, "fig-grid", true) +
    path(`M${r1(x - radius)} ${r1(level)} a${r1(radius)} 13 0 1 0 ${r1(2 * radius)} 0 a${r1(radius)} 13 0 1 0 ${r1(-2 * radius)} 0`, "fig-grid", true) +
    dot(x, y, 3) +
    circle(bob, level, 8, "fig-fill fig-accent") +
    text((x + bob) / 2 + 8, (y + level) / 2, sym("L"), "start", "fig-label") +
    path(`M${x} ${y + 30} A30 30 0 0 0 ${r1(x + 30 * Math.sin(a))} ${r1(y + 30 * Math.cos(a))}`, "fig-axis-line") +
    text(x - 6, y + 36, `${f(p.th)}°`, "end", "fig-small");
  return svgFig(320, 190, body, `Conical pendulum: a ball on a string of length ${f(p.L, 1)} m circles horizontally with the string at ${f(p.th)}° to the vertical.`);
};

export const t06: Twin = {
  id: "g02-t06",
  sheet: 102,
  num: "6",
  title: "Conical Pendulum",
  skill: "tension, speed and period of a conical pendulum",
  lecture: CH5,
  usesG: true,
  params: { L: { min: 0.5, max: 2.5, step: 0.1 }, th: { min: 15, max: 65, step: 1 }, m: { min: 0.2, max: 2, step: 0.1 } },
  prompt: (p) =>
    tx`A ball of mass ${f(p.m, 1)} kg on a light string of length $L$ = ${f(p.L, 1)} m moves at constant speed in a horizontal circle, the string making a constant angle of ${f(p.th)}° with the vertical.`,
  figure: coneFig,
  parts: [
    { kind: "number", label: "(a) The tension in the string.", unit: "N", answer: (p) => conic(p).T, slips: (p) => distinct(conic(p).T, [[p.m * g * Math.cos(rad(p.th)), "The vertical component of the tension carries the weight: T cos θ = m g, so T = m g / cos θ."]]) },
    { kind: "number", label: "(b) The ball’s speed.", unit: "m/s", answer: (p) => conic(p).v, slips: (p) => distinct(conic(p).v, [[Math.sqrt(g * p.L * Math.tan(rad(p.th))), "The circle’s radius is r = L sin θ, not L."]]) },
    { kind: "number", label: "(c) The time for one revolution.", unit: "s", answer: (p) => conic(p).P, slips: (p) => distinct(conic(p).P, [[2 * Math.PI * Math.sqrt(p.L / g), "That’s a small-swing pendulum. Here P = 2π √(L cos θ / g)."]]) },
  ],
  hints: [
    () => tx`The ball has no vertical acceleration, and its horizontal acceleration is centripetal, $v^2 / r$ towards the centre of the circle.`,
    () => tx`Only the weight and the tension act. The tension’s vertical component balances the weight; its horizontal component is the centripetal force. The radius is $r = L \sin\theta$.`,
    () => tx`Set up, unsolved: $T \cos\theta = m g$; $T \sin\theta = m v^2 / (L \sin\theta)$; $P = 2\pi L \sin\theta / v$.`,
  ],
  steps: (p) => {
    const c = conic(p);
    return [
      ans(tx`(a) $T = m g / \cos\theta$ = ${f(p.m, 1)} × 9.81 / cos ${f(p.th)}° N = ${u(c.T, "N")}.`, 0, c.T),
      ans(tx`(b) Dividing the equations: $v^2 = g L \sin\theta \tan\theta$, $v$ = ${u(c.v, "m/s")}.`, 1, c.v),
      ans(tx`(c) $P = 2\pi r / v = 2\pi \sqrt{L \cos\theta / g}$ = ${u(c.P, "s")}.`, 2, c.P),
    ];
  },
  ranges: { 0: [2, 50], 1: [0.3, 7], 2: [0.8, 3.2] },
};

// ---------------------------------------------------------------- 7 Elevator ride

const elevatorFig = () => {
  const body =
    line(110, 10, 110, 40, "fig-ink") +
    rect(60, 40, 100, 130, "fig-support") +
    line(60, 40, 160, 40, "fig-ink") +
    line(60, 170, 160, 170, "fig-ink") +
    rect(88, 160, 44, 8, "fig-box") +
    circle(110, 92, 9, "fig-box") +
    line(110, 101, 110, 132, "fig-ink") +
    line(110, 132, 100, 160, "fig-ink") +
    line(110, 132, 120, 160, "fig-ink") +
    line(110, 110, 96, 124, "fig-ink") +
    line(110, 110, 124, 124, "fig-ink") +
    text(140, 160, "scale", "start", "fig-small") +
    arrow(196, 130, 196, 70, "fig-orange") +
    text(204, 104, sym("a"), "start", "fig-label") +
    text(118, 24, "cable", "start", "fig-small");
  return svgFig(260, 184, body, "A person stands on a bathroom scale in an elevator hanging from a cable.");
};

export const t07: Twin = {
  id: "g02-t07",
  sheet: 102,
  num: "7",
  title: "Weighing Yourself in an Elevator",
  skill: "apparent weight, cable tension",
  lecture: CH4,
  usesG: true,
  params: { m: { min: 50, max: 95, step: 1 }, M: { min: 600, max: 1200, step: 50 }, a1: { min: 0.8, max: 2.5, step: 0.1 }, a2: { min: 0.8, max: 2.5, step: 0.1 } },
  prompt: (p) =>
    tx`A ${f(p.m)} kg passenger stands on a bathroom scale (it reads the normal force in newtons) in an elevator car of mass ${f(p.M)} kg, without the passenger.`,
  figure: elevatorFig,
  parts: [
    { kind: "number", label: (p) => tx`(a) What does the scale read while the car accelerates upwards at ${u(p.a1, "m/s^2")}?`, unit: "N", answer: (p) => p.m * (g + p.a1), slips: (p) => distinct(p.m * (g + p.a1), [[p.m * (g - p.a1), "Accelerating upwards, the floor must push harder than the weight: N = m(g + a)."], [p.m * g, "That’s the reading at rest or at constant velocity only."]]) },
    { kind: "number", label: (p) => tx`(b) What does it read while the car is moving upwards but slowing down at ${u(p.a2, "m/s^2")}?`, unit: "N", answer: (p) => p.m * (g - p.a2), slips: (p) => distinct(p.m * (g - p.a2), [[p.m * (g + p.a2), "Slowing down while moving up means the acceleration points down: N = m(g − a)."]]) },
    { kind: "number", label: "(c) What is the tension in the cable during the upward acceleration of (a)?", unit: "N", answer: (p) => (p.M + p.m) * (g + p.a1), slips: (p) => distinct((p.M + p.m) * (g + p.a1), [[p.M * (g + p.a1), "The cable accelerates the car and the passenger together: use M + m."]]) },
  ],
  hints: [
    () => tx`The scale reads the normal force on the passenger. Newton’s second law for the passenger alone, with the acceleration of the car, gives it. For the cable, take car + passenger as one system.`,
    () => tx`Take up as positive. Speeding up while going up: $a$ points up. Slowing down while going up: $a$ points down.`,
    () => tx`Set up, unsolved: (a) $N - m g = m a_1$; (b) $N - m g = m(-a_2)$; (c) $T - (M + m) g = (M + m) a_1$.`,
  ],
  steps: (p) => {
    const N1 = p.m * (g + p.a1);
    const N2 = p.m * (g - p.a2);
    const T = (p.M + p.m) * (g + p.a1);
    return [
      ans(tx`(a) $N = m (g + a_1)$ = ${f(p.m)} × (9.81 + ${n(p.a1)}) N = ${u(N1, "N")}, more than $m g$ = ${u(p.m * g, "N")}.`, 0, N1),
      ans(tx`(b) $a = -a_2$: $N = m (g - a_2)$ = ${f(p.m)} × (9.81 − ${n(p.a2)}) N = ${u(N2, "N")}, less than $m g$.`, 1, N2),
      ans(tx`(c) $T = (M + m)(g + a_1)$ = ${f(p.M + p.m)} × ${n(g + p.a1, 4)} N = ${u(T, "N", 4)}.`, 2, T),
    ];
  },
  ranges: { 0: [500, 1200], 1: [300, 900], 2: [6000, 16000] },
};

// ---------------------------------------------------------------- 8 Stacked blocks

const kk = (p: P) => Math.round((p.mus - p.dk) * 100) / 100;
const stack = (p: P) => ({ Fmax: p.mus * (p.M + p.m) * g, a0: p.mus * g, aTop: kk(p) * g, aBot: (p.F2 - kk(p) * p.m * g) / p.M });

const stackFig = (p: P) => {
  const y = 150;
  const body =
    hatch(20, y, 300, y, 1) +
    rect(90, y - 40, 130, 40, "fig-box") +
    rect(125, y - 74, 60, 34, "fig-box") +
    text(155, y - 52, sym("m"), "middle", "fig-label") +
    text(155, y - 16, sym("M"), "middle", "fig-label") +
    arrow(222, y - 20, 284, y - 20, "fig-accent") +
    text(286, y - 28, sym("F"), "end", "fig-label") +
    text(20, y + 22, "frictionless floor", "start", "fig-small") +
    text(192, y - 60, `μs = ${f(p.mus, 2)}, μk = ${f(kk(p), 2)}`, "start", "fig-small");
  return svgFig(320, 180, body, "A small block of mass m rests on a larger block of mass M on a frictionless floor; a horizontal force F pulls the lower block.");
};

export const t08: Twin = {
  id: "g02-t08",
  sheet: 102,
  num: "8",
  title: "Stacked Blocks",
  skill: "static friction between moving bodies",
  lecture: CH5,
  usesG: true,
  params: { m: { min: 1, max: 5, step: 0.5 }, M: { min: 2, max: 10, step: 0.5 }, mus: { min: 0.3, max: 0.7, step: 0.05 }, dk: { min: 0.05, max: 0.2, step: 0.05 }, F2: { min: 10, max: 150, step: 5 } },
  valid: (p) => p.F2 >= 1.3 * stack(p).Fmax && p.F2 <= 4 * stack(p).Fmax,
  prompt: (p) =>
    tx`A block of mass $m$ = ${f(p.m, 1)} kg sits on top of a block of mass $M$ = ${f(p.M, 1)} kg, which rests on a frictionless floor. Between the blocks $\mu_s$ = ${f(p.mus, 2)} and $\mu_k$ = ${f(kk(p), 2)}. A horizontal force $F$ is applied to the lower block only.`,
  figure: stackFig,
  parts: [
    {
      kind: "number",
      label: "(a) What is the largest force F for which the top block does not slip?",
      unit: "N",
      answer: (p) => stack(p).Fmax,
      slips: (p) =>
        distinct(stack(p).Fmax, [
          [p.mus * p.m * g, "μ_s m g is the largest friction force on the top block. F must accelerate both blocks with the acceleration that this friction allows."],
          [p.mus * p.M * g, "Use the normal force between the blocks, m g, for the friction, and the total mass for F."],
        ]),
    },
    { kind: "number", label: "(b) What is the acceleration of the two blocks at that force?", unit: "m/s^2", answer: (p) => stack(p).a0 },
    {
      kind: "number",
      label: (p) => tx`(c) Now $F$ = ${f(p.F2)} N. What is the acceleration of the top block?`,
      unit: "m/s^2",
      answer: (p) => stack(p).aTop,
      slips: (p) => distinct(stack(p).aTop, [[p.F2 / (p.M + p.m), "The blocks no longer move together: only kinetic friction μ_k m g pulls the top block."], [p.mus * g, "Once it slips, friction is kinetic: μ_k, not μ_s."]]),
    },
    {
      kind: "number",
      label: "(d) And the acceleration of the bottom block?",
      unit: "m/s^2",
      answer: (p) => stack(p).aBot,
      slips: (p) => distinct(stack(p).aBot, [[p.F2 / (p.M + p.m), "The blocks slide relative to each other, so they have different accelerations."], [p.F2 / p.M, "The top block drags back on the bottom block with μ_k m g (Newton’s third law)."]]),
    },
  ],
  hints: [
    () => tx`Only friction from the lower block can accelerate the top block, and static friction is at most $\mu_s N$. While they move together they share one acceleration.`,
    () => tx`Top block: $N = m g$, friction forwards. Bottom block: $F$ forwards, the top block’s friction backwards (third law). Once they slip, the friction is $\mu_k m g$ on each, in opposite directions.`,
    () => tx`Set up, unsolved: (a) $\mu_s m g = m a$ and $F = (M + m) a$; (c) $\mu_k m g = m a_{top}$; (d) $F - \mu_k m g = M a_{bot}$.`,
  ],
  steps: (p) => {
    const s = stack(p);
    return [
      st(tx`Top block alone: the largest friction gives $a_{max} = \mu_s g$ = ${u(s.a0, "m/s^2")}.`),
      ans(tx`(a) Both together: $F_{max} = (M + m) \mu_s g$ = ${f(p.M + p.m, 1)} × ${f(p.mus, 2)} × 9.81 N = ${u(s.Fmax, "N")}.`, 0, s.Fmax),
      ans(tx`(b) $a = \mu_s g$ = ${u(s.a0, "m/s^2")}.`, 1, s.a0),
      ans(tx`(c) ${f(p.F2)} N > ${n(s.Fmax)} N, so the top block slips: $a_{top} = \mu_k g$ = ${u(s.aTop, "m/s^2")}.`, 2, s.aTop),
      ans(tx`(d) $a_{bot} = (F - \mu_k m g) / M$ = (${f(p.F2)} − ${n(kk(p) * p.m * g, 4)}) / ${f(p.M, 1)} m/s² = ${u(s.aBot, "m/s^2")}.`, 3, s.aBot),
    ];
  },
  ranges: { 0: [8, 110], 1: [2.9, 6.9], 2: [0.9, 6.5], 3: [0.3, 80] },
};

export const giancoli2: Twin[] = [t01, t02, t03, t04, t05, t06, t07, t08];
