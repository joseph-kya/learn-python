// Set 04 (work, energy and momentum), twins of problems 12–22. Wording and notation follow the sheet; only the numbers change.
import { block } from "../format.ts";
import type { P, Twin } from "../types.ts";
import { arrow, circle, dot, hatch, line, path, rect, spring, svgFig, sym, text } from "../svg.ts";
import { ans, ansExpr, choice, deg, distinct, f, g, hyp, n, rad, st, tx, u } from "./kit.ts";

const L12 = "12 Energy Conservation in Practice, Momentum and Collisions";
const L13 = "13 Collisions, Moment of Inertia and Angular Momentum";

// ---------------------------------------------------------------- 12 Skiing Robot

const mu12 = (p: P) => ((p.v * p.v) / (2 * p.s) - g * Math.sin(rad(p.th))) / (g * Math.cos(rad(p.th)));

export const t12: Twin = {
  id: "p04-t12",
  sheet: 4,
  num: "12",
  title: "Skiing Robot",
  skill: "μ from energy loss",
  lecture: L12,
  usesG: true,
  params: { v: { min: 7, max: 14, step: 0.5 }, th: { min: 8, max: 24, step: 1 }, s: { min: 8, max: 25, step: 1 } },
  sheetValues: { v: 11, th: 19, s: 15 },
  valid: (p) => mu12(p) > 0.04 && mu12(p) < 0.4,
  prompt: (p) => tx`A skiing robot traveling at ${f(p.v, 1)} m/s reaches the beginning of a steady upward ${f(p.th)}° incline and glides ${f(p.s)} m up along this slope, before coming to rest. What was the average coefficient of friction?`,
  parts: [
    {
      kind: "number",
      label: "The average coefficient of friction.",
      unit: "",
      answer: mu12,
      slips: (p) => distinct(mu12(p), [
        [(p.v * p.v) / (2 * p.s * g * Math.cos(rad(p.th))), "Gravity also slows it on the way up: subtract m g h (h = s sin θ) before blaming friction."],
        [((p.v * p.v) / (2 * p.s) - g * Math.sin(rad(p.th))) / g, "Friction is μ F_N with F_N = m g cos θ on the slope."],
      ]),
    },
  ],
  hints: [
    () => tx`Work–energy theorem: the kinetic energy at the bottom goes into potential energy and into the work against friction.`,
    () => tx`Up the slope it rises $h = s \sin\theta$. On the slope $F_N = m g \cos\theta$, so friction does $-\mu m g \cos\theta * s$. The mass cancels.`,
    () => tx`Set up, unsolved: $\frac{1}{2} m v^2 = m g s \sin\theta + \mu m g \cos\theta * s$.`,
  ],
  steps: (p) => {
    const ke = (p.v * p.v) / 2;
    const pe = g * p.s * Math.sin(rad(p.th));
    return [
      st(tx`Per kilogram: kinetic energy $\frac{v^2}{2}$ = ${u(ke, "J/kg", 4)}; potential energy gained $g s \sin\theta$ = ${u(pe, "J/kg", 4)}.`),
      ans(tx`$\mu = \frac{\frac{v^2}{2} - g s \sin\theta}{g s \cos\theta} = \frac{${n(ke, 4)} - ${n(pe, 4)}}{${n(g * p.s * Math.cos(rad(p.th)), 4)}}$ = ${n(mu12(p), 3)}.`, 0, mu12(p)),
    ];
  },
};

// ---------------------------------------------------------------- 13 Tennis Ball Impulse

const pulse = (p: P, t: number) => (t < p.t0 || t > p.t0 + p.T ? 0 : p.Fm * Math.sin((Math.PI * (t - p.t0)) / p.T) ** 2);
const J13 = (p: P) => (p.Fm * p.T) / 2;

const pulseGraph = (p: P) => {
  const W = 300;
  const H = 210;
  const left = 46;
  const top = 26;
  const tMax = 0.12;
  const fMax = Math.ceil((p.Fm + 30) / 50) * 50;
  const X = (t: number) => left + ((W - left - 12) * t) / tMax;
  const Y = (F: number) => top + ((H - top - 34) * (fMax - F)) / fMax;
  let grid = "";
  for (let k = 1; k <= 12; k++) grid += `M${X(k / 100)} ${Y(0)}V${Y(fMax)}`;
  for (let F = 50; F <= fMax; F += 50) grid += `M${left} ${Y(F)}H${X(tMax)}`;
  let body = path(grid, "fig-grid") + path(`M${left} ${top}V${Y(0)}H${X(tMax)}`, "fig-axis-line");
  for (const t of [0, 0.05, 0.1]) body += text(X(t), Y(0) + 15, t ? t.toFixed(2) : "0", "middle", "fig-small");
  for (let F = 0; F <= fMax; F += 100) body += text(left - 6, Y(F) + 4, String(F), "end", "fig-small");
  body += text(X(tMax / 2), H - 2, "t (s)", "middle", "fig-small") + text(left - 30, 12, "F (N)", "start", "fig-small");
  const pts: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const t = p.t0 - 0.004 + ((p.T + 0.008) * i) / 80;
    pts.push(`${i ? "L" : "M"}${X(t).toFixed(1)} ${Y(pulse(p, t)).toFixed(1)}`);
  }
  body += path(pts.join(" "), "fig-curve");
  return svgFig(W, H, `<g class="fig-pulse">${body}</g>`, "Force against time on a grid of 0.01 s by 50 N squares: a single smooth pulse.");
};

