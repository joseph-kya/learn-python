// Giancoli Practice G4: linear momentum, impulse and collisions (Giancoli, Physics for Scientists & Engineers, Ch. 9).
// Original problems in the book's style, written for this course: every number is seeded, every answer computed.
import type { P, Twin } from "../types.ts";
import { arrow, circle, hatch, line, path, rect, spring, svgFig, sym, text } from "../svg.ts";
import { ans, deg, distinct, f, g, hyp, n, st, tx, u } from "./kit.ts";
import { corners, graph } from "./giancoli1.ts";

export const CH9 = "Giancoli Ch. 9 · Linear momentum";

// ---------------------------------------------------------------- 1 Ballistic pendulum

const bp = (p: P) => {
  const m = p.mg / 1000;
  const h = p.hc / 100;
  const V = Math.sqrt(2 * g * h);
  return { m, h, V, v: ((m + p.M) * V) / m, lost: (100 * p.M) / (m + p.M) };
};

const ballisticFig = (p: P) => {
  const body =
    hatch(120, 16, 260, 16, -1) +
    line(150, 16, 150, 110, "fig-ink") +
    line(230, 16, 230, 110, "fig-ink") +
    rect(140, 110, 100, 44, "fig-box") +
    text(190, 137, sym("M"), "middle", "fig-label") +
    rect(40, 128, 18, 6, "fig-fill fig-accent") +
    arrow(62, 131, 120, 131, "fig-accent") +
    text(48, 120, sym("m"), "middle", "fig-label") +
    line(244, 110, 300, 110, "fig-grid", true) +
    line(244, 84, 300, 84, "fig-grid", true) +
    arrow(292, 97, 292, 85, "fig-axis") +
    arrow(292, 97, 292, 109, "fig-axis") +
    text(286, 101, sym("h"), "end", "fig-label");
  return svgFig(320, 170, body, `A ${f(p.mg)} g bullet is fired into a ${f(p.M, 1)} kg block hanging from two cords; the block swings up by h.`);
};

export const t01: Twin = {
  id: "g04-t01",
  sheet: 104,
  num: "1",
  title: "Ballistic Pendulum",
  skill: "momentum in the collision, energy in the swing",
  lecture: CH9,
  usesG: true,
  params: { mg: { min: 5, max: 30, step: 1 }, M: { min: 1, max: 5, step: 0.1 }, hc: { min: 5, max: 25, step: 0.5 } },
  valid: (p) => bp(p).v >= 150 && bp(p).v <= 900,
  prompt: (p) =>
    tx`A ${f(p.mg)} g bullet is fired horizontally into a ${f(p.M, 1)} kg wooden block hanging at rest from light cords. The bullet stays in the block, and the block (with the bullet) swings up until its centre has risen $h$ = ${f(p.hc, 1)} cm.`,
  figure: ballisticFig,
  parts: [
    { kind: "number", label: "(a) The speed of block and bullet just after the impact.", unit: "m/s", answer: (p) => bp(p).V },
    {
      kind: "number",
      label: "(b) The bullet’s speed just before the impact.",
      unit: "m/s",
      answer: (p) => bp(p).v,
      slips: (p) => distinct(bp(p).v, [[Math.sqrt((2 * (bp(p).m + p.M) * g * bp(p).h) / bp(p).m), "Kinetic energy is not conserved while the bullet embeds itself. Use momentum for the collision and energy only for the swing."]]),
    },
    {
      kind: "number",
      label: "(c) What percentage of the bullet’s kinetic energy is lost (turned into thermal energy and deformation) in the impact?",
      unit: "%",
      bareUnit: "%",
      tol: 0.002,
      answer: (p) => bp(p).lost,
      slips: (p) => distinct(bp(p).lost, [[(100 * bp(p).m) / (bp(p).m + p.M), "That’s the fraction that is kept, m/(m + M)."]]),
    },
  ],
  hints: [
    () => tx`Split it into two stages. The impact is very short: momentum is conserved, kinetic energy is not. During the swing only gravity does work: mechanical energy is conserved.`,
    () => tx`Stage 2 (swing) gives the speed just after impact from the height. Stage 1 (impact) then gives the bullet’s speed. Compare $K$ before and after the impact for (c).`,
    () => tx`Set up, unsolved: $\frac{1}{2} (m + M) V^2 = (m + M) g h$; $m v = (m + M) V$; lost fraction $= 1 - \frac{\frac{1}{2}(m + M) V^2}{\frac{1}{2} m v^2}$.`,
  ],
  steps: (p) => {
    const r = bp(p);
    return [
      ans(tx`(a) Swing: $V = \sqrt{2 g h}$ = √(2 × 9.81 × ${n(r.h, 3)}) m/s = ${u(r.V, "m/s")}.`, 0, r.V),
      ans(tx`(b) Impact: $v = \frac{m + M}{m} V$ = ${n(r.m + p.M, 4)} / ${n(r.m, 3)} × ${n(r.V, 4)} m/s = ${u(r.v, "m/s")}.`, 1, r.v),
      ans(tx`(c) $K_{after} / K_{before} = \frac{(m + M) V^2}{m v^2} = \frac{m}{m + M}$, so the lost share is $\frac{M}{m + M}$ = ${u(r.lost, "%", 4)}.`, 2, r.lost),
    ];
  },
  ranges: { 0: [0.9, 2.3], 1: [150, 900], 2: [97, 100] },
};

// ---------------------------------------------------------------- 2 Elastic collision of gliders