export const t13: Twin = {
  id: "p04-t13",
  sheet: 4,
  num: "13",
  title: "Tennis Ball Impulse",
  skill: "impulse = area under F(t)",
  lecture: L12,
  params: { m: { min: 0.045, max: 0.075, step: 0.005 }, Fm: { min: 150, max: 320, step: 10 }, T: { min: 0.03, max: 0.06, step: 0.005 }, t0: { min: 0.01, max: 0.04, step: 0.005 } },
  sheetValues: { m: 0.06 },
  valid: (p) => p.t0 + p.T <= 0.105,
  prompt: (p) => tx`Suppose the force acting on a tennis ball (mass ${f(p.m, 3)} kg) points in the $+x$ direction and is given by the graph as a function of time. (a) Use graphical methods (count squares) to estimate the total impulse given the ball. (b) Estimate the velocity of the ball after being struck, assuming the tennis ball is being served so it is nearly at rest initially.`,
  figure: pulseGraph,
  parts: [
    { kind: "number", label: "(a) The total impulse given the ball.", unit: "N*s", tol: 0.08, answer: J13, slips: (p) => [[p.Fm * p.T, "That’s the rectangle peak × duration; the pulse fills only about half of it."]] },
    { kind: "number", label: "(b) The velocity of the ball after being struck.", unit: "m/s", tol: 0.08, answer: (p) => J13(p) / p.m, slips: (p) => [[J13(p) * p.m, "Impulse = change of momentum: v = J/m, divide by the mass."]] },
  ],
  hints: [
    () => tx`Impulse is the area under the $F$–$t$ curve, $J = \int F \, dt$, and it equals the change of momentum.`,
    () => tx`One grid square is 0.01 s × 50 N = 0.5 N·s. Count the squares under the curve (part-squares as halves or by eye) and multiply.`,
    () => tx`Set up, unsolved: $J$ ≈ (number of squares) × 0.5 N·s; $J = m v - 0$.`,
  ],
  steps: (p) => [
    st(tx`The pulse lasts ${u(p.T, "s")} (from ${n(p.t0, 3)} to ${n(p.t0 + p.T, 3)} s) and peaks at about ${u(p.Fm, "N")}. It fills about half of that rectangle: roughly ${n(J13(p) / 0.5, 2)} squares of 0.5 N·s.`),
    ans(tx`(a) $J \approx \frac{1}{2} F_{max} \Delta t = \frac{1}{2} * ${f(p.Fm)} * ${n(p.T, 3)}$ N·s = ${u(J13(p), "N*s")} (counting squares gives the same within a few per cent).`, 0, J13(p)),
    ans(tx`(b) $v = \frac{J}{m} = \frac{${n(J13(p), 3)}}{${f(p.m, 3)}}$ m/s = ${u(J13(p) / p.m, "m/s")}.`, 1, J13(p) / p.m),
  ],
  ranges: { 0: [2, 10], 1: [30, 220] },
};

// ---------------------------------------------------------------- 14 Block-Spring Collision

const coll14 = (p: P) => {
  const mu = (p.m1 * p.m2) / (p.m1 + p.m2);
  return { x: p.v * Math.sqrt(mu / p.k), v1: ((p.m1 - p.m2) / (p.m1 + p.m2)) * p.v, v2: ((2 * p.m1) / (p.m1 + p.m2)) * p.v };
};

const blocksSpringFig = (p: P) => {
  const body =
    hatch(10, 120, 290, 120) +
    rect(40, 84, 50, 36) +
    text(65, 107, `${f(p.m1, 1)} kg`, "middle", "fig-small") +
    arrow(96, 94, 150, 94, "fig-green") +
    text(123, 86, `v = ${f(p.v, 1)} m/s`, "middle", "fig-small") +
    spring(180, 102, 220, 102, 5, 6) +
    rect(220, 84, 50, 36) +
    text(245, 107, `${f(p.m2, 1)} kg`, "middle", "fig-small");
  return svgFig(300, 135, body, `A ${f(p.m1, 1)} kg block at ${f(p.v, 1)} m/s slides toward a ${f(p.m2, 1)} kg block at rest that carries a spring.`);
};