const el = (p: P) => {
  const M = p.m1 + p.m2;
  return { u1: ((p.m1 - p.m2) * p.v1 + 2 * p.m2 * p.v2) / M, u2: ((p.m2 - p.m1) * p.v2 + 2 * p.m1 * p.v1) / M, vcm: (p.m1 * p.v1 + p.m2 * p.v2) / M };
};
const glider2 = (p: P) => (p.v2 === 0 ? "at rest" : tx`moving to the left at ${u(-p.v2, "m/s")}`);

const glidersFig = (p: P) => {
  const y = 110;
  const body =
    line(14, y, 306, y, "fig-ground") +
    rect(14, y, 292, 8, "fig-support") +
    rect(70, y - 26, 50, 26, "fig-box") +
    rect(190, y - 26, 50, 26, "fig-box") +
    text(95, y - 9, sym("m", "1"), "middle", "fig-label") +
    text(215, y - 9, sym("m", "2"), "middle", "fig-label") +
    arrow(95, y - 40, 145, y - 40, "fig-accent") +
    text(120, y - 48, `${f(p.v1, 1)} m/s`, "middle", "fig-small") +
    (p.v2 === 0 ? text(215, y - 40, "at rest", "middle", "fig-small") : arrow(215, y - 40, 175, y - 40, "fig-orange") + text(195, y - 48, `${f(-p.v2, 1)} m/s`, "middle", "fig-small")) +
    arrow(250, y + 30, 300, y + 30, "fig-axis") +
    text(296, y + 24, "+x", "end", "fig-small");
  return svgFig(320, 160, body, `Two gliders on an air track approach each other: ${f(p.m1, 2)} kg at ${f(p.v1, 1)} m/s and ${f(p.m2, 2)} kg ${p.v2 === 0 ? "at rest" : `at ${f(-p.v2, 1)} m/s to the left`}.`);
};

export const t02: Twin = {
  id: "g04-t02",
  sheet: 104,
  num: "2",
  title: "Elastic Collision on an Air Track",
  skill: "1D elastic collision, centre-of-mass velocity",
  lecture: CH9,
  params: { m1: { min: 0.2, max: 1, step: 0.05 }, m2: { min: 0.2, max: 1, step: 0.05 }, v1: { min: 0.5, max: 2, step: 0.1 }, v2: { min: -1.5, max: 0, step: 0.1 } },
  valid: (p) => Math.abs(p.m1 - p.m2) >= 0.1 && Math.abs(el(p).u1) >= 0.05 && Math.abs(el(p).u2) >= 0.05 && Math.abs(el(p).vcm) >= 0.03,
  prompt: (p) =>
    tx`On a level, frictionless air track, glider 1 ($m_1$ = ${f(p.m1, 2)} kg) moves to the right at ${u(p.v1, "m/s")} towards glider 2 ($m_2$ = ${f(p.m2, 2)} kg), which is ${glider2(p)}. They collide head-on, and the collision is perfectly elastic (springy bumpers).`,
  figure: glidersFig,
  parts: [
    {
      kind: "vector",
      label: "(a) The velocities of the gliders after the collision.",
      axis: "+x to the right",
      fields: [
        { label: "v1′", unit: "m/s", abs: 0.005, answer: (p) => el(p).u1, slips: (p) => distinct(el(p).u1, [[((p.m2 - p.m1) * p.v1 + 2 * p.m2 * p.v2) / (p.m1 + p.m2), "Masses swapped: v₁′ = ((m₁ − m₂)v₁ + 2m₂v₂)/(m₁ + m₂)."]]) },
        { label: "v2′", unit: "m/s", abs: 0.005, answer: (p) => el(p).u2, slips: (p) => distinct(el(p).u2, [[(2 * p.m1 * p.v1) / (p.m1 + p.m2), "That formula is for a target at rest; glider 2 is moving."]]) },
      ],
    },
    {
      kind: "number",
      label: "(b) The velocity of the centre of mass of the two gliders.",
      axis: "+x to the right",
      unit: "m/s",
      abs: 0.003,
      answer: (p) => el(p).vcm,
      slips: (p) => distinct(el(p).vcm, [[(p.v1 + p.v2) / 2, "The plain average ignores the masses: v_cm = (m₁v₁ + m₂v₂)/(m₁ + m₂)."]]),
    },
  ],
  hints: [
    () => tx`In every collision on a frictionless track momentum is conserved. In an elastic collision kinetic energy is conserved too; equivalently, the relative velocity reverses: $v_2' - v_1' = -(v_2 - v_1)$.`,
    () => tx`Use signed velocities with $+x$ to the right, so a glider moving left has a negative velocity. The centre of mass moves with the total momentum over the total mass, before and after.`,
    () => tx`Set up, unsolved: $m_1 v_1 + m_2 v_2 = m_1 v_1' + m_2 v_2'$; $v_1 - v_2 = v_2' - v_1'$; $v_{cm} = \frac{m_1 v_1 + m_2 v_2}{m_1 + m_2}$.`,
  ],
  steps: (p) => {
    const r = el(p);
    return [
      st(tx`Total momentum $m_1 v_1 + m_2 v_2$ = ${u(p.m1 * p.v1 + p.m2 * p.v2, "kg*m/s", 4)}; relative speed of approach $v_1 - v_2$ = ${u(p.v1 - p.v2, "m/s")}.`),
      ans(tx`(a) Solving both equations: $v_1' = \frac{(m_1 - m_2) v_1 + 2 m_2 v_2}{m_1 + m_2}$ = ${u(r.u1, "m/s")},`, 0, r.u1, 0),
      ans(tx`$v_2' = \frac{(m_2 - m_1) v_2 + 2 m_1 v_1}{m_1 + m_2}$ = ${u(r.u2, "m/s")}. Check: $v_2' - v_1'$ = ${u(r.u2 - r.u1, "m/s")}.`, 0, r.u2, 1),
      ans(tx`(b) $v_{cm} = \frac{m_1 v_1 + m_2 v_2}{m_1 + m_2}$ = ${u(r.vcm, "m/s")}, the same before and after (no external horizontal force).`, 1, r.vcm),
    ];
  },
};