export const t14: Twin = {
  id: "p04-t14",
  sheet: 4,
  num: "14",
  title: "Block-Spring Collision",
  skill: "collision with spring, elastic?",
  lecture: L13,
  params: { m1: { min: 1.5, max: 4, step: 0.5 }, v: { min: 4, max: 10, step: 0.5 }, m2: { min: 2, max: 6, step: 0.5 }, k: { min: 500, max: 1200, step: 50 }, c: { min: 0, max: 2, step: 1 } },
  sheetValues: { m1: 3, v: 8, m2: 4.5, k: 850 },
  valid: (p) => Math.abs(p.m1 - p.m2) >= 0.5,
  prompt: (p) => tx`A ${f(p.m1, 1)} kg block slides along a frictionless tabletop at ${f(p.v, 1)} m/s toward a second block (at rest) of mass ${f(p.m2, 1)} kg. A coil spring, which obeys Hooke’s law and has spring constant $k$ = ${f(p.k)} N/m, is attached to the second block in such a way that it will be compressed when struck by the moving block. Ignore the mass of the spring.`,
  figure: blocksSpringFig,
  parts: [
    {
      kind: "number",
      label: "(a) What will be the maximum compression of the spring?",
      unit: "m",
      answer: (p) => coll14(p).x,
      slips: (p) => [[p.v * Math.sqrt(p.m1 / p.k), "At maximum compression both blocks still move together: only the kinetic energy relative to the centre of mass goes into the spring."]],
    },
    {
      kind: "vector",
      label: "(b) What will be the final velocities of the blocks after the collision?",
      axis: "+ in the direction of the incoming block",
      fields: [
        { label: "v₁f", unit: "m/s", answer: (p) => coll14(p).v1 },
        { label: "v₂f", unit: "m/s", answer: (p) => coll14(p).v2 },
      ],
    },
    choice("(c) Is the collision elastic?", (p) => p.c, () => [
      [tx`Yes: the spring is conservative and frictionless, so all the stored energy goes back into kinetic energy.`],
      [tx`No: the spring absorbs part of the kinetic energy for good.`, "An ideal spring gives back all the energy it stores once the blocks separate."],
      [tx`No: the blocks touch, so the collision is perfectly inelastic.`, "They don’t stick together; they move apart with different velocities."],
    ]),
  ],
  hints: [
    () => tx`Momentum is conserved throughout (no external horizontal force). The spring is conservative, so kinetic plus spring energy is conserved too.`,
    () => tx`At maximum compression the blocks move with the same velocity. After the spring relaxes, it is a 1D elastic collision.`,
    () => tx`Set up, unsolved: $m_1 v = (m_1 + m_2) v'$ and $\frac{1}{2} m_1 v^2 = \frac{1}{2} (m_1 + m_2) v'^2 + \frac{1}{2} k x^2$; after: $m_1 v = m_1 v_{1f} + m_2 v_{2f}$, $\frac{1}{2} m_1 v^2 = \frac{1}{2} m_1 v_{1f}^2 + \frac{1}{2} m_2 v_{2f}^2$.`,
  ],
  steps: (p) => {
    const c = coll14(p);
    const vc = (p.m1 * p.v) / (p.m1 + p.m2);
    return [
      st(tx`Common velocity at maximum compression: $v' = \frac{m_1 v}{m_1 + m_2}$ = ${u(vc, "m/s", 4)}.`),
      ans(tx`(a) $\frac{1}{2} k x^2 = \frac{1}{2} m_1 v^2 - \frac{1}{2} (m_1 + m_2) v'^2$ gives $x$ = ${u(c.x, "m")}.`, 0, c.x),
      ans(tx`(b) Elastic: $v_{1f} = \frac{m_1 - m_2}{m_1 + m_2} v$ = ${u(c.v1, "m/s")}${c.v1 < 0 ? " (it rebounds)" : ""}.`, 1, c.v1, 0),
      ans(tx`(b) $v_{2f} = \frac{2 m_1}{m_1 + m_2} v$ = ${u(c.v2, "m/s")}.`, 1, c.v2, 1),
      ans(tx`(c) Yes, elastic: the spring returns all the energy it stored.`, 2, p.c % 3),
    ];
  },
  ranges: { 0: [0.1, 1] },
};

// ---------------------------------------------------------------- 15 Rocket Exhaust Speed

export const t15: Twin = {
  id: "p04-t15",
  sheet: 4,
  num: "15",
  title: "Rocket Exhaust Speed",
  skill: "rocket thrust",
  lecture: L13,
  usesG: true,
  params: { M: { min: 2000, max: 6000, step: 100 }, k: { min: 2, max: 5, step: 0.5 }, R: { min: 20, max: 60, step: 1 } },
  sheetValues: { M: 3500, k: 3.5, R: 27 },
  prompt: (p) => tx`A ${f(p.M)} kg rocket is to be accelerated at ${f(p.k, 1)}g at take-off from the Earth. If the gases can be ejected at a rate of ${f(p.R)} kg/s, what must be their exhaust speed?`,
  parts: [
    {
      kind: "number",
      label: "The exhaust speed.",
      unit: "m/s",
      answer: (p) => (p.M * g * (1 + p.k)) / p.R,
      slips: (p) => [[(p.M * g * p.k) / p.R, "The thrust must also hold up the weight: v_ex R − M g = M a."]],
    },
  ],
  hints: [
    () => tx`Thrust from momentum: ejecting mass at rate $\frac{dm}{dt}$ with speed $v_{ex}$ pushes the rocket with $F = v_{ex} \frac{dm}{dt}$.`,
    (p) => tx`At take-off two forces act on the rocket: thrust up, weight down. Their difference gives $M a$ with $a$ = ${f(p.k, 1)} g.`,
    () => tx`Set up, unsolved: $v_{ex} \frac{dm}{dt} - M g = M a$.`,
  ],
  steps: (p) => [
    st(tx`Needed thrust: $F = M (g + a) = M g (1 + ${f(p.k, 1)})$ = ${u(p.M * g * (1 + p.k), "N", 4)}.`),
    ans(tx`$v_{ex} = \frac{F}{dm/dt} = \frac{${n(p.M * g * (1 + p.k), 4)}}{${f(p.R)}}$ m/s = ${u((p.M * g * (1 + p.k)) / p.R, "m/s")}.`, 0, (p.M * g * (1 + p.k)) / p.R),
  ],
  ranges: { 0: [1000, 18000] },
};

// ---------------------------------------------------------------- 16 Baseball Momentum Change

export const t16: Twin = {
  id: "p04-t16",
  sheet: 4,
  num: "16",
  title: "Baseball Momentum Change",
  skill: "2D momentum change",
  lecture: L12,
  params: { m: { min: 120, max: 160, step: 5 }, v: { min: 20, max: 45, step: 1 } },
  sheetValues: { m: 145, v: 30 },
  prompt: (p) => tx`A ${f(p.m)}-g baseball, moving along the $x$ axis with speed ${f(p.v, 1)} m/s, strikes a fence at a 45° angle and rebounds along the $y$ axis with unchanged speed. Give its change in momentum using unit vector notation.`,
  parts: [
    {
      kind: "vector",
      label: tx`$\Delta\vec{p}$ in components.`,
      axis: "before: along +x; after: along +y",
      fields: [
        { label: "Δpₓ", unit: "kg*m/s", answer: (p) => -(p.m / 1000) * p.v },
        { label: "Δp_y", unit: "kg*m/s", answer: (p) => (p.m / 1000) * p.v },
      ],
    },
  ],
  hints: [
    () => tx`Momentum is a vector: $\Delta\vec{p} = \vec{p}_{after} - \vec{p}_{before}$, component by component.`,
    () => tx`Before: $\vec{p} = m v \hat{i}$. After: $\vec{p} = m v \hat{j}$. Mass in kg.`,
    () => tx`Set up, unsolved: $\Delta p_x = 0 - m v$; $\Delta p_y = m v - 0$.`,
  ],
  steps: (p) => {
    const mv = (p.m / 1000) * p.v;
    return [
      ans(tx`$m v$ = ${f(p.m / 1000, 3)} kg × ${f(p.v, 1)} m/s = ${u(mv, "kg*m/s")}. $\Delta p_x = 0 - m v$ = −${u(mv, "kg*m/s")}.`, 0, -mv, 0),
      ans(tx`$\Delta p_y = m v - 0$ = +${u(mv, "kg*m/s")}: $\Delta\vec{p} = (-${n(mv, 3)} \hat{i} + ${n(mv, 3)} \hat{j})$ kg·m/s, of size ${u(Math.SQRT2 * mv, "kg*m/s")}.`, 0, mv, 1),
    ];
  },
  ranges: { 0: [2.4, 7.2] },
};

// ---------------------------------------------------------------- 17 Exploding Hockey Puck

const coef = (k: number, s: string) => (k === 1 ? s : `${k}${s}`);

export const t17: Twin = {
  id: "p04-t17",
  sheet: 4,
  num: "17",
  title: "Exploding Hockey Puck",
  skill: "explosion in 2D",
  lecture: L13,
  params: { a: { min: 1, max: 3, step: 1 }, b: { min: 1, max: 3, step: 1 }, c: { min: 1, max: 2, step: 1 }, pv: { min: 1, max: 3, step: 1 }, qv: { min: 1, max: 3, step: 1 } },
  valid: (p) => !(p.a === 1 && p.b === 2 && p.c === 1 && p.pv === 1 && p.qv === 2),
  prompt: (p) => tx`A fake hockey puck of mass $${coef(p.a + p.b + p.c, "m")}$ has been rigged to explode. Initially the puck is at rest on a frictionless ice rink. Then it bursts into three pieces. One chunk, of mass $${coef(p.a, "m")}$, slides across the ice at velocity $${coef(p.pv, "v")} \hat{i}$. Another chunk, of mass $${coef(p.b, "m")}$, slides across the ice at velocity $${coef(p.qv, "v")} \hat{j}$. Determine the velocity of the third chunk.`,
  parts: [
    { kind: "expr", label: tx`The x-component of $\vec{v}_3$.`, lhs: "v3x =", unit: "m/s", symbols: { v: { unit: "m/s", range: [1, 20] } }, answer: (p) => `-${Number(((p.a * p.pv) / p.c).toFixed(9))}*v` },
    { kind: "expr", label: tx`The y-component of $\vec{v}_3$.`, lhs: "v3y =", unit: "m/s", symbols: { v: { unit: "m/s", range: [1, 20] } }, answer: (p) => `-${Number(((p.b * p.qv) / p.c).toFixed(9))}*v` },
  ],
  hints: [
    () => tx`An explosion has only internal forces: total momentum is conserved, and it was zero.`,
    (p) => tx`The third chunk has mass $${coef(p.c, "m")}$ (the rest of the puck). Write the momentum balance for x and y separately.`,
    (p) => tx`Set up, unsolved: x: $0 = ${coef(p.a, "m")} * ${coef(p.pv, "v")} + ${coef(p.c, "m")} v_{3x}$; y: $0 = ${coef(p.b, "m")} * ${coef(p.qv, "v")} + ${coef(p.c, "m")} v_{3y}$.`,
  ],
  steps: (p) => [
    st(tx`Third chunk: $${coef(p.a + p.b + p.c, "m")} - ${coef(p.a, "m")} - ${coef(p.b, "m")} = ${coef(p.c, "m")}$. Total momentum stays $\vec{0}$.`),
    ansExpr(tx`x: $v_{3x} = -\frac{${p.a} * ${p.pv}}{${p.c}} v$ = −${n((p.a * p.pv) / p.c, 3)} $v$.`, 0, `-(${p.a}*${p.pv}/${p.c})*v`),
    ansExpr(tx`y: $v_{3y} = -\frac{${p.b} * ${p.qv}}{${p.c}} v$ = −${n((p.b * p.qv) / p.c, 3)} $v$. So $\vec{v}_3$ = (−${n((p.a * p.pv) / p.c, 3)} $\hat{i}$ − ${n((p.b * p.qv) / p.c, 3)} $\hat{j}$) $v$.`, 1, `-(${p.b}*${p.qv}/${p.c})*v`),
  ],
};

// ---------------------------------------------------------------- 18 Spring-Released Blocks