// ---------------------------------------------------------------- 3 Coupling railway cars

const cp = (p: P) => {
  const V = (p.m1 * p.v1 + p.m2 * p.v2) / (p.m1 + p.m2);
  return { V, dK: (0.5 * p.m1 * p.m2 * (p.v1 - p.v2) ** 2) / (p.m1 + p.m2), J: p.m2 * (V - p.v2) };
};

const carsFig = (p: P) => {
  const y = 120;
  const car = (x: number, label: string) => rect(x, y - 34, 90, 28, "fig-box") + circle(x + 20, y - 3, 6, "fig-box") + circle(x + 70, y - 3, 6, "fig-box") + text(x + 45, y - 15, label, "middle", "fig-label");
  const body =
    line(10, y + 3, 310, y + 3, "fig-ground") +
    car(30, "1") +
    car(190, "2") +
    arrow(60, y - 48, 110, y - 48, "fig-accent") +
    text(85, y - 56, `${f(p.v1, 1)} m/s`, "middle", "fig-small") +
    (p.v2 > 0 ? arrow(220, y - 48, 245, y - 48, "fig-accent") + text(235, y - 56, `${f(p.v2, 1)} m/s`, "middle", "fig-small") : text(235, y - 52, "at rest", "middle", "fig-small"));
  return svgFig(320, 140, body, `Railway car 1 rolls at ${f(p.v1, 1)} m/s towards car 2 ${p.v2 > 0 ? `rolling ahead at ${f(p.v2, 1)} m/s` : "at rest"}; they couple.`);
};

export const t03: Twin = {
  id: "g04-t03",
  sheet: 104,
  num: "3",
  title: "Coupling Railway Cars",
  skill: "completely inelastic collision, energy dissipated",
  lecture: CH9,
  params: { m1: { min: 10000, max: 30000, step: 1000 }, m2: { min: 10000, max: 30000, step: 1000 }, v1: { min: 1, max: 3, step: 0.1 }, v2: { min: 0, max: 1, step: 0.1 } },
  valid: (p) => p.v1 - p.v2 >= 0.6,
  prompt: (p) =>
    tx`A railway car of mass ${f(p.m1)} kg rolls at ${u(p.v1, "m/s")} along a straight, level track and runs into a second car of mass ${f(p.m2)} kg ${p.v2 > 0 ? tx`rolling the same way at ${u(p.v2, "m/s")}` : "standing at rest"}. The cars couple together. Ignore friction with the track.`,
  figure: carsFig,
  parts: [
    { kind: "number", label: "(a) The common velocity of the coupled cars.", unit: "m/s", answer: (p) => cp(p).V, slips: (p) => distinct(cp(p).V, [[(p.v1 + p.v2) / 2, "The plain average ignores the masses. Conserve momentum: (m₁v₁ + m₂v₂)/(m₁ + m₂)."]]) },
    {
      kind: "number",
      label: "(b) How much kinetic energy is transformed into other forms in the coupling?",
      unit: "J",
      answer: (p) => cp(p).dK,
      slips: (p) => distinct(cp(p).dK, [[0.5 * p.m1 * p.v1 ** 2, "Not all of it: the coupled cars keep moving and keep ½(m₁ + m₂)V²."]]),
    },
    {
      kind: "number",
      label: "(c) The impulse that car 1 exerts on car 2 during the coupling.",
      axis: "+ in the direction of motion",
      unit: "N*s",
      answer: (p) => cp(p).J,
      slips: (p) => distinct(cp(p).J, [[p.m2 * cp(p).V, "Impulse is the change of momentum: m₂(V − v₂), and car 2 was already moving."]]),
    },
  ],
  hints: [
    () => tx`During the short coupling the horizontal external forces are negligible, so the total momentum is conserved. The cars move together afterwards (completely inelastic); kinetic energy is not conserved.`,
    () => tx`The impulse on a car equals its change of momentum. By Newton’s third law, car 2 exerts the opposite impulse on car 1.`,
    () => tx`Set up, unsolved: $m_1 v_1 + m_2 v_2 = (m_1 + m_2) V$; $\Delta K = \frac{1}{2} m_1 v_1^2 + \frac{1}{2} m_2 v_2^2 - \frac{1}{2} (m_1 + m_2) V^2$; $J_2 = m_2 (V - v_2)$.`,
  ],
  steps: (p) => {
    const r = cp(p);
    const K1 = 0.5 * p.m1 * p.v1 ** 2 + 0.5 * p.m2 * p.v2 ** 2;
    return [
      ans(tx`(a) $V = \frac{m_1 v_1 + m_2 v_2}{m_1 + m_2}$ = ${n(p.m1 * p.v1 + p.m2 * p.v2, 4)} / ${f(p.m1 + p.m2)} m/s = ${u(r.V, "m/s")}.`, 0, r.V),
      ans(tx`(b) $K_{before}$ = ${u(K1, "J", 4)}, $K_{after} = \frac{1}{2} (m_1 + m_2) V^2$ = ${u(K1 - r.dK, "J", 4)}; transformed: ${u(r.dK, "J", 4)}.`, 1, r.dK),
      ans(tx`(c) $J_2 = m_2 (V - v_2)$ = ${f(p.m2)} × (${n(r.V, 4)} − ${f(p.v2, 1)}) N·s = ${u(r.J, "N*s", 4)} (car 2 pushes back on car 1 with the opposite impulse).`, 2, r.J),
    ];
  },
  ranges: { 0: [0.4, 3], 1: [1000, 70000], 2: [2500, 70000] },
};

// ---------------------------------------------------------------- 4 Crash at a crossroads

const crash = (p: P) => {
  const px = p.mA * p.vA;
  const py = p.mB * p.vB;
  const M = p.mA + p.mB;
  const V = hyp(px, py) / M;
  return { px, py, V, th: deg(Math.atan2(py, px)), dK: 0.5 * p.mA * p.vA ** 2 + 0.5 * p.mB * p.vB ** 2 - 0.5 * M * V ** 2 };
};

const crashFig = (p: P) => {
  const c = crash(p);
  const ox = 170;
  const oy = 100;
  const a = (c.th * Math.PI) / 180;
  const body =
    path(`M10 ${oy - 18}H${ox - 18}V10 M${ox + 18} 10V${oy - 18}H310 M10 ${oy + 18}H${ox - 18}V190 M${ox + 18} 190V${oy + 18}H310`, "fig-ink") +
    rect(40, oy - 10, 34, 20, "fig-box") +
    text(57, oy + 4, "A", "middle", "fig-label") +
    arrow(78, oy, 130, oy, "fig-accent") +
    text(104, oy - 8, `${f(p.vA, 1)} m/s`, "middle", "fig-small") +
    rect(ox - 10, 150, 20, 34, "fig-box") +
    text(ox, 171, "B", "middle", "fig-label") +
    arrow(ox, 146, ox, 112, "fig-accent") +
    text(ox + 8, 134, `${f(p.vB, 1)} m/s`, "start", "fig-small") +
    arrow(ox, oy, ox + 70 * Math.cos(a), oy - 70 * Math.sin(a), "fig-orange") +
    text(ox + 76 * Math.cos(a), oy - 76 * Math.sin(a) - 4, "after", "start", "fig-small") +
    text(296, 24, "N ↑  E →", "end", "fig-small");
  return svgFig(320, 200, body, `Car A heading east at ${f(p.vA, 1)} m/s and car B heading north at ${f(p.vB, 1)} m/s collide in the intersection and move off together.`);
};

export const t04: Twin = {
  id: "g04-t04",
  sheet: 104,
  num: "4",
  title: "Crash at a Crossroads",
  skill: "2D completely inelastic collision",
  lecture: CH9,
  params: { mA: { min: 900, max: 2000, step: 50 }, vA: { min: 8, max: 20, step: 0.5 }, mB: { min: 900, max: 2500, step: 50 }, vB: { min: 8, max: 20, step: 0.5 } },
  valid: (p) => Math.abs(crash(p).th - 45) > 3,
  prompt: (p) =>
    tx`Car A (${f(p.mA)} kg) travelling east at ${u(p.vA, "m/s")} collides in an intersection with car B (${f(p.mB)} kg) travelling north at ${u(p.vB, "m/s")}. The cars lock together. Treat the road as level and ignore friction during the very short collision.`,
  figure: crashFig,
  parts: [
    {
      kind: "vector",
      label: "(a) The speed and direction of the wreck just after the collision.",
      fields: [
        { label: "v", unit: "m/s", answer: (p) => crash(p).V, slips: (p) => distinct(crash(p).V, [[(p.mA * p.vA + p.mB * p.vB) / (p.mA + p.mB), "The momenta are perpendicular: add them as vectors, √(p_x² + p_y²), not as numbers."]]) },
        { label: "θ (north of east)", unit: "deg", angle: true, abs: 0.2, answer: (p) => crash(p).th, slips: (p) => distinct(crash(p).th, [[deg(Math.atan2(p.vB, p.vA)), "The direction follows the momenta, so the masses matter: tan θ = m_B v_B / (m_A v_A)."]]) },
      ],
    },
    { kind: "number", label: "(b) How much kinetic energy is lost in the collision?", unit: "J", answer: (p) => crash(p).dK },
  ],
  hints: [
    () => tx`Momentum is a vector and is conserved in each direction separately during the collision. Kinetic energy is not conserved when the cars lock together.`,
    () => tx`East–west: only car A had momentum. North–south: only car B. The wreck’s momentum has both components; its mass is $m_A + m_B$.`,
    () => tx`Set up, unsolved: $m_A v_A = (m_A + m_B) v_x$; $m_B v_B = (m_A + m_B) v_y$; $v = \sqrt{v_x^2 + v_y^2}$, $\tan\theta = v_y / v_x$; $\Delta K = K_{before} - K_{after}$.`,
  ],
  steps: (p) => {
    const c = crash(p);
    const M = p.mA + p.mB;
    return [
      st(tx`$p_x = m_A v_A$ = ${u(c.px, "kg*m/s", 4)}, $p_y = m_B v_B$ = ${u(c.py, "kg*m/s", 4)}; total mass ${f(M)} kg.`),
      ans(tx`(a) $v = \sqrt{p_x^2 + p_y^2} / (m_A + m_B)$ = ${u(c.V, "m/s")},`, 0, c.V, 0),
      ans(tx`$\tan\theta = p_y / p_x$ = ${n(c.py / c.px, 4)}, $\theta$ = ${u(c.th, "deg")} north of east.`, 0, c.th, 1),
      ans(tx`(b) $K_{before}$ = ${u(0.5 * p.mA * p.vA ** 2 + 0.5 * p.mB * p.vB ** 2, "J", 4)}, $K_{after} = \frac{1}{2} (m_A + m_B) v^2$ = ${u(0.5 * M * c.V ** 2, "J", 4)}; lost ${u(c.dK, "J", 4)}.`, 1, c.dK),
    ];
  },
  ranges: { 0: [3, 15], 1: [20000, 450000] },
};