export const t18: Twin = {
  id: "p04-t18",
  sheet: 4,
  num: "18",
  title: "Spring-Released Blocks",
  skill: "spring-released blocks",
  lecture: L13,
  params: { q: { pick: [2, 4, 5, 6] } },
  sheetValues: { q: 3 },
  prompt: (p) => tx`A massless spring with spring constant $k$ is placed between a block of mass $m$ and a block of mass ${p.q}$m$. Initially the blocks are at rest on a frictionless surface and they are held together so that the spring between them is compressed by an amount $D$ from its equilibrium length. The blocks are then released and the spring pushes them off in opposite directions. Find the speeds of the two blocks when they detach from the spring.`,
  parts: [
    {
      kind: "expr",
      label: tx`The speed of the lighter block ($m$).`,
      lhs: "v1 =",
      unit: "m/s",
      symbols: { D: { unit: "m", range: [0.01, 0.5] }, k: { unit: "N/m", range: [50, 2000] }, m: { unit: "kg", range: [0.1, 5] } },
      answer: (p) => `D*sqrt(${p.q}*k/(${p.q + 1}*m))`,
      slips: () => [["D*sqrt(k/m)", "Both blocks share the spring energy, and their momenta must cancel."]],
    },
    {
      kind: "expr",
      label: (p) => tx`The speed of the heavier block (${p.q}$m$).`,
      lhs: "v2 =",
      unit: "m/s",
      symbols: { D: { unit: "m", range: [0.01, 0.5] }, k: { unit: "N/m", range: [50, 2000] }, m: { unit: "kg", range: [0.1, 5] } },
      answer: (p) => `D*sqrt(k/(${p.q * (p.q + 1)}*m))`,
    },
  ],
  hints: [
    () => tx`Two conservation laws: momentum (it was zero) and energy (the spring energy becomes kinetic energy).`,
    (p) => tx`Momentum: $m v_1 = ${p.q} m v_2$, so the light block is ${p.q} times faster. Spring energy: $\frac{1}{2} k D^2$.`,
    (p) => tx`Set up, unsolved: $m v_1 = ${p.q} m v_2$; $\frac{1}{2} k D^2 = \frac{1}{2} m v_1^2 + \frac{1}{2} ${p.q} m v_2^2$.`,
  ],
  steps: (p) => [
    st(tx`From momentum $v_1 = ${p.q} v_2$. Energy: $\frac{1}{2} k D^2 = \frac{1}{2} m (${p.q} v_2)^2 + \frac{1}{2} ${p.q} m v_2^2 = \frac{1}{2} ${p.q * (p.q + 1)} m v_2^2$.`),
    ansExpr(tx`Heavier block: $v_2 = D \sqrt{\frac{k}{${p.q * (p.q + 1)} m}}$.`, 1, `D*sqrt(k/(${p.q * (p.q + 1)}*m))`),
    ansExpr(tx`Lighter block: $v_1 = ${p.q} v_2 = D \sqrt{\frac{${p.q} k}{${p.q + 1} m}}$.`, 0, `${p.q}*D*sqrt(k/(${p.q * (p.q + 1)}*m))`),
  ],
};

// ---------------------------------------------------------------- 19 Energy-Work-Impulse

const crash = (p: P) => {
  const v = p.v / 3.6;
  const d = p.d / 100;
  const W = 0.5 * p.m * v * v;
  return { v, d, W, F: W / d, t: (2 * d) / v };
};

export const t19: Twin = {
  id: "p04-t19",
  sheet: 4,
  num: "19",
  title: "Energy-Work-Impulse",
  skill: "work, mean force, impact time",
  lecture: L12,
  params: { m: { min: 800, max: 2000, step: 100 }, v: { min: 60, max: 150, step: 10 }, d: { min: 30, max: 90, step: 5 } },
  sheetValues: { m: 1000, v: 130, d: 50 },
  prompt: (p) => tx`A car of mass $m$ = ${f(p.m)} kg, driving with a speed of $v$ = ${f(p.v)} km/h, crashes against a tree, stops and bounces a bit back, doing an extra distance $d$ = ${f(p.d)} cm after the hit. Compute the work and the mean value of the force that is exerted on the car. Additionally, compute the time interval during which this force happen.`,
  parts: [
    { kind: "number", label: "The work exerted on the car (its size).", unit: "J", signless: true, answer: (p) => crash(p).W },
    { kind: "number", label: "The mean value of the force exerted on the car.", unit: "N", signless: true, answer: (p) => crash(p).F, slips: (p) => [[crash(p).W / p.d, "Convert d to metres first."]] },
    { kind: "number", label: "The time interval during which this force happens.", unit: "s", answer: (p) => crash(p).t, slips: (p) => [[crash(p).d / crash(p).v, "The car slows from v to 0, so its average speed is v/2: Δt = 2d/v."]] },
  ],
  hints: [
    () => tx`Work–energy theorem for the work, $W = F d$ for the mean force, and impulse $F \Delta t = m \Delta v$ (or constant deceleration) for the time.`,
    () => tx`The tree takes all the kinetic energy over the distance $d$. Convert km/h and cm to SI first; treat the force as constant (the small bounce is neglected).`,
    () => tx`Set up, unsolved: $W = 0 - \frac{1}{2} m v^2$; $|W| = F d$; $F \Delta t = m v$.`,
  ],
  steps: (p) => {
    const c = crash(p);
    return [
      st(tx`$v$ = ${f(p.v)} ÷ 3.6 m/s = ${u(c.v, "m/s", 4)}; $d$ = ${f(c.d, 2)} m.`),
      ans(tx`$W = -\frac{1}{2} m v^2$ = −${u(c.W, "J")}: size ${u(c.W, "J")} (negative: the force opposes the motion).`, 0, c.W),
      ans(tx`$F = \frac{|W|}{d} = \frac{${n(c.W, 4)}}{${f(c.d, 2)}}$ N = ${u(c.F, "N")}.`, 1, c.F),
      ans(tx`$\Delta t = \frac{m v}{F} = \frac{2 d}{v}$ = ${u(c.t, "s")}.`, 2, c.t),
    ];
  },
  ranges: { 0: [1e5, 2e6], 1: [1e5, 7e6], 2: [0.01, 0.12] },
};

// ---------------------------------------------------------------- 20 Momentum and Collision

const parcel = (p: P) => {
  const v = Math.sqrt(2 * g * p.h);
  const v1 = ((p.m - p.M) / (p.m + p.M)) * v;
  const v2 = ((2 * p.m) / (p.m + p.M)) * v;
  return { v, v1, v2, s: (v1 * v1) / (2 * g * Math.sin(rad(p.phi))) };
};

const slideFig = (p: P) => {
  const th = rad(p.phi);
  const base = 150;
  const x0 = 62;
  const x1 = 190;
  const H = (x1 - x0) * Math.tan(th);
  const body =
    line(x0, base - H, x1, base, "fig-ground") +
    line(x1, base, 290, base, "fig-ground") +
    line(x0 - 10, base, x1, base, "fig-grid", true) +
    arrow(x0 - 10, base, x0 - 10, base - H + 1, "fig-axis") +
    text(x0 - 14, base - H / 2, `${f(p.h, 1)} m`, "end", "fig-small") +
    text(x1 - 34, base - 6, `${f(p.phi)}°`, "end", "fig-small") +
    rect(x0, base - H - 12, 14, 12, "fig-box", { deg: p.phi, cx: x0, cy: base - H }) +
    text(x0 + 30, base - H - 8, sym("m"), "start", "fig-label") +
    rect(220, base - 34, 40, 34) +
    text(240, base - 13, sym("M"), "middle", "fig-label");
  return svgFig(300, 165, body, `A parcel of mass m slides down a ${f(p.phi)}° slope from ${f(p.h, 1)} m and hits a parcel of mass M at rest on the flat.`);
};

export const t20: Twin = {
  id: "p04-t20",
  sheet: 4,
  num: "20",
  title: "Momentum and Collision",
  skill: "collision, then rise on a slope",
  lecture: L13,
  usesG: true,
  params: { m: { min: 1, max: 4, step: 0.1 }, phi: { pick: [20, 25, 35, 40] }, h: { min: 2, max: 5, step: 0.1 }, M: { min: 4, max: 10, step: 0.5 } },
  sheetValues: { m: 2.2, phi: 30, h: 3.6, M: 7 },
  valid: (p) => p.M - p.m >= 1.5,
  prompt: (p) => tx`The Austrian Post handles around 35 000 parcels each day and even up to 100 000 parcels during peak season in its parcel hub in Wernberg, Carinthia. To reduce the cost of purchasing and maintaining conveyor belts, logistics companies utilize gravitation by using slides. Assume that a parcel with mass $m$ = ${f(p.m, 1)} kg is sliding such a tilted plane that has a slope angle of $\phi$ = ${f(p.phi)}° and height of $h$ = ${f(p.h, 1)} m. Unfortunately, the piston of a sorting unit is broken and therefore the box hits another parcel with mass $M$ = ${f(p.M, 1)} kg, which was at rest on a horizontal plane as shown. (Assume that the box smoothly transitions from the tilted to the horizontal plane and there is no friction.)`,
  figure: slideFig,
  parts: [
    {
      kind: "vector",
      label: "a) Compute the velocities of both boxes after the elastic collision.",
      axis: "+ away from the slope (towards M)",
      fields: [
        { label: "v_m", unit: "m/s", answer: (p) => parcel(p).v1 },
        { label: "v_M", unit: "m/s", answer: (p) => parcel(p).v2 },
      ],
    },
    {
      kind: "number",
      label: "b) Compute how much the smaller box is sliding up the tilted plane again.",
      axis: "distance along the slope",
      unit: "m",
      answer: (p) => parcel(p).s,
      slips: (p) => [[parcel(p).s * Math.sin(rad(p.phi)), "That’s the height it regains; along the slope the distance is h′/sin φ."]],
    },
  ],
  hints: [
    () => tx`Three stages: energy conservation down the slope, a 1D elastic collision (momentum and kinetic energy conserved), energy conservation back up.`,
    () => tx`Speed at the bottom $v = \sqrt{2 g h}$. Elastic collision with $M$ at rest: $v_m' = \frac{m - M}{m + M} v$, $v_M' = \frac{2m}{m + M} v$. Back up the slope it rises $h' = \frac{v_m'^2}{2g}$, i.e. $\frac{h'}{\sin\phi}$ along the slope.`,
    () => tx`Set up, unsolved: $m g h = \frac{1}{2} m v^2$; $m v = m v_m' + M v_M'$; $\frac{1}{2} m v^2 = \frac{1}{2} m v_m'^2 + \frac{1}{2} M v_M'^2$; $\frac{1}{2} m v_m'^2 = m g s \sin\phi$.`,
  ],
  steps: (p) => {
    const c = parcel(p);
    return [
      st(tx`Bottom of the slide: $v = \sqrt{2 * 9.81 * ${f(p.h, 1)}}$ m/s = ${u(c.v, "m/s", 4)}.`),
      ans(tx`a) $v_m' = \frac{${f(p.m, 1)} - ${f(p.M, 1)}}{${f(p.m + p.M, 1)}} * ${n(c.v, 4)}$ m/s = ${u(c.v1, "m/s")} (it bounces back).`, 0, c.v1, 0),
      ans(tx`a) $v_M' = \frac{2 * ${f(p.m, 1)}}{${f(p.m + p.M, 1)}} * ${n(c.v, 4)}$ m/s = ${u(c.v2, "m/s")}.`, 0, c.v2, 1),
      ans(tx`b) $h' = \frac{v_m'^2}{2 g}$ = ${u((c.v1 * c.v1) / (2 * g), "m", 4)}; along the slope $s = \frac{h'}{\sin\phi}$ = ${u(c.s, "m")}.`, 1, c.s),
    ];
  },
  ranges: { 1: [0.1, 20] },
};

// ---------------------------------------------------------------- 21 Partially Inelastic Collision