// ---------------------------------------------------------------- 5 Pushed apart

const sep = (p: P) => {
  const v1 = Math.sqrt((2 * p.E * p.m2) / (p.m1 * (p.m1 + p.m2)));
  return { v1, v2: (p.m1 * v1) / p.m2, K1: (p.E * p.m2) / (p.m1 + p.m2) };
};

const sepFig = (p: P) => {
  const y = 116;
  const body =
    line(14, y, 306, y, "fig-ground") +
    rect(14, y, 292, 8, "fig-support") +
    rect(80, y - 34, 56, 34, "fig-box") +
    rect(184, y - 34, 56, 34, "fig-box") +
    spring(136, y - 17, 184, y - 17, 5, 5) +
    text(108, y - 13, sym("m", "1"), "middle", "fig-label") +
    text(212, y - 13, sym("m", "2"), "middle", "fig-label") +
    arrow(100, y - 48, 54, y - 48, "fig-accent") +
    arrow(220, y - 48, 266, y - 48, "fig-accent") +
    text(160, y - 44, "released", "middle", "fig-small");
  return svgFig(320, 150, body, "Two carts at rest with a compressed spring between them are released and fly apart.");
};

export const t05: Twin = {
  id: "g04-t05",
  sheet: 104,
  num: "5",
  title: "Pushed Apart",
  skill: "recoil: momentum and energy shared between two bodies",
  lecture: CH9,
  params: { m1: { min: 1, max: 6, step: 0.5 }, m2: { min: 2, max: 12, step: 0.5 }, E: { min: 20, max: 400, step: 10 } },
  valid: (p) => Math.abs(p.m1 - p.m2) >= 0.5,
  prompt: (p) =>
    tx`Two carts, $m_1$ = ${f(p.m1, 1)} kg and $m_2$ = ${f(p.m2, 1)} kg, rest on a level, frictionless track with a compressed light spring between them, held by a thread. The thread is cut, and the spring’s ${f(p.E)} J of stored energy becomes the kinetic energy of the carts, which fly apart.`,
  figure: sepFig,
  parts: [
    { kind: "number", label: "(a) The speed of cart 1.", unit: "m/s", signless: true, answer: (p) => sep(p).v1, slips: (p) => distinct(sep(p).v1, [[Math.sqrt(p.E / p.m1), "The energy is not shared equally: the lighter cart gets the larger share."]]) },
    { kind: "number", label: "(b) The speed of cart 2.", unit: "m/s", signless: true, answer: (p) => sep(p).v2, slips: (p) => distinct(sep(p).v2, [[(sep(p).v1 * p.m2) / p.m1, "Ratio upside down: m₁v₁ = m₂v₂, so v₂ = (m₁/m₂) v₁."]]) },
    { kind: "number", label: "(c) The kinetic energy of cart 1.", unit: "J", answer: (p) => sep(p).K1, slips: (p) => distinct(sep(p).K1, [[p.E / 2, "Equal momenta, not equal energies: K = p²/(2m), so the lighter cart gets more."]]) },
  ],
  hints: [
    () => tx`The system starts at rest and no external horizontal force acts, so the total momentum stays zero: the carts move apart with equal and opposite momenta. The spring energy is shared as kinetic energy.`,
    () => tx`Equal momentum sizes mean $K = p^2 / (2m)$: the kinetic energies are in the inverse ratio of the masses.`,
    () => tx`Set up, unsolved: $0 = m_1 v_1 - m_2 v_2$; $E = \frac{1}{2} m_1 v_1^2 + \frac{1}{2} m_2 v_2^2$.`,
  ],
  steps: (p) => {
    const r = sep(p);
    return [
      st(tx`Substitute $v_2 = m_1 v_1 / m_2$: $E = \frac{1}{2} m_1 v_1^2 (1 + m_1 / m_2)$.`),
      ans(tx`(a) $v_1 = \sqrt{\frac{2 E m_2}{m_1 (m_1 + m_2)}}$ = ${u(r.v1, "m/s")}.`, 0, r.v1),
      ans(tx`(b) $v_2 = m_1 v_1 / m_2$ = ${u(r.v2, "m/s")}, in the opposite direction.`, 1, r.v2),
      ans(tx`(c) $K_1 = \frac{1}{2} m_1 v_1^2 = E \frac{m_2}{m_1 + m_2}$ = ${u(r.K1, "J")} (cart 2 gets the remaining ${u(p.E - r.K1, "J")}).`, 2, r.K1),
    ];
  },
  ranges: { 0: [1, 30], 1: [0.4, 30], 2: [5, 400] },
};

// ---------------------------------------------------------------- 6 Impulse from a force–time graph

const imp = (p: P) => {
  const T = p.t1 + p.t2 + p.t3;
  const J = (p.Fm * (p.t1 / 2 + p.t2 + p.t3 / 2)) / 1000;
  return { T, J, Fav: J / (T / 1000), vf: J / p.m - p.vi };
};