const wreck = (p: P) => {
  const half = p.mc / 2;
  const mw = half + p.mv;
  const vx = (p.mc * p.v1 - half * p.v1r) / mw;
  const vy = (p.mv * p.v2) / mw;
  const Ki = 0.5 * p.mc * p.v1 ** 2 + 0.5 * p.mv * p.v2 ** 2;
  const Kf = 0.5 * half * p.v1r ** 2 + 0.5 * mw * (vx * vx + vy * vy);
  return { half, mw, vx, vy, speed: hyp(vx, vy), dir: deg(Math.atan2(vy, vx)), Ki, Kf };
};

export const t21: Twin = {
  id: "p04-t21",
  sheet: 4,
  num: "21",
  title: "Partially Inelastic Collision",
  skill: "2D partially inelastic collision",
  lecture: L13,
  params: { mc: { min: 900, max: 1600, step: 100 }, v1: { min: 12, max: 28, step: 1 }, mv: { min: 1100, max: 2200, step: 100 }, v2: { min: 8, max: 22, step: 1 }, v1r: { min: 3, max: 10, step: 1 }, c: { min: 0, max: 2, step: 1 } },
  sheetValues: { mc: 1200, v1: 20, mv: 1500, v2: 15, v1r: 8 },
  valid: (p) => p.v1r < p.v1 - 3,
  prompt: (p) => tx`A ${f(p.mc)} kg car is traveling east at $\vec{v}_1$ = ${f(p.v1)} m/s. At the same time, a ${f(p.mv)} kg van is traveling north at $\vec{v}_2$ = ${f(p.v2)} m/s. They collide at an intersection. During the collision, the front half of the car (${f(p.mc / 2)} kg) breaks off, sticks to the van, and the two parts of the wreck keep moving together. The rear half of the car (${f(p.mc / 2)} kg), instead, separates and slides east with a reduced velocity of $\vec{v}_1'$ = ${f(p.v1r)} m/s immediately after the collision. Assume no external forces (like friction) act during the collision, and do the following tasks:`,
  parts: [
    {
      kind: "self",
      label: "1. Write the linear momentum conservation equations (x: east, y: north) on paper, then compare with the model.",
      reveal: (p) =>
        `<div class="prose">${block(tx`x (east): $m_c v_1 = m_{rear} v_1' + (m_{front} + m_v) v_{wx}$, i.e. $${f(p.mc)} * ${f(p.v1)} = ${f(p.mc / 2)} * ${f(p.v1r)} + ${f(p.mc / 2 + p.mv)} v_{wx}$

y (north): $m_v v_2 = (m_{front} + m_v) v_{wy}$, i.e. $${f(p.mv)} * ${f(p.v2)} = ${f(p.mc / 2 + p.mv)} v_{wy}$`)}</div>`,
    },
    choice("1. Which type of collision do we have?", (p) => p.c, () => [
      [tx`Inelastic: kinetic energy is not conserved, but not all the pieces stick together.`],
      [tx`Elastic: no external forces act.`, "No external forces means momentum is conserved; elastic would also need the kinetic energy to be conserved, and it isn’t."],
      [tx`Perfectly inelastic: everything ends up as one body.`, "The rear half slides away on its own, so the pieces don’t all stick together."],
    ]),
    {
      kind: "vector",
      label: "2. Determine the velocity (magnitude and direction) of the combined van + car-front wreck.",
      axis: "direction: angle north of east",
      fields: [
        { label: "|v_w|", unit: "m/s", answer: (p) => wreck(p).speed },
        { label: "θ", unit: "deg", abs: 0.3, answer: (p) => wreck(p).dir, slips: (p) => distinct(wreck(p).dir, [[90 - wreck(p).dir, "That’s the angle east of north."]]) },
      ],
    },
    {
      kind: "vector",
      label: "3. Compute the initial and final kinetic energy of the system.",
      fields: [
        { label: "K_i", unit: "J", answer: (p) => wreck(p).Ki },
        { label: "K_f", unit: "J", answer: (p) => wreck(p).Kf, slips: (p) => distinct(wreck(p).Kf, [[0.5 * wreck(p).mw * wreck(p).speed ** 2, "Count the rear half’s kinetic energy too."]]) },
      ],
    },
    { kind: "number", label: "4. Find how much kinetic energy is lost in the collision.", unit: "J", signless: true, answer: (p) => wreck(p).Ki - wreck(p).Kf },
  ],
  hints: [
    () => tx`No external forces during the collision: total momentum is conserved, as a vector, so x and y separately. Kinetic energy need not be conserved.`,
    () => tx`Before: car east, van north. After: the rear half east with $v_1'$, the wreck (front half + van) with unknown $v_{wx}$, $v_{wy}$.`,
    () => tx`Set up, unsolved: x: $m_c v_1 = m_{rear} v_1' + (m_{front} + m_v) v_{wx}$; y: $m_v v_2 = (m_{front} + m_v) v_{wy}$; $K = \sum \frac{1}{2} m v^2$.`,
  ],
  steps: (p) => {
    const w = wreck(p);
    return [
      st(tx`1. x: ${f(p.mc)} × ${f(p.v1)} = ${f(w.half)} × ${f(p.v1r)} + ${f(w.mw)} $v_{wx}$; y: ${f(p.mv)} × ${f(p.v2)} = ${f(w.mw)} $v_{wy}$.`),
      ans(tx`1. Kinetic energy drops and the pieces don’t all stick: inelastic.`, 1, p.c % 3),
      st(tx`2. $v_{wx}$ = ${u(w.vx, "m/s", 4)}, $v_{wy}$ = ${u(w.vy, "m/s", 4)}.`),
      ans(tx`2. $|v_w| = \sqrt{v_{wx}^2 + v_{wy}^2}$ = ${u(w.speed, "m/s")}.`, 2, w.speed, 0),
      ans(tx`2. $\theta = \arctan\frac{v_{wy}}{v_{wx}}$ = ${u(w.dir, "deg")} north of east.`, 2, w.dir, 1),
      ans(tx`3. $K_i = \frac{1}{2} * ${f(p.mc)} * ${f(p.v1)}^2 + \frac{1}{2} * ${f(p.mv)} * ${f(p.v2)}^2$ J = ${u(w.Ki, "J", 4)}.`, 3, w.Ki, 0),
      ans(tx`3. $K_f = \frac{1}{2} * ${f(w.half)} * ${f(p.v1r)}^2 + \frac{1}{2} * ${f(w.mw)} * ${n(w.speed, 4)}^2$ J = ${u(w.Kf, "J", 4)}.`, 3, w.Kf, 1),
      ans(tx`4. $\Delta K = K_i - K_f$ = ${u(w.Ki - w.Kf, "J", 4)} lost.`, 4, w.Ki - w.Kf),
    ];
  },
  ranges: { 4: [1e4, 1e6] },
};