const impFig = (p: P) => {
  const r = imp(p);
  const pts: [number, number][] = [[0, 0], [p.t1, p.Fm], [p.t1 + p.t2, p.Fm], [r.T, 0]];
  const xTicks: number[] = [];
  for (let t = 0; t <= Math.ceil(r.T); t += r.T > 12 ? 2 : 1) xTicks.push(t);
  const yTicks: number[] = [];
  const step = p.Fm > 800 ? 400 : 200;
  for (let y = 0; y <= p.Fm + step / 2; y += step) yTicks.push(y);
  return (
    graph({
      w: 330,
      h: 200,
      x: [0, Math.ceil(r.T) + 1],
      y: [0, Math.ceil((p.Fm * 1.15) / 100) * 100],
      xTicks,
      yTicks,
      xLabel: "t (ms)",
      yLabel: "F (N)",
      areas: [{ pts, cls: "fig-area" }],
      lines: [{ pts, dots: true }],
      title: "Force on the ball against time: it rises linearly, stays constant, then falls linearly to zero.",
    }) + corners("Points (ms, N)", pts)
  );
};

export const t06: Twin = {
  id: "g04-t06",
  sheet: 104,
  num: "6",
  title: "Impulse from a Force–Time Graph",
  skill: "impulse = area under F(t), average force",
  lecture: CH9,
  params: { Fm: { min: 400, max: 1200, step: 50 }, t1: { min: 1, max: 4, step: 0.5 }, t2: { min: 2, max: 8, step: 1 }, t3: { min: 1, max: 4, step: 0.5 }, m: { min: 0.4, max: 0.45, step: 0.01 }, vi: { min: 4, max: 12, step: 0.5 } },
  valid: (p) => imp(p).vf >= 1 && imp(p).vf <= 40,
  prompt: (p) =>
    tx`A ${f(p.m, 2)} kg football moving at ${u(p.vi, "m/s")} towards a player is kicked straight back. The graph shows the force of the foot on the ball during the contact. Take $+x$ in the direction of the force.`,
  figure: impFig,
  parts: [
    {
      kind: "number",
      label: "(a) The impulse the foot gives the ball.",
      unit: "N*s",
      answer: (p) => imp(p).J,
      slips: (p) => distinct(imp(p).J, [[(p.Fm * imp(p).T) / 1000, "The ramps are triangles: each counts only half of F_max times its duration."]]),
    },
    {
      kind: "number",
      label: "(b) The average force during the contact.",
      unit: "N",
      answer: (p) => imp(p).Fav,
      slips: (p) => distinct(imp(p).Fav, [[p.Fm / 2, "The average force is the impulse divided by the contact time, not half the peak."]]),
    },
    {
      kind: "number",
      label: "(c) The ball’s velocity just after the kick.",
      axis: "+x in the direction of the force",
      unit: "m/s",
      answer: (p) => imp(p).vf,
      slips: (p) =>
        distinct(imp(p).vf, [
          [imp(p).J / p.m, "The ball arrived moving the other way: v = v₀ + J/m with v₀ = −" + f(p.vi, 1) + " m/s."],
          [imp(p).J / p.m + p.vi, "The incoming velocity is negative (opposite to the force): v = J/m − " + f(p.vi, 1) + " m/s."],
        ]),
    },
  ],
  hints: [
    () => tx`Impulse $J = \int F \, dt$ is the area under the $F$–$t$ graph, and it equals the change of momentum. The average force is the constant force that gives the same impulse in the same time.`,
    () => tx`Split the area into two triangles and a rectangle; convert ms to s. Before the kick the ball moves in $-x$, so its initial velocity is negative.`,
    () => tx`Set up, unsolved: $J = F_{max} (\frac{1}{2} t_1 + t_2 + \frac{1}{2} t_3)$; $\bar{F} = J / \Delta t$; $J = m v - m (-v_0)$.`,
  ],
  steps: (p) => {
    const r = imp(p);
    return [
      ans(tx`(a) $J = F_{max} (\frac{1}{2} t_1 + t_2 + \frac{1}{2} t_3)$ = ${f(p.Fm)} N × ${n(p.t1 / 2 + p.t2 + p.t3 / 2, 4)} ms = ${u(r.J, "N*s")}.`, 0, r.J),
      ans(tx`(b) $\bar{F} = J / \Delta t$ = ${n(r.J, 4)} / ${n(r.T / 1000, 4)} s = ${u(r.Fav, "N")}.`, 1, r.Fav),
      ans(tx`(c) $v = -v_0 + J / m$ = −${f(p.vi, 1)} + ${n(r.J, 4)} / ${f(p.m, 2)} m/s = ${u(r.vf, "m/s")}.`, 2, r.vf),
    ];
  },
  ranges: { 0: [1, 15], 1: [200, 1200], 2: [1, 40] },
};

// ---------------------------------------------------------------- 7 Centre of mass of three particles

const cm3 = (p: P) => {
  const M = p.m1 + p.m2 + p.m3;
  const sx = p.m1 * p.x1 + p.m2 * p.x2 + p.m3 * p.x3;
  const sy = p.m1 * p.y1 + p.m2 * p.y2 + p.m3 * p.y3;
  return { M, sx, sy, xc: sx / M, yc: sy / M, x4: -sx / p.m4, y4: -sy / p.m4 };
};

const cmFig = (p: P) => {
  const o = 120;
  const k = 24;
  const X = (x: number) => 140 + k * x;
  const Y = (y: number) => o - k * y;
  let grid = "";
  for (let i = -4; i <= 4; i++) grid += `M${X(i)} ${Y(-4)}V${Y(4)} M${X(-4)} ${Y(i)}H${X(4)}`;
  let body = path(grid, "fig-grid", true) + arrow(X(-4.4), Y(0), X(4.6), Y(0), "fig-axis") + arrow(X(0), Y(-4.4), X(0), Y(4.6), "fig-axis");
  body += text(X(4.6), Y(0) - 6, "x (m)", "end", "fig-small") + text(X(0) + 6, Y(4.6) + 4, "y (m)", "start", "fig-small");
  for (const t of [-4, -2, 2, 4]) body += text(X(t), Y(0) + 14, String(t).replace("-", "−"), "middle", "fig-small") + text(X(0) - 5, Y(t) + 4, String(t).replace("-", "−"), "end", "fig-small");
  const pts: [number, number, string][] = [[p.x1, p.y1, "1"], [p.x2, p.y2, "2"], [p.x3, p.y3, "3"]];
  for (const [x, y, s] of pts) body += circle(X(x), Y(y), 6, "fig-fill fig-accent") + text(X(x) + 8, Y(y) - 7, sym("m", s), "start", "fig-label");
  return (
    svgFig(280, 240, body, "Three point masses on a grid with 1 m spacing.") +
    corners("Positions (m)", pts.map(([x, y]) => [x, y] as [number, number]), (v) => f(v), (v) => f(v))
  );
};

export const t07: Twin = {
  id: "g04-t07",
  sheet: 104,
  num: "7",
  title: "Centre of Mass of Three Particles",
  skill: "centre of mass in two dimensions",
  lecture: CH9,
  params: {
    m1: { min: 1, max: 5, step: 0.5 },
    m2: { min: 1, max: 5, step: 0.5 },
    m3: { min: 1, max: 5, step: 0.5 },
    x1: { min: -3, max: 3, step: 1 },
    y1: { min: -3, max: 3, step: 1 },
    x2: { min: -3, max: 3, step: 1 },
    y2: { min: -3, max: 3, step: 1 },
    x3: { min: -3, max: 3, step: 1 },
    y3: { min: -3, max: 3, step: 1 },
    m4: { min: 2, max: 6, step: 1 },
  },
  valid: (p) => {
    const c = cm3(p);
    const distinctPts = new Set([`${p.x1},${p.y1}`, `${p.x2},${p.y2}`, `${p.x3},${p.y3}`]).size === 3;
    const plain = { x: (p.x1 + p.x2 + p.x3) / 3, y: (p.y1 + p.y2 + p.y3) / 3 };
    return distinctPts && Math.abs(c.xc) >= 0.2 && Math.abs(c.yc) >= 0.2 && Math.hypot(plain.x - c.xc, plain.y - c.yc) > 0.15 && Math.abs(c.x4) <= 6 && Math.abs(c.y4) <= 6;
  },
  prompt: (p) =>
    tx`Three small balls lie in the $xy$ plane: $m_1$ = ${f(p.m1, 1)} kg at (${f(p.x1)}, ${f(p.y1)}) m, $m_2$ = ${f(p.m2, 1)} kg at (${f(p.x2)}, ${f(p.y2)}) m and $m_3$ = ${f(p.m3, 1)} kg at (${f(p.x3)}, ${f(p.y3)}) m.`,
  figure: cmFig,
  parts: [
    {
      kind: "vector",
      label: "(a) The position of the centre of mass.",
      fields: [
        { label: "x_cm", unit: "m", abs: 0.005, answer: (p) => cm3(p).xc, slips: (p) => distinct(cm3(p).xc, [[(p.x1 + p.x2 + p.x3) / 3, "That’s the plain average of the positions; weight each by its mass."]]) },
        { label: "y_cm", unit: "m", abs: 0.005, answer: (p) => cm3(p).yc, slips: (p) => distinct(cm3(p).yc, [[(p.y1 + p.y2 + p.y3) / 3, "That’s the plain average of the positions; weight each by its mass."]]) },
      ],
    },
    {
      kind: "vector",
      label: (p) => tx`(b) Where must a fourth ball of mass ${f(p.m4)} kg be placed so that the centre of mass of all four is at the origin?`,
      fields: [
        { label: "x4", unit: "m", abs: 0.005, answer: (p) => cm3(p).x4, slips: (p) => distinct(cm3(p).x4, [[-cm3(p).xc, "The fourth mass must balance the moment Σm x of the other three: x₄ = −Σm x / m₄."]]) },
        { label: "y4", unit: "m", abs: 0.005, answer: (p) => cm3(p).y4 },
      ],
    },
  ],
  hints: [
    () => tx`The centre of mass is the mass-weighted average position: $\vec{r}_{cm} = \frac{\sum m_i \vec{r}_i}{\sum m_i}$, one component at a time.`,
    () => tx`For (b) the total moment $\sum m_i x_i$ (and $\sum m_i y_i$) of all four balls must be zero.`,
    () => tx`Set up, unsolved: $x_{cm} = \frac{m_1 x_1 + m_2 x_2 + m_3 x_3}{m_1 + m_2 + m_3}$ (same for $y$); $m_1 x_1 + m_2 x_2 + m_3 x_3 + m_4 x_4 = 0$ (same for $y$).`,
  ],
  steps: (p) => {
    const c = cm3(p);
    return [
      st(tx`$\sum m_i$ = ${f(c.M, 1)} kg, $\sum m_i x_i$ = ${n(c.sx, 4)} kg·m, $\sum m_i y_i$ = ${n(c.sy, 4)} kg·m.`),
      ans(tx`(a) $x_{cm}$ = ${n(c.sx, 4)} / ${f(c.M, 1)} m = ${u(c.xc, "m")},`, 0, c.xc, 0),
      ans(tx`$y_{cm}$ = ${n(c.sy, 4)} / ${f(c.M, 1)} m = ${u(c.yc, "m")}.`, 0, c.yc, 1),
      ans(tx`(b) $x_4 = -\sum m_i x_i / m_4$ = ${u(c.x4, "m")},`, 1, c.x4, 0),
      ans(tx`$y_4 = -\sum m_i y_i / m_4$ = ${u(c.y4, "m")}.`, 1, c.y4, 1),
    ];
  },
};