// ---------------------------------------------------------------- 22 Momentum and Collision (bullet into rod pendulum)

const pendFig = () => {
  const body =
    path("M200 175 A 80 80 0 0 0 200 15", "fig-grid", true) +
    circle(200, 95, 5) +
    dot(200, 95, 2) +
    line(200, 100, 200, 160, "fig-rod") +
    rect(185, 160, 30, 30) +
    text(200, 180, sym("M"), "middle", "fig-label") +
    arrow(176, 97, 176, 173, "fig-axis") +
    arrow(176, 173, 176, 97, "fig-axis") +
    text(170, 140, "ℓ", "end", "fig-label") +
    circle(105, 175, 5, "fig-fill-ink") +
    arrow(115, 175, 160, 175, "fig-green") +
    text(105, 162, sym("m"), "middle", "fig-label") +
    text(138, 166, sym("v"), "middle", "fig-label");
  return svgFig(300, 200, body, "A bullet of mass m flies at speed v towards a mass M at the end of a massless rod of length l on a pivot.");
};

export const t22: Twin = {
  id: "p04-t22",
  sheet: 4,
  num: "22",
  title: "Momentum and Collision",
  skill: "bullet into rod pendulum",
  lecture: L13,
  usesG: true,
  params: { M: { min: 1, max: 6, step: 0.5 }, m: { min: 5, max: 40, step: 1 }, l: { min: 0.3, max: 1.5, step: 0.1 } },
  prompt: () => tx`A pendulum consists of a mass $M$ hanging at the bottom-end of a massless rod of length $l$, which has a frictionless pivot at its top end. A bullet with mass $m$, moving as shown, is shot with velocity $v$. It impacts $M$ and becomes embedded with it. What is the smallest value of $v$ sufficient to cause the pendulum (with the embedded bullet $m$) to swing clear over the top of its arc?
*Hint: be careful! The initial velocity of the bullet $v$ is not the same as the velocity with which the two masses initiate the turn!*`,
  figure: pendFig,
  parts: [
    {
      kind: "expr",
      label: "The smallest v, in terms of M, m, g and l.",
      lhs: "v =",
      unit: "m/s",
      symbols: { M: { unit: "kg", range: [0.5, 10] }, m: { unit: "kg", range: [0.002, 0.2] }, g: { unit: "m/s^2", range: [9, 10] }, l: { unit: "m", range: [0.2, 3] } },
      answer: () => "(M+m)/m*2*sqrt(g*l)",
      slips: () => [
        ["(M+m)/m*sqrt(5*g*l)", "That’s for a string, which must stay taut at the top. A rod can push, so the masses may arrive at the top with zero speed."],
        ["2*sqrt(g*l)", "That’s the speed of pendulum + bullet just after the impact. The bullet itself must be faster: momentum gives v = (M+m)/m · that."],
        ["sqrt(2*g*l)*(M+m)/m", "The masses rise by 2l (over the top), not l."],
      ],
    },
    {
      kind: "number",
      label: (p) => tx`With $M$ = ${f(p.M, 1)} kg, $m$ = ${f(p.m)} g and $l$ = ${f(p.l, 1)} m, evaluate the smallest $v$.`,
      unit: "m/s",
      answer: (p) => ((p.M + p.m / 1000) / (p.m / 1000)) * 2 * Math.sqrt(g * p.l),
    },
  ],
  hints: [
    () => tx`Two stages: the bullet sticks in $M$ (perfectly inelastic: only momentum is conserved), then the swing (mechanical energy is conserved).`,
    () => tx`A rigid rod can hold the masses even at rest at the top, so the minimum is reaching the top with speed 0: a rise of $2l$.`,
    () => tx`Set up, unsolved: $m v = (M + m) V$; $\frac{1}{2} (M + m) V^2 = (M + m) g 2l$.`,
  ],
  steps: (p) => {
    const V = 2 * Math.sqrt(g * p.l);
    const mm = p.m / 1000;
    return [
      st(tx`Swing: $\frac{1}{2} V^2 = 2 g l$, so the masses need $V = 2\sqrt{g l}$ right after the impact.`),
      ansExpr(tx`Impact (momentum): $m v = (M + m) V$, so $v = \frac{M + m}{m} 2\sqrt{g l}$.`, 0, "(M+m)*2*sqrt(g*l)/m"),
      ans(tx`$V = 2\sqrt{9.81 * ${f(p.l, 1)}}$ m/s = ${u(V, "m/s", 4)}; $v = \frac{${f(p.M + mm, 3)}}{${f(mm, 3)}} * ${n(V, 4)}$ m/s = ${u(((p.M + mm) / mm) * V, "m/s")}.`, 1, ((p.M + mm) / mm) * V),
    ];
  },
  ranges: { 1: [50, 15000] },
};

export const set04b: Twin[] = [t12, t13, t14, t15, t16, t17, t18, t19, t20, t21, t22];