// ---------------------------------------------------------------- 8 Walking in a boat

const boat = (p: P) => {
  const d = (p.m * p.L) / (p.m + p.M);
  return { d, xp: p.L - d, gap: p.s0 + d };
};

const boatFig = (p: P) => {
  const w = 160;
  const y = 120;
  const dockX = 270;
  const bow = dockX - 50;
  const stern = bow - w;
  const body =
    rect(dockX, y - 30, 40, 60, "fig-support") +
    line(dockX, y - 30, 310, y - 30, "fig-ground") +
    text(290, y - 38, "dock", "middle", "fig-small") +
    path(`M${stern} ${y - 16}H${bow}L${bow - 14} ${y + 6}H${stern + 8}Z`, "fig-ink") +
    path(`M10 ${y + 2}H${dockX}`, "fig-grid", true) +
    circle(stern + 14, y - 46, 6, "fig-box") +
    line(stern + 14, y - 40, stern + 14, y - 22, "fig-ink") +
    line(stern + 14, y - 22, stern + 8, y - 16, "fig-ink") +
    line(stern + 14, y - 22, stern + 20, y - 16, "fig-ink") +
    arrow(stern + 30, y - 52, stern + 90, y - 52, "fig-accent") +
    text(stern + 60, y - 60, "walks to the bow", "middle", "fig-small") +
    arrow(bow + 25, y + 28, bow + 2, y + 28, "fig-axis") +
    arrow(bow + 25, y + 28, dockX - 2, y + 28, "fig-axis") +
    text(bow + 25, y + 44, `${f(p.s0, 1)} m`, "middle", "fig-small") +
    arrow(stern + 2, y + 28, (stern + bow) / 2, y + 28, "fig-axis") +
    arrow(bow - 2, y + 28, (stern + bow) / 2, y + 28, "fig-axis") +
    text((stern + bow) / 2, y + 44, `${f(p.L, 1)} m`, "middle", "fig-small");
  return svgFig(320, 180, body, `A person at the stern of a boat ${f(p.L, 1)} m long walks to the bow; the bow starts ${f(p.s0, 1)} m from the dock.`);
};

export const t08: Twin = {
  id: "g04-t08",
  sheet: 104,
  num: "8",
  title: "Walking in a Boat",
  skill: "centre of mass stays put: boat–person shift",
  lecture: CH9,
  params: { m: { min: 50, max: 90, step: 1 }, M: { min: 80, max: 300, step: 10 }, L: { min: 2.5, max: 6, step: 0.1 }, s0: { min: 0.5, max: 2, step: 0.1 } },
  prompt: (p) =>
    tx`A ${f(p.m)} kg person stands at the stern (back) of a ${f(p.M)} kg boat that floats at rest. The boat is ${f(p.L, 1)} m long, and its bow points at a dock, ${f(p.s0, 1)} m away. The person walks to the bow. Ignore the water’s resistance to the boat’s motion.`,
  figure: boatFig,
  parts: [
    {
      kind: "number",
      label: "(a) How far does the boat move?",
      unit: "m",
      answer: (p) => boat(p).d,
      slips: (p) =>
        distinct(boat(p).d, [
          [(p.m * p.L) / p.M, "Both bodies move: the centre of mass gives d = m L / (m + M)."],
          [p.L, "The boat does not move the full length: person and boat move in opposite directions so the centre of mass stays put."],
        ]),
    },
    { kind: "number", label: "(b) How far does the person move relative to the dock?", unit: "m", answer: (p) => boat(p).xp, slips: (p) => distinct(boat(p).xp, [[p.L, "L is the walk relative to the boat; meanwhile the boat slides back by d."]]) },
    { kind: "number", label: "(c) How far is the bow from the dock when the person reaches it?", unit: "m", answer: (p) => boat(p).gap, slips: (p) => distinct(boat(p).gap, [[p.s0 - boat(p).d, "Walking towards the dock pushes the boat away from it: the gap grows."]]) },
  ],
  hints: [
    () => tx`No external horizontal force acts on person + boat, and they start at rest, so the centre of mass of the system does not move.`,
    () => tx`The person moves $L$ relative to the boat. If the boat moves back by $d$, the person moves $L - d$ relative to the dock (towards it), the boat $d$ away from it.`,
    () => tx`Set up, unsolved: $m (L - d) - M d = 0$; person’s shift $= L - d$; gap $= s_0 + d$.`,
  ],
  steps: (p) => {
    const r = boat(p);
    return [
      ans(tx`(a) $m (L - d) = M d$ gives $d = \frac{m L}{m + M}$ = ${f(p.m)} × ${f(p.L, 1)} / ${f(p.m + p.M)} m = ${u(r.d, "m")}, away from the dock.`, 0, r.d),
      ans(tx`(b) $L - d$ = ${f(p.L, 1)} − ${n(r.d, 4)} m = ${u(r.xp, "m")} towards the dock.`, 1, r.xp),
      ans(tx`(c) Gap $= s_0 + d$ = ${f(p.s0, 1)} + ${n(r.d, 4)} m = ${u(r.gap, "m")}.`, 2, r.gap),
    ];
  },
  ranges: { 0: [0.3, 3.5], 1: [1, 5.5], 2: [0.8, 5.5] },
};

export const giancoli4: Twin[] = [t01, t02, t03, t04, t05, t06, t07, t08];
